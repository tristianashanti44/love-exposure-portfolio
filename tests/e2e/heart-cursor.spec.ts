import { test, expect } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    window.sessionStorage.setItem('love-exposure:entered', '1');
  });
});

test('heart follows a mouse across the public background, links, and buttons', async ({ page }) => {
  await page.goto('/');
  const heart = page.locator('[data-heart-cursor]');
  await expect(heart).toBeAttached();
  await page.evaluate(() => new Promise<void>((resolve, reject) => { const image = new Image(); image.onload = () => resolve(); image.onerror = reject; image.src = '/portfolio-assets/beating-heart-sprite.png'; }));
  await page.mouse.move(230, 10);
  await expect(heart).toBeVisible();
  await expect.poll(() => heart.evaluate(el => getComputedStyle(el).transform)).toContain('220, 7');
  await page.locator('.sidebar a').first().hover();
  await expect(heart).toBeVisible();
  await expect(page.locator('.sidebar a').first()).toHaveCSS('cursor', 'none');

  await page.setViewportSize({ width: 800, height: 700 });
  const menu = page.getByRole('button', { name: 'Menu', exact: true });
  await menu.hover();
  await expect(heart).toBeVisible();
  await expect(menu).toHaveCSS('cursor', 'none');
  await menu.click();
  await expect(page.getByRole('dialog', { name: 'Navigation' })).toBeVisible();
});

test('reduced motion keeps the native cursor', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await expect(page.locator('[data-heart-cursor]')).toBeAttached();
  await page.mouse.move(230, 10);
  await expect(page.locator('[data-heart-cursor]')).toBeHidden();
});
