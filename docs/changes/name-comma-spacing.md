---
bump: patch
---
**Fixed**
- Team Capacity and every capacity figure find a person's Time tracking started when Azure DevOps gives the name with a space before the comma ("Surname , First") and People saved it as "Surname, First": a new joiner is no longer counted from the default start date before they joined (CAP-68, KB-237). The same holds for any two spellings that Azure DevOps gives the same work e-mail (the team list and the Assigned To of the hours).
