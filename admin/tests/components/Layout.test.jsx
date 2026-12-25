import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import Layout from '../../src/components/Layout';
import { answerConfirm } from '../confirmDialog';
import { renderWithContext } from '../renderWithContext';

const header = () => screen.getByRole('navigation', { name: 'Tài khoản' });
const accountButton = () => within(header()).getByRole('button', { name: 'Quản Trị' });

describe('Layout', () => {
  it('thanh trên cùng có tên web, tên tài khoản, công tắc sáng/tối', () => {
    renderWithContext(<Layout />);
    expect(screen.getByRole('link', { name: /Fashion Shop/ })).toHaveAttribute('href', '/');
    expect(accountButton()).toBeInTheDocument();
    expect(within(header()).getByRole('switch', { name: 'Giao diện tối' })).toBeInTheDocument();
  });

  it('bấm tên tài khoản thì mở bảng có hồ sơ; Esc, bấm ra ngoài, chọn mục thì đóng', async () => {
    renderWithContext(<Layout />);
    const profile = () => screen.queryByRole('link', { name: 'Hồ sơ' });
    expect(profile()).toBeNull();

    await userEvent.click(accountButton());
    expect(profile()).toHaveAttribute('href', '/profile');
    await userEvent.keyboard('{Escape}');
    expect(profile()).toBeNull();
    expect(accountButton()).toHaveFocus();

    await userEvent.click(accountButton());
    await userEvent.click(document.body);
    expect(profile()).toBeNull();

    await userEvent.click(accountButton());
    await userEvent.click(profile());
    expect(screen.getByTestId('location')).toHaveTextContent('/profile');
  });

  it('đăng xuất phải hỏi lại trước', async () => {
    const { auth } = renderWithContext(<Layout />, { path: '/orders' });
    await userEvent.click(accountButton());
    await userEvent.click(screen.getByRole('button', { name: 'Đăng xuất' }));
    await answerConfirm('Không');
    expect(auth.logout).not.toHaveBeenCalled();

    await userEvent.click(accountButton());
    await userEvent.click(screen.getByRole('button', { name: 'Đăng xuất' }));
    expect(await answerConfirm('Đăng xuất')).toContain('Bạn có muốn đăng xuất không?');
    expect(auth.logout).toHaveBeenCalledTimes(1);
  });
});
