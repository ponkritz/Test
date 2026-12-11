---
bump: minor
---
**Changed**
- **One switch per desktop installer** — the Actions variable `BUILD_INSTALLERS` is replaced by two: `BUILD_WINDOWS_INSTALLER` builds and publishes the Windows installer, `BUILD_MACOS_INSTALLER` the macOS disk image; each is switched on or off on its own, and a version's release carries the installers that were built. This repository resumes the installers (they were off from 7 to 11 Dec 2026) by setting the variables it wants (CI-14, LIM-439).

TC-CI-10, DF-883.
