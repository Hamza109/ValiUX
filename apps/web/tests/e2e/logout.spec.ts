import { test, expect, loginAsDesigner } from './helpers/auth';

test.describe('User Logout', () => {
  test.beforeEach(async ({ page }) => {
    await loginAsDesigner(page);
  });

  test('sign out redirects to login with signed_out message', async ({ page }) => {
    await page.getByRole('button', { name: /sign out/i }).click();
    await expect(page).toHaveURL(/\/login\?reason=signed_out/);
    await expect(page.getByRole('status')).toContainText(/you have been signed out/i);
  });

  test('protected route after logout shows auth_required message', async ({ page }) => {
    await page.getByRole('button', { name: /sign out/i }).click();
    await expect(page).toHaveURL(/\/login/);
    await page.goto('/dashboard');
    await expect(page).toHaveURL(/\/login\?reason=auth_required/);
    await expect(page.getByRole('status')).toContainText(/please sign in to continue/i);
  });
});
