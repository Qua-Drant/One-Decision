import { compareRoutes, formatCNY, simulateRoute } from './engine';
import { normalizeLegacyEvents } from './events';
import { assertValidRouteInput } from './validate';
import type { ComparisonResult, LifeEvent, RouteInput, RouteResult } from './types';

/** 可修改的全局财务参数（RouteInput 字段）；失业时长/大额支出金额属于事件级修改 */
export const WHATIF_PARAMETERS = ['initialSavings', 'monthlyIncome', 'monthlyExpense', 'incomeGrowthRate'] as const;
export type WhatIfParameter = (typeof WHATIF_PARAMETERS)[number];

export const WHATIF_PARAMETER_LABELS: Record<WhatIfParameter, string> = {
  initialSavings: '初始存款',
  monthlyIncome: '税后月收入',
  monthlyExpense: '每月生活支出',
  incomeGrowthRate: '预期收入增长率',
};

export interface ParameterChange {
  parameter: WhatIfParameter;
  before: number;
  after: number;
}

/** 用户/AI 提出的事件修改指令 */
export type EventChangeInput =
  | { op: 'add'; event: LifeEvent }
  | { op: 'modify'; eventId: string; event: LifeEvent }
  | { op: 'remove'; eventId: string };

/** 分支相对原路线的事件差异记录（before/after 由系统在实际应用时捕获） */
export interface EventChangeRecord {
  op: 'add' | 'modify' | 'remove';
  eventId: string;
  before?: LifeEvent;
  after?: LifeEvent;
}

export interface BranchSpec {
  branchName: string;
  description?: string;
  parameterChanges?: Array<{ parameter: WhatIfParameter; value: number }>;
  eventChanges?: EventChangeInput[];
}

/**
 * What If 情景分支：原路线的独立副本 + 用户指定的修改 + 引擎真实重算结果。
 * baseRouteInput 为创建时原路线的深拷贝快照，保证原路线后续被编辑也不影响分支比较基准。
 * v1 只支持从原始路线分叉：parentScenarioId === baseScenarioId。
 */
export interface ScenarioBranch {
  branchId: string;
  parentScenarioId: string;
  baseScenarioId: string;
  branchName: string;
  description: string;
  createdAt: string;
  baseRouteInput: RouteInput;
  routeInput: RouteInput;
  modifiedParameters: ParameterChange[];
  modifiedEvents: EventChangeRecord[];
  simulationResult: RouteResult;
}

export class WhatIfError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'WhatIfError';
  }
}

function clone<T>(x: T): T {
  return JSON.parse(JSON.stringify(x)) as T;
}

/** 键排序后的稳定序列化，用于比较两个结构是否实质相同（不受键顺序影响） */
export function canonicalJson(x: unknown): string {
  if (x === null || typeof x !== 'object') return JSON.stringify(x) ?? 'null';
  if (Array.isArray(x)) return `[${x.map(canonicalJson).join(',')}]`;
  const obj = x as Record<string, unknown>;
  const keys = Object.keys(obj).filter((k) => obj[k] !== undefined).sort();
  return `{${keys.map((k) => `${JSON.stringify(k)}:${canonicalJson(obj[k])}`).join(',')}}`;
}

let branchSeq = 0;
function nextBranchId(): string {
  branchSeq += 1;
  return `branch-${Date.now().toString(36)}-${branchSeq}`;
}

function isFiniteNumber(x: unknown): x is number {
  return typeof x === 'number' && Number.isFinite(x);
}

/** 原路线事件归一化为可编辑列表：旧版失业/大额支出转为带 legacy- 前缀 id 的 LifeEvent */
export function editableEventsOf(route: RouteInput): LifeEvent[] {
  return clone([...normalizeLegacyEvents(route), ...(route.lifeEvents ?? [])]);
}

export interface BuiltBranchInput {
  input: RouteInput;
  modifiedParameters: ParameterChange[];
  modifiedEvents: EventChangeRecord[];
}

