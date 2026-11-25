/**
 * 本地决策推理层 + 纯内存航海状态测试（第 1 批新增）。
 * 依赖 dist/analysis.js 与 dist/voyage-store.js（npm run build:analysis）。
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import '../dist/decision-engine.js';
import '../dist/analysis.js';
import '../dist/voyage-store.js';

const OD = globalThis.OneDecision;
const AN = globalThis.OneDecisionAnalysis;
const { VoyageStore } = globalThis.OneDecisionStore;

const route = (o = {}) => ({
  routeId: 'r',
  routeName: '测试航线',
  city: '测试市',
  occupation: '测试职业',
  initialSavings: 50_000,
  monthlyIncome: 10_000,
  monthlyExpense: 6_000,
  incomeGrowthRate: 0.05,
  unemploymentEvents: [],
  majorExpenses: [],
  lifeEvents: [],
  ...o,
});

const clone = (x) => JSON.parse(JSON.stringify(x));

test('金额：全局展示四舍五入至整元并保留负号与千分位', () => {
  assert.equal(AN.formatIntCNY(279_438.4), '¥279,438');
  assert.equal(AN.formatIntCNY(279_438.6), '¥279,439');
  assert.equal(AN.formatIntCNY(-25_000), '-¥25,000');
});

test('薪资冲刺：以真实第 6 月月薪为基数，追加在既有加薪之后', () => {
  const base = clone(OD.EXAMPLE_ROUTES[0]);
  const before = clone(base);
  const baseResult = OD.simulateRoute(base);
  assert.equal(baseResult.months[5].effectiveIncome, 26_000);
  assert.equal(AN.salarySprintIncome(base), 29_900);

  const sprint = clone(base);
  sprint.lifeEvents.push({
    eventId: 'rhythm-sprint', eventType: 'pay_raise', month: 6,
    title: '第 6 月薪资冲刺 +15%',
    financialImpact: { kind: 'income_change', newMonthlyIncome: AN.salarySprintIncome(sprint) },
  });
  const result = OD.simulateRoute(sprint);
  assert.equal(result.months[5].effectiveIncome, 29_900);
  assert.ok(result.months[11].closingSavings > 228_000, `一年末 ${result.months[11].closingSavings}`);
  assert.ok(result.totals.finalSavings > 593_700, `三年末 ${result.totals.finalSavings}`);
  const month6Events = result.eventTimeline.filter((e) => e.month === 6);
  assert.equal(month6Events.at(-1).eventId, 'rhythm-sprint');
  assert.deepEqual(base, before);
});

test('薪资冲刺：第 6 月零收入时回退至初始月薪与 ¥8,000 的较大值', () => {
  const lowIncome = route({
    monthlyIncome: 3_000,
    unemploymentEvents: [{ startMonth: 1, durationMonths: 6 }],
  });
  assert.equal(OD.simulateRoute(lowIncome).months[5].effectiveIncome, 0);
  assert.equal(AN.salarySprintIncome(lowIncome), 9_200);
  assert.equal(AN.salarySprintIncome(route({
    monthlyIncome: 12_000,
    unemploymentEvents: [{ startMonth: 1, durationMonths: 6 }],
  })), 13_800);
});

test('技能深造：以真实第 13 月收入 +15% 并规整至百元', () => {
  const base = route({ monthlyIncome: 10_000, incomeGrowthRate: 0.05 });
  assert.equal(OD.simulateRoute(base).months[12].effectiveIncome, 10_500);
  assert.equal(AN.upskillNextYearIncome(base), 12_100);
});

test('技能深造：第 13 月零收入时回退至初始月薪与 ¥8,000 的较大值', () => {
  assert.equal(AN.upskillNextYearIncome(route({
    monthlyIncome: 3_000,
    unemploymentEvents: [{ startMonth: 1, durationMonths: 13 }],
  })), 9_200);
  assert.equal(AN.upskillNextYearIncome(route({
    monthlyIncome: 12_000,
    unemploymentEvents: [{ startMonth: 1, durationMonths: 13 }],
  })), 13_800);
});

/* ============ A · adaptRouteInput ============ */

