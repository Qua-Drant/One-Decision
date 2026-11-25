/**
 * 本地决策推理层：100% 纯前端确定性函数，全部基于真实引擎重算。
 * 无网络、无存储、无随机副作用（黑天鹅接受可注入的 rng）。
 */
import { simulateRoute, compareRoutes, round2 } from '../engine';
import { validateRouteInput } from '../validate';
import type { ComparisonResult, LifeEvent, RouteInput, RouteResult } from '../types';

function clone<T>(x: T): T {
  return JSON.parse(JSON.stringify(x)) as T;
}

const MAX_MONTHLY = 10_000_000;
const MAX_AMOUNT = 1_000_000_000;

export function formatIntCNY(n: number): string {
  const rounded = Math.round(n);
  return `${rounded < 0 ? '-' : ''}¥${Math.abs(rounded).toLocaleString('zh-CN')}`;
}

export function salarySprintIncome(route: RouteInput): number {
  const baseM6 = simulateRoute(route).months[5]!.effectiveIncome;
  const base = baseM6 === 0 ? Math.max(route.monthlyIncome, 8000) : baseM6;
  return Math.round(base * 1.15 / 100) * 100;
}

export function upskillNextYearIncome(route: RouteInput): number {
  const month13Income = simulateRoute(route).months[12]!.effectiveIncome;
  const base = month13Income === 0 ? Math.max(route.monthlyIncome, 8000) : month13Income;
  return Math.round(base * 1.15 / 100) * 100;
}

export type FirstYearRhythm = 'base' | 'frugal' | 'upskill';

function premiumIncome(value: number): number {
  return Math.round(value * 1.15 / 100) * 100;
}

export function applyFirstYearRhythm(
  base: [RouteInput, RouteInput],
  rhythm: FirstYearRhythm,
): [RouteInput, RouteInput] {
  return base.map((input) => {
    if (rhythm === 'base') return structuredClone(input);
    const route = clone(input);
    const events = (route.lifeEvents ?? []).filter((event) => !event.eventId.startsWith('rhythm-'));
    route.lifeEvents = events;
    if (rhythm === 'frugal') {
      const baseExpense = route.monthlyExpense;
      events.push({
        eventId: 'rhythm-frugal-start', eventType: 'rent_change', month: 1,
        title: '首年主动节流 −15%', description: '第一年主动压缩日常开支。',
        financialImpact: { kind: 'expense_change', newMonthlyExpense: Math.round(baseExpense * 0.85 / 50) * 50 },
      }, {
        eventId: 'rhythm-frugal-end', eventType: 'rent_change', month: 13,
        title: '节流期结束，恢复原支出', description: '第一年节奏选择结束，恢复原生活支出。',
        financialImpact: { kind: 'expense_change', newMonthlyExpense: baseExpense },
      });
      return route;
    }
    const studyGainIncome = upskillNextYearIncome(route);
    for (const event of events) {
      if (event.month < 13) continue;
      const impact = event.financialImpact;
      if (impact.kind === 'income_change' || impact.kind === 'job_change') {
        impact.newMonthlyIncome = premiumIncome(impact.newMonthlyIncome);
      } else if (impact.kind === 'income_resume' && impact.monthlyIncome !== null) {
        impact.monthlyIncome = premiumIncome(impact.monthlyIncome);
      } else if (impact.kind === 'exam_failure' && impact.newMonthlyIncome !== undefined) {
        impact.newMonthlyIncome = premiumIncome(impact.newMonthlyIncome);
      }
    }
    events.push({
      eventId: 'rhythm-study-cost', eventType: 'major_purchase', month: 6,
      title: '第 6 月技能深造 ¥18,000', description: '第一年节奏选择：一次性技能深造投入。',
      financialImpact: { kind: 'one_time_expense', amount: 18_000 },
    }, {
      eventId: 'rhythm-study-gain', eventType: 'pay_raise', month: 13,
      title: '技能深造后月薪 +15%', description: '以干净路线第 13 月真实月薪为基数上调 15%。',
      financialImpact: { kind: 'income_change', newMonthlyIncome: studyGainIncome },
    });
    return route;
  }) as [RouteInput, RouteInput];
}

