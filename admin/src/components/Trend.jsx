import { t } from '../i18n';
import { formatPercent } from '../services/format';
import Icon from './Icon';

/**
 * Mức tăng giảm so với kỳ liền trước (cùng số ngày). Số đếm, số tiền so theo phần trăm; asPoints = true
 * thì lấy hiệu 2 tỷ lệ (điểm phần trăm). Chưa có số kỳ trước để so thì hiện "—".
 */
function Trend({ current, previous, asPoints = false }) {
  if (current == null || previous == null || (!asPoints && previous === 0)) {
    return (
      <span className="trend" title={t('dashboard.noPrevious')}>
        <span aria-hidden="true">—</span>
        <span className="visually-hidden">{t('dashboard.noPrevious')}</span>
      </span>
    );
  }
  const raw = asPoints ? current - previous : ((current - previous) / previous) * 100;
  const change = Math.round(raw * 100) / 100;
  const kind = change > 0 ? 'up' : 'down';
  const unit = asPoints ? t('dashboard.pointsVsPrevious') : t('dashboard.vsPrevious');
  return (
    <span className={change === 0 ? 'trend' : `trend is-${kind}`} title={unit}>
      {change !== 0 && <Icon name={change > 0 ? 'arrowUp' : 'arrowDown'} size={14} />}
      {change > 0 ? '+' : ''}
      {formatPercent(change)}
      <span className="visually-hidden"> {unit}</span>
    </span>
  );
}

export default Trend;
