import { test } from 'node:test';
import assert from 'node:assert/strict';
import '../dist/decision-engine.js';

const OD = globalThis.OneDecision;
const W = OD.whatif;
const r2 = (x) => Math.round((x + Number.EPSILON) * 100) / 100;

function baseRoute(overrides = {}) {
  return {
    routeId: 'route-a',
    routeName: '原始路线',
    city: '深圳',
    occupation: '产品经理',
    initialSavings: 20000,
    monthlyIncome: 10000,
    monthlyExpense: 6000,
    incomeGrowthRate: 0,
    unemploymentEvents: [],
    majorExpenses: [],
    lifeEvents: [],
    ...overrides,
  };
}

function fakeStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => { map.set(k, String(v)); },
    removeItem: (k) => { map.delete(k); },
    _map: map,
  };
}

let seq = 0;
function ev(eventType, month, financialImpact, extra = {}) {
  seq += 1;
  return { eventId: `ev-${seq}`, eventType, month, title: `事件${seq}`, financialImpact, ...extra };
}

const SPEC = { branchName: '测试分支' };

// ---------- 必测 1：创建分支后，原始路线没有变化 ----------

test('必测1：创建分支后原路线输入与模拟结果完全不变', () => {
  const base = baseRoute({ incomeGrowthRate: 0.05, lifeEvents: [ev('promotion', 6, { kind: 'income_change', newMonthlyIncome: 12000 })] });
  const inputBefore = JSON.stringify(base);
  const resultBefore = OD.simulateRoute(base);

  const branch = W.createScenarioBranch(base, {
    branchName: '第18月跳槽',
    eventChanges: [{ op: 'add', event: ev('job_change', 18, { kind: 'job_change', newMonthlyIncome: 15000, gapMonths: 2 }) }],
  }, { branchId: 'b1' });

  assert.equal(JSON.stringify(base), inputBefore);
  assert.deepEqual(OD.simulateRoute(base), resultBefore);
  assert.deepEqual(branch.baseRouteInput, base);
  assert.equal(branch.baseScenarioId, 'route-a');
  assert.equal(branch.parentScenarioId, 'route-a');
  assert.equal(branch.routeInput.routeId, 'b1');
  assert.notEqual(branch.routeInput, base);
});

// ---------- 必测 2：修改分支参数后，原始路线结果保持不变 ----------

test('必测2：用不同参数创建多个分支，原路线结果始终不变', () => {
  const base = baseRoute();
  const resultBefore = OD.simulateRoute(base);
  W.createScenarioBranch(base, { branchName: '收入降20%', parameterChanges: [{ parameter: 'monthlyIncome', value: 8000 }] }, { branchId: 'b1' });
  W.createScenarioBranch(base, { branchName: '少花1000', parameterChanges: [{ parameter: 'monthlyExpense', value: 5000 }] }, { branchId: 'b2' });
  assert.deepEqual(OD.simulateRoute(base), resultBefore);
  assert.equal(base.monthlyIncome, 10000);
  assert.equal(base.monthlyExpense, 6000);
});

// ---------- 必测 3：修改第 18 个月事件，第 1-17 个月历史一致 ----------

test('必测3：第18月跳槽（空窗2月+加薪20%），第1-17月逐月与原路线一致', () => {
  const base = baseRoute();
  const original = OD.simulateRoute(base);
  const branch = W.createScenarioBranch(base, {
    branchName: '第18月跳槽',
    eventChanges: [{ op: 'add', event: ev('job_change', 18, { kind: 'job_change', newMonthlyIncome: 12000, gapMonths: 2 }) }],
  }, { branchId: 'b1' });
  const r = branch.simulationResult;

  assert.deepEqual(r.months.slice(0, 17), original.months.slice(0, 17));
  assert.equal(W.firstDivergenceMonth(original, r), 18);
  assert.equal(r.months[17].effectiveIncome, 0);
  assert.equal(r.months[17].careerStatus, 'job_gap');
  assert.equal(r.months[18].effectiveIncome, 0);
  assert.equal(r.months[19].effectiveIncome, 12000);
  for (let m = 20; m <= 36; m++) assert.equal(r.months[m - 1].effectiveIncome, 12000, `第${m}月`);
  assert.equal(r.totals.finalSavings, 20000 + 17 * 10000 + 17 * 12000 - 36 * 6000);
});

