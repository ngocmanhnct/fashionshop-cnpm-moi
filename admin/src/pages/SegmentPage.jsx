import { Trans } from 'react-i18next';
import { Link } from 'react-router';
import Icon from '../components/Icon';
import SegmentArt from '../components/SegmentArt';
import StatTile from '../components/StatTile';
import { useApiData } from '../hooks/useApiData';
import { t } from '../i18n';
import { getSegments, UNSEGMENTED } from '../services/customerAdminApi';
import { segmentClass, segmentText } from '../services/customerLabels';
import { getErrorMessage } from '../services/errorMessage';
import { formatDecimal, formatNumber, formatPrice } from '../services/format';
import { formatDateTime } from '../services/orderLabels';

/** Biểu tượng của từng nhóm; nhóm lạ dùng biểu tượng người. */
const SEGMENT_ICONS = {
  VIP: 'crown',
  LOYAL: 'heart',
  SAVER: 'tag',
  NEW: 'userPlus',
  AT_RISK: 'alert',
  LOST: 'clock',
};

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
      <SegmentHero model={model} />
      {!model && (
        <div className="alert alert-warning">
          <p>{t('segment.noModel')}</p>
        </div>
      )}

      <dl className="stat-tiles segment-summary">
        <StatTile
          icon="users"
          label={t('segment.totalCustomers')}
          value={<CustomerCount count={segmentedCount + unsegmentedCount} />}
        />
        <StatTile
          icon="pie"
          tone="blue"
          label={t('segment.segmentTotal')}
          value={
            <Trans
              i18nKey="segment.segmentCount"
              count={segments.length}
              components={{ u: <small /> }}
            />
          }
        />
        <StatTile
          icon="check"
          tone="green"
          label={t('segment.segmentedTotal')}
          value={<CustomerCount count={segmentedCount} />}
        />
        <StatTile
          icon="clock"
          tone="orange"
          label={t('segment.unsegmented')}
          value={<CustomerCount count={unsegmentedCount} />}
        />
      </dl>

      <div className="segment-cards">
        {segments.map((s) => (
          <SegmentCard key={s.code} segment={s} />
        ))}
        <UnsegmentedCard count={unsegmentedCount} />
      </div>

      <HowItWorks />
    </div>
  );
}

/** Ô mở đầu: tiêu đề, thông tin lần huấn luyện gần nhất, lối sang danh sách khách. */
function SegmentHero({ model }) {
  return (
    <header className="segment-hero">
      <div className="segment-hero-text">
        <h1>{t('segment.title')}</h1>
        <p>{t('segment.subtitle')}</p>
        {model && (
          <ul className="segment-hero-facts">
            <li>
              <Icon name="clock" size={18} />
              {t('segment.trained', {
                count: model.customerCount,
                n: formatNumber(model.customerCount),
                trainedAt: formatDateTime(model.trainedAt),
              })}
            </li>
            <li>
              <Icon name="pie" size={18} />
              {t('segment.clusters', {
                clusterCount: model.clusterCount,
                elbowClusterCount: model.elbowClusterCount,
              })}
            </li>
            <li>
              <Icon name="chart" size={18} />
              {t('segment.silhouette', { silhouette: formatDecimal(model.silhouette, 3, 3) })}
            </li>
          </ul>
        )}
      </div>
      <SegmentArt />
      <Link to="/customers" className="btn segment-hero-link">
        <Icon name="users" />
        {t('customer.list')}
      </Link>
    </header>
  );
}

/** Số khách cỡ lớn, chữ "khách" nhỏ hơn. */
function CustomerCount({ count }) {
  return (
    <Trans
      i18nKey="segment.customerCount"
      count={count}
      values={{ n: formatNumber(count) }}
      components={{ u: <small /> }}
    />
  );
}

