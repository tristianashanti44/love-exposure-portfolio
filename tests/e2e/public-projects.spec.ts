import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";
import { createTestAccount, localAdminAvailable } from "./support/local-admin";

test("CAT-01 shows published projects inline in order and preserves direct links and fallback", async ({ page }) => {
  test.skip(!localAdminAvailable, "Requires the loopback Supabase stack.");
  const account = await createTestAccount("active");
  const categoryId = randomUUID();
  const fallbackId = randomUUID();
  const slug = "public-projects-" + randomUUID();
  const fallbackSlug = "legacy-fallback-" + randomUUID();
  const projectA = randomUUID();
  const projectB = randomUUID();
  const draft = randomUUID();
  try {
    const categories = await account.client.from("categories").insert([
      { id: categoryId, name: "Public projects QA", slug, publication_status: "published", thumbnail_local_path: "/portfolio-assets/musicVideosThumbnail.jpg" },
      { id: fallbackId, name: "Legacy fallback QA", slug: fallbackSlug, project_url: "https://example.com/legacy", publication_status: "published", thumbnail_local_path: "/portfolio-assets/FilmsThumbNail.jpg" },
    ]);
    expect(categories.error).toBeNull();
    const projects = await account.client.from("projects").insert([
      { id: projectA, category_id: categoryId, title: "Second", youtube_url: "https://www.youtube.com/watch?v=BaW_jenozKc", youtube_video_id: "BaW_jenozKc", display_order: 2, publication_status: "published" },
      { id: projectB, category_id: categoryId, title: "First", youtube_url: "https://www.youtube.com/watch?v=dQw4w9WgXcQ", youtube_video_id: "dQw4w9WgXcQ", display_order: 1, publication_status: "published" },
      { id: draft, category_id: categoryId, title: "Hidden", youtube_url: "https://www.youtube.com/watch?v=9bZkp7q19f0", youtube_video_id: "9bZkp7q19f0", display_order: 3, publication_status: "draft" },
    ]);
    expect(projects.error).toBeNull();
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(`/works/${slug}`);
    await expect(page).toHaveURL(new RegExp(`/works/${slug}$`));
    const category = page.getByRole("main");
    await expect(category.getByRole("heading", { level: 1, name: "Public projects QA" })).toHaveCSS("text-align", "center");
    const articles = category.getByRole("article");
    await expect(articles.getByRole("heading", { level: 2 })).toHaveText(["First", "Second"]);
    const projectNav = category.getByRole("navigation", { name: "Projects in this category" });
    await expect(projectNav.getByRole("link", { name: "First" })).toHaveAttribute("href", `#project-${projectB}`);
    await expect(projectNav.getByRole("link", { name: "Second" })).toHaveAttribute("href", `#project-${projectA}`);
    const categoryNav = category.getByRole("navigation", { name: "Browse categories" });
    await expect(categoryNav.getByRole("link", { name: /Legacy fallback QA/i }).first()).toBeVisible();
    await expect(page.getByText("Hidden")).toHaveCount(0);
    await expect(articles.nth(1)).toHaveCSS("border-top-width", "1px");
    const copy = articles.first().locator(".project-copy");
    const video = articles.first().locator(".project-video");
    expect((await copy.boundingBox())!.x).toBeLessThan((await video.boundingBox())!.x);
    const youtube = video.getByRole("link", { name: "Watch on YouTube" });
    await expect(youtube).toHaveAttribute("href", "https://www.youtube.com/watch?v=dQw4w9WgXcQ");
    const [popup] = await Promise.all([page.waitForEvent("popup"), youtube.click()]);
    await popup.close();
    await expect(page).toHaveURL(new RegExp(`/works/${slug}$`));
    await page.setViewportSize({ width: 390, height: 844 });
    expect((await video.boundingBox())!.y).toBeLessThan((await copy.boundingBox())!.y);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
    await page.goto(`/works/${slug}/projects/${projectB}`);
    await expect(page.getByRole("heading", { name: "First" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Watch on YouTube" })).toHaveAttribute("target", "_blank");
    await page.getByRole("link", { name: /Next: Second/i }).click();
    await expect(page).toHaveURL(new RegExp(`/works/${slug}/projects/${projectA}$`));
    await expect(page.getByRole("heading", { name: "Second" })).toBeVisible();
    await page.goto(`/works/${slug}/projects/${draft}`);
    await expect(page.getByRole("heading", { name: "Page not found" })).toBeVisible();
    await page.goto(`/works/${fallbackSlug}`);
    await expect(page.getByRole("link", { name: "View Projects" })).toHaveAttribute("href", "https://example.com/legacy");
  } finally {
    await account.client.from("categories").delete().in("id", [categoryId, fallbackId]);
    await account.dispose();
  }
});
