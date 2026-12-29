---
bump: patch
---
**Fixed**
- **Leave without typed hours:** ticking PTO or another leave row no longer plans the default hours of the setup (ACT-03).
- **Unknown month locks:** Time Writing saves nothing until the shared settings are read, and says why (ACT-54).
- **Your own leave words:** Time Writing and My Tasks use the words of Admin → Bucket rules (CAP-46). KB-42 is closed.
- **Sprint check for another person:** nothing is ticked for you, and the question names the person (ATM-35).
- **Bulk Create Features:** a Feature with a failed child counts as created and is listed apart, so it is not made twice (DPF-21).
- **Half-made month Tasks:** the message names what was made, and Complete children fills the missing hours (BKL-28).
- **Later months when closing:** if a Task got 0 h but was not Removed, the message says so with the hours before (BKL-43).
- **Hours per User Story:** the pop-up waits until it knows which Features use it (BKL-56).
- **Two teams:** each team gets its own current Sprint (BKL-60).

DF-54, DF-64, DF-137, DF-777, DF-1139, DF-1797; TC-BKL-57, TC-DPF-21, TC-ACT-48.
