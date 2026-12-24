---
version: alpha
name: Love Exposure
description: Image-led portfolio for film, music videos, and multimedia work.
colors:
  primary: '#BE1C24'
  text: '#FFFFFF'
  heading: '#EEEEEE'
  backdrop-scrim: '#000000'
typography:
  desktop-nav:
    fontFamily: Helvetica
    fontSize: 15px
    fontWeight: 400
  page-title:
    fontFamily: Helvetica
    fontSize: 60px
    lineHeight: 70px
  footer:
    fontFamily: Helvetica
    fontSize: 12px
    lineHeight: 18px
    fontWeight: 300
rounded:
  cover: 20px
  pill: 100px
spacing:
  compact-gutter: 5%
  cover-column-gap: 3%
---

## Overview

Love Exposure is a filmmaker and video editor’s portfolio. Visitors browse visual categories, watch work, and find contact links. The design centers on a cutout portrait masthead, red and white typography, animated backdrops, and large footage-led covers. This reconstructed guide takes its visual cues from the public portfolio and supplies interaction guidance for the frontend.

## Colors

- Set the canvas to brand red. On the homepage, use the original goldfish as one full-width, top-aligned cover behind the masthead and opening Works gallery, paired with an extended horizontally-flipped (`scaleX(-1)`) counter-swimming band across the lower Works rows reusing the same cached GIF (`0 KB` extra), both softly feathered into the seamless `#BE1C24` red crumpled paper canvas. The reduced-motion still uses the same crop.
- Place a black scrim at 30% opacity between backdrop art and page content. Retain the brighter brand red for the menu and social link text. Check text contrast against the brightest frames where artwork passes behind labels or controls.
- Use white for navigation, labels, and control icons. Use soft white for page titles. Invert the colors for the resting social pills with white fill and brand-red text. The palette is a single red-led treatment across the reference pages.

## Typography

| Role | Desktop | 541–932px | Up to 540px |
| --- | --- | --- | --- |
| Page title | 60px / 70px | 36px / 42px | 29px / 34px |
| Works category label | 29px / 28px | 20px / 19px | 16px / 15px |
| Primary navigation | 15px Helvetica in the floating rail | 24px Helvetica in the menu | 24px Helvetica in the menu |
| About social link | 29px | 16px | 14px |

- Center titles and preserve natural casing. Use a light, upright page title for Music Videos and regular italic for About. Keep Works labels italic and centered beneath their images. Give labels enough line height to wrap comfortably when needed.
- Use Helvetica with Arial as the fallback for the local portfolio. Set the Love Exposure hero title in bold white and use italic captions. Use small italic type for the closing footer line.

## Layout

- Above 932px, use a borderless fixed 200px floating editorial rail and pad the public content beside it so homepage and category backdrops span full-bleed edge-to-edge behind the rail. Layer a soft left-edge scrim only when backdrop artwork sits behind the rail. Center the masthead cutout and title near the top of the content. Keep the hero height driven by the masthead and its spacing so the first Works row appears early.
- At 932px and below, use the full content width and a compact header with the wordmark at left and Menu at right. Center the cutout and title below it.
- Use three equal Works columns above 932px, two from 541px to 932px, and one at 540px and below. Use a 3% column gap where there are multiple columns. Keep the last cover aligned to the start of its row. Give cards open space below the caption so the next row reads separately.
- Cap the Works gallery at 1500px and align its heading and cards to the same gutter. Center local category detail content in a column up to 900px wide.

## Elevation & Depth

Set photography and video directly against the page background. Keep the caption area transparent and the controls flat. Use the black scrim to separate the backdrop from the foreground. Give the open compact menu a full-viewport red surface.

## Shapes

Use a 20px rounded crop on Works cover imagery, square edges on video embeds and the About portrait, and fully rounded pills for social links. Carry the same cover radius into the rollover frame to keep the silhouette steady.

## Components

### Masthead and navigation

