<div align="center">

# ⛵ One Decision · 另一条航线

**36 个月人生选择与财务航线可视化推演器**  
*在出发之前，先看清两条路各自驶向的港湾。*

<p>
  <a href="https://one-decision-xbqiwby15n7.qoder.zone/">
    <img src="https://img.shields.io/badge/Live_Demo-Qoder_Sites-C43E6B?style=for-the-badge&logo=compass&logoColor=white" alt="Live Demo on Qoder Sites" />
  </a>
  <img src="https://img.shields.io/badge/2026_Qoder_%E9%AB%98%E6%A0%A1%E5%88%9B%E9%80%A0%E5%8A%9B%E5%A4%A7%E8%B5%9B-LifeHack-1F5C7A?style=for-the-badge" alt="2026 Qoder 高校创造力大赛 LifeHack" />
  <img src="https://img.shields.io/badge/Pure_Static-292.3_KB-2B3036?style=for-the-badge" alt="Pure Static 292.3 KB" />
  <img src="https://img.shields.io/badge/Tests-131%2F131_Passed-2E7D32?style=for-the-badge" alt="131/131 Tests Passed" />
  <img src="https://img.shields.io/badge/Visual_QA-18%2F18_Scenes-8A5A1E?style=for-the-badge" alt="18/18 Visual QA Scenes" />
</p>

<p>
  <a href="https://one-decision-xbqiwby15n7.qoder.zone/"><strong>🌐 立即在线体验（免登录 · 零 API Key · 点开即用）</strong></a>
  &nbsp;·&nbsp;
  <a href="#-七幕交互航程">七幕体验</a>
  &nbsp;·&nbsp;
  <a href="#-视觉演进">演进对比</a>
  &nbsp;·&nbsp;
  <a href="#-纯前端架构">架构设计</a>
  &nbsp;·&nbsp;
  <a href="#-本地运行与测试">本地运行</a>
</p>

<br />

<img src="docs/assets/demo-voyage-compact.gif" alt="One Decision 完整七幕航程交互演示" width="880" />

</div>

---

## 💡 为什么做 One Decision？

> “临近毕业，我也开始面临许多现实的人生选择：是继续升学还是尽早就业？是留在一线城市追求职业机会，还是回到熟悉的城市寻求稳定？这些选择看似只是一个决定，却可能影响未来几年的收入、生活方式和发展空间。我常常想，如果能提前看到不同选择背后的可能结果，是否就能做出更适合自己的决定？”

做人生决定时，人们往往卡在两种工具之间：
- **Excel 财务表格**太冰冷，也很难手工处理年终奖按在职月折算、支出通胀、理财复利、透支借贷利息、跳槽空窗与突发医疗等真实变量；
- **对话式 AI 建议**容易陷入宏大空话，且大语言模型并不擅长做精确的 36 个月逐月复利核算。

**One Decision · 另一条航线** 希望给每一个站在路口的人提供一个**算得准、看得懂、有温度**的纯前端沙盘：不用填复杂长表，不需要注册账号，花 **3 分钟**在浏览器里滑完一场 36 个月的双船航行，就能把两条人生路线的存款走向、最低谷风险与逆转条件看得一清二楚。

---

## ✨ 核心亮点

| 维度 | 设计与工程落地 |
| :--- | :--- |
| **🎨 原创视觉体系** | 原创 **「钢笔版画 × 水彩手绘海图（纸本 / 夜航双主题）」**，结合 Apple 液态玻璃质感浮层与手绘 SVG 滤镜，在桌面端呈现沉浸式横向视差航海，在移动端自适应纵向阅读 |
| **🌗 随航程自动由昼入夜** | 无需手动寻觅开关——从第 00 幕暖纸晨曦启航，随阅读进度自然过渡到暮色黄昏与第 06 幕星港篝火夜航；顶栏双色罗盘磁针同步从 `0° → 180°` 平滑偏转，亦支持手动锁定纸本或夜航 |
| **🧮 36 个月真实财务引擎** | 纯 TypeScript 零依赖计算内核，支持 **18 类人生事件管线**（入职、晋升、跳槽空窗、考公/考研备考与上岸、房租变动、城市迁移、大额消费、医疗突发等），内置逐月复利理财、透支借贷利息、支出通胀与按在职月折算年终奖 |
| **⚖️ 二分法逆向临界分析** | 不只告诉你“哪条路攒得多”，还通过本地确定性二分法反推 **「落后方加薪追平线」** 与 **「领先方降薪警戒线」**，并支持一键代入试算与一键撤销 |
| **🔒 极速纯净 · 零隐私负担** | 完整静态发布包 `site-dist/` 仅 **292.3 KB**（1 个 HTML + 1 个 CSS + 1 个 JS），**0 外部请求、0 Cookie/localStorage、0 API Key**，所有推演 100% 在本地内存完成 |
| **📮 航程明信片导出** | 抵达终章后可在本地离屏 Canvas 一键生成并下载高清「航程明信片」，记录本次推演的航线数据与个人注脚 |

