import type { LifeEvent, RouteInput } from '../types';
import type { EventChangeInput, WhatIfParameter } from '../whatif';

/** 信息溯源：用户明确提供 / AI 推断 / 未知。unknown 的 value 必须为 null。 */
export type InfoSource = 'stated' | 'inferred' | 'unknown';

export interface ProfileField<T> {
  value: T | null;
  source: InfoSource;
  basis?: string;
}

export type RiskPreference = 'conservative' | 'balanced' | 'aggressive';

export interface AIUserProfile {
  age: ProfileField<number>;
  educationStage: ProfileField<string>;
  currentCity: ProfileField<string>;
  currentOccupation: ProfileField<string>;
  jobOffers: { value: string[]; source: InfoSource; basis?: string };
  savings: ProfileField<number>;
  monthlyIncome: ProfileField<number>;
  monthlyExpense: ProfileField<number>;
  riskPreference: ProfileField<RiskPreference>;
  horizonMonths: ProfileField<number>;
}

export interface AIDecisionContext {
  dilemma: string;
  options: string[];
}

/** AI 生成的候选路线；events 必须符合第一阶段 LifeEvent 结构 */
export interface AIRoute {
  routeId: string;
  routeName: string;
  city: string;
  occupation: string;
  initialSavings: number;
  monthlyIncome: number;
  monthlyExpense: number;
  incomeGrowthRate: number;
  events: LifeEvent[];
  assumptions: string[];
}

export interface ClarificationQuestion {
  id: string;
  question: string;
  why?: string;
  suggestedAnswers?: string[];
}

/** AI 顾问完整响应契约（与 server/prompt.mjs 的 JSON 约束一一对应） */
export interface AIAdvisorResponse {
  userProfile: AIUserProfile;
  decisionContext: AIDecisionContext;
  routeA: AIRoute | null;
  routeB: AIRoute | null;
  missingInformation: string[];
  assumptions: string[];
  clarificationQuestions: ClarificationQuestion[];
}

export interface AIValidationResult {
  valid: boolean;
  errors: string[];
  warnings: string[];
  /** Schema 通过后的规范化响应；失败为 null */
  response: AIAdvisorResponse | null;
  /** 仅当两条路线均存在且通过引擎输入校验时非 null，可直接交给 simulateRoute */
  routes: [RouteInput, RouteInput] | null;
}

export interface ClarificationAnswer {
  question: string;
  answer: string;
}

/** AI 对自然语言 What If 请求的结构化修改提议（只含修改意图，不含任何计算结果） */
export interface WhatIfProposal {
  branchName: string;
  description: string;
  parameterChanges: Array<{ parameter: WhatIfParameter; value: number }>;
  eventChanges: EventChangeInput[];
  /** AI 自行估计的数值（如涨薪幅度、空窗时长），必须向用户明示 */
  assumptions: string[];
  /** 向用户解释修改了哪些条件、为什么这样映射 */
  explanation: string;
}

export interface WhatIfValidationResult {
  valid: boolean;
  errors: string[];
  warnings: string[];
  proposal: WhatIfProposal | null;
  /** 提议应用到原路线副本后的完整输入（已通过引擎输入校验），供确认表单预填 */
  previewInput: RouteInput | null;
}