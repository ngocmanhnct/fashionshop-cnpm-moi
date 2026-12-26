import { useEffect, useId, useRef, useState } from 'react';
import { Outlet, useLocation } from 'react-router';
import { useAuth } from '../hooks/useAuth';
import { useConfirm } from '../hooks/useConfirm';
import { useMediaQuery } from '../hooks/useMediaQuery';
import { usePressRipple } from '../hooks/usePressRipple';
import { t } from '../i18n';
import { isSidebarCompact, saveSidebarCompact } from '../services/sidebarState';
import AccountMenu from './AccountMenu';
import HeaderArt from './HeaderArt';
import Icon from './Icon';
import PageBackdrop from './PageBackdrop';
import Sidebar from './Sidebar';

// Cùng mốc với @media của .sidebar trong index.css: dưới mốc này menu thành ngăn kéo.
const NARROW_SCREEN = '(max-width: 959px)';

// Giữ nguyên ở cả 2 ngôn ngữ nên không đặt trong locales.
const COPYRIGHT = 'Aura Boutique CMS - © Copyright 2026. All Rights Reserved.';

/**
 * Khung chung của mọi trang sau khi đăng nhập: menu sát mép trái (Sidebar, chân menu có cài đặt và nút
 * thu nhỏ), bên phải là thanh trên cùng (tên tài khoản, màn hình hẹp có thêm nút mở menu) và nội dung
 * (AdminLayout), cuối cùng là chân trang 1 dòng bản quyền. Đăng xuất xong thì RequireAdmin tự đưa về trang đăng nhập.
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
  const toggleCompact = () => {
    saveSidebarCompact(!compact);
    setCompact(!compact);
  };

  const handleLogout = async () => {
    const title = t('auth.logoutQuestion');
    if (await confirm({ title, confirmLabel: t('auth.logout') })) logout();
  };

  return (
    <div className="app">
      <a href="#noi-dung" className="skip-link">
        {t('layout.skipMenu')}
      </a>
      <Sidebar
        id={sidebarId}
        compact={compact && !isNarrow}
        onToggleCompact={toggleCompact}
        drawer={isNarrow ? { isOpen: isDrawerOpen, onClose: closeDrawer } : null}
      />
      {isDrawerOpen && <div className="sidebar-scrim" onClick={closeDrawer} />}
      <PageBackdrop />
      <div className="app-main" inert={isDrawerOpen}>
        <header className="site-header">
          <HeaderArt />
          <div className="masthead">
            {isNarrow && (
              <button
                type="button"
                className="icon-btn"
                aria-label={t('layout.openMenu')}
                title={t('layout.openMenu')}
                aria-expanded={isDrawerOpen}
                aria-controls={sidebarId}
                onClick={() => setDrawerFor(locationKey)}
                ref={toggleRef}
              >
                <Icon name="panelOpen" size={24} />
              </button>
            )}
            <nav className="header-actions" aria-label={t('auth.account')}>
              <AccountMenu user={user} onLogout={handleLogout} />
            </nav>
          </div>
        </header>
        <main id="noi-dung" className="page">
          <Outlet />
        </main>
        <footer className="site-footer">{COPYRIGHT}</footer>
      </div>
    </div>
  );
}

export default Layout;
