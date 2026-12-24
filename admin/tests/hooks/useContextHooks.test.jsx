import { renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { AuthContext } from '../../src/context/authContext';
import { useAuth } from '../../src/hooks/useAuth';
import { useConfirm } from '../../src/hooks/useConfirm';

describe('useAuth, useConfirm', () => {
  it('báo lỗi khi dùng ngoài Provider', () => {
    // React ghi lỗi của component ra console, test chỉ cần biết hook ném lỗi.
    vi.spyOn(console, 'error').mockImplementation(() => {});
    expect(() => renderHook(() => useAuth())).toThrow('useAuth phải dùng bên trong <AuthProvider>');
    expect(() => renderHook(() => useConfirm())).toThrow(
      'useConfirm phải dùng bên trong <ConfirmProvider>'
    );
  });

  it('trả giá trị của Provider', () => {
    const value = { user: null };
    const { result } = renderHook(() => useAuth(), {
      wrapper: ({ children }) => (
        <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
      ),
    });
    expect(result.current).toBe(value);
  });
});
