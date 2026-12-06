---
bump: patch
---
**Dependencies**
- Updated within the current ranges: electron 44.11.6 → 44.12.1, fake-indexeddb 6.2.8 → 6.2.9; transitive: axios 1.21.1 → 1.22.0, undici 7.30.2 → 7.30.5, postcss 8.5.33 → 8.5.34, source-map-js 1.2.4 → 1.3.0 (proxy-from-env no longer needed).
- Open, not fixable here: GHSA-c6wh-w8c3-cv3g (glob ≤ 14.0.5, moderate) through electron-builder → @electron/asar 3.4.1, which pins glob 7 (electron-builder 26.18.x pins asar 3.4.1; asar 4 is ESM-only). Build-time only, for the desktop packager.
- Test fix: TC-ACT-28 checks the contrast of the editable hour field; from the 6th of a month the plan of the month is locked (default plan lock day 5) and its disabled Planned field failed the check on every branch.