/* ============ 功能 A · 真实输入与校验适配层 ============ */

const FIELD_LABELS: Record<string, string> = {
  routeId: '路线 ID',
  routeName: '路线名称',
  city: '城市',
  occupation: '职业',
  initialSavings: '初始存款',
  monthlyIncome: '税后月薪',
  monthlyExpense: '每月支出',
  incomeGrowthRate: '年薪涨幅',
  savingsYieldRate: '理财年化',
  debtInterestRate: '透支利率',
  expenseInflationRate: '支出通胀',
  annualBonusMonths: '年终奖月数',
};

const NUMERIC_FIELDS = ['initialSavings', 'monthlyIncome', 'monthlyExpense', 'incomeGrowthRate', 'savingsYieldRate', 'debtInterestRate', 'expenseInflationRate', 'annualBonusMonths'] as const;
const PERCENT_FIELDS = new Set(['incomeGrowthRate', 'savingsYieldRate', 'debtInterestRate', 'expenseInflationRate']);

export interface AdaptResult {
  input: RouteInput | null;
  errors: string[];
  warnings: string[];
}

/** 把界面草稿（字符串/数字混杂）适配为合法 RouteInput；越界返回清晰中文提示，不崩溃不吞错。 */
export function adaptRouteInput(base: RouteInput, draft: Record<string, unknown>): AdaptResult {
  const candidate = clone(base);
  const parseErrors: string[] = [];
  for (const [key, raw] of Object.entries(draft)) {
    if (!(key in FIELD_LABELS)) continue;
    if ((NUMERIC_FIELDS as readonly string[]).includes(key)) {
      if (raw === '' || raw === null || raw === undefined) {
        parseErrors.push(`「${FIELD_LABELS[key] ?? key}」不能为空，请填写数字。`);
        continue;
      }
      const cleaned = typeof raw === 'string' ? raw.replace(/[¥￥,\s元%]/g, '') : raw;
      const n = typeof cleaned === 'number' ? cleaned : Number(cleaned);
      if (!Number.isFinite(n)) {
        parseErrors.push(`「${FIELD_LABELS[key] ?? key}」必须是数字（当前「${String(raw)}」无法解析）。`);
        continue;
      }
      (candidate as unknown as Record<string, unknown>)[key] = PERCENT_FIELDS.has(key) && typeof raw === 'string' && raw.includes('%') ? n / 100 : n;
    } else if (typeof raw === 'string') {
      (candidate as unknown as Record<string, unknown>)[key] = raw.trim();
    }
  }
  const v = validateRouteInput(candidate);
  const errors = [...parseErrors, ...v.errors.map(friendlyError)];
  return { input: errors.length === 0 ? candidate : null, errors, warnings: v.warnings };
}

function friendlyError(msg: string): string {
  let out = msg;
  for (const [key, label] of Object.entries(FIELD_LABELS)) {
    out = out.replace(new RegExp(`字段 ${key}`, 'g'), `「${label}」`);
  }
  return out;
}

/* ============ 功能 B · 无副作用压力测试与黑天鹅冲击器 ============ */

export type ShockTarget = 'A' | 'B' | 'both';

export interface ShockDef {
  id: string;
  label: string;
  hint: string;
}

/** 5 种典型外部冲击；事件类默认落在第 15–18 月（第二年事件流即时可见）。 */
export const SHOCKS: ShockDef[] = [
  { id: 'freeze', label: '薪资停涨', hint: '年薪涨幅归零，三年不再调薪' },
  { id: 'cost25', label: '支出 +25%', hint: '每月生活支出 ×1.25' },
  { id: 'hit30k', label: '突发 −¥30,000', hint: '第 16 月一次性意外支出' },
  { id: 'gap3', label: '空窗 3 个月', hint: '第 15–17 月求职空窗，收入归零' },
  { id: 'raise25', label: '意外高薪 +25%', hint: '第 15 月起月薪上调 25%' },
];

