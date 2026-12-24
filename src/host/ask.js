import {
  ANTIGRAVITY_EMPTY_MESSAGE,
  ANTIGRAVITY_PROVIDER,
  DEFAULT_MODEL,
  DEFAULT_PROVIDER,
  EMPTY_RESPONSE_MESSAGE,
  MAX_ASK_BODY_BYTES,
  sendJson,
} from './constants.js';
import { HttpError, buildLlmMessages, readJsonBody } from './history.js';

function isAbortError(err) {
  return err?.name === 'AbortError' || err?.code === 'ABORT_ERR';
}

export function createAskHandler({ llm, agentDefaultModel }) {
  return async (req, res) => {
    if (req.method !== 'POST') {
      sendJson(res, 405, { error: 'Method not allowed' });
      return;
    }

    let closed = false;
    const abortController = new AbortController();

    function sendEvent(type, payload) {
      if (closed || res.writableEnded || res.destroyed) return;
      try {
        res.write(`data: ${JSON.stringify({ type, ...payload })}\n\n`);
      } catch {
        closed = true;
      }
    }

    const markClosed = () => {
      if (!res.writableEnded) {
        closed = true;
        abortController.abort();
      }
    };
    res.on('close', markClosed);
    res.on('error', () => {
      closed = true;
      abortController.abort();
    });

    const startTime = Date.now();
    try {
      const body = await readJsonBody(req, MAX_ASK_BODY_BYTES);
      const {
        role,
        question,
        history,
        provider: reqProvider,
        model: reqModel,
        purpose,
      } = body && typeof body === 'object' ? body : {};

      const selection = agentDefaultModel?.currentSelection?.();
      const roleProvider = typeof role?.provider === 'string' && role.provider.trim() ? role.provider.trim() : '';
      const roleModel = typeof role?.model === 'string' && role.model.trim() ? role.model.trim() : '';
      const provider = (typeof reqProvider === 'string' && reqProvider.trim())
        || roleProvider
        || selection?.provider
        || DEFAULT_PROVIDER;
      const model = (typeof reqModel === 'string' && reqModel.trim())
        || roleModel
        || selection?.model
        || DEFAULT_MODEL;

      const messages = buildLlmMessages({ history, question, provider, model });
      const systemPrompt = (role?.prompt && typeof role.prompt === 'string' && role.prompt.trim())
        ? role.prompt.trim()
        : undefined;

      if (closed || abortController.signal.aborted) return;

      res.writeHead(200, {
        'Content-Type': 'text/event-stream; charset=utf-8',
        'Cache-Control': 'no-cache, no-transform',
        'Connection': 'keep-alive',
        'X-Accel-Buffering': 'no',
      });
      res.flushHeaders?.();
      try { res.write(': open\n\n'); } catch {}

      const stream = llm.stream({
        provider,
        model,
        ...(systemPrompt ? { system: systemPrompt } : {}),
        messages,
        purpose: purpose === 'summary' ? 'multirole-kanban-summary' : 'multirole-kanban',
        signal: abortController.signal,
      });

      let finished = false;
      let errorMessage = null;
      let errorCode = null;
      let textLength = 0;
      let reasoningLength = 0;
      let usage = null;
      let finishReason = null;

      for await (const chunk of stream) {
        if (closed || abortController.signal.aborted) break;
        if (!chunk || typeof chunk !== 'object') continue;

        if (chunk.type === 'text-delta' || chunk.type === 'text') {
          const text = typeof chunk.text === 'string' ? chunk.text : '';
          if (text) {
            textLength += text.length;
            sendEvent('delta', { text });
          }
        } else if (chunk.type === 'reasoning-delta' || chunk.type === 'reasoning' || chunk.type === 'thinking-delta' || chunk.type === 'thinking') {
          const text = typeof chunk.text === 'string' ? chunk.text : '';
          if (text) {
            reasoningLength += text.length;
            sendEvent('reasoning', { text });
          }
        } else if (chunk.type === 'block-end' && chunk.block) {
          if (chunk.block.type === 'text' && chunk.block.text && textLength === 0) {
            textLength = chunk.block.text.length;
            sendEvent('delta', { text: chunk.block.text });
          } else if (chunk.block.type === 'reasoning' && chunk.block.text && reasoningLength === 0) {
            reasoningLength = chunk.block.text.length;
            sendEvent('reasoning', { text: chunk.block.text });
          }
        } else if (chunk.type === 'usage' && chunk.usage) {
          usage = chunk.usage;
        } else if (chunk.type === 'finish') {
          if (chunk.usage) usage = chunk.usage;
          finishReason = chunk.reason?.kind || 'stop';
          if (chunk.reason?.kind === 'error') {
            errorCode = chunk.reason.failure?.code || 'llm_error';
            errorMessage = chunk.reason.failure?.message || JSON.stringify(chunk.reason.failure || 'LLM error');
          } else if (chunk.reason?.kind === 'aborted') {
            errorCode = 'aborted';
            errorMessage = chunk.reason.failure?.message || 'LLM aborted';
          } else if (textLength === 0) {
            if (provider === ANTIGRAVITY_PROVIDER) {
              errorCode = 'antigravity_empty';
              errorMessage = ANTIGRAVITY_EMPTY_MESSAGE;
            } else {
              errorCode = 'empty_response';
              errorMessage = EMPTY_RESPONSE_MESSAGE;
            }
          } else {
            finished = true;
            sendEvent('finish', {
              provider,
              model,
              durationMs: Date.now() - startTime,
              ...(usage ? { usage } : {}),
              finishReason,
            });
          }
        }
      }

      if (!closed && !res.writableEnded) {
        if (errorMessage) {
          sendEvent('error', { message: errorMessage, code: errorCode || 'llm_error' });
        } else if (!finished) {
          if (textLength === 0) {
            sendEvent('error', {
              message: provider === ANTIGRAVITY_PROVIDER ? ANTIGRAVITY_EMPTY_MESSAGE : EMPTY_RESPONSE_MESSAGE,
              code: provider === ANTIGRAVITY_PROVIDER ? 'antigravity_empty' : 'empty_response',
            });
          } else {
            sendEvent('finish', {
              provider,
              model,
              durationMs: Date.now() - startTime,
              ...(usage ? { usage } : {}),
              finishReason: finishReason || 'stop',
            });
          }
        }
        res.end();
      }
    } catch (err) {
      if (closed || isAbortError(err)) {
        if (!res.writableEnded && !closed) {
          try { res.end(); } catch {}
        }
        return;
      }
      const status = err instanceof HttpError ? err.status : 500;
      const code = err instanceof HttpError ? err.code : 'internal_error';
      if (status >= 500) {
        process.stderr.write(`[multirole-kanban] handler error: ${err?.message || String(err)}\n`);
      }
      if (!res.headersSent && !closed) {
        sendJson(res, status, { error: err?.message || 'Internal error', code });
      } else if (!closed && !res.writableEnded) {
        sendEvent('error', { message: err?.message || 'Internal error', code });
        res.end();
      }
    }
  };
}

