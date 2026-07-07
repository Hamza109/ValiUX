import { test, expect } from '@playwright/test';
import { loginAsDesigner } from './helpers/auth';

const FILE_ONLY_URL = 'https://www.figma.com/design/abc123/E2E-Design';
const PREVIEW_FAIL_URL = 'https://www.figma.com/design/previewfail/E2E-Design';

async function ensureDisconnected(page: import('@playwright/test').Page) {
  await page.goto('/settings');
  if (await page.getByRole('button', { name: /^disconnect$/i }).isVisible()) {
    await page.getByRole('button', { name: /^disconnect$/i }).click();
    await page.getByRole('button', { name: /confirm disconnect/i }).click();
    await expect(page.getByRole('button', { name: /^connect$/i })).toBeVisible({
      timeout: 10000,
    });
  }
}

async function connectFigma(page: import('@playwright/test').Page, token: string) {
  await page.goto('/settings');
  await page.getByLabel(/personal access token/i).fill(token);
  await page
    .locator('form')
    .getByRole('button', { name: /^(Connect|Update connection|Verifying)/i })
    .click();
  await expect(
    page.getByRole('status').filter({ hasText: /connected to figma/i }).first(),
  ).toBeVisible({ timeout: 15000 });
}

test.describe('Figma frame selection (US-009)', () => {
  test.describe.configure({ mode: 'serial' });

  test.beforeEach(async ({ page }) => {
    await loginAsDesigner(page);
  });

  test('file-only URL opens picker, select frame, and queues validation with preview', async ({
    page,
  }) => {
    await ensureDisconnected(page);
    await connectFigma(page, 'figd_valid_e2e_frames');
    await page.goto('/dashboard');

    await page.getByLabel(/figma design url/i).fill(FILE_ONLY_URL);
    await page.getByRole('button', { name: /validate design/i }).click();

    await expect(page.getByRole('heading', { name: /select a frame to validate/i })).toBeVisible({
      timeout: 15000,
    });
    await expect(page.getByRole('listbox', { name: /available frames/i })).toBeVisible();

    await page.getByRole('option', { name: /login screen/i }).click();
    await page.getByRole('button', { name: /confirm selection/i }).click();

    await expect(
      page.getByRole('main').getByRole('status').filter({ hasText: /validation queued/i }),
    ).toBeVisible({ timeout: 15000 });
    await expect(page.getByAltText(/selected frame preview/i)).toBeVisible();
  });

  test('cancel returns to URL input without creating a job', async ({ page }) => {
    await ensureDisconnected(page);
    await connectFigma(page, 'figd_valid_e2e_frames_cancel');
    await page.goto('/dashboard');

    await page.getByLabel(/figma design url/i).fill(FILE_ONLY_URL);
    await page.getByRole('button', { name: /validate design/i }).click();

    await expect(page.getByRole('heading', { name: /select a frame to validate/i })).toBeVisible({
      timeout: 15000,
    });

    await page.getByRole('button', { name: /^cancel$/i }).click();

    await expect(page.getByRole('heading', { name: /select a frame to validate/i })).toBeHidden();
    await expect(page.getByRole('button', { name: /validate design/i })).toBeEnabled();
    await expect(
      page.getByRole('main').getByRole('status').filter({ hasText: /validation queued/i }),
    ).toHaveCount(0);
  });

  test('preview unavailable still allows text-based frame selection', async ({ page }) => {
    await ensureDisconnected(page);
    await connectFigma(page, 'figd_valid_e2e_preview_fail');
    await page.goto('/dashboard');

    await page.getByLabel(/figma design url/i).fill(PREVIEW_FAIL_URL);
    await page.getByRole('button', { name: /validate design/i }).click();

    await expect(page.getByText(/preview unavailable/i).first()).toBeVisible({ timeout: 15000 });

    await page.getByRole('option', { name: /login screen/i }).click();
    await page.getByRole('button', { name: /confirm selection/i }).click();

    await expect(
      page.getByRole('main').getByRole('status').filter({ hasText: /validation queued/i }),
    ).toBeVisible({ timeout: 15000 });
  });
});
