import { coded, codeOf } from './error-codes.js';
/**
 * Lỗi nghiệp vụ có mã HTTP; errorHandler chuyển thành ProblemDetail. extra là trường thêm vào phản hồi, vd
 * `code` và `params` (số liệu xen trong câu) để web dịch câu báo lỗi.
 */
export class AppError extends Error {
  constructor(
    readonly status: number,
    message: string,
    readonly extra: Record<string, unknown> = {},
    readonly headers: Record<string, string> = {}
  ) {
    super(message);
    this.name = new.target.name;
  }
}

/** 400: dữ liệu sai quy tắc nghiệp vụ (không gắn với 1 trường). */
export class InvalidRequestError extends AppError {
  constructor(message: string, extra: Record<string, unknown> = {}) {
    super(400, message, extra);
  }
}

/** 400: dữ liệu không hợp lệ theo từng trường. */
export class ValidationError extends AppError {
  constructor(
    errors: Record<string, string>,
    message = coded('INVALID_DATA', 'Dữ liệu không hợp lệ')
  ) {
    const errorCodes = Object.fromEntries(
      Object.entries(errors).flatMap(([field, text]) => {
        const code = codeOf(text);
        return code ? [[field, code]] : [];
      })
    );
    super(400, message, { errors, errorCodes });
  }
}

/** 400: tham số trên đường dẫn hoặc query không đọc được. */
export class InvalidParamError extends InvalidRequestError {
  constructor(name: string) {
    super(`Giá trị của tham số ${name} không hợp lệ`, { code: 'PARAM_INVALID', params: { name } });
  }
}

/** 401. */
export class UnauthorizedError extends AppError {
  constructor(message = coded('LOGIN_REQUIRED', 'Bạn cần đăng nhập')) {
    super(401, message);
  }
}

/** 403. */
export class ForbiddenError extends AppError {
  constructor(message = coded('FORBIDDEN', 'Bạn không có quyền thực hiện thao tác này')) {
    super(403, message);
  }
}

/** 404. */
export class NotFoundError extends AppError {
  constructor(message: string) {
    super(404, message);
  }
}

/** 409. */
export class ConflictError extends AppError {
  constructor(message: string, extra: Record<string, unknown> = {}) {
    super(409, message, extra);
  }
}

/** 429 kèm Retry-After (giây). */
export class TooManyRequestsError extends AppError {
  constructor(message: string, retryAfterSeconds: number, extra: Record<string, unknown> = {}) {
    super(429, message, extra, { 'Retry-After': String(retryAfterSeconds) });
  }
}

/** 503: phụ thuộc bên ngoài (VNPay, ml-service) không dùng được. */
export class ServiceUnavailableError extends AppError {
  constructor(message: string) {
    super(503, message);
  }
}
