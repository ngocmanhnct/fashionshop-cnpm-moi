import { useState } from 'react';
import { Link } from 'react-router';
import BagIllustration from '../components/BagIllustration';
import DetailTrigger from '../components/DetailTrigger';
import Icon from '../components/Icon';
import ProductDetailModal from '../components/ProductDetailModal';
import RevenueChart from '../components/RevenueChart';
import SearchSelect from '../components/SearchSelect';
import StatTile from '../components/StatTile';
import StatusDonut from '../components/StatusDonut';
import Trend from '../components/Trend';
import { useApiData } from '../hooks/useApiData';
import { t } from '../i18n';
import { exportDashboard, getDashboard } from '../services/dashboardApi';
import { getErrorMessage } from '../services/errorMessage';
import { formatDay, formatNumber, formatPercent, formatPrice } from '../services/format';
import { PLACEMENT_LABELS, SOURCE_LABELS } from '../services/recommendationLabels';

const PRESETS = [7, 30, 90];
const DAY_MS = 86_400_000;
/** Bảng bán chạy từ chừng này dòng thì cao hơn hẳn vòng tròn bên cạnh. */
const TALL_TABLE_ROWS = 8;

/** Ngày theo giờ máy người xem dạng yyyy-MM-dd. */
function isoDate(date) {
  const pad = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** Khoảng n ngày gần nhất, tính cả hôm nay. */
function lastDays(n, today = new Date()) {
  const from = new Date(today);
  from.setDate(today.getDate() - (n - 1));
  return { from: isoDate(from), to: isoDate(today) };
}

/** Khoảng liền trước, cùng số ngày với khoảng đang xem. Tính theo UTC để không lệch vì đổi giờ. */
function previousRange({ from, to }) {
  const start = Date.parse(from);
  const length = Date.parse(to) - start + DAY_MS;
  const iso = (time) => new Date(time).toISOString().slice(0, 10);
  return { from: iso(start - length), to: iso(start - DAY_MS) };
}

/** Lưu Blob thành tệp tải về. */
function saveFile(blob, name) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  link.click();
  URL.revokeObjectURL(url);
}

/**
 * Trang quản trị / (US-26): tổng quan trong khoảng ngày chọn (mặc định 30 ngày gần nhất).
 * Doanh thu theo ngày, đơn theo trạng thái, sản phẩm bán chạy, và hiệu quả gợi ý (tỷ lệ bấm theo
 * vị trí, nguồn; doanh thu từ sản phẩm khách bấm trong gợi ý rồi mua, BR-45). Mức tăng giảm so với khoảng
 * liền trước là phần thêm: tải lỗi thì chỉ thiếu mức so sánh, trang vẫn dùng được.
 */
function DashboardPage() {
  const [range, setRange] = useState(() => lastDays(30));
  const [draft, setDraft] = useState(range);
  const [rangeError, setRangeError] = useState('');
  const [exporting, setExporting] = useState(false);
  const [exportFailed, setExportFailed] = useState(false);
  const { data, lastData, error, loading, reload } = useApiData(`${range.from}_${range.to}`, () =>
    getDashboard(range)
  );
  const result = data ?? lastData;
  // Chỉ so khi số liệu trên màn hình đúng là của khoảng đang chọn.
  const before = previousRange(range);
  const { data: previous } = useApiData(`${before.from}_${before.to}`, () => getDashboard(before));

  const applyRange = (next) => {
    setRangeError('');
    setDraft(next);
    setRange(next);
  };

  const handleExport = async () => {
    setExportFailed(false);
    setExporting(true);
    try {
      saveFile(await exportDashboard(range), `bao-cao-${range.from}_${range.to}.xlsx`);
    } catch {
      setExportFailed(true);
    } finally {
      setExporting(false);
    }
  };

  // Đổi ngày là tải ngay. Đang gõ dở năm (vd 0002) thì chờ gõ xong.
  const changeDate = (field, value) => {
    const next = { ...draft, [field]: value };
    setDraft(next);
    if (!next.from || !next.to) setRangeError(t('dashboard.rangeRequired'));
    else if (next.from < '2000' || next.to < '2000') return;
    else if (next.from > next.to) setRangeError(t('dashboard.rangeOrder'));
    else applyRange(next);
  };

  const activePreset = PRESETS.find((n) => {
    const preset = lastDays(n);
    return preset.from === range.from && preset.to === range.to;
  });

  return (
    <div className="dashboard">
      <div className="dash-header">
        <div>
          <h1>
            <Icon name="bars" size={34} />
            {t('dashboard.title')}
          </h1>
          <p>{t('dashboard.subtitle')}</p>
        </div>
        <form
          className="dash-range"
          onSubmit={(event) => event.preventDefault()}
          aria-label={t('common.period')}
        >
          <div className="dash-presets" role="group" aria-label={t('dashboard.presets')}>
            {PRESETS.map((n) => (
              <button
                key={n}
                type="button"
                className={`btn${activePreset === n ? ' is-active' : ''}`}
                aria-pressed={activePreset === n}
                onClick={() => applyRange(lastDays(n))}
              >
                {t('common.days', { count: n, n })}
              </button>
            ))}
          </div>
          <div className="dash-dates">
            <Icon name="calendar" />
            <input
              type="date"
              aria-label={t('dashboard.from')}
              value={draft.from}
              onChange={(event) => changeDate('from', event.target.value)}
            />
            <Icon name="arrowRight" size={16} />
            <input
              type="date"
              aria-label={t('dashboard.to')}
              value={draft.to}
              onChange={(event) => changeDate('to', event.target.value)}
            />
          </div>
          <button
            type="button"
            className="btn btn-ghost"
            disabled={exporting}
            onClick={handleExport}
          >
            {t(exporting ? 'dashboard.exporting' : 'dashboard.exportExcel')}
          </button>
        </form>
      </div>
      {rangeError && (
        <p className="alert alert-error" role="alert">
          {rangeError}
        </p>
      )}
      {exportFailed && (
        <p className="alert alert-error" role="alert">
          {t('dashboard.exportError')}
        </p>
      )}
      {error && (
        <div className="alert alert-error">
          <p>{getErrorMessage(error, t('dashboard.loadError'))}</p>
          <button type="button" className="btn btn-ghost" onClick={reload}>
            {t('common.retry')}
          </button>
        </div>
      )}
      {!result && loading && <p className="muted">{t('dashboard.loading')}</p>}
      {result && <DashboardContent result={result} previous={data && previous} />}
    </div>
  );
}

