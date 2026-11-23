import { OdRouteForm, FALLBACK_DEFAULT_ROUTE } from './route-form';
import { OdRouteResult } from './route-result';
import { OdComparison } from './comparison';
import { OdSimulator } from './simulator';
import { OdEventEditor } from './event-editor';
import { OdAdvisor } from './advisor';
import { mainRisksOf, opportunityCostOf, pickSaferRoute, pickSavingsWinner } from './present';
import { CAREER_STATUS_LABELS, EVENT_TYPE_LABELS } from './labels';
import { validateAIResponse, mapAIRouteToRouteInput } from '../ai/validate';
import {
  AIRequestError,
  checkAIHealth,
  extractDecisionContext,
  generateCandidateRoutes,
  generateClarificationQuestions,
} from '../ai/service';

export const OneDecisionUI = {
  version: '0.2.0',
  FALLBACK_DEFAULT_ROUTE,
  labels: { EVENT_TYPE_LABELS, CAREER_STATUS_LABELS },
  present: { pickSavingsWinner, pickSaferRoute, mainRisksOf, opportunityCostOf },
  components: { OdRouteForm, OdRouteResult, OdComparison, OdSimulator, OdEventEditor, OdAdvisor },
  ai: { validateAIResponse, mapAIRouteToRouteInput, extractDecisionContext, generateCandidateRoutes, generateClarificationQuestions, checkAIHealth, AIRequestError },
};

if (typeof customElements !== 'undefined') {
  if (!customElements.get('od-event-editor')) customElements.define('od-event-editor', OdEventEditor);
  if (!customElements.get('od-route-form')) customElements.define('od-route-form', OdRouteForm);
  if (!customElements.get('od-route-result')) customElements.define('od-route-result', OdRouteResult);
  if (!customElements.get('od-comparison')) customElements.define('od-comparison', OdComparison);
  if (!customElements.get('od-simulator')) customElements.define('od-simulator', OdSimulator);
  if (!customElements.get('od-advisor')) customElements.define('od-advisor', OdAdvisor);
}

if (typeof globalThis !== 'undefined') {
  (globalThis as unknown as Record<string, unknown>).OneDecisionUI = OneDecisionUI;
}

export default OneDecisionUI;