export interface ActiveShock {
  id: string;
  target: ShockTarget;
}

function shockEvent(id: string, route: RouteInput): LifeEvent | null {
  switch (id) {
    case 'hit30k':
      return {
        eventId: `shock-hit30k`,
        eventType: 'medical_expense',
        month: 16,
        title: '突发意外支出（压力测试）',
        description: '压力测试叠加：一次性支出 ¥30,000。',
        financialImpact: { kind: 'one_time_expense', amount: 30_000 },
      };
    case 'gap3':
      return {
        eventId: `shock-gap3`,
        eventType: 'unemployment',
        month: 15,
        title: '求职空窗 3 个月（压力测试）',
        description: '压力测试叠加：第 15–17 月收入归零。',
        financialImpact: { kind: 'income_pause', durationMonths: 3 },
      };
    case 'raise25':
      return {
        eventId: `shock-raise25`,
        eventType: 'pay_raise',
        month: 15,
        title: '意外高薪 +25%（压力测试）',
        description: '压力测试叠加：按当前基数上调 25%。',
        financialImpact: { kind: 'income_change', newMonthlyIncome: Math.min(MAX_MONTHLY, round2(route.monthlyIncome * 1.25)) },
      };
    default:
      return null;
  }
}

function applyToRoute(base: RouteInput, ids: string[]): RouteInput {
  const working = clone(base);
  for (const id of ids) {
    if (id === 'freeze') working.incomeGrowthRate = 0;
    else if (id === 'cost25') working.monthlyExpense = Math.min(MAX_MONTHLY, round2(working.monthlyExpense * 1.25));
    else {
      const ev = shockEvent(id, working);
      if (ev) {
        working.lifeEvents = [...(working.lifeEvents ?? []).filter((e) => e.eventId !== ev.eventId), ev];
      }
    }
  }
  return working;
}

/** 深拷贝叠加冲击，支持指定作用于 A / B / both；原路线对象零改动。 */
export function applyShocks(base: [RouteInput, RouteInput], active: ActiveShock[]): [RouteInput, RouteInput] {
  const idsFor = (side: 'A' | 'B') => active.filter((s) => s.target === side || s.target === 'both').map((s) => s.id);
  return [applyToRoute(base[0], idsFor('A')), applyToRoute(base[1], idsFor('B'))];
}

export interface SwanOutcome {
  event: LifeEvent;
  announce: string;
}

