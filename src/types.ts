export const SIMULATION_MONTHS = 36;
export const RAISE_INTERVAL_MONTHS = 12;
export const SNAPSHOT_MONTHS = [12, 24, 36] as const;

export interface UnemploymentEventInput {
  /** 失业开始的月份，1-36，该月起收入归零 */
  startMonth: number;
  /** 失业持续月数（含 startMonth 当月），>=1；超出第 36 月的部分被截断 */
  durationMonths: number;
  reason?: string;
}

export interface MajorExpenseInput {
  /** 支出发生的月份，1-36 */
  month: number;
  /** 金额，人民币元，>0 */
  amount: number;
  label?: string;
}

export interface RouteInput {
  routeId: string;
  routeName: string;
  /** 仅用于展示，不参与计算 */
  city: string;
  /** 仅用于展示，不参与计算 */
  occupation: string;
  /** 第 0 月（模拟起点）存款，人民币元，>=0 */
  initialSavings: number;
  /** 税后月收入（全项目统一税后口径），人民币元，>=0 */
  monthlyIncome: number;
  /** 每月生活支出，人民币元，>=0 */
  monthlyExpense: number;
  /** 年度调薪幅度，0.05 = 每年涨 5%，在第 12/24 月末生效；范围 -0.9 到 1.0 */
  incomeGrowthRate: number;
  unemploymentEvents: UnemploymentEventInput[];
  majorExpenses: MajorExpenseInput[];
}

export interface MonthRecord {
  /** 月份序号，1-36 */
  month: number;
  openingSavings: number;
  /** 当月实际入账收入（失业期为 0） */
  effectiveIncome: number;
  /** 当月生活支出 */
  livingExpense: number;
  /** 当月大额支出合计 */
  extraExpense: number;
  closingSavings: number;
  unemployed: boolean;
  majorExpenseLabels: string[];
}

export type RiskEventType = 'unemployment' | 'negative_balance';

export interface RiskEvent {
  month: number;
  type: RiskEventType;
  severity: 'warning' | 'critical';
  message: string;
  /** 相关金额（人民币元）：negative_balance 为当月末缺口 */
  amount?: number;
}

export interface YearlySnapshot {
  atMonth: 12 | 24 | 36;
  savings: number;
  /** 第 1 月至 atMonth 累计 */
  cumulativeIncome: number;
  /** 第 1 月至 atMonth 累计（生活 + 大额） */
  cumulativeExpense: number;
  /** 存款可覆盖的生活支出月数；负存款记 0；月支出为 0 时为 null */
  safetyBufferMonths: number | null;
}

export interface RouteTotals {
  totalIncome: number;
  totalLivingExpense: number;
  totalExtraExpense: number;
  totalExpense: number;
  finalSavings: number;
  minBalance: { amount: number; atMonth: number };
}

export interface RouteResult {
  routeId: string;
  routeName: string;
  months: MonthRecord[];
  yearlySnapshots: YearlySnapshot[];
  totals: RouteTotals;
  /** 第 36 月末的安全缓冲月数 */
  safetyBufferMonths: number | null;
  riskEvents: RiskEvent[];
}

export interface ValidationResult {
  valid: boolean;
  errors: string[];
  warnings: string[];
}

export interface RouteRiskProfile {
  unemploymentMonths: number;
  negativeBalanceMonths: number;
  /** 首次现金转负的月份；从未转负为 null */
  firstDeficitMonth: number | null;
  majorExpenseCount: number;
  majorExpenseTotal: number;
}

export interface ComparisonResult {
  resultA: RouteResult;
  resultB: RouteResult;
  /** 统一为 A − B，人民币元 */
  differences: {
    finalSavings: number;
    totalIncome: number;
    totalExpense: number;
    minBalance: number;
    /** 月数差；任一侧为 null（月支出为 0）时为 null */
    safetyBufferMonths: number | null;
  };
  riskComparison: { routeA: RouteRiskProfile; routeB: RouteRiskProfile };
  prosCons: { routeA: string[]; routeB: string[] };
}
