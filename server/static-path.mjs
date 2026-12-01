// 静态文件路径解析：只允许落在显式白名单目录之内，其余一律拒绝。
// resolveStaticPath 是纯函数（不触碰文件系统，可注入 path.posix / path.win32 做跨平台断言）；
// isRealPathWithin 在读取前解析符号链接 / 目录联接，拦截从白名单目录内部链出去的文件。
import path from 'node:path';
import { realpath } from 'node:fs/promises';

/** 相对仓库根目录、以 / 分隔的静态目录白名单。 */
export const STATIC_DIRS = Object.freeze(['site-dist', 'site', 'preview', 'dist', 'src/site']);

const DEFAULT_DOCUMENT = '/preview/index.html';

// 反斜杠与冒号在 Windows 上分别是分隔符和盘符 / NTFS 流标记；其余为 Windows 文件名非法字符与控制字符。
const FORBIDDEN_CHARS = /[\\:*?"<>|\x00-\x1f\x7f]/;

function isSafeSegment(segment) {
  if (segment === '' || segment.startsWith('.')) return false;
  // Windows 会去掉段尾的点和空格，段名必须与磁盘上的名字逐字一致。
  if (segment.endsWith('.') || segment.endsWith(' ')) return false;
  return !FORBIDDEN_CHARS.test(segment);
}

function isInside(pathImpl, baseDir, target) {
  const rel = pathImpl.relative(baseDir, target);
  return rel !== '' && !rel.startsWith('..') && !pathImpl.isAbsolute(rel);
}

/**
 * 把 URL pathname 解析为白名单目录内的绝对文件路径。
 * @returns {{ ok: true, filePath: string, baseDir: string } | { ok: false, status: 400 | 403, reason: string }}
 */
export function resolveStaticPath(root, pathname, { allowedDirs = STATIC_DIRS, pathImpl = path } = {}) {
  if (typeof pathname !== 'string' || !pathname.startsWith('/')) {
    return { ok: false, status: 400, reason: 'not-absolute-pathname' };
  }
  let decoded;
  try {
    decoded = decodeURIComponent(pathname === '/' ? DEFAULT_DOCUMENT : pathname);
  } catch {
    return { ok: false, status: 400, reason: 'bad-encoding' };
  }
  const segments = decoded.slice(1).split('/');
  if (!segments.every(isSafeSegment)) {
    return { ok: false, status: 403, reason: 'unsafe-segment' };
  }
  const dir = allowedDirs.find((candidate) => {
    const prefix = candidate.split('/');
    return segments.length > prefix.length && prefix.every((part, i) => segments[i] === part);
  });
  if (!dir) {
    return { ok: false, status: 403, reason: 'outside-allowed-dirs' };
  }
  const baseDir = pathImpl.resolve(root, ...dir.split('/'));
  const filePath = pathImpl.resolve(root, ...segments);
  if (!isInside(pathImpl, baseDir, filePath)) {
    return { ok: false, status: 403, reason: 'outside-allowed-dirs' };
  }
  return { ok: true, filePath, baseDir };
}

/** 解析符号链接后文件仍在 baseDir 内才返回 true；路径不存在或无法解析时返回 false。 */
export async function isRealPathWithin(filePath, baseDir) {
  try {
    const [realFile, realBase] = await Promise.all([realpath(filePath), realpath(baseDir)]);
    return isInside(path, realBase, realFile);
  } catch {
    return false;
  }
}
