import { test } from 'node:test';
import assert from 'node:assert/strict';
import '../dist/decision-engine.js';

const OD = globalThis.OneDecision;

// 独立 oracle：按 README 文档公式手写，不复用引擎内部实现
const r2 = (x) => Math.round((x + Number.EPSILON) * 100) / 100;
const r1 = (x) => Math.round((x + Number.EPSILON) * 10) / 10;

function oracleMonths(route) {
  const un = new Set();
  for (const e of route.unemploymentEvents) {
    for (let m = e.startMonth; m <= Math.min(e.startMonth + e.durationMonths - 1, 36); m++) un.add(m);
  }
  const extra = {};
  for (const e of route.majorExpenses) extra[e.month] = (extra[e.month] || 0) + e.amount;
  let bal = route.initialSavings;
  let baseIncome = route.monthlyIncome;
  let livingExpense = route.monthlyExpense;
  let employedMonthsInYear = 0;
  const months = [];
  for (let m = 1; m <= 36; m++) {
    if ((m - 1) % 12 === 0) employedMonthsInYear = 0;
    if ((m === 13 || m === 25) && !un.has(m)) baseIncome *= 1 + route.incomeGrowthRate;
    if (m === 13 || m === 25) livingExpense *= 1 + (route.expenseInflationRate ?? 0);
    const inc = un.has(m) ? 0 : r2(baseIncome);
    const liv = r2(livingExpense);
    const ex = r2(extra[m] || 0);
    if (!un.has(m)) employedMonthsInYear += 1;
    const bonusIncome = m % 12 === 0 && !un.has(m) && (route.annualBonusMonths ?? 0) > 0
      ? r2(baseIncome * route.annualBonusMonths * employedMonthsInYear / 12) : 0;
    const open = r2(bal);
    const interestDelta = open > 0 ? r2(open * ((route.savingsYieldRate ?? 0) / 12))
      : open < 0 ? r2(open * ((route.debtInterestRate ?? 0) / 12)) : 0;
    bal = open + inc + bonusIncome - liv - ex + interestDelta;
    months.push({ month: m, openingSavings: open, effectiveIncome: inc, bonusIncome, interestDelta, livingExpense: liv, extraExpense: ex, closingSavings: r2(bal) });
  }
  return months;
}

function oracleSummary(route) {
  const months = oracleMonths(route);
  const sum = (f) => r2(months.reduce((s, m) => s + f(m), 0));
  const totalIncome = sum((m) => m.effectiveIncome + m.bonusIncome + Math.max(0, m.interestDelta));
  const totalExpense = sum((m) => m.livingExpense + m.extraExpense + Math.max(0, -m.interestDelta));
  const totalBonus = sum((m) => m.bonusIncome);
  const totalInterestEarned = sum((m) => Math.max(0, m.interestDelta));
  const totalDebtInterest = sum((m) => Math.max(0, -m.interestDelta));
  let min = Infinity, minMonth = 1;
  for (const m of months) if (m.closingSavings < min) { min = m.closingSavings; minMonth = m.month; }
  const final = months[35].closingSavings;
  const buffer = route.monthlyExpense > 0 ? (final > 0 ? r1(final / route.monthlyExpense) : 0) : null;
  const snapshots = [12, 24, 36].map((at) => {
    const slice = months.slice(0, at);
    const sav = months[at - 1].closingSavings;
    return {
      atMonth: at,
      savings: sav,
      cumulativeIncome: r2(slice.reduce((s, m) => s + m.effectiveIncome + m.bonusIncome + Math.max(0, m.interestDelta), 0)),
      cumulativeExpense: r2(slice.reduce((s, m) => s + m.livingExpense + m.extraExpense + Math.max(0, -m.interestDelta), 0)),
      safetyBufferMonths: route.monthlyExpense > 0 ? (sav > 0 ? r1(sav / route.monthlyExpense) : 0) : null,
    };
  });
  return { months, totalIncome, totalExpense, totalBonus, totalInterestEarned, totalDebtInterest, final, min: r2(min), minMonth, buffer, snapshots };
}