test('adapt：解析 ¥/千分位/元/% 字符串', () => {
  const base = route();
  const res = AN.adaptRouteInput(base, { monthlyIncome: '¥12,000元', incomeGrowthRate: '8%', initialSavings: ' 60000 ' });
  assert.equal(res.input.monthlyIncome, 12_000);
  assert.equal(res.input.incomeGrowthRate, 0.08);
  assert.equal(res.input.initialSavings, 60_000);
  assert.deepEqual(res.errors, []);
});

test('adapt：四个金融字段支持数字与显式百分比字符串', () => {
  const res = AN.adaptRouteInput(route(), {
    savingsYieldRate: '2.2%', debtInterestRate: '8%', expenseInflationRate: '-2%', annualBonusMonths: '1.5',
  });
  assert.deepEqual(res.errors, []);
  assert.ok(Math.abs(res.input.savingsYieldRate - 0.022) < 1e-12);
  assert.ok(Math.abs(res.input.debtInterestRate - 0.08) < 1e-12);
  assert.ok(Math.abs(res.input.expenseInflationRate + 0.02) < 1e-12);
  assert.equal(res.input.annualBonusMonths, 1.5);
  const numeric = AN.adaptRouteInput(route(), {
    savingsYieldRate: 0.022, debtInterestRate: 0.08, expenseInflationRate: -0.02, annualBonusMonths: 1.5,
  });
  assert.deepEqual(numeric.errors, []);
  assert.equal(numeric.input.savingsYieldRate, 0.022);
  assert.equal(numeric.input.debtInterestRate, 0.08);
  assert.equal(numeric.input.expenseInflationRate, -0.02);
  assert.equal(numeric.input.annualBonusMonths, 1.5);
});

test('adapt：四个金融字段保持缺省，越界返回中文错误', () => {
  const base = route();
  for (const key of ['savingsYieldRate', 'debtInterestRate', 'expenseInflationRate', 'annualBonusMonths']) {
    assert.equal(AN.adaptRouteInput(base, {})?.input[key], undefined);
  }
  for (const [key, label, value] of [
    ['savingsYieldRate', '理财年化', 0.251], ['debtInterestRate', '透支利率', -0.01], ['expenseInflationRate', '支出通胀', 0.301], ['annualBonusMonths', '年终奖月数', 13],
  ]) {
    const res = AN.adaptRouteInput(base, { [key]: value });
    assert.equal(res.input, null);
    assert.ok(res.errors.some((error) => error.includes(`「${label}」`)));
  }
});

test('adapt：非法输入返回中文错误且不产出 input', () => {
  const base = route();
  const bad = AN.adaptRouteInput(base, { monthlyIncome: 'abc' });
  assert.equal(bad.input, null);
  assert.ok(bad.errors.some((e) => e.includes('「税后月薪」')));
  const neg = AN.adaptRouteInput(base, { initialSavings: -5 });
  assert.equal(neg.input, null);
  assert.ok(neg.errors.some((e) => e.includes('「初始存款」')));
  const empty = AN.adaptRouteInput(base, { routeName: '   ' });
  assert.equal(empty.input, null);
  const blank = AN.adaptRouteInput(base, { monthlyExpense: '' });
  assert.equal(blank.input, null);
});

test('adapt：保留 base 的人生事件且不改动 base', () => {
  const base = route({ lifeEvents: [{ eventId: 'e1', eventType: 'pay_raise', month: 6, title: '加薪', financialImpact: { kind: 'income_change', newMonthlyIncome: 12_000 } }] });
  const before = clone(base);
  const res = AN.adaptRouteInput(base, { monthlyIncome: 11_000 });
  assert.equal(res.input.lifeEvents.length, 1);
  assert.deepEqual(base, before);
});

/* ============ B · applyShocks / rollBlackSwan ============ */

test('shocks：freeze 只作用于目标侧，base 零改动', () => {
  const a = route({ routeId: 'a' });
  const b = route({ routeId: 'b', incomeGrowthRate: 0.08 });
  const before = clone([a, b]);
  const [ea, eb] = AN.applyShocks([a, b], [{ id: 'freeze', target: 'A' }]);
  assert.equal(ea.incomeGrowthRate, 0);
  assert.equal(eb.incomeGrowthRate, 0.08);
  assert.deepEqual([a, b], before);
});

