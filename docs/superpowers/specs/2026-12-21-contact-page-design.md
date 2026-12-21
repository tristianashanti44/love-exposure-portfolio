# Contact page design (Archival Paper Card + EmailJS)

## Intent

Replace the external Adobe Portfolio `Contact` navigation link with a native `/contact` page inside Love Exposure. Visitors—artists, brands, directors, and content creators looking to hire Ashanti (Tristian Banguilan) for video editing or production—can send an inquiry directly to Ashanti's inbox via EmailJS (free tier, no custom domain required), copy the direct email in one click, or scan a concise 3-item FAQ that tells them exactly what to include in their brief.

## Goals, non-goals, and anti-goals

- **Goals:**
  - Wire `/contact` into the existing public shell (`Works`, `About`, *`Contact`*) with active italic styling on the borderless `Newsreader` floating rail and mobile menu.
  - Pair Love Exposure's crimson paper-textured canvas (`#BE1C24`) with a tactile warm off-white **Archival Paper Card** (`#FAF6F1`, `20px` radius) for effortless form readability and high visual contrast.
  - Adapt all copy, service options, and FAQ guidance directly to Ashanti's actual portfolio work (**Video Editing & Production** across *Music Videos, Films, Brands, Content Creators,* and *Commissions*) while keeping the page minimal and direct.
  - Deliver a smooth, optional **"What are we making?"** service selector with zero forced defaults, clear toggle-on/toggle-off states, and contextual message placeholders that guide the brief without clutter.
  - Pull the published contact email automatically from Supabase `about_content` so contact details stay single-source-of-truth in the existing Admin CMS.
  - Integrate `@emailjs/browser` cleanly with `react-hook-form` + `zod` validation, free-tier spam/quota protection (honeypot + submit cooldown), and clear loading, success, and fallback error states.
- **Non-goals:**
  - Adding database tables, Supabase migrations, or a new Admin CMS editor for Contact FAQs (keep FAQ copy lightweight in code; reuse `about_content.profile.email`).
  - Adding file uploads, multi-step wizards, calendar booking embeds, or CAPTCHAs.
  - Changing the homepage, `/about`, category pages, or admin dashboard.
- **Anti-goals:**
  - Generic SaaS copy, cluttered marketing badges, or bloated multi-field intake forms.
  - Requiring a project type before a visitor can send a message.
  - Leaving a visitor stranded if EmailJS fails or is unconfigured (always surface the direct email fallback).
  - Hiding the text I-beam caret with the custom heart cursor while typing inside inputs/textareas.

## Constraints

- **EmailJS free tier:** 200 emails/month, browser-initiated via `@emailjs/browser` using public env vars (`NEXT_PUBLIC_EMAILJS_SERVICE_ID`, `NEXT_PUBLIC_EMAILJS_TEMPLATE_ID`, `NEXT_PUBLIC_EMAILJS_PUBLIC_KEY`). No server mail domain or SMTP required.
- **Next.js 16 & project conventions:** Default to Server Component for `app/(public)/contact/page.tsx` (reads published `about_content` email via `createPublicSupabase()` + `connection()`), delegating interactive form/FAQ/copy behavior to focused Client Components in `components/public/`.
- **Design system:** Preserve `DESIGN.md` tokens (`#BE1C24` canvas, `Newsreader` editorial serif, `Helvetica`/`Arial` display & body, `20px` rounded surface radius, `100px` pill controls, WCAG-safe contrast, visible keyboard focus, and `prefers-reduced-motion` support).

## Approaches considered

