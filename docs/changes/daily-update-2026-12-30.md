---
bump: patch
---

**Dependencies**

- Security fixes in two packages that only build the desktop app: `tar` 8.0.4 → 8.2.3 (11 advisories) and `minimatch` 11.0.10 → 11.0.30 (GHSA-p9q2-3w37-w9wr). `pnpm audit` reports nothing after the update.
- `oxlint` 1.99.0 → 1.100.0 (code checks), and small updates of packages that others pull in.
