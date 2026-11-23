import { validateRouteInput } from '../validate';
import { WHATIF_PARAMETERS, WhatIfError, buildBranchInput } from '../whatif';
import type { EventChangeInput } from '../whatif';
import type { LifeEvent, RouteInput } from '../types';
import type {
  AIAdvisorResponse,
  AIRoute,
  AIUserProfile,
  AIValidationResult,
  InfoSource,
  ProfileField,
  WhatIfProposal,
  WhatIfValidationResult,
} from './types';

const SOURCES: readonly InfoSource[] = ['stated', 'inferred', 'unknown'];
const RISK_VALUES = ['conservative', 'balanced', 'aggressive'];

function isObj(x: unknown): x is Record<string, unknown> {
  return typeof x === 'object' && x !== null && !Array.isArray(x);
}

function isFiniteNumber(x: unknown): x is number {
  return typeof x === 'number' && Number.isFinite(x);
}

function isStringArray(x: unknown): x is string[] {
  return Array.isArray(x) && x.every((s) => typeof s === 'string');
}

/** 校验单个溯源字段；unknown 必须 value=null，stated/inferred 必须有值 */
function checkField<T>(
  raw: unknown,
  path: string,
  kind: 'number' | 'string' | 'risk',
  errors: string[],
  checkValue?: (v: unknown) => boolean
): ProfileField<T> | null {
  if (!isObj(raw)) {
    errors.push(`${path} 必须是含 value/source 的对象。`);
    return null;
  }
  const source = raw.source;
  if (typeof source !== 'string' || !SOURCES.includes(source as InfoSource)) {
    errors.push(`${path}.source 必须是 stated / inferred / unknown。`);
    return null;
  }
  if (raw.basis !== undefined && typeof raw.basis !== 'string') {
    errors.push(`${path}.basis 必须是字符串（可省略）。`);
    return null;
  }
  const value = raw.value;
  if (source === 'unknown') {
    if (value !== null) errors.push(`${path}：source 为 unknown 时 value 必须为 null（不允许把推测当事实）。`);
  } else {
    const typeOk =
      kind === 'number' ? isFiniteNumber(value) : kind === 'string' ? typeof value === 'string' && value.trim() !== '' : RISK_VALUES.includes(value as string);
    if (!typeOk || (checkValue && !checkValue(value))) {
      errors.push(`${path}：source 为 ${source} 时 value 必须是有效的${kind === 'number' ? '有限数字' : kind === 'string' ? '非空字符串' : '风险偏好枚举'}。`);
      return null;
    }
  }
  return { value: value as T | null, source: source as InfoSource, basis: raw.basis as string | undefined };
}

function checkProfile(raw: unknown, errors: string[]): AIUserProfile | null {
  if (!isObj(raw)) {
    errors.push('userProfile 必须是对象。');
    return null;
  }
  const p: Partial<AIUserProfile> = {};
  p.age = checkField<number>(raw.age, 'userProfile.age', 'number', errors, (v) => (v as number) > 0 && (v as number) < 120) ?? undefined;
  p.educationStage = checkField<string>(raw.educationStage, 'userProfile.educationStage', 'string', errors) ?? undefined;
  p.currentCity = checkField<string>(raw.currentCity, 'userProfile.currentCity', 'string', errors) ?? undefined;
  p.currentOccupation = checkField<string>(raw.currentOccupation, 'userProfile.currentOccupation', 'string', errors) ?? undefined;
  p.savings = checkField<number>(raw.savings, 'userProfile.savings', 'number', errors, (v) => (v as number) >= 0) ?? undefined;
  p.monthlyIncome = checkField<number>(raw.monthlyIncome, 'userProfile.monthlyIncome', 'number', errors, (v) => (v as number) >= 0) ?? undefined;
  p.monthlyExpense = checkField<number>(raw.monthlyExpense, 'userProfile.monthlyExpense', 'number', errors, (v) => (v as number) >= 0) ?? undefined;
  p.riskPreference = checkField(raw.riskPreference, 'userProfile.riskPreference', 'risk', errors) ?? undefined;
  p.horizonMonths = checkField<number>(raw.horizonMonths, 'userProfile.horizonMonths', 'number', errors, (v) => (v as number) >= 1) ?? undefined;

  const offers = raw.jobOffers;
  if (!isObj(offers) || !isStringArray(offers.value) || typeof offers.source !== 'string' || !SOURCES.includes(offers.source as InfoSource)) {
    errors.push('userProfile.jobOffers 必须是 { value: 字符串数组, source } 结构。');
  } else if (offers.source === 'unknown' && offers.value.length > 0) {
    errors.push('userProfile.jobOffers：source 为 unknown 时 value 必须为空数组。');
  } else {
    p.jobOffers = { value: offers.value, source: offers.source as InfoSource, basis: typeof offers.basis === 'string' ? offers.basis : undefined };
  }

  const keys: Array<keyof AIUserProfile> = ['age', 'educationStage', 'currentCity', 'currentOccupation', 'jobOffers', 'savings', 'monthlyIncome', 'monthlyExpense', 'riskPreference', 'horizonMonths'];
  if (keys.some((k) => p[k] === undefined)) return null;
  return p as AIUserProfile;
}

