import { useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router';
import EmptyState from '../components/EmptyState';
import Icon from '../components/Icon';
import { BagArt } from '../components/OrderArt';
import OrderContent from '../components/OrderContent';
import OrderItemReview from '../components/OrderItemReview';
import OrderTimeline from '../components/OrderTimeline';
import { useApiData } from '../hooks/useApiData';
import { useAuth } from '../hooks/useAuth';
import { useConfirm } from '../hooks/useConfirm';
import { useToast } from '../hooks/useToast';
import { getErrorMessage } from '../services/errorMessage';
import { canInvoice } from '../services/invoice';
import { cancelOrder, getOrder } from '../services/orderApi';
import { getPendingReviews } from '../services/reviewApi';
import { goToVnPay } from '../services/vnpayRedirect';
import { formatDateTime, ORDER_STATUS_ICONS, ORDER_STATUS_LABELS } from '../services/orderLabels';

const ORDER_ID_PATTERN = /^\d{1,18}$/;

/**
 * Trang chi tiết đơn hàng /orders/:id (US-11, US-20): tiến trình đơn, sản phẩm và giá như lúc mua (BR-15), người
 * nhận và địa chỉ lúc đặt (BR-29), nút tự hủy khi đơn còn Chờ xử lý hoặc Đang xử lý (BR-13). Đơn
 * Đã giao: nút đánh giá từng sản phẩm ở dòng đơn, mở hộp thoại (US-15).
 */
function OrderDetailPage() {
  const { id } = useParams();
  if (!ORDER_ID_PATTERN.test(id)) return <OrderNotFound />;
  return <OrderDetail key={id} id={id} />;
}

function OrderDetail({ id }) {
  const location = useLocation();
  const { data, error, loading, reload } = useApiData(id, getOrder);
  // Đơn sau khi hủy (backend trả về đơn mới), dùng thay dữ liệu đã tải.
  const [updated, setUpdated] = useState(null);
  const [cancelling, setCancelling] = useState(false);
  const [cancelError, setCancelError] = useState('');
  const [paying, setPaying] = useState(false);
  const navigate = useNavigate();
  const confirm = useConfirm();
  const showToast = useToast();
  const order = updated ?? data;
  const { user } = useAuth();
  const delivered = order?.status === 'DELIVERED';
  const pending = useApiData(delivered ? `pending-reviews:${user.id}` : null, getPendingReviews);
  // Sản phẩm vừa đánh giá ở trang này, để nút đổi thành "Sửa đánh giá" mà không tải lại.
  const [reviewedIds, setReviewedIds] = useState([]);

  if (loading) return <p className="muted">Đang tải đơn hàng...</p>;
  if (error) {
    if (error.response?.status === 404) return <OrderNotFound />;
    return (
      <div className="alert alert-error">
        <p>{getErrorMessage(error, 'Không tải được đơn hàng')}</p>
        <button type="button" className="btn btn-ghost" onClick={reload}>
          Thử lại
        </button>
      </div>
    );
  }

  const handlePay = async () => {
    setPaying(true);
    await goToVnPay(order.id, navigate);
    setPaying(false);
  };

  const handleCancel = async () => {
    const title = `Hủy đơn #${order.id}?`;
    if (!(await confirm({ title, confirmLabel: 'Hủy đơn', danger: true }))) return;
    setCancelError('');
    setCancelling(true);
    try {
      setUpdated(await cancelOrder(order.id));
      showToast(`Đã hủy đơn #${order.id}`);
    } catch (err) {
      setCancelError(getErrorMessage(err, 'Không hủy được đơn hàng'));
    } finally {
      setCancelling(false);
    }
  };

  return (
    <div className="order-page">
      <Link to="/orders" className="order-back">
        <Icon name="arrow" size={16} />
        Quay lại danh sách
      </Link>
      <header className="order-head">
        <BagArt className="order-head-bag" sparkle={false} />
        <div>
          <h1>Chi tiết đơn hàng #{order.id}</h1>
          <p className="order-head-times">
            <span>
              <Icon name="calendar" size={16} />
              Đặt lúc: {formatDateTime(order.createdAt).replace(' ', ' • ')}
            </span>
            {order.updatedAt && order.updatedAt !== order.createdAt && (
              <span>
                <Icon name="refresh" size={16} />
                Cập nhật: {formatDateTime(order.updatedAt).replace(' ', ' • ')}
              </span>
            )}
          </p>
        </div>
        <span className={`status status-${order.status.toLowerCase()}`}>
          <Icon name={ORDER_STATUS_ICONS[order.status]} size={18} />
          {ORDER_STATUS_LABELS[order.status]}
        </span>
      </header>

      <OrderTimeline order={order} />

      <OrderContent
        order={order}
        itemAction={
          delivered
            ? reviewAction(order.items, pending.data, reviewedIds, setReviewedIds)
            : undefined
        }
      >
        {location.state?.paymentError && !paying && (
          <p className="alert alert-error" role="alert">
            {location.state.paymentError}
          </p>
        )}
        {cancelError && (
          <p className="alert alert-error" role="alert">
            {cancelError}
          </p>
        )}
        {(order.cancellable || order.paymentDeadline || canInvoice(order)) && (
          <div className="order-actions">
            {canInvoice(order) && (
              <Link to={`/orders/${order.id}/invoice`} className="btn btn-ghost btn-lg">
                <Icon name="receipt" />
                Xuất hóa đơn
              </Link>
            )}
            {order.cancellable && (
              <button
                type="button"
                className="btn btn-danger btn-lg"
                disabled={cancelling}
                onClick={handleCancel}
              >
                {cancelling ? 'Đang hủy...' : 'Hủy đơn hàng'}
              </button>
            )}
            {order.paymentDeadline && (
              <button
                type="button"
                className="btn btn-primary btn-lg"
                disabled={paying}
                onClick={handlePay}
              >
                <Icon name="card" />
                {paying ? 'Đang mở VNPay...' : 'Thanh toán qua VNPay'}
              </button>
            )}
          </div>
        )}
      </OrderContent>
      {(order.status === 'SHIPPING' || order.status === 'DELIVERED') && (
        <p className="muted small">
          Đơn hàng đã rời kho nên không thể tự hủy. Hãy liên hệ cửa hàng nếu cần hỗ trợ.
        </p>
      )}
    </div>
  );
}

function OrderNotFound() {
  return (
    <EmptyState icon="receipt">
      <h1>Không tìm thấy đơn hàng</h1>
      <Link to="/orders" className="btn btn-ghost">
        Xem đơn hàng của tôi
      </Link>
    </EmptyState>
  );
}

/**
 * Đơn Đã giao: nút đánh giá dưới dòng đầu tiên của mỗi sản phẩm (đơn có thể có nhiều phân loại của
 * cùng sản phẩm, mà mỗi sản phẩm chỉ có 1 đánh giá, BR-18). Chưa tải xong danh sách chờ đánh giá thì
 * chưa hiện nút, để không hiện sai "Sửa đánh giá".
 */
function reviewAction(items, pendingData, reviewedIds, setReviewedIds) {
  if (!pendingData) return undefined;
  const pendingIds = new Set(pendingData.items.map((item) => item.productId));
  const firstLine = new Map();
  for (const item of items) {
    if (!firstLine.has(item.productId)) firstLine.set(item.productId, item.variantId);
  }
  return function ReviewAction(item) {
    if (firstLine.get(item.productId) !== item.variantId) return null;
    return (
      <OrderItemReview
        item={item}
        pending={pendingIds.has(item.productId) && !reviewedIds.includes(item.productId)}
        onSaved={() => setReviewedIds((ids) => [...ids, item.productId])}
      />
    );
  };
}

export default OrderDetailPage;
