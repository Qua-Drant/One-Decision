import type { RouteInput } from '../types';
import { EXAMPLE_ROUTES } from './engine-api';

export interface Preset {
  id: string;
  label: string;
  shortName: string;
  tagline: string;
  routes: [RouteInput, RouteInput];
}

function clone<T>(x: T): T {
  return JSON.parse(JSON.stringify(x)) as T;
}

/** 演示剧本面向用户阅读：去掉「（虚构）」后缀与虚构字样，城市统一为真实感地名。 */
function polish(routes: [RouteInput, RouteInput]): [RouteInput, RouteInput] {
  for (const r of routes) {
    for (const e of r.lifeEvents ?? []) {
      e.title = e.title.replace(/（虚构）/g, '');
      e.description = (e.description ?? '').replace(/（虚构）/g, '');
      if (e.eventType === 'postgrad_success' && e.parameters?.school) {
        e.parameters.school = e.parameters.school.replace('虚构院校', '省城院校');
      }
    }
  }
  return routes;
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
    unemploymentEvents: [],
    majorExpenses: [],
    lifeEvents: [],
  };
}

/**
 * 4 个一键剧本模板：贴近毕业生 / 年轻人的真实抉择。
 * 全部为虚构演示参数，可直接改写为自己的真实情况；仍由真实引擎重算。
 */
export function buildPresets(): Preset[] {
  const campus = clone(EXAMPLE_ROUTES);
  campus[0].routeName = '一线大厂·产品岗';
  campus[1].routeName = '老家·考公上岸';
  campus[1].city = '武汉';

  const study: [RouteInput, RouteInput] = [
    {
      ...blank('a', '直接工作·攒经验'),
      city: '杭州',
      occupation: '运营专员',
      initialSavings: 30_000,
      monthlyIncome: 12_000,
      monthlyExpense: 6_500,
      incomeGrowthRate: 0.06,
    },
    {
      ...blank('b', '脱产考研·再出发'),
      city: '武汉',
      occupation: '备考学生',
      initialSavings: 60_000,
      monthlyIncome: 0,
      monthlyExpense: 3_500,
      incomeGrowthRate: 0,
      lifeEvents: [
        {
          eventId: 'b-prep-1',
          eventType: 'postgrad_prep',
          month: 1,
          title: '脱产备考（虚构）',
          description: '全职备考 14 个月，每月备考成本计入支出。',
          financialImpact: { kind: 'exam_prep', monthlyIncome: 0, prepCostPerMonth: 2_000 },
        },
        {
          eventId: 'b-success-15',
          eventType: 'postgrad_success',
          month: 15,
          title: '考研成功入学（虚构）',
          description: '第 15 月入学，读研补贴为设定值，不参与年度调薪。',
          financialImpact: { kind: 'income_change', newMonthlyIncome: 3_500, oneTimeCost: 8_000 },
          parameters: { school: '虚构院校' },
        },
      ],
    },
  ];

  const sprint: [RouteInput, RouteInput] = [
    {
      ...blank('a', '高薪冲刺·大厂'),
      city: '深圳',
      occupation: '后端工程师',
      initialSavings: 50_000,
      monthlyIncome: 26_000,
      monthlyExpense: 14_000,
      incomeGrowthRate: 0.12,
    },
    {
      ...blank('b', '自由职业·接单'),
      city: '大理',
      occupation: '独立顾问',
      initialSavings: 70_000,
      monthlyIncome: 16_000,
      monthlyExpense: 8_000,
      incomeGrowthRate: 0.1,
      lifeEvents: [
        {
          eventId: 'b-drought-10',
          eventType: 'unemployment',
          month: 10,
          title: '项目空窗（虚构）',
          description: '两个月没有稳定收入。',
          financialImpact: { kind: 'income_pause', durationMonths: 2 },
        },
        {
          eventId: 'b-recover-12',
          eventType: 'reemployment',
          month: 12,
          title: '接到长期合约（虚构）',
          description: '收入恢复并上调。',
          financialImpact: { kind: 'income_resume', monthlyIncome: 20_000 },
        },
      ],
    },
  ];

  const custom: [RouteInput, RouteInput] = [blank('a', '我的选择 A'), blank('b', '我的选择 B')];

  return [
    { id: 'campus', shortName: '大厂 vs 考公', label: '一线大厂 vs 老家考公', tagline: '高薪高压 vs 稳定上岸', routes: polish(campus) },
    { id: 'study', shortName: '工作 vs 考研', label: '直接工作 vs 脱产考研', tagline: '先攒钱 vs 先充电', routes: polish(study) },
    { id: 'sprint', shortName: '高薪 vs 自由职业', label: '高薪冲刺 vs 自由职业', tagline: '确定性高薪 vs 波动自由', routes: polish(sprint) },
    { id: 'custom', shortName: '', label: '空白自定义', tagline: '填入你的真实数字', routes: custom },
  ];
}