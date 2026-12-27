---
bump: minor
---
**Changed**
- **No shared settings change in View as** — month locks, capacity settings, naming patterns, design defaults and Lock figures cannot be changed while you view as someone else. Before, such a change was kept and saved to Git later under your name (CON-265).
- **Only the Tool Owner removes all connections** — Back up and remove all connections… needs “Change the stream mapping” (CON-266).
- **A Windchill export is replaced only with the right** — ↻, Upload latest export… and the setup of an export need “Import Windchill exports”. Without it they are greyed out, with the reason (CON-267).
- **The desktop app asks before a new Windchill host** — the first fetch asks once per host. Choose Allow only for your company's Windchill (CON-268).

**Fixed**
- **An unreadable file in Git is never written over** — a save over a broken or newer file is refused and kept with Retry. Before, it replaced the whole file (GIT-70).

Review findings M02-002, M02-004, M02-005, M04-010, M05-110, M06-009, M08-009, M09-001; DF-1798…DF-1801; SM-903, SM-904; TC-CON-171…TC-CON-174, TC-GIT-65.
