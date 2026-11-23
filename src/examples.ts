import type { RouteInput } from './types';

/**
 * 演示数据为虚构情景，金额、事件与增长率仅为说明算法用途，
 * 不代表任何真实就业市场、薪酬统计或考试结果概率。
 * 路线 A：留在深圳做互联网产品经理；路线 B：回广州准备公务员考试。
 */
export const EXAMPLE_ROUTES: [RouteInput, RouteInput] = [
  {
    routeId: 'route-a',
    routeName: '深圳·互联网产品经理',
    city: '深圳',
    occupation: '互联网产品经理',
    initialSavings: 80_000,
    monthlyIncome: 22_000,
    monthlyExpense: 12_000,
    incomeGrowthRate: 0.08,
    unemploymentEvents: [],
    majorExpenses: [],
    lifeEvents: [
      {
        eventId: 'a-promotion-6',
        eventType: 'promotion',
        month: 6,
        title: '晋升高级产品经理（虚构）',
        description: '绩效达标后晋升，月收入上调。',
        financialImpact: { kind: 'income_change', newMonthlyIncome: 26_000 },
        parameters: { note: '虚构演示情景' },
      },
      {
        eventId: 'a-jobchange-18',
        eventType: 'job_change',
        month: 18,
        title: '跳槽到新公司（虚构）',
        description: '接受更高报价，但入职前有 2 个月求职空窗。',
        financialImpact: { kind: 'job_change', newMonthlyIncome: 30_000, gapMonths: 2 },
        parameters: { employer: '虚构公司' },
      },
      {
        eventId: 'a-medical-24',
        eventType: 'medical_expense',
        month: 24,
        title: '突发医疗支出（虚构）',
        description: '一次性住院自费部分。',
        financialImpact: { kind: 'one_time_expense', amount: 15_000 },
      },
      {
        eventId: 'a-rent-30',
        eventType: 'rent_change',
        month: 30,
        title: '换租更大住房（虚构）',
        description: '租金上调，后续每月生活支出增加。',
        financialImpact: { kind: 'expense_change', newMonthlyExpense: 13_500 },
      },
    ],
  },
  {
    routeId: 'route-b',
    routeName: '广州·考公路线',
    city: '广州',
    occupation: '公务员备考',
    initialSavings: 60_000,
    monthlyIncome: 9_000,
    monthlyExpense: 7_000,
    incomeGrowthRate: 0.03,
    unemploymentEvents: [],
    majorExpenses: [],
    lifeEvents: [
      {
        eventId: 'b-migrate-1',
        eventType: 'city_migration',
        month: 1,
        title: '从深圳搬回广州（虚构）',
        description: '一次性搬迁安置费用，此后按广州生活成本模拟。',
        financialImpact: { kind: 'expense_change', newMonthlyExpense: 5_500, oneTimeCost: 8_000 },
        parameters: { newCity: '广州' },
      },
      {
        eventId: 'b-prep-2',
        eventType: 'civil_prep',
        month: 2,
        title: '辞职全职备考公务员（虚构）',
        description: '备考期无工资收入（用户设定），每月备考成本 1500 元。',
        financialImpact: { kind: 'exam_prep', monthlyIncome: 0, prepCostPerMonth: 1_500 },
        parameters: { target: '虚构岗位' },
      },
      {
        eventId: 'b-success-14',
        eventType: 'civil_success',
        month: 14,
        title: '考公成功入职（虚构）',
        description: '情景设定为成功上岸，开始公务员阶段。',
        financialImpact: { kind: 'income_change', newMonthlyIncome: 8_500 },
      },
      {
        eventId: 'b-raise-20',
        eventType: 'pay_raise',
        month: 20,
        title: '职级晋升加薪（虚构）',
        description: '职级并行调整，月收入上调。',
        financialImpact: { kind: 'income_change', newMonthlyIncome: 9_500 },
      },
      {
        eventId: 'b-car-28',
        eventType: 'major_purchase',
        month: 28,
        title: '购车（虚构）',
        description: '一次性大额消费。',
        financialImpact: { kind: 'one_time_expense', amount: 30_000 },
      },
    ],
  },
];