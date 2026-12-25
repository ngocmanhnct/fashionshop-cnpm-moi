import { useState } from 'react';
import { Link, useParams } from 'react-router';
import CustomerDetailModal from '../components/CustomerDetailModal';
import DetailTrigger from '../components/DetailTrigger';
import OrderContent from '../components/OrderContent';
import PaymentInfo from '../components/PaymentInfo';
import { useApiData } from '../hooks/useApiData';
import { useConfirm } from '../hooks/useConfirm';
import { useToast } from '../hooks/useToast';
import { t } from '../i18n';
import { getErrorMessage } from '../services/errorMessage';
import {
  changeOrderStatus,
  completeRefundManually,
  getAdminOrder,
} from '../services/orderAdminApi';
import {
  formatDateTime,
  ORDER_STATUS_LABELS,
  PAYMENT_METHOD_LABELS,
} from '../services/orderLabels';

const ORDER_ID_PATTERN = /^\d{1,18}$/;

/**
 * Trang quản trị /orders/:id (US-17): chi tiết đơn, chuyển sang trạng thái kế tiếp (BR-12)
 * hoặc hủy đơn thay khách khi đơn chưa Đã giao (BR-13), có hoàn tồn kho (BR-16).
 */
function OrderAdminDetailPage() {
  const { id } = useParams();
  if (!ORDER_ID_PATTERN.test(id)) return <AdminOrderNotFound />;
  return <AdminOrderDetail key={id} id={id} />;
}

function AdminOrderDetail({ id }) {
  const { data, error, loading, reload } = useApiData(id, getAdminOrder);
  // Đơn sau khi đổi trạng thái (backend trả về bản mới), dùng thay dữ liệu đã tải.
  const [updated, setUpdated] = useState(null);
  const [saving, setSaving] = useState(false);
  const confirm = useConfirm();
  const showToast = useToast();
  const [actionError, setActionError] = useState('');
  const detail = updated ?? data;

  if (loading) return <p className="muted">{t('order.loading')}</p>;
  if (error) {
    if (error.response?.status === 404) return <AdminOrderNotFound />;
    return (
      <div className="alert alert-error">
        <p>{getErrorMessage(error, t('order.loadError'))}</p>
        <button type="button" className="btn btn-ghost" onClick={reload}>
          {t('common.retry')}
        </button>
      </div>
    );
  }

  const { order } = detail;

  const handleChange = async (status) => {
    const question =
      status === 'CANCELLED'
        ? {
            title: t('order.cancelQuestion', { id: order.id }),
            message: t('order.cancelNote'),
            confirmLabel: t('order.cancel'),
            danger: true,
          }
        : {
            title: t('order.moveQuestion', { id: order.id, status: ORDER_STATUS_LABELS[status] }),
            confirmLabel: t('order.move'),
          };
    if (!(await confirm(question))) return;
    setActionError('');
    setSaving(true);
    try {
      setUpdated(await changeOrderStatus(order.id, status));
      showToast(
        status === 'CANCELLED'
          ? t('order.cancelled', { id: order.id })
          : t('order.moved', { id: order.id, status: ORDER_STATUS_LABELS[status] })
      );
    } catch (err) {
      setActionError(getErrorMessage(err, t('order.changeError')));
    } finally {
      setSaving(false);
    }
  };

  const handleCompleteRefund = async () => {
    const question = {
      title: t('payment.manualQuestion', { id: order.id }),
      message: t('payment.manualNote'),
      confirmLabel: t('payment.manualConfirm'),
      cancelLabel: t('payment.manualNotYet'),
    };
    if (!(await confirm(question))) return;
    setActionError('');
    setSaving(true);
    try {
      setUpdated(await completeRefundManually(order.id));
      showToast(t('payment.manualDone', { id: order.id }));
    } catch (err) {
      setActionError(getErrorMessage(err, t('payment.manualError')));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="narrow-page">
      <div className="order-card-head">
        <h1>{t('order.title', { id: order.id })}</h1>
        <span className={`status status-${order.status.toLowerCase()}`}>
          {ORDER_STATUS_LABELS[order.status]}
        </span>
      </div>
      <p className="muted small">
        {t('order.summary', {
          createdAt: formatDateTime(order.createdAt),
          paymentMethod: PAYMENT_METHOD_LABELS[order.paymentMethod],
          updatedAt: formatDateTime(order.updatedAt),
        })}
      </p>

      <section className="checkout-section">
        <h2>{t('customer.customer')}</h2>
        <p>
          <DetailTrigger detail={CustomerDetailModal} id={detail.customerId}>
            <strong>{detail.customerName}</strong>
          </DetailTrigger>{' '}
          · {detail.customerEmail}
        </p>
      </section>

      <OrderContent order={order} productDetail />

      <PaymentInfo order={order}>
        {order.refund?.status === 'FAILED' && (
          <button
            type="button"
            className="btn btn-ghost"
            disabled={saving}
            onClick={handleCompleteRefund}
          >
            {t('payment.manualButton')}
          </button>
        )}
      </PaymentInfo>

      {actionError && (
        <p className="alert alert-error" role="alert">
          {actionError}
        </p>
      )}
      <div className="order-actions">
        {detail.nextStatus && (
          <button
            type="button"
            className="btn btn-primary"
            disabled={saving}
            onClick={() => handleChange(detail.nextStatus)}
          >
            {t('order.moveTo', { nextStatus: ORDER_STATUS_LABELS[detail.nextStatus] })}
          </button>
        )}
        {detail.adminCancellable && (
          <button
            type="button"
            className="btn btn-danger"
            disabled={saving}
            onClick={() => handleChange('CANCELLED')}
          >
            {t('order.cancel')}
          </button>
        )}
        {!detail.nextStatus && detail.adminCancellable && order.paymentStatus === 'PENDING' && (
          <p className="muted small">{t('order.waitingPayment')}</p>
        )}
        {!detail.nextStatus && !detail.adminCancellable && (
          <p className="muted small">{t('order.finished')}</p>
        )}
      </div>
    </div>
  );
}

function AdminOrderNotFound() {
  return (
    <div className="empty-state">
      <h1>{t('order.notFound')}</h1>
      <Link to="/orders" className="btn btn-ghost">
        {t('order.list')}
      </Link>
    </div>
  );
}

export default OrderAdminDetailPage;
