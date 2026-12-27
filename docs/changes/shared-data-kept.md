---
bump: minor
---
**Changed**
- **A deleted page is not brought back by a save** — when someone deleted an On-Demand page while you worked on it, your save is refused and your change is kept (GIT-71).
- **Nothing is cut to fit a limit** — a page with more than 5,000 rows, 60 columns or 200 options is shown in full, and a save over a limit is refused with the count. Before, the rest was dropped without a message (GIT-72).
- **What two people add at the same time stays for both** — new built-in lists and new PI Review fields. Two changes that do not fit together are refused; before, one was lost (GIT-73).

**Fixed**
- **Each field needs its own label** — Setup per Epic names a blank or repeated label and does not save. Before, the field was dropped (EPS-13).
- **User Stories per Release Classification** — a value keeps up to 1,000 User Stories. Before, every User Story after the 20th was lost on save (EPS-14).

Review findings M03-001, M03-002, M04-007, M06-012, M06-013, M07-006; DF-1802…DF-1805; SM-905; TC-GIT-66…TC-GIT-68, TC-EPS-13, TC-EPS-14.
