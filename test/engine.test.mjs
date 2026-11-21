import { test } from 'node:test';
import assert from 'node:assert/strict';
import '../dist/decision-engine.js';

const OD = globalThis.OneDecision;

function baseRoute(overrides = {}) {
  return {
    routeId: 'r1',
    routeName: '测试路线',
    city: '深圳',
    occupation: '测试',
    initialSavings: 10000,
    monthlyIncome: 5000,
    monthlyExpense: 3000,
    incomeGrowthRate: 0,
    unemploymentEvents: [],
    majorExpenses: [],
    ...overrides,
  };
}

function assertNoBadNumbers(value, path = 'root') {
  if (typeof value === 'number') {
    assert.ok(Number.isFinite(value), `${path} 出现 NaN/Infinity: ${value}`);
    return;
  }
  if (value && typeof value === 'object') {
    for (const [k, v] of Object.entries(value)) assertNoBadNumbers(v, `${path}.${k}`);
  }
}

test('基础公式：月末存款 = 月初 + 收入 - 生活支出 - 额外支出', () => {
  const r = OD.simulateRoute(baseRoute({
    majorExpenses: [{ month: 3, amount: 1000, label: '买电脑' }],
  }));
  assert.equal(r.months.length, 36);
  assert.equal(r.months[0].openingSavings, 10000);
  assert.equal(r.months[0].closingSavings, 12000);
  assert.equal(r.months[1].closingSavings, 14000);
  assert.equal(r.months[2].closingSavings, 15000);
  assert.equal(r.months[2].extraExpense, 1000);
  assert.deepEqual(r.months[2].majorExpenseLabels, ['买电脑']);
  assert.equal(r.totals.finalSavings, 10000 + 36 * 2000 - 1000);
});

test('年度调薪在第 13/25 月生效，12/24 月末生效口径', () => {
  const r = OD.simulateRoute(baseRoute({ incomeGrowthRate: 0.10 }));
  assert.equal(r.months[11].effectiveIncome, 5000);
  assert.equal(r.months[12].effectiveIncome, 5500);
  assert.equal(r.months[23].effectiveIncome, 5500);
  assert.equal(r.months[24].effectiveIncome, 6050);
  const expected = 12 * 5000 + 12 * 5500 + 12 * 6050;
  assert.equal(r.totals.totalIncome, expected);
});

test('失业期收入归零，之后按原薪（含累计调薪）恢复', () => {
  const r = OD.simulateRoute(baseRoute({
    incomeGrowthRate: 0.10,
    unemploymentEvents: [{ startMonth: 20, durationMonths: 3 }],
  }));
  assert.equal(r.months[18].effectiveIncome, 5500);
  assert.equal(r.months[19].effectiveIncome, 0);
  assert.equal(r.months[20].effectiveIncome, 0);
  assert.equal(r.months[21].effectiveIncome, 0);
  assert.equal(r.months[22].effectiveIncome, 5500);
  const u = r.riskEvents.filter((e) => e.type === 'unemployment');
  assert.equal(u.length, 1);
  assert.equal(u[0].month, 20);
  assert.match(u[0].message, /3 个月/);
});

test('余额跌破 0 时允许为负并逐月记录 negative_balance', () => {
  const r = OD.simulateRoute(baseRoute({
    initialSavings: 1000,
    monthlyIncome: 2000,
    monthlyExpense: 3000,
  }));
  assert.equal(r.months[0].closingSavings, 0);
  assert.equal(r.months[1].closingSavings, -1000);
  assert.ok(r.totals.finalSavings < 0);
  const neg = r.riskEvents.filter((e) => e.type === 'negative_balance');
  assert.equal(neg.length, 35);
  assert.equal(neg[0].month, 2);
  assert.equal(r.totals.minBalance.amount, -35000);
});