---

## 🧭 七幕交互航程

内置 **4 套真实剧本**（`一线大厂 vs 省会体制内`、`直接工作 vs 脱产考研`、`高薪大厂 vs 自由职业`、`自定义我的人生`），按时间轴拆解为七幕渐进式交互：

| 幕次 | 章节名称 | 核心交互与体验 |
| :---: | :--- | :--- |
| **00** | **序幕 · 启航选本** | 一键切换 4 套经典人生剧本或空白自定义，即刻开启双航线对照 |
| **01** | **设定 · 装船起航** | 直观拖动起点存款、税后月薪与月生活支出，实时驱动底部账本与双船启航 |
| **02** | **第一年 · 近海试航** | 无损调整首年生活节奏（如压缩开支、副业增收、首年调薪），观察初期分叉 |
| **03** | **季风 · 现实风浪** | 一键挂起压力旗（裁员空窗、房租普涨、突发医疗等）或投掷「随机黑天鹅」，直观检验抗风险底线 |
| **04** | **曲线 · 36 月全景** | 双航线 36 个月存款曲线全景叠绘，精准标出交叉节点、安全缓冲月数与现金流最低谷 |
| **05** | **结论 · 临界试算** | 给出存款优势与抗风险对比，并自动计算「加薪追平线 / 降薪警戒线」，支持一键试算与撤销 |
| **06** | **终章 · 星港夜泊** | 页面柔和沉入星港夜航，伴随灯塔光束与港湾篝火生成专属航程明信片并下载留念 |

<br />

<table>
  <tr>
    <td width="50%" align="center">
      <img src="shots/v3-01-prologue-paper.png" alt="00 序幕 · 纸本晨曦启航" />
      <br /><sub><strong>00 序幕</strong> · 纸本晨曦与四大真实人生剧本</sub>
    </td>
    <td width="50%" align="center">
      <img src="shots/v3-04-act4-paper.png" alt="04 曲线 · 36 个月双航线全景" />
      <br /><sub><strong>04 曲线</strong> · 36 个月双航线资产与风险谷底全景</sub>
    </td>
  </tr>
  <tr>
    <td width="50%" align="center">
      <img src="shots/v3-05-act5-paper.png" alt="05 结论 · 液态玻璃与临界试算" />
      <br /><sub><strong>05 结论</strong> · 液态玻璃双卡与加薪追平 / 降薪警戒试算</sub>
    </td>
    <td width="50%" align="center">
      <img src="shots/v3-06-finale-night.png" alt="06 终章 · 自动夜航星港与明信片" />
      <br /><sub><strong>06 终章</strong> · 自动过渡星港夜航与专属明信片导出</sub>
    </td>
  </tr>
</table>

---

## 🎨 视觉演进

在 **Qoder** 辅助下，项目经历了 8 轮系统化迭代，从早期机械感十足的静态输入表单，一步步打磨成兼具手绘叙事感与确定性核算能力的七幕交互绘本：

<div align="center">
  <img src="docs/assets/evolution-compare.png" alt="早期原型与终版七幕交互绘本演进对比" width="880" />
</div>

---

## 🏗️ 纯前端架构

<div align="center">
  <img src="docs/assets/architecture.png" alt="One Decision 纯前端四层架构与本地推演管线" width="840" />
</div>

### 目录结构

