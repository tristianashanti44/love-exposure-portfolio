# Category ordering

Sign in to a test CMS with the category ordering migration applied and at least two categories.

1. Open Categories. Check that the heading and actions have room on desktop and mobile. Each card should end with a full-width red Publish or Unpublish button.
2. Select **Arrange order** with enough categories to overflow the row. Drag a category by its handle and hold it near either edge. The row should scroll so you can drop it farther along the list. You can also move categories with the arrow buttons.
3. Select **Cancel** and reopen the dialog. The original order should return.
4. Change the order and select **Save order**. Reload Categories and check the order. If both categories are published, check the public Works gallery too.

Chromium verified edge scrolling and dropping across an overflowing row on a narrow viewport with fixture data. The earlier two-category integration test passed for touch dragging, keyboard controls, Cancel, desktop dragging, and save after reload. The expanded database-backed check covers admin and public order after saving.
