import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import ProfileDialog from '../../src/components/ProfileDialog';
import * as authApi from '../../src/services/authApi';
import { ADMIN, authValue, renderWithContext } from '../renderWithContext';

vi.mock('../../src/services/authApi');
vi.mock('../../src/services/avatarImage', async (importOriginal) => ({
  ...(await importOriginal()),
  readImage: vi.fn().mockResolvedValue({ url: 'blob:anh', width: 40, height: 30 }),
  releaseImage: vi.fn(),
}));

const USER = { ...ADMIN, gender: 'FEMALE', birthdate: '2001-02-03' };
const badRequest = (detail, errors) => ({ response: { status: 400, data: { detail, errors } } });

function renderDialog(user = USER) {
  const onClose = vi.fn();
  const auth = authValue({ user });
  return { ...renderWithContext(<ProfileDialog onClose={onClose} />, { auth }), onClose };
}

const field = (label) => screen.getByLabelText(label);
const saveButton = () => screen.getByRole('button', { name: 'Lưu' });
const cancelButton = () => screen.getByRole('button', { name: 'Hủy' });

async function typePasswords(current, next) {
  if (current) await userEvent.type(field('Mật khẩu hiện tại'), current);
  if (next) await userEvent.type(field('Mật khẩu mới'), next);
}

