import { test } from 'node:test';
import assert from 'node:assert/strict';
import '../dist/decision-engine.js';
import '../dist/decision-ui.js';

const OD = globalThis.OneDecision;
const AI = globalThis.OneDecisionUI.ai;

function field(value, source = 'stated', basis = '用户原文') {
  return { value, source, basis };
}

function profile(overrides = {}) {
  return {
    age: field(22),
    educationStage: field('本科应届'),
    currentCity: field('深圳'),
    currentOccupation: field('应届毕业生'),
    jobOffers: { value: ['深圳产品经理，税后15000/月'], source: 'stated', basis: '原文' },
    savings: field(20000),
    monthlyIncome: field(15000),
    monthlyExpense: field(6000, 'inferred', '按深圳合租估算'),
    riskPreference: field(null, 'unknown', '原文未提及'),
    horizonMonths: field(36, 'inferred', '系统固定跨度'),
    ...overrides,
  };
}

function route(overrides = {}) {
  return {
    routeId: 'route-a',
    routeName: '深圳产品经理',
    city: '深圳',
    occupation: '产品经理',
    initialSavings: 20000,
    monthlyIncome: 15000,
    monthlyExpense: 6000,
    incomeGrowthRate: 0.05,
    events: [
      {
        eventId: 'a-pay-raise',
        eventType: 'pay_raise',
        month: 12,
        title: '年度调薪',
        financialImpact: { kind: 'income_change', newMonthlyIncome: 16500 },
      },
    ],
    assumptions: ['月支出按深圳合租水平估计'],
    ...overrides,
  };
}

function routeB(overrides = {}) {
  return route({
    routeId: 'route-b',
    routeName: '广州考公',
    city: '广州',
    occupation: '公务员备考',
    monthlyIncome: 0,
    monthlyExpense: 4500,
    incomeGrowthRate: 0,
    events: [
      {
        eventId: 'b-prep',
        eventType: 'civil_prep',
        month: 1,
        title: '全职备考',
        description: '情景假设：全职备考，无收入',
        financialImpact: { kind: 'exam_prep', monthlyIncome: 0, prepCostPerMonth: 500 },
      },
      {
        eventId: 'b-fail',
        eventType: 'civil_failure',
        month: 12,
        title: '首次未上岸（情景假设，非必然）',
        financialImpact: { kind: 'exam_failure', plan: 'work', newMonthlyIncome: 8000 },
      },
    ],
    assumptions: ['考试结果不确定，此处按失败后转就业情景模拟'],
    ...overrides,
  });
}

function response(overrides = {}) {
  return {
    userProfile: profile(),
    decisionContext: { dilemma: '留深圳做产品经理还是回广州考公', options: ['深圳产品经理', '广州考公'] },
    routeA: route(),
    routeB: routeB(),
    missingInformation: ['家庭是否提供经济支持'],
    assumptions: ['月生活支出为估计值'],
    clarificationQuestions: [],
    ...overrides,
  };
}

test('合法完整响应：通过校验，两条路线可直接进入引擎计算', () => {
  const r = AI.validateAIResponse(response());
  assert.equal(r.valid, true, r.errors.join('\n'));
  assert.ok(r.routes);
  for (const input of r.routes) {
    assert.equal(OD.validateRouteInput(input).valid, true);
    const result = OD.simulateRoute(input);
    assert.equal(result.months.length, 36);
    assert.ok(Number.isFinite(result.totals.finalSavings));
  }
  const cmp = OD.compareRoutes(r.routes[0], r.routes[1]);
  assert.ok(Number.isFinite(cmp.differences.finalSavings));
});

test('分析阶段响应：路线为 null + 补充问题，合法但 routes 为 null', () => {
  const r = AI.validateAIResponse(response({
    routeA: null,
    routeB: null,
    clarificationQuestions: [{ id: 'q1', question: '每月生活成本多少？', why: '决定现金流', suggestedAnswers: ['约6000元'] }],
  }));
  assert.equal(r.valid, true, r.errors.join('\n'));
  assert.equal(r.routes, null);
  assert.equal(AI.generateClarificationQuestions(r.response).length, 1);
});

test('JSON 字符串输入可解析；坏 JSON 被拦截', () => {
  assert.equal(AI.validateAIResponse(JSON.stringify(response())).valid, true);
  const bad = AI.validateAIResponse('{oops');
  assert.equal(bad.valid, false);
  assert.equal(bad.routes, null);
  assert.match(bad.errors[0], /JSON/);
});

test('非对象 / 缺 userProfile / 缺 decisionContext 被拦截', () => {
  assert.equal(AI.validateAIResponse(null).valid, false);
  assert.equal(AI.validateAIResponse([]).valid, false);
  assert.equal(AI.validateAIResponse(42).valid, false);
  const noProfile = response();
  delete noProfile.userProfile;
  assert.equal(AI.validateAIResponse(noProfile).valid, false);
  const noCtx = response();
  delete noCtx.decisionContext;
  assert.equal(AI.validateAIResponse(noCtx).valid, false);
});

