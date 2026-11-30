---
bump: patch
---
**Dependencies**
- oxlint 1.94.0 → 1.95.0 and @types/react 19.3.1 → 19.3.3, within their ranges; the SWBOM is regenerated. `pnpm audit`: no known vulnerabilities before or after.
- vite stays at 8.3.8: with vite 8.4.0, `vite preview` often did not start when several start at once (6 of 8 timed out after 30 s), which broke the end-to-end suite.
