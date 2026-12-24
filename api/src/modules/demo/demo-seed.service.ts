import { randomBytes } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { gunzip } from 'node:zlib';
import bcrypt from 'bcrypt';
import type { Model } from 'mongoose';
import { env } from '../../config/env.js';
import { nextId } from '../../core/db/counters.js';
import { withTransaction } from '../../core/db/transaction.js';
import { logger } from '../../core/logger.js';
import { now } from '../../core/time/clock.js';
import { toLocalDateTime } from '../../core/time/vn.js';
import { ProductEventLogModel, ProductViewLogModel } from '../activity/activity.model.js';
import { AddressModel } from '../address/address.model.js';
import { AccountModel } from '../auth/account.model.js';
import { CartItemModel } from '../cart/cart.model.js';
import {
  BrandModel,
  CategoryModel,
  ProductModel,
  ProductVariantModel,
} from '../catalog/catalog.model.js';
import { type Order, OrderModel } from '../order/order.model.js';
import { requestRecompute } from '../recompute/recompute.service.js';
import { ReviewModel } from '../review/review.model.js';
import { SegmentCampaignModel } from '../segment/campaign.model.js';
import { SurveyResultModel, UserPreferenceModel } from '../survey/survey.model.js';
import { VoucherModel, VoucherRecipientModel } from '../voucher/voucher.model.js';
import { WishlistItemModel } from '../wishlist/wishlist.model.js';

const DAY_MS = 86_400_000;
const BATCH = 2_000;
const ISO_INSTANT = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/;

// eslint-disable-next-line @typescript-eslint/no-explicit-any -- bản ghi thô, đúng dạng các model
type Row = Record<string, any>;

/** File do scripts/export-demo-seed.js tạo: bản ghi của từng collection, còn mang mã số cũ. */
export interface DemoSeed {
  exportedAt: string;
  /** Mã sản phẩm, biến thể cũ → SKU; mã danh mục, thương hiệu cũ → tên. */
  productSkus: Record<string, string>;
  variantSkus: Record<string, string>;
  categories: Record<string, string>;
  brands: Record<string, string>;
  collections: Record<string, Row[]>;
}

const LOCATION = fileURLToPath(new URL('../../../seed/demo-data.json.gz', import.meta.url));

async function read(): Promise<DemoSeed> {
  return JSON.parse((await promisify(gunzip)(await readFile(LOCATION))).toString('utf8'));
}

/**
 * Dời mọi thời điểm tới gần hiện tại, theo số ngày tròn để giữ giờ trong ngày: nạp lúc nào thì 30
 * ngày gần nhất cũng có số liệu, và không có gì nằm ở tương lai so với lúc xuất file.
 */
function shiftDates(value: unknown, shiftMs: number): unknown {
  if (typeof value === 'string') {
    return ISO_INSTANT.test(value) ? new Date(Date.parse(value) + shiftMs) : value;
  }
  if (Array.isArray(value)) return value.map((v) => shiftDates(v, shiftMs));
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, shiftDates(v, shiftMs)]));
  }
  return value;
}

/** Mã mới liên tiếp cho các mã cũ, lấy từ `counters`. */
async function newIds(counter: string, oldIds: number[]): Promise<Map<number, number>> {
  if (oldIds.length === 0) return new Map();
  const first = await nextId(counter, oldIds.length);
  return new Map(oldIds.map((id, i) => [id, first + i]));
}

/** Mã cũ → mã trong CSDL này; thiếu mã nào thì báo lỗi (danh mục không phải bản mẫu H&M). */
function matched(
  label: string,
  wanted: Record<string, string>,
  found: Map<string, number>
): Map<number, number> {
  return new Map(
    Object.entries(wanted).map(([oldId, key]) => {
      const id = found.get(key);
      if (id === undefined) throw new Error(`không có ${label} "${key}" trong danh mục`);
      return [Number(oldId), id];
    })
  );
}

async function catalogIds(seed: DemoSeed) {
  const skus = [...Object.values(seed.productSkus), ...Object.values(seed.variantSkus)];
  const [variants, categories, brands] = await Promise.all([
    ProductVariantModel.find({ skuCode: { $in: skus } }, { skuCode: 1, productId: 1 })
      .lean()
      .exec(),
    CategoryModel.find().lean().exec(),
    BrandModel.find().lean().exec(),
  ]);
  return {
    products: matched(
      'SKU',
      seed.productSkus,
      new Map(variants.map((v) => [v.skuCode!, v.productId]))
    ),
    variants: matched('SKU', seed.variantSkus, new Map(variants.map((v) => [v.skuCode!, v._id]))),
    categories: new Map(categories.map((c) => [c.name, c._id])),
    brands: new Map(brands.map((b) => [b.name, b._id])),
  };
}

