import { Trans } from 'react-i18next';
import { Link } from 'react-router';
import SegmentBadge from '../components/SegmentBadge';
import { useApiData } from '../hooks/useApiData';
import { t } from '../i18n';
import { getSegments, UNSEGMENTED } from '../services/customerAdminApi';
import { segmentText } from '../services/customerLabels';
import { getErrorMessage } from '../services/errorMessage';
import { formatDecimal, formatNumber, formatPrice } from '../services/format';
import { formatDateTime } from '../services/orderLabels';

/**
 * Trang quản trị /segments (US-19): các nhóm khách hàng do K-Means trên R, F, M tạo ra,
 * số khách, doanh thu và số liệu trung bình của từng nhóm (mỗi nhóm mở được hồ sơ chi tiết, US-25),
 * cùng thông tin lần huấn luyện để giải thích kết quả.
 */
function SegmentPage() {
  const { data, error, loading, reload } = useApiData('segments', getSegments);

  if (loading) return <p className="muted">{t('segment.listLoading')}</p>;
  if (error) {
    return (
      <div className="alert alert-error">
        <p>{getErrorMessage(error, t('segment.listError'))}</p>
        <button type="button" className="btn btn-ghost" onClick={reload}>
          {t('common.retry')}
        </button>
      </div>
    );
  }

  const { model, segments, segmentedCount, unsegmentedCount } = data;

  return (
    <div>
      <div className="page-header">
        <h1 className="visually-hidden">{t('segment.all')}</h1>
        <Link to="/customers" className="btn btn-ghost">
          {t('customer.list')}
        </Link>
      </div>

      {model ? (
        <p className="muted small">
          {t('segment.model', {
            trainedAt: formatDateTime(model.trainedAt),
            customerCount: formatNumber(model.customerCount),
            clusterCount: model.clusterCount,
            elbowClusterCount: model.elbowClusterCount,
            silhouette: formatDecimal(model.silhouette, 3, 3),
            segmentedCount: formatNumber(segmentedCount),
          })}
        </p>
      ) : (
        <div className="alert alert-warning">
          <p>{t('segment.noModel')}</p>
        </div>
      )}

      <div className="segment-cards">
        {segments.map((s) => (
          <article key={s.code} className="segment-card">
            <div className="segment-card-head">
              <SegmentBadge segment={s} />
              <span className="muted small">
                {t('segment.share', { share: formatDecimal(s.share) })}
              </span>
            </div>
            <p className="segment-count">
              {t('common.customers', { count: s.customerCount, n: formatNumber(s.customerCount) })}
            </p>
            <p className="small">
              <Trans
                i18nKey="segment.revenue"
                values={{
                  revenue: formatPrice(s.revenue),
                  revenueShare: formatDecimal(s.revenueShare),
                }}
                components={{ b: <strong />, s: <span className="muted" /> }}
              />
            </p>
            <p className="muted small">{t('segment.average')}</p>
            <div className="rfm-grid">
              <div className="rfm-cell">
                <span className="muted small">{t('segment.recency')}</span>
                <strong>
                  {t('common.days', { count: s.avgRecency, n: formatDecimal(s.avgRecency) })}
                </strong>
              </div>
              <div className="rfm-cell">
                <span className="muted small">{t('segment.frequency')}</span>
                <strong>
                  {t('common.orders', { count: s.avgFrequency, n: formatDecimal(s.avgFrequency) })}
                </strong>
              </div>
              <div className="rfm-cell">
                <span className="muted small">{t('segment.monetary')}</span>
                <strong>{formatPrice(s.avgMonetary)}</strong>
              </div>
            </div>
            {s.description && (
              <p className="small">{segmentText(s.code, 'description', s.description)}</p>
            )}
            {s.goal && (
              <p className="segment-goal small">
                <span className="muted">{t('segment.goal')}</span>{' '}
                <strong>{segmentText(s.code, 'goal', s.goal)}</strong>
              </p>
            )}
            <div className="segment-card-links">
              <Link to={`/segments/${s.code}`} className="btn btn-primary">
                {t('segment.profile')}
              </Link>
              <Link to={`/customers?segment=${s.code}`} className="small">
                {t('segment.viewCustomersLink')}
              </Link>
            </div>
          </article>
        ))}

        <article className="segment-card">
          <div className="segment-card-head">
            <SegmentBadge segment={null} />
          </div>
          <p className="segment-count">
            {t('common.customers', { count: unsegmentedCount, n: formatNumber(unsegmentedCount) })}
          </p>
          <p className="small">{t('segment.unsegmentedNote')}</p>
          <Link to={`/customers?segment=${UNSEGMENTED}`} className="small">
            {t('segment.viewList')}
          </Link>
        </article>
      </div>

      <section className="checkout-section segment-explain">
        <h2>{t('segment.howTitle')}</h2>
        <ol>
          <li>
            <Trans i18nKey="segment.how1" components={{ b: <strong /> }} />
          </li>
          <li>{t('segment.how2')}</li>
          <li>{t('segment.how3')}</li>
          <li>{t('segment.how4')}</li>
          <li>{t('segment.how5')}</li>
        </ol>
      </section>
    </div>
  );
}

export default SegmentPage;
