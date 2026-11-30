---
bump: patch
---
**Fixed**
- **PI Review Meeting slide content** — a Feature slide with a Product Owner shows its four facts on one row and no longer loses its byline and Story reviews in the HTML deck (PIR-68); the Topics for discussion tooltip reads "#ID Title" without a filler (PIR-65); Summary by Epic has one row per Epic, also when two Epics have the same title (PIR-68).
- **One person, one section** — the sections per person follow the key that Move and Hide use: names that differ only in letter case are one section, and a person called "Unassigned" is not merged with the Features without an Assigned To (PIR-158, PIR-182); an Assigned To that is only an e-mail address stays "Unknown" — nothing from the address goes into the deck (PIR-43, LIM-351); an Assigned To of only spaces is "Unassigned" on every slide (PIR-99).
- **Saved meetings** are listed again when Git storage is connected to another repository or branch (PIR-47).
- **Readable footer on template slides** — the slide number and footer text take the theme's dark or light text where the grey would not read on the slide's background, e.g. on a dark divider (PIR-169).
- Each team member's booked hours stay on every Feature slide (product-owner decision D2; LIM-350).

DF-730, DF-731, SM-271; TC-PIR-220…226; KB-210…216, LIM-350, LIM-351.
