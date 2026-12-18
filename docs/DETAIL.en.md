# Multi-Role Kanban

**Multi-Role Kanban** is a DeepSeek Harness (DSH) plugin that lets you ask multiple customizable AI roles in parallel and compare their streaming, structured replies side by side.

## Preview

**Parallel Multi-Perspective Results** — Independent Markdown replies with structured summaries, per-card retry, zoom modal, and multi-turn memory:

![Parallel Multi-Perspective Results](images/team3.jpg)

**Compact Idle Board** — Clean header cards before asking, with drag-to-reorder and quick role toggles:

![Compact Idle Board](images/team1.jpg)

**Concurrent Streaming** — Ask all enabled roles at once and switch seamlessly between Grid and Swimlane layouts:

![Concurrent Streaming](images/team2.jpg)

## Key Capabilities

- **Parallel Streaming Responses**: Ask all enabled roles at once with live SSE streaming, Markdown rendering, one-click copy, per-card retry, and full-screen zoom view.
- **Per-Role Multi-Turn Memory**: Each role preserves its own multi-turn conversation history within a session.
- **Built-in & Custom Roles**: Comes with 5 ready-to-use roles (Product Manager, Architect, QA Engineer, Tech Director, Engineering Manager). Customize names, system prompts, and card order in **Settings → Multi-Role Kanban**.
- **Adaptive Grid & Swimlane Views**:
  - Switch between balanced **Grid** and full-height **Swimlane** layouts anytime;
  - Disabled roles collapse neatly into a compact top chip bar so active cards make full use of the canvas without empty voids.
- **Independent Model Selection**: Pick a dedicated chat model for the board from your DSH model catalog without altering your global default model.
- **Session Organization**: Rename sessions inline, pin important tasks to the top, and toggle the history sidebar freely.

## Getting Started

1. Enable the plugin and open **Multi-Role Kanban** from the DSH left sidebar.
2. Customize roles and system prompts under **Settings → Multi-Role Kanban**.
3. Toggle roles on/off or drag cards to reorder them directly on the board.
4. Type a question in the bottom composer and press `Enter` to trigger all enabled roles in parallel.
