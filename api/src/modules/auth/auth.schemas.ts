import { z } from 'zod';
import { coded } from '../../core/http/error-codes.js';
import {
  emailSchema,
  genderSchema,
  newPassword,
  nonBlank,
  pastDate,
} from '../../core/http/schemas.js';

const fullName = nonBlank(coded('FULL_NAME_REQUIRED', 'Họ và tên không được để trống')).refine(
  (v) => v.length <= 255,
  {
    message: coded('FULL_NAME_TOO_LONG', 'Họ và tên tối đa 255 ký tự'),
  }
);

const password = nonBlank(coded('PASSWORD_REQUIRED', 'Mật khẩu không được để trống'))
  .refine((v) => v.length >= 8 && v.length <= 72, {
    message: coded('PASSWORD_LENGTH', 'Mật khẩu phải từ 8 đến 72 ký tự'),
  })
  .refine((v) => Buffer.byteLength(v, 'utf8') <= 72, {
    message: coded(
      'PASSWORD_TOO_LONG',
      'Mật khẩu quá dài: tối đa 72 byte (chữ có dấu tính 2-3 byte)'
    ),
  })
  .refine((v) => /\p{L}/u.test(v) && /\d/.test(v), {
    message: coded('PASSWORD_WEAK', 'Mật khẩu phải có ít nhất 1 chữ cái và 1 chữ số'),
  });

export const registerSchema = z.object({
  email: emailSchema,
  password,
  fullName,
  gender: genderSchema,
  birthdate: pastDate,
});
export type RegisterRequest = z.infer<typeof registerSchema>;

export const loginSchema = z.object({
  email: nonBlank(coded('EMAIL_REQUIRED', 'Email không được để trống')),
  password: nonBlank(coded('PASSWORD_REQUIRED', 'Mật khẩu không được để trống')),
});
export type LoginRequest = z.infer<typeof loginSchema>;

export const profileSchema = z.object({
  fullName,
  gender: genderSchema,
  birthdate: pastDate,
});
export type ProfileRequest = z.infer<typeof profileSchema>;

export const changePasswordSchema = z.object({
  currentPassword: nonBlank(coded('CURRENT_PASSWORD_REQUIRED', 'Nhập mật khẩu hiện tại')),
  newPassword,
});
export type ChangePasswordRequest = z.infer<typeof changePasswordSchema>;

export const forgotPasswordSchema = z.object({ email: emailSchema });

export const resetPasswordSchema = z.object({
  token: nonBlank('Thiếu mã trong liên kết').refine((v) => v.length <= 100, {
    message: 'Mã không hợp lệ',
  }),
  newPassword,
});
