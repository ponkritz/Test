---
bump: minor
---
**Changed**
- **Time Writing: an unsaved row has its own colour** — every row the Save button counts (hours that differ from the saved value, a row ticked to add) is amber over the whole row, in the light and the dark theme, and says **Unsaved**; the mark goes when the row is saved, typed back or unticked. On the screen only: not printed, not exported (ACT-39, ACT-40).
- **Time Writing: only the rows being saved are locked** — while a save runs, the rows it writes are read-only and say **Saving…**; every other row stays editable, and the page is no longer read-only as a whole. What is changed meanwhile is kept and saved with the next Save (ACT-41, ACT-42; changes ACT-06).
- **One save at a time** — while a save runs, Save reads "Saving…" and ＋ Add a new activity, Close Features, Close Tasks and Edit hours… are disabled, with the reason next to Save; nothing is queued (ACT-44).

**Fixed**
- **A row whose save failed keeps what was typed** — its hours and its tick stay, the row stays marked Unsaved, is named in the result and is written by the next Save; before, every typed value was cleared after a save (ACT-43, KB-250).

LIM-416, LIM-417, LIM-418; TC-ACT-32…TC-ACT-37 (TC-ACT-32 is UAT).
