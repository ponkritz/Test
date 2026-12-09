---
bump: patch
---
**Fixed**
- **E2E "TC-SPD-16: a failed fetch is shown as Last fetch failed" no longer fails when the stored failure time ends in .401 seconds.** The check that a failed fetch
  stores the time only (no reason: no "401", "denied", PAT or host) searched the whole stored entry, its `failedAt`
  time included, so a time such as `07:23:15.401Z` matched "401". The check now leaves the time out; the time itself
  is still checked to be a plain ISO time. Test-only change (TC-SPD-11, SPD-32, CI-12). The release run of v18.2.0 failed
  on it, so v18.2.0's web app was deployed but its tag and release were skipped.
