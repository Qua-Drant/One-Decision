import { test } from 'node:test';
import assert from 'node:assert/strict';
import '../dist/decision-engine.js';
import '../dist/decision-ui.js';

const OD = globalThis.OneDecision;
const AI = globalThis.OneDecisionUI.ai;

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

function proposal(overrides = {}) {
  return {
    branchName: '少花1000',
    description: '每月少花1000元',
    parameterChanges: [{ parameter: 'monthlyExpense', value: 5000 }],
    eventChanges: [],
    assumptions: [],
    explanation: '把「每月少花1000」映射为月生活支出 6000→5000。',
    ...overrides,
  };
}

test('合法参数提议：通过校验并产出可模拟的预览输入', () => {
  const base = baseRoute();
  const r = AI.validateWhatIfProposal(proposal(), base);
  assert.equal(r.valid, true);
  assert.equal(r.errors.length, 0);
  assert.equal(r.proposal.branchName, '少花1000');
  assert.equal(r.previewInput.monthlyExpense, 5000);
  assert.equal(r.previewInput.routeId, 'whatif-preview');
  assert.equal(base.monthlyExpense, 6000, '原路线不被改动');
  const result = OD.simulateRoute(r.previewInput);
  assert.equal(result.totals.finalSavings, 20000 + 36 * 10000 - 36 * 5000);
});

test('合法事件提议：第二年跳槽 → 第13月起事件生效，前12个月不变', () => {
  const base = baseRoute();
  const event = {
    eventId: 'whatif-job-change',
    eventType: 'job_change',
    month: 13,
    title: '第二年跳槽',
    financialImpact: { kind: 'job_change', newMonthlyIncome: 12000, gapMonths: 2 },
  };
  const r = AI.validateWhatIfProposal(proposal({ branchName: '第二年跳槽', parameterChanges: [], eventChanges: [{ op: 'add', event }] }), base);
  assert.equal(r.valid, true);
  const original = OD.simulateRoute(base);
  const preview = OD.simulateRoute(r.previewInput);
  assert.deepEqual(preview.months.slice(0, 12), original.months.slice(0, 12));
  assert.equal(preview.months[12].effectiveIncome, 0);
  assert.equal(preview.months[14].effectiveIncome, 12000);
});

test('modify / remove 引用原路线真实 eventId 才可通过', () => {
  const e = { eventId: 'ev-1', eventType: 'major_purchase', month: 18, title: '购车', financialImpact: { kind: 'one_time_expense', amount: 30000 } };
  const base = baseRoute({ lifeEvents: [e] });

  const mod = AI.validateWhatIfProposal(proposal({
    parameterChanges: [],
    eventChanges: [{ op: 'modify', eventId: 'ev-1', event: { ...e, financialImpact: { kind: 'one_time_expense', amount: 10000 } } }],
  }), base);
  assert.equal(mod.valid, true);
  assert.equal(OD.simulateRoute(mod.previewInput).months[17].extraExpense, 10000);

  const del = AI.validateWhatIfProposal(proposal({ parameterChanges: [], eventChanges: [{ op: 'remove', eventId: 'ev-1' }] }), base);
  assert.equal(del.valid, true);
  assert.equal(OD.simulateRoute(del.previewInput).months[17].extraExpense, 0);

  const badMod = AI.validateWhatIfProposal(proposal({ parameterChanges: [], eventChanges: [{ op: 'modify', eventId: 'ghost', event: e }] }), base);
  assert.equal(badMod.valid, false);
  assert.equal(badMod.previewInput, null);
  assert.match(badMod.errors.join('\n'), /找不到要修改的事件/);

  const badDel = AI.validateWhatIfProposal(proposal({ parameterChanges: [], eventChanges: [{ op: 'remove', eventId: 'ghost' }] }), base);
  assert.equal(badDel.valid, false);
});

test('modify 保留原 eventId（即使 AI 给了新 id）', () => {
  const e = { eventId: 'ev-1', eventType: 'promotion', month: 6, title: '升职', financialImpact: { kind: 'income_change', newMonthlyIncome: 12000 } };
  const base = baseRoute({ lifeEvents: [e] });
  const r = AI.validateWhatIfProposal(proposal({
    parameterChanges: [],
    eventChanges: [{ op: 'modify', eventId: 'ev-1', event: { ...e, eventId: 'renamed', month: 8 } }],
  }), base);
  assert.equal(r.valid, true);
  assert.equal(r.previewInput.lifeEvents[0].eventId, 'ev-1');
  assert.equal(r.previewInput.lifeEvents[0].month, 8);
});

test('非法提议被拦截：未知参数 / NaN / 负金额 / 缺分支名 / 非对象', () => {
  const base = baseRoute();
  const cases = [
    proposal({ parameterChanges: [{ parameter: 'city', value: 1 }] }),
    proposal({ parameterChanges: [{ parameter: 'monthlyIncome', value: NaN }] }),
    proposal({ parameterChanges: [], eventChanges: [{ op: 'add', event: { eventId: 'whatif-x', eventType: 'major_purchase', month: 10, title: '坏支出', financialImpact: { kind: 'one_time_expense', amount: -5 } } }] }),
    proposal({ branchName: '  ' }),
    proposal({ eventChanges: [{ op: 'explode', eventId: 'ev-1' }] }),
    'not an object',
    42,
  ];
  for (const c of cases) {
    const r = AI.validateWhatIfProposal(c, base);
    assert.equal(r.valid, false, JSON.stringify(c));
    assert.equal(r.proposal, null);
    assert.equal(r.previewInput, null);
    assert.ok(r.errors.length > 0);
  }
});

test('JSON 字符串提议可解析；原路线无效时直接拒绝', () => {
  const base = baseRoute();
  const r = AI.validateWhatIfProposal(JSON.stringify(proposal()), base);
  assert.equal(r.valid, true);
  const badBase = AI.validateWhatIfProposal(proposal(), baseRoute({ monthlyIncome: -1 }));
  assert.equal(badBase.valid, false);
  assert.match(badBase.errors[0], /原路线输入无效/);
  const broken = AI.validateWhatIfProposal('{bad json', base);
  assert.equal(broken.valid, false);
});

test('空提议通过但给出警告；AI 夹带的计算结果字段被忽略', () => {
  const base = baseRoute();
  const empty = AI.validateWhatIfProposal(proposal({ parameterChanges: [], eventChanges: [] }), base);
  assert.equal(empty.valid, true);
  assert.ok(empty.warnings.some((w) => /未包含任何修改/.test(w)));

  const sneaky = AI.validateWhatIfProposal({ ...proposal(), simulationResult: { totals: { finalSavings: 999999999 } }, finalSavings: 999999999 }, base);
  assert.equal(sneaky.valid, true);
  assert.equal('simulationResult' in sneaky.proposal, false);
  assert.equal('finalSavings' in sneaky.proposal, false);
  assert.equal(OD.simulateRoute(sneaky.previewInput).totals.finalSavings, 20000 + 36 * 10000 - 36 * 5000);
});

test('assumptions / explanation / description 缺省安全，警告透传', () => {
  const base = baseRoute({ monthlyExpense: 0 });
  const r = AI.validateWhatIfProposal({ branchName: 'x', parameterChanges: [{ parameter: 'monthlyIncome', value: 8000 }] }, base);
  assert.equal(r.valid, true);
  assert.deepEqual(r.proposal.assumptions, []);
  assert.equal(r.proposal.explanation, '');
  assert.ok(r.warnings.some((w) => /安全缓冲/.test(w)), '月支出为0的引擎警告应透传');
  assert.equal(typeof AI.proposeWhatIfChanges, 'function');
});