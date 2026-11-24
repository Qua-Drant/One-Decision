# One Decision · 手绘航海设计规范（DESIGN.md）

> 本文件与 `src/ui/tokens.css` 共同构成换肤契约。
> 视觉方向：原创「手绘航海速写本风格」，「另一条航线」在此确立
> 纸本 / 夜航双主题与五幕横向航海叙事。
> 既有 `--od-*` 变量名与语义保持不变，仅调整值；新增视觉需求以追加变量表达。

## 0. 气质关键词与禁区

关键词：**手绘、纸本、海图、航线、浮标、小船、灯塔、墨线、留白、克制、温暖**。

- 白天是纸，夜里是海。纸是暖白纸（`#F2F1EC`），**不是**奶油黄 / 羊皮纸 / 灰底。
- 线条是钢笔墨线（细、1–1.4px、有机弧线），不是粗描边卡通。
- 强调色只有一支品红（`--od-now`），用于「主航线船帆 / 当前浮标 / 结案印章」，面积极小，
  **不**做大色块、不铺红字墙。
- 风险 / 暗礁用暖赭（`--od-reef`），不用刺眼正红。
- 大量留白，1px 发丝分割线（笔记本横线感），几乎不用圆角与厚重阴影。

禁止：赛博朋克、玻璃拟态、大面积炫光渐变、过度拟物羊皮纸、厚重投影、常规企业 Dashboard 卡片墙。

## 1. 色彩系统

令牌见 `src/ui/tokens.css`。

### 1.1 核心（纸本 / 夜航）

| 令牌 | 语义 | 纸本 | 夜航 |
|---|---|---|---|
| `--od-paper` | 纸面 / 页面底 | `#F2F1EC` | `#151E28` |
| `--od-ink` | 主墨色 / 正文 | `#2B3036` | `#E5E1D8` |
| `--od-secondary` | 次级文字 | `#6B7278` | `#8F9BA6` |
| `--od-muted` | 弱化 meta / 装饰 | `#8B9197` | `#66727E` |
| `--od-line` | 笔记本发丝分割 | `rgba(43,48,54,.10)` | `rgba(229,225,216,.12)` |
| `--od-tick` | 刻度 / 输入下划线 | `rgba(43,48,54,.28)` | `rgba(229,225,216,.30)` |
| `--od-now` | 品红强调（主航线 / 此刻） | `#C43E6B` | `#E05A84` |

### 1.2 语义状态

| 令牌 | 语义 | 纸本 | 夜航 |
|---|---|---|---|
| `--od-danger` / `--od-reef` | 风险 / 暗礁（暖赭） | `#A85842` | `#D08A72` |
| `--od-warn` | 警告 / 注意 | `#8A5A1E` | `#D9A866` |

完成态**不用绿色**：`--od-secondary` + 删除线，或墨色实心点。

### 1.3 海图 / 插画

| 令牌 | 语义 | 纸本 | 夜航 |
|---|---|---|---|
| `--od-sky-wash` | 天空水彩 wash | `rgba(176,198,206,.24)` | `rgba(35,64,76,.35)` |
| `--od-sea` | 海面水洗顶色 | `#B0C6CE` | `#23404C` |
| `--od-sea-mid` | 海面水洗中段 | `#C4D4D6` | `#1A2F38` |
| `--od-sea-fade` | 水洗融入纸面 | `#E4E7E2` | `#16262E` |
| `--od-beam` | 灯塔光束暖黄（日） | `#FFF4C9` | `#E8D9A8` |
| `--od-beam-night` | 夜航灯塔光束 | `rgba(235,205,140,.25)` | 同左 |
| `--od-star` | 夜航星点 | `transparent` | `#E5E1D8` |
| `--od-sand` | 海岸 / 沙洲暖色 | `#D8B77D` | `#8A6A3C` |

海面是**水彩 wash**：`--od-sea → --od-sea-mid → --od-sea-fade → 透明(纸)` 的纵向浅渐变，
边缘留白、不做硬边矩形；只用于天空 / 水面带，不铺满整页。夜航点亮灯塔光束与稀疏星点。

### 1.4 交互底色

- `--od-wash` = `color-mix(in srgb, var(--od-ink) 6%, transparent)`：hover。
- `--od-wash-strong` = 10%：selected / pressed。基于 `--od-ink`，双主题自动适配。

