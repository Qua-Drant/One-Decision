import { HtmlElementBase } from './base';
import type { ComparisonResult, RouteInput, RouteResult } from '../types';
import type { OdChangeDetail } from './route-form';
import { OdRouteForm } from './route-form';
import { OdRouteResult } from './route-result';
import { OdComparison } from './comparison';
import { OdWhatIf } from './whatif';
import { BASE_CSS } from './styles';

function engine() {
  const od = (globalThis as Record<string, unknown>).OneDecision as
    | {
        simulateRoute(input: unknown): RouteResult;
        compareRoutes(a: unknown, b: unknown): ComparisonResult;
        EXAMPLE_ROUTES: [RouteInput, RouteInput];
      }
    | undefined;
  if (!od || typeof od.compareRoutes !== 'function') {
    throw new Error('OneDecision 引擎未加载：请先引入 decision-engine.js，再引入 decision-ui.js。');
  }
  return od;
}

function clone<T>(x: T): T {
  return JSON.parse(JSON.stringify(x)) as T;
}

const SIM_CSS = `
.routes{display:grid;grid-template-columns:1fr 1fr;gap:16px}
@media (max-width:900px){.routes{grid-template-columns:1fr}}
.results{display:grid;grid-template-columns:1fr 1fr;gap:16px;margin-top:16px}
@media (max-width:900px){.results{grid-template-columns:1fr}}
od-comparison{display:block;margin-top:16px}
.note{margin-top:12px;color:var(--od-muted,#7A8489);font-size:12px}
.sim-tabs{display:flex;flex-wrap:wrap;gap:0;border-bottom:1px solid var(--od-line,#D9DEE0);position:sticky;top:0;background:var(--od-paper,#F4F5F2);z-index:2}
.sim-tabs button{border:none;border-bottom:2px solid transparent;border-radius:0;padding:9px 13px;font-size:13px;color:var(--od-secondary,#5B6871);background:transparent}
.sim-tabs button:hover{color:var(--od-ink,#1C2A35)}
.sim-tabs button[aria-selected="true"]{color:var(--od-now,#C8206A);border-bottom-color:var(--od-now,#C8206A)}
.sim-panel{padding-top:14px}
.results-stack{display:grid;grid-template-columns:1fr;gap:16px}
`;

/**
 * 编排组件：两个参数面板 + 两个结果面板 + 对比区。
 * Props: routes（[RouteInput, RouteInput]）、defaults（可选，重置目标）。
 * 所有计算均调用 OneDecision 引擎，本组件只做状态编排。
 */
export class OdSimulator extends HtmlElementBase {
  private _routes: [RouteInput, RouteInput] | null = null;
  private _defaults: [RouteInput, RouteInput] | null = null;
  private _forms: [OdRouteForm, OdRouteForm] | null = null;
  private _results: [OdRouteResult, OdRouteResult] | null = null;
  private _comparison: OdComparison | null = null;
  private _whatif: OdWhatIf | null = null;

  set routes(pair: [RouteInput, RouteInput]) {
    this._routes = clone(pair);
    if (this._forms) {
      this._forms[0].value = clone(pair[0]);
      this._forms[1].value = clone(pair[1]);
      this.recompute();
    }
  }
  get routes(): [RouteInput, RouteInput] | null {
    return this._forms ? [this._forms[0].value, this._forms[1].value] : this._routes;
  }
  set defaults(pair: [RouteInput, RouteInput]) {
    this._defaults = clone(pair);
    if (this._forms) {
      this._forms[0].defaults = clone(pair[0]);
      this._forms[1].defaults = clone(pair[1]);
    }
  }

