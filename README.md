# One Decision · Decision Engine（feature/decision-engine）

36 个月人生路线财务模拟引擎。纯 TypeScript 计算逻辑，无框架依赖，
产物为单文件 `dist/decision-engine.js`（IIFE），成员 A 页面直接：

```html
<script src="decision-engine.js"></script>
<script>
  const result = OneDecision.simulateRoute(routeInput);
  const cmp = OneDecision.compareRoutes(routeA, routeB);
</script>
```

`<script type="module">` 加载同样可用（引擎内部会注册 `globalThis.OneDecision`）。

## 公式与口径

每月（1-36）：`月末存款 = 月初存款 + 当月有效收入 − 生活支出 − 当月大额支出`

- **有效收入** = `monthlyIncome × (1 + incomeGrowthRate)^已完成调薪次数`；
  调薪在第 12、24 月末生效（第 1-12 月 0 次、13-24 月 1 次、25-36 月 2 次）。
- **失业**：事件区间内收入归零，之后按原薪（含累计调薪）恢复；超出第 36 月的部分截断并警告；重叠事件合并为连续区间。
- **现金不足**：余额允许为负（视为需借款/消耗储备），每月生成 `negative_balance` 风险事件。
- **安全缓冲月数** = `存款 ÷ 月生活支出`；负存款记 0，月支出为 0 时输出 `null`。
- 全部金额为人民币、税后口径；输出金额保留 2 位小数，缓冲月数保留 1 位；
  校验保证结果不含 NaN/Infinity。
- `EXAMPLE_ROUTES` 为虚构演示数据，不代表真实就业或薪酬统计。

## 人生事件（LifeEvent）

`RouteInput.lifeEvents?: LifeEvent[]` 为可选事件数组，与旧版 `unemploymentEvents` /
`majorExpenses` 可共存（旧字段内部归一化为事件，进入同一管线）。每个事件含
`eventId` / `eventType` / `month`(1-36) / `title` / `description?` / `financialImpact` / `parameters?`，
`eventType` 与 `financialImpact.kind` 均为判别联合类型，非法组合在校验期拒绝。

18 种事件类型：

| 分组 | 类型 | 财务影响 |
|---|---|---|
| 职业 | `job_start` 入职 / `promotion` 升职 / `pay_raise` 加薪 / `pay_cut` 降薪 / `civil_success` 考公成功 | `income_change`：当月起设定新月收入（绝对值） |
| 职业 | `job_change` 跳槽 | `job_change`：`gapMonths` 个月空窗无工资，之后按新薪入账（0=无缝） |
| 职业 | `unemployment` 失业 | `income_pause`：`durationMonths` 个月归零；`null`=直到再就业或模拟结束 |
| 职业 | `reemployment` 再就业 | `income_resume`：`monthlyIncome` 为 `null` 时恢复原工资基数 |
| 考试 | `postgrad_prep` / `civil_prep` 备考 | `exam_prep`：备考期收入**由用户设定**（可为 0），`prepCostPerMonth` 计入月支出 |
| 考试 | `postgrad_success` 考研成功 | `income_change`：进入读研阶段（设定补贴不参与年度调薪），可选一次性学费 |
| 考试 | `postgrad_failure` / `civil_failure` 失败 | `exam_failure`：`plan='work'` 按设定收入就业；`plan='continue_prep'` 继续备考 |
| 生活 | `relocation` 搬家 / `major_purchase` 大额消费 / `medical_expense` 医疗突发 | `one_time_expense`：仅事件当月扣一次 |
| 生活 | `rent_change` 租金变化 | `expense_change`：当月起调整月生活支出 |
| 生活 | `city_migration` 城市迁移 | `expense_change`：调整月支出 + 可选一次性搬迁费 |

处理规则：

1. 事件按（月份, 优先级, 输入顺序）处理：**职业/考试状态事件 → 支出水平变化 → 一次性支出**；
   同月同优先级按输入顺序，后处理的收入事件覆盖先处理的。
2. 第 13/25 月先对工资基数做年度调薪，再处理当月事件；失业/空窗期调薪照常累计
   （恢复工作时含累计调薪），备考/读研期间基数冻结。
3. 失业/空窗的零收入优先于备考/读研收入；入职、再就业、考公成功、开始备考会结束失业/空窗状态；
   跳槽空窗以事件设定为准。重叠失业区间合并为连续区间。
4. 考试成功/失败是**用户显式设定的情景结果**，引擎不模拟任何真实考试概率。
5. 一次性支出只在事件月份扣除一次；每个事件的影响可在 `eventTimeline` 与
   逐月 `appliedEventIds` 中追溯。

