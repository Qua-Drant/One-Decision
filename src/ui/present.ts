import type { ComparisonResult, RouteResult, RouteRiskProfile } from '../types';
import { formatCNY, round1, round2 } from '../engine';
import { riskProfileOf } from '../engine';

export type Side = 'A' | 'B' | 'tie';

export interface SavingsVerdict {
  winner: Side;
  text: string;
}

export interface SafetyVerdict {
  winner: Side;
  reasons: string[];
}

export function pickSavingsWinner(cmp: ComparisonResult): SavingsVerdict {
  const d = cmp.differences.finalSavings;
  if (d === 0) return { winner: 'tie', text: '两条路线三年后存款持平。' };
  const winner = d > 0 ? cmp.resultA : cmp.resultB;
  const loser = d > 0 ? cmp.resultB : cmp.resultA;
  return {
    winner: d > 0 ? 'A' : 'B',
    text: `三年后存款更多的是「${winner.routeName}」：${formatCNY(winner.totals.finalSavings)}，比「${loser.routeName}」多 ${formatCNY(Math.abs(d))}。`,
  };
}

/**
 * 安全性判定（仅基于引擎已算出的结果，不重新模拟）：
 * 1) 现金不足月数更少 → 2) 最低余额更高 → 3) 安全缓冲更长 → 4) 失业月数更少。
 */
export function pickSaferRoute(cmp: ComparisonResult): SafetyVerdict {
  const pa = cmp.riskComparison.routeA;
  const pb = cmp.riskComparison.routeB;
  const ra = cmp.resultA;
  const rb = cmp.resultB;
  const nameA = ra.routeName;
  const nameB = rb.routeName;
  const reasons: string[] = [];

  if (pa.negativeBalanceMonths !== pb.negativeBalanceMonths) {
    const safer = pa.negativeBalanceMonths < pb.negativeBalanceMonths ? 'A' : 'B';
    reasons.push(
      safer === 'A'
        ? `「${nameA}」现金不足 ${pa.negativeBalanceMonths} 个月，少于「${nameB}」的 ${pb.negativeBalanceMonths} 个月。`
        : `「${nameB}」现金不足 ${pb.negativeBalanceMonths} 个月，少于「${nameA}」的 ${pa.negativeBalanceMonths} 个月。`
    );
    return { winner: safer, reasons };
  }
  if (pa.negativeBalanceMonths > 0) {
    reasons.push(`两条路线各有 ${pa.negativeBalanceMonths} 个月现金不足。`);
  }

  const minDiff = cmp.differences.minBalance;
  if (minDiff !== 0) {
    const safer = minDiff > 0 ? 'A' : 'B';
    const s = safer === 'A' ? ra : rb;
    reasons.push(
      `「${s.routeName}」现金底线更高：三年最低余额 ${formatCNY(s.totals.minBalance.amount)}（第 ${s.totals.minBalance.atMonth} 月）。`
    );
    return { winner: safer, reasons };
  }

  const ba = ra.safetyBufferMonths;
  const bb = rb.safetyBufferMonths;
  if (ba !== bb) {
    if (ba === null || bb === null) {
      const safer = ba === null ? 'A' : 'B';
      reasons.push(`「${safer === 'A' ? nameA : nameB}」月生活支出为 0，存款不会被日常开销消耗。`);
      return { winner: safer, reasons };
    }
    const safer = ba > bb ? 'A' : 'B';
    reasons.push(
      `「${safer === 'A' ? nameA : nameB}」安全缓冲更长：${Math.max(ba, bb)} 个月 vs ${Math.min(ba, bb)} 个月。`
    );
    return { winner: safer, reasons };
  }

  if (pa.unemploymentMonths !== pb.unemploymentMonths) {
    const safer = pa.unemploymentMonths < pb.unemploymentMonths ? 'A' : 'B';
    reasons.push(
      `「${safer === 'A' ? nameA : nameB}」失业敞口更小（${Math.min(pa.unemploymentMonths, pb.unemploymentMonths)} 个月 vs ${Math.max(pa.unemploymentMonths, pb.unemploymentMonths)} 个月）。`
    );
    return { winner: safer, reasons };
  }

  reasons.push('两条路线在现金不足、最低余额、安全缓冲与失业敞口上均持平。');
  return { winner: 'tie', reasons };
}