export function createModelHandler({ llm, agentDefaultModel }) {
  return async (req, res) => {
    if (req.method !== 'GET') {
      sendJson(res, 405, { error: 'Method not allowed' });
      return;
    }
    const selection = agentDefaultModel?.currentSelection?.();
    const provider = selection?.provider || DEFAULT_PROVIDER;
    const model = selection?.model || DEFAULT_MODEL;

    const groups = [];
    if (typeof llm?.listProviders === 'function' && typeof llm?.listModels === 'function') {
      try {
        const providers = llm.listProviders() || [];
        for (const p of providers) {
          if (!p?.id) continue;
          try {
            const models = await llm.listModels(p.id);
            if (Array.isArray(models) && models.length > 0) {
              groups.push({
                id: p.id,
                name: p.name || p.id,
                models: models
                  .filter((m) => m && m.id)
                  .map((m) => ({
                    id: m.id,
                    name: m.name || m.id,
                    ...(m.description ? { description: m.description } : {}),
                  })),
              });
            }
          } catch {}
        }
      } catch {}
    }

    groups.sort((a, b) => {
      const aIsAgent = a.id === ANTIGRAVITY_PROVIDER ? 1 : 0;
      const bIsAgent = b.id === ANTIGRAVITY_PROVIDER ? 1 : 0;
      return aIsAgent - bIsAgent;
    });

    sendJson(res, 200, { provider, model, groups });
  };
}
