---
bump: patch
---

Fixes in the dashboards, Pulse Check, Backlog Health, the Close pop-up and the tables, found by the independent review:

- A dashboard says that it is still reading, instead of “no blocks yet” or “no longer there” (DSH-03).
- The Year list of a dashboard offers the years of every source (DSH-07). A Status filter also narrows a block that hides the status (TVL-26).
- Hours that were never recorded are empty, not 0 (DSH-16).
- A dashboard is read only while you view as someone else (CON-92).
- A row that someone else deleted in Git is not made again by your save; the app says so (OND-28).
- Before the first working day of a month, nobody is shown as behind the plan (CAP-125).
- Pulse Check offers the running quarter, half-year and year from their first month, and says when the period is still running (QV-50).
- The Close pop-up names the items of other people that a tick on the parent includes, and a cleared hours field counts as 0 (BKL-58, BKL-59).
- Backlog Health no longer lists removed Features, and says why the Sprint dates are missing (CON-40).
- An upload skips hidden sheets (OND-105). A name that two people have asks for the email (DPF-06).
- The tabs of Pulse Check, Backlog Health and the dashboards work with the arrow keys (UI-44).
