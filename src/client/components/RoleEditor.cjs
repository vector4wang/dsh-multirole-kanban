const React = require('react');
const h = React.createElement;
const { getRoleAccent } = require('../helpers.cjs');
const { t } = require('../i18n.cjs');
const { getDefaultPromptForRole } = require('../presets.cjs');
const { DshIcon, RoleBadge, RoleModelSelect } = require('./common.cjs');

function RoleEditor({ role, catalogGroups, onSave, onCancel }) {
  const [draft, setDraft] = React.useState(() => ({
    ...role,
    provider: role.provider || '',
    model: role.model || '',
  }));

  const defaultPrompt = React.useMemo(() => getDefaultPromptForRole(role), [role]);
  const isPromptModified = Boolean(defaultPrompt && draft.prompt !== defaultPrompt);

  React.useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape') onCancel(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onCancel]);

  function handleSave() {
    const trimmedName = draft.name.trim() || t('unnamedRole');
    const cleanProvider = draft.provider && draft.model ? draft.provider : undefined;
    const cleanModel = draft.provider && draft.model ? draft.model : undefined;
    const isCustomPrompt = defaultPrompt ? draft.prompt !== defaultPrompt : Boolean(draft.isCustomPrompt);
    const out = {
      ...draft,
      name: trimmedName,
      isCustomPrompt,
    };
    if (cleanProvider && cleanModel) {
      out.provider = cleanProvider;
      out.model = cleanModel;
    } else {
      delete out.provider;
      delete out.model;
    }
    onSave(out);
  }

  const accent = getRoleAccent(draft, 0);

  return h(
    'div',
    {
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
    h(
      'div',
      {
        className: 'mrk-modal-panel',
        onClick: (e) => e.stopPropagation(),
        role: 'dialog',
        'aria-modal': 'true',
        style: {
          width: '100%',
          maxWidth: '580px',
          maxHeight: '86vh',
          overflow: 'hidden',
          display: 'flex',
          flexDirection: 'column',
          background: 'var(--mrk-surface)',
          border: '1px solid var(--mrk-border-strong)',
          borderRadius: '18px',
          boxShadow: 'var(--dsw-elevation-prominent, 0 24px 60px rgba(15, 23, 42, 0.24))',
        },
      },
      h('div', { style: { height: '3.5px', background: accent, flexShrink: 0 } }),
      h(
        'div',
        {
          style: {
            display: 'flex',
            alignItems: 'center',
            gap: '10px',
            padding: '16px 22px',
            borderBottom: '1px solid var(--mrk-border)',
            flexShrink: 0,
          },
        },
        h(RoleBadge, { name: draft.name, accent, size: 30 }),
        h(
          'div',
          { style: { flex: 1, minWidth: 0 } },
          h(
            'h3',
            { style: { margin: 0, fontSize: '15.5px', fontWeight: 650, color: 'var(--mrk-text)' } },
            role.id ? t('editRole') : t('addRole')
          ),
          draft.name.trim() && h(
            'div',
            { style: { fontSize: '11.5px', color: 'var(--mrk-text-2)', marginTop: '1px' } },
            draft.name.trim()
          )
        ),
        h(
          'button',
          {
            type: 'button',
            className: 'mrk-icon-btn',
            onClick: onCancel,
            'aria-label': t('close'),
          },
          h(DshIcon, { name: 'IconCloseOutlineRegular', size: 16, fallback: '×' })
        )
      ),
      h(
        'div',
        { className: 'mrk-scroll', style: { padding: '18px 22px', overflowY: 'auto', flex: 1 } },
      h(
        'label',
        { style: { display: 'block', marginBottom: '14px', fontSize: '12.5px', fontWeight: 600, color: 'var(--mrk-text)' } },
        t('roleNameLabel'),
        h('input', {
          className: 'mrk-input',
          value: draft.name,
          placeholder: t('roleNamePlaceholder'),
          onChange: (e) => setDraft({ ...draft, name: e.target.value }),
        })
      ),
      h(
        'label',
        { style: { display: 'block', marginBottom: '14px', fontSize: '12.5px', fontWeight: 600, color: 'var(--mrk-text)' } },
        t('roleModelLabel'),
        h(RoleModelSelect, {
          role: draft,
          catalogGroups,
          compact: false,
          defaultLabel: t('followBoardModel'),
          onChange: (sel) => setDraft({
            ...draft,
            provider: sel?.provider || '',
            model: sel?.model || '',
          }),
        }),
        h(
          'div',
          { style: { fontSize: '11.5px', color: 'var(--mrk-text-2)', marginTop: '5px', fontWeight: 400 } },
          t('roleModelHint')
        )
      ),
      h(
        'label',
        { style: { display: 'block', fontSize: '12.5px', fontWeight: 600, color: 'var(--mrk-text)' } },
        h(
          'div',
          { style: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' } },
          h('span', null, t('rolePromptLabel')),
          h(
            'div',
            { style: { display: 'inline-flex', alignItems: 'center', gap: '8px' } },
            defaultPrompt && isPromptModified && h(
              'button',
              {
                type: 'button',
                className: 'mrk-text-btn',
                onClick: (e) => {
                  e.preventDefault();
                  setDraft({ ...draft, prompt: defaultPrompt, isCustomPrompt: false });
                },
              },
              t('roleResetPrompt')
            ),
            h(
              'span',
              { style: { fontSize: '11px', fontWeight: 500, color: 'var(--mrk-text-2)', fontVariantNumeric: 'tabular-nums' } },
              t('rolePromptChars', { n: (draft.prompt || '').length })
            )
          )
        ),
        h('textarea', {
          className: 'mrk-input mrk-scroll',
          value: draft.prompt,
          placeholder: t('rolePromptPlaceholder'),
          onChange: (e) => setDraft({ ...draft, prompt: e.target.value }),
          rows: 9,
          style: { resize: 'vertical', lineHeight: 1.6 },
        })
      )
      ),
      h(
        'div',
        {
          style: {
            display: 'flex',
            justifyContent: 'flex-end',
            gap: '8px',
            padding: '12px 22px',
            borderTop: '1px solid var(--mrk-border)',
            background: 'var(--mrk-surface-2)',
            flexShrink: 0,
          },
        },
        h('button', { type: 'button', className: 'mrk-secondary-btn', onClick: onCancel }, t('cancel')),
        h('button', { type: 'button', className: 'mrk-primary-btn', onClick: handleSave }, t('save'))
      )
    )
  );
}

module.exports = { RoleEditor };
