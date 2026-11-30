---
bump: minor
---
**Changed**
- **Time Writing titles follow the Feature name — any separator** — a Time Writing story "{Feature} | Time Writing", "{Feature} _ time writing", "{Feature}-Time Writing" and so on is renamed with its Feature like "{Feature} - Time Writing", keeping the separator and spelling typed; a story without month Tasks follows when its name is an earlier title of the Feature (its Azure DevOps history). Leave kinds, holidays and people's own titles are still left alone (BKL-36; fixes KB-168).

**Added**
- **Time Writing titles checked when Time Writing loads** — your own Features renamed directly in Azure DevOps get their Time Writing titles renamed silently, at most 10 Features per page load (BKL-54).
- **Fix Time Writing titles… on Backlog Health** — checks the Time Writing backlog, previews each stale story and month Task title (Feature, ID, type, from → to; the proven ones ticked) and renames the ticked ones in the background; needs "Edit the fields of a work item"; the title history is read for at most 50 Features per run (CON-144).

DF-705, SM-424, KB-168; TC-BKL-25, TC-BKL-43, TC-CON-105.
