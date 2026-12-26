import express, {
  type ErrorRequestHandler,
  type Request,
  type RequestHandler,
  type Response,
  Router,
} from 'express';
import { currentAccountId, requireAuth } from '../../core/auth/guards.js';
import { coded } from '../../core/http/error-codes.js';
import { AppError } from '../../core/http/errors.js';
import { avatarService } from './avatar.service.js';

const readImage: RequestHandler = express.raw({
  type: ['image/jpeg', 'image/png', 'image/webp'],
  limit: '500kb',
});

/** Đổi lỗi "quá lớn" của body-parser (câu tiếng Anh) thành lỗi có mã. */
const tooLarge: ErrorRequestHandler = (err, _req, _res, next) => {
  next(
    err?.type === 'entity.too.large'
      ? new AppError(413, coded('AVATAR_TOO_LARGE', 'Ảnh đại diện tối đa 500 KB'))
      : err
  );
};

/** /api/auth/me/avatar: đặt (body là nội dung ảnh), gỡ ảnh của tài khoản đang đăng nhập. */
export const myAvatarRouter = Router();
myAvatarRouter.use(requireAuth);
myAvatarRouter.put('/', readImage, tooLarge, async (req: Request, res: Response) => {
  res.json(await avatarService.save(currentAccountId(req), req.body));
});
myAvatarRouter.delete('/', async (req: Request, res: Response) => {
  res.json(await avatarService.remove(currentAccountId(req)));
});

/** /api/avatars/:key: công khai vì thẻ <img> không gửi được token. */
export const avatarRouter = Router();
avatarRouter.get('/:key', async (req: Request<{ key: string }>, res: Response) => {
  const avatar = await avatarService.get(req.params.key);
  // Đổi ảnh là đổi địa chỉ nên trình duyệt được giữ ảnh lâu dài.
  res.set('Cache-Control', 'public, max-age=31536000, immutable');
  res.type(avatar.contentType).send(avatar.data);
});
