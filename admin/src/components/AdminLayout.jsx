import { Link, Outlet, useLocation } from 'react-router';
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
        <nav className="admin-breadcrumb" aria-label="Vị trí trong trang quản trị">
          <ol>
            <li>{current.section.title}</li>
            {current.child ? (
              <>
                <li>
                  <Link to={current.link.to}>{current.link.label}</Link>
                </li>
                <li aria-current="page">{current.child}</li>
              </>
            ) : (
              <li aria-current="page">{current.link.label}</li>
            )}
          </ol>
        </nav>
      )}
      <Outlet />
    </section>
  );
}

export default AdminLayout;
