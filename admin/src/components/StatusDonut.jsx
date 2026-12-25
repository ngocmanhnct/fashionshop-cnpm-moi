import { t } from '../i18n';
import { formatNumber, formatPercent } from '../services/format';
import { ORDER_STATUS_LABELS } from '../services/orderLabels';

/** Khe hở giữa 2 phần của vòng tròn, tính theo phần trăm chu vi. */
const GAP = 0.8;

/**
 * Vòng tròn tỷ lệ đơn theo trạng thái, tổng số đơn ở giữa, chú giải kèm số ở bên phải. tall: khối bên cạnh
 * cao, vòng tròn to hơn và chú giải nằm dưới để lấp đầy chiều cao (chỉ trên màn hình rộng).
 */
function StatusDonut({ rows, total, tall = false }) {
  const shares = rows.map((row) => (row.count / total) * 100);
  const segments = rows
    .map((row, index) => ({
      ...row,
      share: shares[index],
      start: shares.slice(0, index).reduce((sum, share) => sum + share, 0),
    }))
    .filter((row) => row.count > 0);
  const gap = segments.length > 1 ? GAP : 0;

  return (
    <div className={tall ? 'status-donut is-tall' : 'status-donut'}>
      <div className="status-donut-chart" aria-hidden="true">
        <svg viewBox="0 0 120 120">
          {segments.map((row) => {
            const length = Math.max(row.share - gap, 0.4);
            return (
              <circle
                key={row.status}
                className={`donut-${row.status.toLowerCase()}`}
                cx="60"
                cy="60"
                r="48"
                pathLength="100"
                strokeDasharray={`${length} ${100 - length}`}
                strokeDashoffset={-row.start}
              >
                <title>
                  {t('dashboard.statusTitle', {
                    count: row.count,
                    status: ORDER_STATUS_LABELS[row.status] ?? row.status,
                    n: formatNumber(row.count),
                  })}
                </title>
              </circle>
            );
          })}
        </svg>
        <strong>{t('common.orders', { count: total, n: formatNumber(total) })}</strong>
      </div>
      <ul aria-label={t('dashboard.byStatus')}>
        {rows.map((row, index) => (
          <li key={row.status} className={row.count === 0 ? 'is-empty' : undefined}>
            <span className={`status-dot donut-${row.status.toLowerCase()}`} aria-hidden="true" />
            <span>{ORDER_STATUS_LABELS[row.status] ?? row.status}</span>
            <span className="status-donut-value">
              {t('dashboard.statusShare', {
                count: row.count,
                n: formatNumber(row.count),
                percent: formatPercent(Math.round(shares[index] * 10) / 10),
              })}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default StatusDonut;
