import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";
import { createTestAccount, localAdminAvailable } from "./support/local-admin";

test("category background can be saved, displayed with motion preferences, and cleared", async ({ page, browser }) => {
  test.setTimeout(120_000);
  test.skip(!localAdminAvailable, "Requires the isolated local Supabase stack.");
  const account = await createTestAccount("active");
  const slug = "background-" + randomUUID();
  const name = "Background " + slug;
  try {
    await page.goto("/admin/login");
    await page.getByLabel("Email").fill(account.email);
    await page.getByLabel("Password", { exact: true }).fill(account.password);
    await page.getByRole("button", { name: "Sign in", exact: true }).click();
    await expect(page).toHaveURL(/\/admin\/dashboard$/);
    await page.goto("/admin/categories/new");
    const editor = page.getByRole("dialog", { name: "Add category" });
    await editor.getByLabel("Name", { exact: true }).fill(name);
    await editor.getByLabel("Slug").fill(slug);
    await editor.getByRole("button", { name: "Choose category thumbnail" }).click();
    await page.getByRole("dialog", { name: "Category thumbnail" }).getByRole("button", { name: "Music Videos cover", exact: true }).click();
    await editor.getByRole("button", { name: "Choose page background (optional)" }).click();
    const picker = page.getByRole("dialog", { name: "Page background (optional)" });
    await picker.getByRole("button", { name: "Music Videos backdrop", exact: true }).click();
    await expect(editor.getByText("Music Videos backdrop", { exact: true })).toBeVisible();
    await page.locator("form select").selectOption("published");
    await editor.getByRole("button", { name: "Save category" }).click();
    await expect(editor).toBeHidden();
    const saved = await account.client.from("categories").select("id,background_local_path").eq("slug", slug).single();
    expect(saved.error).toBeNull();
    expect(saved.data?.background_local_path).toBe("/portfolio-assets/MusicVideosBG.gif");

    const reduced = await browser.newContext({ reducedMotion: "reduce" });
    try {
      const publicPage = await reduced.newPage();
      const animationRequests: string[] = [];
      publicPage.on("request", request => { if (request.url().includes("MusicVideosBG.gif") && !request.url().includes("/media/preview")) animationRequests.push(request.url()); });
      await publicPage.goto("/works/" + slug);
      const background = publicPage.locator(".category-background");
      await expect(background.locator("img")).toHaveCount(1);
      await expect.poll(() => background.locator("img").evaluate((image: HTMLImageElement) => image.complete && image.naturalWidth > 0)).toBe(true);
      expect(animationRequests).toHaveLength(0);
      await publicPage.emulateMedia({ reducedMotion: "no-preference" });
      await expect(background.locator("img")).toHaveCount(2);
      await expect.poll(() => animationRequests.length).toBeGreaterThan(0);
      await publicPage.emulateMedia({ reducedMotion: "reduce" });
      await expect(background.locator("img")).toHaveCount(1);
    } finally { await reduced.close(); }

    await page.goto("/admin/categories?edit=" + saved.data!.id);
    const edit = page.getByRole("dialog", { name: "Edit category" });
    await expect(edit.getByText("Music Videos backdrop", { exact: true })).toBeVisible();
    const selection = edit.getByText("Page background (optional)", { exact: true }).locator("..");
    await selection.getByRole("button", { name: "Clear selection" }).last().click();
    await page.getByRole("dialog", { name: "Clear selected media?" }).getByRole("button", { name: "Confirm" }).click();
    await edit.getByRole("button", { name: "Save category" }).click();
    await expect(edit).toBeHidden();
    const cleared = await account.client.from("categories").select("background_local_path").eq("slug", slug).single();
    expect(cleared.data?.background_local_path).toBeNull();
    await page.goto("/works/" + slug);
    await expect(page.locator(".category-background")).toHaveCount(0);
  } finally {
    await account.client.from("categories").delete().eq("slug", slug);
    await account.dispose();
  }
});



test("uploaded category backgrounds are public only while published", async ({ page, request }) => {
  test.skip(!localAdminAvailable, "Requires the isolated local Supabase stack.");
  test.setTimeout(90_000);
  const account = await createTestAccount("active");
  const assetId = randomUUID();
  const slug = "background-upload-" + randomUUID();
  const original = await import("node:fs/promises").then(fs => fs.readFile("public/portfolio-assets/MusicVideosBG.gif"));
  const stillUrl = "/media/preview?asset=" + encodeURIComponent("upload:" + assetId);
  const animationUrl = "/media/gif/" + assetId;
  try {
    const upload = await account.client.storage.from("portfolio-animations").upload(assetId, original, { contentType: "image/gif" });
    expect(upload.error).toBeNull();
    const media = await account.client.from("media_assets").insert({
      id: assetId, bucket_id: "portfolio-animations", object_path: assetId,
      original_filename: "test.gif", mime_type: "image/gif", byte_size: original.length,
      lifecycle_state: "ready", created_by: account.id,
    });
    expect(media.error).toBeNull();
    const category = await account.client.from("categories").insert({
      name: "Background upload", slug, background_media_id: assetId,
      thumbnail_local_path: "/portfolio-assets/musicVideosThumbnail.jpg",
    });
    expect(category.error).toBeNull();
    expect((await request.get(stillUrl)).status()).toBe(404);
    expect((await request.get(animationUrl)).status()).toBe(404);
    const published = await account.client.from("categories").update({ publication_status: "published" }).eq("slug", slug);
    expect(published.error).toBeNull();
    const still = await request.get(stillUrl);
    expect(still.status()).toBe(200);
    expect(still.headers()["content-type"]).toBe("image/webp");
    expect((await request.get(animationUrl)).status()).toBe(200);
    await page.goto("/works/" + slug);
    await expect(page.locator(".category-background img").first()).toHaveAttribute("src", stillUrl);
    const draft = await account.client.from("categories").update({ publication_status: "draft" }).eq("slug", slug);
    expect(draft.error).toBeNull();
    expect((await request.get(stillUrl)).status()).toBe(404);
    expect((await request.get(animationUrl)).status()).toBe(404);
  } finally {
    await account.client.from("categories").delete().eq("slug", slug);
    await account.client.rpc("reserve_media_cleanup", { p_media_id: assetId });
    const removed = await account.client.storage.from("portfolio-animations").remove([assetId]);
    await account.client.rpc("finish_media_cleanup", { p_media_id: assetId, p_storage_deleted: !removed.error });
    await account.dispose();
  }
});
