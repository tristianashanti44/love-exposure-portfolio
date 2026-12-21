import { expect, test } from '@playwright/test';
import { createTestAccount, localAdminAvailable } from './support/local-admin';

test.describe('homepage configuration removal', () => {
 test.skip(!localAdminAvailable, 'Requires the loopback Supabase test stack.');
 test('removes the CMS homepage route while retaining the public homepage', async ({ page }) => {
  const account = await createTestAccount('active');
  try {
   await page.goto('/admin/login');
   await page.getByLabel(/email/i).fill(account.email);
   await page.getByLabel("Password", { exact: true }).fill(account.password);
   await page.getByRole('button', { name: 'Sign in', exact: true }).click();
   await expect(page).toHaveURL(/\/admin\/dashboard$/, { timeout: 20_000 });
   await expect(page.getByRole('link', { name: 'Homepage', exact: true })).toHaveCount(0);
   const removed = await page.request.get('/admin/homepage');
   expect(removed.status()).toBe(404);
   await page.goto('/');
   await expect(page.locator('.public-shell')).toBeVisible();
   await expect(page.getByRole('navigation', { name: 'Main navigation' })).toBeVisible();
  } finally { await account.dispose(); }
 });
});
