---
bump: patch
---
**Changed**
- **Smaller first download, second step** — the main script is 899 KB (282 KB compressed) instead of 950 KB (297 KB): the code that writes to Azure DevOps (saving hours, creating and closing items), the one-file-per-row pages and row locks in Git, the Month Task jobs, the guided tour and the values shown in the ⚙ pop-ups load at their first use instead of with the first screen; what the app reads at start is unchanged. A write whose code cannot be loaded fails with its ordinary error (NFR-08; TC-PERF-01; DF-882).
