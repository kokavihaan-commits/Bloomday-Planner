# Decisions, assumptions and open ends

## Not verified, or unfinished
- The app was built from the written spec. The reference's public page was only viewed at the end, to compare the general style and feature list. Nothing was taken from it.
- **Sync has not run against a real Supabase project.** The engine is tested with two simulated devices and a fake server; the SQL, email sign-in and network layer are written but untried. Treat it as beta and export first.
- **Tested in Chromium only.** Safari and Firefox should work but were not checked, nor were real phones, installed-app mode or a screen reader. Long-press dragging was not tested on a touch device.
- Opening the sync email link on an iPhone signs in Safari, not an installed home-screen app.
- Unsaved edits in Settings > Weekly schedule are lost if you go to another page without pressing Save week (closing the tab does warn).

## Weekly schedule
- Pasting mid-week fills today onward. Earlier days of that week stay empty, because changes never touch the past.
- Editing a block closes the old version yesterday and starts a new one today. Today's tick and XP follow it. If a block is removed, today's tick for it goes too.
- A line that cannot be read is kept as Anytime **and** listed under "Check these". Lines above the first day name need a day before saving.
- `7 Wake up` is read as a time but flagged. `5-6 km`, `20 pages` and similar are not times.
- `Sun cream shopping` (a day-like word, no colon, no time) is read as Sunday but flagged. `Daily standup` and `Weekend trip` stay titles.
- `6am gym, 8am school` on one line becomes two blocks only if every part starts with a time.
- With no am/pm and no later match that day, the first-line rule is used and the block is flagged.
- In a day tab, another day's name is flagged and never moves lines to that day.
- "Copy this day to…" replaces the target days.
- Dragging a schedule block in the calendar changes its time only; to change its weekday, edit the week.
- A block that crosses midnight is drawn to the bottom of its own day. After midnight, "Now" looks at the new day only.

## Today, tasks and top three
- Ordinary to-dos **do** follow you until done, labelled with their day. Schedule blocks never do.
- Quick capture files a to-do for today unless it has a date. `friday` always means a later day, never today. A time with no date that has already passed means tomorrow.
- Tasks with no day live in the calendar's Plan tray.
- Top three can hold to-dos or schedule blocks.

## Habits, XP, streaks
- A day is active if it earned any XP. The same forgiving rule (7 active days earn a day off) applies to each habit's own flame.
- XP: habit 10, to-do or block 5, journal page 10, mood 3, sleep 3, breathing 5, pages logged 5, book 25, milestone 10, goal 50, no-spend day 5, weekly reset 20. Undoing removes it. Trophies stay once found.
- Tapping a number habit adds 1, or 5 when the target is 20 or more. "..." sets an exact amount.
- A timer stops at the target; past the target it runs for up to three more hours.
- Changing a target can change today, never earlier days.
- Deleting a habit removes its history and XP, after a warning. Archiving keeps both.
- Life balance covers the last seven days, counting each habit from the day it was added.
- Choosing habits in onboarding sets the linked widgets: water, library, breathe, sleep, money. Skipping leaves everything on.

## Money
- Purchases in another currency are kept and shown, but left out of totals: there are no exchange rates offline.
- Spending on a no-spend day removes the no-spend entry.

## Other
- Weekly reset priorities become to-dos on the first day of next week.
- "2026" and "2027" are fixed labels, as the spec wrote them.
- The vision board keeps a separate arrangement for phones.
- Photos are shrunk (longest side 1100 to 2000px) before saving. The original is not kept.
- The photo overlay is as light as it can be while text stays at AA contrast on any photo.
- Custom accent colours are nudged for text use until they are readable; the exact colour is used for fills.
- Sync: the newest edit of a row wins. On first sign-in, the account's data wins and this device's extra rows are added. "Delete all data" while signed in deletes everywhere.
- Vision board and calendar drags have button or form alternatives; so do the water level and sleep moon.
