import { test, expect } from '@playwright/test';
import { loginAsDesigner } from './helpers/auth';

const FRAME_URL =
  'https://www.figma.com/design/abc123/E2E-Design?node-id=1-2';
const FILE_ONLY_URL = 'https://www.figma.com/design/abc123/E2E-Design';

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

test.describe('Figma URL submit (US-008)', () => {
  test.describe.configure({ mode: 'serial' });

  test.beforeEach(async ({ page }) => {
    await loginAsDesigner(page);
  });

  test('connected user submits frame URL and sees queued success', async ({ page }) => {
    await ensureDisconnected(page);
    await connectFigma(page, 'figd_valid_e2e_submit');
    await page.goto('/dashboard');

    await page.getByLabel(/figma design url/i).fill(FRAME_URL);
    await page.getByRole('button', { name: /validate design/i }).click();

    await expect(
      page.getByRole('main').getByRole('status').filter({ hasText: /validation queued/i }),
    ).toBeVisible({ timeout: 15000 });
  });

  test('disconnected user sees FIGMA_NOT_CONNECTED on submit', async ({ page }) => {
    await ensureDisconnected(page);
    await page.goto('/dashboard');
    await expect(page.getByText(/figma not connected/i).first()).toBeVisible({
      timeout: 15000,
    });

    await page.getByLabel(/figma design url/i).fill(FRAME_URL);
    await page.getByRole('button', { name: /validate design/i }).click();

    await expect(
      page.getByRole('main').getByRole('alert').filter({ hasText: /connect your figma account/i }),
    ).toBeVisible({ timeout: 10000 });
  });

  test('file-only URL opens frame picker instead of API error', async ({ page }) => {
    await ensureDisconnected(page);
    await connectFigma(page, 'figd_valid_e2e_fileonly');
    await page.goto('/dashboard');

    await page.getByLabel(/figma design url/i).fill(FILE_ONLY_URL);
    await page.getByRole('button', { name: /validate design/i }).click();

    await expect(page.getByRole('heading', { name: /select a frame to validate/i })).toBeVisible({
      timeout: 15000,
    });
    await expect(page.getByRole('listbox', { name: /available frames/i })).toBeVisible();
    await expect(page.getByRole('main').getByRole('alert')).toHaveCount(0);
  });
});
