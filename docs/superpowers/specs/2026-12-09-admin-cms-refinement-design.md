# Love Exposure Admin CMS Refinement and Project Management

The in-chat design was approved on December 9, 2026. This document records that design and incorporates the five screenshots of the current CMS. The companion implementation plan requires separate approval.

## Scope and approach

Improve the existing CMS in place. Categories become the entry point for managing creative work. Each category can contain multiple projects, including the expected three to ten videos per category. Each project has exactly one category and one primary YouTube video. The public portfolio uses the existing brand system and shows work published in the CMS.

Deliver the changes as one connected release. The existing admin shell, Supabase Auth and profiles, category publishing and ordering, media references, and public content caching give the new workflows a shared foundation. A staged release could isolate the upload fix and deliver the UI earlier, but category cards would initially lack their project destination and the team would run acceptance twice. Diagnose the upload issue early within the integrated approach.

Preserve existing records, worktree edits, and the full `public/portfolio-assets/` directory, including filenames and references. Keep the public homepage composition, red canvas, typography, artwork, existing texture, navigation, and motion. Scope new admin styling to the CMS and its overlays. Use the approved local verification workflow and obtain separate authorization for hosted changes, commits, pushes, or deployment.

## Current implementation and screenshot review

| Area | What the current screen shows | Design response |
| --- | --- | --- |
| Dashboard | The sidebar and summary cards already establish the neutral CMS style. Overview and Quick actions use broad spacing and all actions have similar weight. | Keep the familiar shell and four live counts. Align the content with the other admin pages, tighten its heading and section spacing, and emphasize Add Category. Keep Media Library accessible from Quick actions. |
| Categories | The heading has little visual weight. The add action is a text link and the empty page offers little guidance. | Use a full page heading and a primary Add Category button. Put search and status controls in one toolbar, then show cards or a purposeful empty state. |
| New category | A standalone stack of fields has two plain media selectors, an external project URL field, and an understated save action. | Group the form in a drawer, show thumbnail and hover previews, and use an anchored footer with Cancel and a primary save action. |
| Media Library | The native file control, upload button, and grid read as separate areas. Asset cards show images and names. | Bring file selection, selected-file feedback, and Upload together. Present a searchable grid with clearly labeled local and uploaded assets. |
| Settings | Read-only values appear as a tight stack without a profile surface. A long account identifier also occupies the header. | Use a profile card with labeled account rows and a compact account menu trigger that fits narrow screens. |

The existing portfolio queries use published categories and a homepage settings singleton. Category detail currently falls back to an optional external View Projects link. The read-only inspection of the app's configured Supabase project found both private media buckets and their restrictions in place, plus the existing categories, media, homepage, and administrator tables. It found no project table and returned no category or upload rows at that time. The hosted baseline migration has a different version from the repository baseline. Treat that as a history reconciliation item and recheck against the target at execution time.

The upload UI already passes the selected file to Storage, and a protected server action verifies and finalizes the upload. The UI discards Storage's error details, and the reported underlying failure still needs reproduction. The screenshots establish the layout baseline and show the file control before selection.

## Shared CMS layout and feedback

Keep white surfaces, light gray surroundings, restrained Love Exposure red, and Lucide icons. Use a consistent page frame and heading hierarchy, subtly bordered cards, uniform control heights and radii, and the existing shadcn/Radix patterns with Tailwind for new shared styles. Primary buttons lead with actions such as Add Category, Add Project, Save Changes, and Upload. Secondary buttons handle Cancel and Back. Reserve the destructive variant for confirmed deletion, and use labeled ghost icon actions for View, Edit, and similar controls. Apply consistent hover, focus, pressed, disabled, and pending treatments.

Use the existing sidebar, breadcrumb, and account menu on desktop. At intermediate widths, let toolbars wrap and grids reduce their column counts. Switch to accessible drawer navigation when the sidebar and content can no longer fit comfortably. On phones, stack form fields and toolbars, fit cards to the available width, and use near-full-height or full-height drawers for long forms. Keep dialog and drawer titles, focus handling, and action footers usable with touch, keyboard, and the on-screen keyboard. Portal overlays use the same admin visual treatment.

Use shadcn Skeleton for session and initial content loading and Next.js route loading UI where it can cover the relevant read. Keep the shell usable during page loads and show operation-specific feedback for edits, saves, deletion, YouTube preview checks, uploads, and logout. Disable the relevant controls while pending. Show an empty state after a successful empty response and a readable retryable error after a failed response.

Use the existing React Hook Form, Zod, and Sonner patterns. Show field errors at the relevant control with a plain-language explanation. Preserve values and selection after failures, keep the form open, and close after success or deliberate cancellation. Confirm before discarding meaningful edits, including an attempted close or navigation. Restore focus to the initiating action or a logical surviving control.

## Authentication, dashboard, and settings

