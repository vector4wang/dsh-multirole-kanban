const { ROLE_ACCENTS } = require('./constants.cjs');

function generateId() {
  return `${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 9)}`;
}

function getRoleAccent(role, fallbackIndex = 0) {
  const key = String(role?.name || role?.id || '');
  if (!key) return ROLE_ACCENTS[fallbackIndex % ROLE_ACCENTS.length];
  let hash = 0;
  for (let i = 0; i < key.length; i++) {
    hash = (hash * 31 + key.charCodeAt(i)) >>> 0;
  }
  return ROLE_ACCENTS[hash % ROLE_ACCENTS.length];
}

function getRoleInitial(name, fallback = '角') {
  const clean = String(name || '').trim();
  return clean ? clean.slice(0, 1).toUpperCase() : fallback;
}

function summarizeTitle(text, fallback = '新对话') {
  const clean = String(text || '').replace(/\s+/g, ' ').trim();
  if (!clean) return fallback;
  return clean.length > 20 ? clean.slice(0, 20) + '…' : clean;
}

function formatSessionTime(ts) {
  if (!ts) return '';
  try {
    const d = new Date(ts);
    const now = new Date();
    const pad = (n) => String(n).padStart(2, '0');
    const isToday =
      d.getFullYear() === now.getFullYear() &&
      d.getMonth() === now.getMonth() &&
      d.getDate() === now.getDate();
    if (isToday) return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
    return `${pad(d.getMonth() + 1)}/${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
  } catch {
    return '';
  }
}

function formatDuration(ms) {
  if (typeof ms !== 'number' || !Number.isFinite(ms) || ms < 0) return '';
  if (ms < 1000) return `${Math.round(ms)}ms`;
  const sec = ms / 1000;
  if (sec < 60) return `${sec.toFixed(sec < 10 ? 1 : 0)}s`;
  const m = Math.floor(sec / 60);
  const s = Math.round(sec % 60);
  return `${m}m${s > 0 ? `${s}s` : ''}`;
}

function formatCount(n) {
  if (typeof n !== 'number' || !Number.isFinite(n)) return '0';
  if (n >= 1000) return `${(n / 1000).toFixed(1)}k`;
  return String(Math.round(n));
}

function sortSessions(list) {
  return [...list].sort((a, b) => {
    const aPinned = a.pinned ? 1 : 0;
    const bPinned = b.pinned ? 1 : 0;
    if (aPinned !== bPinned) return bPinned - aPinned;
    const aPinnedAt = a.pinnedAt || a.createdAt || 0;
    const bPinnedAt = b.pinnedAt || b.createdAt || 0;
    if (aPinned && bPinned) return bPinnedAt - aPinnedAt;
    return (b.updatedAt || 0) - (a.updatedAt || 0);
  });
}

function computeGridMetrics(activeCount, boardWidth) {
  if (activeCount <= 1) return { cols: 1, isSingleRow: true };
  const innerW = Math.max(360, (boardWidth || 1200) - 40);
  const minCardW = 360;
  const gap = 16;
  const maxFit = Math.max(1, Math.floor((innerW + gap) / (minCardW + gap)));
  if (activeCount <= maxFit) {
    return { cols: activeCount, isSingleRow: true };
  }
  const rows = Math.ceil(activeCount / maxFit);
  const cols = Math.ceil(activeCount / rows);
  return { cols, isSingleRow: false };
}

function isImeComposing(e) {
  return Boolean(e?.isComposing || e?.nativeEvent?.isComposing || e?.keyCode === 229);
}

function normalizeRole(raw, orderFallback = 0) {
  if (!raw || typeof raw !== 'object') return null;
  const name = typeof raw.name === 'string' ? raw.name.trim() : '';
  const prompt = typeof raw.prompt === 'string' ? raw.prompt : '';
  const provider = typeof raw.provider === 'string' && raw.provider.trim() ? raw.provider.trim() : undefined;
  const model = typeof raw.model === 'string' && raw.model.trim() ? raw.model.trim() : undefined;
  const defaultKey = typeof raw.defaultKey === 'string' && raw.defaultKey.trim() ? raw.defaultKey.trim() : undefined;
  return {
    id: typeof raw.id === 'string' && raw.id.trim() ? raw.id.trim() : generateId(),
    name: name || '未命名角色',
    prompt,
    enabled: raw.enabled !== false,
    order: typeof raw.order === 'number' && Number.isFinite(raw.order) ? raw.order : orderFallback,
    ...(provider && model ? { provider, model } : {}),
    ...(defaultKey ? { defaultKey } : {}),
    ...(raw.isCustomPrompt ? { isCustomPrompt: true } : {}),
  };
}

function validateImportedRoles(parsed) {
  const arr = Array.isArray(parsed)
    ? parsed
    : (parsed && Array.isArray(parsed.roles) ? parsed.roles : null);
  if (!arr || arr.length === 0) return null;
  const seen = new Set();
  const out = [];
  for (let i = 0; i < arr.length; i++) {
    const r = normalizeRole(arr[i], i);
    if (!r) continue;
    // Regenerate colliding IDs safely
    if (seen.has(r.id)) r.id = generateId();
    seen.add(r.id);
    r.order = out.length;
    out.push(r);
  }
  return out.length > 0 ? out : null;
}

function countOrphanMessages(roles, messages) {
  const validRoleIds = new Set((roles || []).map((r) => r.id));
  let count = 0;
  for (const roleMap of Object.values(messages || {})) {
    if (!roleMap || typeof roleMap !== 'object') continue;
    for (const rid of Object.keys(roleMap)) {
      if (!validRoleIds.has(rid)) count++;
    }
  }
  return count;
}

/**
 * Parse `@RoleName` mentions from text in the exact order they appear.
 * Uses longest-name-first matching at each `@` so overlapping names resolve safely.
 * Returns deduplicated array of matched role objects.
 */
function parseMentions(text, roles) {
  const input = String(text || '');
  if (!input.includes('@') || !Array.isArray(roles) || roles.length === 0) return [];
  const candidates = roles
    .filter((r) => r && r.name && r.name.trim())
    .map((r) => ({ role: r, name: r.name.trim() }))
    .sort((a, b) => b.name.length - a.name.length);

  const found = [];
  const seen = new Set();
  for (let i = 0; i < input.length; i++) {
    if (input[i] !== '@') continue;
    const after = input.slice(i + 1);
    for (const cand of candidates) {
      if (after.startsWith(cand.name)) {
        const nextChar = after[cand.name.length] || '';
        // Accept end, whitespace, punctuation, or CJK/symbol boundary after name
        const isBoundary = !nextChar || /[\s,，.。!！?？:：;；、()（）[\]【】@<>]/.test(nextChar);
        if (isBoundary) {
          if (!seen.has(cand.role.id)) {
            seen.add(cand.role.id);
            found.push(cand.role);
          }
          i += cand.name.length;
          break;
        }
      }
    }
  }
  return found;
}

/**
 * Detect active `@query` token immediately preceding the cursor.
 */
function getActiveMentionQuery(text, cursorPos) {
  const input = String(text || '');
  const pos = typeof cursorPos === 'number' ? Math.min(Math.max(cursorPos, 0), input.length) : input.length;
  const before = input.slice(0, pos);
  const atIdx = before.lastIndexOf('@');
  if (atIdx === -1) return null;
  // Require start of line or whitespace / punctuation before `@`
  if (atIdx > 0 && !/[\s,，.。:：;；、()（）[\]【】]/.test(before[atIdx - 1])) return null;
  const query = before.slice(atIdx + 1);
  if (/\s/.test(query)) return null;
  return { start: atIdx, end: pos, query };
}

/**
 * Build speaker-attributed multi-turn history for one target role inside a group chat.
 * Target role's own past replies stay `assistant`, user messages and other roles' replies
 * become clearly labeled `user` turns so roles never impersonate each other.
 */
function buildGroupHistoryForRole(groupMessages, targetRole, labels = {}) {
  const userLabel = labels.userLabel || '用户';
  const otherSuffix = labels.otherSuffix || ' 的发言';
  const targetId = targetRole?.id;
  const history = [];

  for (const msg of groupMessages || []) {
    if (!msg || msg.error || msg.streamingId) continue;
    const content = typeof msg.content === 'string' ? msg.content.trim() : '';
    if (!content) continue;
    if (msg.role === 'assistant' && msg.roleId === targetId) {
      history.push({ role: 'assistant', content });
    } else if (msg.role === 'assistant') {
      const speaker = msg.roleName || msg.roleId || 'Member';
      history.push({ role: 'user', content: `[${speaker}${otherSuffix}]\n${content}` });
    } else if (msg.role === 'user') {
      history.push({ role: 'user', content: `[${userLabel}]\n${content}` });
    }
  }
  return history;
}

function isModelInCatalog(catalogGroups, provider, model) {
  if (!provider || !model) return true;
  if (!Array.isArray(catalogGroups) || catalogGroups.length === 0) return true;
  return catalogGroups.some(
    (g) => g && g.id === provider && Array.isArray(g.models) && g.models.some((m) => m && m.id === model)
  );
}

module.exports = {
  generateId,
  getRoleAccent,
  getRoleInitial,
  summarizeTitle,
  formatSessionTime,
  formatDuration,
  formatCount,
  sortSessions,
  computeGridMetrics,
  isImeComposing,
  normalizeRole,
  validateImportedRoles,
  countOrphanMessages,
  parseMentions,
  getActiveMentionQuery,
  buildGroupHistoryForRole,
  isModelInCatalog,
};
