import { z } from 'zod';
import { coded } from '../../core/http/error-codes.js';
import { intQuery, nonBlank } from '../../core/http/schemas.js';
import { cartItemSchema, MAX_QUANTITY } from '../cart/cart.schemas.js';
import { ORDER_STATUSES } from './order.model.js';

export const placeOrderSchema = z.object({
  idempotencyKey: nonBlank('Thiếu mã định danh lần đặt hàng').refine(
    (v) => v.length >= 8 && v.length <= 100,
    { message: 'Mã định danh lần đặt hàng dài 8 đến 100 ký tự' }
  ),
  paymentMethod: z.enum(['ONLINE', 'COD'], { error: 'Chưa chọn phương thức thanh toán' }),
  addressId: z.number({ error: 'Chưa chọn địa chỉ giao hàng' }).int(),
  expectedTotal: z.number({ error: 'Thiếu tổng tiền đã xem' }).int().nonnegative(),
  voucherCode: z.string().max(50, { message: 'Mã giảm giá tối đa 50 ký tự' }).nullish(),
  /** "Mua ngay": đặt đúng món này thay cho giỏ hàng, giỏ giữ nguyên. */
  buyNow: cartItemSchema.nullish(),
});
export type PlaceOrderRequest = z.infer<typeof placeOrderSchema>;

/** Xem trước đơn "mua ngay". */
export const buyNowQuerySchema = z.object({
  variantId: intQuery,
  quantity: intQuery.min(1).max(MAX_QUANTITY),
});

export const orderStatusSchema = z.object({
  status: z.enum(ORDER_STATUSES, { error: coded('ORDER_STATUS_REQUIRED', 'Chọn trạng thái mới') }),
});
