function copyText(text) {
  if (!text) return Promise.resolve(false);
  if (typeof navigator !== 'undefined' && navigator.clipboard && navigator.clipboard.writeText) {
    return navigator.clipboard.writeText(text).then(() => true).catch(() => fallbackCopy(text));
  }
  return Promise.resolve(fallbackCopy(text));
}

function fallbackCopy(text) {
  try {
    if (typeof document === 'undefined') return false;
    const el = document.createElement('textarea');
    el.value = text;
    el.setAttribute('readonly', '');
    el.style.position = 'fixed';
    el.style.top = '-9999px';
    el.style.opacity = '0';
    document.body.appendChild(el);
    el.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(el);
    return Boolean(ok);
  } catch {
    return false;
  }
}

function sanitizeFilename(name) {
  const clean = String(name || 'kanban-export')
    .replace(/[\\/:*?"<>|]+/g, '-')
    .replace(/\s+/g, '_')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
  return clean || 'kanban-export';
}

function triggerDownload(filename, content, mimeType = 'text/markdown;charset=utf-8') {
  if (typeof document === 'undefined' || typeof Blob === 'undefined' || typeof URL === 'undefined') {
    return false;
  }
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return true;
}

function exportSessionToMarkdown(session, roles, roleMessages, summary, options = {}) {
  const title = session?.title || options.untitledLabel || 'Multi-Role Kanban';
  const exportedAt = new Date().toISOString().replace('T', ' ').slice(0, 19);
  const lines = [];
  lines.push(`# ${title}`);
  lines.push('');
  lines.push(`> Exported: ${exportedAt}`);
  lines.push('');

  if (summary && summary.content && !summary.error) {
    lines.push(`## ${options.summaryLabel || 'Moderator Synthesis'}`);
    if (summary.model) {
      lines.push(`> Model: \`${summary.provider ? summary.provider + ' / ' : ''}${summary.model}\``);
    }
    lines.push('');
    lines.push(summary.content.trim());
    lines.push('');
    lines.push('---');
    lines.push('');
  }

  const orderedRoles = [...(roles || [])].sort((a, b) => (a.order || 0) - (b.order || 0));
  const includedIds = new Set();

  function appendRoleSection(name, modelLabel, list) {
    if (!Array.isArray(list) || list.length === 0) return;
    lines.push(`## ${name}${modelLabel ? ` (${modelLabel})` : ''}`);
    lines.push('');
    for (const msg of list) {
      if (!msg) continue;
      if (msg.role === 'user') {
        lines.push(`### ${options.userLabel || 'User'}`);
        lines.push('');
        lines.push(String(msg.content || '').trim());
        lines.push('');
      } else {
        lines.push(`### ${name}`);
        lines.push('');
        if (msg.reasoning && msg.reasoning.trim()) {
          lines.push('<details>');
          lines.push(`<summary>${options.reasoningLabel || 'Reasoning'}</summary>`);
          lines.push('');
          lines.push(msg.reasoning.trim());
          lines.push('');
          lines.push('</details>');
          lines.push('');
        }
        lines.push(String(msg.content || '').trim());
        lines.push('');
      }
    }
    lines.push('---');
    lines.push('');
  }

  for (const role of orderedRoles) {
    includedIds.add(role.id);
    const list = roleMessages?.[role.id];
    const modelLabel = role.provider && role.model ? `${role.provider} / ${role.model}` : '';
    appendRoleSection(role.name || 'Role', modelLabel, list);
  }

  for (const [rid, list] of Object.entries(roleMessages || {})) {
    if (includedIds.has(rid)) continue;
    appendRoleSection(rid, '', list);
  }

  return lines.join('\n').trim() + '\n';
}

function buildModeratorPrompt(roles, roleMessages, lastQuestion) {
  const sections = [];
  for (const role of roles || []) {
    const list = roleMessages?.[role.id];
    if (!Array.isArray(list) || list.length === 0) continue;
    let lastAssistant = null;
    for (let i = list.length - 1; i >= 0; i--) {
      if (list[i]?.role === 'assistant' && !list[i].error && list[i].content?.trim()) {
        lastAssistant = list[i];
        break;
      }
    }
    if (!lastAssistant) continue;
    sections.push(`【${role.name || 'Role'}】\n${lastAssistant.content.trim()}`);
  }
  if (sections.length === 0) return null;
  const parts = [];
  if (lastQuestion && String(lastQuestion).trim()) {
    parts.push(`用户问题：\n${String(lastQuestion).trim()}`);
  }
  parts.push(`各角色独立回复：\n\n${sections.join('\n\n---\n\n')}`);
  parts.push('请基于以上回复输出结构化综合总结。');
  return parts.join('\n\n');
}

function exportGroupSessionToMarkdown(session, groupMessages, summary, options = {}) {
  const title = session?.title || options.untitledLabel || 'Group Chat';
  const exportedAt = new Date().toISOString().replace('T', ' ').slice(0, 19);
  const lines = [];
  lines.push(`# ${title}`);
  lines.push('');
  lines.push(`> Mode: ${options.modeLabel || 'Group Chat'} · Exported: ${exportedAt}`);
  lines.push('');

  if (summary && summary.content && !summary.error) {
    lines.push(`## ${options.summaryLabel || 'Moderator Synthesis'}`);
    if (summary.model) {
      lines.push(`> Model: \`${summary.provider ? summary.provider + ' / ' : ''}${summary.model}\``);
    }
    lines.push('');
    lines.push(summary.content.trim());
    lines.push('');
    lines.push('---');
    lines.push('');
  }

  for (const msg of groupMessages || []) {
    if (!msg) continue;
    if (msg.role === 'user') {
      lines.push(`### ${options.userLabel || 'User'}`);
      lines.push('');
      lines.push(String(msg.content || '').trim());
      lines.push('');
    } else {
      const modelLabel = msg.model ? ` (${msg.provider ? msg.provider + ' / ' : ''}${msg.model})` : '';
      lines.push(`### ${msg.roleName || 'Member'}${modelLabel}`);
      lines.push('');
      if (msg.reasoning && msg.reasoning.trim()) {
        lines.push('<details>');
        lines.push(`<summary>${options.reasoningLabel || 'Reasoning'}</summary>`);
        lines.push('');
        lines.push(msg.reasoning.trim());
        lines.push('');
        lines.push('</details>');
        lines.push('');
      }
      lines.push(String(msg.content || '').trim());
      lines.push('');
    }
  }

  return lines.join('\n').trim() + '\n';
}

function buildGroupModeratorPrompt(groupMessages) {
  const sections = [];
  for (const msg of groupMessages || []) {
    if (!msg || msg.error || msg.streamingId || !msg.content?.trim()) continue;
    if (msg.role === 'user') {
      sections.push(`【用户】\n${msg.content.trim()}`);
    } else {
      sections.push(`【${msg.roleName || 'Member'}】\n${msg.content.trim()}`);
    }
  }
  const hasAssistant = (groupMessages || []).some(
    (m) => m?.role === 'assistant' && !m.error && !m.streamingId && m.content?.trim()
  );
  if (!hasAssistant || sections.length === 0) return null;
  return `以下是一场多角色群聊讨论记录：\n\n${sections.join('\n\n---\n\n')}\n\n请基于整场群聊输出结构化综合总结。`;
}

module.exports = {
  copyText,
  sanitizeFilename,
  triggerDownload,
  exportSessionToMarkdown,
  buildModeratorPrompt,
  exportGroupSessionToMarkdown,
  buildGroupModeratorPrompt,
};