`RouteResult` 在原有字段之外新增：`events`（含旧字段归一化后的完整事件记录）、
`eventTimeline`（按月影响摘要与前后状态）、`monthlySnapshots`（= `months`）、
`careerStatus` / `monthlyIncome` / `monthlyExpense` / `savings`（第 36 月末状态）、`risks`（= `riskEvents`）。
`MonthRecord` 新增 `careerStatus`（employed/unemployed/job_gap/exam_prep/student）与 `appliedEventIds`。

## API

| 函数 | 说明 |
|---|---|
| `simulateRoute(input)` | 校验并模拟单条路线，返回 `RouteResult`（36 逐月明细、12/24/36 年度快照、三年累计、最低余额、缓冲月数、风险事件、事件时间线） |
| `compareRoutes(a, b)` | 模拟并对比两条路线，差值统一为 A − B，含 `prosCons` 中文要点 |
| `validateRouteInput(input)` | 不抛错的校验：`{ valid, errors, warnings }`，建议输入组件实时调用 |
| `formatCNY(x)` | 金额格式化为 `¥1,234.50` |
| `effectiveIncomeAt(route, month, unemployed)` | 单月有效收入（供图表逐点取数） |

非法输入时 `simulateRoute`/`compareRoutes` 抛出 `RouteInputError`（`error.validation.errors` 可展示给用户）。
参数修改后直接重新调用即可，引擎无内部状态。

## 输入参数（RouteInput）

`routeId` `routeName` `city` `occupation`（后两者仅展示）｜`initialSavings`（第 0 月存款，元）｜
`monthlyIncome`（税后，元/月）｜`monthlyExpense`（元/月）｜`incomeGrowthRate`（0.05=年涨5%，-0.9~1.0）｜
`unemploymentEvents: [{startMonth, durationMonths, reason?}]`｜`majorExpenses: [{month, amount, label?}]`｜
`lifeEvents?: LifeEvent[]`（见上节）

## 本地开发

```bash
npm install   # typescript + esbuild（仅开发用，产物零依赖）
npm run typecheck
npm run build # -> dist/decision-engine.js + dist/decision-ui.js + dist/od-tokens.css
npm test      # node:test 针对 dist 产物（引擎 + 展示层 + 场景 oracle + 事件 + AI Schema + What If 分支 + AI What If Schema 共 91 例）
```

## 参数输入与结果展示组件（decision-ui.js）

Web Components 实现，零框架依赖；所有计算调用 `OneDecision` 引擎，组件本身不做模拟。
加载顺序：`od-tokens.css` → `decision-engine.js` → `decision-ui.js`。

```html
<link rel="stylesheet" href="od-tokens.css">
<script src="decision-engine.js"></script>
<script src="decision-ui.js"></script>

<!-- 方式一：整块编排组件（双输入面板 + 双结果面板 + 对比区，自动重算） -->
<od-simulator id="sim"></od-simulator>
<script>
  const sim = document.getElementById('sim');
  sim.routes = [routeInputA, routeInputB];   // Props：初始参数（可选，默认虚构示例）
  sim.defaults = [defaultA, defaultB];       // Props：「恢复默认参数」的目标（可选）
  const { resultA, resultB, comparison } = sim.getResults(); // 取回真实计算结果
</script>

<!-- 方式二：单独使用，全部通过 Props 接收数据 -->
<od-route-form id="form"></od-route-form>
<od-route-result id="res"></od-route-result>
<od-comparison id="cmp"></od-comparison>
<script>
  const form = document.getElementById('form');
  form.value = routeInputA;        // Props：RouteInput
  form.defaults = defaultA;        // Props：重置目标
  form.title = '路线 A 参数';
  form.addEventListener('od-change', (e) => {
    const { value, validation } = e.detail;   // 每次输入即触发
    if (validation.valid) {
      document.getElementById('res').result = OneDecision.simulateRoute(value);
    }
  });
  document.getElementById('res').result = OneDecision.simulateRoute(routeInputA); // Props：RouteResult
  document.getElementById('cmp').comparison = OneDecision.compareRoutes(a, b);    // Props：ComparisonResult
</script>
```

组件清单：

