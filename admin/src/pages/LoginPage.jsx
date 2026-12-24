import { useState } from 'react';
import { Navigate, useLocation } from 'react-router';
import AuthBackdrop from '../components/AuthBackdrop';
import AuthCard from '../components/AuthCard';
import AuthField from '../components/AuthField';
import Icon from '../components/Icon';
import ThemeSwitch from '../components/ThemeSwitch';
import { useAuth } from '../hooks/useAuth';
import { getErrorMessage, getFieldErrors } from '../services/errorMessage';
import { landingPath } from '../services/returnPath';
import { shopUrl } from '../services/shopUrl';

/**
 * Trang đăng nhập, chiếm trọn màn hình thay cho Layout. Không có đăng ký: tài khoản quản trị do
 * backend tạo. Quên mật khẩu thì dùng trang có sẵn của cửa hàng.
 */
function LoginPage() {
  const { user, login } = useAuth();
  const location = useLocation();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [remember, setRemember] = useState(true);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  if (user) {
    return <Navigate to={landingPath(location.state?.from)} replace />;
  }

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setFieldErrors({});
    setSubmitting(true);
    try {
      await login(email.trim(), password, remember);
    } catch (err) {
      // 401 sai email/mật khẩu, 403 không phải quản trị viên, 429 bị khóa tạm do sai nhiều lần:
      // thông báo đã viết sẵn trong lỗi.
      setError(getErrorMessage(err, 'Đăng nhập không thành công'));
      setFieldErrors(getFieldErrors(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="auth-layout">
      <AuthBackdrop />
      <p className="auth-brand">
        <img src="/favicon.png" alt="" width={68} height={68} />
        Fashion Shop
      </p>
      <ThemeSwitch className="auth-theme-switch" />
      <AuthCard title="Đăng nhập quản trị">
        <form onSubmit={handleSubmit} noValidate>
          <AuthField
            icon="mail"
            label="Email"
            error={fieldErrors.email}
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoComplete="email"
            required
          />
          <AuthField
            icon="lock"
            label="Mật khẩu"
            error={fieldErrors.password}
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="current-password"
            required
          />
          <div className="auth-options">
            <label className="checkbox">
              <input
                type="checkbox"
                checked={remember}
                onChange={(e) => setRemember(e.target.checked)}
              />
              Ghi nhớ đăng nhập
            </label>
            <a href={shopUrl('/forgot-password')}>Quên mật khẩu?</a>
          </div>
          {error && <p className="alert alert-error">{error}</p>}
          <button type="submit" className="btn btn-primary btn-block" disabled={submitting}>
            <Icon name="login" size={22} />
            {submitting ? 'Đang đăng nhập...' : 'Đăng nhập'}
          </button>
        </form>
      </AuthCard>
    </main>
  );
}

export default LoginPage;
