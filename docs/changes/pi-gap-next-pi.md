---
bump: patch
---
**Fixed**
- **Moves to between two PIs** (product owner, 10 Dec 2026) — when the last PI has ended and the next PI is dated later in Azure DevOps (PI 26.4 ended 11 Dec 2026, PI 27.1 from 10 Jan 2027), Moves to in Write review… (PI Review, My PI Review), the bulk review and the Close pop-up is now that next dated PI, from the dates, with the line "Between PIs — from the Azure DevOps dates." and no warning; before, the form said the PI dates were missing and suggested a PI by number. The number fallback and its warning stay when no later PI has dates, an undated PI lies between by number, or two PIs hold today; "PI Review starts from" still applies (PIR-25, PIR-18, PIR-33; KB-270, LIM-101).

DF-315; TC-PIR-309.
