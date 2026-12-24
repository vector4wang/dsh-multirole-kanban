<p align="center">
  <img src="docs/images/banner.svg" alt="Multi-Role Kanban Banner" width="100%" />
</p>

<h1 align="center">Multi-Role Kanban</h1>

<p align="center">
  A dual-mode (<strong>Round-Robin Parallel Board</strong> &amp; <strong>@Mention Group Chat</strong>) multi-role AI collaboration plugin for <a href="https://github.com/deepseek-ai">DeepSeek Harness (DSH)</a>.<br/>
  Bind any available DSH model per role, compare parallel perspectives side by side, or orchestrate sequential group discussions.
</p>

<p align="center">
  <a href="https://www.npmjs.com/package/@vector4wang/dsh-multirole-kanban"><img src="https://img.shields.io/npm/v/@vector4wang/dsh-multirole-kanban?color=3964FE&logo=npm&label=npm" alt="npm version" /></a>
  <a href="https://www.npmjs.com/package/@vector4wang/dsh-multirole-kanban"><img src="https://img.shields.io/npm/dm/@vector4wang/dsh-multirole-kanban?color=0D9488&label=downloads" alt="npm downloads" /></a>
  <a href="https://github.com/vector4wang/dsh-multirole-kanban/stargazers"><img src="https://img.shields.io/github/stars/vector4wang/dsh-multirole-kanban?color=D97706&logo=github" alt="GitHub stars" /></a>
  <a href="./LICENSE"><img src="https://img.shields.io/github/license/vector4wang/dsh-multirole-kanban?color=7C3AED" alt="License" /></a>
  <img src="https://img.shields.io/badge/DSH-Plugin%20v1.1.0-3964FE" alt="DSH Plugin" />
  <img src="https://img.shields.io/badge/node-%3E%3D22.0.0-339933?logo=node.js&logoColor=white" alt="Node.js >= 22" />
</p>

<p align="center">
  <a href="./README.md">中文</a> · <strong>English</strong> · <a href="./CHANGELOG.md">Changelog</a> · <a href="https://github.com/vector4wang/dsh-multirole-kanban/issues">Issues</a>
</p>

---

## Dual Collaboration Modes

When breaking down ambiguous tasks, reviewing architecture proposals, or triaging incidents, a single AI perspective often misses blind spots. **Multi-Role Kanban** lets you assemble a cross-functional AI council inside DSH—each role backed by its own customizable prompt and DSH model:

| Mode | Best For | Context Model | Execution |
| :--- | :--- | :--- | :--- |
| **⊞ Round-Robin** | Task breakdown, blind multi-perspective analysis, parallel evaluations | Independent multi-turn conversation memory per role | Broadcasts once to all enabled roles with **parallel SSE streaming** in adaptive **Grid / Swimlane** layouts |
| **@ Group Chat** | Interactive debates, peer critiques, iterative roundtable refinement | Shared timeline with explicit `[User]` and `[OtherRole said]` speaker attribution | `@mention` one or more roles for **serial, context-aware replies** + one-click **Speak / Round all** in the right-hand Members drawer |

---

## Screenshots

### 1. Group Chat Mode — `@Mention` Serial Replies & Per-Role Models

Shared timeline with a live **Members** drawer on the right. Deep-blue user bubbles with frosted `@role` pills, color-coded AI response cards with collapsible reasoning blocks, duration/token stats, and speaker-aware follow-ups where later roles directly build on or challenge earlier ones:

![Group Chat Mode](docs/images/group-chat.jpg)

### 2. Round-Robin Mode — Parallel Multi-Perspective Board

All active roles stream structured Markdown side by side in balanced **Grid** or full-height **Swimlane** views. Pick a dedicated DSH model right in each card header, stop or retry individual cards, expand to full-screen zoom, or collapse disabled roles into a compact tray:

![Round-Robin Mode](docs/images/round-robin.jpg)

### 3. Redesigned Settings — Role Cards, Per-Role Models & Overview

Three-tier layout featuring an overview strip (active roles, custom model overrides, Host persistence indicator, runtime language switcher), live search & config toolbar, and draggable role cards with inline model pickers and clickable prompt previews:

![Settings View](docs/images/settings.jpg)

### 4. Preset Role Packs — Instant Team Templates

Switch scenarios in seconds with 4 built-in packs (*Task Breakdown*, *Requirement Review*, *Design Debate PK*, *Incident Triage*)—either **Append** or **Replace**:

