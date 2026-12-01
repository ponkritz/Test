---
bump: patch
---
**Fixed**
- **Browser tests on any runner** — the E2E pages open in the en-US locale, so date assertions read the same on every computer, and fixture files are found on Windows too; the page builder's co-owner scenario closes the co-owner list before Cancel (CI-12; TC-PGB-16).
