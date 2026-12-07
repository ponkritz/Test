---
bump: minor
---
**Added**
- **Every load of a connection is measured, whatever its source** — besides every Azure DevOps fetch, a load of a connection's copy from Git is measured too (Load from Git, the fallback of a fetch that cannot run, the on-prem view data read at start in the web app, Load on-prem data from Git, Load everything from Git): duration, items, requests to Git and longest freeze. Each measurement names its **source**, Azure DevOps or Git copy; each source keeps its own last 5 measurements and its own Normal / Heavy class (SPD-29, SPD-30, SPD-31; SPD-01, SPD-03, SPD-04 amended).
- **Every connection is listed** — My settings → Connection speed has one row for every connection saved on this computer, with a column **Source**. A connection without a measurement shows why: "Last fetch failed {date and time}" (with the reason while the app stays open), "No PAT on this computer" or "Not fetched on this computer yet". A failed fetch still records no measurement; only its time is kept until the next fetch that succeeds (SPD-32; SPD-08 amended).
- **Git storage at start is measured** — the read of the shared files at start, from loading the planning data until the connection setup, the on-prem view data (web app) and the Windchill exports have been read: duration, requests and longest freeze, the last 5 kept (SPD-33).
- **How long each page takes to draw** — every page opened is measured from the start of drawing it until it is on screen, with the longest freeze; not while the guided tour runs, when the page is left before it is on screen or while the window is hidden. Data a page reads after it is on screen is not included (SPD-34).
- **Tables Git storage and Pages** in My settings → Connection speed, below the connections: the latest read or draw, the median of the measurements kept and the longest freeze; pages with the slowest median first. No class and no override (SPD-36).
- Everything measured stays on this computer — `demand-planning-connection-speed-v1` and the new `demand-planning-page-speed-v1` in local storage: IDs, times and numbers only (the key of an On-Demand page repeats its name, as its ID does), never in the app state, a backup, a snapshot, Git or SharePoint (SPD-35, SPD-03). The class and the override still change no fetch and no load (SPD-07 amended).

**Fixed**
- The history of a finished item without a close date is no longer read again at every fetch when it holds no move into a finished state: the read is remembered per item version in this browser, and the two local records of the history reads hold at most 5,000 entries each (FET-24, KB-252).

Limitations LIM-424…LIM-430. DF-843…DF-855; R-44, SM-479…SM-485; TC-SPD-09…TC-SPD-16, TC-FET-13, TC-FET-14.
