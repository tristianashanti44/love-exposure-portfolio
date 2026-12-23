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

test('overrides a user custom-cursor browser extension so the portfolio heart cursor wins', async ({ page }) => {
  await page.goto('/');
  const heart = page.locator('[data-heart-cursor]');
  await page.evaluate(() => new Promise<void>((resolve, reject) => { const image = new Image(); image.onload = () => resolve(); image.onerror = reject; image.src = '/portfolio-assets/beating-heart-sprite.png'; }));

  // Simulate a third-party custom cursor extension injecting !important stylesheet + inline body cursor.
  await page.evaluate(() => {
    const extStyle = document.createElement('style');
    extStyle.textContent = 'html, body, *, a, a:hover, button, button:hover { cursor: url("data:image/svg+xml,<svg xmlns=%27http://www.w3.org/2000/svg%27 width=%2716%27 height=%2716%27/>"), pointer !important; }';
    document.head.appendChild(extStyle);
    document.body.style.setProperty('cursor', 'pointer', 'important');
  });

  await page.mouse.move(230, 20);
  await expect(heart).toBeVisible();
  await expect(page.locator('body')).toHaveCSS('cursor', 'none');
  await expect(page.locator('.sidebar a').first()).toHaveCSS('cursor', 'none');

  // Extension re-injects its cursor stylesheet dynamically after pointer is already active.
  await page.evaluate(() => {
    const lateStyle = document.createElement('style');
    lateStyle.textContent = 'body a, body button { cursor: crosshair !important; }';
    document.body.appendChild(lateStyle);
    document.body.style.setProperty('cursor', 'crosshair', 'important');
  });

  await expect(page.locator('body')).toHaveCSS('cursor', 'none');
  await expect(page.locator('.sidebar a').first()).toHaveCSS('cursor', 'none');
});