test('shocks：both 作用两侧；cost25 为 ×1.25', () => {
  const [ea, eb] = AN.applyShocks([route(), route({ monthlyExpense: 8_000 })], [{ id: 'cost25', target: 'both' }]);
  assert.equal(ea.monthlyExpense, 7_500);
  assert.equal(eb.monthlyExpense, 10_000);
});

test('shocks：raise25 按当前基数算绝对月薪，事件落在第 15 月', () => {
  const [ea] = AN.applyShocks([route({ monthlyIncome: 10_000, incomeGrowthRate: 0.2 }), route()], [{ id: 'raise25', target: 'A' }]);
  const ev = ea.lifeEvents.find((e) => e.eventId === 'shock-raise25');
  assert.equal(ev.month, 15);
  assert.equal(ev.financialImpact.newMonthlyIncome, 12_500);
});

test('shocks：事件类冲击默认落在 15–18 月', () => {
  const [ea] = AN.applyShocks([route(), route()], [{ id: 'hit30k', target: 'A' }, { id: 'gap3', target: 'A' }]);
  for (const id of ['shock-hit30k', 'shock-gap3']) {
    const ev = ea.lifeEvents.find((e) => e.eventId === id);
    assert.ok(ev.month >= 15 && ev.month <= 18, `${id} 月份 ${ev.month}`);
  }
});

test('shocks：重复叠加不产生重复事件', () => {
  const once = AN.applyShocks([route(), route()], [{ id: 'hit30k', target: 'A' }])[0];
  const twice = AN.applyShocks([once, route()], [{ id: 'hit30k', target: 'A' }])[0];
  assert.equal(twice.lifeEvents.filter((e) => e.eventId === 'shock-hit30k').length, 1);
});

test('黑天鹅：注入 rand 确定性命中首/末项，金额按基数计算', () => {
  const base = route({ monthlyIncome: 20_000, monthlyExpense: 8_000 });
  const first = AN.rollBlackSwan(base, () => 0);
  assert.equal(first.event.eventId, 'swan-active');
  assert.equal(first.event.eventType, 'unemployment');
  assert.equal(first.event.month, 15);
  const last = AN.rollBlackSwan(base, () => 0.9999);
  assert.equal(last.event.eventType, 'relocation');
  assert.equal(last.event.month, 18);
  const medical = AN.rollBlackSwan(base, () => 1 / 8);
  assert.equal(medical.event.financialImpact.amount, 30_000);
});

test('黑天鹅：store 掷出后可撤销，账本完全还原', () => {
  const store = new VoyageStore([route({ routeId: 'a' }), route({ routeId: 'b' })]);
  const before = store.snapshot.results[0].totals.finalSavings;
  store.rollSwan('A', 'test', () => 0);
  assert.ok(store.snapshot.swan);
  assert.ok(store.snapshot.results[0].eventTimeline.some((e) => e.eventId === 'swan-active'));
  assert.equal(store.snapshot.results[1].eventTimeline.some((e) => e.eventId === 'swan-active'), false);
  store.undoSwan('test');
  assert.equal(store.snapshot.swan, null);
  assert.equal(store.snapshot.results[0].eventTimeline.some((e) => e.eventId === 'swan-active'), false);
  assert.equal(store.snapshot.results[0].totals.finalSavings, before);
});

