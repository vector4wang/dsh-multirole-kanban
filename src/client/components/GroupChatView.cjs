const React = require('react');
const h = React.createElement;
const { ANTIGRAVITY_PROVIDER } = require('../constants.cjs');
const {
  formatSessionTime,
  getActiveMentionQuery,
  getRoleAccent,
  isImeComposing,
  parseMentions,
} = require('../helpers.cjs');
const { t } = require('../i18n.cjs');
const {
  CopyButton,
  DshIcon,
  MarkdownRender,
  RoleBadge,
  RoleModelSelect,
  SendIcon,
  StopIcon,
  Switch,
  ThinkingIndicator,
  renderCatalogOptGroups,
} = require('./common.cjs');
const { MessageMeta, ReasoningBlock } = require('./MessageItem.cjs');

/**
 * Render user message text with styled inline `@RoleName` mention pills.
 */
function renderTextWithMentions(text, roles) {
  const input = String(text || '');
  if (!input.includes('@') || !roles || roles.length === 0) return input;
  const candidates = roles
    .filter((r) => r && r.name && r.name.trim())
    .map((r, idx) => ({ role: r, name: r.name.trim(), accent: getRoleAccent(r, idx) }))
    .sort((a, b) => b.name.length - a.name.length);

  const nodes = [];
  let cursor = 0;
  let i = 0;
  while (i < input.length) {
    if (input[i] === '@') {
      const after = input.slice(i + 1);
      let matched = null;
      for (const cand of candidates) {
        if (after.startsWith(cand.name)) {
          const nextChar = after[cand.name.length] || '';
          if (!nextChar || /[\s,，.。!！?？:：;；、()（）[\]【】@<>]/.test(nextChar)) {
            matched = cand;
            break;
          }
        }
      }
      if (matched) {
        if (i > cursor) nodes.push(input.slice(cursor, i));
        nodes.push(
          h(
            'span',
            {
              key: `m_${i}`,
              className: 'mrk-mention-chip',
              style: {
                color: matched.accent,
                background: `color-mix(in srgb, ${matched.accent} 16%, var(--mrk-surface))`,
                border: `1px solid color-mix(in srgb, ${matched.accent} 38%, transparent)`,
              },
            },
            `@${matched.name}`
          )
        );
        i += 1 + matched.name.length;
        cursor = i;
        continue;
      }
    }
    i++;
  }
  if (cursor < input.length) nodes.push(input.slice(cursor));
  return nodes.length > 0 ? nodes : input;
}

