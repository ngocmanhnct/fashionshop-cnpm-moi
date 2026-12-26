import { getLanguage, t } from '../i18n';

// Tiếng Anh dùng kiểu Anh, không dùng kiểu Mỹ: ngày vẫn đứng trước tháng như tiếng Việt.
const LOCALES = { vi: 'vi-VN', en: 'en-GB' };
const formatters = new Map();

/** Định dạng số theo ngôn ngữ đang dùng; mỗi ngôn ngữ, mỗi kiểu chỉ tạo bộ định dạng 1 lần. */
function formatWith(value, options) {
  const language = getLanguage();
  const key = `${language} ${JSON.stringify(options)}`;
  if (!formatters.has(key)) {
    formatters.set(key, new Intl.NumberFormat(LOCALES[language], options));
  }
  return formatters.get(key).format(value);
}

export function formatPrice(value) {
  return value == null ? '—' : formatWith(value, { style: 'currency', currency: 'VND' });
}

/** Chữ cái đầu của tên gọi (từ cuối trong họ tên) để hiện trong ảnh đại diện: "Trần Bình" → "B". */
export function nameInitial(fullName) {
  return fullName.trim().split(/\s+/).at(-1).charAt(0).toUpperCase();
}

/** Khoảng giá của sản phẩm nhiều biến thể: "100.000 ₫" hoặc "100.000 ₫ – 150.000 ₫". */
export function formatPriceRange(min, max) {
  if (min == null) return '—';
  return min === max ? formatPrice(min) : `${formatPrice(min)} – ${formatPrice(max)}`;
}

/** Số đếm có dấu ngăn cách hàng nghìn, vd "1.050" (tiếng Anh "1,050"). */
export function formatNumber(value) {
  return formatWith(value);
}

/** Số lẻ: "2,6"; mặc định tối đa 1 chữ số sau dấu phẩy. */
export function formatDecimal(value, maximumFractionDigits = 1, minimumFractionDigits = 0) {
  return formatWith(value, { minimumFractionDigits, maximumFractionDigits });
}

/** Phần trăm tối đa 2 số lẻ: "2,62%"; không có số thì "–". */
export function formatPercent(value) {
  return value == null ? '–' : `${formatDecimal(value, 2)}%`;
}

/** Số tiền rút gọn cho trục biểu đồ: "250k", "1,5 tr", "2 tỷ". */
export function formatShortMoney(value) {
  if (value >= 1e9) return t('common.billion', { n: formatDecimal(value / 1e9, 2) });
  if (value >= 1e6) return t('common.million', { n: formatDecimal(value / 1e6, 2) });
  if (value >= 1e3) return t('common.thousand', { n: formatDecimal(value / 1e3, 2) });
  return formatDecimal(value, 2);
}

/** "2026-10-31" thành "31/10/2026" (hoặc "31/10" khi withYear = false). */
export function formatDay(iso, withYear = true) {
  const [y, m, d] = iso.split('-');
  return withYear ? `${d}/${m}/${y}` : `${d}/${m}`;
}