### 1.5 对比度（WCAG AA，实测）

| 组合 | 纸本 | 夜航 | 结论 |
|---|---|---|---|
| ink / paper | 11.75 | 12.90 | 正文 AAA |
| secondary / paper | 4.31 | 5.94 | 小字 AA |
| muted / paper | 2.82 | 3.43 | 仅大字号 / 装饰 meta；**essential 小字改用 secondary** |
| now / paper | 4.36 | 4.78 | 强调文字 AA |
| reef / paper | 4.48 | 6.05 | AA |
| warn / paper | 5.22 | 7.82 | AA |

## 2. 纸张材质（背景）

三层 `feTurbulence` 噪纹 + 四周晕影，叠加为一张「纸」，克制而非拟物：

- `--od-grain`（220px 细颗粒）、`--od-fiber`（520px 纤维）、`--od-mottle`（900px 云斑）、
  `--od-vignette`（径向晕影）、`--od-grain-op: .035`（上限 ≤ .035，纸感极轻、绝不发灰）。
- 夜航替换为暖白噪点 + 更深晕影。
- 使用方式：opt-in class `.od-paper-surface`（见 tokens.css），`::after` 以
  `pointer-events:none` 叠加纹理，`isolation:isolate` 限定堆叠上下文。**不**默认作用于 `body`。
- `@media print` 隐藏纹理。

## 3. 字体与排版

| 角色 | 令牌 | 值 |
|---|---|---|
| 正文 / 界面 | `--od-sans` | Noto Sans SC → Noto Sans CJK SC → PingFang SC → Microsoft YaHei |
| 引文 / 标题 / 手写感 | `--od-serif` | Noto Serif SC → Noto Serif CJK SC → Songti SC → SimSun |
| 数字 / 时刻 / 编号 | `--od-mono` | IBM Plex Mono（`font-variant-numeric: tabular-nums`） |

字号 / 行高：body `14px / 1.65`；meta `12px`；卡片标题 `16px`；引文 `17px / 1.95`；
展示级 `24–30px`。**所有金额 / 月份 / 百分比一律 mono + tabular-nums**，保证对齐与海图刻度感。

## 4. 线条、海图与图形

- 分割 / 卡片边：`1px solid var(--od-line)`；输入下划线 / 刻度：`var(--od-tick)`。
- 墨笔手绘线宽 `--od-stroke-ink: 1.4px`，`stroke-linecap: round`。
- **手绘抖动滤镜契约**：共享轻量 SVG 滤镜 `#od-wobble`
  （`feTurbulence` + `feDisplacementMap`，scale 1.0–1.4）**只**用于小型纯描边装饰
  （边框层、印章、小图标）。**绝不**作用于含文字的 HTML 元素，也**绝不**作用于整幅 500vw 场景 SVG。
  地平线 / 海岸 / 岛屿 / 灯塔 / 小船一律用干净的有机弧线 path，保证 60fps 与文字锐利。
- 航线：**进行中 / 原始 = 实线**（`--od-ink` 或 `--od-now`）；
  **未来 / 分支 = 虚线** `--od-dash-array: 4 4`（分支用 `--od-now` 虚线）。
- 节点：实心墨点 = 已发生 / 里程碑；空心圈 = 未发生；浮标 / 小船 / 灯塔为细墨线插画。
- 圆角：表面 `--od-radius: 0`；点 / 印章 `--od-radius-round: 50%`。
- 选中态文字：下划线 `text-underline-offset: 4–6px`，而非色块高亮。

## 5. 组件规范

- **按钮**：透明底 + 手绘 SVG 外框（或 `1px solid var(--od-tick)` 回退）；
  hover = `--od-wash` 或 opacity .78；主按钮描边 / 文字用 `--od-now`；**无厚重投影**。
- **输入 / 选择**：无盒身，仅 `border-bottom: 1px solid var(--od-tick)`；
  focus = 下划线变 `--od-ink`；数字输入用 mono。
- **卡片 / 面板**：`background: var(--od-paper)` + `1px solid var(--od-line)`，直角、轻内边距。
- **浮层 / 弹层**：`--od-overlay-bg` + `--od-overlay-shadow`。
- **表格**：右对齐数字（mono）、首列左对齐；行分隔 `1px var(--od-line)`；表头 `--od-secondary`。
- **焦点可见**：`outline: var(--od-focus-width) solid var(--od-ink); outline-offset: var(--od-focus-offset)`。
- **滚动条**：凡需滚动处（抽屉、明细）用令牌绘制——宽 8px、track 透明、thumb `--od-tick`、
  hover `--od-secondary`，不用浏览器默认灰条。

