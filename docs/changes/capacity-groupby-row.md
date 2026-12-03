---
bump: minor
---
**Changed**
- **Team Capacity: Group by on the filters' line** — on **Team workload** the filters are the table's own toolbar and **Group by** (then by, Expand all / Collapse all) follows **Reset filters** on the same line, wrapping on narrow screens, instead of a row of its own; choices, subtotals, saved views and Export are unchanged. Built once into the shared table for any table with Group by only and its own filter bar; the On-Demand tables and the member's Time Writing table (no filter bar) keep their Group by row (UI-37, CAP-66, CAP-80).
- **Team Capacity groups by Role, then Region by default** — Team workload opens grouped by Role and within it by Region, each group with its subtotals and open; a grouping you or a view for everyone chose, also **No grouping**, is kept and wins; Reset layout goes back to Role / Region (CAP-80, UI-37).
- **Team Capacity: no Product owner filter** — the filter is removed (it narrowed the planned and actual work to the streams of the chosen Product Owners' Epics, never the capacity); use the Stream filter. The Product Owner filter of PI Review, Release Details and Team overview is unchanged (CAP-66, CAP-72, PIR-69).

DF-783; TC-UI-33, TC-CAP-37, TC-CAP-50, TC-CAP-51; UI-STANDARDS §5, §7, §12 (product owner, 3 Dec 2026).
