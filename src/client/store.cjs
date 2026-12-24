const {
  CURRENT_ROLES_VERSION,
  DEFAULT_SESSION_MODE_KEY,
  GROUP_LOAD_KEY_SUFFIX,
  GROUP_MESSAGES_STORAGE_KEY,
  LAYOUT_MODE_KEY,
  MESSAGES_STORAGE_KEY,
  MODEL_SELECTION_KEY,
  ROLE_STORAGE_KEY,
  SESSIONS_STORAGE_KEY,
  SESSION_ID_KEY,
  SUMMARIES_STORAGE_KEY,
  SUMMARY_LOAD_KEY_SUFFIX,
  SUMMARY_MODEL_KEY,
} = require('./constants.cjs');
const { askRoleStream } = require('./api.cjs');
const { buildGroupModeratorPrompt, buildModeratorPrompt } = require('./export.cjs');
const { buildGroupHistoryForRole, generateId, parseMentions, sortSessions, summarizeTitle } = require('./helpers.cjs');
const { t } = require('./i18n.cjs');
const { migrateRolesSafely } = require('./presets.cjs');
const {
  fetchHostState,
  hasAnyLocalData,
  loadLocalDefaultMode,
  loadLocalGroupMessages,
  loadLocalLayoutMode,
  loadLocalMessages,
  loadLocalModel,
  loadLocalRoles,
  loadLocalSessions,
  loadLocalSummaries,
  onQuotaError,
  patchHostState,
  putHostState,
  safeGetItem,
  safeSetItem,
  saveLocalDefaultMode,
  saveLocalGroupMessages,
  saveLocalLayoutMode,
  saveLocalMessages,
  saveLocalModel,
  saveLocalRoles,
  saveLocalSessions,
  saveLocalSummaries,
} = require('./storage.cjs');

const DEBOUNCE_STREAM_MS = 320;
const TOAST_TTL_MS = 6000;

function isAbortError(err) {
  return err?.name === 'AbortError' || err?.code === 'ABORT_ERR';
}

