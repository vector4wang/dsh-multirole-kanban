const React = require('react');
const h = React.createElement;
const { triggerDownload } = require('../export.cjs');
const { countOrphanMessages, getRoleAccent, validateImportedRoles } = require('../helpers.cjs');
const { useKanbanState, useLocale, useModelCatalog } = require('../hooks.cjs');
const { getLocalePreference, setLocalePreference, t } = require('../i18n.cjs');
const { PRESET_PACKS, getDefaultRoles, instantiatePresetPack } = require('../presets.cjs');
const { ensureStyles } = require('../styles.cjs');
const { DshIcon, RoleBadge, RoleModelSelect, Switch, ToastBar } = require('./common.cjs');
const { RoleEditor } = require('./RoleEditor.cjs');

function RoleCard({ role, index, catalogGroups, isDragging, canDrag = true, onDragStart, onDragOver, onDrop, onDragEnd, onUpdate, onModelChange, onDelete, onEdit }) {
  const accent = getRoleAccent(role, index);
  const promptLen = (role.prompt || '').length;

  return h(
    'div',
    {
      className: 'mrk-card',
      'data-dragging': isDragging ? 'true' : 'false',
      draggable: canDrag,
      onDragStart: canDrag ? (e) => onDragStart(e, role.id) : undefined,
      onDragOver: canDrag ? (e) => onDragOver(e, role.id) : undefined,
      onDrop: canDrag ? (e) => onDrop(e, role.id) : undefined,
      onDragEnd: canDrag ? onDragEnd : undefined,
      style: {
        position: 'relative',
        overflow: 'hidden',
        opacity: role.enabled ? 1 : 0.6,
        display: 'flex',
        flexDirection: 'column',
      },
    },
    h('div', {
      style: {
        height: '3.5px',
        background: role.enabled
          ? `linear-gradient(90deg, ${accent}, color-mix(in srgb, ${accent} 58%, transparent))`
          : 'var(--mrk-border-strong)',
      },
    }),
    h(
      'div',
      { style: { padding: '14px 14px 12px', display: 'flex', flexDirection: 'column', gap: '11px', flex: 1 } },
      // Top identity row
      h(
        'div',
        { style: { display: 'flex', alignItems: 'center', gap: '8px' } },
        h(
          'span',
          {
            className: 'mrk-drag-handle',
            title: t('dragOrderShort'),
            style: { cursor: 'grab', color: 'var(--mrk-text-3)', display: 'inline-flex', alignItems: 'center' },
          },
          h(DshIcon, { name: 'IconDragHandleOutlineRegular', size: 15, fallback: '⋮⋮' })
        ),
        h(RoleBadge, { name: role.name, accent, size: 30 }),
        h(
          'div',
          { style: { flex: 1, minWidth: 0 } },
          h(
            'div',
            {
              style: {
                fontWeight: 650,
                fontSize: '14px',
                color: 'var(--mrk-text)',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
              },
            },
            role.name || t('unnamedRole')
          ),
          role.defaultKey && h(
            'div',
            { style: { fontSize: '10.5px', color: 'var(--mrk-text-2)', marginTop: '1px' } },
            role.isCustomPrompt ? t('roleCustomPromptBadge') : t('rolePresetPromptBadge')
          )
        ),
        h(Switch, {
          checked: role.enabled,
          accent,
          onChange: (v) => onUpdate({ ...role, enabled: v }),
          title: role.enabled ? t('disableRoleTitle') : t('enableRoleTitle'),
        }),
        h(
          'button',
          {
            type: 'button',
            className: 'mrk-icon-btn mrk-icon-btn-danger',
            onClick: () => onDelete(role.id),
            title: t('deleteRole'),
            'aria-label': t('deleteRole'),
          },
          h(DshIcon, { name: 'IconTrashOutlineRegular', size: 14, fallback: '×' })
        )
      ),
      // Dedicated model row
      h(
        'div',
        { className: 'mrk-role-model-row' },
        h('span', { className: 'mrk-role-model-label' }, t('settingsModelRowLabel')),
        h(RoleModelSelect, {
          role,
          catalogGroups,
          compact: true,
          style: { flex: 1, minWidth: 0, height: '24px', fontSize: '11.5px', background: 'var(--mrk-surface)' },
          onChange: (sel) => onModelChange(role.id, sel),
        })
      ),
      // Clickable prompt well
      h(
        'div',
        {
          className: 'mrk-role-prompt-well',
          role: 'button',
          tabIndex: 0,
          onClick: () => onEdit && onEdit(role.id),
          onKeyDown: (e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              onEdit && onEdit(role.id);
            }
          },
          title: t('editRole'),
        },
        role.prompt || t('noPromptYet')
      ),
      // Footer
      h(
        'div',
        { className: 'mrk-role-card-foot' },
        h('span', { style: { fontVariantNumeric: 'tabular-nums' } }, t('rolePromptChars', { n: promptLen })),
        onEdit && h(
          'button',
          {
            type: 'button',
            className: 'mrk-text-btn',
            onClick: () => onEdit(role.id),
            style: { height: '22px', padding: '0 6px', fontSize: '11.5px' },
          },
          t('roleEditPromptHint')
        )
      )
    )
  );
}