/** 黑天鹅事件池：全部为真实引擎事件类型，金额按当前基数计算。 */
export function rollBlackSwan(base: RouteInput, rand: () => number = Math.random): SwanOutcome {
  const income = base.monthlyIncome;
  const expense = base.monthlyExpense;
  const pool: SwanOutcome[] = [
    {
      event: { eventId: 'swan-active', eventType: 'unemployment', month: 15, title: '黑天鹅·项目裁撤', description: '部门整体裁撤，被迫重新求职。', financialImpact: { kind: 'income_pause', durationMonths: 3 } },
      announce: '黑天鹅来袭：第 15 月起项目裁撤，3 个月收入归零。',
    },
    {
      event: { eventId: 'swan-active', eventType: 'medical_expense', month: 16, title: '黑天鹅·突发医疗', description: '家人突发住院，自费部分一次性支出。', financialImpact: { kind: 'one_time_expense', amount: Math.min(MAX_AMOUNT, Math.max(15_000, round2(income * 1.5))) } },
      announce: `黑天鹅来袭：第 16 月突发医疗支出 ${formatIntCNY(Math.max(15_000, round2(income * 1.5)))}。`,
    },
    {
      event: { eventId: 'swan-active', eventType: 'pay_cut', month: 17, title: '黑天鹅·行业降薪', description: '行业景气下行，公司全员降薪 20%。', financialImpact: { kind: 'income_change', newMonthlyIncome: round2(income * 0.8) } },
      announce: `黑天鹅来袭：第 17 月起行业降薪 20%，月薪降至 ${formatIntCNY(round2(income * 0.8))}。`,
    },
    {
      event: { eventId: 'swan-active', eventType: 'rent_change', month: 18, title: '黑天鹅·房租跳涨', description: '续约时租金大幅上调 30%。', financialImpact: { kind: 'expense_change', newMonthlyExpense: Math.min(MAX_MONTHLY, round2(expense * 1.3)) } },
      announce: `黑天鹅来袭：第 18 月起房租跳涨，月支出升至 ${formatIntCNY(Math.min(MAX_MONTHLY, round2(expense * 1.3)))}。`,
    },
    {
      event: { eventId: 'swan-active', eventType: 'job_change', month: 16, title: '黑天鹅·猎头挖角', description: '猎头开出更高报价，但入职前有空窗。', financialImpact: { kind: 'job_change', newMonthlyIncome: Math.min(MAX_MONTHLY, round2(income * 1.2)), gapMonths: 2 } },
      announce: `黑天鹅来袭：第 16 月被挖角，空窗 2 个月后月薪 ${formatIntCNY(Math.min(MAX_MONTHLY, round2(income * 1.2)))}。`,
    },
    {
      event: { eventId: 'swan-active', eventType: 'major_purchase', month: 17, title: '黑天鹅·设备报废', description: '谋生设备意外报废，被迫重置。', financialImpact: { kind: 'one_time_expense', amount: 20_000 } },
      announce: '黑天鹅来袭：第 17 月谋生设备报废，一次性支出 ¥20,000。',
    },
    {
      event: { eventId: 'swan-active', eventType: 'pay_raise', month: 15, title: '黑天鹅·意外奖金转正', description: '临时项目大获成功，获永久加薪 15%。', financialImpact: { kind: 'income_change', newMonthlyIncome: Math.min(MAX_MONTHLY, round2(income * 1.15)) } },
      announce: `黑天鹅来袭（好运）：第 15 月起意外加薪 15%，月薪 ${formatIntCNY(Math.min(MAX_MONTHLY, round2(income * 1.15)))}。`,
    },
    {
      event: { eventId: 'swan-active', eventType: 'relocation', month: 18, title: '黑天鹅·被迫搬家', description: '房东收房，紧急搬家并支付押金中介费。', financialImpact: { kind: 'one_time_expense', amount: Math.max(8_000, round2(expense * 1.2)) } },
      announce: `黑天鹅来袭：第 18 月被迫搬家，一次性支出 ${formatIntCNY(Math.max(8_000, round2(expense * 1.2)))}。`,
    },
  ];
  const idx = Math.min(pool.length - 1, Math.floor(rand() * pool.length));
  return clone(pool[idx]!);
}

/* ============ 功能 C · 反转临界点反推器（二分法） ============ */

export const SURVIVAL_FLOOR = 800;
const EVEN_THRESHOLD = 500;
const BISECT_ROUNDS = 20;

export type CatchUpStatus = 'even' | 'ok' | 'unreachable' | 'below_floor';

export interface CatchUpSide {
  status: CatchUpStatus;
  current: number;
  required: number | null;
  message: string;
}

/** 领先方降薪警戒线：保持落后方真实参数，反向二分领先方月薪所得。 */
export interface ReverseGuard {
  guard: number;
  current: number;
  winnerName: string;
  message: string;
}

export interface CatchUpResult {
  status: CatchUpStatus;
  income: CatchUpSide;
  expense: CatchUpSide;
  gap: number;
  reverse: ReverseGuard | null;
}

