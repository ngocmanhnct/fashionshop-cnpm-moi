import { useEffect } from 'react';
import { Link, Outlet, useLocation } from 'react-router';
import { useAuth } from '../hooks/useAuth';
import { useConfirm } from '../hooks/useConfirm';
import { usePressRipple } from '../hooks/usePressRipple';
import AccountMenu from './AccountMenu';
import ThemeSwitch from './ThemeSwitch';

/**
 * Khung chung của mọi trang sau khi đăng nhập: thanh trên cùng (tên web, lời chào, công tắc
 * sáng/tối), bên dưới là AdminLayout. Đăng xuất xong thì RequireAdmin tự đưa về trang đăng nhập.
 */
function Layout() {
  const { user, logout } = useAuth();
  const confirm = useConfirm();
  const { pathname } = useLocation();
  usePressRipple();

  // BrowserRouter không tự cuộn khi chuyển trang (ScrollRestoration cần data router).
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  const handleLogout = async () => {
    const title = 'Bạn có muốn đăng xuất không?';
    if (await confirm({ title, confirmLabel: 'Đăng xuất' })) logout();
  };

  return (
    <div className="app">
      <a href="#noi-dung" className="skip-link">
        Bỏ qua menu
      </a>
      <header className="site-header">
        <div className="container masthead">
          <Link to="/" className="brand">
            <img className="brand-mark" src="/favicon.png" alt="" width={40} height={40} />
            Fashion Shop
            <span className="brand-tag">Quản trị</span>
          </Link>
          <nav className="header-actions" aria-label="Tài khoản">
            <AccountMenu user={user} onLogout={handleLogout} />
            <ThemeSwitch />
          </nav>
        </div>
      </header>
      <main id="noi-dung" className="page">
        <Outlet />
      </main>
    </div>
  );
}

export default Layout;
