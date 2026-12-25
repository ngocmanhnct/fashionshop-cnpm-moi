import { expect, test } from '@playwright/test';
import {
  ADMIN,
  createCustomer,
  fillLoginForm,
  findSimpleProduct,
  getOrder,
  hasAdmin,
  NEED_ADMIN,
  placeCodOrder,
} from './helpers';

test.describe('Quản trị đơn hàng', () => {
  // Trên máy thiếu biến thì bỏ qua; trên CI không bỏ qua để thiếu cấu hình là đỏ.
  test.skip(!process.env.CI && !hasAdmin(), NEED_ADMIN);

  test('admin tìm đơn của khách và chuyển sang trạng thái kế tiếp', async ({ page, request }) => {
    const product = await findSimpleProduct(request);
    const customer = await createCustomer(request);
    const order = await placeCodOrder(request, customer, product);

    await page.goto('/login');
    await fillLoginForm(page, ADMIN.email, ADMIN.password);
    await expect(page.getByRole('button', { name: 'Quản trị viên' })).toBeVisible();
    await expect(page).toHaveURL('/');
    await expect(page.getByRole('heading', { name: 'Bảng điều khiển' })).toBeVisible();

    const menu = page.getByRole('complementary', { name: 'Menu quản trị' });
    await menu.getByRole('link', { name: 'Đơn hàng' }).click();
    const search = page.getByLabel('Tìm đơn theo mã, email hoặc số điện thoại');
    await search.fill(customer.email);
    await search.press('Enter');
    // Bấm mã đơn mở hộp chi tiết, đổi trạng thái thì sang trang xử lý.
    await page.getByRole('button', { name: `#${order.id}`, exact: true }).click();
    const dialog = page.getByRole('dialog', { name: `Đơn #${order.id}` });
    await expect(dialog.getByText(product.name)).toBeVisible();
    await dialog.getByRole('link', { name: 'Xử lý đơn' }).click();

    await expect(page.getByRole('heading', { name: `Đơn #${order.id}` })).toBeVisible();
    await expect(page.locator('.order-card-head .status')).toHaveText('Chờ xử lý');

    // Trang hỏi lại trước khi đổi trạng thái.
    await page.getByRole('button', { name: 'Chuyển sang “Đang xử lý”' }).click();
    await page.getByRole('alertdialog').getByRole('button', { name: 'Chuyển' }).click();

    await expect(page.locator('.order-card-head .status')).toHaveText('Đang xử lý');
    await expect(page.getByRole('button', { name: 'Chuyển sang “Đang giao”' })).toBeVisible();

    const updated = await getOrder(request, customer, order.id);
    expect(updated.status).toBe('PROCESSING');
  });
});
