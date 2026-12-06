---
bump: patch
---
**Changed**
- **Code clean-up, no change in behaviour** — code, exports and style rules that nothing uses are removed (review findings DEF-72, UX-52, UX-99, SE-59), comments say what the code does now instead of its history, and helpers that existed in several byte-identical copies are kept once. No requirement, screen, file format or write path changes.

SOFTWARE-COMPONENTS.md lists the files as they are now; no new test case, DF, R or SM row.
