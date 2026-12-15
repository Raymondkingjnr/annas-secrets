# Change receipt

```
OBJECTIVE:        Put the mobile admin sidebar menu button in the navbar and remove it from the workspace heading.
CHANGED:
  - Added a client `AdminShell` for the sticky admin navbar and shared sidebar state.
  - Moved the mobile menu button from the workspace heading to the navbar, shown on the admin workspace route.
  - Kept the sidebar drawer backdrop, close button, and close-on-selection behavior.
VERIFIED:
  - Prettier on the touched TSX files completed.
  - `env -i PATH=/usr/local/bin:/usr/bin:/bin HOME=/Users/user pnpm lint` -> exit 0, no warnings.
  - `env -i PATH=/usr/local/bin:/usr/bin:/bin HOME=/Users/user pnpm exec tsc --noEmit` -> exit 0 (0 errors).
  - `git diff --check` on touched files -> exit 0.
NOT VERIFIED:
  - Browser review at mobile and desktop widths.
DECISIONS:
  - Kept the shared admin header unchanged; the menu toggle sits alongside the workspace title and only controls section navigation.
RISKS:
  - Navbar and drawer interaction still need a browser check at narrow and wide viewport sizes.
APPROVAL NEEDED: None.
HARNESS UPDATE:   None.
```
