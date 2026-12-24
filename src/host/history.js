import { MAX_HISTORY_CHARS, MAX_HISTORY_MESSAGES } from './constants.js';

export class HttpError extends Error {
  constructor(status, code, message) {
    super(message);
    this.name = 'HttpError';
    this.status = status;
    this.code = code;
  }
}

export async function readJsonBody(req, maxBytes) {
  const chunks = [];
  let total = 0;
  for await (const chunk of req) {
    const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    total += buf.length;
    if (total > maxBytes) {
      throw new HttpError(413, 'payload_too_large', `Request body exceeds limit (${maxBytes} bytes)`);
    }
    chunks.push(buf);
  }
  const raw = Buffer.concat(chunks).toString('utf8');
  if (!raw.trim()) {
    throw new HttpError(400, 'empty_body', 'Request body is empty');
  }
  try {
    return JSON.parse(raw);
  } catch {
    throw new HttpError(400, 'invalid_json', 'Request body must be valid JSON');
  }
}

const toContent = (text) => [{ type: 'text', text }];

function normalizeCompareText(text) {
  return String(text || '').trim();
}

/**
 * Clean, deduplicate, and bound conversation history before sending to llm.stream.
 * Unlike a blind `history.slice(0, -1)`, only drops a trailing user entry when
 * it actually matches `question`, and enforces message count and char budgets.
 */
export function buildLlmMessages({
  history,
  question,
  provider,
  model,
  maxMessages = MAX_HISTORY_MESSAGES,
  maxChars = MAX_HISTORY_CHARS,
}) {
  const currentQuestion = normalizeCompareText(question);
  if (!currentQuestion) {
    throw new HttpError(400, 'missing_question', 'Question must not be empty');
  }

  let rawHistory = Array.isArray(history) ? history.slice() : [];

  // Only drop trailing entry if it is the duplicated current user turn
  while (rawHistory.length > 0) {
    const last = rawHistory[rawHistory.length - 1];
    if (
      last &&
      last.role === 'user' &&
      !last.error &&
      normalizeCompareText(last.content) === currentQuestion
    ) {
      rawHistory.pop();
      break;
    }
    break;
  }

  // Merge consecutive same-role messages and strip empty/error entries
  const cleaned = [];
  for (const m of rawHistory) {
    if (!m || m.error) continue;
    if (m.role !== 'user' && m.role !== 'assistant') continue;
    const text = normalizeCompareText(m.content);
    if (!text) continue;
    const prev = cleaned[cleaned.length - 1];
    if (prev && prev.role === m.role) {
      prev.content += '\n\n' + text;
    } else {
      cleaned.push({ role: m.role, content: text });
    }
  }

  // Apply message count limit from the end
  let bounded = maxMessages > 0 && cleaned.length > maxMessages
    ? cleaned.slice(cleaned.length - maxMessages)
    : cleaned;

  // Apply character budget from the end, reserving space for the current question
  if (maxChars > 0) {
    const budget = Math.max(0, maxChars - currentQuestion.length);
    let used = 0;
    let startIdx = bounded.length;
    for (let i = bounded.length - 1; i >= 0; i--) {
      const len = bounded[i].content.length;
      if (used + len > budget && startIdx < bounded.length) break;
      if (used + len > budget && bounded[i].content.length > budget) {
        // Keep a truncated tail only if nothing else fits? Better to drop overly huge old message.
        break;
      }
      used += len;
      startIdx = i;
    }
    bounded = bounded.slice(startIdx);
  }

  // Ensure history starts cleanly with a user turn when possible
  while (bounded.length > 0 && bounded[0].role === 'assistant') {
    bounded.shift();
  }

  const messages = bounded.map((m) => {
    if (m.role === 'assistant') {
      return {
        role: 'assistant',
        content: toContent(m.content),
        source: { kind: 'model', provider, model },
      };
    }
    return { role: 'user', content: toContent(m.content) };
  });

  const lastMsg = messages[messages.length - 1];
  if (lastMsg && lastMsg.role === 'user') {
    lastMsg.content = toContent(lastMsg.content[0].text + '\n\n' + currentQuestion);
  } else {
    messages.push({ role: 'user', content: toContent(currentQuestion) });
  }

  return messages;
}
