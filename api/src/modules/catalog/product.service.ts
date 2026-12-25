import { nextId } from '../../core/db/counters.js';
import { withTransaction } from '../../core/db/transaction.js';
import { coded } from '../../core/http/error-codes.js';
import { ConflictError, InvalidRequestError, NotFoundError } from '../../core/http/errors.js';
import { type Page, pageOf } from '../../core/http/page.js';
import { escapeRegex, fold, nfc, searchText } from '../../core/text/normalize.js';
import { now } from '../../core/time/clock.js';
import { isDuplicateKey } from '../auth/auth.service.js';
import type { Product, ProductVariant } from './catalog.model.js';
import {
  productRepository,
  type ProductSortSpec,
  taxonomyRepository,
  variantRepository,
} from './catalog.repository.js';
import type {
  ProductCreateRequest,
  ProductUpdateRequest,
  VariantRequest,
} from './catalog.schemas.js';
import { labelOf, toProductResponse, toSummary, toVariantResponse } from './product.mapper.js';
import { taxonomyService } from './taxonomy.service.js';

export const ADMIN_PRODUCT_SORTS = [
  'NEWEST',
  'PRICE_ASC',
  'PRICE_DESC',
  'STOCK_ASC',
  'STOCK_DESC',
] as const;
export type AdminProductSort = (typeof ADMIN_PRODUCT_SORTS)[number];

/** Giá xếp theo giá thấp nhất như cửa hàng; bằng nhau thì sản phẩm mới trước để chia trang ổn định. */
const SORTS: Record<AdminProductSort, ProductSortSpec> = {
  NEWEST: { _id: -1 },
  PRICE_ASC: { minPrice: 1, _id: -1 },
  PRICE_DESC: { minPrice: -1, _id: -1 },
  STOCK_ASC: { totalStock: 1, _id: -1 },
  STOCK_DESC: { totalStock: -1, _id: -1 },
};

const skuTaken = (sku: string) =>
  new ConflictError(`Mã SKU ${sku} đã được dùng cho biến thể khác`, {
    code: 'SKU_TAKEN',
    params: { sku },
  });
const optionRequired = (tier: string | null) =>
  new InvalidRequestError(`Phải nhập giá trị cho tầng phân loại "${tier}"`, {
    code: 'OPTION_REQUIRED',
    params: { tier },
  });
const SKU_IN_USE = coded('SKU_IN_USE', 'Mã SKU đã được dùng cho biến thể khác');
const OPTIONS_IN_USE = coded('OPTIONS_IN_USE', 'Sản phẩm đã có biến thể cùng giá trị phân loại');
const SINGLE_VARIANT = coded(
  'SINGLE_VARIANT',
  'Sản phẩm không có phân loại chỉ có đúng 1 biến thể'
);

const blankToNull = (text: string | null | undefined): string | null =>
  text == null || text.trim() === '' ? null : text.trim();

/** Khóa so trùng 1 giá trị phân loại (bỏ dấu, đ → d, không phân biệt hoa thường). */
export const optionKeyOf = (value: string | null) => (value === null ? '' : fold(value));
export const comboKey = (o1: string | null, o2: string | null) =>
  `${optionKeyOf(o1)}|${optionKeyOf(o2)}`;

interface VariationNames {
  first: string | null;
  second: string | null;
  count: number;
}

export function variationNames(first?: string | null, second?: string | null): VariationNames {
  const a = blankToNull(first);
  const b = blankToNull(second);
  if (b !== null && a === null) {
    throw new InvalidRequestError(
      coded('FIRST_VARIATION_MISSING', 'Có tầng phân loại 2 thì phải có tầng phân loại 1')
    );
  }
  if (b !== null && optionKeyOf(a) === optionKeyOf(b)) {
    throw new InvalidRequestError(
      coded('VARIATION_NAMES_SAME', 'Hai tầng phân loại phải có tên khác nhau')
    );
  }
  return { first: a, second: b, count: a === null ? 0 : b === null ? 1 : 2 };
}

function namesOf(p: Product): VariationNames {
  return variationNames(p.variationName1, p.variationName2);
}

