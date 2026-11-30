---
bump: minor
---
**Changed**
- **Links outside a PowerPoint template are removed from the PI Review Meeting's .pptx** — pictures, objects (OLE), video and audio linked to a web address or a file path, on the template's masters, layouts or the slides used, are removed from every deck, so opening it fetches nothing; the Meeting template panel names what is removed after the upload. Hyperlinks in the text are kept. This is the **recommended default of decision D6 — the product owner may change it** (PIR-110, PIR-112; KB-191).
- **The Monthly pack's template is checked like the meeting's** — at most 2,000 parts, no unsafe part names, no macros, ActiveX, .potx or DOCTYPE, at upload and again before Download .pptx (PCK-08; KB-194).
- **Open (PI Review Meetings) refuses a saved file with planted links or redirects** and offers Download instead (PIR-47; KB-198).

**Fixed**
- **Git storage checks the right itself** before saving a PI Review Meeting, its slide arrangement or a PowerPoint template ("PI Review Meeting: conduct", "PI Review: set up the review form", "Monthly pack: setup"), and the templates are no longer saved with a read-only token; each writer writes only its own file (PIR-47, PIR-110, PIR-187, PCK-08; KB-190).
- **"$'" or "$&" in the Org name or a Monthly pack text no longer damages the .pptx** (PIR-112, PCK-08; KB-192); characters XML does not allow (U+FFFE, U+FFFF, a lone surrogate) are left out (PIR-113; KB-193); the built-in template takes only a #rrggbb accent (PIR-118; KB-195).
- **The .pptx no longer copies the template's comment authors**, and a template slide hidden in PowerPoint no longer hides the deck's Title, divider, Feature or closing slides (PIR-112, PIR-160; KB-196, KB-197).

DF-650, DF-710…DF-713; SM-272, SM-273, SM-405, SM-411, SM-416, SM-430…SM-433; LIM-330…LIM-332; TC-PIR-200…TC-PIR-209.
- **CI: the pull-request version check after a fresh release** — a pull request that took in a release commit made just after its base was recorded no longer fails "leave the version alone" (CI-09, KB-209).