function PresetModal({ onSelect, onClose }) {
  React.useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return h(
    'div',
    {
      className: 'mrk-modal-backdrop',
      onClick: onClose,
      style: {
        position: 'fixed',
        inset: 'var(--dsh-frame-chrome-top, 0px) 0 0 0',
        zIndex: 1000,
        background: 'var(--dsw-alias-bg-mask-1, rgba(15, 23, 42, 0.45))',
        backdropFilter: 'blur(6px)',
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
          width: 'min(660px, 94vw)',
          maxHeight: '82vh',
          overflow: 'auto',
          background: 'var(--mrk-surface)',
          border: '1px solid var(--mrk-border-strong)',
          borderRadius: '18px',
          boxShadow: 'var(--dsw-elevation-prominent, 0 24px 60px rgba(15, 23, 42, 0.24))',
          padding: '22px',
        },
      },
      h(
        'div',
        { style: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '6px' } },
        h('h3', { style: { margin: 0, fontSize: '16px', fontWeight: 650, color: 'var(--mrk-text)' } }, t('presetsTitle')),
        h(
          'button',
          { type: 'button', className: 'mrk-icon-btn', onClick: onClose, 'aria-label': t('close') },
          h(DshIcon, { name: 'IconCloseOutlineRegular', size: 16, fallback: '×' })
        )
      ),
      h(
        'div',
        { style: { fontSize: '12.5px', color: 'var(--mrk-text-2)', marginBottom: '16px' } },
        t('presetsSubtitle')
      ),
      h(
        'div',
        { className: 'mrk-preset-grid' },
        PRESET_PACKS.map((pack) =>
          h(
            'div',
            { key: pack.id, className: 'mrk-preset-card' },
            h(
              'div',
              { className: 'mrk-gc-avatar-stack', style: { justifyContent: 'flex-start' } },
              pack.roles.slice(0, 5).map((r, i) =>
                h(RoleBadge, { key: r.defaultKey, name: r.name, accent: getRoleAccent(r, i), size: 24 })
              )
            ),
            h('div', { style: { fontSize: '14px', fontWeight: 650, color: 'var(--mrk-text)' } }, t(pack.nameKey)),
            h('div', { style: { fontSize: '12px', color: 'var(--mrk-text-2)', lineHeight: 1.55, flex: 1 } }, t(pack.descKey)),
            h(
              'div',
              { style: { display: 'flex', flexWrap: 'wrap', gap: '4px' } },
              pack.roles.map((r) => h('span', { key: r.defaultKey, className: 'mrk-pill' }, r.name))
            ),
            h(
              'div',
              { style: { display: 'flex', gap: '7px', marginTop: '4px' } },
              h(
                'button',
                { type: 'button', className: 'mrk-secondary-btn', onClick: () => onSelect(pack.id, 'append'), style: { flex: 1, justifyContent: 'center' } },
                t('presetAppend')
              ),
              h(
                'button',
                { type: 'button', className: 'mrk-primary-btn', onClick: () => onSelect(pack.id, 'replace'), style: { flex: 1, justifyContent: 'center' } },
                t('presetReplace')
              )
            )
          )
        )
      )
    )
  );
}