/** AIRoute → 引擎 RouteInput；事件交给现有 validateRouteInput 做严格校验 */
export function mapAIRouteToRouteInput(route: AIRoute): RouteInput {
  return {
    routeId: route.routeId,
    routeName: route.routeName,
    city: route.city,
    occupation: route.occupation,
    initialSavings: route.initialSavings,
    monthlyIncome: route.monthlyIncome,
    monthlyExpense: route.monthlyExpense,
    incomeGrowthRate: route.incomeGrowthRate,
    unemploymentEvents: [],
    majorExpenses: [],
    lifeEvents: route.events,
  };
}

function checkRoute(raw: unknown, path: string, errors: string[], warnings: string[]): AIRoute | null {
  if (!isObj(raw)) {
    errors.push(`${path} 必须是路线对象或 null。`);
    return null;
  }
  const events = raw.events ?? [];
  if (!Array.isArray(events)) {
    errors.push(`${path}.events 必须是数组（可为空）。`);
    return null;
  }
  const assumptions = raw.assumptions ?? [];
  if (!isStringArray(assumptions)) {
    errors.push(`${path}.assumptions 必须是字符串数组。`);
    return null;
  }
  const candidate = {
    routeId: raw.routeId,
    routeName: raw.routeName,
    city: raw.city,
    occupation: raw.occupation,
    initialSavings: raw.initialSavings,
    monthlyIncome: raw.monthlyIncome,
    monthlyExpense: raw.monthlyExpense,
    incomeGrowthRate: raw.incomeGrowthRate,
    unemploymentEvents: [],
    majorExpenses: [],
    lifeEvents: events,
  };
  const v = validateRouteInput(candidate);
  if (!v.valid) {
    for (const e of v.errors) errors.push(`${path}：${e}`);
    return null;
  }
  warnings.push(...v.warnings.map((w) => `${path}：${w}`));
  return {
    routeId: raw.routeId as string,
    routeName: raw.routeName as string,
    city: raw.city as string,
    occupation: raw.occupation as string,
    initialSavings: raw.initialSavings as number,
    monthlyIncome: raw.monthlyIncome as number,
    monthlyExpense: raw.monthlyExpense as number,
    incomeGrowthRate: raw.incomeGrowthRate as number,
    events: events as LifeEvent[],
    assumptions,
  };
}

/**
 * 校验 AI 响应：JSON 解析（若传入字符串）→ 逐字段 Schema 校验 → 路线映射并复用引擎输入校验。
 * 任何错误都会使 routes=null，非法数据绝不允许进入计算引擎。
 */
