import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router';
import { t } from '../i18n';
import { ADMIN_SECTIONS, findAdminLocation } from '../services/adminMenu';
import Icon from './Icon';
import SettingsMenu from './SettingsMenu';

/** Chỗ trống tối thiểu giữa bảng mục con bật ra và mép dưới màn hình. */
const FLYOUT_MARGIN = 12;

/** Khung của mọi biểu tượng trên menu: khung 24px thì nét vẽ đúng 16x16px. */
const ICON_SIZE = 24;

/** Tên viết trên ảnh logo, cho trình đọc màn hình. */
const SHOP_NAME = 'Aura Boutique';

/**
 * Menu quản trị sát mép trái: ảnh logo ở trên cùng, bên dưới là các nhóm. Nhóm có nhiều mục thì
 * đóng mở được (lúc đầu mở hết), nhóm chỉ có 1 mục là liên kết thẳng. Chân menu có nút cài đặt
 * (SettingsMenu) và nút thu nhỏ, mở rộng menu.
 *
 * compact: thu nhỏ còn cột biểu tượng, logo đổi sang biểu tượng vuông, mục con của nhóm bật ra bên cạnh; onToggleCompact đổi qua lại.
 * drawer: null trên màn hình rộng; màn hình hẹp là { isOpen, onClose }, menu thành ngăn kéo,
 * không thu nhỏ được.
 */
