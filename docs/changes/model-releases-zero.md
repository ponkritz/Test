---
bump: minor
---
**Fixed**
- **Model releases from Windchill showed 0 in every month** — Content / Model Releases now reads the same S&S IT export, columns and Location column as the S&S IT page (CMR-18); splits the Location on "/" and "\\" and compares folder names with their inner spaces collapsed, non-breaking spaces included (CMR-15).
- **More Windchill date forms** — a zone in parentheses ("(UTC)"), an IANA name ("Etc/UTC", "Europe/…"), "+0000 UTC", "Coordinated Universal Time", "… at 9:15 AM" and "27-10-2026" are read, as written (no time-zone conversion); every value read before reads the same (CMR-16). The date reading is shared with S&S IT and ECP, so their exports read these forms too: the same logic everywhere.
- **The date column** — a column named "Last Modified" dates the documents first; otherwise a modified or date column that is not a person or flag column ("Modified By", "Creator", "Modifier", "… User"), otherwise as before (CMR-17). This rule is shared with S&S IT and ECP too.

**Added**
- **Why no Windchill release is counted** — when the month's Windchill count is 0 while the export has documents, the Content / Model Releases page and its Windchill documents tab show where the documents drop out (read, with a Location, at the folder level, in a group folder, in a model folder, with a readable date, in the month), the most common folder names at the level, the months that do have releases and the date column, and say when the folder level may be one too deep (CMR-14).

DF-971, DF-972, DF-973, SM-546; KB-255; TC-CMR-14…18.
