---
bump: minor
---
**Fixed**
- **A regional holiday is not leave** — a holiday (or common-activity) Feature under the Team Holidays and Training Epic is never a person's leave Feature, even when its story or Task is assigned to them: Time Writing no longer offers PTO, Training, Sick Leave and Unplanned Leave under it, and a Feature mapped as holidays is never suggested as a missing month Task. The holiday's Task in Your activities reads **Public holiday**, its hours are changed only under Holidays (Edit hours…), and it is taken off the capacity once, as the region's holiday. The Leave and training rows are now rows of the Your activities table, so their hours sit under Planned (h) and Actual (h) (ACT-31, ACT-30, ATM-24, ATM-27; KB-242).

**Changed**
- **A User Story or Task under your own Feature of Team Holidays and Training** — Add a new activity → User Story and Task offer the Team Holidays and Training Epic and your own Feature under it (never a holiday Feature or someone else's); the form says to name the type in the title. Time Writing task and Feature keep leaving the Epic out (ACT-32, ACT-04).
- **Leave, training and holidays as a section of their own** — in Your activities a divider "Leave, training and holidays" follows the work rows; every leave, training and public holiday row of the month (and the rows to add) sits below it whatever the sort, drawn in the opposite theme — dark rows on a light page, light rows on a dark page — with the app's own colour tokens. Export follows the same split: the work rows first, then the absence rows (ACT-33).

DF-784, DF-785, DF-787; TC-ACT-26, TC-ACT-27, TC-ACT-28.