/** Giá trị phân loại của biến thể đã chuẩn hóa và khớp số tầng của sản phẩm (BR-05). */
export function checkedOptions(v: VariantRequest, names: VariationNames) {
  const first = blankToNull(v.option1Value);
  const second = blankToNull(v.option2Value);
  if (names.count === 0) {
    if (first !== null || second !== null) {
      throw new InvalidRequestError(
        coded(
          'OPTION_NOT_ALLOWED',
          'Sản phẩm không có phân loại, biến thể không có giá trị phân loại'
        )
      );
    }
    return { first, second };
  }
  if (first === null) {
    throw optionRequired(names.first);
  }
  if (names.count === 1 && second !== null) {
    throw new InvalidRequestError(
      coded(
        'SECOND_OPTION_NOT_ALLOWED',
        'Sản phẩm chỉ có 1 tầng phân loại, không nhập giá trị cho tầng 2'
      )
    );
  }
  if (names.count === 2 && second === null) {
    throw optionRequired(names.second);
  }
  return { first: nfc(first), second: nfc(second) };
}

const normalizeSku = (sku: string | null | undefined) => blankToNull(sku);

/** Tính lại giá, tồn kho tóm tắt trên sản phẩm từ các biến thể. */
export async function refreshProductSummary(productId: number): Promise<void> {
  const variants = await variantRepository.findByProduct(productId);
  await productRepository.update(productId, summaryOf(variants));
}

/** Giá, tồn kho tóm tắt từ danh sách biến thể. */
export function summaryOf(variants: Pick<ProductVariant, 'price' | 'stock'>[]) {
  const prices = variants.map((v) => v.price);
  const totalStock = variants.reduce((sum, v) => sum + v.stock, 0);
  return {
    minPrice: prices.length ? Math.min(...prices) : null,
    maxPrice: prices.length ? Math.max(...prices) : null,
    variantPrices: [...new Set(prices)],
    totalStock,
    inStock: variants.some((v) => v.stock > 0),
    variantCount: variants.length,
  };
}

async function getEntity(id: number): Promise<Product> {
  const p = await productRepository.findById(id);
  if (!p) throw new NotFoundError(coded('PRODUCT_NOT_FOUND', 'Không tìm thấy sản phẩm'));
  return p;
}

async function getActive(id: number): Promise<Product> {
  const p = await getEntity(id);
  if (p.deletedAt)
    throw new ConflictError(coded('PRODUCT_DISCONTINUED', 'Sản phẩm đã ngừng bán, không sửa được'));
  return p;
}

async function response(p: Product) {
  const [category, brand, variants] = await Promise.all([
    taxonomyService.getCategory(p.categoryId),
    p.brandId === null ? null : taxonomyRepository.findBrand(p.brandId),
    variantRepository.findByProduct(p._id),
  ]);
  return toProductResponse(p, category, brand, variants);
}

function uniqueViolation(err: unknown): never {
  if (isDuplicateKey(err)) {
    const message = String((err as Error).message);
    throw new ConflictError(message.includes('optionKey') ? OPTIONS_IN_USE : SKU_IN_USE);
  }
  throw err;
}

