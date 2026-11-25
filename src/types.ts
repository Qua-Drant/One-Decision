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

/** 职业状态：employed 在职；unemployed 失业；job_gap 跳槽空窗；exam_prep 备考；student 读研 */
export type CareerStatus = 'employed' | 'unemployed' | 'job_gap' | 'exam_prep' | 'student';

export const LIFE_EVENT_TYPES = [
  'job_start',
  'promotion',
  'job_change',
  'pay_cut',
  'pay_raise',
  'unemployment',
  'reemployment',
  'postgrad_prep',
  'postgrad_success',
  'postgrad_failure',
  'civil_prep',
  'civil_success',
  'civil_failure',
  'relocation',
  'rent_change',
  'major_purchase',
  'medical_expense',
  'city_migration',
] as const;

export type LifeEventType = (typeof LIFE_EVENT_TYPES)[number];

/** 财务影响：按事件类别区分的严格类型载荷 */
export type FinancialImpact =
  | { kind: 'income_change'; newMonthlyIncome: number; oneTimeCost?: number }
  | { kind: 'job_change'; newMonthlyIncome: number; gapMonths: number }
  | { kind: 'income_pause'; durationMonths: number | null }
  | { kind: 'income_resume'; monthlyIncome: number | null }
  | { kind: 'exam_prep'; monthlyIncome: number; prepCostPerMonth: number }
  | { kind: 'exam_failure'; plan: 'continue_prep' | 'work'; newMonthlyIncome?: number }
  | { kind: 'one_time_expense'; amount: number }
  | { kind: 'expense_change'; newMonthlyExpense: number; oneTimeCost?: number };

interface LifeEventBase {
  eventId: string;
  /** 事件发生月份，1-36 */
  month: number;
  title: string;
  description?: string;
}

/**
 * 人生事件：eventType 与 financialImpact.kind 一一对应。
 * 收入类金额均为税后口径；income_pause.durationMonths 为 null 表示持续到再就业事件或模拟结束；
 * income_resume.monthlyIncome 为 null 表示恢复失业前的工资基数；
 * exam_failure.plan='work' 时必须提供 newMonthlyIncome。
 */
export type LifeEvent = LifeEventBase &
  (
    | {
        eventType: 'job_start' | 'promotion' | 'pay_raise' | 'pay_cut' | 'civil_success';
        financialImpact: { kind: 'income_change'; newMonthlyIncome: number };
        parameters?: { note?: string };
      }
    | {
        eventType: 'postgrad_success';
        financialImpact: { kind: 'income_change'; newMonthlyIncome: number; oneTimeCost?: number };
        parameters?: { school?: string };
      }
    | {
        eventType: 'job_change';
        financialImpact: { kind: 'job_change'; newMonthlyIncome: number; gapMonths: number };
        parameters?: { employer?: string };
      }
    | {
        eventType: 'unemployment';
        financialImpact: { kind: 'income_pause'; durationMonths: number | null };
        parameters?: { reason?: string };
      }
    | {
        eventType: 'reemployment';
        financialImpact: { kind: 'income_resume'; monthlyIncome: number | null };
        parameters?: { occupation?: string };
      }
    | {
        eventType: 'postgrad_prep' | 'civil_prep';
        financialImpact: { kind: 'exam_prep'; monthlyIncome: number; prepCostPerMonth: number };
        parameters?: { target?: string };
      }
    | {
        eventType: 'postgrad_failure' | 'civil_failure';
        financialImpact: { kind: 'exam_failure'; plan: 'continue_prep' | 'work'; newMonthlyIncome?: number };
        parameters?: { note?: string };
      }
    | {
        eventType: 'relocation' | 'major_purchase' | 'medical_expense';
        financialImpact: { kind: 'one_time_expense'; amount: number };
        parameters?: { note?: string };
      }
    | {
        eventType: 'rent_change';
        financialImpact: { kind: 'expense_change'; newMonthlyExpense: number };
        parameters?: { reason?: string };
      }
    | {
        eventType: 'city_migration';
        financialImpact: { kind: 'expense_change'; newMonthlyExpense: number; oneTimeCost?: number };
        parameters?: { newCity?: string };
      }
  );

