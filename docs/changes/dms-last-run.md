---
bump: minor
---
**Added**
- **DP milestone Sprints: Last run and Next run on this computer** — the panel in Admin → Streams → Bulk creation shows when the job last checked or ran in this browser or desktop app, who was signed in (display name) and its totals ("3 moved and closed, 1 IQOQ moved, 1 failed" or "Nothing due"), with **Show in Background jobs →**, and one sentence for the next run from the job's own rules ("Already checked today on this computer — next at the first fetch tomorrow", "Not on this computer: Automatic updates are Off", …). Kept in local storage only (`demand-planning-dp-milestone-last-run-v1`), never in Git or a backup (DMS-22, DMS-23).

DF-958, SM-541, LIM-492; TC-DMS-16, TC-DMS-17.
