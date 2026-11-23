import { HtmlElementBase } from './base';
import { BASE_CSS } from './styles';
import type { OdChangeDetail } from './route-form';
import type { RouteInput } from '../types';
import type { AIAdvisorResponse, ClarificationAnswer } from '../ai/types';
import {
  AIRequestError,
  checkAIHealth,
  extractDecisionContext,
  generateCandidateRoutes,
  generateClarificationQuestions,
} from '../ai/service';

type Stage = 'idle' | 'analyzing' | 'clarifying' | 'generating' | 'preview' | 'confirmed' | 'error';

function esc(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function clone<T>(x: T): T {
  return JSON.parse(JSON.stringify(x)) as T;
}

const EXAMPLE_TEXT =
  '我今年22岁，刚毕业，拿到了深圳互联网公司的产品经理 Offer，税后月薪15000元，但我也想回广州考公务员。目前有2万元存款，不知道应该怎么选。';

const PROFILE_LABELS: Array<[keyof AIAdvisorResponse['userProfile'], string]> = [
  ['age', '年龄'],
  ['educationStage', '教育阶段'],
  ['currentCity', '当前城市'],
  ['currentOccupation', '当前职业'],
  ['jobOffers', '已获得的工作机会'],
  ['savings', '当前存款'],
  ['monthlyIncome', '月收入（税后）'],
  ['monthlyExpense', '月生活支出'],
  ['riskPreference', '风险偏好'],
  ['horizonMonths', '模拟时间跨度'],
];

const SOURCE_LABELS = { stated: '明确', inferred: '推断', unknown: '未知' } as const;
const RISK_LABELS: Record<string, string> = { conservative: '保守', balanced: '均衡', aggressive: '进取' };

const ADVISOR_CSS = `
:host{display:block;margin-bottom:16px}
textarea{font:inherit;font-size:14px;width:100%;min-height:96px;resize:vertical;color:var(--od-ink,#1C2A35);background:transparent;border:1px solid var(--od-tick,#B6C0C5);border-radius:6px;padding:8px 10px}
textarea:focus{outline:none;border-color:var(--od-ink,#1C2A35)}
.actions{display:flex;gap:8px;flex-wrap:wrap;margin-top:10px;align-items:center}
.banner{border:1px solid var(--od-tick,#B6C0C5);border-radius:6px;padding:6px 12px;font-size:12px;color:var(--od-secondary,#5B6871);margin-bottom:10px}
.spinner{display:inline-block;width:14px;height:14px;border:2px solid var(--od-tick,#B6C0C5);border-top-color:var(--od-now,#C8206A);border-radius:50%;animation:odspin .8s linear infinite;vertical-align:-2px;margin-right:8px}
@keyframes odspin{to{transform:rotate(360deg)}}
.loading{padding:18px 4px;color:var(--od-secondary,#5B6871)}
.profile{width:100%;border-collapse:collapse;font-size:13px;margin-top:6px}
.profile td{padding:4px 8px;border-bottom:1px solid var(--od-line,#D9DEE0);text-align:left;vertical-align:top}
.profile td:first-child{color:var(--od-secondary,#5B6871);white-space:nowrap;width:130px}
.badge{display:inline-block;font-size:11px;border:1px solid var(--od-tick,#B6C0C5);border-radius:4px;padding:0 6px;margin-right:6px;color:var(--od-secondary,#5B6871)}
.badge.inferred{border-color:var(--od-now,#C8206A);color:var(--od-now,#C8206A)}
.badge.unknown{color:var(--od-muted,#7A8489)}
.basis{color:var(--od-muted,#7A8489);font-size:12px}
.q{border:1px solid var(--od-line,#D9DEE0);border-radius:6px;padding:10px 12px;margin-top:10px}
.q .why{color:var(--od-muted,#7A8489);font-size:12px;margin:2px 0 6px}
.chips{display:flex;gap:6px;flex-wrap:wrap;margin-top:6px}
.chips button{font-size:12px;padding:2px 8px}
.routes{display:grid;grid-template-columns:1fr 1fr;gap:16px;margin-top:12px}
@media (max-width:900px){.routes{grid-template-columns:1fr}}
.cols{display:grid;grid-template-columns:1fr 1fr;gap:16px;margin-top:12px}
@media (max-width:900px){.cols{grid-template-columns:1fr}}
details{margin-top:10px}
summary{cursor:pointer;font-weight:600;font-size:13px}
h3 .sub{font-weight:400;font-size:12px;color:var(--od-muted,#7A8489);margin-left:8px}
`;

/**
 * AI 人生决策顾问：困境输入 → 信息提取 → 补充问题 → 双路线预览编辑 → 用户确认 → 交给 od-simulator。
 * 所有财务计算仍由 OneDecision 引擎完成；AI 输出经 validateAIResponse 拦截后才可进入预览。
 * 属性 target：确认后要载入的 od-simulator 元素 id。AI 不可用时手动模式不受影响。
 */
export class OdAdvisor extends HtmlElementBase {
  private _stage: Stage = 'idle';
  private _text = '';
  private _analysis: AIAdvisorResponse | null = null;
  private _answers: ClarificationAnswer[] = [];
  private _drafts: [RouteInput, RouteInput] | null = null;
  private _valid: [boolean, boolean] = [true, true];
  private _error: { code: string; message: string } | null = null;
  private _warnings: string[] = [];
  private _health: { available: boolean; aiConfigured: boolean } | null = null;
  private _retry: (() => void) | null = null;

  connectedCallback(): void {
    if (this.shadowRoot) return;
    const root = this.attachShadow({ mode: 'open' });
    const style = document.createElement('style');
    style.textContent = BASE_CSS + ADVISOR_CSS;
    root.appendChild(style);
    const wrap = document.createElement('div');
    root.appendChild(wrap);
    this.render();
    checkAIHealth().then((h) => {
      this._health = h;
      if (this._stage === 'idle') this.render();
    });
  }

  private render(): void {
    const wrap = this.shadowRoot!.querySelector('div')!;
    wrap.innerHTML = `<div class="card"><h3>AI 人生决策顾问<span class="sub">描述困境 → 提取信息 → 生成两条候选路线 → 你确认后才开始模拟</span></h3><div data-role="body"></div></div>`;
    const body = wrap.querySelector('[data-role="body"]')!;
    switch (this._stage) {
      case 'idle': this.renderIdle(body); break;
      case 'analyzing': body.innerHTML = '<div class="loading"><span class="spinner"></span>AI 正在分析你的困境，提取关键信息…（约 10-30 秒）</div>'; break;
      case 'generating': body.innerHTML = '<div class="loading"><span class="spinner"></span>AI 正在生成两条候选路线…（约 10-30 秒）</div>'; break;
      case 'clarifying': this.renderClarifying(body); break;
      case 'preview': this.renderPreview(body); break;
      case 'confirmed': this.renderConfirmed(body); break;
      case 'error': this.renderError(body); break;
    }
  }

  private healthBanner(): string {
    if (!this._health) return '';
    if (!this._health.available) {
      return '<div class="banner">AI 服务未连接（请先运行 npm run dev 并通过 http://localhost:8787 访问）。下方手动创建路线不受影响。</div>';
    }
    if (!this._health.aiConfigured) {
      return '<div class="banner">服务端未配置 DEEPSEEK_API_KEY，AI 分析暂不可用。下方手动创建路线不受影响。</div>';
    }
    return '';
  }

  private renderIdle(body: Element): void {
    body.innerHTML = `
      ${this.healthBanner()}
      <textarea data-role="text" placeholder="用自然语言描述你的人生困境，例如：${esc(EXAMPLE_TEXT)}">${esc(this._text)}</textarea>
      <div class="actions">
        <button type="button" class="primary" data-act="analyze">开始 AI 分析</button>
        <button type="button" data-act="example">填入示例困境</button>
        <span class="muted">也可以跳过 AI，直接在下方手动创建两条路线。</span>
      </div>`;
    const ta = body.querySelector('[data-role="text"]') as HTMLTextAreaElement;
    ta.addEventListener('input', () => { this._text = ta.value; });
    body.querySelector('[data-act="example"]')!.addEventListener('click', () => {
      this._text = EXAMPLE_TEXT;
      ta.value = EXAMPLE_TEXT;
    });
    body.querySelector('[data-act="analyze"]')!.addEventListener('click', () => this.analyze());
  }

  private profileHTML(p: AIAdvisorResponse['userProfile']): string {
    const rows = PROFILE_LABELS.map(([key, label]) => {
      const f = p[key];
      let shown: string;
      if (f.source === 'unknown' || f.value === null || (Array.isArray(f.value) && f.value.length === 0)) {
        shown = '<span class="muted">未提供</span>';
      } else if (key === 'jobOffers') {
        shown = esc((f.value as string[]).join('；'));
      } else if (key === 'age') {
        shown = `${f.value} 岁`;
      } else if (key === 'savings') {
        shown = `${Number(f.value).toLocaleString('zh-CN')} 元`;
      } else if (key === 'monthlyIncome' || key === 'monthlyExpense') {
        shown = `${Number(f.value).toLocaleString('zh-CN')} 元/月`;
      } else if (key === 'horizonMonths') {
        shown = `${f.value} 个月`;
      } else if (key === 'riskPreference') {
        shown = esc(RISK_LABELS[f.value as string] ?? String(f.value));
      } else {
        shown = esc(String(f.value));
      }
      const basis = f.basis ? ` <span class="basis">（${esc(f.basis)}）</span>` : '';
      return `<tr><td>${label}</td><td><span class="badge ${f.source}">${SOURCE_LABELS[f.source]}</span>${shown}${basis}</td></tr>`;
    }).join('');
    return `<table class="profile">${rows}</table>`;
  }

  private renderClarifying(body: Element): void {
    const a = this._analysis!;
    const questions = generateClarificationQuestions(a);
    body.innerHTML = `
      <details open><summary>已识别的个人条件（明确 / 推断 / 未知）</summary>${this.profileHTML(a.userProfile)}</details>
      <p class="muted" style="margin:8px 0 0">困境概括：${esc(a.decisionContext.dilemma)}</p>
      <h4 style="margin-top:12px">AI 需要确认 ${questions.length} 个关键问题（都会显著影响模拟结果）</h4>
      ${questions.map((q, i) => `
        <div class="q">
          <div><strong>${i + 1}. ${esc(q.question)}</strong></div>
          ${q.why ? `<div class="why">${esc(q.why)}</div>` : ''}
          <input type="text" data-q="${i}" placeholder="输入你的回答（可留空）">
          ${q.suggestedAnswers?.length ? `<div class="chips">${q.suggestedAnswers.map((s) => `<button type="button" data-chip="${i}" data-v="${esc(s)}">${esc(s)}</button>`).join('')}</div>` : ''}
        </div>`).join('')}
      <div class="actions">
        <button type="button" class="primary" data-act="submit">提交回答，生成两条路线</button>
        <button type="button" data-act="skip">跳过提问，按 AI 假设生成</button>
        <button type="button" data-act="back">返回修改描述</button>
      </div>`;
    body.querySelectorAll('[data-chip]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const i = (btn as HTMLElement).dataset.chip!;
        (body.querySelector(`[data-q="${i}"]`) as HTMLInputElement).value = (btn as HTMLElement).dataset.v!;
      });
    });
    body.querySelector('[data-act="submit"]')!.addEventListener('click', () => {
      this._answers = questions.map((q, i) => ({
        question: q.question,
        answer: (body.querySelector(`[data-q="${i}"]`) as HTMLInputElement).value.trim(),
      }));
      this.generate();
    });
    body.querySelector('[data-act="skip"]')!.addEventListener('click', () => {
      this._answers = [];
      this.generate();
    });
    body.querySelector('[data-act="back"]')!.addEventListener('click', () => { this._stage = 'idle'; this.render(); });
  }

  private renderPreview(body: Element): void {
    const a = this._analysis!;
    body.innerHTML = `
      <details open><summary>已识别的个人条件（明确 / 推断 / 未知）</summary>${this.profileHTML(a.userProfile)}</details>
      <div class="routes">
        <od-route-form data-side="0"></od-route-form>
        <od-route-form data-side="1"></od-route-form>
      </div>
      <div class="cols">
        <div><h4>重要假设（AI 估计，非事实）</h4><ul class="plain">${[...a.assumptions, ...(a.routeA?.assumptions ?? []).map((s) => `路线A：${s}`), ...(a.routeB?.assumptions ?? []).map((s) => `路线B：${s}`)].map((s) => `<li>${esc(s)}</li>`).join('') || '<li class="muted">无</li>'}</ul></div>
        <div><h4>尚未确认的信息</h4><ul class="plain">${a.missingInformation.map((s) => `<li>${esc(s)}</li>`).join('') || '<li class="muted">无</li>'}</ul></div>
      </div>
      ${this._warnings.length ? `<div class="alert warn"><strong>提示：</strong><ul>${this._warnings.map((w) => `<li>${esc(w)}</li>`).join('')}</ul></div>` : ''}
      <div class="actions">
        <button type="button" class="primary" data-act="confirm">确认两条路线，开始模拟</button>
        <button type="button" data-act="regen">重新生成路线</button>
        <button type="button" data-act="back">返回修改描述</button>
        <span class="muted">可直接修改上方参数与事件（增删改均可）；确认后才会传入模拟引擎。</span>
      </div>`;
    const forms = body.querySelectorAll('od-route-form');
    const drafts = this._drafts!;
    ([0, 1] as const).forEach((i) => {
      const form = forms[i] as unknown as { title: string; value: RouteInput; defaults: RouteInput };
      form.title = `路线 ${i === 0 ? 'A' : 'B'}（AI 草稿，可编辑）`;
      form.defaults = clone(drafts[i]);
      form.value = clone(drafts[i]);
    });
    body.addEventListener('od-change', (ev) => {
      const detail = (ev as CustomEvent<OdChangeDetail>).detail;
      const target = ev.target as HTMLElement;
      const side = Number(target.dataset?.side ?? -1);
      if (side !== 0 && side !== 1) return;
      this._drafts![side] = detail.value;
      this._valid[side] = detail.validation.valid;
      this.refreshConfirm(body);
    });
    body.querySelector('[data-act="confirm"]')!.addEventListener('click', () => this.confirm());
    body.querySelector('[data-act="regen"]')!.addEventListener('click', () => this.generate());
    body.querySelector('[data-act="back"]')!.addEventListener('click', () => { this._stage = 'idle'; this.render(); });
    this.refreshConfirm(body);
  }

  private refreshConfirm(body: Element): void {
    const btn = body.querySelector('[data-act="confirm"]') as HTMLButtonElement | null;
    if (!btn) return;
    const ok = this._valid[0] && this._valid[1];
    btn.disabled = !ok;
    btn.style.opacity = ok ? '' : '0.5';
    btn.title = ok ? '' : '两条路线参数都通过校验后才能确认';
  }

  private renderConfirmed(body: Element): void {
    body.innerHTML = `
      <p style="margin:4px 0">两条 AI 候选路线已经你确认，载入下方模拟器开始 36 个月模拟。你仍可随时在下方修改参数。</p>
      <div class="actions"><button type="button" data-act="restart">重新咨询 AI</button></div>`;
    body.querySelector('[data-act="restart"]')!.addEventListener('click', () => {
      this._stage = 'idle';
      this._analysis = null;
      this._drafts = null;
      this.render();
    });
  }

  private renderError(body: Element): void {
    const e = this._error!;
    body.innerHTML = `
      <div class="alert"><strong>AI 分析失败（${esc(e.code)}）：</strong><br>${esc(e.message).replace(/\n/g, '<br>')}</div>
      <div class="actions">
        <button type="button" class="primary" data-act="retry">重试</button>
        <button type="button" data-act="manual">改用手动输入</button>
        <button type="button" data-act="back">返回修改描述</button>
      </div>`;
    body.querySelector('[data-act="retry"]')!.addEventListener('click', () => this._retry?.());
    body.querySelector('[data-act="manual"]')!.addEventListener('click', () => {
      this.dispatchEvent(new CustomEvent('od-advisor-manual', { bubbles: true, composed: true }));
      const sim = this.targetSimulator();
      sim?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
    body.querySelector('[data-act="back"]')!.addEventListener('click', () => { this._stage = 'idle'; this.render(); });
  }

  private targetSimulator(): HTMLElement | null {
    const id = this.getAttribute('target');
    return id ? document.getElementById(id) : null;
  }

  private fail(err: unknown, retry: () => void): void {
    this._error = err instanceof AIRequestError
      ? { code: err.code, message: err.message }
      : { code: 'UNKNOWN', message: err instanceof Error ? err.message : String(err) };
    this._retry = retry;
    this._stage = 'error';
    this.render();
  }

  private async analyze(): Promise<void> {
    const text = this._text.trim();
    if (text === '') {
      this._error = { code: 'EMPTY_INPUT', message: '请先描述你的人生困境，或点击「填入示例困境」。' };
      this._retry = () => this.analyze();
      this._stage = 'error';
      this.render();
      return;
    }
    this._stage = 'analyzing';
    this.render();
    try {
      const result = await extractDecisionContext(text);
      this._analysis = result.response;
      this._warnings = result.warnings;
      if (result.routes) {
        this._drafts = result.routes;
        this._valid = [true, true];
        this._stage = 'preview';
      } else if (result.response && generateClarificationQuestions(result.response).length > 0) {
        this._stage = 'clarifying';
      } else {
        await this.generate();
        return;
      }
      this.render();
    } catch (err) {
      this.fail(err, () => this.analyze());
    }
  }

  private async generate(): Promise<void> {
    this._stage = 'generating';
    this.render();
    try {
      const { response, routes, warnings } = await generateCandidateRoutes(this._text.trim(), this._answers, this._analysis);
      this._analysis = response;
      this._drafts = routes;
      this._warnings = warnings;
      this._valid = [true, true];
      this._stage = 'preview';
      this.render();
    } catch (err) {
      this.fail(err, () => this.generate());
    }
  }

  private confirm(): void {
    if (!this._drafts || !this._valid[0] || !this._valid[1]) return;
    const routes = clone(this._drafts);
    const simEl = this.targetSimulator();
    const sim = simEl as unknown as { routes: [RouteInput, RouteInput]; defaults: [RouteInput, RouteInput] } | null;
    if (sim) {
      sim.defaults = clone(routes);
      sim.routes = routes;
    }
    this.dispatchEvent(new CustomEvent('od-advisor-confirm', { detail: { routes }, bubbles: true, composed: true }));
    this._stage = 'confirmed';
    this.render();
    simEl?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
}