/** Đổi mã số của mọi bản ghi sang mã trong CSDL này. */
async function remap(seed: DemoSeed, rows: Record<string, Row[]>): Promise<Record<string, Row[]>> {
  const catalog = await catalogIds(seed);
  const product = (id: number) => catalog.products.get(id)!;
  const variant = (id: number) => catalog.variants.get(id)!;
  const brand = (id: number | null) =>
    id === null ? null : (catalog.brands.get(seed.brands[id]) ?? null);
  const idsOf = (name: string) =>
    newIds(
      name,
      (rows[name] ?? []).map((r) => r._id)
    );

  const accounts = await idsOf('account');
  const addresses = await idsOf('address');
  const orders = await idsOf('orders');
  const vouchers = await idsOf('voucher');
  const items = await newIds(
    'order_item',
    rows.orders.flatMap((o) => o.items.map((i: Row) => i._id))
  );
  const refunds = await newIds(
    'refund',
    rows.orders.filter((o) => o.refund).map((o) => o.refund._id)
  );
  /** Bản ghi có mã riêng và thuộc về 1 khách; `change` đổi các mã còn lại. */
  const owned = async (name: string, change: (r: Row) => Row) => {
    const ids = await idsOf(name);
    return rows[name].map((r) => ({
      ...r,
      _id: ids.get(r._id),
      accountId: accounts.get(r.accountId),
      ...change(r),
    }));
  };
  const ofProduct = (r: Row) => ({ productId: product(r.productId) });

  // Khách mẫu không đăng nhập được: mật khẩu là chuỗi ngẫu nhiên không ai biết.
  const passwordHash = await bcrypt.hash(randomBytes(32).toString('base64url'), 10);
  const campaigns = await idsOf('segment_campaign');
  return {
    account: rows.account.map((a) => ({
      ...a,
      _id: accounts.get(a._id),
      passwordHash,
      lockVersion: 0,
    })),
    address: rows.address.map((a) => ({
      ...a,
      _id: addresses.get(a._id),
      accountId: accounts.get(a.accountId),
    })),
    voucher: rows.voucher.map((v) => ({ ...v, _id: vouchers.get(v._id) })),
    orders: rows.orders.map((o) => {
      const id = orders.get(o._id)!;
      const stamp = toLocalDateTime(o.createdAt)!.replace(/\D/g, '');
      return {
        ...o,
        _id: id,
        accountId: accounts.get(o.accountId),
        addressId: addresses.get(o.addressId) ?? null,
        voucherId: o.voucherId === null ? null : vouchers.get(o.voucherId),
        paymentTxnRef: o.paymentTxnRef && `${id}${stamp}`,
        items: o.items.map((i: Row) => ({
          ...i,
          _id: items.get(i._id),
          productId: product(i.productId),
          variantId: variant(i.variantId),
        })),
        refund: o.refund && {
          ...o.refund,
          _id: refunds.get(o.refund._id),
          idempotencyKey: `refund-order-${id}`,
        },
      };
    }),
    review: await owned('review', (r) => ({
      ...ofProduct(r),
      orderId: orders.get(r.orderId),
      orderItemId: items.get(r.orderItemId),
    })),
    cart_item: await owned('cart_item', (r) => ({ variantId: variant(r.variantId) })),
    wishlist_item: await owned('wishlist_item', ofProduct),
    product_view_log: await owned('product_view_log', ofProduct),
    product_event_log: await owned('product_event_log', ofProduct),
    user_preference: (
      await owned('user_preference', (r) => ({
        categoryId: catalog.categories.get(seed.categories[r.categoryId]),
        brandId: brand(r.brandId),
      }))
    ).filter((r: Row) => r.categoryId !== undefined),
    survey_result: rows.survey_result.map((s) => ({
      ...s,
      _id: accounts.get(s._id),
      answers:
        s.answers && s.answers.map((a: Row) => ({ ...a, brandId: brand(a.brandId ?? null) })),
    })),
    voucher_recipient: rows.voucher_recipient.map((r) => {
      const voucherId = vouchers.get(r.voucherId);
      const accountId = accounts.get(r.accountId);
      return { ...r, _id: `${voucherId}:${accountId}`, voucherId, accountId };
    }),
    segment_campaign: rows.segment_campaign.map((c) => ({
      ...c,
      _id: campaigns.get(c._id),
      voucherId: vouchers.get(c.voucherId),
    })),
  };
}

