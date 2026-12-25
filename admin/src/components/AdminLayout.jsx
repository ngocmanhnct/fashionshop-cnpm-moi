import { Link, Outlet, useLocation } from 'react-router';
import { t } from '../i18n';
import { findAdminLocation } from '../services/adminMenu';

/**
 * Phần nội dung của trang quản trị: dòng "đang ở đâu" (nhóm › mục › trang con) rồi tới trang. Nội dung hiện dần
 * khi đổi mục, menu (Sidebar trong Layout) đứng yên. Trang chủ có tiêu đề lớn riêng nên không có dòng
 * vị trí.
 */
function AdminLayout() {
  const { pathname } = useLocation();
  const current = findAdminLocation(pathname);
  return (
    <section key={pathname} className="admin-content page-transition">
      {current && pathname !== '/' && (
        <nav className="admin-breadcrumb" aria-label={t('layout.breadcrumb')}>
          <ol>
            <li>{t(current.section.title)}</li>
            {current.child ? (
              <>
                <li>
                  <Link to={current.link.to}>{t(current.link.label)}</Link>
                </li>
                <li aria-current="page">{t(current.child)}</li>
              </>
            ) : (
              <li aria-current="page">{t(current.link.label)}</li>
            )}
          </ol>
        </nav>
      )}
      <Outlet />
    </section>
  );
}

export default AdminLayout;