test('store：isDirty 跟随路线、冲击与黑天鹅，换预设更新重置基线', () => {
  const a = route({ routeId: 'a' });
  const b = route({ routeId: 'b' });
  const store = new VoyageStore([a, b]);
  assert.equal(store.isDirty, false);
  store.setBase(0, { ...a, monthlyIncome: 11_000 }, 'test');
  assert.equal(store.isDirty, true);
  store.reset('test');
  assert.equal(store.isDirty, false);
  store.toggleShock('freeze', 'A', 'test');
  assert.equal(store.isDirty, true);
  store.toggleShock('freeze', 'A', 'test');
  assert.equal(store.isDirty, false);
  store.rollSwan('B', 'test', () => 0);
  assert.equal(store.isDirty, true);
  store.clearShocks('test');
  assert.equal(store.isDirty, false);
  const nextA = route({ routeId: 'next-a', monthlyIncome: 20_000 });
  const nextB = route({ routeId: 'next-b', monthlyIncome: 5_000 });
  store.applyPreset([nextA, nextB], 'preset');
  assert.equal(store.isDirty, false);
  store.setBase(0, { ...nextA, monthlyIncome: 21_000 }, 'test');
  store.reset('test');
  assert.equal(store.snapshot.base[0].monthlyIncome, 20_000);
  assert.equal(store.isDirty, false);
});

test('store：toggleShock 可开关，reset 还原初始并清空冲击', () => {
  const store = new VoyageStore([route({ routeId: 'a' }), route({ routeId: 'b' })]);
  store.toggleShock('freeze', 'A', 'test');
  assert.equal(store.snapshot.effective[0].incomeGrowthRate, 0);
  assert.ok(store.isShockActive('freeze', 'A'));
  store.toggleShock('freeze', 'A', 'test');
  assert.equal(store.isShockActive('freeze', 'A'), false);
  store.toggleShock('cost25', 'both', 'test');
  store.rollSwan('B', 'test', () => 0);
  store.reset('test');
  assert.deepEqual(store.snapshot.shocks, []);
  assert.equal(store.snapshot.swan, null);
  assert.equal(store.snapshot.effective[0].incomeGrowthRate, 0.05);
});

/* ============ C · findCatchUp ============ */

test('临界点：差额 < ¥500 判旗鼓相当', () => {
  const r = AN.findCatchUp(route(), route());
  assert.equal(r.status, 'even');
  assert.ok(r.income.message.includes('旗鼓相当'));
  assert.equal(r.income.required, null);
});

test('临界点：正常追赶——月薪/支出临界点真实可追平', () => {
  const loser = route({ monthlyIncome: 8_000 });
  const winner = route({ monthlyIncome: 12_000 });
  const target = OD.simulateRoute(winner).totals.finalSavings;
  const r = AN.findCatchUp(loser, winner);
  assert.equal(r.status, 'ok');
  assert.equal(r.income.status, 'ok');
  assert.equal(r.income.required % 100, 0);
  assert.equal(r.expense.required % 100, 0);
  assert.ok(r.income.required > 8_000);
  assert.ok(OD.simulateRoute({ ...loser, monthlyIncome: r.income.required }).totals.finalSavings >= target);
  assert.equal(r.expense.status, 'ok');
  assert.ok(r.expense.required < 6_000);
  assert.ok(OD.simulateRoute({ ...loser, monthlyExpense: r.expense.required }).totals.finalSavings >= target);
});

test('临界点：后期事件锁定月薪 → 等比联动后仍可追平（不轻易判不可达）', () => {
  const loser = route({
    monthlyIncome: 8_000,
    lifeEvents: [{ eventId: 'lock', eventType: 'civil_success', month: 14, title: '考公成功入职', financialImpact: { kind: 'income_change', newMonthlyIncome: 3_000 } }],
  });
  const winner = route({ monthlyIncome: 50_000, initialSavings: 500_000 });
  const target = OD.simulateRoute(winner).totals.finalSavings;
  const r = AN.findCatchUp(loser, winner);
  assert.equal(r.income.status, 'ok');
  assert.equal(r.income.required % 100, 0);
  assert.equal(r.expense.required % 100, 0);
  assert.ok(r.income.required > 8_000);
  assert.ok(r.income.message.includes('考公成功入职'));
  assert.ok(r.income.message.includes('联动'));
  const linked = AN.linkedIncomeRoute(loser, r.income.required);
  assert.ok(OD.simulateRoute(linked).totals.finalSavings >= target);
  const ev = linked.lifeEvents.find((e) => e.eventId === 'lock');
  assert.ok(ev.financialImpact.newMonthlyIncome > 3_000);
  assert.equal(loser.lifeEvents[0].financialImpact.newMonthlyIncome, 3_000);
});

