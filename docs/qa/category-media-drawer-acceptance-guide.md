# Category media drawer

1. Sign in to the CMS and open **Add category**. Enter a name, then choose **Select media** under Category thumbnail.
2. Search for a known filename and switch between library assets and uploads. The grid should show matching thumbnails and an empty state when none match.
3. Choose **Upload new media** and select a JPEG, PNG, or WebP. The new thumbnail should appear selected in the category form, and the category name should still be there.
4. Open the hover media picker and choose **Preview GIF** on one item. Check that the GIF plays and that **Stop preview** stops it. The thumbnail picker should offer still images only.
5. Repeat on a narrow screen. Search and upload should remain visible while the results scroll. Check that Back returns to the form.

An invalid upload should leave the form data and media selection intact. A completed upload should also appear in the Media Library.
