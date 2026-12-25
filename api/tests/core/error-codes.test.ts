import { describe, expect, it } from 'vitest';
import { createProduct } from '../fixtures.js';
import { api, bearer, createAdmin } from '../helpers.js';

// Trang quản trị bản tiếng Anh dịch lỗi theo mã; câu tiếng Việt vẫn gửi kèm cho cửa hàng.
describe('mã lỗi trong phản hồi', () => {
  it('lỗi từng trường có mã riêng bên cạnh câu tiếng Việt', async () => {
    const { token } = await createAdmin();
    const res = await api()
      .post('/api/admin/categories')
      .set(bearer(token))
      .send({ name: ' ' })
      .expect(400);
    expect(res.body).toMatchObject({
      detail: 'Dữ liệu không hợp lệ',
      code: 'INVALID_DATA',
      errors: { name: 'Tên không được để trống' },
      errorCodes: { name: 'NAME_REQUIRED' },
    });
  });

  it('câu cố định có mã, câu có số liệu có thêm params', async () => {
    const { token } = await createAdmin();
    const { category } = await createProduct({
      variants: [{ price: 1000, stock: 1, skuCode: 'TRUNG-1' }],
    });
    const missing = await api().get('/api/admin/products/999999').set(bearer(token)).expect(404);
    expect(missing.body).toMatchObject({
      detail: 'Không tìm thấy sản phẩm',
      code: 'PRODUCT_NOT_FOUND',
    });
    const taken = await api()
      .post('/api/admin/products')
      .set(bearer(token))
      .send({
        name: 'Áo trùng mã',
        categoryId: category.id,
        variants: [{ price: 1000, stock: 1, skuCode: 'TRUNG-1' }],
      })
      .expect(409);
    expect(taken.body).toMatchObject({
      detail: 'Mã SKU TRUNG-1 đã được dùng cho biến thể khác',
      code: 'SKU_TAKEN',
      params: { sku: 'TRUNG-1' },
    });
    const param = await api().get('/api/admin/orders?page=x').set(bearer(token)).expect(400);
    expect(param.body).toMatchObject({ code: 'PARAM_INVALID', params: { name: 'page' } });
  });

  it('chưa đăng nhập, đăng nhập sai cũng có mã', async () => {
    const anonymous = await api().get('/api/admin/orders').expect(401);
    expect(anonymous.body.code).toBe('LOGIN_REQUIRED');
    const wrong = await api()
      .post('/api/auth/login')
      .send({ email: 'khong-co@example.com', password: 'Sai-mat-khau-1' })
      .expect(401);
    expect(wrong.body).toMatchObject({
      detail: 'Email hoặc mật khẩu không đúng',
      code: 'LOGIN_FAILED',
    });
  });
});
