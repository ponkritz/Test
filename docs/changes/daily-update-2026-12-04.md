---
bump: patch
---
**Dependencies**
- Build-time packages updated within their ranges: @vitejs/plugin-react 6.3.0 → 6.3.1, concurrently 10.0.7 → 10.1.0. `pnpm audit`: no known vulnerabilities before or after.
- The SWBOM is regenerated. vite stays at 8.3.8 (8.4.x breaks `vite preview` when several start at once), oxlint stays at 1.95.0 (1.96.0 adds React rules with new warnings), playwright stays at 1.56.1 (matches the installed browser).
