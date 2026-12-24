const {
  CURRENT_ROLES_VERSION,
  DEFAULT_SESSION_MODE_KEY,
  GROUP_MESSAGES_STORAGE_KEY,
  LAYOUT_MODE_KEY,
  MESSAGES_STORAGE_KEY,
  MODEL_SELECTION_KEY,
  ROLES_VERSION_KEY,
  ROLE_STORAGE_KEY,
  SESSIONS_STORAGE_KEY,
  SESSION_ID_KEY,
  STATE_ENDPOINT,
  SUMMARIES_STORAGE_KEY,
  SUMMARY_MODEL_KEY,
} = require('./constants.cjs');
const { generateId, summarizeTitle } = require('./helpers.cjs');
const { getDefaultRoles, migrateRolesSafely } = require('./presets.cjs');

let lastQuotaErrorAt = 0;
let quotaErrorListener = null;

function onQuotaError(fn) {
  quotaErrorListener = fn;
}

function isQuotaError(err) {
  if (!err) return false;
  return (
    err.name === 'QuotaExceededError' ||
    err.name === 'NS_ERROR_DOM_QUOTA_REACHED' ||
    err.code === 22 ||
    err.code === 1014
  );
}

function safeGetItem(key) {
  try {
    if (typeof localStorage === 'undefined') return null;
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function safeSetItem(key, value) {
  try {
    if (typeof localStorage === 'undefined') return false;
    localStorage.setItem(key, value);
    return true;
  } catch (err) {
    if (isQuotaError(err)) {
      const now = Date.now();
      if (now - lastQuotaErrorAt > 10000) {
        lastQuotaErrorAt = now;
        try { quotaErrorListener?.(err); } catch {}
      }
    }
    return false;
  }
}

function safeRemoveItem(key) {
  try {
    if (typeof localStorage === 'undefined') return false;
    localStorage.removeItem(key);
    return true;
  } catch {
    return false;
  }
}

function readJson(key, fallback) {
  const raw = safeGetItem(key);
  if (!raw) return fallback;
  try {
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

function loadLocalRoles() {
  const storedVersion = safeGetItem(ROLES_VERSION_KEY);
  const parsed = readJson(ROLE_STORAGE_KEY, null);
  if (Array.isArray(parsed) && parsed.length > 0) {
    if (storedVersion === CURRENT_ROLES_VERSION) return parsed;
    return migrateRolesSafely(parsed);
  }
  return getDefaultRoles();
}

function saveLocalRoles(roles) {
  const ok1 = safeSetItem(ROLE_STORAGE_KEY, JSON.stringify(roles));
  const ok2 = safeSetItem(ROLES_VERSION_KEY, CURRENT_ROLES_VERSION);
  return ok1 && ok2;
}

function loadLocalMessages() {
  const parsed = readJson(MESSAGES_STORAGE_KEY, null);
  return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
}

function saveLocalMessages(messages) {
  return safeSetItem(MESSAGES_STORAGE_KEY, JSON.stringify(messages));
}

function loadLocalGroupMessages() {
  const parsed = readJson(GROUP_MESSAGES_STORAGE_KEY, null);
  return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
}

function saveLocalGroupMessages(groupMessages) {
  return safeSetItem(GROUP_MESSAGES_STORAGE_KEY, JSON.stringify(groupMessages));
}

function loadLocalSummaries() {
  const parsed = readJson(SUMMARIES_STORAGE_KEY, null);
  return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
}

function saveLocalSummaries(summaries) {
  return safeSetItem(SUMMARIES_STORAGE_KEY, JSON.stringify(summaries));
}

function loadLocalSessions(allMessages) {
  const parsed = readJson(SESSIONS_STORAGE_KEY, null);
  if (Array.isArray(parsed) && parsed.length > 0) return parsed;

  const migrated = [];
  const msgMap = allMessages || loadLocalMessages();
  for (const [sid, roleMap] of Object.entries(msgMap)) {
    if (!roleMap || typeof roleMap !== 'object') continue;
    let firstUserText = '';
    let latestTs = 0;
    for (const list of Object.values(roleMap)) {
      if (!Array.isArray(list)) continue;
      for (const m of list) {
        if (!firstUserText && m && m.role === 'user' && m.content) firstUserText = m.content;
        if (m && typeof m.timestamp === 'number' && m.timestamp > latestTs) latestTs = m.timestamp;
      }
    }
    if (firstUserText || latestTs > 0) {
      const ts = latestTs || Date.now();
      migrated.push({
        id: sid,
        title: summarizeTitle(firstUserText),
        createdAt: ts,
        updatedAt: ts,
      });
    }
  }
  migrated.sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
  if (migrated.length > 0) return migrated;

  const fallbackId = safeGetItem(SESSION_ID_KEY) || generateId();
  const now = Date.now();
  return [{ id: fallbackId, title: '新对话', createdAt: now, updatedAt: now }];
}

function saveLocalSessions(sessions) {
  return safeSetItem(SESSIONS_STORAGE_KEY, JSON.stringify(sessions));
}

function loadLocalModel(key = MODEL_SELECTION_KEY) {
  const parsed = readJson(key, null);
  if (
    parsed &&
    typeof parsed.provider === 'string' &&
    typeof parsed.model === 'string' &&
    parsed.provider &&
    parsed.model
  ) {
    return { provider: parsed.provider, model: parsed.model };
  }
  return null;
}

function saveLocalModel(sel, key = MODEL_SELECTION_KEY) {
  if (sel && sel.provider && sel.model) {
    return safeSetItem(key, JSON.stringify({ provider: sel.provider, model: sel.model }));
  }
  safeRemoveItem(key);
  return true;
}

function loadLocalLayoutMode() {
  const saved = safeGetItem(LAYOUT_MODE_KEY);
  return saved === 'columns' || saved === 'grid' ? saved : 'grid';
}

function saveLocalLayoutMode(mode) {
  return safeSetItem(LAYOUT_MODE_KEY, mode);
}

function loadLocalDefaultMode() {
  const saved = safeGetItem(DEFAULT_SESSION_MODE_KEY);
  return saved === 'group' ? 'group' : 'board';
}

function saveLocalDefaultMode(mode) {
  return safeSetItem(DEFAULT_SESSION_MODE_KEY, mode === 'group' ? 'group' : 'board');
}

function hasAnyLocalData() {
  return Boolean(
    safeGetItem(ROLE_STORAGE_KEY) ||
    safeGetItem(MESSAGES_STORAGE_KEY) ||
    safeGetItem(GROUP_MESSAGES_STORAGE_KEY) ||
    safeGetItem(SESSIONS_STORAGE_KEY)
  );
}

async function fetchHostState() {
  if (typeof fetch !== 'function') return null;
  const resp = await fetch(STATE_ENDPOINT, {
    method: 'GET',
    headers: { Accept: 'application/json' },
  });
  if (!resp.ok) throw new Error(`GET state failed: ${resp.status}`);
  return resp.json();
}

async function putHostState(payload) {
  if (typeof fetch !== 'function') return null;
  const resp = await fetch(STATE_ENDPOINT, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!resp.ok) throw new Error(`PUT state failed: ${resp.status}`);
  return resp.json();
}

async function patchHostState(patch) {
  if (typeof fetch !== 'function') return null;
  const resp = await fetch(STATE_ENDPOINT, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(patch),
  });
  if (!resp.ok) throw new Error(`PATCH state failed: ${resp.status}`);
  return resp.json();
}

module.exports = {
  onQuotaError,
  safeGetItem,
  safeSetItem,
  safeRemoveItem,
  loadLocalRoles,
  saveLocalRoles,
  loadLocalMessages,
  saveLocalMessages,
  loadLocalGroupMessages,
  saveLocalGroupMessages,
  loadLocalSummaries,
  saveLocalSummaries,
  loadLocalSessions,
  saveLocalSessions,
  loadLocalModel,
  saveLocalModel,
  loadLocalLayoutMode,
  saveLocalLayoutMode,
  loadLocalDefaultMode,
  saveLocalDefaultMode,
  hasAnyLocalData,
  fetchHostState,
  putHostState,
  patchHostState,
  SUMMARY_MODEL_KEY,
};