export function validateAIResponse(raw: unknown): AIValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];
  const fail = (): AIValidationResult => ({ valid: false, errors, warnings, response: null, routes: null });

  let obj = raw;
  if (typeof obj === 'string') {
    try {
      obj = JSON.parse(obj);
    } catch {
      errors.push('AI 输出不是合法 JSON。');
      return fail();
    }
  }
  if (!isObj(obj)) {
    errors.push('AI 输出必须是 JSON 对象。');
    return fail();
  }

  const profile = checkProfile(obj.userProfile, errors);

  const ctx = obj.decisionContext;
  let decisionContext: AIAdvisorResponse['decisionContext'] | null = null;
  if (!isObj(ctx) || typeof ctx.dilemma !== 'string' || ctx.dilemma.trim() === '' || !isStringArray(ctx.options)) {
    errors.push('decisionContext 必须含非空 dilemma 字符串与 options 字符串数组。');
  } else {
    decisionContext = { dilemma: ctx.dilemma, options: ctx.options };
  }

  const routeA = obj.routeA === null ? null : checkRoute(obj.routeA, 'routeA', errors, warnings);
  const routeB = obj.routeB === null ? null : checkRoute(obj.routeB, 'routeB', errors, warnings);

  const missingInformation = obj.missingInformation ?? [];
  if (!isStringArray(missingInformation)) errors.push('missingInformation 必须是字符串数组。');
  const assumptions = obj.assumptions ?? [];
  if (!isStringArray(assumptions)) errors.push('assumptions 必须是字符串数组。');

  const questions: AIAdvisorResponse['clarificationQuestions'] = [];
  const rawQuestions = obj.clarificationQuestions ?? [];
  if (!Array.isArray(rawQuestions)) {
    errors.push('clarificationQuestions 必须是数组。');
  } else {
    rawQuestions.forEach((q: unknown, i: number) => {
      if (!isObj(q) || typeof q.id !== 'string' || typeof q.question !== 'string' || q.question.trim() === '') {
        errors.push(`clarificationQuestions[${i}] 必须含 id 与非空 question 字符串。`);
        return;
      }
      if (q.suggestedAnswers !== undefined && !isStringArray(q.suggestedAnswers)) {
        errors.push(`clarificationQuestions[${i}].suggestedAnswers 必须是字符串数组。`);
        return;
      }
      questions.push({
        id: q.id,
        question: q.question,
        why: typeof q.why === 'string' ? q.why : undefined,
        suggestedAnswers: q.suggestedAnswers as string[] | undefined,
      });
    });
    if (questions.length > 3) warnings.push(`补充问题共 ${questions.length} 个，界面只展示影响最大的前 3 个。`);
  }

  if (errors.length > 0 || !profile || !decisionContext) return fail();

  const response: AIAdvisorResponse = {
    userProfile: profile,
    decisionContext,
    routeA,
    routeB,
    missingInformation: missingInformation as string[],
    assumptions: assumptions as string[],
    clarificationQuestions: questions,
  };

  let routes: [RouteInput, RouteInput] | null = null;
  if (routeA && routeB) {
    routes = [mapAIRouteToRouteInput(routeA), mapAIRouteToRouteInput(routeB)];
  } else if (routeA || routeB) {
    warnings.push('AI 只生成了一条路线；需要两条路线都有效才能进入模拟。');
  }

  return { valid: true, errors, warnings, response, routes };
}

/**
 * 校验 AI 的 What If 修改提议：Schema 逐字段检查 → buildBranchInput 应用到原路线副本
 * → 引擎输入校验闸门。任何错误都会使 proposal/previewInput=null，非法提议绝不进入计算引擎。
 * AI 只负责理解修改意图；实际模拟由 createScenarioBranch 在用户确认后执行。
 */
