import { test, expect } from "@playwright/test";

test.describe("Contact page", () => {
  test("CON-01 — routes from navigation, highlights active link, renders FAQ and responsive layout", async ({ page }) => {
    await page.setViewportSize({ width: 1200, height: 900 });
    await page.goto("/");

    const nav = page.getByRole("navigation", { name: "Main navigation" });
    await nav.getByRole("link", { name: "Contact" }).click();
    await expect(page).toHaveURL(/\/contact$/);

    await expect(nav.getByRole("link", { name: "Contact" })).toHaveAttribute("aria-current", "page");
    await expect(page.getByRole("heading", { level: 1, name: "Contact" })).toBeVisible();
    await expect(page.getByRole("heading", { level: 2, name: "Project inquiry" })).toBeVisible();

    // Email pill retains high-contrast crimson text against its white surface (never washed out by .public-shell a).
    const emailPill = page.locator('a[href^="mailto:"]').first();
    if (await emailPill.count()) {
      await expect(emailPill).toHaveCSS("color", "rgb(138, 21, 26)");
      await expect(emailPill).toHaveCSS("background-color", "rgb(255, 255, 255)");
    }

    // First FAQ open by default; second opens on click.
    const firstFaq = page.locator("details", { hasText: "What should I include in my message?" });
    const secondFaq = page.locator("details", { hasText: "How soon will you reply?" });
    await expect(firstFaq).toHaveAttribute("open", "");
    await expect(secondFaq).not.toHaveAttribute("open", "");
    await secondFaq.locator("summary").click();
    await expect(secondFaq).toHaveAttribute("open", "");

    // Desktop & mobile have zero horizontal overflow, and mobile header never overlaps page content.
    for (const width of [1200, 390]) {
      await page.setViewportSize({ width, height: 844 });
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
      expect(overflow).toBe(false);
    }
    const headerBox = await page.locator(".mobile-header").boundingBox();
    const headingBox = await page.getByRole("heading", { level: 1, name: "Contact" }).boundingBox();
    expect(headerBox).not.toBeNull();
    expect(headingBox).not.toBeNull();
    expect(headingBox!.y).toBeGreaterThanOrEqual(headerBox!.y + headerBox!.height - 1);

    // Check /about and /admin/login mobile layout (no overlap, no horizontal overflow, >=16px inputs).
    await page.goto("/about");
    const aboutHeadingEl = page.getByRole("heading", { level: 1, name: "About" });
    await expect(aboutHeadingEl).toBeVisible();
    const aboutHeader = await page.locator(".mobile-header").boundingBox();
    const aboutHeading = await aboutHeadingEl.boundingBox();
    expect(aboutHeader).not.toBeNull();
    expect(aboutHeading).not.toBeNull();
    expect(aboutHeading!.y).toBeGreaterThanOrEqual(aboutHeader!.y + aboutHeader!.height - 1);
    expect(await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)).toBe(false);

    await page.goto("/admin/login");
    expect(await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)).toBe(false);
    const loginEmailFontSize = await page.getByLabel(/email/i).evaluate((el) => parseFloat(getComputedStyle(el).fontSize));
    expect(loginEmailFontSize).toBeGreaterThanOrEqual(16);
  });

  test("CON-02 — toggles optional service pills, updates placeholder, and clears cleanly", async ({ page }) => {
    await page.setViewportSize({ width: 1200, height: 900 });
    await page.goto("/contact");

    const messageBox = page.getByLabel("Message");
    const defaultPlaceholder = await messageBox.getAttribute("placeholder");
    expect(defaultPlaceholder).toContain("editing or production");

    const musicVideoChip = page.getByRole("button", { name: "Music Video" });
    await expect(musicVideoChip).toHaveAttribute("aria-pressed", "false");
    await musicVideoChip.click();
    await expect(musicVideoChip).toHaveAttribute("aria-pressed", "true");
    await expect(messageBox).toHaveAttribute("placeholder", /track link/i);

    // Clear button resets back to optional general inquiry.
    await page.getByRole("button", { name: "Clear" }).click();
    await expect(musicVideoChip).toHaveAttribute("aria-pressed", "false");
    await expect(messageBox).toHaveAttribute("placeholder", /editing or production/i);

    // Clicking the same chip twice also toggles it off.
    const filmChip = page.getByRole("button", { name: "Film" });
    await filmChip.click();
    await expect(filmChip).toHaveAttribute("aria-pressed", "true");
    await expect(messageBox).toHaveAttribute("placeholder", /logline or cut stage/i);
    await filmChip.click();
    await expect(filmChip).toHaveAttribute("aria-pressed", "false");
    await expect(messageBox).toHaveAttribute("placeholder", /editing or production/i);
  });

  test("CON-03 — validates inputs, sends EmailJS payload, confirms, and falls back on error", async ({ page }) => {
    await page.setViewportSize({ width: 1200, height: 900 });
    await page.goto("/contact");

    const capturedBodies: Array<{ template_params?: Record<string, unknown> }> = [];
    await page.route("https://api.emailjs.com/api/v1.0/email/send", async (route) => {
      capturedBodies.push(route.request().postDataJSON() as { template_params?: Record<string, unknown> });
      await route.fulfill({ status: 200, contentType: "text/plain", body: "OK" });
    });

    // Empty submit surfaces accessible inline errors without calling EmailJS.
    await page.getByRole("button", { name: "Send message" }).click();
    await expect(page.getByText("Please enter your name (at least 2 characters).")).toBeVisible();
    await expect(page.getByLabel("Name")).toHaveAttribute("aria-invalid", "true");
    expect(capturedBodies).toHaveLength(0);

    // Fill valid inquiry and select a service.
    await page.getByRole("button", { name: "Brand / Ad" }).click();
    await page.getByLabel("Name").fill("Alex Rivera");
    await page.getByLabel("Email").fill("alex@studio.test");
    await page.getByLabel("Message").fill("Looking for an editor for our upcoming 45-second campaign spot next month.");
    await page.getByRole("button", { name: "Send message" }).click();

    await expect(page.getByRole("heading", { level: 2, name: "Message sent." })).toBeVisible();
    await expect(page.getByText(/Thanks, Alex Rivera/)).toBeVisible();
    expect(capturedBodies).toHaveLength(1);
    expect(capturedBodies[0]?.template_params).toMatchObject({
      from_name: "Alex Rivera",
      from_email: "alex@studio.test",
      project_type: "Brand / Ad",
      message: "Looking for an editor for our upcoming 45-second campaign spot next month.",
    });

    // Reset form and verify EmailJS failure shows inline fallback cleanly.
    await page.getByRole("button", { name: "Send another message" }).click();
    await page.evaluate(() => window.sessionStorage.clear());
    await page.unroute("https://api.emailjs.com/api/v1.0/email/send");
    await page.route("https://api.emailjs.com/api/v1.0/email/send", async (route) => {
      await route.fulfill({ status: 500, contentType: "text/plain", body: "Failed" });
    });

    await page.getByLabel("Name").fill("Alex Rivera");
    await page.getByLabel("Email").fill("alex@studio.test");
    await page.getByLabel("Message").fill("Following up with our rough cut references and target delivery schedule.");
    await page.getByRole("button", { name: "Send message" }).click();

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
