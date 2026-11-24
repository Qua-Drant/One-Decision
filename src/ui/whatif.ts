import { HtmlElementBase } from './base';
import { BASE_CSS } from './styles';
import { OdEventEditor, type OdEventsChangeDetail } from './event-editor';
import { OdRouteResult } from './route-result';
import { OdComparison } from './comparison';
import { checkAIHealth, proposeWhatIfChanges, AIRequestError } from '../ai/service';
import type { LifeEvent, MonthRecord, RouteInput, ValidationResult } from '../types';
import type { BranchComparison, ScenarioBranch } from '../whatif';
import type { BranchStore } from '../whatif-store';

interface WhatIfApi {
  WHATIF_PARAMETERS: readonly ['initialSavings', 'monthlyIncome', 'monthlyExpense', 'incomeGrowthRate'];
  WHATIF_PARAMETER_LABELS: Record<string, string>;
  WhatIfError: new (message: string) => Error;
  createScenarioBranch(base: unknown, spec: unknown, options?: { branchId?: string; createdAt?: string }): ScenarioBranch;
  compareScenarioBranch(branch: ScenarioBranch): BranchComparison;
  describeBranchChanges(branch: ScenarioBranch): string[];
  diffEvents(base: LifeEvent[], edited: LifeEvent[]): unknown[];
  editableEventsOf(route: RouteInput): LifeEvent[];
  BranchStore: new (storage?: unknown, key?: string) => BranchStore;
}

interface EngineGlobal {
  whatif: WhatIfApi;
  simulateRoute(input: unknown): { months: MonthRecord[] };
  validateRouteInput(input: unknown): ValidationResult;
  formatCNY(x: number): string;
  EXAMPLE_ROUTES: [RouteInput, RouteInput];
}

