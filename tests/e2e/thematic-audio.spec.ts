import { expect, test } from '@playwright/test';

test('AUDIO-01 & AUDIO-02: icon-only toggle defaults to UI Effects on (Heartbeat off) and toggles cleanly', async ({ page }) => {
  await page.setViewportSize({ width: 1200, height: 900 });
  const audioRequests: string[] = [];
  const failedAudioRequests: string[] = [];
  page.on('request', req => {
    if (req.url().includes('/portfolio-assets/audio/')) audioRequests.push(req.url());
  });
  page.on('response', res => {
    if (res.url().includes('/portfolio-assets/audio/') && res.status() >= 400) {
      failedAudioRequests.push(`${res.status()} ${res.url()}`);
    }
  });

  await page.goto('/');
  const enterButton = page.getByRole('button', { name: 'PRESS ME' });
  await expect(enterButton).toBeVisible();
  // Zero audio file fetches before the visitor's first gesture.
  expect(audioRequests).toHaveLength(0);

  await enterButton.click();
  await expect(page.locator('[data-entry-gate]')).toBeHidden();

  const toggle = page.locator('[data-audio-toggle]');
  await expect(toggle).toBeVisible();
  await expect(toggle).toHaveAttribute('data-audio-state', 'sfx-only');
  await expect(toggle).toHaveAttribute('aria-pressed', 'true');
  // Icon-only at rest: zero visible "Sound" text inside the main toggle button.
  expect((await toggle.textContent())?.trim() ?? '').toBe('');
  await expect.poll(() => audioRequests.length).toBe(1);
  expect(failedAudioRequests).toHaveLength(0);

  // Clicking top toggle mutes all channels cleanly without refetching manifest.
  await toggle.click();
  await expect(toggle).toHaveAttribute('data-audio-state', 'muted');
  await expect(toggle).toHaveAttribute('aria-pressed', 'false');
  expect(audioRequests).toHaveLength(1);

  // Clicking again restores the previous channel mix (UI Effects on, Heartbeat off).
  await toggle.click();
  await expect(toggle).toHaveAttribute('data-audio-state', 'sfx-only');
  await expect(toggle).toHaveAttribute('aria-pressed', 'true');
});

test('AUDIO-03: hover micro-drawer toggles Heartbeat independently from UI Effects and persists across reload', async ({ page }) => {
  await page.addInitScript(() => window.sessionStorage.setItem('love-exposure:entered', '1'));
  await page.setViewportSize({ width: 1200, height: 900 });
  await page.goto('/');

  const toggle = page.locator('[data-audio-toggle]');
  await expect(toggle).toBeVisible();
  await expect(toggle).toHaveAttribute('data-audio-state', 'sfx-only');

  await toggle.hover();
  const drawer = page.locator('.sound-drawer');
  await expect(drawer).toBeVisible();

  const heartbeatSwitch = drawer.getByRole('switch', { name: 'Heartbeat' });
  const uiSwitch = drawer.getByRole('switch', { name: 'UI Effects' });
  await expect(heartbeatSwitch).toHaveAttribute('aria-checked', 'false');
  await expect(uiSwitch).toHaveAttribute('aria-checked', 'true');

  // Enable Heartbeat -> icon switches to pulsing ECG wave (pulse).
  await heartbeatSwitch.click();
  await expect(heartbeatSwitch).toHaveAttribute('aria-checked', 'true');
  await expect(uiSwitch).toHaveAttribute('aria-checked', 'true');
  await expect(toggle).toHaveAttribute('data-audio-state', 'pulse');

  // Escape dismisses drawer.
  await page.keyboard.press('Escape');
  await expect(drawer).toBeHidden();

  // Preferences persist across reload.
  await page.reload();
  await expect(page.locator('[data-audio-toggle]')).toHaveAttribute('data-audio-state', 'pulse');
  await page.locator('[data-audio-toggle]').hover();
  await expect(page.locator('.sound-drawer').getByRole('switch', { name: 'Heartbeat' })).toHaveAttribute('aria-checked', 'true');
  await expect(page.locator('.sound-drawer').getByRole('switch', { name: 'UI Effects' })).toHaveAttribute('aria-checked', 'true');
});

