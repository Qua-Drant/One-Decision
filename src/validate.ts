import { LIFE_EVENT_TYPES, SIMULATION_MONTHS, type RouteInput, type ValidationResult } from './types';
import { EXPECTED_IMPACT_KIND, isLifeEventType } from './events';

const LIMITS = {
  maxAmount: 1_000_000_000,
  maxMonthly: 10_000_000,
  minGrowthRate: -0.9,
  maxGrowthRate: 1.0,
};

function isFiniteNumber(x: unknown): x is number {
  return typeof x === 'number' && Number.isFinite(x);
}

function isIntegerInMonthRange(x: unknown): x is number {
  return isFiniteNumber(x) && Number.isInteger(x) && x >= 1 && x <= SIMULATION_MONTHS;
}

export function validateRouteInput(input: unknown): ValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];
  const obj = (input ?? {}) as Record<string, unknown>;

  for (const key of ['routeId', 'routeName', 'city', 'occupation'] as const) {
    const v = obj[key];
    if (typeof v !== 'string' || v.trim() === '') {
      errors.push(`字段 ${key} 必须是非空字符串。`);
    }
  }

  const amountChecks: Array<[string, number, number]> = [
    ['initialSavings', 0, LIMITS.maxAmount],
    ['monthlyIncome', 0, LIMITS.maxMonthly],
    ['monthlyExpense', 0, LIMITS.maxMonthly],
  ];
  for (const [key, min, max] of amountChecks) {
    const v = obj[key];
    if (!isFiniteNumber(v)) {
      errors.push(`字段 ${key} 必须是有限数字（不允许 NaN/Infinity）。`);
    } else if (v < min) {
      errors.push(`字段 ${key} 不能为负数（当前 ${v}）。`);
    } else if (v > max) {
      errors.push(`字段 ${key} 超出合理上限 ${max}（当前 ${v}）。`);
    }
  }

  const rate = obj.incomeGrowthRate;
  if (!isFiniteNumber(rate)) {
    errors.push('字段 incomeGrowthRate 必须是有限数字，如 0.05 表示年涨 5%。');
  } else if (rate < LIMITS.minGrowthRate || rate > LIMITS.maxGrowthRate) {
    errors.push(
      `incomeGrowthRate 必须在 ${LIMITS.minGrowthRate} 到 ${LIMITS.maxGrowthRate} 之间（当前 ${rate}）。`
    );
  }

  const financialChecks: Array<[string, number, number, string]> = [
    ['savingsYieldRate', 0, 0.25, '理财年化收益率'],
    ['debtInterestRate', 0, 0.36, '透支借款年化利率'],
    ['expenseInflationRate', -0.2, 0.3, '生活支出年通胀率'],
    ['annualBonusMonths', 0, 12, '年终奖月薪倍数'],
  ];
  for (const [key, min, max, label] of financialChecks) {
    const value = obj[key];
    if (value === undefined) continue;
    if (!isFiniteNumber(value)) {
      errors.push(`字段 ${key}（${label}）必须是有限数字（不允许 NaN/Infinity）。`);
    } else if (value < min || value > max) {
      errors.push(`字段 ${key}（${label}）必须在 ${min} 到 ${max} 之间（当前 ${value}）。`);
    }
  }

  const ue = obj.unemploymentEvents;
  if (!Array.isArray(ue)) {
    errors.push('字段 unemploymentEvents 必须是数组（可为空）。');
  } else {
    ue.forEach((e: Record<string, unknown>, i: number) => {
      if (!isIntegerInMonthRange(e?.startMonth)) {
        errors.push(`失业事件[${i}]：startMonth 必须是 1-${SIMULATION_MONTHS} 的整数。`);
      }
      if (!isFiniteNumber(e?.durationMonths) || !Number.isInteger(e.durationMonths) || (e.durationMonths as number) < 1) {
        errors.push(`失业事件[${i}]：durationMonths 必须是 >=1 的整数。`);
      } else if (e.startMonth != null && (e.startMonth as number) + (e.durationMonths as number) - 1 > SIMULATION_MONTHS) {
        warnings.push(
          `失业事件[${i}]：结束时间超出第 ${SIMULATION_MONTHS} 月，模拟中按第 ${SIMULATION_MONTHS} 月截断。`
        );
      }
    });
    const starts = ue.map((e: Record<string, unknown>) => e?.startMonth);
    for (let i = 0; i < starts.length; i++) {
      for (let j = i + 1; j < starts.length; j++) {
        if (isFiniteNumber(starts[i]) && isFiniteNumber(starts[j]) && starts[i] === starts[j]) {
          warnings.push(`失业事件[${i}] 与 [${j}] 起始月相同，模拟中会合并处理。`);
        }
      }
    }
  }

  const me = obj.majorExpenses;
  if (!Array.isArray(me)) {
    errors.push('字段 majorExpenses 必须是数组（可为空）。');
  } else {
    me.forEach((e: Record<string, unknown>, i: number) => {
      if (!isIntegerInMonthRange(e?.month)) {
        errors.push(`大额支出[${i}]：month 必须是 1-${SIMULATION_MONTHS} 的整数。`);
      }
      if (!isFiniteNumber(e?.amount) || (e.amount as number) <= 0) {
        errors.push(`大额支出[${i}]：amount 必须是 >0 的有限数字。`);
      } else if ((e.amount as number) > LIMITS.maxAmount) {
        errors.push(`大额支出[${i}]：amount 超出合理上限 ${LIMITS.maxAmount}。`);
      }
    });
  }

  if (obj.lifeEvents !== undefined) {
    validateLifeEvents(obj.lifeEvents, errors, warnings);
  }

  if (isFiniteNumber(obj.monthlyExpense) && obj.monthlyExpense === 0) {
    warnings.push('月生活支出为 0，安全缓冲月数将输出 null（除数为 0）。');
  }

  return { valid: errors.length === 0, errors, warnings };
}

