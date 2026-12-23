import { randomUUID } from "node:crypto";
import { resolve } from "node:path";
import { expect, test } from "@playwright/test";
import { createTestAccount, localAdminAvailable } from "./support/local-admin";

test("admin uploads, edits and removes a still with private preview", async ({ page, request }) => {
  test.skip(!localAdminAvailable, "Requires the loopback Supabase stack.");
  test.setTimeout(75_000);
  page.setDefaultTimeout(10_000);
  const account = await createTestAccount("active");
  const filename = randomUUID() + ".png";
  const inlineFilename = "inline-" + filename;
  const invalidFilename = "invalid-" + filename;
  const categoryName = "Media QA " + randomUUID();
  try {
    await page.goto("/admin/media");
    await page.getByLabel("Email").fill(account.email);
    await page.getByLabel("Password", { exact: true }).fill(account.password);
    await page.getByRole("button", { name: "Sign in", exact: true }).click();
    await expect(page).toHaveURL(/\/admin\/dashboard$/, { timeout: 20_000 });
    await page.goto("/admin/media");
    await expect(page.getByRole("heading", { name: "Media Library" })).toBeVisible({ timeout: 20_000 });
    const file = page.locator('input[type="file"]');
    await file.setInputFiles({ name: invalidFilename, mimeType: "image/png", buffer: Buffer.from("Invalid image") });
    await page.getByRole("button", { name: "Upload", exact: true }).click();
    await expect(page.getByRole("status").filter({ hasText: "Upload failed" })).toBeVisible({ timeout: 20_000 });
    await expect(page.locator("[data-sonner-toast]").filter({ hasText: "Upload failed" }).first()).toBeVisible();
    const logo = await import("node:fs/promises").then((fs) => fs.readFile(resolve("public/portfolio-assets/Logo.png")));
    await file.setInputFiles({ name: filename, mimeType: "image/png", buffer: logo });
    await page.getByRole("button", { name: "Upload", exact: true }).click();
    await expect(page.getByRole("status").filter({ hasText: "Upload complete" })).toBeVisible({ timeout: 20_000 });
    await expect(page.locator("[data-sonner-toast]").filter({ hasText: "Upload complete." }).first()).toBeVisible();
    const upload = page.getByRole("region", { name: "Uploads", exact: true }).getByRole("article").filter({ has: page.getByText(filename, { exact: true }) });
    await expect(upload).toContainText("Ready");
    const src = await upload.locator("img").getAttribute("src");
    expect(src).toMatch(/^\/admin\/media\/file\/still\//);
    expect((await page.request.get(src!)).status()).toBe(200);
    expect((await request.get(src!, { maxRedirects: 0 })).status()).toBe(307);
    const publishedSource = src!.replace("/admin/media/file/", "/media/");
    expect((await request.get(publishedSource)).status()).toBe(404);
    await upload.getByLabel("Alt text").fill("Local test image");
    await upload.getByRole("button", { name: "Save alt text" }).click();
    await expect(upload).toContainText("Alt text saved.");
    await expect(page.locator("[data-sonner-toast]").filter({ hasText: "Alt text saved." }).first()).toBeVisible();

    await page.goto("/admin/categories/new");
    const editor = page.getByRole("dialog", { name: "Add category", exact: true });
    await editor.getByLabel("Name", { exact: true }).fill(categoryName);
    await page.setViewportSize({ width: 390, height: 844 });
    const browse = editor.getByRole("button", { name: "Choose category thumbnail" });
    await browse.click();
    const picker = page.getByRole("dialog", { name: "Category thumbnail" });
    await expect(picker).toBeVisible();
    expect((await picker.boundingBox())!.width).toBeLessThanOrEqual(390);
    await picker.getByRole("searchbox").fill("musicVideosThumbnail.jpg");
    await expect(picker.getByRole("button", { name: "Music Videos cover", exact: true })).toBeVisible();
    await picker.getByLabel("Media source").selectOption("upload");
    await expect(picker.getByText("No media matches your search and filters.")).toBeVisible();
    await picker.locator('input[type="file"]').setInputFiles({ name: inlineFilename, mimeType: "image/png", buffer: logo });
    await expect(picker).toBeHidden();
    await expect(editor.getByText(inlineFilename, { exact: true })).toBeVisible();
    await expect(editor.getByLabel("Name", { exact: true })).toHaveValue(categoryName);

    await browse.click();
    await picker.getByRole("searchbox").fill(filename);
    await picker.getByRole("button", { name: filename, exact: true }).click();
    await page.getByRole("dialog", { name: "Replace selected media?" }).getByRole("button", { name: "Confirm" }).click();
    await editor.getByRole("combobox", { name: "Status", exact: true }).selectOption("published");
    await editor.getByRole("button", { name: "Save category" }).click({ timeout: 10000 });
    await expect(editor).toBeHidden();
    expect((await request.get(publishedSource)).status()).toBe(200);

    await page.goto("/admin/media");
    await expect(page.getByRole("region", { name: "Uploads", exact: true }).getByText(inlineFilename, { exact: true })).toBeVisible();
    await upload.getByRole("button", { name: "Remove", exact: true }).click();
    await page.getByRole("dialog").getByRole("button", { name: "Remove", exact: true }).click();
    await expect(page.getByRole("status").filter({ hasText: "Could not remove" })).toBeVisible();
    await page.getByRole("dialog").getByRole("button", { name: "Cancel", exact: true }).click();
    await expect(upload).toBeVisible();

    await page.goto("/admin/categories");
    await page.getByLabel("Search categories").fill(categoryName);
    const row = page.getByRole("listitem").filter({ hasText: categoryName });
    await row.getByRole("button", { name: "Unpublish" }).click();
    await expect.poll(async () => (await request.get(publishedSource)).status()).toBe(404);
    await row.getByRole("button", { name: `Delete ${categoryName}` }).click();
    const categoryDelete = page.getByRole("dialog");
    await categoryDelete.getByRole("textbox").fill(categoryName);
    await categoryDelete.getByRole("button", { name: "Delete category", exact: true }).click();
    await expect(row).toHaveCount(0);
    await page.goto("/admin/media");

    await upload.getByRole("button", { name: "Remove", exact: true }).click();
    await page.getByRole("dialog").getByRole("button", { name: "Remove", exact: true }).click();
    await expect(upload).toHaveCount(0);
    await expect(page.locator("[data-sonner-toast]").filter({ hasText: "Upload removed." }).first()).toBeVisible();
  } finally {
    await account.client.from("categories").delete().eq("name", categoryName);
    const { data } = await account.client.from("media_assets").select("id,bucket_id").in("original_filename", [filename, invalidFilename, inlineFilename]);
    for (const asset of data ?? []) {
      await account.client.storage.from(asset.bucket_id).remove([asset.id]);
      await account.client.from("media_assets").delete().eq("id", asset.id);
    }
    await account.dispose();
  }
});
