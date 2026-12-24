const VND = new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' });

export function formatPrice(value) {
  return value == null ? '—' : VND.format(value);
}

/** Khoảng giá của sản phẩm nhiều biến thể: "100.000 ₫" hoặc "100.000 ₫ – 150.000 ₫". */
export function formatPriceRange(min, max) {
  if (min == null) return '—';
  return min === max ? formatPrice(min) : `${formatPrice(min)} – ${formatPrice(max)}`;
}

const NUMBER = new Intl.NumberFormat('vi-VN');

/** Số đếm có dấu chấm ngăn cách hàng nghìn, vd "1.050". */
export function formatNumber(value) {
  return NUMBER.format(value);
}

const DECIMAL = new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 2 });

/** Phần trăm tối đa 2 số lẻ: "2,62%"; không có số thì "–". */
export function formatPercent(value) {
  return value == null ? '–' : `${DECIMAL.format(value)}%`;
}

/** Số tiền rút gọn cho trục biểu đồ: "250k", "1,5 tr", "2 tỷ". */
export function formatShortMoney(value) {
  if (value >= 1e9) return `${DECIMAL.format(value / 1e9)} tỷ`;
  if (value >= 1e6) return `${DECIMAL.format(value / 1e6)} tr`;
  if (value >= 1e3) return `${DECIMAL.format(value / 1e3)}k`;
  return DECIMAL.format(value);
}

/** "2026-10-31" thành "31/10/2026" (hoặc "31/10" khi withYear = false). */
export function formatDay(iso, withYear = true) {
  const [y, m, d] = iso.split('-');
  return withYear ? `${d}/${m}/${y}` : `${d}/${m}`;
}
