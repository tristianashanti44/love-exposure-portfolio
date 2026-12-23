import { randomUUID } from 'node:crypto';
import { expect, test } from '@playwright/test';
import { createTestAccount, localAdminAvailable } from './support/local-admin';

test.describe('category editor', () => {
 test.skip(!localAdminAvailable, 'Requires the loopback Supabase test stack.');
 test('creates a draft, filters it and confirms deletion', async ({ page }) => {
  const account = await createTestAccount('active');
  const name = 'Test ' + randomUUID();
  try {
   await page.goto('/admin/login');
   await page.getByLabel(/email/i).fill(account.email);
   await page.getByLabel("Password", { exact: true }).fill(account.password);
   await page.getByRole('button', { name: 'Sign in', exact: true }).click();
   await expect(page).toHaveURL(/\/admin\/dashboard$/, { timeout: 20_000 });
   await page.goto('/admin/categories/new');
   const editor = page.getByRole('dialog');
   await editor.getByLabel('Name', { exact: true }).fill(name);
   await expect(editor.getByLabel('Slug')).toHaveValue(name.toLowerCase().replace(/[^a-z0-9]+/g, '-'));
   await editor.getByLabel('Status', { exact: true }).selectOption('published');
   await editor.getByRole('button', { name: 'Save category' }).click();
   await expect(page.getByText('Choose a still cover before publishing.')).toBeVisible();
   await editor.getByLabel('Status', { exact: true }).selectOption('draft');
   await editor.getByRole('button', { name: 'Save category' }).click();
   await expect(page.getByRole('dialog')).toHaveCount(0);
   await expect(page).toHaveURL(/\/admin\/categories$/);
   await page.getByLabel('Search categories').fill(name);
   const row = page.getByRole('listitem').filter({ hasText: name });
   await expect(row).toContainText('/works/' + name.toLowerCase().replace(/[^a-z0-9]+/g, '-'));
   await expect(row).toContainText('0 projects');
   await expect(row.getByRole('link', { name: `View ${name}` })).toBeVisible();
   await expect(row.getByRole('button', { name: `Edit ${name}` })).toBeVisible();
   await page.getByRole('button', { name: 'Add category' }).click();
   await expect(page.getByRole('dialog')).toBeVisible();
   await page.getByRole('button', { name: 'Close category editor' }).click();
   await expect(page.getByRole('dialog')).toHaveCount(0);
   await row.getByRole('button', { name: `Delete ${name}` }).click();
   const deletion = page.getByRole('dialog');
   await expect(deletion.getByRole('button', { name: 'Delete category', exact: true })).toBeDisabled();
   await deletion.getByRole('textbox').fill(name);
   await deletion.getByRole('button', { name: 'Delete category', exact: true }).click();
   await expect(row).toHaveCount(0);
  } finally { await account.client.from('categories').delete().eq('name', name); await account.dispose(); }
 });
});
