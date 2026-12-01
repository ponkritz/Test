---
bump: minor
---
**Changed**
- **PI Review slide fields from the data** — on the Feature slide of the team's PowerPoint template, {ExpectedStatusAtPIClosure} is now worked out from the Feature: Done when it is Closed, On Hold with the tag "On Hold" or "[On-Hold]" in its title, Not completed when it is open and moving to a later PI (Move to next PI = Yes in its review, or moved in Azure DevOps), otherwise empty; {ReasonForNotCompletingFeature} is the optional reason written with Move to next PI = Yes in the Feature's review for this PI. No review-form field is needed any more (fields of those labels stay available as {Field:…}). The built-in layout shows a Feature description and a Definition of Done box on a Feature slide when a Feature has them (PIR-196, PIR-197 changed; LIM-371 resolved).

DF-752, SM-404, SM-451; TC-PIR-119, TC-PIR-267, TC-PIR-270, TC-PIR-271.
