import { compareRoutes, effectiveIncomeAt, formatCNY, simulateRoute } from './engine';
import { RouteInputError, validateRouteInput } from './validate';
import { EXAMPLE_ROUTES } from './examples';
import { LIFE_EVENT_TYPES, RAISE_INTERVAL_MONTHS, SIMULATION_MONTHS, SNAPSHOT_MONTHS } from './types';
import { isLifeEventType } from './events';

export const OneDecision = {
  version: '0.2.0',
  SIMULATION_MONTHS,
  RAISE_INTERVAL_MONTHS,
  SNAPSHOT_MONTHS,
  LIFE_EVENT_TYPES,
  isLifeEventType,
  simulateRoute,
  compareRoutes,
  validateRouteInput,
  effectiveIncomeAt,
  formatCNY,
  RouteInputError,
  EXAMPLE_ROUTES,
};

export type OneDecisionApi = typeof OneDecision;
export type {
  CareerStatus,
  EventTimelineEntry,
  FinancialImpact,
  LifeEvent,
  LifeEventType,
  MonthRecord,
  RouteInput,
  RouteResult,
} from './types';

// 覆盖三种加载方式：<script> 传统标签、<script type="module">、Node 端 import（测试用）。
if (typeof globalThis !== 'undefined') {
  (globalThis as unknown as Record<string, unknown>).OneDecision = OneDecision;
}

export default OneDecision;
