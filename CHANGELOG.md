# Changelog

## 1.1.0

### Dual Modes: Round-Robin & Group Chat
- Renamed the existing parallel board mode to **轮流回答** (*Round-Robin*).
- Added **群聊模式** (*Group Chat*): shared timeline with a right-hand **Members** drawer, `@mention` autocomplete popover (keyboard + IME-safe), inline `@mention` chips, **serial multi-mention reply queue**, live speaking avatar glow, one-click member **Speak** / **Round all**, in-place retry & stop queue, smooth animations, and smart auto-scroll.
- Speaker-attributed group context (`buildGroupHistoryForRole`) keeps each role's own past replies as `assistant` while clearly tagging `[User]` and `[OtherRole said]` so roles never impersonate each other.
- Added `groupMessages` persistence to Host JSON storage (`/api/multirole-kanban/state`), full **Moderator Synthesis** support, and chronological **Markdown export** for group chat sessions.

### Stability & Bug Fixes
- Added **AbortController** cancellation with per-card **Stop** and global **Stop All** buttons, plus automatic abort on session/role deletion.
- Eliminated zombie streaming writes when a session is deleted during generation; added **Undo** toast for deleted roles and sessions.
- Replaced per-component `localStorage` state with a single shared reactive store so **Board**, **Settings**, and **Plugins summary** stay synchronized in real time (plus cross-tab `storage` fallback).
- Added debounced streaming writes and quota-safe `localStorage` wrappers to prevent UI jank and `QuotaExceededError` crashes.
- Fixed role migration so user-customized prompts are never silently overwritten; added explicit **Reset to default prompt** action in the role editor.
- Fixed Chinese/CJK IME composition (`isComposing`) accidentally submitting the composer or ending session renames.
- Improved auto-scroll in cards and zoom modal to respect manual upward scrolling (with a **Jump to bottom** button during streaming).
- Hardened drag-and-drop reordering with deferred commit and `onDragEnd` cleanup.
- Hardened backend request parsing (`400` on invalid JSON, `413` on oversized bodies), safe history deduplication & truncation limits, closed-connection guard before writing headers, and prototype-key sanitization.

### New Features
- **Host-side JSON persistence** (`GET/PUT/PATCH /api/multirole-kanban/state`) with atomic writes, serialized write queue, automatic one-time migration from `localStorage`, and graceful local fallback.
- **Per-role DSH model selection** backed by Host-side `llm.listProviders()` / `llm.listModels()` (`/api/multirole-kanban/model`), directly selectable in Round-Robin card headers, Group Chat Members drawer, Settings role cards, and Role editor modal (with unavailable-model and agent-channel indicators).
- **Redesigned Settings & UI polish**: three-tier Settings page with responsive overview stats strip (container-query layout), live role search, grouped preset/import/export toolbar, clickable prompt preview wells, high-contrast deep-blue group chat bubbles, and color-striped AI cards.
- **Reasoning / Thinking panel** (collapsible with auto-scroll and live character count during streaming) and message stats (**duration**, **input/output/reasoning tokens**, and model tag).
- **One-click Moderator Synthesis** summarizing consensus, divergences/risks, and recommended actions across all roles (supports both Round-Robin and Group Chat).
- **Markdown session export** (including synthesis and collapsible `<details>` reasoning blocks).
- **Preset role packs** (*Task Breakdown*, *Requirement Review*, *Design Debate PK*, *Incident Triage*), **JSON role import/export**, **Reset defaults** with inline confirmation, and **orphan history cleanup**.
- **Runtime i18n** (`zh` / `en`) auto-detected from DSH locale settings / browser language, with manual override in Settings.

### Architecture & Tooling
- Split Host code into modular ESM files under `src/host/` (`constants.js`, `history.js`, `storage.js`, `ask.js`).
- Split Client code into modular `.cjs` files under `src/client/` bundled into `client.js` via zero-dependency `scripts/build-client.mjs` (`npm run build`).
- Added automated test suite using `node --test` (`npm test`) covering Host API/SSE/storage and Client helpers/presets/export/i18n/store/bundle smoke rendering.

## 1.0.1

- Added UI preview screenshots (`docs/images/team1.jpg`, `team2.jpg`, `team3.jpg`) to `README.md`, `README.en.md`, and DSH Plugin Market detail pages (`docs/DETAIL.md`, `docs/DETAIL.en.md`).

## 1.0.0

- Initial public release of `@vector4wang/dsh-multirole-kanban`.
- Parallel streaming multi-role Q&A with SSE backend route (`/api/multirole-kanban/ask`) and per-role multi-turn context.
- Markdown rendering, copy button, per-card retry, and full-screen zoom modal.
- Customizable roles and system prompts in DSH **Settings → Multi-Role Kanban** with drag-and-drop ordering.
- Adaptive balanced **Grid** and full-height **Swimlane** layouts, plus compact collapsed tray for disabled roles.
- Independent model selector backed by DSH model catalog.
- History session sidebar with create, inline rename, pin-to-top, and delete.
- Native DSH theme token integration and collapsed-sidebar / macOS titlebar clearance (`--dsh-frame-leading-clearance`).
