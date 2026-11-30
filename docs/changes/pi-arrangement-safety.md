---
bump: minor
---
**Fixed**
- **The PI meeting's arrangement and HTML copy go to the PI the meeting was built for** — when the PI was changed on PI Review while Open PI Meeting was building, the first PI's meeting opened on the second PI's page and its Save arrangement to Git and Download HTML wrote into the second PI's folder. The meeting now carries its PI; a build that ends after the PI was changed is not opened, and Background jobs says so (PIR-187, PIR-188; KB-179).
- **A newer arrangement saved by someone else is kept** (product-owner decision D1, "Keep theirs, tell me") — a Save from a meeting opened before another conductor saved used to replace their arrangement. Now theirs is kept, the failed Background jobs entry and a warning on the meeting name who saved it, **Reload their arrangement** shows it, and Save is disabled until then (PIR-187; KB-180, LIM-323).
- **No Save after the arrangement could not be read** — when the saved arrangement could not be read or used (offline, refused, another schema, broken, another PI), Save arrangement to Git is disabled with the reason instead of overwriting it; without Git storage the meeting says that no saved arrangement is read (PIR-183, PIR-187; KB-181).
- **Long PI names** — a PI name cut to the folder's 40 characters no longer ends in "-" or ".", which made every save of that PI fail (PIR-183; KB-182, LIM-324).

**Changed**
- **Close asks before discarding arrangement changes** — Close, × or Escape with changes not saved asks **Keep editing** / **Discard changes** (PIR-187; LIM-322). A new question in the meeting, hence a minor release.

DF-702, DF-707; SM-420; KB-179…KB-182; LIM-322…LIM-324; TC-PIR-183, TC-PIR-184, TC-PIR-187, TC-PIR-192…TC-PIR-195.
