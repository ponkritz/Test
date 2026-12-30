---
bump: patch
---

Fixes in added streams, Windchill exports, DP milestones and the PI meeting, found by the independent review:

- Naming patterns, the Monthly pack setup and the PI meeting settings follow a renamed stream (STR-06).
- A Windchill export in another text format is read right, and any other file is refused (CON-30). A missing Name column is named (CON-71).
- The app asks before it replaces the data of an export (CON-108) and before it changes its Logic (CON-83).
- A deleted export can be read again after an error (CON-118).
- A DP milestone whose rows disagree on Done changes nothing (DMS-02). A run that could not read its data is tried again on the same day (DMS-21).
- Setup per Epic names what was saved when a part fails, and asks for a Feature DoD only on what you change (EPS-01).
- The save bar of Setup per Epic stays in view (EPS-01).
- The arrow keys work at once in the PI meeting (PIR-186).
- An emptied Long-running default is reported, not replaced (PIR-85).
