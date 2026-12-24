import Icon from './Icon';

/**
 * Ô số liệu: nhãn, số lớn và 1 dòng ghi chú nhỏ. Đặt trong <dl className="stat-tiles">.
 *
 * icon, tone (violet, blue, green, orange, red): biểu tượng trong hình tròn màu bên trái.
 * trend: phần hiện cạnh số lớn (components/Trend.jsx). art: hình trang trí ở góc ô.
 * className: kiểu riêng của ô.
 */
function StatTile({ label, value, note, icon, tone = 'violet', trend, art, className = '' }) {
  return (
    <div className={`stat-tile${icon ? ` has-icon tone-${tone}` : ''} ${className}`.trim()}>
      <dt>
        {icon && (
          <span className="stat-icon">
            <Icon name={icon} size={26} />
          </span>
        )}
        {label}
      </dt>
      <dd>
        <span className="stat-value">
          <strong>{value}</strong>
          {trend}
        </span>
        {note && <span className="muted small">{note}</span>}
        {art}
      </dd>
    </div>
  );
}

export default StatTile;
