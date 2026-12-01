---
bump: patch
---
**Dependencies**
- @types/node 24.19.2 → 24.19.4, within its range; the SWBOM is regenerated. `pnpm audit`: no known vulnerabilities before or after.
- vite stays at 8.3.8 (8.4.0 breaks `vite preview` when several start at once). The minimatch overrides stay: without them GHSA-g3hv-75wg-m249 (moderate) comes back through electron-builder.

**Fixes**
- The end-to-end test of Pulse Check → Year (TC-QV-49, QV-68) no longer expects December 2026 to be empty once December has begun (KB-234); the app was right.
