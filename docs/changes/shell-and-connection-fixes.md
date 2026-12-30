---
bump: patch
---
Fixes in the app shell, the connections, the work item form, Git storage and access, found by the independent review.

- The **Edit** form of a work item says so when it cannot read the item or the Sprints, and offers **Read again**. It warns before a change removes the formatting of the Description, and it no longer ignores an emptied number (BKL-11, BKL-40).
- **Background jobs** never drops a running job from its list. The list closes with Escape or a click beside it (NAV-36).
- **Add query** for Tool Validations no longer chooses the category for you, and a new stream query is not put in the menu by itself (TVL-33).
- **Epics to match** and the fuzzy match threshold are saved with a Save button (QV-57).
- Two fetches of Time Writing never run at the same time, and an on-premises connection cannot become the Time Writing connection.
- **Load the newer data** loads every part it can, and names what failed.
- A part of the app that does not load is tried again; then Background jobs says so (NFR-08).
- On a phone, the closed menu can no longer be reached with the keyboard.
- An edit made while newer data is read from Git is never replaced (GIT-15).
- Changes to your own views are kept when you close the app before they are saved, and saved at the next start (GIT-77).
- A slower computer's older data never replaces newer data in Git.
- A clean-up of the connections that stops can be started again (CON-88).
- Filters and searchable lists show a chosen value that is no longer in the list. Screen readers read each filter choice.
- A table wider than the screen can be scrolled with the keyboard (UI-24).
- A click on a column edge no longer starts your own view of the table.
- A role is refused for an email that cannot be stored, and a person cannot report to themselves.
