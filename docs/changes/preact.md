---
bump: patch
---
**Changed**
- **Smaller, faster-loading app** — the app (web and desktop) and the published file's viewer are now rendered with Preact through `preact/compat` instead of React; the code stays written against the React API, and a compatibility module keeps the behaviour the app relies on (effects after a click or key press, focus, attributes). The main script falls from about 926 KB (294 KB compressed) to about 718 KB (233 KB); the viewer script from about 420 KB to about 214 KB. Nothing you see, store or exchange changes (NFR-10, NFR-08, OND-98).
- **Preact pinned to one version** — `preact` 11.3.0 is pinned exactly, because the compatibility module reads one internal field of Preact; a unit test fails if an update renames it (LIM-549).
- **Windchill "Open next page" link checked** — a view's next-page link read from Git or a backup is shown only when it is an https address; anything else gets no link (PT-17, KB-06).

DF-1058…DF-1064, SM-615…SM-617, R-63, LIM-549, LIM-550; TC-PERF-02, TC-CON-11.
