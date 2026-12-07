---
bump: minor
---
**Changed**
- **The on-prem views' data from Git loads after start, file by file.** In the web app the copies of the on-prem views saved to Git are no longer read before the app is usable: they wait until the shared connection setup is in place and the Time Writing fetch at start has ended (at most 60 seconds), then load one file after another when the browser is idle, each shown as soon as it is read. The app answers clicks while they come in; the Git storage read at start no longer includes them (GIT-47, FET-21, SPD-33; LIM-438).

DF-881; TC-GIT-46.
