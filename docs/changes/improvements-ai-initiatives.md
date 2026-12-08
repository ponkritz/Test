---
bump: minor
---
**Added**
- **Record Improvement and Record AI Initiative** — next to **Record Risk**, Home has the buttons **Record Improvement** and **Record AI Initiative** (in the classic view: the profile menu, in the same order). Both open the pop-up of the risks for their kind: one block per entry with a **title** that suggests what was recorded before or takes your own words, a **description** and the **Features** it applies to, **＋ Add another …**, then **Save to Git**; the second tab shows **everyone's entries with who recorded them** (IMP-01, IMP-02, IMP-05, AII-01, AII-06, RSK-01).
- **An AI initiative** also has its **Tool** — a list that learns: the tools recorded before, most used first, then ChatGPT, Claude and In-house tool, ending with **Other — type your own**; what you type is the tool, and it is suggested to everyone from then on —, its **Status** (Idea, Trial, In use, Stopped; a new one starts at Idea) and its **Benefit** in one line. The tool is a name only: the app connects to no AI tool (AII-02, AII-03).
- **Change and remove** — you change and remove your own entries; an improvement can be closed and reopened, an AI initiative changes its Status instead. The holders of PI Review Meeting: conduct can close and remove any improvement and remove any AI initiative (IMP-05, AII-06).
- **A file per kind in Git storage** — `improvements/improvements.json` and `ai-initiatives/ai-initiatives.json`, with display names only: saves are queued and merged by id (a removal always wins), the files are read strictly, and an e-mail address or anything that looks like a PAT or token is refused in every text field. Nothing is written to Azure DevOps (IMP-03, IMP-04, AII-04, AII-05).

**Unchanged**
- **The risks** — `risks/risks.json` keeps its path and format, Record Risk works as before, the monthly question asks about risks only, and the PI Review Meeting has no slide of improvements or AI initiatives (RSK-05, IMP-06, AII-07).

**Technical**
- The mechanics of the risks file are now shared by the three kinds (`src/records.ts` with a descriptor per kind; one pop-up, `RecordDialog`); the new pop-ups load on demand, so the main script grows by under 2 KB (NFR-08).

DF-902…DF-909, DF-911; R-47, SM-498, SM-499, SM-500; LIM-448, LIM-449, LIM-450; TC-IMP-01…TC-IMP-06, TC-AII-01…TC-AII-07.
