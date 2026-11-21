import type { RouteInput } from './types';

/**
 * 演示数据为虚构情景，金额与增长率仅为说明算法用途，
 * 不代表任何真实就业市场或薪酬统计。
 */
export const EXAMPLE_ROUTES: [RouteInput, RouteInput] = [
  {
    routeId: 'route-a',
    routeName: '深圳·互联网大厂',
    city: '深圳',
    occupation: '互联网产品经理',
    initialSavings: 80_000,
    monthlyIncome: 22_000,
    monthlyExpense: 12_000,
    incomeGrowthRate: 0.08,
    unemploymentEvents: [{ startMonth: 19, durationMonths: 4, reason: '行业裁员（虚构）' }],
    majorExpenses: [
      { month: 6, amount: 60_000, label: '购房首付储备（虚构）' },
      { month: 30, amount: 30_000, label: '进修学费（虚构）' },
    ],
  },
  {
    routeId: 'route-b',
    routeName: '长沙·国企稳定岗',
    city: '长沙',
    occupation: '国企职能岗',
    initialSavings: 80_000,
    monthlyIncome: 11_000,
    monthlyExpense: 7_500,
    incomeGrowthRate: 0.03,
    unemploymentEvents: [],
    majorExpenses: [{ month: 12, amount: 40_000, label: '购车（虚构）' }],
  },
];
