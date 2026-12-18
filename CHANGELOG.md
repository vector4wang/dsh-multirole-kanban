# Changelog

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
