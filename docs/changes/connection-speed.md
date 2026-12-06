---
bump: minor
---
**Added**
- **Connection speed** — every fetch of an Azure DevOps connection is measured on your computer: how long it took, how many items and requests, and the longest time the page stopped responding. **My settings → Connection speed** lists each connection with its last fetch and a class, **Normal** or **Heavy** with the reason (median of the last three fetches over 5 s, more than 2,000 items, or the page not responding for more than 0.5 s; back to Normal after three fetches in a row under all three), and an override per connection (Automatic, Always cache, Never cache). Measurements, class and override stay in this browser or desktop app — numbers only, never in Git or a backup — because speed differs from computer to computer and network to network. The three thresholds are shared: **Admin → Capacity & time → Thresholds → Connection speed**. For information only: in this version the class and the override do not change how a connection is fetched (SPD-01…SPD-08).

**Changed**
- **A save of one item no longer fetches the whole Time Writing backlog** — after setting an item to Active or closing it, the Edit form, a state check, Move Feature to a PI, Move to the current Sprint, Move Time Writing items, a public holiday's hours and Save on Time Writing with hours only, the saved items are read back from Azure DevOps as before and put into the loaded data. Saves that create items, close several, change a parent or have a failed write are still followed by the full refresh (SPD-09, SPD-10; ATM-06, ATM-09).

LIM-409…LIM-415.
