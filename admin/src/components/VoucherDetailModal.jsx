import { Link, useLocation } from 'react-router';
import { t } from '../i18n';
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
      title={t('voucher.title', { code: voucher.code })}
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
          {t('voucher.editShort')}
        </Link>
      }
    >
      <dl className="info-grid">
        <dt>{t('voucher.discount')}</dt>
        <dd>{describeDiscount(voucher)}</dd>
        <dt>{t('voucher.minOrder')}</dt>
        <dd>
          {voucher.minOrderAmount ? formatPrice(voucher.minOrderAmount) : t('voucher.noMinOrder')}
        </dd>
        <dt>{t('voucher.validFrom')}</dt>
        <dd>{formatDateTime(voucher.validFrom)}</dd>
        <dt>{t('voucher.validUntil')}</dt>
        <dd>{formatDateTime(voucher.validUntil)}</dd>
        <dt>{t('voucher.usageTitle')}</dt>
        <dd>{describeUsage(voucher)}</dd>
        <dt>{t('voucher.audience')}</dt>
        <dd>{voucher.recipientsOnly ? t('voucher.recipientsOnly') : t('voucher.everyone')}</dd>
        <dt>{t('voucher.createdAt')}</dt>
        <dd>{formatDateTime(voucher.createdAt)}</dd>
      </dl>
    </DetailModal>
  );
}

export default VoucherDetailModal;
