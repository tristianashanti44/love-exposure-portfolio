# Category page background design

## Admin experience

Add an optional **Page background** GIF field beneath Hover media in the category editor. Reuse the media picker for library assets, uploads, optimized still previews, replacement confirmation, and clearing. Save it with the category form and include changes in the existing unsaved-change behavior. Existing categories start with the field empty.

## Public experience

Show the background on the category detail page when a visitor opens a category from Works or navigates directly to its URL. The GIF sits behind the category content, covers the viewport with a centered crop, and uses the portfolio's 30% black scrim. Treat the artwork as decorative. The category page keeps its existing background when the field is empty or artwork fails to load.

Load a bounded WebP still before requesting animation. Use the still for reduced motion, including when the preference changes while the page is open. Keep the original GIF for playback in the initial version. Limit requests to the category detail route and reuse the existing upload constraints. The public homepage cards and individual project pages keep their existing media behavior.

## Data and access

Store either a nullable library asset path or an uploaded media ID on the category. Enforce a single source, validate library selections against the GIF inventory, and require uploaded assets to be ready GIFs. Keep category creation and ordering atomic. Protect referenced uploads from removal, including references from drafts. Serve uploaded stills and GIFs publicly only through the existing published-media visibility rules. Refresh the affected category after a successful save.

## Acceptance

Verify library and uploaded selections, save and reopen, replace and clear, normal and reduced motion, fallback on failure, and direct access to a published category. Confirm that draft-only uploads remain private and uploads referenced by any category cannot be removed.
