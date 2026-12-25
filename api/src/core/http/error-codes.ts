const codes = new Map<string, string>();

/**
 * Câu báo lỗi tiếng Việt kèm mã. Phản hồi lỗi gửi cả 2: cửa hàng hiện câu, trang quản trị bản tiếng Anh
 * dịch theo mã (`admin/src/locales/en/server.json`, thiếu mã thì test của admin đỏ). Chỉ dùng cho câu cố
 * định; câu có số liệu xen giữa thì truyền `code`, `params` vào lớp lỗi.
 */
export function coded(code: string, message: string): string {
  codes.set(message, code);
  return message;
}

/** Mã của câu báo lỗi, undefined nếu câu không khai bằng `coded`. */
export const codeOf = (message: string): string | undefined => codes.get(message);