test('风向摘要：信号旗与黑天鹅使用统一目标和中文标签', () => {
  assert.equal(AN.activeShockSummary([{ id: 'freeze', target: 'A' }], null), '薪资停涨 · A');
  assert.equal(AN.activeShockSummary([{ id: 'cost25', target: 'both' }], { target: 'B', outcome: {} }), '支出 +25% · A+B、黑天鹅 · B');
});

test('临界点：联动事件月薪统一规整至百元', () => {
  const base = route({
    monthlyIncome: 10_000,
    lifeEvents: [{
      eventId: 'lock', eventType: 'civil_success', month: 14, title: '入职',
      financialImpact: { kind: 'income_change', newMonthlyIncome: 21_111 },
    }],
  });
  const linked = AN.linkedIncomeRoute(base, 15_000);
  assert.equal(linked.lifeEvents[0].financialImpact.newMonthlyIncome, 31_700);
});

test('临界点：联动保持事件相对比例（×k）', () => {
  const base = route({
    monthlyIncome: 10_000,
    lifeEvents: [
      { eventId: 'j', eventType: 'job_change', month: 16, title: '跳槽', financialImpact: { kind: 'job_change', newMonthlyIncome: 20_000, gapMonths: 2 } },
      { eventId: 'p', eventType: 'civil_prep', month: 6, title: '备考', financialImpact: { kind: 'exam_prep', monthlyIncome: 4_000, prepCostPerMonth: 1_000 } },
    ],
  });
  const linked = AN.linkedIncomeRoute(base, 15_000);
  assert.equal(linked.lifeEvents.find((e) => e.eventId === 'j').financialImpact.newMonthlyIncome, 30_000);
  assert.equal(linked.lifeEvents.find((e) => e.eventId === 'p').financialImpact.monthlyIncome, 6_000);
  assert.equal(linked.lifeEvents.find((e) => e.eventId === 'p').financialImpact.prepCostPerMonth, 1_000);
});

test('临界点：压到生存底线仍不足 → below_floor + 保持落后方真实参数的降薪警戒线', () => {
  const loser = route({ routeName: '落后航线', monthlyIncome: 10_000, monthlyExpense: 6_000, incomeGrowthRate: 0 });
  const winner = route({ routeName: '领先航线', monthlyIncome: 10_000, monthlyExpense: 500, incomeGrowthRate: 0 });
  const loserBefore = clone(loser);
  const r = AN.findCatchUp(loser, winner);
  assert.equal(r.expense.status, 'below_floor');
  assert.ok(r.expense.required < AN.SURVIVAL_FLOOR);
  assert.ok(r.expense.message.includes('生存底线'));
  assert.ok(r.reverse);
  assert.equal(r.reverse.winnerName, winner.routeName);
  assert.ok(r.reverse.guard > 0 && r.reverse.guard < winner.monthlyIncome);
  assert.ok(r.reverse.message.includes(`若「${winner.routeName}」起始月薪降至`));
  assert.ok(r.reverse.message.includes(`将被「${loser.routeName}」反超`));
  assert.ok(!r.reverse.message.includes('生存底线'));
  assert.ok(!r.reverse.message.includes('反向底线'));
  const loserFinal = OD.simulateRoute(loser).totals.finalSavings;
  const atGuard = OD.simulateRoute(AN.linkedIncomeRoute(winner, r.reverse.guard)).totals.finalSavings;
  const belowGuard = OD.simulateRoute(AN.linkedIncomeRoute(winner, r.reverse.guard - 100)).totals.finalSavings;
  assert.equal(r.reverse.guard % 100, 0);
  assert.equal(r.income.required % 100, 0);
  assert.equal(r.expense.required % 100, 0);
  assert.ok(atGuard >= loserFinal, `guard ${r.reverse.guard} 不应被真实落后方反超`);
  assert.ok(belowGuard < loserFinal, `guard-100 应被真实落后方反超`);
  assert.deepEqual(loser, loserBefore);
});

test('临界点：支出可追平时不产生反向警戒线', () => {
  const r = AN.findCatchUp(route({ monthlyIncome: 8_000 }), route({ monthlyIncome: 12_000 }));
  assert.equal(r.expense.status, 'ok');
  assert.equal(r.reverse, null);
});

