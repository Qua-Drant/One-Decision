import { HtmlElementBase } from './base';
import type { FinancialImpact, LifeEvent, LifeEventType } from '../types';
import { LIFE_EVENT_TYPES } from '../types';
import { BASE_CSS } from './styles';
import { EVENT_TYPE_GROUPS, EVENT_TYPE_LABELS } from './labels';

export interface OdEventsChangeDetail {
  events: LifeEvent[];
}

function clone<T>(x: T): T {
  return JSON.parse(JSON.stringify(x)) as T;
}

function esc(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

let idCounter = 0;
function nextEventId(): string {
  idCounter += 1;
  return `evt-${Date.now().toString(36)}-${idCounter}`;
}

function defaultImpact(type: LifeEventType): FinancialImpact {
  switch (type) {
    case 'job_start':
    case 'promotion':
    case 'pay_raise':
    case 'pay_cut':
    case 'civil_success':
      return { kind: 'income_change', newMonthlyIncome: 10_000 };
    case 'postgrad_success':
      return { kind: 'income_change', newMonthlyIncome: 1_500 };
    case 'job_change':
      return { kind: 'job_change', newMonthlyIncome: 12_000, gapMonths: 1 };
    case 'unemployment':
      return { kind: 'income_pause', durationMonths: 3 };
    case 'reemployment':
      return { kind: 'income_resume', monthlyIncome: null };
    case 'postgrad_prep':
    case 'civil_prep':
      return { kind: 'exam_prep', monthlyIncome: 0, prepCostPerMonth: 1_000 };
    case 'postgrad_failure':
    case 'civil_failure':
      return { kind: 'exam_failure', plan: 'work', newMonthlyIncome: 8_000 };
    case 'relocation':
    case 'major_purchase':
    case 'medical_expense':
      return { kind: 'one_time_expense', amount: 10_000 };
    case 'rent_change':
      return { kind: 'expense_change', newMonthlyExpense: 6_000 };
    case 'city_migration':
      return { kind: 'expense_change', newMonthlyExpense: 6_000, oneTimeCost: 5_000 };
  }
}

function makeEvent(type: LifeEventType, month = 1): LifeEvent {
  return {
    eventId: nextEventId(),
    eventType: type,
    month,
    title: EVENT_TYPE_LABELS[type],
    financialImpact: defaultImpact(type),
  } as LifeEvent;
}

const EDITOR_CSS = `
.head{display:flex;justify-content:space-between;align-items:center;gap:8px}
.empty{color:var(--od-muted,#7A8489);font-size:12px;margin-top:6px}
.ev{border:1px solid var(--od-line,#D9DEE0);border-radius:6px;padding:8px 10px;margin-top:8px}
.ev-head{display:flex;gap:8px;align-items:center}
.ev-head select{flex:1;min-width:0}
.ev-head .month{flex:0 0 96px;display:flex;align-items:center;gap:4px;font-size:12px;color:var(--od-secondary,#5B6871)}
.ev-head .month input{width:56px}
.ev-head button{flex:none;padding:2px 8px}
.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:8px 12px;margin-top:8px}
.field label{display:block;font-size:12px;color:var(--od-secondary,#5B6871);margin-bottom:2px}
.field .unit{font-size:11px;color:var(--od-muted,#7A8489)}
`;

/**
 * 人生事件编辑器：添加 / 修改 / 删除事件，按事件类型渲染对应参数字段。
 * 每次变更派发 od-events-change（bubbles + composed），由路线表单转发触发重算。
 */
export class OdEventEditor extends HtmlElementBase {
  private _events: LifeEvent[] = [];
  private _defaultMonth = 1;

  set events(list: LifeEvent[]) {
    this._events = clone(list);
    if (this.shadowRoot) this.render();
  }
  get events(): LifeEvent[] {
    return clone(this._events);
  }
  /** 新增事件的默认发生月份（What If 面板年份节点联动用），不影响已有事件 */
  set defaultMonth(m: number) {
    if (Number.isInteger(m) && m >= 1 && m <= 36) this._defaultMonth = m;
  }
  get defaultMonth(): number {
    return this._defaultMonth;
  }

  connectedCallback(): void {
    if (this.shadowRoot) return;
    const root = this.attachShadow({ mode: 'open' });
    const style = document.createElement('style');
    style.textContent = BASE_CSS + EDITOR_CSS;
    root.appendChild(style);
    const wrap = document.createElement('div');
    root.appendChild(wrap);
    this.render();
  }

  private typeSelect(i: number, selected: LifeEventType): string {
    const groups = EVENT_TYPE_GROUPS.map((g) =>
      `<optgroup label="${esc(g.label)}">${g.types.map((t) =>
        `<option value="${t}"${t === selected ? ' selected' : ''}>${esc(EVENT_TYPE_LABELS[t])}</option>`).join('')}</optgroup>`).join('');
    return `<select data-ev="${i}" data-f="eventType" title="事件类型">${groups}</select>`;
  }

  private numField(i: number, key: string, label: string, val: number | null | undefined, unit: string): string {
    const shown = val === null || val === undefined ? '' : Number.isFinite(val) ? String(Math.round(val * 100) / 100) : '';
    return `<div class="field"><label>${label} <span class="unit">${esc(unit)}</span></label><input type="number" step="any" data-ev="${i}" data-f="${key}" value="${esc(shown)}"></div>`;
  }

  private impactFields(i: number, e: LifeEvent): string {
    const fi = e.financialImpact;
    switch (fi.kind) {
      case 'income_change':
        return this.numField(i, 'impact.newMonthlyIncome', '新月收入', fi.newMonthlyIncome, '元/月，当月起生效')
          + (e.eventType === 'postgrad_success'
            ? this.numField(i, 'impact.oneTimeCost', '一次性学费等', 'oneTimeCost' in fi ? fi.oneTimeCost : undefined, '元，可空')
            : '');
      case 'job_change':
        return this.numField(i, 'impact.newMonthlyIncome', '新工作月收入', fi.newMonthlyIncome, '元/月')
          + this.numField(i, 'impact.gapMonths', '求职空窗', fi.gapMonths, '月，0=无缝衔接');
      case 'income_pause':
        return this.numField(i, 'impact.durationMonths', '失业时长', fi.durationMonths, '月，空=直到再就业');
      case 'income_resume':
        return this.numField(i, 'impact.monthlyIncome', '再就业月收入', fi.monthlyIncome, '元/月，空=恢复原工资');
      case 'exam_prep':
        return this.numField(i, 'impact.monthlyIncome', '备考期月收入', fi.monthlyIncome, '元/月，由你设定，可为 0')
          + this.numField(i, 'impact.prepCostPerMonth', '备考成本', fi.prepCostPerMonth, '元/月，计入生活支出');
      case 'exam_failure': {
        const plan = `<div class="field"><label>失败后方案</label><select data-ev="${i}" data-f="impact.plan">
          <option value="work"${fi.plan === 'work' ? ' selected' : ''}>按设定收入就业</option>
          <option value="continue_prep"${fi.plan === 'continue_prep' ? ' selected' : ''}>继续备考</option>
        </select></div>`;
        return plan + (fi.plan === 'work'
          ? this.numField(i, 'impact.newMonthlyIncome', '就业月收入', fi.newMonthlyIncome, '元/月')
          : '');
      }
      case 'one_time_expense':
        return this.numField(i, 'impact.amount', '一次性金额', fi.amount, '元，仅当月扣一次');
      case 'expense_change':
        return this.numField(i, 'impact.newMonthlyExpense', '新月生活支出', fi.newMonthlyExpense, '元/月，当月起生效')
          + (e.eventType === 'city_migration'
            ? this.numField(i, 'impact.oneTimeCost', '一次性搬迁费', 'oneTimeCost' in fi ? fi.oneTimeCost : undefined, '元，可空')
            : '');
    }
  }

  private render(): void {
    const wrap = this.shadowRoot!.querySelector('div')!;
    const list = this._events.length === 0
      ? '<div class="empty">暂无人生事件（添加后可模拟职业、考试与生活转折点）</div>'
      : this._events.map((e, i) => `
        <div class="ev">
          <div class="ev-head">
            ${this.typeSelect(i, e.eventType)}
            <span class="month">第<input type="number" step="1" min="1" max="36" data-ev="${i}" data-f="month" value="${Number.isFinite(e.month) ? e.month : ''}">月</span>
            <button type="button" data-del="${i}" title="删除事件">✕</button>
          </div>
          <div class="grid">
            <div class="field"><label>事件名称</label><input type="text" data-ev="${i}" data-f="title" value="${esc(e.title)}"></div>
            <div class="field"><label>描述 <span class="unit">可选</span></label><input type="text" data-ev="${i}" data-f="description" value="${esc(e.description ?? '')}"></div>
            ${this.impactFields(i, e)}
          </div>
        </div>`).join('');
    wrap.innerHTML = `
      <div class="head">
        <h4>人生事件</h4>
        <button type="button" data-act="add">＋ 添加事件</button>
      </div>
      ${list}`;
    this.bind(wrap);
  }

  private bind(wrap: HTMLElement): void {
    wrap.querySelector('[data-act="add"]')!.addEventListener('click', () => {
      this._events.push(makeEvent('major_purchase', this._defaultMonth));
      this.render();
      this.emit();
    });
    wrap.querySelectorAll('[data-del]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this._events.splice(Number((btn as HTMLElement).dataset.del), 1);
        this.render();
        this.emit();
      });
    });
    wrap.querySelectorAll<HTMLInputElement | HTMLSelectElement>('[data-ev]').forEach((inp) => {
      inp.addEventListener('input', () => {
        const i = Number(inp.dataset.ev);
        const f = inp.dataset.f!;
        const e = this._events[i];
        if (!e) return;
        let needsRender = false;
        if (f === 'eventType') {
          const type = inp.value as LifeEventType;
          if (!(LIFE_EVENT_TYPES as readonly string[]).includes(type)) return;
          this._events[i] = {
            eventId: e.eventId,
            eventType: type,
            month: e.month,
            title: e.title,
            description: e.description,
            financialImpact: defaultImpact(type),
          } as LifeEvent;
          needsRender = true;
        } else if (f === 'month') {
          e.month = inp.value === '' ? NaN : Number(inp.value);
        } else if (f === 'title') {
          e.title = inp.value;
        } else if (f === 'description') {
          if (inp.value === '') delete e.description;
          else e.description = inp.value;
        } else if (f.startsWith('impact.')) {
          const key = f.slice('impact.'.length);
          const fi = e.financialImpact as unknown as Record<string, unknown>;
          if (key === 'plan') {
            fi.plan = inp.value;
            needsRender = true;
          } else if (key === 'durationMonths' || (key === 'monthlyIncome' && fi.kind === 'income_resume')) {
            fi[key] = inp.value === '' ? null : Number(inp.value);
          } else if (key === 'oneTimeCost') {
            if (inp.value === '') delete fi.oneTimeCost;
            else fi.oneTimeCost = Number(inp.value);
          } else {
            fi[key] = inp.value === '' ? NaN : Number(inp.value);
          }
        }
        if (needsRender) this.render();
        this.emit();
      });
    });
  }

  private emit(): void {
    this.dispatchEvent(new CustomEvent<OdEventsChangeDetail>('od-events-change', {
      detail: { events: clone(this._events) },
      bubbles: true,
      composed: true,
    }));
  }
}