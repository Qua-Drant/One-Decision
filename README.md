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

## API

| 函数 | 说明 |
|---|---|
| `simulateRoute(input)` | 校验并模拟单条路线，返回 `RouteResult`（36 逐月明细、12/24/36 年度快照、三年累计、最低余额、缓冲月数、风险事件） |
| `compareRoutes(a, b)` | 模拟并对比两条路线，差值统一为 A − B，含 `prosCons` 中文要点 |
| `validateRouteInput(input)` | 不抛错的校验：`{ valid, errors, warnings }`，建议输入组件实时调用 |
| `formatCNY(x)` | 金额格式化为 `¥1,234.50` |
| `effectiveIncomeAt(route, month, unemployed)` | 单月有效收入（供图表逐点取数） |

非法输入时 `simulateRoute`/`compareRoutes` 抛出 `RouteInputError`（`error.validation.errors` 可展示给用户）。
参数修改后直接重新调用即可，引擎无内部状态。

## 输入参数（RouteInput）

`routeId` `routeName` `city` `occupation`（后两者仅展示）｜`initialSavings`（第 0 月存款，元）｜
`monthlyIncome`（税后，元/月）｜`monthlyExpense`（元/月）｜`incomeGrowthRate`（0.05=年涨5%，-0.9~1.0）｜
`unemploymentEvents: [{startMonth, durationMonths, reason?}]`｜`majorExpenses: [{month, amount, label?}]`

## 本地开发

```bash
npm install   # typescript + esbuild（仅开发用，产物零依赖）
npm run typecheck
npm run build # -> dist/decision-engine.js + dist/decision-ui.js + dist/od-tokens.css
npm test      # node:test 针对 dist 产物（引擎 14 例 + 展示层 5 例）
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
| `od-route-form` | `value` / `defaults` / `title` | 九类参数输入、实时校验提示、事件增删、恢复默认；派发 `od-change`（含 value 与 validation） |
| `od-route-result` | `result` / `error` | 三年快照、累计收支、最终存款、最低余额、安全缓冲、风险记录 |
| `od-comparison` | `comparison` | 存款胜者、安全性胜者（含判定理由）、双方主要风险、双方机会成本 |
| `od-simulator` | `routes` / `defaults` | 编排以上三者，参数变更自动重算；`getResults()` 取回结果 |

展示层纯函数在 `OneDecisionUI.present`（`pickSavingsWinner` / `pickSaferRoute` /
`mainRisksOf` / `opportunityCostOf`），只消费引擎结果，可在 Node 中单测。

**设计令牌（临时）**：`od-tokens.css` 的值取自 Tideline 官方样式（日间 + `[data-theme="night"]` 夜航），
组件内部一律 `var(--od-*)` 引用并带同值回退。成员 A 的 DESIGN.md 发布后仅替换该文件即可整体换肤。
独立验收页见 `preview/index.html`（不属于成员 A 首页）。
