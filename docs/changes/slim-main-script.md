---
bump: patch
---
**Changed**
- **Smaller first download** — the main script is 844 KB (274 KB compressed) instead of 1,532 KB (about 485 KB), which was over the 1 MB limit: My dashboard (with its charts and block editor) and the pop-ups opened by a click (Setup guide, Settings search, Add page, My menu, View as, page settings) load when first opened, so a start view of My dashboard shows "Loading the page…" for a moment first; nothing else changes. A build check fails above 1,000,000 bytes (300,000 compressed) (NFR-08; TC-PERF-01; DF-404).
