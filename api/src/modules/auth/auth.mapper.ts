import type { Account } from './account.model.js';

/** Đường dẫn xem ảnh đại diện, null nếu chưa đặt ảnh. */
export function avatarUrl(account: Account): string | null {
  return account.avatarKey ? `/api/avatars/${account.avatarKey}` : null;
}

/** Thông tin tài khoản trả ra API (không có mật khẩu). */
export function toAccountResponse(account: Account) {
  return {
    id: account._id,
    email: account.email,
    fullName: account.fullName,
    gender: account.gender ?? null,
    birthdate: account.birthdate ?? null,
    role: account.role,
    avatarUrl: avatarUrl(account),
  };
}
export type AccountResponse = ReturnType<typeof toAccountResponse>;
