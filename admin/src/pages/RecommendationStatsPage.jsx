import { useState } from 'react';
import SearchSelect from '../components/SearchSelect';
import { useApiData } from '../hooks/useApiData';
import { t } from '../i18n';
import { getErrorMessage } from '../services/errorMessage';
import { formatNumber, formatPercent } from '../services/format';
import { getRecommendationCtr } from '../services/recommendationAdminApi';
import { PLACEMENT_LABELS, SOURCE_LABELS } from '../services/recommendationLabels';

const CTR_RANGES = [7, 30, 90];

function isoDate(date) {
  const pad = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** Trang quản trị /recommendations (US-13): tỷ lệ bấm gợi ý theo vị trí, nguồn gợi ý. */
function RecommendationStatsPage() {
  return (
    <div>
      <div className="page-header">
        <h1 className="visually-hidden">{t('recommendation.title')}</h1>
      </div>
      <CtrSection />
    </div>
  );
}

function CtrSection() {
  const [days, setDays] = useState(30);
  const { data, lastData, error, reload } = useApiData(String(days), (key) => {
    const to = new Date();
    const from = new Date(to);
    from.setDate(to.getDate() - (Number(key) - 1));
    return getRecommendationCtr({ from: isoDate(from), to: isoDate(to) });
  });
  const result = data ?? lastData;

  return (
    <section className="checkout-section">
      <div className="section-header ctr-header">
        <h2>{t('recommendation.ctrByPlacement')}</h2>
        <div className="ctr-picker">
          <span aria-hidden="true">{t('common.period')}</span>
          <SearchSelect
            label={t('common.period')}
            options={CTR_RANGES.map((n) => ({ id: n, name: t('recommendation.lastDays', { n }) }))}
            defaultValue={days}
            onChange={(id) => setDays(Number(id))}
            searchable={false}
          />
        </div>
      </div>
      <p className="muted small">{t('recommendation.shownNote')}</p>
      {error && (
        <div className="alert alert-error">
          <p>{getErrorMessage(error, t('recommendation.loadError'))}</p>
          <button type="button" className="btn btn-ghost" onClick={reload}>
            {t('common.retry')}
          </button>
        </div>
      )}
      {result && (
        <div className="table-scroll">
          <table className="table ctr-table">
            <thead>
              <tr>
                <th className="stt">{t('common.index')}</th>
                <th>{t('recommendation.placementTitle')}</th>
                <th>{t('recommendation.sourceTitle')}</th>
                <th>{t('recommendation.impressions')}</th>
                <th>{t('recommendation.clicks')}</th>
                <th>{t('recommendation.ctr')}</th>
              </tr>
            </thead>
            <tbody>
              {result.rows.map((row, index) => (
                <tr key={`${row.placement}-${row.source}`}>
                  <td className="stt">{index + 1}</td>
                  <td>{PLACEMENT_LABELS[row.placement] ?? row.placement}</td>
                  <td>{SOURCE_LABELS[row.source] ?? row.source}</td>
                  <td>{formatNumber(row.shown)}</td>
                  <td>{formatNumber(row.clicked)}</td>
                  <td>{formatPercent(row.ctr)}</td>
                </tr>
              ))}
              {result.rows.length === 0 && (
                <tr>
                  <td colSpan={6} className="muted">
                    {t('recommendation.empty')}
                  </td>
                </tr>
              )}
            </tbody>
            {result.rows.length > 0 && (
              <tfoot>
                <tr>
                  <th colSpan={3}>{t('common.total')}</th>
                  <th>{formatNumber(result.total.shown)}</th>
                  <th>{formatNumber(result.total.clicked)}</th>
                  <th>{formatPercent(result.total.ctr)}</th>
                </tr>
              </tfoot>
            )}
          </table>
        </div>
      )}
    </section>
  );
}

export default RecommendationStatsPage;
