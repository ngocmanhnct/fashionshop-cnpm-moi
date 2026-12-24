import { formatPrice } from './format';

// Nhãn tiếng Việt cho mã giảm giá (US-21, US-22).

/** Tình trạng mã do backend tính theo giờ Việt Nam. */
export const VOUCHER_STATUS_LABELS = {
  ACTIVE: 'Đang áp dụng',
  SCHEDULED: 'Chưa tới ngày',
  EXPIRED: 'Đã hết hạn',
  USED_UP: 'Đã hết lượt',
  DISABLED: 'Đã ngừng',
};

// Mỗi tình trạng 1 màu: xanh lá, xanh dương, đỏ, vàng (màu gốc của .status), xám (đã ngừng).
const STATUS_CLASS = {
  ACTIVE: 'status status-active',
  SCHEDULED: 'status status-scheduled',
  EXPIRED: 'status status-expired',
  USED_UP: 'status',
};

/** Lớp CSS của nhãn tình trạng mã. */
export function voucherStatusClass(status) {
  return STATUS_CLASS[status] ?? 'status status-muted';
}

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

/** Số lượt: "3 / 100 lượt" hoặc "3 lượt (không giới hạn)", kèm giới hạn mỗi khách. */
export function describeUsage(voucher) {
  const total =
    voucher.usageLimitTotal == null
      ? `${voucher.usedCount} lượt (không giới hạn)`
      : `${voucher.usedCount} / ${voucher.usageLimitTotal} lượt`;
  return voucher.usageLimitPerAccount == null
    ? total
    : `${total}, mỗi khách ${voucher.usageLimitPerAccount}`;
}
