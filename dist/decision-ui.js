"use strict";
(() => {
  // src/ui/base.ts
  var HtmlElementBase = typeof HTMLElement !== "undefined" ? HTMLElement : class {
  };

  // src/ui/styles.ts
  var BASE_CSS = `
:host{display:block;color:var(--od-ink,#1C2A35);font-family:var(--od-sans,'Noto Sans SC','Noto Sans CJK SC','PingFang SC','Microsoft YaHei',sans-serif);font-size:14px;line-height:1.6}
*{box-sizing:border-box}
h3,h4{margin:0 0 8px;font-weight:600}
h3{font-size:16px}
h4{font-size:14px;color:var(--od-secondary,#5B6871)}
.card{background:var(--od-paper,#F4F5F2);border:1px solid var(--od-line,#D9DEE0);border-radius:8px;padding:14px 16px}
.num{font-family:var(--od-mono,'IBM Plex Mono',monospace)}
.muted{color:var(--od-muted,#7A8489);font-size:12px}
.accent{color:var(--od-now,#C8206A)}
button{font:inherit;font-size:13px;color:var(--od-ink,#1C2A35);background:transparent;border:1px solid var(--od-tick,#B6C0C5);border-radius:6px;padding:4px 10px;cursor:pointer}
button:hover{border-color:var(--od-ink,#1C2A35)}
button.primary{border-color:var(--od-now,#C8206A);color:var(--od-now,#C8206A)}
input,select{font:inherit;font-size:13px;color:var(--od-ink,#1C2A35);background:transparent;border:0;border-bottom:1px solid var(--od-tick,#B6C0C5);padding:4px 2px;width:100%}
input:focus{outline:none;border-bottom-color:var(--od-ink,#1C2A35)}
input[type=number]{font-family:var(--od-mono,'IBM Plex Mono',monospace)}
.alert{border:1px solid var(--od-now,#C8206A);border-radius:6px;padding:8px 12px;margin-top:10px;font-size:13px}
.alert ul{margin:4px 0 0;padding-left:18px}
.alert.warn{border-color:var(--od-tick,#B6C0C5);color:var(--od-secondary,#5B6871)}
table{width:100%;border-collapse:collapse;font-size:13px}
th,td{text-align:right;padding:5px 8px;border-bottom:1px solid var(--od-line,#D9DEE0)}
th:first-child,td:first-child{text-align:left}
th{color:var(--od-secondary,#5B6871);font-weight:600}
ul.plain{margin:4px 0 0;padding-left:18px}
`;

  // src/ui/route-form.ts
  function engine() {
    const od = globalThis.OneDecision;
    if (!od || typeof od.validateRouteInput !== "function") {
      throw new Error("OneDecision \u5F15\u64CE\u672A\u52A0\u8F7D\uFF1A\u8BF7\u5148\u5F15\u5165 decision-engine.js\uFF0C\u518D\u5F15\u5165 decision-ui.js\u3002");
    }
    return od;
  }
  function clone(x) {
    return JSON.parse(JSON.stringify(x));
  }
  function esc(s) {
    return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }
  var FALLBACK_DEFAULT_ROUTE = {
    routeId: "route",
    routeName: "\u6211\u7684\u8DEF\u7EBF",
    city: "\u5F85\u5B9A\u57CE\u5E02",
    occupation: "\u5F85\u5B9A\u804C\u4E1A",
    initialSavings: 5e4,
    monthlyIncome: 12e3,
    monthlyExpense: 7e3,
    incomeGrowthRate: 0.05,
    unemploymentEvents: [],
    majorExpenses: []
  };
  var FORM_CSS = `
.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:10px 16px;margin-top:8px}
.field label{display:block;font-size:12px;color:var(--od-secondary,#5B6871);margin-bottom:2px}
.field .unit{font-size:11px;color:var(--od-muted,#7A8489)}
.lists{display:grid;grid-template-columns:1fr 1fr;gap:16px;margin-top:14px}
@media (max-width:640px){.lists{grid-template-columns:1fr}}
.row{display:flex;gap:6px;align-items:center;margin-top:6px}
.row input{flex:1;min-width:0}
.row input.small{flex:0 0 64px}
.row button{flex:none;padding:2px 8px}
.head{display:flex;justify-content:space-between;align-items:center;gap:8px}
.empty{color:var(--od-muted,#7A8489);font-size:12px;margin-top:6px}
`;
  var OdRouteForm = class extends HtmlElementBase {
    constructor() {
      super(...arguments);
      this._value = null;
      this._defaults = null;
      this._draft = clone(FALLBACK_DEFAULT_ROUTE);
      this._title = "\u8DEF\u7EBF\u53C2\u6570";
    }
    set value(v) {
      this._value = clone(v);
      this._draft = clone(v);
      if (this.shadowRoot) this.render();
    }
    get value() {
      return clone(this._draft);
    }
    set defaults(v) {
      this._defaults = clone(v);
    }
    get defaults() {
      return this._defaults ? clone(this._defaults) : null;
    }
    set title(t) {
      this._title = t;
      const h = this.shadowRoot?.querySelector(".head h3");
      if (h) h.textContent = t;
    }
    connectedCallback() {
      if (this.shadowRoot) return;
      const root = this.attachShadow({ mode: "open" });
      const style = document.createElement("style");
      style.textContent = BASE_CSS + FORM_CSS;
      root.appendChild(style);
      const wrap = document.createElement("div");
      root.appendChild(wrap);
      this._draft = clone(this._value ?? this._defaults ?? FALLBACK_DEFAULT_ROUTE);
      this.render();
    }
    render() {
      const wrap = this.shadowRoot.querySelector("div");
      const d = this._draft;
      wrap.innerHTML = `
      <div class="card">
        <div class="head">
          <h3>${esc(this._title)}</h3>
          <button type="button" data-act="reset">\u6062\u590D\u9ED8\u8BA4\u53C2\u6570</button>
        </div>
        <div class="grid">
          ${this.textField("routeName", "\u8DEF\u7EBF\u540D\u79F0", d.routeName)}
          ${this.textField("city", "\u6240\u5728\u57CE\u5E02", d.city)}
          ${this.textField("occupation", "\u804C\u4E1A\u65B9\u5411", d.occupation)}
          ${this.numField("initialSavings", "\u521D\u59CB\u5B58\u6B3E", d.initialSavings, "\u5143")}
          ${this.numField("monthlyIncome", "\u7A0E\u540E\u6708\u6536\u5165", d.monthlyIncome, "\u5143/\u6708")}
          ${this.numField("monthlyExpense", "\u6BCF\u6708\u751F\u6D3B\u652F\u51FA", d.monthlyExpense, "\u5143/\u6708")}
          ${this.numField("incomeGrowthRatePct", "\u9884\u671F\u6536\u5165\u589E\u957F\u7387", d.incomeGrowthRate * 100, "%/\u5E74\uFF0C\u7B2C12/24\u6708\u672B\u8C03\u85AA")}
        </div>
        <div class="lists">
          <section>
            <h4>\u5931\u4E1A\u4E8B\u4EF6 <button type="button" data-act="add-ue">\uFF0B \u6DFB\u52A0</button></h4>
            <div data-list="ue"></div>
          </section>
          <section>
            <h4>\u91CD\u5927\u989D\u5916\u652F\u51FA <button type="button" data-act="add-me">\uFF0B \u6DFB\u52A0</button></h4>
            <div data-list="me"></div>
          </section>
        </div>
        <div data-role="alerts"></div>
      </div>`;
      this.renderLists();
      this.bindStatic(wrap);
      this.refreshAlerts();
    }
    textField(key, label, val) {
      return `<div class="field"><label>${label}</label><input type="text" data-key="${key}" value="${esc(val)}"></div>`;
    }
    numField(key, label, val, unit) {
      const shown = Number.isFinite(val) ? String(Math.round(val * 100) / 100) : "";
      return `<div class="field"><label>${label} <span class="unit">${esc(unit)}</span></label><input type="number" step="any" data-key="${key}" value="${esc(shown)}"></div>`;
    }
    renderLists() {
      const d = this._draft;
      const ue = this.shadowRoot.querySelector('[data-list="ue"]');
      ue.innerHTML = d.unemploymentEvents.length === 0 ? '<div class="empty">\u65E0\u5931\u4E1A\u4E8B\u4EF6\uFF08\u53EF\u6DFB\u52A0\u6A21\u62DF\u88C1\u5458/\u5F85\u4E1A\u671F\uFF09</div>' : d.unemploymentEvents.map((e, i) => `
        <div class="row">
          <input class="small" type="number" step="1" placeholder="\u8D77\u59CB\u6708" title="\u8D77\u59CB\u6708(1-36)" data-ue="${i}" data-f="startMonth" value="${e.startMonth}">
          <input class="small" type="number" step="1" placeholder="\u6708\u6570" title="\u6301\u7EED\u6708\u6570" data-ue="${i}" data-f="durationMonths" value="${e.durationMonths}">
          <input type="text" placeholder="\u539F\u56E0\uFF08\u53EF\u9009\uFF09" data-ue="${i}" data-f="reason" value="${esc(e.reason ?? "")}">
          <button type="button" data-del-ue="${i}" title="\u5220\u9664">\u2715</button>
        </div>`).join("");
      const me = this.shadowRoot.querySelector('[data-list="me"]');
      me.innerHTML = d.majorExpenses.length === 0 ? '<div class="empty">\u65E0\u5927\u989D\u652F\u51FA\uFF08\u53EF\u6DFB\u52A0\u8D2D\u623F/\u8D2D\u8F66/\u8FDB\u4FEE\u7B49\uFF09</div>' : d.majorExpenses.map((e, i) => `
        <div class="row">
          <input class="small" type="number" step="1" placeholder="\u6708\u4EFD" title="\u53D1\u751F\u6708\u4EFD(1-36)" data-me="${i}" data-f="month" value="${e.month}">
          <input type="number" step="any" placeholder="\u91D1\u989D(\u5143)" data-me="${i}" data-f="amount" value="${e.amount}">
          <input type="text" placeholder="\u7528\u9014\uFF08\u53EF\u9009\uFF09" data-me="${i}" data-f="label" value="${esc(e.label ?? "")}">
          <button type="button" data-del-me="${i}" title="\u5220\u9664">\u2715</button>
        </div>`).join("");
      ue.querySelectorAll("input").forEach((inp) => {
        inp.addEventListener("input", () => {
          const i = Number(inp.dataset.ue);
          const f = inp.dataset.f;
          const ev = this._draft.unemploymentEvents[i];
          if (!ev) return;
          if (f === "reason") ev.reason = inp.value;
          else ev[f] = inp.value === "" ? NaN : Number(inp.value);
          this.emit();
        });
      });
      me.querySelectorAll("input").forEach((inp) => {
        inp.addEventListener("input", () => {
          const i = Number(inp.dataset.me);
          const f = inp.dataset.f;
          const ev = this._draft.majorExpenses[i];
          if (!ev) return;
          if (f === "label") ev.label = inp.value;
          else ev[f] = inp.value === "" ? NaN : Number(inp.value);
          this.emit();
        });
      });
      ue.querySelectorAll("[data-del-ue]").forEach((btn) => {
        btn.addEventListener("click", () => {
          this._draft.unemploymentEvents.splice(Number(btn.dataset.delUe), 1);
          this.renderLists();
          this.emit();
        });
      });
      me.querySelectorAll("[data-del-me]").forEach((btn) => {
        btn.addEventListener("click", () => {
          this._draft.majorExpenses.splice(Number(btn.dataset.delMe), 1);
          this.renderLists();
          this.emit();
        });
      });
    }
    bindStatic(wrap) {
      wrap.querySelectorAll(".grid input").forEach((inp) => {
        inp.addEventListener("input", () => {
          const key = inp.dataset.key;
          if (key === "incomeGrowthRatePct") {
            this._draft.incomeGrowthRate = inp.value === "" ? NaN : Number(inp.value) / 100;
          } else if (key === "routeName" || key === "city" || key === "occupation") {
            this._draft[key] = inp.value;
          } else {
            this._draft[key] = inp.value === "" ? NaN : Number(inp.value);
          }
          this.emit();
        });
      });
      wrap.querySelector('[data-act="reset"]').addEventListener("click", () => {
        this._draft = clone(this._defaults ?? this._value ?? FALLBACK_DEFAULT_ROUTE);
        this.render();
        this.emit();
      });
      wrap.querySelector('[data-act="add-ue"]').addEventListener("click", () => {
        this._draft.unemploymentEvents.push({ startMonth: 1, durationMonths: 1 });
        this.renderLists();
        this.emit();
      });
      wrap.querySelector('[data-act="add-me"]').addEventListener("click", () => {
        this._draft.majorExpenses.push({ month: 1, amount: 1e4 });
        this.renderLists();
        this.emit();
      });
    }
    refreshAlerts() {
      const validation = engine().validateRouteInput(this._draft);
      const box = this.shadowRoot.querySelector('[data-role="alerts"]');
      let html = "";
      if (!validation.valid) {
        html += `<div class="alert"><strong>\u8F93\u5165\u6709\u8BEF\uFF0C\u7ED3\u679C\u6682\u6309\u4E0A\u4E00\u6B21\u6709\u6548\u53C2\u6570\u8BA1\u7B97\uFF1A</strong><ul>${validation.errors.map((e) => `<li>${esc(e)}</li>`).join("")}</ul></div>`;
      }
      if (validation.warnings.length > 0) {
        html += `<div class="alert warn"><strong>\u63D0\u793A\uFF1A</strong><ul>${validation.warnings.map((w) => `<li>${esc(w)}</li>`).join("")}</ul></div>`;
      }
      box.innerHTML = html;
      return validation;
    }
    emit() {
      const validation = this.refreshAlerts();
      this.dispatchEvent(new CustomEvent("od-change", {
        detail: { value: clone(this._draft), validation },
        bubbles: true,
        composed: true
      }));
    }
  };

  // src/ui/route-result.ts
  function esc2(s) {
    return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }
  function engine2() {
    const od = globalThis.OneDecision;
    if (!od || typeof od.formatCNY !== "function") {
      throw new Error("OneDecision \u5F15\u64CE\u672A\u52A0\u8F7D\uFF1A\u8BF7\u5148\u5F15\u5165 decision-engine.js\uFF0C\u518D\u5F15\u5165 decision-ui.js\u3002");
    }
    return od;
  }
  var RESULT_CSS = `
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
  var OdRouteResult = class extends HtmlElementBase {
    constructor() {
      super(...arguments);
      this._result = null;
      this._error = null;
    }
    /** Props：引擎 simulateRoute 的真实输出 */
    set result(r) {
      this._result = r;
      this._error = null;
      if (this.shadowRoot) this.render();
    }
    get result() {
      return this._result;
    }
    set error(message) {
      this._error = message;
      if (this.shadowRoot) this.render();
    }
    connectedCallback() {
      if (this.shadowRoot) return;
      const root = this.attachShadow({ mode: "open" });
      const style = document.createElement("style");
      style.textContent = BASE_CSS + RESULT_CSS;
      root.appendChild(style);
      const wrap = document.createElement("div");
      root.appendChild(wrap);
      this.render();
    }
    render() {
      const wrap = this.shadowRoot.querySelector("div");
      const r = this._result;
      if (!r) {
        wrap.innerHTML = `<div class="card"><div class="placeholder">${esc2(this._error ?? "\u7B49\u5F85\u6709\u6548\u53C2\u6570\u540E\u5C55\u793A\u6A21\u62DF\u7ED3\u679C\u3002")}</div></div>`;
        return;
      }
      const fmt = engine2().formatCNY;
      const yearName = ["\u7B2C\u4E00\u5E74", "\u7B2C\u4E8C\u5E74", "\u7B2C\u4E09\u5E74"];
      const snaps = r.yearlySnapshots.map((s, i) => `
      <div class="snap">
        <h5>${yearName[i]}\uFF08\u7B2C ${s.atMonth} \u6708\u672B\uFF09</h5>
        <div class="big num">${fmt(s.savings)}</div>
        <div class="kv"><span>\u7D2F\u8BA1\u6536\u5165</span><span class="num">${fmt(s.cumulativeIncome)}</span></div>
        <div class="kv"><span>\u7D2F\u8BA1\u652F\u51FA</span><span class="num">${fmt(s.cumulativeExpense)}</span></div>
        <div class="kv"><span>\u5B89\u5168\u7F13\u51B2</span><span class="num">${s.safetyBufferMonths === null ? "\u2014" : s.safetyBufferMonths + " \u4E2A\u6708"}</span></div>
      </div>`).join("");
      const risks = r.riskEvents.length === 0 ? '<li class="muted">\u6A21\u62DF\u671F\u5185\u672A\u89E6\u53D1\u8D22\u52A1\u98CE\u9669\u4E8B\u4EF6\u3002</li>' : r.riskEvents.map((e) => `<li class="${e.severity === "critical" ? "accent" : ""}">${esc2(e.message)}</li>`).join("");
      wrap.innerHTML = `
      <div class="card">
        <h3>${esc2(r.routeName)} \xB7 \u6A21\u62DF\u7ED3\u679C</h3>
        <div class="snapshots">${snaps}</div>
        <table class="totals">
          <tr><th>\u4E09\u5E74\u6700\u7EC8\u5B58\u6B3E</th><td class="num"><strong>${fmt(r.totals.finalSavings)}</strong></td>
              <th>\u6700\u4F4E\u73B0\u91D1\u4F59\u989D</th><td class="num ${r.totals.minBalance.amount < 0 ? "accent" : ""}">${fmt(r.totals.minBalance.amount)}\uFF08\u7B2C ${r.totals.minBalance.atMonth} \u6708\uFF09</td></tr>
          <tr><th>\u7D2F\u8BA1\u6536\u5165</th><td class="num">${fmt(r.totals.totalIncome)}</td>
              <th>\u7D2F\u8BA1\u652F\u51FA</th><td class="num">${fmt(r.totals.totalExpense)}</td></tr>
          <tr><th>\u8D22\u52A1\u5B89\u5168\u7F13\u51B2</th><td class="num">${r.safetyBufferMonths === null ? "\u2014\uFF08\u6708\u652F\u51FA\u4E3A 0\uFF09" : r.safetyBufferMonths + " \u4E2A\u6708"}</td>
              <th>\u53E3\u5F84</th><td class="muted">\u4EBA\u6C11\u5E01 \xB7 \u7A0E\u540E \xB7 36 \u4E2A\u6708</td></tr>
        </table>
        <div class="risks"><h4>\u98CE\u9669\u4E8B\u4EF6\u8BB0\u5F55</h4><ul class="plain">${risks}</ul></div>
      </div>`;
    }
  };

  // src/engine.ts
  function round2(x) {
    return Math.round((x + Number.EPSILON) * 100) / 100;
  }
  function round1(x) {
    return Math.round((x + Number.EPSILON) * 10) / 10;
  }
  function formatCNY(x) {
    const sign = x < 0 ? "-" : "";
    const abs = Math.abs(round2(x));
    return `${sign}\xA5${abs.toLocaleString("zh-CN", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    })}`;
  }
  function riskProfileOf(result) {
    const unemployment = result.riskEvents.filter((e) => e.type === "unemployment");
    const negative = result.riskEvents.filter((e) => e.type === "negative_balance");
    const majorTotal = result.months.reduce((s, r) => s + r.extraExpense, 0);
    return {
      unemploymentMonths: unemployment.reduce((s, e) => {
        const mm = e.message.match(/归零 (\d+) 个月/);
        return s + (mm ? Number(mm[1]) : 1);
      }, 0),
      negativeBalanceMonths: negative.length,
      firstDeficitMonth: negative.length > 0 ? negative[0].month : null,
      majorExpenseCount: result.months.filter((r) => r.extraExpense > 0).length,
      majorExpenseTotal: round2(majorTotal)
    };
  }

  // src/ui/present.ts
  function pickSavingsWinner(cmp) {
    const d = cmp.differences.finalSavings;
    if (d === 0) return { winner: "tie", text: "\u4E24\u6761\u8DEF\u7EBF\u4E09\u5E74\u540E\u5B58\u6B3E\u6301\u5E73\u3002" };
    const winner = d > 0 ? cmp.resultA : cmp.resultB;
    const loser = d > 0 ? cmp.resultB : cmp.resultA;
    return {
      winner: d > 0 ? "A" : "B",
      text: `\u4E09\u5E74\u540E\u5B58\u6B3E\u66F4\u591A\u7684\u662F\u300C${winner.routeName}\u300D\uFF1A${formatCNY(winner.totals.finalSavings)}\uFF0C\u6BD4\u300C${loser.routeName}\u300D\u591A ${formatCNY(Math.abs(d))}\u3002`
    };
  }
  function pickSaferRoute(cmp) {
    const pa = cmp.riskComparison.routeA;
    const pb = cmp.riskComparison.routeB;
    const ra = cmp.resultA;
    const rb = cmp.resultB;
    const nameA = ra.routeName;
    const nameB = rb.routeName;
    const reasons = [];
    if (pa.negativeBalanceMonths !== pb.negativeBalanceMonths) {
      const safer = pa.negativeBalanceMonths < pb.negativeBalanceMonths ? "A" : "B";
      reasons.push(
        safer === "A" ? `\u300C${nameA}\u300D\u73B0\u91D1\u4E0D\u8DB3 ${pa.negativeBalanceMonths} \u4E2A\u6708\uFF0C\u5C11\u4E8E\u300C${nameB}\u300D\u7684 ${pb.negativeBalanceMonths} \u4E2A\u6708\u3002` : `\u300C${nameB}\u300D\u73B0\u91D1\u4E0D\u8DB3 ${pb.negativeBalanceMonths} \u4E2A\u6708\uFF0C\u5C11\u4E8E\u300C${nameA}\u300D\u7684 ${pa.negativeBalanceMonths} \u4E2A\u6708\u3002`
      );
      return { winner: safer, reasons };
    }
    if (pa.negativeBalanceMonths > 0) {
      reasons.push(`\u4E24\u6761\u8DEF\u7EBF\u5404\u6709 ${pa.negativeBalanceMonths} \u4E2A\u6708\u73B0\u91D1\u4E0D\u8DB3\u3002`);
    }
    const minDiff = cmp.differences.minBalance;
    if (minDiff !== 0) {
      const safer = minDiff > 0 ? "A" : "B";
      const s = safer === "A" ? ra : rb;
      reasons.push(
        `\u300C${s.routeName}\u300D\u73B0\u91D1\u5E95\u7EBF\u66F4\u9AD8\uFF1A\u4E09\u5E74\u6700\u4F4E\u4F59\u989D ${formatCNY(s.totals.minBalance.amount)}\uFF08\u7B2C ${s.totals.minBalance.atMonth} \u6708\uFF09\u3002`
      );
      return { winner: safer, reasons };
    }
    const ba = ra.safetyBufferMonths;
    const bb = rb.safetyBufferMonths;
    if (ba !== bb) {
      if (ba === null || bb === null) {
        const safer2 = ba === null ? "A" : "B";
        reasons.push(`\u300C${safer2 === "A" ? nameA : nameB}\u300D\u6708\u751F\u6D3B\u652F\u51FA\u4E3A 0\uFF0C\u5B58\u6B3E\u4E0D\u4F1A\u88AB\u65E5\u5E38\u5F00\u9500\u6D88\u8017\u3002`);
        return { winner: safer2, reasons };
      }
      const safer = ba > bb ? "A" : "B";
      reasons.push(
        `\u300C${safer === "A" ? nameA : nameB}\u300D\u5B89\u5168\u7F13\u51B2\u66F4\u957F\uFF1A${Math.max(ba, bb)} \u4E2A\u6708 vs ${Math.min(ba, bb)} \u4E2A\u6708\u3002`
      );
      return { winner: safer, reasons };
    }
    if (pa.unemploymentMonths !== pb.unemploymentMonths) {
      const safer = pa.unemploymentMonths < pb.unemploymentMonths ? "A" : "B";
      reasons.push(
        `\u300C${safer === "A" ? nameA : nameB}\u300D\u5931\u4E1A\u655E\u53E3\u66F4\u5C0F\uFF08${Math.min(pa.unemploymentMonths, pb.unemploymentMonths)} \u4E2A\u6708 vs ${Math.max(pa.unemploymentMonths, pb.unemploymentMonths)} \u4E2A\u6708\uFF09\u3002`
      );
      return { winner: safer, reasons };
    }
    reasons.push("\u4E24\u6761\u8DEF\u7EBF\u5728\u73B0\u91D1\u4E0D\u8DB3\u3001\u6700\u4F4E\u4F59\u989D\u3001\u5B89\u5168\u7F13\u51B2\u4E0E\u5931\u4E1A\u655E\u53E3\u4E0A\u5747\u6301\u5E73\u3002");
    return { winner: "tie", reasons };
  }
  function mainRisksOf(result) {
    const profile = riskProfileOf(result);
    const risks = [];
    for (const e of result.riskEvents.filter((x) => x.type === "unemployment")) {
      risks.push(e.message);
    }
    if (profile.negativeBalanceMonths > 0) {
      risks.push(
        `\u6709 ${profile.negativeBalanceMonths} \u4E2A\u6708\u73B0\u91D1\u4E0D\u8DB3\uFF0C\u6700\u65E9\u51FA\u73B0\u5728\u7B2C ${profile.firstDeficitMonth} \u6708\uFF0C\u6700\u6DF1\u7F3A\u53E3 ${formatCNY(-result.totals.minBalance.amount)}\uFF0C\u671F\u95F4\u9700\u501F\u6B3E\u6216\u6D88\u8017\u50A8\u5907\u3002`
      );
    }
    if (profile.majorExpenseCount > 0) {
      risks.push(
        `\u8BA1\u5212\u5185\u5927\u989D\u652F\u51FA ${profile.majorExpenseCount} \u7B14\u3001\u5171 ${formatCNY(profile.majorExpenseTotal)}\uFF08\u672C\u8EAB\u4E0D\u662F\u98CE\u9669\uFF0C\u4F46\u4F1A\u538B\u7F29\u73B0\u91D1\u7F13\u51B2\uFF09\u3002`
      );
    }
    if (risks.length === 0) risks.push("\u6A21\u62DF\u671F\u5185\u672A\u89E6\u53D1\u8D22\u52A1\u98CE\u9669\u4E8B\u4EF6\u3002");
    return risks;
  }
  function opportunityCostOf(cmp) {
    const build = (mine, other, mineP, otherP) => {
      const items = [];
      const name = other.routeName;
      if (other.totals.finalSavings > mine.totals.finalSavings) {
        items.push(`\u300C${name}\u300D\u66F4\u591A\u7684\u4E09\u5E74\u540E\u5B58\u6B3E\uFF08\u591A ${formatCNY(round2(other.totals.finalSavings - mine.totals.finalSavings))}\uFF09`);
      }
      if (other.totals.totalIncome > mine.totals.totalIncome) {
        items.push(`\u300C${name}\u300D\u66F4\u9AD8\u7684\u4E09\u5E74\u7D2F\u8BA1\u6536\u5165\uFF08\u591A ${formatCNY(round2(other.totals.totalIncome - mine.totals.totalIncome))}\uFF09`);
      }
      if (other.totals.totalExpense < mine.totals.totalExpense) {
        items.push(`\u300C${name}\u300D\u66F4\u4F4E\u7684\u4E09\u5E74\u603B\u652F\u51FA\uFF08\u5C11 ${formatCNY(round2(mine.totals.totalExpense - other.totals.totalExpense))}\uFF09`);
      }
      if (other.totals.minBalance.amount > mine.totals.minBalance.amount) {
        items.push(`\u300C${name}\u300D\u66F4\u9AD8\u7684\u73B0\u91D1\u5E95\u7EBF\uFF08\u6700\u4F4E\u4F59\u989D ${formatCNY(other.totals.minBalance.amount)}\uFF09`);
      }
      if (otherP.negativeBalanceMonths < mineP.negativeBalanceMonths) {
        items.push(`\u300C${name}\u300D\u66F4\u5C11\u7684\u8D44\u91D1\u7F3A\u53E3\u6708\u4EFD\uFF08${otherP.negativeBalanceMonths} \u4E2A\u6708 vs ${mineP.negativeBalanceMonths} \u4E2A\u6708\uFF09`);
      }
      if (otherP.unemploymentMonths < mineP.unemploymentMonths) {
        items.push(`\u300C${name}\u300D\u66F4\u5C11\u7684\u5931\u4E1A\u671F\uFF08\u5C11 ${mineP.unemploymentMonths - otherP.unemploymentMonths} \u4E2A\u6708\uFF09`);
      }
      const mb = mine.safetyBufferMonths;
      const ob = other.safetyBufferMonths;
      if (mb !== null && ob !== null && ob > mb) {
        items.push(`\u300C${name}\u300D\u66F4\u957F\u7684\u5B89\u5168\u7F13\u51B2\uFF08${round1(ob)} \u4E2A\u6708 vs ${round1(mb)} \u4E2A\u6708\uFF09`);
      }
      if (items.length === 0) items.push("\u5BF9\u65B9\u5728\u8D22\u52A1\u6307\u6807\u4E0A\u6CA1\u6709\u660E\u663E\u4F18\u52BF\uFF0C\u9009\u62E9\u672C\u8DEF\u7EBF\u51E0\u4E4E\u6CA1\u6709\u8D22\u52A1\u673A\u4F1A\u6210\u672C\u3002");
      return items;
    };
    return {
      routeA: build(cmp.resultA, cmp.resultB, cmp.riskComparison.routeA, cmp.riskComparison.routeB),
      routeB: build(cmp.resultB, cmp.resultA, cmp.riskComparison.routeB, cmp.riskComparison.routeA)
    };
  }

  // src/ui/comparison.ts
  function esc3(s) {
    return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }
  var CMP_CSS = `
.cols{display:grid;grid-template-columns:1fr 1fr;gap:16px;margin-top:10px}
@media (max-width:640px){.cols{grid-template-columns:1fr}}
.verdict{border-left:3px solid var(--od-now,#C8206A);padding:6px 12px;margin-top:10px;background:color-mix(in srgb,var(--od-ink,#1C2A35) 3%,transparent);border-radius:0 6px 6px 0}
.verdict p{margin:2px 0}
section.block{margin-top:14px}
.placeholder{color:var(--od-muted,#7A8489);padding:8px 0}
`;
  var OdComparison = class extends HtmlElementBase {
    constructor() {
      super(...arguments);
      this._comparison = null;
    }
    /** Props：引擎 compareRoutes 的真实输出 */
    set comparison(c) {
      this._comparison = c;
      if (this.shadowRoot) this.render();
    }
    get comparison() {
      return this._comparison;
    }
    connectedCallback() {
      if (this.shadowRoot) return;
      const root = this.attachShadow({ mode: "open" });
      const style = document.createElement("style");
      style.textContent = BASE_CSS + CMP_CSS;
      root.appendChild(style);
      const wrap = document.createElement("div");
      root.appendChild(wrap);
      this.render();
    }
    render() {
      const wrap = this.shadowRoot.querySelector("div");
      const c = this._comparison;
      if (!c) {
        wrap.innerHTML = '<div class="card"><div class="placeholder">\u4E24\u6761\u8DEF\u7EBF\u53C2\u6570\u5747\u6709\u6548\u540E\uFF0C\u8FD9\u91CC\u5C55\u793A\u5BF9\u6BD4\u4E0E\u673A\u4F1A\u6210\u672C\u3002</div></div>';
        return;
      }
      const savings = pickSavingsWinner(c);
      const safety = pickSaferRoute(c);
      const costs = opportunityCostOf(c);
      const risksA = mainRisksOf(c.resultA);
      const risksB = mainRisksOf(c.resultB);
      const nameA = esc3(c.resultA.routeName);
      const nameB = esc3(c.resultB.routeName);
      wrap.innerHTML = `
      <div class="card">
        <h3>\u4E24\u6761\u8DEF\u7EBF\u5BF9\u6BD4</h3>
        <div class="verdict">
          <p><strong>\u4E09\u5E74\u540E\u5B58\u6B3E\u66F4\u591A\uFF1A</strong>${esc3(savings.text)}</p>
          <p><strong>\u8D22\u52A1\u5B89\u5168\u6027\u66F4\u9AD8\uFF1A</strong>${safety.winner === "tie" ? "\u4E24\u6761\u8DEF\u7EBF\u6301\u5E73\u3002" : `\u300C${safety.winner === "A" ? nameA : nameB}\u300D\u3002`}</p>
          <ul class="plain">${safety.reasons.map((r) => `<li>${esc3(r)}</li>`).join("")}</ul>
        </div>
        <div class="cols">
          <section class="block">
            <h4>\u300C${nameA}\u300D\u7684\u4E3B\u8981\u98CE\u9669</h4>
            <ul class="plain">${risksA.map((r) => `<li>${esc3(r)}</li>`).join("")}</ul>
          </section>
          <section class="block">
            <h4>\u300C${nameB}\u300D\u7684\u4E3B\u8981\u98CE\u9669</h4>
            <ul class="plain">${risksB.map((r) => `<li>${esc3(r)}</li>`).join("")}</ul>
          </section>
        </div>
        <div class="cols">
          <section class="block">
            <h4>\u9009\u62E9\u300C${nameA}\u300D\u727A\u7272\u4E86\u4EC0\u4E48\uFF08\u673A\u4F1A\u6210\u672C\uFF09</h4>
            <ul class="plain">${costs.routeA.map((r) => `<li>${esc3(r)}</li>`).join("")}</ul>
          </section>
          <section class="block">
            <h4>\u9009\u62E9\u300C${nameB}\u300D\u727A\u7272\u4E86\u4EC0\u4E48\uFF08\u673A\u4F1A\u6210\u672C\uFF09</h4>
            <ul class="plain">${costs.routeB.map((r) => `<li>${esc3(r)}</li>`).join("")}</ul>
          </section>
        </div>
        <p class="muted">\u4EE5\u4E0A\u5168\u90E8\u6570\u5B57\u6765\u81EA 36 \u4E2A\u6708\u6A21\u62DF\u5F15\u64CE\u7684\u771F\u5B9E\u8BA1\u7B97\u7ED3\u679C\uFF1B\u793A\u4F8B\u53C2\u6570\u4E3A\u865A\u6784\u60C5\u666F\uFF0C\u4E0D\u4EE3\u8868\u771F\u5B9E\u5C31\u4E1A\u6570\u636E\u3002</p>
      </div>`;
    }
  };

  // src/ui/simulator.ts
  function engine3() {
    const od = globalThis.OneDecision;
    if (!od || typeof od.compareRoutes !== "function") {
      throw new Error("OneDecision \u5F15\u64CE\u672A\u52A0\u8F7D\uFF1A\u8BF7\u5148\u5F15\u5165 decision-engine.js\uFF0C\u518D\u5F15\u5165 decision-ui.js\u3002");
    }
    return od;
  }
  function clone2(x) {
    return JSON.parse(JSON.stringify(x));
  }
  var SIM_CSS = `
.routes{display:grid;grid-template-columns:1fr 1fr;gap:16px}
@media (max-width:900px){.routes{grid-template-columns:1fr}}
.results{display:grid;grid-template-columns:1fr 1fr;gap:16px;margin-top:16px}
@media (max-width:900px){.results{grid-template-columns:1fr}}
od-comparison{display:block;margin-top:16px}
.note{margin-top:12px;color:var(--od-muted,#7A8489);font-size:12px}
`;
  var OdSimulator = class extends HtmlElementBase {
    constructor() {
      super(...arguments);
      this._routes = null;
      this._defaults = null;
      this._forms = null;
      this._results = null;
      this._comparison = null;
    }
    set routes(pair) {
      this._routes = clone2(pair);
      if (this._forms) {
        this._forms[0].value = clone2(pair[0]);
        this._forms[1].value = clone2(pair[1]);
        this.recompute();
      }
    }
    get routes() {
      return this._forms ? [this._forms[0].value, this._forms[1].value] : this._routes;
    }
    set defaults(pair) {
      this._defaults = clone2(pair);
      if (this._forms) {
        this._forms[0].defaults = clone2(pair[0]);
        this._forms[1].defaults = clone2(pair[1]);
      }
    }
    connectedCallback() {
      if (this.shadowRoot) return;
      const od = engine3();
      const initial = this._routes ?? clone2(od.EXAMPLE_ROUTES);
      const defaults = this._defaults ?? clone2(initial);
      const root = this.attachShadow({ mode: "open" });
      const style = document.createElement("style");
      style.textContent = BASE_CSS + SIM_CSS;
      root.appendChild(style);
      const wrap = document.createElement("div");
      wrap.innerHTML = `
      <div class="routes">
        <od-route-form data-side="0"></od-route-form>
        <od-route-form data-side="1"></od-route-form>
      </div>
      <div class="results">
        <od-route-result data-side="0"></od-route-result>
        <od-route-result data-side="1"></od-route-result>
      </div>
      <od-comparison></od-comparison>
      <p class="note">\u4FEE\u6539\u4EFB\u610F\u53C2\u6570\u540E\u81EA\u52A8\u91CD\u65B0\u6A21\u62DF\uFF0836 \u4E2A\u6708 \xB7 \u4EBA\u6C11\u5E01\u7A0E\u540E\u53E3\u5F84\uFF09\u3002\u6F14\u793A\u9ED8\u8BA4\u503C\u4E3A\u865A\u6784\u60C5\u666F\u3002</p>`;
      root.appendChild(wrap);
      const forms = wrap.querySelectorAll("od-route-form");
      const results = wrap.querySelectorAll("od-route-result");
      this._forms = [forms[0], forms[1]];
      this._results = [results[0], results[1]];
      this._comparison = wrap.querySelector("od-comparison");
      this._forms[0].title = "\u8DEF\u7EBF A \u53C2\u6570";
      this._forms[1].title = "\u8DEF\u7EBF B \u53C2\u6570";
      this._forms[0].defaults = clone2(defaults[0]);
      this._forms[1].defaults = clone2(defaults[1]);
      this._forms[0].value = clone2(initial[0]);
      this._forms[1].value = clone2(initial[1]);
      wrap.addEventListener("od-change", (ev) => {
        const detail = ev.detail;
        const side = Number(ev.target.dataset?.side ?? -1);
        if (side !== 0 && side !== 1) return;
        this.recompute(detail.value, side, detail.validation.valid);
      });
      this.recompute();
    }
    recompute(changed, side, changedValid) {
      const od = engine3();
      const forms = this._forms;
      const values = [forms[0].value, forms[1].value];
      if (changed && side !== void 0) values[side] = changed;
      const valid = [true, true];
      if (side !== void 0 && changedValid !== void 0) valid[side] = changedValid;
      for (const i of [0, 1]) {
        if (!valid[i]) {
          this._results[i].result = null;
          this._results[i].error = "\u5F53\u524D\u53C2\u6570\u5B58\u5728\u9519\u8BEF\uFF0C\u8BF7\u6839\u636E\u4E0A\u65B9\u63D0\u793A\u4FEE\u6B63\uFF1B\u7ED3\u679C\u9762\u677F\u4FDD\u7559\u63D0\u793A\u76F4\u81F3\u53C2\u6570\u6709\u6548\u3002";
          continue;
        }
        try {
          this._results[i].result = od.simulateRoute(values[i]);
        } catch (err) {
          this._results[i].result = null;
          this._results[i].error = err instanceof Error ? err.message : String(err);
        }
      }
      const bothOk = this._results[0].result !== null && this._results[1].result !== null;
      this._comparison.comparison = bothOk ? od.compareRoutes(values[0], values[1]) : null;
    }
    /** 供宿主页面取回当前真实计算结果 */
    getResults() {
      return {
        resultA: this._results?.[0].result ?? null,
        resultB: this._results?.[1].result ?? null,
        comparison: this._comparison?.comparison ?? null
      };
    }
  };

  // src/ui/index.ts
  var OneDecisionUI = {
    version: "0.1.0",
    FALLBACK_DEFAULT_ROUTE,
    present: { pickSavingsWinner, pickSaferRoute, mainRisksOf, opportunityCostOf },
    components: { OdRouteForm, OdRouteResult, OdComparison, OdSimulator }
  };
  if (typeof customElements !== "undefined") {
    if (!customElements.get("od-route-form")) customElements.define("od-route-form", OdRouteForm);
    if (!customElements.get("od-route-result")) customElements.define("od-route-result", OdRouteResult);
    if (!customElements.get("od-comparison")) customElements.define("od-comparison", OdComparison);
    if (!customElements.get("od-simulator")) customElements.define("od-simulator", OdSimulator);
  }
  if (typeof globalThis !== "undefined") {
    globalThis.OneDecisionUI = OneDecisionUI;
  }
  var index_default = OneDecisionUI;
})();
