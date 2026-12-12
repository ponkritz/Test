---
bump: patch
---
**Documentation**
- **Independent review: file-size findings re-checked on later `main`** — the 2026-12-12 review read commit `92d34d4` while about 40 pull requests merged. Its 28 file-size findings are re-checked against `5f8802f` in a new §14: 2 partly fixed by the `useGitStorage` and `App` splits, 2 moved by the splits and not re-traced, and 24 still open. 11 of the files or chunks are larger than at the review, including the Documentation chunk at 6.0 MB. One new finding (M10-001) covers four large modules added since the review. The report no longer states that no finding can be out of date. No code is changed.
