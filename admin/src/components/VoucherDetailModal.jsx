import { Link, useLocation } from 'react-router';
import { formatPrice } from '../services/format';
import { formatDateTime } from '../services/orderLabels';
import {
  describeDiscount,
  describeUsage,
  VOUCHER_STATUS_LABELS,
  voucherStatusClass,
} from '../services/voucherLabels';
import DetailModal from './DetailModal';

/** Hộp xem điều kiện, lượt dùng của một mã giảm giá (US-22). */
function VoucherDetailModal({ voucher, onClose }) {
  const { pathname, search } = useLocation();
  return (
    <DetailModal
      title={`Mã ${voucher.code}`}
      badge={
        <span className={voucherStatusClass(voucher.status)}>
          {VOUCHER_STATUS_LABELS[voucher.status] ?? voucher.status}
        </span>
      }
      onClose={onClose}
      actions={
        <Link
          to={`/vouchers/${voucher.id}`}
          state={{ from: pathname + search }}
          className="btn btn-primary"
        >
          Sửa mã
        </Link>
      }
    >
      <dl className="info-grid">
        <dt>Mức giảm</dt>
        <dd>{describeDiscount(voucher)}</dd>
        <dt>Đơn tối thiểu</dt>
        <dd>{voucher.minOrderAmount ? formatPrice(voucher.minOrderAmount) : 'Không yêu cầu'}</dd>
        <dt>Áp dụng từ</dt>
        <dd>{formatDateTime(voucher.validFrom)}</dd>
        <dt>Hết hạn lúc</dt>
        <dd>{formatDateTime(voucher.validUntil)}</dd>
        <dt>Lượt dùng</dt>
        <dd>{describeUsage(voucher)}</dd>
        <dt>Đối tượng</dt>
        <dd>{voucher.recipientsOnly ? 'Chỉ khách được tặng' : 'Mọi khách hàng'}</dd>
        <dt>Tạo lúc</dt>
        <dd>{formatDateTime(voucher.createdAt)}</dd>
      </dl>
    </DetailModal>
  );
}

export default VoucherDetailModal;
