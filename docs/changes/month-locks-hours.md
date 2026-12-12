---
bump: patch
---
**Fixed**
- **Month locks enforced where hours and Tasks are written** (independent review 12 Dec 2026, theme T3; KB-274) — the planning and actuals locks of a month were checked only by the Edit form: ＋ Time Writing Task could write 40 h Original Estimate and 8 h Completed Work into a month locked for plan and actuals, New Feature / Complete children wrote Completed Work into an actuals-locked month and the setup's default estimate (also DP / IOCC bulk) onto Tasks of a planning-locked month, and Time Writing saved an emptied hours field as 0 h into a locked field. Every writer of a month Task's hours now runs the Edit form's lock check at the moment of the write, with the same reason ("Original Estimate of a month Task is locked (planning has locked for the month). Unlock the period in Settings to change it." / "Completed Work is locked (actuals have locked for the month). …"); typed hours for a locked month are refused before a Task is made; a Task made after the planning lock gets no default estimate; Time Writing refuses an emptied locked field (MON-25; changed MON-14, MON-20, MON-22, BKL-28, BKL-32, BKL-56).

DF-1072, DF-08, SM-621; TC-MON-11.
