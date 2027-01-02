# Desktop Design

Keep navigation stable as the workspace changes. Day and night use distinct title fonts and shared body typography to preserve line breaks.

- [App Icon](./icons.md) — Original artwork and appearance.

## Chat model and effort

The composer keeps the confirmed model and effort together. The model label can shorten on narrow windows so the effort and Send controls remain available. The picker groups models by family and uses the same popup for the final Effort step. Selecting the current effort opens that step directly.

Show **Default** first to follow the service, then the binding’s native levels in their original order. **None (Off)** explicitly disables reasoning when available. Bindings with an empty list and older Gateways without level metadata skip this step and hide the effort control.

Keyboard focus and the check mark have separate meanings. Focus indicates the next action, while the check mark identifies the confirmed choice. Suspend sending and retrying failed messages while the picker is open. Commit the model and effort together on confirmation. Cancel on Escape, outside click or chat switch, keeping the draft and any valid prior selection.

Each chat owns its selection. Changing models preserves the conversation for the next send. Effort applies to the current request only. A removed binding or native level requires reselection before sending.
