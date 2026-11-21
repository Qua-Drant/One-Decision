import { OdRouteForm, FALLBACK_DEFAULT_ROUTE } from './route-form';
import { OdRouteResult } from './route-result';
import { OdComparison } from './comparison';
import { OdSimulator } from './simulator';
import { mainRisksOf, opportunityCostOf, pickSaferRoute, pickSavingsWinner } from './present';

export const OneDecisionUI = {
  version: '0.1.0',
  FALLBACK_DEFAULT_ROUTE,
  present: { pickSavingsWinner, pickSaferRoute, mainRisksOf, opportunityCostOf },
  components: { OdRouteForm, OdRouteResult, OdComparison, OdSimulator },
};

if (typeof customElements !== 'undefined') {
  if (!customElements.get('od-route-form')) customElements.define('od-route-form', OdRouteForm);
  if (!customElements.get('od-route-result')) customElements.define('od-route-result', OdRouteResult);
  if (!customElements.get('od-comparison')) customElements.define('od-comparison', OdComparison);
  if (!customElements.get('od-simulator')) customElements.define('od-simulator', OdSimulator);
}

if (typeof globalThis !== 'undefined') {
  (globalThis as unknown as Record<string, unknown>).OneDecisionUI = OneDecisionUI;
}

export default OneDecisionUI;
