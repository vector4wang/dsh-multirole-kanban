const React = require('react');
const h = React.createElement;
const { ANTIGRAVITY_PROVIDER, SUMMARY_LOAD_KEY_SUFFIX } = require('../constants.cjs');
const {
  exportGroupSessionToMarkdown,
  exportSessionToMarkdown,
  sanitizeFilename,
  triggerDownload,
} = require('../export.cjs');
const { computeGridMetrics, formatSessionTime, getRoleAccent, isImeComposing } = require('../helpers.cjs');
const { useKanbanState, useLocale, useModelCatalog } = require('../hooks.cjs');
const { t } = require('../i18n.cjs');
const { ensureStyles } = require('../styles.cjs');
const { DshIcon, RoleBadge, SendIcon, StopIcon, ToastBar, renderCatalogOptGroups } = require('./common.cjs');
const { GroupChatView } = require('./GroupChatView.cjs');
const { KanbanRoleCard } = require('./KanbanRoleCard.cjs');
const { RoleZoomModal } = require('./RoleZoomModal.cjs');
const { SummaryPanel } = require('./SummaryPanel.cjs');

function MultiRoleKanbanPanel() {
  React.useEffect(() => { ensureStyles(); }, []);
  useLocale();

  const [snap, store] = useKanbanState();
  const { catalogGroups, modelInfo } = useModelCatalog();
  const {
    roles,
    sessions,
    messages,
    groupMessages,
    summaries,
    activeSessionId,
    layoutMode,
    defaultMode,
    selectedModel,
    loadingMap,
    groupQueues,
    persistenceMode,
    storageWarning,
    toast,
  } = snap;

  const [sidebarOpen, setSidebarOpen] = React.useState(true);
  const [membersOpen, setMembersOpen] = React.useState(true);
  const [input, setInput] = React.useState('');
  const [zoomState, setZoomState] = React.useState(null);
  const [renamingId, setRenamingId] = React.useState(null);
  const [renameDraft, setRenameDraft] = React.useState('');
  const [dragRoleId, setDragRoleId] = React.useState(null);
  const [draftOrderIds, setDraftOrderIds] = React.useState(null);
  const textareaRef = React.useRef(null);
  const boardRef = React.useRef(null);
  const [boardWidth, setBoardWidth] = React.useState(0);

  React.useEffect(() => {
    const el = boardRef.current;
    if (!el) return;
    let rafId = 0;
    const measure = () => {
      if (rafId) cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(() => {
        const w = el.clientWidth;
        if (w > 0) setBoardWidth(w);
      });
    };
    measure();
    if (typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver(measure);
      ro.observe(el);
      return () => {
        if (rafId) cancelAnimationFrame(rafId);
        ro.disconnect();
      };
    }
    window.addEventListener('resize', measure);
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      window.removeEventListener('resize', measure);
    };
  }, []);

  const sortedRoles = React.useMemo(() => {
    const base = [...roles].sort((a, b) => a.order - b.order);
    if (!draftOrderIds) return base;
    const byId = new Map(base.map((r) => [r.id, r]));
    return draftOrderIds.map((id) => byId.get(id)).filter(Boolean);
  }, [roles, draftOrderIds]);

  const activeRoles = React.useMemo(() => sortedRoles.filter((r) => r.enabled), [sortedRoles]);
  const disabledRoles = React.useMemo(() => sortedRoles.filter((r) => !r.enabled), [sortedRoles]);
  const roleMessages = React.useMemo(() => messages[activeSessionId] || {}, [messages, activeSessionId]);
  const currentGroupMessages = React.useMemo(() => groupMessages[activeSessionId] || [], [groupMessages, activeSessionId]);
  const currentGroupQueue = groupQueues[activeSessionId] || null;
  const currentSummary = summaries[activeSessionId] || null;
  const isSummaryLoading = Boolean(loadingMap[`${activeSessionId}:${SUMMARY_LOAD_KEY_SUFFIX}`]);
  const currentSession = React.useMemo(
    () => sessions.find((s) => s.id === activeSessionId) || sessions[0],
    [sessions, activeSessionId]
  );
  const sessionMode = currentSession?.mode === 'group' ? 'group' : 'board';
  const isGroupMode = sessionMode === 'group';

  const hasAnyReply = React.useMemo(() => {
    if (isGroupMode) {
      return currentGroupMessages.some(
        (m) => m?.role === 'assistant' && !m.error && !m.streamingId && m.content?.trim()
      );
    }
    return Object.values(roleMessages).some(
      (list) =>
        Array.isArray(list) &&
        list.some((m) => m?.role === 'assistant' && !m.error && m.content?.trim())
    );
  }, [isGroupMode, currentGroupMessages, roleMessages]);

  const hasSessionMessages = React.useMemo(() => {
    if (currentGroupMessages.length > 0) return true;
    return Object.values(roleMessages).some((list) => Array.isArray(list) && list.length > 0);
  }, [currentGroupMessages, roleMessages]);

  const hasAnyActiveContent = React.useMemo(
    () =>
      isGroupMode
        ? currentGroupMessages.length > 0
        : activeRoles.some((r) => (roleMessages[r.id]?.length || 0) > 0 || Boolean(loadingMap[`${activeSessionId}:${r.id}`])),
    [isGroupMode, currentGroupMessages, activeRoles, roleMessages, loadingMap, activeSessionId]
  );

  const gridMetrics = React.useMemo(
    () => computeGridMetrics(activeRoles.length, boardWidth),
    [activeRoles.length, boardWidth]
  );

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

  const runningCount = React.useMemo(() => {
    let n = 0;
    const prefix = `${activeSessionId}:`;
    for (const [k, v] of Object.entries(loadingMap)) {
      if (v && k.startsWith(prefix)) n++;
    }
    return n;
  }, [loadingMap, activeSessionId]);

  const isCurrentLoading = React.useMemo(
    () => activeRoles.some((r) => Boolean(loadingMap[`${activeSessionId}:${r.id}`])),
    [activeRoles, loadingMap, activeSessionId]
  );

  function handleSend() {
    if (!store.sendQuestion(input)) return;
    setInput('');
    if (textareaRef.current) {
      textareaRef.current.style.height = '24px';
    }
  }

  function handleNewSession(mode) {
    store.createNewSession(mode);
    setInput('');
    if (textareaRef.current) {
      textareaRef.current.style.height = '24px';
      textareaRef.current.focus();
    }
  }

  function beginRename(session, e) {
    if (e) e.stopPropagation();
    setRenamingId(session.id);
    setRenameDraft(session.title || t('newChat'));
  }

  function cancelRename() {
    setRenamingId(null);
    setRenameDraft('');
  }

  function confirmRename() {
    if (renamingId) store.renameSession(renamingId, renameDraft);
    setRenamingId(null);
    setRenameDraft('');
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

  function handleExportMarkdown() {
    const md = isGroupMode
      ? exportGroupSessionToMarkdown(currentSession, currentGroupMessages, currentSummary, {
          untitledLabel: t('pluginTitle'),
          modeLabel: t('modeGroupChat'),
          summaryLabel: t('summaryTitle'),
          userLabel: t('groupUserLabel'),
          reasoningLabel: t('reasoningTitle'),
        })
      : exportSessionToMarkdown(currentSession, sortedRoles, roleMessages, currentSummary, {
          untitledLabel: t('pluginTitle'),
          summaryLabel: t('summaryTitle'),
          userLabel: 'User',
          reasoningLabel: t('reasoningTitle'),
        });
    const filename = `${sanitizeFilename(currentSession?.title || t('pluginTitle'))}.md`;
    triggerDownload(filename, md, 'text/markdown;charset=utf-8');
    store.showToast(t('exportedOk'));
  }

  const canSend = Boolean(input.trim()) && activeRoles.length > 0 && !isCurrentLoading;
  const headerTitle =
    currentSession?.title && currentSession.title !== '新对话' && currentSession.title !== t('newChat')
      ? currentSession.title
      : t('pluginTitle');

  const persistenceTitle = persistenceMode === 'host' ? t('storageHostTitle') : t('storageLocalTitle');
  const persistenceLabel =
    persistenceMode === 'host'
      ? t('storageHost')
      : persistenceMode === 'syncing'
        ? t('storageSyncing')
        : t('storageLocal');

  return h(
    'div',
    {
      className: 'mrk-root',
      style: { height: '100%', display: 'flex', flexDirection: 'column', overflow: 'hidden' },
    },
    h(
      'header',
      { className: 'mrk-header' },
      h(
        'div',
        { style: { display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 } },
        h(
          'button',
          {
            type: 'button',
            className: 'mrk-icon-btn mrk-icon-btn-bordered',
            onClick: () => setSidebarOpen((v) => !v),
            title: sidebarOpen ? t('collapseSidebar') : t('expandSidebar'),
            'aria-label': sidebarOpen ? t('collapseSidebar') : t('expandSidebar'),
            style: { width: '30px', height: '30px' },
          },
          h(DshIcon, { name: 'IconPanelLeftOutlineRegular', size: 15, fallback: '☰' })
        ),
        h(
          'h2',
          {
            style: {
              fontSize: '14.5px',
              fontWeight: 600,
              margin: 0,
              color: 'var(--mrk-text)',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
            },
          },
          headerTitle
        ),
        h(
          'span',
          {
            title: persistenceTitle,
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
            className: 'mrk-status-dot',
            style: {
              background: activeRoles.length > 0 ? 'var(--mrk-success)' : 'var(--mrk-text-3)',
            },
          }),
          t('rolesCount', { active: activeRoles.length, total: sortedRoles.length })
        )
      ),
      h(
        'div',
        { style: { display: 'flex', alignItems: 'center', gap: '7px', flexShrink: 0 } },
        runningCount > 0 && h(
          'button',
          {
            type: 'button',
            className: 'mrk-stop-btn',
            onClick: () => store.stopAllInSession(activeSessionId),
            title: t('stopAllTitle'),
          },
          h(StopIcon, { size: 9 }),
          `${t('stopAll')} (${runningCount})`
        ),
        h(
          'button',
          {
            type: 'button',
            className: 'mrk-header-btn',
            disabled: !hasAnyReply && !isSummaryLoading,
            onClick: () => {
              if (currentSummary?.hidden) store.toggleSummaryHidden(activeSessionId, false);
              store.summarizeSession(activeSessionId);
            },
            title: t('summarizeTitle'),
          },
          h('span', { style: { color: 'var(--mrk-brand)' } }, '★'),
          isSummaryLoading ? t('summarizing') : t('summarize')
        ),
        h(
          'button',
          {
            type: 'button',
            className: 'mrk-header-btn',
            disabled: !hasAnyActiveContent && !currentSummary,
            onClick: handleExportMarkdown,
            title: t('exportMdTitle'),
          },
          h(DshIcon, { name: 'IconDownloadOutlineRegular', size: 13, fallback: '↓' }),
          t('exportMd')
        ),
        h('span', { className: 'mrk-header-divider', 'aria-hidden': 'true' }),
        !hasSessionMessages
          ? h(
              'div',
              { className: 'mrk-seg', role: 'tablist', 'aria-label': t('layoutBoard') },
              h(
                'button',
                {
                  type: 'button',
                  className: 'mrk-seg-btn',
                  'data-active': !isGroupMode ? 'true' : 'false',
                  onClick: () => store.setSessionMode(activeSessionId, 'board'),
                  title: t('modeRoundRobinTitle'),
                },
                t('modeRoundRobin')
              ),
              h(
                'button',
                {
                  type: 'button',
                  className: 'mrk-seg-btn',
                  'data-active': isGroupMode ? 'true' : 'false',
                  onClick: () => store.setSessionMode(activeSessionId, 'group'),
                  title: t('modeGroupChatTitle'),
                },
                t('modeGroupChat')
              )
            )
          : h(
              'span',
              {
                className: 'mrk-pill',
                title: isGroupMode ? t('modeGroupChatTitle') : t('modeRoundRobinTitle'),
                style: isGroupMode
                  ? { color: 'var(--mrk-brand)', borderColor: 'color-mix(in srgb, var(--mrk-brand) 30%, transparent)' }
                  : undefined,
              },
              isGroupMode ? t('modeGroupChat') : t('modeRoundRobin')
            ),
        isGroupMode
          ? h(
              'button',
              {
                type: 'button',
                className: 'mrk-header-btn',
                onClick: () => setMembersOpen((v) => !v),
                title: membersOpen ? t('groupCollapseMembers') : t('groupExpandMembers'),
              },
              h(DshIcon, { name: 'IconUsersOutlineRegular', size: 13, fallback: '👥' }),
              t('groupMembers')
            )
          : h(
              'div',
              { className: 'mrk-seg', role: 'tablist', 'aria-label': t('layoutBoard') },
              h(
                'button',
                {
                  type: 'button',
                  className: 'mrk-seg-btn',
                  'data-active': layoutMode === 'grid' ? 'true' : 'false',
                  onClick: () => store.setLayoutMode('grid'),
                  title: t('layoutGridTitle'),
                },
                t('layoutGrid')
              ),
              h(
                'button',
                {
                  type: 'button',
                  className: 'mrk-seg-btn',
                  'data-active': layoutMode === 'columns' ? 'true' : 'false',
                  onClick: () => store.setLayoutMode('columns'),
                  title: t('layoutColumnsTitle'),
                },
                t('layoutColumns')
              )
            )
      )
    ),
    storageWarning && h(
      'div',
      { className: 'mrk-banner-warn' },
      h('span', null, storageWarning),
      h(
        'button',
        { type: 'button', className: 'mrk-icon-btn', onClick: () => store.clearStorageWarning(), 'aria-label': t('close') },
        '×'
      )
    ),
    h(
      'div',
      { style: { flex: 1, minHeight: 0, display: 'flex', flexDirection: 'row', overflow: 'hidden' } },
      sidebarOpen && h(
        'aside',
        {
          style: {
            width: '236px',
            flexShrink: 0,
            display: 'flex',
            flexDirection: 'column',
            borderRight: '1px solid var(--mrk-border)',
            background: 'var(--mrk-surface)',
            overflow: 'hidden',
          },
        },
        h(
          'div',
          { style: { padding: '12px', borderBottom: '1px solid var(--mrk-border)', flexShrink: 0, display: 'flex', flexDirection: 'column', gap: '7px' } },
          h(
            'button',
            { type: 'button', className: 'mrk-new-chat-btn', onClick: () => handleNewSession(defaultMode) },
            h(DshIcon, { name: 'IconNewChatOutlineRegular', size: 15, fallback: '+' }),
            t('newChat')
          ),
          h(
            'div',
            { className: 'mrk-new-mode-row' },
            h(
              'button',
              {
                type: 'button',
                className: 'mrk-new-mode-btn',
                'data-preferred': defaultMode !== 'group' ? 'true' : 'false',
                onClick: () => handleNewSession('board'),
                title: t('modeRoundRobinTitle'),
              },
              '⊞',
              t('modeRoundRobin')
            ),
            h(
              'button',
              {
                type: 'button',
                className: 'mrk-new-mode-btn',
                'data-preferred': defaultMode === 'group' ? 'true' : 'false',
                onClick: () => handleNewSession('group'),
                title: t('modeGroupChatTitle'),
              },
              '@',
              t('modeGroupChat')
            )
          )
        ),
        h(
          'div',
          {
            className: 'mrk-scroll',
            style: { flex: 1, overflowY: 'auto', padding: '10px 8px', display: 'flex', flexDirection: 'column', gap: '3px' },
          },
          h(
            'div',
            {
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
            h('span', null, t('historyChats')),
            h('span', { style: { fontWeight: 500 } }, `${sessions.length}`)
          ),
          sessions.map((session) => {
            const isActive = session.id === activeSessionId;
            const isSessionLoading = Object.entries(loadingMap).some(
              ([k, v]) => v && k.startsWith(`${session.id}:`)
            );
            const isRenaming = renamingId === session.id;
            return h(
              'div',
              {
                key: session.id,
                className: 'mrk-session-item',
                'data-active': isActive ? 'true' : 'false',
                onClick: () => store.setActiveSessionId(session.id),
                onDoubleClick: (e) => beginRename(session, e),
                title: session.title || t('newChat'),
              },
              isActive && h('span', {
                style: {
                  position: 'absolute',
                  left: 0,
                  top: '8px',
                  bottom: '8px',
                  width: '3px',
                  borderRadius: '0 3px 3px 0',
                  background: 'var(--mrk-brand)',
                },
              }),
              h(
                'span',
                {
                  className: 'mrk-mode-tag',
                  'data-mode': session.mode === 'group' ? 'group' : 'board',
                  title: session.mode === 'group' ? t('modeGroupChat') : t('modeRoundRobin'),
                },
                session.mode === 'group' ? '@' : '⊞'
              ),
              h(
                'div',
                { style: { flex: 1, minWidth: 0, paddingLeft: '2px' } },
                isRenaming
                  ? h('input', {
                      autoFocus: true,
                      value: renameDraft,
                      onChange: (e) => setRenameDraft(e.target.value),
                      onKeyDown: (e) => {
                        if (isImeComposing(e)) return;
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
                  : h(
                      'div',
                      {
                        style: {
                          fontSize: '13px',
                          fontWeight: isActive ? 600 : 450,
                          color: isActive ? 'var(--mrk-text)' : 'var(--mrk-text-2)',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap',
                        },
                      },
                      session.title || t('newChat')
                    ),
                h(
                  'div',
                  {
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
                  isSessionLoading ? t('replying') : formatSessionTime(session.updatedAt || session.createdAt)
                )
              ),
              h(
                'button',
                {
                  type: 'button',
                  className: 'mrk-icon-btn mrk-session-del',
                  onClick: (e) => { e.stopPropagation(); store.togglePinSession(session.id); },
                  title: session.pinned ? t('unpin') : t('pin'),
                  'aria-label': session.pinned ? t('unpin') : t('pin'),
                  style: { width: '24px', height: '24px', color: session.pinned ? 'var(--mrk-brand)' : undefined },
                },
                h(DshIcon, { name: session.pinned ? 'IconPinFillRegular' : 'IconPinOutlineRegular', size: 13, fallback: '📌' })
              ),
              h(
                'button',
                {
                  type: 'button',
                  className: 'mrk-icon-btn mrk-session-del',
                  onClick: (e) => beginRename(session, e),
                  title: t('rename'),
                  'aria-label': t('rename'),
                  style: { width: '24px', height: '24px' },
                },
                h(DshIcon, { name: 'IconEditOutlineRegular', size: 13, fallback: '✎' })
              ),
              h(
                'button',
                {
                  type: 'button',
                  className: 'mrk-icon-btn mrk-icon-btn-danger mrk-session-del',
                  onClick: (e) => { e.stopPropagation(); store.deleteSession(session.id); },
                  title: t('deleteChat'),
                  'aria-label': t('deleteChat'),
                  style: { width: '24px', height: '24px' },
                },
                h(DshIcon, { name: 'IconTrashOutlineRegular', size: 13, fallback: '×' })
              )
            );
          })
        )
      ),
      h(
        'div',
        { style: { flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', overflow: 'hidden' } },
        currentSummary && h(SummaryPanel, {
          summary: currentSummary,
          isLoading: isSummaryLoading,
          onRefresh: () => store.summarizeSession(activeSessionId),
          onStop: () => store.stopSummaryStream(activeSessionId),
          onToggleHidden: (hidden) => store.toggleSummaryHidden(activeSessionId, hidden),
          onClear: () => store.clearSummary(activeSessionId),
        }),
        isGroupMode
          ? h(GroupChatView, {
              sessionId: activeSessionId,
              roles,
              groupMessages: currentGroupMessages,
              queueState: currentGroupQueue,
              catalogGroups,
              modelInfo,
              selectedModel,
              membersOpen,
              store,
            })
          : [
        disabledRoles.length > 0 && h(
          'div',
          { key: 'disabled_tray', className: 'mrk-disabled-tray', 'aria-label': t('disabledRoles', { count: disabledRoles.length }) },
          h(
            'span',
            { style: { fontSize: '11.5px', fontWeight: 500, color: 'var(--mrk-text-3)', marginRight: '2px', flexShrink: 0 } },
            t('disabledRoles', { count: disabledRoles.length })
          ),
          disabledRoles.map((role) => {
            const sortedIdx = sortedRoles.findIndex((r) => r.id === role.id);
            const accent = getRoleAccent(role, sortedIdx >= 0 ? sortedIdx : 0);
            const history = roleMessages[role.id] || [];
            const turnCount = Math.floor(history.filter((m) => m.role === 'assistant').length);
            return h(
              'div',
              {
                key: role.id,
                className: 'mrk-disabled-chip',
                role: 'button',
                tabIndex: 0,
                onClick: () => store.updateRole({ ...role, enabled: true }),
                onKeyDown: (e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    store.updateRole({ ...role, enabled: true });
                  }
                },
                title: t('reopenRoleTitle', { name: role.name || t('unnamedRole') }),
              },
              h('span', { style: { opacity: 0.72, display: 'inline-flex' } }, h(RoleBadge, { name: role.name, accent, size: 18 })),
              h(
                'span',
                { style: { maxWidth: '140px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' } },
                role.name || t('unnamedRole')
              ),
              turnCount > 0 && h(
                'span',
                {
                  style: {
                    fontSize: '10.5px',
                    color: 'var(--mrk-text-3)',
                    padding: '0 5px',
                    borderRadius: '999px',
                    background: 'var(--mrk-surface-2)',
                    border: '1px solid var(--mrk-border)',
                    lineHeight: '16px',
                  },
                },
                `${turnCount}`
              ),
              history.length > 0 && h(
                'button',
                {
                  type: 'button',
                  className: 'mrk-disabled-chip-action',
                  onClick: (e) => {
                    e.stopPropagation();
                    setZoomState({ role, index: sortedIdx >= 0 ? sortedIdx : 0 });
                  },
                  title: t('viewRoleHistory'),
                  'aria-label': t('viewRoleHistoryAria', { name: role.name || t('unnamedRole') }),
                },
                h(DshIcon, { name: 'IconFullscreenOutlineRegular', size: 11, fallback: '⤢' })
              ),
              h(
                'span',
                { style: { color: 'var(--mrk-text-3)', display: 'inline-flex', alignItems: 'center', marginLeft: '1px' } },
                h(DshIcon, { name: 'IconPlusOutlineRegular', size: 11, fallback: '+' })
              )
            );
          }),
          disabledRoles.length > 1 && h(
            'button',
            { type: 'button', className: 'mrk-text-btn', onClick: () => store.enableAllRoles() },
            t('enableAll')
          )
        ),
        h(
          'div',
          {
            key: 'board_area',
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
            ? h(
                'div',
                { style: { flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center' } },
                h(
                  'div',
                  {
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
                  h(
                    'div',
                    { style: { fontSize: '14.5px', fontWeight: 600, color: 'var(--mrk-text)' } },
                    sortedRoles.length === 0 ? t('noRolesConfigured') : t('allRolesDisabled')
                  ),
                  h(
                    'div',
                    { style: { fontSize: '12.5px', color: 'var(--mrk-text-3)', lineHeight: '1.6' } },
                    sortedRoles.length === 0 ? t('noRolesGuide') : t('allRolesDisabledGuide')
                  ),
                  disabledRoles.length > 0 && h(
                    'button',
                    {
                      type: 'button',
                      className: 'mrk-primary-btn',
                      onClick: () => store.enableAllRoles(),
                      style: { marginTop: '4px' },
                    },
                    t('enableAllCount', { count: disabledRoles.length })
                  )
                )
              )
            : layoutMode === 'columns'
              ? h(
                  'div',
                  {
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
                  },
                  activeRoles.map((role) => {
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
                      isDragging: dragRoleId === role.id,
                      catalogGroups,
                      layoutMode,
                      stretchHeight: true,
                      isSingle: activeRoles.length === 1,
                      onDragStart: handleDragStart,
                      onDragOver: handleDragOver,
                      onDrop: (e) => { e.preventDefault(); commitDrag(); },
                      onDragEnd: commitDrag,
                      onUpdate: (u) => store.updateRole(u),
                      onModelChange: (roleId, sel) => store.setRoleModel(roleId, sel),
                      onDelete: (id) => store.deleteRole(id),
                      onZoom: setZoomState,
                      onRetry: (r) => store.retryRole(r, sessionLastUserMsg),
                      onStop: (r) => store.stopRoleStream(activeSessionId, r.id),
                    });
                  })
                )
              : h(
                  'div',
                  {
                    style: {
                      display: 'grid',
                      gridTemplateColumns:
                        activeRoles.length === 1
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
                  },
                  activeRoles.map((role) => {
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
                      isDragging: dragRoleId === role.id,
                      catalogGroups,
                      layoutMode,
                      stretchHeight: gridMetrics.isSingleRow,
                      isSingle: activeRoles.length === 1,
                      onDragStart: handleDragStart,
                      onDragOver: handleDragOver,
                      onDrop: (e) => { e.preventDefault(); commitDrag(); },
                      onDragEnd: commitDrag,
                      onUpdate: (u) => store.updateRole(u),
                      onModelChange: (roleId, sel) => store.setRoleModel(roleId, sel),
                      onDelete: (id) => store.deleteRole(id),
                      onZoom: setZoomState,
                      onRetry: (r) => store.retryRole(r, sessionLastUserMsg),
                      onStop: (r) => store.stopRoleStream(activeSessionId, r.id),
                    });
                  })
                )
        ),
        h(
          'div',
          {
            key: 'composer_area',
            style: {
              flexShrink: 0,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              padding: '8px var(--dsh-composer-side-clearance, 24px) 14px',
              background: 'linear-gradient(to top, var(--mrk-bg) 78%, transparent)',
            },
          },
          h(
            'div',
            {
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
            h(
              'div',
              { style: { display: 'inline-flex', alignItems: 'center', gap: '7px', minWidth: 0, flexWrap: 'wrap' } },
              h('span', {
                className: isCurrentLoading ? 'mrk-pulse-dot' : undefined,
                style: {
                  width: '6px',
                  height: '6px',
                  borderRadius: '50%',
                  background:
                    (selectedModel?.provider || modelInfo?.provider) === ANTIGRAVITY_PROVIDER
                      ? 'var(--mrk-warn)'
                      : 'var(--mrk-brand)',
                  flexShrink: 0,
                },
              }),
              catalogGroups.length > 0
                ? h(
                    'select',
                    {
                      className: 'mrk-model-select',
                      value: selectedModel ? `${selectedModel.provider}::${selectedModel.model}` : '',
                      onChange: (e) => {
                        const val = e.target.value;
                        if (!val) {
                          store.setSelectedModel(null);
                          return;
                        }
                        const sepIdx = val.indexOf('::');
                        if (sepIdx > 0) {
                          store.setSelectedModel({ provider: val.slice(0, sepIdx), model: val.slice(sepIdx + 2) });
                        }
                      },
                      title: t('selectBoardModelTitle'),
                    },
                    h(
                      'option',
                      { value: '' },
                      modelInfo?.model
                        ? t('followDefaultModel', { label: `${modelInfo.provider ? `${modelInfo.provider} / ` : ''}${modelInfo.model}` })
                        : t('followDshDefaultModel')
                    ),
                    renderCatalogOptGroups(catalogGroups)
                  )
                : h(
                    'span',
                    { style: { overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' } },
                    modelInfo?.model
                      ? `${modelInfo.provider ? `${modelInfo.provider} / ` : ''}${modelInfo.model}`
                      : t('followDshDefaultModel')
                  ),
              (selectedModel?.provider || modelInfo?.provider) === ANTIGRAVITY_PROVIDER && h(
                'span',
                {
                  style: {
                    fontSize: '11px',
                    color: 'var(--dsw-alias-state-warn-label, #b45309)',
                    background: 'color-mix(in srgb, #f59e0b 12%, transparent)',
                    border: '1px solid color-mix(in srgb, #f59e0b 28%, transparent)',
                    borderRadius: '999px',
                    padding: '1px 7px',
                    whiteSpace: 'nowrap',
                  },
                },
                t('agentChannelPill')
              )
            ),
            h(
              'span',
              { style: { fontSize: '11.5px', color: 'var(--mrk-text-3)', flexShrink: 0 } },
              currentSummary?.hidden
                ? h(
                    'button',
                    {
                      type: 'button',
                      className: 'mrk-text-btn',
                      onClick: () => store.toggleSummaryHidden(activeSessionId, false),
                    },
                    `★ ${t('summaryTitle')}`
                  )
                : t('composerHint')
            )
          ),
          h(
            'div',
            {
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
                if (isImeComposing(e)) return;
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  handleSend();
                }
              },
              placeholder:
                activeRoles.length === 0
                  ? t('composerPlaceholderEmpty')
                  : t('composerPlaceholder', { count: activeRoles.length }),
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
            isCurrentLoading
              ? h(
                  'button',
                  {
                    type: 'button',
                    className: 'mrk-send-btn',
                    onClick: () => store.stopAllInSession(activeSessionId),
                    'aria-label': t('stopAll'),
                    title: t('stopAllTitle'),
                    style: {
                      display: 'grid',
                      placeItems: 'center',
                      flex: 'none',
                      width: '34px',
                      height: '34px',
                      border: 'none',
                      borderRadius: '999px',
                      background: 'var(--mrk-error)',
                      color: '#ffffff',
                      cursor: 'pointer',
                    },
                  },
                  h(StopIcon, { size: 11 })
                )
              : h(
                  'button',
                  {
                    type: 'button',
                    className: 'mrk-send-btn',
                    onClick: handleSend,
                    disabled: !canSend,
                    'aria-label': t('send'),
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
                  },
                  h(SendIcon)
                )
          )
        )
        ]
      )
    ),
    zoomState && (() => {
      const liveRole = roles.find((r) => r.id === zoomState.role.id) || zoomState.role;
      const zHistory = roleMessages[liveRole.id] || [];
      const zLoading = Boolean(loadingMap[`${activeSessionId}:${liveRole.id}`]);
      const zCanRetry = !zLoading && (zHistory.some((m) => m.role === 'user') || (liveRole.enabled && Boolean(sessionLastUserMsg)));
      return h(RoleZoomModal, {
        role: liveRole,
        roleIndex: zoomState.index,
        history: zHistory,
        isLoading: zLoading,
        canRetry: zCanRetry,
        onRetry: (r) => store.retryRole(r, sessionLastUserMsg),
        onStop: (r) => store.stopRoleStream(activeSessionId, r.id),
        onClose: () => setZoomState(null),
      });
    })(),
    h(ToastBar, { toast, onDismiss: () => store.dismissToast() })
  );
}

module.exports = { MultiRoleKanbanPanel };
