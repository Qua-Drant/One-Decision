// One Decision 轻量服务端：静态页面 + DeepSeek 代理。零运行时依赖（Node >= 20.12）。
// 启动：npm run dev（自动读取仓库根目录 .env）。API Key 仅存在于服务端环境变量。
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname, join, normalize, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chatJSON, DeepSeekError } from './deepseek.mjs';
import { buildSystemPrompt, buildUserMessage, buildWhatIfSystemPrompt, buildWhatIfUserMessage } from './prompt.mjs';

const ROOT = resolve(fileURLToPath(new URL('.', import.meta.url)), '..');
try {
  process.loadEnvFile(join(ROOT, '.env'));
} catch {
  // .env 不存在时依赖进程环境变量；缺失 Key 由 /api/ai 返回明确错误。
}

const PORT = Number(process.env.PORT || 8787);
const MAX_BODY = 64 * 1024;

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.map': 'application/json',
};

function sendJSON(res, status, obj) {
  const body = JSON.stringify(obj);
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(body);
}

function readBody(req) {
  return new Promise((resolvePromise, reject) => {
    let size = 0;
    const chunks = [];
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > MAX_BODY) {
        reject(new DeepSeekError('BAD_REQUEST', '请求体过大（上限 64KB）。', 400));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => resolvePromise(Buffer.concat(chunks).toString('utf8')));
    req.on('error', reject);
  });
}

function validateRequest(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) return '请求必须是 JSON 对象。';
  if (body.task !== 'analyze' && body.task !== 'refine' && body.task !== 'whatif') return 'task 必须是 analyze、refine 或 whatif。';
  if (typeof body.text !== 'string' || body.text.trim() === '') return 'text 必须是非空字符串。';
  if (body.text.length > 8000) return '困境描述过长（上限 8000 字）。';
  if (body.task === 'whatif') {
    if (!body.baseRoute || typeof body.baseRoute !== 'object' || Array.isArray(body.baseRoute)) return 'whatif 任务必须携带 baseRoute 对象（原路线）。';
  }
  if (body.answers !== undefined) {
    if (!Array.isArray(body.answers)) return 'answers 必须是数组。';
    for (const a of body.answers) {
      if (!a || typeof a !== 'object' || typeof a.answer !== 'string') return 'answers 每项必须含 answer 字符串。';
    }
  }
  return null;
}

async function handleAI(req, res) {
  let raw;
  try {
    raw = await readBody(req);
  } catch (err) {
    sendJSON(res, err.status ?? 400, { ok: false, error: { code: err.code ?? 'BAD_REQUEST', message: err.message } });
    return;
  }
  let body;
  try {
    body = JSON.parse(raw);
  } catch {
    sendJSON(res, 400, { ok: false, error: { code: 'BAD_REQUEST', message: '请求体不是合法 JSON。' } });
    return;
  }
  const problem = validateRequest(body);
  if (problem) {
    sendJSON(res, 400, { ok: false, error: { code: 'BAD_REQUEST', message: problem } });
    return;
  }
  try {
    const messages = body.task === 'whatif'
      ? [
          { role: 'system', content: buildWhatIfSystemPrompt() },
          { role: 'user', content: buildWhatIfUserMessage(body) },
        ]
      : [
          { role: 'system', content: buildSystemPrompt() },
          { role: 'user', content: buildUserMessage(body) },
        ];
    const data = await chatJSON(messages);
    sendJSON(res, 200, { ok: true, data });
  } catch (err) {
    if (err instanceof DeepSeekError) {
      sendJSON(res, err.status, { ok: false, error: { code: err.code, message: err.message } });
    } else {
      console.error('[api/ai] 未预期错误:', err);
      sendJSON(res, 500, { ok: false, error: { code: 'INTERNAL', message: '服务端内部错误。' } });
    }
  }
}

async function serveStatic(req, res, pathname) {
  let rel;
  try {
    rel = decodeURIComponent(pathname);
  } catch {
    sendJSON(res, 400, { ok: false, error: { code: 'BAD_REQUEST', message: '非法路径。' } });
    return;
  }
  if (rel === '/') rel = '/preview/index.html';
  // 敏感文件绝不静态暴露：.env / .git 等点文件、node_modules、server 源码。
  // 注意 path.normalize 会把 /../ 折叠进根目录，因此必须在段级别拦截，不能只靠根目录边界检查。
  const segments = rel.split('/').filter(Boolean);
  if (segments.some((s) => s.startsWith('.') || s === 'node_modules' || s === 'server')) {
    sendJSON(res, 403, { ok: false, error: { code: 'FORBIDDEN', message: '禁止访问。' } });
    return;
  }
  const filePath = resolve(join(ROOT, normalize(rel)));
  if (filePath !== ROOT && !filePath.startsWith(ROOT + sep)) {
    sendJSON(res, 403, { ok: false, error: { code: 'FORBIDDEN', message: '禁止访问。' } });
    return;
  }
  try {
    const info = await stat(filePath);
    if (!info.isFile()) throw new Error('not a file');
    const data = await readFile(filePath);
    res.writeHead(200, {
      'Content-Type': MIME[extname(filePath).toLowerCase()] ?? 'application/octet-stream',
      'Cache-Control': 'no-store',
    });
    res.end(data);
  } catch {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('404 Not Found');
  }
}

const server = createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host ?? 'localhost'}`);
  if (url.pathname === '/api/health' && req.method === 'GET') {
    sendJSON(res, 200, { ok: true, aiConfigured: Boolean(process.env.DEEPSEEK_API_KEY) });
    return;
  }
  if (url.pathname === '/api/ai') {
    if (req.method !== 'POST') {
      sendJSON(res, 405, { ok: false, error: { code: 'BAD_REQUEST', message: '仅支持 POST。' } });
      return;
    }
    await handleAI(req, res);
    return;
  }
  if (url.pathname.startsWith('/api/')) {
    sendJSON(res, 404, { ok: false, error: { code: 'NOT_FOUND', message: '未知 API。' } });
    return;
  }
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    sendJSON(res, 405, { ok: false, error: { code: 'BAD_REQUEST', message: '仅支持 GET。' } });
    return;
  }
  await serveStatic(req, res, url.pathname);
});

// 仅绑定本机回环：AI 代理消耗真实 Key 配额，不对局域网开放。
server.listen(PORT, '127.0.0.1', () => {
  const configured = Boolean(process.env.DEEPSEEK_API_KEY);
  console.log(`One Decision 服务已启动: http://localhost:${PORT}/`);
  console.log(`AI 顾问: ${configured ? '已配置 DEEPSEEK_API_KEY' : '未配置 Key（AI 不可用，手动模式不受影响）'}`);
});