  connectedCallback(): void {
    if (this.shadowRoot) return;
    const od = engine();
    const initial = this._routes ?? clone(od.EXAMPLE_ROUTES);
    const defaults = this._defaults ?? clone(initial);
    const root = this.attachShadow({ mode: 'open' });
    const style = document.createElement('style');
    style.textContent = BASE_CSS + SIM_CSS;
    root.appendChild(style);
    const wrap = document.createElement('div');
    const tabsMode = this.getAttribute('layout') === 'tabs';
    wrap.innerHTML = tabsMode
      ? `
      <nav class="sim-tabs" role="tablist" aria-label="调参舱视图">
        <button type="button" role="tab" data-tab="0" aria-selected="true">航线 A 参数</button>
        <button type="button" role="tab" data-tab="1" aria-selected="false">航线 B 参数</button>
        <button type="button" role="tab" data-tab="2" aria-selected="false">What If 分支</button>
        <button type="button" role="tab" data-tab="3" aria-selected="false">完整月度明细</button>
      </nav>
      <div class="sim-panel" data-panel="0"><od-route-form data-side="0"></od-route-form></div>
      <div class="sim-panel" data-panel="1" hidden><od-route-form data-side="1"></od-route-form></div>
      <div class="sim-panel" data-panel="2" hidden><od-whatif></od-whatif></div>
      <div class="sim-panel" data-panel="3" hidden>
        <div class="results-stack">
          <od-route-result data-side="0" monthly-open></od-route-result>
          <od-route-result data-side="1" monthly-open></od-route-result>
        </div>
        <od-comparison></od-comparison>
      </div>
      <p class="note">修改任意参数后自动重新模拟（36 个月 · 人民币税后口径）。演示默认值为虚构情景。</p>`
      : `
      <div class="routes">
        <od-route-form data-side="0"></od-route-form>
        <od-route-form data-side="1"></od-route-form>
      </div>
      <div class="results">
        <od-route-result data-side="0"></od-route-result>
        <od-route-result data-side="1"></od-route-result>
      </div>
      <od-comparison></od-comparison>
      <od-whatif></od-whatif>
      <p class="note">修改任意参数后自动重新模拟（36 个月 · 人民币税后口径）。演示默认值为虚构情景。</p>`;
    root.appendChild(wrap);

    if (tabsMode) {
      const tabBtns = wrap.querySelectorAll<HTMLButtonElement>('[data-tab]');
      const panels = wrap.querySelectorAll<HTMLElement>('[data-panel]');
      tabBtns.forEach((btn) => {
        btn.addEventListener('click', () => {
          const idx = btn.dataset.tab;
          tabBtns.forEach((b) => b.setAttribute('aria-selected', String(b === btn)));
          panels.forEach((p) => {
            p.hidden = p.dataset.panel !== idx;
          });
        });
      });
    }

    const forms = wrap.querySelectorAll('od-route-form');
    const results = wrap.querySelectorAll('od-route-result');
    this._forms = [forms[0] as OdRouteForm, forms[1] as OdRouteForm];
    this._results = [results[0] as OdRouteResult, results[1] as OdRouteResult];
    this._comparison = wrap.querySelector('od-comparison') as OdComparison;
    this._whatif = wrap.querySelector('od-whatif') as OdWhatIf;
    this._whatif.getBaseRoutes = () => [this._forms![0].value, this._forms![1].value];

    this._forms[0].title = '路线 A 参数';
    this._forms[1].title = '路线 B 参数';
    this._forms[0].defaults = clone(defaults[0]);
    this._forms[1].defaults = clone(defaults[1]);
    this._forms[0].value = clone(initial[0]);
    this._forms[1].value = clone(initial[1]);

    wrap.addEventListener('od-change', (ev) => {
      const detail = (ev as CustomEvent<OdChangeDetail>).detail;
      const side = Number(((ev.target as HTMLElement).dataset?.side) ?? -1);
      if (side !== 0 && side !== 1) return;
      this.recompute(detail.value, side, detail.validation.valid);
    });
    this.recompute();
  }

  private recompute(changed?: RouteInput, side?: 0 | 1, changedValid?: boolean): void {
    const od = engine();
    const forms = this._forms!;
    const values: [RouteInput, RouteInput] = [forms[0].value, forms[1].value];
    if (changed && side !== undefined) values[side] = changed;
    const valid: [boolean, boolean] = [true, true];
    if (side !== undefined && changedValid !== undefined) valid[side] = changedValid;

    for (const i of [0, 1] as const) {
      if (!valid[i]) {
        this._results![i].result = null;
        this._results![i].error = '当前参数存在错误，请根据上方提示修正；结果面板保留提示直至参数有效。';
        continue;
      }
      try {
        this._results![i].result = od.simulateRoute(values[i]);
      } catch (err) {
        this._results![i].result = null;
        this._results![i].error = err instanceof Error ? err.message : String(err);
      }
    }

    const bothOk = this._results![0].result !== null && this._results![1].result !== null;
    this._comparison!.comparison = bothOk ? od.compareRoutes(values[0], values[1]) : null;
    this._whatif?.notifyBaseChanged();
  }

  /** 供宿主页面取回当前真实计算结果 */
  getResults(): { resultA: RouteResult | null; resultB: RouteResult | null; comparison: ComparisonResult | null } {
    return {
      resultA: this._results?.[0].result ?? null,
      resultB: this._results?.[1].result ?? null,
      comparison: this._comparison?.comparison ?? null,
    };
  }
}
