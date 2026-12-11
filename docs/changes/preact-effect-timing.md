---
bump: patch
---
**Fixed**
- **Faster on a slow computer** — after anything but a click or key press, the app now runs a render's effects in the next task, as React did, instead of waiting for the next animation frame; a chain of renders (a read, then what it fills in) no longer waits for a frame at every step (NFR-10).

DF-1058; TC-PERF-02.
