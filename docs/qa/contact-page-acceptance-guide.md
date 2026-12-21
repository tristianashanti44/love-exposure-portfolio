# Contact Page — Acceptance Guide

## Before testing

- Add your 3 EmailJS keys to `.env.local` (`NEXT_PUBLIC_EMAILJS_SERVICE_ID`, `NEXT_PUBLIC_EMAILJS_TEMPLATE_ID`, `NEXT_PUBLIC_EMAILJS_PUBLIC_KEY`) and restart `pnpm dev` (`http://localhost:3000`).
- Ensure your published About profile in Supabase has your contact email set (used automatically on `/contact`).
- Test on desktop (`1200×900`) and mobile (`390×844`).

---

## Scenarios

### CON-01 — Navigation, active state, FAQ, and responsive layout
1. Open `/` on desktop (`1200×900`) and click **Contact** in the floating editorial rail.
2. Confirm the URL changes to `/contact` and **Contact** highlights in italic white.
3. Verify the first FAQ item (*What should I include in my message?*) is open by default, then click the second FAQ item to expand it.
4. Resize to `390×844` and verify the layout stacks into a single column with no horizontal scrolling.

**Expected:** `/contact` loads cleanly on the crimson canvas with the Archival Paper Card (`#FAF6F1`), active `aria-current="page"` navigation state, accessible `<details>` FAQ toggles, and zero horizontal overflow on desktop and mobile.

**Result:** Pass *(verified by Playwright `tests/e2e/contact.spec.ts` `CON-01` and `tests/e2e/public-visual.spec.ts`)*

### CON-02 — Optional "What are we making?" service selection UX
1. Open `/contact` and verify no service pill is pre-selected (`Optional`, `Tagged as General inquiry`).
2. Click **Music Video** and inspect the pill state, `Clear` button, footer tag, and Message placeholder.
3. Click **Clear** to reset back to optional general inquiry.
4. Click **Content Creator**, confirm the Message placeholder updates, then click **Content Creator** again to toggle it off.

**Expected:** Service selection is completely optional, shows a crisp crimson fill with a checkmark when selected, can be cleared either via **Clear** or by clicking the active pill again, and updates the Message prompt dynamically.

**Result:** Pass *(verified by Playwright `tests/e2e/contact.spec.ts` `CON-02`)*

### CON-03 — Validation, EmailJS payload delivery, confirmation, and error fallback
1. Click **Send message** on an empty form and verify inline validation errors appear with `aria-invalid="true"`.
2. Select **Brand / Ad**, fill valid Name, Email, and Message, and click **Send message**.
3. Verify the inline **Message sent.** confirmation replaces the form, then click **Send another message** to reset.
4. Simulate a failed EmailJS request and confirm an inline alert appears with a clickable direct `mailto:` fallback link.

**Expected:** Invalid inputs block submission with clear inline feedback; valid submissions send `{ from_name, from_email, project_type, message }` to EmailJS and show confirmation; failed sends surface the direct email fallback without losing the user's message.

**Result:** Pass *(verified by Playwright `tests/e2e/contact.spec.ts` `CON-03` with mocked EmailJS transport; live inbox delivery remains a manual check once your EmailJS template & `.env.local` keys are added)*

### CON-04 — Heart cursor ergonomics over form fields
1. On desktop `/contact`, move the mouse over the crimson canvas, then move into the **Name** input.
2. Verify the beating-heart cursor appears over the canvas and pauses cleanly over text inputs so the native text caret stays visible.

**Expected:** Custom heart cursor works across public links/buttons while pausing over `input`, `textarea`, and `select` elements, and respects `prefers-reduced-motion: reduce`.

**Result:** Pass *(verified by Playwright `tests/e2e/contact.spec.ts` `CON-04` and `tests/e2e/heart-cursor.spec.ts`)*

---

## Automated verification summary

- `pnpm exec tsc --noEmit` — Pass (`0` errors)
- `pnpm lint` — Pass (`0` errors)
- `pnpm build` — Pass (clean production build, `◐ /contact` Partial Prerender)
- `pnpm exec playwright test tests/e2e/contact.spec.ts tests/e2e/heart-cursor.spec.ts` — Pass (`6/6`)
- `pnpm exec playwright test tests/e2e/public-visual.spec.ts -g "editorial floating sidebar|mobile menu|shallow mobile"` — Pass (`3/3`)

## Remaining manual checks

- Paste `docs/emailjs-template.html` into your EmailJS template, add your 3 `NEXT_PUBLIC_EMAILJS_*` keys to `.env.local`, restart `pnpm dev`, and send one live test inquiry from `/contact` to confirm it arrives in your Gmail with the Love Exposure styling and working `Reply-To`.
- Click **Copy** beside your email address on `/contact` and paste into a scratchpad to verify clipboard copy on your browser/device.
- Confirm the Archival Paper Card contrast, spacing, and mobile feel on your phone.
