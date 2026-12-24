import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { EventEmitter } from 'node:events';
import { Readable } from 'node:stream';
import test from 'node:test';
import { HttpError, buildLlmMessages, readJsonBody } from '../src/host/history.js';
import { createStateStore } from '../src/host/storage.js';
import { createAskHandler, createModelHandler } from '../src/host/ask.js';

function createMockReq(method, body = null) {
  const stream = body === null
    ? Readable.from([])
    : Readable.from([Buffer.from(typeof body === 'string' ? body : JSON.stringify(body), 'utf8')]);
  stream.method = method;
  stream.headers = { 'content-type': 'application/json' };
  return stream;
}

function createMockRes() {
  const emitter = new EventEmitter();
  const chunks = [];
  const res = Object.assign(emitter, {
    statusCode: 200,
    headers: {},
    headersSent: false,
    writableEnded: false,
    destroyed: false,
    writeHead(status, headers = {}) {
      this.statusCode = status;
      this.headers = headers;
      this.headersSent = true;
    },
    flushHeaders() {
      this.headersSent = true;
    },
    write(chunk) {
      chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(String(chunk)));
      return true;
    },
    end(chunk) {
      if (chunk !== undefined) this.write(chunk);
      this.writableEnded = true;
      this.emit('close');
    },
    getText() {
      return Buffer.concat(chunks).toString('utf8');
    },
    getJson() {
      return JSON.parse(this.getText());
    },
    getSseEvents() {
      return this.getText()
        .split('\n')
        .map((l) => l.trim())
        .filter((l) => l.startsWith('data:'))
        .map((l) => JSON.parse(l.slice(5).trim()));
    },
  });
  return res;
}

test('readJsonBody parses valid JSON and rejects invalid/empty/oversized payloads', async () => {
  const ok = await readJsonBody(createMockReq('POST', { a: 1 }), 1024);
  assert.deepEqual(ok, { a: 1 });

  await assert.rejects(
    () => readJsonBody(createMockReq('POST', '{not json'), 1024),
    (err) => err instanceof HttpError && err.status === 400 && err.code === 'invalid_json'
  );

  await assert.rejects(
    () => readJsonBody(createMockReq('POST', ''), 1024),
    (err) => err instanceof HttpError && err.status === 400 && err.code === 'empty_body'
  );

  await assert.rejects(
    () => readJsonBody(createMockReq('POST', 'x'.repeat(200)), 100),
    (err) => err instanceof HttpError && err.status === 413 && err.code === 'payload_too_large'
  );
});

test('buildLlmMessages only drops matching trailing user message and enforces limits', () => {
  const matching = buildLlmMessages({
    history: [
      { role: 'user', content: 'Q1' },
      { role: 'assistant', content: 'A1' },
      { role: 'user', content: 'Q2' },
    ],
    question: 'Q2',
    provider: 'deepseek',
    model: 'deepseek-chat',
  });
  assert.equal(matching.length, 3);
  assert.equal(matching[2].content[0].text, 'Q2');

  // Non-matching trailing user entry must NOT be silently dropped
  const nonMatching = buildLlmMessages({
    history: [
      { role: 'user', content: 'Q1' },
      { role: 'assistant', content: 'A1' },
      { role: 'user', content: 'Earlier note' },
    ],
    question: 'Follow up',
    provider: 'deepseek',
    model: 'deepseek-chat',
  });
  assert.equal(nonMatching.length, 3);
  assert.match(nonMatching[2].content[0].text, /Earlier note/);
  assert.match(nonMatching[2].content[0].text, /Follow up/);

  // Filters errors and merges consecutive same roles
  const cleaned = buildLlmMessages({
    history: [
      { role: 'assistant', content: 'Orphan leading' },
      { role: 'user', content: 'Hi' },
      { role: 'assistant', content: 'Bad', error: true },
      { role: 'assistant', content: 'Good 1' },
      { role: 'assistant', content: 'Good 2' },
    ],
    question: 'Next',
    provider: 'deepseek',
    model: 'deepseek-chat',
  });
  assert.equal(cleaned.length, 3);
  assert.equal(cleaned[0].role, 'user');
  assert.equal(cleaned[1].content[0].text, 'Good 1\n\nGood 2');

  // Message count limit + character budget
  const huge = Array.from({ length: 20 }, (_, i) => ({
    role: i % 2 === 0 ? 'user' : 'assistant',
    content: `msg-${i}-${'a'.repeat(50)}`,
  }));
  const bounded = buildLlmMessages({
    history: huge,
    question: 'Final',
    provider: 'deepseek',
    model: 'deepseek-chat',
    maxMessages: 4,
    maxChars: 500,
  });
  assert.ok(bounded.length <= 5);
  assert.equal(bounded[bounded.length - 1].content[0].text, 'Final');
});

