import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { describe, expect, it, vi } from 'vitest';
import App from '../src/App';
import { AuthContext } from '../src/context/authContext';
import { CartContext } from '../src/context/cartContext';
import ConfirmProvider from '../src/context/ConfirmProvider';
import ToastProvider from '../src/context/ToastProvider';
import { WishlistContext } from '../src/context/wishlistContext';
import { authValue, cartValue, users, wishlistValue } from './renderWithContext';

vi.mock('../src/services/apiClient', () => ({
  default: { get: vi.fn(() => new Promise(() => {})) },
  UNAUTHORIZED_EVENT: 'fashionshop:unauthorized',
}));

function renderApp(path, auth) {
  return render(
    <AuthContext.Provider value={auth}>
      <CartContext.Provider value={cartValue()}>
        <WishlistContext.Provider value={wishlistValue()}>
          <MemoryRouter initialEntries={[path]}>
            <ToastProvider>
              <ConfirmProvider>
                <App />
              </ConfirmProvider>
            </ToastProvider>
          </MemoryRouter>
        </WishlistContext.Provider>
      </CartContext.Provider>
    </AuthContext.Provider>
  );
}

describe('App', () => {
  it.each(['/admin', '/admin/orders'])('%s không còn trong cửa hàng: hiện trang 404', (path) => {
    renderApp(path, authValue({ user: users.CUSTOMER }));
    expect(screen.getByRole('link', { name: 'Về trang chủ' })).toBeInTheDocument();
  });

  it.each(['/checkout', '/orders', '/orders/5', '/addresses', '/wishlist', '/offers', '/profile'])(
    'chưa đăng nhập vào %s thì tới trang đăng nhập',
    (path) => {
      renderApp(path, authValue());
      expect(screen.getByRole('heading', { name: 'Đăng nhập' })).toBeInTheDocument();
    }
  );
});
