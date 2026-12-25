import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { env } from '../../../src/config/env.js';
import {
  BrandModel,
  ProductModel,
  ProductVariantModel,
} from '../../../src/modules/catalog/catalog.model.js';
import { variantRepository } from '../../../src/modules/catalog/catalog.repository.js';
import { seedLocation, seedService } from '../../../src/modules/catalog/seed.service.js';
import { createProduct } from '../../fixtures.js';
import { api } from '../../helpers.js';

const HM_PRODUCTS = 4212;
const MORE_PRODUCTS = 4500;

/** CSDL chỉ có vài sản phẩm H&M đầu file: như CSDL đã nạp từ trước khi có 9 thương hiệu kia. */
async function loadOldCatalog(size = 3): Promise<void> {
  const { products } = JSON.parse(await readFile(seedLocation(), 'utf8'));
  await seedService.importCatalog({ products: products.slice(0, size) });
}

async function productsPerBrand(): Promise<Record<string, number>> {
  const rows = await ProductModel.aggregate<{ _id: [string]; count: number }>([
    { $lookup: { from: 'brand', localField: 'brandId', foreignField: '_id', as: 'brand' } },
    { $group: { _id: '$brand.name', count: { $sum: 1 } } },
  ]);
  return Object.fromEntries(rows.map((r) => [r._id[0], r.count]));
}

describe('nạp danh mục mẫu', () => {
  afterEach(() => {
    env.CATALOG_SEED_LOCATION = undefined;
    vi.restoreAllMocks();
  });

  it('CSDL trống: nạp H&M và 9 thương hiệu khác, mỗi thương hiệu 500 sản phẩm; chạy lại không nạp thêm', async () => {
    await seedService.run();
    const { 'H&M': hm, ...others } = await productsPerBrand();
    expect(hm).toBe(HM_PRODUCTS);
    expect(Object.keys(others)).toHaveLength(9);
    expect(new Set(Object.values(others))).toEqual(new Set([500]));

    // Trang sản phẩm mặc định: đủ thương hiệu, sản phẩm nào cũng có ảnh và giá.
    const res = await api().get('/api/products?size=48').expect(200);
    expect(res.body.totalElements).toBe(HM_PRODUCTS + MORE_PRODUCTS);
    for (const p of res.body.content) {
      expect(p.thumbnailUrl).toMatch(/^\/anh-(hm|myntra)\/\d+\.webp$/);
      expect(p.minPrice).toBeGreaterThan(0);
    }

    const variants = await ProductVariantModel.countDocuments();
    await seedService.run();
    expect(await ProductModel.countDocuments()).toBe(HM_PRODUCTS + MORE_PRODUCTS);
    expect(await ProductVariantModel.countDocuments()).toBe(variants);
  }, 120_000);

  it('CSDL đã có danh mục H&M: chỉ thêm 9 thương hiệu, dữ liệu cũ giữ nguyên', async () => {
    await loadOldCatalog();
    await ProductModel.updateOne({}, { $set: { name: 'Admin đã sửa', soldCount: 7 } });
    const products = await ProductModel.find().sort({ _id: 1 }).lean();
    const variants = await ProductVariantModel.find().sort({ _id: 1 }).lean();

    await seedService.run();

    expect(await ProductModel.countDocuments()).toBe(products.length + MORE_PRODUCTS);
    const ids = products.map((p) => p._id);
    expect(await ProductModel.find({ _id: ids }).sort({ _id: 1 }).lean()).toEqual(products);
    expect(await ProductVariantModel.find({ productId: ids }).sort({ _id: 1 }).lean()).toEqual(
      variants
    );
  }, 60_000);

  it('CSDL không dùng danh mục H&M thì không thêm gì', async () => {
    await createProduct();
    await seedService.run();
    expect(await ProductModel.countDocuments()).toBe(1);
  });

  it('đổi danh mục bằng CATALOG_SEED_LOCATION thì chỉ nạp đúng danh mục đó', async () => {
    const dir = await mkdtemp(path.join(tmpdir(), 'danh-muc-'));
    try {
      const { products } = JSON.parse(await readFile(seedLocation(), 'utf8'));
      env.CATALOG_SEED_LOCATION = path.join(dir, 'rieng.json');
      await writeFile(
        env.CATALOG_SEED_LOCATION,
        JSON.stringify({ products: products.slice(0, 2) })
      );
      await seedService.run();
      await seedService.run();
      expect(await ProductModel.countDocuments()).toBe(2);
    } finally {
      await rm(dir, { recursive: true });
    }
  });

  it('lỗi giữa chừng khi thêm thương hiệu: quay lui, không làm sập, lần sau nạp lại đủ', async () => {
    await loadOldCatalog();
    vi.spyOn(variantRepository, 'insertMany').mockRejectedValueOnce(new Error('mất kết nối'));
    await seedService.run();
    expect(await ProductModel.countDocuments()).toBe(3);
    expect(await BrandModel.countDocuments()).toBe(1);

    await seedService.run();
    expect(await ProductModel.countDocuments()).toBe(3 + MORE_PRODUCTS);
  }, 60_000);
});
