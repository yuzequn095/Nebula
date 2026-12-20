# Nebula

Nebula is a personal AI workspace for everyday tasks and experiments with models, agents, and workflows.

## Desktop client

The first client targets desktop operating systems. Electron manages windows and access to system features. React renders the workspace. The visual design will evolve through prototypes and review.

## Independent development

Each feature can be designed and tested with local sample data before a backend is available. For example, the session list can simulate a failed request and a successful retry without starting a server. A live service such as Daedalus can later supply data through the same interface.

## Status

Nebula has a runnable desktop shell with offline sample data for Chat, Agent, and Appearance settings. Model calls, task execution, and file operations are not connected.

Node.js 22.12 or newer is required.

```sh
npm ci
npm run dev
```

Use `npm run typecheck` and `npm test` for checks, `npm run build` for production bundles, and `npm run pack` for an unpacked app for the current platform.

## Project references

- [Desktop design](./design/design-overview.md) — Layout, typography, and app icons.
- [Agent instructions](./AGENTS.md) — Development and verification principles.

Keep design decisions and their rationale in the relevant design documents. Link to source code and assets where they live.
