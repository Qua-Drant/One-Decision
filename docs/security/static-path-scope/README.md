# 静态文件服务路径限制：边界规则与验证结果

## 基线

修复基于 `ada51a31e2cd721f0460e97b7a638b82ee26a8a2`（本仓库 `main`）。

## 修复前的边界缺口（规则层面）

- 没有显式的静态目录白名单：解析范围是整个仓库根目录，只靠一份按段比较的黑名单。
- 按 `/` 分段的检查与平台路径语义不一致：解码后的反斜杠在 Windows 上是分隔符，而段名在 Windows 上会被去掉结尾的点与空格，并且大小写不敏感。
- 读取前不解析符号链接或目录联接，没有检查真实路径是否仍在允许范围内。

## 修复

- `server/static-path.mjs`
  - `resolveStaticPath(root, pathname, { allowedDirs, pathImpl })` 是纯函数，可注入 `path.posix` 或 `path.win32` 做跨平台断言。规则如下：
    - pathname 只解码一次。
    - 以下任一段即拒绝：空段，`.` 或 `..`，以点开头，以点或空格结尾，含 `\ : * ? " < > |`，含控制字符。
    - 前若干段必须与 `STATIC_DIRS` 中某一项逐段、区分大小写地完全一致，并且其后至少还有一段。
    - 最后用 `path.relative` 再检查一次结果在白名单目录内。
  - `STATIC_DIRS = ['site-dist', 'site', 'preview', 'dist', 'src/site']` 是现有页面实际引用到的目录。
  - `isRealPathWithin(filePath, baseDir)` 在读取前解析真实路径，再检查一次包含关系。
- `server/index.mjs` 的 `serveStatic()` 只调用上面两个函数，不再自行解码或拼接路径。

## 纯函数边界断言（红 → 绿）

命令：`node --test --test-reporter=spec test/static-path.test.mjs`

`test/static-path.test.mjs` 只使用合成根目录、合成文件名和空临时目录。每个拒绝用例都按它要验证的边界规则归类，在 posix 与 win32 两种路径语义下各跑一遍。

| 类别 | 规则 |
| --- | --- |
| allow | 白名单目录内的文件解析到该目录之下，`/` 映射到默认文档 |
| outside-allowlist | 不在白名单内，或大小写、前缀与白名单不完全一致 |
| dot-segment | `.`、`..` 和以点开头的段，含编码形式 |
| encoded-separator | 段内出现解码后的反斜杠 |
| trailing-dot-or-space | 段名以点或空格结尾 |
| drive-stream-control | 盘符、NTFS 数据流标记、空字节和控制字符 |
| malformed | 非法编码、空段、不以 `/` 开头 |
| allowlist | `STATIC_DIRS` 是显式的相对路径，不含穿越 |
| realpath | 白名单目录内的链接如果指向目录外，即拒绝 |

| 结果 | 通过 | 失败 |
| --- | --- | --- |
| 修复前（[before.txt](before.txt)） | 16 / 72 | 56 |
| 修复后（[after.txt](after.txt)） | 72 / 72 | 0 |

修复前的数字来自修复前的路径解析逻辑：把它原样抽成同一接口，在同一组断言下运行。修复前没有白名单，所以 allow 类用例也失败，因为断言要求结果落在显式白名单目录之内。dot-segment 类用例修复前已全部通过。分类明细见两份文件。

## 纯函数验证覆盖不到的部分

- **框架层 URL 处理**：测试直接把 pathname 字符串交给纯函数，没有经过 `new URL()` 的解析，包括字面反斜杠的转换和点段的折叠；也没有经过 Node HTTP 解析器对原始请求行的处理。
- **路由与中间件顺序**：`/api/*` 的分流和请求方法限制在 `serveStatic()` 之前执行，未覆盖。
- **真实文件系统行为**：NTFS 8.3 短名、大小写不敏感匹配、硬链接，以及 realpath 检查与读取之间的时间窗都未覆盖。链接规则只在空临时目录中验证。
- **响应层面**：状态码、响应体、`HEAD` 请求和 MIME 类型都未断言。

## 防复发

`npm run check:static-scope`（`scripts/check-static-scope.mjs`）对 `server/*.mjs` 做确定性的源码检查：

- URL 解码和 `normalize` 只能出现在 `static-path.mjs` 里。
- 只有 `index.mjs` 和 `static-path.mjs` 可以导入 `fs`。
- `serveStatic()` 必须按 `resolveStaticPath → isRealPathWithin → stat → readFile` 的顺序调用，`serveStatic()` 之外不得读取文件。
- `STATIC_DIRS` 不得包含仓库根、点目录、`server`、`node_modules`、`scripts`、`test`。

对修复前的 `server/index.mjs` 运行该检查会失败（退出码 1）。该检查没有接入 CI。
