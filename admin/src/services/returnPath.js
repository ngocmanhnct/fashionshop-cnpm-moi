/**
 * Trang mở ra sau khi đăng nhập: trang đang muốn vào trước khi bị đưa tới /login (RequireAdmin gửi
 * kèm trong state của router), không có thì bảng điều khiển. Chặn "//host" và "https://..." để không
 * bị dùng chuyển người dùng sang trang khác.
 */
export function landingPath(from) {
  if (typeof from !== 'string' || !from.startsWith('/') || from.startsWith('//')) return '/';
  return from.split(/[?#]/)[0] === '/login' ? '/' : from;
}
