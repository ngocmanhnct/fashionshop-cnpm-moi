import apiClient from './apiClient';
import { PAGE_SIZE } from './paging';

// Danh mục và thương hiệu có cùng dạng API (chỉ có tên), nên dùng chung 1 hàm tạo.
function createNamedResourceApi(basePath) {
  return {
    list: ({ keyword, page = 0, size = PAGE_SIZE } = {}) =>
      apiClient
        .get(basePath, { params: { keyword: keyword || undefined, page, size } })
        .then((res) => res.data),
    create: (name) => apiClient.post(basePath, { name }).then((res) => res.data),
    rename: (id, name) => apiClient.put(`${basePath}/${id}`, { name }).then((res) => res.data),
    remove: (id) => apiClient.delete(`${basePath}/${id}`),
  };
}

export const categoryAdminApi = createNamedResourceApi('/api/admin/categories');
export const brandAdminApi = createNamedResourceApi('/api/admin/brands');
