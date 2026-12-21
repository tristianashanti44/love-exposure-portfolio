# Category page background acceptance

## Before testing

Use a test administrator and a test database with the category background migration applied. Prepare a library GIF, an uploaded GIF, and a category with a still cover.

## Choose and save a background

1. Open Categories and add or edit a category.
2. Under Page background, choose a library GIF and save the category.
3. Reopen the category and check the selection and its still preview.
4. Replace the selection with an uploaded GIF, confirm the replacement, and save.

**Expected** — Each saved selection appears when the editor is reopened. Cancelling an unsaved change keeps the earlier selection.

**Result** — Browser verification of the complete sequence is pending.

## View the category

1. Publish the category and open it from Works.
2. Reload the category URL directly.
3. Enable reduced motion on the device, then refresh the page.
4. Turn reduced motion off while the page is open.

**Expected** — The chosen background appears behind readable content. Reduced motion shows a still. Animation starts when motion is enabled. If the image cannot load, the page remains usable.

**Result** — Chromium fixture checks passed for still loading, changing motion preferences, and image failures. Full navigation verification is pending.

## Clear and protect media

1. Clear the page background and confirm the action. Save and reload the category.
2. Set an uploaded GIF as the background of a draft category and try to remove that upload from Media Library.
3. Publish and then unpublish the category.

**Expected** — Clearing removes the public background. A referenced upload cannot be removed. Draft-only uploads are unavailable publicly. Publishing makes the GIF and its still available. Unpublishing removes public access.

**Result** — Nine isolated database assertions passed for source validation, draft visibility, publishing, unpublishing, and removal protection. Browser verification remains pending.

## Remaining manual checks

Check desktop and mobile cropping, text readability, and a physical device with reduced motion enabled.
