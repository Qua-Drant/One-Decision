"use strict";
var OneDecisionStore = (() => {
  var __defProp = Object.defineProperty;
  var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
  var __getOwnPropNames = Object.getOwnPropertyNames;
  var __hasOwnProp = Object.prototype.hasOwnProperty;
  var __export = (target, all) => {
    for (var name in all)
      __defProp(target, name, { get: all[name], enumerable: true });
  };
  var __copyProps = (to, from, except, desc) => {
    if (from && typeof from === "object" || typeof from === "function") {
      for (let key of __getOwnPropNames(from))
        if (!__hasOwnProp.call(to, key) && key !== except)
          __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
    }
    return to;
  };
  var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

  // src/site/store.ts
  var store_exports = {};
  __export(store_exports, {
    VoyageStore: () => VoyageStore
  });

  // src/types.ts
  var SIMULATION_MONTHS = 36;
  var RAISE_INTERVAL_MONTHS = 12;
  var SNAPSHOT_MONTHS = [12, 24, 36];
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
  var EVENT_PRIORITY = {
    job_start: 0,
    promotion: 0,
    job_change: 0,
    pay_cut: 0,
    pay_raise: 0,
    unemployment: 0,
    reemployment: 0,
    postgrad_prep: 0,
    postgrad_success: 0,
    postgrad_failure: 0,
    civil_prep: 0,
    civil_success: 0,
    civil_failure: 0,
    rent_change: 1,
    city_migration: 1,
    relocation: 2,
    major_purchase: 2,
    medical_expense: 2
  };
  function eventPriority(type) {
    return EVENT_PRIORITY[type];
  }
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
  function normalizeLegacyEvents(route) {
    const out = [];
    route.unemploymentEvents.forEach((e, i) => {
      out.push({
        eventId: `legacy-unemployment-${i}`,
        eventType: "unemployment",
        month: e.startMonth,
        title: e.reason ?? "\u5931\u4E1A",
        financialImpact: { kind: "income_pause", durationMonths: e.durationMonths }
      });
    });
    route.majorExpenses.forEach((e, i) => {
      out.push({
        eventId: `legacy-expense-${i}`,
        eventType: "major_purchase",
        month: e.month,
        title: e.label ?? "\u5927\u989D\u652F\u51FA",
        financialImpact: { kind: "one_time_expense", amount: e.amount }
      });
    });
    return out;
  }
  function collectEvents(route) {
    const all = [...normalizeLegacyEvents(route), ...route.lifeEvents ?? []];
    return all.map((event, index) => ({ event, index })).sort((a, b) => {
      if (a.event.month !== b.event.month) return a.event.month - b.event.month;
      const pa = eventPriority(a.event.eventType);
      const pb = eventPriority(b.event.eventType);
      if (pa !== pb) return pa - pb;
      return a.index - b.index;
    }).map((x) => x.event);
  }
  function groupEventsByMonth(events) {
    const map = /* @__PURE__ */ new Map();
    for (const e of events) {
      const list = map.get(e.month);
      if (list) list.push(e);
      else map.set(e.month, [e]);
    }
    return map;
  }
  function pauseEndMonth(startMonth, durationMonths) {
    if (durationMonths === null) return SIMULATION_MONTHS;
    return Math.min(startMonth + durationMonths - 1, SIMULATION_MONTHS);
  }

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
    const financialChecks = [
      ["savingsYieldRate", 0, 0.25, "\u7406\u8D22\u5E74\u5316\u6536\u76CA\u7387"],
      ["debtInterestRate", 0, 0.36, "\u900F\u652F\u501F\u6B3E\u5E74\u5316\u5229\u7387"],
      ["expenseInflationRate", -0.2, 0.3, "\u751F\u6D3B\u652F\u51FA\u5E74\u901A\u80C0\u7387"],
      ["annualBonusMonths", 0, 12, "\u5E74\u7EC8\u5956\u6708\u85AA\u500D\u6570"]
    ];
    for (const [key, min, max, label] of financialChecks) {
      const value = obj[key];
      if (value === void 0) continue;
      if (!isFiniteNumber(value)) {
        errors.push(`\u5B57\u6BB5 ${key}\uFF08${label}\uFF09\u5FC5\u987B\u662F\u6709\u9650\u6570\u5B57\uFF08\u4E0D\u5141\u8BB8 NaN/Infinity\uFF09\u3002`);
      } else if (value < min || value > max) {
        errors.push(`\u5B57\u6BB5 ${key}\uFF08${label}\uFF09\u5FC5\u987B\u5728 ${min} \u5230 ${max} \u4E4B\u95F4\uFF08\u5F53\u524D ${value}\uFF09\u3002`);
      }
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
  var RouteInputError = class extends Error {
    constructor(routeName, validation) {
      super(`\u8DEF\u7EBF\u300C${routeName}\u300D\u8F93\u5165\u6821\u9A8C\u5931\u8D25\uFF1A
- ${validation.errors.join("\n- ")}`);
      this.name = "RouteInputError";
      this.validation = validation;
    }
  };
  function assertValidRouteInput(input) {
    const validation = validateRouteInput(input);
    if (!validation.valid) {
      const name = input?.routeName ?? String(input?.routeId ?? "\u672A\u77E5");
      throw new RouteInputError(name, validation);
    }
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
  function buildUnemploymentMonthSet(events) {
    const months = /* @__PURE__ */ new Set();
    for (const e of events) {
      const end = Math.min(e.startMonth + e.durationMonths - 1, SIMULATION_MONTHS);
      for (let m = e.startMonth; m <= end; m++) {
        months.add(m);
      }
    }
    return months;
  }
  function buildYearlySnapshots(months) {
    return SNAPSHOT_MONTHS.map((atMonth) => {
      const slice = months.slice(0, atMonth);
      const cumulativeIncome = round2(slice.reduce((s, r) => s + r.effectiveIncome + r.bonusIncome + Math.max(0, r.interestDelta), 0));
      const cumulativeExpense = round2(slice.reduce((s, r) => s + r.livingExpense + r.extraExpense + Math.max(0, -r.interestDelta), 0));
      const rec = months[atMonth - 1];
      const savings = rec ? rec.closingSavings : 0;
      return {
        atMonth,
        savings,
        cumulativeIncome,
        cumulativeExpense,
        safetyBufferMonths: bufferMonths(savings, rec ? rec.livingExpense : 0)
      };
    });
  }
  function bufferMonths(savings, monthlyLivingExpense) {
    if (monthlyLivingExpense <= 0) return null;
    if (savings <= 0) return 0;
    return round1(savings / monthlyLivingExpense);
  }
  function statusOf(state, month) {
    if (state.zeroUntil !== null && month <= state.zeroUntil) return state.pauseStatus;
    if (state.prep) return "exam_prep";
    if (state.student) return "student";
    return "employed";
  }
  function incomeLevelOf(state) {
    if (state.prep) return state.prep.income;
    if (state.student) return state.student.income;
    return state.baseIncome;
  }
  function livingTotalOf(state) {
    return state.livingExpense + (state.prep ? state.prep.costPerMonth : 0);
  }
  function clearToEmployed(state) {
    state.zeroUntil = null;
    state.pendingJob = null;
    state.prep = null;
    state.student = null;
  }
  function applyEvent(state, e, month, acc) {
    const incomeBefore = incomeLevelOf(state);
    const expenseBefore = livingTotalOf(state);
    const statusBefore = statusOf(state, month);
    let summary = "";
    let oneTime;
    const addOneTime = (amount) => {
      oneTime = (oneTime ?? 0) + amount;
      acc.extra += amount;
      acc.labels.push(e.title);
    };
    switch (e.eventType) {
      case "job_start":
      case "civil_success": {
        clearToEmployed(state);
        state.baseIncome = e.financialImpact.newMonthlyIncome;
        summary = e.eventType === "job_start" ? `\u5165\u804C\u65B0\u5DE5\u4F5C\uFF0C\u5F53\u6708\u8D77\u6708\u6536\u5165 ${formatCNY(state.baseIncome)}\u3002` : `\u8003\u516C\u6210\u529F\uFF0C\u8FDB\u5165\u516C\u52A1\u5458\u9636\u6BB5\uFF0C\u5F53\u6708\u8D77\u6708\u6536\u5165 ${formatCNY(state.baseIncome)}\u3002`;
        break;
      }
      case "promotion":
      case "pay_raise":
      case "pay_cut": {
        state.baseIncome = e.financialImpact.newMonthlyIncome;
        const verb = e.eventType === "promotion" ? "\u5347\u804C" : e.eventType === "pay_raise" ? "\u52A0\u85AA" : "\u964D\u85AA";
        summary = `${verb}\uFF0C\u5F53\u6708\u8D77\u6708\u6536\u5165\u8C03\u6574\u4E3A ${formatCNY(state.baseIncome)}\uFF08\u540E\u7EED\u5E74\u5EA6\u8C03\u85AA\u5728\u6B64\u57FA\u7840\u4E0A\u590D\u5408\uFF09\u3002`;
        break;
      }
      case "postgrad_success": {
        state.prep = null;
        state.student = { income: e.financialImpact.newMonthlyIncome };
        state.zeroUntil = null;
        state.pendingJob = null;
        summary = `\u8003\u7814\u6210\u529F\uFF0C\u8FDB\u5165\u8BFB\u7814\u9636\u6BB5\uFF0C\u5F53\u6708\u8D77\u6708\u6536\u5165 ${formatCNY(e.financialImpact.newMonthlyIncome)}\uFF08\u7528\u6237\u8BBE\u5B9A\uFF0C\u4E0D\u53C2\u4E0E\u5E74\u5EA6\u8C03\u85AA\uFF09\u3002`;
        if (e.financialImpact.oneTimeCost !== void 0) {
          addOneTime(e.financialImpact.oneTimeCost);
          summary += ` \u4E00\u6B21\u6027\u5B66\u8D39\u7B49\u652F\u51FA ${formatCNY(e.financialImpact.oneTimeCost)}\u3002`;
        }
        break;
      }
      case "job_change": {
        const { newMonthlyIncome, gapMonths } = e.financialImpact;
        state.prep = null;
        state.student = null;
        if (gapMonths > 0) {
          state.zeroUntil = Math.min(month + gapMonths - 1, SIMULATION_MONTHS);
          state.pauseStatus = "job_gap";
          state.pendingJob = { fromMonth: month + gapMonths, income: newMonthlyIncome };
          summary = `\u8DF3\u69FD\uFF0C\u7A7A\u7A97 ${gapMonths} \u4E2A\u6708\u65E0\u5DE5\u8D44\u6536\u5165\uFF0C\u7B2C ${month + gapMonths} \u6708\u8D77\u6708\u6536\u5165 ${formatCNY(newMonthlyIncome)}\u3002`;
        } else {
          clearToEmployed(state);
          state.baseIncome = newMonthlyIncome;
          summary = `\u8DF3\u69FD\uFF08\u65E0\u7A7A\u7A97\uFF09\uFF0C\u5F53\u6708\u8D77\u6708\u6536\u5165 ${formatCNY(newMonthlyIncome)}\u3002`;
        }
        break;
      }
      case "unemployment": {
        const end = pauseEndMonth(month, e.financialImpact.durationMonths);
        state.zeroUntil = Math.max(state.zeroUntil ?? 0, end);
        state.pauseStatus = "unemployed";
        summary = e.financialImpact.durationMonths === null ? "\u5931\u4E1A\uFF0C\u5F53\u6708\u8D77\u6536\u5165\u5F52\u96F6\uFF0C\u76F4\u81F3\u518D\u5C31\u4E1A\u4E8B\u4EF6\u6216\u6A21\u62DF\u7ED3\u675F\u3002" : `\u5931\u4E1A\uFF0C\u5F53\u6708\u8D77\u6536\u5165\u5F52\u96F6 ${e.financialImpact.durationMonths} \u4E2A\u6708\uFF08\u8D85\u51FA\u7B2C 36 \u6708\u90E8\u5206\u622A\u65AD\uFF09\u3002`;
        break;
      }
      case "reemployment": {
        clearToEmployed(state);
        if (e.financialImpact.monthlyIncome !== null) {
          state.baseIncome = e.financialImpact.monthlyIncome;
          summary = `\u518D\u5C31\u4E1A\uFF0C\u5F53\u6708\u8D77\u6708\u6536\u5165 ${formatCNY(state.baseIncome)}\u3002`;
        } else {
          summary = `\u518D\u5C31\u4E1A\uFF0C\u5F53\u6708\u8D77\u6062\u590D\u539F\u5DE5\u8D44\u57FA\u6570 ${formatCNY(state.baseIncome)}\u3002`;
        }
        break;
      }
      case "postgrad_prep":
      case "civil_prep": {
        const track = e.eventType === "postgrad_prep" ? "postgrad" : "civil";
        state.prep = {
          track,
          income: e.financialImpact.monthlyIncome,
          costPerMonth: e.financialImpact.prepCostPerMonth
        };
        state.student = null;
        state.zeroUntil = null;
        state.pendingJob = null;
        summary = `\u5F00\u59CB${track === "postgrad" ? "\u8003\u7814" : "\u8003\u516C"}\u5907\u8003\uFF0C\u5907\u8003\u671F\u6708\u6536\u5165 ${formatCNY(state.prep.income)}\uFF08\u7528\u6237\u8BBE\u5B9A\uFF09\uFF0C\u5907\u8003\u6210\u672C ${formatCNY(state.prep.costPerMonth)}/\u6708\u8BA1\u5165\u751F\u6D3B\u652F\u51FA\u3002`;
        break;
      }
      case "postgrad_failure":
      case "civil_failure": {
        const exam = e.eventType === "postgrad_failure" ? "\u8003\u7814" : "\u8003\u516C";
        if (e.financialImpact.plan === "work") {
          clearToEmployed(state);
          state.baseIncome = e.financialImpact.newMonthlyIncome;
          summary = `${exam}\u5931\u8D25\uFF0C\u6309\u7528\u6237\u8BBE\u5B9A\u5C31\u4E1A\uFF0C\u5F53\u6708\u8D77\u6708\u6536\u5165 ${formatCNY(state.baseIncome)}\u3002`;
        } else {
          summary = `${exam}\u5931\u8D25\uFF0C\u6309\u7528\u6237\u8BBE\u5B9A\u7EE7\u7EED\u5907\u8003\uFF0C\u6536\u5165\u4E0E\u652F\u51FA\u72B6\u6001\u4E0D\u53D8\u3002`;
        }
        break;
      }
      case "relocation":
      case "major_purchase":
      case "medical_expense": {
        addOneTime(e.financialImpact.amount);
        const verb = e.eventType === "relocation" ? "\u642C\u5BB6" : e.eventType === "medical_expense" ? "\u533B\u7597/\u7A81\u53D1\u652F\u51FA" : "\u5927\u989D\u6D88\u8D39";
        summary = `${verb}\uFF0C\u5F53\u6708\u4E00\u6B21\u6027\u652F\u51FA ${formatCNY(e.financialImpact.amount)}\uFF08\u4EC5\u6263\u4E00\u6B21\uFF09\u3002`;
        break;
      }
      case "rent_change": {
        state.livingExpense = e.financialImpact.newMonthlyExpense;
        summary = `\u79DF\u91D1\u53D8\u5316\uFF0C\u5F53\u6708\u8D77\u6708\u751F\u6D3B\u652F\u51FA\u8C03\u6574\u4E3A ${formatCNY(state.livingExpense)}\u3002`;
        break;
      }
      case "city_migration": {
        state.livingExpense = e.financialImpact.newMonthlyExpense;
        summary = `\u57CE\u5E02\u8FC1\u79FB\uFF0C\u5F53\u6708\u8D77\u6708\u751F\u6D3B\u652F\u51FA\u8C03\u6574\u4E3A ${formatCNY(state.livingExpense)}`;
        if (e.financialImpact.oneTimeCost !== void 0) {
          addOneTime(e.financialImpact.oneTimeCost);
          summary += `\uFF0C\u4E00\u6B21\u6027\u642C\u8FC1\u5B89\u7F6E\u652F\u51FA ${formatCNY(e.financialImpact.oneTimeCost)}`;
        }
        summary += "\u3002";
        break;
      }
    }
    acc.appliedEventIds.push(e.eventId);
    acc.timeline.push({
      month,
      eventId: e.eventId,
      eventType: e.eventType,
      title: e.title,
      description: e.description,
      summary,
      incomeLevelBefore: round2(incomeBefore),
      incomeLevelAfter: round2(incomeLevelOf(state)),
      expenseLevelBefore: round2(expenseBefore),
      expenseLevelAfter: round2(livingTotalOf(state)),
      oneTimeExpense: oneTime !== void 0 ? round2(oneTime) : void 0,
      statusBefore,
      statusAfter: statusOf(state, month)
    });
  }
  function simulateRoute(input) {
    assertValidRouteInput(input);
    const route = input;
    const savingsYieldRate = route.savingsYieldRate ?? 0;
    const debtInterestRate = route.debtInterestRate ?? 0;
    const expenseInflationRate = route.expenseInflationRate ?? 0;
    const annualBonusMonths = route.annualBonusMonths ?? 0;
    const events = collectEvents(route);
    const byMonth = groupEventsByMonth(events);
    const legacyUnemploymentMonths = buildUnemploymentMonthSet(route.unemploymentEvents);
    const state = {
      baseIncome: route.monthlyIncome,
      livingExpense: route.monthlyExpense,
      zeroUntil: null,
      pauseStatus: "unemployed",
      pendingJob: null,
      prep: null,
      student: null
    };
    const months = [];
    const riskEvents = [];
    const eventTimeline = [];
    let balance = route.initialSavings;
    let minBalance = Infinity;
    let minBalanceMonth = 1;
    let employedMonthsInYear = 0;
    for (let m = 1; m <= SIMULATION_MONTHS; m++) {
      if ((m - 1) % RAISE_INTERVAL_MONTHS === 0) employedMonthsInYear = 0;
      if (state.pendingJob && m >= state.pendingJob.fromMonth) {
        state.baseIncome = state.pendingJob.income;
        state.pendingJob = null;
        state.zeroUntil = null;
      }
      const statusBeforeRaise = statusOf(state, m);
      if ((m - 1) % RAISE_INTERVAL_MONTHS === 0 && m > 1) {
        if (statusBeforeRaise === "employed") state.baseIncome *= 1 + route.incomeGrowthRate;
        if (expenseInflationRate !== 0) state.livingExpense *= 1 + expenseInflationRate;
      }
      const acc = { extra: 0, labels: [], appliedEventIds: [], timeline: [] };
      for (const e of byMonth.get(m) ?? []) {
        applyEvent(state, e, m, acc);
      }
      eventTimeline.push(...acc.timeline);
      const status = statusOf(state, m);
      const unemployed = status === "unemployed" || status === "job_gap";
      const income = round2(unemployed ? 0 : incomeLevelOf(state));
      const living = round2(livingTotalOf(state));
      const extra = round2(acc.extra);
      if (status === "employed") employedMonthsInYear += 1;
      const bonusIncome = m % 12 === 0 && annualBonusMonths > 0 && status === "employed" && employedMonthsInYear > 0 ? round2(state.baseIncome * annualBonusMonths * (employedMonthsInYear / 12)) : 0;
      const opening = round2(balance);
      const interestDelta = opening > 0 ? round2(opening * (savingsYieldRate / 12)) : opening < 0 ? round2(opening * (debtInterestRate / 12)) : 0;
      balance = opening + income + bonusIncome - living - extra + interestDelta;
      if (!Number.isFinite(balance)) {
        throw new Error(`\u7B2C ${m} \u6708\u51FA\u73B0\u975E\u6709\u9650\u4F59\u989D\uFF0C\u8F93\u5165\u8D85\u51FA\u53EF\u8BA1\u7B97\u8303\u56F4\u3002`);
      }
      const closing = round2(balance);
      months.push({
        month: m,
        openingSavings: opening,
        effectiveIncome: income,
        bonusIncome,
        interestDelta,
        livingExpense: living,
        extraExpense: extra,
        closingSavings: closing,
        unemployed,
        majorExpenseLabels: [...acc.labels],
        careerStatus: status,
        appliedEventIds: acc.appliedEventIds
      });
      if (closing < minBalance) {
        minBalance = closing;
        minBalanceMonth = m;
      }
      if (closing < 0) {
        riskEvents.push({
          month: m,
          type: "negative_balance",
          severity: "critical",
          message: `\u7B2C ${m} \u6708\u672B\u73B0\u91D1\u4E0D\u8DB3\uFF0C\u7F3A\u53E3 ${formatCNY(-closing)}\u3002`,
          amount: closing
        });
      }
    }
    for (let start = 1; start <= SIMULATION_MONTHS; start++) {
      if (!months[start - 1].unemployed) continue;
      if (start > 1 && months[start - 2].unemployed) continue;
      let span = 0;
      let m = start;
      while (m <= SIMULATION_MONTHS && months[m - 1].unemployed) {
        span++;
        m++;
      }
      riskEvents.unshift({
        month: start,
        type: "unemployment",
        severity: span >= 6 ? "critical" : "warning",
        message: legacyUnemploymentMonths.has(start) ? `\u7B2C ${start} \u6708\u8D77\u5931\u4E1A\uFF0C\u6536\u5165\u5F52\u96F6 ${span} \u4E2A\u6708\uFF0C\u4E4B\u540E\u6309\u539F\u85AA\u8D44\u6C34\u5E73\u6062\u590D\u3002` : `\u7B2C ${start} \u6708\u8D77\u65E0\u5DE5\u8D44\u6536\u5165 ${span} \u4E2A\u6708\uFF08\u5931\u4E1A\u6216\u6C42\u804C\u7A7A\u7A97\uFF09\u3002`
      });
    }
    const totalBonus = round2(months.reduce((s, r) => s + r.bonusIncome, 0));
    const totalInterestEarned = round2(months.reduce((s, r) => s + Math.max(0, r.interestDelta), 0));
    const totalDebtInterest = round2(months.reduce((s, r) => s + Math.max(0, -r.interestDelta), 0));
    const totalIncome = round2(months.reduce((s, r) => s + r.effectiveIncome, 0) + totalBonus + totalInterestEarned);
    const totalLivingExpense = round2(months.reduce((s, r) => s + r.livingExpense, 0));
    const totalExtraExpense = round2(months.reduce((s, r) => s + r.extraExpense, 0));
    const totalExpense = round2(totalLivingExpense + totalExtraExpense + totalDebtInterest);
    const last = months[months.length - 1];
    const finalSavings = last.closingSavings;
    return {
      routeId: route.routeId,
      routeName: route.routeName,
      months,
      yearlySnapshots: buildYearlySnapshots(months),
      totals: {
        totalIncome,
        totalLivingExpense,
        totalExtraExpense,
        totalExpense,
        totalBonus,
        totalInterestEarned,
        totalDebtInterest,
        finalSavings,
        minBalance: { amount: round2(minBalance), atMonth: minBalanceMonth }
      },
      safetyBufferMonths: bufferMonths(finalSavings, last.livingExpense),
      riskEvents,
      events,
      eventTimeline,
      monthlySnapshots: months,
      careerStatus: last.careerStatus,
      monthlyIncome: last.effectiveIncome,
      monthlyExpense: last.livingExpense,
      savings: finalSavings,
      risks: riskEvents
    };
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
  function diffText(a, b) {
    const d = round2(a - b);
    if (d === 0) return "\u57FA\u672C\u6301\u5E73";
    return d > 0 ? `\u591A ${formatCNY(d)}` : `\u5C11 ${formatCNY(-d)}`;
  }
  function compareRoutes(inputA, inputB) {
    const resultA = simulateRoute(inputA);
    const resultB = simulateRoute(inputB);
    const profileA = riskProfileOf(resultA);
    const profileB = riskProfileOf(resultB);
    const bufferDiff = resultA.safetyBufferMonths !== null && resultB.safetyBufferMonths !== null ? round1(resultA.safetyBufferMonths - resultB.safetyBufferMonths) : null;
    const prosCons = { routeA: [], routeB: [] };
    const nameA = resultA.routeName;
    const nameB = resultB.routeName;
    const put = (better, worse, pro, con) => {
      prosCons[better].push(pro);
      prosCons[worse].push(con);
    };
    const saveDiff = round2(resultA.totals.finalSavings - resultB.totals.finalSavings);
    if (saveDiff > 0) {
      put(
        "routeA",
        "routeB",
        `\u4E09\u5E74\u540E\u5B58\u6B3E\u6BD4\u300C${nameB}\u300D${diffText(resultA.totals.finalSavings, resultB.totals.finalSavings)}`,
        `\u4E09\u5E74\u540E\u5B58\u6B3E\u6BD4\u300C${nameA}\u300D${diffText(resultB.totals.finalSavings, resultA.totals.finalSavings)}`
      );
    } else if (saveDiff < 0) {
      put(
        "routeB",
        "routeA",
        `\u4E09\u5E74\u540E\u5B58\u6B3E\u6BD4\u300C${nameA}\u300D${diffText(resultB.totals.finalSavings, resultA.totals.finalSavings)}`,
        `\u4E09\u5E74\u540E\u5B58\u6B3E\u6BD4\u300C${nameB}\u300D${diffText(resultA.totals.finalSavings, resultB.totals.finalSavings)}`
      );
    }
    const incomeDiff = round2(resultA.totals.totalIncome - resultB.totals.totalIncome);
    if (incomeDiff !== 0) {
      const better = incomeDiff > 0 ? "routeA" : "routeB";
      const worse = incomeDiff > 0 ? "routeB" : "routeA";
      const hi = better === "routeA" ? resultA : resultB;
      const lo = better === "routeA" ? resultB : resultA;
      put(
        better,
        worse,
        `\u4E09\u5E74\u7D2F\u8BA1\u6536\u5165${diffText(hi.totals.totalIncome, lo.totals.totalIncome)}`,
        `\u4E09\u5E74\u7D2F\u8BA1\u6536\u5165${diffText(lo.totals.totalIncome, hi.totals.totalIncome)}`
      );
    }
    const expenseDiff = round2(resultA.totals.totalExpense - resultB.totals.totalExpense);
    if (expenseDiff !== 0) {
      const lower = expenseDiff > 0 ? "routeB" : "routeA";
      const higher = expenseDiff > 0 ? "routeA" : "routeB";
      const expAbs = formatCNY(Math.abs(expenseDiff));
      put(
        lower,
        higher,
        `\u4E09\u5E74\u603B\u652F\u51FA\u5C11 ${expAbs}\uFF0C\u7701\u94B1\u80FD\u529B\u66F4\u5F3A`,
        `\u4E09\u5E74\u603B\u652F\u51FA\u591A ${expAbs}`
      );
    }
    const minDiff = round2(resultA.totals.minBalance.amount - resultB.totals.minBalance.amount);
    if (minDiff !== 0) {
      const safer = minDiff > 0 ? "routeA" : "routeB";
      const riskier = minDiff > 0 ? "routeB" : "routeA";
      const s = safer === "routeA" ? resultA : resultB;
      const r = safer === "routeA" ? resultB : resultA;
      put(
        safer,
        riskier,
        `\u73B0\u91D1\u5E95\u7EBF\u66F4\u9AD8\uFF0C\u4E09\u5E74\u6700\u4F4E\u4F59\u989D ${formatCNY(s.totals.minBalance.amount)}\uFF08\u7B2C ${s.totals.minBalance.atMonth} \u6708\uFF09`,
        r.totals.minBalance.amount < 0 ? `\u7B2C ${r.totals.minBalance.atMonth} \u6708\u73B0\u91D1\u8DCC\u7834\u96F6\uFF0C\u6700\u6DF1\u7F3A\u53E3 ${formatCNY(-r.totals.minBalance.amount)}` : `\u4E09\u5E74\u6700\u4F4E\u4F59\u989D ${formatCNY(r.totals.minBalance.amount)}\uFF08\u7B2C ${r.totals.minBalance.atMonth} \u6708\uFF09`
      );
    }
    if (profileA.unemploymentMonths !== profileB.unemploymentMonths) {
      const safer = profileA.unemploymentMonths < profileB.unemploymentMonths ? "routeA" : "routeB";
      const riskier = safer === "routeA" ? "routeB" : "routeA";
      const sP = safer === "routeA" ? profileA : profileB;
      const rP = safer === "routeA" ? profileB : profileA;
      put(
        safer,
        riskier,
        `\u5931\u4E1A\u98CE\u9669\u655E\u53E3\u66F4\u5C0F\uFF08${sP.unemploymentMonths} \u4E2A\u6708\uFF09`,
        rP.unemploymentMonths > 0 ? `\u6709 ${rP.unemploymentMonths} \u4E2A\u6708\u5931\u4E1A\u671F\uFF0C\u671F\u95F4\u6536\u5165\u5F52\u96F6` : "\u5BF9\u65B9\u6709\u5931\u4E1A\u671F\u800C\u672C\u8DEF\u7EBF\u6CA1\u6709"
      );
    }
    if (profileA.negativeBalanceMonths !== profileB.negativeBalanceMonths) {
      const safer = profileA.negativeBalanceMonths < profileB.negativeBalanceMonths ? "routeA" : "routeB";
      const riskier = safer === "routeA" ? "routeB" : "routeA";
      const rP = riskier === "routeA" ? profileA : profileB;
      put(
        safer,
        riskier,
        "\u5168\u7A0B\u672A\u51FA\u73B0\uFF08\u6216\u66F4\u5C11\u51FA\u73B0\uFF09\u73B0\u91D1\u4E0D\u8DB3",
        `\u6709 ${rP.negativeBalanceMonths} \u4E2A\u6708\u73B0\u91D1\u4E0D\u8DB3\uFF0C\u6700\u65E9\u51FA\u73B0\u5728\u7B2C ${rP.firstDeficitMonth} \u6708\uFF0C\u9700\u4F9D\u8D56\u501F\u6B3E\u6216\u6D88\u8017\u50A8\u5907`
      );
    }
    return {
      resultA,
      resultB,
      differences: {
        finalSavings: saveDiff,
        totalIncome: incomeDiff,
        totalExpense: expenseDiff,
        minBalance: minDiff,
        safetyBufferMonths: bufferDiff
      },
      riskComparison: { routeA: profileA, routeB: profileB },
      prosCons
    };
  }

  // src/site/analysis.ts
  function clone(x) {
    return JSON.parse(JSON.stringify(x));
  }
  var MAX_MONTHLY = 1e7;
  var MAX_AMOUNT = 1e9;
  function formatIntCNY(n) {
    const rounded = Math.round(n);
    return `${rounded < 0 ? "-" : ""}\xA5${Math.abs(rounded).toLocaleString("zh-CN")}`;
  }
  function salarySprintIncome(route) {
    const baseM6 = simulateRoute(route).months[5].effectiveIncome;
    const base = baseM6 === 0 ? Math.max(route.monthlyIncome, 8e3) : baseM6;
    return Math.round(base * 1.15 / 100) * 100;
  }
  function upskillNextYearIncome(route) {
    const month13Income = simulateRoute(route).months[12].effectiveIncome;
    const base = month13Income === 0 ? Math.max(route.monthlyIncome, 8e3) : month13Income;
    return Math.round(base * 1.15 / 100) * 100;
  }
  function premiumIncome(value) {
    return Math.round(value * 1.15 / 100) * 100;
  }
  function applyFirstYearRhythm(base, rhythm) {
    return base.map((input) => {
      if (rhythm === "base") return structuredClone(input);
      const route = clone(input);
      const events = (route.lifeEvents ?? []).filter((event) => !event.eventId.startsWith("rhythm-"));
      route.lifeEvents = events;
      if (rhythm === "frugal") {
        const baseExpense = route.monthlyExpense;
        events.push({
          eventId: "rhythm-frugal-start",
          eventType: "rent_change",
          month: 1,
          title: "\u9996\u5E74\u4E3B\u52A8\u8282\u6D41 \u221215%",
          description: "\u7B2C\u4E00\u5E74\u4E3B\u52A8\u538B\u7F29\u65E5\u5E38\u5F00\u652F\u3002",
          financialImpact: { kind: "expense_change", newMonthlyExpense: Math.round(baseExpense * 0.85 / 50) * 50 }
        }, {
          eventId: "rhythm-frugal-end",
          eventType: "rent_change",
          month: 13,
          title: "\u8282\u6D41\u671F\u7ED3\u675F\uFF0C\u6062\u590D\u539F\u652F\u51FA",
          description: "\u7B2C\u4E00\u5E74\u8282\u594F\u9009\u62E9\u7ED3\u675F\uFF0C\u6062\u590D\u539F\u751F\u6D3B\u652F\u51FA\u3002",
          financialImpact: { kind: "expense_change", newMonthlyExpense: baseExpense }
        });
        return route;
      }
      const studyGainIncome = upskillNextYearIncome(route);
      for (const event of events) {
        if (event.month < 13) continue;
        const impact = event.financialImpact;
        if (impact.kind === "income_change" || impact.kind === "job_change") {
          impact.newMonthlyIncome = premiumIncome(impact.newMonthlyIncome);
        } else if (impact.kind === "income_resume" && impact.monthlyIncome !== null) {
          impact.monthlyIncome = premiumIncome(impact.monthlyIncome);
        } else if (impact.kind === "exam_failure" && impact.newMonthlyIncome !== void 0) {
          impact.newMonthlyIncome = premiumIncome(impact.newMonthlyIncome);
        }
      }
      events.push({
        eventId: "rhythm-study-cost",
        eventType: "major_purchase",
        month: 6,
        title: "\u7B2C 6 \u6708\u6280\u80FD\u6DF1\u9020 \xA518,000",
        description: "\u7B2C\u4E00\u5E74\u8282\u594F\u9009\u62E9\uFF1A\u4E00\u6B21\u6027\u6280\u80FD\u6DF1\u9020\u6295\u5165\u3002",
        financialImpact: { kind: "one_time_expense", amount: 18e3 }
      }, {
        eventId: "rhythm-study-gain",
        eventType: "pay_raise",
        month: 13,
        title: "\u6280\u80FD\u6DF1\u9020\u540E\u6708\u85AA +15%",
        description: "\u4EE5\u5E72\u51C0\u8DEF\u7EBF\u7B2C 13 \u6708\u771F\u5B9E\u6708\u85AA\u4E3A\u57FA\u6570\u4E0A\u8C03 15%\u3002",
        financialImpact: { kind: "income_change", newMonthlyIncome: studyGainIncome }
      });
      return route;
    });
  }
  var FIELD_LABELS = {
    routeId: "\u8DEF\u7EBF ID",
    routeName: "\u8DEF\u7EBF\u540D\u79F0",
    city: "\u57CE\u5E02",
    occupation: "\u804C\u4E1A",
    initialSavings: "\u521D\u59CB\u5B58\u6B3E",
    monthlyIncome: "\u7A0E\u540E\u6708\u85AA",
    monthlyExpense: "\u6BCF\u6708\u652F\u51FA",
    incomeGrowthRate: "\u5E74\u85AA\u6DA8\u5E45",
    savingsYieldRate: "\u7406\u8D22\u5E74\u5316",
    debtInterestRate: "\u900F\u652F\u5229\u7387",
    expenseInflationRate: "\u652F\u51FA\u901A\u80C0",
    annualBonusMonths: "\u5E74\u7EC8\u5956\u6708\u6570"
  };
  var NUMERIC_FIELDS = ["initialSavings", "monthlyIncome", "monthlyExpense", "incomeGrowthRate", "savingsYieldRate", "debtInterestRate", "expenseInflationRate", "annualBonusMonths"];
  var PERCENT_FIELDS = /* @__PURE__ */ new Set(["incomeGrowthRate", "savingsYieldRate", "debtInterestRate", "expenseInflationRate"]);
  function adaptRouteInput(base, draft) {
    const candidate = clone(base);
    const parseErrors = [];
    for (const [key, raw] of Object.entries(draft)) {
      if (!(key in FIELD_LABELS)) continue;
      if (NUMERIC_FIELDS.includes(key)) {
        if (raw === "" || raw === null || raw === void 0) {
          parseErrors.push(`\u300C${FIELD_LABELS[key] ?? key}\u300D\u4E0D\u80FD\u4E3A\u7A7A\uFF0C\u8BF7\u586B\u5199\u6570\u5B57\u3002`);
          continue;
        }
        const cleaned = typeof raw === "string" ? raw.replace(/[¥￥,\s元%]/g, "") : raw;
        const n = typeof cleaned === "number" ? cleaned : Number(cleaned);
        if (!Number.isFinite(n)) {
          parseErrors.push(`\u300C${FIELD_LABELS[key] ?? key}\u300D\u5FC5\u987B\u662F\u6570\u5B57\uFF08\u5F53\u524D\u300C${String(raw)}\u300D\u65E0\u6CD5\u89E3\u6790\uFF09\u3002`);
          continue;
        }
        candidate[key] = PERCENT_FIELDS.has(key) && typeof raw === "string" && raw.includes("%") ? n / 100 : n;
      } else if (typeof raw === "string") {
        candidate[key] = raw.trim();
      }
    }
    const v = validateRouteInput(candidate);
    const errors = [...parseErrors, ...v.errors.map(friendlyError)];
    return { input: errors.length === 0 ? candidate : null, errors, warnings: v.warnings };
  }
  function friendlyError(msg) {
    let out = msg;
    for (const [key, label] of Object.entries(FIELD_LABELS)) {
      out = out.replace(new RegExp(`\u5B57\u6BB5 ${key}`, "g"), `\u300C${label}\u300D`);
    }
    return out;
  }
  var SHOCKS = [
    { id: "freeze", label: "\u85AA\u8D44\u505C\u6DA8", hint: "\u5E74\u85AA\u6DA8\u5E45\u5F52\u96F6\uFF0C\u4E09\u5E74\u4E0D\u518D\u8C03\u85AA" },
    { id: "cost25", label: "\u652F\u51FA +25%", hint: "\u6BCF\u6708\u751F\u6D3B\u652F\u51FA \xD71.25" },
    { id: "hit30k", label: "\u7A81\u53D1 \u2212\xA530,000", hint: "\u7B2C 16 \u6708\u4E00\u6B21\u6027\u610F\u5916\u652F\u51FA" },
    { id: "gap3", label: "\u7A7A\u7A97 3 \u4E2A\u6708", hint: "\u7B2C 15\u201317 \u6708\u6C42\u804C\u7A7A\u7A97\uFF0C\u6536\u5165\u5F52\u96F6" },
    { id: "raise25", label: "\u610F\u5916\u9AD8\u85AA +25%", hint: "\u7B2C 15 \u6708\u8D77\u6708\u85AA\u4E0A\u8C03 25%" }
  ];
  function shockEvent(id, route) {
    switch (id) {
      case "hit30k":
        return {
          eventId: `shock-hit30k`,
          eventType: "medical_expense",
          month: 16,
          title: "\u7A81\u53D1\u610F\u5916\u652F\u51FA\uFF08\u538B\u529B\u6D4B\u8BD5\uFF09",
          description: "\u538B\u529B\u6D4B\u8BD5\u53E0\u52A0\uFF1A\u4E00\u6B21\u6027\u652F\u51FA \xA530,000\u3002",
          financialImpact: { kind: "one_time_expense", amount: 3e4 }
        };
      case "gap3":
        return {
          eventId: `shock-gap3`,
          eventType: "unemployment",
          month: 15,
          title: "\u6C42\u804C\u7A7A\u7A97 3 \u4E2A\u6708\uFF08\u538B\u529B\u6D4B\u8BD5\uFF09",
          description: "\u538B\u529B\u6D4B\u8BD5\u53E0\u52A0\uFF1A\u7B2C 15\u201317 \u6708\u6536\u5165\u5F52\u96F6\u3002",
          financialImpact: { kind: "income_pause", durationMonths: 3 }
        };
      case "raise25":
        return {
          eventId: `shock-raise25`,
          eventType: "pay_raise",
          month: 15,
          title: "\u610F\u5916\u9AD8\u85AA +25%\uFF08\u538B\u529B\u6D4B\u8BD5\uFF09",
          description: "\u538B\u529B\u6D4B\u8BD5\u53E0\u52A0\uFF1A\u6309\u5F53\u524D\u57FA\u6570\u4E0A\u8C03 25%\u3002",
          financialImpact: { kind: "income_change", newMonthlyIncome: Math.min(MAX_MONTHLY, round2(route.monthlyIncome * 1.25)) }
        };
      default:
        return null;
    }
  }
  function applyToRoute(base, ids) {
    const working = clone(base);
    for (const id of ids) {
      if (id === "freeze") working.incomeGrowthRate = 0;
      else if (id === "cost25") working.monthlyExpense = Math.min(MAX_MONTHLY, round2(working.monthlyExpense * 1.25));
      else {
        const ev = shockEvent(id, working);
        if (ev) {
          working.lifeEvents = [...(working.lifeEvents ?? []).filter((e) => e.eventId !== ev.eventId), ev];
        }
      }
    }
    return working;
  }
  function applyShocks(base, active) {
    const idsFor = (side) => active.filter((s) => s.target === side || s.target === "both").map((s) => s.id);
    return [applyToRoute(base[0], idsFor("A")), applyToRoute(base[1], idsFor("B"))];
  }
  function rollBlackSwan(base, rand = Math.random) {
    const income = base.monthlyIncome;
    const expense = base.monthlyExpense;
    const pool = [
      {
        event: { eventId: "swan-active", eventType: "unemployment", month: 15, title: "\u9ED1\u5929\u9E45\xB7\u9879\u76EE\u88C1\u64A4", description: "\u90E8\u95E8\u6574\u4F53\u88C1\u64A4\uFF0C\u88AB\u8FEB\u91CD\u65B0\u6C42\u804C\u3002", financialImpact: { kind: "income_pause", durationMonths: 3 } },
        announce: "\u9ED1\u5929\u9E45\u6765\u88AD\uFF1A\u7B2C 15 \u6708\u8D77\u9879\u76EE\u88C1\u64A4\uFF0C3 \u4E2A\u6708\u6536\u5165\u5F52\u96F6\u3002"
      },
      {
        event: { eventId: "swan-active", eventType: "medical_expense", month: 16, title: "\u9ED1\u5929\u9E45\xB7\u7A81\u53D1\u533B\u7597", description: "\u5BB6\u4EBA\u7A81\u53D1\u4F4F\u9662\uFF0C\u81EA\u8D39\u90E8\u5206\u4E00\u6B21\u6027\u652F\u51FA\u3002", financialImpact: { kind: "one_time_expense", amount: Math.min(MAX_AMOUNT, Math.max(15e3, round2(income * 1.5))) } },
        announce: `\u9ED1\u5929\u9E45\u6765\u88AD\uFF1A\u7B2C 16 \u6708\u7A81\u53D1\u533B\u7597\u652F\u51FA ${formatIntCNY(Math.max(15e3, round2(income * 1.5)))}\u3002`
      },
      {
        event: { eventId: "swan-active", eventType: "pay_cut", month: 17, title: "\u9ED1\u5929\u9E45\xB7\u884C\u4E1A\u964D\u85AA", description: "\u884C\u4E1A\u666F\u6C14\u4E0B\u884C\uFF0C\u516C\u53F8\u5168\u5458\u964D\u85AA 20%\u3002", financialImpact: { kind: "income_change", newMonthlyIncome: round2(income * 0.8) } },
        announce: `\u9ED1\u5929\u9E45\u6765\u88AD\uFF1A\u7B2C 17 \u6708\u8D77\u884C\u4E1A\u964D\u85AA 20%\uFF0C\u6708\u85AA\u964D\u81F3 ${formatIntCNY(round2(income * 0.8))}\u3002`
      },
      {
        event: { eventId: "swan-active", eventType: "rent_change", month: 18, title: "\u9ED1\u5929\u9E45\xB7\u623F\u79DF\u8DF3\u6DA8", description: "\u7EED\u7EA6\u65F6\u79DF\u91D1\u5927\u5E45\u4E0A\u8C03 30%\u3002", financialImpact: { kind: "expense_change", newMonthlyExpense: Math.min(MAX_MONTHLY, round2(expense * 1.3)) } },
        announce: `\u9ED1\u5929\u9E45\u6765\u88AD\uFF1A\u7B2C 18 \u6708\u8D77\u623F\u79DF\u8DF3\u6DA8\uFF0C\u6708\u652F\u51FA\u5347\u81F3 ${formatIntCNY(Math.min(MAX_MONTHLY, round2(expense * 1.3)))}\u3002`
      },
      {
        event: { eventId: "swan-active", eventType: "job_change", month: 16, title: "\u9ED1\u5929\u9E45\xB7\u730E\u5934\u6316\u89D2", description: "\u730E\u5934\u5F00\u51FA\u66F4\u9AD8\u62A5\u4EF7\uFF0C\u4F46\u5165\u804C\u524D\u6709\u7A7A\u7A97\u3002", financialImpact: { kind: "job_change", newMonthlyIncome: Math.min(MAX_MONTHLY, round2(income * 1.2)), gapMonths: 2 } },
        announce: `\u9ED1\u5929\u9E45\u6765\u88AD\uFF1A\u7B2C 16 \u6708\u88AB\u6316\u89D2\uFF0C\u7A7A\u7A97 2 \u4E2A\u6708\u540E\u6708\u85AA ${formatIntCNY(Math.min(MAX_MONTHLY, round2(income * 1.2)))}\u3002`
      },
      {
        event: { eventId: "swan-active", eventType: "major_purchase", month: 17, title: "\u9ED1\u5929\u9E45\xB7\u8BBE\u5907\u62A5\u5E9F", description: "\u8C0B\u751F\u8BBE\u5907\u610F\u5916\u62A5\u5E9F\uFF0C\u88AB\u8FEB\u91CD\u7F6E\u3002", financialImpact: { kind: "one_time_expense", amount: 2e4 } },
        announce: "\u9ED1\u5929\u9E45\u6765\u88AD\uFF1A\u7B2C 17 \u6708\u8C0B\u751F\u8BBE\u5907\u62A5\u5E9F\uFF0C\u4E00\u6B21\u6027\u652F\u51FA \xA520,000\u3002"
      },
      {
        event: { eventId: "swan-active", eventType: "pay_raise", month: 15, title: "\u9ED1\u5929\u9E45\xB7\u610F\u5916\u5956\u91D1\u8F6C\u6B63", description: "\u4E34\u65F6\u9879\u76EE\u5927\u83B7\u6210\u529F\uFF0C\u83B7\u6C38\u4E45\u52A0\u85AA 15%\u3002", financialImpact: { kind: "income_change", newMonthlyIncome: Math.min(MAX_MONTHLY, round2(income * 1.15)) } },
        announce: `\u9ED1\u5929\u9E45\u6765\u88AD\uFF08\u597D\u8FD0\uFF09\uFF1A\u7B2C 15 \u6708\u8D77\u610F\u5916\u52A0\u85AA 15%\uFF0C\u6708\u85AA ${formatIntCNY(Math.min(MAX_MONTHLY, round2(income * 1.15)))}\u3002`
      },
      {
        event: { eventId: "swan-active", eventType: "relocation", month: 18, title: "\u9ED1\u5929\u9E45\xB7\u88AB\u8FEB\u642C\u5BB6", description: "\u623F\u4E1C\u6536\u623F\uFF0C\u7D27\u6025\u642C\u5BB6\u5E76\u652F\u4ED8\u62BC\u91D1\u4E2D\u4ECB\u8D39\u3002", financialImpact: { kind: "one_time_expense", amount: Math.max(8e3, round2(expense * 1.2)) } },
        announce: `\u9ED1\u5929\u9E45\u6765\u88AD\uFF1A\u7B2C 18 \u6708\u88AB\u8FEB\u642C\u5BB6\uFF0C\u4E00\u6B21\u6027\u652F\u51FA ${formatIntCNY(Math.max(8e3, round2(expense * 1.2)))}\u3002`
      }
    ];
    const idx = Math.min(pool.length - 1, Math.floor(rand() * pool.length));
    return clone(pool[idx]);
  }
  var SURVIVAL_FLOOR = 800;
  var EVEN_THRESHOLD = 500;
  var BISECT_ROUNDS = 20;
  var yuan = (n) => formatIntCNY(Math.round(n)).replace(/\.00$/, "");
  function finalOf(route) {
    return simulateRoute(route).totals.finalSavings;
  }
  function linkedIncomeRoute(route, value) {
    const base = route.monthlyIncome;
    const delta = value - base;
    const scale = (n) => Math.min(MAX_MONTHLY, Math.round((base > 0 ? n * (value / base) : n + delta) / 100) * 100);
    const lifeEvents = clone(route.lifeEvents ?? []);
    for (const e of lifeEvents) {
      const imp = e.financialImpact;
      if (imp.kind === "income_change" || imp.kind === "job_change") imp.newMonthlyIncome = scale(imp.newMonthlyIncome);
      else if (imp.kind === "income_resume" && imp.monthlyIncome !== null) imp.monthlyIncome = scale(imp.monthlyIncome);
      else if (imp.kind === "exam_prep") imp.monthlyIncome = scale(imp.monthlyIncome);
      else if (imp.kind === "exam_failure" && imp.newMonthlyIncome !== void 0) imp.newMonthlyIncome = scale(imp.newMonthlyIncome);
    }
    return { ...route, monthlyIncome: value, lifeEvents };
  }
  function lastIncomeEvent(route) {
    const overrides = (route.lifeEvents ?? []).filter((e) => e.financialImpact.kind === "income_change" || e.financialImpact.kind === "job_change" || e.financialImpact.kind === "income_resume" && e.financialImpact.monthlyIncome !== null || e.financialImpact.kind === "exam_prep" || e.financialImpact.kind === "exam_failure" && e.financialImpact.newMonthlyIncome !== void 0);
    if (overrides.length === 0) return null;
    return overrides.reduce((a, b) => b.month >= a.month ? b : a);
  }
  function linkedEventIncome(route, ev, value) {
    const scaled = linkedIncomeRoute(route, value).lifeEvents?.find((e) => e.eventId === ev.eventId);
    const imp = scaled?.financialImpact;
    if (!imp) return value;
    if (imp.kind === "income_change" || imp.kind === "job_change") return imp.newMonthlyIncome;
    if (imp.kind === "income_resume") return imp.monthlyIncome ?? value;
    if (imp.kind === "exam_prep") return imp.monthlyIncome;
    if (imp.kind === "exam_failure") return imp.newMonthlyIncome ?? value;
    return value;
  }
  function findCatchUp(loser, winner) {
    const target = finalOf(winner);
    const loserFinal = finalOf(loser);
    const gap = round2(target - loserFinal);
    if (Math.abs(gap) < EVEN_THRESHOLD) {
      const msg = "\u65D7\u9F13\u76F8\u5F53\uFF0C\u65E0\u9700\u8FFD\u8D76\uFF1A\u4E24\u6761\u822A\u7EBF\u4E09\u5E74\u672B\u5B58\u6B3E\u5DEE\u989D\u4E0D\u8DB3 \xA5500\u3002";
      return {
        status: "even",
        gap,
        income: { status: "even", current: loser.monthlyIncome, required: null, message: msg },
        expense: { status: "even", current: loser.monthlyExpense, required: null, message: msg },
        reverse: null
      };
    }
    const incomeCur = loser.monthlyIncome;
    const linkedFinal = (v) => finalOf(linkedIncomeRoute(loser, v));
    let incomeSide;
    const hiBound = Math.min(MAX_MONTHLY, Math.max(incomeCur * 10, winner.monthlyIncome * 3, 2e5));
    if (linkedFinal(hiBound) < target) {
      incomeSide = { status: "unreachable", current: incomeCur, required: null, message: `\u5373\u4F7F\u8D77\u59CB\u6708\u85AA\u4E0E\u540E\u671F\u4E8B\u4EF6\u6708\u85AA\u540C\u6B65\u63D0\u5230 ${yuan(hiBound)}\uFF08\u5408\u7406\u4E0A\u9650\uFF09\uFF0C36 \u4E2A\u6708\u672B\u4ECD\u65E0\u6CD5\u8FFD\u5E73\u2014\u2014\u5DEE\u8DDD\u5DF2\u8D85\u51FA\u52A0\u85AA\u6760\u6746\u7684\u91CF\u7EA7\u3002` };
    } else {
      let lo = incomeCur;
      let hi = hiBound;
      for (let i = 0; i < BISECT_ROUNDS; i++) {
        const mid = (lo + hi) / 2;
        if (linkedFinal(mid) >= target) hi = mid;
        else lo = mid;
      }
      let required = Math.round(hi / 100) * 100;
      if (linkedFinal(required) < target) required += 100;
      const late = lastIncomeEvent(loser);
      const linkNote = late ? `\uFF0C\u4E14\u300C${late.title}\u300D\u751F\u6548\u540E\u6708\u85AA\u8054\u52A8\u63D0\u81F3 ${yuan(linkedEventIncome(loser, late, required))}` : "";
      incomeSide = { status: "ok", current: incomeCur, required, message: `\u8D77\u59CB\u6708\u85AA\u81F3\u5C11\u63D0\u5230 ${yuan(required)}\uFF08\u5F53\u524D ${yuan(incomeCur)}\uFF0C+${yuan(required - incomeCur)}\uFF09${linkNote}\uFF0C36 \u4E2A\u6708\u672B\u65B9\u53EF\u8FFD\u5E73\u3002` };
    }
    const expenseCur = loser.monthlyExpense;
    const floorFinal = finalOf({ ...loser, monthlyExpense: SURVIVAL_FLOOR });
    let expenseSide;
    let reverse = null;
    if (floorFinal >= target) {
      let lo = 0;
      let hi = expenseCur;
      for (let i = 0; i < BISECT_ROUNDS; i++) {
        const mid = (lo + hi) / 2;
        if (finalOf({ ...loser, monthlyExpense: mid }) >= target) lo = mid;
        else hi = mid;
      }
      let required = Math.round(lo / 100) * 100;
      if (required > 0 && finalOf({ ...loser, monthlyExpense: required }) < target) required -= 100;
      expenseSide = { status: "ok", current: expenseCur, required, message: `\u6BCF\u6708\u652F\u51FA\u81F3\u5C11\u538B\u5230 ${yuan(required)}\uFF08\u5F53\u524D ${yuan(expenseCur)}\uFF0C\u2212${yuan(expenseCur - required)}\uFF09\uFF0C36 \u4E2A\u6708\u672B\u5373\u53EF\u8FFD\u5E73\u3002` };
    } else {
      let lo = 0;
      let hi = expenseCur;
      for (let i = 0; i < BISECT_ROUNDS; i++) {
        const mid = (lo + hi) / 2;
        if (finalOf({ ...loser, monthlyExpense: mid }) >= target) lo = mid;
        else hi = mid;
      }
      let required = Math.round(lo / 100) * 100;
      if (required > 0 && finalOf({ ...loser, monthlyExpense: required }) < target) required -= 100;
      expenseSide = { status: "below_floor", current: expenseCur, required, message: `\u9700\u628A\u6708\u652F\u51FA\u538B\u5230 ${yuan(required)} \u624D\u80FD\u8FFD\u5E73\uFF0C\u4F4E\u4E8E\u751F\u5B58\u5E95\u7EBF ${yuan(SURVIVAL_FLOOR)}/\u6708\uFF0C\u4E0D\u53EF\u884C\u3002` };
      const winnerCur = winner.monthlyIncome;
      let rlo = 0;
      let rhi = winnerCur;
      if (finalOf(linkedIncomeRoute(winner, 0)) <= loserFinal) {
        for (let i = 0; i < BISECT_ROUNDS; i++) {
          const mid = (rlo + rhi) / 2;
          if (finalOf(linkedIncomeRoute(winner, mid)) <= loserFinal) rlo = mid;
          else rhi = mid;
        }
      }
      let guard = Math.round(rlo / 100) * 100;
      if (finalOf(linkedIncomeRoute(winner, guard)) < loserFinal) guard += 100;
      reverse = {
        guard,
        current: winnerCur,
        winnerName: winner.routeName,
        message: `\u82E5\u300C${winner.routeName}\u300D\u8D77\u59CB\u6708\u85AA\u964D\u81F3 ${yuan(guard)} \u4EE5\u4E0B\uFF08\u5F53\u524D ${yuan(winnerCur)}\uFF09\uFF0C3 \u5E74\u672B\u5B58\u6B3E\u5C06\u88AB\u300C${loser.routeName}\u300D\u53CD\u8D85\u3002`
      };
    }
    const status = incomeSide.status === "ok" || expenseSide.status === "ok" ? "ok" : incomeSide.status === "below_floor" || expenseSide.status === "below_floor" ? "below_floor" : "unreachable";
    return { status, gap, income: incomeSide, expense: expenseSide, reverse };
  }
  function dangerOf(result, monthlyExpense) {
    const { amount, atMonth } = result.totals.minBalance;
    const rec = result.months[atMonth - 1];
    const events = result.eventTimeline.filter((e) => e.month === atMonth).map((e) => e.title);
    const broke = amount < 0;
    const ample = amount >= 3 * monthlyExpense;
    const message = broke ? `\u300C${result.routeName}\u300D\u7B2C ${atMonth} \u6708\u8D44\u91D1\u65AD\u88C2\uFF0C\u7F3A\u53E3 ${formatIntCNY(-amount)}${events.length ? `\uFF08\u5F53\u6708\u4E8B\u4EF6\uFF1A${events.join("\u3001")}\uFF09` : ""}\u3002` : ample ? `\u300C${result.routeName}\u300D\u8D44\u91D1\u6700\u4F4E\u70B9\u5728\u7B2C ${atMonth} \u6708\uFF0C\u4FDD\u6301\u5728 ${formatIntCNY(amount)}\uFF08\u5168\u7A0B\u5145\u88D5\uFF09${events.length ? `\uFF08\u5F53\u6708\u4E8B\u4EF6\uFF1A${events.join("\u3001")}\uFF09` : ""}\u3002` : `\u300C${result.routeName}\u300D\u8D44\u91D1\u6700\u4F4E\u70B9\u5728\u7B2C ${atMonth} \u6708\uFF0C\u4EC5\u4F59 ${formatIntCNY(amount)}${events.length ? `\uFF08\u5F53\u6708\u4E8B\u4EF6\uFF1A${events.join("\u3001")}\uFF09` : ""}\u3002`;
    return { routeName: result.routeName, month: atMonth, amount, broke, events: events.length ? events : rec?.majorExpenseLabels ?? [], message };
  }
  function verdictOf(cmp) {
    const a = cmp.resultA;
    const b = cmp.resultB;
    const d = cmp.differences.finalSavings;
    const winner = d >= 0 ? a : b;
    const loser = d >= 0 ? b : a;
    const abs = Math.abs(d);
    const scale = Math.max(Math.abs(a.totals.finalSavings), Math.abs(b.totals.finalSavings), 1);
    const headline = abs < EVEN_THRESHOLD ? `\u4E24\u6761\u822A\u7EBF\u4E09\u5E74\u672B\u5B58\u6B3E\u65D7\u9F13\u76F8\u5F53\uFF08\u5DEE\u989D ${formatIntCNY(abs)}\uFF09\uFF0C\u80DC\u8D1F\u624B\u5728\u98CE\u9669\u4E0E\u751F\u6D3B\u8D28\u91CF\u3002` : `\u4E09\u5E74\u540E\u300C${winner.routeName}\u300D\u9886\u5148 ${formatIntCNY(abs)}\uFF1B\u73B0\u91D1\u5E95\u7EBF ${formatIntCNY(winner.totals.minBalance.amount)}\uFF08\u7B2C ${winner.totals.minBalance.atMonth} \u6708\uFF09\uFF0C\u5B89\u5168\u7F13\u51B2 ${winner.safetyBufferMonths === null ? "\u2014" : `${winner.safetyBufferMonths} \u4E2A\u6708`}\u3002`;
    const winnerProfile = d >= 0 ? cmp.riskComparison.routeA : cmp.riskComparison.routeB;
    let stamp;
    if (abs < EVEN_THRESHOLD || abs / scale < 0.05) stamp = "\u65D7\u9F13\u76F8\u5F53";
    else if (winnerProfile.negativeBalanceMonths > 0) stamp = "\u7834\u6D6A\u9669\u80DC";
    else if (winner.safetyBufferMonths !== null && winner.safetyBufferMonths < 3) stamp = "\u9669\u4E2D\u6C42\u8FDB";
    else stamp = "\u7A33\u5065\u8FDC\u822A";
    const mk = (mine, other, diffSign) => {
      const gained = [];
      const gaveUp = [];
      const sd = cmp.differences.finalSavings * diffSign;
      const id = cmp.differences.totalIncome * diffSign;
      const ed = cmp.differences.totalExpense * diffSign;
      const md = cmp.differences.minBalance * diffSign;
      if (sd > 0) gained.push(`\u4E09\u5E74\u672B\u5B58\u6B3E\u591A ${formatIntCNY(sd)}`);
      else if (sd < 0) gaveUp.push(`\u4E09\u5E74\u672B\u5B58\u6B3E\u5C11 ${formatIntCNY(-sd)}`);
      if (id > 0) gained.push(`\u7D2F\u8BA1\u6536\u5165\u591A ${formatIntCNY(id)}`);
      else if (id < 0) gaveUp.push(`\u7D2F\u8BA1\u6536\u5165\u5C11 ${formatIntCNY(-id)}`);
      if (ed < 0) gained.push(`\u603B\u652F\u51FA\u5C11 ${formatIntCNY(-ed)}\uFF0C\u7701\u94B1\u80FD\u529B\u66F4\u5F3A`);
      else if (ed > 0) gaveUp.push(`\u603B\u652F\u51FA\u591A ${formatIntCNY(ed)}`);
      if (md > 0) gained.push(`\u73B0\u91D1\u5E95\u7EBF\u66F4\u9AD8\uFF08\u6700\u4F4E ${formatIntCNY(mine.totals.minBalance.amount)}\uFF09`);
      else if (md < 0) gaveUp.push(`\u73B0\u91D1\u5E95\u7EBF\u66F4\u4F4E\uFF08${formatIntCNY(mine.totals.minBalance.amount)} \xB7 \u7B2C${mine.totals.minBalance.atMonth}\u6708\uFF09`);
      if (mine.safetyBufferMonths !== null && other.safetyBufferMonths !== null) {
        const bd = round2(mine.safetyBufferMonths - other.safetyBufferMonths);
        if (bd > 0) gained.push(`\u5B89\u5168\u7F13\u51B2\u957F ${bd} \u4E2A\u6708`);
        else if (bd < 0) gaveUp.push(`\u5B89\u5168\u7F13\u51B2\u77ED ${-bd} \u4E2A\u6708`);
      }
      if (gained.length === 0) gained.push("\u8D26\u9762\u6301\u5E73\uFF0C\u6362\u6765\u7684\u662F\u53E6\u4E00\u79CD\u751F\u6D3B\u8282\u594F");
      if (gaveUp.length === 0) gaveUp.push("\u8D26\u9762\u4E0A\u6CA1\u6709\u660E\u663E\u8BA9\u6B65");
      return { gained, gaveUp };
    };
    return {
      headline,
      stamp,
      winnerName: abs < EVEN_THRESHOLD ? "\u5E76\u822A\u540C\u6E21" : winner.routeName,
      danger: [dangerOf(a, a.monthlyExpense), dangerOf(b, b.monthlyExpense)],
      opportunity: { a: mk(a, b, 1), b: mk(b, a, -1) }
    };
  }
  function fullDiagnosis(cmp, effective) {
    const v = verdictOf(cmp);
    const d = cmp.differences.finalSavings;
    if (Math.abs(d) < EVEN_THRESHOLD) return { verdict: v, catchUp: findCatchUp(effective[1], effective[0]) };
    const loserIdx = d > 0 ? 1 : 0;
    const winnerIdx = d > 0 ? 0 : 1;
    return { verdict: v, catchUp: findCatchUp(effective[loserIdx], effective[winnerIdx]) };
  }
  function activeShockSummary(shocks, swan) {
    const target = (t) => t === "both" ? "A+B" : t;
    return [
      ...shocks.map((s) => `${SHOCKS.find((x) => x.id === s.id)?.label ?? s.id} \xB7 ${target(s.target)}`),
      ...swan ? [`\u9ED1\u5929\u9E45 \xB7 ${target(swan.target)}`] : []
    ].join("\u3001");
  }
  if (typeof globalThis !== "undefined") {
    globalThis.OneDecisionAnalysis = {
      adaptRouteInput,
      SHOCKS,
      applyShocks,
      rollBlackSwan,
      findCatchUp,
      linkedIncomeRoute,
      verdictOf,
      fullDiagnosis,
      formatIntCNY,
      salarySprintIncome,
      upskillNextYearIncome,
      applyFirstYearRhythm,
      SURVIVAL_FLOOR,
      compareRoutes,
      activeShockSummary
    };
  }

  // src/site/store.ts
  function clone2(x) {
    return JSON.parse(JSON.stringify(x));
  }
  var VoyageStore = class {
    constructor(base) {
      this._rhythm = "base";
      this._shocks = [];
      this._swan = null;
      this._listeners = [];
      this._base = clone2(base);
      this._initial = clone2(base);
      this._snap = this.compute();
    }
    get snapshot() {
      return this._snap;
    }
    get isDirty() {
      return this._rhythm !== "base" || this._shocks.length > 0 || this._swan !== null || JSON.stringify(this._base) !== JSON.stringify(this._initial);
    }
    subscribe(fn) {
      this._listeners.push(fn);
      return () => {
        this._listeners = this._listeners.filter((x) => x !== fn);
      };
    }
    compute() {
      const effective = applyShocks(applyFirstYearRhythm(this._base, this._rhythm), this._shocks);
      if (this._swan) {
        for (const i of [0, 1]) {
          const side = i === 0 ? "A" : "B";
          if (this._swan.target === side || this._swan.target === "both") {
            const ev = clone2(this._swan.outcome.event);
            effective[i].lifeEvents = [...(effective[i].lifeEvents ?? []).filter((e) => e.eventId !== ev.eventId), ev];
          }
        }
      }
      const results = [null, null];
      let error = null;
      try {
        results[0] = simulateRoute(effective[0]);
        results[1] = simulateRoute(effective[1]);
      } catch (err) {
        error = err instanceof Error ? err.message : String(err);
      }
      const comparison = results[0] && results[1] ? compareRoutes(effective[0], effective[1]) : null;
      return {
        base: clone2(this._base),
        rhythm: this._rhythm,
        effective,
        results,
        comparison,
        shocks: this._shocks.map((s) => ({ ...s })),
        swan: this._swan ? clone2(this._swan) : null,
        error
      };
    }
    emit(source) {
      this._snap = this.compute();
      for (const fn of this._listeners) fn(this._snap, source);
    }
    setBase(side, route, source) {
      this._base[side] = clone2(route);
      this.emit(source);
    }
    setRhythm(rhythm, source) {
      if (rhythm === this._rhythm) return;
      this._rhythm = rhythm;
      this.emit(source);
    }
    applyPreset(routes, source) {
      this._initial = clone2(routes);
      this._base = clone2(routes);
      this._rhythm = "base";
      this._shocks = [];
      this._swan = null;
      this.emit(source);
    }
    toggleShock(id, target, source) {
      if (!SHOCKS.some((s) => s.id === id)) return;
      const idx = this._shocks.findIndex((s) => s.id === id && s.target === target);
      if (idx >= 0) this._shocks.splice(idx, 1);
      else this._shocks.push({ id, target });
      this.emit(source);
    }
    isShockActive(id, target) {
      return this._shocks.some((s) => s.id === id && s.target === target);
    }
    /** 恢复风平浪静：清空全部压力旗与黑天鹅。 */
    clearShocks(source) {
      if (this._shocks.length === 0 && !this._swan) return;
      this._shocks = [];
      this._swan = null;
      this.emit(source);
    }
    /** 掷一枚黑天鹅（同时只保留一枚）；金额按受影响侧当前基数计算。 */
    rollSwan(target, source, rand = Math.random) {
      const ref = target === "B" ? this._base[1] : this._base[0];
      const outcome = rollBlackSwan(ref, rand);
      this._swan = { target, outcome };
      this.emit(source);
      return outcome;
    }
    undoSwan(source) {
      if (!this._swan) return;
      this._swan = null;
      this.emit(source);
    }
    reset(source) {
      this.applyPreset(this._initial, source);
    }
    /** 实时预演战报：三年存款差额 + 双方现金底线。 */
    previewLine() {
      const s = this._snap;
      if (!s.comparison) return s.error ?? "\u8F93\u5165\u5F85\u5B8C\u5584\u2026";
      const d = s.comparison.differences.finalSavings;
      const a = s.comparison.resultA.totals.minBalance;
      const b = s.comparison.resultB.totals.minBalance;
      const lead = Math.abs(d) < 500 ? "\u4E24\u6761\u822A\u7EBF\u65D7\u9F13\u76F8\u5F53" : `\u300C${d > 0 ? s.base[0].routeName : s.base[1].routeName}\u300D\u9886\u5148 ${formatCNY(Math.abs(d))}`;
      return `${lead} \xB7 \u73B0\u91D1\u5E95\u7EBF A ${formatCNY(a.amount)} / B ${formatCNY(b.amount)}`;
    }
  };
  if (typeof globalThis !== "undefined") {
    globalThis.OneDecisionStore = { VoyageStore };
  }
  return __toCommonJS(store_exports);
})();
