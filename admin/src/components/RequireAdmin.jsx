import { Navigate, useLocation } from 'react-router';
import { useAuth } from '../hooks/useAuth';
import { t } from '../i18n';

/**
 * Chặn mọi trang trừ trang đăng nhập: chưa đăng nhập thì đưa tới /login và quay lại đúng trang này
 * sau khi đăng nhập. Không cần xét vai trò vì AuthProvider chỉ giữ tài khoản ADMIN.
 */
function RequireAdmin({ children }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return <p className="muted">{t('common.loading')}</p>;
  }
  if (!user) {
    return (
      <Navigate
        to="/login"
        replace
        state={{ from: `${location.pathname}${location.search}${location.hash}` }}
      />
    );
  }
  return children;
}

export default RequireAdmin;
