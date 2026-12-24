import { afterEach, describe, expect, it } from 'vitest';
import { env } from '../../../src/config/env.js';
import { setNow } from '../../../src/core/time/clock.js';
import { AccountModel } from '../../../src/modules/auth/account.model.js';
import { ProductModel, ProductVariantModel } from '../../../src/modules/catalog/catalog.model.js';
import { type DemoSeed, demoSeedService } from '../../../src/modules/demo/demo-seed.service.js';
import { OrderModel } from '../../../src/modules/order/order.model.js';
import { RecomputeRequestModel } from '../../../src/modules/recompute/recompute.model.js';
import { ReviewModel } from '../../../src/modules/review/review.model.js';
import { VoucherModel, VoucherRecipientModel } from '../../../src/modules/voucher/voucher.model.js';
import { createProduct } from '../../fixtures.js';
import { createCustomer } from '../../helpers.js';

const EMPTY = [
  'address',
  'cart_item',
  'wishlist_item',
  'product_view_log',
  'product_event_log',
  'user_preference',
  'survey_result',
];
const AT = '2026-12-20T03:04:05.000Z';

/** 1 khách, 1 đơn đã giao dùng mã riêng, 1 đơn đã hủy có hoàn tiền, 1 đánh giá; mã số cũ từ 900. */
function smallSeed(): DemoSeed {
  const order = {
    _id: 900,
    accountId: 900,
    status: 'DELIVERED',
    paymentMethod: 'COD',
    paymentStatus: null,
    paymentTxnRef: null,
    idempotencyKey: 'mau-1',
    addressId: 900,
    recipientNameSnapshot: 'Trần Thu Lan',
    phoneSnapshot: '0900000000',
    addressDetailSnapshot: 'TP.HCM',
    voucherId: 900,
    voucherCode: 'MAU10',
    discountAmount: 10_000,
    subtotalAmount: 200_000,
    shippingFee: 30_000,
    totalAmount: 220_000,
    items: [
      {
        _id: 900,
        variantId: 901,
        productId: 902,
        productNameSnapshot: 'Áo',
        variantLabelSnapshot: null,
        unitPriceSnapshot: 100_000,
        quantity: 2,
        lineTotal: 200_000,
      },
    ],
    refund: null,
    deliveredAt: AT,
    createdAt: AT,
    updatedAt: AT,
  };
  const cancelled = {
    ...order,
    _id: 903,
    idempotencyKey: 'mau-2',
    status: 'CANCELLED',
    paymentStatus: 'PAID',
    paymentTxnRef: '90320261220100405',
    voucherId: null,
    items: [{ ...order.items[0], _id: 904 }],
    refund: {
      _id: 900,
      status: 'COMPLETED',
      amount: 220_000,
      idempotencyKey: 'refund-order-903',
      retryCount: 0,
      initiatedAt: AT,
      completedAt: AT,
      failureReason: null,
    },
  };
  return {
    exportedAt: '2026-12-24T10:00:00.000Z',
    productSkus: { 902: 'SKU-MAU' },
    variantSkus: { 901: 'SKU-MAU' },
    categories: {},
    brands: {},
    collections: {
      ...Object.fromEntries(EMPTY.map((name) => [name, []])),
      account: [
        {
          _id: 900,
          email: 'mau@e2e.test',
          fullName: 'Trần Thu Lan',
          gender: 'FEMALE',
          birthdate: '2000-01-02',
          role: 'CUSTOMER',
          createdAt: AT,
          updatedAt: AT,
        },
      ],
      address: [
        {
          _id: 900,
          accountId: 900,
          recipientName: 'Trần Thu Lan',
          phone: '0900000000',
          addressDetail: 'TP.HCM',
          isDefault: true,
          createdAt: AT,
        },
      ],
      orders: [order, cancelled],
      review: [
        {
          _id: 900,
          accountId: 900,
          productId: 902,
          orderId: 900,
          orderItemId: 900,
          variantLabel: null,
          rating: 4,
          comment: null,
          createdAt: AT,
          updatedAt: AT,
        },
      ],
      voucher: [
        {
          _id: 900,
          code: 'MAU10',
          discountType: 'FIXED',
          discountValue: 10_000,
          validFrom: AT,
          validUntil: AT,
          usedCount: 1,
          active: true,
          recipientsOnly: true,
          createdAt: AT,
        },
      ],
      voucher_recipient: [
        {
          _id: '900:900',
          voucherId: 900,
          accountId: 900,
          heldOut: false,
          grantedAt: AT,
          expiresAt: null,
        },
      ],
      segment_campaign: [],
    },
  };
}

