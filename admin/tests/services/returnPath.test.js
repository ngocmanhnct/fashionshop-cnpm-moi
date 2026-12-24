import { describe, expect, it } from 'vitest';
import { landingPath } from '../../src/services/returnPath';

describe('landingPath', () => {
  it('về trang đang muốn vào, không có thì về bảng điều khiển', () => {
    expect(landingPath('/orders/5?a=1#x')).toBe('/orders/5?a=1#x');
    expect(landingPath(undefined)).toBe('/');
  });

  it('không quay lại chính trang đăng nhập, không chuyển sang trang web khác', () => {
    expect(landingPath('/login')).toBe('/');
    expect(landingPath('/login?x=1')).toBe('/');
    expect(landingPath('//evil.example')).toBe('/');
    expect(landingPath('https://evil.example')).toBe('/');
  });
});