![Preset Role Packs](docs/images/presets.jpg)

---

## Key Features

- **Dual Session Modes (`Round-Robin` & `Group Chat`)**: Dedicated session badges in the history sidebar, instant mode picker for new chats, and seamless switching on empty sessions.
- **Fluid `@Mention` Group Chat**:
  - Frosted autocomplete popover with keyboard navigation (`↑ / ↓ / Enter / Tab / Esc`) and full CJK IME composition safety;
  - Multi-mention serial reply queue with live queue preview and one-click **Stop queue**;
  - Right-hand **Members** panel showing online/offline toggles, reply counts, typing/queued indicators, `@` insert, **Speak**, and **Round all**.
- **Per-Role Model Selection from DSH Catalog**:
  - Host endpoint `/api/multirole-kanban/model` reads live providers & models directly from DSH (`llm.listProviders()` / `llm.listModels()`);
  - Switch any role's model inline in 4 places: **Round-Robin card header**, **Group Chat Members drawer**, **Settings role card**, and **Role editor modal**;
  - Highlights unavailable/deprecated models and warns on `antigravity` agent channels.
- **Controllable Streaming, Reasoning & Telemetry**:
  - `AbortController`-backed per-card **Stop**, group queue cancel, and global **Stop all**; deleting a session immediately aborts in-flight streams to prevent zombie writes;
  - Collapsible **Reasoning / Thinking** panels with auto-scroll & live character counters during streaming, plus duration and `in / out / think` token stats;
  - Smart auto-scroll that respects manual upward reading with a floating **Jump to bottom / Latest** button.
- **One-Click Moderator Synthesis & Markdown Export**:
  - Synthesize all roles' latest viewpoints (or the entire group timeline) into *Key Conclusion / Consensus / Divergences & Risks / Recommended Actions*;
  - Export full sessions to `.md` including synthesis and `<details>` reasoning blocks.
- **Host-Side Atomic Persistence & Undo**:
  - Persists state atomically to `$DSH_HOME/plugins/multirole-kanban/state.json` via `/api/multirole-kanban/state` (no browser 5MB cap, automatic one-time migration from `localStorage`, graceful local fallback);
  - 6-second **Undo** toast on role/session deletion, orphan history cleanup, and custom-prompt-safe template migrations.
- **Runtime i18n (`zh` / `en`)**: Auto-detects DSH locale or browser language, with a manual switcher in Settings.
- **Zero External Build Dependencies & Automated Tests**: Modular `src/host/` and `src/client/` bundled via `scripts/build-client.mjs` and verified with `node:test`.

---

## Installation

### Via DSH Plugin Market (Recommended)

Open **Plugins → Market** in DSH, search for **Multi-Role Kanban** or `@vector4wang/dsh-multirole-kanban`, then install and enable.

### Via CLI

```bash
# Install from npm
dsh plugin add @vector4wang/dsh-multirole-kanban

# Or install directly from GitHub
dsh plugin add github:vector4wang/dsh-multirole-kanban
```

### Local Development

```bash
git clone https://github.com/vector4wang/dsh-multirole-kanban.git
cd dsh-multirole-kanban
npm run build
```

Add the cloned folder as a local plugin in DSH **Plugins**, enable it, and restart DSH.

---

## Project Structure

```text
.
├── index.js                 # Host entry: mounts /ask, /model, /state routes
├── src/
│   ├── host/                # Host modules: constants, history, storage, ask
│   └── client/              # Modular client source (store, api, i18n, presets, components)
├── client.js                # Zero-dependency bundle generated by scripts/build-client.mjs
├── scripts/
│   └── build-client.mjs     # Zero-dependency client bundler
├── tests/                   # node:test automated test suite (Host + Client)
├── cordis.patch.yml         # DSH bundle patch manifest
├── locale/                  # zh.json / en.json plugin metadata
├── docs/                    # Market detail pages & screenshots
├── screenshots.json         # DSH plugin market screenshot manifest
└── package.json             # npm & DSH plugin manifest
```

## Development & Testing

```bash
npm run build           # Bundle src/client/ into client.js
npm run check           # Syntax check Host, Client, and build script
npm test                # Run all Host & Client automated tests
npm run prepublishOnly  # Full build -> check -> test pipeline
```

## Changelog

See [CHANGELOG.md](./CHANGELOG.md).

## License

[MIT](./LICENSE) © [vector4wang](https://github.com/vector4wang)