function route(overrides = {}) {
  return {
    routeId: 'r', routeName: '路线', city: '城市', occupation: '职业',
    initialSavings: 50000, monthlyIncome: 12000, monthlyExpense: 8000,
    incomeGrowthRate: 0, unemploymentEvents: [], majorExpenses: [],
    ...overrides,
  };
}

function assertFullMatch(result, input, label) {
  const o = oracleSummary(input);
  assert.equal(result.months.length, 36, label);
  for (let i = 0; i < 36; i++) {
    const got = result.months[i], want = o.months[i];
    for (const k of ['month', 'openingSavings', 'effectiveIncome', 'bonusIncome', 'interestDelta', 'livingExpense', 'extraExpense', 'closingSavings']) {
      assert.equal(got[k], want[k], `${label} 第${i + 1}月 ${k}: got ${got[k]} want ${want[k]}`);
    }
  }
  assert.deepEqual(result.yearlySnapshots, o.snapshots, `${label} 快照`);
  assert.equal(result.totals.totalIncome, o.totalIncome, `${label} 累计收入`);
  assert.equal(result.totals.totalExpense, o.totalExpense, `${label} 累计支出`);
  assert.equal(result.totals.totalBonus, o.totalBonus, `${label} 累计年终奖`);
  assert.equal(result.totals.totalInterestEarned, o.totalInterestEarned, `${label} 累计理财收益`);
  assert.equal(result.totals.totalDebtInterest, o.totalDebtInterest, `${label} 累计透支利息`);
  assert.equal(result.totals.finalSavings, o.final, `${label} 最终存款`);
  assert.equal(result.totals.minBalance.amount, o.min, `${label} 最低余额`);
  assert.equal(result.totals.minBalance.atMonth, o.minMonth, `${label} 最低余额月份`);
  assert.equal(result.safetyBufferMonths, o.buffer, `${label} 安全缓冲`);
}

test('场景1：初始存款相同、收入支出不同 —— 36 个月逐月+快照+缓冲+对比全核对', () => {
  const a = route({ routeId: 'a', routeName: 'A', monthlyIncome: 15000, monthlyExpense: 9000, incomeGrowthRate: 0.05 });
  const b = route({ routeId: 'b', routeName: 'B', monthlyIncome: 9000, monthlyExpense: 6000, incomeGrowthRate: 0.02 });
  const ra = OD.simulateRoute(a), rb = OD.simulateRoute(b);
  assertFullMatch(ra, a, 'S1-A');
  assertFullMatch(rb, b, 'S1-B');
  const oa = oracleSummary(a), ob = oracleSummary(b);
  const cmp = OD.compareRoutes(a, b);
  assert.equal(cmp.differences.finalSavings, r2(oa.final - ob.final));
  assert.equal(cmp.differences.totalIncome, r2(oa.totalIncome - ob.totalIncome));
  assert.equal(cmp.differences.totalExpense, r2(oa.totalExpense - ob.totalExpense));
  assert.equal(cmp.differences.minBalance, r2(oa.min - ob.min));
  assert.equal(cmp.differences.safetyBufferMonths, r1(oa.buffer - ob.buffer));
  assert.equal(cmp.resultA.totals.finalSavings, ra.totals.finalSavings);
  assert.equal(cmp.resultB.totals.finalSavings, rb.totals.finalSavings);
});

test('场景2：第 6 个月起失业 —— 失业月归零、恢复月含调薪、逐月核对', () => {
  const a = route({ routeId: 'a', routeName: 'A', initialSavings: 30000, monthlyIncome: 12000, monthlyExpense: 8000, incomeGrowthRate: 0.1, unemploymentEvents: [{ startMonth: 6, durationMonths: 3 }] });
  const r = OD.simulateRoute(a);
  assertFullMatch(r, a, 'S2');
  assert.equal(r.months[4].effectiveIncome, 12000);
  assert.equal(r.months[5].effectiveIncome, 0);
  assert.equal(r.months[6].effectiveIncome, 0);
  assert.equal(r.months[7].effectiveIncome, 0);
  assert.equal(r.months[8].effectiveIncome, 12000);
  assert.equal(r.months[12].effectiveIncome, 13200);
  const ue = r.riskEvents.filter((e) => e.type === 'unemployment');
  assert.equal(ue.length, 1);
  assert.equal(ue[0].month, 6);
  assert.match(ue[0].message, /3 个月/);
});