/** 事件时间线条目：记录事件生效前后的状态变化，用于追溯影响 */
export interface EventTimelineEntry {
  month: number;
  eventId: string;
  eventType: LifeEventType;
  title: string;
  description?: string;
  /** 中文影响摘要 */
  summary: string;
  /** 事件前后的月收入水平（失业/空窗归零前的基数口径） */
  incomeLevelBefore?: number;
  incomeLevelAfter?: number;
  expenseLevelBefore?: number;
  expenseLevelAfter?: number;
  oneTimeExpense?: number;
  statusBefore?: CareerStatus;
  statusAfter?: CareerStatus;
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
  /** 年度调薪幅度，0.05 = 每年涨 5%，在第 13/25 月生效；范围 -0.9 到 1.0 */
  incomeGrowthRate: number;
  /** 正余额年化理财收益率（如 0.022 = 2.2%），默认 0；范围 0 到 0.25 */
  savingsYieldRate?: number;
  /** 负余额透支/借款年化利率（如 0.08 = 8%），默认 0；范围 0 到 0.36 */
  debtInterestRate?: number;
  /** 生活支出年通胀率（如 0.025 = 2.5%，第 13/25 月生效），默认 0；范围 -0.2 到 0.3 */
  expenseInflationRate?: number;
  /** 每年年终奖/绩效折合月数（第 12/24/36 月按当年在职月比例发放），默认 0；范围 0 到 12 */
  annualBonusMonths?: number;
  unemploymentEvents: UnemploymentEventInput[];
  majorExpenses: MajorExpenseInput[];
  /** 人生事件（可选）。与旧版 unemploymentEvents/majorExpenses 可共存，统一进入事件管线 */
  lifeEvents?: LifeEvent[];
}

export interface MonthRecord {
  /** 月份序号，1-36 */
  month: number;
  openingSavings: number;
  /** 当月实际入账收入（失业期为 0） */
  effectiveIncome: number;
  /** 当月年终奖/绩效入账（第 12/24/36 月发放，其余月为 0） */
  bonusIncome: number;
  /** 当月资金利息变动（正余额理财收益为正，负余额透支借款利息为负） */
  interestDelta: number;
  /** 当月生活支出 */
  livingExpense: number;
  /** 当月大额支出合计 */
  extraExpense: number;
  closingSavings: number;
  unemployed: boolean;
  majorExpenseLabels: string[];
  /** 当月职业状态 */
  careerStatus: CareerStatus;
  /** 当月生效（含当月施加影响）的事件 id，按处理顺序排列 */
  appliedEventIds: string[];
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
  /** 三年累计年终奖/绩效入账 */
  totalBonus: number;
  /** 三年累计理财收益（>=0） */
  totalInterestEarned: number;
  /** 三年累计透支借贷利息成本（>=0） */
  totalDebtInterest: number;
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
  /** 完整事件记录（含旧版失业/大额支出归一化后的事件），按处理顺序排列 */
  events: LifeEvent[];
  /** 按月份排列的事件时间线，含每个事件的影响追溯 */
  eventTimeline: EventTimelineEntry[];
  /** 36 个月月度状态（与 months 为同一数组） */
  monthlySnapshots: MonthRecord[];
  /** 第 36 月末职业状态 */
  careerStatus: CareerStatus;
  /** 第 36 月实际入账收入 */
  monthlyIncome: number;
  /** 第 36 月生活支出（含备考成本） */
  monthlyExpense: number;
  /** 第 36 月末累计存款（等于 totals.finalSavings） */
  savings: number;
  /** 风险记录（与 riskEvents 为同一数组） */
  risks: RiskEvent[];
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
