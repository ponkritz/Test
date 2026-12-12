---
bump: patch
---
**Fixed**
- **PI review store: no review hidden by a removal marker written by mistake** — the check no longer marks the stored reviews of a Feature as removed because the last fetch still says it has no comments: such a Feature is read, markers come only from a Discussion read in full, and a review read from Azure DevOps replaces a marker written by mistake by an earlier version (DSC-09; KB-277).

DF-1074; TC-DSC-16.