test('安全缓冲月数 = 存款 ÷ 月支出；负存款记 0；月支出为 0 时为 null', () => {
  const ok = OD.simulateRoute(baseRoute({ initialSavings: 9000, monthlyExpense: 3000 }));
  assert.equal(ok.yearlySnapshots[0].savings, 33000);
  assert.equal(ok.yearlySnapshots[0].safetyBufferMonths, 11);
  const broke = OD.simulateRoute(baseRoute({ initialSavings: 100, monthlyIncome: 0 }));
  assert.equal(broke.safetyBufferMonths, 0);
  const zeroExpense = OD.simulateRoute(baseRoute({ monthlyExpense: 0 }));
  assert.equal(zeroExpense.safetyBufferMonths, null);
  assertNoBadNumbers(zeroExpense);
});

test('三项年度快照齐全且累计口径正确', () => {
  const r = OD.simulateRoute(baseRoute({
    majorExpenses: [{ month: 13, amount: 5000 }],
  }));
  assert.deepEqual(r.yearlySnapshots.map((s) => s.atMonth), [12, 24, 36]);
  assert.equal(r.yearlySnapshots[0].cumulativeIncome, 60000);
  assert.equal(r.yearlySnapshots[0].cumulativeExpense, 36000);
  assert.equal(r.yearlySnapshots[1].cumulativeExpense, 77000);
  assert.equal(r.yearlySnapshots[2].cumulativeIncome, r.totals.totalIncome);
});

test('输入校验拒绝非法值并抛出 RouteInputError', () => {
  const bad = [
    baseRoute({ monthlyIncome: NaN }),
    baseRoute({ monthlyIncome: Infinity }),
    baseRoute({ initialSavings: -1 }),
    baseRoute({ incomeGrowthRate: 2 }),
    baseRoute({ unemploymentEvents: [{ startMonth: 0, durationMonths: 1 }] }),
    baseRoute({ unemploymentEvents: [{ startMonth: 5, durationMonths: 0 }] }),
    baseRoute({ majorExpenses: [{ month: 37, amount: 100 }] }),
    baseRoute({ majorExpenses: [{ month: 3, amount: 0 }] }),
    { ...baseRoute(), routeName: '' },
  ];
  for (const b of bad) {
    assert.equal(OD.validateRouteInput(b).valid, false);
    assert.throws(() => OD.simulateRoute(b), (e) => e.name === 'RouteInputError');
  }
});

test('失业超出 36 月截断并给出警告；重叠事件合并为连续区间', () => {
  const v = OD.validateRouteInput(baseRoute({
    unemploymentEvents: [{ startMonth: 34, durationMonths: 10 }],
  }));
  assert.equal(v.valid, true);
  assert.ok(v.warnings.some((w) => w.includes('截断')));

  const r = OD.simulateRoute(baseRoute({
    unemploymentEvents: [
      { startMonth: 5, durationMonths: 4 },
      { startMonth: 7, durationMonths: 3 },
    ],
  }));
  assert.equal(r.months[4].effectiveIncome, 0);
  assert.equal(r.months[8].effectiveIncome, 0);
  assert.equal(r.months[9].effectiveIncome, 5000);
  const u = r.riskEvents.filter((e) => e.type === 'unemployment');
  assert.equal(u.length, 1);
  assert.match(u[0].message, /5 个月/);
});

test('任意合法输入下输出不含 NaN/Infinity', () => {
  const stress = [
    baseRoute({ incomeGrowthRate: -0.9, monthlyIncome: 1, monthlyExpense: 9999999 }),
    baseRoute({ incomeGrowthRate: 1.0, initialSavings: 1e9 }),
    baseRoute({ unemploymentEvents: Array.from({ length: 10 }, (_, i) => ({ startMonth: 2 + i * 3, durationMonths: 2 })) }),
    baseRoute({ majorExpenses: Array.from({ length: 36 }, (_, i) => ({ month: i + 1, amount: 500 })) }),
  ];
  for (const s of stress) assertNoBadNumbers(OD.simulateRoute(s));
  const [exA, exB] = OD.EXAMPLE_ROUTES;
  assertNoBadNumbers(OD.compareRoutes(exA, exB));
});

