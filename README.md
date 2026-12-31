# Nebula

Nebula is a personal AI workspace for everyday tasks and experiments with models, agents, and workflows.

## Desktop client

The first client targets desktop operating systems. Electron manages windows and access to system features. React renders the workspace. The visual design will evolve through prototypes and review.

## Independent development

Chat tests inject a deterministic client through the same interface as the desktop bridge. The default workspace starts empty. Creating chats and editing drafts work offline.

## Desktop development

Use Node.js 22.12 or newer. Run `npm ci` once, then `npm run dev` to open the app.

Use `npm run typecheck` and `npm test` for offline checks, `npm run build` for production bundles, and `npm run pack` for an unpacked app. The optional bridge tests run with `py -3.10 -B -m unittest discover -s scripts`.

## Local chat on Windows

Use Python 3.10+ with the [Daedalus Gateway dependencies](https://github.com/yuzequn095/Daedalus/blob/dc2db9674f764efca60b96821b575e4793f62951/daedalus/gateway/README.md#start-and-verify-the-local-server). Reuse a running llama.cpp server if it already serves the model. Otherwise, with port 9931 free, start it in a separate PowerShell terminal.

```powershell
llama serve -hf Qwen/Qwen3-1.7B-GGUF:Q8_0 --host 127.0.0.1 --port 9931 --alias qwen3-local --ctx-size 4096 --parallel 1
```

For model selection, keep the trusted `Nebula` and `Daedalus` checkouts side by side. Double-click `release\win-unpacked\Nebula.exe` or run `npm run dev`. Nebula finds the sibling Gateway relative to its own files and uses the Windows Python launcher to locate Python 3.10, falling back to the default Python 3 if it is 3.10 or newer. Discovery runs on demand and leaves Windows settings unchanged.

For sending, wait for `/health` to report `ok` and `/v1/models` to show the Q8_0 model loaded with alias `qwen3-local`. Nebula does not start or stop the model service.

If you move the app, use a virtual environment, or keep the Gateway elsewhere, set the relevant absolute path before launching Nebula. Each setting overrides its own discovery step. The following example runs from the Nebula checkout.

```powershell
$env:NEBULA_DAEDALUS_ROOT = (Resolve-Path ..\Daedalus).Path
$env:NEBULA_PYTHON = py -3.10 -c "import sys; print(sys.executable)"
& .\release\win-unpacked\Nebula.exe
```

Choose **New → Chat** (Ctrl+N or ⌘N opens the menu), then **Select model → Qwen → Qwen3-1.7B**. Enter sends and Shift+Enter adds a line. The picker reads registrations offline. Each send calls Daedalus once with that chat’s completed turns and the new message. Only one request runs at a time and replies appear as non-streaming text. Chats, drafts and model choices stay in window memory and clear on reload or restart.

## Project references

- [Desktop design](./design/design-overview.md) — Layout, typography, and app icons.
- [Agent instructions](./AGENTS.md) — Development and verification principles.

Keep design decisions and their rationale in the relevant design documents. Link to source code and assets where they live.