const sampleProduct = () =>
  createProduct({ variants: [{ price: 100_000, stock: 5, skuCode: 'SKU-MAU' }] });

describe('dữ liệu mẫu', () => {
  afterEach(() => {
    env.DEMO_SEED_ENABLED = false;
  });

  it('đổi mã số, nối sản phẩm theo SKU, dời ngày tới hiện tại và nhờ ml-service tính lại', async () => {
    const product = await sampleProduct();
    setNow(() => new Date('2027-01-03T12:00:00.000Z')); // 10 ngày 2 giờ sau lúc xuất
    await demoSeedService.importDemo(smallSeed());

    const account = (await AccountModel.findOne({ email: 'mau@e2e.test' }).lean())!;
    const order = (await OrderModel.findOne({ status: 'DELIVERED' }).lean())!;
    const voucher = (await VoucherModel.findOne().lean())!;
    const variant = (await ProductVariantModel.findOne({ productId: product.id }).lean())!;
    expect(account._id).toBeLessThan(900);
    expect(account).toMatchObject({ birthdate: '2000-01-02' });
    expect(account.passwordHash).toMatch(/^\$2/);
    expect(order).toMatchObject({ accountId: account._id, voucherId: voucher._id });
    expect(order.createdAt.toISOString()).toBe('2026-12-30T03:04:05.000Z');
    expect(order.items[0]).toMatchObject({ productId: product.id, variantId: variant._id });
    expect(await ReviewModel.findOne().lean()).toMatchObject({
      accountId: account._id,
      productId: product.id,
      orderId: order._id,
      orderItemId: order.items[0]._id,
    });
    expect(await VoucherRecipientModel.findOne().lean()).toMatchObject({
      _id: `${voucher._id}:${account._id}`,
    });

    const cancelled = (await OrderModel.findOne({ status: 'CANCELLED' }).lean())!;
    expect(cancelled.paymentTxnRef).toBe(`${cancelled._id}20261230100405`);
    expect(cancelled.refund!.idempotencyKey).toBe(`refund-order-${cancelled._id}`);

    // Đơn hủy không tính vào số đã bán; tồn kho giữ nguyên.
    expect(await ProductModel.findById(product.id).lean()).toMatchObject({
      soldCount: 2,
      ratingCount: 1,
      ratingAverage: 4,
      totalStock: 5,
    });
    const tasks = await RecomputeRequestModel.find({ accountId: account._id }).lean();
    expect(tasks.map((t) => t.taskType).sort()).toEqual(['RECOMMENDATION', 'SEGMENT_ASSIGN']);
  });

  it('danh mục không có SKU của dữ liệu mẫu thì không ghi gì', async () => {
    await expect(demoSeedService.importDemo(smallSeed())).rejects.toThrow('SKU-MAU');
    expect(await AccountModel.countDocuments()).toBe(0);
  });

  it('lỗi giữa chừng thì quay lui toàn bộ', async () => {
    await sampleProduct();
    const seed = smallSeed();
    seed.collections.orders[1].idempotencyKey = 'mau-1';
    await expect(demoSeedService.importDemo(seed)).rejects.toThrow();
    expect(await AccountModel.countDocuments()).toBe(0);
    expect(await VoucherModel.countDocuments()).toBe(0);
  });

  it('không chạy khi tắt hoặc đã có khách; bật mà thiếu danh mục mẫu thì bỏ qua, không làm sập', async () => {
    await demoSeedService.run();
    expect(await AccountModel.countDocuments()).toBe(0);

    env.DEMO_SEED_ENABLED = true;
    await demoSeedService.run();
    expect(await AccountModel.countDocuments()).toBe(0);

    await createCustomer();
    await demoSeedService.run();
    expect(await AccountModel.countDocuments()).toBe(1);
    expect(await OrderModel.countDocuments()).toBe(0);
  });
});
