---
bump: minor
---
**Changed**
- **Tool Validations: a tool in no source any more is removed from the master list** — when a fetch of the Tool Validations query, a Merge into master list… or a source changed to Validation Documents leaves a tool in none of its sources, it is removed from the master list in that save, with its dates and notes, instead of staying as "Not in source now". A tool another source still holds, and a tool added by hand, stay. The merge pop-up names the tools removed and the commit counts them; entries left "Not in source now" are removed at the next merge (TVL-39, TVL-04, TVL-05, TVL-32).

DF-1067; TC-TVL-36.
