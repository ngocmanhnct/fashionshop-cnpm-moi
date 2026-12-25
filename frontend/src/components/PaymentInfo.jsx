import { formatPrice } from '../services/format';
import {
  formatDateTime,
  PAYMENT_METHOD_LABELS,
  PAYMENT_STATUS_LABELS,
  REFUND_STATUS_LABELS,
} from '../services/orderLabels';
import Icon from './Icon';

const STATUS_CLASS = { PENDING: '', PAID: 'status-delivered', FAILED: 'status-cancelled' };

/** Trạng thái thanh toán để hiện: đơn COD không lưu trạng thái, khách trả tiền lúc nhận hàng. */
function paymentBadge(order) {
  if (order.paymentMethod === 'ONLINE') {
    return {
      label: PAYMENT_STATUS_LABELS[order.paymentStatus],
      className: STATUS_CLASS[order.paymentStatus],
    };
  }
  if (order.status === 'CANCELLED') return null;
  return order.status === 'DELIVERED'
    ? { label: 'Đã thanh toán', className: STATUS_CLASS.PAID }
    : { label: 'Chưa thanh toán', className: STATUS_CLASS.PENDING };
}

/**
 * Phương thức, trạng thái thanh toán (US-10, BR-34) và hoàn tiền (BR-28) của một đơn. Đơn COD đã
 * hủy thì không có trạng thái thanh toán.
 */
function PaymentInfo({ order }) {
  const badge = paymentBadge(order);
  return (
    <section className="order-panel">
      <h2>
        <Icon name="card" size={22} />
        Thông tin thanh toán
      </h2>
      <p className="cart-summary-row">
        <span>Phương thức thanh toán</span>
        <span>{PAYMENT_METHOD_LABELS[order.paymentMethod]}</span>
      </p>
      {badge && (
        <p className="cart-summary-row">
          <span>Trạng thái thanh toán</span>
          <span className={`status ${badge.className}`}>{badge.label}</span>
        </p>
      )}
      {order.paidAt && (
        <p className="cart-summary-row">
          <span>Thanh toán lúc</span>
          <span>{formatDateTime(order.paidAt)}</span>
        </p>
      )}
      {order.paymentDeadline && (
        <p className="muted small">
          Hãy thanh toán trước {formatDateTime(order.paymentDeadline)}, quá hạn đơn sẽ tự hủy.
        </p>
      )}
      {order.refund && (
        <div className={`refund-box refund-${order.refund.status.toLowerCase()}`}>
          <p>
            <strong>{REFUND_STATUS_LABELS[order.refund.status]}</strong>:{' '}
            {formatPrice(order.refund.amount)} về tài khoản đã thanh toán
            {order.refund.completedAt && ` · ${formatDateTime(order.refund.completedAt)}`}
          </p>
          {order.refund.status === 'FAILED' && (
            <p className="muted small">Cửa hàng đang xử lý thủ công và sẽ liên hệ với bạn.</p>
          )}
        </div>
      )}
    </section>
  );
}

export default PaymentInfo;
