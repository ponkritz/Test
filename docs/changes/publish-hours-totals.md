---
bump: minor
---
**Changed**
- **Time Writing hours in a published dashboard, as totals without names** — Publish interactive HTML… of an On-Demand Dashboard now publishes its blocks over the Time Writing hours **only as totals by stream, Feature and month**: the file holds the summed hours those blocks show, never a person's rows, and no team member, region or role. A block by team member, region or role (or filtered by them, or an Average), one whose settings name a team member, and every hours block when the publisher ticked a team member, region or role in the filter row are left out; the pop-up and the file's header say which and why, and that the hours are published as totals without names. Blocks over a Tool Validations list are now named as such in the notes (product owner, 3 Dec 2026, option 2; OND-143, OND-92, DSH-16).
- **Small groups hidden** — a figure of the Time Writing hours that comes from **fewer than 3 people** (a name and its work e-mail count once) is published as **"fewer than 3 people"** and its hours are not in the file; every total that includes one — a row, column or grand total, a sub-total, a KPI tile, a share — reads the same, so it cannot be worked out by subtraction, and charts leave it out instead of drawing 0 (product owner, 3 Dec 2026: "Hide under 3 people"; OND-143).
- **Sample hours refused** — while the synthetic sample is loaded, blocks over the Time Writing hours are not published; the pop-up and the file say so (product owner, 3 Dec 2026: "Refuse sample hours"; OND-143).

DF-781, SM-141, SM-464, R-41, LIM-60; TC-OND-144.
