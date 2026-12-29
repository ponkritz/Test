---
bump: patch
---
**Fixed**
- **Git storage:** a connection that does not work keeps the form with your token and shows why (GIT-75). After a failed Save to Git you can choose Save to Git again (GIT-76). Remember token off also removes the token kept before (GIT-02).
- **Who saved and when:** a text typed into a description can no longer pose as another person or a later save (GIT-74).
- **View as:** the views of the person you looked at are never written into your own (GIT-77).
- **Connections:** after you change the project or query of a connection, its old rows are no longer shown (CON-271). The app starts on the Time Writing connection (FET-30).
- **Remove for everyone** names a step that was not finished (CON-109).
- **When something breaks:** one page that fails leaves the rest of the app working (NFR-14), and damaged saved data can be downloaded (STO-11). A restore names the shared data it changes (STO-12).
- **Person lists:** Enter no longer sends the form when nobody matches (UI-99).

DF-18, DF-48, DF-51, DF-69, DF-304; SM-910; LIM-812…LIM-816; TC-GIT-69…TC-GIT-73, TC-CON-179, TC-CON-180, TC-FET-17, TC-STO-06…TC-STO-08, TC-NFR-01, TC-UI-82.
