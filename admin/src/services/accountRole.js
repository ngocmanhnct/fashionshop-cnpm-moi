import { t } from '../i18n';

/**
 * Trang này chỉ dành cho quản trị viên: tài khoản vai trò khác thì ném lỗi cùng dạng lỗi 403 của
 * backend, để nơi gọi xử lý như mọi lỗi đăng nhập khác. Chỉ là tiện cho người dùng; bảo vệ thật nằm ở
 * backend (/api/admin/** chỉ nhận token ADMIN).
 */
export function assertRole(account) {
  if (account.role === 'ADMIN') return;
  const detail = t('auth.wrongRole');
  const error = new Error(detail);
  error.response = { status: 403, data: { detail } };
  throw error;
}
