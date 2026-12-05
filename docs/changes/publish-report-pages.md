---
bump: minor
---
**Added**
- **Publish a report page as interactive HTML** — Team Capacity, Team overview, the KPI tracker, each stream's Release page, Snapshots and Backlog Health each have **Publish interactive HTML…** in their page actions: one offline file, in the same viewer as the On-Demand files, with the page's KPI tiles and its tables as shown (the rows after the page's and the table's filters, with their Total rows; Team overview's tables as their text is shown); charts are not redrawn (UR-39, SR-46, PUB-01, PUB-04…PUB-06, PUB-11, PUB-12, PUB-15; LIM-402).
- **Who publishes** — a new permission *Publish report pages as interactive HTML* (permissions 12), by default Tool Owner, Admin, Product Owner and Scrum Master, on the pages they can see; an older `access.json` gives it to those of the four roles it lists (PUB-02, PUB-03).
- **People's figures** — on pages with figures per team member the publisher chooses **Totals only** (default: only a table's Total row; Team overview's person rows left out) or **By team member, with names**, and **Hide figures from fewer than 3 people** (ticked by default) (PUB-07…PUB-10; LIM-403, LIM-404).
- Report pages are published now only — no schedule (PUB-13, LIM-401).

**Fixed**
- An `access.json` of permissions 2 or later no longer gives a right added in a later version to a role the file does not list (CON-103: a role missing from the file still has no rights).

Validation: TC-PUB-01…06 (TC-PUB-06 UAT, E2E `publish-report-page.e2e.mjs`); DFMEA DF-800…DF-803; security SM-473; known issues LIM-401…LIM-404.