/** Quản lý sản phẩm, biến thể cho admin (US-16). Xóa luôn là xóa mềm (BR-36). */
export const productService = {
  async search(
    keyword: string | null,
    categoryId: number | null,
    brandId: number | null,
    includeDeleted: boolean,
    sort: AdminProductSort,
    page: number,
    size: number
  ): Promise<Page<ReturnType<typeof toSummary>>> {
    const filter: Record<string, unknown> = {};
    const k = keyword?.trim();
    if (k) filter.searchName = { $regex: escapeRegex(fold(k)) };
    if (categoryId !== null) filter.categoryId = categoryId;
    if (brandId !== null) filter.brandId = brandId;
    if (!includeDeleted) filter.deletedAt = null;
    const { rows, total } = await productRepository.page(filter, SORTS[sort], page * size, size);
    const names = await lookupNames(rows);
    return pageOf(
      rows.map((p) => toSummary(p, names)),
      page,
      size,
      total
    );
  },

  async get(id: number) {
    return response(await getEntity(id));
  },

  /** Tạo sản phẩm kèm biến thể (BR-05); dùng cả khi nạp danh mục mẫu. */
  async create(request: ProductCreateRequest) {
    const category = await taxonomyService.getCategory(request.categoryId);
    const brand = request.brandId == null ? null : await taxonomyService.getBrand(request.brandId);
    const names = variationNames(request.variationName1, request.variationName2);
    if (names.count === 0 && request.variants.length > 1)
      throw new InvalidRequestError(SINGLE_VARIANT);
    const options = request.variants.map((v) => checkedOptions(v, names));
    const keys = new Set<string>();
    const skus = new Set<string>();
    request.variants.forEach((v, i) => {
      if (keys.has(comboKey(options[i].first, options[i].second))) {
        const label = labelOf(options[i].first, options[i].second);
        throw new ConflictError(`Trùng biến thể ${label}`, {
          code: 'VARIANT_REPEATED',
          params: { label },
        });
      }
      keys.add(comboKey(options[i].first, options[i].second));
      const sku = normalizeSku(v.skuCode);
      if (sku !== null) {
        if (skus.has(sku)) {
          throw new ConflictError(`Trùng mã SKU ${sku}`, { code: 'SKU_REPEATED', params: { sku } });
        }
        skus.add(sku);
      }
    });
    for (const sku of skus) {
      if (await variantRepository.skuTaken(sku)) throw skuTaken(sku);
    }
    const id = await nextId('product');
    const firstVariantId = await nextId('product_variant', request.variants.length);
    const at = now();
    const variants = request.variants.map((v, i) => ({
      _id: firstVariantId + i,
      productId: id,
      option1Value: options[i].first,
      option2Value: options[i].second,
      optionKey: comboKey(options[i].first, options[i].second),
      price: v.price,
      stock: v.stock,
      skuCode: normalizeSku(v.skuCode),
      createdAt: at,
      updatedAt: at,
    }));
    const name = nfc(request.name.trim());
    try {
      await withTransaction(async () => {
        await productRepository.insert({
          _id: id,
          categoryId: category._id,
          brandId: brand?._id ?? null,
          name,
          description: nfc(blankToNull(request.description)),
          variationName1: names.first === null ? null : nfc(names.first),
          variationName2: names.second === null ? null : nfc(names.second),
          imageUrls: request.imageUrls ?? [],
          deletedAt: null,
          searchName: searchText(name),
          categoryRank: await productRepository.countInCategoryBefore(category._id, id),
          ...summaryOf(variants),
          soldCount: 0,
          ratingCount: 0,
          ratingSum: 0,
          ratingAverage: null,
        });
        await variantRepository.insertMany(variants);
      });
    } catch (err) {
      uniqueViolation(err);
    }
    return response((await productRepository.findById(id))!);
  },

  /** Sửa thông tin chung; số tầng phân loại không đổi được (đổi tên tầng thì được). */
  async update(id: number, request: ProductUpdateRequest) {
    const product = await getActive(id);
    const category = await taxonomyService.getCategory(request.categoryId);
    const brand = request.brandId == null ? null : await taxonomyService.getBrand(request.brandId);
    const names = variationNames(request.variationName1, request.variationName2);
    const current = namesOf(product).count;
    if (names.count !== current) {
      throw new ConflictError(
        `Không đổi được số tầng phân loại của sản phẩm đã tạo (đang có ${current} tầng). ` +
          'Muốn phân loại khác thì tạo sản phẩm mới',
        { code: 'VARIATION_COUNT_LOCKED', params: { count: current } }
      );
    }
    const name = nfc(request.name.trim());
    await withTransaction(async () => {
      await productRepository.update(id, {
        categoryId: category._id,
        brandId: brand?._id ?? null,
        name,
        searchName: searchText(name),
        description: nfc(blankToNull(request.description)),
        variationName1: names.first === null ? null : nfc(names.first),
        variationName2: names.second === null ? null : nfc(names.second),
        imageUrls: request.imageUrls ?? [],
        updatedAt: now(),
      });
      if (category._id !== product.categoryId) {
        await productRepository.renumberCategory(product.categoryId);
        await productRepository.renumberCategory(category._id);
      }
    });
    return response((await productRepository.findById(id))!);
  },

  /** Xóa mềm và trả mã SKU của mọi biến thể (BR-36). */
  async delete(id: number) {
    const product = await getEntity(id);
    if (product.deletedAt) return;
    await withTransaction(async () => {
      await productRepository.update(id, { deletedAt: now() });
      await variantRepository.releaseSkus(id);
    });
  },

  async addVariant(productId: number, request: VariantRequest) {
    const product = await getActive(productId);
    const names = namesOf(product);
    if (names.count === 0) throw new ConflictError(SINGLE_VARIANT);
    const options = checkedOptions(request, names);
    await checkOptionFree(productId, options, null);
    const sku = normalizeSku(request.skuCode);
    if (sku !== null && (await variantRepository.skuTaken(sku))) throw skuTaken(sku);
    const at = now();
    const variant = {
      _id: await nextId('product_variant'),
      productId,
      option1Value: options.first,
      option2Value: options.second,
      optionKey: comboKey(options.first, options.second),
      price: request.price,
      stock: request.stock,
      skuCode: sku,
      createdAt: at,
      updatedAt: at,
    };
    try {
      await withTransaction(async () => {
        await variantRepository.insertMany([variant]);
        await refreshProductSummary(productId);
      });
    } catch (err) {
      uniqueViolation(err);
    }
    return toVariantResponse(variant);
  },

  async updateVariant(productId: number, variantId: number, request: VariantRequest) {
    const product = await getActive(productId);
    await findVariant(productId, variantId);
    const options = checkedOptions(request, namesOf(product));
    await checkOptionFree(productId, options, variantId);
    const sku = normalizeSku(request.skuCode);
    if (sku !== null && (await variantRepository.skuTaken(sku, variantId))) {
      throw skuTaken(sku);
    }
    try {
      const updated = await withTransaction(async () => {
        const v = await variantRepository.update(variantId, {
          option1Value: options.first,
          option2Value: options.second,
          optionKey: comboKey(options.first, options.second),
          price: request.price,
          stock: request.stock,
          skuCode: sku,
        });
        await refreshProductSummary(productId);
        return v!;
      });
      return toVariantResponse(updated);
    } catch (err) {
      uniqueViolation(err);
    }
  },

  /** Xóa biến thể; sản phẩm phải còn ít nhất 1, biến thể đã nằm trong giỏ/đơn thì không xóa được. */
  async deleteVariant(productId: number, variantId: number) {
    await getActive(productId);
    await findVariant(productId, variantId);
    const variants = await variantRepository.findByProduct(productId);
    if (variants.length === 1)
      throw new ConflictError(coded('LAST_VARIANT', 'Sản phẩm phải còn ít nhất 1 biến thể'));
    if (await variantInUse(variantId)) {
      throw new ConflictError(
        coded(
          'VARIANT_IN_USE',
          'Biến thể đã có trong giỏ hàng hoặc đơn hàng, không xóa được. Hãy đặt tồn kho về 0'
        )
      );
    }
    await withTransaction(async () => {
      await variantRepository.delete(variantId);
      await refreshProductSummary(productId);
    });
  },
};

