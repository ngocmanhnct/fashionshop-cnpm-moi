import { useState } from 'react';
import { t } from '../i18n';
import { formatDay, formatNumber, formatPrice, formatShortMoney } from '../services/format';

/** Biểu đồ có tối đa chừng này ngày thì mỗi ngày nhận được Tab (dài hơn thì xem dạng bảng). */
const FOCUSABLE_DAYS = 92;
/** Nhiều ngày hơn mức này thì các chấm dính nhau: chỉ vẽ đường. */
const MAX_DOTS = 45;
const MAX_LABELS = 10;
const LEVELS = [1, 0.75, 0.5, 0.25, 0];
/** Đỉnh trục khi cả khoảng không có doanh thu. */
const EMPTY_TOP = 100_000;

/** Số tròn nhỏ nhất không nhỏ hơn value, chia 4 vẫn gọn, làm đỉnh trục. */
function niceCeil(value) {
  if (value <= 0) return EMPTY_TOP;
  const exp = 10 ** Math.floor(Math.log10(value));
  return [1, 2, 4, 6, 8, 10].find((f) => value <= f * exp) * exp;
}

/** Đường doanh thu theo ngày; rê chuột hoặc Tab vào 1 ngày để xem số, kèm dạng bảng. */
function RevenueChart({ days }) {
  const [active, setActive] = useState(null);
  const top = niceCeil(Math.max(...days.map((d) => d.revenue)));
  const count = days.length;
  const centerOf = (index) => ((index + 0.5) / count) * 100;
  const step = Math.ceil(count / MAX_LABELS);
  // Đếm từ ngày cuối để ngày gần nhất luôn có nhãn.
  const isTick = (index) => (count - 1 - index) % step === 0;
  const line = days.map((d, i) => `${centerOf(i)},${100 - (d.revenue / top) * 100}`).join(' ');
  const hovered = active == null ? null : days[active];
  const position = active == null ? 0 : centerOf(active);
  let align = '';
  if (position < 20) align = ' is-start';
  else if (position > 80) align = ' is-end';

  return (
    <figure className="dash-chart">
      <div className="dash-chart-body">
        <div className="dash-chart-axis" aria-hidden="true">
          {LEVELS.map((level) => (
            <span key={level}>{formatShortMoney(top * level)}</span>
          ))}
        </div>
        <div className="dash-chart-plot">
          {LEVELS.map((level) => (
            <span
              key={level}
              className="dash-grid"
              style={{ bottom: `${level * 100}%` }}
              aria-hidden="true"
            />
          ))}
          <svg
            className="dash-line"
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            <polygon points={`${centerOf(0)},100 ${line} ${centerOf(count - 1)},100`} />
            <polyline points={line} />
          </svg>
          <ol
            className={`dash-days${count > MAX_DOTS ? ' is-dense' : ''}`}
            aria-label={t('dashboard.revenueByDay')}
            onMouseLeave={() => setActive(null)}
          >
            {days.map((day, index) => {
              const className = [isTick(index) && 'is-tick', index === active && 'is-active']
                .filter(Boolean)
                .join(' ');
              return (
                <li key={day.date} className={className || undefined}>
                  <button
                    type="button"
                    tabIndex={count <= FOCUSABLE_DAYS ? undefined : -1}
                    aria-label={`${formatDay(day.date)}: ${formatPrice(day.revenue)}`}
                    onMouseEnter={() => setActive(index)}
                    onFocus={() => setActive(index)}
                    onBlur={() => setActive(null)}
                  >
                    <span
                      className="dash-dot"
                      style={{ bottom: `${(day.revenue / top) * 100}%` }}
                    />
                  </button>
                </li>
              );
            })}
          </ol>
          {hovered && (
            <div
              className={`dash-tooltip${align}`}
              style={{ left: `${position}%` }}
              aria-hidden="true"
            >
              <strong>{formatDay(hovered.date)}</strong>
              <span>{formatPrice(hovered.revenue)}</span>
              <span className="muted">
                {t('dashboard.dayOrders', {
                  deliveredOrders: formatNumber(hovered.deliveredOrders),
                  orders: formatNumber(hovered.orders),
                })}
              </span>
            </div>
          )}
        </div>
        <div className="dash-chart-x" aria-hidden="true">
          {days.map(
            (day, index) =>
              isTick(index) && (
                <span key={day.date} style={{ left: `${centerOf(index)}%` }}>
                  {formatDay(day.date, false)}
                </span>
              )
          )}
        </div>
      </div>
      <details className="dash-table-view">
        <summary>{t('dashboard.viewTable')}</summary>
        <div className="table-scroll">
          <table className="table">
            <thead>
              <tr>
                <th>{t('dashboard.day')}</th>
                <th>{t('common.revenue')}</th>
                <th>{t('dashboard.delivered')}</th>
                <th>{t('dashboard.placed')}</th>
              </tr>
            </thead>
            <tbody>
              {days.map((day) => (
                <tr key={day.date}>
                  <td>{formatDay(day.date)}</td>
                  <td>{formatPrice(day.revenue)}</td>
                  <td>{formatNumber(day.deliveredOrders)}</td>
                  <td>{formatNumber(day.orders)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </figure>
  );
}

export default RevenueChart;
