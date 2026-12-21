import { randomUUID } from "node:crypto";
import path from "node:path";
import { expect, test, type Page } from "@playwright/test";
import { createTestAccount, localAdminAvailable } from "./support/local-admin";

const SAMPLE_PNG = path.join(process.cwd(), "public", "portfolio-assets", "Logo.png");

async function signIn(page: Page, account: { email: string; password: string }) {
  await page.goto("/admin/login");
  await page.getByLabel(/email/i).fill(account.email);
  await page.getByLabel("Password", { exact: true }).fill(account.password);
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(page).toHaveURL(/\/admin\/dashboard$/);
}

test.describe("admin shell and account settings", () => {
  test.skip(!localAdminAvailable, "Start the loopback Supabase test stack with a local service key.");

  test("View Website opens in a new tab and sidebar shows small Love Exposure logo and avatar fallback", async ({ page }) => {
    const account = await createTestAccount("active");
    try {
      await signIn(page, account);

      const viewSite = page.getByRole("link", { name: /view website/i });
      await expect(viewSite).toHaveAttribute("href", "/");
      await expect(viewSite).toHaveAttribute("target", "_blank");
      const rel = await viewSite.getAttribute("rel");
      expect(rel).toContain("noopener");

      const sidebarLogo = page.locator("aside img[src*='Logo.png']");
      await expect(sidebarLogo).toBeVisible();
      const box = await sidebarLogo.boundingBox();
      expect(box).not.toBeNull();
      expect(box!.width).toBeGreaterThan(20);
      expect(box!.width).toBeLessThanOrEqual(48);

      const accountTrigger = page.getByLabel("Account: Local test administrator");
      await expect(accountTrigger).toBeVisible();
      await expect(accountTrigger.locator("[data-avatar-initials]")).toHaveText("LA");

      // Open profile dropdown in top nav bar and verify menu items & navigation
      await accountTrigger.click();
      const menu = page.getByRole("menu");
      await expect(menu).toBeVisible();
      await expect(menu).toContainText("Local test administrator");
      await expect(menu).toContainText(account.email);
      await expect(menu.getByRole("menuitem", { name: "Log Out" })).toBeVisible();
      await expect(menu.getByRole("menuitem", { name: "Sign Out" })).toHaveCount(0);
      await menu.getByRole("menuitem", { name: "Settings" }).click();
      await expect(page).toHaveURL(/\/admin\/settings$/);

      await page.setViewportSize({ width: 390, height: 844 });
      await page.getByRole("button", { name: "Open menu" }).click();
      const drawerLogo = page.getByRole("dialog").locator("img[src*='Logo.png']");
      await expect(drawerLogo).toBeVisible();
    } finally {
      await account.dispose();
    }
  });

  test("admin can upload, replace, and remove a profile picture and reject invalid uploads", async ({ page }) => {
    const account = await createTestAccount("active");
    try {
      await signIn(page, account);
      await page.goto("/admin/settings");

      // Invalid image content disguised as PNG
      const [invalidChooser] = await Promise.all([
        page.waitForEvent("filechooser"),
        page.getByRole("button", { name: "Upload photo" }).click(),
      ]);
      await invalidChooser.setFiles({
        name: "notes.png",
        mimeType: "image/png",
        buffer: Buffer.from("not-a-valid-png"),
      });
      await expect(page.getByRole("alert").filter({ hasText: /could not be processed/i })).toBeVisible();

      // Valid PNG upload
      const [validChooser] = await Promise.all([
        page.waitForEvent("filechooser"),
        page.getByRole("button", { name: "Upload photo" }).click(),
      ]);
      await validChooser.setFiles(SAMPLE_PNG);
      const headerAvatar = page.getByLabel("Account: Local test administrator").locator("img");
      await expect(headerAvatar).toBeVisible();
      await expect(headerAvatar).toHaveAttribute("src", /^\/admin\/account\/avatar\?v=/);
      const firstSrc = await headerAvatar.getAttribute("src");
      expect(await headerAvatar.evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0)).toBe(true);

      // Persists across reload
      await page.reload();
      await expect(page.getByLabel("Account: Local test administrator").locator("img")).toHaveAttribute("src", firstSrc!);

      // Remove restores initials fallback
      await page.getByRole("button", { name: "Remove" }).click();
      await expect(page.getByLabel("Account: Local test administrator").locator("[data-avatar-initials]")).toHaveText("LA");
    } finally {
      await account.dispose();
    }
  });

  test("admin can update display name, request an email change, and change password", async ({ page }) => {
    const account = await createTestAccount("active");
    try {
      await signIn(page, account);
      await page.goto("/admin/settings");

      // Display name update
      const nameInput = page.getByLabel("Display name");
      await nameInput.fill("Ashanti Studio");
      await page.getByRole("button", { name: "Save profile" }).click();
      await expect(page.getByLabel("Account: Ashanti Studio")).toBeVisible();
      await page.reload();
      await expect(page.getByLabel("Display name")).toHaveValue("Ashanti Studio");
      await expect(page.getByLabel("Account: Ashanti Studio")).toBeVisible();

      // Same email rejected
      await page.getByLabel("New email").fill(account.email);
      await page.getByRole("button", { name: "Update email" }).click();
      await expect(page.getByRole("alert").filter({ hasText: /different email/i })).toBeVisible();

      // New email starts confirmation flow and persists pending banner
      const nextEmail = `${randomUUID()}@example.test`;
      await page.getByLabel("New email").fill(nextEmail);
      await page.getByRole("button", { name: "Update email" }).click();
      await expect(page.getByRole("status").filter({ hasText: nextEmail })).toBeVisible();
      await page.reload();
      await expect(page.getByRole("status").filter({ hasText: nextEmail })).toBeVisible();

      // Wrong current password rejected
      await page.getByLabel("Current password", { exact: true }).fill("wrong-password-123");
      await page.getByLabel("New password", { exact: true }).fill("NewSecurePass123!");
      await page.getByLabel("Confirm new password", { exact: true }).fill("NewSecurePass123!");
      await page.getByRole("button", { name: "Update password" }).click();
      await expect(page.getByRole("alert").filter({ hasText: /current password is incorrect/i })).toBeVisible();

      // Valid password update + re-login with new password
      const updatedPassword = "UpdatedPassword123!";
      await page.getByLabel("Current password", { exact: true }).fill(account.password);
      await page.getByLabel("New password", { exact: true }).fill(updatedPassword);
      await page.getByLabel("Confirm new password", { exact: true }).fill(updatedPassword);
      await page.getByRole("button", { name: "Update password" }).click();
      await expect(page.getByRole("status").filter({ hasText: /password updated/i })).toBeVisible();

      // Log out from Account info card
      await page.locator("article", { hasText: "Account info" }).getByRole("button", { name: "Log Out" }).click();
      await page.getByRole("dialog", { name: /log out of love exposure/i }).getByRole("button", { name: "Log Out" }).click();
      await expect(page).toHaveURL(/\/admin\/login/);

      // Sign back in with new password
      await signIn(page, { email: account.email, password: updatedPassword });
    } finally {
      await account.dispose();
    }
  });

  test("email change confirmation links update email and allow login with new email", async ({ page }) => {
    const mailpitCheck = await fetch("http://127.0.0.1:54844/api/v1/messages").catch(() => null);
    test.skip(!mailpitCheck?.ok, "Local Mailpit is required to verify email confirmation links.");

    const account = await createTestAccount("active");
    try {
      await signIn(page, account);
      await page.goto("/admin/settings");

      const nextEmail = `${randomUUID()}@example.test`;
      await page.getByLabel("New email").fill(nextEmail);
      await page.getByRole("button", { name: "Update email" }).click();
      await expect(page.getByRole("status").filter({ hasText: nextEmail })).toBeVisible();

      const listRes = await fetch("http://127.0.0.1:54844/api/v1/messages");
      const listJson = (await listRes.json()) as { messages: Array<{ ID: string; Snippet: string }> };
      const matching = listJson.messages.filter((m) => m.Snippet.includes(nextEmail));
      expect(matching.length).toBeGreaterThanOrEqual(1);

      for (const msg of matching) {
        const msgRes = await fetch(`http://127.0.0.1:54844/api/v1/message/${msg.ID}`);
        const msgJson = (await msgRes.json()) as { HTML: string };
        const hrefMatch = msgJson.HTML.match(/href="([^"]*\/auth\/v1\/verify[^"]*)"/);
        expect(hrefMatch).not.toBeNull();
        const verifyUrl = hrefMatch![1].replace(/&amp;/g, "&");
        await page.request.get(verifyUrl, { maxRedirects: 0 });
      }

      // Refresh session/settings and verify email updated
      await page.getByLabel("Account: Local test administrator").click();
      await page.getByRole("menuitem", { name: "Log Out" }).click();
      await page.getByRole("dialog", { name: /log out of love exposure/i }).getByRole("button", { name: "Log Out" }).click();
      await expect(page).toHaveURL(/\/admin\/login/);

      await signIn(page, { email: nextEmail, password: account.password });
      await page.goto("/admin/settings");
      await expect(page.getByText(nextEmail, { exact: true }).first()).toBeVisible();
    } finally {
      await account.dispose();
    }
  });
});
