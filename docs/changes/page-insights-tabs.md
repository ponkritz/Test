---
bump: minor
---
**Added**
- **Tabs on an existing page** — a page's ⋯ → ＋ Add tab… adds a tab with its own name and page type (a table, a Table (Query) or an On-Demand Dashboard, kept as a hidden page with the page's co-owners); ⋯ → Tabs… renames, reorders and removes tabs. The tabs are saved in the page's file in Git; files without them load as before, and tabs an older app version dropped are named with Put the tabs back (PGB-33…PGB-35, PGB-37, PGB-38; LIM-398).
- **＋ Add insights** — on a page's ⋯, choose the page the insights go to, then build the block in the dashboard block editor: a dashboard gets the block, a table page gets it in its Insights tab (PGB-36).
- **Charts on Team Capacity** — the Tool Owner and the roles allowed to build dashboards add KPI tiles and charts over the Team workload rows (with its filters) and arrange them on the page — moved and sized for everyone, saved in `dashboards/builtin-teamcapacity.json` (PGB-39).

**Fixed**
- **The Add page pop-up stuck on "Saving to Git…"** — a start file the app cannot read is named before anything is saved, every way out of the save clears the busy state, and Close leaves a save that goes on in Background jobs (KB-244; PGB-32). Every GitHub request without an answer is given up after 2 minutes and said in plain words (GIT-46).

DF-788…DF-793, SM-470…SM-472; TC-PGB-24…TC-PGB-30, TC-GIT-45.
