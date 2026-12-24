import { Link } from 'react-router';
import { useApiData } from '../hooks/useApiData';
import { getAdminOrder } from '../services/orderAdminApi';
import {
  formatDateTime,
  needsHandling,
  ORDER_STATUS_LABELS,
  PAYMENT_METHOD_LABELS,
} from '../services/orderLabels';
import DetailModal from './DetailModal';
import OrderContent from './OrderContent';
import PaymentInfo from './PaymentInfo';

/** Hộp xem chi tiết đơn hàng; đổi trạng thái, hủy đơn, xác nhận hoàn tiền làm ở trang /orders/:id. */
function OrderDetailModal({ id, onClose }) {
  const request = useApiData(String(id), getAdminOrder);
  const detail = request.data;
  const order = detail?.order;
  return (
    <DetailModal
      title={`Đơn #${id}`}
      badge={
        order && (
          <span className={`status status-${order.status.toLowerCase()}`}>
            {ORDER_STATUS_LABELS[order.status]}
          </span>
        )
      }
      request={request}
      onClose={onClose}
      actions={
        order &&
        needsHandling(order.status, order.refund?.status) && (
          <Link to={`/orders/${id}`} className="btn btn-primary">
            Xử lý đơn
          </Link>
        )
      }
    >
      {order && (
        <>
          <p className="muted small">
            Đặt lúc {formatDateTime(order.createdAt)} · {PAYMENT_METHOD_LABELS[order.paymentMethod]}{' '}
            · Cập nhật {formatDateTime(order.updatedAt)}
          </p>
          <section className="checkout-section">
            <h2>Khách hàng</h2>
            <p>
              <strong>{detail.customerName}</strong> · {detail.customerEmail}
            </p>
          </section>
          <OrderContent order={order} />
          <PaymentInfo order={order} />
        </>
      )}
    </DetailModal>
  );
}

export default OrderDetailModal;
