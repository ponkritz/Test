---
bump: minor
---
**Fixed**
- **The same file adds its rows once** — when a save of Upload Excel… fails or its answer is lost, Save to Git again adds no row twice. You can correct the wrong rows in the file and upload it again: the rows added before are only counted. To add an equal row on purpose, rename the file (OND-212).
- **Row ID finds the rows on every page** — also when the page has a column named ID. Before, every row of the file was added again (OND-209).
- **Two columns of the same name** — a file that cannot say which one it means is refused. Before, the wrong column could be cleared (OND-210).
- **The row limit at the save** — checked again on the page as it is in Git (OND-211).

Review findings M04-001…M04-004; DF-1806, DF-1807; SM-906; TC-OND-212…TC-OND-215.
