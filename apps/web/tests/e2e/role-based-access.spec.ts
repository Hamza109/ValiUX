import { test, expect, loginAsDesigner } from './helpers/auth';

/** User B fixture — must match infra/seeds/dev-test-resources.sql */
const USER_B_JOB_ID = 'bbbbbbbb-bbbb-4bbb-bbbb-bbbbbbbbbbb1';
const USER_B_REPORT_ID = 'bbbbbbbb-bbbb-4bbb-bbbb-bbbbbbbbbbb2';

test.describe('Role-Based Access', () => {
  test('shows access denied when navigating to another user validation job', async ({ page }) => {
    await loginAsDesigner(page);
    await page.goto(`/validations/${USER_B_JOB_ID}`);
    await expect(page.getByRole('heading', { name: /access denied/i })).toBeVisible({
      timeout: 15000,
    });
    await expect(page.getByText(/do not have permission/i)).toBeVisible();
    await expect(page).not.toHaveURL(/\/login/);
  });

  test('shows access denied when navigating to another user report', async ({ page }) => {
    await loginAsDesigner(page);
    await page.goto(`/reports/${USER_B_REPORT_ID}`);
    await expect(page.getByRole('heading', { name: /access denied/i })).toBeVisible({
      timeout: 15000,
    });
    await expect(page.getByText(/do not have permission/i)).toBeVisible();
    await expect(page).not.toHaveURL(/\/login/);
  });
});
