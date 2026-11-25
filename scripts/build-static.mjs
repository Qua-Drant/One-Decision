/**
 * 纯静态参赛包构建：site-dist/ 根目录 index.html + ./assets/*，可直接双击或任意静态托管。
 * 产物纯净性硬校验：禁 fetch / XMLHttpRequest / localStorage / sessionStorage / apiKey / deepseek /
 * 外链 http(s)（仅放行 SVG 命名空间 www.w3.org）。任何命中即构建失败。
 */
import { build } from 'esbuild';
import { createHash } from 'node:crypto';
import { readFile, writeFile, mkdir, readdir } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(fileURLToPath(new URL('.', import.meta.url)), '..');
const OUT = join(ROOT, 'site-dist');

const PURITY_RULES = [
  { name: 'fetch(', re: /fetch\(/ },
  { name: 'XMLHttpRequest', re: /XMLHttpRequest/ },
  { name: 'localStorage', re: /localStorage/ },
  { name: 'sessionStorage', re: /sessionStorage/ },
  { name: 'apiKey', re: /apiKey/i },
  { name: 'deepseek', re: /deepseek/i },
  { name: '外链 http(s)', re: /https?:\/\/(?!www\.w3\.org\/)/ },
];

function assertPure(label, text) {
  for (const rule of PURITY_RULES) {
    const m = text.match(rule.re);
    if (m) {
      const at = text.indexOf(m[0]);
      const ctx = text.slice(Math.max(0, at - 60), at + 80).replace(/\n/g, ' ');
      throw new Error(`纯净性校验失败：${label} 命中「${rule.name}」…${ctx}…`);
    }
  }
}

await mkdir(join(OUT, 'assets'), { recursive: true });

// 1) JS：单文件 IIFE，压缩，去法律注释（避免注释里的外链误报，也减小体积）
await build({
  entryPoints: [join(ROOT, 'src/site/main.ts')],
  bundle: true,
  format: 'iife',
  minify: true,
  legalComments: 'none',
  target: ['es2020'],
  outfile: join(OUT, 'assets/voyage.js'),
});

// 2) CSS：theme + voyage 合并
const theme = await readFile(join(ROOT, 'src/site/theme.css'), 'utf8');
const voyage = await readFile(join(ROOT, 'site/voyage.css'), 'utf8');
const css = `${theme}\n${voyage}`;
await writeFile(join(OUT, 'assets/voyage.css'), css);

// 3) HTML：资源版本随内容变化，旧页面不会误用新包缓存
let html = await readFile(join(ROOT, 'site/index.html'), 'utf8');
const before = html;
const js = await readFile(join(OUT, 'assets/voyage.js'), 'utf8');
const assetVersion = createHash('sha256').update(js).update('\0').update(css).digest('hex').slice(0, 12);
html = html
  .replace('<link rel="stylesheet" href="../src/site/theme.css">', `<link rel="stylesheet" href="./assets/voyage.css?v=${assetVersion}">`)
  .replace('<link rel="stylesheet" href="./voyage.css">', '')
  .replace('<script src="../dist/voyage.js"></script>', `<script src="./assets/voyage.js?v=${assetVersion}"></script>`);
if (html === before || html.includes('../')) throw new Error('index.html 路径替换失败：仍存在跨目录引用。');
await writeFile(join(OUT, 'index.html'), html);

// 4) 全量产物纯净性扫描
const files = ['index.html', 'assets/voyage.js', 'assets/voyage.css'];
for (const f of files) {
  const text = await readFile(join(OUT, f), 'utf8');
  assertPure(f, text);
  console.log(`✓ 纯净 ${f}（${(Buffer.byteLength(text) / 1024).toFixed(1)} KB）`);
}
const extras = await readdir(OUT);
if (extras.some((f) => !['index.html', 'assets'].includes(f))) {
  throw new Error(`site-dist 含意外文件：${extras.join(', ')}`);
}
console.log('✓ site-dist/ 构建完成：零网络 · 零存储 · 零 Key，可纯静态部署。');