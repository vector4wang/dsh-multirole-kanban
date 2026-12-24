import fs from 'node:fs/promises';
import path from 'node:path';
import {
  MAX_STATE_BODY_BYTES,
  isSafeKey,
  resolveDataDir,
  sendJson,
} from './constants.js';
import { HttpError, readJsonBody } from './history.js';

const STATE_FILE_NAME = 'state.json';
const STATE_VERSION = 1;

function createEmptyState() {
  return {
    version: STATE_VERSION,
    initialized: false,
    roles: [],
    rolesVersion: null,
    sessions: [],
    messages: {},
    groupMessages: {},
    summaries: {},
    settings: {},
    updatedAt: 0,
  };
}

function sanitizeMessagesMap(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const out = {};
  for (const [sid, roleMap] of Object.entries(raw)) {
    if (!isSafeKey(sid) || !roleMap || typeof roleMap !== 'object' || Array.isArray(roleMap)) continue;
    const cleanRoleMap = {};
    for (const [rid, list] of Object.entries(roleMap)) {
      if (!isSafeKey(rid) || !Array.isArray(list)) continue;
      cleanRoleMap[rid] = list;
    }
    out[sid] = cleanRoleMap;
  }
  return out;
}

function sanitizeGroupMessagesMap(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const out = {};
  for (const [sid, list] of Object.entries(raw)) {
    if (!isSafeKey(sid) || !Array.isArray(list)) continue;
    out[sid] = list;
  }
  return out;
}

function sanitizeSummariesMap(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const out = {};
  for (const [sid, value] of Object.entries(raw)) {
    if (!isSafeKey(sid) || !value || typeof value !== 'object' || Array.isArray(value)) continue;
    out[sid] = value;
  }
  return out;
}

function sanitizeState(raw, initialized = true) {
  const input = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
  return {
    version: STATE_VERSION,
    initialized,
    roles: Array.isArray(input.roles) ? input.roles : [],
    rolesVersion: typeof input.rolesVersion === 'string' ? input.rolesVersion : null,
    sessions: Array.isArray(input.sessions) ? input.sessions : [],
    messages: sanitizeMessagesMap(input.messages),
    groupMessages: sanitizeGroupMessagesMap(input.groupMessages),
    summaries: sanitizeSummariesMap(input.summaries),
    settings: (input.settings && typeof input.settings === 'object' && !Array.isArray(input.settings))
      ? input.settings
      : {},
    updatedAt: typeof input.updatedAt === 'number' ? input.updatedAt : Date.now(),
  };
}

async function atomicWriteFile(filePath, content) {
  const dir = path.dirname(filePath);
  await fs.mkdir(dir, { recursive: true });
  const tmpPath = `${filePath}.${process.pid}.${Date.now()}.${Math.random().toString(36).slice(2, 8)}.tmp`;
  await fs.writeFile(tmpPath, content, 'utf8');
  try {
    await fs.rename(tmpPath, filePath);
  } catch (err) {
    // Windows fallback when destination is briefly locked
    if (err?.code === 'EPERM' || err?.code === 'EBUSY' || err?.code === 'EACCES') {
      await fs.copyFile(tmpPath, filePath);
      await fs.unlink(tmpPath).catch(() => {});
    } else {
      await fs.unlink(tmpPath).catch(() => {});
      throw err;
    }
  }
}

