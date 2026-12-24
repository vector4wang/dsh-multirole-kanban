import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import test from 'node:test';

const require = createRequire(import.meta.url);
const helpers = require('../src/client/helpers.cjs');
const presets = require('../src/client/presets.cjs');
const exporter = require('../src/client/export.cjs');
const i18n = require('../src/client/i18n.cjs');
const { createKanbanStore } = require('../src/client/store.cjs');

test('migrateRolesSafely preserves user customized prompts and attaches defaultKey', () => {
  const migrated = presets.migrateRolesSafely([
    { id: 'u1', name: '产品经理', prompt: '我的自定义产品提示词', enabled: true, order: 0 },
    { id: 'u2', name: '自定义专家', prompt: '自定义内容', enabled: false, order: 1 },
  ]);
  assert.equal(migrated[0].defaultKey, 'pm');
  assert.equal(migrated[0].prompt, '我的自定义产品提示词');
  assert.equal(migrated[0].isCustomPrompt, true);
  assert.equal(migrated[1].defaultKey, undefined);
  assert.equal(migrated[1].prompt, '自定义内容');
});

test('validateImportedRoles accepts arrays or wrapped objects and deduplicates IDs', () => {
  const out = helpers.validateImportedRoles({
    roles: [
      { id: 'dup', name: 'A', prompt: 'pa' },
      { id: 'dup', name: 'B', prompt: 'pb', provider: 'openai', model: 'gpt-5' },
    ],
  });
  assert.equal(out.length, 2);
  assert.notEqual(out[0].id, out[1].id);
  assert.equal(out[1].provider, 'openai');
  assert.equal(out[1].model, 'gpt-5');
  assert.equal(helpers.validateImportedRoles({ foo: 'bar' }), null);
});

