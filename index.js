export function apply(ctx) {
  ctx.inject(['webServer', 'llm', 'agentDefaultModel'], (scope) => {
    const webServer = scope.get('webServer');
    const llm = scope.get('llm');
    const agentDefaultModel = scope.get('agentDefaultModel');

    const toContent = (text) => [{ type: 'text', text }];

    const handler = async (req, res) => {
      if (req.method !== 'POST') {
        res.writeHead(405, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Method not allowed' }));
        return;
      }

      let closed = false;
      const abortController = new AbortController();
      function sendEvent(type, payload) {
        if (closed) return;
        try {
          res.write(`data: ${JSON.stringify({ type, ...payload })}\n\n`);
        } catch {}
      }

      res.on('close', () => {
        if (!res.writableEnded) {
          closed = true;
          abortController.abort();
        }
      });
      res.on('error', () => {
        closed = true;
        abortController.abort();
      });

      try {
        const chunks = [];
        for await (const chunk of req) chunks.push(chunk);
        const { role, question, history, provider: reqProvider, model: reqModel } = JSON.parse(Buffer.concat(chunks).toString('utf8'));

        const selection = agentDefaultModel?.currentSelection?.();
        const provider = reqProvider || selection?.provider || 'deepseek';
        const model = reqModel || selection?.model || 'deepseek-chat';

        const rawHistory = Array.isArray(history) ? history.slice(0, -1) : [];
        const cleanedHistory = [];
        for (const m of rawHistory) {
          if (!m || m.error) continue;
          const contentText = typeof m.content === 'string' ? m.content.trim() : '';
          if (!contentText) continue;
          if (m.role !== 'user' && m.role !== 'assistant') continue;
          const prev = cleanedHistory[cleanedHistory.length - 1];
          if (prev && prev.role === m.role) {
            prev.content += '\n\n' + contentText;
          } else {
            cleanedHistory.push({ role: m.role, content: contentText });
          }
        }

        const systemPrompt = (role?.prompt && typeof role.prompt === 'string' && role.prompt.trim())
          ? role.prompt.trim()
          : undefined;

        const messages = [];
        for (const m of cleanedHistory) {
          if (m.role === 'assistant') {
            messages.push({
              role: 'assistant',
              content: toContent(m.content),
              source: { kind: 'model', provider, model },
            });
          } else {
            messages.push({ role: 'user', content: toContent(m.content) });
          }
        }
        const currentQuestion = String(question || '').trim();
        const lastMsg = messages[messages.length - 1];
        if (lastMsg && lastMsg.role === 'user') {
          lastMsg.content = toContent(lastMsg.content[0].text + '\n\n' + currentQuestion);
        } else {
          messages.push({ role: 'user', content: toContent(currentQuestion) });
        }

        if (closed) return;

        res.writeHead(200, {
          'Content-Type': 'text/event-stream; charset=utf-8',
          'Cache-Control': 'no-cache',
          'Connection': 'keep-alive',
        });
        res.flushHeaders?.();

        const stream = llm.stream({
          provider,
          model,
          ...(systemPrompt ? { system: systemPrompt } : {}),
          messages,
          purpose: 'multirole-kanban',
          signal: abortController.signal,
        });

        let finished = false;
        let errorMessage = null;
        let textLength = 0;

        for await (const chunk of stream) {
          if (closed) break;
          if (chunk.type === 'text-delta' || chunk.type === 'text') {
            textLength += (chunk.text || '').length;
            sendEvent('delta', { text: chunk.text });
          } else if (chunk.type === 'block-end' && chunk.block?.type === 'text' && chunk.block.text) {
            if (textLength === 0) {
              sendEvent('delta', { text: chunk.block.text });
              textLength = chunk.block.text.length;
            }
          } else if (chunk.type === 'finish') {
            if (chunk.reason?.kind === 'error') {
              errorMessage = chunk.reason.failure?.message || JSON.stringify(chunk.reason.failure);
            } else if (chunk.reason?.kind === 'aborted') {
              errorMessage = chunk.reason.failure?.message || 'LLM aborted';
            } else if (textLength === 0) {
              errorMessage = provider === 'antigravity'
                ? 'antigravity 为 Agent 通道，触发工具调用时会被拦截导致无正文输出，请在看板输入框上方切换为纯对话模型'
                : '模型未返回正文内容（仅返回思考过程或空响应），请点击重试';
            } else {
              finished = true;
              sendEvent('finish', { provider, model });
            }
          }
        }

        if (!closed) {
          if (errorMessage) {
            sendEvent('error', { message: errorMessage });
          } else if (!finished) {
            sendEvent('finish', { provider, model });
          }
          res.end();
        }
      } catch (err) {
        process.stderr.write('[multirole-kanban] handler error: ' + (err?.message || String(err)) + '\n');
        if (!res.headersSent) {
          res.writeHead(500, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ error: err.message || 'Internal error' }));
        } else if (!closed) {
          sendEvent('error', { message: err.message || 'Internal error' });
          res.end();
        }
      }
    };

    const modelHandler = (req, res) => {
      if (req.method !== 'GET') {
        res.writeHead(405, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Method not allowed' }));
        return;
      }
      const selection = agentDefaultModel?.currentSelection?.();
      const provider = selection?.provider || 'deepseek';
      const model = selection?.model || 'deepseek-chat';
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ provider, model }));
    };

    const disposeAsk = webServer.register({
      kind: 'exact',
      path: '/api/multirole-kanban/ask',
      handler,
    });
    const disposeModel = webServer.register({
      kind: 'exact',
      path: '/api/multirole-kanban/model',
      handler: modelHandler,
    });
    return () => {
      disposeAsk?.();
      disposeModel?.();
    };
  });
}