test('AUDIO-04: mobile touch tap opens micro-drawer without overlapping Menu button', async ({ browser }) => {
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
  });
  const page = await context.newPage();
  await page.addInitScript(() => window.sessionStorage.setItem('love-exposure:entered', '1'));
  await page.goto('/');

  const toggle = page.locator('[data-audio-toggle]');
  const menu = page.getByRole('button', { name: 'Menu', exact: true });
  await expect(toggle).toBeVisible();
  await expect(menu).toBeVisible();
  await expect(toggle).toHaveAttribute('data-audio-state', 'sfx-only');

  const toggleBox = await toggle.boundingBox();
  const menuBox = await menu.boundingBox();
  expect(toggleBox).not.toBeNull();
  expect(menuBox).not.toBeNull();
  // Toggle sits on the left opposite Menu on narrow phones (no overlap).
  expect((toggleBox!.x + toggleBox!.width)).toBeLessThan(menuBox!.x);

  await toggle.tap();
  const drawer = page.locator('.sound-drawer');
  await expect(drawer).toBeVisible();
  // Mobile/touch views omit Heartbeat since there is no beating-heart cursor.
  await expect(drawer.getByRole('switch', { name: 'Heartbeat' })).toHaveCount(0);
  await expect(drawer.getByRole('switch', { name: 'BG Motion' })).toBeVisible();
  await drawer.getByRole('switch', { name: 'UI Effects' }).tap();
  await expect(toggle).toHaveAttribute('data-audio-state', 'muted');

  // Tap outside closes the drawer.
  await page.locator('main').tap({ position: { x: 190, y: 320 } });
  await expect(drawer).toBeHidden();
  await context.close();
});

test('AUDIO-05: turning UI Effects off produces zero Web Audio nodes on hover, click, or toggle', async ({ page }) => {
  await page.addInitScript(() => {
    window.sessionStorage.setItem('love-exposure:entered', '1');
    const win = window as unknown as { __audioNodeCount: number };
    win.__audioNodeCount = 0;
    const origOsc = AudioContext.prototype.createOscillator;
    const origBuf = AudioContext.prototype.createBufferSource;
    AudioContext.prototype.createOscillator = function (...args) {
      win.__audioNodeCount += 1;
      return origOsc.apply(this, args);
    };
    AudioContext.prototype.createBufferSource = function (...args) {
      win.__audioNodeCount += 1;
      return origBuf.apply(this, args);
    };
  });
  await page.setViewportSize({ width: 1200, height: 900 });
  await page.goto('/');

  const toggle = page.locator('[data-audio-toggle]');
  await toggle.hover();
  const drawer = page.locator('.sound-drawer');
  await drawer.getByRole('switch', { name: 'UI Effects' }).click();
  await expect(toggle).toHaveAttribute('data-audio-state', 'muted');

  // Reset counter after turning UI Effects off, then hover & click nav links.
  await page.evaluate(() => { (window as unknown as { __audioNodeCount: number }).__audioNodeCount = 0; });
  await page.getByRole('link', { name: 'About' }).hover();
  await page.getByRole('link', { name: 'About' }).click();
  await expect(page).toHaveURL(/\/about$/);

  const nodesCreated = await page.evaluate(() => (window as unknown as { __audioNodeCount: number }).__audioNodeCount);
  expect(nodesCreated).toBe(0);
});

test('MOTION-01: BG Motion switch inside the sound drawer pauses and resumes Works background GIF and persists across reload', async ({ page }) => {
  await page.addInitScript(() => window.sessionStorage.setItem('love-exposure:entered', '1'));
  await page.setViewportSize({ width: 1200, height: 900 });
  await page.goto('/');

  const fish = page.locator('.home-backdrop img.fish');
  await expect(fish).toHaveAttribute('src', /GoldFishGIF\.gif/);

  const toggle = page.locator('[data-audio-toggle]');
  await toggle.hover();
  const drawer = page.locator('.sound-drawer');
  await expect(drawer).toBeVisible();

  const motionSwitch = drawer.getByRole('switch', { name: 'BG Motion' });
  await expect(motionSwitch).toHaveAttribute('aria-checked', 'true');

  // Turning BG Motion off pauses the background GIF cleanly to the static still frame.
  await motionSwitch.click();
  await expect(motionSwitch).toHaveAttribute('aria-checked', 'false');
  await expect(fish).toHaveAttribute('src', /GoldFishStill\.png/);

  // Persists paused state across reload.
  await page.reload();
  await expect(page.locator('.home-backdrop img.fish')).toHaveAttribute('src', /GoldFishStill\.png/);
  await page.locator('[data-audio-toggle]').hover();
  const motionSwitchAfterReload = page.locator('.sound-drawer').getByRole('switch', { name: 'BG Motion' });
  await expect(motionSwitchAfterReload).toHaveAttribute('aria-checked', 'false');

  // Turning BG Motion back on resumes the animated goldfish GIF.
  await motionSwitchAfterReload.click();
  await expect(motionSwitchAfterReload).toHaveAttribute('aria-checked', 'true');
  await expect(page.locator('.home-backdrop img.fish')).toHaveAttribute('src', /GoldFishGIF\.gif/);
});
