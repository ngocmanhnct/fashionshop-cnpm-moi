import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { brandAdminApi, categoryAdminApi } from '../../src/services/adminCatalogApi';
import * as authApi from '../../src/services/authApi';
import * as catalogApi from '../../src/services/catalogApi';
import * as customerAdminApi from '../../src/services/customerAdminApi';
import * as dashboardApi from '../../src/services/dashboardApi';
import * as orderAdminApi from '../../src/services/orderAdminApi';
import * as productAdminApi from '../../src/services/productAdminApi';
import * as recommendationAdminApi from '../../src/services/recommendationAdminApi';
import * as voucherAdminApi from '../../src/services/voucherAdminApi';
import { mockApi } from '../apiMock';

// Mỗi hàm bọc API gửi đúng phương thức, đường dẫn, tham số tới backend và trả về phần data.
const CALLS = [
  [
    () => authApi.login('a@b.vn', 'x'),
    'post',
    '/api/auth/login',
    { email: 'a@b.vn', password: 'x' },
  ],
  [() => authApi.getMe(), 'get', '/api/auth/me'],
  [
    () => authApi.updateProfile({ fullName: 'A', gender: null, birthdate: null }),
    'put',
    '/api/auth/me',
    { fullName: 'A', gender: null, birthdate: null },
  ],
  [
    () => authApi.changePassword('cu12345a', 'moi12345a'),
    'put',
    '/api/auth/me/password',
    { currentPassword: 'cu12345a', newPassword: 'moi12345a' },
  ],
  [() => categoryAdminApi.create('Giày'), 'post', '/api/admin/categories', { name: 'Giày' }],
  [() => brandAdminApi.rename(3, 'Nike'), 'put', '/api/admin/brands/3', { name: 'Nike' }],
  [() => brandAdminApi.remove(3), 'delete', '/api/admin/brands/3'],
  [
    () => voucherAdminApi.createVoucher({ code: 'A' }),
    'post',
    '/api/admin/vouchers',
    { code: 'A' },
  ],
  [
    () => voucherAdminApi.updateVoucher(7, { code: 'A' }),
    'put',
    '/api/admin/vouchers/7',
    { code: 'A' },
  ],
  [
    () => voucherAdminApi.setVoucherActive(7, false),
    'put',
    '/api/admin/vouchers/7/active',
    { active: false },
  ],
  [() => catalogApi.getCategories(), 'get', '/api/categories'],
  [() => catalogApi.getBrands(), 'get', '/api/brands'],
  [() => customerAdminApi.getCustomer(7), 'get', '/api/admin/customers/7'],
  [() => customerAdminApi.getSegments(), 'get', '/api/admin/segments'],
  [() => customerAdminApi.getSegmentProfile('VIP'), 'get', '/api/admin/segments/VIP'],
  [
    () => customerAdminApi.createCampaign('VIP', { target: 'ALL', voucher: { code: 'X' } }),
    'post',
    '/api/admin/segments/VIP/campaigns',
    { target: 'ALL', voucher: { code: 'X' } },
  ],
  [() => customerAdminApi.stopCampaign(8), 'post', '/api/admin/campaigns/8/stop'],
  [() => orderAdminApi.getAdminOrder(9), 'get', '/api/admin/orders/9'],
  [
    () => orderAdminApi.changeOrderStatus(9, 'SHIPPING'),
    'put',
    '/api/admin/orders/9/status',
    { status: 'SHIPPING' },
  ],
  [() => orderAdminApi.completeRefundManually(9), 'put', '/api/admin/orders/9/refund/complete'],
  [() => productAdminApi.getProduct(1), 'get', '/api/admin/products/1'],
  [() => productAdminApi.createProduct({ n: 1 }), 'post', '/api/admin/products', { n: 1 }],
  [() => productAdminApi.updateProduct(1, { n: 1 }), 'put', '/api/admin/products/1', { n: 1 }],
  [() => productAdminApi.deleteProduct(1), 'delete', '/api/admin/products/1'],
  [
    () => productAdminApi.addVariant(1, { p: 1 }),
    'post',
    '/api/admin/products/1/variants',
    { p: 1 },
  ],
  [
    () => productAdminApi.updateVariant(1, 2, { p: 1 }),
    'put',
    '/api/admin/products/1/variants/2',
    { p: 1 },
  ],
  [() => productAdminApi.deleteVariant(1, 2), 'delete', '/api/admin/products/1/variants/2'],
];

