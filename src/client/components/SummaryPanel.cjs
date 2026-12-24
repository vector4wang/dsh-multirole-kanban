const React = require('react');
const h = React.createElement;
const { t } = require('../i18n.cjs');
const { CopyButton, DshIcon, MarkdownRender, StopIcon, ThinkingIndicator } = require('./common.cjs');
const { MessageMeta, ReasoningBlock } = require('./MessageItem.cjs');

function SummaryPanel({ summary, isLoading, onRefresh, onStop, onToggleHidden, onClear }) {
  if (!summary || summary.hidden) return null;

  const hasReasoning = Boolean(summary.reasoning && summary.reasoning.trim());

  return h(
    'section',
    { className: 'mrk-summary-card', 'aria-label': t('summaryTitle') },
    h(
      'div',
      {
        style: {
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
          padding: '8px 14px',
          borderBottom: '1px solid var(--mrk-border)',
          background: 'color-mix(in srgb, var(--mrk-brand) 6%, var(--mrk-surface))',
        },
      },
      h(
        'span',
        {
          style: {
            width: '22px',
            height: '22px',
            borderRadius: '6px',
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            background: 'color-mix(in srgb, var(--mrk-brand) 16%, transparent)',
            color: 'var(--mrk-brand)',
            fontSize: '12px',
            fontWeight: 700,
          },
        },
        '★'
      ),
      h(
        'span',
        { style: { fontSize: '13px', fontWeight: 600, color: 'var(--mrk-text)', flex: 1 } },
        t('summaryTitle')
      ),
      isLoading && h(
        'span',
        {
          style: {
            display: 'inline-flex',
            alignItems: 'center',
            gap: '5px',
            fontSize: '11.5px',
            color: 'var(--mrk-brand)',
          },
        },
        h('span', { className: 'mrk-pulse-dot', style: { background: 'var(--mrk-brand)' } }),
        t('summarizing')
      ),
      isLoading && onStop && h(
        'button',
        {
          type: 'button',
          className: 'mrk-stop-btn',
          onClick: onStop,
          style: { height: '24px', padding: '0 8px', fontSize: '11.5px' },
        },
        h(StopIcon, { size: 8 }),
        t('stop')
      ),
      !isLoading && summary.content && !summary.error && h(CopyButton, { text: summary.content }),
      !isLoading && onRefresh && h(
        'button',
        {
          type: 'button',
          className: 'mrk-icon-btn',
          onClick: onRefresh,
          title: t('summaryRefresh'),
          'aria-label': t('summaryRefresh'),
        },
        h(DshIcon, { name: 'IconRefreshOutlineRegular', size: 13, fallback: '↻' })
      ),
      onToggleHidden && h(
        'button',
        {
          type: 'button',
          className: 'mrk-icon-btn',
          onClick: () => onToggleHidden(true),
          title: t('summaryDismiss'),
          'aria-label': t('summaryDismiss'),
        },
        h('span', { style: { fontSize: '13px' } }, '—')
      ),
      onClear && h(
        'button',
        {
          type: 'button',
          className: 'mrk-icon-btn mrk-icon-btn-danger',
          onClick: onClear,
          title: t('summaryDelete'),
          'aria-label': t('summaryDelete'),
        },
        h(DshIcon, { name: 'IconCloseOutlineRegular', size: 13, fallback: '×' })
      )
    ),
    h(
      'div',
      {
        className: 'mrk-scroll',
        style: {
          padding: '12px 16px',
          maxHeight: '260px',
          overflowY: 'auto',
          fontSize: '13px',
          lineHeight: '1.62',
          color: summary.error ? 'var(--mrk-error)' : 'var(--mrk-text)',
        },
      },
      hasReasoning && h(ReasoningBlock, { text: summary.reasoning, streaming: isLoading && !summary.content }),
      isLoading && !summary.content
        ? (!hasReasoning && h(ThinkingIndicator, { accent: 'var(--mrk-brand)', label: t('summarizing') }))
        : h(MarkdownRender, { text: summary.content, streaming: isLoading }),
      !isLoading && h(MessageMeta, { msg: summary })
    )
  );
}

module.exports = { SummaryPanel };
