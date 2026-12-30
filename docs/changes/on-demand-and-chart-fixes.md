---
bump: patch
---

Fixes in the On-Demand pages, tables, charts and Excel upload, found by the independent review:

- A CSV file with semicolons or tabs is read right also when a heading holds commas (OND-105).
- An exported file uploaded again without a change shows no change for text that starts with “=” (OND-108).
- **Start from a file** has **Clear**, and only the file chosen last is used (OND-136).
- A draft of a row is kept for the visit when the browser cannot store it (OND-37).
- A new tab gets a free page name when another page has it (PGB-34). A save that stops half-way says what was saved (PGB-35).
- A built-in list cannot be removed while a page that may use it is not read (LST-12).
- A sort field of a query that does not exist is named, and the old sort word DSC is read as descending.
- “Changed in 7 days” counts seven days, today included.
- Tabs work with the arrow keys, Home and End (UI-44).
- Chart labels are dark or white, whichever reads better, and no longer overlap (CHT-28). Charts fit narrow panels. An empty chart says so.
- Links in the documents are underlined and say that they open in a new tab.
- A day that does not exist, such as 31 February, is no longer taken as a date.
