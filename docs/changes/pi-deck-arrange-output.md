---
bump: minor
---
**Added**
- **PI Review Meeting on screen: Review and Conduct** — product owner request of 30 Nov 2026 ("re-arrange in the output, not as part of setup … Re-arrange, Hide"): **Open PI Meeting** on PI Review and My PI Review shows the meeting in the app. **Review** (everyone, look only) shows the whole deck to the Scrum Master, Admin, Tool Owner and the PI Review leads, and to a Team Member or Product Owner only their own Features' sections and Features not reviewed — no overview slides (PIR-181). **Conduct** moves and hides **sections and single slides** (Up, Down, Hide / Show, Reset to setup order) and **Save arrangement to Git** keeps the arrangement with this PI's meetings (`arrangement.json`, a newer one saved by someone else kept); the slides on screen, Download HTML / .pptx, Conduct PI Meeting and the HTML copy in Git all follow it, in the team template's look too (its dividers and Feature slides; the closing slide stays last); new Features take their setup place, the next PI starts from the setup (PIR-182…PIR-189; PIR-40, PIR-47, PIR-106, PIR-112 changed).

**Changed**
- **New permission "PI Review Meeting: conduct"** (`pireview.conduct`, Role rights → Reports and sharing; permissions 10) decides who sees Conduct PI Meeting and Download .pptx and who uses Conduct: Tool Owner, Admin, Scrum Master and People Manager in the starting matrix (People Manager keeps conducting, as today). An existing roles file keeps it for every role that holds "PI Review: post the review of a Feature" or "PI Review: set up the review form" (e.g. the People Manager), so whoever conducted before still can; an Admin can change it in Role rights (PIR-180).

DF-700…DF-704; SM-420…SM-423; LIM-320…LIM-323; TC-PIR-42, TC-PIR-180…TC-PIR-187.