const yuan = (n: number) => formatIntCNY(Math.round(n)).replace(/\.00$/, '');

function finalOf(route: RouteInput): number {
  return simulateRoute(route).totals.finalSavings;
}

/** 覆盖月薪的后期事件（上岸/入职/跳槽/加薪/复试失败就业等）随起始月薪等比联动。 */
export function linkedIncomeRoute(route: RouteInput, value: number): RouteInput {
  const base = route.monthlyIncome;
  const delta = value - base;
  const scale = (n: number) => Math.min(MAX_MONTHLY, Math.round((base > 0 ? n * (value / base) : n + delta) / 100) * 100);
  const lifeEvents = clone(route.lifeEvents ?? []);
  for (const e of lifeEvents) {
    const imp = e.financialImpact;
    if (imp.kind === 'income_change' || imp.kind === 'job_change') imp.newMonthlyIncome = scale(imp.newMonthlyIncome);
    else if (imp.kind === 'income_resume' && imp.monthlyIncome !== null) imp.monthlyIncome = scale(imp.monthlyIncome);
    else if (imp.kind === 'exam_prep') imp.monthlyIncome = scale(imp.monthlyIncome);
    else if (imp.kind === 'exam_failure' && imp.newMonthlyIncome !== undefined) imp.newMonthlyIncome = scale(imp.newMonthlyIncome);
  }
  return { ...route, monthlyIncome: value, lifeEvents };
}

function lastIncomeEvent(route: RouteInput): LifeEvent | null {
  const overrides = (route.lifeEvents ?? []).filter((e) =>
    e.financialImpact.kind === 'income_change' || e.financialImpact.kind === 'job_change' ||
    (e.financialImpact.kind === 'income_resume' && e.financialImpact.monthlyIncome !== null) ||
    e.financialImpact.kind === 'exam_prep' ||
    (e.financialImpact.kind === 'exam_failure' && e.financialImpact.newMonthlyIncome !== undefined));
  if (overrides.length === 0) return null;
  return overrides.reduce((a, b) => (b.month >= a.month ? b : a));
}

function linkedEventIncome(route: RouteInput, ev: LifeEvent, value: number): number {
  const scaled = linkedIncomeRoute(route, value).lifeEvents?.find((e) => e.eventId === ev.eventId);
  const imp = scaled?.financialImpact;
  if (!imp) return value;
  if (imp.kind === 'income_change' || imp.kind === 'job_change') return imp.newMonthlyIncome;
  if (imp.kind === 'income_resume') return imp.monthlyIncome ?? value;
  if (imp.kind === 'exam_prep') return imp.monthlyIncome;
  if (imp.kind === 'exam_failure') return imp.newMonthlyIncome ?? value;
  return value;
}

/**
 * 落后方案追平领先方案所需的月薪 / 支出临界点。
 * 月薪二分对后期覆盖月薪的事件等比联动；支出压到生存底线仍不足时反向二分领先方得降薪警戒线。
 * 差额绝对值 < ¥500 直接判「旗鼓相当」；二分 ≤20 轮（实测 <10ms）。
 */
