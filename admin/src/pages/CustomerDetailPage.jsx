import { useState } from 'react';
import { Link, useParams } from 'react-router';
import CustomerSummary from '../components/CustomerSummary';
import DetailTrigger from '../components/DetailTrigger';
import OrderDetailModal from '../components/OrderDetailModal';
import Pagination from '../components/Pagination';
import SegmentBadge from '../components/SegmentBadge';
import { useApiData } from '../hooks/useApiData';
import { t } from '../i18n';
import { getCustomer, getCustomerOrders } from '../services/customerAdminApi';
import { getErrorMessage } from '../services/errorMessage';
import { formatPrice } from '../services/format';
import {
  formatDateTime,
  ORDER_STATUS_LABELS,
  PAYMENT_METHOD_LABELS,
} from '../services/orderLabels';
import { rowNumber } from '../services/paging';

const ACCOUNT_ID_PATTERN = /^\d{1,18}$/;

/**
 * Trang quản trị /customers/:id (US-18, US-19): thông tin khách, thống kê đơn, nhóm hiện tại
 * kèm 3 chỉ số R, F, M mà mô hình dùng để phân nhóm, và lịch sử đơn hàng.
 */
function CustomerDetailPage() {
  const { id } = useParams();
  if (!ACCOUNT_ID_PATTERN.test(id)) return <CustomerNotFound />;
  return <CustomerDetail key={id} id={id} />;
}

function CustomerDetail({ id }) {
  const { data: customer, error, loading, reload } = useApiData(id, getCustomer);

  if (loading) return <p className="muted">{t('customer.loading')}</p>;
  if (error) {
    if (error.response?.status === 404) return <CustomerNotFound />;
    return (
      <div className="alert alert-error">
        <p>{getErrorMessage(error, t('customer.detailError'))}</p>
        <button type="button" className="btn btn-ghost" onClick={reload}>
          {t('common.retry')}
        </button>
      </div>
    );
  }

  return (
    <div className="narrow-page">
      <div className="order-card-head">
        <h1>{customer.fullName}</h1>
        <SegmentBadge segment={customer.segment} />
      </div>
      <CustomerSummary customer={customer} />

      <section className="checkout-section">
        <h2>{t('customer.orderHistory')}</h2>
        <CustomerOrders id={id} />
      </section>
    </div>
  );
}

/** Đơn hàng của khách, mới nhất trước. */
function CustomerOrders({ id }) {
  const [page, setPage] = useState(0);
  const { data, lastData, error, loading, reload } = useApiData(`${id}:${page}`, () =>
    getCustomerOrders(id, page)
  );
  const result = data ?? lastData;

  if (error) {
    return (
      <div className="alert alert-error">
        <p>{getErrorMessage(error, t('customer.ordersError'))}</p>
        <button type="button" className="btn btn-ghost" onClick={reload}>
          {t('common.retry')}
        </button>
      </div>
    );
  }
  if (!result) return loading ? <p className="muted">{t('common.loading')}</p> : null;
  if (result.totalElements === 0) return <p className="muted">{t('customer.noOrders')}</p>;

  return (
    <>
      <table className="table">
        <thead>
          <tr>
            <th className="stt">{t('common.index')}</th>
            <th>{t('order.id')}</th>
            <th>{t('order.placedAt')}</th>
            <th>{t('product.products')}</th>
            <th>{t('order.amount')}</th>
            <th>{t('order.statusTitle')}</th>
          </tr>
        </thead>
        <tbody>
          {result.content.map((o, index) => (
            <tr key={o.id}>
              <td className="stt">{rowNumber(result.page, index)}</td>
              <td>
                <DetailTrigger detail={OrderDetailModal} id={o.id}>
                  #{o.id}
                </DetailTrigger>
              </td>
              <td>{formatDateTime(o.createdAt)}</td>
              <td>
                {o.firstProductName}
                {o.itemCount > 1 && (
                  <span className="muted small">
                    {' '}
                    {t('order.moreItems', { count: o.itemCount - 1 })}
                  </span>
                )}
              </td>
              <td>
                {formatPrice(o.total)}
                <div className="muted small">{PAYMENT_METHOD_LABELS[o.paymentMethod]}</div>
              </td>
              <td>
                <span className={`status status-${o.status.toLowerCase()}`}>
                  {ORDER_STATUS_LABELS[o.status]}
                </span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <Pagination page={result.page} totalPages={result.totalPages} onChange={setPage} />
    </>
  );
}

function CustomerNotFound() {
  return (
    <div className="empty-state">
      <h1>{t('customer.notFound')}</h1>
      <Link to="/customers" className="btn btn-ghost">
        {t('customer.list')}
      </Link>
    </div>
  );
}

export default CustomerDetailPage;