- **Login.** Center the existing `public/portfolio-assets/Logo.png` above the sign-in form at its original aspect ratio. Add an inline Eye or EyeOff control with Show password and Hide password labels and tooltips. Toggling preserves the input value. Show sign-in progress, reject duplicate submissions, and use a neutral error for credential or access rejection. Reuse Supabase Auth and the active administrator profile check. Successful and already-authenticated administrator visits to sign-in lead to the dashboard.
- **Dashboard.** Keep real total, published, and draft category counts and ready-upload count. Keep Add Category and Open Media Library. The Add Category shortcut opens the Categories creation drawer.
- **Homepage settings.** Remove the nav entry, dashboard action, editor page, and CMS-only editing actions. Keep `homepage_settings`, `public_homepage`, the existing public homepage reader, and media references that protect its artwork.
- **Settings.** Display saved display name, authenticated email, and Administrator access in a read-only account card. Include loading and error states. Keep identity values and Auth identifiers out of decorative labels and diagnostics.
- **Logout.** Open a confirmation from the account menu with Cancel and Log Out. Confirming calls the existing Supabase sign-out flow for the current session, reports progress, then redirects to login. A failed request leaves the dialog open with a retryable message. Verify client navigation and direct protected requests after sign-out.

## Categories

Use a responsive grid with the actual thumbnail, category name, Draft or Published status, and total associated projects including drafts. A draft missing a thumbnail uses a neutral placeholder. Link the main card area and a distinct View icon to `/admin/categories/[categoryId]/projects`. Edit and Delete are independent buttons with accessible names and tooltips. Preserve the existing category display order and its keyboard-operable controls. Search loaded categories by name or slug while typing. Combine search with publication status and offer separate clear actions. Distinguish a new empty collection from a filter with zero matches.

**Add Category** opens a drawer. **Edit** opens a modal with the selected record's current values and media previews. Share validation and form layout. Group details, media, and publication status.

| Field | Behavior |
| --- | --- |
| Category name | Required, trimmed, and bounded. Placeholder `e.g. Music Videos`. |
| Slug | Required and unique. Suggest a slug from the name until manually changed. Placeholder `e.g. music-videos`. Show the resulting public path, such as `/works/music-videos`. Warn before changing a published slug. Use an existing safe redirect mechanism if present. The current behavior retires the previous URL, including its project links. |
| Description | Optional. Placeholder `Add a short description about this category (optional).` Render it publicly when populated. |
| Category thumbnail | Select a compatible still from the Media Library. Require a valid thumbnail before publishing. Show its preview and preserve the current selection while browsing for a replacement. |
| Hover media | Optional. Select compatible animation media and show a preview. Explain that the preview appears on pointer hover. Keep the current public still-cover behavior for touch and reduced motion, including the established Internship still rollover. |
| Publication status | Draft or Published. Default new categories to Draft and preserve the saved value on edit. |

Preserve existing external project URLs in the category data as legacy links. New project URLs belong to projects. Removing the category form's external link field must leave saved values intact.

**Delete** opens an AlertDialog with the category name and current total project count. Show the consequence explicitly, including that all associated project records will be deleted when present. Require the exact saved category name before enabling deletion. The server and database verify active administrator access and the exact current name. One atomic category delete cascades through its projects at every project count. A failed or repeated request gets a clear result. Local files, Storage objects, media metadata, and unrelated records are preserved.

## Category project management

At `/admin/categories/[categoryId]/projects`, show a breadcrumb back to Categories, the category name, total project count, and Add Project. Search titles and filter by publication status over the loaded category projects. Cards or rows show the YouTube thumbnail, title, status, year when present, and Preview, Edit, and Delete. Preview works for drafts within the authenticated CMS. Unknown category IDs report a missing category. Read failures offer retry.

Add and Edit use the same responsive drawer. Load the chosen record's current video, details, order, and status for Edit. Save the following inputs.

| Group | Inputs |
| --- | --- |
| Project information | Required title with `e.g. Music Video Title` and an optional validated four-digit year. |
| YouTube video | Required URL with `Paste the YouTube video URL here`. Accept YouTube watch, short-link, embed, and Shorts formats. Extract and validate the video ID on the server, persist a canonical watch URL and corresponding ID, and derive the thumbnail and lazy-loaded preview from that ID. |
| Description and contribution | Optional description with `Write a short description of this project.` Optional Contribution / Role with `e.g. Video editing, cinematography, production.` Use text entered by the administrator. |
| Credits and ordering | Optional credits. Use a labeled numeric display order with a suggested next position for new projects. Resolve equal positions deterministically and preserve the saved values during edit. |
| Publication status | Draft or Published. Default new projects to Draft and preserve status during edits. |

