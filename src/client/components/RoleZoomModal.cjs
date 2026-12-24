const React = require('react');
const h = React.createElement;
const { getRoleAccent } = require('../helpers.cjs');
const { t } = require('../i18n.cjs');
const { DshIcon, RoleBadge, StopIcon } = require('./common.cjs');
const { MessageItem } = require('./MessageItem.cjs');

function RoleZoomModal({ role, roleIndex, history, isLoading, canRetry, onRetry, onStop, onClose }) {
  const scrollRef = React.useRef(null);
  const pinnedToBottomRef = React.useRef(true);
  const lastMsg = history[history.length - 1];
  const contentLen = lastMsg?.content?.length || 0;
  const reasoningLen = lastMsg?.reasoning?.length || 0;

  React.useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const handleScroll = React.useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;
    pinnedToBottomRef.current = el.scrollHeight - el.scrollTop - el.clientHeight < 64;
  }, []);

  React.useEffect(() => {
    if (scrollRef.current && pinnedToBottomRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [history.length, contentLen, reasoningLen, isLoading]);

  if (!role) return null;
  const accent = getRoleAccent(role, roleIndex);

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
        WebkitBackdropFilter: 'blur(6px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '28px',
      },
    },
    h(
      'div',
      {
        className: 'mrk-modal-panel',
        onClick: (e) => e.stopPropagation(),
        role: 'dialog',
        'aria-modal': 'true',
        'aria-label': role.name || t('unnamedRole'),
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
      h(
        'div',
        {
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
        h(
          'div',
          { style: { flex: 1, minWidth: 0 } },
          h(
            'div',
            {
              style: {
                fontWeight: 600,
                fontSize: '15px',
                color: 'var(--mrk-text)',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
              },
            },
            role.name || t('unnamedRole'),
            role.model && h('span', { className: 'mrk-pill' }, `${role.provider ? role.provider + ' / ' : ''}${role.model}`)
          ),
          h(
            'div',
            { style: { fontSize: '12px', color: 'var(--mrk-text-3)', marginTop: '1px' } },
            t('turnsCount', { count: Math.ceil(history.length / 2) })
          )
        ),
        isLoading && onStop && h(
          'button',
          {
            type: 'button',
            className: 'mrk-stop-btn',
            onClick: () => onStop(role),
            title: t('stopRoleTitle'),
          },
          h(StopIcon, { size: 9 }),
          t('stop')
        ),
        isLoading && h(
          'span',
          {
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
          t('generating')
        ),
        canRetry && onRetry && h(
          'button',
          {
            type: 'button',
            className: 'mrk-icon-btn mrk-icon-btn-bordered',
            onClick: () => onRetry(role),
            title: t('retryLast'),
            'aria-label': t('retryLast'),
            style: { width: '30px', height: '30px' },
          },
          h(DshIcon, { name: 'IconRefreshOutlineRegular', size: 15, fallback: '↻' })
        ),
        h(
          'button',
          {
            type: 'button',
            className: 'mrk-icon-btn',
            onClick: onClose,
            title: t('closeEsc'),
            'aria-label': t('close'),
            style: { width: '30px', height: '30px' },
          },
          h(DshIcon, { name: 'IconCloseOutlineRegular', size: 16, fallback: '×' })
        )
      ),
      h(
        'div',
        {
          ref: scrollRef,
          onScroll: handleScroll,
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
          ? h(
              'div',
              {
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
              h('span', null, t('noMessagesYet'))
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

module.exports = { RoleZoomModal };