/* ============ D · verdictOf / fullDiagnosis ============ */

test('判决：旗鼓相当印章', () => {
  const cmp = OD.compareRoutes(route(), route());
  const v = AN.verdictOf(cmp);
  assert.equal(v.stamp, '旗鼓相当');
  assert.equal(v.winnerName, '并航同渡');
});

test('判决：稳健远航印章', () => {
  const a = route({ routeName: '宽裕', monthlyIncome: 15_000 });
  const b = route({ routeName: '紧张', monthlyIncome: 8_000 });
  const v = AN.verdictOf(OD.compareRoutes(a, b));
  assert.equal(v.stamp, '稳健远航');
  assert.equal(v.winnerName, '宽裕');
});

test('判决：胜方曾资金转负 → 破浪险胜', () => {
  const a = route({
    routeName: '险胜', initialSavings: 1_000, monthlyIncome: 10_000, monthlyExpense: 9_000, incomeGrowthRate: 0,
    lifeEvents: [{ eventId: 'hit', eventType: 'medical_expense', month: 6, title: '突发支出', financialImpact: { kind: 'one_time_expense', amount: 30_000 } }],
  });
  const b = route({ routeName: '躺平', initialSavings: 0, monthlyIncome: 2_000, monthlyExpense: 2_000, incomeGrowthRate: 0 });
  const v = AN.verdictOf(OD.compareRoutes(a, b));
  assert.equal(v.stamp, '破浪险胜');
  assert.ok(v.danger[0].broke);
  assert.ok(v.danger[0].message.includes('资金断裂'));
});

test('判决：胜方安全缓冲 < 3 个月 → 险中求进', () => {
  const a = route({ routeName: '薄冰', initialSavings: 0, monthlyIncome: 10_000, monthlyExpense: 9_500, incomeGrowthRate: 0 });
  const b = route({ routeName: '原地', initialSavings: 0, monthlyIncome: 3_000, monthlyExpense: 3_000, incomeGrowthRate: 0 });
  const v = AN.verdictOf(OD.compareRoutes(a, b));
  assert.equal(v.stamp, '险中求进');
});

test('判决：充裕资金最低点不用“仅余”，紧张资金仍保留警示', () => {
  const ample = route({ routeName: '宽裕', initialSavings: 100_000, monthlyIncome: 15_000, monthlyExpense: 6_000, incomeGrowthRate: 0 });
  const tight = route({ routeName: '薄冰', initialSavings: 0, monthlyIncome: 10_000, monthlyExpense: 9_500, incomeGrowthRate: 0 });
  const v = AN.verdictOf(OD.compareRoutes(ample, tight));
  assert.ok(v.danger[0].amount >= 3 * ample.monthlyExpense);
  assert.ok(v.danger[0].message.includes(`「${ample.routeName}」资金最低点在第 ${v.danger[0].month} 月，保持在`));
  assert.ok(v.danger[0].message.includes('（全程充裕）'));
  assert.ok(!v.danger[0].message.includes('仅余'));
  assert.ok(v.danger[1].amount < 3 * tight.monthlyExpense);
  assert.ok(v.danger[1].message.includes('仅余'));
});

test('判决：机会成本双侧互补，fullDiagnosis 给落后方临界点', () => {
  const a = route({ routeName: '甲', monthlyIncome: 15_000 });
  const b = route({ routeName: '乙', monthlyIncome: 8_000 });
  const cmp = OD.compareRoutes(a, b);
  const { verdict, catchUp } = AN.fullDiagnosis(cmp, [a, b]);
  assert.ok(verdict.opportunity.a.gained.length > 0);
  assert.ok(verdict.opportunity.b.gaveUp.length > 0);
  assert.ok(catchUp.gap > 0);
  assert.equal(catchUp.income.current, 8_000);
});

