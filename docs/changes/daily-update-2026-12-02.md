---
bump: patch
---
**Dependencies**
- Security fixes in build-time packages (`pnpm audit` before: 13 — 1 critical, 10 high, 2 moderate; after: none), by overrides in pnpm-workspace.yaml: cross-spawn → 7.1.2 (GHSA-ghv9-86vm-4v8m, critical; via cross-env), tar → 8.0.4 (GHSA-25mm-r35j-6hgm, GHSA-mhqm-9wj8-w7r4, GHSA-jmj2-9c5q-vw73, GHSA-hqgx-p3r3-2cfg, GHSA-gvrf-jx37-rjv5, GHSA-6wwr-g865-f46r, GHSA-4pf9-5fpx-xmr6, GHSA-3wwj-8j6r-q339, GHSA-98v3-7xjr-fg83; via electron-builder's node-gyp), minimatch → 11.0.10 (GHSA-cf2h-pxjq-68xw, GHSA-c859-jr93-m5j4, GHSA-hqmv-qgp3-jx75; via electron-builder).
- The SWBOM is regenerated. oxlint stays at 1.95.0: 1.96.0 adds React rules that report 12 new warnings in the app, to be handled on their own.
- vite stays at 8.3.8 (8.4.0 breaks `vite preview` when several start at once).