test('溯源约束：unknown 必须 value=null；stated/inferred 必须有值；source 枚举受限', () => {
  const fabricated = response({ userProfile: profile({ savings: field(999999, 'unknown', '猜的') }) });
  const r1 = AI.validateAIResponse(fabricated);
  assert.equal(r1.valid, false);
  assert.match(r1.errors.join('\n'), /unknown/);

  const emptyStated = response({ userProfile: profile({ age: field(null, 'stated') }) });
  assert.equal(AI.validateAIResponse(emptyStated).valid, false);

  const badSource = response({ userProfile: profile({ age: field(22, 'guessed') }) });
  assert.equal(AI.validateAIResponse(badSource).valid, false);

  const offersUnknownNonEmpty = response({ userProfile: profile({ jobOffers: { value: ['编造的offer'], source: 'unknown' } }) });
  assert.equal(AI.validateAIResponse(offersUnknownNonEmpty).valid, false);
});

test('非法事件类型 / kind 不匹配 / 越界月份 / 负金额：整份响应拦截，routes=null', () => {
  const cases = [
    route({ events: [{ eventId: 'x', eventType: 'win_lottery', month: 3, title: '中彩票', financialImpact: { kind: 'income_change', newMonthlyIncome: 1e6 } }] }),
    route({ events: [{ eventId: 'x', eventType: 'pay_raise', month: 3, title: '加薪', financialImpact: { kind: 'one_time_expense', amount: 100 } }] }),
    route({ events: [{ eventId: 'x', eventType: 'pay_raise', month: 37, title: '加薪', financialImpact: { kind: 'income_change', newMonthlyIncome: 16000 } }] }),
    route({ monthlyExpense: -1 }),
    route({ incomeGrowthRate: 5 }),
    route({ events: [{ eventId: 'x', eventType: 'civil_failure', month: 10, title: '失败', financialImpact: { kind: 'exam_failure', plan: 'work' } }] }),
  ];
  for (const badRoute of cases) {
    const r = AI.validateAIResponse(response({ routeA: badRoute }));
    assert.equal(r.valid, false, JSON.stringify(badRoute));
    assert.equal(r.routes, null);
    assert.ok(r.errors.length > 0);
  }
});

test('routeA/routeB 键缺失（undefined）被拦截；只有一条路线时 valid 但 routes=null 并警告', () => {
  const missing = response();
  delete missing.routeB;
  assert.equal(AI.validateAIResponse(missing).valid, false);

  const single = AI.validateAIResponse(response({ routeB: null }));
  assert.equal(single.valid, true);
  assert.equal(single.routes, null);
  assert.match(single.warnings.join('\n'), /一条路线/);
});

test('补充问题超过 3 个：警告且 generateClarificationQuestions 只取前 3', () => {
  const qs = [1, 2, 3, 4].map((i) => ({ id: `q${i}`, question: `问题${i}` }));
  const r = AI.validateAIResponse(response({ routeA: null, routeB: null, clarificationQuestions: qs }));
  assert.equal(r.valid, true);
  assert.match(r.warnings.join('\n'), /前 3/);
  assert.equal(AI.generateClarificationQuestions(r.response).length, 3);
});

test('问题条目缺 id/question、suggestedAnswers 非字符串数组被拦截', () => {
  const bad1 = response({ clarificationQuestions: [{ question: '没有id' }] });
  assert.equal(AI.validateAIResponse(bad1).valid, false);
  const bad2 = response({ clarificationQuestions: [{ id: 'q1', question: 'ok', suggestedAnswers: [1] }] });
  assert.equal(AI.validateAIResponse(bad2).valid, false);
});

test('mapAIRouteToRouteInput：事件原样进入 lifeEvents，旧版数组置空', () => {
  const input = AI.mapAIRouteToRouteInput(routeB());
  assert.deepEqual(input.unemploymentEvents, []);
  assert.deepEqual(input.majorExpenses, []);
  assert.equal(input.lifeEvents.length, 2);
  assert.equal(input.lifeEvents[0].eventType, 'civil_prep');
  assert.equal(OD.validateRouteInput(input).valid, true);
});

test('真实模型输出样例（analyze 阶段，路线 null）通过校验', () => {
  const sample = {
    userProfile: {
      age: { value: 22, source: 'stated', basis: '用户原文：我今年22岁' },
      educationStage: { value: '应届本科毕业', source: 'stated', basis: '原文：刚毕业' },
      currentCity: { value: null, source: 'unknown', basis: '原文未明确' },
      currentOccupation: { value: '应届毕业生', source: 'stated', basis: '原文' },
      jobOffers: { value: ['互联网公司产品经理（税后月薪15000元）'], source: 'stated', basis: '原文' },
      savings: { value: 20000, source: 'stated', basis: '原文：2万元存款' },
      monthlyIncome: { value: 15000, source: 'stated', basis: '原文' },
      monthlyExpense: { value: null, source: 'unknown', basis: '原文未给出' },
      riskPreference: { value: null, source: 'unknown', basis: '原文未表达' },
      horizonMonths: { value: 36, source: 'inferred', basis: '系统固定36个月' },
    },
    decisionContext: { dilemma: '接受产品经理Offer还是回广州考公', options: ['深圳产品经理', '广州考公'] },
    routeA: null,
    routeB: null,
    missingInformation: ['每月生活成本', '是否全职备考'],
    assumptions: ['模拟跨度固定为36个月'],
    clarificationQuestions: [
      { id: 'q1', question: '每月生活成本大概多少？', why: '直接决定现金流', suggestedAnswers: ['约6000元', '约8000元'] },
      { id: 'q2', question: '是否全职备考？', why: '决定备考期收入' },
    ],
  };
  const r = AI.validateAIResponse(sample);
  assert.equal(r.valid, true, r.errors.join('\n'));
  assert.equal(r.routes, null);
  assert.equal(r.response.userProfile.currentCity.source, 'unknown');
});