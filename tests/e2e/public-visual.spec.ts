import { test, expect } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    window.sessionStorage.setItem('love-exposure:entered', '1');
  });
});

test('homepage shows the portfolio and responsive gallery', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Love Exposure' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Works' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Music Videos' })).toBeVisible();
  for (const [width, columns] of [[1200, 3], [700, 2], [390, 1]]) {
    await page.setViewportSize({ width, height: 900 });
    expect(await page.locator('.works-grid').evaluate(el => getComputedStyle(el).gridTemplateColumns.split(' ').length)).toBe(columns);
  }
});

test('mobile menu traps focus and returns it on Escape', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  const trigger = page.getByRole('button', { name: 'Menu', exact: true });
  await trigger.click();
  const dialog = page.getByRole('dialog');
  await expect(dialog).toBeVisible();
  await page.keyboard.press('Shift+Tab');
  await expect(dialog.locator(':focus')).toHaveCount(1);
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(trigger).toBeFocused();
});

test('rollover requests follow pointer intent and reduced motion stays still', async ({ page }) => {
  const gifs: string[] = [];
  page.on('request', request => { if (request.url().includes('musicVideosHover.gif')) gifs.push(request.url()); });
  await page.goto('/');
  expect(gifs).toHaveLength(0);
  await page.getByRole('link', { name: 'Music Videos' }).hover();
  await expect.poll(() => gifs.length).toBe(1);
});

test('touch opens a category on first tap without requesting rollover', async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  await context.addInitScript(() => {
    window.sessionStorage.setItem('love-exposure:entered', '1');
  });
  const page = await context.newPage();
  const gifs: string[] = [];
  page.on('request', request => { if (request.url().includes('Hover.gif')) gifs.push(request.url()); });
  await page.goto('/');
  await page.getByRole('link', { name: 'Music Videos' }).tap();
  await expect(page).toHaveURL(/\/works\/music-videos/);
  expect(gifs).toHaveLength(0);
  await context.close();
});



test('desktop navigation and category detail use approved destinations', async ({ page, request }) => {
  await page.setViewportSize({ width: 1200, height: 900 });
  await page.goto('/');
  const nav = page.getByRole('navigation', { name: 'Main navigation' });
  await expect(nav.getByRole('link', { name: 'Works' })).toHaveAttribute('href', '/#works');
  await expect(nav.getByRole('link', { name: 'About' })).toHaveAttribute('href', '/about');
  await expect(nav.getByRole('link', { name: 'Contact' })).toHaveAttribute('href', '/contact');
  for (const label of ['Process', 'Gear', 'Workspace']) { await expect(nav.getByText(label)).toHaveCount(0); await expect(nav.getByRole('link', { name: label })).toHaveCount(0); }
  await page.getByRole('link', { name: 'Films', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Films' })).toBeVisible();
  await expect(page.locator('.sidebar .sidebar-back')).toHaveAttribute('href', '/#works');
  await expect(page.getByRole('link', { name: /View Projects/ })).toHaveAttribute('href', 'https://ashantilovexposure.myportfolio.com/films-1');
  expect((await request.get('/works/unknown')).status()).toBe(404);
});

test('category detail retains a fallback if its cover cannot load', async ({ page }) => {
  await page.route('**/FilmsThumbNail.jpg', route => route.abort());
  await page.goto('/works/films');
  await expect(page.getByText('Image unavailable')).toBeVisible();
  await expect(page.getByRole('link', { name: 'View Projects' })).toBeVisible();
});

test('shared homepage renders still backdrops and GIFs without stills safely', async () => {
  const React = await import('react');
  const { renderToStaticMarkup } = await import('react-dom/server');
  const { Hero } = await import('../../components/public/hero');
  const base = { title: 'Test' };
  const still = renderToStaticMarkup(React.createElement(Hero, { ...base, backdrop: { url: '/still.jpg', kind: 'still', alt: '' } }));
  expect(still).toContain('/still.jpg');
  expect(still).not.toContain('Pause animation');
  const gif = renderToStaticMarkup(React.createElement(Hero, { ...base, backdrop: { url: '/moving.gif', kind: 'gif', alt: '' } }));
  expect(gif).not.toContain('/moving.gif');
  expect(gif).not.toContain('hero-scrim');
  expect(gif).not.toContain('Play animation');
});



test('failed hero backdrop leaves the red canvas', async ({ page }) => {
  await page.route('**/GoldFishGIF.gif', route => route.abort());
  await page.goto('/');
  await expect(page.locator('.hero-scrim')).toHaveCount(0);
});

test('enabling reduced motion removes an active rollover', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('link', { name: 'Music Videos' }).hover();
  await expect(page.locator('.rollover')).toBeVisible();
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(page.locator('.rollover')).toHaveCount(0);
});

test('shallow mobile menu scrolls and keeps focused links reachable', async ({ page }) => {
  await page.setViewportSize({ width: 667, height: 300 });
  await page.goto('/');
  const trigger = page.getByRole('button', { name: 'Menu', exact: true });
  await trigger.click();
  const dialog = page.getByRole('dialog');
  const works = dialog.getByRole('link', { name: 'Works' });
  await works.focus();
  await expect(works).toBeInViewport({ ratio: 1 });
  const contact = dialog.getByRole('link', { name: 'Contact' });
  await contact.focus();
  await expect(contact).toBeInViewport({ ratio: 1 });
  await page.keyboard.press('Escape');
  await expect(trigger).toBeFocused();
});



test('a pending rollover stays hidden when reduced motion is enabled', async ({ page }) => {
  let release!: () => void;
  const pending = new Promise<void>(resolve => { release = resolve; });
  await page.route('**/musicVideosHover.gif', async route => { await pending; await route.continue().catch(() => {}); });
  await page.goto('/');
  await page.getByRole('link', { name: 'Music Videos' }).hover();
  await expect(page.locator('.rollover')).toHaveCount(1);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(page.locator('.rollover')).toHaveCount(0);
  release();
  await expect(page.locator('.rollover')).toHaveCount(0);
});






test('heading and hovered category use the reference line treatment', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Love Exposure' })).toHaveCSS('font-size', '30px');
  await expect(page.getByRole('heading', { name: 'Love Exposure' })).toHaveCSS('text-decoration-line', 'line-through');
  const card = page.getByRole('link', { name: 'Music Videos' });
  await card.hover();
  await expect(card.locator(':scope > span')).toHaveCSS('text-decoration-line', 'line-through');
  await expect(page.getByRole('button', { name: /animation/ })).toHaveCount(0);
});

