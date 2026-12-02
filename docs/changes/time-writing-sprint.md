---
bump: minor
---
**Added**
- **Time Writing items in the current PI + Sprint** — a new Time Writing story and month Time Writing Task (every page: New Feature and Complete children, bulk Create Features, Time Writing, ＋ Time Writing Task) are created in the PI + Sprint current on the day they are created, as operational details, and are not moved later; the Edit form still keeps their iteration. Without a current Sprint (iterations unreadable, no Sprint around today) they go to the project root as before and the result says so (BKL-60; BKL-28, BKL-14 and BKL-56 changed).
- **Move Time Writing items to the current Sprint** — Sprint check shows how many of your open Time Writing stories and month Tasks of this month and later are still at the project root and moves them once to the current PI + Sprint, after a pop-up naming the items and the Sprint, as a background job (Iteration Path only; needs the right to move items to another Sprint) (BKL-61).

**Changed**
- **Time Writing items are not counted as work** — Sprint check (Move to current PI + Sprint and the State checks) and Backlog Health (In older Sprints, Unassigned and their counts) leave Time Writing stories and month Tasks out (ATM-33, CON-152).

DF-765, DF-766, SM-458; TC-BKL-49, TC-BKL-50, TC-ATM-26, TC-CON-112.
