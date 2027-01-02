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

Choose **New → Chat** (Ctrl+N or ⌘N opens the menu), then **Select model → Family → Model**. Reopen the picker to refresh after changing registrations in Daedalus. Each lookup reads the registered chat bindings offline without contacting services or reading credentials. A listed option does not guarantee service availability or access.

### Choose effort

If the binding offers reasoning levels, the picker opens **Effort**. Confirm a choice each time you select a model, even when reselecting the same one. The first item has keyboard focus until you move it. Only a click or keyboard activation confirms a choice.

- **Default** follows the service default. Nebula omits `effort` entirely.
- **None (Off)** turns reasoning off by sending `"none"`. It appears only when the binding supports it.
- Other levels come from the binding in the order declared by Gateway. Nebula sends the exact native value for each request.

Click the current effort beside the model to change just that setting. Left Arrow returns to the previous level. Escape or a click outside cancels and keeps the last valid choice. Switching chats discards any unconfirmed choice. If a binding or a chosen native level disappears, Nebula keeps the history and draft and asks you to select again.

Manual levels require a Gateway that exposes `ChatOption.supported_efforts` and accepts the optional `effort` keyword on `Gateway.chat`. A binding with no levels, including one from an older Gateway without this attribute, is ready as soon as you select the model. The effort control stays hidden and the bridge uses the original two-argument call.

### Send a message

The selected service must be ready and accessible to Daedalus. See the Gateway guide above for service setup. Nebula does not start or stop the model service.

Enter sends and Shift+Enter adds a line. Choosing a model or effort never sends a message. Changing models in the same chat keeps the full conversation. Your next send includes the completed turns and the new message, with effort applied only to that request. Start a new chat for a separate history.

The bridge checks the binding and any explicit effort against fresh options on the same Gateway instance before sending once. Only one send runs at a time. Replies are non-streaming text and keep their original model names. Each chat retains its own draft and confirmed choice in window memory until reload or restart.

## Project references

- [Desktop design](./design/design-overview.md) — Layout, typography, and app icons.
- [Agent instructions](./AGENTS.md) — Development and verification principles.

Keep design decisions and their rationale in the relevant design documents. Link to source code and assets where they live.
