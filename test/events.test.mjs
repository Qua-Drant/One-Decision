import { test } from 'node:test';
import assert from 'node:assert/strict';
import '../dist/decision-engine.js';

const OD = globalThis.OneDecision;
const r2 = (x) => Math.round((x + Number.EPSILON) * 100) / 100;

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

let seq = 0;
function ev(eventType, month, financialImpact, extra = {}) {
  seq += 1;
  return { eventId: `ev-${seq}`, eventType, month, title: `事件${seq}`, financialImpact, ...extra };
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

// ---------- 任务书必测 1：无事件时原有结果不变 ----------

test('必测1：无 lifeEvents / 空 lifeEvents 与旧口径逐月一致', () => {
  const plain = OD.simulateRoute(baseRoute({ incomeGrowthRate: 0.08, unemploymentEvents: [{ startMonth: 12, durationMonths: 3 }], majorExpenses: [{ month: 18, amount: 20000, label: '购房' }] }));
  const empty = OD.simulateRoute(baseRoute({ incomeGrowthRate: 0.08, unemploymentEvents: [{ startMonth: 12, durationMonths: 3 }], majorExpenses: [{ month: 18, amount: 20000, label: '购房' }], lifeEvents: [] }));
  assert.deepEqual(empty.months, plain.months);
  assert.deepEqual(empty.totals, plain.totals);
  assert.deepEqual(empty.yearlySnapshots, plain.yearlySnapshots);
  assert.deepEqual(empty.riskEvents, plain.riskEvents);
  // 无事件纯基数公式核对
  const r = OD.simulateRoute(baseRoute());
  assert.equal(r.totals.finalSavings, 10000 + 36 * (5000 - 3000));
  assert.equal(r.months.length, 36);
  assert.equal(r.careerStatus, 'employed');
  assert.equal(r.monthlyIncome, 5000);
  assert.equal(r.monthlyExpense, 3000);
  assert.equal(r.savings, r.totals.finalSavings);
  assert.equal(r.risks, r.riskEvents);
  assert.equal(r.monthlySnapshots, r.months);
});

// ---------- 必测 2：第 6 月升职 ----------

test('必测2：第 6 月升职后，当月起收入增加并持续到 36 月', () => {
  const e = ev('promotion', 6, { kind: 'income_change', newMonthlyIncome: 7000 });
  const r = OD.simulateRoute(baseRoute({ lifeEvents: [e] }));
  for (let m = 1; m <= 5; m++) assert.equal(r.months[m - 1].effectiveIncome, 5000, `第${m}月`);
  for (let m = 6; m <= 36; m++) assert.equal(r.months[m - 1].effectiveIncome, 7000, `第${m}月`);
  assert.equal(r.totals.finalSavings, 10000 + 5 * 5000 + 31 * 7000 - 36 * 3000);
  assert.deepEqual(r.months[5].appliedEventIds, [e.eventId]);
  const t = r.eventTimeline.find((x) => x.eventId === e.eventId);
  assert.equal(t.month, 6);
  assert.equal(t.incomeLevelBefore, 5000);
  assert.equal(t.incomeLevelAfter, 7000);
});

// ---------- 必测 3：第 12 月失业 ----------

test('必测3：第 12 月失业（固定时长 / 直到再就业）收入正确归零', () => {
  const fixed = OD.simulateRoute(baseRoute({ lifeEvents: [ev('unemployment', 12, { kind: 'income_pause', durationMonths: 3 })] }));
  assert.equal(fixed.months[10].effectiveIncome, 5000);
  for (const m of [12, 13, 14]) {
    assert.equal(fixed.months[m - 1].effectiveIncome, 0);
    assert.equal(fixed.months[m - 1].unemployed, true);
    assert.equal(fixed.months[m - 1].careerStatus, 'unemployed');
  }
  assert.equal(fixed.months[14].effectiveIncome, 5000);
  assert.match(fixed.riskEvents.find((x) => x.type === 'unemployment').message, /3 个月/);

  const openEnded = OD.simulateRoute(baseRoute({ lifeEvents: [ev('unemployment', 12, { kind: 'income_pause', durationMonths: null })] }));
  for (let m = 12; m <= 36; m++) assert.equal(openEnded.months[m - 1].effectiveIncome, 0);
  assert.equal(openEnded.totals.finalSavings, 10000 + 11 * 5000 - 36 * 3000);
});

// ---------- 必测 4：第 15 月再就业 ----------

test('必测4：第 15 月再就业，收入恢复（恢复原薪 / 设定新薪）', () => {
  const restore = OD.simulateRoute(baseRoute({
    lifeEvents: [
      ev('unemployment', 12, { kind: 'income_pause', durationMonths: null }),
      ev('reemployment', 15, { kind: 'income_resume', monthlyIncome: null }),
    ],
  }));
  for (const m of [12, 13, 14]) assert.equal(restore.months[m - 1].effectiveIncome, 0);
  for (let m = 15; m <= 36; m++) assert.equal(restore.months[m - 1].effectiveIncome, 5000);

  const newPay = OD.simulateRoute(baseRoute({
    lifeEvents: [
      ev('unemployment', 12, { kind: 'income_pause', durationMonths: null }),
      ev('reemployment', 15, { kind: 'income_resume', monthlyIncome: 6000 }),
    ],
  }));
  for (let m = 15; m <= 36; m++) assert.equal(newPay.months[m - 1].effectiveIncome, 6000);
  assert.equal(newPay.totals.finalSavings, 10000 + 11 * 5000 + 22 * 6000 - 36 * 3000);
  assert.equal(newPay.careerStatus, 'employed');
});

// ---------- 必测 5：第 18 月大额支出只扣一次 ----------

test('必测5：第 18 月大额支出只在当月扣除一次', () => {
  const r = OD.simulateRoute(baseRoute({ lifeEvents: [ev('major_purchase', 18, { kind: 'one_time_expense', amount: 20000 })] }));
  for (let m = 1; m <= 36; m++) {
    assert.equal(r.months[m - 1].extraExpense, m === 18 ? 20000 : 0, `第${m}月`);
  }
  assert.equal(r.totals.totalExtraExpense, 20000);
  assert.equal(r.totals.finalSavings, 82000 - 20000);
  assert.deepEqual(r.months[17].majorExpenseLabels, ['事件' + r.months[17].appliedEventIds[0].split('-')[1]]);
});

// ---------- 必测 6：同月多个事件 ----------

test('必测6：同月两个不同事件按优先级处理（状态事件先于一次性支出）', () => {
  const promo = ev('promotion', 6, { kind: 'income_change', newMonthlyIncome: 7000 });
  const buy = ev('major_purchase', 6, { kind: 'one_time_expense', amount: 5000 });
  // 输入顺序故意把支出放前面，验证引擎按优先级排序
  const r = OD.simulateRoute(baseRoute({ lifeEvents: [buy, promo] }));
  assert.equal(r.months[5].effectiveIncome, 7000);
  assert.equal(r.months[5].extraExpense, 5000);
  assert.deepEqual(r.months[5].appliedEventIds, [promo.eventId, buy.eventId]);
  assert.equal(r.totals.finalSavings, 144000 - 5000);
  assert.deepEqual(r.events.map((e) => e.eventId), [promo.eventId, buy.eventId]);
});

test('必测6补充：同月两个收入事件按输入顺序后者覆盖前者', () => {
  const a = ev('promotion', 6, { kind: 'income_change', newMonthlyIncome: 7000 });
  const b = ev('pay_raise', 6, { kind: 'income_change', newMonthlyIncome: 8000 });
  const r = OD.simulateRoute(baseRoute({ lifeEvents: [a, b] }));
  assert.equal(r.months[5].effectiveIncome, 8000);
  const r2x = OD.simulateRoute(baseRoute({ lifeEvents: [b, a] }));
  assert.equal(r2x.months[5].effectiveIncome, 7000);
});

// ---------- 必测 7：修改 / 删除事件后结果更新 ----------

test('必测7：修改金额、修改月份、删除事件后结果正确更新', () => {
  const buy = ev('major_purchase', 18, { kind: 'one_time_expense', amount: 20000 });
  const r1 = OD.simulateRoute(baseRoute({ lifeEvents: [buy] }));
  const r2 = OD.simulateRoute(baseRoute({ lifeEvents: [{ ...buy, financialImpact: { kind: 'one_time_expense', amount: 30000 } }] }));
  assert.equal(r1.totals.finalSavings - r2.totals.finalSavings, 10000);
  const r3 = OD.simulateRoute(baseRoute({ lifeEvents: [{ ...buy, month: 20 }] }));
  assert.equal(r3.months[17].extraExpense, 0);
  assert.equal(r3.months[19].extraExpense, 20000);
  assert.equal(r3.totals.finalSavings, r1.totals.finalSavings);
  const r4 = OD.simulateRoute(baseRoute({ lifeEvents: [] }));
  assert.equal(r4.totals.finalSavings, 82000);
  assert.equal(r4.eventTimeline.length, 0);
});

// ---------- 必测 8：月份越界校验 ----------

test('必测8：事件月份超出 1-36 被拒绝并抛 RouteInputError', () => {
  for (const month of [0, 37, -1, 5.5, NaN, Infinity, '6']) {
    const input = baseRoute({ lifeEvents: [ev('promotion', month, { kind: 'income_change', newMonthlyIncome: 7000 })] });
    const v = OD.validateRouteInput(input);
    assert.equal(v.valid, false, `month=${String(month)}`);
    assert.ok(v.errors.some((e) => e.includes('month')), JSON.stringify(v.errors));
    assert.throws(() => OD.simulateRoute(input), (e) => e.name === 'RouteInputError');
  }
  for (const month of [1, 36]) {
    assert.equal(OD.validateRouteInput(baseRoute({ lifeEvents: [ev('promotion', month, { kind: 'income_change', newMonthlyIncome: 7000 })] })).valid, true);
  }
});

// ---------- 必测 9：非法参数校验 ----------

test('必测9：负数收入、非法支出与异常参数被拒绝', () => {
  const bad = [
    ev('promotion', 6, { kind: 'income_change', newMonthlyIncome: -1 }),
    ev('promotion', 6, { kind: 'income_change', newMonthlyIncome: NaN }),
    ev('promotion', 6, { kind: 'income_change', newMonthlyIncome: Infinity }),
    ev('promotion', 6, { kind: 'income_change', newMonthlyIncome: '7000' }),
    ev('major_purchase', 18, { kind: 'one_time_expense', amount: -5 }),
    ev('major_purchase', 18, { kind: 'one_time_expense', amount: 0 }),
    ev('major_purchase', 18, { kind: 'one_time_expense', amount: NaN }),
    ev('medical_expense', 18, { kind: 'one_time_expense', amount: 1e12 }),
    ev('job_change', 10, { kind: 'job_change', newMonthlyIncome: 8000, gapMonths: -1 }),
    ev('job_change', 10, { kind: 'job_change', newMonthlyIncome: 8000, gapMonths: 2.5 }),
    ev('job_change', 10, { kind: 'job_change', newMonthlyIncome: 8000, gapMonths: 37 }),
    ev('unemployment', 12, { kind: 'income_pause', durationMonths: 0 }),
    ev('unemployment', 12, { kind: 'income_pause', durationMonths: 1.5 }),
    ev('civil_prep', 2, { kind: 'exam_prep', monthlyIncome: -1, prepCostPerMonth: 1000 }),
    ev('civil_prep', 2, { kind: 'exam_prep', monthlyIncome: 0, prepCostPerMonth: -1 }),
    ev('civil_failure', 13, { kind: 'exam_failure', plan: 'work' }),
    ev('civil_failure', 13, { kind: 'exam_failure', plan: 'gap_year' }),
    ev('rent_change', 10, { kind: 'expense_change', newMonthlyExpense: -100 }),
    ev('promotion', 6, { kind: 'one_time_expense', amount: 100 }),
    { ...ev('promotion', 6, { kind: 'income_change', newMonthlyIncome: 7000 }), eventType: 'win_lottery' },
    { ...ev('promotion', 6, { kind: 'income_change', newMonthlyIncome: 7000 }), title: '' },
    { ...ev('promotion', 6, { kind: 'income_change', newMonthlyIncome: 7000 }), eventId: '' },
    { ...ev('promotion', 6, { kind: 'income_change', newMonthlyIncome: 7000 }), financialImpact: undefined },
  ];
  for (const e of bad) {
    const input = baseRoute({ lifeEvents: [e] });
    assert.equal(OD.validateRouteInput(input).valid, false, JSON.stringify(e));
    assert.throws(() => OD.simulateRoute(input), (err) => err.name === 'RouteInputError');
  }
  const dup = [ev('promotion', 6, { kind: 'income_change', newMonthlyIncome: 7000 }), ev('pay_raise', 8, { kind: 'income_change', newMonthlyIncome: 8000 })];
  dup[1].eventId = dup[0].eventId;
  assert.equal(OD.validateRouteInput(baseRoute({ lifeEvents: dup })).valid, false);
  assert.equal(OD.validateRouteInput(baseRoute({ lifeEvents: 'not-array' })).valid, false);

  const good = [
    ev('job_start', 1, { kind: 'income_change', newMonthlyIncome: 0 }),
    ev('job_change', 10, { kind: 'job_change', newMonthlyIncome: 8000, gapMonths: 0 }),
    ev('unemployment', 12, { kind: 'income_pause', durationMonths: null }),
    ev('reemployment', 15, { kind: 'income_resume', monthlyIncome: null }),
    ev('civil_prep', 2, { kind: 'exam_prep', monthlyIncome: 0, prepCostPerMonth: 0 }),
    ev('civil_failure', 13, { kind: 'exam_failure', plan: 'continue_prep' }),
  ];
  assert.equal(OD.validateRouteInput(baseRoute({ lifeEvents: good })).valid, true);
  const trunc = OD.validateRouteInput(baseRoute({ lifeEvents: [ev('unemployment', 34, { kind: 'income_pause', durationMonths: 10 })] }));
  assert.equal(trunc.valid, true);
  assert.ok(trunc.warnings.some((w) => w.includes('截断')));
});

// ---------- 必测 10：两条路线对比仍然正常 ----------

test('必测10：带事件的两条路线对比功能正常', () => {
  const a = baseRoute({ routeId: 'a', routeName: '升职线', lifeEvents: [ev('promotion', 6, { kind: 'income_change', newMonthlyIncome: 7000 })] });
  const b = baseRoute({ routeId: 'b', routeName: '平稳线' });
  const cmp = OD.compareRoutes(a, b);
  assert.equal(cmp.differences.finalSavings, 144000 - 82000);
  assert.equal(cmp.differences.totalIncome, 5 * 5000 + 31 * 7000 - 36 * 5000);
  assert.ok(cmp.prosCons.routeA.length > 0);
  assert.equal(cmp.resultA.events.length, 1);
  assert.equal(cmp.resultB.events.length, 0);
  assertNoBadNumbers(cmp);
});

// ---------- 事件语义专项 ----------

test('跳槽空窗期无工资，空窗结束后按新薪入账', () => {
  const r = OD.simulateRoute(baseRoute({ lifeEvents: [ev('job_change', 10, { kind: 'job_change', newMonthlyIncome: 8000, gapMonths: 2 })] }));
  assert.equal(r.months[8].effectiveIncome, 5000);
  for (const m of [10, 11]) {
    assert.equal(r.months[m - 1].effectiveIncome, 0);
    assert.equal(r.months[m - 1].careerStatus, 'job_gap');
  }
  for (let m = 12; m <= 36; m++) assert.equal(r.months[m - 1].effectiveIncome, 8000);
  assert.equal(r.totals.finalSavings, 10000 + 9 * 5000 + 25 * 8000 - 36 * 3000);
  const seamless = OD.simulateRoute(baseRoute({ lifeEvents: [ev('job_change', 10, { kind: 'job_change', newMonthlyIncome: 8000, gapMonths: 0 })] }));
  assert.equal(seamless.months[9].effectiveIncome, 8000);
});

test('考公备考：收入由用户设定（兼职收入不为 0），备考成本计入月支出', () => {
  const r = OD.simulateRoute(baseRoute({
    lifeEvents: [
      ev('civil_prep', 3, { kind: 'exam_prep', monthlyIncome: 2000, prepCostPerMonth: 800 }),
      ev('civil_success', 14, { kind: 'income_change', newMonthlyIncome: 8500 }),
    ],
  }));
  for (let m = 3; m <= 13; m++) {
    assert.equal(r.months[m - 1].effectiveIncome, 2000, `第${m}月`);
    assert.equal(r.months[m - 1].livingExpense, 3800, `第${m}月`);
    assert.equal(r.months[m - 1].careerStatus, 'exam_prep');
  }
  for (let m = 14; m <= 36; m++) {
    assert.equal(r.months[m - 1].effectiveIncome, 8500);
    assert.equal(r.months[m - 1].livingExpense, 3000);
    assert.equal(r.months[m - 1].careerStatus, 'employed');
  }
  assert.equal(r.totals.finalSavings, 10000 + 2 * 5000 + 11 * 2000 + 23 * 8500 - (2 * 3000 + 11 * 3800 + 23 * 3000));
});

test('考研路径：备考 → 成功读研（设定补贴不参与年度调薪）→ 学费一次性扣除', () => {
  const r = OD.simulateRoute(baseRoute({
    incomeGrowthRate: 0.1,
    lifeEvents: [
      ev('postgrad_prep', 2, { kind: 'exam_prep', monthlyIncome: 0, prepCostPerMonth: 1000 }),
      ev('postgrad_success', 14, { kind: 'income_change', newMonthlyIncome: 1500, oneTimeCost: 10000 }),
    ],
  }));
  assert.equal(r.months[0].effectiveIncome, 5000);
  for (let m = 2; m <= 13; m++) {
    assert.equal(r.months[m - 1].effectiveIncome, 0);
    assert.equal(r.months[m - 1].livingExpense, 4000);
  }
  assert.equal(r.months[13].extraExpense, 10000);
  for (let m = 14; m <= 36; m++) {
    assert.equal(r.months[m - 1].effectiveIncome, 1500, `第${m}月补贴不随调薪变化`);
    assert.equal(r.months[m - 1].careerStatus, 'student');
    assert.equal(r.months[m - 1].livingExpense, 3000);
  }
  assert.equal(r.totals.totalExtraExpense, 10000);
});

test('考试失败是显式情景：work 按设定收入就业，continue_prep 保持备考', () => {
  const work = OD.simulateRoute(baseRoute({
    lifeEvents: [
      ev('civil_prep', 2, { kind: 'exam_prep', monthlyIncome: 0, prepCostPerMonth: 1000 }),
      ev('civil_failure', 13, { kind: 'exam_failure', plan: 'work', newMonthlyIncome: 7000 }),
    ],
  }));
  assert.equal(work.months[11].effectiveIncome, 0);
  for (let m = 13; m <= 36; m++) {
    assert.equal(work.months[m - 1].effectiveIncome, 7000);
    assert.equal(work.months[m - 1].livingExpense, 3000);
  }
  const retry = OD.simulateRoute(baseRoute({
    lifeEvents: [
      ev('postgrad_prep', 2, { kind: 'exam_prep', monthlyIncome: 1000, prepCostPerMonth: 500 }),
      ev('postgrad_failure', 13, { kind: 'exam_failure', plan: 'continue_prep' }),
    ],
  }));
  for (let m = 2; m <= 36; m++) {
    assert.equal(retry.months[m - 1].effectiveIncome, 1000);
    assert.equal(retry.months[m - 1].livingExpense, 3500);
    assert.equal(retry.months[m - 1].careerStatus, 'exam_prep');
  }
});

test('年度调薪与事件交互：升职后新基数参与调薪；失业跨调薪月恢复后含累计调薪', () => {
  const promo = OD.simulateRoute(baseRoute({
    incomeGrowthRate: 0.1,
    lifeEvents: [ev('promotion', 6, { kind: 'income_change', newMonthlyIncome: 6000 })],
  }));
  assert.equal(promo.months[11].effectiveIncome, 6000);
  assert.equal(promo.months[12].effectiveIncome, 6600);
  assert.equal(promo.months[24].effectiveIncome, 7260);

  const unemp = OD.simulateRoute(baseRoute({
    incomeGrowthRate: 0.1,
    lifeEvents: [ev('unemployment', 12, { kind: 'income_pause', durationMonths: 3 })],
  }));
  assert.equal(unemp.months[11].effectiveIncome, 0);
  assert.equal(unemp.months[14].effectiveIncome, 5500);
  assert.equal(unemp.months[24].effectiveIncome, 6050);
});

test('租金变化与城市迁移：当月起调整月支出，搬迁费只扣一次', () => {
  const rent = OD.simulateRoute(baseRoute({ lifeEvents: [ev('rent_change', 10, { kind: 'expense_change', newMonthlyExpense: 4000 })] }));
  assert.equal(rent.months[8].livingExpense, 3000);
  for (let m = 10; m <= 36; m++) assert.equal(rent.months[m - 1].livingExpense, 4000);
  const move = OD.simulateRoute(baseRoute({ lifeEvents: [ev('city_migration', 5, { kind: 'expense_change', newMonthlyExpense: 4000, oneTimeCost: 6000 })] }));
  assert.equal(move.months[4].livingExpense, 4000);
  assert.equal(move.months[4].extraExpense, 6000);
  assert.equal(move.totals.totalExtraExpense, 6000);
  assert.equal(move.monthlyExpense, 4000);
});

test('降薪与入职：收入绝对值设定，入职清除备考/失业状态', () => {
  const cut = OD.simulateRoute(baseRoute({ lifeEvents: [ev('pay_cut', 8, { kind: 'income_change', newMonthlyIncome: 4000 })] }));
  assert.equal(cut.months[6].effectiveIncome, 5000);
  assert.equal(cut.months[7].effectiveIncome, 4000);
  const hire = OD.simulateRoute(baseRoute({
    lifeEvents: [
      ev('unemployment', 3, { kind: 'income_pause', durationMonths: null }),
      ev('job_start', 9, { kind: 'income_change', newMonthlyIncome: 9000 }),
    ],
  }));
  assert.equal(hire.months[7].effectiveIncome, 0);
  assert.equal(hire.months[8].effectiveIncome, 9000);
  assert.equal(hire.months[8].careerStatus, 'employed');
});

test('旧版字段与人生事件共存：归一化进入同一管线且标签保留', () => {
  const r = OD.simulateRoute(baseRoute({
    unemploymentEvents: [{ startMonth: 20, durationMonths: 2, reason: '裁员' }],
    majorExpenses: [{ month: 5, amount: 3000, label: '买电脑' }],
    lifeEvents: [ev('promotion', 6, { kind: 'income_change', newMonthlyIncome: 7000 })],
  }));
  assert.deepEqual(r.months[4].majorExpenseLabels, ['买电脑']);
  assert.equal(r.months[19].effectiveIncome, 0);
  assert.equal(r.months[21].effectiveIncome, 7000);
  assert.equal(r.events.length, 3);
  assert.ok(r.events.every((e) => typeof e.eventId === 'string'));
  assert.equal(r.eventTimeline.length, 3);
  assert.equal(r.totals.totalExtraExpense, 3000);
});

test('事件可追溯：timeline 与 events 对应，一次性支出合计等于总额', () => {
  const r = OD.simulateRoute(baseRoute({
    lifeEvents: [
      ev('promotion', 6, { kind: 'income_change', newMonthlyIncome: 7000 }),
      ev('major_purchase', 6, { kind: 'one_time_expense', amount: 5000 }),
      ev('medical_expense', 20, { kind: 'one_time_expense', amount: 2000 }),
      ev('rent_change', 10, { kind: 'expense_change', newMonthlyExpense: 3500 }),
    ],
  }));
  const ids = new Set(r.events.map((e) => e.eventId));
  for (const t of r.eventTimeline) {
    assert.ok(ids.has(t.eventId));
    assert.equal(r.months[t.month - 1].appliedEventIds.includes(t.eventId), true);
  }
  const oneTimeSum = r2(r.eventTimeline.reduce((s, t) => s + (t.oneTimeExpense ?? 0), 0));
  assert.equal(oneTimeSum, r.totals.totalExtraExpense);
  for (let m = 1; m <= 36; m++) {
    const monthEvents = r.eventTimeline.filter((t) => t.month === m);
    assert.deepEqual(r.months[m - 1].appliedEventIds, monthEvents.map((t) => t.eventId));
  }
});

test('演示路线：A 深圳产品经理 / B 广州考公，各 >=4 个事件且标注虚构', () => {
  const [a, b] = OD.EXAMPLE_ROUTES;
  assert.ok(a.lifeEvents.length >= 4);
  assert.ok(b.lifeEvents.length >= 4);
  assert.ok(a.lifeEvents.every((e) => e.title.includes('虚构')));
  assert.ok(b.lifeEvents.every((e) => e.title.includes('虚构')));
  assert.equal(OD.validateRouteInput(a).valid, true);
  assert.equal(OD.validateRouteInput(b).valid, true);
  const ra = OD.simulateRoute(a);
  const rb = OD.simulateRoute(b);
  assertNoBadNumbers(ra);
  assertNoBadNumbers(rb);
  assertNoBadNumbers(OD.compareRoutes(a, b));
  assert.equal(ra.months[5].effectiveIncome, 26000);
  assert.equal(ra.months[17].effectiveIncome, 0);
  assert.equal(ra.months[19].effectiveIncome, 30000);
  assert.equal(rb.months[1].careerStatus, 'exam_prep');
  assert.equal(rb.months[13].effectiveIncome, 8500);
});

test('纯函数性与重算一致性（含 lifeEvents）', () => {
  const input = baseRoute({
    incomeGrowthRate: 0.05,
    lifeEvents: [
      ev('promotion', 6, { kind: 'income_change', newMonthlyIncome: 7000 }),
      ev('job_change', 18, { kind: 'job_change', newMonthlyIncome: 9000, gapMonths: 2 }),
      ev('major_purchase', 24, { kind: 'one_time_expense', amount: 15000 }),
    ],
  });
  const snap = JSON.stringify(input);
  const r1 = OD.simulateRoute(input);
  OD.compareRoutes(input, baseRoute({ routeId: 'b' }));
  assert.equal(JSON.stringify(input), snap);
  assert.deepEqual(OD.simulateRoute(input), r1);
});

// ---------- 独立 oracle：按文档规则逐月从头折叠事件（与引擎状态机结构不同） ----------

const PRIORITY = {
  job_start: 0, promotion: 0, job_change: 0, pay_cut: 0, pay_raise: 0, unemployment: 0, reemployment: 0,
  postgrad_prep: 0, postgrad_success: 0, postgrad_failure: 0, civil_prep: 0, civil_success: 0, civil_failure: 0,
  rent_change: 1, city_migration: 1, relocation: 2, major_purchase: 2, medical_expense: 2,
};

function oracleOps(route) {
  const ops = [];
  for (const e of route.unemploymentEvents) ops.push({ month: e.startMonth, eventType: 'unemployment', title: e.reason ?? '失业', financialImpact: { kind: 'income_pause', durationMonths: e.durationMonths } });
  for (const e of route.majorExpenses) ops.push({ month: e.month, eventType: 'major_purchase', title: e.label ?? '大额支出', financialImpact: { kind: 'one_time_expense', amount: e.amount } });
  for (const e of route.lifeEvents ?? []) ops.push(e);
  return ops
    .map((e, index) => ({ e, index }))
    .sort((x, y) => x.e.month - y.e.month || PRIORITY[x.e.eventType] - PRIORITY[y.e.eventType] || x.index - y.index)
    .map((x) => x.e);
}

function oracleMode(s, m) {
  if (s.pauseEnd >= m) return s.pauseKind;
  if (s.prep) return 'exam_prep';
  if (s.student) return 'student';
  return 'employed';
}

function oracleApply(s, e, m) {
  const n = { ...s };
  const fi = e.financialImpact;
  const employ = (income) => {
    n.pauseEnd = 0; n.pending = null; n.prep = null; n.student = null;
    if (income !== undefined) n.base = income;
  };
  switch (e.eventType) {
    case 'job_start': case 'civil_success': employ(fi.newMonthlyIncome); break;
    case 'promotion': case 'pay_raise': case 'pay_cut': n.base = fi.newMonthlyIncome; break;
    case 'postgrad_success': n.prep = null; n.student = { income: fi.newMonthlyIncome }; n.pauseEnd = 0; n.pending = null; break;
    case 'job_change':
      n.prep = null; n.student = null;
      if (fi.gapMonths > 0) {
        n.pauseEnd = Math.min(m + fi.gapMonths - 1, 36);
        n.pauseKind = 'job_gap';
        n.pending = { from: m + fi.gapMonths, income: fi.newMonthlyIncome };
      } else employ(fi.newMonthlyIncome);
      break;
    case 'unemployment': {
      const end = fi.durationMonths === null ? 36 : Math.min(m + fi.durationMonths - 1, 36);
      n.pauseEnd = Math.max(n.pauseEnd, end);
      n.pauseKind = 'unemployed';
      break;
    }
    case 'reemployment': employ(fi.monthlyIncome === null ? undefined : fi.monthlyIncome); break;
    case 'postgrad_prep': case 'civil_prep':
      n.prep = { income: fi.monthlyIncome, cost: fi.prepCostPerMonth };
      n.student = null; n.pauseEnd = 0; n.pending = null;
      break;
    case 'postgrad_failure': case 'civil_failure':
      if (fi.plan === 'work') employ(fi.newMonthlyIncome);
      break;
    case 'rent_change': case 'city_migration': n.living = fi.newMonthlyExpense; break;
    default: break;
  }
  return n;
}

function oracleMonths(route) {
  const ops = oracleOps(route);
  const byMonth = new Map();
  for (const e of ops) {
    if (!byMonth.has(e.month)) byMonth.set(e.month, []);
    byMonth.get(e.month).push(e);
  }
  const g = route.incomeGrowthRate;
  const months = [];
  let bal = route.initialSavings;
  for (let m = 1; m <= 36; m++) {
    let s = { base: route.monthlyIncome, living: route.monthlyExpense, pauseEnd: 0, pauseKind: 'unemployed', pending: null, prep: null, student: null };
    for (let mm = 1; mm <= m; mm++) {
      if (s.pending && mm >= s.pending.from) s = { ...s, base: s.pending.income, pending: null, pauseEnd: 0 };
      if (mm === 13 || mm === 25) {
        const mode = oracleMode(s, mm);
        if (mode !== 'exam_prep' && mode !== 'student') s = { ...s, base: s.base * (1 + g) };
      }
      for (const e of byMonth.get(mm) ?? []) s = oracleApply(s, e, mm);
    }
    const mode = oracleMode(s, m);
    const paused = mode === 'unemployed' || mode === 'job_gap';
    const inc = r2(paused ? 0 : s.prep ? s.prep.income : s.student ? s.student.income : s.base);
    const liv = r2(s.living + (s.prep ? s.prep.cost : 0));
    let extra = 0;
    const labels = [];
    for (const e of byMonth.get(m) ?? []) {
      const fi = e.financialImpact;
      if (fi.kind === 'one_time_expense') { extra += fi.amount; labels.push(e.title); }
      if (fi.oneTimeCost !== undefined && (e.eventType === 'postgrad_success' || e.eventType === 'city_migration')) { extra += fi.oneTimeCost; labels.push(e.title); }
    }
    extra = r2(extra);
    const open = r2(bal);
    bal = open + inc - liv - extra;
    months.push({ month: m, openingSavings: open, effectiveIncome: inc, livingExpense: liv, extraExpense: extra, closingSavings: r2(bal), unemployed: paused, careerStatus: mode, majorExpenseLabels: labels });
  }
  return months;
}

function assertMatchesOracle(route, label) {
  const got = OD.simulateRoute(route);
  const want = oracleMonths(route);
  for (let i = 0; i < 36; i++) {
    for (const k of ['month', 'openingSavings', 'effectiveIncome', 'livingExpense', 'extraExpense', 'closingSavings', 'unemployed', 'careerStatus']) {
      assert.equal(got.months[i][k], want[i][k], `${label} 第${i + 1}月 ${k}: got ${got.months[i][k]} want ${want[i][k]}`);
    }
    assert.deepEqual(got.months[i].majorExpenseLabels, want[i].majorExpenseLabels, `${label} 第${i + 1}月 labels`);
  }
  const sum = (f) => r2(want.reduce((s, x) => s + f(x), 0));
  assert.equal(got.totals.totalIncome, sum((x) => x.effectiveIncome), `${label} totalIncome`);
  assert.equal(got.totals.totalExpense, sum((x) => x.livingExpense + x.extraExpense), `${label} totalExpense`);
  assert.equal(got.totals.finalSavings, want[35].closingSavings, `${label} finalSavings`);
  let min = Infinity, minMonth = 1;
  for (const x of want) if (x.closingSavings < min) { min = x.closingSavings; minMonth = x.month; }
  assert.equal(got.totals.minBalance.amount, r2(min), `${label} minBalance`);
  assert.equal(got.totals.minBalance.atMonth, minMonth, `${label} minBalanceMonth`);
}

test('独立 oracle：核心事件场景逐月核对', () => {
  const scenarios = [
    baseRoute({ lifeEvents: [ev('promotion', 6, { kind: 'income_change', newMonthlyIncome: 7000 })] }),
    baseRoute({ incomeGrowthRate: 0.1, lifeEvents: [ev('unemployment', 12, { kind: 'income_pause', durationMonths: 3 })] }),
    baseRoute({ lifeEvents: [ev('unemployment', 12, { kind: 'income_pause', durationMonths: null }), ev('reemployment', 15, { kind: 'income_resume', monthlyIncome: 6000 })] }),
    baseRoute({ lifeEvents: [ev('job_change', 10, { kind: 'job_change', newMonthlyIncome: 8000, gapMonths: 2 })] }),
    baseRoute({ lifeEvents: [ev('civil_prep', 3, { kind: 'exam_prep', monthlyIncome: 2000, prepCostPerMonth: 800 }), ev('civil_success', 14, { kind: 'income_change', newMonthlyIncome: 8500 })] }),
    baseRoute({ incomeGrowthRate: 0.1, lifeEvents: [ev('postgrad_prep', 2, { kind: 'exam_prep', monthlyIncome: 0, prepCostPerMonth: 1000 }), ev('postgrad_success', 14, { kind: 'income_change', newMonthlyIncome: 1500, oneTimeCost: 10000 })] }),
    baseRoute({ lifeEvents: [ev('civil_prep', 2, { kind: 'exam_prep', monthlyIncome: 0, prepCostPerMonth: 1000 }), ev('civil_failure', 13, { kind: 'exam_failure', plan: 'work', newMonthlyIncome: 7000 })] }),
    baseRoute({ lifeEvents: [ev('promotion', 6, { kind: 'income_change', newMonthlyIncome: 7000 }), ev('major_purchase', 6, { kind: 'one_time_expense', amount: 5000 }), ev('rent_change', 6, { kind: 'expense_change', newMonthlyExpense: 3500 })] }),
    baseRoute({ unemploymentEvents: [{ startMonth: 20, durationMonths: 2 }], majorExpenses: [{ month: 5, amount: 3000, label: '买电脑' }], lifeEvents: [ev('promotion', 6, { kind: 'income_change', newMonthlyIncome: 7000 })] }),
    baseRoute({ lifeEvents: [ev('city_migration', 5, { kind: 'expense_change', newMonthlyExpense: 4000, oneTimeCost: 6000 }), ev('medical_expense', 20, { kind: 'one_time_expense', amount: 2000 })] }),
  ];
  scenarios.forEach((s, i) => assertMatchesOracle(s, `oracle场景${i + 1}`));
});

test('独立 oracle： seeded 随机事件组合 60 条路线逐月核对', () => {
  let seed = 42;
  const rand = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  const pick = (arr) => arr[Math.floor(rand() * arr.length)];
  const int = (lo, hi) => lo + Math.floor(rand() * (hi - lo + 1));
  const types = ['job_start', 'promotion', 'job_change', 'pay_cut', 'pay_raise', 'unemployment', 'reemployment', 'postgrad_prep', 'postgrad_success', 'postgrad_failure', 'civil_prep', 'civil_success', 'civil_failure', 'relocation', 'rent_change', 'major_purchase', 'medical_expense', 'city_migration'];
  const makeImpact = (type) => {
    switch (type) {
      case 'job_start': case 'promotion': case 'pay_cut': case 'pay_raise': case 'civil_success':
        return { kind: 'income_change', newMonthlyIncome: int(0, 30000) };
      case 'postgrad_success':
        return rand() < 0.5 ? { kind: 'income_change', newMonthlyIncome: int(0, 3000), oneTimeCost: int(1, 20000) } : { kind: 'income_change', newMonthlyIncome: int(0, 3000) };
      case 'job_change':
        return { kind: 'job_change', newMonthlyIncome: int(0, 30000), gapMonths: int(0, 4) };
      case 'unemployment':
        return { kind: 'income_pause', durationMonths: rand() < 0.3 ? null : int(1, 8) };
      case 'reemployment':
        return { kind: 'income_resume', monthlyIncome: rand() < 0.4 ? null : int(0, 30000) };
      case 'postgrad_prep': case 'civil_prep':
        return { kind: 'exam_prep', monthlyIncome: int(0, 5000), prepCostPerMonth: int(0, 2000) };
      case 'postgrad_failure': case 'civil_failure':
        return rand() < 0.5 ? { kind: 'exam_failure', plan: 'work', newMonthlyIncome: int(0, 20000) } : { kind: 'exam_failure', plan: 'continue_prep' };
      case 'relocation': case 'major_purchase': case 'medical_expense':
        return { kind: 'one_time_expense', amount: int(1, 50000) };
      case 'rent_change':
        return { kind: 'expense_change', newMonthlyExpense: int(1000, 15000) };
      case 'city_migration':
        return rand() < 0.5 ? { kind: 'expense_change', newMonthlyExpense: int(1000, 15000), oneTimeCost: int(1, 10000) } : { kind: 'expense_change', newMonthlyExpense: int(1000, 15000) };
    }
  };
  for (let i = 0; i < 60; i++) {
    const n = int(0, 6);
    const lifeEvents = Array.from({ length: n }, (_, k) => {
      const type = pick(types);
      return { eventId: `rnd-${i}-${k}`, eventType: type, month: int(1, 36), title: `随机${type}`, financialImpact: makeImpact(type) };
    });
    const route = baseRoute({
      routeId: `rnd-${i}`,
      initialSavings: int(0, 100000),
      monthlyIncome: int(0, 25000),
      monthlyExpense: int(1000, 15000),
      incomeGrowthRate: pick([0, 0.05, 0.1, -0.2]),
      unemploymentEvents: rand() < 0.3 ? [{ startMonth: int(1, 36), durationMonths: int(1, 5) }] : [],
      majorExpenses: rand() < 0.3 ? [{ month: int(1, 36), amount: int(1, 30000), label: '随机支出' }] : [],
      lifeEvents,
    });
    assert.equal(OD.validateRouteInput(route).valid, true, `随机路线${i} 应合法`);
    assertMatchesOracle(route, `随机路线${i}`);
    assertNoBadNumbers(OD.simulateRoute(route));
  }
});