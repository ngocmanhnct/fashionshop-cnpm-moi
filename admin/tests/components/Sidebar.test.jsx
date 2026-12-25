import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import Layout from '../../src/components/Layout';
import { SIDEBAR_KEY } from '../../src/services/sidebarState';
import { renderWithContext } from '../renderWithContext';

const renderLayout = (path = '/') => renderWithContext(<Layout />, { path, route: '/*' });
const menu = () => within(screen.getByRole('complementary', { name: 'Menu quản trị' }));
const group = (name) => menu().getByRole('button', { name });
const link = (name) => menu().queryByRole('link', { name });

beforeEach(() => {
  vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
});
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('Menu quản trị', () => {
  it('nhóm nhiều mục lúc đầu mở hết và đóng mở được, nhóm 1 mục là liên kết thẳng', async () => {
    renderLayout('/');
    expect(link('Bảng điều khiển')).toHaveClass('active');
    expect(link('Hiệu quả gợi ý')).toHaveAttribute('href', '/recommendations');
    expect(group('Cửa hàng')).toHaveAttribute('aria-expanded', 'true');
    expect(link('Sản phẩm')).toHaveAttribute('href', '/products');
    expect(link('Danh sách khách hàng')).toHaveTextContent(/^Danh sách$/);

    // Đóng 1 nhóm không ảnh hưởng nhóm khác.
    await userEvent.click(group('Cửa hàng'));
    expect(link('Sản phẩm')).toBeNull();
    expect(link('Đơn hàng')).toBeInTheDocument();

    await userEvent.click(group('Cửa hàng'));
    expect(link('Sản phẩm')).toBeInTheDocument();
  });

  it('nhóm chứa trang đang xem tự mở, trang con đánh dấu mục cha', () => {
    renderLayout('/orders/5');
    expect(group('Bán hàng')).toHaveAttribute('aria-expanded', 'true');
    expect(link('Đơn hàng')).toHaveClass('active');
    expect(link('Bảng điều khiển')).not.toHaveClass('active');
  });

  it('logo: ảnh ngang khi mở rộng, biểu tượng vuông khi thu nhỏ, đều về trang đầu', async () => {
    renderLayout('/orders');
    const logo = () => within(link('Aura Boutique')).getByRole('img');
    expect(link('Aura Boutique')).toHaveAttribute('href', '/');
    expect(logo()).toHaveAttribute('src', '/logo-ngang.webp');

    await userEvent.click(group('Thu nhỏ menu'));
    expect(link('Aura Boutique')).toHaveAttribute('href', '/');
    expect(logo()).toHaveAttribute('src', '/favicon.png');
  });

  it('thu nhỏ: nhớ lựa chọn, mục con bật ra bên cạnh, Esc và bấm ra ngoài thì đóng', async () => {
    const { unmount } = renderLayout('/orders');
    await userEvent.click(group('Thu nhỏ menu'));
    // Nút giữ nguyên chỗ trong menu nên con trỏ không bị mất khi đổi bề rộng.
    expect(group('Mở rộng menu')).toHaveFocus();
    expect(localStorage.getItem(SIDEBAR_KEY)).toBe('compact');
    unmount();

    renderLayout('/orders');
    expect(group('Mở rộng menu')).toHaveAttribute('aria-expanded', 'false');
    expect(link('Đơn hàng')).toBeNull();

    await userEvent.click(group('Bán hàng'));
    expect(link('Đơn hàng')).toBeInTheDocument();
    await userEvent.keyboard('{Escape}');
    expect(link('Đơn hàng')).toBeNull();
    expect(group('Bán hàng')).toHaveFocus();

    await userEvent.click(group('Bán hàng'));
    await userEvent.click(document.body);
    expect(link('Đơn hàng')).toBeNull();

    // Bảng bật ra chỉ có các mục con, không lặp tên nhóm, nên mục hiện tên đầy đủ.
    await userEvent.click(group('Khách hàng'));
    const items = within(menu().getByRole('list', { name: 'Khách hàng' })).getAllByRole('listitem');
    expect(items.map((item) => item.textContent)).toEqual([
      'Danh sách khách hàng',
      'Phân nhóm khách hàng',
    ]);

    // Chọn 1 mục: sang trang đó, bảng đóng, menu vẫn thu nhỏ.
    await userEvent.click(group('Cửa hàng'));
    await userEvent.click(link('Danh mục'));
    expect(link('Danh mục')).toBeNull();
    expect(group('Cửa hàng')).toHaveClass('has-current');
    expect(screen.getByRole('button', { name: 'Mở rộng menu' })).toBeInTheDocument();
  });

  it('màn hình hẹp: menu là ngăn kéo, đóng bằng nút, Esc hoặc khi chọn mục', async () => {
    vi.stubGlobal('matchMedia', () => ({ matches: true }));
    localStorage.setItem(SIDEBAR_KEY, 'compact');
    renderLayout('/orders');
    const aside = screen.getByRole('complementary', { name: 'Menu quản trị' });
    const toggle = screen.getByRole('button', { name: 'Mở menu' });
    expect(aside).not.toHaveClass('is-open');
    // Ngăn kéo luôn hiện đủ chữ, kể cả khi đang chọn thu nhỏ ở màn hình rộng.
    expect(aside).not.toHaveClass('is-compact');
    expect(screen.queryByRole('button', { name: /^(Thu nhỏ|Mở rộng) menu$/ })).toBeNull();

    await userEvent.click(toggle);
    expect(aside).toHaveClass('is-open');
    expect(menu().getByRole('button', { name: 'Đóng menu' })).toHaveFocus();
    await userEvent.keyboard('{Escape}');
    expect(aside).not.toHaveClass('is-open');
    expect(toggle).toHaveFocus();

    await userEvent.click(toggle);
    await userEvent.click(link('Mã giảm giá'));
    expect(aside).not.toHaveClass('is-open');
  });
});