function GroupChatView({
  sessionId,
  roles,
  groupMessages,
  queueState,
  catalogGroups,
  modelInfo,
  selectedModel,
  membersOpen,
  store,
}) {
  const [input, setInput] = React.useState('');
  const [mentionState, setMentionState] = React.useState(null); // { start, end, query }
  const [mentionIndex, setMentionIndex] = React.useState(0);
  const [showJumpBottom, setShowJumpBottom] = React.useState(false);

  const textareaRef = React.useRef(null);
  const scrollRef = React.useRef(null);
  const pinnedRef = React.useRef(true);

  const sortedRoles = React.useMemo(() => [...roles].sort((a, b) => a.order - b.order), [roles]);
  const activeRoles = React.useMemo(() => sortedRoles.filter((r) => r.enabled), [sortedRoles]);
  const offlineRoles = React.useMemo(() => sortedRoles.filter((r) => !r.enabled), [sortedRoles]);
  const roleIndexById = React.useMemo(() => {
    const map = new Map();
    sortedRoles.forEach((r, i) => map.set(r.id, i));
    return map;
  }, [sortedRoles]);

  const roleSpeakCounts = React.useMemo(() => {
    const counts = new Map();
    for (const m of groupMessages) {
      if (m?.role === 'assistant' && m.roleId) {
        counts.set(m.roleId, (counts.get(m.roleId) || 0) + 1);
      }
    }
    return counts;
  }, [groupMessages]);

  const mentionCandidates = React.useMemo(() => {
    if (!mentionState) return [];
    const q = mentionState.query.trim().toLowerCase();
    const list = sortedRoles.filter((r) => r.enabled);
    const pool = list.length > 0 ? list : sortedRoles;
    if (!q) return pool;
    return pool.filter((r) => String(r.name || '').toLowerCase().includes(q));
  }, [mentionState, sortedRoles]);

  const draftMentions = React.useMemo(
    () => parseMentions(input, sortedRoles),
    [input, sortedRoles]
  );

  const activeSpeakerId = queueState?.activeRoleId || null;
  const waitingRoleIds = queueState?.waitingRoleIds || [];
  const isQueueRunning = Boolean(activeSpeakerId || waitingRoleIds.length > 0);
  const activeSpeakerRole = activeSpeakerId ? sortedRoles.find((r) => r.id === activeSpeakerId) : null;
  const waitingRoleNames = waitingRoleIds
    .map((id) => sortedRoles.find((r) => r.id === id)?.name)
    .filter(Boolean);

  const lastMsg = groupMessages[groupMessages.length - 1];
  const lastContentLen = lastMsg?.content?.length || 0;
  const lastReasoningLen = lastMsg?.reasoning?.length || 0;

  const handleScroll = React.useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;
    const nearBottom = el.scrollHeight - el.scrollTop - el.clientHeight < 80;
    pinnedRef.current = nearBottom;
    setShowJumpBottom(!nearBottom);
  }, []);

  React.useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    if (pinnedRef.current) {
      el.scrollTop = el.scrollHeight;
      setShowJumpBottom(false);
    }
  }, [groupMessages.length, lastContentLen, lastReasoningLen, activeSpeakerId]);

  const scrollToLatest = React.useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;
    el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' });
    pinnedRef.current = true;
    setShowJumpBottom(false);
  }, []);

  // Reset mention menu when switching session
  React.useEffect(() => {
    setMentionState(null);
    setMentionIndex(0);
    pinnedRef.current = true;
    setShowJumpBottom(false);
  }, [sessionId]);

  function resizeTextarea(el) {
    if (!el) return;
    el.style.height = '24px';
    el.style.height = `${Math.min(el.scrollHeight, 148)}px`;
  }

  function updateMentionFromInput(value, cursorPos) {
    const q = getActiveMentionQuery(value, cursorPos);
    setMentionState(q);
    if (q) setMentionIndex(0);
  }

  function insertMentionRole(role) {
    if (!role?.name) return;
    const el = textareaRef.current;
    const token = `@${role.name} `;
    if (mentionState) {
      const before = input.slice(0, mentionState.start);
      const after = input.slice(mentionState.end);
      const next = before + token + after;
      const nextPos = before.length + token.length;
      setInput(next);
      setMentionState(null);
      setTimeout(() => {
        if (el) {
          el.focus();
          el.setSelectionRange(nextPos, nextPos);
          resizeTextarea(el);
        }
      }, 0);
      return;
    }
    const prefix = input && !/\s$/.test(input) ? `${input} ` : input;
    const next = `${prefix}${token}`;
    setInput(next);
    setTimeout(() => {
      if (el) {
        el.focus();
        el.setSelectionRange(next.length, next.length);
        resizeTextarea(el);
      }
    }, 0);
  }

  function handleSend() {
    const trimmed = input.trim();
    if (!trimmed) return;
    const result = store.sendGroupMessage(trimmed);
    if (!result?.sent) return;
    setInput('');
    setMentionState(null);
    pinnedRef.current = true;
    if (textareaRef.current) {
      textareaRef.current.style.height = '24px';
    }
    if (result.mentioned.length === 0) {
      store.showToast(t('groupClearChatTip'), null, null, 2400);
    }
  }

  function handleSpeakNow(role) {
    pinnedRef.current = true;
    store.triggerGroupRoles(sessionId, [role.id]);
  }

  function handleDiscussAll() {
    if (activeRoles.length === 0) {
      store.showToast(t('groupNoEnabledMembers'));
      return;
    }
    pinnedRef.current = true;
    store.triggerGroupRoles(sessionId, activeRoles.map((r) => r.id));
  }

  const canSend = Boolean(input.trim());

  return h(
    'div',
    { className: 'mrk-gc-shell' },
    // Center chat timeline + floating composer
    h(
      'div',
      { className: 'mrk-gc-main' },
      h(
        'div',
        { ref: scrollRef, onScroll: handleScroll, className: 'mrk-gc-timeline mrk-scroll' },
        h(
          'div',
          { className: 'mrk-gc-lane' },
          groupMessages.length === 0
            ? h(
                'div',
                { className: 'mrk-gc-empty' },
                sortedRoles.length > 0 && h(
                  'div',
                  { className: 'mrk-gc-avatar-stack' },
                  (activeRoles.length > 0 ? activeRoles : sortedRoles).slice(0, 6).map((r, i) =>
                    h(RoleBadge, { key: r.id, name: r.name, accent: getRoleAccent(r, roleIndexById.get(r.id) ?? i), size: 36 })
                  )
                ),
                h('div', { style: { fontSize: '16px', fontWeight: 650, color: 'var(--mrk-text)' } }, t('groupEmptyTitle')),
                h('div', { style: { fontSize: '13px', color: 'var(--mrk-text-2)', lineHeight: 1.65, maxWidth: '460px' } }, t('groupEmptySubtitle')),
                activeRoles.length > 0 && h(
                  'div',
                  { style: { display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px', marginTop: '4px' } },
                  h('span', { style: { fontSize: '11.5px', color: 'var(--mrk-text-3)' } }, t('groupEmptyPickStarter')),
                  h(
                    'div',
                    { style: { display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: '6px' } },
                    activeRoles.map((r, i) => {
                      const accent = getRoleAccent(r, roleIndexById.get(r.id) ?? i);
                      return h(
                        'button',
                        {
                          key: r.id,
                          type: 'button',
                          className: 'mrk-gc-invite-chip',
                          onClick: () => insertMentionRole(r),
                          style: { height: '28px', padding: '0 10px 0 6px', fontSize: '12px' },
                        },
                        h(RoleBadge, { name: r.name, accent, size: 18 }),
                        `@${r.name}`
                      );
                    })
                  )
                )
              )
            : groupMessages.map((msg, idx) => {
                if (msg.role === 'user') {
                  const isLastUserUnanswered =
                    idx === groupMessages.length - 1 &&
                    !isQueueRunning &&
                    activeRoles.length > 0;
                  return h(
                    'div',
                    { key: msg.id || `u_${idx}`, className: 'mrk-gc-msg mrk-gc-user-wrap' },
                    h(
                      'div',
                      { className: 'mrk-gc-user-bubble' },
                      renderTextWithMentions(msg.content, sortedRoles)
                    ),
                    isLastUserUnanswered && h(
                      'div',
                      { className: 'mrk-gc-invite-row' },
                      h('span', null, t('groupInviteHint')),
                      activeRoles.slice(0, 6).map((r, i) => {
                        const accent = getRoleAccent(r, roleIndexById.get(r.id) ?? i);
                        return h(
                          'button',
                          {
                            key: r.id,
                            type: 'button',
                            className: 'mrk-gc-invite-chip',
                            onClick: () => handleSpeakNow(r),
                            title: t('groupSpeakNowTitle', { name: r.name }),
                          },
                          h(RoleBadge, { name: r.name, accent, size: 16 }),
                          r.name
                        );
                      })
                    )
                  );
                }

                const roleObj = sortedRoles.find((r) => r.id === msg.roleId) || { id: msg.roleId, name: msg.roleName };
                const accent = getRoleAccent(roleObj, roleIndexById.get(msg.roleId) ?? idx);
                const isStreamingThis = Boolean(msg.streamingId);
                const hasReasoning = Boolean(msg.reasoning && msg.reasoning.trim());
                const isPendingEmpty = isStreamingThis && !msg.content;

                return h(
                  'div',
                  {
                    key: msg.id || `a_${idx}`,
                    className: 'mrk-gc-msg mrk-gc-ai-row',
                    style: { '--gc-accent': accent },
                  },
                  h(
                    'div',
                    { className: 'mrk-gc-avatar-wrap', 'data-speaking': isStreamingThis ? 'true' : 'false' },
                    h(RoleBadge, { name: msg.roleName || roleObj.name, accent, size: 32 })
                  ),
                  h(
                    'div',
                    { className: 'mrk-gc-ai-body' },
                    h(
                      'div',
                      { className: 'mrk-gc-ai-head' },
                      h('span', { className: 'mrk-gc-ai-name' }, msg.roleName || t('unnamedRole')),
                      msg.timestamp && h('span', { className: 'mrk-gc-ai-time' }, formatSessionTime(msg.timestamp)),
                      msg.model && h('span', { className: 'mrk-pill' }, msg.model),
                      isStreamingThis && h(
                        'span',
                        {
                          style: {
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '5px',
                            fontSize: '11px',
                            fontWeight: 550,
                            color: accent,
                            fontVariantNumeric: 'tabular-nums',
                          },
                        },
                        h('span', { className: 'mrk-pulse-dot', style: { background: accent } }),
                        msg.content
                          ? `${t('generating')} · ${msg.content.length}`
                          : (msg.reasoning ? `${t('reasoningStreaming')} · ${msg.reasoning.length}` : t('thinking'))
                      )
                    ),
                    h(
                      'div',
                      {
                        className: 'mrk-gc-ai-card',
                        'data-streaming': isStreamingThis ? 'true' : 'false',
                        'data-error': msg.error ? 'true' : 'false',
                      },
                      hasReasoning && h(ReasoningBlock, { text: msg.reasoning, streaming: isStreamingThis && !msg.content }),
                      isPendingEmpty
                        ? (!hasReasoning && h(ThinkingIndicator, { accent }))
                        : h(MarkdownRender, { text: msg.content, streaming: isStreamingThis }),
                      !isStreamingThis && h(MessageMeta, { msg }),
                      h(
                        'div',
                        { className: 'mrk-gc-ai-actions' },
                        isStreamingThis
                          ? h(
                              'button',
                              {
                                type: 'button',
                                className: 'mrk-icon-btn mrk-icon-btn-danger',
                                onClick: () => store.stopGroupQueue(sessionId),
                                title: t('groupStopTurnTitle'),
                                'aria-label': t('groupStopTurnTitle'),
                                style: { width: '24px', height: '24px', color: 'var(--mrk-error)' },
                              },
                              h(StopIcon, { size: 9 })
                            )
                          : [
                              !msg.error && msg.content && h(CopyButton, { key: 'copy', text: msg.content }),
                              h(
                                'button',
                                {
                                  key: 'retry',
                                  type: 'button',
                                  className: 'mrk-icon-btn',
                                  onClick: () => store.retryGroupMessage(sessionId, msg.id),
                                  title: t('groupRetryTurnTitle'),
                                  'aria-label': t('groupRetryTurnTitle'),
                                  style: { width: '24px', height: '24px' },
                                },
                                h(DshIcon, { name: 'IconRefreshOutlineRegular', size: 13, fallback: '↻' })
                              ),
                            ]
                      )
                    )
                  )
                );
              })
        )
      ),
      showJumpBottom && h(
        'button',
        { type: 'button', className: 'mrk-gc-jump', onClick: scrollToLatest },
        `↓ ${t('groupLatestBtn')}`
      ),
      // Bottom composer area
      h(
        'div',
        { className: 'mrk-gc-composer-area' },
        isQueueRunning && h(
          'div',
          { className: 'mrk-gc-queue-bar' },
          h('span', { className: 'mrk-pulse-dot', style: { background: 'var(--mrk-brand)' } }),
          h(
            'div',
            { style: { flex: 1, minWidth: 0, display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '8px' } },
            activeSpeakerRole && h(
              'strong',
              { style: { color: 'var(--mrk-text)', fontWeight: 600 } },
              t('groupTypingStatus', { name: activeSpeakerRole.name })
            ),
            waitingRoleNames.length > 0 && h(
              'span',
              { style: { color: 'var(--mrk-text-3)' } },
              t('groupWaitingList', { names: waitingRoleNames.join(' → ') })
            )
          ),
          h(
            'button',
            {
              type: 'button',
              className: 'mrk-stop-btn',
              onClick: () => store.stopGroupQueue(sessionId),
              style: { height: '24px', padding: '0 9px', fontSize: '11.5px' },
            },
            h(StopIcon, { size: 8 }),
            t('groupStopQueue')
          )
        ),
        h(
          'div',
          { className: 'mrk-gc-composer-wrap' },
          // @ mention autocomplete popover
          mentionState && mentionCandidates.length > 0 && h(
            'div',
            { className: 'mrk-mention-popover mrk-scroll', role: 'listbox' },
            mentionCandidates.map((r, i) => {
              const accent = getRoleAccent(r, roleIndexById.get(r.id) ?? i);
              return h(
                'button',
                {
                  key: r.id,
                  type: 'button',
                  role: 'option',
                  'aria-selected': i === mentionIndex,
                  'data-active': i === mentionIndex ? 'true' : 'false',
                  className: 'mrk-mention-option',
                  onMouseEnter: () => setMentionIndex(i),
                  onMouseDown: (e) => {
                    e.preventDefault();
                    insertMentionRole(r);
                  },
                },
                h(RoleBadge, { name: r.name, accent, size: 22 }),
                h('span', { style: { fontWeight: 600, flex: 1 } }, r.name),
                r.model && h('span', { className: 'mrk-pill' }, r.model)
              );
            })
          ),
          // Composer meta bar
          h(
            'div',
            {
              style: {
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '10px',
                padding: '0 8px 6px',
                fontSize: '12px',
                color: 'var(--mrk-text-2)',
                flexWrap: 'wrap',
              },
            },
            h(
              'div',
              { style: { display: 'inline-flex', alignItems: 'center', gap: '7px', minWidth: 0, flexWrap: 'wrap' } },
              h('span', {
                className: isQueueRunning ? 'mrk-pulse-dot' : undefined,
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
                    null,
                    modelInfo?.model
                      ? `${modelInfo.provider ? `${modelInfo.provider} / ` : ''}${modelInfo.model}`
                      : t('followDshDefaultModel')
                  ),
              draftMentions.length > 0 && h(
                'span',
                { className: 'mrk-pill', style: { color: 'var(--mrk-brand)', borderColor: 'color-mix(in srgb, var(--mrk-brand) 30%, transparent)' } },
                `${t('groupQueueWillReply')}${draftMentions.map((r) => r.name).join(' → ')}`
              )
            ),
            h('span', { style: { fontSize: '11.5px', color: 'var(--mrk-text-3)', flexShrink: 0 } }, t('groupComposerHint'))
          ),
          // Input card
          h(
            'div',
            {
              className: 'mrk-composer',
              style: {
                display: 'flex',
                alignItems: 'flex-end',
                gap: '8px',
                padding: '9px 10px 9px 12px',
                borderRadius: 'var(--dsw-radius-panel, 20px)',
                background: 'var(--dsw-specific-input-major, var(--mrk-surface))',
                boxShadow: 'var(--dsw-elevation-soft, 0 4px 16px rgba(15, 23, 42, 0.06))',
                fontSize: 'var(--dsh-content-font-size, 14px)',
                lineHeight: 'calc(24px + var(--dsh-content-font-delta, 0px))',
              },
            },
            h(
              'button',
              {
                type: 'button',
                className: 'mrk-icon-btn',
                title: t('groupComposerPlaceholder'),
                'aria-label': '@',
                onClick: () => {
                  const el = textareaRef.current;
                  const next = input + (input && !/\s$/.test(input) ? ' @' : '@');
                  setInput(next);
                  setMentionState({ start: next.length - 1, end: next.length, query: '' });
                  setMentionIndex(0);
                  setTimeout(() => {
                    if (el) {
                      el.focus();
                      el.setSelectionRange(next.length, next.length);
                    }
                  }, 0);
                },
                style: { width: '32px', height: '32px', fontSize: '15px', fontWeight: 700, color: 'var(--mrk-brand)' },
              },
              '@'
            ),
            h('textarea', {
              ref: textareaRef,
              className: 'mrk-scroll',
              value: input,
              onChange: (e) => {
                const val = e.target.value;
                setInput(val);
                resizeTextarea(e.target);
                updateMentionFromInput(val, e.target.selectionStart);
              },
              onClick: (e) => updateMentionFromInput(e.target.value, e.target.selectionStart),
              onKeyDown: (e) => {
                if (isImeComposing(e)) return;
                if (mentionState && mentionCandidates.length > 0) {
                  if (e.key === 'ArrowDown') {
                    e.preventDefault();
                    setMentionIndex((i) => (i + 1) % mentionCandidates.length);
                    return;
                  }
                  if (e.key === 'ArrowUp') {
                    e.preventDefault();
                    setMentionIndex((i) => (i - 1 + mentionCandidates.length) % mentionCandidates.length);
                    return;
                  }
                  if (e.key === 'Enter' || e.key === 'Tab') {
                    e.preventDefault();
                    insertMentionRole(mentionCandidates[mentionIndex] || mentionCandidates[0]);
                    return;
                  }
                  if (e.key === 'Escape') {
                    e.preventDefault();
                    setMentionState(null);
                    return;
                  }
                }
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  handleSend();
                }
              },
              placeholder: t('groupComposerPlaceholder'),
              rows: 1,
              style: {
                flex: 1,
                height: '24px',
                minHeight: '24px',
                maxHeight: '148px',
                margin: '4px 0',
                padding: '0',
                border: 'none',
                outline: 'none',
                background: 'transparent',
                fontFamily: 'inherit',
                fontSize: 'inherit',
                lineHeight: 'inherit',
                color: 'var(--mrk-text)',
                caretColor: 'var(--mrk-brand)',
                resize: 'none',
                overflowY: 'auto',
              },
            }),
            h(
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
      )
    ),
    // Right-hand Members Drawer
    membersOpen && h(
      'aside',
      { className: 'mrk-gc-members', 'aria-label': t('groupMembers') },
      h(
        'div',
        { className: 'mrk-gc-members-head' },
        h(
          'div',
          { style: { minWidth: 0 } },
          h('div', { style: { fontSize: '13px', fontWeight: 650, color: 'var(--mrk-text)' } }, t('groupMembers')),
          h(
            'div',
            { style: { fontSize: '11px', color: 'var(--mrk-text-3)', marginTop: '1px' } },
            t('groupMembersCount', { active: activeRoles.length, total: sortedRoles.length })
          )
        ),
        activeRoles.length > 0 && h(
          'button',
          {
            type: 'button',
            className: 'mrk-mini-pill-btn',
            onClick: handleDiscussAll,
            title: t('groupDiscussAllTitle'),
            style: {
              height: '25px',
              padding: '0 9px',
              color: 'var(--mrk-brand)',
              borderColor: 'color-mix(in srgb, var(--mrk-brand) 30%, transparent)',
              background: 'color-mix(in srgb, var(--mrk-brand) 7%, var(--mrk-surface))',
            },
          },
          t('groupDiscussAll')
        )
      ),
      h(
        'div',
        {
          className: 'mrk-scroll',
          style: { flex: 1, overflowY: 'auto', padding: '10px 8px', display: 'flex', flexDirection: 'column', gap: '4px' },
        },
        activeRoles.map((role, i) => {
          const accent = getRoleAccent(role, roleIndexById.get(role.id) ?? i);
          const isSpeaking = activeSpeakerId === role.id;
          const queuePos = waitingRoleIds.indexOf(role.id);
          const spokeCount = roleSpeakCounts.get(role.id) || 0;
          const statusText = isSpeaking
            ? t('groupTypingStatus', { name: '' }).trim()
            : queuePos >= 0
              ? t('groupQueuedStatus', { n: queuePos + 1 })
              : spokeCount > 0
                ? t('groupSpokeCount', { count: spokeCount })
                : (role.model || '');

          return h(
            'div',
            {
              key: role.id,
              className: 'mrk-gc-member-card',
              'data-speaking': isSpeaking ? 'true' : 'false',
              style: { '--gc-accent': accent, flexDirection: 'column', alignItems: 'stretch', gap: '6px' },
            },
            h(
              'div',
              { style: { display: 'flex', alignItems: 'center', gap: '9px' } },
              h(
                'div',
                { className: 'mrk-gc-avatar-wrap', 'data-speaking': isSpeaking ? 'true' : 'false', style: { marginTop: 0, padding: '1.5px' } },
                h(RoleBadge, { name: role.name, accent, size: 28 })
              ),
              h(
                'div',
                { style: { flex: 1, minWidth: 0 } },
                h(
                  'div',
                  {
                    style: {
                      fontSize: '12.5px',
                      fontWeight: 600,
                      color: 'var(--mrk-text)',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                    },
                  },
                  role.name || t('unnamedRole')
                ),
                (isSpeaking || queuePos >= 0 || spokeCount > 0) && h(
                  'div',
                  {
                    style: {
                      fontSize: '10.5px',
                      color: isSpeaking ? accent : (queuePos >= 0 ? 'var(--mrk-brand)' : 'var(--mrk-text-3)'),
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                      marginTop: '1px',
                    },
                  },
                  statusText
                )
              ),
              h(
                'div',
                { className: 'mrk-gc-member-actions' },
                h(
                  'button',
                  {
                    type: 'button',
                    className: 'mrk-mini-pill-btn',
                    onClick: () => insertMentionRole(role),
                    title: t('groupMentionBtnTitle', { name: role.name }),
                  },
                  '@'
                ),
                h(
                  'button',
                  {
                    type: 'button',
                    className: 'mrk-mini-pill-btn',
                    onClick: () => handleSpeakNow(role),
                    title: t('groupSpeakNowTitle', { name: role.name }),
                  },
                  t('groupSpeakNow')
                )
              )
            ),
            h(RoleModelSelect, {
              role,
              catalogGroups,
              compact: true,
              style: { width: '100%', height: '21px', fontSize: '10.5px' },
              onChange: (sel) => store.setRoleModel(role.id, sel),
            })
          );
        }),
        offlineRoles.length > 0 && [
          h(
            'div',
            {
              key: 'off_label',
              style: {
                padding: '12px 10px 4px',
                fontSize: '11px',
                fontWeight: 600,
                color: 'var(--mrk-text-3)',
              },
            },
            t('groupOfflineMembers', { count: offlineRoles.length })
          ),
          ...offlineRoles.map((role, i) => {
            const accent = getRoleAccent(role, roleIndexById.get(role.id) ?? i);
            return h(
              'div',
              {
                key: role.id,
                className: 'mrk-gc-member-card',
                style: { opacity: 0.62 },
              },
              h(RoleBadge, { name: role.name, accent, size: 24 }),
              h(
                'span',
                {
                  style: {
                    flex: 1,
                    fontSize: '12px',
                    color: 'var(--mrk-text-2)',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap',
                  },
                },
                role.name || t('unnamedRole')
              ),
              h(Switch, {
                checked: false,
                accent,
                onChange: () => store.updateRole({ ...role, enabled: true }),
                title: t('enableRoleTitle'),
              })
            );
          }),
        ]
      )
    )
  );
}

module.exports = { GroupChatView };