test('默认剧本：临界点给出两条可验证的真实反转数字', () => {
  const [a, b] = OD.EXAMPLE_ROUTES;
  const cmp = OD.compareRoutes(a, b);
  const { catchUp } = AN.fullDiagnosis(cmp, [a, b]);
  assert.ok(catchUp);
  const d = cmp.differences.finalSavings;
  const loser = d > 0 ? b : a;
  const winner = d > 0 ? a : b;
  const target = OD.simulateRoute(winner).totals.finalSavings;
  assert.equal(catchUp.income.status, 'ok');
  assert.ok(Number.isFinite(catchUp.income.required));
  assert.ok(/¥[\d,]+/.test(catchUp.income.message));
  assert.ok(OD.simulateRoute(AN.linkedIncomeRoute(loser, catchUp.income.required)).totals.finalSavings >= target);
  if (catchUp.expense.status === 'ok') {
    assert.ok(OD.simulateRoute({ ...loser, monthlyExpense: catchUp.expense.required }).totals.finalSavings >= target);
  } else {
    assert.ok(catchUp.reverse);
    assert.ok(/¥[\d,]+/.test(catchUp.reverse.message));
  }
});

test('首年节奏：技能深造等比保护后期收入，切回 base 与节流恢复均无损', () => {
  const events = [
    { eventId: 'later-job', eventType: 'job_change', month: 19, title: '后期跳槽', financialImpact: { kind: 'job_change', newMonthlyIncome: 20_000, gapMonths: 1 } },
    { eventId: 'later-raise', eventType: 'pay_raise', month: 20, title: '后期定级', financialImpact: { kind: 'income_change', newMonthlyIncome: 24_000 } },
    { eventId: 'later-fail', eventType: 'postgrad_failure', month: 21, title: '后期求职', financialImpact: { kind: 'exam_failure', plan: 'work', newMonthlyIncome: 18_000 } },
    { eventId: 'later-resume', eventType: 'reemployment', month: 22, title: '后期复职', financialImpact: { kind: 'income_resume', monthlyIncome: null } },
  ];
  const base = [route({ lifeEvents: clone(events) }), route({ routeId: 'b', monthlyIncome: 9_000 })];
  const before = clone(base);

  const unchanged = AN.applyFirstYearRhythm(base, 'base');
  assert.deepEqual(unchanged, base);
  assert.notEqual(unchanged[0], base[0]);

  const upskill = AN.applyFirstYearRhythm(base, 'upskill');
  for (const routeResult of upskill) {
    assert.equal(routeResult.lifeEvents.find((e) => e.eventId === 'rhythm-study-cost').financialImpact.amount, 18_000);
    assert.equal(routeResult.lifeEvents.find((e) => e.eventId === 'rhythm-study-cost').month, 6);
    assert.equal(routeResult.lifeEvents.find((e) => e.eventId === 'rhythm-study-gain').month, 13);
  }
  const later = (id) => upskill[0].lifeEvents.find((e) => e.eventId === id).financialImpact;
  assert.equal(later('later-job').newMonthlyIncome, 23_000);
  assert.equal(later('later-raise').newMonthlyIncome, 27_600);
  assert.equal(later('later-fail').newMonthlyIncome, 20_700);
  assert.equal(later('later-resume').monthlyIncome, null);

  const frugal = AN.applyFirstYearRhythm(base, 'frugal');
  assert.equal(frugal[0].lifeEvents.find((e) => e.eventId === 'rhythm-frugal-start').financialImpact.newMonthlyExpense, 5_100);
  assert.equal(frugal[0].lifeEvents.find((e) => e.eventId === 'rhythm-frugal-end').financialImpact.newMonthlyExpense, 6_000);
  assert.deepEqual(base, before);

  const store = new VoyageStore(base);
  const baseline = store.snapshot.results;
  store.setRhythm('upskill', 'test');
  assert.equal(store.snapshot.rhythm, 'upskill');
  assert.equal(store.isDirty, true);
  store.setRhythm('base', 'test');
  assert.equal(store.isDirty, false);
  assert.deepEqual(store.snapshot.results, baseline);
  store.setRhythm('frugal', 'test');
  store.applyPreset([route({ routeId: 'next-a' }), route({ routeId: 'next-b' })], 'test');
  assert.equal(store.snapshot.rhythm, 'base');
  assert.equal(store.isDirty, false);
});