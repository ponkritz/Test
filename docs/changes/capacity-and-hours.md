---
bump: patch
---
**Fixed**
- **One person, one capacity:** a person whose name is spelled in two ways in Azure DevOps counts once on every page (CAP-71). Before, their capacity was doubled.
- **Holidays:** a public holiday saved with 0 h counts 0 h, not a full working day (CAP-11, CAP-63).
- **Two organizations:** a Task is never placed under an item of another organization that has the same number (CAP-11).
- **Locked figures:** a locked month keeps its standard deductions, ad-hoc hours and formula figures (CAP-43). Its hours are never negative on dashboards (DSH-16).
- **Persistent overload:** a month without figures ends the run (OV-14).
- **Typed formula:** IF with a missing figure gives a blank (CAP-55).
- **Calculation profiles:** the texts say that the Team members tab does not use locked figures (CAP-43, CAP-44).

DF-74, DF-76, DF-97; TC-CAP-85, TC-CAP-86, TC-CAP-87.
