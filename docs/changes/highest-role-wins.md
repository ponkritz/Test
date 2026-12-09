---
bump: minor
---
**Changed**
- **The highest access applies for a person with several roles** (product owner, 9 Dec 2026: "Highest role / Access should be applied") — a person gets every menu area and action that **any** of their roles allows; a role's **Deny** now removes a right only when **none** of the person's roles allows it (before, any role's Deny won). A Tool Owner who is also a Team Member therefore keeps editing the fields of risks (the **Fields of risks** row in the Risks page ⚙) when Team Member denies *Risks: change, close, reopen and remove anyone's risk*. A person with one role and the default role (email not listed) are unchanged; access.json is read and written as before (CON-94, CON-104, CON-130).
- **Role rights says so** — the text above the matrix says that a person with several roles gets the most any of them allows and that a Deny applies only when no other role of the person allows the right; **Check access** names a Deny that does not apply ("Allowed by Tool Owner. The Deny of Team Member does not apply: another of their roles allows it.") (CON-94).
- **Admins: review your Denies.** A Deny is no hard block any more for someone who holds another role that allows the right; to withhold a right from a person, take it from (or deny it on) every role they hold (LIM-510).

DF-1000, DF-112; R-60, SM-570, SM-76, SM-502; LIM-510; TC-CON-58, TC-CON-90.
