import { type AccountAvatar, AccountAvatarModel } from './avatar.model.js';

/** Truy cập collection account_avatar. */
export const avatarRepository = {
  /** Đặt ảnh của tài khoản, thay ảnh cũ nếu có. */
  async save({ _id, ...fields }: AccountAvatar): Promise<void> {
    await AccountAvatarModel.updateOne({ _id }, { $set: fields }, { upsert: true });
  },

  async remove(accountId: number): Promise<void> {
    await AccountAvatarModel.deleteOne({ _id: accountId });
  },

  /** Không dùng lean(): lean trả data là Binary của MongoDB thay vì Buffer. */
  findByKey(key: string): Promise<AccountAvatar | null> {
    return AccountAvatarModel.findOne({ key }).exec();
  },
};
