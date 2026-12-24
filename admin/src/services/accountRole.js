const WRONG_ROLE = 'Tài khoản này không có quyền quản trị.';

/**
 * Trang này chỉ dành cho quản trị viên: tài khoản vai trò khác thì ném lỗi cùng dạng lỗi 403 của
 * backend, để nơi gọi xử lý như mọi lỗi đăng nhập khác. Chỉ là tiện cho người dùng; bảo vệ thật nằm ở
 * backend (/api/admin/** chỉ nhận token ADMIN).
 */
export function assertRole(account) {
  if (account.role === 'ADMIN') return;
  const error = new Error(WRONG_ROLE);
  error.response = { status: 403, data: { detail: WRONG_ROLE } };
  throw error;
}
