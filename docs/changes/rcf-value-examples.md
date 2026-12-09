---
bump: major
---
**Added**
- **Examples for each dropdown value** — in Edit… of a dropdown field of risks, improvements or AI initiatives (the title's list, Fixed and Adaptive dropdowns, the Status, the Tool) every value has an optional Examples text (up to 300 characters; no e-mail address, no token). Record … and Change… show them under each value of the open list and, once a value is picked, as "Examples: …" under the field; a Fixed dropdown with examples is the searchable list. The page's table and CSV export are unchanged (RCF-18, RCF-19, RCF-20).
- **Paste values…** — fills a dropdown's values and examples from a pasted Markdown table (header, separator and number column skipped), rows copied from Excel or Word, or "Value — Examples" lines; same names get the examples, new values are appended, nothing is removed; a preview counts both first (RCF-22).

**Changed**
- **Record pop-ups: just the field and its count** — the Record pop-up and Change… show no help sentences under the fields; a text with a limit shows its character count ("35 / 2,000"), the rules are in one ⓘ About these fields (RCF-21; RSK-02, RSK-04, IMP-02, AII-02, AII-03, RCF-04 changed; UI-STANDARDS §3).

**Breaking**
- **A kind whose dropdown values have Examples cannot be opened by v17.3.1 and older** (they write nothing over it): update every web and desktop client first. A list without examples is written as before (RCF-20, RCF-09 changed; LIM-504).

DF-990…DF-994, SM-560, R-51, LIM-504; TC-RCF-16 (UAT), TC-RCF-17, TC-RCF-18, TC-RCF-19.
