---
bump: patch
---
**Fixed**
- **A Git save that fails stays in the queue with Retry** — a queued save to a shared Git file (shared lists, historical hours, the menu layout, Tool Validations, the Monthly pack and meeting templates, default views, records setup, On-Demand pages) that failed twice with no answer or a server error, or with a refused token, was dropped although the message said "Your change is kept here — press Retry"; every failed save now stays in the file's queue as failed, with "Not saved to Git: 1 change kept in the queue" and Retry (GIT-17, GIT-27; independent review M02-003, KB-273).

DF-141, DF-328; TC-GIT-47.
