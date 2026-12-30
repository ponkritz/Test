---
bump: patch
---

Fixes in the desktop app, publishing, printing and the look of the app, found by the independent review:

- A desktop update that stalls ends with a message, and an installer that cannot start is named (DSK-07, DSK-08). A second start shows the open window (DSK-03).
- A scheduled publish waits until the data from Git is there, takes the page as saved, and never runs for another data repository (OND-79, PUB-19).
- A publish that cannot be written keeps the last file (OND-76). An ID or a year stays as shown, and a cut list gives its full count (PUB-05).
- A PDF keeps its colours, and its footer does not cover the last line (OND-70, OND-71). Printing a page with the browser shows its title, the chosen filters and every row that is listed (UI-98).
- **Auto** and **Dark** look the same (UI-01). Focus rings, field borders and the grey of charts are easier to see (UI-18, UI-32, UI-98).
- A cell that is cut shows its whole text when you point at it (UI-98).
- A Windchill server that does not answer ends the request after a minute (CON-28).
