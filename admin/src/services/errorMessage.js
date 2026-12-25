import { fromServer, t } from '../i18n';

// Backend trả lỗi theo chuẩn ProblemDetail (RFC 9457): { status, title, detail, code?, params?, errors?,
// errorCodes? }. detail và errors (tên trường → thông báo, chỉ có ở lỗi validate 400) là tiếng Việt; code
// và errorCodes là mã để dịch sang tiếng Anh, params là số liệu xen trong câu.

export function getErrorMessage(error, fallback = t('common.error')) {
  if (!error.response) return t('common.offline');
  const { detail, code, params } = error.response.data ?? {};
  return detail ? fromServer(`error.${code}`, detail, params) : fallback;
}

export function getFieldErrors(error) {
  const { errors, errorCodes } = error.response?.data ?? {};
  return Object.fromEntries(
    Object.entries(errors ?? {}).map(([field, message]) => [
      field,
      fromServer(`error.${errorCodes?.[field]}`, message),
    ])
  );
}
