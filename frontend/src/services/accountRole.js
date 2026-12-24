// Cửa hàng chỉ dành cho khách hàng; quản trị viên làm việc ở web riêng (thư mục admin/).
const WRONG_ROLE =
  'Tài khoản quản trị không dùng được ở cửa hàng. Vui lòng đăng nhập ở trang quản trị.';

/** Ném lỗi (dạng lỗi 403 của API) nếu tài khoản không phải khách hàng. */
export function assertRole(account) {
  if (account.role === 'CUSTOMER') return;
  const error = new Error(WRONG_ROLE);
  error.response = { status: 403, data: { detail: WRONG_ROLE } };
  throw error;
}
