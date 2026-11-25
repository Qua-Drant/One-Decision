import {
  RAISE_INTERVAL_MONTHS,
  SIMULATION_MONTHS,
  SNAPSHOT_MONTHS,
  type CareerStatus,
  type ComparisonResult,
  type EventTimelineEntry,
  type LifeEvent,
  type MonthRecord,
  type RiskEvent,
  type RouteInput,
  type RouteResult,
  type RouteRiskProfile,
  type UnemploymentEventInput,
  type YearlySnapshot,
} from './types';
import { assertValidRouteInput } from './validate';
import { collectEvents, groupEventsByMonth, pauseEndMonth } from './events';

export function round2(x: number): number {
  return Math.round((x + Number.EPSILON) * 100) / 100;
}

export function round1(x: number): number {
  return Math.round((x + Number.EPSILON) * 10) / 10;
}

export function formatCNY(x: number): string {
  const sign = x < 0 ? '-' : '';
  const abs = Math.abs(round2(x));
  return `${sign}¥${abs.toLocaleString('zh-CN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

/** 将失业事件展开为月份集合：[startMonth, startMonth+duration-1]，超出 36 截断 */
export function buildUnemploymentMonthSet(events: UnemploymentEventInput[]): Set<number> {
  const months = new Set<number>();
  for (const e of events) {
    const end = Math.min(e.startMonth + e.durationMonths - 1, SIMULATION_MONTHS);
    for (let m = e.startMonth; m <= end; m++) {
      months.add(m);
    }
  }
  return months;
}

/**
 * 无事件口径的收入公式（保留供外部使用）：
 * 有效收入 = 税后基数 × (1 + 年调薪率) ^ 已完成的调薪次数 − 失业归零
 * 调薪在第 12、24 月末生效：第 1-12 月 0 次，13-24 月 1 次，25-36 月 2 次。
 * simulateRoute 内部已改用事件驱动的状态机；无事件时两者逐月等价。
 */
export function effectiveIncomeAt(route: RouteInput, month: number, unemployed: boolean): number {
  if (unemployed) return 0;
  const raisesApplied = Math.floor((month - 1) / RAISE_INTERVAL_MONTHS);
  return route.monthlyIncome * Math.pow(1 + route.incomeGrowthRate, raisesApplied);
}

function buildYearlySnapshots(months: MonthRecord[]): YearlySnapshot[] {
  return SNAPSHOT_MONTHS.map((atMonth) => {
    const slice = months.slice(0, atMonth);
    const cumulativeIncome = round2(slice.reduce((s, r) => s + r.effectiveIncome + r.bonusIncome + Math.max(0, r.interestDelta), 0));
    const cumulativeExpense = round2(slice.reduce((s, r) => s + r.livingExpense + r.extraExpense + Math.max(0, -r.interestDelta), 0));
    const rec = months[atMonth - 1];
    const savings = rec ? rec.closingSavings : 0;
    return {
      atMonth,
      savings,
      cumulativeIncome,
      cumulativeExpense,
      safetyBufferMonths: bufferMonths(savings, rec ? rec.livingExpense : 0),
    };
  });
}

function bufferMonths(savings: number, monthlyLivingExpense: number): number | null {
  if (monthlyLivingExpense <= 0) return null;
  if (savings <= 0) return 0;
  return round1(savings / monthlyLivingExpense);
}

interface SimState {
  /** 在职月工资基数（年度调薪与加薪/降薪事件作用于此） */
  baseIncome: number;
  livingExpense: number;
  /** 无收入期（失业/空窗）结束月，含当月；null 表示无 */
  zeroUntil: number | null;
  pauseStatus: 'unemployed' | 'job_gap';
  /** 跳槽空窗结束后待生效的新工作 */
  pendingJob: { fromMonth: number; income: number } | null;
  prep: { track: 'postgrad' | 'civil'; income: number; costPerMonth: number } | null;
  student: { income: number } | null;
}

function statusOf(state: SimState, month: number): CareerStatus {
  if (state.zeroUntil !== null && month <= state.zeroUntil) return state.pauseStatus;
  if (state.prep) return 'exam_prep';
  if (state.student) return 'student';
  return 'employed';
}

/** 收入水平（不含失业/空窗归零）：备考与读研收入为用户设定值，不参与年度调薪 */
function incomeLevelOf(state: SimState): number {
  if (state.prep) return state.prep.income;
  if (state.student) return state.student.income;
  return state.baseIncome;
}

function livingTotalOf(state: SimState): number {
  return state.livingExpense + (state.prep ? state.prep.costPerMonth : 0);
}

interface MonthAccumulator {
  extra: number;
  labels: string[];
  appliedEventIds: string[];
  timeline: EventTimelineEntry[];
}

function clearToEmployed(state: SimState): void {
  state.zeroUntil = null;
  state.pendingJob = null;
  state.prep = null;
  state.student = null;
}

function applyEvent(state: SimState, e: LifeEvent, month: number, acc: MonthAccumulator): void {
  const incomeBefore = incomeLevelOf(state);
  const expenseBefore = livingTotalOf(state);
  const statusBefore = statusOf(state, month);
  let summary = '';
  let oneTime: number | undefined;

  const addOneTime = (amount: number) => {
    oneTime = (oneTime ?? 0) + amount;
    acc.extra += amount;
    acc.labels.push(e.title);
  };

  switch (e.eventType) {
    case 'job_start':
    case 'civil_success': {
      clearToEmployed(state);
      state.baseIncome = e.financialImpact.newMonthlyIncome;
      summary = e.eventType === 'job_start'
        ? `入职新工作，当月起月收入 ${formatCNY(state.baseIncome)}。`
        : `考公成功，进入公务员阶段，当月起月收入 ${formatCNY(state.baseIncome)}。`;
      break;
    }
    case 'promotion':
    case 'pay_raise':
    case 'pay_cut': {
      state.baseIncome = e.financialImpact.newMonthlyIncome;
      const verb = e.eventType === 'promotion' ? '升职' : e.eventType === 'pay_raise' ? '加薪' : '降薪';
      summary = `${verb}，当月起月收入调整为 ${formatCNY(state.baseIncome)}（后续年度调薪在此基础上复合）。`;
      break;
    }
    case 'postgrad_success': {
      state.prep = null;
      state.student = { income: e.financialImpact.newMonthlyIncome };
      state.zeroUntil = null;
      state.pendingJob = null;
      summary = `考研成功，进入读研阶段，当月起月收入 ${formatCNY(e.financialImpact.newMonthlyIncome)}（用户设定，不参与年度调薪）。`;
      if (e.financialImpact.oneTimeCost !== undefined) {
        addOneTime(e.financialImpact.oneTimeCost);
        summary += ` 一次性学费等支出 ${formatCNY(e.financialImpact.oneTimeCost)}。`;
      }
      break;
    }
    case 'job_change': {
      const { newMonthlyIncome, gapMonths } = e.financialImpact;
      state.prep = null;
      state.student = null;
      if (gapMonths > 0) {
        state.zeroUntil = Math.min(month + gapMonths - 1, SIMULATION_MONTHS);
        state.pauseStatus = 'job_gap';
        state.pendingJob = { fromMonth: month + gapMonths, income: newMonthlyIncome };
        summary = `跳槽，空窗 ${gapMonths} 个月无工资收入，第 ${month + gapMonths} 月起月收入 ${formatCNY(newMonthlyIncome)}。`;
      } else {
        clearToEmployed(state);
        state.baseIncome = newMonthlyIncome;
        summary = `跳槽（无空窗），当月起月收入 ${formatCNY(newMonthlyIncome)}。`;
      }
      break;
    }
    case 'unemployment': {
      const end = pauseEndMonth(month, e.financialImpact.durationMonths);
      state.zeroUntil = Math.max(state.zeroUntil ?? 0, end);
      state.pauseStatus = 'unemployed';
      summary = e.financialImpact.durationMonths === null
        ? '失业，当月起收入归零，直至再就业事件或模拟结束。'
        : `失业，当月起收入归零 ${e.financialImpact.durationMonths} 个月（超出第 36 月部分截断）。`;
      break;
    }
    case 'reemployment': {
      clearToEmployed(state);
      if (e.financialImpact.monthlyIncome !== null) {
        state.baseIncome = e.financialImpact.monthlyIncome;
        summary = `再就业，当月起月收入 ${formatCNY(state.baseIncome)}。`;
      } else {
        summary = `再就业，当月起恢复原工资基数 ${formatCNY(state.baseIncome)}。`;
      }
      break;
    }
    case 'postgrad_prep':
    case 'civil_prep': {
      const track = e.eventType === 'postgrad_prep' ? 'postgrad' : 'civil';
      state.prep = {
        track,
        income: e.financialImpact.monthlyIncome,
        costPerMonth: e.financialImpact.prepCostPerMonth,
      };
      state.student = null;
      state.zeroUntil = null;
      state.pendingJob = null;
      summary = `开始${track === 'postgrad' ? '考研' : '考公'}备考，备考期月收入 ${formatCNY(state.prep.income)}（用户设定），备考成本 ${formatCNY(state.prep.costPerMonth)}/月计入生活支出。`;
      break;
    }
    case 'postgrad_failure':
    case 'civil_failure': {
      const exam = e.eventType === 'postgrad_failure' ? '考研' : '考公';
      if (e.financialImpact.plan === 'work') {
        clearToEmployed(state);
        state.baseIncome = e.financialImpact.newMonthlyIncome!;
        summary = `${exam}失败，按用户设定就业，当月起月收入 ${formatCNY(state.baseIncome)}。`;
      } else {
        summary = `${exam}失败，按用户设定继续备考，收入与支出状态不变。`;
      }
      break;
    }
    case 'relocation':
    case 'major_purchase':
    case 'medical_expense': {
      addOneTime(e.financialImpact.amount);
      const verb = e.eventType === 'relocation' ? '搬家' : e.eventType === 'medical_expense' ? '医疗/突发支出' : '大额消费';
      summary = `${verb}，当月一次性支出 ${formatCNY(e.financialImpact.amount)}（仅扣一次）。`;
      break;
    }
    case 'rent_change': {
      state.livingExpense = e.financialImpact.newMonthlyExpense;
      summary = `租金变化，当月起月生活支出调整为 ${formatCNY(state.livingExpense)}。`;
      break;
    }
    case 'city_migration': {
      state.livingExpense = e.financialImpact.newMonthlyExpense;
      summary = `城市迁移，当月起月生活支出调整为 ${formatCNY(state.livingExpense)}`;
      if (e.financialImpact.oneTimeCost !== undefined) {
        addOneTime(e.financialImpact.oneTimeCost);
        summary += `，一次性搬迁安置支出 ${formatCNY(e.financialImpact.oneTimeCost)}`;
      }
      summary += '。';
      break;
    }
  }

  acc.appliedEventIds.push(e.eventId);
  acc.timeline.push({
    month,
    eventId: e.eventId,
    eventType: e.eventType,
    title: e.title,
    description: e.description,
    summary,
    incomeLevelBefore: round2(incomeBefore),
    incomeLevelAfter: round2(incomeLevelOf(state)),
    expenseLevelBefore: round2(expenseBefore),
    expenseLevelAfter: round2(livingTotalOf(state)),
    oneTimeExpense: oneTime !== undefined ? round2(oneTime) : undefined,
    statusBefore,
    statusAfter: statusOf(state, month),
  });
}

/**
 * 事件驱动的 36 个月模拟。处理规则：
 * 1. 事件按（月份, 优先级, 输入顺序）处理：职业/考试状态 → 支出水平 → 一次性支出；
 * 2. 第 13/25 月仅对在职工资基数做年度调薪，再处理当月事件；生活支出按年通胀；
 * 3. 失业/空窗期收入归零，优先级高于备考/读研收入；备考与读研收入为用户设定，不参与年度调薪；
 * 4. 一次性支出只在事件月份扣除一次；旧版 unemploymentEvents/majorExpenses 归一化后进入同一管线。
 */
export function simulateRoute(input: unknown): RouteResult {
  assertValidRouteInput(input);
  const route = input as RouteInput;

  const savingsYieldRate = route.savingsYieldRate ?? 0;
  const debtInterestRate = route.debtInterestRate ?? 0;
  const expenseInflationRate = route.expenseInflationRate ?? 0;
  const annualBonusMonths = route.annualBonusMonths ?? 0;
  const events = collectEvents(route);
  const byMonth = groupEventsByMonth(events);
  const legacyUnemploymentMonths = buildUnemploymentMonthSet(route.unemploymentEvents);

  const state: SimState = {
    baseIncome: route.monthlyIncome,
    livingExpense: route.monthlyExpense,
    zeroUntil: null,
    pauseStatus: 'unemployed',
    pendingJob: null,
    prep: null,
    student: null,
  };

  const months: MonthRecord[] = [];
  const riskEvents: RiskEvent[] = [];
  const eventTimeline: EventTimelineEntry[] = [];
  let balance = route.initialSavings;
  let minBalance = Infinity;
  let minBalanceMonth = 1;
  let employedMonthsInYear = 0;

  for (let m = 1; m <= SIMULATION_MONTHS; m++) {
    if ((m - 1) % RAISE_INTERVAL_MONTHS === 0) employedMonthsInYear = 0;
    if (state.pendingJob && m >= state.pendingJob.fromMonth) {
      state.baseIncome = state.pendingJob.income;
      state.pendingJob = null;
      state.zeroUntil = null;
    }
    const statusBeforeRaise = statusOf(state, m);
    if ((m - 1) % RAISE_INTERVAL_MONTHS === 0 && m > 1) {
      if (statusBeforeRaise === 'employed') state.baseIncome *= 1 + route.incomeGrowthRate;
      if (expenseInflationRate !== 0) state.livingExpense *= 1 + expenseInflationRate;
    }

    const acc: MonthAccumulator = { extra: 0, labels: [], appliedEventIds: [], timeline: [] };
    for (const e of byMonth.get(m) ?? []) {
      applyEvent(state, e, m, acc);
    }
    eventTimeline.push(...acc.timeline);

    const status = statusOf(state, m);
    const unemployed = status === 'unemployed' || status === 'job_gap';
    const income = round2(unemployed ? 0 : incomeLevelOf(state));
    const living = round2(livingTotalOf(state));
    const extra = round2(acc.extra);
    if (status === 'employed') employedMonthsInYear += 1;
    const bonusIncome = m % 12 === 0 && annualBonusMonths > 0 && status === 'employed' && employedMonthsInYear > 0
      ? round2(state.baseIncome * annualBonusMonths * (employedMonthsInYear / 12))
      : 0;
    const opening = round2(balance);
    const interestDelta = opening > 0
      ? round2(opening * (savingsYieldRate / 12))
      : opening < 0
        ? round2(opening * (debtInterestRate / 12))
        : 0;
    balance = opening + income + bonusIncome - living - extra + interestDelta;

    if (!Number.isFinite(balance)) {
      throw new Error(`第 ${m} 月出现非有限余额，输入超出可计算范围。`);
    }

    const closing = round2(balance);
    months.push({
      month: m,
      openingSavings: opening,
      effectiveIncome: income,
      bonusIncome,
      interestDelta,
      livingExpense: living,
      extraExpense: extra,
      closingSavings: closing,
      unemployed,
      majorExpenseLabels: [...acc.labels],
      careerStatus: status,
      appliedEventIds: acc.appliedEventIds,
    });

    if (closing < minBalance) {
      minBalance = closing;
      minBalanceMonth = m;
    }
    if (closing < 0) {
      riskEvents.push({
        month: m,
        type: 'negative_balance',
        severity: 'critical',
        message: `第 ${m} 月末现金不足，缺口 ${formatCNY(-closing)}。`,
        amount: closing,
      });
    }
  }

  for (let start = 1; start <= SIMULATION_MONTHS; start++) {
    if (!months[start - 1]!.unemployed) continue;
    if (start > 1 && months[start - 2]!.unemployed) continue;
    let span = 0;
    let m = start;
    while (m <= SIMULATION_MONTHS && months[m - 1]!.unemployed) {
      span++;
      m++;
    }
    riskEvents.unshift({
      month: start,
      type: 'unemployment',
      severity: span >= 6 ? 'critical' : 'warning',
      message: legacyUnemploymentMonths.has(start)
        ? `第 ${start} 月起失业，收入归零 ${span} 个月，之后按原薪资水平恢复。`
        : `第 ${start} 月起无工资收入 ${span} 个月（失业或求职空窗）。`,
    });
  }

  const totalBonus = round2(months.reduce((s, r) => s + r.bonusIncome, 0));
  const totalInterestEarned = round2(months.reduce((s, r) => s + Math.max(0, r.interestDelta), 0));
  const totalDebtInterest = round2(months.reduce((s, r) => s + Math.max(0, -r.interestDelta), 0));
  const totalIncome = round2(months.reduce((s, r) => s + r.effectiveIncome, 0) + totalBonus + totalInterestEarned);
  const totalLivingExpense = round2(months.reduce((s, r) => s + r.livingExpense, 0));
  const totalExtraExpense = round2(months.reduce((s, r) => s + r.extraExpense, 0));
  const totalExpense = round2(totalLivingExpense + totalExtraExpense + totalDebtInterest);
  const last = months[months.length - 1]!;
  const finalSavings = last.closingSavings;

  return {
    routeId: route.routeId,
    routeName: route.routeName,
    months,
    yearlySnapshots: buildYearlySnapshots(months),
    totals: {
      totalIncome,
      totalLivingExpense,
      totalExtraExpense,
      totalExpense,
      totalBonus,
      totalInterestEarned,
      totalDebtInterest,
      finalSavings,
      minBalance: { amount: round2(minBalance), atMonth: minBalanceMonth },
    },
    safetyBufferMonths: bufferMonths(finalSavings, last.livingExpense),
    riskEvents,
    events,
    eventTimeline,
    monthlySnapshots: months,
    careerStatus: last.careerStatus,
    monthlyIncome: last.effectiveIncome,
    monthlyExpense: last.livingExpense,
    savings: finalSavings,
    risks: riskEvents,
  };
}

export function riskProfileOf(result: RouteResult): RouteRiskProfile {
  const negative = result.riskEvents.filter((e) => e.type === 'negative_balance');
  const majorTotal = result.months.reduce((s, r) => s + r.extraExpense, 0);
  return {
    unemploymentMonths: result.months.filter((r) => r.unemployed).length,
    negativeBalanceMonths: negative.length,
    firstDeficitMonth: negative.length > 0 ? negative[0]!.month : null,
    majorExpenseCount: result.months.filter((r) => r.extraExpense > 0).length,
    majorExpenseTotal: round2(majorTotal),
  };
}

function diffText(a: number, b: number): string {
  const d = round2(a - b);
  if (d === 0) return '基本持平';
  return d > 0 ? `多 ${formatCNY(d)}` : `少 ${formatCNY(-d)}`;
}

export function compareRoutes(inputA: unknown, inputB: unknown): ComparisonResult {
  const resultA = simulateRoute(inputA);
  const resultB = simulateRoute(inputB);
  const profileA = riskProfileOf(resultA);
  const profileB = riskProfileOf(resultB);

  const bufferDiff =
    resultA.safetyBufferMonths !== null && resultB.safetyBufferMonths !== null
      ? round1(resultA.safetyBufferMonths - resultB.safetyBufferMonths)
      : null;

  const prosCons: { routeA: string[]; routeB: string[] } = { routeA: [], routeB: [] };
  const nameA = resultA.routeName;
  const nameB = resultB.routeName;

  const put = (better: 'routeA' | 'routeB', worse: 'routeA' | 'routeB', pro: string, con: string) => {
    prosCons[better].push(pro);
    prosCons[worse].push(con);
  };

  const saveDiff = round2(resultA.totals.finalSavings - resultB.totals.finalSavings);
  if (saveDiff > 0) {
    put('routeA', 'routeB',
      `三年后存款比「${nameB}」${diffText(resultA.totals.finalSavings, resultB.totals.finalSavings)}`,
      `三年后存款比「${nameA}」${diffText(resultB.totals.finalSavings, resultA.totals.finalSavings)}`);
  } else if (saveDiff < 0) {
    put('routeB', 'routeA',
      `三年后存款比「${nameA}」${diffText(resultB.totals.finalSavings, resultA.totals.finalSavings)}`,
      `三年后存款比「${nameB}」${diffText(resultA.totals.finalSavings, resultB.totals.finalSavings)}`);
  }

  const incomeDiff = round2(resultA.totals.totalIncome - resultB.totals.totalIncome);
  if (incomeDiff !== 0) {
    const better = incomeDiff > 0 ? 'routeA' : 'routeB';
    const worse = incomeDiff > 0 ? 'routeB' : 'routeA';
    const hi = better === 'routeA' ? resultA : resultB;
    const lo = better === 'routeA' ? resultB : resultA;
    put(better as 'routeA' | 'routeB', worse as 'routeA' | 'routeB',
      `三年累计收入${diffText(hi.totals.totalIncome, lo.totals.totalIncome)}`,
      `三年累计收入${diffText(lo.totals.totalIncome, hi.totals.totalIncome)}`);
  }

  const expenseDiff = round2(resultA.totals.totalExpense - resultB.totals.totalExpense);
  if (expenseDiff !== 0) {
    const lower = expenseDiff > 0 ? 'routeB' : 'routeA';
    const higher = expenseDiff > 0 ? 'routeA' : 'routeB';
    const expAbs = formatCNY(Math.abs(expenseDiff));
    put(lower as 'routeA' | 'routeB', higher as 'routeA' | 'routeB',
      `三年总支出少 ${expAbs}，省钱能力更强`,
      `三年总支出多 ${expAbs}`);
  }

  const minDiff = round2(resultA.totals.minBalance.amount - resultB.totals.minBalance.amount);
  if (minDiff !== 0) {
    const safer = minDiff > 0 ? 'routeA' : 'routeB';
    const riskier = minDiff > 0 ? 'routeB' : 'routeA';
    const s = safer === 'routeA' ? resultA : resultB;
    const r = safer === 'routeA' ? resultB : resultA;
    put(safer as 'routeA' | 'routeB', riskier as 'routeA' | 'routeB',
      `现金底线更高，三年最低余额 ${formatCNY(s.totals.minBalance.amount)}（第 ${s.totals.minBalance.atMonth} 月）`,
      r.totals.minBalance.amount < 0
        ? `第 ${r.totals.minBalance.atMonth} 月现金跌破零，最深缺口 ${formatCNY(-r.totals.minBalance.amount)}`
        : `三年最低余额 ${formatCNY(r.totals.minBalance.amount)}（第 ${r.totals.minBalance.atMonth} 月）`);
  }

  if (profileA.unemploymentMonths !== profileB.unemploymentMonths) {
    const safer = profileA.unemploymentMonths < profileB.unemploymentMonths ? 'routeA' : 'routeB';
    const riskier = safer === 'routeA' ? 'routeB' : 'routeA';
    const sP = safer === 'routeA' ? profileA : profileB;
    const rP = safer === 'routeA' ? profileB : profileA;
    put(safer, riskier,
      `失业风险敞口更小（${sP.unemploymentMonths} 个月）`,
      rP.unemploymentMonths > 0
        ? `有 ${rP.unemploymentMonths} 个月失业期，期间收入归零`
        : '对方有失业期而本路线没有');
  }

  if (profileA.negativeBalanceMonths !== profileB.negativeBalanceMonths) {
    const safer = profileA.negativeBalanceMonths < profileB.negativeBalanceMonths ? 'routeA' : 'routeB';
    const riskier = safer === 'routeA' ? 'routeB' : 'routeA';
    const rP = riskier === 'routeA' ? profileA : profileB;
    put(safer, riskier,
      '全程未出现（或更少出现）现金不足',
      `有 ${rP.negativeBalanceMonths} 个月现金不足，最早出现在第 ${rP.firstDeficitMonth} 月，需依赖借款或消耗储备`);
  }

  return {
    resultA,
    resultB,
    differences: {
      finalSavings: saveDiff,
      totalIncome: incomeDiff,
      totalExpense: expenseDiff,
      minBalance: minDiff,
      safetyBufferMonths: bufferDiff,
    },
    riskComparison: { routeA: profileA, routeB: profileB },
    prosCons,
  };
}
