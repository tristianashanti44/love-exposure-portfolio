# Public category project pages

## Before testing

Use a local portfolio with a category containing two published projects and one draft. Prepare a second category with a legacy destination and zero published projects.

## CAT-01 — Browse a category

1. Click the category from Works on the homepage.
2. Check the heading and project order. Check the second project for a visible divider.
3. Resize to a phone width and check each video and its details.
4. Click Watch on YouTube and return to the portfolio tab.

**Expected** — The category opens directly with a centered name. Published projects appear in CMS order and the draft stays hidden. Desktop shows details left of the video. Mobile shows details below the video without horizontal scrolling. Watch on YouTube opens a new tab.

**Result** — The local Music Videos category passed desktop and mobile Chromium checks, including opening a new tab with a stubbed YouTube response. The multi-project fixture test was skipped because the loopback test database was unavailable.

## CAT-02 — Check existing links

1. Open a saved published project URL, then open the draft URL.
2. Open the category with zero published projects and follow View Projects.

**Expected** — The published project opens directly, the draft URL shows Page not found, and the legacy link still leads to its configured destination.

**Result** — Blocked in the fixture test by the unavailable loopback test database.

## Remaining manual checks

Check visual separation with multiple real projects, and play the embedded videos on desktop and mobile against YouTube.
