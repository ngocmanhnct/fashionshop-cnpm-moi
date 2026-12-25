import { labels, t } from '../i18n';
import { formatPrice } from './format';

// Nhãn cho mã giảm giá (US-21, US-22).

/** Tình trạng mã do backend tính theo giờ Việt Nam. */
export const VOUCHER_STATUS_LABELS = labels('voucher.status', [
  'ACTIVE',
  'SCHEDULED',
  'EXPIRED',
  'USED_UP',
  'DISABLED',
]);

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
export function describeDiscount({ discountType, discountValue, maxDiscountAmount }) {
  if (discountType !== 'PERCENT') {
    return t('voucher.amountOff', { amount: formatPrice(discountValue) });
  }
  return maxDiscountAmount
    ? t('voucher.percentOffMax', { value: discountValue, max: formatPrice(maxDiscountAmount) })
    : t('voucher.percentOff', { value: discountValue });
}

/** Số lượt: "3 / 100 lượt" hoặc "3 lượt (không giới hạn)", kèm giới hạn mỗi khách. */
export function describeUsage({ usedCount, usageLimitTotal, usageLimitPerAccount }) {
  const uses =
    usageLimitTotal == null
      ? t('voucher.usesUnlimited', { used: usedCount })
      : t('voucher.uses', { used: usedCount, total: usageLimitTotal });
  return usageLimitPerAccount == null
    ? uses
    : t('voucher.usesEach', { uses, limit: usageLimitPerAccount });
}
