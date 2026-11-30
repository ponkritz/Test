---
bump: minor
---
**Changed**
- **Scrum Masters see Team insights** — after this update the Scrum Master role sees **Team overview, Pulse Check, PI Review and the KPI tracker** by default, so the Scrum Master can open PI Review and conduct the PI Review Meeting (product owner, decision D3). A roles file (`access.json`) saved before gets Team insights **for the Scrum Master only, and only where that role still has the former starting menu areas**; a Scrum Master whose areas were changed, and every other role, stay as set; nothing is removed. An Admin can untick Team insights for the role in Admin → People & access → Role rights. The People Manager keeps conducting (D4) (CON-150, MYD-05, PIR-180).
- **"Also save a copy to Git" for Download HTML in Conduct** — a tick box next to **Download HTML** in the meeting's Conduct footer, ticked by default; the copy is saved in Git only when it is ticked, and it is unticked and disabled with the reason where the copy cannot be saved (decision D5) (CON-151, PIR-47, PIR-188).

**Fixed**
- **Meeting settings saved at about the same time both survive** — Edit groups… and Edit meeting presentation… saved by two admins meanwhile now merge key by key instead of one change being lost (PIR-58; KB-201).
- **One bad value no longer refuses the PI Review form file** — a meeting presentation value that cannot be used takes its default with a note in the panel; the review form is still read (PIR-58; KB-202).
- **Ticking a release-based stream keeps the saved ones**, also a stream no longer in the list or written in another case (PIR-58; KB-203).
- **Meeting presentation help** says the sections are per person and that the dark title slide stays dark in print (KB-204, KB-205); PIR-100's contrast for the default Struggles colour corrected to 13.7:1 (KB-206); the meeting's slide scope has no fail-open default (PIR-181; KB-207).
- Accepted: the meeting presentation defaults are not stored, so a default changed in the code changes every team's deck (LIM-340).

DF-720…723, SM-440…442; TC-CON-110, TC-CON-111, TC-PIR-210…214; KB-200…208, LIM-340…343.
