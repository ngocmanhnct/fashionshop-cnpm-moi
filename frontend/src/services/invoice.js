// Hóa đơn bán hàng của đơn: điều kiện xuất và đọc số tiền bằng chữ.

/** Đơn đã thu tiền (VNPay đã trả, hoặc đã giao) và không bị hủy thì xuất được hóa đơn. */
export function canInvoice(order) {
  if (order.status === 'CANCELLED') return false;
  return order.paymentStatus === 'PAID' || order.status === 'DELIVERED';
}

const DIGITS = ['không', 'một', 'hai', 'ba', 'bốn', 'năm', 'sáu', 'bảy', 'tám', 'chín'];
const UNITS = ['', ' nghìn', ' triệu'];
const BILLION = 1_000_000_000;

/** Đọc nhóm 3 chữ số; full: nhóm đứng sau nhóm khác nên đọc đủ hàng trăm. */
function readGroup(value, full) {
  const hundred = Math.floor(value / 100);
  const ten = Math.floor(value / 10) % 10;
  const one = value % 10;
  const words = [];
  if (full || hundred > 0) words.push(DIGITS[hundred], 'trăm');
  if (ten > 1) words.push(DIGITS[ten], 'mươi');
  else if (ten === 1) words.push('mười');
  else if (one > 0 && words.length > 0) words.push('lẻ');
  if (one === 1 && ten > 1) words.push('mốt');
  else if (one === 5 && ten > 0) words.push('lăm');
  else if (one > 0) words.push(DIGITS[one]);
  return words.join(' ');
}

/** Đọc số nguyên dương; full: phía trước đã có hàng tỷ. */
function readNumber(value, full) {
  if (value >= BILLION) {
    const rest = value % BILLION;
    const head = `${readNumber(Math.floor(value / BILLION), full)} tỷ`;
    return rest > 0 ? `${head} ${readNumber(rest, true)}` : head;
  }
  const parts = [];
  for (let i = 2; i >= 0; i--) {
    const group = Math.floor(value / 1000 ** i) % 1000;
    if (group > 0) parts.push(`${readGroup(group, full || parts.length > 0)}${UNITS[i]}`);
  }
  return parts.join(' ');
}

/** Số tiền VNĐ bằng chữ, vd "Bốn trăm bốn mươi tám nghìn đồng". */
export function amountInWords(value) {
  const words = value === 0 ? DIGITS[0] : readNumber(value, false);
  return `${words.charAt(0).toUpperCase()}${words.slice(1)} đồng`;
}
