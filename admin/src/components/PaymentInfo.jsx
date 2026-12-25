import { Trans } from 'react-i18next';
import { fromServer, t } from '../i18n';
import { formatPrice } from '../services/format';
import {
  formatDateTime,
  PAYMENT_STATUS_LABELS,
  REFUND_STATUS_LABELS,
} from '../services/orderLabels';

/**
 * Trạng thái thanh toán online (US-10, BR-34) và hoàn tiền (BR-28) của một đơn. Đơn COD không có
 * gì để hiện. Hoàn tiền thất bại thì hiện lý do (lỗi kỹ thuật).
 * children là nút thao tác (xác nhận hoàn tiền thủ công).
 */
function PaymentInfo({ order, children }) {
  if (order.paymentMethod !== 'ONLINE' && !order.refund) return null;
  return (
    <section className="checkout-section">
      <h2>{t('payment.vnpay')}</h2>
      <p>
        {PAYMENT_STATUS_LABELS[order.paymentStatus]}
        {order.paidAt && (
          <span className="muted small">
            {' '}
            {t('payment.paidAt', { paidAt: formatDateTime(order.paidAt) })}
          </span>
        )}
      </p>
      {order.paymentDeadline && (
        <p className="muted small">
          {t('payment.deadline', { paymentDeadline: formatDateTime(order.paymentDeadline) })}
        </p>
      )}
      {order.refund && (
        <div className={`refund-box refund-${order.refund.status.toLowerCase()}`}>
          <p>
            <Trans
              i18nKey="payment.refund"
              values={{
                status: REFUND_STATUS_LABELS[order.refund.status],
                amount: formatPrice(order.refund.amount),
              }}
              components={{ b: <strong /> }}
            />
            {order.refund.completedAt && ` · ${formatDateTime(order.refund.completedAt)}`}
          </p>
          {order.refund.failureReason && (
            <p className="muted small">
              {fromServer(
                `error.${order.refund.failureCode}`,
                order.refund.failureReason,
                order.refund.failureParams
              )}
            </p>
          )}
        </div>
      )}
      {children}
    </section>
  );
}

export default PaymentInfo;