function DashboardContent({ result, previous }) {
  const { summary } = result;
  const before = previous?.summary;
  return (
    <>
      <dl className="stat-tiles dash-summary">
        <StatTile
          className="is-hero"
          icon="bag"
          label={t('common.revenue')}
          value={formatPrice(summary.revenue)}
          trend={<Trend current={summary.revenue} previous={before?.revenue} />}
          note={t('dashboard.deliveredCount', {
            count: summary.deliveredOrders,
            n: formatNumber(summary.deliveredOrders),
          })}
          art={<GrowthArt />}
        />
        <StatTile
          icon="box"
          tone="green"
          label={t('dashboard.averageOrder')}
          value={summary.averageOrderValue == null ? '–' : formatPrice(summary.averageOrderValue)}
          trend={
            summary.averageOrderValue != null && (
              <Trend current={summary.averageOrderValue} previous={before?.averageOrderValue} />
            )
          }
          note={t('dashboard.averageOrderNote')}
        />
        <StatTile
          icon="cart"
          tone="blue"
          label={t('dashboard.placed')}
          value={formatNumber(summary.orders)}
          trend={<Trend current={summary.orders} previous={before?.orders} />}
          note={t('dashboard.placedNote')}
        />
        <StatTile
          icon="user"
          tone="red"
          label={t('dashboard.newCustomers')}
          value={formatNumber(summary.newCustomers)}
          trend={<Trend current={summary.newCustomers} previous={before?.newCustomers} />}
          note={t('dashboard.newCustomersNote')}
        />
      </dl>
      <RevenueSection key={`${result.from}_${result.to}`} result={result} />
      <div className="dash-orders">
        <section className="checkout-section">
          <SectionTitle icon="receipt">{t('dashboard.byStatus')}</SectionTitle>
          {summary.orders === 0 ? (
            <p className="muted">{t('dashboard.noOrders')}</p>
          ) : (
            <StatusDonut
              rows={result.ordersByStatus}
              total={summary.orders}
              tall={result.topProducts.length >= TALL_TABLE_ROWS}
            />
          )}
        </section>
        <section className="checkout-section">
          <SectionTitle icon="box">{t('dashboard.topProducts')}</SectionTitle>
          <TopProducts products={result.topProducts} />
        </section>
      </div>
      <RecommendationSection
        recommendations={result.recommendations}
        previousCtr={previous?.recommendations.total.ctr}
        summary={summary}
      />
    </>
  );
}

function GrowthArt() {
  return (
    <svg className="growth-art" viewBox="0 0 100 100" aria-hidden="true">
      <path d="M4 100V74h18v26ZM30 100V62h18v38ZM56 100V48h18v52ZM82 100V34h18v66Z" />
      <path className="is-line" d="M6 52C36 50 62 34 84 10M66 8h20v20" />
    </svg>
  );
}

function SectionTitle({ icon, children }) {
  return (
    <h2 className="dash-title">
      <Icon name={icon} size={24} />
      {children}
    </h2>
  );
}

