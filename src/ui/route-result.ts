import { HtmlElementBase } from './base';
import type { RouteResult } from '../types';
import { BASE_CSS } from './styles';
import { CAREER_STATUS_LABELS, EVENT_TYPE_LABELS } from './labels';

function esc(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function engine() {
  const od = (globalThis as Record<string, unknown>).OneDecision as
    | { formatCNY(x: number): string }
    | undefined;
  if (!od || typeof od.formatCNY !== 'function') {
    throw new Error('OneDecision 引擎未加载：请先引入 decision-engine.js，再引入 decision-ui.js。');
  }
  return od;
}

const RESULT_CSS = `
.snapshots{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin-top:8px}
@media (max-width:560px){.snapshots{grid-template-columns:1fr}}
@container (max-width:640px){.snapshots{grid-template-columns:1fr}}
.snap{border:1px solid var(--od-line,#D9DEE0);border-radius:0;padding:8px 10px;min-width:0}
.snap h5{margin:0 0 4px;font-size:12px;color:var(--od-secondary,#5B6871);font-weight:600}
.snap .big{font-size:16px}
.kv{display:flex;justify-content:space-between;gap:8px;font-size:12px;margin-top:2px}
.kv span{white-space:nowrap}
.kv span:first-child{color:var(--od-muted,#7A8489)}
.totals{margin-top:12px}
@container (max-width:640px){
  .totals,.totals tbody{display:block}
  .totals tr{display:grid;grid-template-columns:max-content 1fr;gap:2px 12px;padding:5px 0;border-bottom:1px solid var(--od-line,#D9DEE0)}
  .totals th,.totals td{border:0;padding:0;text-align:left;white-space:normal}
}
.risks{margin-top:12px}
.risks li{margin-top:2px}
.placeholder{color:var(--od-muted,#7A8489);padding:8px 0}
.statusline{margin-top:6px;font-size:13px;color:var(--od-secondary,#5B6871)}
.timeline{margin-top:12px}
.timeline li{margin-top:4px}
.timeline .tag{display:inline-block;border:1px solid var(--od-tick,#B6C0C5);border-radius:0;padding:0 6px;font-size:11px;color:var(--od-secondary,#5B6871);margin-right:6px}
.timeline .sum{color:var(--od-muted,#7A8489);font-size:12px}
details{margin-top:12px}
summary{cursor:pointer;font-size:13px;color:var(--od-secondary,#5B6871)}
.monthly{margin-top:8px;max-height:360px;overflow:auto}
.monthly table{font-size:12px;min-width:600px}
`;

export class OdRouteResult extends HtmlElementBase {
  private _result: RouteResult | null = null;
  private _error: string | null = null;

  /** Props：引擎 simulateRoute 的真实输出 */
  set result(r: RouteResult | null) {
    this._result = r;
    this._error = null;
    if (this.shadowRoot) this.render();
  }
  get result(): RouteResult | null {
    return this._result;
  }
  set error(message: string | null) {
    this._error = message;
    if (this.shadowRoot) this.render();
  }

  connectedCallback(): void {
    if (this.shadowRoot) return;
    const root = this.attachShadow({ mode: 'open' });
    const style = document.createElement('style');
    style.textContent = BASE_CSS + RESULT_CSS;
    root.appendChild(style);
    const wrap = document.createElement('div');
    root.appendChild(wrap);
    this.render();
  }

  private render(): void {
    const wrap = this.shadowRoot!.querySelector('div')!;
    const r = this._result;
    if (!r) {
      wrap.innerHTML = `<div class="card"><div class="placeholder">${esc(this._error ?? '等待有效参数后展示模拟结果。')}</div></div>`;
      return;
    }
    const fmt = engine().formatCNY;
    const yearName = ['第一年', '第二年', '第三年'];
    const snaps = r.yearlySnapshots.map((s, i) => `
      <div class="snap">
        <h5>${yearName[i]}（第 ${s.atMonth} 月末）</h5>
        <div class="big num">${fmt(s.savings)}</div>
        <div class="kv"><span>累计收入</span><span class="num">${fmt(s.cumulativeIncome)}</span></div>
        <div class="kv"><span>累计支出</span><span class="num">${fmt(s.cumulativeExpense)}</span></div>
        <div class="kv"><span>安全缓冲</span><span class="num">${s.safetyBufferMonths === null ? '—' : s.safetyBufferMonths + ' 个月'}</span></div>
      </div>`).join('');
    const risks = r.riskEvents.length === 0
      ? '<li class="muted">模拟期内未触发财务风险事件。</li>'
      : r.riskEvents.map((e) => `<li class="${e.severity === 'critical' ? 'accent' : ''}">${esc(e.message)}</li>`).join('');
    const timeline = r.eventTimeline.length === 0
      ? '<li class="muted">本路线未设置人生事件，按基础参数模拟。</li>'
      : r.eventTimeline.map((t) => `
        <li><strong>第 ${t.month} 月</strong> <span class="tag">${esc(EVENT_TYPE_LABELS[t.eventType] ?? t.eventType)}</span>${esc(t.title)}
          <div class="sum">${esc(t.summary)}</div></li>`).join('');
    const titleById = new Map(r.events.map((e) => [e.eventId, e.title]));
    const monthlyRows = r.monthlySnapshots.map((m) => `
      <tr>
        <td>${m.month}</td>
        <td>${esc(CAREER_STATUS_LABELS[m.careerStatus] ?? m.careerStatus)}</td>
        <td class="num">${fmt(m.effectiveIncome)}</td>
        <td class="num">${fmt(m.livingExpense)}</td>
        <td class="num">${m.extraExpense > 0 ? fmt(m.extraExpense) : '—'}</td>
        <td class="num ${m.closingSavings < 0 ? 'accent' : ''}">${fmt(m.closingSavings)}</td>
        <td>${m.appliedEventIds.map((id) => esc(titleById.get(id) ?? id)).join('；')}</td>
      </tr>`).join('');
    wrap.innerHTML = `
      <div class="card">
        <h3>${esc(r.routeName)} · 模拟结果</h3>
        <div class="statusline">第 36 月末 · 职业状态：<strong>${esc(CAREER_STATUS_LABELS[r.careerStatus] ?? r.careerStatus)}</strong> · 月收入 <span class="num">${fmt(r.monthlyIncome)}</span> · 月支出 <span class="num">${fmt(r.monthlyExpense)}</span> · 存款 <span class="num">${fmt(r.savings)}</span></div>
        <div class="snapshots">${snaps}</div>
        <table class="totals">
          <tr><th>三年最终存款</th><td class="num"><strong>${fmt(r.totals.finalSavings)}</strong></td>
              <th>最低现金余额</th><td class="num ${r.totals.minBalance.amount < 0 ? 'accent' : ''}">${fmt(r.totals.minBalance.amount)}（第 ${r.totals.minBalance.atMonth} 月）</td></tr>
          <tr><th>累计收入</th><td class="num">${fmt(r.totals.totalIncome)}</td>
              <th>累计支出</th><td class="num">${fmt(r.totals.totalExpense)}</td></tr>
          <tr><th>财务安全缓冲</th><td class="num">${r.safetyBufferMonths === null ? '—（月支出为 0）' : r.safetyBufferMonths + ' 个月'}</td>
              <th>口径</th><td class="muted">人民币 · 税后 · 36 个月</td></tr>
        </table>
        <div class="timeline"><h4>事件时间线</h4><ul class="plain">${timeline}</ul></div>
        <details${this.hasAttribute('monthly-open') ? ' open' : ''}>
          <summary>36 个月逐月明细（收入 / 支出 / 存款 / 生效事件）</summary>
          <div class="monthly">
            <table>
              <tr><th>月</th><th>状态</th><th>收入</th><th>生活支出</th><th>额外支出</th><th>月末存款</th><th>当月事件</th></tr>
              ${monthlyRows}
            </table>
          </div>
        </details>
        <div class="risks"><h4>风险事件记录</h4><ul class="plain">${risks}</ul></div>
      </div>`;
  }
}
