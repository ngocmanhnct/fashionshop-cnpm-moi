import { render } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router';
import { vi } from 'vitest';
import { AuthContext } from '../src/context/authContext';
import ConfirmProvider from '../src/context/ConfirmProvider';
import ToastProvider from '../src/context/ToastProvider';

export const ADMIN = { id: 1, email: 'admin@example.com', fullName: 'Quản Trị', role: 'ADMIN' };

/** Giá trị giả của AuthContext: mặc định quản trị viên đã đăng nhập. */
export function authValue(overrides = {}) {
  return {
    user: ADMIN,
    loading: false,
    login: vi.fn(),
    logout: vi.fn(),
    updateUser: vi.fn(),
    ...overrides,
  };
}

// Trang bị chuyển tới (Navigate) hiện đường dẫn và state để test kiểm tra.
function LocationProbe() {
  const location = useLocation();
  return (
    <p data-testid="location">
      {location.pathname}
      {location.search}
      {location.state ? ` ${JSON.stringify(location.state)}` : ''}
    </p>
  );
}

/**
 * Vẽ ui ở đường dẫn path (có thể kèm ?truy vấn, #neo) với AuthContext giả và router trong bộ nhớ.
 * route là mẫu đường dẫn của ui (vd '/products/:id'); mọi đường dẫn khác hiện
 * LocationProbe.
 */
export function renderWithContext(
  ui,
  { auth = authValue(), path = '/', route = path.split(/[?#]/)[0], state } = {}
) {
  const [beforeHash, hash = ''] = path.split('#');
  const [pathname, search = ''] = beforeHash.split('?');
  const entry = {
    pathname,
    search: search ? `?${search}` : '',
    hash: hash ? `#${hash}` : '',
    state,
  };
  const tree = (element) => (
    <AuthContext.Provider value={auth}>
      <MemoryRouter initialEntries={[entry]}>
        <ToastProvider>
          <ConfirmProvider>
            <Routes>
              <Route path={route} element={element} />
              <Route path="*" element={<LocationProbe />} />
            </Routes>
          </ConfirmProvider>
        </ToastProvider>
      </MemoryRouter>
    </AuthContext.Provider>
  );
  const result = render(tree(ui));
  // rerender giữ nguyên Context và router, chỉ thay ui.
  return { ...result, rerender: (next) => result.rerender(tree(next)), auth };
}
