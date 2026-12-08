---
bump: patch
---
**Fixed**
- **Releases in the PI reads the Windchill exports** — the PI Review Meeting's Releases in the PI no longer says "Releases of Windchill exports are not read by the meeting": every ticked Windchill stream (S&S IT, ECP — each of its exports —, a custom Windchill stream) counts the releases of its imported export exactly as Pulse Check counts them for a month, each release once over the PI; a Windchill release goes by its months, kept when one of them is a month of the PI (the month whose 15th is inside the PI's dates). A stream without an imported export shows "—" with "No Windchill export imported for <stream>"; Releases per Epic lists the releases as Completed (PIR-208; PIR-54, PIR-161 changed).
- **Content / Model Releases counts in the meeting as on its page** — its Azure DevOps and model releases together, each once, and S&S IT no longer counts the documents counted for Content / Model Releases (PIR-209).
- **No Release Classification for a Windchill row** — the column shows "—" without a note; DP, CP and the other Azure DevOps streams are unchanged (PIR-210).

DF-948, DF-949; SM-535; LIM-485 (LIM-216, LIM-311 updated); TC-PIR-285…TC-PIR-288 (E2E `pi-meeting-executive.e2e.mjs`).
