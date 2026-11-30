---
bump: minor
---
**Added**
- **Editable Review meeting advice** — in Admin → Feature & PI setup → PI Review form, the values of "Advise to discuss the Feature during the Review meeting" are edited like any choice, each with what it shows in the PI Review Meeting: Learnings and Struggles, Learnings only, Struggles only, or no Feature slide. The built-in values are Review Offline, Discuss Learnings in Review Meeting, Discuss Struggles in Review Meeting and Discuss during Meeting; reviews already answered "Discuss during Meeting" need no change, and "Offline Review" reads as Review Offline (PIR-194).
- **The Feature slide shows only that part** — in the HTML deck, the template's Feature pages and the .pptx a Feature's slide shows only its Learnings, only its Struggles or both, as its advice says; a Feature reviewed offline has no Feature slide and is listed on its person's divider (in a template: the new placeholder {ReviewedOffline} of slide 2). Every value that shows the Learnings or the Struggles counts as Discuss during Meeting, also in the Topics for discussion (PIR-195).
- **More placeholders for the team's template** — {FeatureDescription} and {DefinitionOfDone} (the Feature's Description and Acceptance Criteria (Feature DoD) from Azure DevOps, as plain text), {Field:Name} for any field of the PI Review form, and {ReasonForNotCompletingFeature} / {ExpectedStatusAtPIClosure} for the form fields of those labels — empty until the team adds them, since the built-in form has no such fields (PIR-196, PIR-197).

**Changed**
- PI Review: the advice "Offline Review" is now called **Review Offline**, also in the Review mode column and filter and on the meeting's tiles (PIR-13, PIR-15, PIR-41, PIR-44, PIR-45, PIR-60, PIR-111, PIR-112).

DF-750, DF-751, DF-752, SM-450, SM-451; LIM-370, LIM-371, LIM-372; TC-PIR-260…TC-PIR-269.
