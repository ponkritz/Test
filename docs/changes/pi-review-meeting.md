---
bump: minor
---
**Added**
- **PI Review meeting date** — the Scrum Master and the Tool Owner set the date of each PI's PI Review meeting on Admin → PI Review setup → Review start (PI Review meeting, Edit meeting dates…), saved to Git with the PI Review form setup; an app before this version drops the dates when it saves the form setup, so update everyone with Force Update (PIR-218, LIM-530).
- **The reminder until the day before the meeting** — with a meeting date the PI review reminder goes on until the day before the meeting (also after the PI's end date) and shows both "PI X closes on … — in N days." and "PI Review meeting on … — in N days." (PIR-219).
- **Move to the next PI after the meeting** — from the day after the meeting, a pop-up asks each person to move their Features whose own review for the PI says Move to next PI: Yes to the PI the review names; Move N Features sets the Iteration Path of each Feature and its open User Stories (nothing else), Later asks again on the next opening; needs "Move to another Sprint or PI", dev.azure.com only (PIR-220, PIR-221, PIR-222, LIM-531, LIM-532).

DF-1040, DF-1041, DF-1042, DF-1043; R-61, SM-600, SM-601; LIM-530, LIM-531, LIM-532; TC-PIR-299…TC-PIR-308.
