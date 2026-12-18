# Multi-Role Kanban

English | [中文](./README.md)

A parallel multi-role AI analysis board plugin for [DeepSeek Harness (DSH)](https://github.com/deepseek-ai). Enter a task or question once and receive streaming, structured perspectives from multiple customizable AI roles side by side.

## Screenshots

### Parallel Multi-Perspective Results

Each role renders its own structured Markdown analysis and one-line summary, with per-card retry, full-screen zoom, toggle switches, and multi-turn follow-ups:

![Parallel Multi-Perspective Results](docs/images/team3.jpg)

### Compact Idle Board

Before asking a question, roles stay in compact header cards—drag to reorder or toggle any role on/off in one click:

![Compact Idle Board](docs/images/team1.jpg)

### Concurrent Thinking & Streaming

Submit once to trigger all enabled roles in parallel with live SSE streaming and instant switching between Grid and Swimlane views:

![Concurrent Thinking & Streaming](docs/images/team2.jpg)

## Features

- **Parallel Streaming Replies**: Broadcast a prompt to all enabled roles simultaneously, with real-time SSE streaming, automatic Markdown rendering, one-click copy, per-card retry, and full-screen zoom modal.
- **Per-Role Multi-Turn Context**: Each role maintains its own independent conversation memory within a session for iterative follow-ups on long-running tasks.
- **Customizable Roles & Prompts**: Ships with 5 built-in perspectives (Product Manager, Architect, QA Engineer, Tech Director, Engineering Manager) structured into *Perspective / Action Plan / One-Line Summary*. Add, edit, toggle, or drag-to-reorder roles anytime in **Settings → Multi-Role Kanban**.
- **Adaptive Grid & Swimlane Layouts**:
  - **Grid mode**: Automatically computes a balanced column count based on active roles and viewport width, stretching single-row boards to fill available height;
  - **Swimlane mode**: Full-height horizontal columns that expand evenly when few roles are active and scroll horizontally when many are open;
  - **Collapsed Disabled-Role Tray**: Disabled roles collapse into a compact top chip bar so active cards fill the canvas without empty voids—click any chip to re-enable, or peek at its history in place.
- **Dedicated Model Picker**: Override the model specifically for Multi-Role Kanban from your DSH model catalog without changing DSH's global default model.
- **Session Management**: Create, rename (double-click or edit button), pin to top, and delete sessions, with full support for DSH's collapsed sidebar and macOS titlebar clearance.
- **Zero Build Step**: Pure ESM + React plugin with no external runtime dependencies.

## Installation

### Via DSH Plugin Market (Recommended)

Open **Plugins → Discover / Market** in DSH, search for **Multi-Role Kanban** or `@vector4wang/dsh-multirole-kanban`, then install and enable.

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
```

Add the cloned directory as a local plugin in DSH Plugin Manager and enable it.

## Usage

1. Click **Multi-Role Kanban** in the DSH left sidebar.
2. Manage roles and system prompts under DSH **Settings → Multi-Role Kanban** (or drag cards directly on the board to reorder).
3. Optionally select a dedicated chat model above the composer input.
4. Type your task or question and press `Enter` (`Shift+Enter` for newline) to ask all enabled roles in parallel.
5. Double-click or use action icons in the left history sidebar to rename, pin, or remove sessions.

## License

[MIT](./LICENSE)
