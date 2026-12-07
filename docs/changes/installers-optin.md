---
bump: minor
---
**Changed**
- **Desktop installers are built only where asked for** — CI builds and publishes the Windows installer and the macOS disk image only in a repository whose Actions variable `BUILD_INSTALLERS` is `true`. This repository does not set it: every merge is still validated (now on Linux), tested end to end, tagged, released (without installer files) and deployed as the web app, while the `desktop-latest` release keeps the last installers published here, so a desktop app installed from this repository finds no newer build. A copy of the repository that sets the variable builds its own installers and must point its desktop app at its own `desktop-latest` release (CI-14, CI-01…03, CI-10; TC-CI-10; LIM-439; DF-883).
