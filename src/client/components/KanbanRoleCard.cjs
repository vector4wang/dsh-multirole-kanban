const React = require('react');
const h = React.createElement;
const { getRoleAccent } = require('../helpers.cjs');
const { t } = require('../i18n.cjs');
const { DshIcon, RoleBadge, RoleModelSelect, StopIcon, Switch } = require('./common.cjs');
const { MessageItem } = require('./MessageItem.cjs');

function KanbanRoleCard({
  role,
  index,
  history,
  isLoading,
  canRetry,
  isDragging,
  catalogGroups,
  layoutMode,
  stretchHeight,
  isSingle,
  onDragStart,
  onDragOver,
  onDrop,
  onDragEnd,
  onUpdate,
  onModelChange,
  onDelete,
  onZoom,
  onRetry,
  onStop,
}) {
  const scrollRef = React.useRef(null);
  const pinnedRef = React.useRef(true);
  const [showJumpBottom, setShowJumpBottom] = React.useState(false);

  const accent = getRoleAccent(role, index);
  const turnCount = Math.floor(history.filter((m) => m.role === 'assistant').length);
  const lastMsg = history[history.length - 1];
  const needsRetryHighlight =
    !isLoading &&
    lastMsg &&
    lastMsg.role === 'assistant' &&
    (lastMsg.error || lastMsg.aborted || !lastMsg.content || lastMsg.content === t('emptyReply'));

  const handleScroll = React.useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;
    const nearBottom = el.scrollHeight - el.scrollTop - el.clientHeight < 64;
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
  }, [history.length, lastMsg?.content?.length, lastMsg?.reasoning?.length, isLoading]);

  const jumpToBottom = React.useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;
    el.scrollTop = el.scrollHeight;
    pinnedRef.current = true;
    setShowJumpBottom(false);
  }, []);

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

  return h(
    'div',
    {
      className: 'mrk-card',
      'data-dragging': isDragging ? 'true' : 'false',
      onDragOver: (e) => onDragOver(e, role.id),
      onDrop: (e) => onDrop(e, role.id),
      onDragEnd,
      style: cardStyle,
    },
    h('div', {
      style: {
        height: '2.5px',
        background: role.enabled ? accent : 'var(--mrk-border-strong)',
        opacity: role.enabled ? 0.9 : 0.45,
        flexShrink: 0,
      },
    }),
    h(
      'div',
      {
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
      h(
        'span',
        {
          className: 'mrk-drag-handle',
          title: t('dragOrderTitle'),
          style: { color: 'var(--mrk-text-3)', display: 'inline-flex', alignItems: 'center', userSelect: 'none' },
        },
        h(DshIcon, { name: 'IconDragHandleOutlineRegular', size: 14, fallback: '⋮⋮' })
      ),
      h(RoleBadge, { name: role.name, accent, size: 24 }),
      h(
        'div',
        { style: { flex: 1, minWidth: 0, display: 'flex', alignItems: 'center', gap: '6px' } },
        h(
          'span',
          {
            title: role.name || t('unnamedRole'),
            style: {
              fontWeight: 600,
              fontSize: '13.5px',
              color: 'var(--mrk-text)',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
            },
          },
          role.name || t('unnamedRole')
        ),
        onModelChange && h(RoleModelSelect, {
          role,
          catalogGroups,
          compact: true,
          style: { maxWidth: '116px', flexShrink: 1, minWidth: 0 },
          onChange: (sel) => onModelChange(role.id, sel),
        }),
        isLoading
          ? h(
              'span',
              {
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
              t('generating')
            )
          : turnCount > 0 && h(
              'span',
              {
                style: {
                  padding: '1px 6px',
                  borderRadius: '999px',
                  fontSize: '11px',
                  color: 'var(--mrk-text-3)',
                  background: 'var(--mrk-surface-2)',
                  border: '1px solid var(--mrk-border)',
                  flexShrink: 0,
                },
              },
              `${turnCount}`
            )
      ),
      isLoading && onStop && h(
        'button',
        {
          type: 'button',
          className: 'mrk-icon-btn mrk-icon-btn-danger',
          onClick: (e) => {
            e.stopPropagation();
            onStop(role);
          },
          title: t('stopRoleTitle'),
          'aria-label': t('stopRoleTitle'),
          style: { color: 'var(--mrk-error)' },
        },
        h(StopIcon, { size: 9 })
      ),
      canRetry && onRetry && h(
        'button',
        {
          type: 'button',
          className: 'mrk-icon-btn',
          onClick: (e) => {
            e.stopPropagation();
            onRetry(role);
          },
          title: t('retryLast'),
          'aria-label': t('retryLast'),
          style: needsRetryHighlight
            ? {
                color: accent,
                background: `color-mix(in srgb, ${accent} 12%, transparent)`,
                borderColor: `color-mix(in srgb, ${accent} 28%, transparent)`,
              }
            : undefined,
        },
        h(DshIcon, { name: 'IconRefreshOutlineRegular', size: 14, fallback: '↻' })
      ),
      hasContent && onZoom && h(
        'button',
        {
          type: 'button',
          className: 'mrk-icon-btn',
          onClick: () => onZoom({ role, index }),
          title: t('zoomView'),
          'aria-label': t('zoomView'),
        },
        h(DshIcon, { name: 'IconFullscreenOutlineRegular', size: 14, fallback: '⤢' })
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
        h(DshIcon, { name: 'IconCloseOutlineRegular', size: 14, fallback: '×' })
      )
    ),
    hasContent && h(
      'div',
      { style: { position: 'relative', flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column' } },
      h(
        'div',
        {
          ref: scrollRef,
          onScroll: handleScroll,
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
      ),
      showJumpBottom && isLoading && h(
        'button',
        {
          type: 'button',
          className: 'mrk-jump-bottom',
          onClick: jumpToBottom,
        },
        `↓ ${t('scrollToBottom')}`
      )
    )
  );
}

module.exports = { KanbanRoleCard };
