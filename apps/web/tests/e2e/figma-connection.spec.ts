import { test, expect } from '@playwright/test';
import { loginAsDesigner } from './helpers/auth';

const submitButton = (page: import('@playwright/test').Page) =>
  page.locator('form').getByRole('button', { name: /^(Connect|Update connection|Verifying)/i });

async function confirmDisconnect(page: import('@playwright/test').Page) {
  await page.getByRole('button', { name: /^disconnect$/i }).click();
  await page.getByRole('button', { name: /confirm disconnect/i }).click();
}

test.describe('Figma Connection Settings', () => {
  test.describe.configure({ mode: 'serial' });

  test.beforeEach(async ({ page }) => {
    await loginAsDesigner(page);
    await page.goto('/settings');
    await expect(page.getByRole('heading', { name: /settings/i })).toBeVisible();

    if (await page.getByRole('button', { name: /^disconnect$/i }).isVisible()) {
      await confirmDisconnect(page);
      await expect(page.getByRole('button', { name: /^connect$/i })).toBeVisible({ timeout: 10000 });
    }
  });

  test('connects valid PAT and shows active confirmation', async ({ page }) => {
    await page.getByLabel(/personal access token/i).fill('figd_valid_e2e_token');
    await submitButton(page).click();
    await expect(page.getByRole('status').filter({ hasText: /connected to figma/i }).first()).toBeVisible({
      timeout: 15000,
    });
  });

  test('invalid PAT shows error and preserves session', async ({ page }) => {
    await page.getByLabel(/personal access token/i).fill('figd_invalid_e2e_token');
    await submitButton(page).click();
    await expect(page.getByText(/could not be verified/i)).toBeVisible();
    await expect(page).toHaveURL(/\/settings/);
    await page.goto('/dashboard');
    await expect(page).toHaveURL(/\/dashboard/);
  });

  test('connect then disconnect shows disconnected state', async ({ page }) => {
    await page.getByLabel(/personal access token/i).fill('figd_valid_e2e_disconnect');
    await submitButton(page).click();
    await expect(page.getByRole('status').filter({ hasText: /connected to figma/i }).first()).toBeVisible({
      timeout: 15000,
    });
    await confirmDisconnect(page);
    await expect(page.getByText(/figma not connected/i).first()).toBeVisible({ timeout: 10000 });
  });
});
