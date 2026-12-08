---
bump: major
---
**Added**
- **Data and Insights tabs on Risks, Improvements and AI Initiatives** — each records page now has the tabs **Data** and **Insights (n)** (REC-10, REC-13).
- **Columns, Group by, Filter by column and Save view for everyone on the records table** — show, hide and reorder the columns; group and filter by the Status, the Fixed dropdowns and the other list fields, as the other tables of the app (REC-10).
- **An order of the entries for everyone** — the holders of the kind's manage permission move entries with **↑** / **↓** on each row (keyboard-accessible, the focus stays on the moved row). The order is saved at once in the kind's own file and shown to everyone by default; a header sort still sorts the view and **Reset layout** returns to the order. While the table is sorted or grouped, the arrows wait with the reason. A new entry goes to the end; a removed entry leaves the order (REC-11, REC-12).
- **Insights over the page's entries** — the On-Demand Insights tab (charts, summary tables, pivots, narratives, filter row, colours, Export PDF) by every shown field, the Status, Recorded by, Recorded and Last changed (Closed for improvements). Everyone sees the charts; the managers of the kind set them up, saved for everyone in the kind's file. The tab loads only when it is opened (REC-13, REC-14).

**Changed**
- **The Risks slide follows the order** — once the managers have set an order, the PI Review Meeting's Risks slide lists the open risks in it (REC-16).
- **Two saves meanwhile** — the records merge as before; the order merges as one entry (the later order wins whole, LIM-495); the charts take the side that changed them, else merge chart by chart (REC-15, GIT-17).
- **A chart names a value by its label** — after a manager renames a Fixed or Adaptive value or a status, a chart filter naming the old label matches nothing until edited (LIM-494).

**Breaking**
- **Update every web and desktop client first**: once a kind's file holds an order or charts (schema 3), earlier versions cannot open that kind's file — they record and change nothing in it and write nothing over it (REC-17, LIM-493). A file without them is written as before.

DF-961…DF-968, SM-542, SM-543, SM-544, R-52, LIM-493, LIM-494, LIM-495; TC-REC-10…TC-REC-17 (TC-REC-11, TC-REC-13 UAT).