function Sidebar({ id, compact, onToggleCompact, drawer }) {
  const location = useLocation();
  const { pathname } = location;
  const currentKey = findAdminLocation(pathname)?.section.key;
  const [openKeys, setOpenKeys] = useState(() => new Set(ADMIN_SECTIONS.map((s) => s.key)));
  const [lastPathname, setLastPathname] = useState(pathname);
  // Bảng mục con và nhãn tên (chỉ khi thu nhỏ) nằm ngoài vùng cuộn của menu nên đặt theo màn hình.
  const [flyout, setFlyout] = useState(null);
  const [tip, setTip] = useState(null);
  const navRef = useRef(null);
  const closeRef = useRef(null);
  const flyoutButtonRef = useRef(null);

  // Sang trang khác thì nhóm chứa trang đó tự mở, các nhóm đang mở giữ nguyên.
  if (pathname !== lastPathname) {
    setLastPathname(pathname);
    setOpenKeys(new Set([...openKeys, currentKey]));
  }

  // Bảng gắn với lượt chuyển trang lúc mở: sang trang khác hay mở rộng menu là tự đóng.
  const flyoutKey = compact && flyout?.openedFor === location.key ? flyout.key : null;

  useEffect(() => {
    if (!flyoutKey) return undefined;
    const close = () => setFlyout(null);
    const handlePointer = (event) => {
      if (!navRef.current?.contains(event.target)) close();
    };
    document.addEventListener('pointerdown', handlePointer);
    window.addEventListener('resize', close);
    return () => {
      document.removeEventListener('pointerdown', handlePointer);
      window.removeEventListener('resize', close);
    };
  }, [flyoutKey]);

  const isDrawerOpen = Boolean(drawer?.isOpen);
  useEffect(() => {
    if (isDrawerOpen) closeRef.current?.focus();
  }, [isDrawerOpen]);

  const toggleSection = (section, event) => {
    const { key } = section;
    if (!compact) {
      const next = new Set(openKeys);
      if (!next.delete(key)) next.add(key);
      setOpenKeys(next);
      return;
    }
    setTip(null);
    flyoutButtonRef.current = event.currentTarget;
    const top = event.currentTarget.getBoundingClientRect().top;
    setFlyout(flyoutKey === key ? null : { key, top, openedFor: location.key });
  };

  const handleKeyDown = (event) => {
    if (event.key !== 'Escape') return;
    if (flyoutKey) {
      flyoutButtonRef.current?.focus();
      setFlyout(null);
    } else if (isDrawerOpen) {
      drawer.onClose();
    }
  };

  // Bảng cao hơn chỗ trống bên dưới thì kéo lên cho vừa màn hình.
  const placeFlyout = (list) => {
    if (!list) return;
    const lowest = window.innerHeight - list.offsetHeight - FLYOUT_MARGIN;
    list.style.top = `${Math.max(FLYOUT_MARGIN, Math.min(flyout.top, lowest))}px`;
  };

  const tipHandlers = (label) => {
    if (!compact) return {};
    const show = (event) => {
      const { top, height } = event.currentTarget.getBoundingClientRect();
      setTip({ label, top: top + height / 2 });
    };
    const hide = () => setTip(null);
    return { onMouseEnter: show, onMouseLeave: hide, onFocus: show, onBlur: hide };
  };

  // Nút chỉ có biểu tượng ở chân menu: menu mở rộng thì dùng nhãn của trình duyệt.
  const toolTip = (label) => (compact ? tipHandlers(label) : { title: label });

  const compactLabel = compact ? t('layout.expandMenu') : t('layout.collapseMenu');
  const handleToggleCompact = () => {
    setTip(null);
    onToggleCompact();
  };

  const className = ['sidebar', compact && 'is-compact', isDrawerOpen && 'is-open']
    .filter(Boolean)
    .join(' ');

  return (
    <aside id={id} className={className} aria-label={t('layout.sidebar')} onKeyDown={handleKeyDown}>
      <div className="sidebar-head">
        <Link to="/" className="brand">
          {compact ? (
            <img
              key="icon"
              className="brand-mark"
              src="/favicon.png"
              alt={SHOP_NAME}
              width={40}
              height={40}
            />
          ) : (
            <img
              key="logo"
              className="sidebar-logo"
              src="/logo-ngang.webp"
              alt={SHOP_NAME}
              width={244}
              height={137}
            />
          )}
        </Link>
        {drawer && (
          <button
            type="button"
            className="sidebar-close"
            aria-label={t('layout.closeMenu')}
            onClick={drawer.onClose}
            ref={closeRef}
          >
            <Icon name="closeMenu" size={ICON_SIZE} />
          </button>
        )}
      </div>
      <nav
        className="sidebar-nav"
        aria-label={t('layout.sections')}
        ref={navRef}
        onScroll={() => {
          setFlyout(null);
          setTip(null);
        }}
      >
        <ul>
          {ADMIN_SECTIONS.map((section) => {
            const { key, icon, links } = section;
            const title = t(section.title);
            if (links.length === 1) {
              const [link] = links;
              return (
                <li key={key}>
                  <NavLink
                    to={link.to}
                    end={link.end}
                    className="sidebar-item"
                    aria-label={t(link.label)}
                    {...tipHandlers(t(link.label))}
                  >
                    <Icon name={icon} size={ICON_SIZE} />
                    <span className="sidebar-label">{t(link.menuLabel ?? link.label)}</span>
                  </NavLink>
                </li>
              );
            }
            const isOpen = compact ? flyoutKey === key : openKeys.has(key);
            const listId = `sidebar-${key}`;
            return (
              <li key={key}>
                <button
                  type="button"
                  className={key === currentKey ? 'sidebar-item has-current' : 'sidebar-item'}
                  aria-expanded={isOpen}
                  aria-controls={listId}
                  onClick={(event) => toggleSection(section, event)}
                  {...tipHandlers(title)}
                >
                  <Icon name={icon} size={ICON_SIZE} />
                  <span className="sidebar-label">{title}</span>
                  <Icon name="chevron" size={16} className="sidebar-chevron" />
                </button>
                <ul
                  key={compact ? 'flyout' : 'inline'}
                  id={listId}
                  className={compact ? 'sidebar-flyout' : 'sidebar-sub'}
                  aria-label={title}
                  hidden={!isOpen}
                  ref={compact && isOpen ? placeFlyout : undefined}
                >
                  {links.map((link) => (
                    <li key={link.to}>
                      <NavLink
                        to={link.to}
                        end={link.end}
                        className="sidebar-sublink"
                        aria-label={t(link.label)}
                      >
                        {t((!compact && link.menuLabel) || link.label)}
                      </NavLink>
                    </li>
                  ))}
                </ul>
              </li>
            );
          })}
        </ul>
      </nav>
      <div className="sidebar-foot">
        <SettingsMenu
          tipProps={toolTip(t('layout.settings.title'))}
          onToggle={() => setTip(null)}
        />
        {!drawer && (
          <button
            type="button"
            className="sidebar-tool"
            aria-label={compactLabel}
            aria-expanded={!compact}
            aria-controls={id}
            onClick={handleToggleCompact}
            {...toolTip(compactLabel)}
          >
            <Icon name={compact ? 'panelOpen' : 'panelClose'} size={ICON_SIZE} />
          </button>
        )}
      </div>
      <svg
        className="sidebar-waves"
        viewBox="0 0 220 230"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <path d="M0 140C70 170 90 40 220 0V230H0Z" />
        <path d="M0 170C60 130 110 190 150 130S200 80 220 78V230H0Z" />
        <path d="M50 230C90 170 160 170 200 230Z" />
      </svg>
      {compact && tip && !flyoutKey && (
        <span className="sidebar-tip" style={{ top: tip.top }} aria-hidden="true">
          {tip.label}
        </span>
      )}
    </aside>
  );
}

export default Sidebar;