/**
 * 复制原路线 → 归一化事件 → 应用参数与事件修改 → 引擎输入校验。
 * 不执行模拟；createScenarioBranch 与 AI 提议校验共用此入口，保证同一套规则。
 */
export function buildBranchInput(baseRoute: unknown, spec: BranchSpec, branchId: string): BuiltBranchInput {
  assertValidRouteInput(baseRoute);
  if (typeof branchId !== 'string' || branchId.trim() === '') {
    throw new WhatIfError('branchId 必须是非空字符串。');
  }
  if (!spec || typeof spec.branchName !== 'string' || spec.branchName.trim() === '') {
    throw new WhatIfError('分支名称（branchName）必须是非空字符串。');
  }
  if (spec.description !== undefined && typeof spec.description !== 'string') {
    throw new WhatIfError('分支描述（description）必须是字符串。');
  }

  const base = baseRoute;
  const working = clone(base);
  working.lifeEvents = editableEventsOf(base);
  working.unemploymentEvents = [];
  working.majorExpenses = [];

  const modifiedParameters: ParameterChange[] = [];
  for (const pc of spec.parameterChanges ?? []) {
    if (!pc || !(WHATIF_PARAMETERS as readonly string[]).includes(pc.parameter)) {
      throw new WhatIfError(`不支持修改的参数「${String(pc?.parameter)}」，可选：${WHATIF_PARAMETERS.join(' / ')}。`);
    }
    if (!isFiniteNumber(pc.value)) {
      throw new WhatIfError(`参数 ${pc.parameter} 的新值必须是有限数字。`);
    }
    const before = working[pc.parameter];
    if (pc.value !== before) {
      working[pc.parameter] = pc.value;
      modifiedParameters.push({ parameter: pc.parameter, before, after: pc.value });
    }
  }

  const modifiedEvents: EventChangeRecord[] = [];
  const events = working.lifeEvents;
  for (const change of spec.eventChanges ?? []) {
    if (!change || (change.op !== 'add' && change.op !== 'modify' && change.op !== 'remove')) {
      throw new WhatIfError('事件修改的 op 必须是 add / modify / remove。');
    }
    if (change.op === 'add') {
      const e = change.event;
      if (!e || typeof e.eventId !== 'string' || e.eventId.trim() === '') {
        throw new WhatIfError('新增事件必须携带非空 eventId。');
      }
      if (events.some((x) => x.eventId === e.eventId)) {
        throw new WhatIfError(`新增事件的 eventId「${e.eventId}」与原路线事件重复。`);
      }
      events.push(clone(e));
      modifiedEvents.push({ op: 'add', eventId: e.eventId, after: clone(e) });
    } else if (change.op === 'modify') {
      const i = events.findIndex((x) => x.eventId === change.eventId);
      if (i < 0) {
        throw new WhatIfError(`找不到要修改的事件「${change.eventId}」，它不在原路线中。`);
      }
      if (!change.event || typeof change.event !== 'object') {
        throw new WhatIfError(`修改事件「${change.eventId}」必须提供完整的事件对象。`);
      }
      const before = clone(events[i]!);
      const after = { ...clone(change.event), eventId: change.eventId };
      events[i] = after;
      modifiedEvents.push({ op: 'modify', eventId: change.eventId, before, after: clone(after) });
    } else {
      const i = events.findIndex((x) => x.eventId === change.eventId);
      if (i < 0) {
        throw new WhatIfError(`找不到要删除的事件「${change.eventId}」，它不在原路线中。`);
      }
      const before = clone(events[i]!);
      events.splice(i, 1);
      modifiedEvents.push({ op: 'remove', eventId: change.eventId, before });
    }
  }

  working.routeId = branchId;
  working.routeName = spec.branchName;
  assertValidRouteInput(working);

  return { input: working, modifiedParameters, modifiedEvents };
}