function SegmentCard({ segment: s }) {
  return (
    <article className={`segment-card ${segmentClass(s.code)}`}>
      <div className="segment-card-head">
        <span className="segment-card-icon">
          <Icon name={SEGMENT_ICONS[s.code] ?? 'user'} />
        </span>
        <h2>{segmentText(s.code, 'name', s.name)}</h2>
        <span className="segment-share">
          {t('segment.share', { share: formatDecimal(s.share) })}
        </span>
      </div>
      <div className="segment-card-body">
        <div className="segment-figures">
          <p className="segment-count">
            <CustomerCount count={s.customerCount} />
          </p>
          <p className="segment-revenue">
            <span className="muted small">{t('common.revenue')}</span>
            <span>
              <strong>{formatPrice(s.revenue)}</strong>{' '}
              <span className="muted small">
                {t('segment.shareOfTotal', { share: formatDecimal(s.revenueShare) })}
              </span>
            </span>
          </p>
        </div>
        {/* Vẽ lại tỷ lệ doanh thu ghi ngay bên trên */}
        <div className="segment-bar" aria-hidden="true">
          <span style={{ width: `${s.revenueShare}%` }} />
        </div>
        <p className="muted small">{t('segment.average')}</p>
        <div className="rfm-grid">
          <RfmCell label={t('segment.recency')}>
            {t('common.days', { count: s.avgRecency, n: formatDecimal(s.avgRecency) })}
          </RfmCell>
          <RfmCell label={t('segment.frequency')}>
            {t('common.orders', { count: s.avgFrequency, n: formatDecimal(s.avgFrequency) })}
          </RfmCell>
          <RfmCell label={t('segment.monetary')}>{formatPrice(s.avgMonetary)}</RfmCell>
        </div>
        {s.description && (
          <p className="small">{segmentText(s.code, 'description', s.description)}</p>
        )}
        {s.goal && (
          <p className="segment-goal small">
            <Icon name="bulb" size={18} />
            <span>
              {t('segment.goal')} <strong>{segmentText(s.code, 'goal', s.goal)}</strong>
            </span>
          </p>
        )}
        <div className="segment-card-links">
          <Link to={`/segments/${s.code}`} className="btn btn-primary">
            {t('segment.profile')}
          </Link>
          <Link to={`/customers?segment=${s.code}`} className="segment-more">
            {t('segment.viewCustomers')}
            <Icon name="chevronRight" size={16} />
          </Link>
        </div>
      </div>
    </article>
  );
}

function RfmCell({ label, children }) {
  return (
    <div className="rfm-cell">
      <span className="muted small">{label}</span>
      <strong>{children}</strong>
    </div>
  );
}

/** Khách chưa có đơn Đã giao nên chưa vào nhóm nào (BR-24). */
function UnsegmentedCard({ count }) {
  return (
    <article className="segment-card is-unsegmented">
      <div className="segment-card-head">
        <span className="segment-card-icon">
          <Icon name="user" />
        </span>
        <h2>{t('segment.unsegmented')}</h2>
      </div>
      <div className="segment-card-body">
        <svg className="segment-empty-art" viewBox="0 0 160 100" aria-hidden="true">
          <path
            className="is-blob"
            d="M34 26C48 4 88 6 112 14s30 34 20 56-46 26-72 22S18 52 34 26Z"
          />
          <path
            className="is-person"
            d="M80 48a15 15 0 1 0 0-30 15 15 0 0 0 0 30ZM52 84a28 30 0 0 1 56 0Z"
          />
          <circle className="is-mark" cx="112" cy="72" r="17" />
          <path className="is-line" d="M106.5 68a5.5 5.5 0 1 1 7.5 5c-1.5.6-2 1.5-2 3m0 5h.01" />
        </svg>
        <p className="segment-count">
          <CustomerCount count={count} />
        </p>
        <p className="small">{t('segment.unsegmentedNote')}</p>
        <div className="segment-card-links">
          <Link to={`/customers?segment=${UNSEGMENTED}`} className="btn btn-ghost">
            {t('segment.viewList')}
            <Icon name="chevronRight" size={16} />
          </Link>
        </div>
      </div>
    </article>
  );
}

function HowItWorks() {
  return (
    <section className="checkout-section segment-explain">
      <div>
        <div className="segment-explain-head">
          <span className="segment-explain-icon">
            <Icon name="clipboard" size={34} />
          </span>
          <div>
            <h2>{t('segment.howTitle')}</h2>
            <p className="muted">{t('segment.howSubtitle')}</p>
          </div>
        </div>
        <dl className="segment-letters">
          <div>
            <dt>R</dt>
            <dd>{t('segment.recencyMeaning')}</dd>
          </div>
          <div>
            <dt>F</dt>
            <dd>{t('segment.frequencyMeaning')}</dd>
          </div>
          <div>
            <dt>M</dt>
            <dd>{t('segment.monetaryMeaning')}</dd>
          </div>
        </dl>
      </div>
      <ol>
        <li>
          <span>
            <Trans i18nKey="segment.how1" components={{ b: <strong /> }} />
          </span>
        </li>
        <li>{t('segment.how2')}</li>
        <li>{t('segment.how3')}</li>
        <li>{t('segment.how4')}</li>
        <li>{t('segment.how5')}</li>
      </ol>
    </section>
  );
}

export default SegmentPage;
