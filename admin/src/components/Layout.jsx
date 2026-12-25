import { useEffect, useId, useRef, useState } from 'react';
import { Outlet, useLocation } from 'react-router';
import { useAuth } from '../hooks/useAuth';
import { useConfirm } from '../hooks/useConfirm';
import { useMediaQuery } from '../hooks/useMediaQuery';
import { usePressRipple } from '../hooks/usePressRipple';
import { isSidebarCompact, saveSidebarCompact } from '../services/sidebarState';
import AccountMenu from './AccountMenu';
import Icon from './Icon';
import PageBackdrop from './PageBackdrop';
import Sidebar from './Sidebar';
import ThemeSwitch from './ThemeSwitch';

// Cùng mốc với @media của .sidebar trong index.css: dưới mốc này menu thành ngăn kéo.
const NARROW_SCREEN = '(max-width: 959px)';

/**
 * Khung chung của mọi trang sau khi đăng nhập: menu sát mép trái (Sidebar), bên phải là thanh trên
 * cùng (nút thu nhỏ menu, tên tài khoản, công tắc sáng/tối) và nội dung (AdminLayout). Đăng xuất
 * xong thì RequireAdmin tự đưa về trang đăng nhập.
 */
function Layout() {
  const { user, logout } = useAuth();
  const confirm = useConfirm();
  const { pathname, key: locationKey } = useLocation();
  const isNarrow = useMediaQuery(NARROW_SCREEN);
  const [compact, setCompact] = useState(isSidebarCompact);
  // Ngăn kéo gắn với lượt chuyển trang lúc mở: chọn 1 mục là tự đóng.
  const [drawerFor, setDrawerFor] = useState(null);
  const isDrawerOpen = isNarrow && drawerFor === locationKey;
  const sidebarId = useId();
  const toggleRef = useRef(null);
  usePressRipple();

  // BrowserRouter không tự cuộn khi chuyển trang (ScrollRestoration cần data router).
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  // Ngăn kéo đóng lại thì con trỏ quay về nút mở nó.
  useEffect(() => {
    if (!isDrawerOpen) return undefined;
    const toggle = toggleRef.current;
    return () => toggle?.focus();
  }, [isDrawerOpen]);

  const closeDrawer = () => setDrawerFor(null);
  const toggleSidebar = () => {
    if (isNarrow) {
      setDrawerFor(locationKey);
      return;
    }
    saveSidebarCompact(!compact);
    setCompact(!compact);
  };
  const wideLabel = compact ? 'Mở rộng menu' : 'Thu nhỏ menu';
  const toggleLabel = isNarrow ? 'Mở menu' : wideLabel;

  const handleLogout = async () => {
    const title = 'Bạn có muốn đăng xuất không?';
    if (await confirm({ title, confirmLabel: 'Đăng xuất' })) logout();
  };

  return (
    <div className="app">
      <a href="#noi-dung" className="skip-link">
        Bỏ qua menu
      </a>
      <Sidebar
        id={sidebarId}
        compact={compact && !isNarrow}
        drawer={isNarrow ? { isOpen: isDrawerOpen, onClose: closeDrawer } : null}
      />
      {isDrawerOpen && <div className="sidebar-scrim" onClick={closeDrawer} />}
      <PageBackdrop />
      <div className="app-main" inert={isDrawerOpen}>
        <header className="site-header">
          <div className="masthead">
            <button
              type="button"
              className="icon-btn"
              aria-label={toggleLabel}
              title={toggleLabel}
              aria-expanded={isNarrow ? isDrawerOpen : !compact}
              aria-controls={sidebarId}
              onClick={toggleSidebar}
              ref={toggleRef}
            >
              <Icon name="menu" size={24} />
            </button>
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
    </div>
  );
}

export default Layout;