/** 创建独立分支：深拷贝原路线、应用修改、调用现有引擎重新模拟 36 个月。原路线对象不会被改动。 */
export function createScenarioBranch(
  baseRoute: unknown,
  spec: BranchSpec,
  options?: { branchId?: string; createdAt?: string }
): ScenarioBranch {
  assertValidRouteInput(baseRoute);
  const branchId = options?.branchId ?? nextBranchId();
  const built = buildBranchInput(baseRoute, spec, branchId);
  const simulationResult = simulateRoute(built.input);
  // 分支是可持久化结构：创建时即规范化为 JSON 安全形态（剥离显式 undefined 键），
  // 保证 createScenarioBranch 的返回值与存储恢复后的对象形状一致。
  return clone({
    branchId,
    parentScenarioId: baseRoute.routeId,
    baseScenarioId: baseRoute.routeId,
    branchName: spec.branchName,
    description: spec.description ?? '',
    createdAt: options?.createdAt ?? new Date().toISOString(),
    baseRouteInput: clone(baseRoute),
    routeInput: built.input,
    modifiedParameters: built.modifiedParameters,
    modifiedEvents: built.modifiedEvents,
    simulationResult,
  });
}

/** 逐月比较两条结果，返回首个出现差异的月份；完全一致为 null */
export function firstDivergenceMonth(a: RouteResult, b: RouteResult): number | null {
  for (let i = 0; i < a.months.length && i < b.months.length; i++) {
    if (canonicalJson(a.months[i]) !== canonicalJson(b.months[i])) return i + 1;
  }
  return null;
}

export interface BranchComparison {
  /** A = 原路线（创建时快照），B = 分支；复用引擎 compareRoutes，同一套计算规则 */
  comparison: ComparisonResult;
  firstDivergenceMonth: number | null;
}

export function compareScenarioBranch(branch: ScenarioBranch): BranchComparison {
  const comparison = compareRoutes(branch.baseRouteInput, branch.routeInput);
  return {
    comparison,
    firstDivergenceMonth: firstDivergenceMonth(comparison.resultA, comparison.resultB),
  };
}

/** 对比原事件列表与编辑后的列表，按 eventId 自动得出增/改/删指令（UI 事件编辑用） */
export function diffEvents(baseEvents: LifeEvent[], editedEvents: LifeEvent[]): EventChangeInput[] {
  const baseById = new Map(baseEvents.map((e) => [e.eventId, e]));
  const editedIds = new Set(editedEvents.map((e) => e.eventId));
  const out: EventChangeInput[] = [];
  for (const e of editedEvents) {
    const before = baseById.get(e.eventId);
    if (!before) out.push({ op: 'add', event: clone(e) });
    else if (canonicalJson(before) !== canonicalJson(e)) out.push({ op: 'modify', eventId: e.eventId, event: clone(e) });
  }
  for (const e of baseEvents) {
    if (!editedIds.has(e.eventId)) out.push({ op: 'remove', eventId: e.eventId });
  }
  return out;
}

/** 修改条件的中文摘要（只陈述改了什么，不推断现实因果） */
export function describeBranchChanges(branch: ScenarioBranch): string[] {
  const out: string[] = [];
  for (const p of branch.modifiedParameters) {
    const fmt = (v: number) => (p.parameter === 'incomeGrowthRate' ? `${Math.round(v * 1000) / 10}%/年` : formatCNY(v));
    out.push(`${WHATIF_PARAMETER_LABELS[p.parameter]}：${fmt(p.before)} → ${fmt(p.after)}（全局参数，自第 1 月重新计算）`);
  }
  for (const e of branch.modifiedEvents) {
    if (e.op === 'add' && e.after) {
      out.push(`第 ${e.after.month} 月新增事件「${e.after.title}」`);
    } else if (e.op === 'remove' && e.before) {
      out.push(`删除原第 ${e.before.month} 月事件「${e.before.title}」`);
    } else if (e.op === 'modify' && e.before && e.after) {
      const moved = e.before.month !== e.after.month ? `第 ${e.before.month} 月 → 第 ${e.after.month} 月，` : '';
      out.push(`修改事件「${e.after.title}」（${moved}影响参数已更新）`);
    }
  }
  if (out.length === 0) out.push('未检测到任何条件修改（分支与原路线输入一致）。');
  return out;
}