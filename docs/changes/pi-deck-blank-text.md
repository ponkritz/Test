---
bump: patch
---
**Fixed**
- **Open PI Meeting showed slides without text** (product owner, 30 Nov 2026) — in the dark theme the slides on screen took the app's text colour (light on the white slide): the file's own font and text colour now reach each slide, and nothing of the app is passed on (PIR-189, KB-173).
- **Template text on navy shapes and tables** — text of the team template that has no colour of its own is now checked against what it is drawn on (its fill or gradient, the shape beneath a text box, a table cell) and takes the theme's readable colour there when it reads below WCAG AA (4.5:1, 3:1 for large text); a colour written on the text is kept unless it cannot be seen at all there. In the meeting on screen and the HTML file alike (PIR-168, KB-174).
- **A team template with an unusual colour map** no longer breaks the HTML deck and the meeting on screen: a text colour that names a theme slot the template does not have takes the usual one (PIR-168, KB-176). **Open PI Meeting** shows why when the slides cannot be built, instead of "Building the slides…" for ever (PIR-189, KB-177). Template slides with fixed text only (no placeholder) keep that text.
- **Who conducts, in the messages** — the meeting's messages name the "PI Review Meeting: conduct" right and its default holders — Scrum Master, Admin, Tool Owner and People Manager (People Manager was left out) (PIR-40, PIR-180, PIR-181, KB-178; SM-273).
- **My PI Review: Review only** — the meeting's mode bar on My PI Review no longer shows a Conduct it cannot use; a holder of "PI Review Meeting: conduct" is told to arrange and download it on PI Review (PIR-186, KB-175).

DF-706; TC-PIR-170, TC-PIR-188…TC-PIR-191.
