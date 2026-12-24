import apiClient from './apiClient';

export function login(email, password) {
  return apiClient.post('/api/auth/login', { email, password }).then((res) => res.data);
}

export function getMe() {
  return apiClient.get('/api/auth/me').then((res) => res.data);
}

/** Sửa hồ sơ của tài khoản đang đăng nhập: { fullName, gender, birthdate }; trả về tài khoản. */
export function updateProfile(profile) {
  return apiClient.put('/api/auth/me', profile).then((res) => res.data);
}

/** Đổi mật khẩu khi biết mật khẩu hiện tại. */
export function changePassword(currentPassword, newPassword) {
  return apiClient
    .put('/api/auth/me/password', { currentPassword, newPassword })
    .then((res) => res.data);
}