async function findVariant(productId: number, variantId: number): Promise<ProductVariant> {
  const v = await variantRepository.findById(variantId);
  if (!v || v.productId !== productId) {
    throw new NotFoundError(coded('VARIANT_NOT_FOUND', 'Không tìm thấy biến thể của sản phẩm'));
  }
  return v;
}

async function checkOptionFree(
  productId: number,
  options: { first: string | null; second: string | null },
  exceptId: number | null
) {
  const key = comboKey(options.first, options.second);
  const taken = (await variantRepository.findByProduct(productId)).some(
    (v) => v._id !== exceptId && v.optionKey === key
  );
  if (taken) {
    const label = labelOf(options.first, options.second);
    throw new ConflictError(`Sản phẩm đã có biến thể ${label}`, {
      code: 'VARIANT_EXISTS',
      params: { label },
    });
  }
}

/** Kiểm tra biến thể đã được tham chiếu (giỏ hàng, đơn hàng); module khác đăng ký qua đây. */
const usageChecks: ((variantId: number) => Promise<boolean>)[] = [];
export function registerVariantUsage(check: (variantId: number) => Promise<boolean>): void {
  usageChecks.push(check);
}
async function variantInUse(variantId: number): Promise<boolean> {
  for (const check of usageChecks) if (await check(variantId)) return true;
  return false;
}

/** Tra tên danh mục, thương hiệu cho 1 danh sách sản phẩm. */
export async function lookupNames(products: Product[]) {
  const [categories, brands] = await Promise.all([
    taxonomyRepository.categoriesByIds([...new Set(products.map((p) => p.categoryId))]),
    taxonomyRepository.brandsByIds([
      ...new Set(products.map((p) => p.brandId).filter((b): b is number => b !== null)),
    ]),
  ]);
  return { categories, brands };
}
