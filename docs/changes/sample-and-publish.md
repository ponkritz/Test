---
bump: minor
---
**Changed**
- **No work email in a published page** — an interactive HTML file no longer holds the work email of the people who added or changed a row. Files published before still hold it: publish the page again and delete the old file (OND-213).

**Fixed**
- **The sample stays the sample until real data replaces it** — choosing another connection, or a fetch that fails, no longer opens saving with sample data loaded (SMP-09).
- **No sample person reaches Git** — the people of the synthetic sample are never saved to Git and go with the sample. Before, they stayed after the first refresh and could be saved for everyone (SMP-10).

Review findings M01-006, M01-007, M08-001: no Critical finding of the independent review is open now. DF-1810, DF-1811; SM-908; TC-SMP-05, TC-OND-216.
