---
bump: minor
---
**Changed**
- **DP milestone Sprints: Status Done is enough to close.** A PRD, SFV or DT User Story is now closed when its milestone's Status (DRPCStatus, DRfHStatus, DDTStatus) is Done, even without a date. With a date and a Sprint that holds it, the story is still moved to that Sprint first. Without a date, with a date in the future, or with no Sprint (or several) for the date, it is closed where it is, not moved, and the column and the job name the reason. IQOQ is unchanged (DMS-02, DMS-05, DMS-06).

DF-858, DF-860; TC-DMS-02, TC-DMS-04.
