import { test as base, expect, type Page } from '@playwright/test';

export async function loginAsDesigner(page: Page) {
  await page.goto('/login');
  await page.getByLabel(/email/i).fill('designer@test.com');
  await page.getByLabel(/password/i).fill('password123');
  await page.getByRole('button', { name: /sign in/i }).click();
  await expect(page).toHaveURL(/\/dashboard/, { timeout: 15000 });
}

export async function loginAsDesignerB(page: Page) {
  await page.goto('/login');
  await page.getByLabel(/email/i).fill('designer-b@test.com');
  await page.getByLabel(/password/i).fill('password123');
  await page.getByRole('button', { name: /sign in/i }).click();
  await expect(page).toHaveURL(/\/dashboard/, { timeout: 15000 });
}

export const test = base;
export { expect };
