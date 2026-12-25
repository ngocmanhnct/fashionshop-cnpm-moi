import { labels } from '../i18n';

// Nhãn của trạng thái đơn hàng (BR-12) và phương thức thanh toán.

export const ORDER_STATUS_LABELS = labels('order.status', [
  'PENDING',
  'PROCESSING',
  'SHIPPING',
  'DELIVERED',
  'CANCELLED',
]);

/** Đơn còn việc cho Quản trị viên: chưa kết thúc, hoặc hoàn tiền tự động thất bại (BR-28). */
export function needsHandling(status, refundStatus) {
  return !['DELIVERED', 'CANCELLED'].includes(status) || refundStatus === 'FAILED';
}

export const PAYMENT_METHOD_LABELS = labels('payment.method', ['COD', 'ONLINE']);

// Ngày/tháng/năm và giờ 24 tiếng ở cả 2 ngôn ngữ.
const DATE = new Intl.DateTimeFormat('vi-VN', {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
});
const TIME = new Intl.DateTimeFormat('vi-VN', { hour: '2-digit', minute: '2-digit' });

/** Thời điểm backend trả về (LocalDateTime, giờ máy chủ) dạng "21/10/2026 14:05". */
export function formatDateTime(value) {
  if (!value) return '—';
  const date = new Date(value);
  return `${DATE.format(date)} ${TIME.format(date)}`;
}

export const PAYMENT_STATUS_LABELS = labels('payment.status', ['PENDING', 'PAID', 'FAILED']);

export const REFUND_STATUS_LABELS = labels('payment.refundStatus', [
  'PROCESSING',
  'COMPLETED',
  'FAILED',
]);