test('createStateStore persists atomically, patches incrementally, and blocks prototype keys', async () => {
  const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'mrk-test-'));
  try {
    const store = createStateStore({ dataDir: tmpDir });
    const initial = await store.getState();
    assert.equal(initial.initialized, false);

    await store.replaceState({
      roles: [{ id: 'r1', name: 'PM', prompt: 'p', enabled: true, order: 0 }],
      rolesVersion: '5',
      sessions: [{ id: 's1', title: 'Chat 1' }],
      messages: {
        s1: { r1: [{ role: 'user', content: 'hi' }], __proto__: [{ evil: true }] },
      },
      summaries: {},
      settings: { layoutMode: 'grid' },
    });

    await store.patchState({
      messageUpdates: [
        { sessionId: 's1', roleId: 'r1', list: [{ role: 'user', content: 'hi' }, { role: 'assistant', content: 'hello' }] },
        { sessionId: 'constructor', roleId: 'r1', list: [{ role: 'user', content: 'bad' }] },
      ],
      groupMessageUpdates: [
        { sessionId: 's1', list: [{ id: 'g1', role: 'user', content: '@PM hi' }] },
        { sessionId: '__proto__', list: [{ id: 'bad', role: 'user', content: 'evil' }] },
      ],
      summaryUpdates: [{ sessionId: 's1', summary: { content: 'Summary text' } }],
    });

    // Reload from disk with fresh instance
    const reloadedStore = createStateStore({ dataDir: tmpDir });
    const reloaded = await reloadedStore.getState();
    assert.equal(reloaded.initialized, true);
    assert.equal(reloaded.messages.s1.r1.length, 2);
    assert.equal(reloaded.groupMessages.s1.length, 1);
    assert.equal(reloaded.summaries.s1.content, 'Summary text');
    assert.equal(Object.prototype.hasOwnProperty.call(reloaded.messages.s1, '__proto__'), false);
    assert.equal(Object.prototype.hasOwnProperty.call(reloaded.messages, 'constructor'), false);
    assert.equal(Object.prototype.hasOwnProperty.call(reloaded.groupMessages, '__proto__'), false);

    await reloadedStore.patchState({ deleteSessionIds: ['s1'] });
    const afterDel = await reloadedStore.getState();
    assert.equal(afterDel.messages.s1, undefined);
    assert.equal(afterDel.groupMessages.s1, undefined);
    assert.equal(afterDel.summaries.s1, undefined);
  } finally {
    await fs.rm(tmpDir, { recursive: true, force: true });
  }
});

test('createAskHandler streams reasoning, deltas, usage, and respects role model override', async () => {
  let capturedParams = null;
  const mockLlm = {
    async *stream(params) {
      capturedParams = params;
      yield { type: 'reasoning-delta', index: 0, text: 'Let me think...' };
      yield { type: 'text-delta', index: 1, text: 'Hello ' };
      yield { type: 'text-delta', index: 1, text: 'world!' };
      yield { type: 'usage', usage: { inputTokens: 12, outputTokens: 5, reasoningTokens: 4 } };
      yield { type: 'finish', reason: { kind: 'stop' } };
    },
  };
  const handler = createAskHandler({
    llm: mockLlm,
    agentDefaultModel: { currentSelection: () => ({ provider: 'deepseek', model: 'deepseek-chat' }) },
  });

  const req = createMockReq('POST', {
    role: { id: 'r1', name: 'Architect', prompt: 'Be concise', provider: 'openai', model: 'gpt-5' },
    question: 'Explain SSE',
    history: [],
  });
  const res = createMockRes();
  await handler(req, res);

  assert.equal(res.statusCode, 200);
  assert.equal(capturedParams.provider, 'openai');
  assert.equal(capturedParams.model, 'gpt-5');
  const events = res.getSseEvents();
  assert.equal(events[0].type, 'reasoning');
  assert.equal(events[0].text, 'Let me think...');
  assert.equal(events[1].type, 'delta');
  assert.equal(events[2].type, 'delta');
  const finish = events.find((e) => e.type === 'finish');
  assert.ok(finish);
  assert.equal(finish.provider, 'openai');
  assert.equal(finish.usage.inputTokens, 12);
  assert.equal(typeof finish.durationMs, 'number');
});

test('createAskHandler returns 400 on invalid JSON and antigravity_empty code on empty agent output', async () => {
  const emptyLlm = {
    async *stream() {
      yield { type: 'finish', reason: { kind: 'stop' } };
    },
  };
  const handler = createAskHandler({
    llm: emptyLlm,
    agentDefaultModel: { currentSelection: () => ({ provider: 'antigravity', model: 'agent-1' }) },
  });

  const badRes = createMockRes();
  await handler(createMockReq('POST', '{broken'), badRes);
  assert.equal(badRes.statusCode, 400);
  assert.equal(badRes.getJson().code, 'invalid_json');

  const emptyRes = createMockRes();
  await handler(createMockReq('POST', { question: 'hi', role: { name: 'PM' } }), emptyRes);
  assert.equal(emptyRes.statusCode, 200);
  const events = emptyRes.getSseEvents();
  assert.equal(events[0].type, 'error');
  assert.equal(events[0].code, 'antigravity_empty');

  const modelRes = createMockRes();
  await createModelHandler({
    llm: {
      listProviders: () => [
        { id: 'antigravity', name: 'Antigravity' },
        { id: 'deepseek', name: 'DeepSeek' },
      ],
      listModels: async (provider) =>
        provider === 'deepseek'
          ? [{ id: 'deepseek-chat', name: 'DeepSeek Chat' }, { id: 'deepseek-reasoner', name: 'DeepSeek R1' }]
          : [{ id: 'gemini-helium', name: 'Gemini Helium' }],
    },
    agentDefaultModel: { currentSelection: () => ({ provider: 'deepseek', model: 'deepseek-reasoner' }) },
  })(
    createMockReq('GET'),
    modelRes
  );
  const modelJson = modelRes.getJson();
  assert.equal(modelJson.provider, 'deepseek');
  assert.equal(modelJson.model, 'deepseek-reasoner');
  assert.deepEqual(modelJson.groups.map((g) => g.id), ['deepseek', 'antigravity']);
  assert.equal(modelJson.groups[0].models.length, 2);
});