1. **Option A — Editorial Split on Crimson:** Translucent deep oxblood form container on the crimson canvas with white inputs and white pill CTA. Highest monochromatic cohesion, but lower contrast while composing longer project briefs.
2. **Option B — Archival Paper Card *(Chosen)*:** Warm off-white archival paper card (`#FAF6F1`) anchored on the `#BE1C24` crimson canvas, pairing dark crimson/espresso ink and a solid `#BE1C24` pill CTA. Matches the clean focus and legibility of the reference layout while feeling tactile and filmic rather than sterile SaaS.
3. **Option C — Borderless Editorial Sheet:** Single-column hairline bottom-bordered inputs directly on the crimson canvas with zero card container. Ultra-minimal, but less immediately structured as a guided inquiry form.

## Design

### Navigation & route

- Create `app/(public)/contact/page.tsx` with page metadata (`title: "Contact — Love Exposure"`).
- Update `components/public/public-nav.tsx` so `Contact` uses `<Link href="/contact" onClick={close} aria-current={path === "/contact" ? "page" : undefined}>Contact</Link>` instead of the external Adobe Portfolio URL.
- Add `app/(public)/contact/loading.tsx` matching `app/(public)/about/loading.tsx` for clean route transitions.
- Server page fetches the published `email` from `about_content` (`select("profile").eq("stage", "published").maybeSingle()`), parsing safely via `aboutProfile` with graceful fallback (`email = ""` if unavailable so the contact form still renders even if Supabase has no email set).

### Layout & visual system

- Container: `max-width: 1080px`, centered in `.public-content`, `padding: clamp(32px, 6vw, 72px) 6%`.
- Desktop (`> 820px` container width): 2-column grid `grid-template-columns: minmax(0, 0.88fr) minmax(0, 1.12fr)` with `gap: clamp(28px, 5vw, 64px)` and `align-items: start`.
- Mobile / narrow (`<= 820px`): single-column stack (left intro + email + FAQ above the Archival Paper Card, or concise intro + card seamlessly stacked—left column first so visitors immediately see the headline, direct email, and what to include).
- **Left column (directly on `#BE1C24` paper-textured canvas):**
  - `h1` **Contact** — italic Helvetica (`clamp(36px, 5.5cqi, 56px)`, `#EEEEEE`, `font-weight: 400`, `line-height: 1.08`), matching `/about`.
  - Concise services line (`Newsreader`, `clamp(17px, 2cqi, 20px)`, `rgba(255,255,255,0.92)`):
    > Video editing & production for music videos, films, brands, and creators.
  - Direct email row (rendered whenever published `email` is non-empty):
    - Inverted white pill `<a href="mailto:...">` (`background: #FFFFFF; color: #8A151A; border-radius: 100px; min-height: 44px`).
    - Subtle outlined `Copy` button beside it (`border: 1px solid rgba(255,255,255,0.55); border-radius: 100px; min-height: 44px`), updating to `Copied` for 2 seconds with `aria-live="polite"` feedback.
  - Minimal 3-item hairline-divided FAQ (`<details>` / `<summary>` native disclosure for built-in keyboard & screen-reader accessibility, `border-color: rgba(255,255,255,0.28)`, `+` / `−` marker, first item open by default):
    1. **What should I include in my message?**
       *Project type (editing or production), target timeline, links to footage or references, and rough budget.*
    2. **How soon will you reply?**
       *Usually within 1–2 business days. For urgent turnarounds, email me directly above.*
    3. **What happens after I reach out?**
       *I'll review your brief, confirm availability, and reply with next steps or a quote.*
- **Right column — Archival Paper Card (`#FAF6F1`):**
  - Surface: `background: #FAF6F1`, `color: #1E1314`, `border-radius: 20px`, `padding: clamp(22px, 3.2vw, 32px)`, subtle warm hairline `border: 1px solid rgba(255, 255, 255, 0.5)`.
  - Minimal card header: `Newsreader` italic `17px` (`#8A151A`) — *"Project inquiry"* on the left, subtle `Replies in 1–2 days` (`#6E5658`, `12px`) on the right, separated by `1px solid rgba(138, 21, 26, 0.14)`.

### Improved `"What are we making?"` selection UX

