# Multi-Role Kanban (v1.1.0)

**Multi-Role Kanban** is a dual-mode (**Round-Robin Parallel Board** & **@Mention Group Chat**) multi-role AI collaboration plugin for DeepSeek Harness (DSH). Bind any available DSH model per role to compare parallel perspectives side by side or run sequential, context-aware group discussions.

## Preview

**Group Chat Mode — `@Mention` Serial Replies & Per-Role Models**  
Shared timeline with a right-hand Members drawer, `@` autocomplete popover, serial multi-mention queue, speaker-attributed context, collapsible reasoning, and token/duration stats:

![Group Chat Mode](images/group-chat.jpg)

**Round-Robin Mode — Parallel Multi-Perspective Board**  
Independent multi-turn context per role with live SSE streaming, per-card DSH model pickers, and adaptive Grid / Swimlane layouts:

![Round-Robin Mode](images/round-robin.jpg)

**Redesigned Settings — Overview, Role Cards & Model Overrides**  
Overview stats strip, Host persistence indicator, runtime language switcher, live search, drag-to-reorder, and JSON import/export:

![Settings View](images/settings.jpg)

**Preset Role Packs — Ready-to-Use Team Templates**  
Includes *Task Breakdown*, *Requirement Review*, *Design Debate PK*, and *Incident Triage* with one-click Append or Replace:

![Preset Role Packs](images/presets.jpg)

## Key Capabilities

- **Dual Collaboration Modes**:
  - **Round-Robin Mode**: Parallel streaming cards with independent per-role memory, Grid / Swimlane views, and a compact tray for disabled roles.
  - **Group Chat Mode**: Shared conversation timeline with a right-hand Members panel, `@` mention autocomplete, serial multi-mention reply queue, and one-click **Speak / Round all**.
- **Per-Role DSH Model Selection**: Live discovery from DSH's available model catalog; assign dedicated models per role directly from card headers, the group members drawer, settings cards, or the role editor.
- **Stop Controls, Reasoning & Stats**: Per-card, queue, and global Stop buttons; collapsible Thinking/Reasoning panels with live character counts; duration and token usage metrics; smart auto-scroll.
- **Moderator Synthesis & Markdown Export**: One-click synthesis into *Key Conclusion / Consensus / Divergences & Risks / Recommended Actions* and full `.md` export.
- **Preset Packs & Host-Side Persistence**: 4 built-in role packs, JSON import/export, 6-second Undo toast, and atomic Host JSON persistence (no browser 5MB cap).
- **Runtime i18n (`zh` / `en`)**: Automatically follows DSH locale with a manual switcher in Settings.

## Getting Started

1. Enable the plugin and open **Multi-Role Kanban** from the DSH left sidebar.
2. Start a **`⊞ Round-Robin`** or **`@ Group Chat`** session from the history sidebar.
3. Customize roles, load preset packs, or assign per-role DSH models in **Settings → Multi-Role Kanban** (or inline on any card/member).
4. Click **Synthesize** for a moderator summary or **Export MD** to save the discussion.
