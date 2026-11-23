// AI 顾问客户端服务：只与本地服务端 /api/ai 通信，前端不接触任何 API Key。
// 与财务计算逻辑完全隔离：本模块只产出经过校验的 RouteInput，计算仍由 OneDecision 引擎完成。
import { validateAIResponse, validateWhatIfProposal } from './validate';
import type { AIAdvisorResponse, AIValidationResult, ClarificationAnswer, ClarificationQuestion, WhatIfProposal } from './types';
import type { RouteInput } from '../types';

export class AIRequestError extends Error {
  readonly code: string;
  constructor(code: string, message: string) {
    super(message);
    this.name = 'AIRequestError';
    this.code = code;
  }
}

const CLIENT_TIMEOUT_MS = 90_000;

async function postAI(body: Record<string, unknown>): Promise<unknown> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), CLIENT_TIMEOUT_MS);
  let res: Response;
  try {
    res = await fetch('/api/ai', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: controller.signal,
    });
  } catch (err) {
    if ((err as Error)?.name === 'AbortError') {
      throw new AIRequestError('TIMEOUT', 'AI 请求超时，请重试；也可直接使用下方手动输入创建路线。');
    }
    throw new AIRequestError('NETWORK', '无法连接 AI 服务。请先运行 npm run dev 并通过 http://localhost:8787 访问；离线时可使用下方手动输入。');
  } finally {
    clearTimeout(timer);
  }
  let payload: { ok?: boolean; data?: unknown; error?: { code?: string; message?: string } } | null = null;
  try {
    payload = await res.json();
  } catch {
    throw new AIRequestError('BAD_RESPONSE', `AI 服务返回了无法解析的响应（HTTP ${res.status}）。`);
  }
  if (!res.ok || !payload?.ok) {
    const code = payload?.error?.code ?? 'UPSTREAM';
    const message = payload?.error?.message ?? `AI 服务错误（HTTP ${res.status}）。`;
    throw new AIRequestError(code, message);
  }
  return payload.data;
}

function validated(data: unknown): AIValidationResult {
  const result = validateAIResponse(data);
  if (!result.valid || !result.response) {
    throw new AIRequestError('SCHEMA', `AI 输出未通过结构校验，已拦截（不会进入计算引擎）：\n- ${result.errors.slice(0, 5).join('\n- ')}`);
  }
  return result;
}

/** 第一步+第二步：提取用户画像与决策上下文（可能附带补充问题，路线可为 null） */
export async function extractDecisionContext(text: string): Promise<AIValidationResult> {
  return validated(await postAI({ task: 'analyze', text }));
}

/** 第三步：从分析结果中取影响最大的前 3 个补充问题（本地排序截取，不再请求 API） */
export function generateClarificationQuestions(response: AIAdvisorResponse): ClarificationQuestion[] {
  return response.clarificationQuestions.slice(0, 3);
}

/** 第四步：结合补充回答生成两条候选路线；必须两条都通过校验才返回 */
export async function generateCandidateRoutes(
  text: string,
  answers: ClarificationAnswer[],
  previous: AIAdvisorResponse | null
): Promise<{ response: AIAdvisorResponse; routes: [RouteInput, RouteInput]; warnings: string[] }> {
  const result = validated(await postAI({ task: 'refine', text, answers, previous }));
  if (!result.routes || !result.response) {
    throw new AIRequestError('SCHEMA', 'AI 未能生成两条有效路线，已拦截。请重试或补充更多信息；也可直接使用手动输入。');
  }
  return { response: result.response, routes: result.routes, warnings: result.warnings };
}

/** 探测 AI 服务可用性（页面加载时调用，失败不阻塞手动模式） */
export async function checkAIHealth(): Promise<{ available: boolean; aiConfigured: boolean }> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 3000);
  try {
    const res = await fetch('/api/health', { signal: controller.signal });
    if (!res.ok) return { available: false, aiConfigured: false };
    const payload = (await res.json()) as { ok?: boolean; aiConfigured?: boolean };
    return { available: Boolean(payload.ok), aiConfigured: Boolean(payload.aiConfigured) };
  } catch {
    return { available: false, aiConfigured: false };
  } finally {
    clearTimeout(timer);
  }
}

/**
 * What If：把自然语言假设转成结构化修改提议。
 * AI 只产出修改意图；提议经 validateWhatIfProposal 拦截后供用户确认，
 * 实际模拟仍由引擎在 createScenarioBranch 中完成。
 */
export async function proposeWhatIfChanges(
  text: string,
  baseRoute: RouteInput
): Promise<{ proposal: WhatIfProposal; previewInput: RouteInput; warnings: string[] }> {
  const data = await postAI({ task: 'whatif', text, baseRoute });
  const result = validateWhatIfProposal(data, baseRoute);
  if (!result.valid || !result.proposal || !result.previewInput) {
    throw new AIRequestError('SCHEMA', `AI 的 What If 提议未通过结构校验，已拦截（不会进入计算引擎）：\n- ${result.errors.slice(0, 5).join('\n- ')}`);
  }
  return { proposal: result.proposal, previewInput: result.previewInput, warnings: result.warnings };
}