export function findCatchUp(loser: RouteInput, winner: RouteInput): CatchUpResult {
  const target = finalOf(winner);
  const loserFinal = finalOf(loser);
  const gap = round2(target - loserFinal);

  if (Math.abs(gap) < EVEN_THRESHOLD) {
    const msg = '旗鼓相当，无需追赶：两条航线三年末存款差额不足 ¥500。';
    return {
      status: 'even',
      gap,
      income: { status: 'even', current: loser.monthlyIncome, required: null, message: msg },
      expense: { status: 'even', current: loser.monthlyExpense, required: null, message: msg },
      reverse: null,
    };
  }

  // 月薪侧：后期覆盖月薪的事件随起始月薪等比联动，二分在联动后的路线上进行
  const incomeCur = loser.monthlyIncome;
  const linkedFinal = (v: number) => finalOf(linkedIncomeRoute(loser, v));
  let incomeSide: CatchUpSide;
  const hiBound = Math.min(MAX_MONTHLY, Math.max(incomeCur * 10, winner.monthlyIncome * 3, 200_000));
  if (linkedFinal(hiBound) < target) {
    incomeSide = { status: 'unreachable', current: incomeCur, required: null, message: `即使起始月薪与后期事件月薪同步提到 ${yuan(hiBound)}（合理上限），36 个月末仍无法追平——差距已超出加薪杠杆的量级。` };
  } else {
    let lo = incomeCur;
    let hi = hiBound;
    for (let i = 0; i < BISECT_ROUNDS; i++) {
      const mid = (lo + hi) / 2;
      if (linkedFinal(mid) >= target) hi = mid;
      else lo = mid;
    }
    let required = Math.round(hi / 100) * 100;
    if (linkedFinal(required) < target) required += 100;
    const late = lastIncomeEvent(loser);
    const linkNote = late
      ? `，且「${late.title}」生效后月薪联动提至 ${yuan(linkedEventIncome(loser, late, required))}`
      : '';
    incomeSide = { status: 'ok', current: incomeCur, required, message: `起始月薪至少提到 ${yuan(required)}（当前 ${yuan(incomeCur)}，+${yuan(required - incomeCur)}）${linkNote}，36 个月末方可追平。` };
  }

  // 支出侧：压到生存底线仍追不平时，反向二分领先方月薪得「降薪警戒线」
  const expenseCur = loser.monthlyExpense;
  const floorFinal = finalOf({ ...loser, monthlyExpense: SURVIVAL_FLOOR });
  let expenseSide: CatchUpSide;
  let reverse: ReverseGuard | null = null;
  if (floorFinal >= target) {
    let lo = 0;
    let hi = expenseCur;
    for (let i = 0; i < BISECT_ROUNDS; i++) {
      const mid = (lo + hi) / 2;
      if (finalOf({ ...loser, monthlyExpense: mid }) >= target) lo = mid;
      else hi = mid;
    }
    let required = Math.round(lo / 100) * 100;
    if (required > 0 && finalOf({ ...loser, monthlyExpense: required }) < target) required -= 100;
    expenseSide = { status: 'ok', current: expenseCur, required, message: `每月支出至少压到 ${yuan(required)}（当前 ${yuan(expenseCur)}，−${yuan(expenseCur - required)}），36 个月末即可追平。` };
  } else {
    let lo = 0;
    let hi = expenseCur;
    for (let i = 0; i < BISECT_ROUNDS; i++) {
      const mid = (lo + hi) / 2;
      if (finalOf({ ...loser, monthlyExpense: mid }) >= target) lo = mid;
      else hi = mid;
    }
    let required = Math.round(lo / 100) * 100;
    if (required > 0 && finalOf({ ...loser, monthlyExpense: required }) < target) required -= 100;
    expenseSide = { status: 'below_floor', current: expenseCur, required, message: `需把月支出压到 ${yuan(required)} 才能追平，低于生存底线 ${yuan(SURVIVAL_FLOOR)}/月，不可行。` };

    const winnerCur = winner.monthlyIncome;
    let rlo = 0;
    let rhi = winnerCur;
    if (finalOf(linkedIncomeRoute(winner, 0)) <= loserFinal) {
      for (let i = 0; i < BISECT_ROUNDS; i++) {
        const mid = (rlo + rhi) / 2;
        if (finalOf(linkedIncomeRoute(winner, mid)) <= loserFinal) rlo = mid;
        else rhi = mid;
      }
    }
    let guard = Math.round(rlo / 100) * 100;
    if (finalOf(linkedIncomeRoute(winner, guard)) < loserFinal) guard += 100;
    reverse = {
      guard,
      current: winnerCur,
      winnerName: winner.routeName,
      message: `若「${winner.routeName}」起始月薪降至 ${yuan(guard)} 以下（当前 ${yuan(winnerCur)}），3 年末存款将被「${loser.routeName}」反超。`,
    };
  }

  const status: CatchUpStatus = incomeSide.status === 'ok' || expenseSide.status === 'ok' ? 'ok' : incomeSide.status === 'below_floor' || expenseSide.status === 'below_floor' ? 'below_floor' : 'unreachable';
  return { status, gap, income: incomeSide, expense: expenseSide, reverse };
}

