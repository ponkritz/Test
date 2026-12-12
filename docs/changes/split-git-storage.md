---
bump: patch
---
**Changed**
- **Git storage code split by concern (internal, no change in behaviour)** — the one Git storage hook (`src/useGitStorage.ts`) is split into parts by concern: what is tracked of the shared files, the save queue, the planning data, the check for newer files, the shared setup files, the connection setup, the records, the PI Review Meetings and templates, the On-Demand page files, the row-file pages and locks, and the snapshots (`src/useGitTracking.ts` … `src/useGitSnapshots.ts`). The same files are read and written at the same paths with the same commit messages, in the same order; the parts loaded on demand stay on demand (GIT-15, GIT-17, GIT-18, CON-109, OND-31, RSK-05, DSC-01, SPD-33, NFR-08).

TC-GIT-46, TC-SPD-12, TC-CON-93, TC-STR-10.
