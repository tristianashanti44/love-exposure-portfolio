import { portfolioAssets } from "../../lib/portfolio/local-assets";
import { expect, test } from "@playwright/test";
import { createTestAccount, localAdminAvailable } from "./support/local-admin";

const launchCategories = [
  ["Music Videos", "music-videos", "musicVideosThumbnail.jpg", "musicVideosHover.gif", "music-videos"],
  ["Films", "films", "FilmsThumbNail.jpg", "FilmsHover.gif", "films-1"],
  ["Side Projects / Camcorder", "side-projects", "SideProjectsThumbnail.jpg", "SideProjectsHover.gif", "side-projects"],
  ["Brands", "brands", "brandsThumbnail.png", "BrandsHover.gif", "brands"],
  ["Commissions", "commissions", "ComissionsThumbnail.jpg", "ComissionsHover.gif", "commissions"],
  ["Content Creators", "content-creators", "ContentCreatorsThumbnail.png", "ContentCreatorsHobver.gif", "content-creators"],
  ["Internship", "internship", "InternshipThumbnail.png", "", "internship"],
] as const;

test("enter the seven launch categories through the CMS", async ({ page, browser }) => {
  test.skip(!localAdminAvailable || process.env.LOVE_EXPOSURE_E2E_SEED !== "1", "Run explicitly against a fresh local database.");
  test.setTimeout(120_000);
  const account = await createTestAccount("active");
  const anonymous = await browser.newContext();
  try {
    const existing = await account.client.from("categories").select("slug", { head: true, count: "exact" });
    expect(existing.error).toBeNull();
    expect(existing.count).toBe(0);
    await page.goto("/admin/categories/new");
    await page.getByLabel("Email").fill(account.email);
    await page.getByLabel("Password", { exact: true }).fill(account.password);
    await page.getByRole("button", { name: "Sign in", exact: true }).click();
    await expect(page).toHaveURL(/\/admin\/dashboard$/, { timeout: 20_000 });
    await page.getByRole("link", { name: "Add Category", exact: true }).click();
    await expect(page.getByRole("heading", { name: "Add category" })).toBeVisible({ timeout: 20_000 });
    for (const [name, slug, cover, rollover, destination] of launchCategories) {
      await page.goto("/admin/categories/new");
      await page.getByLabel("Name", { exact: true }).fill(name);
      const editor = page.getByRole("dialog");
      await editor.getByLabel("Slug", { exact: true }).fill(slug);
      for (const [label, file] of [["Category thumbnail", cover], ["Hover media (optional)", rollover]]) {
        if (!file) continue;
        const asset = portfolioAssets.find(item => item.path === "/portfolio-assets/" + file)!;
        await editor.getByRole("button", { name: "Choose " + label.toLowerCase(), exact: true }).click();
        await page.getByRole("dialog", { name: label, exact: true }).getByRole("button", { name: asset.name, exact: true }).click();
      }
      await editor.getByRole("combobox", { name: "Status", exact: true }).selectOption("published");
      await editor.getByRole("button", { name: "Save category" }).click();
      await expect(page).toHaveURL(/\/admin\/categories\?edit=/);
      const updated = await account.client.from("categories").update({ project_url: "https://ashantilovexposure.myportfolio.com/" + destination }).eq("slug", slug);
      expect(updated.error).toBeNull();
    }
    const publicPage = await anonymous.newPage();
    await publicPage.goto("/");
    await expect(publicPage.locator("#works .work-card")).toHaveText(launchCategories.map(([name]) => name));
    for (const [, slug, , , destination] of launchCategories) {
      expect((await publicPage.goto("/works/" + slug))?.status()).toBe(200);
      await expect(publicPage.getByRole("link", { name: "View Projects" })).toHaveAttribute("href", "https://ashantilovexposure.myportfolio.com/" + destination);
    }
  } finally {
    await anonymous.close();
    await account.dispose();
  }
});
