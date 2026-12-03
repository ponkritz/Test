---
bump: minor
---
**Changed**
- **Historical hours on Team Capacity** (product owner, 3 Dec 2026: "Add Historical Data into Team Capacity") — Team Capacity counts the imported Historical hours by the rule of the report pages: a month before the cut-off shows the imported planned and actual hours, leave and holidays (Azure DevOps Time Writing Tasks of that month left out), a month from the cut-off on Azure DevOps only — never both. The people of the history are listed for those months (also someone who has left, with the profile from People); imported Expected hours count as planned work, so the person is not flagged Planning not updated; a member's imported rows read "(Historical hours)" without a link; the intro and ⓘ name the source (CAP-79, HIS-05).

DF-780; TC-CAP-49.