Use the same navigation order on desktop and mobile: Works, About, and Contact. Set the site favicon (`app/icon.png` and `app/apple-icon.png`) from the Love Exposure cutout portrait (`Logo.png`). Render the centered `Love Exposure` hero title in `Homemade Apple` bone-cream ink with a hand-drawn ink strike-through. Keep the borderless 200px floating rail clean with inactive links dimmed until hover/focus and active links (`aria-current="page"`) set in handwritten `La Belle Aurore` bone-cream ink underscored by a hand-drawn SVG ink stroke. Inside `/works/...` routes, show a subtle handwritten `All Works` back anchor at the bottom-left. The compact menu fills the viewport, scrolls on short screens, and puts Close at the upper right. Use a brief opacity transition, around 200ms. Support Escape dismissal, keep keyboard focus inside while open, and restore focus to the trigger on dismissal.

### First-time Entry Gate and Ink & Lace Loading

On first-time session arrival at `/` (persisted via `sessionStorage` key `love-exposure:entered`, skipped in Admin previews), display a full-viewport pre-baked crumpled `#BE1C24` paper curtain (`/portfolio-assets/red-paper-tile.webp`) framing a deckled cream cotton folio (`#F5EFE3` + `/portfolio-assets/paper-grain-light.webp`) over a peeking kraft backing slip (`#D8C6A8`) with stitched right-edge floral lace (`/portfolio-assets/lace-ribbon.webp`) and the adapted, GPU-light Uiverse **Notebook Button [Rustic]** (`PRESS ME` set in spaced italic `Newsreader` editorial serif for both legibility and literary character — zero SVG turbulence filters, soft crimson blush glow + double hand-drawn crimson pen circle on hover, rotating curly pointer arrow, paired with `Newsreader` italic subtitle & footnote). Clicking `PRESS ME` or pressing `Escape` triggers the **Red Dissolve** transition (folio glides softly down while the red paper curtain dissolves away into a smooth hero + Works gallery reveal). Replace generic pulsing skeletons across public route loading boundaries (`about`, `contact`, `works/[slug]`) with the **Ink & Lace Slip** loader (compact torn cream slip over kraft backing + lace peek drawing a looping crimson fountain-pen stroke), keeping `AdminPageSkeleton` unchanged for Admin CMS routes.

### Works category cover

Make the image and caption one link. Frame each cover as a **Worn Silver-Gelatin Print + Fanned Archival Stack with Garter Lace Tape Pins**: an aged fiber-paper print (`#F0E7D5` + pre-baked `paper-grain-light.webp`, subtle corner warmth and worn deckle edge) resting over a realistic 2-layer fanned stack (a second vintage silver print `#E8DECB` with peeking darkroom emulsion tone over a foxed sepia backing card `#CDB999`), pinned at the top edge or alternating corner with a translucent strip of horizontal scalloped floral lace (`/portfolio-assets/lace-ribbon-h.webp`). Layer a pre-baked lightweight transparent vintage patina (`/portfolio-assets/photo-patina-1.webp` / `photo-patina-2.webp` — darkroom scratches, hairline emulsion crack, corner fold, micro-dust, warm faded vignette, zero runtime CSS filter cost) across the `1.28:1` photo surface, softening smoothly on hover as the paired animated preview plays and the stacked prints subtly fan apart. Set category captions beneath each print on **Torn Paper Labels** (`#F4ECE0` deckled cream paper slip, `#1A243A` blue-black `La Belle Aurore` ink) with an animated hand-drawn crimson (`#8F121A`) ink strike-through on hover so titles remain crisp over bright backdrop imagery. Keep the static cover and title sufficient on touch and make one tap open the category. Use a visible keyboard focus outline that can be seen over both the artwork and the background.

### Media page

Put the handwritten `Homemade Apple` category heading and hand-drawn underline first, followed by hand-circled `La Belle Aurore` project jump links (no rounded SaaS pills) and centered media in a single vertical stack (`content-visibility: auto` on stacked articles) separated by hand-dashed `1px` ink dividers. Wrap `16:9` YouTube embeds and legacy category covers in a crisp matte archival print frame (`#F5EFE3` + pre-baked `paper-grain-light.webp`). Render YouTube embeds as lightweight click-to-play facades (`i.ytimg.com` poster + preconnect on hover/focus → `youtube-nocookie.com` iframe on click) so category pages load zero YouTube player JS until playback is requested, reserve `16:9` space before the player loads, and give each player a descriptive title. Style `Watch on YouTube` and `View Projects` as hand-looped bone-cream ink links, with handwritten `← Previous` / `Next →` pagination and hand-circled category links beneath.

