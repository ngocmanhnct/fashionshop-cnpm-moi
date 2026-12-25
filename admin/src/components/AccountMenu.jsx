import { useId, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router';
import { useClickOutside } from '../hooks/useClickOutside';
import { t } from '../i18n';
import vietnamese from '../locales/vi/auth.json';
import Icon from './Icon';

// Tài khoản quản trị backend tạo sẵn mang tên mặc định này: chưa ai đổi thì dịch, đã đổi thì hiện đúng tên đã đặt.
const nameOf = (user) =>
  user.fullName === vietnamese.defaultName ? t('auth.defaultName') : user.fullName;

/**
 * Tên tài khoản trên thanh trên cùng, bấm vào thì mở bảng nhỏ: hồ sơ, đăng xuất. Esc, bấm ra ngoài
 * hay chuyển trang thì đóng.
 */
function AccountMenu({ user, onLogout }) {
  const location = useLocation();
  // Bảng đang mở gắn với lượt chuyển trang lúc mở: sang trang khác là tự đóng.
  const [openedFor, setOpenedFor] = useState(null);
  const isOpen = openedFor === location.key;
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

  // Đóng bảng và đưa con trỏ về nút tên trước khi hỏi: chọn "Không" thì con trỏ quay lại đúng đó.
  const handleLogout = () => {
    buttonRef.current?.focus();
    close();
    onLogout();
  };

  return (
    <div className="account-menu" ref={rootRef} onKeyDown={handleKeyDown}>
      <button
        type="button"
        className={isOpen ? 'icon-link account-toggle is-open' : 'icon-link account-toggle'}
        aria-expanded={isOpen}
        aria-controls={panelId}
        onClick={() => setOpenedFor(isOpen ? null : location.key)}
        ref={buttonRef}
      >
        <Icon name="user" />
        <span className="account-name">{nameOf(user)}</span>
        <Icon name="chevron" size={14} className="account-chevron" />
      </button>
      <ul id={panelId} className="account-panel" hidden={!isOpen}>
        <li>
          <Link to="/profile" onClick={close}>
            <Icon name="user" size={18} />
            {t('auth.profile')}
          </Link>
        </li>
        <li>
          <button type="button" onClick={handleLogout}>
            <Icon name="logout" size={18} />
            {t('auth.logout')}
          </button>
        </li>
      </ul>
    </div>
  );
}

export default AccountMenu;