test('必测3补充：修改已有第18月事件，第1-17月仍一致', () => {
  const e = ev('major_purchase', 18, { kind: 'one_time_expense', amount: 30000 });
  const base = baseRoute({ lifeEvents: [e] });
  const original = OD.simulateRoute(base);
  const branch = W.createScenarioBranch(base, {
    branchName: '少买点',
    eventChanges: [{ op: 'modify', eventId: e.eventId, event: { ...e, financialImpact: { kind: 'one_time_expense', amount: 10000 } } }],
  }, { branchId: 'b1' });
  assert.deepEqual(branch.simulationResult.months.slice(0, 17), original.months.slice(0, 17));
  assert.equal(branch.simulationResult.months[17].extraExpense, 10000);
  assert.equal(branch.modifiedEvents.length, 1);
  assert.equal(branch.modifiedEvents[0].op, 'modify');
  assert.equal(branch.modifiedEvents[0].before.financialImpact.amount, 30000);
  assert.equal(branch.modifiedEvents[0].after.financialImpact.amount, 10000);
});

// ---------- 必测 4：修改初始存款后，所有月份正确重新计算 ----------

test('必测4：初始存款 +50000，36 个月每月余额都精确平移（独立 oracle）', () => {
  const base = baseRoute({ incomeGrowthRate: 0.08, lifeEvents: [ev('unemployment', 10, { kind: 'income_pause', durationMonths: 3 })] });
  const original = OD.simulateRoute(base);
  const branch = W.createScenarioBranch(base, {
    branchName: '多存5万',
    parameterChanges: [{ parameter: 'initialSavings', value: 70000 }],
  }, { branchId: 'b1' });
  const r = branch.simulationResult;
  for (let m = 1; m <= 36; m++) {
    assert.equal(r.months[m - 1].openingSavings, r2(original.months[m - 1].openingSavings + 50000), `第${m}月期初`);
    assert.equal(r.months[m - 1].closingSavings, r2(original.months[m - 1].closingSavings + 50000), `第${m}月期末`);
    assert.equal(r.months[m - 1].effectiveIncome, original.months[m - 1].effectiveIncome);
    assert.equal(r.months[m - 1].livingExpense, original.months[m - 1].livingExpense);
  }
  assert.equal(r.totals.minBalance.amount, r2(original.totals.minBalance.amount + 50000));
  assert.equal(W.firstDivergenceMonth(original, r), 1);
  assert.deepEqual(branch.modifiedParameters, [{ parameter: 'initialSavings', before: 20000, after: 70000 }]);
});

// ---------- 必测 5：同一条原始路线可以创建多个独立分支 ----------

test('必测5：同一原路线的多个分支互不影响、各自正确', () => {
  const base = baseRoute();
  const b1 = W.createScenarioBranch(base, { branchName: '分支1', parameterChanges: [{ parameter: 'monthlyIncome', value: 8000 }] }, { branchId: 'b1' });
  const b2 = W.createScenarioBranch(base, { branchName: '分支2', parameterChanges: [{ parameter: 'monthlyExpense', value: 4000 }] }, { branchId: 'b2' });
  const b3 = W.createScenarioBranch(base, { branchName: '分支3', eventChanges: [{ op: 'add', event: ev('unemployment', 6, { kind: 'income_pause', durationMonths: 6 }) }] }, { branchId: 'b3' });

  assert.equal(b1.simulationResult.totals.finalSavings, 20000 + 36 * 8000 - 36 * 6000);
  assert.equal(b2.simulationResult.totals.finalSavings, 20000 + 36 * 10000 - 36 * 4000);
  assert.equal(b3.simulationResult.totals.finalSavings, 20000 + 30 * 10000 - 36 * 6000);
  for (const b of [b1, b2, b3]) assert.deepEqual(b.baseRouteInput, base);
  assert.deepEqual(b1.simulationResult.months, OD.simulateRoute(b1.routeInput).months);
});

