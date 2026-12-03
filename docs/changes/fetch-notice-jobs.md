---
bump: patch
---
**Changed**
- **Fetch results in Background jobs** — the result of **⟳ Time Writing** ("Time Writing fetched from Azure DevOps and saved."), of **↻ Refresh** / **Fetch all** ("n of m connections fetched and saved."), of the single-backlog Refresh and of **Save preview** / **Discard** is an entry of the top-bar Background jobs, named after what was fetched, no longer a notice above every page; a failed fetch is an entry that needs a look. Warnings about the data shown stay above the page. Nothing that is fetched or saved changed (FET-25, FET-22; KB-245, LIM-399).
- **UI standard §1** — a page's own controls row (source, period or filter bar) shares the row of the page actions (`Page` `bar`), ⚙ last; approved by the product owner on 3 Dec 2026 (UI-33).

TC-FET-12, TC-FET-10, TC-FET-02.
