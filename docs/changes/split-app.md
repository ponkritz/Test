---
bump: patch
---
**Changed**
- **App shell split into modules** — `src/App.tsx` is split into smaller modules (its start-up reads, loads, data sources, side menu, page switch, page pop-ups and Home tiles), with no change in behaviour: the same pages, menu, pop-ups, texts and on-demand chunks (NFR-08).

TC-PERF-01.
