// 静态文件路径解析的纯函数边界断言：输入合成路径，断言允许或拒绝。
// 只用合成根目录、合成文件名与空临时目录，不启动服务、不读取任何真实文件。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, rm, symlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { STATIC_DIRS, isRealPathWithin, resolveStaticPath } from '../server/static-path.mjs';

const PLATFORMS = [
  { name: 'posix', impl: path.posix, root: '/srv/app' },
  { name: 'win32', impl: path.win32, root: 'C:\\srv\\app' },
];

// 白名单目录内的文件解析到对应目录之下；根路径映射到默认文档。
const ALLOWED = [
  ['/', ['preview', 'index.html']],
  ['/site-dist/index.html', ['site-dist', 'index.html']],
  ['/site-dist/assets/app.js', ['site-dist', 'assets', 'app.js']],
  ['/site/style.css', ['site', 'style.css']],
  ['/dist/bundle.js', ['dist', 'bundle.js']],
  ['/src/site/theme.css', ['src', 'site', 'theme.css']],
  ['/preview/index.html', ['preview', 'index.html']],
  ['/site/%E8%88%AA%E7%BA%BF.html', ['site', '航线.html']],
];

// 按边界规则分类的拒绝用例。
const REJECTED = {
  // 首段（或前若干段）不是白名单目录，或大小写 / 前缀与白名单不完全一致。
  'outside-allowlist': [
    '/root-file.json',
    '/other-dir/file.js',
    '/src/other.ts',
    '/site-dist-extra/file.js',
    '/SITE/style.css',
    '/site',
  ],
  // 点段与点开头的段：. / .. / 隐藏文件，含编码形式。
  'dot-segment': [
    '/.hidden',
    '/.hidden-dir/file',
    '/site/../root-file.json',
    '/site/%2e%2e/root-file.json',
    '/site/%2E%2E%2Froot-file.json',
    '/site/./style.css',
  ],
  // 解码后的反斜杠在 Windows 上是路径分隔符，不得出现在段内。
  'encoded-separator': [
    '/site%5C..%5Croot-file.json',
    '/dist/..%5C..%5Croot-file.json',
    '/%5C%5Chost%5Cshare%5Cfile.txt',
  ],
  // Windows 会去掉段尾的点和空格，段名必须与磁盘上的名字逐字一致。
  'trailing-dot-or-space': [
    '/site./style.css',
    '/site%20/style.css',
    '/dist/bundle.js.',
  ],
  // 盘符、NTFS 数据流、空字节与控制字符。
  'drive-stream-control': [
    '/C:/dir/file.ini',
    '/dist/C:%5Cfile.ini',
    '/dist/bundle.js::$DATA',
    '/dist/bundle.js%00.png',
    '/dist/a%0Ab.js',
  ],
  // 非法编码、空段与非绝对 pathname。
  'malformed': [
    '/site/%ZZ',
    '//site/style.css',
    '/site//style.css',
    'site/style.css',
  ],
};

for (const { name, impl, root } of PLATFORMS) {
  ALLOWED.forEach(([pathname, segments], i) => {
    test(`[${name}] allow #${i + 1}`, () => {
      const result = resolveStaticPath(root, pathname, { pathImpl: impl });
      assert.equal(result.ok, true, `expected allow for ${pathname}`);
      assert.equal(result.filePath, impl.join(root, ...segments));
      const rel = impl.relative(result.baseDir, result.filePath);
      assert.ok(rel && !rel.startsWith('..') && !impl.isAbsolute(rel), 'file must sit inside its base dir');
      assert.ok(STATIC_DIRS.some((dir) => result.baseDir === impl.join(root, ...dir.split('/'))), 'base dir must be an allowed dir');
    });
  });
  for (const [category, inputs] of Object.entries(REJECTED)) {
    inputs.forEach((pathname, i) => {
      test(`[${name}] reject ${category} #${i + 1}`, () => {
        const result = resolveStaticPath(root, pathname, { pathImpl: impl });
        assert.equal(result.ok, false, `expected reject for ${pathname}`);
        assert.ok(result.status === 400 || result.status === 403);
      });
    });
  }
}

test('allowlist: dirs are explicit relative paths without traversal', () => {
  assert.ok(STATIC_DIRS.length > 0);
  for (const dir of STATIC_DIRS) {
    assert.match(dir, /^[a-z0-9-]+(\/[a-z0-9-]+)*$/);
  }
});

test('realpath: a link inside an allowed dir that resolves outside it is rejected', async (t) => {
  const base = await mkdtemp(path.join(tmpdir(), 'od-static-'));
  t.after(() => rm(base, { recursive: true, force: true }));
  const allowed = path.join(base, 'site');
  const outside = path.join(base, 'outside');
  await mkdir(allowed);
  await mkdir(outside);
  await writeFile(path.join(allowed, 'inside.txt'), 'in');
  await writeFile(path.join(outside, 'other.txt'), 'synthetic');
  // 目录联接（junction）在 Windows 上无需管理员权限；其他平台为普通目录符号链接。
  await symlink(outside, path.join(allowed, 'link'), process.platform === 'win32' ? 'junction' : 'dir');

  assert.equal(await isRealPathWithin(path.join(allowed, 'inside.txt'), allowed), true);
  assert.equal(await isRealPathWithin(path.join(allowed, 'link', 'other.txt'), allowed), false);
  assert.equal(await isRealPathWithin(path.join(allowed, 'missing.txt'), allowed), false);
});
