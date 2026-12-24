import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import RequireAdmin from '../../src/components/RequireAdmin';
import { authValue, renderWithContext, ADMIN } from '../renderWithContext';

function renderGuard(auth) {
  return renderWithContext(
    <RequireAdmin>
      <p>Nội dung được bảo vệ</p>
    </RequireAdmin>,
    { auth, path: '/orders?status=PENDING' }
  );
}

describe('RequireAdmin', () => {
  it('đang kiểm tra đăng nhập thì hiện đang tải', () => {
    renderGuard(authValue({ user: null, loading: true }));
    expect(screen.getByText('Đang tải...')).toBeInTheDocument();
  });

  it('chưa đăng nhập thì tới /login, nhớ trang đang muốn vào', () => {
    renderGuard(authValue({ user: null }));
    expect(screen.getByTestId('location')).toHaveTextContent(
      '/login {"from":"/orders?status=PENDING"}'
    );
    expect(screen.queryByText('Nội dung được bảo vệ')).not.toBeInTheDocument();
  });

  it('đã đăng nhập thì hiện nội dung', () => {
    renderGuard(authValue({ user: ADMIN }));
    expect(screen.getByText('Nội dung được bảo vệ')).toBeInTheDocument();
  });
});
