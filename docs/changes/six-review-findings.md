---
bump: patch
---

Six findings of the code review are fixed. **Two of them change numbers you know**: the available hours in Team Capacity and the closed Features in the PI Review Meeting.

- **Team Capacity takes off all leave**: sick, unplanned and other leave lower the available hours, as PTO did. A new column **Other leave (h)** shows them, and the tile **Leave (h)** adds PTO and other leave (CAP-65, CAP-66).
- **Month not finished**: the actual status and the Actual work tile of a month that still runs say so (CAP-84).
- **Finished Features in the PI Review Meeting**: Resolved and Completed count as closed, as Closed and Done do and as Pulse Check counts them (PIR-51, PIR-85, PIR-197, PIR-295, PIS-19).
- **Moved out of the PI**: a Feature counts as moved out only when it was in the PI after the PI started. The job result says how many left before (PIR-91, PIR-93).
- **The latest review**: an edited review counts by its edit date, the date the page shows (PIR-07, PIR-34, PIR-38).
- **Mark as left**: "Also remove their app access" is no longer ticked for you (CAP-59).