describe('ProfileDialog', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    authApi.updateProfile.mockImplementation((profile) => Promise.resolve({ ...USER, ...profile }));
    authApi.changePassword.mockResolvedValue({});
  });

  it('điền sẵn hồ sơ; chưa sửa gì thì nút Lưu, Hủy bị khóa', () => {
    renderDialog();
    expect(screen.getByRole('dialog', { name: 'Thông tin cá nhân' })).toBeInTheDocument();
    expect(field('Họ và tên')).toHaveFocus();
    expect(field('Email')).toHaveValue('admin@example.com');
    expect(field('Email')).toHaveAttribute('readonly');
    expect(screen.getByText('ADMIN')).toBeInTheDocument();
    expect(field('Giới tính')).toHaveValue('FEMALE');
    expect(field('Ngày sinh')).toHaveValue('2001-02-03');
    expect(field('Mật khẩu hiện tại')).toHaveValue('');
    expect(field('Mật khẩu mới')).toHaveValue('');
    expect(saveButton()).toBeDisabled();
    expect(cancelButton()).toBeDisabled();
    expect(screen.getByRole('link', { name: 'Lấy lại qua email' })).toHaveAttribute(
      'href',
      'http://localhost:5173/forgot-password'
    );
  });

  it('khung cắt ảnh mở chồng lên: Esc chỉ đóng khung cắt, hộp hồ sơ dùng tiếp được', async () => {
    const { onClose } = renderDialog();
    const profile = screen.getByRole('dialog', { name: 'Thông tin cá nhân' });
    const file = new File(['x'], 'anh.png', { type: 'image/png' });
    await userEvent.upload(field('Chọn ảnh đại diện'), file);
    expect(await screen.findByRole('dialog', { name: 'Cắt ảnh đại diện' })).toBeInTheDocument();
    expect(profile.parentElement).toHaveAttribute('inert');
    await userEvent.keyboard('{Escape}');
    expect(screen.queryByRole('dialog', { name: 'Cắt ảnh đại diện' })).toBeNull();
    expect(onClose).not.toHaveBeenCalled();
    expect(profile.parentElement).not.toHaveAttribute('inert');
    await userEvent.keyboard('{Escape}');
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('chỉ sửa hồ sơ thì chỉ gửi hồ sơ (họ tên đã bỏ khoảng trắng), xong thì đóng hộp', async () => {
    const { auth, onClose } = renderDialog();
    await userEvent.clear(field('Họ và tên'));
    await userEvent.type(field('Họ và tên'), '  Trần Thị B ');
    await userEvent.selectOptions(field('Giới tính'), '');
    await userEvent.click(saveButton());

    expect(await screen.findByText('Đã lưu hồ sơ')).toBeInTheDocument();
    expect(authApi.updateProfile).toHaveBeenCalledWith({
      fullName: 'Trần Thị B',
      gender: null,
      birthdate: '2001-02-03',
    });
    expect(authApi.changePassword).not.toHaveBeenCalled();
    expect(auth.updateUser).toHaveBeenCalledWith(
      expect.objectContaining({ fullName: 'Trần Thị B' })
    );
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('chỉ nhập mật khẩu thì chỉ đổi mật khẩu; riêng ô mật khẩu hiện tại chưa đủ để lưu', async () => {
    const { onClose } = renderDialog();
    await typePasswords('matkhau1');
    expect(saveButton()).toBeDisabled();
    expect(cancelButton()).toBeEnabled();
    await typePasswords('', 'matkhaumoi2');
    await userEvent.click(saveButton());

    expect(await screen.findByText(/^Đã đổi mật khẩu/)).toBeInTheDocument();
    expect(authApi.changePassword).toHaveBeenCalledWith('matkhau1', 'matkhaumoi2');
    expect(authApi.updateProfile).not.toHaveBeenCalled();
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('sửa cả hồ sơ lẫn mật khẩu thì lưu cả hai trong 1 lần bấm', async () => {
    const { onClose } = renderDialog();
    await userEvent.type(field('Họ và tên'), ' A');
    await typePasswords('matkhau1', 'matkhaumoi2');
    await userEvent.click(saveButton());

    expect(await screen.findByText(/^Đã lưu hồ sơ và đổi mật khẩu/)).toBeInTheDocument();
    expect(authApi.changePassword).toHaveBeenCalledTimes(1);
    expect(authApi.updateProfile).toHaveBeenCalledTimes(1);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('mật khẩu hiện tại sai thì hiện lỗi, chưa lưu hồ sơ, hộp vẫn mở', async () => {
    authApi.changePassword.mockRejectedValue(badRequest('Mật khẩu hiện tại không đúng'));
    const { onClose } = renderDialog();
    await userEvent.type(field('Họ và tên'), ' A');
    await typePasswords('sai12345', 'matkhaumoi2');
    await userEvent.click(saveButton());

    expect(await screen.findByText('Mật khẩu hiện tại không đúng')).toBeInTheDocument();
    expect(authApi.updateProfile).not.toHaveBeenCalled();
    expect(field('Mật khẩu mới')).toHaveValue('matkhaumoi2');
    expect(onClose).not.toHaveBeenCalled();
    expect(saveButton()).toBeEnabled();
  });

  it('đổi mật khẩu xong mà hồ sơ lỗi thì báo cả hai, lưu lại không đổi mật khẩu lần nữa', async () => {
    authApi.updateProfile.mockRejectedValueOnce(
      badRequest('Dữ liệu không hợp lệ', { fullName: 'Họ và tên không được để trống' })
    );
    const { onClose } = renderDialog();
    await userEvent.clear(field('Họ và tên'));
    await typePasswords('matkhau1', 'matkhaumoi2');
    await userEvent.click(saveButton());

    expect(await screen.findByText('Họ và tên không được để trống')).toBeInTheDocument();
    expect(screen.getByText(/^Đã đổi mật khẩu/)).toBeInTheDocument();
    expect(field('Mật khẩu hiện tại')).toHaveValue('');
    expect(field('Mật khẩu mới')).toHaveValue('');
    expect(onClose).not.toHaveBeenCalled();

    await userEvent.type(field('Họ và tên'), 'Trần Thị B');
    await userEvent.click(saveButton());
    expect(await screen.findByText('Đã lưu hồ sơ')).toBeInTheDocument();
    expect(authApi.changePassword).toHaveBeenCalledTimes(1);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('Hủy trả mọi ô về như đã lưu, xóa lỗi, hộp vẫn mở', async () => {
    authApi.changePassword.mockRejectedValue(badRequest('Mật khẩu hiện tại không đúng'));
    const { onClose } = renderDialog();
    await userEvent.type(field('Họ và tên'), ' A');
    await userEvent.selectOptions(field('Giới tính'), 'MALE');
    await typePasswords('sai12345', 'matkhaumoi2');
    await userEvent.click(saveButton());
    await screen.findByText('Mật khẩu hiện tại không đúng');

    await userEvent.click(cancelButton());
    expect(field('Họ và tên')).toHaveValue('Quản Trị');
    expect(field('Họ và tên')).toHaveFocus();
    expect(field('Giới tính')).toHaveValue('FEMALE');
    expect(field('Mật khẩu hiện tại')).toHaveValue('');
    expect(field('Mật khẩu mới')).toHaveValue('');
    expect(screen.queryByText('Mật khẩu hiện tại không đúng')).toBeNull();
    expect(cancelButton()).toBeDisabled();
    expect(saveButton()).toBeDisabled();
    expect(onClose).not.toHaveBeenCalled();
  });

  it('ô mật khẩu ẩn chữ; nút con mắt chỉ hiện, ẩn đúng ô của nó', async () => {
    renderDialog();
    const current = field('Mật khẩu hiện tại');
    expect(current).toHaveAttribute('type', 'password');
    await userEvent.click(screen.getByRole('button', { name: 'Hiện mật khẩu: Mật khẩu hiện tại' }));
    expect(current).toHaveAttribute('type', 'text');
    expect(field('Mật khẩu mới')).toHaveAttribute('type', 'password');
    await userEvent.click(screen.getByRole('button', { name: 'Ẩn mật khẩu: Mật khẩu hiện tại' }));
    expect(current).toHaveAttribute('type', 'password');
  });

  it('nút đóng và Esc đóng hộp, không lưu', async () => {
    const { onClose } = renderDialog();
    await userEvent.type(field('Họ và tên'), ' A');
    await userEvent.click(screen.getByRole('button', { name: 'Đóng' }));
    await userEvent.keyboard('{Escape}');
    expect(onClose).toHaveBeenCalledTimes(2);
    expect(authApi.updateProfile).not.toHaveBeenCalled();
  });
});
