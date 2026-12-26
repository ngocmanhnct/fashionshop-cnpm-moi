// Xuất dữ liệu của các khách thử nghiệm (email @e2e.test) trong CSDL máy dev thành file mà backend
// tự nạp (src/modules/demo/demo-seed.service.ts). Chạy trong api/:
//   node scripts/export-demo-seed.js
// Không xuất mật khẩu, ảnh đại diện, tài khoản thật hay kết quả của ml-service (phân nhóm, gợi ý tự tính lại).
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';
import mongoose from 'mongoose';

const uri =
  process.env.MONGODB_URI || 'mongodb://localhost:27018/fashionshop?directConnection=true';
const target = fileURLToPath(new URL('../seed/demo-data.json.gz', import.meta.url));

await mongoose.connect(uri);
const db = mongoose.connection.db;
const all = (name, filter = {}, options = {}) =>
  db
    .collection(name)
    .find(filter, { sort: { _id: 1 }, ...options })
    .toArray();
const names = (rows, field) => Object.fromEntries(rows.map((r) => [r._id, r[field]]));

const account = await all(
  'account',
  { role: 'CUSTOMER', email: /@e2e\.test$/ },
  { projection: { passwordHash: 0, lockVersion: 0, avatarKey: 0 } }
);
const ids = account.map((a) => a._id);
const collections = { account };
for (const name of [
  'address',
  'orders',
  'review',
  'cart_item',
  'wishlist_item',
  'product_view_log',
  'product_event_log',
  'user_preference',
  'voucher_recipient',
]) {
  collections[name] = await all(name, { accountId: { $in: ids } });
}
collections.survey_result = await all('survey_result', { _id: { $in: ids } });
collections.voucher = await all('voucher');
collections.segment_campaign = await all('segment_campaign');

// File này lên Git: thay số điện thoại bằng dãy số giả để không trùng số của người thật.
const fakePhone = (accountId) => `0900000${String(accountId).padStart(3, '0')}`;
for (const a of collections.address) a.phone = fakePhone(a.accountId);
for (const o of collections.orders) o.phoneSnapshot = fakePhone(o.accountId);

// Sản phẩm, biến thể ghi theo SKU, danh mục và thương hiệu theo tên: mã số ở CSDL khác có thể khác.
const variantIds = new Set([
  ...collections.orders.flatMap((o) => o.items.map((i) => i.variantId)),
  ...collections.cart_item.map((c) => c.variantId),
]);
const productIds = new Set(
  ['review', 'wishlist_item', 'product_view_log', 'product_event_log']
    .flatMap((name) => collections[name].map((r) => r.productId))
    .concat(collections.orders.flatMap((o) => o.items.map((i) => i.productId)))
);
const productSkus = {};
const variantSkus = {};
for (const v of await all('product_variant', { productId: { $in: [...productIds] } })) {
  productSkus[v.productId] ??= v.skuCode;
}
for (const v of await all('product_variant', { _id: { $in: [...variantIds] } })) {
  variantSkus[v._id] = v.skuCode;
}
const seed = {
  exportedAt: new Date(),
  productSkus,
  variantSkus,
  categories: names(await all('category'), 'name'),
  brands: names(await all('brand'), 'name'),
  collections,
};
writeFileSync(target, gzipSync(JSON.stringify(seed), { level: 9 }));
console.log(target);
console.log(Object.fromEntries(Object.entries(collections).map(([k, v]) => [k, v.length])));
await mongoose.disconnect();
