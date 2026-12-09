---
bump: patch
---
**Fixed**
- **E2E TC-GIT-28 no longer fails at random** — the scenario's mocked GitHub now answers from the first page load on
  (a `routes` option of `openPage` in `e2e/helpers.mjs`), instead of being added after it and reloading. Before, the
  first start's late requests reached the mock while the page reloaded, so its listing of the on-prem view data
  (`azure-data`) satisfied the wait for the start-up reads, and the tested page's own listing could then land in the
  window that must hold only Stream-mapping reads. The assertion (GIT-36: the load never reads `azure-data`) is
  unchanged; test-only change (TC-GIT-28, CI-12).
