---
bump: patch
---
**Dependencies**
- Updated within the current ranges: oxlint 1.96.0 → 1.97.0 (with its platform bindings).
- Open, not fixable here: GHSA-c6wh-w8c3-cv3g (glob ≤ 14.0.5, moderate) through electron-builder → @electron/asar 3.4.1, which calls glob 7's callback API (`promisify(glob.glob)`) that glob 14 no longer has. Build-time only, for the desktop packager.
