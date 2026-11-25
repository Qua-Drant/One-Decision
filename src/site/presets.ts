import type { RouteInput } from '../types';

export interface Preset {
  id: string;
  label: string;
  shortName: string;
  tagline: string;
  routes: [RouteInput, RouteInput];
}

function blank(side: 'a' | 'b', name: string): RouteInput {
  return {
    routeId: `route-${side}`,
    routeName: name,
    city: '我的城市',
    occupation: '我的职业',
    initialSavings: 20_000,
    monthlyIncome: 8_000,
    monthlyExpense: 4_500,
    incomeGrowthRate: 0.03,
    savingsYieldRate: 0.022,
    debtInterestRate: 0.08,
    expenseInflationRate: 0.02,
    annualBonusMonths: 1,
    unemploymentEvents: [],
    majorExpenses: [],
    lifeEvents: [],
  };
}

export function buildPresets(): Preset[] {
  const campus: [RouteInput, RouteInput] = [
    {
      ...blank('a', '一线大厂·产品岗'),
      city: '深圳',
      occupation: '互联网产品经理',
      initialSavings: 60_000,
      monthlyIncome: 19_000,
      monthlyExpense: 11_500,
      incomeGrowthRate: 0.06,
      savingsYieldRate: 0.022,
      debtInterestRate: 0.08,
      expenseInflationRate: 0.025,
      annualBonusMonths: 2.5,
      lifeEvents: [
        {
          eventId: 'campus-a-promotion-10', eventType: 'promotion', month: 10,
          title: '晋升骨干产品经理', description: '晋升后承担核心产品线，税后月薪上调。',
          financialImpact: { kind: 'income_change', newMonthlyIncome: 22_000 },
        },
        {
          eventId: 'campus-a-job-change-19', eventType: 'job_change', month: 19,
          title: '业务调整·跳槽空窗', description: '业务线收缩，换工作前有两个月空窗。',
          financialImpact: { kind: 'job_change', newMonthlyIncome: 24_500, gapMonths: 2 },
        },
        {
          eventId: 'campus-a-rent-26', eventType: 'rent_change', month: 26,
          title: '房租续约上调', description: '通勤距离缩短，但住房成本增加。',
          financialImpact: { kind: 'expense_change', newMonthlyExpense: 12_800 },
          parameters: { reason: '续约' },
        },
        {
          eventId: 'campus-a-medical-31', eventType: 'medical_expense', month: 31,
          title: '加班体检与医疗自费', description: '高强度工作后的检查与自费治疗。',
          financialImpact: { kind: 'one_time_expense', amount: 12_000 },
        },
      ],
    },
    {
      ...blank('b', '省会体制内·考公上岸'),
      city: '武汉',
      occupation: '省直公务员',
      initialSavings: 60_000,
      monthlyIncome: 8_500,
      monthlyExpense: 4_200,
      incomeGrowthRate: 0.04,
      savingsYieldRate: 0.022,
      debtInterestRate: 0.08,
      expenseInflationRate: 0.02,
      annualBonusMonths: 3.5,
      lifeEvents: [
        {
          eventId: 'campus-b-relocation-1', eventType: 'relocation', month: 1,
          title: '返乡武汉安顿', description: '搬回武汉，支付押金与安置费用。',
          financialImpact: { kind: 'one_time_expense', amount: 5_000 },
        },
        {
          eventId: 'campus-b-prep-2', eventType: 'civil_prep', month: 2,
          title: '半年冲刺备考', description: '兼职维持基本生活，同时准备省考。',
          financialImpact: { kind: 'exam_prep', monthlyIncome: 1_500, prepCostPerMonth: 1_000 },
          parameters: { target: '省考' },
        },
        {
          eventId: 'campus-b-success-8', eventType: 'civil_success', month: 8,
          title: '省考成功上岸入职', description: '进入省直单位，收入转为稳定税后工资。',
          financialImpact: { kind: 'income_change', newMonthlyIncome: 8_800 },
        },
        {
          eventId: 'campus-b-raise-20', eventType: 'pay_raise', month: 20,
          title: '转正定级调薪', description: '转正与职级评定后调整待遇。',
          financialImpact: { kind: 'income_change', newMonthlyIncome: 10_200 },
        },
        {
          eventId: 'campus-b-car-30', eventType: 'major_purchase', month: 30,
          title: '购置家用代步车首付', description: '为通勤购置家用代步车，支付首付。',
          financialImpact: { kind: 'one_time_expense', amount: 25_000 },
        },
      ],
    },
  ];

  const study: [RouteInput, RouteInput] = [
    {
      ...blank('a', '直接工作·先攒经验'),
      city: '杭州',
      occupation: '运营专员',
      initialSavings: 30_000,
      monthlyIncome: 10_500,
      monthlyExpense: 6_000,
      incomeGrowthRate: 0.06,
      savingsYieldRate: 0.022,
      debtInterestRate: 0.08,
      expenseInflationRate: 0.025,
      annualBonusMonths: 1.5,
      lifeEvents: [
        {
          eventId: 'study-a-promotion-18', eventType: 'promotion', month: 18,
          title: '升任高级运营', description: '独立负责项目后获得晋升。',
          financialImpact: { kind: 'income_change', newMonthlyIncome: 13_500 },
        },
        {
          eventId: 'study-a-rent-24', eventType: 'rent_change', month: 24,
          title: '改善租房', description: '更换更安静、通勤更便利的住处。',
          financialImpact: { kind: 'expense_change', newMonthlyExpense: 6_800 },
          parameters: { reason: '改善居住' },
        },
      ],
    },
    {
      ...blank('b', '脱产考研·学历跃升'),
      city: '南京',
      occupation: '硕士研究生',
      initialSavings: 50_000,
      monthlyIncome: 0,
      monthlyExpense: 3_000,
      incomeGrowthRate: 0.06,
      savingsYieldRate: 0.022,
      debtInterestRate: 0.08,
      expenseInflationRate: 0.02,
      annualBonusMonths: 2,
      lifeEvents: [
        {
          eventId: 'study-b-prep-1', eventType: 'postgrad_prep', month: 1,
          title: '脱产备考 9 个月', description: '兼职收入与备考支出并行，为考研集中准备。',
          financialImpact: { kind: 'exam_prep', monthlyIncome: 1_000, prepCostPerMonth: 1_200 },
          parameters: { target: '硕士研究生' },
        },
        {
          eventId: 'study-b-success-10', eventType: 'postgrad_success', month: 10,
          title: '考研上岸入学', description: '进入研究生阶段，领取补贴并支付学费。',
          financialImpact: { kind: 'income_change', newMonthlyIncome: 3_000, oneTimeCost: 10_000 },
          parameters: { school: '南京高校' },
        },
        {
          eventId: 'study-b-intern-22', eventType: 'job_start', month: 22,
          title: '研二企业实习补贴', description: '进入企业实习，开始获得更高的补贴收入。',
          financialImpact: { kind: 'income_change', newMonthlyIncome: 6_500 },
        },
        {
          eventId: 'study-b-job-32', eventType: 'promotion', month: 32,
          title: '秋招提前批高薪入职', description: '毕业前拿到正式岗位 offer。',
          financialImpact: { kind: 'income_change', newMonthlyIncome: 20_000 },
        },
      ],
    },
  ];

  const sprint: [RouteInput, RouteInput] = [
    {
      ...blank('a', '高薪冲刺·一线大厂'),
      city: '北京',
      occupation: '后端工程师',
      initialSavings: 60_000,
      monthlyIncome: 24_000,
      monthlyExpense: 13_500,
      incomeGrowthRate: 0.07,
      savingsYieldRate: 0.022,
      debtInterestRate: 0.08,
      expenseInflationRate: 0.025,
      annualBonusMonths: 2.5,
      lifeEvents: [
        {
          eventId: 'sprint-a-cut-22', eventType: 'pay_cut', month: 22,
          title: '行业周期降薪收缩', description: '行业收缩后下调薪酬，工作强度仍然很高。',
          financialImpact: { kind: 'income_change', newMonthlyIncome: 21_000 },
        },
        {
          eventId: 'sprint-a-medical-28', eventType: 'medical_expense', month: 28,
          title: '运动与健康理疗', description: '长期伏案后的康复与理疗支出。',
          financialImpact: { kind: 'one_time_expense', amount: 10_000 },
        },
      ],
    },
    {
      ...blank('b', '自由职业·独立顾问'),
      city: '成都',
      occupation: '独立产品顾问',
      initialSavings: 60_000,
      monthlyIncome: 15_000,
      monthlyExpense: 6_500,
      incomeGrowthRate: 0.09,
      savingsYieldRate: 0.022,
      debtInterestRate: 0.08,
      expenseInflationRate: 0.02,
      annualBonusMonths: 0,
      lifeEvents: [
        {
          eventId: 'sprint-b-gap-9', eventType: 'unemployment', month: 9,
          title: '项目淡季空窗', description: '两个项目交接期间没有稳定收入。',
          financialImpact: { kind: 'income_pause', durationMonths: 2 },
        },
        {
          eventId: 'sprint-b-reemployment-11', eventType: 'reemployment', month: 11,
          title: '签约长期大客户', description: '签订长期顾问合约，月收入提升但支出自理。',
          financialImpact: { kind: 'income_resume', monthlyIncome: 19_500 },
          parameters: { occupation: '独立顾问' },
        },
        {
          eventId: 'sprint-b-equipment-24', eventType: 'major_purchase', month: 24,
          title: '升级工作站与设备', description: '更新生产工具与办公设备。',
          financialImpact: { kind: 'one_time_expense', amount: 18_000 },
        },
      ],
    },
  ];

  const custom: [RouteInput, RouteInput] = [blank('a', '我的选择 A'), blank('b', '我的选择 B')];

  return [
    { id: 'campus', shortName: '大厂 vs 体制内', label: '一线大厂 vs 省会体制内', tagline: '高薪高耗波动 vs 稳健低耗安稳', routes: campus },
    { id: 'study', shortName: '工作 vs 考研', label: '直接工作 vs 脱产考研', tagline: '先攒现金流 vs 读研蓄力跃升', routes: study },
    { id: 'sprint', shortName: '大厂 vs 自由职业', label: '高薪大厂 vs 自由职业', tagline: '确定性高薪 vs 低耗高弹性', routes: sprint },
    { id: 'custom', shortName: '', label: '空白自定义', tagline: '填入你的真实数字', routes: custom },
  ];
}
