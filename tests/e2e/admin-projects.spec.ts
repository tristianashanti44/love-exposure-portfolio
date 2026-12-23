import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";
import { parseYouTubeUrl } from "@/lib/portfolio/youtube";
import { createTestAccount, localAdminAvailable } from "./support/local-admin";

test.describe("YouTube URL parsing", () => {
  test("accepts the supported formats and rejects lookalikes", () => {
    const valid = [
      "https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=20",
      "https://youtu.be/dQw4w9WgXcQ?si=qa",
      "https://www.youtube.com/embed/dQw4w9WgXcQ",
      "https://www.youtube.com/shorts/dQw4w9WgXcQ",
    ];
    for (const value of valid) expect(parseYouTubeUrl(value)?.videoId).toBe("dQw4w9WgXcQ");
    for (const value of ["https://evil-youtube.com/watch?v=dQw4w9WgXcQ", "https://www.youtube.com/watch?v=short", "<iframe src=\"https://www.youtube.com/embed/dQw4w9WgXcQ\">", "https://example.com/watch?v=dQw4w9WgXcQ"]) expect(parseYouTubeUrl(value)).toBeNull();
  });
});

test("creates, previews, filters, and deletes a project inside its category", async ({ page }) => {
  test.skip(!localAdminAvailable, "Requires the loopback Supabase stack.");
  const account = await createTestAccount("active");
  const categoryId = randomUUID();
  const categoryName = "Project QA " + randomUUID();
  try {
    const seeded = await account.client.from("categories").insert({ id: categoryId, name: categoryName, slug: categoryName.toLowerCase().replace(/[^a-z0-9]+/g, "-"), publication_status: "published", thumbnail_local_path: "/portfolio-assets/musicVideosThumbnail.jpg" });
    expect(seeded.error).toBeNull();
    await page.goto("/admin/login");
    await page.getByLabel("Email").fill(account.email);
    await page.getByLabel("Password", { exact: true }).fill(account.password);
    await page.getByRole("button", { name: "Sign in", exact: true }).click();
    await expect(page).toHaveURL(/\/admin\/dashboard$/);
    await page.goto(`/admin/categories/${categoryId}/projects?create=1`);
    const editor = page.getByRole("dialog");
    await editor.getByLabel("Title", { exact: true }).fill("Project QA video");
    await editor.getByLabel("YouTube URL", { exact: true }).fill("https://youtu.be/dQw4w9WgXcQ?si=test");
    await editor.getByLabel("Status", { exact: true }).selectOption("published");
    await editor.getByRole("button", { name: "Save project" }).click();
    await expect(page.getByRole("heading", { name: "Project QA video" })).toBeVisible();
    await page.getByLabel("Search projects").fill("Project QA video");
    const preview = page.getByRole("button", { name: "Preview Project QA video" });
    await preview.click();
    const dialog = page.getByRole("dialog", { name: "Preview Project QA video" });
    await expect(dialog.getByRole("heading", { name: "Project QA video", level: 1 })).toBeVisible();
    await expect(dialog.getByRole("link", { name: "Watch on YouTube" })).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await expect(preview).toBeFocused();
    await page.getByRole("button", { name: "Delete Project QA video" }).click();
    await page.getByRole("dialog").getByRole("button", { name: "Delete project", exact: true }).click();
    await expect(page.getByRole("heading", { name: "No projects yet" })).toBeVisible();
  } finally {
    await account.client.from("categories").delete().eq("id", categoryId);
    await account.dispose();
  }
});
