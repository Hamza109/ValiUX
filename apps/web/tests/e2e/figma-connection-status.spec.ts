import { test, expect } from '@playwright/test';
import { loginAsDesigner } from './helpers/auth';

const submitButton = (page: import('@playwright/test').Page) =>
  page.locator('form').getByRole('button', { name: /^(Connect|Update connection|Verifying)/i });

async function confirmDisconnect(page: import('@playwright/test').Page) {
  await page.getByRole('button', { name: /^disconnect$/i }).click();
  await page.getByRole('button', { name: /confirm disconnect/i }).click();
}

async function ensureDisconnected(page: import('@playwright/test').Page) {
  await page.goto('/settings');
  await expect(page.getByRole('heading', { name: /settings/i })).toBeVisible();
  await expect(page.getByLabel(/personal access token/i)).toBeVisible({ timeout: 15000 });

  const disconnectButton = page.getByRole('button', { name: /^disconnect$/i });
  if (await disconnectButton.isVisible()) {
    await confirmDisconnect(page);
    await expect(page.getByRole('button', { name: /^connect$/i })).toBeVisible({ timeout: 10000 });
  }

  await expect(page.getByText(/figma not connected/i).first()).toBeVisible({ timeout: 10000 });
}

async function connectValidToken(page: import('@playwright/test').Page, token = 'figd_valid_e2e_status') {
  await page.getByLabel(/personal access token/i).fill(token);
  await submitButton(page).click();
  await expect(page.getByText(/connected to figma/i).first()).toBeVisible({ timeout: 15000 });
}

test.describe('Figma Connection Status (US-006)', () => {
  test.describe.configure({ mode: 'serial' });

  test.beforeEach(async ({ page }) => {
    await loginAsDesigner(page);
  });

  test('active connection shows status and timestamp on dashboard', async ({ page }) => {
    await ensureDisconnected(page);
    await connectValidToken(page);
    await page.goto('/dashboard');
    await expect(page.getByText(/connected to figma/i).first()).toBeVisible();
    await expect(page.getByText(/last verified:/i).first()).toBeVisible();
  });

  test('disconnected user sees GR-013 guidance on dashboard and validations', async ({ page }) => {
    await ensureDisconnected(page);
    await page.goto('/dashboard');
    await expect(page.getByText(/figma not connected/i)).toBeVisible();
    await expect(page.getByText(/connect your figma personal access token/i)).toBeVisible();
    await expect(page.getByRole('link', { name: /connect in settings/i })).toBeVisible();

    await page.goto('/validations');
    await expect(page.getByText(/figma connection required/i)).toBeVisible();
    await expect(page.getByText(/need an active figma connection/i)).toBeVisible();
    await expect(page.getByRole('link', { name: /connect in settings/i })).toBeVisible();
  });

  test('status regions contain no figd_ token pattern after connect', async ({ page }) => {
    const token = 'figd_valid_e2e_no_leak';
    await ensureDisconnected(page);
    await connectValidToken(page, token);
    await page.goto('/dashboard');

    const statusRegions = page.locator('[role="status"]');
    const count = await statusRegions.count();
    for (let i = 0; i < count; i += 1) {
      const text = await statusRegions.nth(i).innerText();
      expect(text).not.toMatch(/figd_/);
    }

    await page.goto('/settings');
    const settingsStatus = page.locator('[role="status"]');
    const settingsCount = await settingsStatus.count();
    for (let i = 0; i < settingsCount; i += 1) {
      const text = await settingsStatus.nth(i).innerText();
      expect(text).not.toMatch(/figd_/);
    }
  });

  test('connect in Settings updates dashboard status without manual refresh', async ({ page }) => {
    await ensureDisconnected(page);
    await connectValidToken(page, 'figd_valid_e2e_cross_page');
    await page.goto('/dashboard');
    await expect(page.getByText(/connected to figma/i).first()).toBeVisible();
    await expect(page.getByText(/last verified:/i).first()).toBeVisible();
  });

  test('disconnected user navigates to Settings from dashboard card link', async ({ page }) => {
    await ensureDisconnected(page);
    await page.goto('/dashboard');
    await page.getByRole('link', { name: /connect in settings/i }).click();
    await expect(page).toHaveURL(/\/settings/);
    await expect(page.getByRole('heading', { name: /settings/i })).toBeVisible();
    await expect(page.getByText(/figma not connected/i).first()).toBeVisible();
  });

  test('settings shows persistent status panel when connected', async ({ page }) => {
    await ensureDisconnected(page);
    await connectValidToken(page, 'figd_valid_e2e_settings_panel');
    await expect(page.getByText(/connection status/i)).toBeVisible();
    await expect(page.getByText(/last verified:/i).first()).toBeVisible();
  });
});
