---
bump: patch
---
**Fixed**
- **The PI Review Meeting writers no longer save on the cached roles file** — the meeting file, its slide arrangement and the two PowerPoint templates (the meeting's and the Monthly pack's) are saved to Git only once this Git storage's access.json has been read in this session; with only the copy kept in the browser from an earlier visit, or after a failed read, they are refused with "Not saved: the access roles (access.json) have not been read from Git storage …" instead of using rights that may have been removed (CON-101, PIR-47, PIR-110, PIR-187, PCK-08; KB-271; independent review M08-013, M08-101).
- **The fail-closed guard is now tested** — on a fresh module that was never set, in its fixed refusal order (no Git or no token, sample, View as, read-only token, roles not read, no right), through useAccess with a cached and a failed access.json, and through Git storage's four writers run for real; TC-PIR-200 now states what is tested and what is not.

DF-710, SM-430; TC-PIR-200.
