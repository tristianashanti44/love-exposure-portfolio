import { test, expect } from "@playwright/test";

test.describe("First-time Entry Gate & Tactile Portfolio Adaptation", () => {
  test("GATE-01 — shows rustic PRESS ME entry gate once per session and persists dismissal across reload", async ({ page }) => {
    await page.setViewportSize({ width: 1200, height: 900 });
    await page.goto("/");

    const gate = page.getByRole("dialog", { name: "Enter Love Exposure" });
    await expect(gate).toBeVisible();

    const pressMe = gate.getByRole("button", { name: "PRESS ME" });
    await expect(pressMe).toBeVisible();
    await pressMe.click();

    await expect(gate).toBeHidden();
    const stored = await page.evaluate(() => window.sessionStorage.getItem("love-exposure:entered"));
    expect(stored).toBe("1");

    // Reloading in the same session skips the entry gate cleanly.
    await page.reload();
    await expect(page.getByRole("heading", { name: "Love Exposure" })).toBeVisible();
    await expect(page.getByRole("dialog", { name: "Enter Love Exposure" })).toHaveCount(0);
  });

  test("GATE-02 — dismisses entry gate cleanly on Escape and respects reduced motion", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/");

    const gate = page.getByRole("dialog", { name: "Enter Love Exposure" });
    await expect(gate).toBeVisible();

    // Zero horizontal overflow while gate is visible on mobile.
    const gateOverflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
    expect(gateOverflow).toBe(false);

    await page.keyboard.press("Escape");
    await expect(gate).toHaveCount(0);
  });

  test("LOAD-01 — uses Ink & Lace Slip loader, serves Love Exposure favicon, renders garter lace pins + handwritten hero, and keeps overflow zero", async ({ page, request }) => {
    const fs = await import("node:fs");
    const path = await import("node:path");
    const skeletonSrc = fs.readFileSync(path.join(process.cwd(), "components/page-skeleton.tsx"), "utf8");
    expect(skeletonSrc).toContain("InkLaceLoader");
    expect(skeletonSrc).not.toContain("PublicBar");

    // Seed session entry and verify tactile layout, favicon, lace pins, and zero horizontal overflow.
    await page.addInitScript(() => {
      window.sessionStorage.setItem("love-exposure:entered", "1");
    });

    await page.setViewportSize({ width: 1200, height: 900 });
    await page.goto("/", { waitUntil: "networkidle" });

    // Favicon resolves cleanly as PNG across pages.
    const iconHref = await page.locator('link[rel="icon"]').first().getAttribute("href");
    expect(iconHref).toBeTruthy();
    const iconRes = await request.get(iconHref!);
    expect(iconRes.status()).toBe(200);
    expect(iconRes.headers()["content-type"]).toContain("image/png");

    // Center masthead uses Homemade Apple and Works cards render garter lace tape pins, vintage patina, and reversed lower goldfish band.
    const heroFont = await page.getByRole("heading", { name: "Love Exposure" }).evaluate((el) => getComputedStyle(el).fontFamily);
    expect(heroFont).toMatch(/Homemade Apple/i);
    await expect(page.locator("[data-work-lace]").first()).toBeVisible();
    await expect(page.locator("[data-photo-patina]").first()).toBeVisible();
    await expect(page.locator("[data-backdrop-reversed]")).toBeVisible();

    // Mobile view shows the handwritten Works heading cleanly above the cards.
    await page.setViewportSize({ width: 390, height: 844 });
    await expect(page.getByRole("heading", { name: "Works" })).toBeVisible();

    // Category pages use lightweight click-to-play YouTube facades (zero eager iframes on load).
    await page.setViewportSize({ width: 1200, height: 900 });
    await page.goto("/works/music-videos", { waitUntil: "networkidle" });
    const facades = page.locator(".youtube-facade");
    if ((await facades.count()) > 0) {
      await expect(page.locator(".youtube-player iframe")).toHaveCount(0);
      await facades.first().click();
      await expect(page.locator(".youtube-player iframe").first()).toHaveAttribute("src", /youtube-nocookie\.com\/embed\//);
    }

    for (const route of ["/", "/about", "/works/music-videos", "/contact"]) {
      for (const width of [1200, 390]) {
        await page.setViewportSize({ width, height: 844 });
        await page.goto(route, { waitUntil: "networkidle" });
        const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
        expect(overflow, `${route} at ${width}px should have no horizontal overflow`).toBe(false);
      }
    }
  });
});
