import { Link, NavLink, Outlet } from 'react-router';
import { useAuth } from '../hooks/useAuth';
import Icon from './Icon';
import { BagArt } from './OrderArt';
import { nameInitial } from '../services/format';

// Tên ở đây cố ý khác các liên kết trên thanh trên cùng: test E2E tìm liên kết theo tên.
const LINKS = [
  { to: '/profile', icon: 'user', label: 'Thông tin tài khoản' },
  { to: '/orders', icon: 'bag', label: 'Đơn đặt hàng' },
  { to: '/addresses', icon: 'pin', label: 'Địa chỉ nhận hàng' },
  { to: '/wishlist', icon: 'heart', label: 'Sản phẩm yêu thích' },
  { to: '/offers', icon: 'ticket', label: 'Mã của tôi' },
];

/**
 * Khung các trang tài khoản của khách hàng: menu và khối mời mua sắm bên trái, nội dung trang bên phải. Chưa đăng nhập
 * thì chỉ hiện nội dung (trang tự chặn bằng RequireLogin).
 */
function AccountLayout() {
  const { user } = useAuth();
  if (!user) return <Outlet />;
  return (
    <div className="account">
      <aside className="account-aside">
        <div className="account-side">
          <div className="account-who">
            <span className="account-avatar" aria-hidden="true">
              {nameInitial(user.fullName)}
            </span>
            <div>
              <strong>{user.fullName}</strong>
              <span className="muted small">{user.email}</span>
            </div>
          </div>
          <nav aria-label="Tài khoản của tôi">
            <ul>
              {LINKS.map((link) => (
                <li key={link.to}>
                  <NavLink to={link.to}>
                    <Icon name={link.icon} size={18} />
                    {link.label}
                  </NavLink>
                </li>
              ))}
            </ul>
          </nav>
        </div>
        <div className="account-promo">
          <BagArt className="account-promo-art" />
          <p>
            Mua sắm thông minh
            <br />
            Nhận nhiều ưu đãi hơn!
          </p>
          <Link to="/products" className="btn btn-primary">
            Khám phá ngay <Icon name="arrow" size={18} />
          </Link>
        </div>
      </aside>
      <div className="account-content">
        <Outlet />
      </div>
    </div>
  );
}

export default AccountLayout;
