import type { LifeEvent, RouteInput } from '../types';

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