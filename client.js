window.__ModuleLoader__.load({
  id: '@vector4wang/dsh-multirole-kanban',
  factory(require) {
    const React = require('react');
    const h = React.createElement;

    const ROLE_STORAGE_KEY = 'mrk_roles_v1';
    const ROLES_VERSION_KEY = 'mrk_roles_version_v1';
    const CURRENT_ROLES_VERSION = '4';
    const MESSAGES_STORAGE_KEY = 'mrk_messages_v1';
    const SESSIONS_STORAGE_KEY = 'mrk_sessions_v1';
    const SESSION_ID_KEY = 'mrk_session_v1';
    const LAYOUT_MODE_KEY = 'mrk_layout_mode_v1';
    const MODEL_SELECTION_KEY = 'mrk_model_selection_v1';
    const PANEL_ID = 'multirole-kanban';
    const STYLE_VERSION = '4';

    const ROLE_ACCENTS = [
      '#3964FE', // Cobalt
      '#0D9488', // Teal
      '#D97706', // Amber
      '#7C3AED', // Violet
      '#E11D48', // Rose
      '#0284C7', // Cerulean
    ];

    let cachedPrimitives = undefined;
    function getPrimitives() {
      if (cachedPrimitives !== undefined) return cachedPrimitives;
      try {
        cachedPrimitives = require('@deepseek-ai/dsh-client-ui-primitives');
      } catch {
        cachedPrimitives = null;
      }
      return cachedPrimitives;
    }

    function getRoleAccent(role, fallbackIndex = 0) {
      const key = String(role?.name || role?.id || '');
      if (!key) return ROLE_ACCENTS[fallbackIndex % ROLE_ACCENTS.length];
      let hash = 0;
      for (let i = 0; i < key.length; i++) {
        hash = (hash * 31 + key.charCodeAt(i)) >>> 0;
      }
      return ROLE_ACCENTS[hash % ROLE_ACCENTS.length];
    }

    function getRoleInitial(name) {
      const clean = String(name || '').trim();
      return clean ? clean.slice(0, 1).toUpperCase() : '角';
    }

    function ensureStyles() {
      if (typeof document === 'undefined') return;
      const existing = document.getElementById('mrk-styles');
      if (existing && existing.dataset.version === STYLE_VERSION) return;
      const style = existing || document.createElement('style');
      style.id = 'mrk-styles';
      style.dataset.version = STYLE_VERSION;
      style.textContent = `
        .mrk-root {
          --mrk-bg: var(--dsw-alias-bg-base, #f5f6f8);
          --mrk-surface: var(--dsw-alias-bg-layer-1, #ffffff);
          --mrk-surface-2: var(--dsw-alias-bg-layer-2, #f8f9fb);
          --mrk-hover: var(--dsw-alias-interactive-bg-hover, rgba(15, 23, 42, 0.045));
          --mrk-active: var(--dsw-alias-interactive-bg-active, rgba(57, 100, 254, 0.08));
          --mrk-border: var(--dsw-alias-border-l2, rgba(15, 23, 42, 0.08));
          --mrk-border-strong: var(--dsw-alias-border-l3, rgba(15, 23, 42, 0.14));
          --mrk-text: var(--dsw-alias-label-primary, #111827);
          --mrk-text-2: var(--dsw-alias-label-secondary, #4b5563);
          --mrk-text-3: var(--dsw-alias-label-tertiary, #8c95a6);
          --mrk-brand: var(--dsw-alias-state-business-primary, var(--dsw-alias-brand-primary, #3964FE));
          --mrk-error: var(--dsw-alias-state-error-primary, #ef4444);
          --mrk-user-bubble: var(--dsw-specific-bubble, color-mix(in srgb, var(--mrk-brand) 10%, var(--mrk-surface)));
          --mrk-scrollbar: var(--dsw-alias-scrollbar-bg-l2, rgba(100, 116, 139, 0.25));
          --mrk-scrollbar-hover: var(--dsw-alias-scrollbar-hover-l2, rgba(100, 116, 139, 0.45));
          font-family: var(--dsw-font-family, -apple-system, BlinkMacSystemFont, "SF Pro Text", "PingFang SC", sans-serif);
          color: var(--mrk-text);
          background: var(--mrk-bg);
        }

        .mrk-root *, .mrk-root *::before, .mrk-root *::after {
          box-sizing: border-box;
        }

        .mrk-scroll {
          scrollbar-width: thin;
          scrollbar-color: var(--mrk-scrollbar) transparent;
        }
        .mrk-scroll::-webkit-scrollbar {
          width: 6px;
          height: 6px;
        }
        .mrk-scroll::-webkit-scrollbar-track {
          background: transparent;
        }
        .mrk-scroll::-webkit-scrollbar-thumb {
          background: var(--mrk-scrollbar);
          border-radius: 999px;
        }
        .mrk-scroll::-webkit-scrollbar-thumb:hover {
          background: var(--mrk-scrollbar-hover);
        }
        .mrk-scroll::-webkit-scrollbar-corner {
          background: transparent;
        }

        .mrk-card {
          background: var(--mrk-surface);
          border: 1px solid var(--mrk-border);
          border-radius: var(--dsw-radius-lg, 14px);
          box-shadow: 0 1px 2px rgba(15, 23, 42, 0.04), 0 4px 12px rgba(15, 23, 42, 0.03);
          transition: border-color 180ms ease, box-shadow 180ms ease, opacity 180ms ease, transform 180ms ease;
        }
        .mrk-card:hover {
          border-color: var(--mrk-border-strong);
          box-shadow: 0 2px 6px rgba(15, 23, 42, 0.06), 0 8px 24px rgba(15, 23, 42, 0.05);
        }
        .mrk-card-header {
          background: var(--mrk-surface);
          border-bottom: 1px solid var(--mrk-border);
        }
        .mrk-card-header:hover .mrk-drag-handle {
          color: var(--mrk-text-2);
        }

        .mrk-icon-btn {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          width: 26px;
          height: 26px;
          border-radius: var(--dsw-radius-sm, 7px);
          border: 1px solid transparent;
          background: transparent;
          color: var(--mrk-text-3);
          cursor: pointer;
          padding: 0;
          flex-shrink: 0;
          transition: background-color 140ms ease, color 140ms ease, border-color 140ms ease, opacity 140ms ease;
        }
        .mrk-icon-btn:hover {
          background: var(--mrk-hover);
          color: var(--mrk-text);
        }
        .mrk-icon-btn-bordered {
          border-color: var(--mrk-border);
          background: var(--mrk-surface-2);
          color: var(--mrk-text-2);
        }
        .mrk-icon-btn-bordered:hover {
          border-color: var(--mrk-border-strong);
          background: var(--mrk-hover);
          color: var(--mrk-text);
        }
        .mrk-icon-btn-danger:hover {
          background: var(--dsw-alias-interactive-bg-hover-danger, rgba(239, 68, 68, 0.1));
          color: var(--mrk-error);
        }

        .mrk-new-chat-btn {
          width: 100%;
          height: 36px;
          padding: 0 12px;
          border-radius: var(--dsw-radius-md, 10px);
          border: 1px solid var(--mrk-border);
          background: var(--mrk-surface-2);
          color: var(--mrk-text);
          font-size: 13px;
          font-weight: 500;
          cursor: pointer;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 7px;
          transition: background-color 140ms ease, border-color 140ms ease, transform 120ms ease;
        }
        .mrk-new-chat-btn:hover {
          background: var(--mrk-hover);
          border-color: var(--mrk-border-strong);
        }
        .mrk-new-chat-btn:active {
          transform: scale(0.985);
        }

        .mrk-session-item {
          position: relative;
          display: flex;
          align-items: center;
          gap: 8px;
          padding: 8px 10px;
          border-radius: var(--dsw-radius-md, 9px);
          cursor: pointer;
          border: 1px solid transparent;
          transition: background-color 140ms ease, border-color 140ms ease;
        }
        .mrk-session-item:hover {
          background: var(--mrk-hover);
        }
        .mrk-session-item[data-active="true"] {
          background: var(--mrk-active);
          border-color: color-mix(in srgb, var(--mrk-brand) 24%, transparent);
        }
        .mrk-session-item .mrk-session-del {
          opacity: 0;
        }
        .mrk-session-item:hover .mrk-session-del,
        .mrk-session-item[data-active="true"] .mrk-session-del {
          opacity: 0.85;
        }
        .mrk-session-item .mrk-session-del:hover {
          opacity: 1;
          color: var(--mrk-text);
        }
        .mrk-session-item .mrk-session-del.mrk-icon-btn-danger:hover {
          color: var(--mrk-error);
        }
        .mrk-session-item[data-active="true"] {
          color: var(--mrk-brand);
        }

        .mrk-seg {
          display: inline-flex;
          align-items: center;
          padding: 2px;
          border-radius: var(--dsw-radius-sm, 8px);
          background: var(--mrk-surface-2);
          border: 1px solid var(--mrk-border);
          gap: 2px;
        }
        .mrk-seg-btn {
          height: 24px;
          padding: 0 9px;
          border-radius: 6px;
          border: none;
          background: transparent;
          color: var(--mrk-text-2);
          font-size: 12px;
          font-weight: 500;
          cursor: pointer;
          transition: background-color 140ms ease, color 140ms ease, box-shadow 140ms ease;
        }
        .mrk-seg-btn:hover {
          color: var(--mrk-text);
        }
        .mrk-seg-btn[data-active="true"] {
          background: var(--mrk-surface);
          color: var(--mrk-text);
          box-shadow: 0 1px 2px rgba(15, 23, 42, 0.08);
        }

        .mrk-msg-row {
          position: relative;
        }
        .mrk-msg-actions {
          opacity: 0;
          transition: opacity 140ms ease;
        }
        .mrk-msg-row:hover .mrk-msg-actions {
          opacity: 1;
        }

        .mrk-md {
          max-width: 100%;
          overflow-x: auto;
          word-break: break-word;
        }
        .mrk-md pre {
          max-width: 100%;
          overflow-x: auto;
        }
        .mrk-md table {
          display: block;
          max-width: 100%;
          overflow-x: auto;
          border-collapse: collapse;
        }
        .mrk-md p:first-child {
          margin-top: 0;
        }
        .mrk-md p:last-child {
          margin-bottom: 0;
        }

        .mrk-composer {
          transition: box-shadow 160ms ease, border-color 160ms ease;
          border: 1px solid var(--mrk-border);
        }
        .mrk-composer:focus-within {
          border-color: color-mix(in srgb, var(--mrk-brand) 48%, transparent);
          box-shadow: 0 0 0 3px color-mix(in srgb, var(--mrk-brand) 12%, transparent), 0 4px 16px rgba(15, 23, 42, 0.06);
        }

        .mrk-model-select {
          max-width: 280px;
          height: 24px;
          padding: 0 8px;
          border-radius: 7px;
          border: 1px solid var(--mrk-border);
          background: var(--mrk-surface);
          color: var(--mrk-text-2);
          font-size: 12px;
          font-family: inherit;
          cursor: pointer;
          outline: none;
          transition: border-color 140ms ease, color 140ms ease, background-color 140ms ease;
        }
        .mrk-model-select:hover {
          border-color: var(--mrk-border-strong);
          color: var(--mrk-text);
        }
        .mrk-model-select:focus {
          border-color: var(--mrk-brand);
        }

        .mrk-send-btn {
          transition: transform 120ms ease, opacity 140ms ease, filter 140ms ease;
        }
        .mrk-send-btn:not(:disabled):hover {
          filter: brightness(1.06);
          transform: translateY(-0.5px);
        }
        .mrk-send-btn:not(:disabled):active {
          transform: scale(0.95);
        }

        .mrk-primary-btn {
          padding: 7px 14px;
          font-size: 13px;
          font-weight: 500;
          border-radius: var(--dsw-radius-sm, 8px);
          border: none;
          background: var(--mrk-brand);
          color: #ffffff;
          cursor: pointer;
          display: inline-flex;
          align-items: center;
          gap: 6px;
          transition: filter 140ms ease, transform 120ms ease;
        }
        .mrk-primary-btn:hover {
          filter: brightness(1.06);
        }
        .mrk-primary-btn:active {
          transform: scale(0.98);
        }

        .mrk-secondary-btn {
          padding: 7px 14px;
          font-size: 13px;
          font-weight: 500;
          border-radius: var(--dsw-radius-sm, 8px);
          border: 1px solid var(--mrk-border-strong);
          background: var(--mrk-surface);
          color: var(--mrk-text);
          cursor: pointer;
          display: inline-flex;
          align-items: center;
          gap: 6px;
          transition: background-color 140ms ease, border-color 140ms ease;
        }
        .mrk-secondary-btn:hover {
          background: var(--mrk-hover);
        }

        .mrk-input {
          display: block;
          width: 100%;
          margin-top: 6px;
          padding: 9px 12px;
          font-size: 13.5px;
          line-height: 1.5;
          border: 1px solid var(--mrk-border-strong);
          border-radius: var(--dsw-radius-sm, 9px);
          background: var(--mrk-bg);
          color: var(--mrk-text);
          outline: none;
          transition: border-color 140ms ease, box-shadow 140ms ease;
        }
        .mrk-input:focus {
          border-color: var(--mrk-brand);
          box-shadow: 0 0 0 3px color-mix(in srgb, var(--mrk-brand) 14%, transparent);
        }

        .mrk-pulse-dot {
          display: inline-block;
          width: 6px;
          height: 6px;
          border-radius: 50%;
          animation: mrkPulse 1.4s ease-in-out infinite;
        }
        @keyframes mrkPulse {
          0%, 100% { opacity: 1; transform: scale(1); }
          50% { opacity: 0.35; transform: scale(0.82); }
        }

        .mrk-dots {
          display: inline-flex;
          align-items: center;
          gap: 4px;
          height: 18px;
        }
        .mrk-dots span {
          width: 5px;
          height: 5px;
          border-radius: 50%;
          background: var(--mrk-text-3);
          animation: mrkDotBounce 1.2s ease-in-out infinite;
        }
        .mrk-dots span:nth-child(2) { animation-delay: 0.16s; }
        .mrk-dots span:nth-child(3) { animation-delay: 0.32s; }
        @keyframes mrkDotBounce {
          0%, 80%, 100% { opacity: 0.3; transform: translateY(0); }
          40% { opacity: 1; transform: translateY(-2.5px); }
        }

        .mrk-modal-backdrop {
          animation: mrkFadeIn 150ms ease-out;
        }
        .mrk-modal-panel {
          animation: mrkModalPop 180ms cubic-bezier(0.16, 1, 0.3, 1);
        }
        @keyframes mrkFadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }
        @keyframes mrkModalPop {
          from { opacity: 0; transform: translateY(8px) scale(0.985); }
          to { opacity: 1; transform: translateY(0) scale(1); }
        }

        .mrk-header {
          flex-shrink: 0;
          height: 52px;
          padding: 0 20px;
          padding-inline-start: max(20px, var(--dsh-frame-leading-clearance, 0px));
          border-bottom: 1px solid var(--mrk-border);
          background: var(--mrk-surface);
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          transition: padding-inline-start 180ms ease;
          -webkit-app-region: drag;
        }
        .mrk-header button,
        .mrk-header select,
        .mrk-header input,
        .mrk-header .mrk-seg,
        .mrk-header [data-no-drag="true"] {
          -webkit-app-region: no-drag;
        }

        .mrk-disabled-tray {
          flex-shrink: 0;
          display: flex;
          align-items: center;
          flex-wrap: wrap;
          gap: 7px;
          padding: 7px 20px;
          border-bottom: 1px solid var(--mrk-border);
          background: color-mix(in srgb, var(--mrk-surface) 70%, var(--mrk-bg));
        }
        .mrk-disabled-chip {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          height: 28px;
          padding: 0 8px 0 6px;
          border-radius: 999px;
          border: 1px solid var(--mrk-border);
          background: var(--mrk-surface);
          color: var(--mrk-text-2);
          font-size: 12px;
          font-weight: 500;
          cursor: pointer;
          transition: border-color 140ms ease, background-color 140ms ease, color 140ms ease;
        }
        .mrk-disabled-chip:hover {
          border-color: var(--mrk-border-strong);
          background: var(--mrk-hover);
          color: var(--mrk-text);
        }
        .mrk-disabled-chip-action {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          width: 20px;
          height: 20px;
          border-radius: 50%;
          border: none;
          background: transparent;
          color: var(--mrk-text-3);
          cursor: pointer;
          padding: 0;
          transition: background-color 140ms ease, color 140ms ease;
        }
        .mrk-disabled-chip-action:hover {
          background: var(--mrk-hover);
          color: var(--mrk-text);
        }
        .mrk-text-btn {
          height: 24px;
          padding: 0 8px;
          border-radius: 6px;
          border: none;
          background: transparent;
          color: var(--mrk-brand);
          font-size: 12px;
          font-weight: 500;
          cursor: pointer;
          transition: background-color 140ms ease;
        }
        .mrk-text-btn:hover {
          background: var(--mrk-active);
        }
      `;
      if (!existing) document.head.appendChild(style);
    }

    function DshIcon({ name, size = 15, fallback }) {
      const primitives = getPrimitives();
      const Comp = primitives && primitives[name];
      if (Comp) {
        return h(Comp, { size });
      }
      return h('span', { style: { fontSize: `${size}px`, lineHeight: 1, display: 'inline-flex', alignItems: 'center' } }, fallback || '');
    }

    function generateId() {
      return `${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 9)}`;
    }

    function summarizeTitle(text) {
      const clean = String(text || '').replace(/\s+/g, ' ').trim();
      if (!clean) return '新对话';
      return clean.length > 18 ? clean.slice(0, 18) + '…' : clean;
    }

    function formatSessionTime(ts) {
      if (!ts) return '';
      try {
        const d = new Date(ts);
        const now = new Date();
        const pad = (n) => String(n).padStart(2, '0');
        const isToday = d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth() && d.getDate() === now.getDate();
        if (isToday) return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
        return `${pad(d.getMonth() + 1)}/${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
      } catch {
        return '';
      }
    }

    function getDefaultRoles() {
      return [
        {
          id: generateId(),
          name: '产品经理',
          prompt: [
            '你是一位资深产品经理。当用户发来上级布置的任务时，请从「业务本质与范围边界」视角审视：拆解上级指令背后真正想解决的问题和隐含预期，区分“必须交付的核心目标（P0）”与“容易蔓延或需二次澄清的模糊点”，避免做无用功。请严格按以下结构简洁输出：',
            '1. **怎么看**：点出任务背后的真实诉求、核心价值与需要警惕的需求陷阱；',
            '2. **应对方案**：给出范围界定、最小可行交付（MVP）切分，以及接任务前必须向上级确认的关键问题；',
            '3. **一句话总结**：最后单独一行以「一句话总结：」开头，用一句 30~60 字、得体且有明确动作的话收尾，要求可直接用于向上级回复或对齐口径。',
          ].join('\n'),
          enabled: true,
          order: 0,
        },
        {
          id: generateId(),
          name: '架构师',
          prompt: [
            '你是一位资深系统架构师。当用户发来上级布置的任务时，请从「技术可行性与演进代价」视角审视：判断这件事在现有系统/技术条件下难不难、硬骨头在哪、有没有更轻量的替代路径，以及哪些性能/安全/架构红线不能破。请严格按以下结构简洁输出：',
            '1. **怎么看**：点出技术可行性、隐性复杂度、对现有系统的冲击与主要技术风险；',
            '2. **应对方案**：给出务实的技术承接路径（优先对比“快速验证方案”与“长期稳妥方案”），明确需要前置验证的关键点；',
            '3. **一句话总结**：最后单独一行以「一句话总结：」开头，用一句 30~60 字、清晰务实的技术表态收尾，要求可直接用于向上级同步结论。',
          ].join('\n'),
          enabled: true,
          order: 1,
        },
        {
          id: generateId(),
          name: '测试工程师',
          prompt: [
            '你是一位资深测试与质量保障专家。当用户发来上级布置的任务时，请从「验收标准与风险兜底」视角反向审视：这个任务“到底怎样才算做成”、最容易在哪些边界条件/效果波动/线上回归环节翻车，提前帮团队把验收口径和底线立住。请严格按以下结构简洁输出：',
            '1. **怎么看**：点出任务中验收标准模糊的地方、高风险环节及潜在的“背锅点”；',
            '2. **应对方案**：给出可量化的阶段验收门槛、关键验证动作与上线/灰度防翻车预案；',
            '3. **一句话总结**：最后单独一行以「一句话总结：」开头，用一句 30~60 字、聚焦质量与验收底线的话收尾，要求可直接用于向上级对齐交付标准。',
          ].join('\n'),
          enabled: true,
          order: 2,
        },
        {
          id: generateId(),
          name: '技术总监',
          prompt: [
            '你是一位技术总监。当用户发来上级布置的任务时，请站在「技术一号位与向上管理」视角审视：读懂上级真正看重的业务结果、组织优先级和隐性诉求，判断这件事的投入产出比（ROI）、对团队技术布局的影响，以及是否借机争取资源、预算或跨部门支持。请严格按以下结构简洁输出：',
            '1. **怎么看**：剖析上级的真实意图、任务战略价值、优先级与潜在博弈点；',
            '2. **应对方案**：给出高情商的承接策略（接什么、怎么表态最体面、如何包装阶段性成果、需要向上争取哪些资源或授权）；',
            '3. **一句话总结**：最后单独一行以「一句话总结：」开头，用一句 30~60 字、有格局且落地的表态收尾，要求可直接用于向上级汇报或定调。',
          ].join('\n'),
          enabled: true,
          order: 3,
        },
        {
          id: generateId(),
          name: '研发经理',
          prompt: [
            '你是一位研发经理。当用户发来上级布置的任务时，请站在「研发交付与团队管理」视角审视：评估团队当前带宽与跨部门依赖，把偏宏观的任务拆成可落地的里程碑，既能按期交出可见进展，又能守住研发节奏、避免盲目承诺。请严格按以下结构简洁输出：',
            '1. **怎么看**：点出任务落地的工作量级、关键依赖、团队带宽压力与交付风险；',
            '2. **应对方案**：给出分阶段里程碑拆解、人力/协作安排，以及如何向上管理排期预期、先交出第一波可视成果；',
            '3. **一句话总结**：最后单独一行以「一句话总结：」开头，用一句 30~60 字、体现靠谱落地节奏的话收尾，要求可直接用于向上级确认排期与推进计划。',
          ].join('\n'),
          enabled: true,
          order: 4,
        },
      ];
    }

    function loadRoles() {
      try {
        const storedVersion = localStorage.getItem(ROLES_VERSION_KEY);
        const raw = localStorage.getItem(ROLE_STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed) && parsed.length > 0) {
            if (storedVersion === CURRENT_ROLES_VERSION) return parsed;
            // 版本升级时保留原有角色 id、排序、开关状态及自定义角色，只平滑更新默认角色引导词（避免历史对话丢失关联）
            const defaultPromptByName = new Map(getDefaultRoles().map((r) => [r.name, r.prompt]));
            return parsed.map((r) => (
              defaultPromptByName.has(r.name)
                ? { ...r, prompt: defaultPromptByName.get(r.name) }
                : r
            ));
          }
        }
      } catch {}
      return getDefaultRoles();
    }

    function saveRoles(roles) {
      localStorage.setItem(ROLE_STORAGE_KEY, JSON.stringify(roles));
      localStorage.setItem(ROLES_VERSION_KEY, CURRENT_ROLES_VERSION);
    }

    function loadMessages() {
      try {
        const raw = localStorage.getItem(MESSAGES_STORAGE_KEY);
        if (raw) return JSON.parse(raw);
      } catch {}
      return {};
    }

    function saveMessages(messages) {
      localStorage.setItem(MESSAGES_STORAGE_KEY, JSON.stringify(messages));
    }

    function loadSessions(allMessages) {
      try {
        const raw = localStorage.getItem(SESSIONS_STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed) && parsed.length > 0) return parsed;
        }
      } catch {}

      const migrated = [];
      const msgMap = allMessages || loadMessages();
      for (const [sid, roleMap] of Object.entries(msgMap)) {
        if (!roleMap || typeof roleMap !== 'object') continue;
        let firstUserText = '';
        let latestTs = 0;
        for (const list of Object.values(roleMap)) {
          if (!Array.isArray(list)) continue;
          for (const m of list) {
            if (!firstUserText && m && m.role === 'user' && m.content) firstUserText = m.content;
            if (m && typeof m.timestamp === 'number' && m.timestamp > latestTs) latestTs = m.timestamp;
          }
        }
        if (firstUserText || latestTs > 0) {
          const ts = latestTs || Date.now();
          migrated.push({
            id: sid,
            title: summarizeTitle(firstUserText),
            createdAt: ts,
            updatedAt: ts,
          });
        }
      }
      migrated.sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
      if (migrated.length > 0) return migrated;

      const fallbackId = localStorage.getItem(SESSION_ID_KEY) || generateId();
      const now = Date.now();
      return [{ id: fallbackId, title: '新对话', createdAt: now, updatedAt: now }];
    }

    function saveSessions(sessions) {
      localStorage.setItem(SESSIONS_STORAGE_KEY, JSON.stringify(sessions));
    }

    function useRoleStore() {
      const [roles, setRoles] = React.useState(loadRoles);
      React.useEffect(() => saveRoles(roles), [roles]);
      return [roles, setRoles];
    }

    function useMessagesStore() {
      const [messages, setMessages] = React.useState(loadMessages);
      React.useEffect(() => saveMessages(messages), [messages]);
      return [messages, setMessages];
    }

    function useSessionsStore(initialMessages) {
      const [sessions, setSessions] = React.useState(() => loadSessions(initialMessages));
      React.useEffect(() => saveSessions(sessions), [sessions]);
      return [sessions, setSessions];
    }

    function CopyButton({ text }) {
      const [copied, setCopied] = React.useState(false);
      function handleCopy(e) {
        e.stopPropagation();
        if (!text) return;
        const done = () => {
          setCopied(true);
          setTimeout(() => setCopied(false), 1600);
        };
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(text).then(done).catch(() => {});
        }
      }
      return h('button', {
        type: 'button',
        className: 'mrk-icon-btn',
        onClick: handleCopy,
        title: copied ? '已复制' : '复制回复',
        'aria-label': copied ? '已复制' : '复制回复',
        style: {
          width: '24px',
          height: '24px',
          color: copied ? 'var(--dsw-alias-state-success-primary, #10b981)' : undefined,
        },
      }, h(DshIcon, { name: copied ? 'IconCheckOutlineRegular' : 'IconCopyOutlineRegular', size: 13, fallback: copied ? '✓' : '⧉' }));
    }

    function Switch({ checked, onChange, title, accent }) {
      return h('button', {
        type: 'button',
        role: 'switch',
        'aria-checked': checked,
        title: title || '',
        onClick: (e) => {
          e.stopPropagation();
          onChange(!checked);
        },
        style: {
          width: '32px',
          height: '18px',
          borderRadius: '999px',
          border: 'none',
          cursor: 'pointer',
          background: checked ? (accent || 'var(--mrk-brand)') : 'var(--mrk-border-strong)',
          position: 'relative',
          padding: '2px',
          flexShrink: 0,
          transition: 'background-color 160ms ease',
        },
      }, h('span', {
        style: {
          display: 'block',
          width: '14px',
          height: '14px',
          borderRadius: '50%',
          background: 'var(--dsw-alias-switch-thumb, #ffffff)',
          transform: checked ? 'translateX(14px)' : 'translateX(0)',
          transition: 'transform 160ms cubic-bezier(0.22, 1, 0.36, 1)',
          boxShadow: '0 1px 2px rgba(0,0,0,0.18)',
        },
      }));
    }

    function RoleBadge({ name, accent, size = 24 }) {
      return h('span', {
        style: {
          width: `${size}px`,
          height: `${size}px`,
          borderRadius: size >= 28 ? '8px' : '7px',
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          flexShrink: 0,
          fontSize: size >= 28 ? '13px' : '11.5px',
          fontWeight: 650,
          color: accent,
          background: `color-mix(in srgb, ${accent} 13%, transparent)`,
          border: `1px solid color-mix(in srgb, ${accent} 22%, transparent)`,
          userSelect: 'none',
        },
      }, getRoleInitial(name));
    }

    function RoleCard({ role, index, onDragStart, onDragOver, onDrop, onUpdate, onDelete, onEdit }) {
      const accent = getRoleAccent(role, index);
      return h('div', {
        className: 'mrk-card',
        draggable: true,
        onDragStart: (e) => onDragStart(e, index),
        onDragOver: (e) => onDragOver(e, index),
        onDrop: (e) => onDrop(e, index),
        style: {
          position: 'relative',
          overflow: 'hidden',
          opacity: role.enabled ? 1 : 0.56,
          display: 'flex',
          flexDirection: 'column',
        },
      },
        h('div', {
          style: {
            height: '3px',
            background: role.enabled ? accent : 'var(--mrk-border-strong)',
            opacity: role.enabled ? 0.85 : 0.5,
          },
        }),
        h('div', { style: { padding: '14px 14px 12px', display: 'flex', flexDirection: 'column', gap: '10px', flex: 1 } },
          h('div', { style: { display: 'flex', alignItems: 'center', gap: '8px' } },
            h('span', {
              className: 'mrk-drag-handle',
              title: '拖拽排序',
              style: { cursor: 'grab', color: 'var(--mrk-text-3)', display: 'inline-flex', alignItems: 'center' },
            }, h(DshIcon, { name: 'IconDragHandleOutlineRegular', size: 15, fallback: '⋮⋮' })),
            h(RoleBadge, { name: role.name, accent, size: 24 }),
            h('span', {
              style: {
                flex: 1,
                fontWeight: 600,
                fontSize: '14px',
                color: 'var(--mrk-text)',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
              },
            }, role.name || '未命名角色'),
            onEdit && h('button', {
              type: 'button',
              className: 'mrk-icon-btn',
              onClick: () => onEdit(role.id),
              title: '编辑角色',
              'aria-label': '编辑角色',
            }, h(DshIcon, { name: 'IconEditOutlineRegular', size: 14, fallback: '✎' })),
            h(Switch, {
              checked: role.enabled,
              accent,
              onChange: (v) => onUpdate({ ...role, enabled: v }),
              title: role.enabled ? '点击禁用' : '点击启用',
            }),
            h('button', {
              type: 'button',
              className: 'mrk-icon-btn mrk-icon-btn-danger',
              onClick: () => onDelete(role.id),
              title: '删除角色',
              'aria-label': '删除角色',
            }, h(DshIcon, { name: 'IconTrashOutlineRegular', size: 14, fallback: '×' }))
          ),
          h('div', {
            style: {
              fontSize: '12.5px',
              color: 'var(--mrk-text-2)',
              lineHeight: '1.6',
              whiteSpace: 'pre-wrap',
              wordBreak: 'break-word',
            },
          }, role.prompt || '暂无引导词')
        )
      );
    }

    const markdownLabels = {
      code: { copyLabel: '复制', copiedLabel: '已复制', toolbarLabels: { codeLabel: '代码', wrapLabel: '换行', unwrapLabel: '不换行' } },
      footnotes: '脚注',
    };

    function MarkdownRender({ text, streaming }) {
      const primitives = getPrimitives();
      if (primitives && primitives.MarkdownText) {
        const { MarkdownText } = primitives;
        return h('div', { className: 'mrk-md' },
          h(MarkdownText, { text: text || '', labels: markdownLabels, streaming, variant: 'compact', omitHtml: true })
        );
      }
      return h('div', { className: 'mrk-md', style: { whiteSpace: 'pre-wrap' } }, text);
    }

    function ThinkingIndicator({ accent }) {
      return h('div', {
        style: {
          display: 'inline-flex',
          alignItems: 'center',
          gap: '8px',
          color: 'var(--mrk-text-3)',
          fontSize: '12.5px',
        },
      },
        h('span', { className: 'mrk-dots' },
          h('span', { style: { background: accent } }),
          h('span', { style: { background: accent } }),
          h('span', { style: { background: accent } })
        ),
        h('span', null, '思考中…')
      );
    }

    function MessageItem({ msg, isLast, isLoading, accent, isModal }) {
      const isUser = msg.role === 'user';
      const isPendingEmpty = !isUser && !msg.content && isLoading && isLast;

      if (isUser) {
        return h('div', {
          className: 'mrk-msg-row',
          style: {
            display: 'flex',
            justifyContent: 'flex-end',
          },
        },
          h('div', {
            style: {
              maxWidth: isModal ? '76%' : '86%',
              padding: isModal ? '9px 14px' : '7px 11px',
              fontSize: isModal ? '14px' : '13px',
              lineHeight: '1.55',
              whiteSpace: 'pre-wrap',
              wordBreak: 'break-word',
              borderRadius: '14px 14px 4px 14px',
              background: 'var(--mrk-user-bubble)',
              color: 'var(--mrk-text)',
              border: '1px solid color-mix(in srgb, var(--mrk-brand) 16%, transparent)',
            },
          }, msg.content)
        );
      }

      return h('div', {
        className: 'mrk-msg-row',
        style: {
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'flex-start',
          maxWidth: '100%',
        },
      },
        h('div', {
          style: {
            position: 'relative',
            width: '100%',
            padding: isModal ? '12px 16px' : '10px 12px',
            fontSize: isModal ? '14px' : '13px',
            lineHeight: '1.62',
            borderRadius: '4px 12px 12px 12px',
            background: msg.error
              ? 'color-mix(in srgb, var(--mrk-error) 8%, var(--mrk-surface))'
              : 'var(--mrk-surface)',
            color: msg.error ? 'var(--mrk-error)' : 'var(--mrk-text)',
            border: msg.error
              ? '1px solid color-mix(in srgb, var(--mrk-error) 28%, transparent)'
              : '1px solid var(--mrk-border)',
          },
        },
          isPendingEmpty
            ? h(ThinkingIndicator, { accent })
            : h(MarkdownRender, { text: msg.content, streaming: isLoading && isLast }),
          !isPendingEmpty && !msg.error && msg.content && h('div', {
            className: 'mrk-msg-actions',
            style: {
              position: 'absolute',
              top: '6px',
              right: '6px',
              background: 'var(--mrk-surface)',
              border: '1px solid var(--mrk-border)',
              borderRadius: '7px',
              padding: '1px',
              boxShadow: '0 2px 6px rgba(15, 23, 42, 0.08)',
            },
          }, h(CopyButton, { text: msg.content }))
        )
      );
    }

    function RoleZoomModal({ role, roleIndex, history, isLoading, canRetry, onRetry, onClose }) {
      const scrollRef = React.useRef(null);

      React.useEffect(() => {
        const onKey = (e) => { if (e.key === 'Escape') onClose(); };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
      }, [onClose]);

      React.useEffect(() => {
        if (scrollRef.current) {
          scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
        }
      }, [history.length, isLoading]);

      if (!role) return null;
      const accent = getRoleAccent(role, roleIndex);

      return h('div', {
        className: 'mrk-modal-backdrop',
        onClick: onClose,
        style: {
          position: 'fixed',
          inset: 'var(--dsh-frame-chrome-top, 0px) 0 0 0',
          zIndex: 1000,
          background: 'var(--dsw-alias-bg-mask-1, rgba(15, 23, 42, 0.45))',
          backdropFilter: 'blur(6px)',
          WebkitBackdropFilter: 'blur(6px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '28px',
        },
      },
        h('div', {
          className: 'mrk-modal-panel',
          onClick: (e) => e.stopPropagation(),
          role: 'dialog',
          'aria-modal': 'true',
          'aria-label': `${role.name || '未命名角色'} 对话详情`,
          style: {
            display: 'flex',
            flexDirection: 'column',
            width: 'min(940px, 94vw)',
            height: 'min(86vh, 900px)',
            background: 'var(--mrk-surface)',
            border: '1px solid var(--mrk-border-strong)',
            borderRadius: '16px',
            boxShadow: 'var(--dsw-elevation-prominent, 0 24px 60px rgba(15, 23, 42, 0.24))',
            overflow: 'hidden',
          },
        },
          h('div', { style: { height: '3px', background: accent, flexShrink: 0 } }),
          h('div', {
            style: {
              display: 'flex',
              alignItems: 'center',
              gap: '10px',
              padding: '14px 18px',
              borderBottom: '1px solid var(--mrk-border)',
              background: 'var(--mrk-surface)',
              flexShrink: 0,
            },
          },
            h(RoleBadge, { name: role.name, accent, size: 30 }),
            h('div', { style: { flex: 1, minWidth: 0 } },
              h('div', {
                style: {
                  fontWeight: 600,
                  fontSize: '15px',
                  color: 'var(--mrk-text)',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                },
              }, role.name || '未命名角色'),
              h('div', {
                style: {
                  fontSize: '12px',
                  color: 'var(--mrk-text-3)',
                  marginTop: '1px',
                },
              }, `${Math.ceil(history.length / 2)} 轮对话`)
            ),
            isLoading && h('span', {
              style: {
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                padding: '3px 9px',
                borderRadius: '999px',
                fontSize: '12px',
                fontWeight: 500,
                color: accent,
                background: `color-mix(in srgb, ${accent} 12%, transparent)`,
                flexShrink: 0,
              },
            },
              h('span', { className: 'mrk-pulse-dot', style: { background: accent } }),
              '生成中'
            ),
            canRetry && onRetry && h('button', {
              type: 'button',
              className: 'mrk-icon-btn mrk-icon-btn-bordered',
              onClick: () => onRetry(role),
              title: '重试上一轮回复',
              'aria-label': '重试上一轮回复',
              style: { width: '30px', height: '30px' },
            }, h(DshIcon, { name: 'IconRefreshOutlineRegular', size: 15, fallback: '↻' })),
            h('button', {
              type: 'button',
              className: 'mrk-icon-btn',
              onClick: onClose,
              title: '关闭 (Esc)',
              'aria-label': '关闭',
              style: { width: '30px', height: '30px' },
            }, h(DshIcon, { name: 'IconCloseOutlineRegular', size: 16, fallback: '×' }))
          ),
          h('div', {
            ref: scrollRef,
            className: 'mrk-scroll',
            style: {
              flex: 1,
              overflowX: 'auto',
              overflowY: 'auto',
              padding: '20px 24px',
              display: 'flex',
              flexDirection: 'column',
              gap: '14px',
              background: 'var(--mrk-bg)',
              minHeight: 0,
            },
          },
            history.length === 0
              ? h('div', {
                  style: {
                    flex: 1,
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '8px',
                    fontSize: '13.5px',
                    color: 'var(--mrk-text-3)',
                  },
                },
                  h(RoleBadge, { name: role.name, accent, size: 36 }),
                  h('span', null, '暂无对话内容')
                )
              : history.map((msg, i) =>
                  h(MessageItem, {
                    key: `${msg.timestamp || i}_${i}`,
                    msg,
                    isLast: i === history.length - 1,
                    isLoading,
                    accent,
                    isModal: true,
                  })
                )
          )
        )
      );
    }

    function KanbanRoleCard({ role, index, history, isLoading, canRetry, layoutMode, stretchHeight, isSingle, onDragStart, onDragOver, onDrop, onUpdate, onDelete, onZoom, onRetry }) {
      const scrollRef = React.useRef(null);
      const accent = getRoleAccent(role, index);
      const turnCount = Math.floor(history.filter((m) => m.role === 'assistant').length);
      const lastMsg = history[history.length - 1];
      const needsRetryHighlight = !isLoading && lastMsg && lastMsg.role === 'assistant' && (lastMsg.error || !lastMsg.content || lastMsg.content === '（无回复）');

      React.useEffect(() => {
        if (scrollRef.current) {
          scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
        }
      }, [history.length, history[history.length - 1]?.content?.length, isLoading]);

      const isColumns = layoutMode === 'columns';
      const hasContent = history.length > 0 || isLoading;

      const cardStyle = isColumns
        ? {
            display: 'flex',
            flexDirection: 'column',
            flex: isSingle ? '1 1 880px' : '1 0 360px',
            minWidth: '360px',
            maxWidth: isSingle ? '880px' : undefined,
            height: hasContent ? '100%' : 'auto',
            alignSelf: hasContent ? 'stretch' : 'flex-start',
            overflow: 'hidden',
            opacity: role.enabled ? 1 : 0.55,
          }
        : {
            display: 'flex',
            flexDirection: 'column',
            width: '100%',
            minWidth: 0,
            height: hasContent ? (stretchHeight ? '100%' : '460px') : 'auto',
            minHeight: hasContent && stretchHeight ? '420px' : undefined,
            alignSelf: hasContent && stretchHeight ? 'stretch' : 'flex-start',
            overflow: 'hidden',
            opacity: role.enabled ? 1 : 0.55,
            flexShrink: 0,
          };

      return h('div', {
        className: 'mrk-card',
        onDragOver: (e) => onDragOver(e, role.id),
        onDrop: (e) => onDrop(e, role.id),
        style: cardStyle,
      },
        // 顶部角色标识细条
        h('div', {
          style: {
            height: '2.5px',
            background: role.enabled ? accent : 'var(--mrk-border-strong)',
            opacity: role.enabled ? 0.9 : 0.45,
            flexShrink: 0,
          },
        }),
        // 卡片标题栏
        h('div', {
          className: 'mrk-card-header',
          draggable: true,
          onDragStart: (e) => onDragStart(e, role.id),
          style: {
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            padding: '10px 12px',
            cursor: 'grab',
            flexShrink: 0,
            borderBottom: hasContent ? undefined : 'none',
          },
        },
          h('span', {
            className: 'mrk-drag-handle',
            title: '拖拽调整角色顺序',
            style: { color: 'var(--mrk-text-3)', display: 'inline-flex', alignItems: 'center', userSelect: 'none' },
          }, h(DshIcon, { name: 'IconDragHandleOutlineRegular', size: 14, fallback: '⋮⋮' })),
          h(RoleBadge, { name: role.name, accent, size: 24 }),
          h('div', { style: { flex: 1, minWidth: 0, display: 'flex', alignItems: 'center', gap: '6px' } },
            h('span', {
              title: role.name || '未命名角色',
              style: {
                fontWeight: 600,
                fontSize: '13.5px',
                color: 'var(--mrk-text)',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
              },
            }, role.name || '未命名角色'),
            isLoading
              ? h('span', {
                  style: {
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '4px',
                    padding: '1px 7px',
                    borderRadius: '999px',
                    fontSize: '11px',
                    fontWeight: 500,
                    color: accent,
                    background: `color-mix(in srgb, ${accent} 12%, transparent)`,
                    flexShrink: 0,
                  },
                },
                  h('span', { className: 'mrk-pulse-dot', style: { background: accent } }),
                  '生成中'
                )
              : turnCount > 0 && h('span', {
                  style: {
                    padding: '1px 6px',
                    borderRadius: '999px',
                    fontSize: '11px',
                    color: 'var(--mrk-text-3)',
                    background: 'var(--mrk-surface-2)',
                    border: '1px solid var(--mrk-border)',
                    flexShrink: 0,
                  },
                }, `${turnCount}`)
          ),
          canRetry && onRetry && h('button', {
            type: 'button',
            className: 'mrk-icon-btn',
            onClick: (e) => {
              e.stopPropagation();
              onRetry(role);
            },
            title: '重试上一轮回复',
            'aria-label': '重试上一轮回复',
            style: needsRetryHighlight
              ? {
                  color: accent,
                  background: `color-mix(in srgb, ${accent} 12%, transparent)`,
                  borderColor: `color-mix(in srgb, ${accent} 28%, transparent)`,
                }
              : undefined,
          }, h(DshIcon, { name: 'IconRefreshOutlineRegular', size: 14, fallback: '↻' })),
          hasContent && onZoom && h('button', {
            type: 'button',
            className: 'mrk-icon-btn',
            onClick: () => onZoom({ role, index }),
            title: '放大查看',
            'aria-label': '放大查看',
          }, h(DshIcon, { name: 'IconFullscreenOutlineRegular', size: 14, fallback: '⤢' })),
          h(Switch, {
            checked: role.enabled,
            accent,
            onChange: (v) => onUpdate({ ...role, enabled: v }),
            title: role.enabled ? '点击禁用此角色' : '点击启用此角色',
          }),
          h('button', {
            type: 'button',
            className: 'mrk-icon-btn mrk-icon-btn-danger',
            onClick: () => onDelete(role.id),
            title: '删除角色',
            'aria-label': '删除角色',
          }, h(DshIcon, { name: 'IconCloseOutlineRegular', size: 14, fallback: '×' }))
        ),
        // 仅在有对话内容或生成中时展开对话区，无回复时只显示紧凑标题栏（不显示引导词）
        hasContent && h('div', {
          ref: scrollRef,
          className: 'mrk-scroll',
          'aria-live': 'polite',
          style: {
            flex: 1,
            minHeight: 0,
            padding: '12px',
            overflowX: 'auto',
            overflowY: 'auto',
            display: 'flex',
            flexDirection: 'column',
            gap: '10px',
            background: 'var(--mrk-surface-2)',
          },
        },
          history.map((msg, i) =>
            h(MessageItem, {
              key: `${msg.timestamp || i}_${i}`,
              msg,
              isLast: i === history.length - 1,
              isLoading,
              accent,
              isModal: false,
            })
          )
        )
      );
    }

    let hostRemote = null;
    const remoteListeners = new Set();

    function loadSelectedModel() {
      try {
        const raw = localStorage.getItem(MODEL_SELECTION_KEY);
        if (!raw) return null;
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed.provider === 'string' && typeof parsed.model === 'string' && parsed.provider && parsed.model) {
          return { provider: parsed.provider, model: parsed.model };
        }
      } catch {}
      return null;
    }

    function saveSelectedModel(sel) {
      if (sel && sel.provider && sel.model) {
        localStorage.setItem(MODEL_SELECTION_KEY, JSON.stringify({ provider: sel.provider, model: sel.model }));
      } else {
        localStorage.removeItem(MODEL_SELECTION_KEY);
      }
    }

    function MultiRoleKanbanPanel() {
      React.useEffect(() => { ensureStyles(); }, []);

      const [roles, setRoles] = useRoleStore();
      const [messages, setMessages] = useMessagesStore();
      const [sessions, setSessions] = useSessionsStore(messages);
      const [activeSessionId, setActiveSessionId] = React.useState(() => {
        const saved = localStorage.getItem(SESSION_ID_KEY);
        if (saved && sessions.some((s) => s.id === saved)) return saved;
        return sessions[0]?.id || generateId();
      });
      const [layoutMode, setLayoutMode] = React.useState(() => {
        const saved = localStorage.getItem(LAYOUT_MODE_KEY);
        return saved === 'columns' || saved === 'grid' ? saved : 'grid';
      });
      const [sidebarOpen, setSidebarOpen] = React.useState(true);
      const [input, setInput] = React.useState('');
      const [loadingMap, setLoadingMap] = React.useState({});
      const [modelInfo, setModelInfo] = React.useState(null);
      const [catalogGroups, setCatalogGroups] = React.useState([]);
      const [selectedModel, setSelectedModel] = React.useState(loadSelectedModel);
      const [zoomState, setZoomState] = React.useState(null);
      const textareaRef = React.useRef(null);

      React.useEffect(() => {
        localStorage.setItem(LAYOUT_MODE_KEY, layoutMode);
      }, [layoutMode]);

      React.useEffect(() => {
        saveSelectedModel(selectedModel);
      }, [selectedModel]);

      React.useEffect(() => {
        let cancelled = false;
        async function loadCatalogAndDefault() {
          // 1. 优先从 DSH session.modelCatalog 获取完整可用模型列表 + 当前默认模型
          try {
            if (hostRemote?.session?.modelCatalog) {
              const res = await hostRemote.session.modelCatalog();
              if (!cancelled && res?.ok && res.value) {
                const rawGroups = Array.isArray(res.value.groups) ? res.value.groups : [];
                const sorted = [...rawGroups].sort((a, b) => {
                  const aIsAgent = a.id === 'antigravity' ? 1 : 0;
                  const bIsAgent = b.id === 'antigravity' ? 1 : 0;
                  return aIsAgent - bIsAgent;
                });
                setCatalogGroups(sorted);
                if (res.value.default?.model) {
                  setModelInfo({ provider: res.value.default.provider || '', model: res.value.default.model });
                  return;
                }
              }
            }
          } catch {}
          // 2. 兜底读取当前默认模型
          try {
            const resp = await fetch('/api/multirole-kanban/model');
            if (resp.ok) {
              const data = await resp.json();
              if (!cancelled && data?.model) {
                setModelInfo({ provider: data.provider || '', model: data.model });
                return;
              }
            }
          } catch {}
          try {
            if (hostRemote?.settings?.describe) {
              const res = await hostRemote.settings.describe();
              const list = res?.ok && Array.isArray(res.value?.namespaces) ? res.value.namespaces : [];
              const target = list.find((item) => item && (item.ns === 'agent-default-model' || item.id === 'agent-default-model'))
                || list.find((item) => item?.value && typeof item.value.provider === 'string' && typeof item.value.model === 'string');
              if (!cancelled && target?.value?.model) {
                setModelInfo({ provider: target.value.provider || '', model: target.value.model });
              }
            }
          } catch {}
        }
        loadCatalogAndDefault();
        remoteListeners.add(loadCatalogAndDefault);
        window.addEventListener('focus', loadCatalogAndDefault);
        return () => {
          cancelled = true;
          remoteListeners.delete(loadCatalogAndDefault);
          window.removeEventListener('focus', loadCatalogAndDefault);
        };
      }, []);

      React.useEffect(() => {
        if (activeSessionId) {
          localStorage.setItem(SESSION_ID_KEY, activeSessionId);
        }
      }, [activeSessionId]);

      const sortedRoles = React.useMemo(() => [...roles].sort((a, b) => a.order - b.order), [roles]);
      const activeRoles = React.useMemo(() => sortedRoles.filter((r) => r.enabled), [sortedRoles]);
      const disabledRoles = React.useMemo(() => sortedRoles.filter((r) => !r.enabled), [sortedRoles]);
      const roleMessages = React.useMemo(() => messages[activeSessionId] || {}, [messages, activeSessionId]);
      const currentSession = React.useMemo(
        () => sessions.find((s) => s.id === activeSessionId) || sessions[0],
        [sessions, activeSessionId]
      );
      const hasCurrentMessages = React.useMemo(
        () => Object.values(roleMessages).some((list) => Array.isArray(list) && list.length > 0),
        [roleMessages]
      );
      const hasAnyActiveContent = React.useMemo(
        () => activeRoles.some((r) => (roleMessages[r.id]?.length || 0) > 0 || Boolean(loadingMap[`${activeSessionId}:${r.id}`])),
        [activeRoles, roleMessages, loadingMap, activeSessionId]
      );
      const boardRef = React.useRef(null);
      const [boardWidth, setBoardWidth] = React.useState(0);

      React.useEffect(() => {
        const el = boardRef.current;
        if (!el) return;
        const measure = () => {
          const w = el.clientWidth;
          if (w > 0) setBoardWidth(w);
        };
        measure();
        if (typeof ResizeObserver !== 'undefined') {
          const ro = new ResizeObserver(measure);
          ro.observe(el);
          return () => ro.disconnect();
        }
        window.addEventListener('resize', measure);
        return () => window.removeEventListener('resize', measure);
      }, []);

      const gridMetrics = React.useMemo(() => {
        const count = activeRoles.length;
        if (count <= 1) return { cols: 1, isSingleRow: true };
        const innerW = Math.max(360, (boardWidth || 1200) - 40);
        const minCardW = 360;
        const gap = 16;
        const maxFit = Math.max(1, Math.floor((innerW + gap) / (minCardW + gap)));
        if (count <= maxFit) {
          return { cols: count, isSingleRow: true };
        }
        const rows = Math.ceil(count / maxFit);
        const cols = Math.ceil(count / rows);
        return { cols, isSingleRow: false };
      }, [activeRoles.length, boardWidth]);
      const sessionLastUserMsg = React.useMemo(() => {
        let latest = null;
        for (const list of Object.values(roleMessages)) {
          if (!Array.isArray(list)) continue;
          for (let i = list.length - 1; i >= 0; i--) {
            const m = list[i];
            if (m && m.role === 'user' && m.content) {
              if (!latest || (m.timestamp || 0) >= (latest.timestamp || 0)) {
                latest = m;
              }
              break;
            }
          }
        }
        return latest;
      }, [roleMessages]);
      const isCurrentLoading = React.useMemo(
        () => activeRoles.some((r) => Boolean(loadingMap[`${activeSessionId}:${r.id}`])),
        [activeRoles, loadingMap, activeSessionId]
      );

      const [dragRoleId, setDragRoleId] = React.useState(null);

      function updateRole(updated) {
        setRoles(roles.map((r) => (r.id === updated.id ? updated : r)));
      }

      function enableAllRoles() {
        setRoles(roles.map((r) => (r.enabled ? r : { ...r, enabled: true })));
      }

      function deleteRole(id) {
        setRoles(roles.filter((r) => r.id !== id));
      }

      function createNewSession() {
        if (!hasCurrentMessages && sessions[0]?.id === activeSessionId) {
          textareaRef.current?.focus();
          return;
        }
        const now = Date.now();
        const nextSession = { id: generateId(), title: '新对话', createdAt: now, updatedAt: now };
        setSessions((prev) => [nextSession, ...prev]);
        setActiveSessionId(nextSession.id);
        setInput('');
        if (textareaRef.current) {
          textareaRef.current.style.height = '24px';
          textareaRef.current.focus();
        }
      }

      function selectSession(id) {
        setActiveSessionId(id);
      }

      function deleteSession(id, e) {
        if (e) e.stopPropagation();
        setMessages((prev) => {
          const next = { ...prev };
          delete next[id];
          return next;
        });
        setSessions((prev) => {
          const remaining = prev.filter((s) => s.id !== id);
          if (remaining.length === 0) {
            const now = Date.now();
            const fresh = { id: generateId(), title: '新对话', createdAt: now, updatedAt: now };
            if (activeSessionId === id) setActiveSessionId(fresh.id);
            return [fresh];
          }
          if (activeSessionId === id) {
            setActiveSessionId(remaining[0].id);
          }
          return remaining;
        });
      }

      const [renamingId, setRenamingId] = React.useState(null);
      const [renameDraft, setRenameDraft] = React.useState('');

      function beginRename(session, e) {
        if (e) e.stopPropagation();
        setRenamingId(session.id);
        setRenameDraft(session.title || '新对话');
      }

      function cancelRename() {
        setRenamingId(null);
        setRenameDraft('');
      }

      function confirmRename() {
        const trimmed = renameDraft.trim();
        if (!trimmed || !renamingId) {
          cancelRename();
          return;
        }
        setSessions((prev) =>
          prev.map((s) =>
            s.id === renamingId
              ? { ...s, title: trimmed, updatedAt: Date.now() }
              : s
          )
        );
        setRenamingId(null);
        setRenameDraft('');
      }

      function togglePin(id, e) {
        if (e) e.stopPropagation();
        setSessions((prev) => {
          const updated = prev.map((s) =>
            s.id === id ? { ...s, pinned: !s.pinned, pinnedAt: s.pinned ? undefined : Date.now() } : s
          );
          return sortSessions(updated);
        });
      }

      const sortSessions = React.useCallback((list) => {
        return [...list].sort((a, b) => {
          const aPinned = a.pinned ? 1 : 0;
          const bPinned = b.pinned ? 1 : 0;
          if (aPinned !== bPinned) return bPinned - aPinned;
          const aPinnedAt = a.pinnedAt || a.createdAt || 0;
          const bPinnedAt = b.pinnedAt || b.createdAt || 0;
          if (aPinned && bPinned) return bPinnedAt - aPinnedAt;
          return (b.updatedAt || 0) - (a.updatedAt || 0);
        });
      }, []);

      function handleDragStart(e, roleId) {
        setDragRoleId(roleId);
        e.dataTransfer.effectAllowed = 'move';
      }

      function handleDragOver(e, targetRoleId) {
        e.preventDefault();
        if (!dragRoleId || dragRoleId === targetRoleId) return;
        const fromIdx = sortedRoles.findIndex((r) => r.id === dragRoleId);
        const toIdx = sortedRoles.findIndex((r) => r.id === targetRoleId);
        if (fromIdx === -1 || toIdx === -1) return;
        const reordered = [...sortedRoles];
        const [moved] = reordered.splice(fromIdx, 1);
        reordered.splice(toIdx, 0, moved);
        setRoles(reordered.map((r, i) => ({ ...r, order: i })));
      }

      function handleDrop(e) {
        e.preventDefault();
        setDragRoleId(null);
      }

      function streamRoleReply(targetSessionId, role, questionText, baseHistory) {
        const loadKey = `${targetSessionId}:${role.id}`;
        const streamingId = `streaming_${role.id}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
        setLoadingMap((prev) => ({ ...prev, [loadKey]: true }));

        setMessages((prev) => {
          const current = prev[targetSessionId] || {};
          return {
            ...prev,
            [targetSessionId]: {
              ...current,
              [role.id]: [...baseHistory, { role: 'assistant', content: '', timestamp: Date.now(), streamingId }],
            },
          };
        });

        askRole(role, questionText, baseHistory, (partial) => {
          setMessages((prev) => {
            const current = prev[targetSessionId] || {};
            const list = current[role.id] || [];
            const updatedList = list.map((m) => (m.streamingId === streamingId ? { ...m, content: partial } : m));
            return {
              ...prev,
              [targetSessionId]: {
                ...current,
                [role.id]: updatedList,
              },
            };
          });
        }).then((reply) => {
          setMessages((prev) => {
            const current = prev[targetSessionId] || {};
            const list = current[role.id] || [];
            const isEmpty = !reply || reply === '（无回复）';
            const finalContent = isEmpty ? '（无回复）' : reply;
            const updatedList = list.map((m) => (
              m.streamingId === streamingId
                ? { ...m, content: finalContent, streamingId: undefined, ...(isEmpty ? { error: true } : {}) }
                : m
            ));
            return {
              ...prev,
              [targetSessionId]: {
                ...current,
                [role.id]: updatedList,
              },
            };
          });
        }).catch((err) => {
          setMessages((prev) => {
            const current = prev[targetSessionId] || {};
            const list = current[role.id] || [];
            const updatedList = list.map((m) => (m.streamingId === streamingId ? { ...m, content: `错误：${err.message || '请求失败'}`, streamingId: undefined, error: true } : m));
            return {
              ...prev,
              [targetSessionId]: {
                ...current,
                [role.id]: updatedList,
              },
            };
          });
        }).finally(() => {
          setLoadingMap((prev) => {
            const next = { ...prev };
            delete next[loadKey];
            return next;
          });
        });
      }

      function retryRole(role) {
        const targetSessionId = activeSessionId;
        const loadKey = `${targetSessionId}:${role.id}`;
        if (loadingMap[loadKey]) return;

        const roleHistory = messages[targetSessionId]?.[role.id] || [];
        let lastUserIdx = -1;
        for (let i = roleHistory.length - 1; i >= 0; i--) {
          if (roleHistory[i]?.role === 'user' && roleHistory[i]?.content) {
            lastUserIdx = i;
            break;
          }
        }

        let baseHistory;
        let questionText;
        if (lastUserIdx !== -1) {
          baseHistory = roleHistory.slice(0, lastUserIdx + 1);
          questionText = roleHistory[lastUserIdx].content;
        } else if (sessionLastUserMsg) {
          baseHistory = [{ ...sessionLastUserMsg }];
          questionText = sessionLastUserMsg.content;
        } else {
          return;
        }

        streamRoleReply(targetSessionId, role, questionText, baseHistory);
      }

      async function sendQuestion() {
        const trimmed = input.trim();
        if (!trimmed || activeRoles.length === 0 || isCurrentLoading) return;

        const targetSessionId = activeSessionId;
        const now = Date.now();
        const newUserTurn = { role: 'user', content: trimmed, timestamp: now };

        setSessions((prev) => {
          const exists = prev.some((s) => s.id === targetSessionId);
          const updated = exists
            ? prev.map((s) => (s.id === targetSessionId
                ? {
                    ...s,
                    title: (!s.title || s.title === '新对话') ? summarizeTitle(trimmed) : s.title,
                    updatedAt: now,
                  }
                : s))
            : [{ id: targetSessionId, title: summarizeTitle(trimmed), createdAt: now, updatedAt: now }, ...prev];
          return sortSessions(updated);
        });

        setInput('');
        if (textareaRef.current) {
          textareaRef.current.style.height = '24px';
        }

        activeRoles.forEach((r) => {
          const baseHistory = (messages[targetSessionId]?.[r.id] || []).concat(newUserTurn);
          streamRoleReply(targetSessionId, r, trimmed, baseHistory);
        });
      }

      async function askRole(role, question, history, onStreamingUpdate) {
        const targetProvider = selectedModel?.provider;
        const targetModel = selectedModel?.model;
        const response = await fetch('/api/multirole-kanban/ask', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            role,
            question,
            history,
            ...(targetProvider && targetModel ? { provider: targetProvider, model: targetModel } : {}),
          }),
        });
        if (!response.ok) {
          const text = await response.text();
          throw new Error(`请求失败 (${response.status}): ${text}`);
        }

        return new Promise((resolve, reject) => {
          const reader = response.body?.getReader();
          const decoder = new TextDecoder();
          let buffer = '';
          let fullText = '';
          let lastProvider = null;
          let lastModel = null;

          if (!reader) {
            reject(new Error('无法读取流'));
            return;
          }

          (async () => {
            try {
              while (true) {
                const { done, value } = await reader.read();
                if (done) break;
                buffer += decoder.decode(value, { stream: true });
                const lines = buffer.split('\n');
                buffer = lines.pop() || '';
                for (const line of lines) {
                  const trimmed = line.trim();
                  if (!trimmed.startsWith('data:')) continue;
                  let event;
                  try {
                    event = JSON.parse(trimmed.slice(5).trim());
                  } catch {
                    continue;
                  }
                  if (event.type === 'delta' && typeof event.text === 'string') {
                    fullText += event.text;
                    onStreamingUpdate(fullText);
                  } else if (event.type === 'finish') {
                    if (event.provider) lastProvider = event.provider;
                    if (event.model) lastModel = event.model;
                  } else if (event.type === 'error') {
                    throw new Error(event.message || '流式请求失败');
                  }
                }
              }

              if (buffer.trim().startsWith('data:')) {
                let event;
                try {
                  event = JSON.parse(buffer.trim().slice(5).trim());
                } catch {}
                if (event?.type === 'delta' && typeof event.text === 'string') {
                  fullText += event.text;
                  onStreamingUpdate(fullText);
                } else if (event?.type === 'error') {
                  throw new Error(event.message || '流式请求失败');
                }
              }

              if (lastModel && !selectedModel) {
                setModelInfo({ provider: lastProvider || '', model: lastModel });
              }
              if (!fullText) {
                const usedProvider = lastProvider || targetProvider || modelInfo?.provider || '';
                if (usedProvider === 'antigravity') {
                  throw new Error('当前使用的是 antigravity（Agent 通道），触发工具调用时会被拦截导致无正文输出；请在输入框上方切换为纯对话模型（如 deepseek / openai 等）后重试');
                }
                resolve('（无回复）');
                return;
              }
              resolve(fullText);
            } catch (err) {
              reject(err);
            }
          })();
        });
      }

      const canSend = Boolean(input.trim()) && activeRoles.length > 0 && !isCurrentLoading;

      return h('div', {
        className: 'mrk-root',
        style: {
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
        },
      },
        // 全宽顶部工具栏（自动适配 DSH 侧边栏收起时的红绿灯与浮动控件避让）
        h('header', {
          className: 'mrk-header',
        },
          h('div', { style: { display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 } },
            h('button', {
              type: 'button',
              className: 'mrk-icon-btn mrk-icon-btn-bordered',
              onClick: () => setSidebarOpen((v) => !v),
              title: sidebarOpen ? '收起历史对话栏' : '展开历史对话栏',
              'aria-label': sidebarOpen ? '收起历史对话栏' : '展开历史对话栏',
              style: { width: '30px', height: '30px' },
            }, h(DshIcon, { name: 'IconPanelLeftOutlineRegular', size: 15, fallback: '☰' })),
            h('h2', {
              style: {
                fontSize: '14.5px',
                fontWeight: 600,
                margin: 0,
                color: 'var(--mrk-text)',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
              },
            }, currentSession?.title && currentSession.title !== '新对话' ? currentSession.title : '多角色看板'),
            h('span', {
              style: {
                display: 'inline-flex',
                alignItems: 'center',
                gap: '5px',
                padding: '2px 8px',
                borderRadius: '999px',
                fontSize: '11.5px',
                fontWeight: 500,
                color: 'var(--mrk-text-2)',
                background: 'var(--mrk-surface-2)',
                border: '1px solid var(--mrk-border)',
                flexShrink: 0,
              },
            },
              h('span', {
                style: {
                  width: '6px',
                  height: '6px',
                  borderRadius: '50%',
                  background: activeRoles.length > 0
                    ? 'var(--dsw-alias-state-success-primary, #10b981)'
                    : 'var(--mrk-text-3)',
                },
              }),
              `${activeRoles.length}/${sortedRoles.length} 角色`
            )
          ),
          h('div', { style: { display: 'flex', alignItems: 'center', gap: '10px', flexShrink: 0 } },
            h('div', { className: 'mrk-seg', role: 'tablist', 'aria-label': '看板布局' },
              h('button', {
                type: 'button',
                className: 'mrk-seg-btn',
                'data-active': layoutMode === 'grid' ? 'true' : 'false',
                onClick: () => setLayoutMode('grid'),
                title: '自适应均衡网格布局',
              }, '网格'),
              h('button', {
                type: 'button',
                className: 'mrk-seg-btn',
                'data-active': layoutMode === 'columns' ? 'true' : 'false',
                onClick: () => setLayoutMode('columns'),
                title: '全高横向泳道布局',
              }, '泳道')
            ),
            h('span', {
              style: {
                fontSize: '12px',
                color: 'var(--mrk-text-3)',
              },
            }, '设置中管理角色')
          )
        ),
        // 主体区域：左侧历史对话栏 + 右侧看板与输入框
        h('div', {
          style: {
            flex: 1,
            minHeight: 0,
            display: 'flex',
            flexDirection: 'row',
            overflow: 'hidden',
          },
        },
          // 左侧历史对话栏
          sidebarOpen && h('aside', {
            style: {
              width: '232px',
              flexShrink: 0,
              display: 'flex',
              flexDirection: 'column',
              borderRight: '1px solid var(--mrk-border)',
              background: 'var(--mrk-surface)',
              overflow: 'hidden',
            },
          },
            h('div', {
              style: {
                padding: '12px',
                borderBottom: '1px solid var(--mrk-border)',
                flexShrink: 0,
              },
            },
              h('button', {
                type: 'button',
                className: 'mrk-new-chat-btn',
                onClick: createNewSession,
              },
                h(DshIcon, { name: 'IconNewChatOutlineRegular', size: 15, fallback: '+' }),
                '新对话'
              )
            ),
            h('div', {
              className: 'mrk-scroll',
              style: {
                flex: 1,
                overflowY: 'auto',
                padding: '10px 8px',
                display: 'flex',
                flexDirection: 'column',
                gap: '3px',
              },
            },
              h('div', {
                style: {
                  padding: '4px 10px 6px',
                  fontSize: '11px',
                  fontWeight: 600,
                  color: 'var(--mrk-text-3)',
                  letterSpacing: '0.03em',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                },
              },
                h('span', null, '历史对话'),
                h('span', { style: { fontWeight: 500 } }, `${sessions.length}`)
              ),
              sessions.map((session) => {
                const isActive = session.id === activeSessionId;
                const isSessionLoading = activeRoles.some((r) => Boolean(loadingMap[`${session.id}:${r.id}`]));
                const isRenaming = renamingId === session.id;
                return h('div', {
                  key: session.id,
                  className: 'mrk-session-item',
                  'data-active': isActive ? 'true' : 'false',
                  onClick: () => selectSession(session.id),
                  onDoubleClick: (e) => beginRename(session, e),
                  title: session.title || '新对话',
                },
                  isActive && h('span', {
                    style: {
                      position: 'absolute',
                      left: '0',
                      top: '8px',
                      bottom: '8px',
                      width: '3px',
                      borderRadius: '0 3px 3px 0',
                      background: 'var(--mrk-brand)',
                    },
                  }),
                  h('div', { style: { flex: 1, minWidth: 0, paddingLeft: '2px' } },
                    isRenaming
                      ? h('input', {
                          autoFocus: true,
                          value: renameDraft,
                          onChange: (e) => setRenameDraft(e.target.value),
                          onKeyDown: (e) => {
                            if (e.key === 'Enter') {
                              e.stopPropagation();
                              confirmRename();
                            } else if (e.key === 'Escape') {
                              e.stopPropagation();
                              cancelRename();
                            }
                          },
                          onBlur: confirmRename,
                          onClick: (e) => e.stopPropagation(),
                          style: {
                            width: '100%',
                            padding: '3px 8px',
                            fontSize: '13px',
                            fontWeight: 500,
                            color: 'var(--mrk-text)',
                            background: 'var(--mrk-surface)',
                            border: '1px solid var(--mrk-border-strong)',
                            borderRadius: '6px',
                            outline: 'none',
                            boxShadow: '0 0 0 3px color-mix(in srgb, var(--mrk-brand) 14%, transparent)',
                          },
                        })
                      : h('div', {
                          style: {
                            fontSize: '13px',
                            fontWeight: isActive ? 600 : 450,
                            color: isActive ? 'var(--mrk-text)' : 'var(--mrk-text-2)',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap',
                          },
                        }, session.title || '新对话'),
                    h('div', {
                      style: {
                        display: 'flex',
                        alignItems: 'center',
                        gap: '5px',
                        fontSize: '11px',
                        color: isSessionLoading ? 'var(--mrk-brand)' : 'var(--mrk-text-3)',
                        marginTop: '2px',
                      },
                    },
                      isSessionLoading && h('span', { className: 'mrk-pulse-dot', style: { background: 'var(--mrk-brand)' } }),
                      isSessionLoading ? '回复中…' : formatSessionTime(session.updatedAt || session.createdAt)
                    )
                  ),
                  h('button', {
                    type: 'button',
                    className: 'mrk-icon-btn mrk-session-del',
                    onClick: (e) => togglePin(session.id, e),
                    title: session.pinned ? '取消置顶' : '置顶',
                    'aria-label': session.pinned ? '取消置顶' : '置顶',
                    style: {
                      width: '24px',
                      height: '24px',
                      color: session.pinned ? 'var(--mrk-brand)' : undefined,
                    },
                  }, h(DshIcon, { name: session.pinned ? 'IconPinFillRegular' : 'IconPinOutlineRegular', size: 13, fallback: '📌' })),
                  h('button', {
                    type: 'button',
                    className: 'mrk-icon-btn mrk-session-del',
                    onClick: (e) => beginRename(session, e),
                    title: '重命名',
                    'aria-label': '重命名',
                    style: { width: '24px', height: '24px' },
                  }, h(DshIcon, { name: 'IconEditOutlineRegular', size: 13, fallback: '✎' })),
                  h('button', {
                    type: 'button',
                    className: 'mrk-icon-btn mrk-icon-btn-danger mrk-session-del',
                    onClick: (e) => deleteSession(session.id, e),
                    title: '删除此对话',
                    'aria-label': '删除此对话',
                    style: { width: '24px', height: '24px' },
                  }, h(DshIcon, { name: 'IconTrashOutlineRegular', size: 13, fallback: '×' }))
                );
              })
            )
          ),
          // 右侧主区域
          h('div', {
            style: {
              flex: 1,
              minWidth: 0,
              display: 'flex',
              flexDirection: 'column',
              overflow: 'hidden',
            },
          },
            // 已关闭角色紧凑折叠栏（不占用主看板网格空位，点击即可一键恢复）
            disabledRoles.length > 0 && h('div', {
              className: 'mrk-disabled-tray',
              'aria-label': '已关闭角色',
            },
              h('span', {
                style: {
                  fontSize: '11.5px',
                  fontWeight: 500,
                  color: 'var(--mrk-text-3)',
                  marginRight: '2px',
                  flexShrink: 0,
                },
              }, `已关闭 (${disabledRoles.length})`),
              disabledRoles.map((role) => {
                const sortedIdx = sortedRoles.findIndex((r) => r.id === role.id);
                const accent = getRoleAccent(role, sortedIdx >= 0 ? sortedIdx : 0);
                const history = roleMessages[role.id] || [];
                const turnCount = Math.floor(history.filter((m) => m.role === 'assistant').length);
                return h('div', {
                  key: role.id,
                  className: 'mrk-disabled-chip',
                  role: 'button',
                  tabIndex: 0,
                  onClick: () => updateRole({ ...role, enabled: true }),
                  onKeyDown: (e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      updateRole({ ...role, enabled: true });
                    }
                  },
                  title: `点击重新开启「${role.name || '未命名角色'}」`,
                },
                  h('span', { style: { opacity: 0.72, display: 'inline-flex' } },
                    h(RoleBadge, { name: role.name, accent, size: 18 })
                  ),
                  h('span', {
                    style: {
                      maxWidth: '140px',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                    },
                  }, role.name || '未命名角色'),
                  turnCount > 0 && h('span', {
                    style: {
                      fontSize: '10.5px',
                      color: 'var(--mrk-text-3)',
                      padding: '0 5px',
                      borderRadius: '999px',
                      background: 'var(--mrk-surface-2)',
                      border: '1px solid var(--mrk-border)',
                      lineHeight: '16px',
                    },
                  }, `${turnCount}`),
                  history.length > 0 && h('button', {
                    type: 'button',
                    className: 'mrk-disabled-chip-action',
                    onClick: (e) => {
                      e.stopPropagation();
                      setZoomState({ role, index: sortedIdx >= 0 ? sortedIdx : 0 });
                    },
                    title: '查看该角色历史回复',
                    'aria-label': `查看${role.name || '未命名角色'}历史回复`,
                  }, h(DshIcon, { name: 'IconFullscreenOutlineRegular', size: 11, fallback: '⤢' })),
                  h('span', {
                    style: {
                      color: 'var(--mrk-text-3)',
                      display: 'inline-flex',
                      alignItems: 'center',
                      marginLeft: '1px',
                    },
                  }, h(DshIcon, { name: 'IconPlusOutlineRegular', size: 11, fallback: '+' }))
                );
              }),
              disabledRoles.length > 1 && h('button', {
                type: 'button',
                className: 'mrk-text-btn',
                onClick: enableAllRoles,
              }, '全部开启')
            ),
            // 看板内容区（仅渲染启用角色，少角色自动展宽填满空间，多角色均衡分列/横向滚动）
            h('div', {
              ref: boardRef,
              className: 'mrk-scroll',
              style: {
                flex: 1,
                minHeight: 0,
                overflowX: 'auto',
                overflowY: layoutMode === 'columns' ? 'hidden' : 'auto',
                padding: '16px 20px 12px',
                display: 'flex',
                flexDirection: 'column',
              },
            },
              activeRoles.length === 0
                ? h('div', {
                    style: {
                      flex: 1,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    },
                  },
                    h('div', {
                      className: 'mrk-card',
                      style: {
                        maxWidth: '420px',
                        width: '100%',
                        padding: '28px 24px',
                        textAlign: 'center',
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        gap: '10px',
                      },
                    },
                      h('div', { style: { fontSize: '14.5px', fontWeight: 600, color: 'var(--mrk-text)' } },
                        sortedRoles.length === 0 ? '还没有配置角色' : '当前所有角色均已关闭'
                      ),
                      h('div', { style: { fontSize: '12.5px', color: 'var(--mrk-text-3)', lineHeight: '1.6' } },
                        sortedRoles.length === 0
                          ? '请前往左侧「设置 → 多角色看板」添加角色后开始提问'
                          : '点击上方任意已关闭角色标签可单独恢复，或一键开启全部角色'
                      ),
                      disabledRoles.length > 0 && h('button', {
                        type: 'button',
                        className: 'mrk-primary-btn',
                        onClick: enableAllRoles,
                        style: { marginTop: '4px' },
                      }, `全部开启 (${disabledRoles.length})`)
                    )
                  )
                : layoutMode === 'columns'
                  ? h('div', {
                      style: {
                        display: 'flex',
                        flexDirection: 'row',
                        alignItems: 'stretch',
                        justifyContent: activeRoles.length === 1 ? 'center' : 'flex-start',
                        gap: '14px',
                        height: '100%',
                        width: 'max-content',
                        minWidth: '100%',
                      },
                    }, activeRoles.map((role) => {
                      const sortedIdx = sortedRoles.findIndex((r) => r.id === role.id);
                      const history = roleMessages[role.id] || [];
                      const isLoading = Boolean(loadingMap[`${activeSessionId}:${role.id}`]);
                      const canRetry = !isLoading && (history.some((m) => m.role === 'user') || (role.enabled && Boolean(sessionLastUserMsg)));
                      return h(KanbanRoleCard, {
                        key: role.id,
                        role,
                        index: sortedIdx >= 0 ? sortedIdx : 0,
                        history,
                        isLoading,
                        canRetry,
                        layoutMode,
                        stretchHeight: true,
                        isSingle: activeRoles.length === 1,
                        onDragStart: handleDragStart,
                        onDragOver: handleDragOver,
                        onDrop: handleDrop,
                        onUpdate: updateRole,
                        onDelete: deleteRole,
                        onZoom: setZoomState,
                        onRetry: retryRole,
                      });
                    }))
                  : h('div', {
                      style: {
                        display: 'grid',
                        gridTemplateColumns: activeRoles.length === 1
                          ? 'minmax(0, 880px)'
                          : gridMetrics.cols === 1
                            ? 'minmax(0, 1fr)'
                            : `repeat(${gridMetrics.cols}, minmax(340px, 1fr))`,
                        justifyContent: activeRoles.length === 1 ? 'center' : 'stretch',
                        gap: '16px',
                        alignItems: 'start',
                        width: '100%',
                        height: gridMetrics.isSingleRow && hasAnyActiveContent ? '100%' : 'auto',
                        minHeight: gridMetrics.isSingleRow && hasAnyActiveContent ? '420px' : undefined,
                        gridTemplateRows: gridMetrics.isSingleRow && hasAnyActiveContent ? 'minmax(0, 1fr)' : undefined,
                      },
                    }, activeRoles.map((role) => {
                      const sortedIdx = sortedRoles.findIndex((r) => r.id === role.id);
                      const history = roleMessages[role.id] || [];
                      const isLoading = Boolean(loadingMap[`${activeSessionId}:${role.id}`]);
                      const canRetry = !isLoading && (history.some((m) => m.role === 'user') || (role.enabled && Boolean(sessionLastUserMsg)));
                      return h(KanbanRoleCard, {
                        key: role.id,
                        role,
                        index: sortedIdx >= 0 ? sortedIdx : 0,
                        history,
                        isLoading,
                        canRetry,
                        layoutMode,
                        stretchHeight: gridMetrics.isSingleRow,
                        isSingle: activeRoles.length === 1,
                        onDragStart: handleDragStart,
                        onDragOver: handleDragOver,
                        onDrop: handleDrop,
                        onUpdate: updateRole,
                        onDelete: deleteRole,
                        onZoom: setZoomState,
                        onRetry: retryRole,
                      });
                    }))
            ),
          // 底部固定输入栏（原生 DSH Composer 风格）
          h('div', {
            style: {
              flexShrink: 0,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              padding: '8px var(--dsh-composer-side-clearance, 24px) 14px',
              background: 'linear-gradient(to top, var(--mrk-bg) 78%, transparent)',
            },
          },
            h('div', {
              style: {
                width: '100%',
                maxWidth: 'var(--dsh-composer-card-max-width, 780px)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '12px',
                padding: '0 8px 6px',
                fontSize: '12px',
                lineHeight: '18px',
                color: 'var(--mrk-text-2)',
              },
            },
              h('div', {
                style: {
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '7px',
                  minWidth: 0,
                  flexWrap: 'wrap',
                },
              },
                h('span', {
                  className: isCurrentLoading ? 'mrk-pulse-dot' : undefined,
                  style: {
                    width: '6px',
                    height: '6px',
                    borderRadius: '50%',
                    background: (selectedModel?.provider || modelInfo?.provider) === 'antigravity'
                      ? 'var(--dsw-alias-state-warn-primary, #d97706)'
                      : 'var(--mrk-brand)',
                    flexShrink: 0,
                  },
                }),
                catalogGroups.length > 0
                  ? h('select', {
                      className: 'mrk-model-select',
                      value: selectedModel ? `${selectedModel.provider}::${selectedModel.model}` : '',
                      onChange: (e) => {
                        const val = e.target.value;
                        if (!val) {
                          setSelectedModel(null);
                          return;
                        }
                        const sepIdx = val.indexOf('::');
                        if (sepIdx > 0) {
                          setSelectedModel({ provider: val.slice(0, sepIdx), model: val.slice(sepIdx + 2) });
                        }
                      },
                      title: '选择多角色看板专用模型（不影响 DSH 主对话模型）',
                    },
                      h('option', { value: '' }, modelInfo?.model
                        ? `跟随默认 (${modelInfo.provider ? `${modelInfo.provider} / ` : ''}${modelInfo.model})`
                        : '跟随 DSH 默认模型'),
                      catalogGroups.map((group) =>
                        h('optgroup', {
                          key: group.id,
                          label: group.id === 'antigravity'
                            ? `${group.name || group.id}（Agent 通道，不推荐）`
                            : (group.name || group.id),
                        },
                          (group.models || []).map((m) =>
                            h('option', {
                              key: `${group.id}::${m.id}`,
                              value: `${group.id}::${m.id}`,
                            }, `${group.id} / ${m.name || m.id}`)
                          )
                        )
                      )
                    )
                  : h('span', {
                      style: {
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                      },
                    }, modelInfo?.model
                      ? `${modelInfo.provider ? `${modelInfo.provider} / ` : ''}${modelInfo.model}`
                      : '跟随 DSH 默认模型'),
                (selectedModel?.provider || modelInfo?.provider) === 'antigravity' && h('span', {
                  style: {
                    fontSize: '11px',
                    color: 'var(--dsw-alias-state-warn-label, #b45309)',
                    background: 'color-mix(in srgb, #f59e0b 12%, transparent)',
                    border: '1px solid color-mix(in srgb, #f59e0b 28%, transparent)',
                    borderRadius: '999px',
                    padding: '1px 7px',
                    whiteSpace: 'nowrap',
                  },
                }, 'Agent 通道易拦截，建议选纯对话模型')
              ),
              h('span', {
                style: {
                  fontSize: '11.5px',
                  color: 'var(--mrk-text-3)',
                  flexShrink: 0,
                },
              }, 'Enter 发送 · Shift+Enter 换行')
            ),
            h('div', {
              className: 'mrk-composer',
              style: {
                width: '100%',
                maxWidth: 'var(--dsh-composer-card-max-width, 780px)',
                display: 'flex',
                alignItems: 'flex-end',
                gap: '10px',
                padding: '9px 10px 9px 16px',
                borderRadius: 'var(--dsw-radius-panel, 20px)',
                background: 'var(--dsw-specific-input-major, var(--mrk-surface))',
                boxShadow: 'var(--dsw-elevation-soft, 0 2px 10px rgba(15, 23, 42, 0.05))',
                fontSize: 'var(--dsh-content-font-size, 14px)',
                lineHeight: 'calc(24px + var(--dsh-content-font-delta, 0px))',
              },
            },
              h('textarea', {
                ref: textareaRef,
                className: 'mrk-scroll',
                value: input,
                onChange: (e) => {
                  setInput(e.target.value);
                  e.target.style.height = '24px';
                  e.target.style.height = `${Math.min(e.target.scrollHeight, 140)}px`;
                },
                onKeyDown: (e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    sendQuestion();
                  }
                },
                placeholder: activeRoles.length === 0
                  ? '请先启用至少一个角色'
                  : `向已启用的 ${activeRoles.length} 个角色同时提问…`,
                disabled: isCurrentLoading,
                rows: 1,
                style: {
                  flex: 1,
                  height: '24px',
                  minHeight: '24px',
                  maxHeight: '140px',
                  margin: '5px 0',
                  padding: '0',
                  border: 'none',
                  outline: 'none',
                  background: 'transparent',
                  fontFamily: 'inherit',
                  fontSize: 'inherit',
                  lineHeight: 'inherit',
                  color: isCurrentLoading ? 'var(--mrk-text-3)' : 'var(--mrk-text)',
                  caretColor: 'var(--mrk-brand)',
                  resize: 'none',
                  overflowY: 'auto',
                  cursor: isCurrentLoading ? 'not-allowed' : 'text',
                },
              }),
              h('button', {
                type: 'button',
                className: 'mrk-send-btn',
                onClick: sendQuestion,
                disabled: !canSend,
                'aria-label': '发送',
                style: {
                  display: 'grid',
                  placeItems: 'center',
                  flex: 'none',
                  width: '34px',
                  height: '34px',
                  border: 'none',
                  borderRadius: '999px',
                  background: 'var(--dsw-alias-button-info-fill, var(--mrk-brand))',
                  color: 'var(--dsw-alias-label-on-color, #ffffff)',
                  cursor: canSend ? 'pointer' : 'default',
                  opacity: canSend ? 1 : 0.36,
                },
                }, h(SendIcon))
              )
            )
          )
        ),
        // 放大查看弹窗
        zoomState && (() => {
          const zHistory = roleMessages[zoomState.role.id] || [];
          const zLoading = Boolean(loadingMap[`${activeSessionId}:${zoomState.role.id}`]);
          const zCanRetry = !zLoading && (zHistory.some((m) => m.role === 'user') || (zoomState.role.enabled && Boolean(sessionLastUserMsg)));
          return h(RoleZoomModal, {
            role: zoomState.role,
            roleIndex: zoomState.index,
            history: zHistory,
            isLoading: zLoading,
            canRetry: zCanRetry,
            onRetry: retryRole,
            onClose: () => setZoomState(null),
          });
        })()
      );
    }

    function RoleEditor({ role, onSave, onCancel }) {
      const [draft, setDraft] = React.useState(role);

      React.useEffect(() => {
        const onKey = (e) => { if (e.key === 'Escape') onCancel(); };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
      }, [onCancel]);

      return h('div', {
        className: 'mrk-modal-backdrop',
        onClick: onCancel,
        style: {
          position: 'fixed',
          inset: 'var(--dsh-frame-chrome-top, 0px) 0 0 0',
          zIndex: 1000,
          background: 'var(--dsw-alias-bg-mask-1, rgba(15, 23, 42, 0.45))',
          backdropFilter: 'blur(6px)',
          WebkitBackdropFilter: 'blur(6px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '20px',
        },
      },
        h('div', {
          className: 'mrk-modal-panel',
          onClick: (e) => e.stopPropagation(),
          style: {
            width: '100%',
            maxWidth: '540px',
            maxHeight: '82vh',
            overflow: 'auto',
            background: 'var(--mrk-surface)',
            border: '1px solid var(--mrk-border-strong)',
            borderRadius: '16px',
            boxShadow: 'var(--dsw-elevation-prominent, 0 20px 50px rgba(15, 23, 42, 0.22))',
            padding: '22px',
          },
        },
          h('div', { style: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '18px' } },
            h('h3', { style: { margin: 0, fontSize: '16px', fontWeight: 600, color: 'var(--mrk-text)' } }, role.id ? '编辑角色' : '添加角色'),
            h('button', {
              type: 'button',
              className: 'mrk-icon-btn',
              onClick: onCancel,
              'aria-label': '关闭',
            }, h(DshIcon, { name: 'IconCloseOutlineRegular', size: 16, fallback: '×' }))
          ),
          h('label', { style: { display: 'block', marginBottom: '14px', fontSize: '12.5px', fontWeight: 500, color: 'var(--mrk-text-2)' } },
            '角色名称',
            h('input', {
              className: 'mrk-input',
              value: draft.name,
              placeholder: '例如：资深架构师、安全专家…',
              onChange: (e) => setDraft({ ...draft, name: e.target.value }),
            })
          ),
          h('label', { style: { display: 'block', marginBottom: '18px', fontSize: '12.5px', fontWeight: 500, color: 'var(--mrk-text-2)' } },
            '角色引导词（System Prompt）',
            h('textarea', {
              className: 'mrk-input mrk-scroll',
              value: draft.prompt,
              placeholder: '描述该角色的视角、分析框架与输出要求…',
              onChange: (e) => setDraft({ ...draft, prompt: e.target.value }),
              rows: 7,
              style: { resize: 'vertical' },
            })
          ),
          h('div', { style: { display: 'flex', justifyContent: 'flex-end', gap: '8px' } },
            h('button', { type: 'button', className: 'mrk-secondary-btn', onClick: onCancel }, '取消'),
            h('button', {
              type: 'button',
              className: 'mrk-primary-btn',
              onClick: () => onSave({ ...draft, name: draft.name.trim() || '未命名角色' }),
            }, '保存')
          )
        )
      );
    }

    function RoleSettingsView() {
      React.useEffect(() => { ensureStyles(); }, []);

      const [roles, setRoles] = useRoleStore();
      const [editing, setEditing] = React.useState(null);
      const [dragIndex, setDragIndex] = React.useState(null);

      const sortedRoles = React.useMemo(() => [...roles].sort((a, b) => a.order - b.order), [roles]);

      function addRole() {
        setEditing({ id: '', name: '', prompt: '', enabled: true, order: roles.length });
      }

      function saveRole(draft) {
        if (!draft.id) {
          const nextOrder = roles.length;
          setRoles([...roles, { ...draft, id: generateId(), order: nextOrder }]);
        } else {
          setRoles(roles.map((r) => (r.id === draft.id ? { ...draft } : r)));
        }
        setEditing(null);
      }

      function updateRole(updated) {
        setRoles(roles.map((r) => (r.id === updated.id ? updated : r)));
      }

      function deleteRole(id) {
        setRoles(roles.filter((r) => r.id !== id));
      }

      function handleDragStart(e, index) {
        setDragIndex(index);
        e.dataTransfer.effectAllowed = 'move';
      }

      function handleDragOver(e, index) {
        e.preventDefault();
        if (dragIndex === null || dragIndex === index) return;
        const reordered = [...sortedRoles];
        const [moved] = reordered.splice(dragIndex, 1);
        reordered.splice(index, 0, moved);
        setRoles(reordered.map((r, i) => ({ ...r, order: i })));
        setDragIndex(index);
      }

      function handleDrop(e) {
        e.preventDefault();
        setDragIndex(null);
      }

      return h('div', {
        className: 'mrk-root',
        style: {
          padding: '24px 28px',
          minHeight: '100%',
        },
      },
        h('div', { style: { maxWidth: '820px', margin: '0 auto' } },
          h('div', {
            style: {
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '12px',
              marginBottom: '20px',
            },
          },
            h('div', null,
              h('h2', { style: { fontSize: '18px', fontWeight: 600, margin: 0, color: 'var(--mrk-text)' } }, '角色管理'),
              h('div', { style: { fontSize: '12.5px', color: 'var(--mrk-text-3)', marginTop: '4px' } },
                '拖拽卡片调整看板顺序，点击编辑按钮自定义引导词'
              )
            ),
            h('button', {
              type: 'button',
              className: 'mrk-primary-btn',
              onClick: addRole,
            },
              h(DshIcon, { name: 'IconPlusOutlineRegular', size: 14, fallback: '+' }),
              '添加角色'
            )
          ),
          h('div', {
            style: {
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(290px, 1fr))',
              gap: '14px',
            },
          }, sortedRoles.map((role, index) =>
            h(RoleCard, {
              key: role.id,
              role,
              index,
              onDragStart: handleDragStart,
              onDragOver: handleDragOver,
              onDrop: handleDrop,
              onUpdate: updateRole,
              onDelete: deleteRole,
              onEdit: (id) => setEditing(roles.find((r) => r.id === id) || role),
            })
          )),
          sortedRoles.length === 0 && h('div', {
            className: 'mrk-card',
            style: {
              textAlign: 'center',
              padding: '48px 20px',
              color: 'var(--mrk-text-3)',
              fontSize: '13.5px',
            },
          }, '暂无角色，点击右上角「添加角色」开始配置。')
        ),
        editing && h(RoleEditor, { role: editing, onSave: saveRole, onCancel: () => setEditing(null) })
      );
    }

    function SendIcon() {
      const primitives = getPrimitives();
      if (primitives && primitives.IconSendOutlineRegular) {
        return h(primitives.IconSendOutlineRegular, { size: 16 });
      }
      return h('span', { style: { fontSize: '15px', lineHeight: 1 } }, '↑');
    }

    function PanelIcon({ active }) {
      const primitives = getPrimitives();
      const Icon = primitives && primitives.IconUsersOutlineRegular;
      if (Icon) {
        return h(Icon, {
          size: 18,
          color: active ? 'var(--dsw-alias-brand-primary, #3964FE)' : 'currentColor',
        });
      }
      return h('span', { style: { fontSize: '15px' } }, '👥');
    }

    function PluginSettings({ view }) {
      if (view === 'summary') {
        const roles = loadRoles();
        return h('span', null, `${roles.length} 个角色`);
      }
      return h(RoleSettingsView);
    }

    return {
      inject: ['slots', 'layout'],
      apply(ctx) {
        ctx.inject(['remote'], (scope) => {
          hostRemote = scope.get('remote');
          remoteListeners.forEach((fn) => {
            try { fn(); } catch {}
          });
        });

        ctx.slots.inject('main', () => ctx.slots.register({
          name: 'main',
          key: PANEL_ID,
        }, MultiRoleKanbanPanel));

        ctx.slots.inject('sidebar.panellist', () => ctx.slots.register({
          name: 'sidebar.panellist',
          id: 'multirole-kanban',
          order: 15,
          label: '多角色看板',
        }, PanelIcon));

        ctx.slots.inject('settings.section', () => ctx.slots.register({
          name: 'settings.section',
          id: 'multirole-kanban',
          order: 55,
          label: '多角色看板',
        }, RoleSettingsView));

        ctx.slots.inject('settings.section.icon', () => ctx.slots.register({
          name: 'settings.section.icon',
          id: 'multirole-kanban',
          order: 55,
          label: '多角色看板',
        }, PanelIcon));

        ctx.slots.inject('plugins.row.config', () => ctx.slots.register({
          name: 'plugins.row.config',
          key: '@vector4wang/dsh-multirole-kanban#multirole-kanban',
        }, PluginSettings));
      },
    };
  },
});