test('场景3：第 12 月末调薪 —— 第 12 月旧薪、第 13 月新薪、第 25 月二次调薪', () => {
  const a = route({ routeId: 'a', routeName: 'A', initialSavings: 20000, monthlyIncome: 10000, monthlyExpense: 7000, incomeGrowthRate: 0.1 });
  const r = OD.simulateRoute(a);
  assertFullMatch(r, a, 'S3');
  assert.equal(r.months[11].effectiveIncome, 10000);
  assert.equal(r.months[12].effectiveIncome, 11000);
  assert.equal(r.months[23].effectiveIncome, 11000);
  assert.equal(r.months[24].effectiveIncome, 12100);
  assert.equal(r.yearlySnapshots[0].cumulativeIncome, 120000);
  assert.equal(r.yearlySnapshots[1].cumulativeIncome, 252000);
  assert.equal(r.yearlySnapshots[2].cumulativeIncome, 397200);
});

test('场景4：第 18 月大额支出 —— 当月额外支出与累计口径核对', () => {
  const a = route({ routeId: 'a', routeName: 'A', initialSavings: 40000, monthlyIncome: 15000, monthlyExpense: 8000, majorExpenses: [{ month: 18, amount: 200000, label: '购房' }] });
  const r = OD.simulateRoute(a);
  assertFullMatch(r, a, 'S4');
  assert.equal(r.months[17].extraExpense, 200000);
  assert.deepEqual(r.months[17].majorExpenseLabels, ['购房']);
  assert.equal(r.months[16].closingSavings, 159000);
  assert.equal(r.months[17].closingSavings, -34000);
  assert.equal(r.totals.totalExtraExpense, 200000);
  assert.equal(r.yearlySnapshots[1].cumulativeExpense, 8000 * 24 + 200000);
  assert.ok(r.riskEvents.some((e) => e.type === 'negative_balance' && e.month === 18));
});

test('场景5：负现金余额 —— 逐月缺口、风险事件、最低余额、缓冲记 0', () => {
  const a = route({ routeId: 'a', routeName: 'A', initialSavings: 5000, monthlyIncome: 4000, monthlyExpense: 6000 });
  const r = OD.simulateRoute(a);
  assertFullMatch(r, a, 'S5');
  assert.equal(r.months[2].closingSavings, -1000);
  const neg = r.riskEvents.filter((e) => e.type === 'negative_balance');
  assert.equal(neg.length, 34);
  assert.equal(neg[0].month, 3);
  assert.equal(neg[0].amount, -1000);
  assert.equal(r.totals.minBalance.amount, 5000 - 36 * 2000);
  assert.equal(r.safetyBufferMonths, 0);
  assert.equal(r.yearlySnapshots[0].safetyBufferMonths, 0);
});

test('场景6：两条路线完全相同 —— 所有差值为 0、判定持平、机会成本为空优势', () => {
  const a = route({ routeId: 'a', routeName: 'A', incomeGrowthRate: 0.04, unemploymentEvents: [{ startMonth: 9, durationMonths: 2 }], majorExpenses: [{ month: 20, amount: 30000 }] });
  const b = { ...a, routeId: 'b', routeName: 'B', unemploymentEvents: a.unemploymentEvents.map((e) => ({ ...e })), majorExpenses: a.majorExpenses.map((e) => ({ ...e })) };
  const cmp = OD.compareRoutes(a, b);
  assertFullMatch(cmp.resultA, a, 'S6-A');
  assertFullMatch(cmp.resultB, b, 'S6-B');
  for (const k of ['finalSavings', 'totalIncome', 'totalExpense', 'minBalance']) {
    assert.equal(cmp.differences[k], 0, `diff.${k}`);
  }
  assert.equal(cmp.differences.safetyBufferMonths, 0);
  assert.deepEqual(cmp.prosCons, { routeA: [], routeB: [] });
  assert.deepEqual(cmp.riskComparison.routeA, cmp.riskComparison.routeB);
});

