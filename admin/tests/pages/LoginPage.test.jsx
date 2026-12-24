import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import LoginPage from '../../src/pages/LoginPage';
import { ADMIN, authValue, renderWithContext } from '../renderWithContext';

const problem = (status, detail, errors) => ({ response: { status, data: { detail, errors } } });

function renderPage(overrides, state) {
  const auth = authValue({ user: null, ...overrides });
  return renderWithContext(<LoginPage />, { auth, path: '/login', state });
}

describe('LoginPage', () => {
  it('gửi email đã bỏ khoảng trắng, mật khẩu và lựa chọn ghi nhớ', async () => {
    const { auth } = renderPage({ login: vi.fn(() => Promise.resolve(ADMIN)) });
    await userEvent.type(screen.getByLabelText('Email'), '  admin@example.com ');
    await userEvent.type(screen.getByLabelText('Mật khẩu'), 'MatKhau123');
    await userEvent.click(screen.getByRole('button', { name: 'Đăng nhập' }));
    expect(auth.login).toHaveBeenCalledWith('admin@example.com', 'MatKhau123', true);

    await userEvent.click(screen.getByRole('checkbox', { name: 'Ghi nhớ đăng nhập' }));
    await userEvent.click(screen.getByRole('button', { name: 'Đăng nhập' }));
    expect(auth.login).toHaveBeenLastCalledWith('admin@example.com', 'MatKhau123', false);
  });

  it('hiện lỗi của backend, lỗi từng trường và cho bấm lại', async () => {
    renderPage({
      login: vi.fn(() =>
        Promise.reject(problem(400, 'Dữ liệu không hợp lệ', { email: 'Email không hợp lệ' }))
      ),
    });
    await userEvent.click(screen.getByRole('button', { name: 'Đăng nhập' }));
    expect(await screen.findByText('Dữ liệu không hợp lệ')).toBeInTheDocument();
    expect(screen.getByText('Email không hợp lệ')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Đăng nhập' })).toBeEnabled();
  });

  it('không có đăng ký; quên mật khẩu dẫn sang trang của shop', () => {
    renderPage();
    expect(screen.queryByRole('link', { name: /Đăng ký/ })).toBeNull();
    expect(screen.getByRole('link', { name: 'Quên mật khẩu?' })).toHaveAttribute(
      'href',
      'http://localhost:5173/forgot-password'
    );
  });

  it('đã đăng nhập thì về trang đang muốn vào, không có thì về bảng điều khiển', () => {
    const { unmount } = renderPage({ user: ADMIN }, { from: '/orders/5' });
    expect(screen.getByTestId('location')).toHaveTextContent('/orders/5');
    unmount();
    renderPage({ user: ADMIN });
    expect(screen.getByTestId('location')).toHaveTextContent(/^\/$/);
  });
});