```text
One-Decision/
├── site-dist/                 # 冻结的纯静态发布包（292.3 KB，直接托管至 Qoder Sites）
│   ├── index.html
│   └── assets/
│       ├── voyage.css         # 完整设计令牌、液态玻璃与昼夜渐变样式
│       └── voyage.js          # 引擎 + 状态源 + 分析器 + 七幕交互单一打包产物
├── src/
│   ├── types.ts               # 核心财务与 18 类人生事件类型定义
│   ├── validate.ts            # 强契约输入校验（杜绝 NaN / Infinity）
│   ├── engine.ts              # 36 个月真实财务引擎（复利、借贷息、通胀、年终奖）
│   ├── events.ts              # 18 类人生事件归一化与优先级管线
│   ├── whatif.ts              # 不可变情景分支引擎
│   ├── site/                  # 七幕交互站点源码
│   │   ├── presets.ts         # 4 套贴近真实人生的内置剧本
│   │   ├── store.ts           # 纯内存单一状态源（VoyageStore）与无损节奏派生层
│   │   ├── analysis.ts        # 确定性二分法反推临界加薪线 / 降薪警戒线
│   │   ├── art.ts             # 原创钢笔版画 × 水彩海图 SVG 插画与罗盘
│   │   ├── acts.ts            # 七幕视图编排与交互绑定
│   │   ├── nav.ts             # 悬浮胶囊导航、自动昼夜与罗盘 0°→180° 联动
│   │   ├── drawer.ts          # 侧滑「参数与事件」精细调参抽屉
│   │   ├── postcard.ts        # 离屏 Canvas 航程明信片生成器
│   │   └── voyage.ts          # 视差舞台、平滑阻尼滚动与昼夜插值控制器
│   └── ui/                    # 零依赖 Web Components 调参组件库
├── scripts/
│   ├── build-static.mjs       # 纯静态发布包构建与离线零请求自检脚本
│   └── verify-voyage.mjs      # 18 场景确定性 Chrome 实机视觉回归与几何断言验收器
├── test/                      # 131 项自动化单元测试（引擎、事件、场景、逆向分析）
├── shots/                     # 18 场景视觉回归验收基线截图
└── DESIGN.md                  # 原创手绘航海视觉设计规范与色彩令牌契约
```

---

## 🚀 本地运行与测试

> 环境要求：**Node.js >= 20**（零运行时第三方依赖，开发仅需 TypeScript 与 esbuild）

```bash
# 1. 安装开发构建依赖
npm install

# 2. 类型检查与全量自动化测试（131/131）
npm run typecheck
npm test

# 3. 构建全部产物与纯静态部署包（site-dist/）
npm run build:engine && npm run build:analysis && npm run build:site && npm run build:static

# 4. 本地启动预览服务（默认 http://127.0.0.1:8787/site-dist/index.html）
npm run dev
```

如需运行 **18 场景确定性实机视觉与交互回归验收**（需要本机已安装 Chrome/Edge）：

```bash
npm run verify:voyage
```

<details>
<summary><strong>📖 展开查看：财务计算口径、18 类人生事件与引擎 API 说明</strong></summary>

<br />

### 核心财务公式
- **逐月现金流（第 1–36 月）**：  
  `月末存款 = 月初存款 + 当月有效收入 + 当月折算年终奖 + 正余额理财月息 − 透支借贷月息 − 通胀后月生活支出 − 一次性大额支出`
- **年度调薪**：第 13、25 月自动按 `incomeGrowthRate` 复利上调工资基数；备考/读研阶段基数冻结，失业/空窗期恢复工作后延续应有调薪轨迹。
- **年终奖折算**：每年第 12、24、36 月按当年实际在职月数比例折算 `annualBonusMonths`。
- **安全缓冲月数**：`当前存款 ÷ 当月生活支出`（负存款记 `0`，连续透支月份自动记入风险预警）。

### 18 类内置人生事件（`LifeEvent`）
| 分组 | 事件类型 |
| :--- | :--- |
| **职业变动** | `job_start` 入职、`promotion` 升职、`pay_raise` 加薪、`pay_cut` 降薪、`civil_success` 考公上岸、`job_change` 跳槽（含空窗期）、`unemployment` 失业、`reemployment` 再就业 |
| **升学备考** | `postgrad_prep` 考研备考、`civil_prep` 考公备考、`postgrad_success` 考研上岸、`postgrad_failure` 考研失利、`civil_failure` 考公失利 |
| **生活变量** | `relocation` 异地搬迁、`major_purchase` 大额购置、`medical_expense` 医疗突发、`rent_change` 房租变动、`city_migration` 城市迁移 |

### 独立引擎调用示例（IIFE）
```html
<script src="dist/decision-engine.js"></script>
<script>
  const result = OneDecision.simulateRoute(routeInput);
  const comparison = OneDecision.compareRoutes(routeA, routeB);
</script>
```

</details>

---

## 👥 关于团队

本项目由 **近岸团队** 面向 **2026 Qoder 高校创造力大赛（LifeHack 生活娱乐赛道）** 原创开发，从核心财务引擎、七幕交互视觉打磨、131 项单测与 18 场景自动化验收，到最终纯静态公网托管，全流程由 **Qoder** 与 **Qoder Sites** 协作完成。

- **团队成员**：武汉大学 测绘工程专业（队长） × 香港中文大学（深圳）信息管理专业（队员）
- **在线体验**：[https://one-decision-xbqiwby15n7.qoder.zone/](https://one-decision-xbqiwby15n7.qoder.zone/)

<div align="center">
  <br />
  <sub>愿每一个站在岔路口的人，都能看清风浪，笃定启航。⛵</sub>
</div>
