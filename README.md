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
npm run build # -> dist/decision-engine.js
npm test      # node:test 针对 dist 产物
```
