---
bump: minor
---
**Changed**
- **PI Review Testing (preview) builds the full PI Review Meeting** — Open PI Meeting builds the whole PI Review Meeting of the chosen PI exactly as PI Review → Open PI Meeting does (setup, Slides order, hidden kinds, executive and Feature slides, discussion modes, Story reviews, team template, Review / Conduct) and adds question → action slides in the same look right after their topic, with Focus areas and the Action list before the template's closing slide (PRT-15, PRT-16). The preview's own figure, title, theme and risk slides are gone (PRT-02…PRT-05, PRT-07, PRT-08, PRT-13 retired; LIM-540, LIM-541, LIM-544 closed).
- **Its own slide arrangement** — in Conduct the action slides are sections of their own, moved and hidden like any slide; the arrangement is saved with the Actions in `pi-review-testing/PI-<pi>.json`, never in the real meeting's arrangement (PRT-10…PRT-12, PRT-17; LIM-548).
- **Downloads** — Download .pptx and Download HTML give the deck with the typed Actions, focus areas and action list in this arrangement, named `PI-Review-Testing-…` and not saved to Git (PRT-19; LIM-547). Record risk…, Record improvement… and Create Feature… stay on screen under their slides (PRT-18); the page shows what is typed at a glance (PRT-20).
- **The PI Review Meeting is unchanged** — the one optional extension point `Meeting.extra` (none by default) leaves its deck, HTML and .pptx byte for byte the same (PRT-21).

DF-1050…DF-1052, DF-1056, DF-1057, R-62, SM-610…SM-612, SM-614; LIM-540…LIM-544, LIM-547, LIM-548; TC-PRT-01…TC-PRT-12.
