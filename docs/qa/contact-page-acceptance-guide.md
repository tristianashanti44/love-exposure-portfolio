# Contact Page — Acceptance Guide

## Before testing

- Ensure your 3 EmailJS keys are set in `.env.local` (`NEXT_PUBLIC_EMAILJS_SERVICE_ID`, `NEXT_PUBLIC_EMAILJS_TEMPLATE_ID`, `NEXT_PUBLIC_EMAILJS_PUBLIC_KEY`) and start the app (`pnpm dev` or `pnpm start`).
- Ensure your published About profile in Supabase has your contact email set (displayed automatically on the torn cream email slip on `/contact`).
- Test on desktop (`1200×900`), tablet (`768×844`), and mobile (`390×844`).

---

## Scenarios

### CON-01 — Navigation, layered paper brief, stitched lace trim, lean FAQs, and responsive layout
1. Open `/` on desktop (`1200×900`) and click **Contact** in the floating editorial rail.
2. Confirm the URL changes to `/contact`, **Contact** highlights with `aria-current="page"`, and the `Contact` heading and `Project inquiry` brief appear.
3. Confirm the right-hand inquiry sheet renders as a deckled cream cotton sheet over a peeking kraft backing slip with floral scalloped lace stitched along the right outer edge, and the left-side torn email slip includes a matching lace peek.
4. Verify the first FAQ (*What to include*) is open by default, then click *Reply time* to expand it.
5. Resize across `1200px`, `768px`, and `390px` and confirm zero horizontal scrolling.

**Expected:** `/contact` renders cleanly on the `#BE1C24` crumpled red canvas with bone-cream fountain-pen notes absorbed into the creases, warm cotton stationery (`#F5EFE3`) over kraft backing (`#D8C6A8`), real transparent floral lace trim (`/portfolio-assets/lace-ribbon.webp`), accessible `<details>` FAQ toggles, and zero horizontal overflow at all widths.

**Result:** Pass *(verified by Playwright `tests/e2e/contact.spec.ts` `CON-01`, `tests/e2e/public-visual.spec.ts`, and visual inspection at `1200×900` and `390×844`)*

### CON-02 — Optional hand-circled "What are we making?" service selection
1. Open `/contact` and confirm no service option is pre-selected, `clear` is hidden, and the Message placeholder reads `Project type, timeline, refs, rough budget.`
2. Click **Music Video** and verify a hand-drawn crimson ink loop circles it (`aria-pressed="true"`), `clear` appears, and the Message placeholder updates to the Music Video prompt.
3. Click **clear** to reset back to unselected state.
4. Click **Film**, confirm the placeholder updates to the Film prompt, then click **Film** again to toggle it off.

**Expected:** Service selection is optional, uses hand-drawn crimson SVG loops with accessible `aria-pressed` state, clears cleanly via `clear` or re-clicking the active option, and updates the Message placeholder dynamically.

**Result:** Pass *(verified by Playwright `tests/e2e/contact.spec.ts` `CON-02`)*

### CON-03 — Validation, focus management, EmailJS delivery, ink stamp confirmation, and error fallback
1. Click **Send note** on an empty form and verify inline validation errors appear (`aria-invalid="true"`), keyboard focus moves to the first invalid field (**Name**), and EmailJS is not called.
2. Select **Brand / Ad**, fill valid Name, Email, and Message, and click **Send note**.
3. Verify the inline **sent ✓** stamp confirmation replaces the form, then click **write another note →** to reset.
4. Simulate a failed EmailJS request and confirm an inline `role="alert"` banner appears with a clickable direct `mailto:` fallback link.

**Expected:** Invalid submissions route focus to the first invalid field with clear inline errors; valid submissions send `{ from_name, from_email, project_type, message }` to EmailJS and transition to the `sent ✓` confirmation; failed sends surface the direct email fallback without losing entered text.

**Result:** Pass *(verified by Playwright `tests/e2e/contact.spec.ts` `CON-03` with mocked EmailJS transport; live inbox delivery remains a manual check)*

### CON-04 — Heart cursor ergonomics over ruled form fields
1. On desktop `/contact`, move the mouse over the crimson canvas, then move into the **Name** input.
2. Verify the beating-heart cursor appears over the canvas and pauses cleanly over text inputs so the native text caret remains visible.

**Expected:** Custom heart cursor works over public links/buttons while pausing over `input`, `textarea`, and `select` elements, and respects `prefers-reduced-motion: reduce`.

**Result:** Pass *(verified by Playwright `tests/e2e/contact.spec.ts` `CON-04` and `tests/e2e/heart-cursor.spec.ts`)*

---

## Automated verification summary

- `node ./node_modules/eslint/bin/eslint.js app/layout.tsx lib/portfolio/contact.ts components/public/contact-view.tsx tests/e2e/contact.spec.ts` — Pass (`0` errors, `0` warnings)
- `pnpm build` (includes TypeScript verification) — Pass (clean production build, `◐ /contact` Partial Prerender)
- `pnpm exec playwright test tests/e2e/contact.spec.ts tests/e2e/heart-cursor.spec.ts` — Pass (`6/6`)
- `pnpm exec playwright test tests/e2e/public-visual.spec.ts -g "editorial floating sidebar|mobile menu|shallow mobile"` — Pass (`3/3`)
- Live headless Chromium render inspection (`1200×900` & `390×844`) — Pass (`0` console/page errors, `scrollWidth === innerWidth`, `Homemade Apple` + `La Belle Aurore` + `Newsreader` loaded cleanly)

## Remaining manual checks

- Send one live test inquiry from `/contact` against your configured `.env.local` EmailJS keys to confirm real inbox delivery and `Reply-To`.
- Click **copy** beside the torn email slip on `/contact` and paste into a scratchpad to verify clipboard copy in your browser/device.
- Review the handwritten ink readability, lace trim transparency, and touch ergonomics on your physical phone.
