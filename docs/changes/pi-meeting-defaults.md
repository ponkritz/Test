---
bump: minor
---
**Changed**
- **PI Review Meeting: saved presentation settings are stored in full** — when the Meeting presentation is saved, `pi-review-form.json` now holds every value (footer, title, subtitle, colours, slide order, title page and the rest), not only those that differ from the defaults. A default changed in a later version therefore no longer changes the deck of a team that saved its settings. Files saved before load as before and are written in full at their next save; a team that never saved its Meeting presentation still follows the defaults of the version in use. Two saves made at about the same time still merge key by key (PIR-200, PIR-58; decision D7; TC-PIR-275; LIM-340; DF-884).
