import { describe, expect, it } from 'vitest';
import { setLanguage } from '../../src/i18n';
import { getErrorMessage, getFieldErrors } from '../../src/services/errorMessage';

describe('errorMessage', () => {
  it('báo không kết nối được khi không có phản hồi', () => {
    expect(getErrorMessage(new Error('Network Error'))).toMatch('Không kết nối được');
  });

  it('dùng detail của ProblemDetail, thiếu thì dùng thông báo dự phòng', () => {
    expect(getErrorMessage({ response: { data: { detail: 'Hết hàng' } } })).toBe('Hết hàng');
    expect(getErrorMessage({ response: { data: {} } }, 'Lỗi riêng')).toBe('Lỗi riêng');
    expect(getErrorMessage({ response: {} })).toBe('Có lỗi xảy ra, vui lòng thử lại');
  });

  it('đọc lỗi từng trường, không có thì trả về object rỗng', () => {
    const error = { response: { data: { errors: { email: 'Email không hợp lệ' } } } };
    expect(getFieldErrors(error)).toEqual({ email: 'Email không hợp lệ' });
    expect(getFieldErrors(new Error('x'))).toEqual({});
  });

  it('tiếng Anh: dịch theo mã lỗi, mã chưa có bản dịch thì giữ câu của backend', () => {
    const taken = { detail: 'Mã SKU A1 đã được dùng cho biến thể khác', code: 'SKU_TAKEN' };
    const response = (data) => ({ response: { data } });
    expect(getErrorMessage(response(taken))).toBe(taken.detail);

    setLanguage('en');
    expect(getErrorMessage(response({ ...taken, params: { sku: 'A1' } }))).toBe(
      'SKU A1 is already used by another variant'
    );
    expect(getErrorMessage(response({ detail: 'Lỗi mới', code: 'LOI_MOI' }))).toBe('Lỗi mới');
    const errors = { name: 'Tên không được để trống', note: 'Lỗi mới' };
    expect(getFieldErrors(response({ errors, errorCodes: { name: 'NAME_REQUIRED' } }))).toEqual({
      name: 'Enter a name',
      note: 'Lỗi mới',
    });
  });
});