// ---------- 必测 6：删除分支不会影响其他分支 ----------

test('必测6：删除一个分支，其余分支与持久化数据完好', () => {
  const storage = fakeStorage();
  const store = new W.BranchStore(storage);
  const base = baseRoute();
  const b1 = W.createScenarioBranch(base, { branchName: '分支1', parameterChanges: [{ parameter: 'monthlyIncome', value: 8000 }] }, { branchId: 'b1' });
  const b2 = W.createScenarioBranch(base, { branchName: '分支2', parameterChanges: [{ parameter: 'monthlyExpense', value: 4000 }] }, { branchId: 'b2' });
  store.add(b1);
  store.add(b2);

  assert.equal(store.remove('b1'), true);
  assert.equal(store.remove('b1'), false);
  const left = store.list();
  assert.equal(left.length, 1);
  assert.equal(left[0].branchId, 'b2');
  assert.deepEqual(left[0].simulationResult, b2.simulationResult);

  const restored = new W.BranchStore(storage);
  assert.deepEqual(restored.list(), left);
});

// ---------- 必测 7：不同分支的计算结果正确（独立逐月 oracle） ----------

test('必测7：收入降20%分支，逐月收入与余额同独立 oracle 一致', () => {
  const base = baseRoute({ incomeGrowthRate: 0.05 });
  const branch = W.createScenarioBranch(base, {
    branchName: '收入降20%',
    parameterChanges: [{ parameter: 'monthlyIncome', value: 8000 }],
  }, { branchId: 'b1' });
  let balance = 20000;
  for (let m = 1; m <= 36; m++) {
    const raises = Math.floor((m - 1) / 12);
    const income = r2(8000 * Math.pow(1.05, raises));
    balance = r2(balance + income - 6000);
    assert.equal(branch.simulationResult.months[m - 1].effectiveIncome, income, `第${m}月收入`);
    assert.equal(branch.simulationResult.months[m - 1].closingSavings, balance, `第${m}月余额`);
  }
  assert.equal(branch.simulationResult.totals.finalSavings, balance);
});

test('必测7补充：修改旧版失业事件时长（legacy 归一化后可编辑）', () => {
  const base = baseRoute({ unemploymentEvents: [{ startMonth: 10, durationMonths: 2, reason: '裁员' }] });
  const editable = W.editableEventsOf(base);
  assert.equal(editable.length, 1);
  assert.equal(editable[0].eventId, 'legacy-unemployment-0');

  const branch = W.createScenarioBranch(base, {
    branchName: '失业半年',
    eventChanges: [{ op: 'modify', eventId: 'legacy-unemployment-0', event: { ...editable[0], financialImpact: { kind: 'income_pause', durationMonths: 6 } } }],
  }, { branchId: 'b1' });
  const r = branch.simulationResult;
  for (let m = 10; m <= 15; m++) assert.equal(r.months[m - 1].effectiveIncome, 0, `第${m}月`);
  assert.equal(r.months[15].effectiveIncome, 10000);
  assert.equal(r.totals.finalSavings, 20000 + 30 * 10000 - 36 * 6000);
  assert.deepEqual(branch.simulationResult.months.slice(0, 9), OD.simulateRoute(base).months.slice(0, 9));
});

test('必测7补充：无任何修改的分支与旧版字段路线逐月等价', () => {
  const base = baseRoute({
    incomeGrowthRate: 0.06,
    unemploymentEvents: [{ startMonth: 12, durationMonths: 2 }],
    majorExpenses: [{ month: 20, amount: 15000, label: '购车' }],
  });
  const original = OD.simulateRoute(base);
  const branch = W.createScenarioBranch(base, SPEC, { branchId: 'b1' });
  assert.deepEqual(branch.simulationResult.months, original.months);
  assert.deepEqual(branch.simulationResult.totals, original.totals);
  // 分支为 JSON 规范化形态；引擎原始时间线含显式 undefined 键，规范化后对比
  assert.deepEqual(branch.simulationResult.eventTimeline, JSON.parse(JSON.stringify(original.eventTimeline)));
  assert.equal(W.firstDivergenceMonth(original, branch.simulationResult), null);
  assert.deepEqual(branch.modifiedParameters, []);
  assert.deepEqual(branch.modifiedEvents, []);
});

