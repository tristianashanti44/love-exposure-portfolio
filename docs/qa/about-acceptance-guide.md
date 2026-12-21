# About page acceptance

## Before testing

Use a disposable local Supabase stack with the About migration applied and an active CMS administrator. Prepare a still image and two test social URLs.

## ABOUT-01 — Edit and publish

1. Sign in and open About from the CMS navigation.
2. Edit the profile, choose a portrait, enter its alt text, and add two social links. Move the second link up.
3. Open both previews. Save a draft and reload the editor.
4. In a signed-out browser, open About from the portfolio. Verify the draft text is absent.
5. Publish and reload the public page. Verify the portrait, profile and link order. On mobile, check that the portrait sits above the details.

**Expected** — The editor restores the draft, and visitors see the edited content only after publishing. Optional sections disappear when empty.

**Result** — Partial. Chromium reached both previews, restored the saved draft, confirmed the signed-out page hid the draft biography, and displayed publish confirmation. The run stopped at a test selector that matched both saving and success messages. The selector was corrected. The final rerun and responsive assertions require the local Docker engine to finish starting.

## ABOUT-02 — Check access and uploaded media

1. Open the editor while signed out. Sign in with an account that has no administrator profile and try to edit.
2. As an administrator, upload a portrait and save it as a draft. Try its public media URL while signed out.
3. Publish and check that the portrait loads publicly. Try removing the referenced image from the Media Library.

**Expected** — Only an active administrator can edit. The uploaded portrait is private before publication, becomes readable after publication, and remains protected from deletion while referenced.

**Result** — Partial. The migration applied on a fresh local database. A SQL check verified anonymous visitors could read the published row, could not read the draft, and lacked update privileges. Chromium verified the signed-out editor redirect. The uploaded portrait lifecycle remains a manual check.
