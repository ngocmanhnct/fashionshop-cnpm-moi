import { randomBytes } from 'node:crypto';
import { withTransaction } from '../../core/db/transaction.js';
import { coded } from '../../core/http/error-codes.js';
import { InvalidRequestError, NotFoundError } from '../../core/http/errors.js';
import { now } from '../../core/time/clock.js';
import { accountRepository } from './account.repository.js';
import { type AccountResponse, toAccountResponse } from './auth.mapper.js';
import type { AccountAvatar } from './avatar.model.js';
import { avatarRepository } from './avatar.repository.js';

/** Loại ảnh theo các byte đầu của file, null nếu không phải JPEG, PNG, WebP. */
function imageType(data: Buffer): string | null {
  const head = data.subarray(0, 12).toString('latin1');
  if (head.startsWith('\xff\xd8\xff')) return 'image/jpeg';
  if (head.startsWith('\x89PNG\r\n\x1a\n')) return 'image/png';
  if (head.startsWith('RIFF') && head.slice(8) === 'WEBP') return 'image/webp';
  return null;
}

/** Ghi mã ảnh vào tài khoản (null là bỏ ảnh); không còn tài khoản thì 404 và giao dịch quay lui. */
async function setKey(accountId: number, avatarKey: string | null): Promise<AccountResponse> {
  const account = await accountRepository.update(accountId, { avatarKey });
  if (!account) throw new NotFoundError(coded('ACCOUNT_NOT_FOUND', 'Không tìm thấy tài khoản'));
  return toAccountResponse(account);
}

/** Ảnh đại diện: mỗi người chỉ đổi, gỡ ảnh của chính mình. */
export const avatarService = {
  /** Đặt ảnh mới; body là nội dung file, không phải Buffer khi Content-Type không được nhận. */
  async save(accountId: number, body: unknown): Promise<AccountResponse> {
    const contentType = Buffer.isBuffer(body) ? imageType(body) : null;
    if (!Buffer.isBuffer(body) || !contentType) {
      throw new InvalidRequestError(
        coded('AVATAR_INVALID', 'Ảnh đại diện phải là file JPG, PNG hoặc WebP')
      );
    }
    const key = randomBytes(16).toString('hex');
    return withTransaction(async () => {
      const account = await setKey(accountId, key);
      await avatarRepository.save({
        _id: accountId,
        key,
        contentType,
        data: body,
        updatedAt: now(),
      });
      return account;
    });
  },

  /** Gỡ ảnh; chưa có ảnh vẫn thành công. */
  remove(accountId: number): Promise<AccountResponse> {
    return withTransaction(async () => {
      const account = await setKey(accountId, null);
      await avatarRepository.remove(accountId);
      return account;
    });
  },

  async get(key: string): Promise<AccountAvatar> {
    const avatar = await avatarRepository.findByKey(key);
    if (!avatar) throw new NotFoundError(coded('AVATAR_NOT_FOUND', 'Không tìm thấy ảnh đại diện'));
    return avatar;
  },
};
