import apiClient from './apiClient';

// API công khai, không cần đăng nhập.

export function getCategories() {
  return apiClient.get('/api/categories').then((res) => res.data);
}

export function getBrands() {
  return apiClient.get('/api/brands').then((res) => res.data);
}

/** Vài sản phẩm đang bán, phổ biến trước, của 1 danh mục (categoryId) hoặc thương hiệu (brandId). */
export function getPopularProducts(filter) {
  return apiClient
    .get('/api/products', { params: { ...filter, page: 0, size: 5 } })
    .then((res) => res.data);
}
