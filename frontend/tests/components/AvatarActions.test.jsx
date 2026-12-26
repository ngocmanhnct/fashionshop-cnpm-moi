import { fireEvent, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import AvatarActions from '../../src/components/AvatarActions';
import * as authApi from '../../src/services/authApi';
import { exportAvatar, readImage, releaseImage } from '../../src/services/avatarImage';
import { authValue, renderWithContext, users } from '../renderWithContext';

vi.mock('../../src/services/authApi');
vi.mock('../../src/services/avatarImage', async (importOriginal) => ({
  ...(await importOriginal()),
  readImage: vi.fn(),
  releaseImage: vi.fn(),
  exportAvatar: vi.fn(),
}));

const USER = { ...users.CUSTOMER, avatarUrl: null };
const WITH_AVATAR = { ...USER, avatarUrl: '/api/avatars/aa' };
const FILE = new File(['x'], 'anh.png', { type: 'image/png' });
const PHOTO = { url: 'blob:anh', width: 4000, height: 3000 };
const SMALL = new Blob(['nho'], { type: 'image/jpeg' });

const renderActions = (user) =>
  renderWithContext(<AvatarActions />, { auth: authValue({ user }) }).auth;
const button = (name) => screen.queryByRole('button', { name });
const dialog = () => screen.queryByRole('dialog', { name: 'Cắt ảnh đại diện' });
const lastCrop = () => exportAvatar.mock.lastCall[1];

async function choose() {
  await userEvent.upload(screen.getByLabelText('Chọn ảnh đại diện'), FILE);
}

/** Khung cắt rộng 300px: 1px trên màn hình là 10 điểm ảnh của ảnh gốc (cạnh 3000). */
function frame() {
  const element = screen.getByRole('group', { name: 'Khung cắt ảnh' });
  element.setPointerCapture = vi.fn();
  element.getBoundingClientRect = () => ({ width: 300 });
  return element;
}

describe('AvatarActions', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    readImage.mockResolvedValue(PHOTO);
    exportAvatar.mockResolvedValue(SMALL);
    authApi.uploadAvatar.mockResolvedValue(WITH_AVATAR);
    authApi.removeAvatar.mockResolvedValue(USER);
  });

  it('chọn ảnh thì mở khung cắt, chưa gửi; bấm Lưu ảnh mới gửi và cập nhật tài khoản', async () => {
    const auth = renderActions(USER);
    expect(button('Gỡ ảnh')).toBeNull();
    await choose();
    expect(dialog()).toBeInTheDocument();
    expect(authApi.uploadAvatar).not.toHaveBeenCalled();
    await userEvent.click(button('Lưu ảnh'));
    expect(await screen.findByText('Đã đổi ảnh đại diện')).toBeInTheDocument();
    expect(exportAvatar).toHaveBeenCalledWith(PHOTO, { zoom: 1, x: 2000, y: 1500 });
    expect(authApi.uploadAvatar).toHaveBeenCalledWith(SMALL);
    expect(auth.updateUser).toHaveBeenCalledWith(WITH_AVATAR);
    expect(dialog()).toBeNull();
    expect(releaseImage).toHaveBeenCalledWith(PHOTO);
  });

  it('kéo ảnh sang phải thì lấy phần bên trái, không kéo ra ngoài ảnh được', async () => {
    renderActions(USER);
    await choose();
    const area = frame();
    fireEvent.pointerDown(area, { pointerId: 1, clientX: 100, clientY: 100 });
    fireEvent.pointerMove(area, { pointerId: 1, clientX: 130, clientY: 180 });
    // Ngón tay khác không làm ảnh nhảy.
    fireEvent.pointerMove(area, { pointerId: 2, clientX: 0, clientY: 0 });
    fireEvent.pointerUp(area, { pointerId: 1 });
    fireEvent.pointerMove(area, { pointerId: 1, clientX: 0, clientY: 0 });
    await userEvent.click(button('Lưu ảnh'));
    expect(lastCrop()).toEqual({ zoom: 1, x: 1700, y: 1500 });
  });

  it('phóng to bằng thanh trượt, dời ảnh bằng phím mũi tên', async () => {
    renderActions(USER);
    await choose();
    fireEvent.change(screen.getByRole('slider', { name: 'Phóng to' }), { target: { value: '2' } });
    const area = frame();
    fireEvent.keyDown(area, { key: 'ArrowRight' });
    fireEvent.keyDown(area, { key: 'ArrowDown' });
    await userEvent.click(button('Lưu ảnh'));
    expect(lastCrop()).toEqual({ zoom: 2, x: 1925, y: 1425 });
  });

  it('Hủy hoặc Esc thì đóng khung, không gửi gì', async () => {
    renderActions(USER);
    await choose();
    await userEvent.click(button('Hủy'));
    expect(dialog()).toBeNull();
    await choose();
    await userEvent.keyboard('{Escape}');
    expect(dialog()).toBeNull();
    expect(authApi.uploadAvatar).not.toHaveBeenCalled();
    expect(releaseImage).toHaveBeenCalledTimes(2);
  });

  it('backend từ chối thì hiện lý do trong khung cắt, bấm lưu lại được', async () => {
    const detail = 'Ảnh đại diện tối đa 500 KB';
    authApi.uploadAvatar.mockRejectedValueOnce({ response: { status: 413, data: { detail } } });
    const auth = renderActions(WITH_AVATAR);
    await choose();
    await userEvent.click(button('Lưu ảnh'));
    expect(await screen.findByRole('alert')).toHaveTextContent(detail);
    expect(auth.updateUser).not.toHaveBeenCalled();
    await userEvent.click(button('Lưu ảnh'));
    await waitFor(() => expect(dialog()).toBeNull());
  });

  it('file không đọc được thành ảnh thì báo lỗi, không mở khung cắt', async () => {
    readImage.mockRejectedValue(new Error('hỏng'));
    renderActions(USER);
    await choose();
    expect(await screen.findByRole('alert')).toHaveTextContent('Không đọc được ảnh này');
    expect(dialog()).toBeNull();
  });

  it('gỡ ảnh: cập nhật tài khoản, con trỏ bàn phím sang nút Đổi ảnh', async () => {
    const auth = renderActions(WITH_AVATAR);
    await userEvent.click(button('Gỡ ảnh'));
    expect(await screen.findByText('Đã gỡ ảnh đại diện')).toBeInTheDocument();
    expect(auth.updateUser).toHaveBeenCalledWith(USER);
    expect(button('Đổi ảnh')).toHaveFocus();
  });

  it('đang gỡ thì bỏ qua lượt bấm thêm', async () => {
    authApi.removeAvatar.mockReturnValue(new Promise(() => {}));
    renderActions(WITH_AVATAR);
    await userEvent.click(button('Gỡ ảnh'));
    await userEvent.click(button('Gỡ ảnh'));
    expect(authApi.removeAvatar).toHaveBeenCalledTimes(1);
  });
});
