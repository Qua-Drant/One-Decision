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
    majorExpenses: [],
    lifeEvents: []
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
.events{margin-top:14px}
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
    bindEventEditor(wrap) {
      const editor = wrap.querySelector("od-event-editor");
      editor.events = this._draft.lifeEvents ?? [];
      editor.addEventListener("od-events-change", (ev) => {
        this._draft.lifeEvents = ev.detail.events;
        this.emit();
      });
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

  // src/ui/labels.ts
  var EVENT_TYPE_LABELS = {
    job_start: "\u5165\u804C",
    promotion: "\u5347\u804C",
    job_change: "\u8DF3\u69FD",
    pay_cut: "\u964D\u85AA",
    pay_raise: "\u52A0\u85AA",
    unemployment: "\u5931\u4E1A",
    reemployment: "\u518D\u5C31\u4E1A",
    postgrad_prep: "\u8003\u7814\u5907\u8003",
    postgrad_success: "\u8003\u7814\u6210\u529F",
    postgrad_failure: "\u8003\u7814\u5931\u8D25",
    civil_prep: "\u8003\u516C\u5907\u8003",
    civil_success: "\u8003\u516C\u6210\u529F",
    civil_failure: "\u8003\u516C\u5931\u8D25",
    relocation: "\u642C\u5BB6",
    rent_change: "\u79DF\u91D1\u53D8\u5316",
    major_purchase: "\u5927\u989D\u6D88\u8D39",
    medical_expense: "\u533B\u7597/\u7A81\u53D1\u652F\u51FA",
    city_migration: "\u57CE\u5E02\u8FC1\u79FB"
  };
  var EVENT_TYPE_GROUPS = [
    { label: "\u804C\u4E1A\u53D1\u5C55", types: ["job_start", "promotion", "job_change", "pay_cut", "pay_raise", "unemployment", "reemployment"] },
    { label: "\u5B66\u4E60\u4E0E\u8003\u8BD5", types: ["postgrad_prep", "postgrad_success", "postgrad_failure", "civil_prep", "civil_success", "civil_failure"] },
    { label: "\u751F\u6D3B\u4E0E\u8D22\u52A1", types: ["relocation", "rent_change", "major_purchase", "medical_expense", "city_migration"] }
  ];
  var CAREER_STATUS_LABELS = {
    employed: "\u5728\u804C",
    unemployed: "\u5931\u4E1A",
    job_gap: "\u6C42\u804C\u7A7A\u7A97",
    exam_prep: "\u5907\u8003\u4E2D",
    student: "\u8BFB\u7814\u4E2D"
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
.statusline{margin-top:6px;font-size:13px;color:var(--od-secondary,#5B6871)}
.timeline{margin-top:12px}
.timeline li{margin-top:4px}
.timeline .tag{display:inline-block;border:1px solid var(--od-tick,#B6C0C5);border-radius:4px;padding:0 6px;font-size:11px;color:var(--od-secondary,#5B6871);margin-right:6px}
.timeline .sum{color:var(--od-muted,#7A8489);font-size:12px}
details{margin-top:12px}
summary{cursor:pointer;font-size:13px;color:var(--od-secondary,#5B6871)}
.monthly{margin-top:8px;max-height:320px;overflow:auto}
.monthly table{font-size:12px}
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
      const timeline = r.eventTimeline.length === 0 ? '<li class="muted">\u672C\u8DEF\u7EBF\u672A\u8BBE\u7F6E\u4EBA\u751F\u4E8B\u4EF6\uFF0C\u6309\u57FA\u7840\u53C2\u6570\u6A21\u62DF\u3002</li>' : r.eventTimeline.map((t) => `
        <li><strong>\u7B2C ${t.month} \u6708</strong> <span class="tag">${esc2(EVENT_TYPE_LABELS[t.eventType] ?? t.eventType)}</span>${esc2(t.title)}
          <div class="sum">${esc2(t.summary)}</div></li>`).join("");
      const titleById = new Map(r.events.map((e) => [e.eventId, e.title]));
      const monthlyRows = r.monthlySnapshots.map((m) => `
      <tr>
        <td>${m.month}</td>
        <td>${esc2(CAREER_STATUS_LABELS[m.careerStatus] ?? m.careerStatus)}</td>
        <td class="num">${fmt(m.effectiveIncome)}</td>
        <td class="num">${fmt(m.livingExpense)}</td>
        <td class="num">${m.extraExpense > 0 ? fmt(m.extraExpense) : "\u2014"}</td>
        <td class="num ${m.closingSavings < 0 ? "accent" : ""}">${fmt(m.closingSavings)}</td>
        <td>${m.appliedEventIds.map((id) => esc2(titleById.get(id) ?? id)).join("\uFF1B")}</td>
      </tr>`).join("");
      wrap.innerHTML = `
      <div class="card">
        <h3>${esc2(r.routeName)} \xB7 \u6A21\u62DF\u7ED3\u679C</h3>
        <div class="statusline">\u7B2C 36 \u6708\u672B \xB7 \u804C\u4E1A\u72B6\u6001\uFF1A<strong>${esc2(CAREER_STATUS_LABELS[r.careerStatus] ?? r.careerStatus)}</strong> \xB7 \u6708\u6536\u5165 <span class="num">${fmt(r.monthlyIncome)}</span> \xB7 \u6708\u652F\u51FA <span class="num">${fmt(r.monthlyExpense)}</span> \xB7 \u5B58\u6B3E <span class="num">${fmt(r.savings)}</span></div>
        <div class="snapshots">${snaps}</div>
        <table class="totals">
          <tr><th>\u4E09\u5E74\u6700\u7EC8\u5B58\u6B3E</th><td class="num"><strong>${fmt(r.totals.finalSavings)}</strong></td>
              <th>\u6700\u4F4E\u73B0\u91D1\u4F59\u989D</th><td class="num ${r.totals.minBalance.amount < 0 ? "accent" : ""}">${fmt(r.totals.minBalance.amount)}\uFF08\u7B2C ${r.totals.minBalance.atMonth} \u6708\uFF09</td></tr>
          <tr><th>\u7D2F\u8BA1\u6536\u5165</th><td class="num">${fmt(r.totals.totalIncome)}</td>
              <th>\u7D2F\u8BA1\u652F\u51FA</th><td class="num">${fmt(r.totals.totalExpense)}</td></tr>
          <tr><th>\u8D22\u52A1\u5B89\u5168\u7F13\u51B2</th><td class="num">${r.safetyBufferMonths === null ? "\u2014\uFF08\u6708\u652F\u51FA\u4E3A 0\uFF09" : r.safetyBufferMonths + " \u4E2A\u6708"}</td>
              <th>\u53E3\u5F84</th><td class="muted">\u4EBA\u6C11\u5E01 \xB7 \u7A0E\u540E \xB7 36 \u4E2A\u6708</td></tr>
        </table>
        <div class="timeline"><h4>\u4E8B\u4EF6\u65F6\u95F4\u7EBF</h4><ul class="plain">${timeline}</ul></div>
        <details>
          <summary>36 \u4E2A\u6708\u9010\u6708\u660E\u7EC6\uFF08\u6536\u5165 / \u652F\u51FA / \u5B58\u6B3E / \u751F\u6548\u4E8B\u4EF6\uFF09</summary>
          <div class="monthly">
            <table>
              <tr><th>\u6708</th><th>\u72B6\u6001</th><th>\u6536\u5165</th><th>\u751F\u6D3B\u652F\u51FA</th><th>\u989D\u5916\u652F\u51FA</th><th>\u6708\u672B\u5B58\u6B3E</th><th>\u5F53\u6708\u4E8B\u4EF6</th></tr>
              ${monthlyRows}
            </table>
          </div>
        </details>
        <div class="risks"><h4>\u98CE\u9669\u4E8B\u4EF6\u8BB0\u5F55</h4><ul class="plain">${risks}</ul></div>
      </div>`;
    }
  };

  // src/types.ts
  var SIMULATION_MONTHS = 36;
  var LIFE_EVENT_TYPES = [
    "job_start",
    "promotion",
    "job_change",
    "pay_cut",
    "pay_raise",
    "unemployment",
    "reemployment",
    "postgrad_prep",
    "postgrad_success",
    "postgrad_failure",
    "civil_prep",
    "civil_success",
    "civil_failure",
    "relocation",
    "rent_change",
    "major_purchase",
    "medical_expense",
    "city_migration"
  ];

  // src/events.ts
  function isLifeEventType(x) {
    return typeof x === "string" && LIFE_EVENT_TYPES.includes(x);
  }
  var EXPECTED_IMPACT_KIND = {
    job_start: "income_change",
    promotion: "income_change",
    pay_raise: "income_change",
    pay_cut: "income_change",
    civil_success: "income_change",
    postgrad_success: "income_change",
    job_change: "job_change",
    unemployment: "income_pause",
    reemployment: "income_resume",
    postgrad_prep: "exam_prep",
    civil_prep: "exam_prep",
    postgrad_failure: "exam_failure",
    civil_failure: "exam_failure",
    relocation: "one_time_expense",
    major_purchase: "one_time_expense",
    medical_expense: "one_time_expense",
    rent_change: "expense_change",
    city_migration: "expense_change"
  };

  // src/validate.ts
  var LIMITS = {
    maxAmount: 1e9,
    maxMonthly: 1e7,
    minGrowthRate: -0.9,
    maxGrowthRate: 1
  };
  function isFiniteNumber(x) {
    return typeof x === "number" && Number.isFinite(x);
  }
  function isIntegerInMonthRange(x) {
    return isFiniteNumber(x) && Number.isInteger(x) && x >= 1 && x <= SIMULATION_MONTHS;
  }
  function validateRouteInput(input) {
    const errors = [];
    const warnings = [];
    const obj = input ?? {};
    for (const key of ["routeId", "routeName", "city", "occupation"]) {
      const v = obj[key];
      if (typeof v !== "string" || v.trim() === "") {
        errors.push(`\u5B57\u6BB5 ${key} \u5FC5\u987B\u662F\u975E\u7A7A\u5B57\u7B26\u4E32\u3002`);
      }
    }
    const amountChecks = [
      ["initialSavings", 0, LIMITS.maxAmount],
      ["monthlyIncome", 0, LIMITS.maxMonthly],
      ["monthlyExpense", 0, LIMITS.maxMonthly]
    ];
    for (const [key, min, max] of amountChecks) {
      const v = obj[key];
      if (!isFiniteNumber(v)) {
        errors.push(`\u5B57\u6BB5 ${key} \u5FC5\u987B\u662F\u6709\u9650\u6570\u5B57\uFF08\u4E0D\u5141\u8BB8 NaN/Infinity\uFF09\u3002`);
      } else if (v < min) {
        errors.push(`\u5B57\u6BB5 ${key} \u4E0D\u80FD\u4E3A\u8D1F\u6570\uFF08\u5F53\u524D ${v}\uFF09\u3002`);
      } else if (v > max) {
        errors.push(`\u5B57\u6BB5 ${key} \u8D85\u51FA\u5408\u7406\u4E0A\u9650 ${max}\uFF08\u5F53\u524D ${v}\uFF09\u3002`);
      }
    }
    const rate = obj.incomeGrowthRate;
    if (!isFiniteNumber(rate)) {
      errors.push("\u5B57\u6BB5 incomeGrowthRate \u5FC5\u987B\u662F\u6709\u9650\u6570\u5B57\uFF0C\u5982 0.05 \u8868\u793A\u5E74\u6DA8 5%\u3002");
    } else if (rate < LIMITS.minGrowthRate || rate > LIMITS.maxGrowthRate) {
      errors.push(
        `incomeGrowthRate \u5FC5\u987B\u5728 ${LIMITS.minGrowthRate} \u5230 ${LIMITS.maxGrowthRate} \u4E4B\u95F4\uFF08\u5F53\u524D ${rate}\uFF09\u3002`
      );
    }
    const ue = obj.unemploymentEvents;
    if (!Array.isArray(ue)) {
      errors.push("\u5B57\u6BB5 unemploymentEvents \u5FC5\u987B\u662F\u6570\u7EC4\uFF08\u53EF\u4E3A\u7A7A\uFF09\u3002");
    } else {
      ue.forEach((e, i) => {
        if (!isIntegerInMonthRange(e?.startMonth)) {
          errors.push(`\u5931\u4E1A\u4E8B\u4EF6[${i}]\uFF1AstartMonth \u5FC5\u987B\u662F 1-${SIMULATION_MONTHS} \u7684\u6574\u6570\u3002`);
        }
        if (!isFiniteNumber(e?.durationMonths) || !Number.isInteger(e.durationMonths) || e.durationMonths < 1) {
          errors.push(`\u5931\u4E1A\u4E8B\u4EF6[${i}]\uFF1AdurationMonths \u5FC5\u987B\u662F >=1 \u7684\u6574\u6570\u3002`);
        } else if (e.startMonth != null && e.startMonth + e.durationMonths - 1 > SIMULATION_MONTHS) {
          warnings.push(
            `\u5931\u4E1A\u4E8B\u4EF6[${i}]\uFF1A\u7ED3\u675F\u65F6\u95F4\u8D85\u51FA\u7B2C ${SIMULATION_MONTHS} \u6708\uFF0C\u6A21\u62DF\u4E2D\u6309\u7B2C ${SIMULATION_MONTHS} \u6708\u622A\u65AD\u3002`
          );
        }
      });
      const starts = ue.map((e) => e?.startMonth);
      for (let i = 0; i < starts.length; i++) {
        for (let j = i + 1; j < starts.length; j++) {
          if (isFiniteNumber(starts[i]) && isFiniteNumber(starts[j]) && starts[i] === starts[j]) {
            warnings.push(`\u5931\u4E1A\u4E8B\u4EF6[${i}] \u4E0E [${j}] \u8D77\u59CB\u6708\u76F8\u540C\uFF0C\u6A21\u62DF\u4E2D\u4F1A\u5408\u5E76\u5904\u7406\u3002`);
          }
        }
      }
    }
    const me = obj.majorExpenses;
    if (!Array.isArray(me)) {
      errors.push("\u5B57\u6BB5 majorExpenses \u5FC5\u987B\u662F\u6570\u7EC4\uFF08\u53EF\u4E3A\u7A7A\uFF09\u3002");
    } else {
      me.forEach((e, i) => {
        if (!isIntegerInMonthRange(e?.month)) {
          errors.push(`\u5927\u989D\u652F\u51FA[${i}]\uFF1Amonth \u5FC5\u987B\u662F 1-${SIMULATION_MONTHS} \u7684\u6574\u6570\u3002`);
        }
        if (!isFiniteNumber(e?.amount) || e.amount <= 0) {
          errors.push(`\u5927\u989D\u652F\u51FA[${i}]\uFF1Aamount \u5FC5\u987B\u662F >0 \u7684\u6709\u9650\u6570\u5B57\u3002`);
        } else if (e.amount > LIMITS.maxAmount) {
          errors.push(`\u5927\u989D\u652F\u51FA[${i}]\uFF1Aamount \u8D85\u51FA\u5408\u7406\u4E0A\u9650 ${LIMITS.maxAmount}\u3002`);
        }
      });
    }
    if (obj.lifeEvents !== void 0) {
      validateLifeEvents(obj.lifeEvents, errors, warnings);
    }
    if (isFiniteNumber(obj.monthlyExpense) && obj.monthlyExpense === 0) {
      warnings.push("\u6708\u751F\u6D3B\u652F\u51FA\u4E3A 0\uFF0C\u5B89\u5168\u7F13\u51B2\u6708\u6570\u5C06\u8F93\u51FA null\uFF08\u9664\u6570\u4E3A 0\uFF09\u3002");
    }
    return { valid: errors.length === 0, errors, warnings };
  }
  function validateLifeEvents(raw, errors, warnings) {
    if (!Array.isArray(raw)) {
      errors.push("\u5B57\u6BB5 lifeEvents \u5FC5\u987B\u662F\u6570\u7EC4\uFF08\u53EF\u4E3A\u7A7A\uFF09\u3002");
      return;
    }
    const seenIds = /* @__PURE__ */ new Set();
    raw.forEach((e, i) => {
      const prefix = `\u4EBA\u751F\u4E8B\u4EF6[${i}]`;
      if (typeof e?.eventId !== "string" || e.eventId.trim() === "") {
        errors.push(`${prefix}\uFF1AeventId \u5FC5\u987B\u662F\u975E\u7A7A\u5B57\u7B26\u4E32\u3002`);
      } else if (seenIds.has(e.eventId)) {
        errors.push(`${prefix}\uFF1AeventId\u300C${e.eventId}\u300D\u91CD\u590D\u3002`);
      } else {
        seenIds.add(e.eventId);
      }
      if (!isIntegerInMonthRange(e?.month)) {
        errors.push(`${prefix}\uFF1Amonth \u5FC5\u987B\u662F 1-${SIMULATION_MONTHS} \u7684\u6574\u6570\u3002`);
      }
      if (typeof e?.title !== "string" || e.title.trim() === "") {
        errors.push(`${prefix}\uFF1Atitle \u5FC5\u987B\u662F\u975E\u7A7A\u5B57\u7B26\u4E32\u3002`);
      }
      if (e?.description !== void 0 && typeof e.description !== "string") {
        errors.push(`${prefix}\uFF1Adescription \u5FC5\u987B\u662F\u5B57\u7B26\u4E32\uFF08\u53EF\u7701\u7565\uFF09\u3002`);
      }
      if (!isLifeEventType(e?.eventType)) {
        errors.push(`${prefix}\uFF1AeventType \u975E\u6CD5\uFF0C\u5FC5\u987B\u662F ${LIFE_EVENT_TYPES.join(" / ")} \u4E4B\u4E00\u3002`);
        return;
      }
      const impact = e.financialImpact;
      const expectedKind = EXPECTED_IMPACT_KIND[e.eventType];
      if (!impact || typeof impact !== "object" || impact.kind !== expectedKind) {
        errors.push(`${prefix}\uFF1AfinancialImpact.kind \u5FC5\u987B\u662F ${expectedKind}\uFF08\u4E0E eventType ${e.eventType} \u5BF9\u5E94\uFF09\u3002`);
        return;
      }
      const checkAmount = (key, min, max, exclusiveMin) => {
        const v = impact[key];
        if (!isFiniteNumber(v)) {
          errors.push(`${prefix}\uFF1AfinancialImpact.${key} \u5FC5\u987B\u662F\u6709\u9650\u6570\u5B57\uFF08\u4E0D\u5141\u8BB8 NaN/Infinity\uFF09\u3002`);
          return false;
        }
        if (exclusiveMin ? v <= min : v < min) {
          errors.push(`${prefix}\uFF1AfinancialImpact.${key} \u5FC5\u987B${exclusiveMin ? "\u5927\u4E8E" : "\u4E0D\u5C0F\u4E8E"} ${min}\uFF08\u5F53\u524D ${v}\uFF09\u3002`);
          return false;
        }
        if (v > max) {
          errors.push(`${prefix}\uFF1AfinancialImpact.${key} \u8D85\u51FA\u5408\u7406\u4E0A\u9650 ${max}\uFF08\u5F53\u524D ${v}\uFF09\u3002`);
          return false;
        }
        return true;
      };
      const checkOptionalCost = () => {
        if (impact.oneTimeCost !== void 0) checkAmount("oneTimeCost", 0, LIMITS.maxAmount, true);
      };
      switch (impact.kind) {
        case "income_change":
          checkAmount("newMonthlyIncome", 0, LIMITS.maxMonthly, false);
          if (e.eventType === "postgrad_success") checkOptionalCost();
          break;
        case "job_change": {
          checkAmount("newMonthlyIncome", 0, LIMITS.maxMonthly, false);
          const gap = impact.gapMonths;
          if (!isFiniteNumber(gap) || !Number.isInteger(gap) || gap < 0 || gap > SIMULATION_MONTHS) {
            errors.push(`${prefix}\uFF1AgapMonths \u5FC5\u987B\u662F 0-${SIMULATION_MONTHS} \u7684\u6574\u6570\u3002`);
          }
          break;
        }
        case "income_pause": {
          const dur = impact.durationMonths;
          if (dur !== null) {
            if (!isFiniteNumber(dur) || !Number.isInteger(dur) || dur < 1) {
              errors.push(`${prefix}\uFF1AdurationMonths \u5FC5\u987B\u662F >=1 \u7684\u6574\u6570\uFF0C\u6216 null\uFF08\u6301\u7EED\u5230\u518D\u5C31\u4E1A\uFF09\u3002`);
            } else if (isIntegerInMonthRange(e.month) && e.month + dur - 1 > SIMULATION_MONTHS) {
              warnings.push(`${prefix}\uFF1A\u5931\u4E1A\u7ED3\u675F\u65F6\u95F4\u8D85\u51FA\u7B2C ${SIMULATION_MONTHS} \u6708\uFF0C\u6A21\u62DF\u4E2D\u6309\u7B2C ${SIMULATION_MONTHS} \u6708\u622A\u65AD\u3002`);
            }
          }
          break;
        }
        case "income_resume":
          if (impact.monthlyIncome !== null) checkAmount("monthlyIncome", 0, LIMITS.maxMonthly, false);
          break;
        case "exam_prep":
          checkAmount("monthlyIncome", 0, LIMITS.maxMonthly, false);
          checkAmount("prepCostPerMonth", 0, LIMITS.maxMonthly, false);
          break;
        case "exam_failure":
          if (impact.plan !== "continue_prep" && impact.plan !== "work") {
            errors.push(`${prefix}\uFF1Aplan \u5FC5\u987B\u662F continue_prep \u6216 work\u3002`);
          } else if (impact.plan === "work") {
            if (impact.newMonthlyIncome === void 0) {
              errors.push(`${prefix}\uFF1Aplan \u4E3A work \u65F6\u5FC5\u987B\u63D0\u4F9B newMonthlyIncome\u3002`);
            } else {
              checkAmount("newMonthlyIncome", 0, LIMITS.maxMonthly, false);
            }
          } else if (impact.newMonthlyIncome !== void 0) {
            warnings.push(`${prefix}\uFF1Aplan \u4E3A continue_prep \u65F6 newMonthlyIncome \u4F1A\u88AB\u5FFD\u7565\u3002`);
          }
          break;
        case "one_time_expense":
          checkAmount("amount", 0, LIMITS.maxAmount, true);
          break;
        case "expense_change":
          checkAmount("newMonthlyExpense", 0, LIMITS.maxMonthly, false);
          if (e.eventType === "city_migration") checkOptionalCost();
          break;
      }
    });
  }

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
    const negative = result.riskEvents.filter((e) => e.type === "negative_balance");
    const majorTotal = result.months.reduce((s, r) => s + r.extraExpense, 0);
    return {
      unemploymentMonths: result.months.filter((r) => r.unemployed).length,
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

  // src/ui/event-editor.ts
  function clone3(x) {
    return JSON.parse(JSON.stringify(x));
  }
  function esc4(s) {
    return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }
  var idCounter = 0;
  function nextEventId() {
    idCounter += 1;
    return `evt-${Date.now().toString(36)}-${idCounter}`;
  }
  function defaultImpact(type) {
    switch (type) {
      case "job_start":
      case "promotion":
      case "pay_raise":
      case "pay_cut":
      case "civil_success":
        return { kind: "income_change", newMonthlyIncome: 1e4 };
      case "postgrad_success":
        return { kind: "income_change", newMonthlyIncome: 1500 };
      case "job_change":
        return { kind: "job_change", newMonthlyIncome: 12e3, gapMonths: 1 };
      case "unemployment":
        return { kind: "income_pause", durationMonths: 3 };
      case "reemployment":
        return { kind: "income_resume", monthlyIncome: null };
      case "postgrad_prep":
      case "civil_prep":
        return { kind: "exam_prep", monthlyIncome: 0, prepCostPerMonth: 1e3 };
      case "postgrad_failure":
      case "civil_failure":
        return { kind: "exam_failure", plan: "work", newMonthlyIncome: 8e3 };
      case "relocation":
      case "major_purchase":
      case "medical_expense":
        return { kind: "one_time_expense", amount: 1e4 };
      case "rent_change":
        return { kind: "expense_change", newMonthlyExpense: 6e3 };
      case "city_migration":
        return { kind: "expense_change", newMonthlyExpense: 6e3, oneTimeCost: 5e3 };
    }
  }
  function makeEvent(type) {
    return {
      eventId: nextEventId(),
      eventType: type,
      month: 1,
      title: EVENT_TYPE_LABELS[type],
      financialImpact: defaultImpact(type)
    };
  }
  var EDITOR_CSS = `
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
  var OdEventEditor = class extends HtmlElementBase {
    constructor() {
      super(...arguments);
      this._events = [];
    }
    set events(list) {
      this._events = clone3(list);
      if (this.shadowRoot) this.render();
    }
    get events() {
      return clone3(this._events);
    }
    connectedCallback() {
      if (this.shadowRoot) return;
      const root = this.attachShadow({ mode: "open" });
      const style = document.createElement("style");
      style.textContent = BASE_CSS + EDITOR_CSS;
      root.appendChild(style);
      const wrap = document.createElement("div");
      root.appendChild(wrap);
      this.render();
    }
    typeSelect(i, selected) {
      const groups = EVENT_TYPE_GROUPS.map((g) => `<optgroup label="${esc4(g.label)}">${g.types.map((t) => `<option value="${t}"${t === selected ? " selected" : ""}>${esc4(EVENT_TYPE_LABELS[t])}</option>`).join("")}</optgroup>`).join("");
      return `<select data-ev="${i}" data-f="eventType" title="\u4E8B\u4EF6\u7C7B\u578B">${groups}</select>`;
    }
    numField(i, key, label, val, unit) {
      const shown = val === null || val === void 0 ? "" : Number.isFinite(val) ? String(Math.round(val * 100) / 100) : "";
      return `<div class="field"><label>${label} <span class="unit">${esc4(unit)}</span></label><input type="number" step="any" data-ev="${i}" data-f="${key}" value="${esc4(shown)}"></div>`;
    }
    impactFields(i, e) {
      const fi = e.financialImpact;
      switch (fi.kind) {
        case "income_change":
          return this.numField(i, "impact.newMonthlyIncome", "\u65B0\u6708\u6536\u5165", fi.newMonthlyIncome, "\u5143/\u6708\uFF0C\u5F53\u6708\u8D77\u751F\u6548") + (e.eventType === "postgrad_success" ? this.numField(i, "impact.oneTimeCost", "\u4E00\u6B21\u6027\u5B66\u8D39\u7B49", "oneTimeCost" in fi ? fi.oneTimeCost : void 0, "\u5143\uFF0C\u53EF\u7A7A") : "");
        case "job_change":
          return this.numField(i, "impact.newMonthlyIncome", "\u65B0\u5DE5\u4F5C\u6708\u6536\u5165", fi.newMonthlyIncome, "\u5143/\u6708") + this.numField(i, "impact.gapMonths", "\u6C42\u804C\u7A7A\u7A97", fi.gapMonths, "\u6708\uFF0C0=\u65E0\u7F1D\u8854\u63A5");
        case "income_pause":
          return this.numField(i, "impact.durationMonths", "\u5931\u4E1A\u65F6\u957F", fi.durationMonths, "\u6708\uFF0C\u7A7A=\u76F4\u5230\u518D\u5C31\u4E1A");
        case "income_resume":
          return this.numField(i, "impact.monthlyIncome", "\u518D\u5C31\u4E1A\u6708\u6536\u5165", fi.monthlyIncome, "\u5143/\u6708\uFF0C\u7A7A=\u6062\u590D\u539F\u5DE5\u8D44");
        case "exam_prep":
          return this.numField(i, "impact.monthlyIncome", "\u5907\u8003\u671F\u6708\u6536\u5165", fi.monthlyIncome, "\u5143/\u6708\uFF0C\u7531\u4F60\u8BBE\u5B9A\uFF0C\u53EF\u4E3A 0") + this.numField(i, "impact.prepCostPerMonth", "\u5907\u8003\u6210\u672C", fi.prepCostPerMonth, "\u5143/\u6708\uFF0C\u8BA1\u5165\u751F\u6D3B\u652F\u51FA");
        case "exam_failure": {
          const plan = `<div class="field"><label>\u5931\u8D25\u540E\u65B9\u6848</label><select data-ev="${i}" data-f="impact.plan">
          <option value="work"${fi.plan === "work" ? " selected" : ""}>\u6309\u8BBE\u5B9A\u6536\u5165\u5C31\u4E1A</option>
          <option value="continue_prep"${fi.plan === "continue_prep" ? " selected" : ""}>\u7EE7\u7EED\u5907\u8003</option>
        </select></div>`;
          return plan + (fi.plan === "work" ? this.numField(i, "impact.newMonthlyIncome", "\u5C31\u4E1A\u6708\u6536\u5165", fi.newMonthlyIncome, "\u5143/\u6708") : "");
        }
        case "one_time_expense":
          return this.numField(i, "impact.amount", "\u4E00\u6B21\u6027\u91D1\u989D", fi.amount, "\u5143\uFF0C\u4EC5\u5F53\u6708\u6263\u4E00\u6B21");
        case "expense_change":
          return this.numField(i, "impact.newMonthlyExpense", "\u65B0\u6708\u751F\u6D3B\u652F\u51FA", fi.newMonthlyExpense, "\u5143/\u6708\uFF0C\u5F53\u6708\u8D77\u751F\u6548") + (e.eventType === "city_migration" ? this.numField(i, "impact.oneTimeCost", "\u4E00\u6B21\u6027\u642C\u8FC1\u8D39", "oneTimeCost" in fi ? fi.oneTimeCost : void 0, "\u5143\uFF0C\u53EF\u7A7A") : "");
      }
    }
    render() {
      const wrap = this.shadowRoot.querySelector("div");
      const list = this._events.length === 0 ? '<div class="empty">\u6682\u65E0\u4EBA\u751F\u4E8B\u4EF6\uFF08\u6DFB\u52A0\u540E\u53EF\u6A21\u62DF\u804C\u4E1A\u3001\u8003\u8BD5\u4E0E\u751F\u6D3B\u8F6C\u6298\u70B9\uFF09</div>' : this._events.map((e, i) => `
        <div class="ev">
          <div class="ev-head">
            ${this.typeSelect(i, e.eventType)}
            <span class="month">\u7B2C<input type="number" step="1" min="1" max="36" data-ev="${i}" data-f="month" value="${Number.isFinite(e.month) ? e.month : ""}">\u6708</span>
            <button type="button" data-del="${i}" title="\u5220\u9664\u4E8B\u4EF6">\u2715</button>
          </div>
          <div class="grid">
            <div class="field"><label>\u4E8B\u4EF6\u540D\u79F0</label><input type="text" data-ev="${i}" data-f="title" value="${esc4(e.title)}"></div>
            <div class="field"><label>\u63CF\u8FF0 <span class="unit">\u53EF\u9009</span></label><input type="text" data-ev="${i}" data-f="description" value="${esc4(e.description ?? "")}"></div>
            ${this.impactFields(i, e)}
          </div>
        </div>`).join("");
      wrap.innerHTML = `
      <div class="head">
        <h4>\u4EBA\u751F\u4E8B\u4EF6</h4>
        <button type="button" data-act="add">\uFF0B \u6DFB\u52A0\u4E8B\u4EF6</button>
      </div>
      ${list}`;
      this.bind(wrap);
    }
    bind(wrap) {
      wrap.querySelector('[data-act="add"]').addEventListener("click", () => {
        this._events.push(makeEvent("major_purchase"));
        this.render();
        this.emit();
      });
      wrap.querySelectorAll("[data-del]").forEach((btn) => {
        btn.addEventListener("click", () => {
          this._events.splice(Number(btn.dataset.del), 1);
          this.render();
          this.emit();
        });
      });
      wrap.querySelectorAll("[data-ev]").forEach((inp) => {
        inp.addEventListener("input", () => {
          const i = Number(inp.dataset.ev);
          const f = inp.dataset.f;
          const e = this._events[i];
          if (!e) return;
          let needsRender = false;
          if (f === "eventType") {
            const type = inp.value;
            if (!LIFE_EVENT_TYPES.includes(type)) return;
            this._events[i] = {
              eventId: e.eventId,
              eventType: type,
              month: e.month,
              title: e.title,
              description: e.description,
              financialImpact: defaultImpact(type)
            };
            needsRender = true;
          } else if (f === "month") {
            e.month = inp.value === "" ? NaN : Number(inp.value);
          } else if (f === "title") {
            e.title = inp.value;
          } else if (f === "description") {
            if (inp.value === "") delete e.description;
            else e.description = inp.value;
          } else if (f.startsWith("impact.")) {
            const key = f.slice("impact.".length);
            const fi = e.financialImpact;
            if (key === "plan") {
              fi.plan = inp.value;
              needsRender = true;
            } else if (key === "durationMonths" || key === "monthlyIncome" && fi.kind === "income_resume") {
              fi[key] = inp.value === "" ? null : Number(inp.value);
            } else if (key === "oneTimeCost") {
              if (inp.value === "") delete fi.oneTimeCost;
              else fi.oneTimeCost = Number(inp.value);
            } else {
              fi[key] = inp.value === "" ? NaN : Number(inp.value);
            }
          }
          if (needsRender) this.render();
          this.emit();
        });
      });
    }
    emit() {
      this.dispatchEvent(new CustomEvent("od-events-change", {
        detail: { events: clone3(this._events) },
        bubbles: true,
        composed: true
      }));
    }
  };

  // src/ai/validate.ts
  var SOURCES = ["stated", "inferred", "unknown"];
  var RISK_VALUES = ["conservative", "balanced", "aggressive"];
  function isObj(x) {
    return typeof x === "object" && x !== null && !Array.isArray(x);
  }
  function isFiniteNumber2(x) {
    return typeof x === "number" && Number.isFinite(x);
  }
  function isStringArray(x) {
    return Array.isArray(x) && x.every((s) => typeof s === "string");
  }
  function checkField(raw, path, kind, errors, checkValue) {
    if (!isObj(raw)) {
      errors.push(`${path} \u5FC5\u987B\u662F\u542B value/source \u7684\u5BF9\u8C61\u3002`);
      return null;
    }
    const source = raw.source;
    if (typeof source !== "string" || !SOURCES.includes(source)) {
      errors.push(`${path}.source \u5FC5\u987B\u662F stated / inferred / unknown\u3002`);
      return null;
    }
    if (raw.basis !== void 0 && typeof raw.basis !== "string") {
      errors.push(`${path}.basis \u5FC5\u987B\u662F\u5B57\u7B26\u4E32\uFF08\u53EF\u7701\u7565\uFF09\u3002`);
      return null;
    }
    const value = raw.value;
    if (source === "unknown") {
      if (value !== null) errors.push(`${path}\uFF1Asource \u4E3A unknown \u65F6 value \u5FC5\u987B\u4E3A null\uFF08\u4E0D\u5141\u8BB8\u628A\u63A8\u6D4B\u5F53\u4E8B\u5B9E\uFF09\u3002`);
    } else {
      const typeOk = kind === "number" ? isFiniteNumber2(value) : kind === "string" ? typeof value === "string" && value.trim() !== "" : RISK_VALUES.includes(value);
      if (!typeOk || checkValue && !checkValue(value)) {
        errors.push(`${path}\uFF1Asource \u4E3A ${source} \u65F6 value \u5FC5\u987B\u662F\u6709\u6548\u7684${kind === "number" ? "\u6709\u9650\u6570\u5B57" : kind === "string" ? "\u975E\u7A7A\u5B57\u7B26\u4E32" : "\u98CE\u9669\u504F\u597D\u679A\u4E3E"}\u3002`);
        return null;
      }
    }
    return { value, source, basis: raw.basis };
  }
  function checkProfile(raw, errors) {
    if (!isObj(raw)) {
      errors.push("userProfile \u5FC5\u987B\u662F\u5BF9\u8C61\u3002");
      return null;
    }
    const p = {};
    p.age = checkField(raw.age, "userProfile.age", "number", errors, (v) => v > 0 && v < 120) ?? void 0;
    p.educationStage = checkField(raw.educationStage, "userProfile.educationStage", "string", errors) ?? void 0;
    p.currentCity = checkField(raw.currentCity, "userProfile.currentCity", "string", errors) ?? void 0;
    p.currentOccupation = checkField(raw.currentOccupation, "userProfile.currentOccupation", "string", errors) ?? void 0;
    p.savings = checkField(raw.savings, "userProfile.savings", "number", errors, (v) => v >= 0) ?? void 0;
    p.monthlyIncome = checkField(raw.monthlyIncome, "userProfile.monthlyIncome", "number", errors, (v) => v >= 0) ?? void 0;
    p.monthlyExpense = checkField(raw.monthlyExpense, "userProfile.monthlyExpense", "number", errors, (v) => v >= 0) ?? void 0;
    p.riskPreference = checkField(raw.riskPreference, "userProfile.riskPreference", "risk", errors) ?? void 0;
    p.horizonMonths = checkField(raw.horizonMonths, "userProfile.horizonMonths", "number", errors, (v) => v >= 1) ?? void 0;
    const offers = raw.jobOffers;
    if (!isObj(offers) || !isStringArray(offers.value) || typeof offers.source !== "string" || !SOURCES.includes(offers.source)) {
      errors.push("userProfile.jobOffers \u5FC5\u987B\u662F { value: \u5B57\u7B26\u4E32\u6570\u7EC4, source } \u7ED3\u6784\u3002");
    } else if (offers.source === "unknown" && offers.value.length > 0) {
      errors.push("userProfile.jobOffers\uFF1Asource \u4E3A unknown \u65F6 value \u5FC5\u987B\u4E3A\u7A7A\u6570\u7EC4\u3002");
    } else {
      p.jobOffers = { value: offers.value, source: offers.source, basis: typeof offers.basis === "string" ? offers.basis : void 0 };
    }
    const keys = ["age", "educationStage", "currentCity", "currentOccupation", "jobOffers", "savings", "monthlyIncome", "monthlyExpense", "riskPreference", "horizonMonths"];
    if (keys.some((k) => p[k] === void 0)) return null;
    return p;
  }
  function mapAIRouteToRouteInput(route) {
    return {
      routeId: route.routeId,
      routeName: route.routeName,
      city: route.city,
      occupation: route.occupation,
      initialSavings: route.initialSavings,
      monthlyIncome: route.monthlyIncome,
      monthlyExpense: route.monthlyExpense,
      incomeGrowthRate: route.incomeGrowthRate,
      unemploymentEvents: [],
      majorExpenses: [],
      lifeEvents: route.events
    };
  }
  function checkRoute(raw, path, errors, warnings) {
    if (!isObj(raw)) {
      errors.push(`${path} \u5FC5\u987B\u662F\u8DEF\u7EBF\u5BF9\u8C61\u6216 null\u3002`);
      return null;
    }
    const events = raw.events ?? [];
    if (!Array.isArray(events)) {
      errors.push(`${path}.events \u5FC5\u987B\u662F\u6570\u7EC4\uFF08\u53EF\u4E3A\u7A7A\uFF09\u3002`);
      return null;
    }
    const assumptions = raw.assumptions ?? [];
    if (!isStringArray(assumptions)) {
      errors.push(`${path}.assumptions \u5FC5\u987B\u662F\u5B57\u7B26\u4E32\u6570\u7EC4\u3002`);
      return null;
    }
    const candidate = {
      routeId: raw.routeId,
      routeName: raw.routeName,
      city: raw.city,
      occupation: raw.occupation,
      initialSavings: raw.initialSavings,
      monthlyIncome: raw.monthlyIncome,
      monthlyExpense: raw.monthlyExpense,
      incomeGrowthRate: raw.incomeGrowthRate,
      unemploymentEvents: [],
      majorExpenses: [],
      lifeEvents: events
    };
    const v = validateRouteInput(candidate);
    if (!v.valid) {
      for (const e of v.errors) errors.push(`${path}\uFF1A${e}`);
      return null;
    }
    warnings.push(...v.warnings.map((w) => `${path}\uFF1A${w}`));
    return {
      routeId: raw.routeId,
      routeName: raw.routeName,
      city: raw.city,
      occupation: raw.occupation,
      initialSavings: raw.initialSavings,
      monthlyIncome: raw.monthlyIncome,
      monthlyExpense: raw.monthlyExpense,
      incomeGrowthRate: raw.incomeGrowthRate,
      events,
      assumptions
    };
  }
  function validateAIResponse(raw) {
    const errors = [];
    const warnings = [];
    const fail = () => ({ valid: false, errors, warnings, response: null, routes: null });
    let obj = raw;
    if (typeof obj === "string") {
      try {
        obj = JSON.parse(obj);
      } catch {
        errors.push("AI \u8F93\u51FA\u4E0D\u662F\u5408\u6CD5 JSON\u3002");
        return fail();
      }
    }
    if (!isObj(obj)) {
      errors.push("AI \u8F93\u51FA\u5FC5\u987B\u662F JSON \u5BF9\u8C61\u3002");
      return fail();
    }
    const profile = checkProfile(obj.userProfile, errors);
    const ctx = obj.decisionContext;
    let decisionContext = null;
    if (!isObj(ctx) || typeof ctx.dilemma !== "string" || ctx.dilemma.trim() === "" || !isStringArray(ctx.options)) {
      errors.push("decisionContext \u5FC5\u987B\u542B\u975E\u7A7A dilemma \u5B57\u7B26\u4E32\u4E0E options \u5B57\u7B26\u4E32\u6570\u7EC4\u3002");
    } else {
      decisionContext = { dilemma: ctx.dilemma, options: ctx.options };
    }
    const routeA = obj.routeA === null ? null : checkRoute(obj.routeA, "routeA", errors, warnings);
    const routeB = obj.routeB === null ? null : checkRoute(obj.routeB, "routeB", errors, warnings);
    const missingInformation = obj.missingInformation ?? [];
    if (!isStringArray(missingInformation)) errors.push("missingInformation \u5FC5\u987B\u662F\u5B57\u7B26\u4E32\u6570\u7EC4\u3002");
    const assumptions = obj.assumptions ?? [];
    if (!isStringArray(assumptions)) errors.push("assumptions \u5FC5\u987B\u662F\u5B57\u7B26\u4E32\u6570\u7EC4\u3002");
    const questions = [];
    const rawQuestions = obj.clarificationQuestions ?? [];
    if (!Array.isArray(rawQuestions)) {
      errors.push("clarificationQuestions \u5FC5\u987B\u662F\u6570\u7EC4\u3002");
    } else {
      rawQuestions.forEach((q, i) => {
        if (!isObj(q) || typeof q.id !== "string" || typeof q.question !== "string" || q.question.trim() === "") {
          errors.push(`clarificationQuestions[${i}] \u5FC5\u987B\u542B id \u4E0E\u975E\u7A7A question \u5B57\u7B26\u4E32\u3002`);
          return;
        }
        if (q.suggestedAnswers !== void 0 && !isStringArray(q.suggestedAnswers)) {
          errors.push(`clarificationQuestions[${i}].suggestedAnswers \u5FC5\u987B\u662F\u5B57\u7B26\u4E32\u6570\u7EC4\u3002`);
          return;
        }
        questions.push({
          id: q.id,
          question: q.question,
          why: typeof q.why === "string" ? q.why : void 0,
          suggestedAnswers: q.suggestedAnswers
        });
      });
      if (questions.length > 3) warnings.push(`\u8865\u5145\u95EE\u9898\u5171 ${questions.length} \u4E2A\uFF0C\u754C\u9762\u53EA\u5C55\u793A\u5F71\u54CD\u6700\u5927\u7684\u524D 3 \u4E2A\u3002`);
    }
    if (errors.length > 0 || !profile || !decisionContext) return fail();
    const response = {
      userProfile: profile,
      decisionContext,
      routeA,
      routeB,
      missingInformation,
      assumptions,
      clarificationQuestions: questions
    };
    let routes = null;
    if (routeA && routeB) {
      routes = [mapAIRouteToRouteInput(routeA), mapAIRouteToRouteInput(routeB)];
    } else if (routeA || routeB) {
      warnings.push("AI \u53EA\u751F\u6210\u4E86\u4E00\u6761\u8DEF\u7EBF\uFF1B\u9700\u8981\u4E24\u6761\u8DEF\u7EBF\u90FD\u6709\u6548\u624D\u80FD\u8FDB\u5165\u6A21\u62DF\u3002");
    }
    return { valid: true, errors, warnings, response, routes };
  }

  // src/ai/service.ts
  var AIRequestError = class extends Error {
    constructor(code, message) {
      super(message);
      this.name = "AIRequestError";
      this.code = code;
    }
  };
  var CLIENT_TIMEOUT_MS = 9e4;
  async function postAI(body) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), CLIENT_TIMEOUT_MS);
    let res;
    try {
      res = await fetch("/api/ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
        signal: controller.signal
      });
    } catch (err) {
      if (err?.name === "AbortError") {
        throw new AIRequestError("TIMEOUT", "AI \u8BF7\u6C42\u8D85\u65F6\uFF0C\u8BF7\u91CD\u8BD5\uFF1B\u4E5F\u53EF\u76F4\u63A5\u4F7F\u7528\u4E0B\u65B9\u624B\u52A8\u8F93\u5165\u521B\u5EFA\u8DEF\u7EBF\u3002");
      }
      throw new AIRequestError("NETWORK", "\u65E0\u6CD5\u8FDE\u63A5 AI \u670D\u52A1\u3002\u8BF7\u5148\u8FD0\u884C npm run dev \u5E76\u901A\u8FC7 http://localhost:8787 \u8BBF\u95EE\uFF1B\u79BB\u7EBF\u65F6\u53EF\u4F7F\u7528\u4E0B\u65B9\u624B\u52A8\u8F93\u5165\u3002");
    } finally {
      clearTimeout(timer);
    }
    let payload = null;
    try {
      payload = await res.json();
    } catch {
      throw new AIRequestError("BAD_RESPONSE", `AI \u670D\u52A1\u8FD4\u56DE\u4E86\u65E0\u6CD5\u89E3\u6790\u7684\u54CD\u5E94\uFF08HTTP ${res.status}\uFF09\u3002`);
    }
    if (!res.ok || !payload?.ok) {
      const code = payload?.error?.code ?? "UPSTREAM";
      const message = payload?.error?.message ?? `AI \u670D\u52A1\u9519\u8BEF\uFF08HTTP ${res.status}\uFF09\u3002`;
      throw new AIRequestError(code, message);
    }
    return payload.data;
  }
  function validated(data) {
    const result = validateAIResponse(data);
    if (!result.valid || !result.response) {
      throw new AIRequestError("SCHEMA", `AI \u8F93\u51FA\u672A\u901A\u8FC7\u7ED3\u6784\u6821\u9A8C\uFF0C\u5DF2\u62E6\u622A\uFF08\u4E0D\u4F1A\u8FDB\u5165\u8BA1\u7B97\u5F15\u64CE\uFF09\uFF1A
- ${result.errors.slice(0, 5).join("\n- ")}`);
    }
    return result;
  }
  async function extractDecisionContext(text) {
    return validated(await postAI({ task: "analyze", text }));
  }
  function generateClarificationQuestions(response) {
    return response.clarificationQuestions.slice(0, 3);
  }
  async function generateCandidateRoutes(text, answers, previous) {
    const result = validated(await postAI({ task: "refine", text, answers, previous }));
    if (!result.routes || !result.response) {
      throw new AIRequestError("SCHEMA", "AI \u672A\u80FD\u751F\u6210\u4E24\u6761\u6709\u6548\u8DEF\u7EBF\uFF0C\u5DF2\u62E6\u622A\u3002\u8BF7\u91CD\u8BD5\u6216\u8865\u5145\u66F4\u591A\u4FE1\u606F\uFF1B\u4E5F\u53EF\u76F4\u63A5\u4F7F\u7528\u624B\u52A8\u8F93\u5165\u3002");
    }
    return { response: result.response, routes: result.routes, warnings: result.warnings };
  }
  async function checkAIHealth() {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3e3);
    try {
      const res = await fetch("/api/health", { signal: controller.signal });
      if (!res.ok) return { available: false, aiConfigured: false };
      const payload = await res.json();
      return { available: Boolean(payload.ok), aiConfigured: Boolean(payload.aiConfigured) };
    } catch {
      return { available: false, aiConfigured: false };
    } finally {
      clearTimeout(timer);
    }
  }

  // src/ui/advisor.ts
  function esc5(s) {
    return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }
  function clone4(x) {
    return JSON.parse(JSON.stringify(x));
  }
  var EXAMPLE_TEXT = "\u6211\u4ECA\u5E7422\u5C81\uFF0C\u521A\u6BD5\u4E1A\uFF0C\u62FF\u5230\u4E86\u6DF1\u5733\u4E92\u8054\u7F51\u516C\u53F8\u7684\u4EA7\u54C1\u7ECF\u7406 Offer\uFF0C\u7A0E\u540E\u6708\u85AA15000\u5143\uFF0C\u4F46\u6211\u4E5F\u60F3\u56DE\u5E7F\u5DDE\u8003\u516C\u52A1\u5458\u3002\u76EE\u524D\u67092\u4E07\u5143\u5B58\u6B3E\uFF0C\u4E0D\u77E5\u9053\u5E94\u8BE5\u600E\u4E48\u9009\u3002";
  var PROFILE_LABELS = [
    ["age", "\u5E74\u9F84"],
    ["educationStage", "\u6559\u80B2\u9636\u6BB5"],
    ["currentCity", "\u5F53\u524D\u57CE\u5E02"],
    ["currentOccupation", "\u5F53\u524D\u804C\u4E1A"],
    ["jobOffers", "\u5DF2\u83B7\u5F97\u7684\u5DE5\u4F5C\u673A\u4F1A"],
    ["savings", "\u5F53\u524D\u5B58\u6B3E"],
    ["monthlyIncome", "\u6708\u6536\u5165\uFF08\u7A0E\u540E\uFF09"],
    ["monthlyExpense", "\u6708\u751F\u6D3B\u652F\u51FA"],
    ["riskPreference", "\u98CE\u9669\u504F\u597D"],
    ["horizonMonths", "\u6A21\u62DF\u65F6\u95F4\u8DE8\u5EA6"]
  ];
  var SOURCE_LABELS = { stated: "\u660E\u786E", inferred: "\u63A8\u65AD", unknown: "\u672A\u77E5" };
  var RISK_LABELS = { conservative: "\u4FDD\u5B88", balanced: "\u5747\u8861", aggressive: "\u8FDB\u53D6" };
  var ADVISOR_CSS = `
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
  var OdAdvisor = class extends HtmlElementBase {
    constructor() {
      super(...arguments);
      this._stage = "idle";
      this._text = "";
      this._analysis = null;
      this._answers = [];
      this._drafts = null;
      this._valid = [true, true];
      this._error = null;
      this._warnings = [];
      this._health = null;
      this._retry = null;
    }
    connectedCallback() {
      if (this.shadowRoot) return;
      const root = this.attachShadow({ mode: "open" });
      const style = document.createElement("style");
      style.textContent = BASE_CSS + ADVISOR_CSS;
      root.appendChild(style);
      const wrap = document.createElement("div");
      root.appendChild(wrap);
      this.render();
      checkAIHealth().then((h) => {
        this._health = h;
        if (this._stage === "idle") this.render();
      });
    }
    render() {
      const wrap = this.shadowRoot.querySelector("div");
      wrap.innerHTML = `<div class="card"><h3>AI \u4EBA\u751F\u51B3\u7B56\u987E\u95EE<span class="sub">\u63CF\u8FF0\u56F0\u5883 \u2192 \u63D0\u53D6\u4FE1\u606F \u2192 \u751F\u6210\u4E24\u6761\u5019\u9009\u8DEF\u7EBF \u2192 \u4F60\u786E\u8BA4\u540E\u624D\u5F00\u59CB\u6A21\u62DF</span></h3><div data-role="body"></div></div>`;
      const body = wrap.querySelector('[data-role="body"]');
      switch (this._stage) {
        case "idle":
          this.renderIdle(body);
          break;
        case "analyzing":
          body.innerHTML = '<div class="loading"><span class="spinner"></span>AI \u6B63\u5728\u5206\u6790\u4F60\u7684\u56F0\u5883\uFF0C\u63D0\u53D6\u5173\u952E\u4FE1\u606F\u2026\uFF08\u7EA6 10-30 \u79D2\uFF09</div>';
          break;
        case "generating":
          body.innerHTML = '<div class="loading"><span class="spinner"></span>AI \u6B63\u5728\u751F\u6210\u4E24\u6761\u5019\u9009\u8DEF\u7EBF\u2026\uFF08\u7EA6 10-30 \u79D2\uFF09</div>';
          break;
        case "clarifying":
          this.renderClarifying(body);
          break;
        case "preview":
          this.renderPreview(body);
          break;
        case "confirmed":
          this.renderConfirmed(body);
          break;
        case "error":
          this.renderError(body);
          break;
      }
    }
    healthBanner() {
      if (!this._health) return "";
      if (!this._health.available) {
        return '<div class="banner">AI \u670D\u52A1\u672A\u8FDE\u63A5\uFF08\u8BF7\u5148\u8FD0\u884C npm run dev \u5E76\u901A\u8FC7 http://localhost:8787 \u8BBF\u95EE\uFF09\u3002\u4E0B\u65B9\u624B\u52A8\u521B\u5EFA\u8DEF\u7EBF\u4E0D\u53D7\u5F71\u54CD\u3002</div>';
      }
      if (!this._health.aiConfigured) {
        return '<div class="banner">\u670D\u52A1\u7AEF\u672A\u914D\u7F6E DEEPSEEK_API_KEY\uFF0CAI \u5206\u6790\u6682\u4E0D\u53EF\u7528\u3002\u4E0B\u65B9\u624B\u52A8\u521B\u5EFA\u8DEF\u7EBF\u4E0D\u53D7\u5F71\u54CD\u3002</div>';
      }
      return "";
    }
    renderIdle(body) {
      body.innerHTML = `
      ${this.healthBanner()}
      <textarea data-role="text" placeholder="\u7528\u81EA\u7136\u8BED\u8A00\u63CF\u8FF0\u4F60\u7684\u4EBA\u751F\u56F0\u5883\uFF0C\u4F8B\u5982\uFF1A${esc5(EXAMPLE_TEXT)}">${esc5(this._text)}</textarea>
      <div class="actions">
        <button type="button" class="primary" data-act="analyze">\u5F00\u59CB AI \u5206\u6790</button>
        <button type="button" data-act="example">\u586B\u5165\u793A\u4F8B\u56F0\u5883</button>
        <span class="muted">\u4E5F\u53EF\u4EE5\u8DF3\u8FC7 AI\uFF0C\u76F4\u63A5\u5728\u4E0B\u65B9\u624B\u52A8\u521B\u5EFA\u4E24\u6761\u8DEF\u7EBF\u3002</span>
      </div>`;
      const ta = body.querySelector('[data-role="text"]');
      ta.addEventListener("input", () => {
        this._text = ta.value;
      });
      body.querySelector('[data-act="example"]').addEventListener("click", () => {
        this._text = EXAMPLE_TEXT;
        ta.value = EXAMPLE_TEXT;
      });
      body.querySelector('[data-act="analyze"]').addEventListener("click", () => this.analyze());
    }
    profileHTML(p) {
      const rows = PROFILE_LABELS.map(([key, label]) => {
        const f = p[key];
        let shown;
        if (f.source === "unknown" || f.value === null || Array.isArray(f.value) && f.value.length === 0) {
          shown = '<span class="muted">\u672A\u63D0\u4F9B</span>';
        } else if (key === "jobOffers") {
          shown = esc5(f.value.join("\uFF1B"));
        } else if (key === "age") {
          shown = `${f.value} \u5C81`;
        } else if (key === "savings") {
          shown = `${Number(f.value).toLocaleString("zh-CN")} \u5143`;
        } else if (key === "monthlyIncome" || key === "monthlyExpense") {
          shown = `${Number(f.value).toLocaleString("zh-CN")} \u5143/\u6708`;
        } else if (key === "horizonMonths") {
          shown = `${f.value} \u4E2A\u6708`;
        } else if (key === "riskPreference") {
          shown = esc5(RISK_LABELS[f.value] ?? String(f.value));
        } else {
          shown = esc5(String(f.value));
        }
        const basis = f.basis ? ` <span class="basis">\uFF08${esc5(f.basis)}\uFF09</span>` : "";
        return `<tr><td>${label}</td><td><span class="badge ${f.source}">${SOURCE_LABELS[f.source]}</span>${shown}${basis}</td></tr>`;
      }).join("");
      return `<table class="profile">${rows}</table>`;
    }
    renderClarifying(body) {
      const a = this._analysis;
      const questions = generateClarificationQuestions(a);
      body.innerHTML = `
      <details open><summary>\u5DF2\u8BC6\u522B\u7684\u4E2A\u4EBA\u6761\u4EF6\uFF08\u660E\u786E / \u63A8\u65AD / \u672A\u77E5\uFF09</summary>${this.profileHTML(a.userProfile)}</details>
      <p class="muted" style="margin:8px 0 0">\u56F0\u5883\u6982\u62EC\uFF1A${esc5(a.decisionContext.dilemma)}</p>
      <h4 style="margin-top:12px">AI \u9700\u8981\u786E\u8BA4 ${questions.length} \u4E2A\u5173\u952E\u95EE\u9898\uFF08\u90FD\u4F1A\u663E\u8457\u5F71\u54CD\u6A21\u62DF\u7ED3\u679C\uFF09</h4>
      ${questions.map((q, i) => `
        <div class="q">
          <div><strong>${i + 1}. ${esc5(q.question)}</strong></div>
          ${q.why ? `<div class="why">${esc5(q.why)}</div>` : ""}
          <input type="text" data-q="${i}" placeholder="\u8F93\u5165\u4F60\u7684\u56DE\u7B54\uFF08\u53EF\u7559\u7A7A\uFF09">
          ${q.suggestedAnswers?.length ? `<div class="chips">${q.suggestedAnswers.map((s) => `<button type="button" data-chip="${i}" data-v="${esc5(s)}">${esc5(s)}</button>`).join("")}</div>` : ""}
        </div>`).join("")}
      <div class="actions">
        <button type="button" class="primary" data-act="submit">\u63D0\u4EA4\u56DE\u7B54\uFF0C\u751F\u6210\u4E24\u6761\u8DEF\u7EBF</button>
        <button type="button" data-act="skip">\u8DF3\u8FC7\u63D0\u95EE\uFF0C\u6309 AI \u5047\u8BBE\u751F\u6210</button>
        <button type="button" data-act="back">\u8FD4\u56DE\u4FEE\u6539\u63CF\u8FF0</button>
      </div>`;
      body.querySelectorAll("[data-chip]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const i = btn.dataset.chip;
          body.querySelector(`[data-q="${i}"]`).value = btn.dataset.v;
        });
      });
      body.querySelector('[data-act="submit"]').addEventListener("click", () => {
        this._answers = questions.map((q, i) => ({
          question: q.question,
          answer: body.querySelector(`[data-q="${i}"]`).value.trim()
        }));
        this.generate();
      });
      body.querySelector('[data-act="skip"]').addEventListener("click", () => {
        this._answers = [];
        this.generate();
      });
      body.querySelector('[data-act="back"]').addEventListener("click", () => {
        this._stage = "idle";
        this.render();
      });
    }
    renderPreview(body) {
      const a = this._analysis;
      body.innerHTML = `
      <details open><summary>\u5DF2\u8BC6\u522B\u7684\u4E2A\u4EBA\u6761\u4EF6\uFF08\u660E\u786E / \u63A8\u65AD / \u672A\u77E5\uFF09</summary>${this.profileHTML(a.userProfile)}</details>
      <div class="routes">
        <od-route-form data-side="0"></od-route-form>
        <od-route-form data-side="1"></od-route-form>
      </div>
      <div class="cols">
        <div><h4>\u91CD\u8981\u5047\u8BBE\uFF08AI \u4F30\u8BA1\uFF0C\u975E\u4E8B\u5B9E\uFF09</h4><ul class="plain">${[...a.assumptions, ...(a.routeA?.assumptions ?? []).map((s) => `\u8DEF\u7EBFA\uFF1A${s}`), ...(a.routeB?.assumptions ?? []).map((s) => `\u8DEF\u7EBFB\uFF1A${s}`)].map((s) => `<li>${esc5(s)}</li>`).join("") || '<li class="muted">\u65E0</li>'}</ul></div>
        <div><h4>\u5C1A\u672A\u786E\u8BA4\u7684\u4FE1\u606F</h4><ul class="plain">${a.missingInformation.map((s) => `<li>${esc5(s)}</li>`).join("") || '<li class="muted">\u65E0</li>'}</ul></div>
      </div>
      ${this._warnings.length ? `<div class="alert warn"><strong>\u63D0\u793A\uFF1A</strong><ul>${this._warnings.map((w) => `<li>${esc5(w)}</li>`).join("")}</ul></div>` : ""}
      <div class="actions">
        <button type="button" class="primary" data-act="confirm">\u786E\u8BA4\u4E24\u6761\u8DEF\u7EBF\uFF0C\u5F00\u59CB\u6A21\u62DF</button>
        <button type="button" data-act="regen">\u91CD\u65B0\u751F\u6210\u8DEF\u7EBF</button>
        <button type="button" data-act="back">\u8FD4\u56DE\u4FEE\u6539\u63CF\u8FF0</button>
        <span class="muted">\u53EF\u76F4\u63A5\u4FEE\u6539\u4E0A\u65B9\u53C2\u6570\u4E0E\u4E8B\u4EF6\uFF08\u589E\u5220\u6539\u5747\u53EF\uFF09\uFF1B\u786E\u8BA4\u540E\u624D\u4F1A\u4F20\u5165\u6A21\u62DF\u5F15\u64CE\u3002</span>
      </div>`;
      const forms = body.querySelectorAll("od-route-form");
      const drafts = this._drafts;
      [0, 1].forEach((i) => {
        const form = forms[i];
        form.title = `\u8DEF\u7EBF ${i === 0 ? "A" : "B"}\uFF08AI \u8349\u7A3F\uFF0C\u53EF\u7F16\u8F91\uFF09`;
        form.defaults = clone4(drafts[i]);
        form.value = clone4(drafts[i]);
      });
      body.addEventListener("od-change", (ev) => {
        const detail = ev.detail;
        const target = ev.target;
        const side = Number(target.dataset?.side ?? -1);
        if (side !== 0 && side !== 1) return;
        this._drafts[side] = detail.value;
        this._valid[side] = detail.validation.valid;
        this.refreshConfirm(body);
      });
      body.querySelector('[data-act="confirm"]').addEventListener("click", () => this.confirm());
      body.querySelector('[data-act="regen"]').addEventListener("click", () => this.generate());
      body.querySelector('[data-act="back"]').addEventListener("click", () => {
        this._stage = "idle";
        this.render();
      });
      this.refreshConfirm(body);
    }
    refreshConfirm(body) {
      const btn = body.querySelector('[data-act="confirm"]');
      if (!btn) return;
      const ok = this._valid[0] && this._valid[1];
      btn.disabled = !ok;
      btn.style.opacity = ok ? "" : "0.5";
      btn.title = ok ? "" : "\u4E24\u6761\u8DEF\u7EBF\u53C2\u6570\u90FD\u901A\u8FC7\u6821\u9A8C\u540E\u624D\u80FD\u786E\u8BA4";
    }
    renderConfirmed(body) {
      body.innerHTML = `
      <p style="margin:4px 0">\u4E24\u6761 AI \u5019\u9009\u8DEF\u7EBF\u5DF2\u7ECF\u4F60\u786E\u8BA4\uFF0C\u8F7D\u5165\u4E0B\u65B9\u6A21\u62DF\u5668\u5F00\u59CB 36 \u4E2A\u6708\u6A21\u62DF\u3002\u4F60\u4ECD\u53EF\u968F\u65F6\u5728\u4E0B\u65B9\u4FEE\u6539\u53C2\u6570\u3002</p>
      <div class="actions"><button type="button" data-act="restart">\u91CD\u65B0\u54A8\u8BE2 AI</button></div>`;
      body.querySelector('[data-act="restart"]').addEventListener("click", () => {
        this._stage = "idle";
        this._analysis = null;
        this._drafts = null;
        this.render();
      });
    }
    renderError(body) {
      const e = this._error;
      body.innerHTML = `
      <div class="alert"><strong>AI \u5206\u6790\u5931\u8D25\uFF08${esc5(e.code)}\uFF09\uFF1A</strong><br>${esc5(e.message).replace(/\n/g, "<br>")}</div>
      <div class="actions">
        <button type="button" class="primary" data-act="retry">\u91CD\u8BD5</button>
        <button type="button" data-act="manual">\u6539\u7528\u624B\u52A8\u8F93\u5165</button>
        <button type="button" data-act="back">\u8FD4\u56DE\u4FEE\u6539\u63CF\u8FF0</button>
      </div>`;
      body.querySelector('[data-act="retry"]').addEventListener("click", () => this._retry?.());
      body.querySelector('[data-act="manual"]').addEventListener("click", () => {
        this.dispatchEvent(new CustomEvent("od-advisor-manual", { bubbles: true, composed: true }));
        const sim = this.targetSimulator();
        sim?.scrollIntoView({ behavior: "smooth", block: "start" });
      });
      body.querySelector('[data-act="back"]').addEventListener("click", () => {
        this._stage = "idle";
        this.render();
      });
    }
    targetSimulator() {
      const id = this.getAttribute("target");
      return id ? document.getElementById(id) : null;
    }
    fail(err, retry) {
      this._error = err instanceof AIRequestError ? { code: err.code, message: err.message } : { code: "UNKNOWN", message: err instanceof Error ? err.message : String(err) };
      this._retry = retry;
      this._stage = "error";
      this.render();
    }
    async analyze() {
      const text = this._text.trim();
      if (text === "") {
        this._error = { code: "EMPTY_INPUT", message: "\u8BF7\u5148\u63CF\u8FF0\u4F60\u7684\u4EBA\u751F\u56F0\u5883\uFF0C\u6216\u70B9\u51FB\u300C\u586B\u5165\u793A\u4F8B\u56F0\u5883\u300D\u3002" };
        this._retry = () => this.analyze();
        this._stage = "error";
        this.render();
        return;
      }
      this._stage = "analyzing";
      this.render();
      try {
        const result = await extractDecisionContext(text);
        this._analysis = result.response;
        this._warnings = result.warnings;
        if (result.routes) {
          this._drafts = result.routes;
          this._valid = [true, true];
          this._stage = "preview";
        } else if (result.response && generateClarificationQuestions(result.response).length > 0) {
          this._stage = "clarifying";
        } else {
          await this.generate();
          return;
        }
        this.render();
      } catch (err) {
        this.fail(err, () => this.analyze());
      }
    }
    async generate() {
      this._stage = "generating";
      this.render();
      try {
        const { response, routes, warnings } = await generateCandidateRoutes(this._text.trim(), this._answers, this._analysis);
        this._analysis = response;
        this._drafts = routes;
        this._warnings = warnings;
        this._valid = [true, true];
        this._stage = "preview";
        this.render();
      } catch (err) {
        this.fail(err, () => this.generate());
      }
    }
    confirm() {
      if (!this._drafts || !this._valid[0] || !this._valid[1]) return;
      const routes = clone4(this._drafts);
      const simEl = this.targetSimulator();
      const sim = simEl;
      if (sim) {
        sim.defaults = clone4(routes);
        sim.routes = routes;
      }
      this.dispatchEvent(new CustomEvent("od-advisor-confirm", { detail: { routes }, bubbles: true, composed: true }));
      this._stage = "confirmed";
      this.render();
      simEl?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  // src/ui/index.ts
  var OneDecisionUI = {
    version: "0.2.0",
    FALLBACK_DEFAULT_ROUTE,
    labels: { EVENT_TYPE_LABELS, CAREER_STATUS_LABELS },
    present: { pickSavingsWinner, pickSaferRoute, mainRisksOf, opportunityCostOf },
    components: { OdRouteForm, OdRouteResult, OdComparison, OdSimulator, OdEventEditor, OdAdvisor },
    ai: { validateAIResponse, mapAIRouteToRouteInput, extractDecisionContext, generateCandidateRoutes, generateClarificationQuestions, checkAIHealth, AIRequestError }
  };
  if (typeof customElements !== "undefined") {
    if (!customElements.get("od-event-editor")) customElements.define("od-event-editor", OdEventEditor);
    if (!customElements.get("od-route-form")) customElements.define("od-route-form", OdRouteForm);
    if (!customElements.get("od-route-result")) customElements.define("od-route-result", OdRouteResult);
    if (!customElements.get("od-comparison")) customElements.define("od-comparison", OdComparison);
    if (!customElements.get("od-simulator")) customElements.define("od-simulator", OdSimulator);
    if (!customElements.get("od-advisor")) customElements.define("od-advisor", OdAdvisor);
  }
  if (typeof globalThis !== "undefined") {
    globalThis.OneDecisionUI = OneDecisionUI;
  }
  var index_default = OneDecisionUI;
})();
