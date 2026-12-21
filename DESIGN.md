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

- Set the canvas to brand red. On the homepage, use the original goldfish as one full-width, top-aligned cover behind the masthead and opening Works gallery. Blend the lower edge into the red canvas. The reduced-motion still uses the same crop.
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

Use the same navigation order on desktop and mobile: Works, About, and Contact. Set navigation in Helvetica (with Arial fallback), highlighting the active route in crisp white italic while dimming inactive links until hover or focus. Works opens the gallery when visible; inside `/works/...` routes, show a subtle `All Works` back anchor in the bottom-left footnote. The compact menu fills the viewport, scrolls on short screens, and puts Close at the upper right. Use a brief opacity transition, around 200ms. Support Escape dismissal, keep keyboard focus inside while open, and restore focus to the trigger on dismissal.

### Works category cover

Make the image and centered label one link. Use a still by default, fitted to a frame about 1.28:1. Start the caption roughly 8% of the cover width below the image. Where a paired animated preview exists, swap the still on hover inside the same frame. The reference also adds a subtle white wash on hover, up to 15% opacity. Keep the static cover and title sufficient on touch and make one tap open the category. Use a visible keyboard focus outline that can be seen over both the artwork and the background.

### Media page

Put the category heading first, followed by centered media in a single vertical stack. Music Videos uses 16:9 embeds that vary in width by item. Preserve aspect ratio and cap each embed at the available width. Keep playback user initiated, reserve space before the player loads, and give each player a descriptive title. Provide a direct link to its source when the player is unavailable.

### About and social links

Place the square portrait on the left and centered bio and contact details on the right at desktop widths. Put the social links underneath in two balanced columns. On phones, stack the portrait, bio, contact details, and individually centered pills. Keep social labels written out. Let the contact line wrap on narrow screens and give every link a comfortable tap area. Keep the button’s white fill and red text legible through focus and hover.

### Contact page

Route `Contact` in the floating editorial rail and compact mobile menu to `/contact`. Use a balanced two-column layout capped at `1080px` on desktop (stacking to one column below `780px` container width). Keep the left column directly on the `#BE1C24` paper-textured canvas with an italic page title, concise `Newsreader` services line, inverted white email pill with a one-click Copy button (sourced from published About settings), and hairline-divided native `<details>` FAQ disclosures. Frame the right-hand inquiry form in a warm archival paper card (`#FAF6F1`, `20px` radius, `#1E1314` ink, `#8A151A` editorial serif header) with optional single-select portfolio service pills (`100px` radius, crimson active fill with checkmark) that adapt the message placeholder, and a solid `#BE1C24` pill CTA. Use high-contrast `#BE1C24` keyboard focus outlines inside the light card and pause the custom heart cursor over text inputs.

### Footer and motion

Use the centered thank-you line to close the page. On long inner pages, place a centered up-arrow and Back to Top link immediately before the footer. For reduced motion, use a static backdrop frame and still thumbnails, disable decorative fades, and make Back to Top jump immediately. Keep the primary content available when artwork is slow or missing.
