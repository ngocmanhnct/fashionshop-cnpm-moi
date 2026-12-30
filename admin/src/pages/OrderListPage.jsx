import { useSearchParams } from 'react-router';
import DetailTrigger from '../components/DetailTrigger';
import OrderDetailModal from '../components/OrderDetailModal';
import Pagination from '../components/Pagination';
import RowAction from '../components/RowAction';
import SearchForm from '../components/SearchForm';
import SearchSelect from '../components/SearchSelect';
import { useApiData } from '../hooks/useApiData';
import { t } from '../i18n';
import { getErrorMessage } from '../services/errorMessage';
import { formatPrice } from '../services/format';
import { searchOrders } from '../services/orderAdminApi';
import {
  formatDateTime,
  needsHandling,
  ORDER_STATUS_LABELS,
  PAYMENT_METHOD_LABELS,
  PAYMENT_STATUS_LABELS,
  REFUND_STATUS_LABELS,
} from '../services/orderLabels';
import { rowNumber } from '../services/paging';

const STATUSES = ['PENDING', 'PROCESSING', 'SHIPPING', 'DELIVERED', 'CANCELLED'];

// Lựa chọn riêng cho đơn hoàn tiền tự động thất bại (BR-28), cần Quản trị viên xử lý thủ công.
const REFUND_FAILED = 'REFUND_FAILED';

/** Đọc bộ lọc từ URL (?status=&keyword=&page=, page đếm từ 1) để F5 vẫn giữ bộ lọc. */
function readFilters(searchParams) {
  const status = searchParams.get('status') ?? '';
  const pageParam = Number.parseInt(searchParams.get('page') ?? '1', 10);
  const refundFailed = status === REFUND_FAILED;
  return {
    status: !refundFailed && STATUSES.includes(status) ? status : '',
    refundStatus: refundFailed ? 'FAILED' : '',
    keyword: searchParams.get('keyword') ?? '',
    page: Number.isInteger(pageParam) && pageParam > 0 ? pageParam - 1 : 0,
  };
}

/** Trang quản trị /orders (US-17): danh sách đơn, lọc theo trạng thái, tìm theo mã/email/SĐT. */
function OrderListPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const filters = readFilters(searchParams);
  const { data, lastData, error, loading, reload } = useApiData(JSON.stringify(filters), (key) =>
    searchOrders(JSON.parse(key))
  );
  const result = data ?? lastData;

  const update = (next) => {
    const merged = { ...filters, ...next };
    const params = {};
    if (merged.refundStatus === 'FAILED') params.status = REFUND_FAILED;
    else if (merged.status) params.status = merged.status;
    if (merged.keyword) params.keyword = merged.keyword;
    if (merged.page > 0) params.page = String(merged.page + 1);
    setSearchParams(params);
  };

  const handleSearch = (event) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const status = form.get('status');
    const refundFailed = status === REFUND_FAILED;
    update({
      keyword: form.get('keyword').trim(),
      status: refundFailed ? '' : status,
      refundStatus: refundFailed ? 'FAILED' : '',
      page: 0,
    });
  };
  const selectedStatus = filters.refundStatus ? REFUND_FAILED : filters.status;

  return (
    <div>
      <h1 className="visually-hidden">{t('order.orders')}</h1>

      <div className="list-toolbar">
        <SearchForm onSubmit={handleSearch} onReset={() => setSearchParams({})}>
          <input
            key={filters.keyword}
            name="keyword"
            aria-label={t('order.search')}
            placeholder={t('order.searchHint')}
            defaultValue={filters.keyword}
          />
          <SearchSelect
            key={`status-${selectedStatus}`}
            name="status"
            label={t('order.filterStatus')}
            allLabel={t('order.allStatuses')}
            options={[
              ...STATUSES.map((status) => ({ id: status, name: ORDER_STATUS_LABELS[status] })),
              { id: REFUND_FAILED, name: t('order.refundFailed') },
            ]}
            defaultValue={selectedStatus}
            searchable={false}
          />
        </SearchForm>
        <RowAction icon="refresh" label={t('common.reload')} onClick={reload} disabled={loading} />
      </div>

      {error && (
        <div className="alert alert-error">
          <p>{getErrorMessage(error, t('order.listError'))}</p>
          <button type="button" className="btn btn-ghost" onClick={reload}>
            {t('common.retry')}
          </button>
        </div>
      )}
      {!result && loading && <p className="muted">{t('common.loading')}</p>}

      {result && (
        <>
          <table className="table">
            <thead>
              <tr>
                <th className="stt">{t('common.index')}</th>
                <th>{t('order.id')}</th>
                <th>{t('order.placedAt')}</th>
                <th>{t('customer.customer')}</th>
                <th>{t('order.recipient')}</th>
                <th>{t('order.quantity')}</th>
                <th>{t('order.amount')}</th>
                <th>{t('order.payment')}</th>
                <th>{t('order.statusTitle')}</th>
                <th className="actions">{t('common.actions')}</th>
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
                    {o.customerName}
                    <div className="muted small">{o.customerEmail}</div>
                  </td>
                  <td>
                    {o.recipientName}
                    <div className="muted small">{o.phone}</div>
                  </td>
                  <td>{o.totalQuantity}</td>
                  <td>{formatPrice(o.total)}</td>
                  <td>
                    {PAYMENT_METHOD_LABELS[o.paymentMethod]}
                    {o.paymentStatus && (
                      <div className="muted small">{PAYMENT_STATUS_LABELS[o.paymentStatus]}</div>
                    )}
                    {o.refundStatus && (
                      <div className="muted small">{REFUND_STATUS_LABELS[o.refundStatus]}</div>
                    )}
                  </td>
                  <td>
                    <span className={`status status-${o.status.toLowerCase()}`}>
                      {ORDER_STATUS_LABELS[o.status]}
                    </span>
                  </td>
                  <td className="actions">
                    {needsHandling(o.status, o.refundStatus) && (
                      <RowAction icon="pencil" label={t('order.handle')} to={`/orders/${o.id}`} />
                    )}
                  </td>
                </tr>
              ))}
              {result.content.length === 0 && (
                <tr>
                  <td colSpan={10} className="muted">
                    {t('order.empty')}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
          <Pagination
            page={result.page}
            totalPages={result.totalPages}
            onChange={(page) => update({ page })}
          />
        </>
      )}
    </div>
  );
}

export default OrderListPage;
