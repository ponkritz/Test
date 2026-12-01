---
bump: major
---
**Changed**
- **The shared planning data is one file per part** — Git storage keeps the planning data as seven JSON files in the folder `setup/` next to the configured data file: `people.json`, `capacity.json`, `baseline-rules.json`, `release-scopes.json`, `setup-links.json`, `table-defaults.json` and `release-sources.json`, each with a small header (`"schema": 1, "part": …`) and sorted, indented JSON, so a Git diff shows exactly what changed. The same data, normalisers and rules as before (GIT-41, GIT-03, GIT-14).
- **Moved once by the first Save to Git** — the first save after the update writes all seven files in one commit (refused as a conflict when someone else moved first or the single file changed meanwhile) and says so in Background jobs; later saves commit only the files that changed, so a People change saves only `setup/people.json` and two people saving different parts no longer conflict. The app reads the part files once one exists (a missing one loads as empty and is named in the Git storage notice) and the single file only before the move (GIT-42…GIT-44). No token or PAT ever lands in a part file (GIT-45).
- **What older apps see** — `planning-data.json` is never written again and stays in the repository unchanged: desktop and web apps older than this version still open and read it, but see the planning data as it was at the move, and a save from them writes only that old file, which this version no longer reads. Update every computer (Force Update, the desktop updater); a later release removes `planning-data.json` (LIM-380, OI-23). The desktop app reads no Git file itself, and the JSON backup, snapshots and exports are unchanged.

DF-757, DF-758, SM-453; TC-GIT-39…TC-GIT-44 (TC-GIT-42 UAT); LIM-380, OI-23.
