import { expect, test } from '@playwright/test';
import { createCustomer, fillLoginForm } from './helpers';

test.describe('Đăng nhập trang quản trị', () => {
  test('chưa đăng nhập thì mọi trang đều chuyển tới đăng nhập', async ({ page }) => {
    await page.goto('/orders');
    await expect(page).toHaveURL('/login');
    await expect(page.getByRole('heading', { name: 'Đăng nhập quản trị' })).toBeVisible();
  });

  test('tài khoản khách hàng không vào được', async ({ page, request }) => {
    const customer = await createCustomer(request);
    await page.goto('/login');
    await fillLoginForm(page, customer.email, customer.password);

    await expect(page.getByText('Tài khoản này không có quyền quản trị.')).toBeVisible();
    await expect(page).toHaveURL('/login');
    // Không giữ phiên của khách: vào thẳng trang bên trong vẫn phải đăng nhập.
    await page.goto('/customers');
    await expect(page).toHaveURL('/login');
  });
});
