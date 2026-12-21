# About Page — Public Portrait Fix & Love Exposure Redesign

## Intent & Why
1. Uploaded portraits published on `/about` currently fail with `404` because the `portfolio public downloads` RLS policy on `storage.objects` only allows `storage.allow_only_operation('storage.object.get_authenticated')`, whereas Supabase Storage's `download()` checks the four read/info operations already permitted by `portfolio admin downloads`.
2. The About page layout left a single social link stranded in empty space under the portrait, used generic pill hover fills instead of Love Exposure's native blood-splatter language, and rendered the Admin About preview on flat maroon instead of the crimson crumpled paper canvas.

## Goals
- Fix public storage downloads for published uploaded media (including the About portrait) without weakening RLS (`private.public_media_is_referenced` remains required).
- Keep the portrait image completely simple and plain (square, frameless, zero borders/tape/crop-marks/shadows/hover effects) and size/align it cleanly alongside the profile details.
- Move social links into the profile copy/contact flow as italic `Newsreader` links separated by slashes, using Love Exposure's `blood-splatter-horizontal.svg` hover effect **without** a strikethrough line.
- Update the Admin About preview canvas to match the public crimson crumpled-paper background.

## Non-Goals & Anti-Goals
- No decorative frames, mats, crop marks, tape, drop shadows, or hover transforms on the portrait image.
- No monospace micro-labels, SaaS icon-directory rows, or domain-hint chrome.
- No changes to the About CMS data schema (`aboutProfile` Zod contract) or admin form fields.

## Approaches Considered
1. **Editorial Spread with Darkroom Portrait Frame (Rejected):** Added corner crop marks, metadata strips, and icon-directory rows — felt too much like a generic modern agency template rather than Love Exposure.
2. **Taped Print + Splatter Type with Strikethrough (Partially Accepted, Refined):** Kept Love Exposure's blood-splatter hover and italic serif social links, but removed all visual enhancements on the portrait and removed the hover strikethrough line.
3. **Plain Aligned Portrait + Blood-Splatter Italic Social Links (Selected):** Untouched square portrait aligned cleanly with the profile details, tight-tracked Helvetica name + italic `Newsreader` roles, inverted white email pill with subtle blood-splatter hover, and slash-separated italic `Newsreader` social links with blood-splatter hover (no strikethrough).

## Decisions & Constraints
- **Storage RLS:** New migration `supabase/migrations/20261221173000_fix_public_storage_download_policy.sql` replaces `portfolio public downloads` on `storage.objects` using `storage.allow_any_operation(ARRAY['storage.object.get_authenticated', 'storage.object.info_authenticated', 'object.get_authenticated_info', 'object.head_authenticated_info'])` AND `private.public_media_is_referenced(bucket_id, name)`. Pushing to remote Supabase requires explicit user authorization.
- **Portrait:** Plain square `<img>`, `align-self: start`, width `clamp(240px, 34cqi, 340px)` on desktop so its top edge aligns flush with the profile details and its height stays proportionate to the copy column; centered on mobile (`<= 600px` container).
- **Social links & Email:** Placed inside the right-hand `.copy` column under the bio in `.actions`. Social links use `var(--font-editorial-serif), Georgia, "Times New Roman", serif`, italic, slash-separated (`/`), `min-height: 44px`, and on `@media (hover: hover) and (pointer: fine)` use `blood-splatter-horizontal.svg` splatter-through-text + overlay with `text-decoration: none`.
- **Admin preview:** `.aboutPreview` in `components/admin/admin.module.css` uses `#be1c24` and a `::before` `paper-texture.jpg` overlay (`mix-blend-mode: soft-light; opacity: .55;`).
- **Accessibility & Motion:** Preserve `44px` minimum link tap targets, visible white focus-visible outlines, `aria-label="Social links"`, and `prefers-reduced-motion` safety.
