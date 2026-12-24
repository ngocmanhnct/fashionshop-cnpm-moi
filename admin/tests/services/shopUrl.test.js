import { describe, expect, it } from 'vitest';
import { imageUrl, shopUrl } from '../../src/services/shopUrl';

// Không đặt VITE_SHOP_URL: lúc phát triển và chạy test dùng địa chỉ của "npm run dev" bên shop.
describe('shopUrl', () => {
  it('ghép đường dẫn vào địa chỉ shop', () => {
    expect(shopUrl('/forgot-password')).toBe('http://localhost:5173/forgot-password');
  });

  it('ảnh nằm trong thư mục public của shop thì lấy từ shop', () => {
    expect(imageUrl('/anh-hm/0682238003.webp')).toBe(
      'http://localhost:5173/anh-hm/0682238003.webp'
    );
  });

  it('ảnh ở địa chỉ web khác thì giữ nguyên', () => {
    expect(imageUrl('https://cdn.example/a.webp')).toBe('https://cdn.example/a.webp');
    expect(imageUrl('//cdn.example/a.webp')).toBe('//cdn.example/a.webp');
  });
});
