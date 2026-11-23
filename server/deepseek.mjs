// DeepSeek 聊天补全客户端：仅服务端使用，API Key 不出现在任何响应中。
const API_URL = 'https://api.deepseek.com/chat/completions';
const MODEL = process.env.DEEPSEEK_MODEL || 'deepseek-chat';
const TIMEOUT_MS = Number(process.env.DEEPSEEK_TIMEOUT_MS || 60_000);
const MAX_ATTEMPTS = 2;

export class DeepSeekError extends Error {
  constructor(code, message, status = 502) {
    super(message);
    this.code = code;
    this.status = status;
  }
}

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

async function callOnce(messages) {
  const key = process.env.DEEPSEEK_API_KEY;
  if (!key) {
    throw new DeepSeekError('MISSING_API_KEY', '服务端未配置 DEEPSEEK_API_KEY，请在 .env 中设置后重启服务。', 503);
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  let res;
  try {
    res = await fetch(API_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${key}` },
      body: JSON.stringify({
        model: MODEL,
        messages,
        temperature: 0.3,
        max_tokens: 8192,
        response_format: { type: 'json_object' },
        stream: false,
      }),
      signal: controller.signal,
    });
  } catch (err) {
    if (err?.name === 'AbortError') {
      throw new DeepSeekError('TIMEOUT', `DeepSeek 请求超时（${TIMEOUT_MS / 1000} 秒）。`, 504);
    }
    throw new DeepSeekError('NETWORK', '无法连接 DeepSeek API，请检查网络。', 502);
  } finally {
    clearTimeout(timer);
  }

  if (res.status === 401 || res.status === 403) {
    throw new DeepSeekError('AUTH', 'DeepSeek API Key 无效或无权限（服务端配置问题）。', 502);
  }
  if (res.status === 429) {
    throw new DeepSeekError('RATE_LIMIT', 'DeepSeek 限流或余额不足，请稍后重试。', 502);
  }
  if (!res.ok) {
    throw new DeepSeekError('UPSTREAM', `DeepSeek 返回错误（HTTP ${res.status}）。`, 502);
  }

  let payload;
  try {
    payload = await res.json();
  } catch {
    throw new DeepSeekError('EMPTY_RESPONSE', 'DeepSeek 返回了无法解析的响应。', 502);
  }
  const content = payload?.choices?.[0]?.message?.content;
  if (typeof content !== 'string' || content.trim() === '') {
    throw new DeepSeekError('EMPTY_RESPONSE', 'DeepSeek 返回了空内容。', 502);
  }
  let data;
  try {
    data = JSON.parse(content);
  } catch {
    throw new DeepSeekError('INVALID_MODEL_JSON', '模型输出不是合法 JSON。', 502);
  }
  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    throw new DeepSeekError('INVALID_MODEL_JSON', '模型输出不是 JSON 对象。', 502);
  }
  return data;
}

// 网络/超时/限流/空内容/坏 JSON 自动重试一次；鉴权与配置错误不重试。
export async function chatJSON(messages) {
  let lastErr;
  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
    try {
      return await callOnce(messages);
    } catch (err) {
      lastErr = err;
      const retryable = err instanceof DeepSeekError && err.code !== 'MISSING_API_KEY' && err.code !== 'AUTH';
      if (!retryable || attempt === MAX_ATTEMPTS) throw err;
      await sleep(800);
    }
  }
  throw lastErr;
}