function RoleSettingsView() {
  React.useEffect(() => { ensureStyles(); }, []);
  useLocale();

  const [snap, store] = useKanbanState();
  const { catalogGroups } = useModelCatalog();
  const { roles, messages, persistenceMode, toast } = snap;
  const [editing, setEditing] = React.useState(null);
  const [showPresets, setShowPresets] = React.useState(false);
  const [confirmReset, setConfirmReset] = React.useState(false);
  const [searchQuery, setSearchQuery] = React.useState('');
  const [dragRoleId, setDragRoleId] = React.useState(null);
  const [draftOrderIds, setDraftOrderIds] = React.useState(null);
  const fileInputRef = React.useRef(null);

  const sortedRoles = React.useMemo(() => {
    const base = [...roles].sort((a, b) => a.order - b.order);
    if (!draftOrderIds) return base;
    const byId = new Map(base.map((r) => [r.id, r]));
    return draftOrderIds.map((id) => byId.get(id)).filter(Boolean);
  }, [roles, draftOrderIds]);

  const filteredRoles = React.useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return sortedRoles;
    return sortedRoles.filter((r) => {
      const name = String(r.name || '').toLowerCase();
      const model = `${r.provider || ''} ${r.model || ''}`.toLowerCase();
      const prompt = String(r.prompt || '').toLowerCase();
      return name.includes(q) || model.includes(q) || prompt.includes(q);
    });
  }, [sortedRoles, searchQuery]);

  const enabledCount = React.useMemo(() => roles.filter((r) => r.enabled).length, [roles]);
  const customModelCount = React.useMemo(() => roles.filter((r) => r.provider && r.model).length, [roles]);
  const orphanCount = React.useMemo(() => countOrphanMessages(roles, messages), [roles, messages]);

  function addRole() {
    setEditing({ id: '', name: '', prompt: '', enabled: true, order: roles.length });
  }

  function saveRole(draft) {
    store.addOrSaveRole(draft);
    setEditing(null);
  }

  function handleExportJson() {
    const payload = {
      exportedAt: new Date().toISOString(),
      roles: sortedRoles,
    };
    triggerDownload(
      `multirole-kanban-roles-${new Date().toISOString().slice(0, 10)}.json`,
      JSON.stringify(payload, null, 2),
      'application/json;charset=utf-8'
    );
  }

  function handleImportFile(e) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result || ''));
        const imported = validateImportedRoles(parsed);
        if (!imported) {
          store.showToast(t('importInvalid'));
          return;
        }
        store.setRoles(imported);
        store.showToast(t('importOk', { count: imported.length }));
      } catch {
        store.showToast(t('importInvalid'));
      }
    };
    reader.readAsText(file, 'utf8');
  }

  function handleSelectPreset(packId, mode) {
    const pack = PRESET_PACKS.find((p) => p.id === packId);
    if (!pack) return;
    if (mode === 'append') {
      const additions = instantiatePresetPack(packId, roles.length);
      store.setRoles([...roles, ...additions]);
    } else {
      store.setRoles(instantiatePresetPack(packId, 0));
    }
    setShowPresets(false);
    store.showToast(t('presetLoaded', { name: t(pack.nameKey) }));
  }

  function handleResetDefaults() {
    store.setRoles(getDefaultRoles());
    setConfirmReset(false);
  }

  function handleDragStart(e, roleId) {
    setDragRoleId(roleId);
    setDraftOrderIds(sortedRoles.map((r) => r.id));
    e.dataTransfer.effectAllowed = 'move';
  }

  function handleDragOver(e, targetRoleId) {
    e.preventDefault();
    if (!dragRoleId || dragRoleId === targetRoleId) return;
    const ids = draftOrderIds ? draftOrderIds.slice() : sortedRoles.map((r) => r.id);
    const fromIdx = ids.indexOf(dragRoleId);
    const toIdx = ids.indexOf(targetRoleId);
    if (fromIdx === -1 || toIdx === -1) return;
    const [moved] = ids.splice(fromIdx, 1);
    ids.splice(toIdx, 0, moved);
    setDraftOrderIds(ids);
  }

  function commitDrag() {
    if (draftOrderIds) {
      const byId = new Map(roles.map((r) => [r.id, r]));
      const next = draftOrderIds
        .map((id) => byId.get(id))
        .filter(Boolean)
        .map((r, i) => ({ ...r, order: i }));
      store.setRoles(next);
    }
    setDragRoleId(null);
    setDraftOrderIds(null);
  }

  const localePref = getLocalePreference();
  const persistenceLabel =
    persistenceMode === 'host'
      ? t('storageHost')
      : persistenceMode === 'syncing'
        ? t('storageSyncing')
        : t('storageLocal');

  return h(
    'div',
    { className: 'mrk-root mrk-settings-page' },
    h(
      'div',
      { className: 'mrk-settings-inner' },
      // Tier 1: Title + primary action
      h(
        'div',
        {
          style: {
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '12px',
          },
        },
        h(
          'div',
          null,
          h('h2', { style: { fontSize: '20px', fontWeight: 700, margin: 0, color: 'var(--mrk-text)', letterSpacing: '-0.01em' } }, t('settingsTitle')),
          h('div', { style: { fontSize: '12.5px', color: 'var(--mrk-text-2)', marginTop: '4px' } }, t('settingsSubtitle'))
        ),
        h(
          'button',
          { type: 'button', className: 'mrk-primary-btn', onClick: addRole, style: { height: '34px', padding: '0 15px' } },
          h(DshIcon, { name: 'IconPlusOutlineRegular', size: 14, fallback: '+' }),
          t('addRole')
        )
      ),
      // Tier 2: Compact stats strip + language switcher
      h(
        'div',
        { className: 'mrk-stats-row' },
        h(
          'div',
          { className: 'mrk-stat-card' },
          h('span', { className: 'mrk-stat-label' }, t('settingsStatActive')),
          h(
            'div',
            { className: 'mrk-stat-value' },
            h('span', { className: 'mrk-status-dot', style: { background: enabledCount > 0 ? 'var(--mrk-success)' : 'var(--mrk-text-3)' } }),
            `${enabledCount} / ${roles.length}`
          )
        ),
        h(
          'div',
          { className: 'mrk-stat-card' },
          h('span', { className: 'mrk-stat-label' }, t('settingsStatCustomModel')),
          h('div', { className: 'mrk-stat-value' }, `${customModelCount}`)
        ),
        h(
          'div',
          {
            className: 'mrk-stat-card',
            title: persistenceMode === 'host' ? t('storageHostTitle') : t('storageLocalTitle'),
          },
          h('span', { className: 'mrk-stat-label' }, t('settingsStatStorage')),
          h(
            'div',
            { className: 'mrk-stat-value', style: { fontSize: '13.5px', fontWeight: 650 } },
            h('span', {
              className: 'mrk-status-dot',
              style: { background: persistenceMode === 'host' ? 'var(--mrk-success)' : 'var(--mrk-warn)' },
            }),
            h(
              'span',
              { style: { overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' } },
              persistenceLabel
            )
          )
        ),
        h(
          'div',
          { className: 'mrk-stat-card' },
          h('span', { className: 'mrk-stat-label' }, t('languageLabel')),
          h(
            'select',
            {
              className: 'mrk-model-select',
              style: { height: '26px', width: '100%' },
              value: localePref,
              'aria-label': t('languageLabel'),
              onChange: (e) => setLocalePreference(e.target.value),
            },
            h('option', { value: 'auto' }, t('langAuto')),
            h('option', { value: 'zh' }, t('langZh')),
            h('option', { value: 'en' }, t('langEn'))
          )
        )
      ),
      // Tier 3: Search + grouped config tools
      h(
        'div',
        { className: 'mrk-settings-toolbar' },
        h('input', {
          type: 'search',
          className: 'mrk-search-input',
          value: searchQuery,
          placeholder: t('settingsFilterPlaceholder'),
          onChange: (e) => setSearchQuery(e.target.value),
        }),
        h(
          'div',
          { style: { display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '7px' } },
          h('input', {
            ref: fileInputRef,
            type: 'file',
            accept: 'application/json,.json',
            style: { display: 'none' },
            onChange: handleImportFile,
          }),
          h(
            'button',
            { type: 'button', className: 'mrk-secondary-btn', onClick: () => setShowPresets(true) },
            h('span', { style: { color: 'var(--mrk-brand)' } }, '★'),
            t('presetsBtn')
          ),
          h(
            'button',
            { type: 'button', className: 'mrk-secondary-btn', onClick: () => fileInputRef.current?.click(), title: t('importJsonTitle') },
            t('importJson')
          ),
          h(
            'button',
            { type: 'button', className: 'mrk-secondary-btn', onClick: handleExportJson, title: t('exportJsonTitle') },
            t('exportJson')
          ),
          h(
            'button',
            { type: 'button', className: 'mrk-secondary-btn', onClick: () => setConfirmReset((v) => !v) },
            t('resetDefaults')
          )
        )
      ),
      confirmReset && h(
        'div',
        {
          className: 'mrk-card',
          style: {
            padding: '12px 16px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '12px',
            flexWrap: 'wrap',
            borderColor: 'color-mix(in srgb, var(--mrk-warn) 44%, transparent)',
            background: 'color-mix(in srgb, var(--mrk-warn) 8%, var(--mrk-surface))',
          },
        },
        h('span', { style: { fontSize: '12.5px', color: 'var(--mrk-text)' } }, t('resetDefaultsConfirm')),
        h(
          'div',
          { style: { display: 'flex', gap: '8px' } },
          h('button', { type: 'button', className: 'mrk-secondary-btn', onClick: () => setConfirmReset(false) }, t('cancel')),
          h('button', { type: 'button', className: 'mrk-danger-btn', onClick: handleResetDefaults }, t('confirmAction'))
        )
      ),
      orphanCount > 0 && h(
        'div',
        {
          className: 'mrk-card',
          style: {
            padding: '10px 14px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '12px',
            background: 'var(--mrk-surface-2)',
          },
        },
        h('span', { style: { fontSize: '12.5px', color: 'var(--mrk-text-2)' } }, t('cleanOrphansTip', { count: orphanCount })),
        h('button', { type: 'button', className: 'mrk-secondary-btn', onClick: () => store.cleanupOrphanMessages() }, t('cleanOrphansBtn'))
      ),
      // Role grid
      filteredRoles.length > 0
        ? h(
            'div',
            { className: 'mrk-role-grid' },
            filteredRoles.map((role, index) =>
              h(RoleCard, {
                key: role.id,
                role,
                index,
                catalogGroups,
                isDragging: dragRoleId === role.id,
                canDrag: !searchQuery.trim(),
                onDragStart: handleDragStart,
                onDragOver: handleDragOver,
                onDrop: (e) => { e.preventDefault(); commitDrag(); },
                onDragEnd: commitDrag,
                onUpdate: (u) => store.updateRole(u),
                onModelChange: (roleId, sel) => store.setRoleModel(roleId, sel),
                onDelete: (id) => store.deleteRole(id),
                onEdit: (id) => setEditing(roles.find((r) => r.id === id) || role),
              })
            )
          )
        : h(
            'div',
            {
              className: 'mrk-card',
              style: {
                textAlign: 'center',
                padding: '48px 20px',
                color: 'var(--mrk-text-2)',
                fontSize: '13.5px',
              },
            },
            sortedRoles.length === 0 ? t('noRolesSettingsEmpty') : t('settingsNoMatch')
          )
    ),
    editing && h(RoleEditor, {
      role: editing,
      catalogGroups,
      onSave: saveRole,
      onCancel: () => setEditing(null),
    }),
    showPresets && h(PresetModal, {
      onSelect: handleSelectPreset,
      onClose: () => setShowPresets(false),
    }),
    h(ToastBar, { toast, onDismiss: () => store.dismissToast() })
  );
}

module.exports = { RoleSettingsView };
