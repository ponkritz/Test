---
bump: patch
---
**Fixed**
- **Joiners counted from the default because their dates are saved under another name** — Team Capacity shows **Counted from** for each member (their own Time tracking started, the name it is saved under, or "(default)"; in the export and the member detail too), warns about dates saved in People under a name no Azure DevOps name finds, and **Same person as…** (also in the drawer of a person "Not in Azure DevOps" in Admin → People) moves that profile to the person's Azure DevOps name with one History entry, keeping the person's own fields; only with *Edit people*. Names are still never matched by guessing (CAP-69, CAP-70; KB-236).

DF-754, SM-452; TC-CAP-37, TC-CAP-39.