export function mainRisksOf(result: RouteResult): string[] {
  const profile: RouteRiskProfile = riskProfileOf(result);
  const risks: string[] = [];
  for (const e of result.riskEvents.filter((x) => x.type === 'unemployment')) {
    risks.push(e.message);
  }
  if (profile.negativeBalanceMonths > 0) {
    risks.push(
      `有 ${profile.negativeBalanceMonths} 个月现金不足，最早出现在第 ${profile.firstDeficitMonth} 月，最深缺口 ${formatCNY(-result.totals.minBalance.amount)}，期间需借款或消耗储备。`
    );
  }
  if (profile.majorExpenseCount > 0) {
    risks.push(
      `计划内大额支出 ${profile.majorExpenseCount} 笔、共 ${formatCNY(profile.majorExpenseTotal)}（本身不是风险，但会压缩现金缓冲）。`
    );
  }
  if (risks.length === 0) risks.push('模拟期内未触发财务风险事件。');
  return risks;
}

/** 机会成本：选择 X 即放弃 Y 的相对优势，全部由引擎结果推导 */
export function opportunityCostOf(cmp: ComparisonResult): { routeA: string[]; routeB: string[] } {
  const build = (mine: RouteResult, other: RouteResult, mineP: RouteRiskProfile, otherP: RouteRiskProfile): string[] => {
    const items: string[] = [];
    const name = other.routeName;
    if (other.totals.finalSavings > mine.totals.finalSavings) {
      items.push(`「${name}」更多的三年后存款（多 ${formatCNY(round2(other.totals.finalSavings - mine.totals.finalSavings))}）`);
    }
    if (other.totals.totalIncome > mine.totals.totalIncome) {
      items.push(`「${name}」更高的三年累计收入（多 ${formatCNY(round2(other.totals.totalIncome - mine.totals.totalIncome))}）`);
    }
    if (other.totals.totalExpense < mine.totals.totalExpense) {
      items.push(`「${name}」更低的三年总支出（少 ${formatCNY(round2(mine.totals.totalExpense - other.totals.totalExpense))}）`);
    }
    if (other.totals.minBalance.amount > mine.totals.minBalance.amount) {
      items.push(`「${name}」更高的现金底线（最低余额 ${formatCNY(other.totals.minBalance.amount)}）`);
    }
    if (otherP.negativeBalanceMonths < mineP.negativeBalanceMonths) {
      items.push(`「${name}」更少的资金缺口月份（${otherP.negativeBalanceMonths} 个月 vs ${mineP.negativeBalanceMonths} 个月）`);
    }
    if (otherP.unemploymentMonths < mineP.unemploymentMonths) {
      items.push(`「${name}」更少的失业期（少 ${mineP.unemploymentMonths - otherP.unemploymentMonths} 个月）`);
    }
    const mb = mine.safetyBufferMonths;
    const ob = other.safetyBufferMonths;
    if (mb !== null && ob !== null && ob > mb) {
      items.push(`「${name}」更长的安全缓冲（${round1(ob)} 个月 vs ${round1(mb)} 个月）`);
    }
    if (items.length === 0) items.push('对方在财务指标上没有明显优势，选择本路线几乎没有财务机会成本。');
    return items;
  };
  return {
    routeA: build(cmp.resultA, cmp.resultB, cmp.riskComparison.routeA, cmp.riskComparison.routeB),
    routeB: build(cmp.resultB, cmp.resultA, cmp.riskComparison.routeB, cmp.riskComparison.routeA),
  };
}
