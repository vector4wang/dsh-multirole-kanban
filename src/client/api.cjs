const { ANTIGRAVITY_PROVIDER, ASK_ENDPOINT, MODEL_ENDPOINT } = require('./constants.cjs');
const { t } = require('./i18n.cjs');

/**
 * Stream a single role or moderator summary reply over SSE.
 * Emits incremental `onDelta` and `onReasoning` updates and resolves with
 * `{ content, reasoning, provider, model, durationMs, usage, finishReason }`.
 */
async function askRoleStream({
  role,
  question,
  history,
  provider,
  model,
  purpose,
  signal,
  onDelta,
  onReasoning,
}) {
  const response = await fetch(ASK_ENDPOINT, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    signal,
    body: JSON.stringify({
      role,
      question,
      history,
      purpose,
      ...(provider && model ? { provider, model } : {}),
    }),
  });

  if (!response.ok) {
    const text = await response.text().catch(() => '');
    throw new Error(t('requestFailed', { status: response.status, text: text.slice(0, 300) }));
  }

  const reader = response.body?.getReader();
  if (!reader) {
    throw new Error(t('streamReadFailed'));
  }

  const decoder = new TextDecoder();
  let buffer = '';
  let fullText = '';
  let fullReasoning = '';
  let lastProvider = provider || null;
  let lastModel = model || null;
  let durationMs = null;
  let usage = null;
  let finishReason = null;

  function processEventLine(rawLine) {
    const trimmed = rawLine.trim();
    if (!trimmed.startsWith('data:')) return;
    let event;
    try {
      event = JSON.parse(trimmed.slice(5).trim());
    } catch {
      return;
    }
    if (!event || typeof event !== 'object') return;
    if (event.type === 'delta' && typeof event.text === 'string') {
      fullText += event.text;
      if (onDelta) onDelta(fullText);
    } else if (event.type === 'reasoning' && typeof event.text === 'string') {
      fullReasoning += event.text;
      if (onReasoning) onReasoning(fullReasoning);
    } else if (event.type === 'finish') {
      if (event.provider) lastProvider = event.provider;
      if (event.model) lastModel = event.model;
      if (typeof event.durationMs === 'number') durationMs = event.durationMs;
      if (event.usage) usage = event.usage;
      if (event.finishReason) finishReason = event.finishReason;
    } else if (event.type === 'error') {
      const msg = event.code === 'antigravity_empty'
        ? t('antigravityEmptyError')
        : event.code === 'empty_response'
          ? t('emptyResponseError')
          : (event.message || t('streamFailed'));
      const err = new Error(msg);
      err.code = event.code || 'stream_error';
      throw err;
    }
  }

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split('\n');
      buffer = lines.pop() || '';
      for (const line of lines) {
        processEventLine(line);
      }
    }
    if (buffer.trim()) {
      processEventLine(buffer);
    }
  } finally {
    try { reader.releaseLock(); } catch {}
  }

  if (!fullText) {
    if (lastProvider === ANTIGRAVITY_PROVIDER) {
      const err = new Error(t('antigravityEmptyError'));
      err.code = 'antigravity_empty';
      throw err;
    }
    return {
      content: '',
      reasoning: fullReasoning,
      provider: lastProvider,
      model: lastModel,
      durationMs,
      usage,
      finishReason,
      empty: true,
    };
  }

  return {
    content: fullText,
    reasoning: fullReasoning,
    provider: lastProvider,
    model: lastModel,
    durationMs,
    usage,
    finishReason,
    empty: false,
  };
}

async function loadModelCatalog(hostRemote) {
  let groups = [];
  let defaultModel = null;
  let hostLocale = null;

  // 1. Primary source: Host /api/multirole-kanban/model backed by llm.listProviders()/listModels()
  try {
    const resp = await fetch(MODEL_ENDPOINT, { headers: { Accept: 'application/json' } });
    if (resp.ok) {
      const data = await resp.json();
      if (data?.model) {
        defaultModel = { provider: data.provider || '', model: data.model };
      }
      if (Array.isArray(data?.groups) && data.groups.length > 0) {
        groups = [...data.groups].sort((a, b) => {
          const aIsAgent = a.id === ANTIGRAVITY_PROVIDER ? 1 : 0;
          const bIsAgent = b.id === ANTIGRAVITY_PROVIDER ? 1 : 0;
          return aIsAgent - bIsAgent;
        });
      }
    }
  } catch {}

  // 2. Fallback: DSH client RPC session.modelCatalog()
  if (groups.length === 0) {
    try {
      if (hostRemote?.session?.modelCatalog) {
        const res = await hostRemote.session.modelCatalog();
        if (res?.ok && res.value) {
          const rawGroups = Array.isArray(res.value.groups) ? res.value.groups : [];
          if (rawGroups.length > 0) {
            groups = [...rawGroups].sort((a, b) => {
              const aIsAgent = a.id === ANTIGRAVITY_PROVIDER ? 1 : 0;
              const bIsAgent = b.id === ANTIGRAVITY_PROVIDER ? 1 : 0;
              return aIsAgent - bIsAgent;
            });
          }
          if (!defaultModel && res.value.default?.model) {
            defaultModel = { provider: res.value.default.provider || '', model: res.value.default.model };
          }
        }
      }
    } catch {}
  }

  // 3. Locale & final default fallback from settings.describe()
  try {
    if (hostRemote?.settings?.describe) {
      const res = await hostRemote.settings.describe();
      const list = res?.ok && Array.isArray(res.value?.namespaces) ? res.value.namespaces : [];
      const localeNs = list.find((item) => item && (item.ns === 'locale' || item.id === 'locale'));
      if (localeNs?.value?.preference === 'zh' || localeNs?.value?.preference === 'en') {
        hostLocale = localeNs.value.preference;
      }
      if (!defaultModel) {
        const target =
          list.find((item) => item && (item.ns === 'agent-default-model' || item.id === 'agent-default-model')) ||
          list.find((item) => item?.value && typeof item.value.provider === 'string' && typeof item.value.model === 'string');
        if (target?.value?.model) {
          defaultModel = { provider: target.value.provider || '', model: target.value.model };
        }
      }
    }
  } catch {}

  return { groups, defaultModel, hostLocale };
}

module.exports = {
  askRoleStream,
  loadModelCatalog,
};
