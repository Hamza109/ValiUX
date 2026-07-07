import { test, expect, loginAsDesigner } from './helpers/auth';

test.describe('Session Protection', () => {
  test('unauthenticated /validations redirects to login with message', async ({ page }) => {
    await page.goto('/validations');
    await expect(page).toHaveURL(/\/login\?reason=auth_required/);
    await expect(page.getByRole('status')).toContainText(/please sign in to continue/i);
  });

  test('unauthenticated /reports/{id} redirects to login', async ({ page }) => {
    await page.goto('/reports/sample-id');
    await expect(page).toHaveURL(/\/login\?reason=auth_required/);
  });

  test('unauthenticated /settings redirects to login', async ({ page }) => {
    await page.goto('/settings');
    await expect(page).toHaveURL(/\/login\?reason=auth_required/);
  });

  test('/login is accessible without redirect loop', async ({ page }) => {
    await page.goto('/login');
    await expect(page).toHaveURL(/\/login/);
    await expect(page.getByRole('heading', { name: /sign in/i })).toBeVisible();
  });

  test('authenticated user visits protected routes and sees placeholder content', async ({ page }) => {
    await loginAsDesigner(page);

    await page.goto('/validations');
    await expect(page.getByRole('heading', { name: /validations/i })).toBeVisible();
    await expect(page.getByText(/coming soon/i)).toBeVisible();

    await page.goto('/settings');
    await expect(page.getByRole('heading', { name: /settings/i })).toBeVisible();
  });

  test('authenticated dashboard shows user email', async ({ page }) => {
    await loginAsDesigner(page);
    await expect(page.getByRole('complementary').getByText('designer@test.com')).toBeVisible();
  });
});
