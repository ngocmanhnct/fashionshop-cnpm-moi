import apiClient from './apiClient';
import { PAGE_SIZE } from './paging';

// API quản lý mã giảm giá của Quản trị viên (US-22).
const BASE = '/api/admin/vouchers';

/** Một trang mã, mới tạo trước; keyword là một phần mã. */
export function searchVouchers({ keyword, page = 0, size = PAGE_SIZE }) {
  return apiClient
    .get(BASE, { params: { keyword: keyword || undefined, page, size } })
    .then((res) => res.data);
}

/** Một mã theo id, cùng dạng với dòng trong danh sách. */
export function getVoucher(id) {
  return apiClient.get(`${BASE}/${id}`).then((res) => res.data);
}

/** Tạo mã mới (đang bật). */
export function createVoucher(voucher) {
  return apiClient.post(BASE, voucher).then((res) => res.data);
}

/** Sửa điều kiện của mã; mã đã có người dùng thì không đổi được chuỗi mã. */
export function updateVoucher(id, voucher) {
  return apiClient.put(`${BASE}/${id}`, voucher).then((res) => res.data);
}

/** Bật lại hoặc ngừng áp dụng mã. */
export function setVoucherActive(id, active) {
  return apiClient.put(`${BASE}/${id}/active`, { active }).then((res) => res.data);
}
