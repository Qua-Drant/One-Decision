/**
 * 「全部参数与事件」原生单列抽屉：4 标签页，零 od-* 组件、零存储、零网络。
 * 航线 A 详参 / 航线 B 详参 / 18 类人生事件编排 / 36 个月明细。
 * 修改任何字段实时驱动五幕重算；越界即中文提示，保留上一次合法结果。
 */
import type { VoyageStore, Side } from './store';
import { adaptRouteInput, formatIntCNY } from './analysis';
import {
  validateRouteInput,
  editableEventsOf,
  EVENT_TYPE_LABELS,
  EVENT_TYPE_GROUPS,
  CAREER_STATUS_LABELS,
  EXPECTED_IMPACT_KIND,
} from './engine-api';
import type { LifeEvent, LifeEventType, RouteInput } from '../types';

function esc(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

const TABS = ['航线 A 详参', '航线 B 详参', '人生事件编排', '36 个月明细'];

const FIELDS: Array<{ key: string; label: string; kind: 'text' | 'number' | 'percent' }> = [
  { key: 'routeName', label: '路线名称', kind: 'text' },
  { key: 'city', label: '城市', kind: 'text' },
  { key: 'occupation', label: '职业', kind: 'text' },
  { key: 'initialSavings', label: '初始存款（¥）', kind: 'number' },
  { key: 'monthlyIncome', label: '税后月薪（¥）', kind: 'number' },
  { key: 'monthlyExpense', label: '每月支出（¥）', kind: 'number' },
  { key: 'incomeGrowthRate', label: '年薪涨幅（%）', kind: 'percent' },
  { key: 'annualBonusMonths', label: '年终奖（月薪倍数）', kind: 'number' },
  { key: 'savingsYieldRate', label: '理财年化（%）', kind: 'percent' },
  { key: 'debtInterestRate', label: '透支借款利率（%）', kind: 'percent' },
  { key: 'expenseInflationRate', label: '支出年通胀（%）', kind: 'percent' },
];

interface ImpactField {
  key: string;
  label: string;
  nullable?: boolean;
  integer?: boolean;
}

const IMPACT_FIELDS: Record<string, ImpactField[]> = {
  income_change: [{ key: 'newMonthlyIncome', label: '新月收入（¥）' }],
  job_change: [{ key: 'newMonthlyIncome', label: '新月收入（¥）' }, { key: 'gapMonths', label: '空窗月数（0–36）', integer: true }],
  income_pause: [{ key: 'durationMonths', label: '持续月数（留空=直到再就业）', nullable: true, integer: true }],
  income_resume: [{ key: 'monthlyIncome', label: '恢复月薪（留空=恢复原工资）', nullable: true }],
  exam_prep: [{ key: 'monthlyIncome', label: '备考期月收入（¥）' }, { key: 'prepCostPerMonth', label: '每月备考成本（¥）' }],
  exam_failure: [{ key: 'newMonthlyIncome', label: '就业月薪（计划为工作时必填）' }],
  one_time_expense: [{ key: 'amount', label: '一次性金额（¥）' }],
  expense_change: [{ key: 'newMonthlyExpense', label: '新月支出（¥）' }],
};

let eventSeq = 0;

export class Drawer {
  private el: HTMLElement;
  private scrim: HTMLElement;
  private store: VoyageStore;
  private panels: HTMLElement[] = [];
  private tabBtns: HTMLButtonElement[] = [];
  private eventSide: Side = 0;
  isOpen = false;

  constructor(store: VoyageStore) {
    this.store = store;
    const scrim = document.createElement('div');
    scrim.className = 'drawer-scrim';
    scrim.addEventListener('click', () => this.close());
    document.body.appendChild(scrim);
    this.scrim = scrim;

    const el = document.createElement('aside');
    el.className = 'drawer';
    el.setAttribute('aria-hidden', 'true');
    el.innerHTML = `
      <header class="drawer-head">
        <div>
          <h2>全部参数与事件</h2>
          <p class="drawer-sub">微调航行参数 · 实时重算 36 个月航程</p>
        </div>
        <button class="drawer-close" data-close type="button" aria-label="关闭">×</button>
      </header>
      <div class="drawer-tabs" role="tablist">
        ${TABS.map((t, i) => `<button data-tab="${i}" type="button" role="tab" aria-selected="${i === 0}">${t}</button>`).join('')}
      </div>
      <div class="drawer-body">
        <section class="drawer-panel" data-panel="0"></section>
        <section class="drawer-panel" data-panel="1" hidden></section>
        <section class="drawer-panel" data-panel="2" hidden></section>
        <section class="drawer-panel" data-panel="3" hidden></section>
      </div>`;
    document.body.appendChild(el);
    this.el = el;
    this.panels = Array.from(el.querySelectorAll('[data-panel]')) as HTMLElement[];
    this.tabBtns = Array.from(el.querySelectorAll('[data-tab]')) as HTMLButtonElement[];

    el.querySelector('[data-close]')?.addEventListener('click', () => this.close());
    this.tabBtns.forEach((b, i) => b.addEventListener('click', () => this.selectTab(i)));

    this.renderForm(0);
    this.renderForm(1);
    this.renderEvents();
    this.renderMonthly();

    store.subscribe((_, source) => {
      if (source !== 'drawer') this.syncForms();
      if (source !== 'drawer-event-focus') this.renderEvents();
      this.renderMonthly();
    });
  }

  private selectTab(i: number): void {
    this.tabBtns.forEach((b, j) => b.setAttribute('aria-selected', String(i === j)));
    this.panels.forEach((p, j) => {
      p.hidden = i !== j;
    });
  }

  /* —— 标签页 1/2：路线详参 —— */

  private renderForm(side: Side): void {
    const panel = this.panels[side]!;
    const route = this.store.snapshot.base[side];
    panel.innerHTML = `
      <p class="panel-note">直接填写真实数字；越界会给出中文提示，画面保留上一次合法结果。</p>
      <div class="field-rows">
        ${FIELDS.map((f) => {
          const rawValue = (route as unknown as Record<string, string | number>)[f.key] ?? 0;
          const v = f.kind === 'percent' ? Math.round(Number(rawValue) * 1000) / 10 : rawValue;
          return `<div class="field-row">
            <label for="df-${side}-${f.key}">${f.label}</label>
            <input id="df-${side}-${f.key}" data-field="${f.key}" data-kind="${f.kind}" type="${f.kind === 'text' ? 'text' : 'number'}" ${f.kind !== 'text' ? 'step="any"' : ''} value="${esc(String(v))}">
          </div>`;
        }).join('')}
      </div>
      <div class="field-errors" data-errors hidden></div>`;
    panel.querySelectorAll<HTMLInputElement>('input[data-field]').forEach((input) => {
      input.addEventListener('input', () => this.onFieldInput(side));
    });
  }

  private onFieldInput(side: Side): void {
    const panel = this.panels[side]!;
    const draft: Record<string, unknown> = {};
    panel.querySelectorAll<HTMLInputElement>('input[data-field]').forEach((input) => {
      const key = input.dataset.field!;
      if (input.dataset.kind === 'percent') {
        draft[key] = input.value === '' ? '' : Number(input.value) / 100;
      } else {
        draft[key] = input.value;
      }
    });
    const res = adaptRouteInput(this.store.snapshot.base[side], draft);
    const errBox = panel.querySelector('[data-errors]') as HTMLElement;
    if (res.input) {
      errBox.hidden = true;
      errBox.innerHTML = '';
      this.store.setBase(side, res.input, 'drawer');
    } else {
      errBox.hidden = false;
      errBox.innerHTML = res.errors.map((e) => `<p>⚠ ${esc(e)}</p>`).join('');
    }
  }

  private syncForms(): void {
    for (const side of [0, 1] as const) {
      const route = this.store.snapshot.base[side];
      this.panels[side]!.querySelectorAll<HTMLInputElement>('input[data-field]').forEach((input) => {
        if (input === document.activeElement || input.getRootNode() instanceof ShadowRoot && (input.getRootNode() as ShadowRoot).activeElement === input) return;
        const key = input.dataset.field!;
        const rawValue = (route as unknown as Record<string, string | number>)[key] ?? 0;
        const v = input.dataset.kind === 'percent' ? Math.round(Number(rawValue) * 1000) / 10 : rawValue;
        if (input.value !== String(v)) input.value = String(v);
      });
    }
  }

  /* —— 标签页 3：18 类人生事件编排 —— */

  private renderEvents(): void {
    const panel = this.panels[2]!;
    if (panel.contains(document.activeElement) && document.activeElement?.tagName === 'INPUT') return;
    const side = this.eventSide;
    const route = this.store.snapshot.base[side];
    const events = editableEventsOf(route);
    const typeOptions = EVENT_TYPE_GROUPS.map((g) => `<optgroup label="${g.label}">${g.types.map((t) => `<option value="${t}">${EVENT_TYPE_LABELS[t]}</option>`).join('')}</optgroup>`).join('');

    panel.innerHTML = `
      <div class="event-side" role="tablist" aria-label="选择航线">
        <button data-eside="0" type="button" aria-selected="${side === 0}">航线 A · ${esc(route.routeName)}</button>
        <button data-eside="1" type="button" aria-selected="${side === 1}">航线 B · ${esc(this.store.snapshot.base[1].routeName)}</button>
      </div>
      <div class="event-list">
        ${events.length === 0 ? '<p class="panel-note">这条航线还没有人生事件。在下方添加第一件。</p>' : events.map((e) => `
          <div class="event-item">
            <span class="event-month num">第${e.month}月</span>
            <span class="event-type">${EVENT_TYPE_LABELS[e.eventType]}</span>
            <span class="event-title">${esc(e.title)}</span>
            <button data-del="${esc(e.eventId)}" type="button" aria-label="删除事件">删除</button>
          </div>`).join('')}
      </div>
      <div class="event-add">
        <h3>添加人生事件（18 类）</h3>
        <div class="field-row"><label for="ev-type">事件类型</label><select id="ev-type" data-ev="type">${typeOptions}</select></div>
        <div class="field-row"><label for="ev-month">发生月份（1–36）</label><input id="ev-month" data-ev="month" type="number" min="1" max="36" step="1" value="15"></div>
        <div class="field-row"><label for="ev-title">事件名称</label><input id="ev-title" data-ev="title" type="text" placeholder="如：跳槽到新公司"></div>
        <div data-impact></div>
        <div class="event-add-actions">
          <button class="primary" data-add type="button">＋ 添加并重算</button>
        </div>
        <div class="field-errors" data-ev-errors hidden></div>
      </div>`;

    panel.querySelectorAll<HTMLElement>('[data-eside]').forEach((b) => {
      b.addEventListener('click', () => {
        this.eventSide = Number(b.dataset.eside) as Side;
        this.renderEvents();
      });
    });
    panel.querySelectorAll<HTMLElement>('[data-del]').forEach((b) => {
      b.addEventListener('click', () => this.removeEvent(b.dataset.del!));
    });
    const typeSel = panel.querySelector('[data-ev="type"]') as HTMLSelectElement;
    typeSel.addEventListener('change', () => this.renderImpactFields());
    this.renderImpactFields();
    panel.querySelector('[data-add]')?.addEventListener('click', () => this.addEvent());
  }

  private renderImpactFields(): void {
    const panel = this.panels[2]!;
    const type = (panel.querySelector('[data-ev="type"]') as HTMLSelectElement).value as LifeEventType;
    const kind = EXPECTED_IMPACT_KIND[type];
    const fields = IMPACT_FIELDS[kind] ?? [];
    const extra: ImpactField[] = type === 'postgrad_success' || type === 'city_migration' ? [{ key: 'oneTimeCost', label: '一次性费用（¥，可留空）', nullable: true }] : [];
    const planRow = kind === 'exam_failure'
      ? `<div class="field-row"><label for="ev-plan">失败后计划</label><select id="ev-plan" data-ev="plan"><option value="work">直接工作</option><option value="continue_prep">继续备考</option></select></div>`
      : '';
    (panel.querySelector('[data-impact]') as HTMLElement).innerHTML = planRow + [...fields, ...extra].map((f) => `
      <div class="field-row">
        <label for="ev-${f.key}">${f.label}</label>
        <input id="ev-${f.key}" data-ev="${f.key}" type="number" step="${f.integer ? '1' : 'any'}" value="${f.key === 'gapMonths' ? '0' : ''}">
      </div>`).join('');
  }

  private collectEvent(): { event?: LifeEvent; errors: string[] } {
    const panel = this.panels[2]!;
    const get = (k: string): string => (panel.querySelector(`[data-ev="${k}"]`) as HTMLInputElement | HTMLSelectElement | null)?.value ?? '';
    const type = get('type') as LifeEventType;
    const month = Number(get('month'));
    const kind = EXPECTED_IMPACT_KIND[type];
    const impact: Record<string, unknown> = { kind };
    const errors: string[] = [];

    if (kind === 'exam_failure') {
      impact.plan = get('plan');
      if (impact.plan === 'work') {
        const n = Number(get('newMonthlyIncome'));
        if (get('newMonthlyIncome') === '' || !Number.isFinite(n)) errors.push('计划为「直接工作」时必须填写就业月薪。');
        else impact.newMonthlyIncome = n;
      }
    } else {
      for (const f of [...(IMPACT_FIELDS[kind] ?? []), ...(type === 'postgrad_success' || type === 'city_migration' ? [{ key: 'oneTimeCost', label: '一次性费用', nullable: true }] : [])]) {
        const raw = get(f.key);
        if (raw === '') {
          if (f.nullable) {
            if (f.key !== 'oneTimeCost') impact[f.key] = null;
          } else errors.push(`「${f.label}」不能为空。`);
          continue;
        }
        const n = Number(raw);
        if (!Number.isFinite(n)) errors.push(`「${f.label}」必须是数字。`);
        else impact[f.key] = n;
      }
    }
    if (errors.length) return { errors };
    eventSeq += 1;
    const title = get('title').trim() || EVENT_TYPE_LABELS[type];
    const event = {
      eventId: `usr-${Date.now().toString(36)}-${eventSeq}`,
      eventType: type,
      month,
      title,
      financialImpact: impact,
    } as unknown as LifeEvent;
    return { event, errors: [] };
  }

  private commitEvents(events: LifeEvent[], source: string): boolean {
    const base = this.store.snapshot.base[this.eventSide];
    const candidate: RouteInput = { ...base, lifeEvents: events, unemploymentEvents: [], majorExpenses: [] };
    const v = validateRouteInput(candidate);
    const errBox = this.panels[2]!.querySelector('[data-ev-errors]') as HTMLElement;
    if (!v.valid) {
      errBox.hidden = false;
      errBox.innerHTML = v.errors.map((e) => `<p>⚠ ${esc(e)}</p>`).join('');
      return false;
    }
    errBox.hidden = true;
    this.store.setBase(this.eventSide, candidate, source);
    return true;
  }

  private addEvent(): void {
    const { event, errors } = this.collectEvent();
    const errBox = this.panels[2]!.querySelector('[data-ev-errors]') as HTMLElement;
    if (!event) {
      errBox.hidden = false;
      errBox.innerHTML = errors.map((e) => `<p>⚠ ${esc(e)}</p>`).join('');
      return;
    }
    const events = [...editableEventsOf(this.store.snapshot.base[this.eventSide]), event];
    if (this.commitEvents(events, 'drawer-event')) this.renderEvents();
  }

  private removeEvent(eventId: string): void {
    const events = editableEventsOf(this.store.snapshot.base[this.eventSide]).filter((e) => e.eventId !== eventId);
    if (this.commitEvents(events, 'drawer-event')) this.renderEvents();
  }

  /* —— 标签页 4：36 个月明细 —— */

  private renderMonthly(): void {
    const panel = this.panels[3]!;
    const snap = this.store.snapshot;
    if (!snap.results[0] || !snap.results[1]) {
      panel.innerHTML = `<p class="panel-note">输入待完善：${esc(snap.error ?? '等待合法输入')}</p>`;
      return;
    }
    const table = (side: Side): string => {
      const res = snap.results[side]!;
      const name = snap.base[side].routeName;
      const rows = res.months.map((m) => {
        const evTitles = m.appliedEventIds.map((id) => res.events.find((e) => e.eventId === id)?.title ?? '').filter(Boolean).join('、');
        return `<tr class="${m.closingSavings < 0 ? 'is-deficit' : ''}">
          <td class="num">${m.month}</td>
          <td class="num">${formatIntCNY(m.effectiveIncome)}${m.bonusIncome > 0 ? `<span class="meta"> +奖${formatIntCNY(m.bonusIncome)}</span>` : ''}</td>
          <td class="num">${formatIntCNY(m.livingExpense)}</td>
          <td class="num">${m.extraExpense ? formatIntCNY(m.extraExpense) : '—'}</td>
          <td class="num strong">${formatIntCNY(m.closingSavings)}</td>
          <td>${CAREER_STATUS_LABELS[m.careerStatus]}${Math.abs(m.interestDelta) >= 1 ? `<span class="meta"> ${m.interestDelta > 0 ? '息+' : '借−'}${formatIntCNY(Math.abs(m.interestDelta))}</span>` : ''}${evTitles ? `<span class="row-event" title="${esc(evTitles)}">◈</span>` : ''}</td>
        </tr>`;
      }).join('');
      return `<div class="monthly-block">
        <h3 class="monthly-title side-${side === 0 ? 'a' : 'b'}">航线 ${side === 0 ? 'A' : 'B'} · ${esc(name)} <span class="meta">三年末 ${formatIntCNY(res.totals.finalSavings)}</span></h3>
        <div class="monthly-scroll">
          <table class="monthly-table">
            <thead><tr><th>月</th><th>入账收入</th><th>生活支出</th><th>一次性</th><th>月末结余</th><th>状态</th></tr></thead>
            <tbody>${rows}</tbody>
          </table>
        </div>
      </div>`;
    };
    panel.innerHTML = table(0) + table(1);
  }

  /* —— 开合 —— */

  open(side?: Side, tab?: number): void {
    if (side !== undefined && side !== this.eventSide) {
      this.eventSide = side;
      this.renderEvents();
    }
    if (tab !== undefined) this.selectTab(tab);
    if (this.isOpen) return;
    this.isOpen = true;
    this.syncForms();
    this.renderMonthly();
    this.el.classList.add('is-open');
    this.el.setAttribute('aria-hidden', 'false');
    this.scrim.classList.add('is-open');
    document.documentElement.classList.add('drawer-lock');
    (this.el.querySelector('[data-close]') as HTMLElement)?.focus();
  }

  close(): void {
    if (!this.isOpen) return;
    this.isOpen = false;
    this.el.classList.remove('is-open');
    this.el.setAttribute('aria-hidden', 'true');
    this.scrim.classList.remove('is-open');
    document.documentElement.classList.remove('drawer-lock');
  }

  toggle(): void {
    if (this.isOpen) this.close();
    else this.open();
  }
}