function validateLifeEvents(raw: unknown, errors: string[], warnings: string[]): void {
  if (!Array.isArray(raw)) {
    errors.push('字段 lifeEvents 必须是数组（可为空）。');
    return;
  }
  const seenIds = new Set<string>();
  raw.forEach((e: Record<string, unknown>, i: number) => {
    const prefix = `人生事件[${i}]`;
    if (typeof e?.eventId !== 'string' || e.eventId.trim() === '') {
      errors.push(`${prefix}：eventId 必须是非空字符串。`);
    } else if (seenIds.has(e.eventId)) {
      errors.push(`${prefix}：eventId「${e.eventId}」重复。`);
    } else {
      seenIds.add(e.eventId);
    }
    if (!isIntegerInMonthRange(e?.month)) {
      errors.push(`${prefix}：month 必须是 1-${SIMULATION_MONTHS} 的整数。`);
    }
    if (typeof e?.title !== 'string' || e.title.trim() === '') {
      errors.push(`${prefix}：title 必须是非空字符串。`);
    }
    if (e?.description !== undefined && typeof e.description !== 'string') {
      errors.push(`${prefix}：description 必须是字符串（可省略）。`);
    }
    if (!isLifeEventType(e?.eventType)) {
      errors.push(`${prefix}：eventType 非法，必须是 ${LIFE_EVENT_TYPES.join(' / ')} 之一。`);
      return;
    }
    const impact = e.financialImpact as Record<string, unknown> | null | undefined;
    const expectedKind = EXPECTED_IMPACT_KIND[e.eventType];
    if (!impact || typeof impact !== 'object' || impact.kind !== expectedKind) {
      errors.push(`${prefix}：financialImpact.kind 必须是 ${expectedKind}（与 eventType ${e.eventType} 对应）。`);
      return;
    }

    const checkAmount = (key: string, min: number, max: number, exclusiveMin: boolean): boolean => {
      const v = impact[key];
      if (!isFiniteNumber(v)) {
        errors.push(`${prefix}：financialImpact.${key} 必须是有限数字（不允许 NaN/Infinity）。`);
        return false;
      }
      if (exclusiveMin ? v <= min : v < min) {
        errors.push(`${prefix}：financialImpact.${key} 必须${exclusiveMin ? '大于' : '不小于'} ${min}（当前 ${v}）。`);
        return false;
      }
      if (v > max) {
        errors.push(`${prefix}：financialImpact.${key} 超出合理上限 ${max}（当前 ${v}）。`);
        return false;
      }
      return true;
    };
    const checkOptionalCost = () => {
      if (impact.oneTimeCost !== undefined) checkAmount('oneTimeCost', 0, LIMITS.maxAmount, true);
    };

    switch (impact.kind) {
      case 'income_change':
        checkAmount('newMonthlyIncome', 0, LIMITS.maxMonthly, false);
        if (e.eventType === 'postgrad_success') checkOptionalCost();
        break;
      case 'job_change': {
        checkAmount('newMonthlyIncome', 0, LIMITS.maxMonthly, false);
        const gap = impact.gapMonths;
        if (!isFiniteNumber(gap) || !Number.isInteger(gap) || gap < 0 || gap > SIMULATION_MONTHS) {
          errors.push(`${prefix}：gapMonths 必须是 0-${SIMULATION_MONTHS} 的整数。`);
        }
        break;
      }
      case 'income_pause': {
        const dur = impact.durationMonths;
        if (dur !== null) {
          if (!isFiniteNumber(dur) || !Number.isInteger(dur) || dur < 1) {
            errors.push(`${prefix}：durationMonths 必须是 >=1 的整数，或 null（持续到再就业）。`);
          } else if (isIntegerInMonthRange(e.month) && (e.month as number) + dur - 1 > SIMULATION_MONTHS) {
            warnings.push(`${prefix}：失业结束时间超出第 ${SIMULATION_MONTHS} 月，模拟中按第 ${SIMULATION_MONTHS} 月截断。`);
          }
        }
        break;
      }
      case 'income_resume':
        if (impact.monthlyIncome !== null) checkAmount('monthlyIncome', 0, LIMITS.maxMonthly, false);
        break;
      case 'exam_prep':
        checkAmount('monthlyIncome', 0, LIMITS.maxMonthly, false);
        checkAmount('prepCostPerMonth', 0, LIMITS.maxMonthly, false);
        break;
      case 'exam_failure':
        if (impact.plan !== 'continue_prep' && impact.plan !== 'work') {
          errors.push(`${prefix}：plan 必须是 continue_prep 或 work。`);
        } else if (impact.plan === 'work') {
          if (impact.newMonthlyIncome === undefined) {
            errors.push(`${prefix}：plan 为 work 时必须提供 newMonthlyIncome。`);
          } else {
            checkAmount('newMonthlyIncome', 0, LIMITS.maxMonthly, false);
          }
        } else if (impact.newMonthlyIncome !== undefined) {
          warnings.push(`${prefix}：plan 为 continue_prep 时 newMonthlyIncome 会被忽略。`);
        }
        break;
      case 'one_time_expense':
        checkAmount('amount', 0, LIMITS.maxAmount, true);
        break;
      case 'expense_change':
        checkAmount('newMonthlyExpense', 0, LIMITS.maxMonthly, false);
        if (e.eventType === 'city_migration') checkOptionalCost();
        break;
    }
  });
}

export class RouteInputError extends Error {
  readonly validation: ValidationResult;
  constructor(routeName: string, validation: ValidationResult) {
    super(`路线「${routeName}」输入校验失败：\n- ${validation.errors.join('\n- ')}`);
    this.name = 'RouteInputError';
    this.validation = validation;
  }
}

export function assertValidRouteInput(input: unknown): asserts input is RouteInput {
  const validation = validateRouteInput(input);
  if (!validation.valid) {
    const name = (input as RouteInput | undefined)?.routeName ?? String((input as RouteInput | undefined)?.routeId ?? '未知');
    throw new RouteInputError(name, validation);
  }
}
