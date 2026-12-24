import { screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import AdminLayout from '../../src/components/AdminLayout';
import { renderWithContext } from '../renderWithContext';

describe('AdminLayout', () => {
  it.each([
    ['/segments/VIP', 'Phân nhóm khách hàng', '/segments', 'Hồ sơ nhóm'],
    ['/products/new', 'Sản phẩm', '/products', 'Thêm sản phẩm'],
    ['/products/5', 'Sản phẩm', '/products', 'Sửa sản phẩm'],
    ['/vouchers/new', 'Mã giảm giá', '/vouchers', 'Tạo mã giảm giá'],
    ['/vouchers/5', 'Mã giảm giá', '/vouchers', 'Sửa mã giảm giá'],
    ['/orders/5', 'Đơn hàng', '/orders', 'Chi tiết đơn hàng'],
    ['/customers/5', 'Danh sách khách hàng', '/customers', 'Chi tiết khách hàng'],
  ])('trang con %s có liên kết về mục cha', (path, parent, href, current) => {
    renderWithContext(<AdminLayout />, { path, route: '/*' });
    const breadcrumb = screen.getByRole('navigation', { name: 'Vị trí trong trang quản trị' });
    expect(within(breadcrumb).getByRole('link', { name: parent })).toHaveAttribute('href', href);
    expect(within(breadcrumb).getByText(current)).toHaveAttribute('aria-current', 'page');
  });

  it('trang chủ có tiêu đề lớn riêng nên không hiện vị trí', () => {
    renderWithContext(<AdminLayout />, { path: '/', route: '/*' });
    expect(screen.queryByRole('navigation', { name: 'Vị trí trong trang quản trị' })).toBeNull();
  });

  it('đường dẫn không thuộc mục nào thì không hiện vị trí', () => {
    renderWithContext(<AdminLayout />, { path: '/khong-co', route: '/*' });
    expect(screen.queryByRole('navigation', { name: 'Vị trí trong trang quản trị' })).toBeNull();
  });
});
