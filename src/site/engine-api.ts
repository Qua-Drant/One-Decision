/**
 * 站点专用引擎入口：直连纯净计算模块，不经 src/index.ts（其携带 localStorage 存储），
 * 不引入任何 UI 组件 / AI 服务。打包产物零网络、零存储、零 Key。
 */
import { simulateRoute, compareRoutes, formatCNY, round1, round2, riskProfileOf } from '../engine';
import { validateRouteInput, RouteInputError } from '../validate';
import { LIFE_EVENT_TYPES, SIMULATION_MONTHS } from '../types';
import { isLifeEventType, EXPECTED_IMPACT_KIND } from '../events';
import {
  WHATIF_PARAMETERS,
  WHATIF_PARAMETER_LABELS,
  buildBranchInput,
  createScenarioBranch,
  editableEventsOf,
  diffEvents,
  describeBranchChanges,
} from '../whatif';
import { EXAMPLE_ROUTES } from '../examples';
import { EVENT_TYPE_LABELS, EVENT_TYPE_GROUPS, CAREER_STATUS_LABELS } from '../ui/labels';
import { pickSavingsWinner, pickSaferRoute } from '../ui/present';
import type { RouteInput, RouteResult, ComparisonResult, LifeEvent, LifeEventType } from '../types';

export const EngineAPI = {
  SIMULATION_MONTHS,
  LIFE_EVENT_TYPES,
  isLifeEventType,
  EXPECTED_IMPACT_KIND,
  simulateRoute,
  compareRoutes,
  validateRouteInput,
  RouteInputError,
  formatCNY,
  round1,
  round2,
  riskProfileOf,
  EXAMPLE_ROUTES,
  WHATIF_PARAMETERS,
  WHATIF_PARAMETER_LABELS,
  buildBranchInput,
  createScenarioBranch,
  editableEventsOf,
  diffEvents,
  describeBranchChanges,
  labels: { EVENT_TYPE_LABELS, EVENT_TYPE_GROUPS, CAREER_STATUS_LABELS },
  present: { pickSavingsWinner, pickSaferRoute },
};

export {
  simulateRoute,
  compareRoutes,
  validateRouteInput,
  formatCNY,
  round1,
  round2,
  EXAMPLE_ROUTES,
  EVENT_TYPE_LABELS,
  EVENT_TYPE_GROUPS,
  CAREER_STATUS_LABELS,
  editableEventsOf,
  isLifeEventType,
  EXPECTED_IMPACT_KIND,
  LIFE_EVENT_TYPES,
  SIMULATION_MONTHS,
};
export type { RouteInput, RouteResult, ComparisonResult, LifeEvent, LifeEventType };