// ---------- 必测 8：分支数据可以正常展示在比较面板 ----------

test('必测8：compareScenarioBranch 输出完整对比数据且差异数值正确', () => {
  const base = baseRoute();
  const branch = W.createScenarioBranch(base, {
    branchName: '少花1000',
    parameterChanges: [{ parameter: 'monthlyExpense', value: 5000 }],
  }, { branchId: 'b1' });
  const cmp = W.compareScenarioBranch(branch);
  assert.equal(cmp.comparison.resultA.routeName, '原始路线');
  assert.equal(cmp.comparison.resultB.routeName, '少花1000');
  assert.equal(cmp.comparison.differences.finalSavings, -36000);
  assert.equal(cmp.comparison.differences.totalExpense, 36000);
  assert.equal(cmp.comparison.differences.totalIncome, 0);
  assert.equal(cmp.comparison.differences.minBalance, -1000);
  assert.ok(cmp.comparison.riskComparison.routeA);
  assert.ok(Array.isArray(cmp.comparison.prosCons.routeA));
  assert.equal(cmp.firstDivergenceMonth, 1);

  const summaries = W.describeBranchChanges(branch);
  assert.equal(summaries.length, 1);
  assert.match(summaries[0], /每月生活支出/);
  assert.match(summaries[0], /第 1 月/);
});

test('必测8补充：增长率修改的分歧月是首次调薪月（第13月）', () => {
  const base = baseRoute({ incomeGrowthRate: 0.05 });
  const branch = W.createScenarioBranch(base, {
    branchName: '涨薪更快',
    parameterChanges: [{ parameter: 'incomeGrowthRate', value: 0.1 }],
  }, { branchId: 'b1' });
  const original = OD.simulateRoute(base);
  assert.deepEqual(branch.simulationResult.months.slice(0, 12), original.months.slice(0, 12));
  assert.equal(W.compareScenarioBranch(branch).firstDivergenceMonth, 13);
});

// ---------- 必测 9：刷新后按持久化机制正确恢复 ----------

test('必测9：BranchStore 持久化往返，恢复结果与原来逐字节一致', () => {
  const storage = fakeStorage();
  const store = new W.BranchStore(storage);
  const base = baseRoute({ incomeGrowthRate: 0.05 });
  const b1 = W.createScenarioBranch(base, { branchName: '分支1', description: '收入降20%', parameterChanges: [{ parameter: 'monthlyIncome', value: 8000 }] }, { branchId: 'b1', createdAt: '2026-11-23T00:00:00.000Z' });
  const b2 = W.createScenarioBranch(base, { branchName: '分支2', eventChanges: [{ op: 'add', event: ev('job_change', 18, { kind: 'job_change', newMonthlyIncome: 12000, gapMonths: 2 }) }] }, { branchId: 'b2', createdAt: '2026-11-23T00:00:01.000Z' });
  store.add(b1);
  store.add(b2);

  const restored = new W.BranchStore(storage);
  assert.equal(restored.restoreIssues.length, 0);
  assert.deepEqual(restored.list(), [b1, b2]);
  assert.deepEqual(restored.listByBase('route-a'), [b1, b2]);
  assert.deepEqual(restored.listByBase('route-x'), []);
  assert.deepEqual(restored.get('b2'), b2);
  assert.equal(restored.get('nope'), null);

  const persisted = JSON.parse(storage.getItem(W.BRANCH_STORAGE_KEY));
  assert.equal(persisted.length, 2);
  for (const item of persisted) assert.equal('simulationResult' in item, false, '持久化不应携带计算结果，恢复时必须重算');
});