| 元素 | Props | 说明 |
|---|---|---|
| `od-route-form` | `value` / `defaults` / `title` | 九类参数输入、实时校验提示、失业/大额支出增删、人生事件编辑器、恢复默认；派发 `od-change`（含 value 与 validation） |
| `od-event-editor` | `events` | 人生事件添加/类型切换/月份与参数修改/删除；派发 `od-events-change`（已嵌入 od-route-form） |
| `od-route-result` | `result` / `error` | 第 36 月末状态摘要、三年快照、累计收支、最终存款、最低余额、安全缓冲、事件时间线、36 月逐月明细（折叠）、风险记录 |
| `od-comparison` | `comparison` | 存款胜者、安全性胜者（含判定理由）、双方主要风险、双方机会成本 |
| `od-simulator` | `routes` / `defaults` | 编排以上组件与 What If 面板，参数变更自动重算；`getResults()` 取回结果 |
| `od-whatif` | `getBaseRoutes` / `routes` | What If 分支面板：基于路线 A/B 创建独立情景分支、差异对比、分支航线图、多分支切换/删除/返回原始路线；localStorage 持久化，刷新后重算恢复；派发 `od-branches-change`（已嵌入 od-simulator） |

展示层纯函数在 `OneDecisionUI.present`（`pickSavingsWinner` / `pickSaferRoute` /
`mainRisksOf` / `opportunityCostOf`），只消费引擎结果，可在 Node 中单测。

**设计令牌（临时）**：`od-tokens.css` 的值取自 Tideline 官方样式（日间 + `[data-theme="night"]` 夜航），
组件内部一律 `var(--od-*)` 引用并带同值回退。成员 A 的 DESIGN.md 发布后仅替换该文件即可整体换肤。
独立验收页见 `preview/index.html`（不属于成员 A 首页）。

## AI 人生决策顾问（第二阶段）

自然语言描述困境 → AI 提取信息（区分 明确/推断/未知）→ 关键补充问题（≤3 个）→
生成两条候选路线（LifeEvent 结构）→ 用户编辑并确认 → 交给现有引擎模拟。
**LLM 不做任何财务计算**；AI 输出经 `validateAIResponse` 严格校验，非法数据绝不进入引擎。

### 启动与配置

```bash
cp .env.example .env   # 在 .env 填入 DEEPSEEK_API_KEY（.env 已被 git 忽略，严禁提交）
npm run build
npm run dev            # http://localhost:8787/ （静态页面 + /api/ai 代理）
```

零运行时依赖：`server/index.mjs` 用 node:http + Node 原生 fetch + `process.loadEnvFile`。
API Key 只存在于服务端环境变量：浏览器只调用同源 `/api/ai`，由服务端附 Key 转发 DeepSeek，
前端代码与页面不含任何密钥。可选变量：`DEEPSEEK_MODEL`（默认 deepseek-chat）、
`DEEPSEEK_TIMEOUT_MS`（默认 60000）、`PORT`（默认 8787）。

### 服务端 API

| 端点 | 说明 |
|---|---|
| `GET /api/health` | `{ ok, aiConfigured }`，页面加载时探测 AI 可用性 |
| `POST /api/ai` | `{ task: 'analyze'\|'refine', text, answers?, previous? }` 或 `{ task: 'whatif', text, baseRoute }` → `{ ok, data }`；失败 `{ ok:false, error:{ code, message } }` |

错误码：`BAD_REQUEST` / `MISSING_API_KEY`(503) / `AUTH` / `RATE_LIMIT` / `TIMEOUT`(504) /
`NETWORK` / `UPSTREAM` / `EMPTY_RESPONSE` / `INVALID_MODEL_JSON` / `INTERNAL`。
超时与网络/限流/空内容/坏 JSON 自动重试一次；请求体上限 64KB。
静态服务禁止访问点文件（`.env`/`.git`）、`node_modules`、`server` 目录。

### AI 模块（src/ai/，与财务计算完全隔离）

| 函数 | 说明 |
|---|---|
| `extractDecisionContext(text)` | analyze：提取 userProfile / decisionContext / 补充问题（路线可为 null） |
| `generateClarificationQuestions(response)` | 本地取影响最大的前 3 个问题 |
| `generateCandidateRoutes(text, answers, previous)` | refine：必须产出两条通过校验的路线 |
| `validateAIResponse(raw)` | JSON 解析 + 逐字段 Schema 校验 + 复用 `validateRouteInput`；`routes` 仅在两条路线均合法时非 null |
| `checkAIHealth()` | 探测服务可用性，失败不阻塞手动模式 |

响应契约（`src/ai/types.ts`，与 `server/prompt.mjs` 同步维护）：
`userProfile`（10 个字段均含 `value` + `source: stated/inferred/unknown` + `basis`）、
`decisionContext`、`routeA` / `routeB`（RouteInput 字段 + `events: LifeEvent[]` + `assumptions`）、
`missingInformation`、`assumptions`、`clarificationQuestions`。
`unknown` 字段 value 必须为 null；考试成功等不确定结果必须标注为情景假设。