/* ============ 功能 D · 本地结构化航海判决与诊断引擎 ============ */

export interface DangerDiagnosis {
  routeName: string;
  month: number;
  amount: number;
  broke: boolean;
  events: string[];
  message: string;
}

export interface OpportunityList {
  gained: string[];
  gaveUp: string[];
}

export interface Verdict {
  headline: string;
  stamp: string;
  winnerName: string;
  danger: [DangerDiagnosis, DangerDiagnosis];
  opportunity: { a: OpportunityList; b: OpportunityList };
}

function dangerOf(result: RouteResult, monthlyExpense: number): DangerDiagnosis {
  const { amount, atMonth } = result.totals.minBalance;
  const rec = result.months[atMonth - 1];
  const events = result.eventTimeline.filter((e) => e.month === atMonth).map((e) => e.title);
  const broke = amount < 0;
  const ample = amount >= 3 * monthlyExpense;
  const message = broke
    ? `「${result.routeName}」第 ${atMonth} 月资金断裂，缺口 ${formatIntCNY(-amount)}${events.length ? `（当月事件：${events.join('、')}）` : ''}。`
    : ample
      ? `「${result.routeName}」资金最低点在第 ${atMonth} 月，保持在 ${formatIntCNY(amount)}（全程充裕）${events.length ? `（当月事件：${events.join('、')}）` : ''}。`
      : `「${result.routeName}」资金最低点在第 ${atMonth} 月，仅余 ${formatIntCNY(amount)}${events.length ? `（当月事件：${events.join('、')}）` : ''}。`;
  return { routeName: result.routeName, month: atMonth, amount, broke, events: events.length ? events : rec?.majorExpenseLabels ?? [], message };
}

