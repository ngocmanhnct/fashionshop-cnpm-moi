import { useId, useRef, useState } from 'react';
import { useLocation } from 'react-router';
import { useClickOutside } from '../hooks/useClickOutside';
import { t } from '../i18n';
import vietnamese from '../locales/vi/auth.json';
import Avatar from './Avatar';
import Icon from './Icon';
import ProfileDialog from './ProfileDialog';

// Tài khoản quản trị backend tạo sẵn mang tên mặc định này: chưa ai đổi thì dịch, đã đổi thì hiện đúng tên đã đặt.
const nameOf = (user) =>
  user.fullName === vietnamese.defaultName ? t('auth.defaultName') : user.fullName;

/**
 * Tên tài khoản trên thanh trên cùng, bấm vào thì mở bảng nhỏ: hồ sơ, đăng xuất. Esc, bấm ra ngoài
 * hay chuyển trang thì đóng. Hồ sơ mở hộp thoại ngay trên trang đang xem.
 */
function AccountMenu({ user, onLogout }) {
  const location = useLocation();
  // Bảng đang mở gắn với lượt chuyển trang lúc mở: sang trang khác là tự đóng.
  const [openedFor, setOpenedFor] = useState(null);
  const isOpen = openedFor === location.key;
  // Hộp hồ sơ cũng gắn với lượt chuyển trang: bấm nút Quay lại của trình duyệt thì đóng.
  const [profileFor, setProfileFor] = useState(null);
  const panelId = useId();
  const rootRef = useRef(null);
  const buttonRef = useRef(null);
  const close = () => setOpenedFor(null);

  useClickOutside(rootRef, isOpen, close);

  const handleKeyDown = (event) => {
    if (event.key === 'Escape' && isOpen) {
      buttonRef.current?.focus();
      close();
    }
  };

  // Đóng bảng và đưa con trỏ về nút tên trước khi mở hộp thoại: đóng hộp thì con trỏ quay lại đúng đó.
  const leavePanel = () => {
    buttonRef.current?.focus();
    close();
  };

  const handleProfile = () => {
    leavePanel();
    setProfileFor(location.key);
  };

  const handleLogout = () => {
    leavePanel();
    onLogout();
  };

  return (
    <>
      <div className="account-menu" ref={rootRef} onKeyDown={handleKeyDown}>
        <button
          type="button"
          className={isOpen ? 'icon-link account-toggle is-open' : 'icon-link account-toggle'}
          aria-expanded={isOpen}
          aria-controls={panelId}
          onClick={() => setOpenedFor(isOpen ? null : location.key)}
          ref={buttonRef}
        >
          <Avatar name={nameOf(user)} url={user.avatarUrl} />
          <span className="account-name">{nameOf(user)}</span>
          <Icon name="chevron" size={14} className="account-chevron" />
        </button>
        <ul id={panelId} className="account-panel" hidden={!isOpen}>
          <li>
            <button type="button" onClick={handleProfile}>
              <Icon name="user" size={18} />
              {t('auth.profile')}
            </button>
          </li>
          <li>
            <button type="button" onClick={handleLogout}>
              <Icon name="logout" size={18} />
              {t('auth.logout')}
            </button>
          </li>
        </ul>
      </div>
      {profileFor === location.key && <ProfileDialog onClose={() => setProfileFor(null)} />}
    </>
  );
}

export default AccountMenu;
