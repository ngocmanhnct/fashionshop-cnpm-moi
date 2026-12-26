import apiClient from './apiClient';

/** Địa chỉ đầy đủ của ảnh đại diện từ avatarUrl ("/api/avatars/..."): ảnh do backend trả. */
export function avatarSrc(url) {
  return apiClient.getUri({ url });
}
