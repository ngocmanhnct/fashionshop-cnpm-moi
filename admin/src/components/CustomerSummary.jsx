import { t } from '../i18n';
import { GENDER_LABELS, segmentText } from '../services/customerLabels';
import { formatNumber, formatPrice } from '../services/format';
import { formatDateTime } from '../services/orderLabels';
import Avatar from './Avatar';

/** Ngày sinh (LocalDate "2004-05-01") dạng "01/05/2004", không qua Date để khỏi lệch múi giờ. */
function formatBirthdate(value) {
  if (!value) return '—';
  const [year, month, day] = value.split('-');
  return `${day}/${month}/${year}`;
}

/** Thông tin khách, thống kê đơn và nhóm hiện tại; dùng ở hộp chi tiết và trang /customers/:id. */
function CustomerSummary({ customer }) {
  return (
    <>
      <div className="customer-who">
        <Avatar name={customer.fullName} url={customer.avatarUrl} />
        <p className="muted small">
          {t('customer.registeredAt', {
            email: customer.email,
            createdAt: formatDateTime(customer.createdAt),
          })}
        </p>
      </div>

      <section className="checkout-section">
        <h2>{t('customer.info')}</h2>
        <dl className="info-grid">
          <dt>{t('customer.genderTitle')}</dt>
          <dd>{GENDER_LABELS[customer.gender] ?? '—'}</dd>
          <dt>{t('customer.birthdate')}</dt>
          <dd>{formatBirthdate(customer.birthdate)}</dd>
          <dt>{t('customer.orderCount')}</dt>
          <dd>{formatNumber(customer.orderCount)}</dd>
          <dt>{t('customer.deliveredCount')}</dt>
          <dd>{formatNumber(customer.deliveredOrderCount)}</dd>
          <dt>{t('customer.deliveredTotal')}</dt>
          <dd>{formatPrice(customer.deliveredTotal)}</dd>
        </dl>
      </section>

      <SegmentSection segment={customer.segment} />
    </>
  );
}

/** Nhóm hiện tại và 3 chỉ số R, F, M lúc được phân nhóm (BR-23, BR-24). */
function SegmentSection({ segment }) {
  if (!segment) {
    return (
      <section className="checkout-section">
        <h2>{t('segment.segment')}</h2>
        <p className="muted">{t('customer.noSegment')}</p>
      </section>
    );
  }
  return (
    <section className="checkout-section">
      <h2>
        {t('customer.segmentName', { name: segmentText(segment.code, 'name', segment.name) })}
      </h2>
      {segment.description && (
        <p>{segmentText(segment.code, 'description', segment.description)}</p>
      )}
      <div className="rfm-grid">
        <div className="rfm-cell">
          <span className="muted small">{t('customer.recency')}</span>
          <strong>
            {t('customer.daysAgo', { count: segment.recency, n: formatNumber(segment.recency) })}
          </strong>
        </div>
        <div className="rfm-cell">
          <span className="muted small">{t('customer.frequency')}</span>
          <strong>
            {t('common.orders', { count: segment.frequency, n: formatNumber(segment.frequency) })}
          </strong>
        </div>
        <div className="rfm-cell">
          <span className="muted small">{t('customer.monetary')}</span>
          <strong>{formatPrice(segment.monetary)}</strong>
        </div>
      </div>
      <p className="muted small">
        {t('customer.segmentedAt', { computedAt: formatDateTime(segment.computedAt) })}
      </p>
    </section>
  );
}

export default CustomerSummary;