test('exportSessionToMarkdown includes summary, reasoning details, and role model labels', () => {
  const md = exporter.exportSessionToMarkdown(
    { title: 'Architecture Review' },
    [{ id: 'r1', name: 'Architect', order: 0, provider: 'openai', model: 'gpt-5' }],
    {
      r1: [
        { role: 'user', content: 'Should we use SSE?' },
        { role: 'assistant', reasoning: 'SSE is simpler than WS for 1-way stream.', content: 'Yes, use SSE.' },
      ],
    },
    { content: '## Key Conclusion\nConsensus: SSE.' },
    { summaryLabel: 'Moderator Synthesis', reasoningLabel: 'Reasoning', userLabel: 'User' }
  );
  assert.match(md, /# Architecture Review/);
  assert.match(md, /## Moderator Synthesis/);
  assert.match(md, /## Architect \(openai \/ gpt-5\)/);
  assert.match(md, /<summary>Reasoning<\/summary>/);
  assert.match(md, /Yes, use SSE\./);
});

test('buildModeratorPrompt aggregates latest non-error replies', () => {
  const prompt = exporter.buildModeratorPrompt(
    [
      { id: 'r1', name: 'PM' },
      { id: 'r2', name: 'QA' },
    ],
    {
      r1: [{ role: 'assistant', content: 'PM view' }],
      r2: [{ role: 'assistant', content: 'broken', error: true }],
    },
    'Launch plan?'
  );
  assert.ok(prompt);
  assert.match(prompt, /PM view/);
  assert.doesNotMatch(prompt, /broken/);
  assert.equal(exporter.buildModeratorPrompt([{ id: 'r1', name: 'PM' }], {}, 'q'), null);
});

test('i18n resolves zh/en dictionaries with variable interpolation', () => {
  i18n.setLocalePreference('en');
  assert.equal(i18n.t('rolesCount', { active: 2, total: 5 }), '2/5 roles');
  i18n.setLocalePreference('zh');
  assert.equal(i18n.t('rolesCount', { active: 2, total: 5 }), '2/5 角色');
  i18n.setLocalePreference('auto');
});

test('createKanbanStore shares updates, supports deleteRole undo, and prevents zombie streams on deleteSession', () => {
  const store = createKanbanStore({ enableBrowserSideEffects: false });
  let notifications = 0;
  const unsub = store.subscribe(() => { notifications++; });

  const initialCount = store.getSnapshot().roles.length;
  const targetRole = store.getSnapshot().roles[0];
  store.deleteRole(targetRole.id);
  assert.equal(store.getSnapshot().roles.length, initialCount - 1);
  assert.ok(store.getSnapshot().toast?.onAction);

  // Undo restores role
  store.getSnapshot().toast.onAction();
  assert.equal(store.getSnapshot().roles.length, initialCount);

  // Create and delete session cleanly
  const sid1 = store.getSnapshot().activeSessionId;
  store.renameSession(sid1, 'First');
  assert.equal(store.getSnapshot().sessions.find((s) => s.id === sid1).title, 'First');
  store.deleteSession(sid1);
  assert.notEqual(store.getSnapshot().activeSessionId, sid1);
  assert.ok(notifications > 0);
  unsub();
  store.dismissToast();
});

test('deleteSession aborts in-flight role stream and drops zombie deltas', async () => {
  const originalFetch = globalThis.fetch;
  let capturedSignal = null;
  let emitChunk = null;
  let closeStream = null;
  try {
    globalThis.fetch = async (_url, init) => {
      capturedSignal = init?.signal;
      const stream = new ReadableStream({
        start(controller) {
          emitChunk = (obj) => controller.enqueue(new TextEncoder().encode(`data: ${JSON.stringify(obj)}\n\n`));
          closeStream = () => controller.close();
        },
      });
      return new Response(stream, { status: 200, headers: { 'Content-Type': 'text/event-stream' } });
    };

    const store = createKanbanStore({ enableBrowserSideEffects: false });
    const sid = store.getSnapshot().activeSessionId;
    const sent = store.sendQuestion('Hello team');
    assert.equal(sent, true);

    await new Promise((r) => setTimeout(r, 10));
    assert.ok(capturedSignal);
    assert.equal(capturedSignal.aborted, false);

    store.deleteSession(sid);
    assert.equal(capturedSignal.aborted, true);
    assert.equal(store.getSnapshot().messages[sid], undefined);

    // Try pushing a late delta after deletion
    emitChunk?.({ type: 'delta', text: 'zombie!' });
    closeStream?.();
    await new Promise((r) => setTimeout(r, 10));
    assert.equal(store.getSnapshot().messages[sid], undefined);
    store.dismissToast();
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('built client.js renders main panel and settings view without runtime errors', async () => {
  const fs = await import('node:fs/promises');
  const code = await fs.readFile(new URL('../client.js', import.meta.url), 'utf8');
  let loaded = null;
  const prevWindow = globalThis.window;
  globalThis.window = {
    __ModuleLoader__: { load(def) { loaded = def; } },
    addEventListener() {},
    removeEventListener() {},
  };
  try {
    eval(code);
    const noop = () => {};
    const ReactStub = {
      createElement(type, props, ...children) {
        return { type, props: props || {}, children };
      },
      useState(init) { return [typeof init === 'function' ? init() : init, noop]; },
      useEffect: noop,
      useRef(init) { return { current: init }; },
      useMemo(fn) { return fn(); },
      useCallback(fn) { return fn; },
    };
    const plugin = loaded.factory((id) => {
      if (id === 'react') return ReactStub;
      return {};
    });
    const components = {};
    plugin.apply({
      inject: noop,
      slots: {
        inject(_name, fn) { fn(); },
        register(meta, comp) { components[meta.name] = comp; return noop; },
      },
    });
    assert.ok(components.main);
    assert.ok(components['settings.section']);
    assert.ok(components['plugins.row.config']);
    assert.ok(components.main());
    assert.ok(components['settings.section']());
    assert.ok(components['plugins.row.config']({ view: 'summary' }));
  } finally {
    globalThis.window = prevWindow;
  }
});

test('parseMentions and getActiveMentionQuery handle CJK names, order, and overlap', () => {
  const roles = [
    { id: 'r1', name: '产品' },
    { id: 'r2', name: '产品经理' },
    { id: 'r3', name: '架构师' },
  ];
  const found = helpers.parseMentions('@架构师 先说，再让 @产品经理 和 @架构师 补充', roles);
  assert.deepEqual(found.map((r) => r.id), ['r3', 'r2']);

  assert.deepEqual(helpers.getActiveMentionQuery('你好 @架', 5), { start: 3, end: 5, query: '架' });
  assert.deepEqual(helpers.getActiveMentionQuery('@', 1), { start: 0, end: 1, query: '' });
  assert.equal(helpers.getActiveMentionQuery('foo@bar.com', 11), null);
});

test('buildGroupHistoryForRole isolates speaker identities cleanly', () => {
  const history = helpers.buildGroupHistoryForRole(
    [
      { role: 'user', content: '要重构吗？' },
      { role: 'assistant', roleId: 'pm', roleName: '产品经理', content: '先控范围' },
      { role: 'assistant', roleId: 'arch', roleName: '架构师', content: '分步拆解' },
      { role: 'assistant', roleId: 'qa', roleName: '测试', content: 'err', error: true },
    ],
    { id: 'arch', name: '架构师' },
    { userLabel: '用户', otherSuffix: ' 的发言' }
  );
  assert.equal(history.length, 3);
  assert.equal(history[0].role, 'user');
  assert.match(history[0].content, /\[用户\]/);
  assert.equal(history[1].role, 'user');
  assert.match(history[1].content, /\[产品经理 的发言\]/);
  assert.equal(history[2].role, 'assistant');
  assert.equal(history[2].content, '分步拆解');
});

test('sendGroupMessage executes mentioned roles serially with shared group context', async () => {
  const originalFetch = globalThis.fetch;
  const callLog = [];
  try {
    globalThis.fetch = async (_url, init) => {
      const body = JSON.parse(init.body);
      callLog.push({
        roleId: body.role.id,
        roleName: body.role.name,
        history: body.history,
      });
      const reply = body.role.name === '产品经理' ? '先做 MVP' : '收到产品意见，架构上轻量解耦';
      const stream = new ReadableStream({
        start(controller) {
          const enc = new TextEncoder();
          controller.enqueue(enc.encode(`data: ${JSON.stringify({ type: 'delta', text: reply })}\n\n`));
          controller.enqueue(enc.encode(`data: ${JSON.stringify({ type: 'finish', provider: 'deepseek', model: 'deepseek-chat' })}\n\n`));
          controller.close();
        },
      });
      return new Response(stream, { status: 200, headers: { 'Content-Type': 'text/event-stream' } });
    };

    const store = createKanbanStore({ enableBrowserSideEffects: false });
    const sid = store.createNewSession('group');
    assert.equal(store.getSnapshot().sessions.find((s) => s.id === sid).mode, 'group');

    const res = store.sendGroupMessage('@产品经理 @架构师 评估下这个方案');
    assert.equal(res.sent, true);
    assert.deepEqual(res.mentioned.map((r) => r.name), ['产品经理', '架构师']);

    // Wait for both serial turns to complete
    await new Promise((r) => setTimeout(r, 80));

    assert.equal(callLog.length, 2);
    assert.equal(callLog[0].roleName, '产品经理');
    assert.equal(callLog[1].roleName, '架构师');
    // Second speaker MUST see the first speaker's reply in its history!
    const archHistoryText = callLog[1].history.map((m) => m.content).join('\n');
    assert.match(archHistoryText, /产品经理/);
    assert.match(archHistoryText, /先做 MVP/);

    const groupMsgs = store.getSnapshot().groupMessages[sid];
    assert.equal(groupMsgs.length, 3);
    assert.equal(groupMsgs[1].content, '先做 MVP');
    assert.equal(groupMsgs[2].content, '收到产品意见，架构上轻量解耦');

    const md = exporter.exportGroupSessionToMarkdown(
      { title: 'Group Test' },
      groupMsgs,
      null,
      { modeLabel: 'Group Chat', userLabel: 'User' }
    );
    assert.match(md, /### 产品经理/);
    assert.match(md, /### 架构师/);
    assert.ok(exporter.buildGroupModeratorPrompt(groupMsgs));

    store.dismissToast();
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('setRoleModel updates and clears per-role model override, and catalog validation catches invalid models', () => {
  const catalog = [
    { id: 'deepseek', name: 'DeepSeek', models: [{ id: 'deepseek-chat', name: 'Chat' }] },
    { id: 'openai', name: 'OpenAI', models: [{ id: 'gpt-5', name: 'GPT-5' }] },
  ];
  assert.equal(helpers.isModelInCatalog(catalog, 'deepseek', 'deepseek-chat'), true);
  assert.equal(helpers.isModelInCatalog(catalog, 'openai', 'nonexistent'), false);

  const store = createKanbanStore({ enableBrowserSideEffects: false });
  const roleId = store.getSnapshot().roles[0].id;
  store.setRoleModel(roleId, { provider: 'openai', model: 'gpt-5' });
  let role = store.getSnapshot().roles.find((r) => r.id === roleId);
  assert.equal(role.provider, 'openai');
  assert.equal(role.model, 'gpt-5');

  store.setRoleModel(roleId, null);
  role = store.getSnapshot().roles.find((r) => r.id === roleId);
  assert.equal(role.provider, undefined);
  assert.equal(role.model, undefined);
});
