---
bump: minor
---
**Changed**
- **Content / Model Releases** — the Content stream is renamed **Content / Model Releases** everywhere it is named (Release Details, Pulse Check, the Monthly pack, Admin → Streams, My settings); "Content" stays its earlier name and the key of every stored setting and Git file, so connections, Epics, naming patterns and Monthly pack lines set up for Content keep working, also with earlier app versions (CMR-01, CMR-02, CMR-10, CMR-12; UC-50, UR-47, SR-54).

**Added**
- **Model releases from the S&S IT Windchill export** — the Tool Owner sets a Location folder level and folder names (Admin → Streams → Stream mapping); the matching documents of the S&S IT export feed Content / Model Releases: one Releases table with a Source column and a Windchill documents tab, one count in every place the stream is counted, and the same QMS-0025 match, Create Feature and bulk Create Features under the stream's one Epic; new Features are titled with the release name only, Features titled "Content | …" keep matching; the matched documents no longer count for S&S IT (CMR-03, CMR-04, CMR-06…CMR-09, CMR-11). How a document becomes a release is still open (CMR-05, OI-25); until it is decided no Windchill release is counted. Limitations LIM-480…LIM-483.
