import { compareRoutes, effectiveIncomeAt, formatCNY, simulateRoute } from './engine';
import { RouteInputError, validateRouteInput } from './validate';
import { EXAMPLE_ROUTES } from './examples';
import { LIFE_EVENT_TYPES, RAISE_INTERVAL_MONTHS, SIMULATION_MONTHS, SNAPSHOT_MONTHS } from './types';
import { isLifeEventType } from './events';
import {
  WHATIF_PARAMETERS,
  WHATIF_PARAMETER_LABELS,
  WhatIfError,
  buildBranchInput,
  compareScenarioBranch,
  createScenarioBranch,
  describeBranchChanges,
  diffEvents,
  editableEventsOf,
  firstDivergenceMonth,
} from './whatif';
import { BRANCH_STORAGE_KEY, BranchStore, defaultStorage } from './whatif-store';

export const OneDecision = {
  version: '0.3.0',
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
  whatif: {
    WHATIF_PARAMETERS,
    WHATIF_PARAMETER_LABELS,
    WhatIfError,
    buildBranchInput,
    createScenarioBranch,
    compareScenarioBranch,
    describeBranchChanges,
    diffEvents,
    editableEventsOf,
    firstDivergenceMonth,
    BranchStore,
    BRANCH_STORAGE_KEY,
    defaultStorage,
  },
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
export type {
  BranchComparison,
  BranchSpec,
  BuiltBranchInput,
  EventChangeInput,
  EventChangeRecord,
  ParameterChange,
  ScenarioBranch,
  WhatIfParameter,
} from './whatif';
export type { KeyValueStorage } from './whatif-store';

// 覆盖三种加载方式：<script> 传统标签、<script type="module">、Node 端 import（测试用）。
if (typeof globalThis !== 'undefined') {
  (globalThis as unknown as Record<string, unknown>).OneDecision = OneDecision;
}

export default OneDecision;
