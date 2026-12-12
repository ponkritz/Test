---
bump: patch
---
**Fixed**
- **CI: the desktop check always ends** — the start of the packaged desktop app in the validation job prints each step, bounds reading the page and closing the app, stops after 5 minutes naming the step and kills the app, instead of hanging until the job is cancelled (CI-15; KB-276).

TC-CI-12.
