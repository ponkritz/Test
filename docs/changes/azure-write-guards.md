---
bump: minor
---
**Changed**
- **No overwrite of a newer change** — a State, Sprint or hours change is refused when someone changed the item in Azure DevOps meanwhile. The result names the item: refresh, then try again. The hours of a closed Task cannot be changed from any page (ATM-36, ACT-18).
- **No Feature made twice** — Create Features looks for the title under the Epic in Azure DevOps first, and runs one job per Epic at a time (DPF-19).
- **No Feature under a Removed or Cut Epic** — the pop-up names the Epic and creates nothing (DPF-20).

**Fixed**
- **PI / Sprint** — Create Features no longer chooses the first of several open Sprints: choose it yourself (DPF-04, CNB-02).
- **Close Feature** — the pop-up shows which items cannot be closed from the app, and why; nothing above them can be ticked (BKL-39).
- **Bulk creation Epic** — an added stream like Interoperability or Content has its own, no longer the built-in stream's. Set it once in Admin → Streams → Bulk creation; until then its Create Features is disabled (STR-04).

A Cut User Story is no longer offered when a Feature moves to another PI.

Review findings M01-001, M01-003, M01-004, M04-006, M05-005, M05-006, M06-001, M06-002, M06-003, M06-005, M06-008; DF-1796, DF-1797; SM-902; TC-ATM-29, TC-DPF-20.
