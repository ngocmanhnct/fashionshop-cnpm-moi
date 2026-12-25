// Tách từ sau khi bỏ dấu, đổi đ thành d và về chữ thường, cùng quy tắc với searchText của
// api/src/core/text/normalize.ts. U+0111 là chữ đ: NFD không tách được dấu gạch của nó.
const toWords = (text) =>
  text
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/\u0111/g, 'd')
    .split(/[^\p{L}\p{N}]+/u)
    .filter(Boolean);

/**
 * Tên có khớp chữ đang gõ không: mỗi từ đã gõ phải là phần đầu của 1 từ trong tên, không cần gõ dấu
 * hay gõ liền nhau ("giay nu" khớp "Giày boots nữ", "ao" không khớp "Giày cao gót nữ").
 */
export function matchesSearch(name, query) {
  const nameWords = toWords(name);
  return toWords(query).every((typed) => nameWords.some((word) => word.startsWith(typed)));
}
