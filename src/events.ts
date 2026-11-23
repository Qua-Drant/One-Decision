import {
  LIFE_EVENT_TYPES,
  SIMULATION_MONTHS,
  type LifeEvent,
  type LifeEventType,
  type RouteInput,
} from './types';

/**
 * 同月事件处理顺序（数字越小越先处理）：
 * 0 职业与考试状态事件 → 1 支出水平变化 → 2 一次性支出。
 * 同月同优先级按输入数组顺序处理；后处理的收入事件覆盖先处理的。
 */
const EVENT_PRIORITY: Record<LifeEventType, number> = {
  job_start: 0,
  promotion: 0,
  job_change: 0,
  pay_cut: 0,
  pay_raise: 0,
  unemployment: 0,
  reemployment: 0,
  postgrad_prep: 0,
  postgrad_success: 0,
  postgrad_failure: 0,
  civil_prep: 0,
  civil_success: 0,
  civil_failure: 0,
  rent_change: 1,
  city_migration: 1,
  relocation: 2,
  major_purchase: 2,
  medical_expense: 2,
};

export function eventPriority(type: LifeEventType): number {
  return EVENT_PRIORITY[type];
}

export function isLifeEventType(x: unknown): x is LifeEventType {
  return typeof x === 'string' && (LIFE_EVENT_TYPES as readonly string[]).includes(x);
}

/** eventType 与 financialImpact.kind 的对应关系（校验用） */
export const EXPECTED_IMPACT_KIND: Record<LifeEventType, string> = {
  job_start: 'income_change',
  promotion: 'income_change',
  pay_raise: 'income_change',
  pay_cut: 'income_change',
  civil_success: 'income_change',
  postgrad_success: 'income_change',
  job_change: 'job_change',
  unemployment: 'income_pause',
  reemployment: 'income_resume',
  postgrad_prep: 'exam_prep',
  civil_prep: 'exam_prep',
  postgrad_failure: 'exam_failure',
  civil_failure: 'exam_failure',
  relocation: 'one_time_expense',
  major_purchase: 'one_time_expense',
  medical_expense: 'one_time_expense',
  rent_change: 'expense_change',
  city_migration: 'expense_change',
};

/** 旧版失业事件 → 统一 LifeEvent（eventId 加 legacy- 前缀，避免与用户事件冲突） */
export function normalizeLegacyEvents(route: RouteInput): LifeEvent[] {
  const out: LifeEvent[] = [];
  route.unemploymentEvents.forEach((e, i) => {
    out.push({
      eventId: `legacy-unemployment-${i}`,
      eventType: 'unemployment',
      month: e.startMonth,
      title: e.reason ?? '失业',
      financialImpact: { kind: 'income_pause', durationMonths: e.durationMonths },
    });
  });
  route.majorExpenses.forEach((e, i) => {
    out.push({
      eventId: `legacy-expense-${i}`,
      eventType: 'major_purchase',
      month: e.month,
      title: e.label ?? '大额支出',
      financialImpact: { kind: 'one_time_expense', amount: e.amount },
    });
  });
  return out;
}

/** 合并旧版与新版事件，按（月份, 优先级, 输入顺序）稳定排序 */
export function collectEvents(route: RouteInput): LifeEvent[] {
  const all = [...normalizeLegacyEvents(route), ...(route.lifeEvents ?? [])];
  return all
    .map((event, index) => ({ event, index }))
    .sort((a, b) => {
      if (a.event.month !== b.event.month) return a.event.month - b.event.month;
      const pa = eventPriority(a.event.eventType);
      const pb = eventPriority(b.event.eventType);
      if (pa !== pb) return pa - pb;
      return a.index - b.index;
    })
    .map((x) => x.event);
}

export function groupEventsByMonth(events: LifeEvent[]): Map<number, LifeEvent[]> {
  const map = new Map<number, LifeEvent[]>();
  for (const e of events) {
    const list = map.get(e.month);
    if (list) list.push(e);
    else map.set(e.month, [e]);
  }
  return map;
}

/** 失业/空窗持续期的结束月（含），超出 36 截断；null  duration 表示到模拟结束 */
export function pauseEndMonth(startMonth: number, durationMonths: number | null): number {
  if (durationMonths === null) return SIMULATION_MONTHS;
  return Math.min(startMonth + durationMonths - 1, SIMULATION_MONTHS);
}