test('必测9补充：存储的结果数字不被信任，恢复时一律重算', () => {
  const storage = fakeStorage();
  const base = baseRoute();
  const store = new W.BranchStore(storage);
  const b = W.createScenarioBranch(base, { branchName: '分支', parameterChanges: [{ parameter: 'monthlyIncome', value: 8000 }] }, { branchId: 'b1' });
  store.add(b);
  const persisted = JSON.parse(storage.getItem(W.BRANCH_STORAGE_KEY));
  persisted[0].simulationResult = { totals: { finalSavings: 999999999 } };
  storage.setItem(W.BRANCH_STORAGE_KEY, JSON.stringify(persisted));

  const restored = new W.BranchStore(storage);
  assert.equal(restored.get('b1').simulationResult.totals.finalSavings, b.simulationResult.totals.finalSavings);
});

test('必测9补充：损坏数据被丢弃且不影响其他分支', () => {
  const storage = fakeStorage();
  const store = new W.BranchStore(storage);
  const base = baseRoute();
  store.add(W.createScenarioBranch(base, SPEC, { branchId: 'good' }));
  const persisted = JSON.parse(storage.getItem(W.BRANCH_STORAGE_KEY));
  persisted.push({ branchId: 'bad', routeInput: { monthlyIncome: -1 } });
  storage.setItem(W.BRANCH_STORAGE_KEY, JSON.stringify(persisted));

  const restored = new W.BranchStore(storage);
  assert.equal(restored.list().length, 1);
  assert.equal(restored.list()[0].branchId, 'good');
  assert.equal(restored.restoreIssues.length, 1);

  storage.setItem(W.BRANCH_STORAGE_KEY, '{broken json');
  const broken = new W.BranchStore(storage);
  assert.equal(broken.list().length, 0);
  assert.equal(broken.restoreIssues.length, 1);
});

// ---------- 必测 10：不存在分支之间的数据引用污染 ----------

test('必测10：篡改分支/列表返回值不影响原路线、存储与其他分支', () => {
  const storage = fakeStorage();
  const store = new W.BranchStore(storage);
  const base = baseRoute();
  const specEvent = ev('job_change', 18, { kind: 'job_change', newMonthlyIncome: 12000, gapMonths: 2 });
  const b1 = W.createScenarioBranch(base, { branchName: '分支1', eventChanges: [{ op: 'add', event: specEvent }] }, { branchId: 'b1' });
  const b2 = W.createScenarioBranch(base, { branchName: '分支2', parameterChanges: [{ parameter: 'monthlyIncome', value: 8000 }] }, { branchId: 'b2' });
  store.add(b1);
  store.add(b2);

  specEvent.financialImpact.newMonthlyIncome = 1;
  b1.routeInput.monthlyIncome = 1;
  b1.baseRouteInput.monthlyIncome = 2;
  b1.simulationResult.months[0].closingSavings = -999;
  assert.equal(base.monthlyIncome, 10000);
  assert.equal(store.get('b1').routeInput.monthlyIncome, 10000);
  assert.equal(store.get('b1').baseRouteInput.monthlyIncome, 10000);
  assert.equal(store.get('b1').simulationResult.months[19].effectiveIncome, 12000);

  const list = store.list();
  list[0].routeInput.monthlyExpense = 1;
  list[1].simulationResult.totals.finalSavings = 0;
  list.push({ branchId: 'fake' });
  assert.equal(store.get('b1').routeInput.monthlyExpense, 6000);
  assert.deepEqual(store.get('b2').simulationResult, b2.simulationResult);
  assert.equal(store.list().length, 2);

  const got = store.get('b2');
  got.routeInput.initialSavings = 0;
  assert.equal(store.get('b2').routeInput.initialSavings, 20000);
});

// ---------- 补充：diffEvents / 校验 / 边界 ----------

