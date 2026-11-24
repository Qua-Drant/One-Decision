import { HtmlElementBase } from './base';
import type { RouteInput, ValidationResult } from '../types';
import { BASE_CSS } from './styles';
import { OdEventEditor, type OdEventsChangeDetail } from './event-editor';

export interface OdChangeDetail {
  value: RouteInput;
  validation: ValidationResult;
}

type Engine = {
  validateRouteInput(input: unknown): ValidationResult;
};

function engine(): Engine {
  const od = (globalThis as Record<string, unknown>).OneDecision as Engine | undefined;
  if (!od || typeof od.validateRouteInput !== 'function') {
    throw new Error('OneDecision 引擎未加载：请先引入 decision-engine.js，再引入 decision-ui.js。');
  }
  return od;
}

function clone<T>(x: T): T {
  return JSON.parse(JSON.stringify(x)) as T;
}

function esc(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

export const FALLBACK_DEFAULT_ROUTE: RouteInput = {
  routeId: 'route',
  routeName: '我的路线',
  city: '待定城市',
  occupation: '待定职业',
  initialSavings: 50_000,
  monthlyIncome: 12_000,
  monthlyExpense: 7_000,
  incomeGrowthRate: 0.05,
  unemploymentEvents: [],
  majorExpenses: [],
  lifeEvents: [],
};

const FORM_CSS = `
.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:10px 16px;margin-top:8px}
.field{min-width:0}
.field label{display:block;font-size:12px;color:var(--od-secondary,#5B6871);margin-bottom:2px}
.field .unit{font-size:11px;color:var(--od-muted,#7A8489)}
.lists{display:grid;grid-template-columns:1fr 1fr;gap:16px;margin-top:14px}
.lists section{min-width:0}
.lists h4{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
@media (max-width:640px){.lists{grid-template-columns:1fr}}
@container (max-width:560px){.grid{grid-template-columns:1fr 1fr}.lists{grid-template-columns:1fr}}
@container (max-width:360px){.grid{grid-template-columns:1fr}}
.row{display:flex;gap:6px;align-items:center;margin-top:6px}
.row input{flex:1;min-width:0}
.row input.small{flex:0 0 56px}
.row button{flex:none;padding:2px 8px}
.head{display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap}
.empty{color:var(--od-muted,#7A8489);font-size:12px;margin-top:6px}
.events{margin-top:14px}
`;

export class OdRouteForm extends HtmlElementBase {
  private _value: RouteInput | null = null;
  private _defaults: RouteInput | null = null;
  private _draft: RouteInput = clone(FALLBACK_DEFAULT_ROUTE);
  private _title = '路线参数';

  set value(v: RouteInput) {
    this._value = clone(v);
    this._draft = clone(v);
    if (this.shadowRoot) this.render();
  }
  get value(): RouteInput {
    return clone(this._draft);
  }
  set defaults(v: RouteInput) {
    this._defaults = clone(v);
  }
  get defaults(): RouteInput | null {
    return this._defaults ? clone(this._defaults) : null;
  }
  set title(t: string) {
    this._title = t;
    const h = this.shadowRoot?.querySelector('.head h3');
    if (h) h.textContent = t;
  }

  connectedCallback(): void {
    if (this.shadowRoot) return;
    const root = this.attachShadow({ mode: 'open' });
    const style = document.createElement('style');
    style.textContent = BASE_CSS + FORM_CSS;
    root.appendChild(style);
    const wrap = document.createElement('div');
    root.appendChild(wrap);
    this._draft = clone(this._value ?? this._defaults ?? FALLBACK_DEFAULT_ROUTE);
    this.render();
  }

  private render(): void {
    const wrap = this.shadowRoot!.querySelector('div')!;
    const d = this._draft;
    wrap.innerHTML = `
      <div class="card">
        <div class="head">
          <h3>${esc(this._title)}</h3>
          <button type="button" data-act="reset">恢复默认参数</button>
        </div>
        <div class="grid">
          ${this.textField('routeName', '路线名称', d.routeName)}
          ${this.textField('city', '所在城市', d.city)}
          ${this.textField('occupation', '职业方向', d.occupation)}
          ${this.numField('initialSavings', '初始存款', d.initialSavings, '元')}
          ${this.numField('monthlyIncome', '税后月收入', d.monthlyIncome, '元/月')}
          ${this.numField('monthlyExpense', '每月生活支出', d.monthlyExpense, '元/月')}
          ${this.numField('incomeGrowthRatePct', '预期收入增长率', d.incomeGrowthRate * 100, '%/年，第12/24月末调薪')}
        </div>
        <div class="lists">
          <section>
            <h4>失业事件 <button type="button" data-act="add-ue">＋ 添加</button></h4>
            <div data-list="ue"></div>
          </section>
          <section>
            <h4>重大额外支出 <button type="button" data-act="add-me">＋ 添加</button></h4>
            <div data-list="me"></div>
          </section>
        </div>
        <section class="events">
          <od-event-editor></od-event-editor>
        </section>
        <div data-role="alerts"></div>
      </div>`;
    this.renderLists();
    this.bindStatic(wrap);
    this.bindEventEditor(wrap);
    this.refreshAlerts();
  }

  private bindEventEditor(wrap: HTMLElement): void {
    const editor = wrap.querySelector('od-event-editor') as OdEventEditor;
    editor.events = this._draft.lifeEvents ?? [];
    editor.addEventListener('od-events-change', (ev) => {
      this._draft.lifeEvents = (ev as CustomEvent<OdEventsChangeDetail>).detail.events;
      this.emit();
    });
  }

  private textField(key: 'routeName' | 'city' | 'occupation', label: string, val: string): string {
    return `<div class="field"><label>${label}</label><input type="text" data-key="${key}" value="${esc(val)}"></div>`;
  }

  private numField(key: string, label: string, val: number, unit: string): string {
    const shown = Number.isFinite(val) ? String(Math.round(val * 100) / 100) : '';
    return `<div class="field"><label>${label} <span class="unit">${esc(unit)}</span></label><input type="number" step="any" data-key="${key}" value="${esc(shown)}"></div>`;
  }

  private renderLists(): void {
    const d = this._draft;
    const ue = this.shadowRoot!.querySelector('[data-list="ue"]')!;
    ue.innerHTML = d.unemploymentEvents.length === 0
      ? '<div class="empty">无失业事件（可添加模拟裁员/待业期）</div>'
      : d.unemploymentEvents.map((e, i) => `
        <div class="row">
          <input class="small" type="number" step="1" placeholder="起始月" title="起始月(1-36)" data-ue="${i}" data-f="startMonth" value="${e.startMonth}">
          <input class="small" type="number" step="1" placeholder="月数" title="持续月数" data-ue="${i}" data-f="durationMonths" value="${e.durationMonths}">
          <input type="text" placeholder="原因（可选）" data-ue="${i}" data-f="reason" value="${esc(e.reason ?? '')}">
          <button type="button" data-del-ue="${i}" title="删除">✕</button>
        </div>`).join('');
    const me = this.shadowRoot!.querySelector('[data-list="me"]')!;
    me.innerHTML = d.majorExpenses.length === 0
      ? '<div class="empty">无大额支出（可添加购房/购车/进修等）</div>'
      : d.majorExpenses.map((e, i) => `
        <div class="row">
          <input class="small" type="number" step="1" placeholder="月份" title="发生月份(1-36)" data-me="${i}" data-f="month" value="${e.month}">
          <input type="number" step="any" placeholder="金额(元)" data-me="${i}" data-f="amount" value="${e.amount}">
          <input type="text" placeholder="用途（可选）" data-me="${i}" data-f="label" value="${esc(e.label ?? '')}">
          <button type="button" data-del-me="${i}" title="删除">✕</button>
        </div>`).join('');

    ue.querySelectorAll('input').forEach((inp) => {
      inp.addEventListener('input', () => {
        const i = Number((inp as HTMLElement).dataset.ue);
        const f = (inp as HTMLElement).dataset.f as 'startMonth' | 'durationMonths' | 'reason';
        const ev = this._draft.unemploymentEvents[i];
        if (!ev) return;
        if (f === 'reason') ev.reason = (inp as HTMLInputElement).value;
        else ev[f] = (inp as HTMLInputElement).value === '' ? NaN : Number((inp as HTMLInputElement).value);
        this.emit();
      });
    });
    me.querySelectorAll('input').forEach((inp) => {
      inp.addEventListener('input', () => {
        const i = Number((inp as HTMLElement).dataset.me);
        const f = (inp as HTMLElement).dataset.f as 'month' | 'amount' | 'label';
        const ev = this._draft.majorExpenses[i];
        if (!ev) return;
        if (f === 'label') ev.label = (inp as HTMLInputElement).value;
        else ev[f] = (inp as HTMLInputElement).value === '' ? NaN : Number((inp as HTMLInputElement).value);
        this.emit();
      });
    });
    ue.querySelectorAll('[data-del-ue]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this._draft.unemploymentEvents.splice(Number((btn as HTMLElement).dataset.delUe), 1);
        this.renderLists();
        this.emit();
      });
    });
    me.querySelectorAll('[data-del-me]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this._draft.majorExpenses.splice(Number((btn as HTMLElement).dataset.delMe), 1);
        this.renderLists();
        this.emit();
      });
    });
  }

  private bindStatic(wrap: HTMLElement): void {
    wrap.querySelectorAll<HTMLInputElement>('.grid input').forEach((inp) => {
      inp.addEventListener('input', () => {
        const key = inp.dataset.key!;
        if (key === 'incomeGrowthRatePct') {
          this._draft.incomeGrowthRate = inp.value === '' ? NaN : Number(inp.value) / 100;
        } else if (key === 'routeName' || key === 'city' || key === 'occupation') {
          this._draft[key] = inp.value;
        } else {
          (this._draft as unknown as Record<string, number>)[key] = inp.value === '' ? NaN : Number(inp.value);
        }
        this.emit();
      });
    });
    wrap.querySelector('[data-act="reset"]')!.addEventListener('click', () => {
      this._draft = clone(this._defaults ?? this._value ?? FALLBACK_DEFAULT_ROUTE);
      this.render();
      this.emit();
    });
    wrap.querySelector('[data-act="add-ue"]')!.addEventListener('click', () => {
      this._draft.unemploymentEvents.push({ startMonth: 1, durationMonths: 1 });
      this.renderLists();
      this.emit();
    });
    wrap.querySelector('[data-act="add-me"]')!.addEventListener('click', () => {
      this._draft.majorExpenses.push({ month: 1, amount: 10_000 });
      this.renderLists();
      this.emit();
    });
  }

  private refreshAlerts(): ValidationResult {
    const validation = engine().validateRouteInput(this._draft);
    const box = this.shadowRoot!.querySelector('[data-role="alerts"]')!;
    let html = '';
    if (!validation.valid) {
      html += `<div class="alert"><strong>输入有误，结果暂按上一次有效参数计算：</strong><ul>${validation.errors.map((e) => `<li>${esc(e)}</li>`).join('')}</ul></div>`;
    }
    if (validation.warnings.length > 0) {
      html += `<div class="alert warn"><strong>提示：</strong><ul>${validation.warnings.map((w) => `<li>${esc(w)}</li>`).join('')}</ul></div>`;
    }
    box.innerHTML = html;
    return validation;
  }

  private emit(): void {
    const validation = this.refreshAlerts();
    this.dispatchEvent(new CustomEvent<OdChangeDetail>('od-change', {
      detail: { value: clone(this._draft), validation },
      bubbles: true,
      composed: true,
    }));
  }
}