### About and social links

Center `About` in `Homemade Apple` bone-cream ink with a hand-drawn underline. Place the square CMS portrait on the left as an **Heirloom Portrait Print** (matte archival cream border over a peeking kraft backing slip with stitched right-edge floral lace `/portfolio-assets/lace-ribbon.webp`). Keep Ashanti's name in bold `Helvetica` for crisp readability, followed by italic `Newsreader` roles, `La Belle Aurore` education, and `Newsreader` bio written directly on the pre-baked crumpled red paper on the right, paired with the shared **torn cream email slip + lace peek + `copy` ink button** and `La Belle Aurore` social links separated by handwritten `/` slashes. On narrow screens, stack cleanly with zero horizontal overflow.

### Contact page

Route `Contact` in the floating editorial rail and compact mobile menu to `/contact`. Use a balanced two-column layout capped at `1080px` on desktop (stacking to one column below `780px` container width). Keep the left column directly on the pre-baked `#BE1C24` crumpled paper canvas (`/portfolio-assets/red-paper-tile.webp`, zero runtime SVG turbulence filters or full-page blend overlays for low-end device smoothness) with `Homemade Apple` (`--font-hand-title`) bone-cream gel-pen heading + hand-drawn underline, concise `Newsreader` italic services line, a torn cream email slip (`#F4ECE0`, `La Belle Aurore` blue-black fountain ink `#1A243A`) accented by a delicate floral lace peek and handwritten `copy` link (sourced from published About settings), hairline hand-dashed native `<details>` FAQ disclosures (`What to include`, `Reply time`, `Next steps`), and a hand-drawn chalk pointer arrow toward the form. Frame the right-hand inquiry form as a **Lean Layered Brief**: a slightly angled, deckled cream cotton stationery sheet (`#F5EFE3` + pre-baked `paper-grain-light.webp`, blue-black `#1A243A` and crimson `#8F121A` fountain ink, faint inner stitch seam) resting over a peeking kraft backing slip (`#D8C6A8`) and trimmed along the right outer edge with transparent photographic scalloped floral lace (`/portfolio-assets/lace-ribbon.webp`). Use optional single-select hand-circled red-ink service toggles (`clear` shown only when active) that adapt the concise message placeholder, transparent ruled pen baselines for `Name`, `Email`, and `Message`, and a hand-looped crimson ink `Send note` CTA that transitions into an inked `sent ✓` stamp. Use high-contrast `#8F121A` keyboard focus outlines and caret inside the cream sheet, `#FFFFFF` focus outlines on the crimson canvas, and pause the custom heart cursor over text inputs.

### Footer, audio, and motion

Use the centered thank-you line to close the page. On long inner pages, place a centered up-arrow and Back to Top link immediately before the footer. Place a minimal, text-free torn cream paper speaker + ECG audio tab in the upper-right on desktop (and cleanly paired in the mobile header) that defaults to UI Effects on with Heartbeat off (indigo speaker + sound arcs), pulses a 64 BPM crimson ECG wave when Heartbeat is enabled, shows an ink mute cross when muted, and reveals a matching torn cream paper & lace-trimmed micro-drawer on hover/focus/tap with crisp italic `Newsreader` `Heartbeat` (desktop pointer only — omitted on mobile/touch views where there is no beating-heart cursor), `UI Effects`, and `BG Motion` switches circled in dried-crimson ink when active (`BG Motion` pauses or resumes the Works background GIF cleanly to its static still frame and persists in `localStorage`, while mobile viewports receive a 79%-smaller 10-frame animated WebP `GoldFishMobile.webp` with bounded paint containment). For reduced motion, use a static backdrop frame and still thumbnails, disable decorative fades and continuous heartbeat audio, and make Back to Top jump immediately. Keep the primary content available when artwork is slow or missing.
