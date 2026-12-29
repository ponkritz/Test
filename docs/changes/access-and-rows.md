---
bump: patch
---
**Fixed**
- **Roles:** only a person who may manage access can change the roles (CON-131). The roles of one repository no longer apply in another one while its own are read (CON-101). The shared Feature setup, Epic setup and starter views are checked again where they are written (CON-269).
- **Recorded changes** name the signed-in person instead of a fixed name, also on Admin → Overview (CON-270).
- **Month locks:** nothing is saved while you type. Each change of a month is made in a pop-up and needs your own reason (MON-23); the default days have **Edit default days…** (MON-21).
- **People:** a profile kept under another spelling of the name is shown and changed, not written a second time (CAP-58).
- **On-Demand pages:** a row someone else changed meanwhile is not deleted (OND-33). Editing a row needs your work email, which the row lock names (OND-35).

DF-139, DF-179, DF-180, DF-422, DF-516; SM-909; TC-CON-175…TC-CON-178, TC-MON-14, TC-CAP-88, TC-OND-220, TC-OND-221.
