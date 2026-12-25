import { Link } from 'react-router';
import { useApiData } from '../hooks/useApiData';
import { t } from '../i18n';
import { getCustomer } from '../services/customerAdminApi';
import CustomerSummary from './CustomerSummary';
import DetailModal from './DetailModal';
import SegmentBadge from './SegmentBadge';

/** Hộp xem chi tiết khách hàng; lịch sử đơn hàng xem ở trang /customers/:id. */
function CustomerDetailModal({ id, onClose }) {
  const request = useApiData(String(id), getCustomer);
  const customer = request.data;
  return (
    <DetailModal
      title={customer?.fullName ?? t('customer.details')}
      badge={customer && <SegmentBadge segment={customer.segment} />}
      request={request}
      onClose={onClose}
      actions={
        <Link to={`/customers/${id}`} className="btn btn-primary">
          {t('customer.viewOrders')}
        </Link>
      }
    >
      {customer && <CustomerSummary customer={customer} />}
    </DetailModal>
  );
}

export default CustomerDetailModal;