// Các hàm có tham số truy vấn: kiểm tra tham số rỗng bị bỏ.
const QUERIES = [
  [
    () => customerAdminApi.searchCustomers({ keyword: '', segment: 'VIP' }),
    '/api/admin/customers',
    { segment: 'VIP', page: 0, size: 20 },
  ],
  [
    () => customerAdminApi.getCustomerOrders(7),
    '/api/admin/customers/7/orders',
    { page: 0, size: 20 },
  ],
  [
    () => orderAdminApi.searchOrders({ status: 'PENDING', keyword: '', refundStatus: '' }),
    '/api/admin/orders',
    { status: 'PENDING', page: 0, size: 20 },
  ],
  [() => customerAdminApi.getCampaigns(''), '/api/admin/campaigns', { page: 0, size: 20 }],
  [
    () => customerAdminApi.getCampaigns('VIP', 1),
    '/api/admin/campaigns',
    { segment: 'VIP', page: 1, size: 20 },
  ],
  [
    () => customerAdminApi.getSegmentCare('VIP', 2),
    '/api/admin/segments/VIP/care',
    { page: 2, size: 20 },
  ],
  [() => categoryAdminApi.list(), '/api/admin/categories', { page: 0, size: 20 }],
  [
    () => brandAdminApi.list({ keyword: 'nike', page: 1 }),
    '/api/admin/brands',
    { keyword: 'nike', page: 1, size: 20 },
  ],
  [
    () => recommendationAdminApi.getRecommendationCtr({ from: '2026-10-01', to: '2026-10-30' }),
    '/api/admin/recommendations/ctr',
    { from: '2026-10-01', to: '2026-10-30' },
  ],
  [
    () => dashboardApi.getDashboard({ from: '2026-10-01', to: '2026-10-30' }),
    '/api/admin/dashboard',
    { from: '2026-10-01', to: '2026-10-30' },
  ],
  [
    () => voucherAdminApi.searchVouchers({ keyword: '', page: 1 }),
    '/api/admin/vouchers',
    { page: 1, size: 20 },
  ],
  [
    () =>
      productAdminApi.searchProducts({
        keyword: 'giày',
        categoryId: '',
        brandId: '',
        includeDeleted: false,
        sort: '',
        page: 1,
      }),
    '/api/admin/products',
    { keyword: 'giày', includeDeleted: false, page: 1, size: 20 },
  ],
  [
    () =>
      productAdminApi.searchProducts({
        keyword: '',
        categoryId: '5',
        brandId: '4',
        includeDeleted: true,
        sort: 'PRICE_ASC',
        page: 0,
      }),
    '/api/admin/products',
    {
      categoryId: '5',
      brandId: '4',
      includeDeleted: true,
      sort: 'PRICE_ASC',
      page: 0,
      size: 20,
    },
  ],
];

const withoutUndefined = (params = {}) =>
  Object.fromEntries(Object.entries(params).filter(([, value]) => value !== undefined));

describe('API wrappers', () => {
  let api;
  beforeEach(() => {
    api = mockApi(() => ({ data: { ok: true } }));
  });
  afterEach(() => api.restore());

  it.each(CALLS)('%#: %s gửi đúng request', async (call, method, url, body) => {
    const result = await call();
    const [request] = api.requests;
    expect(request.method).toBe(method);
    expect(request.url).toBe(url);
    if (body !== undefined) expect(JSON.parse(request.data)).toEqual(body);
    if (method !== 'delete') expect(result).toEqual({ ok: true });
  });

  it.each(QUERIES)('%#: tham số truy vấn đúng', async (call, url, params) => {
    await call();
    expect(api.requests[0].url).toBe(url);
    expect(withoutUndefined(api.requests[0].params)).toEqual(params);
  });
});