test('参数修改后可重新计算且结果不同', () => {
  const r1 = OD.simulateRoute(baseRoute({ monthlyIncome: 5000 }));
  const r2 = OD.simulateRoute(baseRoute({ monthlyIncome: 6000 }));
  assert.equal(r2.totals.finalSavings - r1.totals.finalSavings, 36000);
});

test('compareRoutes 差值 = A − B，方向约定一致', () => {
  const a = baseRoute({ routeId: 'a', routeName: 'A线', monthlyIncome: 8000, monthlyExpense: 5000 });
  const b = baseRoute({ routeId: 'b', routeName: 'B线', monthlyIncome: 6000, monthlyExpense: 4000 });
  const c = OD.compareRoutes(a, b);
  const ra = c.resultA, rb = c.resultB;
  assert.equal(c.differences.finalSavings, Math.round((ra.totals.finalSavings - rb.totals.finalSavings) * 100) / 100);
  assert.equal(c.differences.totalIncome, Math.round((ra.totals.totalIncome - rb.totals.totalIncome) * 100) / 100);
  assert.equal(c.differences.totalExpense, Math.round((ra.totals.totalExpense - rb.totals.totalExpense) * 100) / 100);
  assert.ok(c.prosCons.routeA.length > 0);
  assert.ok(c.prosCons.routeB.length > 0);
  assert.equal(c.riskComparison.routeA.unemploymentMonths, 0);
});

test('compareRoutes 识别资金不足与失业风险差异', () => {
  const risky = baseRoute({
    routeId: 'a', routeName: '高风险',
    initialSavings: 1000, monthlyIncome: 3000, monthlyExpense: 4000,
    unemploymentEvents: [{ startMonth: 10, durationMonths: 2 }],
  });
  const safe = baseRoute({ routeId: 'b', routeName: '低风险', monthlyIncome: 5000, monthlyExpense: 3000 });
  const c = OD.compareRoutes(risky, safe);
  assert.ok(c.riskComparison.routeA.negativeBalanceMonths > 0);
  assert.equal(c.riskComparison.routeB.negativeBalanceMonths, 0);
  assert.equal(c.riskComparison.routeA.firstDeficitMonth, c.resultA.riskEvents.find((e) => e.type === 'negative_balance').month);
  assert.ok(c.prosCons.routeB.some((t) => t.includes('现金不足')));
});

test('compareRoutes 支出方向文案正确：省钱方为「少」，超支方为「多」', () => {
  const expensive = baseRoute({ routeId: 'a', routeName: '高消费', monthlyExpense: 5000 });
  const thrifty = baseRoute({ routeId: 'b', routeName: '低消费', monthlyExpense: 2000 });
  const c = OD.compareRoutes(expensive, thrifty);
  assert.ok(c.prosCons.routeB.some((t) => /三年总支出少 ¥108,000\.00/.test(t)), JSON.stringify(c.prosCons));
  assert.ok(c.prosCons.routeA.some((t) => /三年总支出多 ¥108,000\.00/.test(t)));
  assert.ok(!c.prosCons.routeA.some((t) => /总支出少/.test(t)));
});

test('示例数据标注虚构且 API 完整', () => {
  assert.equal(OD.EXAMPLE_ROUTES.length, 2);
  assert.ok(OD.EXAMPLE_ROUTES[0].majorExpenses.every((e) => (e.label ?? '').includes('虚构')));
  for (const fn of ['simulateRoute', 'compareRoutes', 'validateRouteInput', 'effectiveIncomeAt', 'formatCNY']) {
    assert.equal(typeof OD[fn], 'function');
  }
  assert.equal(OD.formatCNY(-1234.5), '-¥1,234.50');
});
