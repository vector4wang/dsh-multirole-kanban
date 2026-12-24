import os from 'node:os';
import path from 'node:path';

export const DEFAULT_PROVIDER = 'deepseek';
export const DEFAULT_MODEL = 'deepseek-chat';

export const MAX_ASK_BODY_BYTES = 2 * 1024 * 1024; // 2 MB
export const MAX_STATE_BODY_BYTES = 25 * 1024 * 1024; // 25 MB
export const MAX_HISTORY_MESSAGES = 48; // up to 24 turns
export const MAX_HISTORY_CHARS = 120000;

export const ANTIGRAVITY_PROVIDER = 'antigravity';
export const ANTIGRAVITY_EMPTY_MESSAGE =
  'antigravity 为 Agent 通道，触发工具调用时会被拦截导致无正文输出，请在看板输入框上方或角色设置中切换为纯对话模型';
export const EMPTY_RESPONSE_MESSAGE =
  '模型未返回正文内容（仅返回思考过程或空响应），请点击重试';

export const FORBIDDEN_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

export function isSafeKey(key) {
  return typeof key === 'string' && key.length > 0 && key.length <= 128 && !FORBIDDEN_KEYS.has(key);
}

export function resolveDataDir(env = process.env) {
  const explicit = env.DSH_MRK_DATA_DIR?.trim();
  if (explicit) return path.resolve(explicit);
  const dshHome = env.DSH_HOME?.trim() || path.join(os.homedir(), '.dsh');
  return path.join(path.resolve(dshHome), 'plugins', 'multirole-kanban');
}

export function sendJson(res, status, payload) {
  if (res.writableEnded || res.destroyed) return;
  if (!res.headersSent) {
    res.writeHead(status, {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
    });
  }
  res.end(JSON.stringify(payload));
}
