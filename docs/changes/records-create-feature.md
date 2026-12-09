---
bump: major
---
**Added**
- **Create Feature from an improvement or an AI initiative** — the managers of improvements and of AI initiatives who may create work items set the **Epic for created Features** once per kind (the item ⚙ on the page, or Admin → Pages & reports → Risks, improvements, AI initiatives, with the Epic picker) and then use **Create Feature…** on an entry: the Feature under that Epic, titled like the entry, assigned to the person chosen, its Description the **Feature DoD** typed, the entry's description and "Created from Improvement <id> in the Demand Planning app", with one User Story per **action item** typed in the pop-up (the field **Action items (optional)**, the button **Create Feature and 3 action items**); Create Feature… is offered on open entries only — a closed improvement or a Stopped AI initiative is reopened first; writes go to dev.azure.com only (RFE-01…RFE-05).
- **The column Feature** — the created Feature's ID (a link), its State and "n of m closed" for its User Stories; once the Feature is Closed or Done the managers are offered **Close…** (AI initiatives: **Set to Stopped…**), which ends the entry only after they confirm (RFE-06, RFE-07). **↻ Read the created Features again** stands among the table's buttons on the one row of its controls, before Columns / density / Export (`DataTable` `actions`, UI-40, RFE-06).

**Changed**
- **Data format (breaking):** a kind's file holding the Epic or a created Feature is written as **schema 4**; an app version before this one cannot open it (LIM-500). Files without them are written as before (RFE-08).

UC-52, UR-49, SR-56, UI-40; DF-980…985, R-55, SM-550…553, LIM-500…503; TC-RFE-01…07.
