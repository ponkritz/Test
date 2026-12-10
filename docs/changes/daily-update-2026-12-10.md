---
bump: patch
---
**Dependencies**
- vite 8.4.1 → 8.4.2 (with rolldown 1.3.4 → 1.4.0 and @oxc-project/types 0.160.0 → 0.161.0).
- electron 44.12.1 → 44.12.2 (desktop app, patch release).
- form-data 4.0.7 added for axios (wait-on, a test tool); electron-builder keeps 4.0.6.
- `pnpm audit`: unchanged — one moderate advisory, GHSA-c6wh-w8c3-cv3g (glob, build tool only, through electron-builder → @electron/asar), still without a fix that the asar package accepts.
