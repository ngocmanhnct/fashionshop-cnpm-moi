import { fireEvent, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import Layout from '../../src/components/Layout';
import * as catalogApi from '../../src/services/catalogApi';
import { answerConfirm } from '../confirmDialog';
import { authValue, cartValue, renderWithContext, users } from '../renderWithContext';

vi.mock('../../src/services/catalogApi');

function renderLayout(options = {}) {
  return renderWithContext(<Layout />, { path: '/cart', ...options });
}

const registerButton = () =>
  within(screen.getByRole('navigation', { name: 'Tài khoản' })).getByRole('link', {
    name: 'Đăng ký',
  });

describe('Layout', () => {
  beforeEach(() => {
    sessionStorage.clear();
    vi.mocked(catalogApi.getCategories).mockResolvedValue([
      { id: 1, name: 'Giày boots nam' },
      { id: 2, name: 'Giày tây nam' },
      { id: 3, name: 'Ví nữ' },
      { id: 4, name: 'Đồ bơi nữ' },
    ]);
  });

  it('khách chưa đăng nhập thấy giỏ hàng, đăng nhập, đăng ký và chân trang', () => {
    renderLayout({ cart: cartValue({ count: 3 }) });
    const header = screen.getByRole('navigation', { name: 'Tài khoản' });
    expect(within(header).getByRole('link', { name: /^Giỏ hàng/ })).toHaveAttribute(
      'href',
      '/cart'
    );
    expect(within(header).getByLabelText('3 sản phẩm')).toHaveTextContent('3');
    expect(within(header).getByRole('link', { name: 'Đăng nhập' })).toBeInTheDocument();
    expect(within(header).getByRole('link', { name: 'Đăng ký' })).toBeInTheDocument();
    expect(screen.queryByText(/Xin chào/)).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Kiểm tra kết nối backend' })).toHaveAttribute(
      'href',
      '/health'
    );
  });

  it('thông báo mời khảo sát chỉ hiện ở trang chủ và trang sản phẩm, không ở giỏ hàng', () => {
    const notice = () => screen.queryByRole('dialog', { name: 'Cho chúng mình biết gu của bạn' });
    const cart = renderLayout();
    expect(notice()).not.toBeInTheDocument();
    cart.unmount();
    const home = renderLayout({ path: '/' });
    expect(notice()).toBeInTheDocument();
    home.unmount();
    renderLayout({ path: '/products' });
    expect(notice()).toBeInTheDocument();
  });

  it('giỏ hơn 99 sản phẩm hiện 99+', () => {
    renderLayout({ cart: cartValue({ count: 120 }) });
    expect(screen.getByLabelText('120 sản phẩm')).toHaveTextContent('99+');
  });

  it('khách hàng thấy lời chào, lối tắt riêng và đăng xuất về trang chủ', async () => {
    const auth = authValue({ user: users.CUSTOMER });
    renderLayout({ auth, cart: cartValue({ mode: 'account' }) });
    expect(screen.getByText('Xin chào, Khách Thử')).toBeInTheDocument();
    const header = screen.getByRole('navigation', { name: 'Tài khoản' });
    expect(within(header).queryByRole('link', { name: 'Yêu thích' })).not.toBeInTheDocument();
    expect(within(header).getByRole('link', { name: 'Đơn hàng' })).toHaveAttribute(
      'href',
      '/orders'
    );
    expect(within(header).queryByRole('link', { name: 'Đăng nhập' })).not.toBeInTheDocument();

    // Đăng xuất nằm trong bảng mở ra từ lời chào.
    expect(within(header).queryByRole('button', { name: 'Đăng xuất' })).not.toBeInTheDocument();
    await userEvent.click(within(header).getByRole('button', { name: 'Xin chào, Khách Thử' }));
    // Hỏi lại trước: chọn Không thì vẫn đăng nhập, ở nguyên trang, con trỏ về lời chào.
    const greeting = within(header).getByRole('button', { name: 'Xin chào, Khách Thử' });
    await userEvent.click(within(header).getByRole('button', { name: 'Đăng xuất' }));
    expect(await answerConfirm('Không')).toContain('Bạn có muốn đăng xuất không?');
    expect(auth.logout).not.toHaveBeenCalled();
    expect(screen.queryByTestId('location')).not.toBeInTheDocument();
    expect(greeting).toHaveFocus();

    await userEvent.click(greeting);
    await userEvent.click(within(header).getByRole('button', { name: 'Đăng xuất' }));
    await answerConfirm('Đăng xuất');
    expect(auth.logout).toHaveBeenCalledOnce();
    expect((await screen.findByTestId('location')).textContent.trim()).toBe('/');
  });

  it('lối tắt của khách hàng xếp theo thứ tự đơn hàng, giỏ hàng, lời chào', () => {
    renderLayout({
      auth: authValue({ user: users.CUSTOMER }),
      cart: cartValue({ mode: 'account' }),
    });
    const header = screen.getByRole('navigation', { name: 'Tài khoản' });
    // Lời chào đứng sau ảnh đại diện (chữ cái đầu của tên), chỉ so phần chữ.
    const labels = [...header.querySelectorAll('.icon-link')].map(
      (item) => (item.querySelector('.account-greeting') ?? item).textContent
    );
    expect(labels).toEqual(['Đơn hàng', 'Giỏ hàng', 'Xin chào, Khách Thử']);
  });

  it('bảng tài khoản có hồ sơ, yêu thích, ưu đãi, sổ địa chỉ; Esc, bấm ra ngoài, chọn mục thì đóng', async () => {
    renderLayout({
      auth: authValue({ user: users.CUSTOMER }),
      cart: cartValue({ mode: 'account' }),
    });
    const header = screen.getByRole('navigation', { name: 'Tài khoản' });
    const toggle = within(header).getByRole('button', { name: /^Xin chào/ });
    expect(toggle).toHaveAttribute('aria-expanded', 'false');

    await userEvent.click(toggle);
    expect(toggle).toHaveAttribute('aria-expanded', 'true');
    expect(within(header).getByRole('link', { name: 'Hồ sơ' })).toHaveAttribute('href', '/profile');
    expect(within(header).getByRole('link', { name: 'Yêu thích' })).toHaveAttribute(
      'href',
      '/wishlist'
    );
    expect(within(header).getByRole('link', { name: 'Ưu đãi' })).toHaveAttribute('href', '/offers');

    await userEvent.keyboard('{Escape}');
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    expect(toggle).toHaveFocus();

    await userEvent.click(toggle);
    fireEvent.pointerDown(document.body);
    expect(toggle).toHaveAttribute('aria-expanded', 'false');

    await userEvent.click(toggle);
    await userEvent.click(within(header).getByRole('link', { name: 'Sổ địa chỉ' }));
    expect(screen.getByTestId('location')).toHaveTextContent('/addresses');
  });

  it('ẩn dải thông báo miễn phí vận chuyển thì vẫn ẩn khi mở lại trong cùng phiên', async () => {
    const first = renderLayout();
    expect(screen.getByText(/Miễn phí vận chuyển cho đơn/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Ẩn thông báo' }));
    expect(screen.queryByText(/Miễn phí vận chuyển cho đơn/)).not.toBeInTheDocument();
    first.unmount();
    renderLayout();
    expect(screen.queryByText(/Miễn phí vận chuyển cho đơn/)).not.toBeInTheDocument();
  });

  it('nút menu mở và đóng ngăn kéo có các nhóm danh mục', async () => {
    renderLayout({ auth: authValue({ user: users.CUSTOMER }) });
    const toggle = screen.getByRole('button', { name: 'Mở menu' });
    expect(toggle).toHaveAttribute('aria-expanded', 'false');

    await userEvent.click(toggle);
    expect(toggle).toHaveAttribute('aria-expanded', 'true');
    expect(toggle).toHaveAccessibleName('Đóng menu');
    const drawer = document.getElementById(toggle.getAttribute('aria-controls'));
    expect(await within(drawer).findByText('Giày')).toBeInTheDocument();
    expect(within(drawer).getByRole('link', { name: 'Giày tây nam' })).toHaveAttribute(
      'href',
      '/products?categoryId=2'
    );
    expect(within(drawer).getByText('Tài khoản của Khách Thử')).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Quản trị' })).not.toBeInTheDocument();

    // Bấm vào vùng tối bên ngoài ngăn kéo thì đóng.
    await userEvent.click(document.querySelector('.drawer-backdrop'));
    expect(toggle).toHaveAttribute('aria-expanded', 'false');

    // Phím Esc cũng đóng; mở ra thì con trỏ bàn phím nằm trong ngăn kéo.
    await userEvent.click(toggle);
    expect(drawer).toContainElement(document.activeElement);
    await userEvent.keyboard('{Escape}');
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
  });

  it('ngăn kéo của khách hàng có đơn hàng, sổ địa chỉ; bấm liên kết là chuyển trang', async () => {
    renderLayout({
      auth: authValue({ user: users.CUSTOMER }),
      cart: cartValue({ mode: 'account' }),
    });
    const toggle = screen.getByRole('button', { name: 'Mở menu' });
    await userEvent.click(toggle);
    const drawer = document.getElementById(toggle.getAttribute('aria-controls'));
    expect(within(drawer).getByRole('link', { name: 'Sổ địa chỉ' })).toHaveAttribute(
      'href',
      '/addresses'
    );
    await userEvent.click(within(drawer).getByRole('link', { name: 'Đơn hàng' }));
    expect(screen.getByTestId('location')).toHaveTextContent('/orders');
  });

  it('ngăn kéo của khách chưa đăng nhập có nút đăng nhập, đăng ký', async () => {
    renderLayout();
    await userEvent.click(screen.getByRole('button', { name: 'Mở menu' }));
    const drawer = document.querySelector('.drawer-panel');
    expect(within(drawer).getByRole('link', { name: 'Đăng nhập' })).toHaveAttribute(
      'href',
      '/login'
    );
    await userEvent.click(within(drawer).getByRole('link', { name: 'Đăng ký' }));
    expect(screen.getByTestId('location')).toHaveTextContent('/register {"from":"/cart"}');
  });

  it('bấm đăng nhập ở đầu trang thì đăng nhập xong quay lại trang đang xem', async () => {
    renderLayout({ path: '/products?q=giay', route: '/products' });
    const header = screen.getByRole('navigation', { name: 'Tài khoản' });
    await userEvent.click(within(header).getByRole('link', { name: 'Đăng nhập' }));
    expect(screen.getByTestId('location')).toHaveTextContent('/login {"from":"/products?q=giay"}');
  });

  it('bấm nút thì hiện vòng gợn sóng rồi tự xóa', () => {
    renderLayout();
    const button = registerButton();
    fireEvent.pointerDown(button, { button: 0, clientX: 10, clientY: 10 });
    const ripple = button.querySelector('.ripple');
    expect(ripple).not.toBeNull();
    fireEvent.animationEnd(ripple);
    expect(button.querySelector('.ripple')).toBeNull();

    // Chuột phải, phần tử không có hiệu ứng: không vẽ gì.
    fireEvent.pointerDown(button, { button: 2 });
    fireEvent.pointerDown(screen.getByText(/Miễn phí vận chuyển cho đơn/), { button: 0 });
    expect(document.querySelectorAll('.ripple')).toHaveLength(0);
  });

  it('không vẽ gợn sóng khi người dùng bật giảm chuyển động', () => {
    vi.stubGlobal('matchMedia', () => ({ matches: true }));
    try {
      renderLayout();
      fireEvent.pointerDown(registerButton(), { button: 0 });
      expect(document.querySelectorAll('.ripple')).toHaveLength(0);
    } finally {
      vi.unstubAllGlobals();
    }
  });
});