Show a field error for an invalid URL. Show a clear pending state and playback feedback for a valid ID when the YouTube player reports availability or an embed restriction. Provide Watch on YouTube when in-page playback is unavailable. Accept only validated video IDs in embed URLs and provide no iframe HTML input or project cover-image field. [YouTube embeds](https://developers.google.com/youtube/player_parameters) · [YouTube player events](https://developers.google.com/youtube/iframe_api_reference)

Project deletion requires explicit confirmation in a dialog naming the project. On success refresh the listing, count, and public cache. The mutation targets the project within its category and preserves the category, sibling projects, and any media.

## Public category and project detail

`/works/[slug]` shows the published category name and cover, optional description, and published project links in saved order. Keep the legacy external View Projects destination as a fallback when a category has a saved link and zero published CMS projects. A service failure gets the public error treatment. A draft, deleted, unknown, or mismatched category or project is unavailable publicly, including on direct navigation.

Use `/works/[slug]/projects/[projectId]` so title edits preserve project links. On desktop and wider tablets, use an editorial two-column layout with title, year, description, Contribution / Role, and Credits on the left and the YouTube player on the right. Omit empty metadata. On phones and narrow tablets, show details above the video. Fit the player to the available width, use 16:9 when space permits, and respect YouTube's minimum player dimensions on narrow screens. Use a descriptive title, scoped playback permissions, lazy loading, no autoplay, and a YouTube fallback link. Keep the red, typography, and understated treatment of the public layouts. [YouTube player requirements](https://developers.google.com/youtube/iframe_api_reference#Requirements)

## Media Library and upload recovery

Use labeled tabs or filters for All assets, Local, and Uploaded. Search by displayed asset name. In a single upload panel, offer keyboard and touch file selection, drag-and-drop, selected filename, file requirements, the Upload button, and pending or retry feedback. Keep responsive preview cards with source labels and existing safe alt-text and removal actions for uploads. The same inventory and preview patterns support slot-specific category selection. Show friendly names while keeping existing local references and uploaded media IDs behind the picker. Confirm a replacement before changing a field value.

Reproduce the upload failure against a controlled test stack. Trace file selection, validation and state, the administrator session, reservation, the matching private bucket and object path, Storage authorization and response, finalization and metadata, and the inventory refresh. Correct the confirmed stage while preserving the existing lifecycle. Keep JPEG, PNG, and WebP in the still bucket and GIF in the animation bucket, with the current 10 MiB maximum. Allocate a unique path per new upload with overwrite disabled. Verify stored bytes and metadata before marking ready. A failed operation preserves the selected file for retry, with incomplete rows excluded from ready results and cleanup following the existing protected lifecycle. Make successful uploads available in the grid and picker without a full reload. [Supabase Storage access control](https://supabase.com/docs/guides/storage/security/access-control)

## Data and access

Add a migration under `supabase/migrations/` for the project model and guarded category deletion, after confirming the target has no equivalent project table. Store the project ID, required category foreign key, title, canonical YouTube URL and video ID, optional description, contribution, year and credits, display order, publication state, and timestamps. Use the existing Draft/Published convention, stable ordering, appropriate constraints and an index for category and order. The category foreign key cascades only to project records.

Enable RLS and grant the relevant roles only the required table and function permissions. Anonymous and non-admin reads get published project data only when the parent category is published. Active administrators can read and manage drafts through verified server actions and project policies. Use explicit grants and qualify database objects. Keep public read queries independent of administrator cookies, and preserve the existing category and media access rules. The guarded category deletion path checks the active-admin rule and exact current name even for a direct call. Close the ordinary authenticated table-delete path so it cannot bypass confirmation. [Supabase row-level security](https://supabase.com/docs/guides/database/postgres/row-level-security)

Refresh admin reads after successful mutations and invalidate affected category and project caches after writes, including previous and new paths on a category slug change. Preserve existing homepage invalidation when the category gallery changes. Regenerate the typed Supabase schema on the controlled stack. Reconcile the recorded baseline mismatch before any separate, authorized hosted migration, using the actual schema, policies, and history as evidence.

## Acceptance

Verify the homepage and original assets against their baseline. Exercise sign-in, Settings, confirmed logout, and protected routes. Cover initial loading and local pending states, responsive layouts, keyboard operation, form validation and retry, and dirty-form cancellation. In a category with multiple projects, verify exact counts, filters, creation and editing, saved order, draft isolation, preview, project deletion, and confirmed category cascade with media preservation.

Verify allowed, invalid, restricted, and unavailable YouTube cases and direct public URLs after changes. Test successful still and GIF uploads, invalid files, authorized versus unauthorized Storage requests, failed finalization and cleanup, metadata, and selection of both asset sources. Run the relevant SQL tests, Playwright checks, TypeScript, lint, and the production build. Use the acceptance-verify skill once after significant implementation to produce a short guide with expected results, evidence, and pending checks.
