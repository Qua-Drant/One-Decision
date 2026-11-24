import { HtmlElementBase } from './base';
import type { ComparisonResult } from '../types';
import { BASE_CSS } from './styles';
import { mainRisksOf, opportunityCostOf, pickSaferRoute, pickSavingsWinner } from './present';

function esc(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

const CMP_CSS = `
.cols{display:grid;grid-template-columns:1fr 1fr;gap:16px;margin-top:10px}
.cols section{min-width:0}
@media (max-width:640px){.cols{grid-template-columns:1fr}}
@container (max-width:560px){.cols{grid-template-columns:1fr}}
.verdict{border-left:3px solid var(--od-now,#C8206A);padding:6px 12px;margin-top:10px;background:color-mix(in srgb,var(--od-ink,#1C2A35) 3%,transparent);border-radius:0}
.verdict p{margin:2px 0}
section.block{margin-top:14px}
.placeholder{color:var(--od-muted,#7A8489);padding:8px 0}
`;

export class OdComparison extends HtmlElementBase {
  private _comparison: ComparisonResult | null = null;

  /** Props：引擎 compareRoutes 的真实输出 */
  set comparison(c: ComparisonResult | null) {
    this._comparison = c;
    if (this.shadowRoot) this.render();
  }
  get comparison(): ComparisonResult | null {
    return this._comparison;
  }

  connectedCallback(): void {
    if (this.shadowRoot) return;
    const root = this.attachShadow({ mode: 'open' });
    const style = document.createElement('style');
    style.textContent = BASE_CSS + CMP_CSS;
    root.appendChild(style);
    const wrap = document.createElement('div');
    root.appendChild(wrap);
    this.render();
  }

  private render(): void {
    const wrap = this.shadowRoot!.querySelector('div')!;
    const c = this._comparison;
    if (!c) {
      wrap.innerHTML = '<div class="card"><div class="placeholder">两条路线参数均有效后，这里展示对比与机会成本。</div></div>';
      return;
    }
    const savings = pickSavingsWinner(c);
    const safety = pickSaferRoute(c);
    const costs = opportunityCostOf(c);
    const risksA = mainRisksOf(c.resultA);
    const risksB = mainRisksOf(c.resultB);
    const nameA = esc(c.resultA.routeName);
    const nameB = esc(c.resultB.routeName);
    wrap.innerHTML = `
      <div class="card">
        <h3>两条路线对比</h3>
        <div class="verdict">
          <p><strong>三年后存款更多：</strong>${esc(savings.text)}</p>
          <p><strong>财务安全性更高：</strong>${safety.winner === 'tie' ? '两条路线持平。' : `「${safety.winner === 'A' ? nameA : nameB}」。`}</p>
          <ul class="plain">${safety.reasons.map((r) => `<li>${esc(r)}</li>`).join('')}</ul>
        </div>
        <div class="cols">
          <section class="block">
            <h4>「${nameA}」的主要风险</h4>
            <ul class="plain">${risksA.map((r) => `<li>${esc(r)}</li>`).join('')}</ul>
          </section>
          <section class="block">
            <h4>「${nameB}」的主要风险</h4>
            <ul class="plain">${risksB.map((r) => `<li>${esc(r)}</li>`).join('')}</ul>
          </section>
        </div>
        <div class="cols">
          <section class="block">
            <h4>选择「${nameA}」牺牲了什么（机会成本）</h4>
            <ul class="plain">${costs.routeA.map((r) => `<li>${esc(r)}</li>`).join('')}</ul>
          </section>
          <section class="block">
            <h4>选择「${nameB}」牺牲了什么（机会成本）</h4>
            <ul class="plain">${costs.routeB.map((r) => `<li>${esc(r)}</li>`).join('')}</ul>
          </section>
        </div>
        <p class="muted">以上全部数字来自 36 个月模拟引擎的真实计算结果；示例参数为虚构情景，不代表真实就业数据。</p>
      </div>`;
  }
}
