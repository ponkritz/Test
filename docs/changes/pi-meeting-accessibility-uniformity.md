---
bump: patch
---
**Changed**
- **Arrange slides uses a Show tick box** instead of Hide / Show buttons, as the Slides list of the setup does; its moves are **↑** / **↓** like the setup's, and after a move the focus stays on the row, and each section says how many slides it has ("3 slides") (PIR-186; KB-223, KB-227).
- **Fit to window / Actual size** under the slide of Open PI Meeting: Actual size shows the 1280 × 720 slide at its size, so browser zoom enlarges its text; Fit to window stays the default. The downloaded file keeps fitting the window (PIR-186; KB-222, LIM-360).
- **The one-group pop-up's main action is Update group**: it changes the list, Save to Git saves it; every ↑ / ↓ of the setup is named "Move {name} up / down" (PIR-86, PIR-106; KB-228).
- **UI standards** (approved by the product owner on 30 Nov 2026): ↑ / ↓ are allowed button symbols; new rules for a file upload (the shared FileButton), a slide viewer and unsaved changes in a full-size pop-up (UI-STANDARDS §3, §4, §4b, §6).
- **Edit meeting presentation… and Upload template… are their panel's action**, with the reason line under the heading, as Edit groups… (PIR-58, PIR-110; KB-227).

**Fixed**
- **Upload template… / Replace template… can be reached and used with the keyboard** — in the PI Review Meeting template panel and in the Monthly pack setup (PIR-110, PCK-08; KB-220).
- **Remove template says what changes**: Download .pptx, Conduct PI Meeting (and its copy in Git) and Open PI Meeting use the built-in look; saved meetings keep theirs (PIR-110; KB-221). While a template is saved the reason line says so, and "Loading the template…" is announced (KB-227).
- **The meeting on screen works with the keyboard and screen readers**: the Review / Conduct choice with the arrow keys and a greyed, skipped Conduct when it cannot be used; a slide change announces the slide's name; closing the meeting returns the focus to Open PI Meeting; on My PI Review a disabled Open PI Meeting always shows its reason (PIR-181, PIR-186; KB-224, KB-225, KB-226).
- **In the HTML file the slide overview is modal** (Tab no longer reaches the slides under it), template titles are headings and template pictures are named by their alternative text (PIR-46, PIR-169; KB-229). Meetings saved by earlier versions still open from the app (PIR-47).

KB-230 (a Windchill view's upload button, open); TC-PIR-230…TC-PIR-238.
