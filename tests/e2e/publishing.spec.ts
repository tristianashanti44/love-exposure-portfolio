import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";
import { createTestAccount, localAdminAvailable } from "./support/local-admin";

test("a saved category is published, renamed and retired in anonymous requests", async ({ page, request }) => {
  test.skip(!localAdminAvailable, "Requires the loopback Supabase stack.");
  const account = await createTestAccount("active");
  const suffix = randomUUID();
  const initial = "local-publishing-" + suffix;
  const renamed = "renamed-" + suffix;
  try {
    const start = await request.get("/works/" + initial);
    expect(start.status()).toBe(404);
    await page.goto("/admin/categories/new");
    await page.getByLabel("Email").fill(account.email);
    await page.getByLabel("Password", { exact: true }).fill(account.password);
    await page.getByRole("button", { name: "Sign in", exact: true }).click();
    await expect(page).toHaveURL(/\/admin\/dashboard$/, { timeout: 20_000 });
    await page.goto("/admin/categories/new");
    await page.getByLabel("Name", { exact: true }).fill(initial);
    await page.getByRole("button", { name: "Choose category thumbnail" }).click();
    await page.getByRole("dialog", { name: "Category thumbnail" }).getByRole("button", { name: "Music Videos cover", exact: true }).click();
    await page.getByRole("button", { name: "Save category" }).click();
    await expect(page).toHaveURL(/\/admin\/categories\?edit=/);
    expect((await request.get("/works/" + initial)).status()).toBe(404);

    await page.getByRole("dialog").getByRole("combobox", { name: "Status", exact: true }).selectOption("published");
    await page.getByRole("button", { name: "Save category" }).click();
    await expect(page.getByText("Category saved.")).toBeVisible();
    await expect.poll(async () => (await request.get("/works/" + initial)).status(), { timeout: 20_000 }).toBe(200);

    await page.getByRole("textbox", { name: /^(slug|page url)$/i }).fill(renamed);
    await page.getByRole("button", { name: "Save category" }).click();
    await page.getByRole("button", { name: "Change URL" }).click();
    await expect.poll(async () => (await request.get("/works/" + renamed)).status(), { timeout: 20_000 }).toBe(200);
    expect((await request.get("/works/" + initial)).status()).toBe(404);

    await page.goto("/admin/categories");
    await page.getByLabel("Search categories").fill(initial);
    await page.getByRole("button", { name: "Unpublish" }).click();
    await expect.poll(async () => (await request.get("/works/" + renamed)).status()).toBe(404);
    await page.getByRole("button", { name: `Delete ${initial}` }).click();
    const deletion = page.getByRole("dialog");
    await deletion.getByRole("textbox").fill(initial);
    await deletion.getByRole("button", { name: "Delete category" }).click();
    await expect(page.getByText("No categories match these filters")).toBeVisible();
    expect((await request.get("/works/" + renamed)).status()).toBe(404);
  } finally {
    await account.client.from("categories").delete().in("slug", [initial, renamed]);
    await account.dispose();
  }
});