### od-advisor 组件

```html
<od-advisor id="advisor" target="sim"></od-advisor>
<od-simulator id="sim"></od-simulator>
```

`target` 指向确认后载入的 od-simulator。确认后派发 `od-advisor-confirm`（detail.routes）；
错误态「改用手动输入」派发 `od-advisor-manual`。AI 不可用（未启动服务 / 缺 Key / 断网 / 超时 /
输出非法）时给出明确提示，手动创建路线入口始终可用。离线单文件试用版
`dist/one-decision-trial.html` 不含 AI 组件，双击即用不受影响。

## What If 人生情景分支模拟（第三阶段）

在不改动原始路线的前提下，修改某个财务参数或人生事件，生成独立「情景分支」，
调用**同一套引擎**重新运行 36 个月模拟，与原路线对比。原路线输入与结果始终保留；
每条分支持有创建时的原路线快照（`baseRouteInput`）与独立输入（`routeInput`），
分支之间、分支与原路线之间无任何共享引用（所有边界深拷贝）。

### 引擎 API（OneDecision.whatif）

| 函数 / 类 | 说明 |
|---|---|
| `createScenarioBranch(baseRoute, spec, options?)` | 校验原路线 → 深拷贝 → 应用参数/事件修改 → `simulateRoute` 重算 → 返回 `ScenarioBranch`；原路线对象不被触碰 |
| `buildBranchInput(baseRoute, spec, branchId)` | 只构建分支输入不模拟（AI 提议的引擎闸门也复用它） |
| `compareScenarioBranch(branch)` | 复用 `compareRoutes(快照, 分支输入)`，附 `firstDivergenceMonth`（逐月规范化比较的首个差异月） |
| `describeBranchChanges(branch)` | 修改条件的中文摘要（全局参数标注「自第 1 月重新计算」） |
| `diffEvents(baseEvents, editedEvents)` | 按 eventId + 规范化 JSON 自动识别增/改/删，键顺序无关 |
| `editableEventsOf(route)` | 旧版失业/大额支出字段归一化为可编辑事件（id `legacy-*`） |
| `BranchStore(storage?, key?)` | localStorage 持久化（key `od-whatif-branches-v1`，可注入适配器）；**存储不携带计算结果，恢复时一律重算**；损坏条目丢弃并记入 `restoreIssues`；`list/get` 返回深拷贝 |

`ScenarioBranch`：`branchId` / `parentScenarioId` / `baseScenarioId`（v1 两者同为原路线 id）/
`branchName` / `description` / `createdAt` / `baseRouteInput` / `routeInput` /
`modifiedParameters`（before→after）/ `modifiedEvents`（op + before/after）/ `simulationResult`。

可修改参数：`initialSavings` / `monthlyIncome` / `monthlyExpense` / `incomeGrowthRate`（全局，自第 1 月重算）；
事件修改支持全部 18 种 LifeEvent 的增/改/删（时间点修改只影响该月及以后，之前月份历史逐月一致）。

### od-whatif 面板

已嵌入 `od-simulator`（对比区下方），也可独立使用。选择路线 A/B → 「＋ 探索另一种可能」→
年份节点（第1/2/3年）联动新增事件默认月份 → 修改参数/事件 → 生成 → 差异表
（三年后存款 / 累计收支 / 最低余额 / 安全缓冲，差异 = 分支 − 原始）+ 分支航线图
（原路线实线主色、分支虚线强调色、分叉点标注实际月份）→ 返回原始路线 / 删除分支。
对比文案只陈述「两次模拟仅相差上述条件」，**不把相关性描述成因果关系**。

### AI What If 提议（可选，手动面板始终可用）

自然语言（如「如果我第二年跳槽呢？空窗两个月」）→ `POST /api/ai { task:'whatif', text, baseRoute }`
→ LLM 输出结构化修改提议（`WhatIfProposal`：parameterChanges / eventChanges / assumptions / explanation）
→ `validateWhatIfProposal` 严格 Schema 校验 + `buildBranchInput` 引擎闸门
→ **预填可编辑表单，用户核对确认后**才 `createScenarioBranch` 模拟。
AI 只理解意图，不做任何计算、不触碰模拟结果；提示词含「忠实原文」最高优先级规则与示例，
用户明说的数字不得改写，估计值必须进 assumptions。AI 不可用时手动创建分支不受影响。
