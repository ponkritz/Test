---
bump: patch
---
**Fixed**
- **The Edit form asks for the right of each field it changes** — a change made with Edit on a Feature, User Story or Task now needs "Change the state" for State, "Move to another Sprint or PI" for the Sprint or PI, "Enter planned and actual hours" for Original Estimate and Completed Work, and "Edit the fields of a work item" for the other fields, checked before anything is sent to Azure DevOps. Before, "Edit the fields" alone let a role change the State, the Sprint and the hours. Without those rights the State and Sprint fields of the Edit form are disabled and a line says which right is missing; a title or description change still needs "Edit the fields" only. Found by the independent review of 12 Dec 2026 (M01-005 / M02-001, CR-P1-03 / CR-PB-02) (CON-94, CON-105).

KB-272, DF-1070, SM-619, PT-18; TC-CON-113, TC-CON-58, TC-CON-66.