test('场景7：0 / 负数 / 空值 / 异常数值 —— 校验与抛错行为', () => {
  const zeroOk = route({ monthlyIncome: 0, monthlyExpense: 0 });
  const vz = OD.validateRouteInput(zeroOk);
  assert.equal(vz.valid, true);
  const rz = OD.simulateRoute(zeroOk);
  assert.equal(rz.totals.finalSavings, 50000);
  assert.equal(rz.safetyBufferMonths, null);
  assert.ok(vz.warnings.some((w) => w.includes('null')));

  const badValues = [
    ['monthlyIncome', -1], ['monthlyExpense', -1], ['initialSavings', -1],
    ['monthlyIncome', NaN], ['monthlyIncome', Infinity], ['monthlyExpense', -Infinity],
    ['initialSavings', 'abc'], ['monthlyIncome', ''], ['incomeGrowthRate', NaN],
    ['incomeGrowthRate', 1.01], ['incomeGrowthRate', -0.91],
    ['initialSavings', 1e12],
  ];
  for (const [key, val] of badValues) {
    const input = route({ [key]: val });
    assert.equal(OD.validateRouteInput(input).valid, false, `${key}=${String(val)} 应被拒绝`);
    assert.throws(() => OD.simulateRoute(input), (e) => e.name === 'RouteInputError', `${key}=${String(val)} 应抛错`);
  }
  const rateEdgeLo = OD.validateRouteInput(route({ incomeGrowthRate: -0.9 }));
  const rateEdgeHi = OD.validateRouteInput(route({ incomeGrowthRate: 1.0 }));
  assert.equal(rateEdgeLo.valid, true);
  assert.equal(rateEdgeHi.valid, true);

  const badEvents = [
    { unemploymentEvents: [{ startMonth: 0, durationMonths: 2 }] },
    { unemploymentEvents: [{ startMonth: 37, durationMonths: 2 }] },
    { unemploymentEvents: [{ startMonth: 5, durationMonths: 0 }] },
    { unemploymentEvents: [{ startMonth: 5.5, durationMonths: 2 }] },
    { unemploymentEvents: [{ startMonth: 5, durationMonths: NaN }] },
    { majorExpenses: [{ month: 0, amount: 100 }] },
    { majorExpenses: [{ month: 18, amount: -5 }] },
    { majorExpenses: [{ month: 18, amount: Infinity }] },
    { majorExpenses: [{ month: 18, amount: '' }] },
    { unemploymentEvents: 'not-array' },
    { majorExpenses: null },
  ];
  for (const ov of badEvents) {
    assert.equal(OD.validateRouteInput(route(ov)).valid, false, JSON.stringify(ov));
  }
  assert.throws(() => OD.compareRoutes(route(), route({ monthlyIncome: -1 })), (e) => e.name === 'RouteInputError');
});

test('纯函数性：simulateRoute / compareRoutes 不修改输入对象', () => {
  const a = route({ unemploymentEvents: [{ startMonth: 6, durationMonths: 3 }], majorExpenses: [{ month: 18, amount: 50000 }] });
  const b = route({ routeId: 'b', monthlyIncome: 9000 });
  const snapA = JSON.stringify(a), snapB = JSON.stringify(b);
  OD.simulateRoute(a);
  OD.compareRoutes(a, b);
  assert.equal(JSON.stringify(a), snapA);
  assert.equal(JSON.stringify(b), snapB);
});

test('重算一致性：同参数多次调用结果完全相同（无内部状态）', () => {
  const a = route({ incomeGrowthRate: 0.07, unemploymentEvents: [{ startMonth: 13, durationMonths: 2 }] });
  const r1 = OD.simulateRoute(a);
  const r2x = OD.simulateRoute(a);
  assert.deepEqual(r1, r2x);
});
