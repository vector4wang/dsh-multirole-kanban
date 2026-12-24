const React = require('react');
const h = React.createElement;
const { formatCount, formatDuration } = require('../helpers.cjs');
const { t } = require('../i18n.cjs');
const { CopyButton, MarkdownRender, ThinkingIndicator } = require('./common.cjs');

function ReasoningBlock({ text, streaming }) {
  const [open, setOpen] = React.useState(Boolean(streaming));
  const bodyRef = React.useRef(null);
  const pinnedRef = React.useRef(true);

  // Auto-open while thinking without final content; keep user toggle intact once they click
  const userToggledRef = React.useRef(false);
  React.useEffect(() => {
    if (!userToggledRef.current) {
      setOpen(Boolean(streaming));
    }
  }, [streaming]);

  // Keep scrolling reasoning viewport to bottom while streaming (unless user scrolls up)
  React.useEffect(() => {
    const el = bodyRef.current;
    if (open && streaming && el && pinnedRef.current) {
      el.scrollTop = el.scrollHeight;
    }
  }, [text, open, streaming]);

  const handleBodyScroll = React.useCallback(() => {
    const el = bodyRef.current;
    if (!el) return;
    pinnedRef.current = el.scrollHeight - el.scrollTop - el.clientHeight < 36;
  }, []);

  if (!text || !text.trim()) return null;

  return h(
    'div',
    { className: 'mrk-reasoning' },
    h(
      'button',
      {
        type: 'button',
        className: 'mrk-reasoning-toggle',
        onClick: () => {
          userToggledRef.current = true;
          setOpen((v) => !v);
        },
        'aria-expanded': open,
      },
      h('span', { style: { fontSize: '10px', opacity: 0.7 } }, open ? '▾' : '▸'),
      streaming && h('span', { className: 'mrk-pulse-dot', style: { background: 'var(--mrk-brand)' } }),
      h('span', null, streaming ? t('reasoningStreaming') : t('reasoningTitle')),
      h('span', { style: { marginLeft: 'auto', fontSize: '10.5px', color: 'var(--mrk-text-3)', fontVariantNumeric: 'tabular-nums' } }, `${text.length}`)
    ),
    open && h('div', { ref: bodyRef, onScroll: handleBodyScroll, className: 'mrk-reasoning-body mrk-scroll' }, text)
  );
}

function MessageMeta({ msg }) {
  const items = [];
  if (msg.aborted) {
    items.push(h('span', { key: 'aborted', style: { color: 'var(--mrk-warn)' } }, t('stoppedByUser')));
  }
  const dur = formatDuration(msg.durationMs);
  if (dur) items.push(h('span', { key: 'dur' }, dur));
  if (msg.usage && typeof msg.usage === 'object') {
    const u = msg.usage;
    const parts = [];
    if (typeof u.inputTokens === 'number') parts.push(t('statsInput', { n: formatCount(u.inputTokens) }));
    if (typeof u.outputTokens === 'number') parts.push(t('statsOutput', { n: formatCount(u.outputTokens) }));
    if (typeof u.reasoningTokens === 'number' && u.reasoningTokens > 0) {
      parts.push(t('statsReasoning', { n: formatCount(u.reasoningTokens) }));
    }
    if (parts.length > 0) {
      items.push(h('span', { key: 'usage' }, `${parts.join(' · ')} ${t('tokensLabel')}`));
    }
  }
  if (msg.model) {
    items.push(h('span', { key: 'model', style: { marginLeft: 'auto', opacity: 0.85 } }, msg.model));
  }
  if (items.length === 0) return null;
  return h('div', { className: 'mrk-msg-meta' }, items);
}

function MessageItem({ msg, isLast, isLoading, accent, isModal }) {
  const isUser = msg.role === 'user';
  const isStreamingThis = isLoading && isLast;
  const hasReasoning = Boolean(msg.reasoning && msg.reasoning.trim());
  const isPendingEmpty = !isUser && !msg.content && isStreamingThis;

  if (isUser) {
    return h(
      'div',
      { className: 'mrk-msg-row', style: { display: 'flex', justifyContent: 'flex-end' } },
      h(
        'div',
        {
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
        },
        msg.content
      )
    );
  }

  return h(
    'div',
    {
      className: 'mrk-msg-row',
      style: {
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'flex-start',
        maxWidth: '100%',
      },
    },
    h(
      'div',
      {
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
      hasReasoning && h(ReasoningBlock, { text: msg.reasoning, streaming: isStreamingThis && !msg.content }),
      isPendingEmpty
        ? (!hasReasoning && h(ThinkingIndicator, { accent }))
        : h(MarkdownRender, { text: msg.content, streaming: isStreamingThis }),
      !isStreamingThis && h(MessageMeta, { msg }),
      !isPendingEmpty && !msg.error && msg.content && h(
        'div',
        {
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
        },
        h(CopyButton, { text: msg.content })
      )
    )
  );
}

module.exports = {
  MessageItem,
  ReasoningBlock,
  MessageMeta,
};
