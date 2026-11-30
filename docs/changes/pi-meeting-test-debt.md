---
bump: patch
---
**Tests**
- **The PI Review Meeting's build is tested as the page runs it** — the build of Conduct PI Meeting, Download .pptx and Open PI Meeting is its own step (no change in what it does), tested for the full scope and for a Product Owner's, a Team Member's and nobody's Review; a Product Owner's Review on screen has its own scenario (PIR-181, PIR-185, PIR-42).
- **The .pptx and the HTML deck agree slide by slide** for several arrangements — order, hidden slides, identities, titles and numbering (PIR-185, PIR-186).
- **More edges tested**: where the meeting's releases come from, branch by branch (PIR-54, PIR-57, PIR-161); no available capacity and a PI without Sprints over a year end (PIR-55, PIR-56); the arrangement reader's limits (PIR-183); each part of a template the HTML deck leaves out and the 2 MB of pictures in all (PIR-170).
- **On screen**: the keys on the slides, Reset to setup order and Download .pptx in Conduct (PIR-186, PIR-188); the Meeting template panel's refusals, Remove template with its confirmation, a newer template kept and a read-only Git token (PIR-110).
- Assertions that could not fail now check the values: the analytics figures always (no switch skips them), the Title's date, the team utilization and the identities of the .pptx's Feature slides (PIR-42, PIR-55, PIR-171, PIR-186).

TC-PIR-240…TC-PIR-248.
- **Found, not fixed:** a hidden person whose name is longer than about 193 characters shows again after a reload (KB-231, open).
