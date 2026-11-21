import { HtmlElementBase } from './base';
import type { RouteResult } from '../types';
import { BASE_CSS } from './styles';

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
.snap{border:1px solid var(--od-line,#D9DEE0);border-radius:6px;padding:8px 10px}
.snap h5{margin:0 0 4px;font-size:12px;color:var(--od-secondary,#5B6871);font-weight:600}
.snap .big{font-size:16px}
.kv{display:flex;justify-content:space-between;gap:8px;font-size:12px;margin-top:2px}
.kv span:first-child{color:var(--od-muted,#7A8489)}
.totals{margin-top:12px}
.risks{margin-top:12px}
.risks li{margin-top:2px}
.placeholder{color:var(--od-muted,#7A8489);padding:8px 0}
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
    wrap.innerHTML = `
      <div class="card">
        <h3>${esc(r.routeName)} · 模拟结果</h3>
        <div class="snapshots">${snaps}</div>
        <table class="totals">
          <tr><th>三年最终存款</th><td class="num"><strong>${fmt(r.totals.finalSavings)}</strong></td>
              <th>最低现金余额</th><td class="num ${r.totals.minBalance.amount < 0 ? 'accent' : ''}">${fmt(r.totals.minBalance.amount)}（第 ${r.totals.minBalance.atMonth} 月）</td></tr>
          <tr><th>累计收入</th><td class="num">${fmt(r.totals.totalIncome)}</td>
              <th>累计支出</th><td class="num">${fmt(r.totals.totalExpense)}</td></tr>
          <tr><th>财务安全缓冲</th><td class="num">${r.safetyBufferMonths === null ? '—（月支出为 0）' : r.safetyBufferMonths + ' 个月'}</td>
              <th>口径</th><td class="muted">人民币 · 税后 · 36 个月</td></tr>
        </table>
        <div class="risks"><h4>风险事件记录</h4><ul class="plain">${risks}</ul></div>
      </div>`;
  }
}