test('diffEvents：自动识别增/改/删，且不受对象键顺序影响', () => {
  const e1 = ev('promotion', 6, { kind: 'income_change', newMonthlyIncome: 12000 });
  const e2 = ev('major_purchase', 20, { kind: 'one_time_expense', amount: 30000 });
  const baseEvents = [e1, e2];

  const reordered = { title: e1.title, month: e1.month, financialImpact: e1.financialImpact, eventType: e1.eventType, eventId: e1.eventId };
  assert.deepEqual(W.diffEvents(baseEvents, [reordered, e2]), [], '键顺序不同但内容相同不应视为修改');

  const added = ev('relocation', 12, { kind: 'one_time_expense', amount: 8000 });
  const edited = [{ ...e1, month: 8 }, added];
  const diff = W.diffEvents(baseEvents, edited);
  assert.equal(diff.length, 3);
  assert.deepEqual(diff.find((d) => d.op === 'modify').event.month, 8);
  assert.equal(diff.find((d) => d.op === 'add').event.eventId, added.eventId);
  assert.equal(diff.find((d) => d.op === 'remove').eventId, e2.eventId);

  const branch = W.createScenarioBranch(baseRoute({ lifeEvents: baseEvents }), { branchName: 'diff分支', eventChanges: diff }, { branchId: 'b1' });
  assert.equal(branch.modifiedEvents.length, 3);
  assert.equal(branch.simulationResult.months[7].effectiveIncome, 12000);
  assert.equal(branch.simulationResult.months[11].extraExpense, 8000);
  assert.equal(branch.simulationResult.months[19].extraExpense, 0);
});

test('非法修改被拦截：未知参数 / 未知事件 id / 重复 id / 非法金额 / 空分支名', () => {
  const base = baseRoute();
  assert.throws(() => W.createScenarioBranch(base, { branchName: 'x', parameterChanges: [{ parameter: 'city', value: 1 }] }), W.WhatIfError);
  assert.throws(() => W.createScenarioBranch(base, { branchName: 'x', parameterChanges: [{ parameter: 'monthlyIncome', value: NaN }] }), W.WhatIfError);
  assert.throws(() => W.createScenarioBranch(base, { branchName: 'x', eventChanges: [{ op: 'modify', eventId: 'nope', event: {} }] }), W.WhatIfError);
  assert.throws(() => W.createScenarioBranch(base, { branchName: 'x', eventChanges: [{ op: 'remove', eventId: 'nope' }] }), W.WhatIfError);
  const e = ev('promotion', 6, { kind: 'income_change', newMonthlyIncome: 12000 });
  assert.throws(() => W.createScenarioBranch(baseRoute({ lifeEvents: [e] }), { branchName: 'x', eventChanges: [{ op: 'add', event: e }] }), W.WhatIfError);
  assert.throws(() => W.createScenarioBranch(base, { branchName: 'x', parameterChanges: [{ parameter: 'monthlyIncome', value: -5 }] }), OD.RouteInputError);
  assert.throws(() => W.createScenarioBranch(base, { branchName: '  ' }), W.WhatIfError);
  assert.throws(() => W.createScenarioBranch({ ...base, monthlyIncome: -1 }, SPEC), OD.RouteInputError);
});

test('BranchStore：重复 add 抛错；无存储环境降级为内存态', () => {
  const store = new W.BranchStore(fakeStorage());
  const b = W.createScenarioBranch(baseRoute(), SPEC, { branchId: 'b1' });
  store.add(b);
  assert.throws(() => store.add(b), W.WhatIfError);
  const memStore = new W.BranchStore(null);
  memStore.add(W.createScenarioBranch(baseRoute(), SPEC, { branchId: 'm1' }));
  assert.equal(memStore.list().length, 1);
});

test('事件删除分支：删除原路线事件后对应影响消失，之前月份不变', () => {
  const e = ev('major_purchase', 12, { kind: 'one_time_expense', amount: 50000 });
  const base = baseRoute({ lifeEvents: [e] });
  const original = OD.simulateRoute(base);
  const branch = W.createScenarioBranch(base, { branchName: '不买', eventChanges: [{ op: 'remove', eventId: e.eventId }] }, { branchId: 'b1' });
  assert.deepEqual(branch.simulationResult.months.slice(0, 11), original.months.slice(0, 11));
  assert.equal(branch.simulationResult.months[11].extraExpense, 0);
  assert.equal(branch.simulationResult.totals.finalSavings, r2(original.totals.finalSavings + 50000));
  assert.equal(branch.modifiedEvents[0].op, 'remove');
  assert.equal(branch.modifiedEvents[0].after, undefined);
});