function engine(): EngineGlobal {
  const od = (globalThis as Record<string, unknown>).OneDecision as EngineGlobal | undefined;
  if (!od || !od.whatif || typeof od.whatif.createScenarioBranch !== 'function') {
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

const PARAM_KEYS = ['initialSavings', 'monthlyIncome', 'monthlyExpense', 'incomeGrowthRate'] as const;
type ParamKey = (typeof PARAM_KEYS)[number];

const PARAM_META: Array<{ key: ParamKey; label: string; unit: string; pct?: boolean }> = [
  { key: 'initialSavings', label: '初始存款', unit: '元' },
  { key: 'monthlyIncome', label: '税后月收入', unit: '元/月' },
  { key: 'monthlyExpense', label: '每月生活支出', unit: '元/月' },
  { key: 'incomeGrowthRate', label: '预期收入增长率', unit: '%/年', pct: true },
];

const WHATIF_CSS = `
:host{display:block;margin-top:16px}
.sub{font-weight:400;font-size:12px;color:var(--od-muted,#7A8489);margin-left:8px}
.tabs{display:flex;gap:8px;margin-top:10px;flex-wrap:wrap}
.tabs button{border-radius:6px 6px 0 0}
.tabs button.active{border-color:var(--od-ink,#1C2A35);border-bottom-color:transparent;font-weight:600}
.branchbar{display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin-top:10px;padding:10px;border:1px solid var(--od-line,#D9DEE0);border-radius:0 6px 6px 6px}
.chip{display:inline-flex;align-items:center;gap:6px;border:1px solid var(--od-tick,#B6C0C5);border-radius:14px;padding:2px 10px;font-size:12px;cursor:pointer;background:transparent}
.chip.active{border-color:var(--od-now,#C8206A);color:var(--od-now,#C8206A);font-weight:600}
.chip .del{border:0;padding:0 2px;font-size:12px;color:var(--od-muted,#7A8489);cursor:pointer;background:transparent}
.chip .del:hover{color:var(--od-now,#C8206A)}
.chip.origin.active{border-color:var(--od-ink,#1C2A35);color:var(--od-ink,#1C2A35)}
.create{margin-top:12px;border:1px dashed var(--od-tick,#B6C0C5);border-radius:6px;padding:12px}
.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:8px 14px;margin-top:8px}
.field{min-width:0}
@container (max-width:480px){.grid{grid-template-columns:1fr 1fr}}
@container (max-width:340px){.grid{grid-template-columns:1fr}}
.field label{display:block;font-size:12px;color:var(--od-secondary,#5B6871);margin-bottom:2px}
.field .unit{font-size:11px;color:var(--od-muted,#7A8489)}
.yearnodes{display:flex;gap:6px;align-items:center;flex-wrap:wrap;margin-top:10px;font-size:12px;color:var(--od-secondary,#5B6871)}
.yearnodes button{font-size:12px;padding:2px 10px}
.yearnodes button.active{border-color:var(--od-now,#C8206A);color:var(--od-now,#C8206A)}
.yearnodes input{width:56px}
details{margin-top:10px}
summary{cursor:pointer;font-weight:600;font-size:13px}
.events{margin-top:10px}
.ai{margin-top:12px;border-top:1px solid var(--od-line,#D9DEE0);padding-top:10px}
.ai textarea{font:inherit;font-size:13px;width:100%;min-height:56px;resize:vertical;color:var(--od-ink,#1C2A35);background:transparent;border:1px solid var(--od-tick,#B6C0C5);border-radius:6px;padding:6px 8px}
.ai textarea:focus{outline:none;border-color:var(--od-ink,#1C2A35)}
.banner{border:1px solid var(--od-tick,#B6C0C5);border-radius:6px;padding:6px 12px;font-size:12px;color:var(--od-secondary,#5B6871);margin-top:8px}
.spinner{display:inline-block;width:14px;height:14px;border:2px solid var(--od-tick,#B6C0C5);border-top-color:var(--od-now,#C8206A);border-radius:50%;animation:odspin .8s linear infinite;vertical-align:-2px;margin-right:8px}
@keyframes odspin{to{transform:rotate(360deg)}}
.actions{display:flex;gap:8px;flex-wrap:wrap;margin-top:12px;align-items:center}
.branchview{margin-top:12px}
.branchview .head{display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap}
.changes ul{margin:4px 0 0;padding-left:18px}
.difftable{margin-top:10px;overflow:auto}
.difftable table{min-width:480px}
.difftable td.delta{font-weight:600}
.chart{margin-top:12px}
.chart svg{width:100%;height:auto;display:block}
.legend{display:flex;gap:16px;flex-wrap:wrap;font-size:12px;color:var(--od-secondary,#5B6871);margin-top:4px}
.legend .swatch{display:inline-block;width:22px;height:0;border-top:2px solid var(--od-ink,#1C2A35);vertical-align:middle;margin-right:6px}
.legend .swatch.branch{border-top-style:dashed;border-top-color:var(--od-now,#C8206A)}
.placeholder{color:var(--od-muted,#7A8489);padding:8px 0}
.confirm-del{display:inline-flex;gap:6px;align-items:center;font-size:12px;color:var(--od-now,#C8206A)}
.note{margin-top:8px;color:var(--od-muted,#7A8489);font-size:12px}
`;

/**
 * What If 情景分支面板：基于原始路线创建独立分支（修改参数/事件），
 * 全部计算调用 OneDecision 引擎；分支经 BranchStore 持久化（localStorage），刷新后重算恢复。
 * 由 od-simulator 挂载并通过 getBaseRoutes 提供当前路线；也可独立使用（routes 属性）。
 */
export class OdWhatIf extends HtmlElementBase {
  private _store: BranchStore | null = null;
  private _getBase: (() => [RouteInput, RouteInput]) | null = null;
  private _staticRoutes: [RouteInput, RouteInput] | null = null;
  private _side: 0 | 1 = 0;
  private _selected: string | null = null;
  private _creating = false;
  private _confirmDelete: string | null = null;

  private _formName = '';
  private _formDesc = '';
  private _formMonth = 13;
  private _formParams: Record<ParamKey, string> = { initialSavings: '', monthlyIncome: '', monthlyExpense: '', incomeGrowthRate: '' };
  private _formEvents: LifeEvent[] = [];
  private _error: string | null = null;

  private _aiText = '';
  private _aiBusy = false;
  private _aiError: string | null = null;
  private _aiNotes: { assumptions: string[]; explanation: string; warnings: string[] } | null = null;
  private _health: { available: boolean; aiConfigured: boolean } | null = null;

  /** 宿主（od-simulator）注入：随时读取当前两条路线的最新参数 */
  set getBaseRoutes(fn: () => [RouteInput, RouteInput]) {
    this._getBase = fn;
    if (this.shadowRoot) this.refreshTabLabels();
  }
  /** 独立使用时的静态路线 */
  set routes(pair: [RouteInput, RouteInput]) {
    this._staticRoutes = clone(pair);
    if (this.shadowRoot) this.render();
  }

  private baseRoutes(): [RouteInput, RouteInput] {
    if (this._getBase) return this._getBase();
    if (this._staticRoutes) return clone(this._staticRoutes);
    return clone(engine().EXAMPLE_ROUTES);
  }
  private base(): RouteInput {
    return this.baseRoutes()[this._side];
  }

  connectedCallback(): void {
    if (this.shadowRoot) return;
    const od = engine();
    this._store = new od.whatif.BranchStore();
    const root = this.attachShadow({ mode: 'open' });
    const style = document.createElement('style');
    style.textContent = BASE_CSS + WHATIF_CSS;
    root.appendChild(style);
    const wrap = document.createElement('div');
    root.appendChild(wrap);
    this.render();
    checkAIHealth().then((h) => {
      this._health = h;
      if (this.shadowRoot) this.render();
    });
  }

  /** 路线参数变化时由宿主调用：只刷新标签，不打断正在填写的创建表单 */
  notifyBaseChanged(): void {
    if (this.shadowRoot) this.refreshTabLabels();
  }

  private refreshTabLabels(): void {
    const routes = this.baseRoutes();
    ([0, 1] as const).forEach((i) => {
      const el = this.shadowRoot!.querySelector(`[data-role="tablabel-${i}"]`);
      if (el) el.textContent = `路线 ${i === 0 ? 'A' : 'B'} · ${routes[i].routeName}`;
    });
  }

  private branches(): ScenarioBranch[] {
    return this._store ? this._store.listByBase(this.base().routeId) : [];
  }

  private render(): void {
    const wrap = this.shadowRoot!.querySelector('div')!;
    const routes = this.baseRoutes();
    const branches = this.branches();
    const selected = this._selected ? branches.find((b) => b.branchId === this._selected) ?? null : null;
    if (this._selected && !selected) this._selected = null;

    const issues = this._store?.restoreIssues ?? [];
    wrap.innerHTML = `
      <div class="card">
        <h3>What If · 探索另一种可能<span class="sub">改变一个条件，重新模拟 36 个月，与原路线对比</span></h3>
        ${issues.length ? `<div class="banner">部分历史分支无法恢复：${issues.map((s) => esc(s)).join('；')}</div>` : ''}
        <div class="tabs">
          <button type="button" data-tab="0" class="${this._side === 0 ? 'active' : ''}"><span data-role="tablabel-0">路线 A · ${esc(routes[0].routeName)}</span></button>
          <button type="button" data-tab="1" class="${this._side === 1 ? 'active' : ''}"><span data-role="tablabel-1">路线 B · ${esc(routes[1].routeName)}</span></button>
        </div>
        <div class="branchbar">
          <button type="button" class="chip origin ${!this._selected && !this._creating ? 'active' : ''}" data-act="origin">原始路线</button>
          ${branches.map((b) => `
            <span class="chip ${this._selected === b.branchId ? 'active' : ''}" data-branch="${esc(b.branchId)}" title="${esc(b.description || b.branchName)}">
              ${esc(b.branchName)}
              <button type="button" class="del" data-del="${esc(b.branchId)}" title="删除分支">✕</button>
            </span>`).join('')}
          ${this._confirmDelete ? this.confirmDeleteHTML(branches) : ''}
          <button type="button" class="primary" data-act="create">＋ 探索另一种可能</button>
        </div>
        <div data-role="body"></div>
      </div>`;

    const body = wrap.querySelector('[data-role="body"]')!;
    if (this._creating) this.renderCreate(body);
    else if (selected) this.renderBranch(body, selected);
    else body.innerHTML = `<p class="placeholder">已选择原始路线「${esc(this.base().routeName)}」。点击上方「＋ 探索另一种可能」，修改某个参数或人生事件，生成一条独立分支；原路线始终保留。</p>`;

    this.bindCommon(wrap);
  }

  private confirmDeleteHTML(branches: ScenarioBranch[]): string {
    const b = branches.find((x) => x.branchId === this._confirmDelete);
    if (!b) return '';
    return `<span class="confirm-del">确认删除「${esc(b.branchName)}」？
      <button type="button" data-act="del-yes">删除</button>
      <button type="button" data-act="del-no">取消</button></span>`;
  }

  private bindCommon(wrap: HTMLElement): void {
    wrap.querySelectorAll('[data-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this._side = Number((btn as HTMLElement).dataset.tab) as 0 | 1;
        this._selected = null;
        this._creating = false;
        this._confirmDelete = null;
        this._error = null;
        this.render();
      });
    });
    wrap.querySelector('[data-act="origin"]')!.addEventListener('click', () => {
      this._selected = null;
      this._creating = false;
      this._confirmDelete = null;
      this.render();
    });
    wrap.querySelector('[data-act="create"]')!.addEventListener('click', () => this.openCreate());
    wrap.querySelectorAll('[data-branch]').forEach((chip) => {
      chip.addEventListener('click', (ev) => {
        if ((ev.target as HTMLElement).closest('[data-del]')) return;
        this._selected = (chip as HTMLElement).dataset.branch!;
        this._creating = false;
        this._confirmDelete = null;
        this.render();
      });
    });
    wrap.querySelectorAll('[data-del]').forEach((btn) => {
      btn.addEventListener('click', (ev) => {
        ev.stopPropagation();
        this._confirmDelete = (btn as HTMLElement).dataset.del!;
        this.render();
      });
    });
    wrap.querySelector('[data-act="del-yes"]')?.addEventListener('click', () => {
      const id = this._confirmDelete!;
      this._store!.remove(id);
      if (this._selected === id) this._selected = null;
      this._confirmDelete = null;
      this.emitBranches();
      this.render();
    });
    wrap.querySelector('[data-act="del-no"]')?.addEventListener('click', () => {
      this._confirmDelete = null;
      this.render();
    });
  }

  // ---------- 创建表单 ----------

  private openCreate(): void {
    const base = this.base();
    this._creating = true;
    this._selected = null;
    this._confirmDelete = null;
    this._error = null;
    this._aiError = null;
    this._aiNotes = null;
    this._formName = `分支 ${this.branches().length + 1}`;
    this._formDesc = '';
    this._formEvents = engine().whatif.editableEventsOf(base);
    for (const m of PARAM_META) {
      const v = base[m.key];
      this._formParams[m.key] = m.pct ? String(Math.round(v * 10000) / 100) : String(v);
    }
    this.render();
  }

  private renderCreate(body: Element): void {
    const base = this.base();
    const year = this._formMonth <= 12 ? 1 : this._formMonth <= 24 ? 2 : 3;
    body.innerHTML = `
      <div class="create">
        <h4>新建分支 · 基于「${esc(base.routeName)}」</h4>
        <div class="grid">
          <div class="field"><label>分支名称</label><input type="text" data-role="name" value="${esc(this._formName)}"></div>
          <div class="field"><label>描述 <span class="unit">可选</span></label><input type="text" data-role="desc" value="${esc(this._formDesc)}"></div>
        </div>
        <div class="yearnodes">
          <span>时间节点（新增事件默认月份）：</span>
          <button type="button" data-year="1" class="${year === 1 ? 'active' : ''}">第1年</button>
          <button type="button" data-year="2" class="${year === 2 ? 'active' : ''}">第2年</button>
          <button type="button" data-year="3" class="${year === 3 ? 'active' : ''}">第3年</button>
          <span>第</span><input type="number" step="1" min="1" max="36" data-role="month" value="${this._formMonth}"><span>月</span>
        </div>
        <details open>
          <summary>修改财务参数（全局参数，自第 1 月重新计算）</summary>
          <div class="grid">
            ${PARAM_META.map((m) => `
              <div class="field"><label>${m.label} <span class="unit">${m.unit}</span></label>
              <input type="number" step="any" data-pkey="${m.key}" value="${esc(this._formParams[m.key])}"></div>`).join('')}
          </div>
        </details>
        <div class="events">
          <h4>修改人生事件（可新增 / 修改 / 删除；未改动的月份历史保持一致）</h4>
          <od-event-editor></od-event-editor>
        </div>
        <div class="ai">
          <h4>用自然语言描述（可选，AI 只提议修改，由你确认后才模拟）</h4>
          ${this.aiBanner()}
          <textarea data-role="ai-text" placeholder="例如：如果我第二年跳槽呢？ / 如果我失业半年呢？ / 如果我每月少花 1000 元呢？">${esc(this._aiText)}</textarea>
          <div class="actions">
            <button type="button" data-act="ai" ${this.aiDisabled() ? 'disabled style="opacity:0.5"' : ''}>${this._aiBusy ? '<span class="spinner"></span>AI 正在提议…' : 'AI 提议修改'}</button>
            <span class="muted">AI 不可用时，上方手动修改不受影响。</span>
          </div>
          ${this._aiError ? `<div class="alert"><strong>AI 提议失败：</strong><br>${esc(this._aiError).replace(/\n/g, '<br>')}</div>` : ''}
          ${this._aiNotes ? `
            <div class="banner"><strong>AI 已预填上方表单，请核对后再生成：</strong><br>${esc(this._aiNotes.explanation)}
            ${this._aiNotes.assumptions.length ? `<br><strong>AI 的估计（非事实）：</strong>${this._aiNotes.assumptions.map((s) => esc(s)).join('；')}` : ''}
            ${this._aiNotes.warnings.length ? `<br><strong>提示：</strong>${this._aiNotes.warnings.map((s) => esc(s)).join('；')}` : ''}</div>` : ''}
        </div>
        ${this._error ? `<div class="alert"><strong>无法创建分支：</strong><br>${esc(this._error).replace(/\n/g, '<br>')}</div>` : ''}
        <div class="actions">
          <button type="button" class="primary" data-act="generate">生成模拟分支</button>
          <button type="button" data-act="cancel">取消</button>
          <span class="muted">原路线不会被改动；分支将调用同一引擎重新运行 36 个月模拟。</span>
        </div>
      </div>`;

    const editor = body.querySelector('od-event-editor') as OdEventEditor;
    editor.defaultMonth = this._formMonth;
    editor.events = this._formEvents;
    editor.addEventListener('od-events-change', (ev) => {
      this._formEvents = (ev as CustomEvent<OdEventsChangeDetail>).detail.events;
    });

    (body.querySelector('[data-role="name"]') as HTMLInputElement).addEventListener('input', (ev) => {
      this._formName = (ev.target as HTMLInputElement).value;
    });
    (body.querySelector('[data-role="desc"]') as HTMLInputElement).addEventListener('input', (ev) => {
      this._formDesc = (ev.target as HTMLInputElement).value;
    });
    const monthInput = body.querySelector('[data-role="month"]') as HTMLInputElement;
    monthInput.addEventListener('input', () => {
      const m = Number(monthInput.value);
      if (Number.isInteger(m) && m >= 1 && m <= 36) {
        this._formMonth = m;
        editor.defaultMonth = m;
        body.querySelectorAll('[data-year]').forEach((b) => {
          const y = Number((b as HTMLElement).dataset.year);
          b.classList.toggle('active', (m <= 12 ? 1 : m <= 24 ? 2 : 3) === y);
        });
      }
    });
    body.querySelectorAll('[data-year]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const y = Number((btn as HTMLElement).dataset.year);
        this._formMonth = y === 1 ? 1 : y === 2 ? 13 : 25;
        monthInput.value = String(this._formMonth);
        editor.defaultMonth = this._formMonth;
        body.querySelectorAll('[data-year]').forEach((b) => b.classList.toggle('active', b === btn));
      });
    });
    body.querySelectorAll<HTMLInputElement>('[data-pkey]').forEach((inp) => {
      inp.addEventListener('input', () => {
        this._formParams[inp.dataset.pkey as ParamKey] = inp.value;
      });
    });
    (body.querySelector('[data-role="ai-text"]') as HTMLTextAreaElement).addEventListener('input', (ev) => {
      this._aiText = (ev.target as HTMLTextAreaElement).value;
    });
    body.querySelector('[data-act="ai"]')!.addEventListener('click', () => this.aiPropose());
    body.querySelector('[data-act="generate"]')!.addEventListener('click', () => this.generate());
    body.querySelector('[data-act="cancel"]')!.addEventListener('click', () => {
      this._creating = false;
      this._error = null;
      this.render();
    });
  }

  private aiBanner(): string {
    if (!this._health) return '';
    if (!this._health.available) return '<div class="banner">AI 服务未连接（需 npm run dev 后通过 http://localhost:8787 访问）；手动修改不受影响。</div>';
    if (!this._health.aiConfigured) return '<div class="banner">服务端未配置 DEEPSEEK_API_KEY，AI 提议暂不可用；手动修改不受影响。</div>';
    return '';
  }
  private aiDisabled(): boolean {
    return this._aiBusy || !this._health || !this._health.available || !this._health.aiConfigured;
  }

  private async aiPropose(): Promise<void> {
    const text = this._aiText.trim();
    if (text === '') {
      this._aiError = '请先输入一句 What If 假设，或直接在上方手动修改。';
      this.render();
      return;
    }
    const base = this.base();
    const v = engine().validateRouteInput(base);
    if (!v.valid) {
      this._aiError = `当前路线参数存在错误，请先修正：${v.errors[0] ?? ''}`;
      this.render();
      return;
    }
    this._aiBusy = true;
    this._aiError = null;
    this.render();
    try {
      const { proposal, previewInput, warnings } = await proposeWhatIfChanges(text, base);
      this._formName = proposal.branchName;
      this._formDesc = proposal.description;
      this._formEvents = clone(previewInput.lifeEvents ?? []);
      for (const m of PARAM_META) {
        const val = previewInput[m.key];
        this._formParams[m.key] = m.pct ? String(Math.round(val * 10000) / 100) : String(val);
      }
      this._aiNotes = { assumptions: proposal.assumptions, explanation: proposal.explanation, warnings };
      this._aiBusy = false;
      this.render();
    } catch (err) {
      this._aiBusy = false;
      this._aiError = err instanceof AIRequestError ? `${err.code}：${err.message}` : err instanceof Error ? err.message : String(err);
      this.render();
    }
  }

  private generate(): void {
    const od = engine();
    const base = this.base();
    const v = od.validateRouteInput(base);
    if (!v.valid) {
      this._error = `原始路线参数存在错误，请先在上方路线卡片修正：${v.errors[0] ?? ''}`;
      this.render();
      return;
    }
    const parameterChanges: Array<{ parameter: ParamKey; value: number }> = [];
    for (const m of PARAM_META) {
      const raw = this._formParams[m.key].trim();
      const num = raw === '' ? NaN : Number(raw);
      if (!Number.isFinite(num)) {
        this._error = `「${m.label}」必须是有效数字。`;
        this.render();
        return;
      }
      const value = m.pct ? num / 100 : num;
      if (value !== base[m.key]) parameterChanges.push({ parameter: m.key, value });
    }
    const eventChanges = od.whatif.diffEvents(od.whatif.editableEventsOf(base), this._formEvents);
    if (parameterChanges.length === 0 && eventChanges.length === 0) {
      this._error = '未检测到任何修改：请调整至少一个参数或事件，再生成分支。';
      this.render();
      return;
    }
    const name = this._formName.trim() || `分支 ${this.branches().length + 1}`;
    try {
      const branch = od.whatif.createScenarioBranch(base, {
        branchName: name,
        description: this._formDesc.trim(),
        parameterChanges,
        eventChanges,
      });
      this._store!.add(branch);
      this._selected = branch.branchId;
      this._creating = false;
      this._error = null;
      this._aiNotes = null;
      this.emitBranches();
      this.render();
    } catch (err) {
      this._error = err instanceof Error ? err.message : String(err);
      this.render();
    }
  }

  // ---------- 分支对比视图 ----------

  private renderBranch(body: Element, branch: ScenarioBranch): void {
    const od = engine();
    const cmp = od.whatif.compareScenarioBranch(branch);
    const a = cmp.comparison.resultA;
    const b = cmp.comparison.resultB;
    const fmt = od.formatCNY;
    const delta = (x: number) => (x > 0 ? `+${fmt(x)}` : fmt(x));
    const bufferText = (x: number | null) => (x === null ? '—' : `${x} 个月`);
    const bufferDelta = a.safetyBufferMonths !== null && b.safetyBufferMonths !== null
      ? `${b.safetyBufferMonths - a.safetyBufferMonths > 0 ? '+' : ''}${Math.round((b.safetyBufferMonths - a.safetyBufferMonths) * 10) / 10} 个月`
      : '—';

    const rows: Array<[string, string, string, string]> = [
      ['三年后存款', fmt(a.totals.finalSavings), fmt(b.totals.finalSavings), delta(Math.round((b.totals.finalSavings - a.totals.finalSavings) * 100) / 100)],
      ['累计收入', fmt(a.totals.totalIncome), fmt(b.totals.totalIncome), delta(Math.round((b.totals.totalIncome - a.totals.totalIncome) * 100) / 100)],
      ['累计支出', fmt(a.totals.totalExpense), fmt(b.totals.totalExpense), delta(Math.round((b.totals.totalExpense - a.totals.totalExpense) * 100) / 100)],
      ['最低现金余额', `${fmt(a.totals.minBalance.amount)}（第 ${a.totals.minBalance.atMonth} 月）`, `${fmt(b.totals.minBalance.amount)}（第 ${b.totals.minBalance.atMonth} 月）`, delta(Math.round((b.totals.minBalance.amount - a.totals.minBalance.amount) * 100) / 100)],
      ['财务安全缓冲', bufferText(a.safetyBufferMonths), bufferText(b.safetyBufferMonths), bufferDelta],
    ];

    body.innerHTML = `
      <div class="branchview">
        <div class="head">
          <h4>「${esc(branch.branchName)}」 vs 原始路线「${esc(a.routeName)}」</h4>
          <span>
            <button type="button" data-act="back-origin">返回原始路线</button>
            <button type="button" data-act="del-branch">删除分支</button>
          </span>
        </div>
        <p class="muted">创建于 ${esc(new Date(branch.createdAt).toLocaleString('zh-CN'))}${branch.description ? ` · ${esc(branch.description)}` : ''}</p>
        <div class="changes">
          <h4>本次分支修改的条件</h4>
          <ul class="plain">${od.whatif.describeBranchChanges(branch).map((s) => `<li>${esc(s)}</li>`).join('')}</ul>
          <p class="note">两次模拟仅相差上述条件，其余输入完全一致。差异为同一引擎的模拟结果对比，不构成对真实未来的因果预测。</p>
          <p class="note">${cmp.firstDivergenceMonth === null ? '两条航线逐月结果完全一致。' : `两条航线自第 ${cmp.firstDivergenceMonth} 月起出现差异。`}</p>
        </div>
        <table class="difftable">
          <tr><th>指标</th><th>原始路线</th><th>分支</th><th>差异（分支 − 原始）</th></tr>
          ${rows.map(([label, va, vb, d]) => `<tr><td>${label}</td><td class="num">${va}</td><td class="num">${vb}</td><td class="num delta">${d}</td></tr>`).join('')}
        </table>
        <div class="chart">
          ${this.chartSVG(cmp, branch.branchName)}
          <div class="legend">
            <span><span class="swatch"></span>原始路线 · ${esc(a.routeName)}</span>
            <span><span class="swatch branch"></span>分支 · ${esc(branch.branchName)}</span>
          </div>
        </div>
        <details><summary>分支完整模拟结果（36 个月）</summary><od-route-result data-role="branch-result"></od-route-result></details>
        <details><summary>完整对比（风险与机会成本）</summary><od-comparison data-role="branch-cmp"></od-comparison></details>
      </div>`;

    (body.querySelector('[data-role="branch-result"]') as OdRouteResult).result = b;
    (body.querySelector('[data-role="branch-cmp"]') as OdComparison).comparison = cmp.comparison;
    body.querySelector('[data-act="back-origin"]')!.addEventListener('click', () => {
      this._selected = null;
      this.render();
    });
    body.querySelector('[data-act="del-branch"]')!.addEventListener('click', () => {
      this._confirmDelete = branch.branchId;
      this.render();
    });
  }

  /** 简洁分支航线图：原航线主色实线，分支强调色虚线，分叉点标在实际月份 */
  private chartSVG(cmp: BranchComparison, branchName: string): string {
    const a = cmp.comparison.resultA.months;
    const b = cmp.comparison.resultB.months;
    const W = 640;
    const H = 230;
    const padL = 56;
    const padR = 14;
    const padT = 14;
    const padB = 30;
    const innerW = W - padL - padR;
    const innerH = H - padT - padB;
    const all = [...a.map((m) => m.closingSavings), ...b.map((m) => m.closingSavings)];
    const min = Math.min(0, ...all);
    const max = Math.max(...all, min + 1);
    const x = (m: number) => padL + ((m - 1) / 35) * innerW;
    const y = (v: number) => padT + ((max - v) / (max - min)) * innerH;
    const pts = (months: MonthRecord[]) => months.map((m) => `${x(m.month).toFixed(1)},${y(m.closingSavings).toFixed(1)}`).join(' ');
    const axis = (v: number) => (Math.abs(v) >= 10000 ? `${Math.round(v / 1000) / 10}万` : String(Math.round(v)));

    const grid = [12, 24, 36].map((m) => `
      <line x1="${x(m)}" y1="${padT}" x2="${x(m)}" y2="${H - padB}" stroke="var(--od-line,#D9DEE0)" stroke-width="1"/>
      <text x="${x(m)}" y="${H - 8}" font-size="11" fill="var(--od-secondary,#5B6871)" text-anchor="middle">第${m / 12}年末</text>`).join('');
    const zero = min < 0 ? `<line x1="${padL}" y1="${y(0)}" x2="${W - padR}" y2="${y(0)}" stroke="var(--od-tick,#B6C0C5)" stroke-width="1" stroke-dasharray="3 3"/>` : '';
    const fork = cmp.firstDivergenceMonth !== null ? `
      <line x1="${x(cmp.firstDivergenceMonth)}" y1="${padT}" x2="${x(cmp.firstDivergenceMonth)}" y2="${H - padB}" stroke="var(--od-now,#C8206A)" stroke-width="1" stroke-dasharray="4 3" opacity="0.6"/>
      <circle cx="${x(cmp.firstDivergenceMonth)}" cy="${y(a[cmp.firstDivergenceMonth - 1]!.closingSavings)}" r="4" fill="var(--od-now,#C8206A)"/>
      <text x="${x(cmp.firstDivergenceMonth) + 6}" y="${padT + 12}" font-size="11" fill="var(--od-now,#C8206A)">分叉 · 第${cmp.firstDivergenceMonth}月</text>` : '';

    return `
      <svg viewBox="0 0 ${W} ${H}" role="img" aria-label="原始路线与分支「${esc(branchName)}」的 36 个月存款航线对比">
        <line x1="${padL}" y1="${padT}" x2="${padL}" y2="${H - padB}" stroke="var(--od-tick,#B6C0C5)" stroke-width="1"/>
        <line x1="${padL}" y1="${H - padB}" x2="${W - padR}" y2="${H - padB}" stroke="var(--od-tick,#B6C0C5)" stroke-width="1"/>
        <text x="${padL - 6}" y="${y(max) + 4}" font-size="10" fill="var(--od-muted,#7A8489)" text-anchor="end">${axis(max)}</text>
        <text x="${padL - 6}" y="${y(min) + 4}" font-size="10" fill="var(--od-muted,#7A8489)" text-anchor="end">${axis(min)}</text>
        <text x="14" y="${padT + 4}" font-size="10" fill="var(--od-muted,#7A8489)">存款</text>
        ${grid}${zero}
        <polyline points="${pts(a)}" fill="none" stroke="var(--od-ink,#1C2A35)" stroke-width="2"/>
        <polyline points="${pts(b)}" fill="none" stroke="var(--od-now,#C8206A)" stroke-width="2" stroke-dasharray="6 3"/>
        ${fork}
        <text x="${x(1)}" y="${H - 8}" font-size="11" fill="var(--od-secondary,#5B6871)" text-anchor="middle">第1月</text>
      </svg>`;
  }

  private emitBranches(): void {
    this.dispatchEvent(new CustomEvent('od-branches-change', {
      detail: { branches: this._store?.list() ?? [] },
      bubbles: true,
      composed: true,
    }));
  }
}