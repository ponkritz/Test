---
bump: minor
---
**Changed**
- **Time Writing: an unsaved row has its own colour** — every row the Save button counts (hours that differ from the saved value, a row ticked to add) is amber over the whole row, in the light and the dark theme, and says **Unsaved**; the mark goes when the row is saved, typed back or unticked. On the screen only: not printed, not exported (ACT-39, ACT-40).
- **Time Writing: only the rows being saved are locked** — while a save runs, the rows it writes are read-only and say **Saving…**; every other row stays editable, and the page is no longer read-only as a whole. What is changed meanwhile is kept and saved with the next Save (ACT-41, ACT-42; changes ACT-06).
- **One save at a time** — while a save runs, Save reads "Saving…" and ＋ Add a new activity, Close Features, Close Tasks and Edit hours… are disabled, with the reason next to Save; nothing is queued (ACT-44).

- **Time Writing asks before unsaved changes are lost** — with unsaved changes, opening another page, changing the month or the person, starting View as and Take the tour ask **Discard the unsaved Time Writing changes?** (Keep editing / Discard changes). In a browser, closing or reloading the tab brings the browser's leave warning; the desktop app does not ask yet when its window is closed, reloaded or updated (LIM-420). A save that runs goes on in the background; a row of it that fails after Discard changes does not keep its hours and is named in Background jobs (ACT-45, ACT-46, ACT-47, ACT-49, ACT-50, ACT-51; closes LIM-417).

**Fixed**
- **A row whose save failed keeps what was typed** — its hours and its tick stay, the row stays marked Unsaved, is named in the result and is written by the next Save; before, every typed value was cleared after a save. A Task that was added but whose hours failed is counted as added and named "Task #… added, its hours not saved" (ACT-43, KB-250).
- **Typed hours and ticks no longer carry over to another month or person** — a change of the month or the person starts Time Writing anew and empty (also the result message, the Leave to add fold, the suggestions filter and Close Features / Close Tasks); before, a row ticked in one month showed ticked in another and Save would have added it there (ACT-48, KB-251).

LIM-416, LIM-418, LIM-419, LIM-420…LIM-423 (LIM-417 closed); TC-ACT-32…TC-ACT-45 (TC-ACT-32 and TC-ACT-38 are UAT).
