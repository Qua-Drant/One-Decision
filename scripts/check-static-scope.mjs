// 防复发检查：确定性地静态检查服务端源码，确保静态文件只经 server/static-path.mjs 解析和限定。
// 只读取 server/ 下的 .mjs 源码，不启动服务、不访问网络或任何配置文件。退出码非 0 即失败。
import { readdir, readFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { STATIC_DIRS } from '../server/static-path.mjs';

const ROOT = resolve(fileURLToPath(new URL('.', import.meta.url)), '..');
const SERVER = join(ROOT, 'server');
const RESOLVER = 'static-path.mjs';
const ENTRY = 'index.mjs';
const FORBIDDEN_DIR_PARTS = new Set(['', '.', '..', 'server', 'node_modules', 'scripts', 'test']);

const failures = [];
const fail = (msg) => failures.push(msg);

for (const dir of STATIC_DIRS) {
  const parts = dir.split('/');
  if (parts.some((part) => FORBIDDEN_DIR_PARTS.has(part) || part.startsWith('.'))) {
    fail(`STATIC_DIRS 含不允许的目录: "${dir}"（不得为仓库根、点目录、server、node_modules、scripts、test）`);
  }
}

const files = (await readdir(SERVER)).filter((name) => name.endsWith('.mjs'));
for (const name of files) {
  const source = await readFile(join(SERVER, name), 'utf8');
  if (name !== RESOLVER && /decodeURI(Component)?\s*\(/.test(source)) {
    fail(`server/${name}: URL 解码只能在 server/${RESOLVER} 中进行`);
  }
  if (name !== RESOLVER && /\bnormalize\s*\(/.test(source)) {
    fail(`server/${name}: 不得自行 normalize 路径，应调用 resolveStaticPath`);
  }
  const fsImport = /from\s+['"](node:)?fs(\/promises)?['"]/.test(source);
  if (fsImport && name !== RESOLVER && name !== ENTRY) {
    fail(`server/${name}: 只有 ${ENTRY} 与 ${RESOLVER} 可以导入 fs`);
  }
}

const entry = await readFile(join(SERVER, ENTRY), 'utf8');
const serveStatic = entry.match(/async function serveStatic\([^)]*\)\s*\{[\s\S]*?\n\}/)?.[0];
if (!serveStatic) {
  fail(`server/${ENTRY}: 找不到 serveStatic()`);
} else {
  const order = ['resolveStaticPath(ROOT, pathname)', 'isRealPathWithin(filePath, baseDir)', 'stat(filePath)', 'readFile(filePath)']
    .map((needle) => [needle, serveStatic.indexOf(needle)]);
  for (const [needle, at] of order) {
    if (at < 0) fail(`server/${ENTRY}: serveStatic() 缺少 ${needle}`);
  }
  const positions = order.map(([, at]) => at);
  if (positions.every((at) => at >= 0) && positions.some((at, i) => i > 0 && at < positions[i - 1])) {
    fail(`server/${ENTRY}: serveStatic() 必须按 resolveStaticPath → isRealPathWithin → stat → readFile 的顺序`);
  }
}
const outsideServeStatic = serveStatic ? entry.replace(serveStatic, '') : entry;
if (/\b(readFile|stat|createReadStream)\s*\(/.test(outsideServeStatic)) {
  fail(`server/${ENTRY}: serveStatic() 之外不得读取文件`);
}

if (failures.length > 0) {
  console.error('check-static-scope: FAIL');
  for (const msg of failures) console.error(`  - ${msg}`);
  process.exit(1);
}
console.log(`check-static-scope: OK (${files.length} server files, STATIC_DIRS = ${STATIC_DIRS.join(', ')})`);
