---
bump: patch
---
**Fixed** (independent Streams & Epics review, 29 Nov 2026; no file format change)
- **My naming patterns no longer change shared figures** (QV-60, SE-06) — your own IOCC, Content and Tool Validations patterns name only the releases of that stream's Release page for you (⋯ → About this source says so); Pulse Check, the Year chart, My dashboard, the Completed and Supported counts, the Release counts, the PI Meeting, the Monthly pack and the Tool Validations master list always count with the shared patterns. **Figures that can move:** only for a person who has set own patterns — their IOCC, Content and Tool Validations Completed / Supported counts (and the pack, PI Meeting and master list they build) go back to the shared figures everyone else already sees; nothing changes for anyone without own patterns.
- **A custom stream cannot take a built-in stream's connection** (STR-08, SE-08) — a name or earlier name such as "DP Completed" that would win "DP [Completed Releases]" from DP is refused when added, changed or read from Git; "DP Labels" stays allowed.
- **Names like "constructor" or "toString" are refused for custom streams** (STR-05, SE-09) — such a stream in `custom-streams.json` no longer breaks Pulse Check, My dashboard, the pack and the Release pages for everyone.
- **Release-source settings cleared for everyone stay cleared** (GIT-14, SE-10) — loading a planning file without them clears this browser's, so a later save no longer writes them back.
- **Stream mapping results in Background jobs** (CON-143, SE-11) — Set up, Save and refresh data and Save stream mapping to Git report "saved to the shared setup", "saved here only" or "not to Git" in Background jobs instead of inside the Other views panel.
- **Create Feature titles carry the stream's name** (QV-46, SE-13) — "Content | …", not the connection's view name "Content [Completed Releases] | …"; the QMS-0025 search uses the stream's name as the program, so a release's match score in the QMS-0025 match column can change where the view name differs from the stream's name. A Feature an earlier version titled with the view name is still a 100% match and is not created twice. No release count changes.
- **The custom streams file is guarded inside Git storage** (STR-07, CON-133, SE-94).

DF-116, DF-155, DF-156, DF-420, DF-692, DF-693, DF-694, SM-414; KB-160…KB-166; TC-QV-53, TC-QV-54, TC-STR-08, TC-STR-09, TC-STR-10, TC-GIT-38, TC-CON-104.
