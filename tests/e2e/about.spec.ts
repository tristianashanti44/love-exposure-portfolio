import { expect, test } from "@playwright/test";
import { createTestAccount, localAdminAvailable, localAdminClient } from "./support/local-admin";

test("ABOUT-01 previews, saves and publishes the About profile", async ({ page, browser }) => {
  test.skip(!localAdminAvailable, "Requires a dedicated loopback Supabase test stack.");
  const service = localAdminClient();
  const snapshot = await service.from("about_content").select("*");
  if (snapshot.error) throw snapshot.error;
  const account = await createTestAccount("active");
  const visitor = await browser.newPage();
  try {
    await page.goto("/admin/about");
    await expect(page).toHaveURL(/\/admin\/login$/);
    await page.getByLabel(/email/i).fill(account.email);
    await page.getByLabel("Password", { exact: true }).fill(account.password);
    await page.getByRole("button", { name: "Sign in", exact: true }).click();
    await expect(page).toHaveURL(/\/admin\/dashboard$/);
    await page.getByRole("navigation", { name: "Administration" }).getByRole("link", { name: "About" }).click();
    await page.getByLabel("Display name").fill("About QA Profile");
    await page.getByLabel("Short bio").fill("A draft biography for testing.");
    await page.getByRole("button", { name: "Choose portrait image" }).click();
    await page.getByRole("dialog").getByRole("button", { name: "Masthead", exact: true }).click();
    await page.getByLabel("Portrait alt text").fill("About QA portrait");
    await page.getByRole("button", { name: "Add social link" }).click();
    await page.getByRole("group", { name: "Link 1" }).getByLabel("Label").fill("First link");
    await page.getByRole("group", { name: "Link 1" }).getByLabel("URL").fill("https://example.com/first");
    await page.getByRole("button", { name: "Add social link" }).click();
    const second = page.getByRole("group", { name: "Link 2" });
    await second.getByLabel("Label").fill("Second link");
    await second.getByLabel("URL").fill("https://example.com/second");
    await second.getByRole("button", { name: "Move up" }).click();
    await page.getByRole("button", { name: "Mobile preview" }).click();
    await expect(page.getByRole("region", { name: "mobile preview" }).getByRole("heading", { name: "About QA Profile" })).toBeVisible();
    await page.getByRole("button", { name: "Desktop preview" }).click();
    await expect(page.getByRole("region", { name: "desktop preview" })).toBeVisible();
    await page.getByRole("button", { name: "Save draft" }).click();
    await expect(page.locator("form").getByText("Draft saved.", { exact: true })).toBeVisible();
    const toaster = page.locator("[data-sonner-toaster]");
    await expect(toaster).toHaveAttribute("data-y-position", "top");
    await expect(toaster).toHaveAttribute("data-x-position", "right");
    const draftToast = page.locator("[data-sonner-toast]").filter({ hasText: "Draft saved." }).first();
    await expect(draftToast).toBeVisible();
    await expect.poll(async () => (await draftToast.boundingBox())?.y ?? 0).toBeGreaterThanOrEqual(72);
    const toastBox = await draftToast.boundingBox();
    expect(toastBox).not.toBeNull();
    expect(toastBox!.x).toBeGreaterThan(page.viewportSize()!.width / 2);
    await page.reload();
    await expect(page.getByLabel("Display name")).toHaveValue("About QA Profile");
    await visitor.goto(new URL("/about", page.url()).href);
    await expect(visitor.getByRole("heading", { name: "About", exact: true })).toBeVisible();
    await expect(visitor.getByText("A draft biography for testing.")).toHaveCount(0);
    await page.getByRole("button", { name: "Publish", exact: true }).click();
    await expect(page.locator("form").getByText("About page published.", { exact: true })).toBeVisible();
    await expect(page.locator("[data-sonner-toast]").filter({ hasText: "About page published." }).first()).toBeVisible();
    await visitor.reload();
    await expect(visitor.getByRole("heading", { name: "About QA Profile" })).toBeVisible();
    const socials = visitor.getByRole("list", { name: "Social links" });
    await expect(socials.getByRole("link")).toHaveText(["Second link", "First link"]);
    await expect(socials.getByRole("link").first()).toHaveAttribute("target", "_blank");
    const portrait = visitor.getByRole("img", { name: "About QA portrait" });
    await expect(portrait).toBeVisible();
    await expect.poll(() => portrait.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
    await visitor.setViewportSize({ width: 390, height: 844 });
    const image = await visitor.getByRole("img", { name: "About QA portrait" }).boundingBox();
    const name = await visitor.getByRole("heading", { name: "About QA Profile" }).boundingBox();
    expect(image!.y + image!.height).toBeLessThan(name!.y);
  } finally {
    await visitor.close();
    try {
      if (!snapshot.data.some((row) => row.stage === "draft")) {
        const { error } = await service.from("about_content").delete().eq("stage", "draft");
        if (error) throw error;
      }
      const { error } = await service.from("about_content").upsert(snapshot.data);
      if (error) throw error;
    } finally {
      await account.dispose();
    }
  }
});