export function validateWhatIfProposal(raw: unknown, baseRoute: unknown): WhatIfValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];
  const fail = (): WhatIfValidationResult => ({ valid: false, errors, warnings, proposal: null, previewInput: null });

  let obj = raw;
  if (typeof obj === 'string') {
    try {
      obj = JSON.parse(obj);
    } catch {
      errors.push('AI 提议不是合法 JSON。');
      return fail();
    }
  }
  if (!isObj(obj)) {
    errors.push('AI 提议必须是 JSON 对象。');
    return fail();
  }

  const baseCheck = validateRouteInput(baseRoute);
  if (!baseCheck.valid) {
    errors.push(`原路线输入无效，无法应用提议：${baseCheck.errors[0] ?? ''}`);
    return fail();
  }

  if (typeof obj.branchName !== 'string' || obj.branchName.trim() === '') {
    errors.push('branchName 必须是非空字符串。');
  }
  const description = obj.description ?? '';
  if (typeof description !== 'string') errors.push('description 必须是字符串。');
  const explanation = obj.explanation ?? '';
  if (typeof explanation !== 'string') errors.push('explanation 必须是字符串。');
  const assumptions = obj.assumptions ?? [];
  if (!isStringArray(assumptions)) errors.push('assumptions 必须是字符串数组。');

  const parameterChanges: WhatIfProposal['parameterChanges'] = [];
  const rawParams = obj.parameterChanges ?? [];
  if (!Array.isArray(rawParams)) {
    errors.push('parameterChanges 必须是数组（可为空）。');
  } else {
    rawParams.forEach((p: unknown, i: number) => {
      if (!isObj(p) || !(WHATIF_PARAMETERS as readonly string[]).includes(p.parameter as string)) {
        errors.push(`parameterChanges[${i}].parameter 必须是 ${WHATIF_PARAMETERS.join(' / ')} 之一。`);
        return;
      }
      if (!isFiniteNumber(p.value)) {
        errors.push(`parameterChanges[${i}].value 必须是有限数字。`);
        return;
      }
      parameterChanges.push({ parameter: p.parameter as WhatIfProposal['parameterChanges'][number]['parameter'], value: p.value });
    });
  }

  const eventChanges: EventChangeInput[] = [];
  const rawEvents = obj.eventChanges ?? [];
  if (!Array.isArray(rawEvents)) {
    errors.push('eventChanges 必须是数组（可为空）。');
  } else {
    rawEvents.forEach((c: unknown, i: number) => {
      const prefix = `eventChanges[${i}]`;
      if (!isObj(c) || (c.op !== 'add' && c.op !== 'modify' && c.op !== 'remove')) {
        errors.push(`${prefix}.op 必须是 add / modify / remove。`);
        return;
      }
      if (c.op === 'add') {
        if (!isObj(c.event)) {
          errors.push(`${prefix}：add 必须提供完整 event 对象。`);
          return;
        }
        eventChanges.push({ op: 'add', event: c.event as unknown as LifeEvent });
      } else if (c.op === 'modify') {
        if (typeof c.eventId !== 'string' || c.eventId.trim() === '' || !isObj(c.event)) {
          errors.push(`${prefix}：modify 必须提供原路线中存在的 eventId 与完整 event 对象。`);
          return;
        }
        eventChanges.push({ op: 'modify', eventId: c.eventId, event: c.event as unknown as LifeEvent });
      } else {
        if (typeof c.eventId !== 'string' || c.eventId.trim() === '') {
          errors.push(`${prefix}：remove 必须提供原路线中存在的 eventId。`);
          return;
        }
        eventChanges.push({ op: 'remove', eventId: c.eventId });
      }
    });
  }

  if (errors.length > 0) return fail();

  const spec = {
    branchName: (obj.branchName as string).trim(),
    description: description as string,
    parameterChanges,
    eventChanges,
  };
  let previewInput: RouteInput;
  try {
    previewInput = buildBranchInput(baseRoute, spec, 'whatif-preview').input;
  } catch (err) {
    if (err instanceof WhatIfError) errors.push(err.message);
    else if (err instanceof Error && err.name === 'RouteInputError') errors.push(err.message);
    else errors.push(err instanceof Error ? err.message : String(err));
    return fail();
  }
  warnings.push(...validateRouteInput(previewInput).warnings);
  if (parameterChanges.length === 0 && eventChanges.length === 0) {
    warnings.push('AI 提议未包含任何修改；请补充描述或手动调整条件。');
  }

  return {
    valid: true,
    errors,
    warnings,
    proposal: {
      branchName: spec.branchName,
      description: spec.description,
      parameterChanges,
      eventChanges,
      assumptions: assumptions as string[],
      explanation: explanation as string,
    },
    previewInput,
  };
}