## 6. 动效

短促、纸面轻移：`--od-dur-fast 140ms` / `--od-dur 220ms` / `--od-dur-slow 420ms`；
缓动 `--od-ease: cubic-bezier(.2,.65,.25,1)`。只做 opacity / 小位移 / scale(≤1.02)。
`prefers-reduced-motion: reduce` 时所有时长归零，横向航海改为直接吸附（不做阻尼漂移）。

## 7. 间距与响应式

- 间距刻度 `--od-space-1…9` = 4 / 8 / 12 / 16 / 20 / 24 / 32 / 48 / 64px；留白优先取大档。
- 断点：`≤1320px` 收拢、`≤900px` 单列堆叠。
- **航海站点**：`>900px` 为 sticky 纵向驱动横向五幕；`≤900px` 优雅降级为纵向分段航行
  （每幕一屏、保留小船 / 灯塔 / 结案印章与全部真实数据），不劫持滚轮。
- 触控目标 ≥ 40px 高。

## 8. 组件边界（换肤契约）

- Web Components 仅消费既有 `--od-*`（带同值回退）。核心算法保持不动：
  `src/engine.ts`、`src/events.ts`、`src/whatif.ts`、`src/validate.ts`、`src/types.ts`。
- 站点（`site/`、`src/site/`）只**调用**引擎与组件，所有金额 / 节点 / 事件 / 风险 / 对比
  均来自真实计算，无硬编码假数据。
- 组件样式与窄容器布局可直接在 `src/ui/` 内维护，统一 `--od-radius: 0` 直角纸面。

## 9. 站点架构（另一条航线）

- **机制**：外层 ~500vh 容器 + 内层 `position:sticky;top:0;height:100vh;overflow:hidden` 舞台；
  单一 rAF + lerp 阻尼把 `scrollY` 映射为 progress[0,1]，以 `translate3d` 推动 500vw 画布。
  三层视差：远景 ~0.3x（天空 / 云 / 远山）、中景 1.0x（地平线 / 航线 / 岛屿 / 内容）、前景 ~1.25x（稀疏浪墨）。
  被动 scroll 只写目标值；`document.hidden` 暂停；reduced-motion 吸附。**不劫持滚轮**。
- **小船**：两艘船在屏幕空间沿连续海面随 progress 前进 + 轻微起伏 / 速度倾侧，本版必须可见地航行。
- **HUD**：左上品牌 + 实时章节名；右上「船长调参舱」按钮 + 手绘昼夜罗盘（夜航点灯塔光束、指针微动）；
  底部中央手绘地平线小地图（品红小船随滚动滑动、点击跳章）。键盘 ←/→ 跳幕。
- **抽屉**：右侧纸面滑出，宽 `min(620px,92vw)`；内挂 `od-simulator` 单列四标签页
  （航线 A 参数 / 航线 B 参数 / What If 分支 / 完整月度明细）。
  打开时锁定背景航海滚动（抽屉内滚 + `overscroll-behavior:contain`）；抽屉打开或焦点在任意输入
  （含 Shadow DOM）时禁用 ←/→。
- **同步守卫**：VoyageStore 为唯一状态源；act1 路线名 / 预设变更与抽屉 `od-change` 双向同步，
  带更新守卫防 `od-change` 回环；仅当 `validateRouteInput` 有效才采纳。
- **五幕**：① 启航港（双选择填空 + 预设胶囊 + 扬帆起航）② 第一年·近海试航（分叉航线 + 年度浮标卡）
  ③ 第二年·季风与变数（信号桅 + What If 快捷旗）④ 第三年·深水分水岭（暗礁计数 + 核心摘要，点击展开）
  ⑤ 彼岸灯塔·航海结案（两页航海日志 + 动态倾斜品红结案印章 + 回到启航港 / 打开调参舱）。
- **构建**：`npm run build:site`（esbuild IIFE → `dist/voyage.js`），已链入 `build`；
  经现有静态服务 `http://localhost:8787/site/` 访问，无需改 `server/`。