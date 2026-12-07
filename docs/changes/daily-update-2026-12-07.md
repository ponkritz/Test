---
bump: patch
---
**Dependencies**
- Updated within the current ranges: oxlint 1.95.0 → 1.96.0, vite 8.3.8 → 8.4.1; transitive: rolldown 1.2.19 → 1.3.4, @oxc-project/types 0.156.0 → 0.160.0 (the wasm runtime packages @napi-rs/wasm-runtime, @emnapi/* and @tybys/wasm-util are no longer needed).
- Open, not fixable here: GHSA-c6wh-w8c3-cv3g (glob ≤ 14.0.5, moderate) through electron-builder → @electron/asar 3.4.1, which pins glob 7 (asar 4 is ESM-only). Build-time only, for the desktop packager.
- Test set-up: the end-to-end suite starts its preview servers with vite's `--bypass-lock`; from vite 8.4 a second preview process for the same project is refused, and the suite serves the build once per test file.
