import { expect, test } from '@playwright/test';
import { createCustomer, fillLoginForm, newPassword, uniqueEmail } from './helpers';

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

  test('chọn cờ thì đổi ngôn ngữ, tải lại trang vẫn nhớ, lỗi của backend cũng được dịch', async ({
    page,
  }) => {
    await page.goto('/login');
    await page.getByRole('button', { name: 'Ngôn ngữ: Tiếng Việt' }).click();
    await page.getByRole('button', { name: 'English' }).click();
    await expect(page.getByRole('heading', { name: 'Admin login' })).toBeVisible();

    await page.reload();
    await page.getByLabel('Email').fill(uniqueEmail('khong-co'));
    await page.getByLabel('Password', { exact: true }).fill(newPassword());
    await page.getByRole('button', { name: 'Log in' }).click();
    await expect(page.getByText('Wrong email or password')).toBeVisible();

    await page.getByRole('button', { name: 'Language: English' }).click();
    await page.getByRole('button', { name: 'Tiếng Việt' }).click();
    await expect(page.getByRole('heading', { name: 'Đăng nhập quản trị' })).toBeVisible();
  });
});
