---
bump: minor
---
**Added**
- **PI review reminder** — when a PI is about to close (10 calendar days before its end date in Azure DevOps by default), everyone with Features assigned to them that are still Not reviewed on My PI Review for that PI gets a pop-up each time they open the tool ("3 Features to review for PI 26.4", Later / Open My PI Review) and a notice on every page, until their reviews for that PI are written; it stops after the PI's end date and shows nothing while the count is not known (PIR-214, PIR-215, PIR-216).
- **Review reminder days** — the Scrum Master and the Tool Owner set the number of days (1–60) on Admin → PI Review setup → Review start, saved to Git with the PI Review form setup; an app before this version drops the value when it saves the form setup, so update everyone with Force Update (PIR-217, LIM-522).

DF-1030, DF-1031, DF-1032, SM-590; LIM-520, LIM-521, LIM-522; TC-PIR-292…TC-PIR-298.
