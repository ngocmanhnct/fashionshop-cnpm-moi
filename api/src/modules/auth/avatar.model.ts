import mongoose, { Schema } from 'mongoose';

/** Ảnh đại diện (collection account_avatar), tách khỏi account để đọc tài khoản không kéo theo ảnh. */
export interface AccountAvatar {
  /** Chính là mã tài khoản: mỗi tài khoản 1 ảnh. */
  _id: number;
  /** Mã ngẫu nhiên trong địa chỉ xem ảnh, đổi mỗi lần đặt ảnh; trùng account.avatarKey. */
  key: string;
  contentType: string;
  data: Buffer;
  updatedAt: Date;
}

const schema = new Schema<AccountAvatar>(
  {
    _id: { type: Number, required: true },
    key: { type: String, required: true, unique: true },
    contentType: { type: String, required: true },
    data: { type: Buffer, required: true },
    updatedAt: { type: Date, required: true },
  },
  { versionKey: false }
);

export const AccountAvatarModel = mongoose.model<AccountAvatar>(
  'AccountAvatar',
  schema,
  'account_avatar'
);
