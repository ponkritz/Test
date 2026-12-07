---
bump: minor
---
**Added**
- **DP milestone Sprints** (preview, **Off by default**) — for each DP release the app can keep the milestone User Stories under the release's Feature on the Time Writing connection by itself: when **PRD** (DRPC), **SFV** (DRfH) or **DT** (DDT) is Done, its User Story (e.g. "PRD : Review of Deliverables (…)") is moved to the Sprint whose dates hold the done day and closed; every **IQOQ** story is only moved, to the latest of those Sprints, for a person to verify and close. Only New or Active stories are changed, a story with open Tasks is moved but not closed, and a release or story that is not clear (no or two Features, no or two stories, different done days, several Sprints) is skipped with the reason — nothing is written on a guess (UC-45, UR-42, SR-49, DMS-01…DMS-09).
- **The switch and the preview** — **Admin → Streams → Bulk creation → DP milestone Sprints**: Automatic updates On / Off and an optional day "Only milestones done on or after", shared and saved straight to Git by the roles with *Stream options*. Off writes nothing and shows the totals with **Show the list**; switching On is confirmed with those totals (DMS-14…DMS-16).
- **Who it runs for** — as the background job **DP milestone Sprints**, without a button, for a person whose roles allow *Change the state*, *Move to another Sprint or PI* and the new right **DP milestone Sprints** (by default Tool Owner and Admin; the roles file is now written as permissions 13), after each fetch, each story once per page load; never with the sample, in View as, for a read-only role or without Git storage. The milestone dates are only read (the DP server may be on-premises); every write goes to dev.azure.com through the existing State / Iteration Path change. Background jobs names every story moved, closed or failed, and each changed story gets an audit entry (DMS-10…DMS-13, DMS-17, DMS-19).
- **Release Details → DP: the column Milestone User Stories**, after Milestones — per milestone the story's number, State and Sprint and what is due or why it is skipped; searched and exported with the table (DMS-18).

**Changed**
- **A date between two Sprints uses the last Sprint before it** — for the milestone User Stories (DMS-05) and for **Sprint from** when a DP release's Feature is created (EPS-10): a date in a gap, such as the days in December without a Sprint, gives the last Sprint that finished before it, with a note; a date inside a finished Sprint still keeps the default Sprint on creation. Only User Stories, never the Feature.

**Known limits**
- Not yet run against a live Azure DevOps organisation: a process rule may refuse a close or a finished Sprint, which is then reported per story (LIM-431). The column is text without links (LIM-432); Show the list cuts long lines unless Wrap text is ticked (LIM-433); creation's rule for a date inside a finished Sprint is unchanged (LIM-435); the plan is shown only where the Time Writing PAT is, and the job needs Git storage (LIM-436).

DF-856…DF-878, DF-391; R-45, R-02, R-03; SM-486…SM-491, SM-280; LIM-431…LIM-436; TC-DMS-01…TC-DMS-13, TC-EPS-08
