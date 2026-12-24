const { STYLE_VERSION } = require('./constants.cjs');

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
      --mrk-success: var(--dsw-alias-state-success-primary, #10b981);
      --mrk-warn: var(--dsw-alias-state-warn-primary, #d97706);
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
    .mrk-scroll::-webkit-scrollbar { width: 6px; height: 6px; }
    .mrk-scroll::-webkit-scrollbar-track { background: transparent; }
    .mrk-scroll::-webkit-scrollbar-thumb { background: var(--mrk-scrollbar); border-radius: 999px; }
    .mrk-scroll::-webkit-scrollbar-thumb:hover { background: var(--mrk-scrollbar-hover); }
    .mrk-scroll::-webkit-scrollbar-corner { background: transparent; }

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
    .mrk-card[data-dragging="true"] {
      opacity: 0.45 !important;
      border-style: dashed;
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
    .mrk-icon-btn:hover { background: var(--mrk-hover); color: var(--mrk-text); }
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
    .mrk-new-chat-btn:hover { background: var(--mrk-hover); border-color: var(--mrk-border-strong); }
    .mrk-new-chat-btn:active { transform: scale(0.985); }

    .mrk-session-item {
      position: relative;
      display: flex;
      align-items: center;
      gap: 6px;
      padding: 8px 10px;
      border-radius: var(--dsw-radius-md, 9px);
      cursor: pointer;
      border: 1px solid transparent;
      transition: background-color 140ms ease, border-color 140ms ease;
    }
    .mrk-session-item:hover { background: var(--mrk-hover); }
    .mrk-session-item[data-active="true"] {
      background: var(--mrk-active);
      border-color: color-mix(in srgb, var(--mrk-brand) 24%, transparent);
      color: var(--mrk-brand);
    }
    .mrk-session-item .mrk-session-del { opacity: 0; }
    .mrk-session-item:hover .mrk-session-del,
    .mrk-session-item[data-active="true"] .mrk-session-del { opacity: 0.85; }
    .mrk-session-item .mrk-session-del:hover { opacity: 1; color: var(--mrk-text); }
    .mrk-session-item .mrk-session-del.mrk-icon-btn-danger:hover { color: var(--mrk-error); }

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
    .mrk-seg-btn:hover { color: var(--mrk-text); }
    .mrk-seg-btn[data-active="true"] {
      background: var(--mrk-surface);
      color: var(--mrk-text);
      box-shadow: 0 1px 2px rgba(15, 23, 42, 0.08);
    }

    .mrk-msg-row { position: relative; }
    .mrk-msg-actions { opacity: 0; transition: opacity 140ms ease; }
    .mrk-msg-row:hover .mrk-msg-actions { opacity: 1; }

    .mrk-md { max-width: 100%; overflow-x: auto; word-break: break-word; }
    .mrk-md pre { max-width: 100%; overflow-x: auto; }
    .mrk-md table { display: block; max-width: 100%; overflow-x: auto; border-collapse: collapse; }
    .mrk-md p:first-child { margin-top: 0; }
    .mrk-md p:last-child { margin-bottom: 0; }

    .mrk-reasoning {
      margin-bottom: 8px;
      border: 1px solid var(--mrk-border-strong);
      border-radius: 8px;
      background: var(--mrk-surface-2);
      overflow: hidden;
    }
    .mrk-reasoning-toggle {
      width: 100%;
      display: flex;
      align-items: center;
      gap: 6px;
      padding: 5px 9px;
      border: none;
      background: transparent;
      color: color-mix(in srgb, var(--mrk-text) 82%, transparent);
      font-size: 11.5px;
      font-weight: 550;
      cursor: pointer;
      text-align: left;
    }
    .mrk-reasoning-toggle:hover { background: var(--mrk-hover); color: var(--mrk-text); }
    .mrk-reasoning-body {
      padding: 7px 10px 9px;
      border-top: 1px solid var(--mrk-border);
      font-size: 12px;
      line-height: 1.58;
      color: color-mix(in srgb, var(--mrk-text) 78%, transparent);
      white-space: pre-wrap;
      word-break: break-word;
      max-height: 200px;
      overflow-y: auto;
    }

    .mrk-msg-meta {
      margin-top: 7px;
      padding-top: 6px;
      border-top: 1px dashed var(--mrk-border-strong);
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      gap: 8px;
      font-size: 11px;
      color: var(--mrk-text-2);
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
    .mrk-model-select:hover { border-color: var(--mrk-border-strong); color: var(--mrk-text); }
    .mrk-model-select:focus { border-color: var(--mrk-brand); }

    .mrk-role-model-select {
      max-width: 100%;
      height: 22px;
      padding: 0 6px;
      border-radius: 6px;
      border: 1px solid var(--mrk-border);
      background: var(--mrk-surface-2);
      color: var(--mrk-text-3);
      font-size: 11px;
      font-family: inherit;
      cursor: pointer;
      outline: none;
      text-overflow: ellipsis;
      transition: border-color 140ms ease, color 140ms ease, background-color 140ms ease;
    }
    .mrk-role-model-select:hover {
      border-color: var(--mrk-border-strong);
      color: var(--mrk-text);
      background: var(--mrk-surface);
    }
    .mrk-role-model-select[data-override="true"] {
      color: var(--mrk-brand);
      border-color: color-mix(in srgb, var(--mrk-brand) 30%, transparent);
      background: color-mix(in srgb, var(--mrk-brand) 6%, var(--mrk-surface));
      font-weight: 500;
    }
    .mrk-role-model-select[data-agent="true"] {
      color: var(--dsw-alias-state-warn-label, #b45309);
      border-color: color-mix(in srgb, var(--mrk-warn) 36%, transparent);
      background: color-mix(in srgb, var(--mrk-warn) 8%, var(--mrk-surface));
    }
    .mrk-role-model-select[data-invalid="true"] {
      color: var(--mrk-error);
      border-color: color-mix(in srgb, var(--mrk-error) 38%, transparent);
      background: color-mix(in srgb, var(--mrk-error) 8%, var(--mrk-surface));
    }
    .mrk-role-model-select:focus { border-color: var(--mrk-brand); }

    .mrk-send-btn { transition: transform 120ms ease, opacity 140ms ease, filter 140ms ease; }
    .mrk-send-btn:not(:disabled):hover { filter: brightness(1.06); transform: translateY(-0.5px); }
    .mrk-send-btn:not(:disabled):active { transform: scale(0.95); }

    .mrk-stop-btn {
      display: inline-flex;
      align-items: center;
      gap: 5px;
      height: 28px;
      padding: 0 10px;
      border-radius: 999px;
      border: 1px solid color-mix(in srgb, var(--mrk-error) 35%, transparent);
      background: color-mix(in srgb, var(--mrk-error) 10%, var(--mrk-surface));
      color: var(--mrk-error);
      font-size: 12px;
      font-weight: 500;
      cursor: pointer;
      flex-shrink: 0;
      transition: background-color 140ms ease, transform 120ms ease;
    }
    .mrk-stop-btn:hover { background: color-mix(in srgb, var(--mrk-error) 16%, var(--mrk-surface)); }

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
    .mrk-primary-btn:hover { filter: brightness(1.06); }
    .mrk-primary-btn:active { transform: scale(0.98); }
    .mrk-primary-btn:disabled { opacity: 0.45; cursor: not-allowed; }

    .mrk-secondary-btn {
      padding: 6px 12px;
      font-size: 12.5px;
      font-weight: 500;
      border-radius: var(--dsw-radius-sm, 8px);
      border: 1px solid var(--mrk-border-strong);
      background: var(--mrk-surface);
      color: var(--mrk-text);
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      gap: 5px;
      transition: background-color 140ms ease, border-color 140ms ease;
    }
    .mrk-secondary-btn:hover { background: var(--mrk-hover); }
    .mrk-secondary-btn:disabled { opacity: 0.45; cursor: not-allowed; }

    .mrk-danger-btn {
      padding: 6px 12px;
      font-size: 12.5px;
      font-weight: 500;
      border-radius: var(--dsw-radius-sm, 8px);
      border: 1px solid color-mix(in srgb, var(--mrk-error) 35%, transparent);
      background: color-mix(in srgb, var(--mrk-error) 10%, var(--mrk-surface));
      color: var(--mrk-error);
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      gap: 5px;
    }
    .mrk-danger-btn:hover { background: color-mix(in srgb, var(--mrk-error) 16%, var(--mrk-surface)); }

    .mrk-header-btn {
      height: 28px;
      padding: 0 10px;
      border-radius: 7px;
      border: 1px solid var(--mrk-border);
      background: var(--mrk-surface-2);
      color: var(--mrk-text-2);
      font-size: 12px;
      font-weight: 500;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      gap: 5px;
      flex-shrink: 0;
      transition: background-color 140ms ease, border-color 140ms ease, color 140ms ease;
    }
    .mrk-header-btn:hover:not(:disabled) {
      border-color: var(--mrk-border-strong);
      background: var(--mrk-hover);
      color: var(--mrk-text);
    }
    .mrk-header-btn:disabled { opacity: 0.45; cursor: not-allowed; }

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

    .mrk-pill {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      padding: 1px 7px;
      border-radius: 999px;
      font-size: 10.5px;
      font-weight: 500;
      color: var(--mrk-text-2);
      background: var(--mrk-surface-2);
      border: 1px solid var(--mrk-border);
      white-space: nowrap;
      flex-shrink: 0;
    }

    .mrk-jump-bottom {
      position: absolute;
      right: 12px;
      bottom: 10px;
      z-index: 4;
      height: 26px;
      padding: 0 10px;
      border-radius: 999px;
      border: 1px solid var(--mrk-border-strong);
      background: var(--mrk-surface);
      color: var(--mrk-text-2);
      font-size: 11.5px;
      font-weight: 500;
      cursor: pointer;
      box-shadow: 0 4px 12px rgba(15, 23, 42, 0.12);
      display: inline-flex;
      align-items: center;
      gap: 4px;
    }
    .mrk-jump-bottom:hover { color: var(--mrk-text); background: var(--mrk-surface-2); }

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

    .mrk-dots { display: inline-flex; align-items: center; gap: 4px; height: 18px; }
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

    .mrk-modal-backdrop { animation: mrkFadeIn 150ms ease-out; }
    .mrk-modal-panel { animation: mrkModalPop 180ms cubic-bezier(0.16, 1, 0.3, 1); }
    @keyframes mrkFadeIn { from { opacity: 0; } to { opacity: 1; } }
    @keyframes mrkModalPop {
      from { opacity: 0; transform: translateY(8px) scale(0.985); }
      to { opacity: 1; transform: translateY(0) scale(1); }
    }

    .mrk-header {
      flex-shrink: 0;
      height: 52px;
      padding: 0 18px;
      padding-inline-start: max(18px, var(--dsh-frame-leading-clearance, 0px));
      border-bottom: 1px solid var(--mrk-border);
      background: var(--mrk-surface);
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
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
    }
    .mrk-disabled-chip-action:hover { background: var(--mrk-hover); color: var(--mrk-text); }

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
    }
    .mrk-text-btn:hover { background: var(--mrk-active); }

    .mrk-summary-card {
      margin: 12px 20px 0;
      border: 1px solid color-mix(in srgb, var(--mrk-brand) 28%, var(--mrk-border));
      border-radius: var(--dsw-radius-lg, 14px);
      background: color-mix(in srgb, var(--mrk-brand) 3%, var(--mrk-surface));
      overflow: hidden;
      flex-shrink: 0;
    }

    .mrk-banner-warn {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      padding: 6px 16px;
      background: color-mix(in srgb, var(--mrk-warn) 12%, var(--mrk-surface));
      border-bottom: 1px solid color-mix(in srgb, var(--mrk-warn) 28%, transparent);
      color: var(--dsw-alias-state-warn-label, #b45309);
      font-size: 12px;
      flex-shrink: 0;
    }

    .mrk-toast {
      position: fixed;
      left: 50%;
      bottom: 84px;
      transform: translateX(-50%);
      z-index: 1200;
      display: inline-flex;
      align-items: center;
      gap: 10px;
      padding: 8px 14px;
      border-radius: 999px;
      background: var(--mrk-text);
      color: var(--mrk-surface);
      font-size: 12.5px;
      font-weight: 500;
      box-shadow: 0 10px 30px rgba(15, 23, 42, 0.24);
      animation: mrkModalPop 160ms ease-out;
    }
    .mrk-toast button {
      border: none;
      background: color-mix(in srgb, var(--mrk-surface) 18%, transparent);
      color: var(--mrk-surface);
      border-radius: 999px;
      padding: 2px 10px;
      font-size: 12px;
      font-weight: 600;
      cursor: pointer;
    }
    .mrk-toast button:hover {
      background: color-mix(in srgb, var(--mrk-surface) 30%, transparent);
    }

    .mrk-preset-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(250px, 1fr));
      gap: 12px;
    }
    .mrk-preset-card {
      padding: 14px;
      border-radius: 14px;
      border: 1px solid var(--mrk-border-strong);
      background: var(--mrk-surface-2);
      display: flex;
      flex-direction: column;
      gap: 10px;
      transition: border-color 150ms ease, box-shadow 150ms ease, transform 140ms ease;
    }
    .mrk-preset-card:hover {
      border-color: color-mix(in srgb, var(--mrk-brand) 42%, transparent);
      box-shadow: 0 6px 20px rgba(15, 23, 42, 0.06);
      transform: translateY(-1px);
    }

    /* ===== Settings Page Polish ===== */
    .mrk-settings-page {
      padding: 28px 32px 44px;
      min-height: 100%;
      background:
        radial-gradient(ellipse 60% 26% at 50% 0%, color-mix(in srgb, var(--mrk-brand) 5%, transparent), transparent 70%),
        var(--mrk-bg);
    }
    .mrk-settings-inner {
      max-width: 960px;
      margin: 0 auto;
      display: flex;
      flex-direction: column;
      gap: 16px;
      container-type: inline-size;
    }
    .mrk-stats-row {
      display: grid;
      grid-template-columns: minmax(92px, 0.9fr) minmax(92px, 0.9fr) minmax(146px, 1.35fr) minmax(126px, 1.05fr);
      gap: 10px;
      align-items: stretch;
    }
    @container (max-width: 540px) {
      .mrk-stats-row { grid-template-columns: 1fr 1fr; }
    }
    @media (max-width: 720px) {
      .mrk-stats-row { grid-template-columns: 1fr 1fr; }
    }
    .mrk-stat-card {
      padding: 11px 14px;
      border-radius: 12px;
      border: 1px solid var(--mrk-border-strong);
      background: var(--mrk-surface);
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      gap: 5px;
      min-width: 0;
      box-shadow: 0 1px 2px rgba(15, 23, 42, 0.03);
    }
    .mrk-stat-label {
      font-size: 11px;
      font-weight: 550;
      color: var(--mrk-text-2);
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .mrk-stat-value {
      font-size: 18px;
      font-weight: 700;
      color: var(--mrk-text);
      display: inline-flex;
      align-items: center;
      gap: 6px;
      min-height: 26px;
      min-width: 0;
      white-space: nowrap;
      font-variant-numeric: tabular-nums;
      line-height: 1.3;
    }
    .mrk-settings-toolbar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 10px;
      padding: 10px 12px;
      border-radius: 12px;
      border: 1px solid var(--mrk-border);
      background: var(--mrk-surface);
    }
    .mrk-search-input {
      flex: 1 1 220px;
      max-width: 300px;
      height: 32px;
      padding: 0 12px;
      border-radius: 8px;
      border: 1px solid var(--mrk-border-strong);
      background: var(--mrk-surface-2);
      color: var(--mrk-text);
      font-size: 12.5px;
      outline: none;
      transition: border-color 140ms ease, box-shadow 140ms ease, background-color 140ms ease;
    }
    .mrk-search-input:focus {
      background: var(--mrk-surface);
      border-color: var(--mrk-brand);
      box-shadow: 0 0 0 3px color-mix(in srgb, var(--mrk-brand) 14%, transparent);
    }
    .mrk-role-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(292px, 1fr));
      gap: 14px;
    }
    .mrk-role-model-row {
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 6px 8px;
      border-radius: 9px;
      background: var(--mrk-surface-2);
      border: 1px solid var(--mrk-border);
    }
    .mrk-role-model-label {
      font-size: 11px;
      font-weight: 600;
      color: var(--mrk-text-2);
      flex-shrink: 0;
    }
    .mrk-role-prompt-well {
      padding: 9px 11px;
      border-radius: 10px;
      border: 1px solid var(--mrk-border);
      background: color-mix(in srgb, var(--mrk-surface-2) 72%, var(--mrk-bg));
      font-size: 12.2px;
      line-height: 1.58;
      color: color-mix(in srgb, var(--mrk-text) 82%, transparent);
      white-space: pre-wrap;
      word-break: break-word;
      display: -webkit-box;
      -webkit-line-clamp: 4;
      -webkit-box-orient: vertical;
      overflow: hidden;
      cursor: pointer;
      min-height: 76px;
      transition: border-color 140ms ease, background-color 140ms ease;
    }
    .mrk-role-prompt-well:hover {
      border-color: var(--mrk-border-strong);
      background: var(--mrk-surface-2);
    }
    .mrk-role-card-foot {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      padding-top: 2px;
      font-size: 11px;
      color: var(--mrk-text-2);
    }
    .mrk-header-divider {
      width: 1px;
      height: 18px;
      background: var(--mrk-border-strong);
      flex-shrink: 0;
      margin: 0 2px;
    }
    .mrk-status-dot {
      width: 7px;
      height: 7px;
      border-radius: 50%;
      display: inline-block;
      flex-shrink: 0;
    }

    /* ===== Group Chat Mode ===== */
    .mrk-new-mode-row {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 6px;
    }
    .mrk-new-mode-btn {
      height: 34px;
      padding: 0 8px;
      border-radius: var(--dsw-radius-md, 9px);
      border: 1px solid var(--mrk-border);
      background: var(--mrk-surface-2);
      color: var(--mrk-text-2);
      font-size: 12px;
      font-weight: 550;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 5px;
      white-space: nowrap;
      transition: background-color 140ms ease, border-color 140ms ease, color 140ms ease, transform 120ms ease;
    }
    .mrk-new-mode-btn:hover {
      background: var(--mrk-hover);
      border-color: var(--mrk-border-strong);
      color: var(--mrk-text);
    }
    .mrk-new-mode-btn[data-preferred="true"] {
      border-color: color-mix(in srgb, var(--mrk-brand) 36%, transparent);
      background: color-mix(in srgb, var(--mrk-brand) 8%, var(--mrk-surface));
      color: var(--mrk-brand);
    }
    .mrk-new-mode-btn:active { transform: scale(0.975); }

    .mrk-mode-tag {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 18px;
      height: 18px;
      border-radius: 5px;
      font-size: 10px;
      flex-shrink: 0;
      background: var(--mrk-surface-2);
      color: var(--mrk-text-3);
      border: 1px solid var(--mrk-border);
    }
    .mrk-mode-tag[data-mode="group"] {
      color: var(--mrk-brand);
      background: color-mix(in srgb, var(--mrk-brand) 10%, transparent);
      border-color: color-mix(in srgb, var(--mrk-brand) 22%, transparent);
    }

    .mrk-gc-shell {
      flex: 1;
      min-height: 0;
      display: flex;
      flex-direction: row;
      overflow: hidden;
      background:
        radial-gradient(ellipse 68% 36% at 50% 0%, color-mix(in srgb, var(--mrk-brand) 5%, transparent), transparent 72%),
        var(--mrk-bg);
    }
    .mrk-gc-main {
      flex: 1;
      min-width: 0;
      display: flex;
      flex-direction: column;
      overflow: hidden;
      position: relative;
    }
    .mrk-gc-timeline {
      flex: 1;
      min-height: 0;
      overflow-y: auto;
      padding: 20px 24px 16px;
    }
    .mrk-gc-lane {
      width: 100%;
      max-width: 820px;
      margin: 0 auto;
      display: flex;
      flex-direction: column;
      gap: 16px;
    }

    @keyframes mrkMsgIn {
      from { opacity: 0; transform: translateY(8px); }
      to { opacity: 1; transform: translateY(0); }
    }
    .mrk-gc-msg {
      animation: mrkMsgIn 220ms cubic-bezier(0.22, 1, 0.36, 1);
    }

    .mrk-gc-user-wrap {
      display: flex;
      flex-direction: column;
      align-items: flex-end;
      gap: 6px;
    }
    .mrk-gc-user-bubble {
      max-width: 78%;
      padding: 10px 15px;
      border-radius: 18px 18px 4px 18px;
      background: linear-gradient(
        135deg,
        var(--mrk-brand) 0%,
        color-mix(in srgb, var(--mrk-brand) 84%, #1d4ed8) 100%
      );
      border: 1px solid color-mix(in srgb, var(--mrk-brand) 78%, #1e3a8a);
      color: #ffffff;
      font-size: 13.8px;
      font-weight: 450;
      line-height: 1.6;
      white-space: pre-wrap;
      word-break: break-word;
      box-shadow: 0 2px 6px color-mix(in srgb, var(--mrk-brand) 22%, transparent), 0 8px 20px color-mix(in srgb, var(--mrk-brand) 16%, transparent);
    }
    .mrk-gc-user-bubble .mrk-mention-chip {
      color: #ffffff !important;
      background: rgba(255, 255, 255, 0.22) !important;
      border: 1px solid rgba(255, 255, 255, 0.38) !important;
    }
    .mrk-mention-chip {
      display: inline-flex;
      align-items: center;
      padding: 0 7px;
      margin: 0 1px;
      border-radius: 999px;
      font-size: 12.5px;
      font-weight: 650;
      line-height: 1.48;
      vertical-align: baseline;
    }

    .mrk-gc-ai-row {
      display: flex;
      align-items: flex-start;
      gap: 11px;
      position: relative;
    }
    .mrk-gc-avatar-wrap {
      position: relative;
      flex-shrink: 0;
      margin-top: 2px;
      border-radius: 10px;
      padding: 2px;
      transition: box-shadow 220ms ease;
    }
    .mrk-gc-avatar-wrap[data-speaking="true"] {
      box-shadow: 0 0 0 2px color-mix(in srgb, var(--gc-accent, var(--mrk-brand)) 62%, transparent),
                  0 0 14px color-mix(in srgb, var(--gc-accent, var(--mrk-brand)) 30%, transparent);
    }
    .mrk-gc-ai-body {
      flex: 1;
      min-width: 0;
      display: flex;
      flex-direction: column;
      gap: 5px;
    }
    .mrk-gc-ai-head {
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      gap: 7px;
      padding: 0 2px;
    }
    .mrk-gc-ai-name {
      font-size: 13px;
      font-weight: 650;
      color: var(--mrk-text);
    }
    .mrk-gc-ai-time {
      font-size: 11.5px;
      color: var(--mrk-text-2);
    }
    .mrk-gc-ai-card {
      position: relative;
      padding: 13px 16px;
      border-radius: 4px 16px 16px 16px;
      background: var(--mrk-surface);
      border: 1px solid color-mix(in srgb, var(--mrk-border-strong) 82%, transparent);
      border-left: 3px solid color-mix(in srgb, var(--gc-accent, var(--mrk-brand)) 62%, transparent);
      color: var(--mrk-text);
      box-shadow: 0 1px 3px rgba(15, 23, 42, 0.05), 0 6px 20px rgba(15, 23, 42, 0.045);
      font-size: 13.8px;
      line-height: 1.68;
      transition: border-color 180ms ease, box-shadow 180ms ease;
    }
    .mrk-gc-ai-card .mrk-md,
    .mrk-gc-ai-card .mrk-md > div {
      color: var(--mrk-text);
    }
    .mrk-gc-ai-card .mrk-md strong {
      font-weight: 650;
      color: var(--mrk-text);
    }
    .mrk-gc-ai-card:hover {
      border-color: var(--mrk-border-strong);
      border-left-color: var(--gc-accent, var(--mrk-brand));
      box-shadow: 0 2px 6px rgba(15, 23, 42, 0.07), 0 10px 26px rgba(15, 23, 42, 0.06);
    }
    .mrk-gc-ai-card[data-streaming="true"] {
      border-color: color-mix(in srgb, var(--gc-accent, var(--mrk-brand)) 48%, var(--mrk-border-strong));
      border-left-color: var(--gc-accent, var(--mrk-brand));
      box-shadow: 0 2px 14px color-mix(in srgb, var(--gc-accent, var(--mrk-brand)) 12%, transparent);
    }
    .mrk-gc-ai-card[data-error="true"] {
      background: color-mix(in srgb, var(--mrk-error) 7%, var(--mrk-surface));
      border-color: color-mix(in srgb, var(--mrk-error) 28%, transparent);
      color: var(--mrk-error);
    }
    .mrk-gc-ai-actions {
      position: absolute;
      top: 8px;
      right: 8px;
      display: inline-flex;
      align-items: center;
      gap: 2px;
      padding: 2px;
      border-radius: 8px;
      background: color-mix(in srgb, var(--mrk-surface) 92%, transparent);
      backdrop-filter: blur(8px);
      border: 1px solid var(--mrk-border);
      box-shadow: 0 4px 12px rgba(15, 23, 42, 0.08);
      opacity: 0;
      transform: translateY(-2px);
      transition: opacity 150ms ease, transform 150ms ease;
    }
    .mrk-gc-ai-card:hover .mrk-gc-ai-actions,
    .mrk-gc-ai-card[data-streaming="true"] .mrk-gc-ai-actions {
      opacity: 1;
      transform: translateY(0);
    }

    .mrk-gc-invite-row {
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      gap: 6px;
      max-width: 82%;
      font-size: 11.5px;
      color: var(--mrk-text-2);
    }
    .mrk-gc-invite-chip {
      display: inline-flex;
      align-items: center;
      gap: 5px;
      height: 24px;
      padding: 0 9px 0 5px;
      border-radius: 999px;
      border: 1px solid var(--mrk-border-strong);
      background: var(--mrk-surface);
      color: var(--mrk-text);
      font-size: 11.5px;
      font-weight: 500;
      cursor: pointer;
      transition: border-color 140ms ease, background-color 140ms ease, transform 120ms ease, color 140ms ease;
    }
    .mrk-gc-invite-chip:hover {
      border-color: color-mix(in srgb, var(--mrk-brand) 38%, transparent);
      background: var(--mrk-active);
      color: var(--mrk-text);
      transform: translateY(-1px);
    }

    .mrk-gc-empty {
      margin: 4vh auto 0;
      max-width: 560px;
      padding: 32px 28px;
      border-radius: 20px;
      border: 1px solid var(--mrk-border);
      background: color-mix(in srgb, var(--mrk-surface) 88%, transparent);
      backdrop-filter: blur(8px);
      text-align: center;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 12px;
      box-shadow: 0 8px 32px rgba(15, 23, 42, 0.045);
      animation: mrkModalPop 240ms cubic-bezier(0.16, 1, 0.3, 1);
    }
    .mrk-gc-avatar-stack {
      display: flex;
      align-items: center;
      justify-content: center;
    }
    .mrk-gc-avatar-stack > * {
      margin-left: -8px;
      border-radius: 10px;
      box-shadow: 0 0 0 2px var(--mrk-surface);
      transition: transform 160ms ease;
    }
    .mrk-gc-avatar-stack > *:first-child { margin-left: 0; }
    .mrk-gc-avatar-stack > *:hover { transform: translateY(-3px) scale(1.06); z-index: 2; }

    .mrk-gc-queue-bar {
      width: 100%;
      max-width: 820px;
      margin: 0 auto 8px;
      padding: 7px 12px;
      border-radius: 12px;
      border: 1px solid color-mix(in srgb, var(--mrk-brand) 26%, var(--mrk-border));
      background: color-mix(in srgb, var(--mrk-brand) 6%, var(--mrk-surface));
      display: flex;
      align-items: center;
      gap: 10px;
      font-size: 12px;
      color: var(--mrk-text-2);
      animation: mrkMsgIn 180ms ease-out;
    }

    .mrk-gc-composer-area {
      flex-shrink: 0;
      padding: 8px var(--dsh-composer-side-clearance, 24px) 16px;
      background: linear-gradient(to top, var(--mrk-bg) 82%, transparent);
      position: relative;
    }
    .mrk-gc-composer-wrap {
      width: 100%;
      max-width: 820px;
      margin: 0 auto;
      position: relative;
    }
    .mrk-mention-popover {
      position: absolute;
      left: 0;
      right: 0;
      bottom: calc(100% + 8px);
      max-height: 260px;
      overflow-y: auto;
      padding: 6px;
      border-radius: 14px;
      border: 1px solid var(--mrk-border-strong);
      background: color-mix(in srgb, var(--mrk-surface) 95%, transparent);
      backdrop-filter: blur(14px);
      -webkit-backdrop-filter: blur(14px);
      box-shadow: 0 12px 36px rgba(15, 23, 42, 0.16);
      z-index: 30;
      display: flex;
      flex-direction: column;
      gap: 2px;
      animation: mrkModalPop 140ms cubic-bezier(0.16, 1, 0.3, 1);
    }
    .mrk-mention-option {
      display: flex;
      align-items: center;
      gap: 9px;
      padding: 7px 10px;
      border-radius: 9px;
      border: none;
      background: transparent;
      color: var(--mrk-text);
      font-size: 13px;
      text-align: left;
      cursor: pointer;
      width: 100%;
      transition: background-color 120ms ease;
    }
    .mrk-mention-option:hover,
    .mrk-mention-option[data-active="true"] {
      background: var(--mrk-active);
    }

    .mrk-gc-members {
      width: 272px;
      flex-shrink: 0;
      border-left: 1px solid var(--mrk-border);
      background: color-mix(in srgb, var(--mrk-surface) 92%, var(--mrk-bg));
      display: flex;
      flex-direction: column;
      overflow: hidden;
    }
    .mrk-gc-members-head {
      padding: 12px 14px;
      border-bottom: 1px solid var(--mrk-border);
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      flex-shrink: 0;
    }
    .mrk-gc-member-card {
      display: flex;
      align-items: center;
      gap: 9px;
      padding: 8px 10px;
      border-radius: 12px;
      border: 1px solid transparent;
      background: transparent;
      transition: background-color 150ms ease, border-color 150ms ease, box-shadow 180ms ease;
    }
    .mrk-gc-member-card:hover {
      background: var(--mrk-hover);
      border-color: var(--mrk-border);
    }
    .mrk-gc-member-card[data-speaking="true"] {
      background: color-mix(in srgb, var(--gc-accent, var(--mrk-brand)) 8%, var(--mrk-surface));
      border-color: color-mix(in srgb, var(--gc-accent, var(--mrk-brand)) 34%, transparent);
      box-shadow: 0 2px 10px color-mix(in srgb, var(--gc-accent, var(--mrk-brand)) 12%, transparent);
    }
    .mrk-gc-member-actions {
      display: flex;
      align-items: center;
      gap: 4px;
      flex-shrink: 0;
    }
    .mrk-mini-pill-btn {
      height: 22px;
      padding: 0 7px;
      border-radius: 999px;
      border: 1px solid var(--mrk-border);
      background: var(--mrk-surface);
      color: var(--mrk-text-2);
      font-size: 11px;
      font-weight: 550;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      transition: background-color 130ms ease, border-color 130ms ease, color 130ms ease, transform 110ms ease;
    }
    .mrk-mini-pill-btn:hover {
      border-color: color-mix(in srgb, var(--mrk-brand) 42%, transparent);
      background: var(--mrk-active);
      color: var(--mrk-brand);
    }
    .mrk-mini-pill-btn:active { transform: scale(0.94); }

    .mrk-gc-jump {
      position: absolute;
      left: 50%;
      bottom: 14px;
      transform: translateX(-50%);
      z-index: 6;
      height: 30px;
      padding: 0 13px;
      border-radius: 999px;
      border: 1px solid var(--mrk-border-strong);
      background: color-mix(in srgb, var(--mrk-surface) 94%, transparent);
      backdrop-filter: blur(8px);
      color: var(--mrk-text);
      font-size: 12px;
      font-weight: 550;
      cursor: pointer;
      box-shadow: 0 6px 20px rgba(15, 23, 42, 0.14);
      display: inline-flex;
      align-items: center;
      gap: 5px;
      animation: mrkMsgIn 160ms ease-out;
    }
    .mrk-gc-jump:hover { background: var(--mrk-surface); }
  `;
  if (!existing) document.head.appendChild(style);
}

module.exports = { ensureStyles };
