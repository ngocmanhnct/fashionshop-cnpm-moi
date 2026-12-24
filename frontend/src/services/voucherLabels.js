import { formatPrice } from './format';

// Nhãn tiếng Việt cho mã giảm giá (US-21).

/** Mức giảm: "Giảm 10%, tối đa 20.000 ₫" hoặc "Giảm 30.000 ₫". */
export function describeDiscount(voucher) {
  if (voucher.discountType === 'PERCENT') {
    const cap = voucher.maxDiscountAmount
      ? `, tối đa ${formatPrice(voucher.maxDiscountAmount)}`
      : '';
    return `Giảm ${voucher.discountValue}%${cap}`;
  }
  return `Giảm ${formatPrice(voucher.discountValue)}`;
}
