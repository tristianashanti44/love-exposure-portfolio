import { expect, test } from "@playwright/test";
import { createTestAccount, localAdminAvailable } from "./support/local-admin";

test("arranges categories beyond the visible row and saves their public order", async ({ page }) => {
  test.skip(!localAdminAvailable, "Requires the isolated local Supabase stack.");
  const account = await createTestAccount("active");
  const names = ["Order first", "Order second", "Order third", "Order fourth", "Order fifth", "Order sixth"];
  const slugs = names.map((_, index) => `order-${index}-${account.id}`);
  const publishedNames = /^Order (first|sixth)$/;
  try {
    const { error } = await account.client.from("categories").insert(names.map((name, index) => ({
      name,
      slug: slugs[index],
      publication_status: publishedNames.test(name) ? "published" : "draft",
      thumbnail_local_path: "/portfolio-assets/musicVideosThumbnail.jpg",
    })));
    expect(error).toBeNull();
    const publicCards = page.locator(".works-grid .work-card").filter({ hasText: publishedNames });
    await page.goto("/");
    await expect(publicCards).toHaveText(["Order first", "Order sixth"]);

    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/admin/login");
    await page.getByLabel("Email").fill(account.email);
    await page.getByLabel("Password", { exact: true }).fill(account.password);
    await page.getByRole("button", { name: "Sign in", exact: true }).click();
    await expect(page).toHaveURL(/\/admin\/dashboard$/);
    await page.goto("/admin/categories");
    const arrange = page.getByRole("button", { name: "Arrange order" });
    await arrange.click();
    const dialog = page.getByRole("dialog", { name: "Arrange categories" });
    expect(await dialog.evaluate(element => element.getBoundingClientRect().right)).toBeLessThanOrEqual(390);
    await dialog.getByRole("button", { name: "Move Order second earlier" }).press("Enter");
    const items = dialog.getByRole("listitem");
    expect((await items.allTextContents()).join()).toMatch(/Order second.*Order first/);
    await dialog.getByRole("button", { name: "Cancel" }).click();
    await arrange.click();
    expect((await items.allTextContents()).join()).toMatch(/Order first.*Order second/);

    const firstHandle = dialog.getByRole("button", { name: "Drag Order first" });
    const firstBox = (await firstHandle.boundingBox())!;
    const secondBox = (await items.filter({ hasText: "Order second" }).boundingBox())!;
    const touch = await page.context().newCDPSession(page);
    const from = { x: firstBox.x + firstBox.width / 2, y: firstBox.y + firstBox.height / 2 };
    const to = { x: secondBox.x + 20, y: from.y };
    await touch.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [from] });
    await touch.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [to] });
    await touch.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
    expect((await items.allTextContents()).join()).toMatch(/Order second.*Order first/);
    await touch.detach();
    await dialog.getByRole("button", { name: "Cancel" }).click();
    await arrange.click();

    await page.setViewportSize({ width: 1100, height: 850 });
    const list = dialog.getByRole("list");
    const listBox = (await list.boundingBox())!;
    const handle = await firstHandle.boundingBox();
    await firstHandle.hover();
    await page.mouse.down();
    await page.mouse.move(listBox.x + listBox.width - 20, handle!.y + handle!.height / 2, { steps: 8 });
    await expect.poll(() => list.evaluate(element => (
      Math.ceil(element.scrollLeft) + element.clientWidth >= element.scrollWidth
    ))).toBe(true);
    await page.mouse.up();
    await expect(items.last()).toContainText("Order first");
    await dialog.getByRole("button", { name: "Save order" }).click();
    await expect(dialog).toBeHidden();
    const cardTitles = page.getByRole("heading", { level: 2 }).filter({ hasText: /^Order / });
    const savedOrder = [...names.slice(1), names[0]];
    await expect(cardTitles).toHaveText(savedOrder);
    await page.reload();
    await expect(cardTitles).toHaveText(savedOrder);
    await page.goto("/");
    await expect(publicCards).toHaveText(["Order sixth", "Order first"]);
  } finally {
    await account.client.from("categories").delete().in("slug", slugs);
    await account.dispose();
  }
});
