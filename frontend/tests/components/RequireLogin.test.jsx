import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import RequireLogin from '../../src/components/RequireLogin';
import { authValue, renderWithContext, users } from '../renderWithContext';

describe('RequireLogin', () => {
  const renderGuard = (auth) =>
    renderWithContext(
      <RequireLogin>
        <p>Hồ sơ</p>
      </RequireLogin>,
      { auth, path: '/profile' }
    );

  it('đang kiểm tra đăng nhập thì hiện đang tải', () => {
    renderGuard(authValue({ loading: true }));
    expect(screen.getByText('Đang tải...')).toBeInTheDocument();
  });

  it('chưa đăng nhập thì tới /login, nhớ trang đang muốn vào', () => {
    renderGuard(authValue());
    expect(screen.getByTestId('location')).toHaveTextContent('/login {"from":"/profile"}');
  });

  it('đã đăng nhập thì hiện nội dung', () => {
    renderGuard(authValue({ user: users.CUSTOMER }));
    expect(screen.getByText('Hồ sơ')).toBeInTheDocument();
  });
});
