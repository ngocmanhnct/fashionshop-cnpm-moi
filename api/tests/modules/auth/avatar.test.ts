import { describe, expect, it } from 'vitest';
import { AccountModel } from '../../../src/modules/auth/account.model.js';
import { AccountAvatarModel } from '../../../src/modules/auth/avatar.model.js';
import { api, bearer, createAdmin, createCustomer } from '../../helpers.js';

const URL = '/api/auth/me/avatar';
const bytes = (head: number[] | string, size = 64) => {
  const start = Buffer.from(head as string, 'latin1');
  return Buffer.concat([start, Buffer.alloc(size - start.length, 7)]);
};
const JPEG = bytes([0xff, 0xd8, 0xff, 0xe0]);
const PNG = bytes([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const WEBP = bytes('RIFF\x01\x02\x03\x04WEBP');

const upload = (token: string, image: Buffer, type = 'image/jpeg') =>
  api().put(URL).set(bearer(token)).set('Content-Type', type).send(image);

describe('PUT /api/auth/me/avatar', () => {
  it('khách và quản trị viên đặt được ảnh, xem lại không cần đăng nhập', async () => {
    for (const { token } of [await createCustomer(), await createAdmin()]) {
      const before = await api().get('/api/auth/me').set(bearer(token)).expect(200);
      expect(before.body.avatarUrl).toBeNull();

      const { body } = await upload(token, JPEG).expect(200);
      expect(body.avatarUrl).toMatch(/^\/api\/avatars\/[0-9a-f]{32}$/);
      const me = await api().get('/api/auth/me').set(bearer(token)).expect(200);
      expect(me.body.avatarUrl).toBe(body.avatarUrl);

      const image = await api().get(body.avatarUrl).expect(200);
      expect(image.headers['content-type']).toBe('image/jpeg');
      expect(image.headers['cache-control']).toContain('immutable');
      expect(image.headers['cross-origin-resource-policy']).toBe('cross-origin');
      expect(JPEG.equals(image.body)).toBe(true);
    }
  });

  it('loại ảnh lấy theo nội dung, không theo Content-Type', async () => {
    const { token } = await createCustomer();
    for (const [image, type] of [
      [PNG, 'image/png'],
      [WEBP, 'image/webp'],
    ] as const) {
      const { body } = await upload(token, image, 'image/jpeg').expect(200);
      const shown = await api().get(body.avatarUrl).expect(200);
      expect(shown.headers['content-type']).toBe(type);
    }
  });

  it('đổi ảnh thì địa chỉ mới, địa chỉ cũ hết dùng, mỗi tài khoản chỉ giữ 1 ảnh', async () => {
    const { token } = await createCustomer();
    const first = (await upload(token, JPEG).expect(200)).body.avatarUrl;
    const second = (await upload(token, PNG).expect(200)).body.avatarUrl;
    expect(second).not.toBe(first);
    await api().get(first).expect(404);
    await api().get(second).expect(200);
    expect(await AccountAvatarModel.countDocuments()).toBe(1);
  });

  it('2 lần đặt ảnh cùng lúc: địa chỉ đang lưu luôn mở được', async () => {
    const { token } = await createCustomer();
    await Promise.all([upload(token, JPEG).expect(200), upload(token, PNG).expect(200)]);
    const me = await api().get('/api/auth/me').set(bearer(token)).expect(200);
    await api().get(me.body.avatarUrl).expect(200);
  });

  it('không phải ảnh, để trống hoặc sai kiểu dữ liệu thì 400', async () => {
    const { token } = await createCustomer();
    const html = Buffer.from('<script>alert(1)</script>');
    for (const res of [
      await upload(token, html),
      await upload(token, Buffer.alloc(0)),
      await upload(token, JPEG, 'application/octet-stream'),
      await api().put(URL).set(bearer(token)).send({ avatar: 'x' }),
    ]) {
      expect(res.status).toBe(400);
      expect(res.body.code).toBe('AVATAR_INVALID');
    }
    expect(await AccountAvatarModel.countDocuments()).toBe(0);
  });

  it('quá 500 KB thì 413 kèm câu tiếng Việt', async () => {
    const { token } = await createCustomer();
    await upload(token, bytes([0xff, 0xd8, 0xff], 500 * 1024)).expect(200);
    const res = await upload(token, bytes([0xff, 0xd8, 0xff], 500 * 1024 + 1)).expect(413);
    expect(res.body).toMatchObject({
      code: 'AVATAR_TOO_LARGE',
      detail: 'Ảnh đại diện tối đa 500 KB',
    });
  });

  it('chưa đăng nhập thì 401; tài khoản đã xóa thì 404, không để lại ảnh', async () => {
    await api().put(URL).set('Content-Type', 'image/jpeg').send(JPEG).expect(401);
    await api().delete(URL).expect(401);
    const { id, token } = await createCustomer();
    await AccountModel.deleteOne({ _id: id });
    await upload(token, JPEG).expect(404);
    expect(await AccountAvatarModel.countDocuments()).toBe(0);
  });

  it('sửa hồ sơ không làm mất ảnh', async () => {
    const { token } = await createCustomer();
    const { avatarUrl } = (await upload(token, JPEG).expect(200)).body;
    const res = await api()
      .put('/api/auth/me')
      .set(bearer(token))
      .send({ fullName: 'Tên mới' })
      .expect(200);
    expect(res.body.avatarUrl).toBe(avatarUrl);
  });
});

describe('DELETE /api/auth/me/avatar', () => {
  it('gỡ ảnh của mình, không đụng ảnh người khác, gỡ lại vẫn 200', async () => {
    const mine = await createCustomer();
    const other = await createCustomer();
    const { avatarUrl } = (await upload(mine.token, JPEG).expect(200)).body;
    const otherUrl = (await upload(other.token, JPEG).expect(200)).body.avatarUrl;
    for (let i = 0; i < 2; i++) {
      const res = await api().delete(URL).set(bearer(mine.token)).expect(200);
      expect(res.body.avatarUrl).toBeNull();
    }
    await api().get(avatarUrl).expect(404);
    await api().get(otherUrl).expect(200);
  });
});

describe('ảnh của khách ở trang quản trị', () => {
  it('có trong danh sách và chi tiết khách hàng, null khi chưa đặt', async () => {
    const admin = await createAdmin();
    const a = await createCustomer();
    const b = await createCustomer();
    const { avatarUrl } = (await upload(a.token, JPEG).expect(200)).body;
    const get = (path: string) =>
      api().get(`/api/admin/customers${path}`).set(bearer(admin.token)).expect(200);
    const { content } = (await get('')).body;
    const urlOf = (id: number) => content.find((c: { id: number }) => c.id === id).avatarUrl;
    expect(urlOf(a.id)).toBe(avatarUrl);
    expect(urlOf(b.id)).toBeNull();
    expect((await get(`/${a.id}`)).body.avatarUrl).toBe(avatarUrl);
    expect((await get(`/${b.id}`)).body.avatarUrl).toBeNull();
  });
});

describe('GET /api/avatars/:key', () => {
  it('mã sai hoặc không có thì 404', async () => {
    await api().get('/api/avatars/1').expect(404);
    const res = await api()
      .get(`/api/avatars/${'0'.repeat(32)}`)
      .expect(404);
    expect(res.body.code).toBe('AVATAR_NOT_FOUND');
  });
});
