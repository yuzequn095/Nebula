# Nebula

Nebula is a personal AI workspace for everyday tasks and experiments with models, agents, and workflows.

## Desktop client

The first client targets desktop operating systems. Electron manages windows and access to system features. React renders the workspace. The visual design will evolve through prototypes and review.

## Independent development

Chat tests inject a deterministic client through the same interface as the desktop bridge. The default workspace starts empty. Creating chats and editing drafts work offline.

## Desktop development

Use Node.js 22.12 or newer. Run `npm ci` once, then `npm run dev` to open the app.

Use `npm run typecheck` and `npm test` for offline checks, `npm run build` for production bundles, and `npm run pack` for an unpacked app. The optional bridge tests run with `py -3.10 -B -m unittest discover -s scripts`.

## Chat with Daedalus on Windows

Use Python 3.10+ and install the [Daedalus Gateway dependencies](https://github.com/yuzequn095/Daedalus/blob/main/daedalus/gateway/README.md) in the interpreter that runs the bridge. Nebula requires a Gateway version with both `Gateway.list_chat_options()` and `Gateway.chat(binding_id=..., messages=...)`. Update your trusted Daedalus checkout first. A Gateway without the lookup method shows a configuration message asking you to update Daedalus.

Keep the trusted `Nebula` and `Daedalus` checkouts side by side. Double-click `release\win-unpacked\Nebula.exe` or run `npm run dev`. Nebula finds the sibling Gateway relative to its own files and uses the Windows Python launcher to locate Python 3.10, falling back to the default Python 3 if it is 3.10 or newer. Discovery runs on demand and leaves Windows settings unchanged.

If you move the app, use a virtual environment, or keep the Gateway elsewhere, set the relevant absolute path before launching Nebula. Each setting overrides its own discovery step. The following example runs from the Nebula checkout.

```powershell
$env:NEBULA_DAEDALUS_ROOT = (Resolve-Path ..\Daedalus).Path
$env:NEBULA_PYTHON = py -3.10 -c "import sys; print(sys.executable)"
& .\release\win-unpacked\Nebula.exe
```

### Discover options offline

Choose **New → Chat** (Ctrl+N or ⌘N opens the menu), then **Select model → Qwen3 → Qwen3-1.7B** for the example registration. Reopen the picker to refresh after changing registrations in Daedalus. Each lookup reads the registered chat bindings offline without contacting services or reading credentials. A listed option does not guarantee service availability or access.

The picker groups options by family ID and displays the registered family and model names. Each chat keeps its chosen binding ID across renames. If a binding disappears, Nebula keeps the history and draft and asks you to select again. Choosing a replacement does not send any messages.

### Send a message

The selected service must be ready. For the local Qwen example, reuse the running llama.cpp server or, with port 9931 free, start it separately.

```powershell
llama serve -hf Qwen/Qwen3-1.7B-GGUF:Q8_0 --host 127.0.0.1 --port 9931 --alias qwen3-local --ctx-size 4096 --parallel 1
```

Wait for `/health` to report `ok` and `/v1/models` to show the Q8_0 model loaded with alias `qwen3-local`. Nebula does not start or stop the model service.

Enter sends and Shift+Enter adds a line. The bridge checks the binding against the current options on the same Gateway instance before sending the completed turns and the new message once. Only one send runs at a time. Replies are non-streaming text and keep their original model names. Chats, drafts and choices stay in window memory and clear on reload or restart.

## Project references

- [Desktop design](./design/design-overview.md) — Layout, typography, and app icons.
- [Agent instructions](./AGENTS.md) — Development and verification principles.

Keep design decisions and their rationale in the relevant design documents. Link to source code and assets where they live.
