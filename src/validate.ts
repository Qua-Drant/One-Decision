import { SIMULATION_MONTHS, type RouteInput, type ValidationResult } from './types';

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

  if (isFiniteNumber(obj.monthlyExpense) && obj.monthlyExpense === 0) {
    warnings.push('月生活支出为 0，安全缓冲月数将输出 null（除数为 0）。');
  }

  return { valid: errors.length === 0, errors, warnings };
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