function createKanbanStore(options = {}) {
  const enableBrowserSideEffects = options.enableBrowserSideEffects !== false;
  const localRoles = loadLocalRoles();
  const localMessages = loadLocalMessages();
  const localGroupMessages = loadLocalGroupMessages();
  const localSessions = loadLocalSessions(localMessages);
  const localSummaries = loadLocalSummaries();
  const localLayout = loadLocalLayoutMode();
  const localDefaultMode = loadLocalDefaultMode();
  const localModel = loadLocalModel(MODEL_SELECTION_KEY);
  const localSummaryModel = loadLocalModel(SUMMARY_MODEL_KEY);
  const savedSessionId = safeGetItem(SESSION_ID_KEY);
  const initialSessionId =
    savedSessionId && localSessions.some((s) => s.id === savedSessionId)
      ? savedSessionId
      : (localSessions[0]?.id || generateId());

  let state = {
    roles: localRoles,
    sessions: localSessions,
    messages: localMessages,
    groupMessages: localGroupMessages,
    summaries: localSummaries,
    activeSessionId: initialSessionId,
    layoutMode: localLayout,
    defaultMode: localDefaultMode,
    selectedModel: localModel,
    summaryModel: localSummaryModel,
    loadingMap: {},
    groupQueues: {}, // sessionId -> { activeRoleId, waitingRoleIds: string[] }
    persistenceMode: 'local', // 'local' | 'syncing' | 'host'
    storageWarning: null,
    toast: null,
  };

  const listeners = new Set();
  const abortControllers = new Map();
  const deletedSessionIds = new Set();
  const pendingMsgUpdates = new Map(); // `${sid}::${rid}` -> { sessionId, roleId, list }
  const pendingGroupUpdates = new Map(); // sid -> list
  const pendingSummaryUpdates = new Map(); // sid -> summary|null
  const groupQueueRunners = new Map(); // sid -> { active: boolean, waitingIds: string[], cancelled: boolean }
  let streamFlushTimer = null;
  let toastTimer = null;
  let hydrated = false;
  let hostAvailable = false;

  function emit() {
    listeners.forEach((fn) => {
      try { fn(); } catch {}
    });
  }

  function setState(updater) {
    const next = typeof updater === 'function' ? updater(state) : { ...state, ...updater };
    if (next === state) return;
    state = next;
    emit();
  }

  function showToast(message, actionLabel, onAction, ttlMs = TOAST_TTL_MS) {
    if (toastTimer) clearTimeout(toastTimer);
    const id = generateId();
    setState((prev) => ({
      ...prev,
      toast: { id, message, actionLabel: actionLabel || null, onAction: onAction || null },
    }));
    toastTimer = setTimeout(() => {
      setState((prev) => (prev.toast?.id === id ? { ...prev, toast: null } : prev));
    }, ttlMs);
  }

  function dismissToast() {
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = null;
    if (state.toast) setState((prev) => ({ ...prev, toast: null }));
  }

  if (enableBrowserSideEffects) {
    onQuotaError(() => {
      setState((prev) => ({ ...prev, storageWarning: t('storageQuotaWarning') }));
    });
  }

  function clearStorageWarning() {
    setState((prev) => ({ ...prev, storageWarning: null }));
  }

  function flushPendingHostPatches() {
    if (streamFlushTimer) {
      clearTimeout(streamFlushTimer);
      streamFlushTimer = null;
    }
    if (!hostAvailable) return;
    const messageUpdates = Array.from(pendingMsgUpdates.values());
    const groupMessageUpdates = Array.from(pendingGroupUpdates.entries()).map(([sessionId, list]) => ({
      sessionId,
      list,
    }));
    const summaryUpdates = Array.from(pendingSummaryUpdates.entries()).map(([sessionId, summary]) => ({
      sessionId,
      summary,
    }));
    pendingMsgUpdates.clear();
    pendingGroupUpdates.clear();
    pendingSummaryUpdates.clear();
    if (messageUpdates.length === 0 && groupMessageUpdates.length === 0 && summaryUpdates.length === 0) return;

    const patch = {};
    if (messageUpdates.length > 0) patch.messageUpdates = messageUpdates;
    if (groupMessageUpdates.length > 0) patch.groupMessageUpdates = groupMessageUpdates;
    if (summaryUpdates.length > 0) patch.summaryUpdates = summaryUpdates;

    patchHostState(patch).catch(() => {
      hostAvailable = false;
      setState((prev) => ({ ...prev, persistenceMode: 'local' }));
    });
  }

  function scheduleStreamPersist(sessionId, roleId, list) {
    // Only debounce localStorage & host writes during streaming deltas
    if (hostAvailable) {
      pendingMsgUpdates.set(`${sessionId}::${roleId}`, { sessionId, roleId, list });
    }
    if (!streamFlushTimer) {
      streamFlushTimer = setTimeout(() => {
        streamFlushTimer = null;
        saveLocalMessages(state.messages);
        saveLocalGroupMessages(state.groupMessages);
        flushPendingHostPatches();
      }, DEBOUNCE_STREAM_MS);
    }
  }

  function scheduleGroupPersist(sessionId, list) {
    if (hostAvailable) {
      pendingGroupUpdates.set(sessionId, list);
    }
    if (!streamFlushTimer) {
      streamFlushTimer = setTimeout(() => {
        streamFlushTimer = null;
        saveLocalGroupMessages(state.groupMessages);
        flushPendingHostPatches();
      }, DEBOUNCE_STREAM_MS);
    }
  }

  function scheduleSummaryPersist(sessionId, summary) {
    if (hostAvailable) {
      pendingSummaryUpdates.set(sessionId, summary);
    }
    if (!streamFlushTimer) {
      streamFlushTimer = setTimeout(() => {
        streamFlushTimer = null;
        saveLocalSummaries(state.summaries);
        flushPendingHostPatches();
      }, DEBOUNCE_STREAM_MS);
    }
  }

  function sendHostPatch(patch) {
    if (!hostAvailable) return;
    patchHostState(patch).catch(() => {
      hostAvailable = false;
      setState((prev) => ({ ...prev, persistenceMode: 'local' }));
    });
  }

  async function hydrateFromHost() {
    if (hydrated || !enableBrowserSideEffects) return;
    hydrated = true;
    setState((prev) => ({ ...prev, persistenceMode: 'syncing' }));
    try {
      const remote = await fetchHostState();
      if (!remote || typeof remote !== 'object') {
        setState((prev) => ({ ...prev, persistenceMode: 'local' }));
        return;
      }
      if (!remote.initialized && hasAnyLocalData()) {
        // First-time migration from browser localStorage -> Host JSON file
        await putHostState({
          roles: state.roles,
          rolesVersion: CURRENT_ROLES_VERSION,
          sessions: state.sessions,
          messages: state.messages,
          groupMessages: state.groupMessages,
          summaries: state.summaries,
          settings: {
            layoutMode: state.layoutMode,
            defaultMode: state.defaultMode,
            selectedModel: state.selectedModel,
            summaryModel: state.summaryModel,
          },
        });
        hostAvailable = true;
        setState((prev) => ({ ...prev, persistenceMode: 'host', storageWarning: null }));
        return;
      }

      if (remote.initialized) {
        hostAvailable = true;
        const roles = Array.isArray(remote.roles) && remote.roles.length > 0
          ? (remote.rolesVersion === CURRENT_ROLES_VERSION ? remote.roles : migrateRolesSafely(remote.roles))
          : state.roles;
        const sessions = Array.isArray(remote.sessions) && remote.sessions.length > 0
          ? remote.sessions
          : state.sessions;
        const messages = remote.messages && typeof remote.messages === 'object'
          ? remote.messages
          : {};
        const groupMessages = remote.groupMessages && typeof remote.groupMessages === 'object'
          ? remote.groupMessages
          : {};
        const summaries = remote.summaries && typeof remote.summaries === 'object'
          ? remote.summaries
          : {};
        const layoutMode =
          remote.settings?.layoutMode === 'columns' || remote.settings?.layoutMode === 'grid'
            ? remote.settings.layoutMode
            : state.layoutMode;
        const defaultMode =
          remote.settings?.defaultMode === 'group' || remote.settings?.defaultMode === 'board'
            ? remote.settings.defaultMode
            : state.defaultMode;
        const selectedModel =
          remote.settings && 'selectedModel' in remote.settings
            ? remote.settings.selectedModel
            : state.selectedModel;
        const summaryModel =
          remote.settings && 'summaryModel' in remote.settings
            ? remote.settings.summaryModel
            : state.summaryModel;
        const activeSessionId = sessions.some((s) => s.id === state.activeSessionId)
          ? state.activeSessionId
          : (sessions[0]?.id || generateId());

        // Mirror locally (quota errors ignored silently since Host is authoritative)
        saveLocalRoles(roles);
        saveLocalSessions(sessions);
        saveLocalMessages(messages);
        saveLocalGroupMessages(groupMessages);
        saveLocalSummaries(summaries);
        saveLocalLayoutMode(layoutMode);
        saveLocalDefaultMode(defaultMode);
        saveLocalModel(selectedModel, MODEL_SELECTION_KEY);
        saveLocalModel(summaryModel, SUMMARY_MODEL_KEY);

        setState((prev) => ({
          ...prev,
          roles,
          sessions,
          messages,
          groupMessages,
          summaries,
          activeSessionId,
          layoutMode,
          defaultMode,
          selectedModel,
          summaryModel,
          persistenceMode: 'host',
          storageWarning: null,
        }));
        if (remote.rolesVersion !== CURRENT_ROLES_VERSION) {
          sendHostPatch({ roles, rolesVersion: CURRENT_ROLES_VERSION });
        }
        return;
      }

      // Neither initialized nor local data yet — seed defaults to Host
      await putHostState({
        roles: state.roles,
        rolesVersion: CURRENT_ROLES_VERSION,
        sessions: state.sessions,
        messages: state.messages,
        groupMessages: state.groupMessages,
        summaries: state.summaries,
        settings: {
          layoutMode: state.layoutMode,
          defaultMode: state.defaultMode,
          selectedModel: state.selectedModel,
          summaryModel: state.summaryModel,
        },
      });
      hostAvailable = true;
      setState((prev) => ({ ...prev, persistenceMode: 'host', storageWarning: null }));
    } catch {
      hostAvailable = false;
      setState((prev) => ({ ...prev, persistenceMode: 'local' }));
    }
  }

  // Cross-tab fallback synchronization via storage event
  if (enableBrowserSideEffects && typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
    window.addEventListener('storage', (e) => {
      if (!e || !e.key) return;
      if (e.key === ROLE_STORAGE_KEY) {
        setState((prev) => ({ ...prev, roles: loadLocalRoles() }));
      } else if (e.key === SESSIONS_STORAGE_KEY) {
        setState((prev) => ({ ...prev, sessions: loadLocalSessions(prev.messages) }));
      } else if (e.key === MESSAGES_STORAGE_KEY) {
        setState((prev) => ({ ...prev, messages: loadLocalMessages() }));
      } else if (e.key === GROUP_MESSAGES_STORAGE_KEY) {
        setState((prev) => ({ ...prev, groupMessages: loadLocalGroupMessages() }));
      } else if (e.key === SUMMARIES_STORAGE_KEY) {
        setState((prev) => ({ ...prev, summaries: loadLocalSummaries() }));
      } else if (e.key === LAYOUT_MODE_KEY) {
        setState((prev) => ({ ...prev, layoutMode: loadLocalLayoutMode() }));
      } else if (e.key === DEFAULT_SESSION_MODE_KEY) {
        setState((prev) => ({ ...prev, defaultMode: loadLocalDefaultMode() }));
      } else if (e.key === MODEL_SELECTION_KEY) {
        setState((prev) => ({ ...prev, selectedModel: loadLocalModel(MODEL_SELECTION_KEY) }));
      } else if (e.key === SUMMARY_MODEL_KEY) {
        setState((prev) => ({ ...prev, summaryModel: loadLocalModel(SUMMARY_MODEL_KEY) }));
      }
    });
  }

  function setRoles(nextRolesOrFn, options = {}) {
    const nextRoles = typeof nextRolesOrFn === 'function' ? nextRolesOrFn(state.roles) : nextRolesOrFn;
    setState((prev) => ({ ...prev, roles: nextRoles }));
    if (options.persist !== false) {
      saveLocalRoles(nextRoles);
      sendHostPatch({ roles: nextRoles, rolesVersion: CURRENT_ROLES_VERSION });
    }
  }

  function updateRole(updated) {
    setRoles((prev) => prev.map((r) => (r.id === updated.id ? updated : r)));
  }

  function setRoleModel(roleId, sel) {
    setRoles((prev) =>
      prev.map((r) => {
        if (r.id !== roleId) return r;
        const next = { ...r };
        if (sel && sel.provider && sel.model) {
          next.provider = sel.provider;
          next.model = sel.model;
        } else {
          delete next.provider;
          delete next.model;
        }
        return next;
      })
    );
  }

  function enableAllRoles() {
    setRoles((prev) => prev.map((r) => (r.enabled ? r : { ...r, enabled: true })));
  }

  function addOrSaveRole(draft) {
    if (!draft.id) {
      setRoles((prev) => [...prev, { ...draft, id: generateId(), order: prev.length }]);
    } else {
      setRoles((prev) => prev.map((r) => (r.id === draft.id ? { ...draft } : r)));
    }
  }

  function deleteRole(id) {
    const removed = state.roles.find((r) => r.id === id);
    if (!removed) return;

    // Abort any running stream for this role across sessions
    for (const [key, ctrl] of Array.from(abortControllers.entries())) {
      if (key.endsWith(`:${id}`)) {
        try { ctrl.abort(); } catch {}
        abortControllers.delete(key);
      }
    }

    // Snapshot role messages for undo
    const removedIndex = state.roles.findIndex((r) => r.id === id);
    const nextRoles = state.roles.filter((r) => r.id !== id).map((r, i) => ({ ...r, order: i }));
    setRoles(nextRoles);

    showToast(
      t('roleDeletedUndo', { name: removed.name || t('unnamedRole') }),
      t('undo'),
      () => {
        setRoles((prev) => {
          if (prev.some((r) => r.id === removed.id)) return prev;
          const copy = prev.slice();
          copy.splice(Math.min(Math.max(removedIndex, 0), copy.length), 0, removed);
          return copy.map((r, i) => ({ ...r, order: i }));
        });
        dismissToast();
      }
    );
  }

  function cleanupOrphanMessages() {
    const validIds = new Set(state.roles.map((r) => r.id));
    const removedIds = new Set();
    const nextMessages = {};
    for (const [sid, roleMap] of Object.entries(state.messages)) {
      const cleanMap = {};
      for (const [rid, list] of Object.entries(roleMap || {})) {
        if (validIds.has(rid)) cleanMap[rid] = list;
        else removedIds.add(rid);
      }
      nextMessages[sid] = cleanMap;
    }
    if (removedIds.size === 0) return 0;
    setState((prev) => ({ ...prev, messages: nextMessages }));
    saveLocalMessages(nextMessages);
    sendHostPatch({ deleteRoleIds: Array.from(removedIds) });
    showToast(t('cleanOrphansDone'));
    return removedIds.size;
  }

  function setLayoutMode(mode) {
    if (mode !== 'grid' && mode !== 'columns') return;
    setState((prev) => ({ ...prev, layoutMode: mode }));
    saveLocalLayoutMode(mode);
    sendHostPatch({ settings: { layoutMode: mode } });
  }

  function setDefaultMode(mode) {
    const nextMode = mode === 'group' ? 'group' : 'board';
    setState((prev) => ({ ...prev, defaultMode: nextMode }));
    saveLocalDefaultMode(nextMode);
    sendHostPatch({ settings: { defaultMode: nextMode } });
  }

  function setSessionMode(sessionId, mode) {
    const nextMode = mode === 'group' ? 'group' : 'board';
    const hasBoardMsgs = Object.values(state.messages[sessionId] || {}).some((l) => Array.isArray(l) && l.length > 0);
    const hasGroupMsgs = (state.groupMessages[sessionId] || []).length > 0;
    if (hasBoardMsgs || hasGroupMsgs) return false;
    setDefaultMode(nextMode);
    updateSessions((prev) => prev.map((s) => (s.id === sessionId ? { ...s, mode: nextMode } : s)));
    return true;
  }

  function setSelectedModel(sel) {
    const normalized = sel && sel.provider && sel.model ? { provider: sel.provider, model: sel.model } : null;
    setState((prev) => ({ ...prev, selectedModel: normalized }));
    saveLocalModel(normalized, MODEL_SELECTION_KEY);
    sendHostPatch({ settings: { selectedModel: normalized } });
  }

  function setSummaryModel(sel) {
    const normalized = sel && sel.provider && sel.model ? { provider: sel.provider, model: sel.model } : null;
    setState((prev) => ({ ...prev, summaryModel: normalized }));
    saveLocalModel(normalized, SUMMARY_MODEL_KEY);
    sendHostPatch({ settings: { summaryModel: normalized } });
  }

  function setActiveSessionId(id) {
    setState((prev) => ({ ...prev, activeSessionId: id }));
    safeSetItem(SESSION_ID_KEY, id);
  }

  function updateSessions(nextSessionsOrFn) {
    const nextSessions = typeof nextSessionsOrFn === 'function' ? nextSessionsOrFn(state.sessions) : nextSessionsOrFn;
    setState((prev) => ({ ...prev, sessions: nextSessions }));
    saveLocalSessions(nextSessions);
    sendHostPatch({ sessions: nextSessions });
  }

  function createNewSession(mode) {
    const targetMode = mode === 'group' || mode === 'board' ? mode : state.defaultMode;
    if (mode === 'group' || mode === 'board') {
      setDefaultMode(mode);
    }
    const currentMsgs = state.messages[state.activeSessionId] || {};
    const hasBoardMsgs = Object.values(currentMsgs).some((list) => Array.isArray(list) && list.length > 0);
    const hasGroupMsgs = (state.groupMessages[state.activeSessionId] || []).length > 0;
    const currentSession = state.sessions.find((s) => s.id === state.activeSessionId);
    const currentMode = currentSession?.mode === 'group' ? 'group' : 'board';
    if (!hasBoardMsgs && !hasGroupMsgs && state.sessions[0]?.id === state.activeSessionId) {
      if (currentMode !== targetMode) {
        updateSessions((prev) => prev.map((s) => (s.id === state.activeSessionId ? { ...s, mode: targetMode } : s)));
      }
      return state.activeSessionId;
    }
    const now = Date.now();
    const nextSession = {
      id: generateId(),
      title: t('newChat'),
      mode: targetMode,
      createdAt: now,
      updatedAt: now,
    };
    const nextSessions = sortSessions([nextSession, ...state.sessions]);
    setState((prev) => ({ ...prev, sessions: nextSessions, activeSessionId: nextSession.id }));
    saveLocalSessions(nextSessions);
    safeSetItem(SESSION_ID_KEY, nextSession.id);
    sendHostPatch({ sessions: nextSessions });
    return nextSession.id;
  }

  function renameSession(id, title) {
    const trimmed = String(title || '').trim();
    if (!trimmed) return;
    updateSessions((prev) =>
      prev.map((s) => (s.id === id ? { ...s, title: trimmed, updatedAt: Date.now() } : s))
    );
  }

  function togglePinSession(id) {
    updateSessions((prev) =>
      sortSessions(
        prev.map((s) =>
          s.id === id ? { ...s, pinned: !s.pinned, pinnedAt: s.pinned ? undefined : Date.now() } : s
        )
      )
    );
  }

  function stopStreamByKey(loadKey) {
    const ctrl = abortControllers.get(loadKey);
    if (ctrl) {
      abortControllers.delete(loadKey);
      try { ctrl.abort(); } catch {}
      return true;
    }
    return false;
  }

  function stopRoleStream(sessionId, roleId) {
    return stopStreamByKey(`${sessionId}:${roleId}`);
  }

  function stopSummaryStream(sessionId) {
    return stopStreamByKey(`${sessionId}:${SUMMARY_LOAD_KEY_SUFFIX}`);
  }

  function stopGroupQueue(sessionId) {
    const runner = groupQueueRunners.get(sessionId);
    if (runner) {
      runner.cancelled = true;
      runner.waitingIds = [];
      groupQueueRunners.delete(sessionId);
    }
    const stopped = stopStreamByKey(`${sessionId}:${GROUP_LOAD_KEY_SUFFIX}`);
    setState((prev) => {
      if (!(sessionId in prev.groupQueues)) return prev;
      const nextQueues = { ...prev.groupQueues };
      delete nextQueues[sessionId];
      return { ...prev, groupQueues: nextQueues };
    });
    return stopped || Boolean(runner);
  }

  function stopAllInSession(sessionId) {
    let stopped = stopGroupQueue(sessionId) ? 1 : 0;
    const prefix = `${sessionId}:`;
    for (const [key, ctrl] of Array.from(abortControllers.entries())) {
      if (key.startsWith(prefix)) {
        abortControllers.delete(key);
        try { ctrl.abort(); } catch {}
        stopped++;
      }
    }
    return stopped;
  }

  function deleteSession(id) {
    const removedSession = state.sessions.find((s) => s.id === id);
    if (!removedSession) return;
    const removedIndex = state.sessions.findIndex((s) => s.id === id);
    const removedMsgs = state.messages[id];
    const removedGroupMsgs = state.groupMessages[id];
    const removedSummary = state.summaries[id];

    // Abort in-flight streams and mark deleted to eliminate zombie writes!
    stopAllInSession(id);
    deletedSessionIds.add(id);

    // Clear any pending debounced patches for this session
    for (const key of Array.from(pendingMsgUpdates.keys())) {
      if (key.startsWith(`${id}::`)) pendingMsgUpdates.delete(key);
    }
    pendingGroupUpdates.delete(id);
    pendingSummaryUpdates.delete(id);

    const nextMessages = { ...state.messages };
    delete nextMessages[id];
    const nextGroupMessages = { ...state.groupMessages };
    delete nextGroupMessages[id];
    const nextSummaries = { ...state.summaries };
    delete nextSummaries[id];

    let nextSessions = state.sessions.filter((s) => s.id !== id);
    let nextActiveId = state.activeSessionId;
    if (nextSessions.length === 0) {
      const now = Date.now();
      const fresh = { id: generateId(), title: t('newChat'), mode: state.defaultMode, createdAt: now, updatedAt: now };
      nextSessions = [fresh];
      nextActiveId = fresh.id;
    } else if (state.activeSessionId === id) {
      nextActiveId = nextSessions[0].id;
    }

    setState((prev) => ({
      ...prev,
      sessions: nextSessions,
      messages: nextMessages,
      groupMessages: nextGroupMessages,
      summaries: nextSummaries,
      activeSessionId: nextActiveId,
    }));
    saveLocalSessions(nextSessions);
    saveLocalMessages(nextMessages);
    saveLocalGroupMessages(nextGroupMessages);
    saveLocalSummaries(nextSummaries);
    safeSetItem(SESSION_ID_KEY, nextActiveId);
    sendHostPatch({ sessions: nextSessions, deleteSessionIds: [id] });

    showToast(
      t('sessionDeletedUndo', { title: removedSession.title || t('newChat') }),
      t('undo'),
      () => {
        deletedSessionIds.delete(id);
        setState((prev) => {
          const exists = prev.sessions.some((s) => s.id === id);
          const restoredSessions = exists
            ? prev.sessions
            : (() => {
                const copy = prev.sessions.slice();
                copy.splice(Math.min(Math.max(removedIndex, 0), copy.length), 0, removedSession);
                return sortSessions(copy);
              })();
          const restoredMsgs = removedMsgs ? { ...prev.messages, [id]: removedMsgs } : prev.messages;
          const restoredGroupMsgs = removedGroupMsgs ? { ...prev.groupMessages, [id]: removedGroupMsgs } : prev.groupMessages;
          const restoredSummaries = removedSummary ? { ...prev.summaries, [id]: removedSummary } : prev.summaries;
          saveLocalSessions(restoredSessions);
          saveLocalMessages(restoredMsgs);
          saveLocalGroupMessages(restoredGroupMsgs);
          saveLocalSummaries(restoredSummaries);
          const patch = { sessions: restoredSessions };
          if (removedMsgs) {
            patch.restoreMessages = Object.entries(removedMsgs).map(([roleId, list]) => ({
              sessionId: id,
              roleId,
              list,
            }));
          }
          if (removedGroupMsgs) {
            patch.groupMessageUpdates = [{ sessionId: id, list: removedGroupMsgs }];
          }
          if (removedSummary) {
            patch.summaryUpdates = [{ sessionId: id, summary: removedSummary }];
          }
          sendHostPatch(patch);
          return {
            ...prev,
            sessions: restoredSessions,
            messages: restoredMsgs,
            groupMessages: restoredGroupMsgs,
            summaries: restoredSummaries,
            activeSessionId: id,
          };
        });
        dismissToast();
      }
    );
  }

  function isSessionAlive(sessionId) {
    return !deletedSessionIds.has(sessionId) && state.sessions.some((s) => s.id === sessionId);
  }

  function resolveRoleModel(role) {
    if (role?.provider && role?.model) {
      return { provider: role.provider, model: role.model };
    }
    if (state.selectedModel?.provider && state.selectedModel?.model) {
      return state.selectedModel;
    }
    return { provider: undefined, model: undefined };
  }

  function streamRoleReply(targetSessionId, role, questionText, baseHistory) {
    if (!isSessionAlive(targetSessionId)) return;
    const loadKey = `${targetSessionId}:${role.id}`;
    // Cancel any existing stream for the same slot
    stopStreamByKey(loadKey);

    const controller = new AbortController();
    abortControllers.set(loadKey, controller);
    const streamingId = `streaming_${role.id}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const chosenModel = resolveRoleModel(role);
    const startTs = Date.now();

    const initialMsg = {
      role: 'assistant',
      content: '',
      reasoning: '',
      timestamp: startTs,
      streamingId,
      ...(chosenModel.provider && chosenModel.model
        ? { provider: chosenModel.provider, model: chosenModel.model }
        : {}),
    };
    const nextList = [...baseHistory, initialMsg];

    setState((prev) => ({
      ...prev,
      loadingMap: { ...prev.loadingMap, [loadKey]: true },
      messages: {
        ...prev.messages,
        [targetSessionId]: {
          ...(prev.messages[targetSessionId] || {}),
          [role.id]: nextList,
        },
      },
    }));
    scheduleStreamPersist(targetSessionId, role.id, nextList);

    function mutateStreamingMsg(updater) {
      if (!isSessionAlive(targetSessionId)) return null;
      let updatedList = null;
      setState((prev) => {
        if (!prev.sessions.some((s) => s.id === targetSessionId)) return prev;
        const current = prev.messages[targetSessionId] || {};
        const list = current[role.id] || [];
        let found = false;
        updatedList = list.map((m) => {
          if (m.streamingId === streamingId) {
            found = true;
            return updater(m);
          }
          return m;
        });
        if (!found) return prev;
        return {
          ...prev,
          messages: {
            ...prev.messages,
            [targetSessionId]: {
              ...current,
              [role.id]: updatedList,
            },
          },
        };
      });
      return updatedList;
    }

    askRoleStream({
      role,
      question: questionText,
      history: baseHistory,
      provider: chosenModel.provider,
      model: chosenModel.model,
      signal: controller.signal,
      onDelta: (partial) => {
        if (controller.signal.aborted || !isSessionAlive(targetSessionId)) return;
        const updated = mutateStreamingMsg((m) => ({ ...m, content: partial }));
        if (updated) scheduleStreamPersist(targetSessionId, role.id, updated);
      },
      onReasoning: (partialReasoning) => {
        if (controller.signal.aborted || !isSessionAlive(targetSessionId)) return;
        const updated = mutateStreamingMsg((m) => ({ ...m, reasoning: partialReasoning }));
        if (updated) scheduleStreamPersist(targetSessionId, role.id, updated);
      },
    })
      .then((result) => {
        if (!isSessionAlive(targetSessionId)) return;
        const isEmpty = result.empty || !result.content;
        const finalContent = isEmpty ? t('emptyReply') : result.content;
        const updated = mutateStreamingMsg((m) => {
          const out = {
            ...m,
            content: finalContent,
            reasoning: result.reasoning || m.reasoning || undefined,
            durationMs: result.durationMs ?? (Date.now() - startTs),
            provider: result.provider || m.provider,
            model: result.model || m.model,
            ...(result.usage ? { usage: result.usage } : {}),
            ...(result.finishReason ? { finishReason: result.finishReason } : {}),
          };
          delete out.streamingId;
          if (!out.reasoning) delete out.reasoning;
          if (isEmpty) out.error = true;
          return out;
        });
        if (updated) {
          saveLocalMessages(state.messages);
          pendingMsgUpdates.delete(`${targetSessionId}::${role.id}`);
          sendHostPatch({ messageUpdates: [{ sessionId: targetSessionId, roleId: role.id, list: updated }] });
        }
      })
      .catch((err) => {
        if (!isSessionAlive(targetSessionId)) return;
        const aborted = isAbortError(err) || controller.signal.aborted;
        const updated = mutateStreamingMsg((m) => {
          const out = { ...m, durationMs: Date.now() - startTs };
          delete out.streamingId;
          if (aborted) {
            out.aborted = true;
            if (!out.content) out.content = t('stoppedByUser');
          } else {
            out.error = true;
            out.content = t('errorPrefix', { message: err?.message || t('streamFailed') });
          }
          if (!out.reasoning) delete out.reasoning;
          return out;
        });
        if (updated) {
          saveLocalMessages(state.messages);
          pendingMsgUpdates.delete(`${targetSessionId}::${role.id}`);
          sendHostPatch({ messageUpdates: [{ sessionId: targetSessionId, roleId: role.id, list: updated }] });
        }
      })
      .finally(() => {
        if (abortControllers.get(loadKey) === controller) {
          abortControllers.delete(loadKey);
        }
        setState((prev) => {
          if (!(loadKey in prev.loadingMap)) return prev;
          const nextLoading = { ...prev.loadingMap };
          delete nextLoading[loadKey];
          return { ...prev, loadingMap: nextLoading };
        });
      });
  }

  function sendQuestion(rawText) {
    const trimmed = String(rawText || '').trim();
    const activeRoles = [...state.roles].sort((a, b) => a.order - b.order).filter((r) => r.enabled);
    if (!trimmed || activeRoles.length === 0) return false;

    const targetSessionId = state.activeSessionId;
    const isBusy = activeRoles.some((r) => Boolean(state.loadingMap[`${targetSessionId}:${r.id}`]));
    if (isBusy) return false;

    const now = Date.now();
    const newUserTurn = { role: 'user', content: trimmed, timestamp: now };
    const defaultTitle = t('newChat');
    const exists = state.sessions.some((s) => s.id === targetSessionId);
    const nextSessions = sortSessions(
      exists
        ? state.sessions.map((s) =>
            s.id === targetSessionId
              ? {
                  ...s,
                  title: (!s.title || s.title === defaultTitle || s.title === '新对话')
                    ? summarizeTitle(trimmed, defaultTitle)
                    : s.title,
                  updatedAt: now,
                }
              : s
          )
        : [{ id: targetSessionId, title: summarizeTitle(trimmed, defaultTitle), createdAt: now, updatedAt: now }, ...state.sessions]
    );
    updateSessions(nextSessions);

    activeRoles.forEach((r) => {
      const baseHistory = (state.messages[targetSessionId]?.[r.id] || []).concat(newUserTurn);
      streamRoleReply(targetSessionId, r, trimmed, baseHistory);
    });
    return true;
  }

  function retryRole(role, sessionLastUserMsg) {
    const targetSessionId = state.activeSessionId;
    const loadKey = `${targetSessionId}:${role.id}`;
    if (state.loadingMap[loadKey]) return;

    const roleHistory = state.messages[targetSessionId]?.[role.id] || [];
    let lastUserIdx = -1;
    for (let i = roleHistory.length - 1; i >= 0; i--) {
      if (roleHistory[i]?.role === 'user' && roleHistory[i]?.content) {
        lastUserIdx = i;
        break;
      }
    }

    let baseHistory;
    let questionText;
    if (lastUserIdx !== -1) {
      baseHistory = roleHistory.slice(0, lastUserIdx + 1);
      questionText = roleHistory[lastUserIdx].content;
    } else if (sessionLastUserMsg) {
      baseHistory = [{ ...sessionLastUserMsg }];
      questionText = sessionLastUserMsg.content;
    } else {
      return;
    }

    streamRoleReply(targetSessionId, role, questionText, baseHistory);
  }

  function runOneGroupTurn(sessionId, role, options = {}) {
    return new Promise((resolve) => {
      if (!isSessionAlive(sessionId)) {
        resolve({ ok: false, aborted: true });
        return;
      }
      const loadKey = `${sessionId}:${GROUP_LOAD_KEY_SUFFIX}`;
      stopStreamByKey(loadKey);

      const controller = new AbortController();
      abortControllers.set(loadKey, controller);
      const streamingId = `gstream_${role.id}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      const chosenModel = resolveRoleModel(role);
      const startTs = Date.now();
      const baseMessages = options.contextMessages || (state.groupMessages[sessionId] || []);

      const history = buildGroupHistoryForRole(baseMessages, role, {
        userLabel: t('groupUserLabel'),
        otherSuffix: t('groupOtherSuffix'),
      });
      const questionText = options.questionText || t('groupContinuePrompt');
      const groupRole = {
        ...role,
        prompt: [role.prompt ? role.prompt.trim() : '', t('groupSystemAddendum')].filter(Boolean).join('\n\n'),
      };

      const msgId = options.replaceMsgId || generateId();
      const initialEntry = {
        id: msgId,
        role: 'assistant',
        roleId: role.id,
        roleName: role.name || t('unnamedRole'),
        content: '',
        reasoning: '',
        timestamp: startTs,
        streamingId,
        ...(chosenModel.provider && chosenModel.model
          ? { provider: chosenModel.provider, model: chosenModel.model }
          : {}),
      };

      setState((prev) => {
        const list = prev.groupMessages[sessionId] || [];
        const nextList = options.replaceMsgId
          ? list.map((m) => (m.id === options.replaceMsgId ? initialEntry : m))
          : [...list, initialEntry];
        return {
          ...prev,
          loadingMap: { ...prev.loadingMap, [loadKey]: true },
          groupMessages: { ...prev.groupMessages, [sessionId]: nextList },
        };
      });
      scheduleGroupPersist(sessionId, state.groupMessages[sessionId] || []);

      function mutateEntry(updater) {
        if (!isSessionAlive(sessionId)) return null;
        let updatedList = null;
        setState((prev) => {
          if (!prev.sessions.some((s) => s.id === sessionId)) return prev;
          const list = prev.groupMessages[sessionId] || [];
          let found = false;
          updatedList = list.map((m) => {
            if (m.streamingId === streamingId) {
              found = true;
              return updater(m);
            }
            return m;
          });
          if (!found) return prev;
          return {
            ...prev,
            groupMessages: { ...prev.groupMessages, [sessionId]: updatedList },
          };
        });
        return updatedList;
      }

      askRoleStream({
        role: groupRole,
        question: questionText,
        history,
        provider: chosenModel.provider,
        model: chosenModel.model,
        signal: controller.signal,
        onDelta: (partial) => {
          if (controller.signal.aborted || !isSessionAlive(sessionId)) return;
          const updated = mutateEntry((m) => ({ ...m, content: partial }));
          if (updated) scheduleGroupPersist(sessionId, updated);
        },
        onReasoning: (partialReasoning) => {
          if (controller.signal.aborted || !isSessionAlive(sessionId)) return;
          const updated = mutateEntry((m) => ({ ...m, reasoning: partialReasoning }));
          if (updated) scheduleGroupPersist(sessionId, updated);
        },
      })
        .then((result) => {
          if (!isSessionAlive(sessionId)) {
            resolve({ ok: false, aborted: true });
            return;
          }
          const isEmpty = result.empty || !result.content;
          const updated = mutateEntry((m) => {
            const out = {
              ...m,
              content: isEmpty ? t('emptyReply') : result.content,
              reasoning: result.reasoning || m.reasoning || undefined,
              durationMs: result.durationMs ?? (Date.now() - startTs),
              provider: result.provider || m.provider,
              model: result.model || m.model,
              ...(result.usage ? { usage: result.usage } : {}),
              ...(result.finishReason ? { finishReason: result.finishReason } : {}),
            };
            delete out.streamingId;
            if (!out.reasoning) delete out.reasoning;
            if (isEmpty) out.error = true;
            return out;
          });
          if (updated) {
            saveLocalGroupMessages(state.groupMessages);
            pendingGroupUpdates.delete(sessionId);
            sendHostPatch({ groupMessageUpdates: [{ sessionId, list: updated }] });
          }
          resolve({ ok: !isEmpty, aborted: false });
        })
        .catch((err) => {
          if (!isSessionAlive(sessionId)) {
            resolve({ ok: false, aborted: true });
            return;
          }
          const aborted = isAbortError(err) || controller.signal.aborted;
          const updated = mutateEntry((m) => {
            const out = { ...m, durationMs: Date.now() - startTs };
            delete out.streamingId;
            if (aborted) {
              out.aborted = true;
              if (!out.content) out.content = t('stoppedByUser');
            } else {
              out.error = true;
              out.content = t('errorPrefix', { message: err?.message || t('streamFailed') });
            }
            if (!out.reasoning) delete out.reasoning;
            return out;
          });
          if (updated) {
            saveLocalGroupMessages(state.groupMessages);
            pendingGroupUpdates.delete(sessionId);
            sendHostPatch({ groupMessageUpdates: [{ sessionId, list: updated }] });
          }
          resolve({ ok: false, aborted });
        })
        .finally(() => {
          if (abortControllers.get(loadKey) === controller) {
            abortControllers.delete(loadKey);
          }
          setState((prev) => {
            if (!(loadKey in prev.loadingMap)) return prev;
            const nextLoading = { ...prev.loadingMap };
            delete nextLoading[loadKey];
            return { ...prev, loadingMap: nextLoading };
          });
        });
    });
  }

  async function drainGroupQueue(sessionId, runner) {
    while (runner.waitingIds.length > 0 && !runner.cancelled && isSessionAlive(sessionId)) {
      const nextRoleId = runner.waitingIds.shift();
      const role = state.roles.find((r) => r.id === nextRoleId);
      if (!role) continue;

      setState((prev) => ({
        ...prev,
        groupQueues: {
          ...prev.groupQueues,
          [sessionId]: { activeRoleId: role.id, waitingRoleIds: runner.waitingIds.slice() },
        },
      }));

      const res = await runOneGroupTurn(sessionId, role, {
        questionText: t('groupContinuePrompt'),
      });
      if (res.aborted || runner.cancelled) break;
    }

    if (groupQueueRunners.get(sessionId) === runner) {
      groupQueueRunners.delete(sessionId);
    }
    setState((prev) => {
      if (!(sessionId in prev.groupQueues)) return prev;
      const nextQueues = { ...prev.groupQueues };
      delete nextQueues[sessionId];
      return { ...prev, groupQueues: nextQueues };
    });
  }

  function triggerGroupRoles(sessionId, roleIds) {
    if (!isSessionAlive(sessionId)) return false;
    const validIds = (roleIds || []).filter((rid) => state.roles.some((r) => r.id === rid));
    if (validIds.length === 0) return false;

    const existing = groupQueueRunners.get(sessionId);
    if (existing && !existing.cancelled) {
      const currentActive = state.groupQueues[sessionId]?.activeRoleId;
      for (const rid of validIds) {
        if (rid !== currentActive && !existing.waitingIds.includes(rid)) {
          existing.waitingIds.push(rid);
        }
      }
      setState((prev) => ({
        ...prev,
        groupQueues: {
          ...prev.groupQueues,
          [sessionId]: { activeRoleId: currentActive || null, waitingRoleIds: existing.waitingIds.slice() },
        },
      }));
      return true;
    }

    const runner = { waitingIds: validIds.slice(), cancelled: false };
    groupQueueRunners.set(sessionId, runner);
    drainGroupQueue(sessionId, runner);
    return true;
  }

  function sendGroupMessage(rawText) {
    const trimmed = String(rawText || '').trim();
    if (!trimmed) return { sent: false, mentioned: [] };

    const targetSessionId = state.activeSessionId;
    if (!isSessionAlive(targetSessionId)) return { sent: false, mentioned: [] };

    const orderedRoles = [...state.roles].sort((a, b) => a.order - b.order);
    const mentioned = parseMentions(trimmed, orderedRoles);
    const now = Date.now();
    const userMsg = {
      id: generateId(),
      role: 'user',
      content: trimmed,
      mentions: mentioned.map((r) => r.id),
      timestamp: now,
    };

    const nextList = [...(state.groupMessages[targetSessionId] || []), userMsg];
    const defaultTitle = t('newChat');
    const nextSessions = sortSessions(
      state.sessions.map((s) =>
        s.id === targetSessionId
          ? {
              ...s,
              mode: 'group',
              title: (!s.title || s.title === defaultTitle || s.title === '新对话')
                ? summarizeTitle(trimmed, defaultTitle)
                : s.title,
              updatedAt: now,
            }
          : s
      )
    );

    setState((prev) => ({
      ...prev,
      sessions: nextSessions,
      groupMessages: { ...prev.groupMessages, [targetSessionId]: nextList },
    }));
    saveLocalSessions(nextSessions);
    saveLocalGroupMessages(state.groupMessages);
    sendHostPatch({
      sessions: nextSessions,
      groupMessageUpdates: [{ sessionId: targetSessionId, list: nextList }],
    });

    if (mentioned.length > 0) {
      triggerGroupRoles(targetSessionId, mentioned.map((r) => r.id));
    }
    return { sent: true, mentioned };
  }

  function retryGroupMessage(sessionId, messageId) {
    if (!isSessionAlive(sessionId)) return false;
    const list = state.groupMessages[sessionId] || [];
    const idx = list.findIndex((m) => m.id === messageId && m.role === 'assistant');
    if (idx === -1) return false;
    const targetMsg = list[idx];
    const role = state.roles.find((r) => r.id === targetMsg.roleId) || {
      id: targetMsg.roleId,
      name: targetMsg.roleName || t('unnamedRole'),
      prompt: '',
      provider: targetMsg.provider,
      model: targetMsg.model,
    };
    stopGroupQueue(sessionId);
    const contextMessages = list.slice(0, idx);
    setState((prev) => ({
      ...prev,
      groupQueues: {
        ...prev.groupQueues,
        [sessionId]: { activeRoleId: role.id, waitingRoleIds: [] },
      },
    }));
    runOneGroupTurn(sessionId, role, {
      contextMessages,
      replaceMsgId: messageId,
      questionText: t('groupContinuePrompt'),
    }).finally(() => {
      setState((prev) => {
        if (!(sessionId in prev.groupQueues)) return prev;
        const nextQueues = { ...prev.groupQueues };
        delete nextQueues[sessionId];
        return { ...prev, groupQueues: nextQueues };
      });
    });
    return true;
  }

  function summarizeSession(sessionId = state.activeSessionId) {
    if (!isSessionAlive(sessionId)) return false;
    const session = state.sessions.find((s) => s.id === sessionId);
    let promptText = null;
    if (session?.mode === 'group') {
      promptText = buildGroupModeratorPrompt(state.groupMessages[sessionId] || []);
    } else {
      const roleMessages = state.messages[sessionId] || {};
      const orderedRoles = [...state.roles].sort((a, b) => a.order - b.order);

      let lastQuestion = '';
      let latestTs = 0;
      for (const list of Object.values(roleMessages)) {
        if (!Array.isArray(list)) continue;
        for (let i = list.length - 1; i >= 0; i--) {
          if (list[i]?.role === 'user' && list[i]?.content && (list[i].timestamp || 0) >= latestTs) {
            latestTs = list[i].timestamp || 0;
            lastQuestion = list[i].content;
            break;
          }
        }
      }
      promptText = buildModeratorPrompt(orderedRoles, roleMessages, lastQuestion);
    }
    if (!promptText) {
      showToast(t('summaryNeedReplies'));
      return false;
    }

    const loadKey = `${sessionId}:${SUMMARY_LOAD_KEY_SUFFIX}`;
    stopStreamByKey(loadKey);
    const controller = new AbortController();
    abortControllers.set(loadKey, controller);

    const chosenModel = state.summaryModel || state.selectedModel || {};
    const startTs = Date.now();
    const initialSummary = {
      content: '',
      reasoning: '',
      timestamp: startTs,
      hidden: false,
      ...(chosenModel.provider && chosenModel.model
        ? { provider: chosenModel.provider, model: chosenModel.model }
        : {}),
    };

    setState((prev) => ({
      ...prev,
      loadingMap: { ...prev.loadingMap, [loadKey]: true },
      summaries: { ...prev.summaries, [sessionId]: initialSummary },
    }));
    scheduleSummaryPersist(sessionId, initialSummary);

    askRoleStream({
      role: {
        id: SUMMARY_LOAD_KEY_SUFFIX,
        name: t('summaryModeratorName'),
        prompt: t('summarySystemPrompt'),
      },
      question: promptText,
      history: [],
      purpose: 'summary',
      provider: chosenModel.provider,
      model: chosenModel.model,
      signal: controller.signal,
      onDelta: (partial) => {
        if (controller.signal.aborted || !isSessionAlive(sessionId)) return;
        const next = { ...(state.summaries[sessionId] || initialSummary), content: partial, hidden: false };
        setState((prev) => ({ ...prev, summaries: { ...prev.summaries, [sessionId]: next } }));
        scheduleSummaryPersist(sessionId, next);
      },
      onReasoning: (partialReasoning) => {
        if (controller.signal.aborted || !isSessionAlive(sessionId)) return;
        const next = { ...(state.summaries[sessionId] || initialSummary), reasoning: partialReasoning };
        setState((prev) => ({ ...prev, summaries: { ...prev.summaries, [sessionId]: next } }));
        scheduleSummaryPersist(sessionId, next);
      },
    })
      .then((result) => {
        if (!isSessionAlive(sessionId)) return;
        const finalSummary = {
          ...(state.summaries[sessionId] || initialSummary),
          content: result.empty ? t('emptyReply') : result.content,
          reasoning: result.reasoning || state.summaries[sessionId]?.reasoning || undefined,
          durationMs: result.durationMs ?? (Date.now() - startTs),
          provider: result.provider || chosenModel.provider,
          model: result.model || chosenModel.model,
          ...(result.usage ? { usage: result.usage } : {}),
          error: Boolean(result.empty),
          hidden: false,
        };
        if (!finalSummary.reasoning) delete finalSummary.reasoning;
        setState((prev) => ({ ...prev, summaries: { ...prev.summaries, [sessionId]: finalSummary } }));
        saveLocalSummaries(state.summaries);
        pendingSummaryUpdates.delete(sessionId);
        sendHostPatch({ summaryUpdates: [{ sessionId, summary: finalSummary }] });
      })
      .catch((err) => {
        if (!isSessionAlive(sessionId)) return;
        const aborted = isAbortError(err) || controller.signal.aborted;
        const cur = state.summaries[sessionId] || initialSummary;
        const finalSummary = {
          ...cur,
          durationMs: Date.now() - startTs,
          aborted,
          error: !aborted,
          content: aborted ? (cur.content || t('stoppedByUser')) : t('errorPrefix', { message: err?.message || t('streamFailed') }),
        };
        setState((prev) => ({ ...prev, summaries: { ...prev.summaries, [sessionId]: finalSummary } }));
        saveLocalSummaries(state.summaries);
        pendingSummaryUpdates.delete(sessionId);
        sendHostPatch({ summaryUpdates: [{ sessionId, summary: finalSummary }] });
      })
      .finally(() => {
        if (abortControllers.get(loadKey) === controller) {
          abortControllers.delete(loadKey);
        }
        setState((prev) => {
          if (!(loadKey in prev.loadingMap)) return prev;
          const nextLoading = { ...prev.loadingMap };
          delete nextLoading[loadKey];
          return { ...prev, loadingMap: nextLoading };
        });
      });

    return true;
  }

  function toggleSummaryHidden(sessionId, hidden) {
    const cur = state.summaries[sessionId];
    if (!cur) return;
    const next = { ...cur, hidden };
    setState((prev) => ({ ...prev, summaries: { ...prev.summaries, [sessionId]: next } }));
    saveLocalSummaries(state.summaries);
    sendHostPatch({ summaryUpdates: [{ sessionId, summary: next }] });
  }

  function clearSummary(sessionId) {
    stopSummaryStream(sessionId);
    pendingSummaryUpdates.delete(sessionId);
    const nextSummaries = { ...state.summaries };
    delete nextSummaries[sessionId];
    setState((prev) => ({ ...prev, summaries: nextSummaries }));
    saveLocalSummaries(nextSummaries);
    sendHostPatch({ summaryUpdates: [{ sessionId, summary: null }] });
  }

  return {
    getSnapshot: () => state,
    subscribe: (fn) => {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
    hydrateFromHost,
    showToast,
    dismissToast,
    clearStorageWarning,
    setRoles,
    updateRole,
    setRoleModel,
    enableAllRoles,
    addOrSaveRole,
    deleteRole,
    cleanupOrphanMessages,
    setLayoutMode,
    setDefaultMode,
    setSessionMode,
    setSelectedModel,
    setSummaryModel,
    setActiveSessionId,
    createNewSession,
    renameSession,
    togglePinSession,
    deleteSession,
    sendQuestion,
    sendGroupMessage,
    triggerGroupRoles,
    retryGroupMessage,
    stopGroupQueue,
    retryRole,
    stopRoleStream,
    stopSummaryStream,
    stopAllInSession,
    summarizeSession,
    toggleSummaryHidden,
    clearSummary,
  };
}

let singletonStore = null;
function getStore() {
  if (!singletonStore) singletonStore = createKanbanStore();
  return singletonStore;
}

module.exports = {
  createKanbanStore,
  getStore,
};
