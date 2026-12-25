import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import App from '../src/App';
import { AuthContext } from '../src/context/authContext';
import ConfirmProvider from '../src/context/ConfirmProvider';
import ToastProvider from '../src/context/ToastProvider';
import { mockApi } from './apiMock';
import { ADMIN, authValue } from './renderWithContext';

function renderApp(path, user = ADMIN) {
  return render(
    <AuthContext.Provider value={authValue({ user })}>
      <MemoryRouter initialEntries={[path]}>
        <ToastProvider>
          <ConfirmProvider>
            <App />
          </ConfirmProvider>
        </ToastProvider>
      </MemoryRouter>
    </AuthContext.Provider>
  );
}

describe('App', () => {
  let api;
  beforeEach(() => {
    vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
    // Backend chưa trả lời: chỉ kiểm tra đường dẫn nào ra trang nào.
    api = mockApi(() => new Promise(() => {}));
  });
  afterEach(() => api.restore());

  it.each([
    ['/', 'Bảng điều khiển'],
    ['/products', 'Sản phẩm'],
    ['/products/new', 'Thêm sản phẩm'],
    ['/vouchers/new', 'Tạo mã giảm giá'],
    ['/categories', 'Danh mục'],
    ['/brands', 'Thương hiệu'],
    ['/orders', 'Đơn hàng'],
    ['/customers', 'Khách hàng'],
    ['/vouchers', 'Mã giảm giá'],
    ['/recommendations', 'Hiệu quả gợi ý'],
    ['/profile', 'Hồ sơ cá nhân'],
    ['/khong-co', 'Không tìm thấy trang'],
  ])('%s mở trang "%s"', (path, heading) => {
    renderApp(path);
    expect(screen.getByRole('heading', { level: 1, name: heading })).toBeInTheDocument();
    expect(screen.getByRole('complementary', { name: 'Menu quản trị' })).toBeInTheDocument();
  });

  it.each([
    ['/products/5', '/api/admin/products/5'],
    ['/orders/5', '/api/admin/orders/5'],
    ['/customers/5', '/api/admin/customers/5'],
    ['/vouchers/5', '/api/admin/vouchers/5'],
    ['/segments', '/api/admin/segments'],
    ['/segments/VIP', '/api/admin/segments/VIP'],
  ])('%s tải đúng dữ liệu của mục đó', async (path, url) => {
    renderApp(path);
    await waitFor(() => expect(api.requests.map((request) => request.url)).toContain(url));
  });

  it.each(['/', '/orders', '/khong-co'])('chưa đăng nhập vào %s thì ra trang đăng nhập', (path) => {
    renderApp(path, null);
    expect(screen.getByRole('heading', { level: 1, name: 'Đăng nhập quản trị' })).toBeVisible();
    expect(screen.queryByRole('complementary', { name: 'Menu quản trị' })).toBeNull();
    expect(api.requests).toHaveLength(0);
  });

  it('chọn tiếng Anh ở bảng cài đặt thì cả trang đổi sang tiếng Anh, chữ đang gõ giữ nguyên', async () => {
    renderApp('/products/new');
    await userEvent.type(screen.getByLabelText('Tên sản phẩm'), 'Áo thun');
    await userEvent.click(screen.getByRole('button', { name: 'Cài đặt' }));
    await userEvent.click(screen.getByRole('radio', { name: 'English' }));
    expect(screen.getByRole('heading', { level: 1, name: 'Add product' })).toBeInTheDocument();
    expect(screen.getByRole('complementary', { name: 'Admin menu' })).toBeInTheDocument();
    expect(screen.getByLabelText('Product name')).toHaveValue('Áo thun');
  });
});
