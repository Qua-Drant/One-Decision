import {
  RAISE_INTERVAL_MONTHS,
  SIMULATION_MONTHS,
  SNAPSHOT_MONTHS,
  type ComparisonResult,
  type MonthRecord,
  type RiskEvent,
  type RouteInput,
  type RouteResult,
  type RouteRiskProfile,
  type UnemploymentEventInput,
  type YearlySnapshot,
} from './types';
import { assertValidRouteInput } from './validate';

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
 * 有效收入 = 税后基数 × (1 + 年调薪率) ^ 已完成的调薪次数 − 失业归零
 * 调薪在第 12、24 月末生效：第 1-12 月 0 次，13-24 月 1 次，25-36 月 2 次。
 */
export function effectiveIncomeAt(route: RouteInput, month: number, unemployed: boolean): number {
  if (unemployed) return 0;
  const raisesApplied = Math.floor((month - 1) / RAISE_INTERVAL_MONTHS);
  return route.monthlyIncome * Math.pow(1 + route.incomeGrowthRate, raisesApplied);
}

function buildYearlySnapshots(months: MonthRecord[], monthlyExpense: number): YearlySnapshot[] {
  return SNAPSHOT_MONTHS.map((atMonth) => {
    const slice = months.slice(0, atMonth);
    const cumulativeIncome = round2(slice.reduce((s, r) => s + r.effectiveIncome, 0));
    const cumulativeExpense = round2(slice.reduce((s, r) => s + r.livingExpense + r.extraExpense, 0));
    const rec = months[atMonth - 1];
    const savings = rec ? rec.closingSavings : 0;
    return {
      atMonth,
      savings,
      cumulativeIncome,
      cumulativeExpense,
      safetyBufferMonths: bufferMonths(savings, monthlyExpense),
    };
  });
}

function bufferMonths(savings: number, monthlyLivingExpense: number): number | null {
  if (monthlyLivingExpense <= 0) return null;
  if (savings <= 0) return 0;
  return round1(savings / monthlyLivingExpense);
}

export function simulateRoute(input: unknown): RouteResult {
  assertValidRouteInput(input);
  const route = input as RouteInput;

  const unemploymentMonths = buildUnemploymentMonthSet(route.unemploymentEvents);
  const extraByMonth = new Map<number, { amount: number; labels: string[] }>();
  for (const e of route.majorExpenses) {
    const prev = extraByMonth.get(e.month) ?? { amount: 0, labels: [] };
    prev.amount += e.amount;
    prev.labels.push(e.label ?? '大额支出');
    extraByMonth.set(e.month, prev);
  }

  const months: MonthRecord[] = [];
  const riskEvents: RiskEvent[] = [];
  let balance = route.initialSavings;
  let minBalance = Infinity;
  let minBalanceMonth = 1;

  for (let m = 1; m <= SIMULATION_MONTHS; m++) {
    const unemployed = unemploymentMonths.has(m);
    const income = round2(effectiveIncomeAt(route, m, unemployed));
    const living = round2(route.monthlyExpense);
    const extraEntry = extraByMonth.get(m);
    const extra = extraEntry ? round2(extraEntry.amount) : 0;
    const opening = round2(balance);
    balance = opening + income - living - extra;

    if (!Number.isFinite(balance)) {
      throw new Error(`第 ${m} 月出现非有限余额，输入超出可计算范围。`);
    }

    const closing = round2(balance);
    months.push({
      month: m,
      openingSavings: opening,
      effectiveIncome: income,
      livingExpense: living,
      extraExpense: extra,
      closingSavings: closing,
      unemployed,
      majorExpenseLabels: extraEntry ? [...extraEntry.labels] : [],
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
    if (extra > 0) {
      // 大额支出本身是计划内事件，不单列为风险，由逐月明细呈现
    }
  }

  const sortedStarts = [...route.unemploymentEvents]
    .map((e) => e.startMonth)
    .filter((s) => unemploymentMonths.has(s))
    .sort((a, b) => a - b);
  const visited = new Set<number>();
  for (const start of sortedStarts) {
    if (visited.has(start)) continue;
    let span = 0;
    let m = start;
    while (m <= SIMULATION_MONTHS && unemploymentMonths.has(m)) {
      visited.add(m);
      span++;
      m++;
    }
    riskEvents.unshift({
      month: start,
      type: 'unemployment',
      severity: span >= 6 ? 'critical' : 'warning',
      message: `第 ${start} 月起失业，收入归零 ${span} 个月，之后按原薪资水平恢复。`,
    });
  }

  const totalIncome = round2(months.reduce((s, r) => s + r.effectiveIncome, 0));
  const totalLivingExpense = round2(months.reduce((s, r) => s + r.livingExpense, 0));
  const totalExtraExpense = round2(months.reduce((s, r) => s + r.extraExpense, 0));
  const finalSavings = months[months.length - 1]!.closingSavings;

  return {
    routeId: route.routeId,
    routeName: route.routeName,
    months,
    yearlySnapshots: buildYearlySnapshots(months, route.monthlyExpense),
    totals: {
      totalIncome,
      totalLivingExpense,
      totalExtraExpense,
      totalExpense: round2(totalLivingExpense + totalExtraExpense),
      finalSavings,
      minBalance: { amount: round2(minBalance), atMonth: minBalanceMonth },
    },
    safetyBufferMonths: bufferMonths(finalSavings, route.monthlyExpense),
    riskEvents,
  };
}

export function riskProfileOf(result: RouteResult): RouteRiskProfile {
  const unemployment = result.riskEvents.filter((e) => e.type === 'unemployment');
  const negative = result.riskEvents.filter((e) => e.type === 'negative_balance');
  const majorTotal = result.months.reduce((s, r) => s + r.extraExpense, 0);
  return {
    unemploymentMonths: unemployment.reduce((s, e) => {
      const mm = e.message.match(/归零 (\d+) 个月/);
      return s + (mm ? Number(mm[1]) : 1);
    }, 0),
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
