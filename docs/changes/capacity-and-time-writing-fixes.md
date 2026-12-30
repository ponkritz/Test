---
bump: patch
---

Fixes in Time Writing, My Tasks, Team Capacity, Historical hours and Tool Validations, found by the independent review:

- Time Writing shows the default planned hours of a Task before you save it. After the actuals lock no month Task can be added (ACT-03).
- A month Task without an assignee counts for the owner of its Feature on every page (ACT-03).
- My Tasks counts the missing tasks of the month chosen in the app (ATM-23).
- With several current Sprints, Sprint check lets you choose (ATM-08).
- A template asks before it replaces a title or description that you typed (STT-07).
- Historical hours: dates follow the order of the sheet, and hours that are not a number are listed (HIS-02). A row with an unknown Epic No goes to the Epic of its stream (HIS-07).
- Broken standard hours, deductions and locked figures are named in Admin (SET-81). “Annual-Leave” fits the rule “annual leave” (CAP-46).
- The NPRA table shows all booked NPRA hours (CAP-13). Team Capacity says how many Tasks the Stream filter leaves out (CAP-81).
- Tool Validations says while the list is still read, and how many tools did not fit (TVL-02).
- DP: only ticked releases that you see are created (DPF-04).
