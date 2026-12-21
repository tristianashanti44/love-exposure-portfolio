import { expect, test, type Page } from "@playwright/test";
import { createTestAccount, localAdminAvailable } from "./support/local-admin";

test("signed-out visitors go to the administrator sign-in screen", async ({ page }) => {
  for (const route of ["dashboard", "categories", "media", "settings"]) {
    await page.goto(`/admin/${route}`);
    await expect(page).toHaveURL(/\/admin\/login/);
    await expect(page.getByRole("textbox", { name: /email/i })).toBeVisible();
  }
});

test("login keeps the password value while toggling visibility", async ({ page }) => {
  await page.goto("/admin/login");
  const password = page.getByLabel("Password", { exact: true });
  await password.fill("secret-value");
  await page.getByRole("button", { name: "Show password" }).click();
  await expect(password).toHaveAttribute("type", "text");
  await expect(password).toHaveValue("secret-value");
  await page.getByRole("button", { name: "Hide password" }).click();
  await expect(password).toHaveAttribute("type", "password");
  await expect(password).toHaveValue("secret-value");
  await expect(page.getByAltText("Love Exposure")).toBeVisible();
});

test("invalid credentials use neutral feedback", async ({ page }) => {
  await page.goto("/admin/login");
  await page.getByLabel(/email/i).fill("unknown@example.test");
  await page.getByLabel("Password", { exact: true }).fill("not-the-password");
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(page.getByRole("alert").filter({ hasText: "Unable to sign in." })).toContainText("Unable to sign in. Check your credentials and try again.");
});

test("an invalid email is rejected before sign-in", async ({ page }) => {
  await page.goto("/admin/login");
  await page.getByLabel(/email/i).fill("invalid");
  await page.getByLabel("Password", { exact: true }).fill("example");
  expect(await page.getByLabel(/email/i).evaluate((input: HTMLInputElement) => input.validity.typeMismatch)).toBe(true);
});

async function signIn(page: Page, account: { email: string; password: string }) {
  await page.getByLabel(/email/i).fill(account.email);
  await page.getByLabel("Password", { exact: true }).fill(account.password);
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
}

test.describe("local administrator authorization", () => {
  test.skip(!localAdminAvailable, "Start the loopback Supabase test stack with a local service key.");

  for (const role of ["none", "inactive"] as const) {
    test("denies sign-in for profile state " + role, async ({ page }) => {
      const account = await createTestAccount(role);
      try {
        await page.goto("/admin/login");
        await signIn(page, account);
        await expect(page.getByRole("alert")).toContainText("Unable to sign in. Check your credentials and try again.");
        await page.goto("/admin/settings");
        await expect(page).toHaveURL(/\/admin\/login/);
      } finally {
        await account.dispose();
      }
    });
  }

  test("active account signs in and loses access when disabled", async ({ page }) => {
    const account = await createTestAccount("active");
    try {
      await page.goto("/admin/settings");
      await signIn(page, account);
      await expect(page).toHaveURL(/\/admin\/dashboard$/);
      await page.goto("/admin/settings");
      await expect(page.getByText(account.email, { exact: true }).first()).toBeVisible();
      const response = await page.request.get("/admin/settings");
      expect(response.headers()["cache-control"]).toContain("no-store");
      const { error } = await account.client.from("admin_profiles").update({ active: false }).eq("user_id", account.id);
      expect(error).toBeNull();
      await page.reload();
      await expect(page).toHaveURL(/\/admin\/login/);
    } finally {
      await account.dispose();
    }
  });

  test("admin can cancel and confirm logout from the mobile account menu", async ({ page }) => {
    const account = await createTestAccount("active");
    try {
      await page.setViewportSize({ width: 390, height: 844 });
      await page.goto("/admin/login");
      await signIn(page, account);
      await expect(page.getByRole("heading", { name: "Dashboard" })).toBeVisible({ timeout: 20_000 });
      await page.getByRole("button", { name: "Open menu" }).click();
      const drawer = page.getByRole("dialog");
      await expect(drawer).toBeVisible();
      await drawer.getByRole("link", { name: "Settings" }).click();
      await expect(drawer).not.toBeVisible();
      await page.getByLabel("Account: Local test administrator").click();
      await page.getByRole("menuitem", { name: "Log Out" }).click();
      const logout = page.getByRole("dialog", { name: /log out of love exposure/i });
      await expect(logout).toBeVisible();
      await logout.getByRole("button", { name: "Cancel" }).click();
      await expect(logout).not.toBeVisible();
      await page.getByLabel("Account: Local test administrator").click();
      await page.getByRole("menuitem", { name: "Log Out" }).click();
      await page.getByRole("dialog", { name: /log out of love exposure/i }).getByRole("button", { name: "Log Out" }).click();
      await expect(page).toHaveURL(/\/admin\/login/);
      await page.goto("/admin/dashboard");
      await expect(page).toHaveURL(/\/admin\/login/);
    } finally {
      await account.dispose();
    }
  });
});