/** Doanh thu theo ngày; ô chọn chỉ thu gọn biểu đồ còn mấy ngày cuối, không đổi khoảng của cả trang. */
function RevenueSection({ result }) {
  const { days, summary } = result;
  const [visible, setVisible] = useState(days.length);
  const shorter = PRESETS.filter((n) => n < days.length);
  return (
    <section className="checkout-section">
      <div className="dash-section-head">
        <SectionTitle icon="chart">{t('dashboard.revenueByDay')}</SectionTitle>
        {shorter.length > 0 && (
          <SearchSelect
            label={t('dashboard.chartDays')}
            options={[...shorter, days.length].map((n) => ({
              id: n,
              name: t('common.days', { count: n, n }),
            }))}
            defaultValue={visible}
            onChange={(id) => setVisible(Number(id))}
            searchable={false}
          />
        )}
      </div>
      <p className="muted dash-subtitle">
        {summary.deliveredOrders === 0
          ? t('dashboard.noDelivered')
          : t('dashboard.revenueNote', { from: formatDay(result.from), to: formatDay(result.to) })}
      </p>
      <RevenueChart key={visible} days={days.slice(-visible)} />
    </section>
  );
}

function TopProducts({ products }) {
  if (products.length === 0) {
    return (
      <>
        <p className="muted dash-subtitle">{t('dashboard.noDelivered')}</p>
        <BagIllustration />
      </>
    );
  }
  return (
    <div className="table-scroll">
      <table className="table dash-top-table">
        <thead>
          <tr>
            <th className="stt">{t('common.index')}</th>
            <th>{t('product.product')}</th>
            <th>{t('dashboard.sold')}</th>
            <th>{t('common.revenue')}</th>
          </tr>
        </thead>
        <tbody>
          {products.map((product, index) => (
            <tr key={product.productId}>
              <td className="stt">{index + 1}</td>
              <td>
                <DetailTrigger detail={ProductDetailModal} id={product.productId}>
                  {product.name}
                </DetailTrigger>
              </td>
              <td>{formatNumber(product.quantity)}</td>
              <td>{formatPrice(product.revenue)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="muted small">{t('dashboard.topProductsNote')}</p>
    </div>
  );
}

function RecommendationSection({ recommendations, previousCtr, summary }) {
  const { total } = recommendations;
  return (
    <section className="checkout-section dash-recommendations">
      <div className="dash-section-head">
        <SectionTitle icon="star">{t('recommendation.title')}</SectionTitle>
        <Link to="/recommendations">
          {t('common.viewDetails')}
          <Icon name="arrowRight" size={16} />
        </Link>
      </div>
      <dl className="stat-tiles dash-tinted">
        <StatTile
          icon="eye"
          label={t('recommendation.shownTitle')}
          value={formatNumber(total.shown)}
        />
        <StatTile
          icon="bag"
          tone="blue"
          label={t('recommendation.clicks')}
          value={formatNumber(total.clicked)}
        />
        <StatTile
          icon="percent"
          tone="green"
          label={t('recommendation.ctr')}
          value={formatPercent(total.ctr)}
          trend={total.ctr != null && <Trend current={total.ctr} previous={previousCtr} asPoints />}
          note={t('recommendation.ctrNote')}
        />
        <StatTile
          icon="star"
          tone="orange"
          label={t('recommendation.revenue')}
          value={formatPrice(summary.recommendedRevenue)}
          note={
            summary.recommendedShare == null
              ? t('recommendation.noRevenue')
              : t('recommendation.revenueShare', {
                  percent: formatPercent(summary.recommendedShare),
                })
          }
        />
      </dl>
      {total.shown === 0 ? (
        <p className="muted">{t('recommendation.empty')}</p>
      ) : (
        <div className="profile-panels">
          <CtrTable
            icon="bars"
            title={t('recommendation.byPlacement')}
            column={t('recommendation.placementTitle')}
            rows={recommendations.byPlacement}
            labelOf={(row) => PLACEMENT_LABELS[row.placement] ?? row.placement}
          />
          <CtrTable
            icon="users"
            title={t('recommendation.bySource')}
            column={t('recommendation.sourceTitle')}
            rows={recommendations.bySource}
            labelOf={(row) => SOURCE_LABELS[row.source] ?? row.source}
          />
        </div>
      )}
      <p className="muted small">{t('recommendation.revenueNote')}</p>
    </section>
  );
}

function CtrTable({ icon, title, column, rows, labelOf }) {
  return (
    <div className="table-scroll">
      <table className="table dash-ctr-table">
        <caption>
          <Icon name={icon} size={18} />
          {title}
        </caption>
        <thead>
          <tr>
            <th>{column}</th>
            <th>{t('recommendation.shownShort')}</th>
            <th>{t('recommendation.clickedShort')}</th>
            <th>{t('recommendation.rateShort')}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={labelOf(row)}>
              <td>{labelOf(row)}</td>
              <td>{formatNumber(row.shown)}</td>
              <td>{formatNumber(row.clicked)}</td>
              <td>{formatPercent(row.ctr)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default DashboardPage;