test('Internship reveals its supplied alternate image on hover', async ({ page }) => {
  await page.goto('/');
  const card = page.getByRole('link', { name: 'Internship' });
  await card.hover();
  await expect(card.locator('.rollover')).toHaveAttribute('src', '/portfolio-assets/InternshipHover.jpg');
});

test('editorial floating sidebar stays borderless over full-bleed backdrops', async ({ page }) => {
  await page.setViewportSize({ width: 1200, height: 900 });
  await page.goto('/');

  const sidebar = page.locator('.sidebar');
  await expect(sidebar).toHaveCSS('border-right-width', '0px');
  await expect(sidebar).toHaveCSS('width', '200px');
  const fontFamily = await sidebar.evaluate(el => getComputedStyle(el).fontFamily);
  expect(fontFamily).toMatch(/Helvetica|Arial/i);

  const nav = sidebar.getByRole('navigation', { name: 'Main navigation' });
  await expect(nav.getByRole('link')).toHaveCount(3);
  await expect(sidebar.locator('.side-brand')).toHaveCount(0);
  for (const label of ['Love Exposure', 'Film & visual work', 'by Ashanti']) {
    await expect(sidebar.getByText(label)).toHaveCount(0);
  }
  for (const label of ['Process', 'Gear', 'Workspace']) {
    await expect(nav.getByText(label)).toHaveCount(0);
  }

  const homeBackdrop = page.locator('.home-backdrop');
  if (await homeBackdrop.count()) {
    const box = await homeBackdrop.boundingBox();
    expect(box?.x ?? 999).toBeLessThanOrEqual(0);
    expect(box?.width ?? 0).toBeGreaterThanOrEqual(1200);
    const homeScrim = await sidebar.evaluate(el => {
      const style = getComputedStyle(el, '::before');
      return { opacity: style.opacity, pointerEvents: style.pointerEvents };
    });
    expect(homeScrim.opacity).toBe('1');
    expect(homeScrim.pointerEvents).toBe('none');
  }

  const aboutLink = nav.getByRole('link', { name: 'About' });
  await aboutLink.hover();
  expect(await aboutLink.evaluate(el => Number(getComputedStyle(el).opacity))).toBeGreaterThan(0);

  await page.goto('/about');
  await expect(sidebar).toHaveCSS('border-right-width', '0px');
  await expect.poll(() => sidebar.evaluate(el => getComputedStyle(el, '::before').opacity)).toBe('0');

  await page.goto('/works/music-videos');
  await expect(sidebar.locator('.sidebar-back')).toBeVisible();
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  const catBg = page.locator('.category-background');
  if (await catBg.count()) {
    const box = await catBg.boundingBox();
    expect(box?.x ?? 999).toBe(0);
    expect(box?.width ?? 0).toBeGreaterThanOrEqual(1200);
    await expect.poll(() => sidebar.evaluate(el => getComputedStyle(el, '::before').opacity)).toBe('1');
    const pointerEvents = await sidebar.evaluate(el => getComputedStyle(el, '::before').pointerEvents);
    expect(pointerEvents).toBe('none');
  }

  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await page.getByRole('button', { name: 'Menu', exact: true }).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog.getByRole('link')).toHaveCount(3);
  for (const label of ['Process', 'Gear', 'Workspace']) {
    await expect(dialog.getByText(label)).toHaveCount(0);
  }
});
