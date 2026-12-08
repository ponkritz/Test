---
bump: major
---
**Added**
- **A list for the title of risks, improvements and AI initiatives** — in Edit fields…, Edit… on the title now offers **Type: Text (one line) or Adaptive dropdown**; as an Adaptive dropdown the title gets **starting values** (＋ Add value, ↑ ↓, Remove; up to 200 of up to 80 characters) entered in Settings. The Record pop-up and Change… offer the titles recorded before, then the starting values; a person picks one or types a new title, which is offered to everyone after the save. Nothing is pre-filled; titles recorded before are left as they are, and the page filters by the title too (RCF-15).
- **The title's values never change titles** — renaming or removing a starting value, or changing the title back to Text, only stops offering it; no entry's title is changed or deleted and Save to Git asks nothing for it (RCF-16).

**Changed**
- **"Risk category"** — the default name of the risks' title field is now Risk category (was Risk): the form, the page's column and export, the field list and the Risks slide use it while the risks' fields were never saved. Fields of risks already saved to Git keep their name — a manager renames it in the Name box of Edit… on the title. Record Risk, the page Risks and the Risks slide keep their names (RCF-17).

**Breaking**
- **Update every web and desktop client first**: once a kind's title is an Adaptive dropdown, v16.0.0 and older cannot open that kind's file — they record and change nothing in it and write nothing over it (LIM-492). A title left as Text is written as before.

DF-958, DF-959, DF-960, SM-541, R-51, LIM-492; TC-RCF-12, TC-RCF-13, TC-RCF-14, TC-RCF-15.
