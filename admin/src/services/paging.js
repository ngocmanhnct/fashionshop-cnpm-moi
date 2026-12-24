/** Số dòng mỗi trang của mọi danh sách quản trị. */
export const PAGE_SIZE = 20;

/** Số thứ tự của dòng thứ index (từ 0) ở trang page (từ 0), đếm nối tiếp qua các trang. */
export function rowNumber(page, index) {
  return page * PAGE_SIZE + index + 1;
}
