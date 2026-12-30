# Agent Instructions

Refer to [README.md](./README.md) for project context and design references.

- **Module independence** — Keep page-specific logic, state, styles, and tests within the feature. Access other modules through public interfaces.
- **Functional independence** — Make each feature previewable and testable without a backend. Use deterministic fixtures and live data through the same interface.
- **Visual quality** — Follow approved references. Check hierarchy, spacing, typography, and interaction states with realistic content at different window sizes.
- **Verification** — Run relevant checks, inspect UI changes, and report what remains unverified.
- **Windows packaging** — Use `npm run pack` to update the single product at `release/win-unpacked/Nebula.exe` in the main checkout. Verify that executable after packaging. Use `npm run dev` or the build output for experiments. Keep the product path stable across releases and worktrees.
