---
bump: minor
---
**Added**
- **Content / Model Releases: the release folder below the group folder** — Admin → Streams → Stream mapping → Model releases from Windchill has a **Release folder** setting: N folders below the group folder (1 by default, as before), with the folder of the Location it gives ("Releases are read from folder 6 of the Location."). With 2, the folder below the group folder is a grouping folder (e.g. a product line or a year), shown in a Grouping folder column of the Windchill documents tab and not part of the release; the next one is the release and its sub folder the release number; documents in a group or grouping folder are counted rows, not releases. Every count of the stream (Release page, Pulse Check, the Monthly pack, the PI meeting, Create Feature) and S&S IT's exclusion use it. Saved with the shared setup in Git and read strictly (CMR-19, CMR-20).
- **The zero breakdown names the depth** — when no Windchill release is counted, the breakdown says when the documents are in the group folder but none has a folder at the set depth, and how many releases another depth would count in the month, with where to set it (CMR-21).

DF-1020, DF-1021, SM-580, KB-260; TC-CMR-19, TC-CMR-20 (UAT), TC-CMR-21.