export function createStateStore(options = {}) {
  const dataDir = options.dataDir || resolveDataDir();
  const filePath = path.join(dataDir, STATE_FILE_NAME);
  let loaded = false;
  let state = createEmptyState();
  let writeChain = Promise.resolve();

  async function ensureLoaded() {
    if (loaded) return state;
    loaded = true;
    try {
      const raw = await fs.readFile(filePath, 'utf8');
      const parsed = JSON.parse(raw);
      state = sanitizeState(parsed, parsed?.initialized !== false);
    } catch (err) {
      if (err?.code !== 'ENOENT') {
        try {
          const backupPath = `${filePath}.corrupt.${Date.now()}`;
          await fs.rename(filePath, backupPath);
        } catch {}
      }
      state = createEmptyState();
    }
    return state;
  }

  function persist() {
    const snapshot = JSON.stringify(state);
    writeChain = writeChain
      .then(() => atomicWriteFile(filePath, snapshot))
      .catch((err) => {
        process.stderr.write(`[multirole-kanban] state persist error: ${err?.message || String(err)}\n`);
      });
    return writeChain;
  }

  async function getState() {
    return ensureLoaded();
  }

  async function replaceState(body) {
    await ensureLoaded();
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      throw new HttpError(400, 'invalid_state', 'State payload must be a JSON object');
    }
    state = sanitizeState({ ...body, updatedAt: Date.now() }, true);
    await persist();
    return state;
  }

  async function patchState(patch) {
    await ensureLoaded();
    if (!patch || typeof patch !== 'object' || Array.isArray(patch)) {
      throw new HttpError(400, 'invalid_patch', 'Patch payload must be a JSON object');
    }

    const next = {
      ...state,
      initialized: true,
      messages: { ...state.messages },
      groupMessages: { ...state.groupMessages },
      summaries: { ...state.summaries },
      settings: { ...state.settings },
      updatedAt: Date.now(),
    };

    if (Array.isArray(patch.roles)) {
      next.roles = patch.roles;
    }
    if (typeof patch.rolesVersion === 'string') {
      next.rolesVersion = patch.rolesVersion;
    }
    if (Array.isArray(patch.sessions)) {
      next.sessions = patch.sessions;
    }
    if (patch.settings && typeof patch.settings === 'object' && !Array.isArray(patch.settings)) {
      for (const [k, v] of Object.entries(patch.settings)) {
        if (!isSafeKey(k)) continue;
        if (v === undefined) delete next.settings[k];
        else next.settings[k] = v;
      }
    }

    if (Array.isArray(patch.messageUpdates)) {
      for (const item of patch.messageUpdates) {
        if (!item || !isSafeKey(item.sessionId) || !isSafeKey(item.roleId)) continue;
        if (item.list === null) {
          if (next.messages[item.sessionId]) {
            const roleMap = { ...next.messages[item.sessionId] };
            delete roleMap[item.roleId];
            next.messages[item.sessionId] = roleMap;
          }
        } else if (Array.isArray(item.list)) {
          next.messages[item.sessionId] = {
            ...(next.messages[item.sessionId] || {}),
            [item.roleId]: item.list,
          };
        }
      }
    }

    if (Array.isArray(patch.groupMessageUpdates)) {
      for (const item of patch.groupMessageUpdates) {
        if (!item || !isSafeKey(item.sessionId)) continue;
        if (item.list === null) {
          delete next.groupMessages[item.sessionId];
        } else if (Array.isArray(item.list)) {
          next.groupMessages[item.sessionId] = item.list;
        }
      }
    }

    if (Array.isArray(patch.deleteSessionIds)) {
      for (const sid of patch.deleteSessionIds) {
        if (!isSafeKey(sid)) continue;
        delete next.messages[sid];
        delete next.groupMessages[sid];
        delete next.summaries[sid];
      }
    }

    if (Array.isArray(patch.deleteRoleIds)) {
      const roleSet = new Set(patch.deleteRoleIds.filter(isSafeKey));
      if (roleSet.size > 0) {
        for (const sid of Object.keys(next.messages)) {
          const roleMap = next.messages[sid];
          let changed = false;
          for (const rid of roleSet) {
            if (rid in roleMap) {
              if (!changed) {
                next.messages[sid] = { ...roleMap };
                changed = true;
              }
              delete next.messages[sid][rid];
            }
          }
        }
      }
    }

    if (Array.isArray(patch.restoreMessages)) {
      for (const item of patch.restoreMessages) {
        if (!item || !isSafeKey(item.sessionId) || !isSafeKey(item.roleId) || !Array.isArray(item.list)) continue;
        next.messages[item.sessionId] = {
          ...(next.messages[item.sessionId] || {}),
          [item.roleId]: item.list,
        };
      }
    }

    if (Array.isArray(patch.summaryUpdates)) {
      for (const item of patch.summaryUpdates) {
        if (!item || !isSafeKey(item.sessionId)) continue;
        if (item.summary === null) {
          delete next.summaries[item.sessionId];
        } else if (item.summary && typeof item.summary === 'object' && !Array.isArray(item.summary)) {
          next.summaries[item.sessionId] = item.summary;
        }
      }
    }

    state = next;
    await persist();
    return state;
  }

  return {
    dataDir,
    filePath,
    getState,
    replaceState,
    patchState,
    handler: async (req, res) => {
      try {
        if (req.method === 'GET') {
          const current = await getState();
          sendJson(res, 200, current);
          return;
        }
        if (req.method === 'PUT') {
          const body = await readJsonBody(req, MAX_STATE_BODY_BYTES);
          const updated = await replaceState(body);
          sendJson(res, 200, { ok: true, updatedAt: updated.updatedAt, version: updated.version });
          return;
        }
        if (req.method === 'PATCH') {
          const body = await readJsonBody(req, MAX_STATE_BODY_BYTES);
          const updated = await patchState(body);
          sendJson(res, 200, { ok: true, updatedAt: updated.updatedAt, version: updated.version });
          return;
        }
        sendJson(res, 405, { error: 'Method not allowed' });
      } catch (err) {
        const status = err instanceof HttpError ? err.status : 500;
        const code = err instanceof HttpError ? err.code : 'internal_error';
        if (status >= 500) {
          process.stderr.write(`[multirole-kanban] state handler error: ${err?.message || String(err)}\n`);
        }
        sendJson(res, status, { error: err?.message || 'Internal error', code });
      }
    },
  };
}