export function verdictOf(cmp: ComparisonResult): Verdict {
  const a = cmp.resultA;
  const b = cmp.resultB;
  const d = cmp.differences.finalSavings;
  const winner = d >= 0 ? a : b;
  const loser = d >= 0 ? b : a;
  const abs = Math.abs(d);
  const scale = Math.max(Math.abs(a.totals.finalSavings), Math.abs(b.totals.finalSavings), 1);

  const headline = abs < EVEN_THRESHOLD
    ? `两条航线三年末存款旗鼓相当（差额 ${formatIntCNY(abs)}），胜负手在风险与生活质量。`
    : `三年后「${winner.routeName}」领先 ${formatIntCNY(abs)}；现金底线 ${formatIntCNY(winner.totals.minBalance.amount)}（第 ${winner.totals.minBalance.atMonth} 月），安全缓冲 ${winner.safetyBufferMonths === null ? '—' : `${winner.safetyBufferMonths} 个月`}。`;

  const winnerProfile = d >= 0 ? cmp.riskComparison.routeA : cmp.riskComparison.routeB;
  let stamp: string;
  if (abs < EVEN_THRESHOLD || abs / scale < 0.05) stamp = '旗鼓相当';
  else if (winnerProfile.negativeBalanceMonths > 0) stamp = '破浪险胜';
  else if (winner.safetyBufferMonths !== null && winner.safetyBufferMonths < 3) stamp = '险中求进';
  else stamp = '稳健远航';

  const mk = (mine: RouteResult, other: RouteResult, diffSign: 1 | -1): OpportunityList => {
    const gained: string[] = [];
    const gaveUp: string[] = [];
    const sd = cmp.differences.finalSavings * diffSign;
    const id = cmp.differences.totalIncome * diffSign;
    const ed = cmp.differences.totalExpense * diffSign;
    const md = cmp.differences.minBalance * diffSign;
    if (sd > 0) gained.push(`三年末存款多 ${formatIntCNY(sd)}`);
    else if (sd < 0) gaveUp.push(`三年末存款少 ${formatIntCNY(-sd)}`);
    if (id > 0) gained.push(`累计收入多 ${formatIntCNY(id)}`);
    else if (id < 0) gaveUp.push(`累计收入少 ${formatIntCNY(-id)}`);
    if (ed < 0) gained.push(`总支出少 ${formatIntCNY(-ed)}，省钱能力更强`);
    else if (ed > 0) gaveUp.push(`总支出多 ${formatIntCNY(ed)}`);
    if (md > 0) gained.push(`现金底线更高（最低 ${formatIntCNY(mine.totals.minBalance.amount)}）`);
    else if (md < 0) gaveUp.push(`现金底线更低（${formatIntCNY(mine.totals.minBalance.amount)} · 第${mine.totals.minBalance.atMonth}月）`);
    if (mine.safetyBufferMonths !== null && other.safetyBufferMonths !== null) {
      const bd = round2(mine.safetyBufferMonths - other.safetyBufferMonths);
      if (bd > 0) gained.push(`安全缓冲长 ${bd} 个月`);
      else if (bd < 0) gaveUp.push(`安全缓冲短 ${-bd} 个月`);
    }
    if (gained.length === 0) gained.push('账面持平，换来的是另一种生活节奏');
    if (gaveUp.length === 0) gaveUp.push('账面上没有明显让步');
    return { gained, gaveUp };
  };

  return {
    headline,
    stamp,
    winnerName: abs < EVEN_THRESHOLD ? '并航同渡' : winner.routeName,
    danger: [dangerOf(a, a.monthlyExpense), dangerOf(b, b.monthlyExpense)],
    opportunity: { a: mk(a, b, 1), b: mk(b, a, -1) },
  };
}

/** 供 UI 使用的组合诊断：判决 + 临界点（落后方视角）。 */
export function fullDiagnosis(cmp: ComparisonResult, effective: [RouteInput, RouteInput]): { verdict: Verdict; catchUp: CatchUpResult | null } {
  const v = verdictOf(cmp);
  const d = cmp.differences.finalSavings;
  if (Math.abs(d) < EVEN_THRESHOLD) return { verdict: v, catchUp: findCatchUp(effective[1], effective[0]) };
  const loserIdx = d > 0 ? 1 : 0;
  const winnerIdx = d > 0 ? 0 : 1;
  return { verdict: v, catchUp: findCatchUp(effective[loserIdx]!, effective[winnerIdx]!) };
}

export { compareRoutes };

export function activeShockSummary(
  shocks: ActiveShock[],
  swan: { target: ShockTarget; outcome: SwanOutcome } | null,
): string {
  const target = (t: ShockTarget) => t === 'both' ? 'A+B' : t;
  return [
    ...shocks.map((s) => `${SHOCKS.find((x) => x.id === s.id)?.label ?? s.id} · ${target(s.target)}`),
    ...(swan ? [`黑天鹅 · ${target(swan.target)}`] : []),
  ].join('、');
}

if (typeof globalThis !== 'undefined') {
  (globalThis as unknown as Record<string, unknown>).OneDecisionAnalysis = {
    adaptRouteInput, SHOCKS, applyShocks, rollBlackSwan, findCatchUp, linkedIncomeRoute, verdictOf, fullDiagnosis, formatIntCNY, salarySprintIncome, upskillNextYearIncome, applyFirstYearRhythm, SURVIVAL_FLOOR, compareRoutes, activeShockSummary,
  };
}