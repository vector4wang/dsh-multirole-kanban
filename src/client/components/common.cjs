const React = require('react');
const h = React.createElement;
const { ANTIGRAVITY_PROVIDER } = require('../constants.cjs');
const { copyText } = require('../export.cjs');
const { getRoleInitial, isModelInCatalog } = require('../helpers.cjs');
const { getMarkdownLabels, t } = require('../i18n.cjs');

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

function DshIcon({ name, size = 15, fallback }) {
  const primitives = getPrimitives();
  const Comp = primitives && primitives[name];
  if (Comp) {
    return h(Comp, { size });
  }
  return h(
    'span',
    { style: { fontSize: `${size}px`, lineHeight: 1, display: 'inline-flex', alignItems: 'center' } },
    fallback || ''
  );
}

function SendIcon() {
  const primitives = getPrimitives();
  if (primitives && primitives.IconSendOutlineRegular) {
    return h(primitives.IconSendOutlineRegular, { size: 16 });
  }
  return h('span', { style: { fontSize: '15px', lineHeight: 1 } }, '↑');
}

function StopIcon({ size = 11 }) {
  return h('span', {
    style: {
      display: 'inline-block',
      width: `${size}px`,
      height: `${size}px`,
      borderRadius: '2px',
      background: 'currentColor',
      flexShrink: 0,
    },
  });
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

function CopyButton({ text, title }) {
  const [copied, setCopied] = React.useState(false);
  function handleCopy(e) {
    e.stopPropagation();
    if (!text) return;
    copyText(text).then((ok) => {
      if (!ok) return;
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    });
  }
  const label = copied ? t('copied') : (title || t('copyReply'));
  return h(
    'button',
    {
      type: 'button',
      className: 'mrk-icon-btn',
      onClick: handleCopy,
      title: label,
      'aria-label': label,
      style: {
        width: '24px',
        height: '24px',
        color: copied ? 'var(--mrk-success)' : undefined,
      },
    },
    h(DshIcon, {
      name: copied ? 'IconCheckOutlineRegular' : 'IconCopyOutlineRegular',
      size: 13,
      fallback: copied ? '✓' : '⧉',
    })
  );
}

function Switch({ checked, onChange, title, accent }) {
  return h(
    'button',
    {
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
    },
    h('span', {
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
    })
  );
}

function RoleBadge({ name, accent, size = 24 }) {
  return h(
    'span',
    {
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
    },
    getRoleInitial(name, t('roleInitialFallback'))
  );
}

function MarkdownRender({ text, streaming }) {
  const primitives = getPrimitives();
  if (primitives && primitives.MarkdownText) {
    const { MarkdownText } = primitives;
    return h(
      'div',
      { className: 'mrk-md' },
      h(MarkdownText, {
        text: text || '',
        labels: getMarkdownLabels(),
        streaming,
        variant: 'compact',
        omitHtml: true,
      })
    );
  }
  return h('div', { className: 'mrk-md', style: { whiteSpace: 'pre-wrap' } }, text);
}

function ThinkingIndicator({ accent, label }) {
  return h(
    'div',
    {
      style: {
        display: 'inline-flex',
        alignItems: 'center',
        gap: '8px',
        color: 'var(--mrk-text-3)',
        fontSize: '12.5px',
      },
    },
    h(
      'span',
      { className: 'mrk-dots' },
      h('span', { style: { background: accent } }),
      h('span', { style: { background: accent } }),
      h('span', { style: { background: accent } })
    ),
    h('span', null, label || t('thinking'))
  );
}

function ToastBar({ toast, onDismiss }) {
  if (!toast) return null;
  return h(
    'div',
    { className: 'mrk-toast', role: 'status', 'aria-live': 'polite' },
    h('span', null, toast.message),
    toast.actionLabel && toast.onAction && h(
      'button',
      { type: 'button', onClick: toast.onAction },
      toast.actionLabel
    ),
    h(
      'button',
      {
        type: 'button',
        onClick: onDismiss,
        'aria-label': t('close'),
        style: { padding: '2px 6px' },
      },
      '×'
    )
  );
}

function renderCatalogOptGroups(catalogGroups) {
  return (catalogGroups || []).map((group) =>
    h(
      'optgroup',
      {
        key: group.id,
        label:
          group.id === ANTIGRAVITY_PROVIDER
            ? `${group.name || group.id}${t('agentChannelSuffix')}`
            : (group.name || group.id),
      },
      (group.models || []).map((m) =>
        h(
          'option',
          {
            key: `${group.id}::${m.id}`,
            value: `${group.id}::${m.id}`,
          },
          `${group.id} / ${m.name || m.id}`
        )
      )
    )
  );
}

function RoleModelSelect({ role, catalogGroups, onChange, compact = false, defaultLabel, style }) {
  const hasOverride = Boolean(role?.provider && role?.model);
  const value = hasOverride ? `${role.provider}::${role.model}` : '';
  const available = !hasOverride || isModelInCatalog(catalogGroups, role.provider, role.model);
  const hasCatalog = Array.isArray(catalogGroups) && catalogGroups.length > 0;
  const isAgent = role?.provider === ANTIGRAVITY_PROVIDER;

  return h(
    'select',
    {
      className: compact ? 'mrk-role-model-select' : 'mrk-input',
      value,
      disabled: !hasCatalog && !hasOverride,
      draggable: false,
      'data-override': hasOverride ? 'true' : 'false',
      'data-invalid': available ? 'false' : 'true',
      'data-agent': isAgent ? 'true' : 'false',
      title: !hasCatalog
        ? t('roleModelCatalogEmpty')
        : available
          ? t('roleModelPickerTitle', { name: role?.name || t('unnamedRole') })
          : `${role.provider} / ${role.model} (${t('roleModelUnavailable')})`,
      style,
      onClick: (e) => e.stopPropagation(),
      onMouseDown: (e) => e.stopPropagation(),
      onPointerDown: (e) => e.stopPropagation(),
      onDragStart: (e) => {
        e.preventDefault();
        e.stopPropagation();
      },
      onChange: (e) => {
        e.stopPropagation();
        const val = e.target.value;
        if (!val) {
          onChange(null);
          return;
        }
        const sepIdx = val.indexOf('::');
        if (sepIdx > 0) {
          const provider = val.slice(0, sepIdx);
          const model = val.slice(sepIdx + 2);
          if (isModelInCatalog(catalogGroups, provider, model)) {
            onChange({ provider, model });
          }
        }
      },
    },
    h('option', { value: '' }, defaultLabel || (compact ? t('roleModelInheritShort') : t('followBoardModel'))),
    hasOverride && !available && h(
      'option',
      { value },
      `${role.provider} / ${role.model} (${t('roleModelUnavailable')})`
    ),
    hasOverride && !hasCatalog && h(
      'option',
      { value },
      `${role.provider} / ${role.model}`
    ),
    renderCatalogOptGroups(catalogGroups)
  );
}

module.exports = {
  getPrimitives,
  DshIcon,
  SendIcon,
  StopIcon,
  PanelIcon,
  CopyButton,
  Switch,
  RoleBadge,
  MarkdownRender,
  ThinkingIndicator,
  ToastBar,
  isModelInCatalog,
  renderCatalogOptGroups,
  RoleModelSelect,
};
