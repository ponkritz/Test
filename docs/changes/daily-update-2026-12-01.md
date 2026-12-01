---
bump: patch
---
**Dependencies**
- @types/node 24.19.2 → 24.19.4, within its range; the SWBOM is regenerated. `pnpm audit`: no known vulnerabilities before or after.
- vite stays at 8.3.8 (8.4.0 breaks `vite preview` when several start at once). The minimatch overrides stay: without them GHSA-g3hv-75wg-m249 (moderate) comes back through electron-builder.
