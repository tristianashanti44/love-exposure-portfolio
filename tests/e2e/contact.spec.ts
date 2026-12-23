import { test, expect } from "@playwright/test";

test.describe("Contact page", () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => {
      window.sessionStorage.setItem("love-exposure:entered", "1");
    });
  });

  test("CON-01 — routes from navigation, renders layered brief, lace trim, lean FAQs, and responsive layout", async ({ page }) => {
    await page.setViewportSize({ width: 1200, height: 900 });
    await page.goto("/");

    const nav = page.getByRole("navigation", { name: "Main navigation" });
    await nav.getByRole("link", { name: "Contact" }).click();
    await expect(page).toHaveURL(/\/contact$/);

    await expect(nav.getByRole("link", { name: "Contact" })).toHaveAttribute("aria-current", "page");
    await expect(page.getByRole("heading", { level: 1, name: "Contact" })).toBeVisible();
    await expect(page.getByRole("heading", { level: 2, name: "Project inquiry" })).toBeVisible();
    await expect(page.locator("[data-lace-trim]")).toBeVisible();

    // First FAQ open by default; second opens on click.
    const firstFaq = page.locator("details", { hasText: "What to include" });
    const secondFaq = page.locator("details", { hasText: "Reply time" });
    await expect(firstFaq).toHaveAttribute("open", "");
    await expect(secondFaq).not.toHaveAttribute("open", "");
    await secondFaq.locator("summary").click();
    await expect(secondFaq).toHaveAttribute("open", "");

    // Desktop, tablet & mobile have zero horizontal overflow.
    for (const width of [1200, 768, 390]) {
      await page.setViewportSize({ width, height: 844 });
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
      expect(overflow).toBe(false);
    }
  });

  test("CON-02 — toggles hand-circled service options, updates concise placeholder, and clears cleanly", async ({ page }) => {
    await page.setViewportSize({ width: 1200, height: 900 });
    await page.goto("/contact");

    const messageBox = page.getByLabel("Message");
    const defaultPlaceholder = await messageBox.getAttribute("placeholder");
    expect(defaultPlaceholder).toContain("Project type, timeline");
    await expect(page.getByRole("button", { name: "clear" })).toHaveCount(0);

    const musicVideoOpt = page.getByRole("button", { name: "Music Video" });
    await expect(musicVideoOpt).toHaveAttribute("aria-pressed", "false");
    await musicVideoOpt.click();
    await expect(musicVideoOpt).toHaveAttribute("aria-pressed", "true");
    await expect(messageBox).toHaveAttribute("placeholder", /track link/i);

    // Clear button resets back to unselected state.
    await page.getByRole("button", { name: "clear" }).click();
    await expect(musicVideoOpt).toHaveAttribute("aria-pressed", "false");
    await expect(page.getByRole("button", { name: "clear" })).toHaveCount(0);
    await expect(messageBox).toHaveAttribute("placeholder", /Project type, timeline/i);

    // Clicking the same option twice also toggles it off.
    const filmOpt = page.getByRole("button", { name: "Film" });
    await filmOpt.click();
    await expect(filmOpt).toHaveAttribute("aria-pressed", "true");
    await expect(messageBox).toHaveAttribute("placeholder", /logline or cut stage/i);
    await filmOpt.click();
    await expect(filmOpt).toHaveAttribute("aria-pressed", "false");
  });

  test("CON-03 — validates inputs, sends EmailJS payload, stamps sent confirmation, and falls back on error", async ({ page }) => {
    await page.setViewportSize({ width: 1200, height: 900 });
    await page.goto("/contact");

    const capturedBodies: Array<{ template_params?: Record<string, unknown> }> = [];
    await page.route("https://api.emailjs.com/api/v1.0/email/send", async (route) => {
      capturedBodies.push(route.request().postDataJSON() as { template_params?: Record<string, unknown> });
      await route.fulfill({ status: 200, contentType: "text/plain", body: "OK" });
    });

    // Empty submit surfaces accessible inline errors and moves focus to first invalid field without calling EmailJS.
    await page.getByRole("button", { name: "Send note" }).click();
    await expect(page.getByText("Please enter your name (at least 2 characters).")).toBeVisible();
    const nameInput = page.getByLabel("Name");
    await expect(nameInput).toHaveAttribute("aria-invalid", "true");
    await expect(nameInput).toBeFocused();
    expect(capturedBodies).toHaveLength(0);

    // Fill valid inquiry and select a service.
    await page.getByRole("button", { name: "Brand / Ad" }).click();
    await nameInput.fill("Alex Rivera");
    await page.getByLabel("Email").fill("alex@studio.test");
    await page.getByLabel("Message").fill("Looking for an editor for our upcoming 45-second campaign spot next month.");
    await page.getByRole("button", { name: "Send note" }).click();

    await expect(page.getByRole("heading", { level: 2, name: /sent/i })).toBeVisible();
    await expect(page.getByText(/Thanks, Alex Rivera/)).toBeVisible();
    expect(capturedBodies).toHaveLength(1);
    expect(capturedBodies[0]?.template_params).toMatchObject({
      from_name: "Alex Rivera",
      from_email: "alex@studio.test",
      project_type: "Brand / Ad",
      message: "Looking for an editor for our upcoming 45-second campaign spot next month.",
    });

    // Reset form and verify EmailJS failure shows inline fallback cleanly.
    await page.getByRole("button", { name: /write another note/i }).click();
    await page.evaluate(() => window.sessionStorage.clear());
    await page.unroute("https://api.emailjs.com/api/v1.0/email/send");
    await page.route("https://api.emailjs.com/api/v1.0/email/send", async (route) => {
      await route.fulfill({ status: 500, contentType: "text/plain", body: "Failed" });
    });

    await page.getByLabel("Name").fill("Alex Rivera");
    await page.getByLabel("Email").fill("alex@studio.test");
    await page.getByLabel("Message").fill("Following up with our rough cut references and target delivery schedule.");
    await page.getByRole("button", { name: "Send note" }).click();

    const formAlert = page.getByRole("form", { name: "Project inquiry" }).getByRole("alert");
    await expect(formAlert).toContainText("Couldn't send right now.");
    await expect(formAlert.getByRole("link")).toHaveAttribute("href", /^mailto:/);
  });

  test("CON-04 — pauses custom heart cursor over text inputs so typing keeps native caret", async ({ page }) => {
    await page.setViewportSize({ width: 1200, height: 900 });
    await page.goto("/contact");

    const heart = page.locator("[data-heart-cursor]");
    await expect(heart).toBeAttached();
    await page.evaluate(
      () =>
        new Promise<void>((resolve, reject) => {
          const image = new Image();
          image.onload = () => resolve();
          image.onerror = reject;
          image.src = "/portfolio-assets/beating-heart-sprite.png";
        }),
    );

    // Moving over the crimson canvas activates the heart cursor.
    await page.mouse.move(260, 40);
    await expect(heart).toBeVisible();

    // Moving over a text input hides the custom heart cursor cleanly.
    const nameInput = page.getByLabel("Name");
    await expect(nameInput).toBeVisible();
    const box = await nameInput.boundingBox();
    expect(box).not.toBeNull();
    await page.mouse.move((box?.x ?? 0) + 20, (box?.y ?? 0) + 15);
    await expect(heart).toBeHidden();
  });
});
