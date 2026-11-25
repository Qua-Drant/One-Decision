"use strict";
(() => {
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
  function effectiveIncomeAt(route, month, unemployed) {
    if (unemployed) return 0;
    const raisesApplied = Math.floor((month - 1) / RAISE_INTERVAL_MONTHS);
    return route.monthlyIncome * Math.pow(1 + route.incomeGrowthRate, raisesApplied);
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

  // src/examples.ts
  var EXAMPLE_ROUTES = [
    {
      routeId: "route-a",
      routeName: "\u6DF1\u5733\xB7\u4E92\u8054\u7F51\u4EA7\u54C1\u7ECF\u7406",
      city: "\u6DF1\u5733",
      occupation: "\u4E92\u8054\u7F51\u4EA7\u54C1\u7ECF\u7406",
      initialSavings: 8e4,
      monthlyIncome: 22e3,
      monthlyExpense: 12e3,
      incomeGrowthRate: 0.08,
      unemploymentEvents: [],
      majorExpenses: [],
      lifeEvents: [
        {
          eventId: "a-promotion-6",
          eventType: "promotion",
          month: 6,
          title: "\u664B\u5347\u9AD8\u7EA7\u4EA7\u54C1\u7ECF\u7406\uFF08\u865A\u6784\uFF09",
          description: "\u7EE9\u6548\u8FBE\u6807\u540E\u664B\u5347\uFF0C\u6708\u6536\u5165\u4E0A\u8C03\u3002",
          financialImpact: { kind: "income_change", newMonthlyIncome: 26e3 },
          parameters: { note: "\u865A\u6784\u6F14\u793A\u60C5\u666F" }
        },
        {
          eventId: "a-jobchange-18",
          eventType: "job_change",
          month: 18,
          title: "\u8DF3\u69FD\u5230\u65B0\u516C\u53F8\uFF08\u865A\u6784\uFF09",
          description: "\u63A5\u53D7\u66F4\u9AD8\u62A5\u4EF7\uFF0C\u4F46\u5165\u804C\u524D\u6709 2 \u4E2A\u6708\u6C42\u804C\u7A7A\u7A97\u3002",
          financialImpact: { kind: "job_change", newMonthlyIncome: 3e4, gapMonths: 2 },
          parameters: { employer: "\u865A\u6784\u516C\u53F8" }
        },
        {
          eventId: "a-medical-24",
          eventType: "medical_expense",
          month: 24,
          title: "\u7A81\u53D1\u533B\u7597\u652F\u51FA\uFF08\u865A\u6784\uFF09",
          description: "\u4E00\u6B21\u6027\u4F4F\u9662\u81EA\u8D39\u90E8\u5206\u3002",
          financialImpact: { kind: "one_time_expense", amount: 15e3 }
        },
        {
          eventId: "a-rent-30",
          eventType: "rent_change",
          month: 30,
          title: "\u6362\u79DF\u66F4\u5927\u4F4F\u623F\uFF08\u865A\u6784\uFF09",
          description: "\u79DF\u91D1\u4E0A\u8C03\uFF0C\u540E\u7EED\u6BCF\u6708\u751F\u6D3B\u652F\u51FA\u589E\u52A0\u3002",
          financialImpact: { kind: "expense_change", newMonthlyExpense: 13500 }
        }
      ]
    },
    {
      routeId: "route-b",
      routeName: "\u5E7F\u5DDE\xB7\u8003\u516C\u8DEF\u7EBF",
      city: "\u5E7F\u5DDE",
      occupation: "\u516C\u52A1\u5458\u5907\u8003",
      initialSavings: 6e4,
      monthlyIncome: 9e3,
      monthlyExpense: 7e3,
      incomeGrowthRate: 0.03,
      unemploymentEvents: [],
      majorExpenses: [],
      lifeEvents: [
        {
          eventId: "b-migrate-1",
          eventType: "city_migration",
          month: 1,
          title: "\u4ECE\u6DF1\u5733\u642C\u56DE\u5E7F\u5DDE\uFF08\u865A\u6784\uFF09",
          description: "\u4E00\u6B21\u6027\u642C\u8FC1\u5B89\u7F6E\u8D39\u7528\uFF0C\u6B64\u540E\u6309\u5E7F\u5DDE\u751F\u6D3B\u6210\u672C\u6A21\u62DF\u3002",
          financialImpact: { kind: "expense_change", newMonthlyExpense: 5500, oneTimeCost: 8e3 },
          parameters: { newCity: "\u5E7F\u5DDE" }
        },
        {
          eventId: "b-prep-2",
          eventType: "civil_prep",
          month: 2,
          title: "\u8F9E\u804C\u5168\u804C\u5907\u8003\u516C\u52A1\u5458\uFF08\u865A\u6784\uFF09",
          description: "\u5907\u8003\u671F\u65E0\u5DE5\u8D44\u6536\u5165\uFF08\u7528\u6237\u8BBE\u5B9A\uFF09\uFF0C\u6BCF\u6708\u5907\u8003\u6210\u672C 1500 \u5143\u3002",
          financialImpact: { kind: "exam_prep", monthlyIncome: 0, prepCostPerMonth: 1500 },
          parameters: { target: "\u865A\u6784\u5C97\u4F4D" }
        },
        {
          eventId: "b-success-14",
          eventType: "civil_success",
          month: 14,
          title: "\u8003\u516C\u6210\u529F\u5165\u804C\uFF08\u865A\u6784\uFF09",
          description: "\u60C5\u666F\u8BBE\u5B9A\u4E3A\u6210\u529F\u4E0A\u5CB8\uFF0C\u5F00\u59CB\u516C\u52A1\u5458\u9636\u6BB5\u3002",
          financialImpact: { kind: "income_change", newMonthlyIncome: 8500 }
        },
        {
          eventId: "b-raise-20",
          eventType: "pay_raise",
          month: 20,
          title: "\u804C\u7EA7\u664B\u5347\u52A0\u85AA\uFF08\u865A\u6784\uFF09",
          description: "\u804C\u7EA7\u5E76\u884C\u8C03\u6574\uFF0C\u6708\u6536\u5165\u4E0A\u8C03\u3002",
          financialImpact: { kind: "income_change", newMonthlyIncome: 9500 }
        },
        {
          eventId: "b-car-28",
          eventType: "major_purchase",
          month: 28,
          title: "\u8D2D\u8F66\uFF08\u865A\u6784\uFF09",
          description: "\u4E00\u6B21\u6027\u5927\u989D\u6D88\u8D39\u3002",
          financialImpact: { kind: "one_time_expense", amount: 3e4 }
        }
      ]
    }
  ];

  // src/whatif.ts
  var WHATIF_PARAMETERS = ["initialSavings", "monthlyIncome", "monthlyExpense", "incomeGrowthRate"];
  var WHATIF_PARAMETER_LABELS = {
    initialSavings: "\u521D\u59CB\u5B58\u6B3E",
    monthlyIncome: "\u7A0E\u540E\u6708\u6536\u5165",
    monthlyExpense: "\u6BCF\u6708\u751F\u6D3B\u652F\u51FA",
    incomeGrowthRate: "\u9884\u671F\u6536\u5165\u589E\u957F\u7387"
  };
  var WhatIfError = class extends Error {
    constructor(message) {
      super(message);
      this.name = "WhatIfError";
    }
  };
  function clone(x) {
    return JSON.parse(JSON.stringify(x));
  }
  function canonicalJson(x) {
    if (x === null || typeof x !== "object") return JSON.stringify(x) ?? "null";
    if (Array.isArray(x)) return `[${x.map(canonicalJson).join(",")}]`;
    const obj = x;
    const keys = Object.keys(obj).filter((k) => obj[k] !== void 0).sort();
    return `{${keys.map((k) => `${JSON.stringify(k)}:${canonicalJson(obj[k])}`).join(",")}}`;
  }
  var branchSeq = 0;
  function nextBranchId() {
    branchSeq += 1;
    return `branch-${Date.now().toString(36)}-${branchSeq}`;
  }
  function isFiniteNumber2(x) {
    return typeof x === "number" && Number.isFinite(x);
  }
  function editableEventsOf(route) {
    return clone([...normalizeLegacyEvents(route), ...route.lifeEvents ?? []]);
  }
  function buildBranchInput(baseRoute, spec, branchId) {
    assertValidRouteInput(baseRoute);
    if (typeof branchId !== "string" || branchId.trim() === "") {
      throw new WhatIfError("branchId \u5FC5\u987B\u662F\u975E\u7A7A\u5B57\u7B26\u4E32\u3002");
    }
    if (!spec || typeof spec.branchName !== "string" || spec.branchName.trim() === "") {
      throw new WhatIfError("\u5206\u652F\u540D\u79F0\uFF08branchName\uFF09\u5FC5\u987B\u662F\u975E\u7A7A\u5B57\u7B26\u4E32\u3002");
    }
    if (spec.description !== void 0 && typeof spec.description !== "string") {
      throw new WhatIfError("\u5206\u652F\u63CF\u8FF0\uFF08description\uFF09\u5FC5\u987B\u662F\u5B57\u7B26\u4E32\u3002");
    }
    const base = baseRoute;
    const working = clone(base);
    working.lifeEvents = editableEventsOf(base);
    working.unemploymentEvents = [];
    working.majorExpenses = [];
    const modifiedParameters = [];
    for (const pc of spec.parameterChanges ?? []) {
      if (!pc || !WHATIF_PARAMETERS.includes(pc.parameter)) {
        throw new WhatIfError(`\u4E0D\u652F\u6301\u4FEE\u6539\u7684\u53C2\u6570\u300C${String(pc?.parameter)}\u300D\uFF0C\u53EF\u9009\uFF1A${WHATIF_PARAMETERS.join(" / ")}\u3002`);
      }
      if (!isFiniteNumber2(pc.value)) {
        throw new WhatIfError(`\u53C2\u6570 ${pc.parameter} \u7684\u65B0\u503C\u5FC5\u987B\u662F\u6709\u9650\u6570\u5B57\u3002`);
      }
      const before = working[pc.parameter];
      if (pc.value !== before) {
        working[pc.parameter] = pc.value;
        modifiedParameters.push({ parameter: pc.parameter, before, after: pc.value });
      }
    }
    const modifiedEvents = [];
    const events = working.lifeEvents;
    for (const change of spec.eventChanges ?? []) {
      if (!change || change.op !== "add" && change.op !== "modify" && change.op !== "remove") {
        throw new WhatIfError("\u4E8B\u4EF6\u4FEE\u6539\u7684 op \u5FC5\u987B\u662F add / modify / remove\u3002");
      }
      if (change.op === "add") {
        const e = change.event;
        if (!e || typeof e.eventId !== "string" || e.eventId.trim() === "") {
          throw new WhatIfError("\u65B0\u589E\u4E8B\u4EF6\u5FC5\u987B\u643A\u5E26\u975E\u7A7A eventId\u3002");
        }
        if (events.some((x) => x.eventId === e.eventId)) {
          throw new WhatIfError(`\u65B0\u589E\u4E8B\u4EF6\u7684 eventId\u300C${e.eventId}\u300D\u4E0E\u539F\u8DEF\u7EBF\u4E8B\u4EF6\u91CD\u590D\u3002`);
        }
        events.push(clone(e));
        modifiedEvents.push({ op: "add", eventId: e.eventId, after: clone(e) });
      } else if (change.op === "modify") {
        const i = events.findIndex((x) => x.eventId === change.eventId);
        if (i < 0) {
          throw new WhatIfError(`\u627E\u4E0D\u5230\u8981\u4FEE\u6539\u7684\u4E8B\u4EF6\u300C${change.eventId}\u300D\uFF0C\u5B83\u4E0D\u5728\u539F\u8DEF\u7EBF\u4E2D\u3002`);
        }
        if (!change.event || typeof change.event !== "object") {
          throw new WhatIfError(`\u4FEE\u6539\u4E8B\u4EF6\u300C${change.eventId}\u300D\u5FC5\u987B\u63D0\u4F9B\u5B8C\u6574\u7684\u4E8B\u4EF6\u5BF9\u8C61\u3002`);
        }
        const before = clone(events[i]);
        const after = { ...clone(change.event), eventId: change.eventId };
        events[i] = after;
        modifiedEvents.push({ op: "modify", eventId: change.eventId, before, after: clone(after) });
      } else {
        const i = events.findIndex((x) => x.eventId === change.eventId);
        if (i < 0) {
          throw new WhatIfError(`\u627E\u4E0D\u5230\u8981\u5220\u9664\u7684\u4E8B\u4EF6\u300C${change.eventId}\u300D\uFF0C\u5B83\u4E0D\u5728\u539F\u8DEF\u7EBF\u4E2D\u3002`);
        }
        const before = clone(events[i]);
        events.splice(i, 1);
        modifiedEvents.push({ op: "remove", eventId: change.eventId, before });
      }
    }
    working.routeId = branchId;
    working.routeName = spec.branchName;
    assertValidRouteInput(working);
    return { input: working, modifiedParameters, modifiedEvents };
  }
  function createScenarioBranch(baseRoute, spec, options) {
    assertValidRouteInput(baseRoute);
    const branchId = options?.branchId ?? nextBranchId();
    const built = buildBranchInput(baseRoute, spec, branchId);
    const simulationResult = simulateRoute(built.input);
    return clone({
      branchId,
      parentScenarioId: baseRoute.routeId,
      baseScenarioId: baseRoute.routeId,
      branchName: spec.branchName,
      description: spec.description ?? "",
      createdAt: options?.createdAt ?? (/* @__PURE__ */ new Date()).toISOString(),
      baseRouteInput: clone(baseRoute),
      routeInput: built.input,
      modifiedParameters: built.modifiedParameters,
      modifiedEvents: built.modifiedEvents,
      simulationResult
    });
  }
  function firstDivergenceMonth(a, b) {
    for (let i = 0; i < a.months.length && i < b.months.length; i++) {
      if (canonicalJson(a.months[i]) !== canonicalJson(b.months[i])) return i + 1;
    }
    return null;
  }
  function compareScenarioBranch(branch) {
    const comparison = compareRoutes(branch.baseRouteInput, branch.routeInput);
    return {
      comparison,
      firstDivergenceMonth: firstDivergenceMonth(comparison.resultA, comparison.resultB)
    };
  }
  function diffEvents(baseEvents, editedEvents) {
    const baseById = new Map(baseEvents.map((e) => [e.eventId, e]));
    const editedIds = new Set(editedEvents.map((e) => e.eventId));
    const out = [];
    for (const e of editedEvents) {
      const before = baseById.get(e.eventId);
      if (!before) out.push({ op: "add", event: clone(e) });
      else if (canonicalJson(before) !== canonicalJson(e)) out.push({ op: "modify", eventId: e.eventId, event: clone(e) });
    }
    for (const e of baseEvents) {
      if (!editedIds.has(e.eventId)) out.push({ op: "remove", eventId: e.eventId });
    }
    return out;
  }
  function describeBranchChanges(branch) {
    const out = [];
    for (const p of branch.modifiedParameters) {
      const fmt = (v) => p.parameter === "incomeGrowthRate" ? `${Math.round(v * 1e3) / 10}%/\u5E74` : formatCNY(v);
      out.push(`${WHATIF_PARAMETER_LABELS[p.parameter]}\uFF1A${fmt(p.before)} \u2192 ${fmt(p.after)}\uFF08\u5168\u5C40\u53C2\u6570\uFF0C\u81EA\u7B2C 1 \u6708\u91CD\u65B0\u8BA1\u7B97\uFF09`);
    }
    for (const e of branch.modifiedEvents) {
      if (e.op === "add" && e.after) {
        out.push(`\u7B2C ${e.after.month} \u6708\u65B0\u589E\u4E8B\u4EF6\u300C${e.after.title}\u300D`);
      } else if (e.op === "remove" && e.before) {
        out.push(`\u5220\u9664\u539F\u7B2C ${e.before.month} \u6708\u4E8B\u4EF6\u300C${e.before.title}\u300D`);
      } else if (e.op === "modify" && e.before && e.after) {
        const moved = e.before.month !== e.after.month ? `\u7B2C ${e.before.month} \u6708 \u2192 \u7B2C ${e.after.month} \u6708\uFF0C` : "";
        out.push(`\u4FEE\u6539\u4E8B\u4EF6\u300C${e.after.title}\u300D\uFF08${moved}\u5F71\u54CD\u53C2\u6570\u5DF2\u66F4\u65B0\uFF09`);
      }
    }
    if (out.length === 0) out.push("\u672A\u68C0\u6D4B\u5230\u4EFB\u4F55\u6761\u4EF6\u4FEE\u6539\uFF08\u5206\u652F\u4E0E\u539F\u8DEF\u7EBF\u8F93\u5165\u4E00\u81F4\uFF09\u3002");
    return out;
  }

  // src/whatif-store.ts
  var BRANCH_STORAGE_KEY = "od-whatif-branches-v1";
  function memoryStorage() {
    const map = /* @__PURE__ */ new Map();
    return {
      getItem: (k) => map.get(k) ?? null,
      setItem: (k, v) => {
        map.set(k, v);
      },
      removeItem: (k) => {
        map.delete(k);
      }
    };
  }
  function defaultStorage() {
    try {
      if (typeof localStorage !== "undefined") {
        const probe = "__od_probe__";
        localStorage.setItem(probe, "1");
        localStorage.removeItem(probe);
        return localStorage;
      }
    } catch {
    }
    return null;
  }
  function clone2(x) {
    return JSON.parse(JSON.stringify(x));
  }
  function isNonEmptyString(x) {
    return typeof x === "string" && x.trim() !== "";
  }
  function rehydrateBranch(raw) {
    const obj = raw ?? {};
    for (const key of ["branchId", "parentScenarioId", "baseScenarioId", "branchName", "createdAt"]) {
      if (!isNonEmptyString(obj[key])) throw new WhatIfError(`\u5B58\u50A8\u5206\u652F\u7F3A\u5C11\u6709\u6548\u5B57\u6BB5 ${key}\u3002`);
    }
    if (typeof obj.description !== "string") throw new WhatIfError("\u5B58\u50A8\u5206\u652F description \u5FC5\u987B\u662F\u5B57\u7B26\u4E32\u3002");
    for (const key of ["baseRouteInput", "routeInput"]) {
      const v = validateRouteInput(obj[key]);
      if (!v.valid) throw new WhatIfError(`\u5B58\u50A8\u5206\u652F ${key} \u672A\u901A\u8FC7\u8F93\u5165\u6821\u9A8C\uFF1A${v.errors[0] ?? ""}`);
    }
    if (!Array.isArray(obj.modifiedParameters) || !Array.isArray(obj.modifiedEvents)) {
      throw new WhatIfError("\u5B58\u50A8\u5206\u652F\u7F3A\u5C11 modifiedParameters / modifiedEvents \u6570\u7EC4\u3002");
    }
    const routeInput = clone2(obj.routeInput);
    return {
      branchId: obj.branchId,
      parentScenarioId: obj.parentScenarioId,
      baseScenarioId: obj.baseScenarioId,
      branchName: obj.branchName,
      description: obj.description,
      createdAt: obj.createdAt,
      baseRouteInput: clone2(obj.baseRouteInput),
      routeInput,
      modifiedParameters: clone2(obj.modifiedParameters),
      modifiedEvents: clone2(obj.modifiedEvents),
      simulationResult: simulateRoute(routeInput)
    };
  }
  var BranchStore = class {
    constructor(storage, key = BRANCH_STORAGE_KEY) {
      this._branches = [];
      this.restoreIssues = [];
      this._storage = storage ?? defaultStorage() ?? memoryStorage();
      this._key = key;
      this.load();
    }
    load() {
      let raw = null;
      try {
        raw = this._storage.getItem(this._key);
      } catch {
        return;
      }
      if (raw === null) return;
      let arr;
      try {
        arr = JSON.parse(raw);
      } catch {
        this.restoreIssues.push("\u5206\u652F\u5B58\u50A8\u6570\u636E\u635F\u574F\uFF08\u975E\u6CD5 JSON\uFF09\uFF0C\u5DF2\u5168\u90E8\u5FFD\u7565\u3002");
        return;
      }
      if (!Array.isArray(arr)) {
        this.restoreIssues.push("\u5206\u652F\u5B58\u50A8\u683C\u5F0F\u4E0D\u6B63\u786E\uFF08\u5E94\u4E3A\u6570\u7EC4\uFF09\uFF0C\u5DF2\u5168\u90E8\u5FFD\u7565\u3002");
        return;
      }
      for (const item of arr) {
        try {
          const branch = rehydrateBranch(item);
          if (this._branches.some((b) => b.branchId === branch.branchId)) {
            this.restoreIssues.push(`\u5206\u652F ${branch.branchId} \u91CD\u590D\uFF0C\u4FDD\u7559\u5148\u51FA\u73B0\u7684\u4E00\u6761\u3002`);
            continue;
          }
          this._branches.push(branch);
        } catch (err) {
          this.restoreIssues.push(`\u4E00\u6761\u5206\u652F\u65E0\u6CD5\u6062\u590D\uFF1A${err instanceof Error ? err.message : String(err)}`);
        }
      }
    }
    save() {
      const slim = this._branches.map(({ simulationResult: _result, ...rest }) => rest);
      try {
        this._storage.setItem(this._key, JSON.stringify(slim));
      } catch {
      }
    }
    list() {
      return clone2(this._branches);
    }
    listByBase(baseScenarioId) {
      return clone2(this._branches.filter((b) => b.baseScenarioId === baseScenarioId));
    }
    get(branchId) {
      const found = this._branches.find((b) => b.branchId === branchId);
      return found ? clone2(found) : null;
    }
    add(branch) {
      if (this._branches.some((b) => b.branchId === branch.branchId)) {
        throw new WhatIfError(`\u5206\u652F ${branch.branchId} \u5DF2\u5B58\u5728\u3002`);
      }
      this._branches.push(rehydrateBranch(branch));
      this.save();
    }
    remove(branchId) {
      const i = this._branches.findIndex((b) => b.branchId === branchId);
      if (i < 0) return false;
      this._branches.splice(i, 1);
      this.save();
      return true;
    }
  };

  // src/index.ts
  var OneDecision = {
    version: "0.3.0",
    SIMULATION_MONTHS,
    RAISE_INTERVAL_MONTHS,
    SNAPSHOT_MONTHS,
    LIFE_EVENT_TYPES,
    isLifeEventType,
    simulateRoute,
    compareRoutes,
    validateRouteInput,
    effectiveIncomeAt,
    formatCNY,
    RouteInputError,
    EXAMPLE_ROUTES,
    whatif: {
      WHATIF_PARAMETERS,
      WHATIF_PARAMETER_LABELS,
      WhatIfError,
      buildBranchInput,
      createScenarioBranch,
      compareScenarioBranch,
      describeBranchChanges,
      diffEvents,
      editableEventsOf,
      firstDivergenceMonth,
      BranchStore,
      BRANCH_STORAGE_KEY,
      defaultStorage
    }
  };
  if (typeof globalThis !== "undefined") {
    globalThis.OneDecision = OneDecision;
  }
  var index_default = OneDecision;
})();
