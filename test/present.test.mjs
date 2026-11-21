import { test } from 'node:test';
import assert from 'node:assert/strict';
import '../dist/decision-engine.js';
import '../dist/decision-ui.js';

const OD = globalThis.OneDecision;
const UI = globalThis.OneDecisionUI;

function route(overrides = {}) {
  return {
    routeId: 'r', routeName: '路线', city: '城市', occupation: '职业',
    initialSavings: 10000, monthlyIncome: 5000, monthlyExpense: 3000,
    incomeGrowthRate: 0, unemploymentEvents: [], majorExpenses: [],
    ...overrides,
  };
}

test('UI 产物在 Node 环境可加载且暴露 present 纯函数', () => {
  assert.equal(typeof UI.present.pickSavingsWinner, 'function');
  assert.equal(typeof UI.present.pickSaferRoute, 'function');
  assert.equal(typeof UI.present.opportunityCostOf, 'function');
  assert.equal(typeof UI.present.mainRisksOf, 'function');
});

test('存款胜者判定与差值方向一致', () => {
  const a = route({ routeId: 'a', routeName: 'A', monthlyIncome: 8000 });
  const b = route({ routeId: 'b', routeName: 'B', monthlyIncome: 6000 });
  const v = UI.present.pickSavingsWinner(OD.compareRoutes(a, b));
  assert.equal(v.winner, 'A');
  assert.match(v.text, /A/);
  const tie = UI.present.pickSavingsWinner(OD.compareRoutes(a, { ...a, routeId: 'b', routeName: 'B' }));
  assert.equal(tie.winner, 'tie');
});

test('安全性判定优先级：现金不足月数 > 最低余额 > 缓冲 > 失业月数', () => {
  const broke = route({ routeId: 'a', routeName: '缺口线', initialSavings: 1000, monthlyIncome: 2000, monthlyExpense: 3000 });
  const stable = route({ routeId: 'b', routeName: '稳定线' });
  let v = UI.present.pickSaferRoute(OD.compareRoutes(broke, stable));
  assert.equal(v.winner, 'B');
  assert.match(v.reasons[0], /现金不足/);

  const lowFloor = route({ routeId: 'a', routeName: '低底线', initialSavings: 1000, majorExpenses: [{ month: 6, amount: 5000 }] });
  const highFloor = route({ routeId: 'b', routeName: '高底线', initialSavings: 20000 });
  v = UI.present.pickSaferRoute(OD.compareRoutes(lowFloor, highFloor));
  assert.equal(v.winner, 'B');
  assert.match(v.reasons[0], /现金底线/);

  const noRaise = route({ routeId: 'a', routeName: '无涨薪', monthlyIncome: 4000, monthlyExpense: 3000 });
  const raise = route({ routeId: 'b', routeName: '涨薪', monthlyIncome: 4000, monthlyExpense: 3000, incomeGrowthRate: 0.1 });
  v = UI.present.pickSaferRoute(OD.compareRoutes(noRaise, raise));
  assert.equal(v.winner, 'B');
  assert.match(v.reasons[0], /安全缓冲/);

  const unemployed = route({ routeId: 'a', routeName: '有失业', unemploymentEvents: [{ startMonth: 10, durationMonths: 2 }] });
  // 让两条路线最终存款与最低余额一致（缓冲相同），才能命中第 4 级失业敞口规则
  const cleanEqualized = route({ routeId: 'b', routeName: '无失业', majorExpenses: [{ month: 36, amount: 10000 }] });
  v = UI.present.pickSaferRoute(OD.compareRoutes(unemployed, cleanEqualized));
  assert.equal(v.winner, 'B');
  assert.match(v.reasons[0], /失业敞口/);
});

test('机会成本：选择高收入路线会列出对方更低支出/更稳底线等优势', () => {
  const big = route({ routeId: 'a', routeName: '大厂', monthlyIncome: 20000, monthlyExpense: 12000, unemploymentEvents: [{ startMonth: 19, durationMonths: 4 }] });
  const small = route({ routeId: 'b', routeName: '小城', monthlyIncome: 9000, monthlyExpense: 6000 });
  const costs = UI.present.opportunityCostOf(OD.compareRoutes(big, small));
  assert.ok(costs.routeA.some((t) => t.includes('更低的三年总支出')));
  assert.ok(costs.routeA.some((t) => t.includes('更少的失业期')));
  assert.ok(costs.routeB.some((t) => t.includes('更多的三年后存款')));
  assert.ok(costs.routeB.some((t) => t.includes('更高的三年累计收入')));
});

test('主要风险：无事件时给出明确说明，有缺口时给出最早月份与最深缺口', () => {
  const clean = OD.simulateRoute(route());
  assert.deepEqual(UI.present.mainRisksOf(clean), ['模拟期内未触发财务风险事件。']);
  const broke = OD.simulateRoute(route({ initialSavings: 1000, monthlyIncome: 2000, monthlyExpense: 3000 }));
  const risks = UI.present.mainRisksOf(broke);
  assert.ok(risks.some((t) => /35 个月现金不足/.test(t) && /第 2 月/.test(t)));
});
