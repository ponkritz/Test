---
bump: patch
---

**Eight bugs of the independent review are fixed.**

- **Row locks** — a lock file that cannot be read now holds the row for one timeout, and someone else's lock is taken over only when it is old enough on GitHub's clock, not on your computer's (OND-35).
- **Digital Platform dates** — a milestone date picked in India or Europe no longer lands one day early in Create Features, story Sprints and milestone Sprints (DPF-14, DMS-02).
- **Upload Excel** — long whole numbers keep every digit, and large or very small numbers no longer appear as 1E+21 (OND-105).
- **Projects without a PI level** — with Sprints right under the project, New User Story and ＋ Task find today's Sprint (NAV-59).
- **Assign an unassigned Other view** — two admins can no longer give the same view to two people (CON-122).
- **PI Review** — a review counts also when the PI is named "Program Increment 26.4" (PIR-49).
- **Monthly pack** — pictures and objects linked from outside the PowerPoint template are removed from the pack and named at upload; hyperlinks stay (PCK-08).
