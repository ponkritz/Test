---
bump: minor
---
**Added**
- **PI Review Testing (preview)** — a new page under Data Insights, right after PI Review and marked **Preview**, to try a shorter quality PI review beside the existing PI Review Meeting, which is unchanged: nine slides for a chosen PI, one question each with at most three figures taken from what the meeting already works out (or **Not available** with the reason, never invented), Quality health shown as not in the tool yet, the top themes of Learnings and Struggles, the open risks with **Record risk…**, the open improvements and AI initiatives with **Create Feature…** and **Record improvement…**, up to three focus areas and an action list; each question slide ends in an **Action** box. **Save to Git** keeps the Actions, focus areas and action list in a file of their own per PI, `pi-review-testing/PI-<pi>.json`, display names only (PRT-01…PRT-14).
- **Who sees it** — a new menu area in Admin → Role rights, "PI Review Testing (preview)", for Tool Owner, Admin and Scrum Master by default; `access.json` is now written with `permissions` 15, and an older file gives the page to those of the three roles it lists (PRT-01).

DF-1050, DF-1051, DF-1052, R-62, SM-610, SM-611, SM-612; LIM-540…LIM-544; TC-PRT-01…TC-PRT-11.