const MODELS: Record<string, Model<never>> = Object.fromEntries(
  [
    AccountModel,
    AddressModel,
    VoucherModel,
    OrderModel,
    ReviewModel,
    CartItemModel,
    WishlistItemModel,
    ProductViewLogModel,
    ProductEventLogModel,
    UserPreferenceModel,
    SurveyResultModel,
    VoucherRecipientModel,
    SegmentCampaignModel,
  ].map((model) => [model.collection.name, model as unknown as Model<never>])
);

/** Số đã bán (đơn chưa hủy) và điểm đánh giá lưu sẵn trên sản phẩm, tính từ các bản ghi vừa nạp. */
async function saveProductTotals(orders: Order[], reviews: Row[]): Promise<void> {
  const totals = new Map<number, { sold: number; count: number; sum: number }>();
  const of = (id: number) => {
    if (!totals.has(id)) totals.set(id, { sold: 0, count: 0, sum: 0 });
    return totals.get(id)!;
  };
  for (const order of orders) {
    if (order.status === 'CANCELLED') continue;
    for (const item of order.items) of(item.productId).sold += item.quantity;
  }
  for (const review of reviews) {
    const t = of(review.productId);
    t.count += 1;
    t.sum += review.rating;
  }
  await ProductModel.bulkWrite(
    [...totals].map(([_id, t]) => ({
      updateOne: {
        filter: { _id },
        update: {
          $set: {
            soldCount: t.sold,
            ratingCount: t.count,
            ratingSum: t.sum,
            ratingAverage: t.count === 0 ? null : Math.round((t.sum / t.count) * 10) / 10,
          },
        },
      },
    }))
  );
}

/**
 * Dữ liệu mẫu để xem thử trang quản trị: khách thử nghiệm, đơn hàng, đánh giá, mã giảm giá, lượt gợi
 * ý. Chỉ nạp khi DEMO_SEED_ENABLED=true và CSDL chưa có khách hay đơn nào.
 */
export const demoSeedService = {
  async run(): Promise<void> {
    if (!env.DEMO_SEED_ENABLED) return;
    if ((await AccountModel.exists({ role: 'CUSTOMER' })) || (await OrderModel.exists({}))) return;
    try {
      const { customers, orders } = await this.importDemo(await read());
      logger.info(`Đã nạp dữ liệu mẫu: ${customers} khách, ${orders} đơn hàng`);
    } catch (err) {
      // Dữ liệu mẫu chỉ để xem thử: lỗi thì chạy tiếp, giao dịch đã quay lui nên không ghi dở dang.
      logger.warn(`Không nạp được dữ liệu mẫu: ${(err as Error).message}`);
    }
  },

  /** Ghi toàn bộ trong 1 giao dịch rồi nhờ ml-service phân nhóm và tính gợi ý. */
  async importDemo(seed: DemoSeed): Promise<{ customers: number; orders: number }> {
    const days = Math.floor((now().getTime() - Date.parse(seed.exportedAt)) / DAY_MS);
    const shifted = shiftDates(seed.collections, Math.max(0, days) * DAY_MS);
    const rows = await remap(seed, shifted as Record<string, Row[]>);
    const delivered = new Set(
      rows.orders.filter((o) => o.status === 'DELIVERED').map((o) => o.accountId)
    );
    await withTransaction(async () => {
      for (const [name, docs] of Object.entries(rows)) {
        for (let i = 0; i < docs.length; i += BATCH) {
          await MODELS[name].insertMany(docs.slice(i, i + BATCH) as never[], { lean: true });
        }
      }
      await saveProductTotals(rows.orders as Order[], rows.review);
      for (const { _id } of rows.account) {
        requestRecompute(_id, 'RECOMMENDATION', 0);
        if (delivered.has(_id)) requestRecompute(_id, 'SEGMENT_ASSIGN', 0);
      }
    });
    return { customers: rows.account.length, orders: rows.orders.length };
  },
};
