import { describe, expect, it } from 'vitest';
import { setLanguage } from '../../src/i18n';
import {
  formatDecimal,
  formatNumber,
  formatPrice,
  formatPriceRange,
  formatShortMoney,
} from '../../src/services/format';

// Intl chèn khoảng trắng không ngắt (U+00A0) trước ký hiệu ₫: so sánh sau khi đổi về dấu cách.
const plain = (text) => text.replace(/\s/g, ' ');

describe('format', () => {
  it('định dạng giá VNĐ, thiếu giá thì hiện gạch ngang', () => {
    expect(plain(formatPrice(150000))).toBe('150.000 ₫');
    expect(formatPrice(null)).toBe('—');
  });

  it('khoảng giá gộp lại khi giá thấp nhất bằng cao nhất', () => {
    expect(plain(formatPriceRange(100000, 100000))).toBe('100.000 ₫');
    expect(plain(formatPriceRange(100000, 150000))).toBe('100.000 ₫ – 150.000 ₫');
    expect(formatPriceRange(null, null)).toBe('—');
  });

  it('số đếm theo kiểu Việt Nam', () => {
    expect(formatNumber(1050)).toBe('1.050');
    expect(formatDecimal(12.34)).toBe('12,3');
    expect(formatShortMoney(1_500_000)).toBe('1,5 tr');
  });

  it('tiếng Anh: dấu phẩy ngăn hàng nghìn, tiền vẫn là VNĐ', () => {
    setLanguage('en');
    expect(formatPrice(150000)).toBe('₫150,000');
    expect(formatNumber(1050)).toBe('1,050');
    expect(formatDecimal(12.34)).toBe('12.3');
    expect(formatShortMoney(1_500_000)).toBe('1.5M');
  });
});
