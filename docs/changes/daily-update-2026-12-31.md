---
bump: patch
---

**Dependencies**

- js-yaml 4.3.3 (build-time override) fixes the high advisory GHSA-2xrw-5p2q-h55j: a crafted file could use up the computer's resources. Only the tools that build the desktop installer use it, not the app.
- https-proxy-agent 5.0.2 (build tools).
