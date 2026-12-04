---
bump: minor
---
**Team Capacity**
- Two status columns instead of one Status (CAP-84): **Plan status** — No capacity, Planning not updated, **Planning not completed** (planned work above 0 h but below a share of the available hours, 50 % by default), or Overloaded / Balanced / Capacity by the plan utilization — and **Actual status** — No capacity, Actuals not updated (in its window, CAP-82), or Overloaded / Balanced / Capacity by the actual utilization (actual work ÷ available hours).
- New setting **Planning not completed below (% of available)** in the Utilization bands (Admin → Capacity & time, or the ⚙ on the Actual work tile); a whole number 1–100, 50 by default and for settings saved before.
- One **Status** filter with Plan and Actual options; Group by offers Plan status and Actual status (a saved grouping by Status groups by the Plan status); Export and the page's Insights carry both (CAP-80, CAP-81, CAP-82, PGB-39).
