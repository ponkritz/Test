---
bump: minor
---
**Fixed**
- **Content / Model Releases: Windchill releases in the month of their documents' Last Modified, as for S&S IT** — a Last Modified written with a time-zone name ("2026-10-02 09:15:23 CEST", "… UTC", "… GMT", "+01:00"), a two-digit year ("10/5/26 9:15 AM", "01-Oct-26"), year first with slashes or dots ("2026/10/01 09:15"), a leading weekday or Java's "Thu Oct 01 09:15:23 UTC 2026" is now read, as written (the day is never moved), so those model releases are counted in their month on the Releases table, the tile, Pulse Check and the Monthly pack. The same reading applies to S&S IT, ECP and every other Windchill export (one date column per export, unchanged; every value read before reads the same) (CMR-13, CON-71; KB-254).
- In a month without any release the page keeps its tabs (Windchill documents included), and "Show: All months" is offered also without the Azure DevOps data (CMR-13).

**Added**
- **Windchill documents tab: "Dated by" and undated documents** — the tab says which column dates the documents ("Dated by: Last Modified") and warns "n documents without a readable Last Modified date: not counted in any month — for example “…”" (or that the export has no date column); ⓘ What was counted names the column and the number (CMR-13).

DF-969; TC-CMR-13.
