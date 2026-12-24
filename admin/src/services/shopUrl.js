// Địa chỉ web cửa hàng (frontend/), đóng cứng vào JS lúc build. Trang quản trị cần nó cho 2 việc: ảnh
// sản phẩm nằm trong frontend/public/, và trang quên mật khẩu chỉ có ở cửa hàng.
const DEFAULT_URL = import.meta.env.DEV ? 'http://localhost:5173' : 'http://localhost:3000';
const SHOP_URL = (import.meta.env.VITE_SHOP_URL || DEFAULT_URL).replace(/\/+$/, '');

export function shopUrl(path) {
  return `${SHOP_URL}${path}`;
}

/** Địa chỉ xem được của ảnh sản phẩm: "/anh-hm/..." là ảnh trong cửa hàng, "https://..." giữ nguyên. */
export function imageUrl(url) {
  return url.startsWith('/') && !url.startsWith('//') ? shopUrl(url) : url;
}
