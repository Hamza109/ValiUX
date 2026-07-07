import { test, expect } from '@playwright/test';
import { loginAsDesignerB } from './helpers/auth';

const submitButton = (page: import('@playwright/test').Page) =>
  page.locator('form').getByRole('button', { name: /^(Connect|Update connection|Verifying)/i });

async function confirmDisconnect(page: import('@playwright/test').Page) {
  await page.getByRole('button', { name: /^disconnect$/i }).click();
  await page.getByRole('button', { name: /confirm disconnect/i }).click();
}

test.describe('Figma Disconnect (US-007)', () => {
  test.describe.configure({ mode: 'serial' });

  test.beforeEach(async ({ page }) => {
    await loginAsDesignerB(page);
    await page.goto('/settings');
    await expect(page.getByRole('heading', { name: /settings/i })).toBeVisible();

    if (await page.getByRole('button', { name: /^disconnect$/i }).isVisible()) {
      await confirmDisconnect(page);
      await expect(page.getByRole('button', { name: /^connect$/i })).toBeVisible({ timeout: 10000 });
    }
  });

  test('disconnect with confirmation shows success and disconnected status on Settings', async ({
    page,
  }) => {
    await page.getByLabel(/personal access token/i).fill('figd_valid_e2e_disconnect_confirm');
    await submitButton(page).click();
    await expect(page.getByRole('status').filter({ hasText: /connected to figma/i }).first()).toBeVisible({
      timeout: 15000,
    });

    await confirmDisconnect(page);

    await expect(page.getByText(/your figma connection has been removed/i)).toBeVisible({
      timeout: 10000,
    });
    await expect(page.getByText(/figma not connected/i).first()).toBeVisible();
  });

  test('after disconnect dashboard card and validations banner show disconnected without reload', async ({
    page,
  }) => {
    await page.getByLabel(/personal access token/i).fill('figd_valid_e2e_cross_surface');
    await submitButton(page).click();
    await expect(page.getByRole('status').filter({ hasText: /connected to figma/i }).first()).toBeVisible({
      timeout: 15000,
    });

    await confirmDisconnect(page);
    await expect(page.getByText(/your figma connection has been removed/i)).toBeVisible({
      timeout: 10000,
    });

    await page.goto('/dashboard');
    await expect(page.getByText(/figma not connected/i).first()).toBeVisible({ timeout: 10000 });

    await page.goto('/validations');
    await expect(page.getByText(/figma connection required/i)).toBeVisible({ timeout: 10000 });
  });

  test('disconnected user sees FIGMA_NOT_CONNECTED on dashboard submit', async ({ page }) => {
    await page.goto('/dashboard');
    await page.getByLabel(/figma design url/i).fill('https://www.figma.com/design/abc123');
    await page.getByRole('button', { name: /validate design/i }).click();

    await expect(
      page.getByText(/connect your figma account in settings before submitting a validation/i),
    ).toBeVisible();
  });
});
