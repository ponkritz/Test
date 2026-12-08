---
bump: patch
---
**Fixed**
- **Reading the Discussions is faster** — a Feature or User Story that has no comments (as the last fetch says) is no longer requested from Azure DevOps, and the others are read 6 at a time instead of 3; when Azure DevOps asks the app to slow down, the progress line now says how long it waits. This speeds up Read all Discussions, My PI Review and Conduct / Open PI Meeting (PIR-205, PIR-06; TC-PIR-282, TC-PIR-04; LIM-460; DF-910).
