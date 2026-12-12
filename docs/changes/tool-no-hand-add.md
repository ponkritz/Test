---
bump: minor
---
**Changed**
- **Tool Validations: tools come from the sources only — no adding by hand** (the product owner's decision of 11 Dec 2026) — the Master list has no **＋ Add tool…** any more, and the app refuses a new tool in its logic too ("Tools come from the sources only: add it to a source, e.g. a manual list (Setup → Sources)."). A tool validated outside Azure DevOps goes into a source — the Tool Validations query, another query, a Windchill export or a manual list kept as a table page. **Edit** and **Remove** of a listed tool are unchanged (Azure DevOps tools stay locked). **Existing tools added by hand are removed:** an entry linked to no source is shown as "Added by hand" with a warning and its own filter, and is removed from the master list, with its dates and notes, at the next fetch of the Tool Validations query or Merge into master list…; to keep one, add it to a manual list first. **Remove** of a source now removes, in the same save, the tools only it held (its pop-up names them); a tool another source holds stays (TVL-40, TVL-01, TVL-03, TVL-10, TVL-11, TVL-30, TVL-39).

DF-1069, DF-1067, SM-618; TC-TVL-37, TC-TVL-06, TC-TVL-07, TC-TVL-27, TC-TVL-36.
