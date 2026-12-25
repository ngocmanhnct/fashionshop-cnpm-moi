import { z } from 'zod';
import { coded } from '../../core/http/error-codes.js';
import { nonBlank } from '../../core/http/schemas.js';

export const nameSchema = z.object({
  name: nonBlank(coded('NAME_REQUIRED', 'Tên không được để trống')).refine((v) => v.length <= 100, {
    message: coded('NAME_TOO_LONG', 'Tên tối đa 100 ký tự'),
  }),
});

const maxLen = (n: number, message: string) => z.string().max(n, { message }).nullish();

/** Giá cao nhất của một biến thể; chặn số gõ thừa chữ số. */
export const MAX_PRICE = 1_000_000_000;

/** Ảnh ở địa chỉ web hoặc trong thư mục public của frontend, không nhận "javascript:"... */
const IMAGE_URL = /^(https?:\/\/|\/).+$/;

export const variantSchema = z.object({
  option1Value: maxLen(100, coded('OPTION_TOO_LONG', 'Giá trị phân loại tối đa 100 ký tự')),
  option2Value: maxLen(100, coded('OPTION_TOO_LONG', 'Giá trị phân loại tối đa 100 ký tự')),
  price: z
    .number({ error: coded('PRICE_REQUIRED', 'Giá không được để trống') })
    .int({ message: coded('PRICE_INVALID', 'Giá không hợp lệ') })
    .positive({ message: coded('PRICE_NOT_POSITIVE', 'Giá phải lớn hơn 0') })
    .max(MAX_PRICE, { message: coded('PRICE_TOO_HIGH', 'Giá tối đa 1.000.000.000đ') }),
  stock: z
    .number({ error: coded('STOCK_REQUIRED', 'Tồn kho không được để trống') })
    .int({ message: coded('STOCK_INVALID', 'Tồn kho không hợp lệ') })
    .nonnegative({ message: coded('STOCK_NEGATIVE', 'Tồn kho không được âm') }),
  skuCode: maxLen(50, coded('SKU_TOO_LONG', 'Mã SKU tối đa 50 ký tự')),
});
export type VariantRequest = z.infer<typeof variantSchema>;

const productBase = {
  name: nonBlank(coded('PRODUCT_NAME_REQUIRED', 'Tên sản phẩm không được để trống')).refine(
    (v) => v.length <= 255,
    {
      message: coded('PRODUCT_NAME_TOO_LONG', 'Tên sản phẩm tối đa 255 ký tự'),
    }
  ),
  description: z.string().nullish(),
  variationName1: maxLen(
    50,
    coded('VARIATION_NAME_TOO_LONG', 'Tên tầng phân loại tối đa 50 ký tự')
  ),
  variationName2: maxLen(
    50,
    coded('VARIATION_NAME_TOO_LONG', 'Tên tầng phân loại tối đa 50 ký tự')
  ),
  categoryId: z.number({ error: coded('CATEGORY_REQUIRED', 'Phải chọn danh mục') }).int(),
  brandId: z.number().int().nullish(),
  imageUrls: z
    .array(
      nonBlank(coded('IMAGE_URL_REQUIRED', 'Đường dẫn ảnh không được để trống'))
        .refine((v) => v.length <= 500, {
          message: coded('IMAGE_URL_TOO_LONG', 'Đường dẫn ảnh tối đa 500 ký tự'),
        })
        .refine((v) => IMAGE_URL.test(v), {
          message: coded(
            'IMAGE_URL_INVALID',
            'Đường dẫn ảnh phải bắt đầu bằng https://, http:// hoặc /'
          ),
        })
    )
    .nullish(),
};

export const productCreateSchema = z.object({
  ...productBase,
  variants: z
    .array(variantSchema, {
      error: coded('VARIANT_REQUIRED', 'Sản phẩm phải có ít nhất 1 biến thể'),
    })
    .min(1, { message: coded('VARIANT_REQUIRED', 'Sản phẩm phải có ít nhất 1 biến thể') }),
});
export type ProductCreateRequest = z.infer<typeof productCreateSchema>;

export const productUpdateSchema = z.object(productBase);
export type ProductUpdateRequest = z.infer<typeof productUpdateSchema>;
