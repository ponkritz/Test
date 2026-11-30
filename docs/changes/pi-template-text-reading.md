---
bump: minor
---
**Added**
- **Template check** — after uploading the PI Review Meeting template, and for the template in Storage, Admin → Feature & PI setup → PI Review form → Meeting template lists per template slide (Title, person divider, Feature, closing slide, with its number in the file) the shapes, text boxes, table cells, paragraphs with text, the placeholders recognised and the unknown ones, and how the file is written (prefixes, Strict, groups, AlternateContent, placeholders placed by the layout) — never the slides' own text; a slide without text is named in a warning (PIR-190).

**Fixed**
- **Template slides without text** — the template's text is read whatever program saved it: other namespace prefixes or the default namespace, Strict Open XML, attributes, quotes or spaces in the text tags, placeholders split over runs by the spell check (a bold label before them stays bold), text in groups, AlternateContent and table cells, placeholders placed by the layout — by the upload check, Download .pptx and the HTML deck alike (KB-232; PIR-110, PIR-111, PIR-168, PIR-171, PIR-172 changed).
- **Title text cut off** — runs of different sizes in one paragraph keep their own sizes in the HTML deck and the .pptx, each line as high as its largest run, and text that does not fit its box is never hidden above it (KB-233; PIR-168).

DF-732, DF-733, SM-443; KB-232, KB-233; TC-PIR-249…TC-PIR-257.