To make service selection genuinely helpful rather than decorative clutter:
- **Zero forced default:** Nothing is pre-selected on load. Submitting without picking one sends `General inquiry` as `project_type`, so fast messages require zero extra clicks.
- **Portfolio-aligned service options (6 concise pills matching Ashanti's real categories & roles):**
  1. `Music Video`
  2. `Film`
  3. `Brand / Ad`
  4. `Content Creator`
  5. `Commission / Edit`
  6. `Other`
- **Clear toggle behavior & accessibility:**
  - Implemented as a semantic `role="group"` labeled *"What are we making?"* with `type="button"` controls using `aria-pressed={selected}`.
  - Clicking an unselected pill selects it (`background: #BE1C24; color: #FFFFFF; border-color: #BE1C24`) and reveals a crisp `✓` check icon (`lucide-react` `Check`, `13px`) so state never relies on color alone.
  - Clicking the selected pill again deselects it cleanly (returns to optional/general).
  - A compact label row displays `What are we making?` on the left and a subtle `Optional` (or `Clear` action button when one is active) on the right so users immediately know it's optional and reversible.
  - Minimum comfortable touch height (`36px` desktop / `40px` touch) and high-contrast `#BE1C24` `focus-visible` outline inside the light card.
- **Contextual Message guidance:** Selecting a service subtly updates the **Message** textarea placeholder to prompt the exact details Ashanti needs for that service:
  - *Default (none selected):* `"Tell me about your project — editing or production, timeline, references, and rough budget."`
  - *Music Video:* `"Share the track link, role needed (editing or production), visual references, and target release window."`
  - *Film:* `"Share the logline or cut stage, role needed, shoot or post schedule, and rough budget."`
  - *Brand / Ad:* `"Share the brand, deliverables, campaign deadline, and approximate budget range."`
  - *Content Creator:* `"Share your channel or platform, video format/runtime, style references, and turnaround."`
  - *Commission / Edit:* `"Link footage or style references, expected runtime, and your target delivery date."`
  - *Other:* `"Tell me what you're working on, your timeline, and how I can help."`

### Form fields, validation & EmailJS delivery

- **Fields:**
  - `Name` (`text`, required, `min 2`, `max 100`, `autoComplete="name"`)
  - `Email` (`email`, required, valid email via Zod, `max 254`, `autoComplete="email"`)
  - `Message` (`textarea`, required, `min 10`, `max 3000`)
  - Hidden honeypot input `website` (`tabIndex={-1}`, `autoComplete="off"`, `aria-hidden="true"`, visually hidden via CSS — if filled by a bot, silently pretend success without calling EmailJS so quota is never burned).
- **Validation:** `react-hook-form` + `zod` schema in `lib/portfolio/contact.ts`. Errors display cleanly inline below each field with `aria-invalid` and `aria-describedby` (`#A1121A` dark crimson error ink on `#FAF6F1` — `>= 7:1` contrast).
- **EmailJS integration:**
  - Dependency: `@emailjs/browser`.
  - Env variables:
    - `NEXT_PUBLIC_EMAILJS_SERVICE_ID`
    - `NEXT_PUBLIC_EMAILJS_TEMPLATE_ID`
    - `NEXT_PUBLIC_EMAILJS_PUBLIC_KEY`
  - Payload sent via `emailjs.send(serviceId, templateId, templateParams, { publicKey })`:
    - `from_name`: trimmed name
    - `from_email`: trimmed email
    - `project_type`: selected service label or `"General inquiry"`
    - `message`: trimmed message
  - **Free-tier protection:** Disable submit while in-flight (`Sending…`), enforce a lightweight 30-second cooldown after a successful send (stored in component state / `sessionStorage`), and silently short-circuit honeypot hits.
- **States:**
  - **Sending:** Button disabled with `Sending…` label (`aria-busy="true"`).
  - **Sent (inline replacement inside the card):** Heading *"Message sent."* (`Newsreader` italic), brief confirmation (*"Thanks, {name}. Your {projectType} note is in my inbox — I'll reply within 1–2 business days."*), and an outlined pill button *"Send another message"* that resets the form.
  - **Error / missing config:** Inline `role="alert"` banner inside the card explaining the send failed (without leaking internal keys/errors) and providing a clickable `mailto:` link / Copy email shortcut so the visitor can still reach Ashanti immediately.

### Interaction & accessibility details

- **Heart cursor ergonomics:** Update `components/public/heart-cursor.tsx` so moving over `HTMLInputElement`, `HTMLTextAreaElement`, or `HTMLSelectElement` pauses the custom heart cursor (mirroring the existing `HTMLIFrameElement` check), preserving the native text I-beam caret while typing.
- **Focus outlines:** On the crimson left column, keep white focus outlines (`2px solid white`). Inside the light `#FAF6F1` card, override focus rings to high-contrast crimson (`2px solid #BE1C24; outline-offset: 2px`) so keyboard navigation never produces invisible white-on-cream outlines!
- **Reduced motion:** Respect `prefers-reduced-motion: reduce` (disable transitions on chips, buttons, and confirmation swaps).

### Documentation & verification

- Update `DESIGN.md` with a concise **Contact page** component entry documenting the Archival Paper Card surface (`#FAF6F1`), service pill pattern, and `/contact` navigation link.
- Update `tests/e2e/public-visual.spec.ts` line 57 to expect `Contact` linking to `/contact`.
- Add `tests/e2e/contact.spec.ts` covering:
  - Navigation from `/` to `/contact` and active `aria-current="page"` state on desktop and mobile.
  - Service pill selection, `✓` state, deselection (toggle & `Clear`), and dynamic placeholder updates.
  - FAQ accordion expand/collapse and direct email + Copy button behavior.
  - Client-side validation errors on empty/invalid submission.
  - Mocked EmailJS API (`https://api.emailjs.com/api/v1.0/email/send`) verifying exact payload fields, inline Sent confirmation + reset, and graceful Error fallback with direct email link.
  - Desktop (`1200px`) and mobile (`390px`) layout integrity without horizontal overflow.

## Builder calls & open notes

- **FAQ content source (proposal):** Keep the 3 minimal FAQ items cleanly in `lib/portfolio/contact.ts` rather than adding a new database table or admin panel, while pulling the live email dynamically from `about_content`. Easy to promote to CMS later if needed.
- **Social links (proposal):** Omit social pills from `/contact` (they live on `/about`) to keep `/contact` minimal and conversion-focused.
- **First FAQ open by default (proposal):** Open *"What should I include in my message?"* by default on load so clients immediately see brief guidance with zero clicks.
- **Heart cursor over text inputs (proposal):** Pause the beating heart cursor over `input` and `textarea` elements so users get a clean native text caret while writing their message.

## Acceptance criteria

- Clicking `Contact` in desktop or mobile navigation routes to `/contact` and highlights `Contact` with `aria-current="page"`.
- `/contact` displays Ashanti's published email (when present in `about_content`) with working `mailto:` and one-click `Copy`, the concise services summary, and 3 accessible FAQ disclosures.
- The Archival Paper Card (`#FAF6F1`, `20px` radius) displays optional single-select service pills aligned to Ashanti's portfolio (`Music Video`, `Film`, `Brand / Ad`, `Content Creator`, `Commission / Edit`, `Other`) with toggle/clear UX and live contextual textarea placeholders.
- Valid form submissions call EmailJS with `{ from_name, from_email, project_type, message }` and transition to the inline confirmation view; invalid inputs show accessible inline errors; EmailJS failures show an inline error with direct-email fallback.
- Keyboard focus outlines remain high-contrast on both the crimson canvas and the light archival card, and desktop/mobile layouts pass Playwright verification with zero console errors or horizontal overflow.
