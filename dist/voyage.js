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
      const cumulativeIncome = round2(slice.reduce((s, r) => s + r.effectiveIncome, 0));
      const cumulativeExpense = round2(slice.reduce((s, r) => s + r.livingExpense + r.extraExpense, 0));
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
    for (let m = 1; m <= SIMULATION_MONTHS; m++) {
      if (state.pendingJob && m >= state.pendingJob.fromMonth) {
        state.baseIncome = state.pendingJob.income;
        state.pendingJob = null;
        state.zeroUntil = null;
      }
      const statusBeforeRaise = statusOf(state, m);
      if ((m - 1) % RAISE_INTERVAL_MONTHS === 0 && m > 1 && statusBeforeRaise !== "exam_prep" && statusBeforeRaise !== "student") {
        state.baseIncome *= 1 + route.incomeGrowthRate;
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
      const opening = round2(balance);
      balance = opening + income - living - extra;
      if (!Number.isFinite(balance)) {
        throw new Error(`\u7B2C ${m} \u6708\u51FA\u73B0\u975E\u6709\u9650\u4F59\u989D\uFF0C\u8F93\u5165\u8D85\u51FA\u53EF\u8BA1\u7B97\u8303\u56F4\u3002`);
      }
      const closing = round2(balance);
      months.push({
        month: m,
        openingSavings: opening,
        effectiveIncome: income,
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
    const totalIncome = round2(months.reduce((s, r) => s + r.effectiveIncome, 0));
    const totalLivingExpense = round2(months.reduce((s, r) => s + r.livingExpense, 0));
    const totalExtraExpense = round2(months.reduce((s, r) => s + r.extraExpense, 0));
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
        totalExpense: round2(totalLivingExpense + totalExtraExpense),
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

  // src/whatif.ts
  function clone(x) {
    return JSON.parse(JSON.stringify(x));
  }
  function editableEventsOf(route) {
    return clone([...normalizeLegacyEvents(route), ...route.lifeEvents ?? []]);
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

  // src/site/presets.ts
  function clone2(x) {
    return JSON.parse(JSON.stringify(x));
  }
  function blank(side, name) {
    return {
      routeId: `route-${side}`,
      routeName: name,
      city: "\u6211\u7684\u57CE\u5E02",
      occupation: "\u6211\u7684\u804C\u4E1A",
      initialSavings: 2e4,
      monthlyIncome: 8e3,
      monthlyExpense: 4500,
      incomeGrowthRate: 0.03,
      unemploymentEvents: [],
      majorExpenses: [],
      lifeEvents: []
    };
  }
  function buildPresets() {
    const campus = clone2(EXAMPLE_ROUTES);
    campus[0].routeName = "\u4E00\u7EBF\u5927\u5382\xB7\u4EA7\u54C1\u5C97";
    campus[1].routeName = "\u8001\u5BB6\xB7\u8003\u516C\u4E0A\u5CB8";
    const study = [
      {
        ...blank("a", "\u76F4\u63A5\u5DE5\u4F5C\xB7\u6512\u7ECF\u9A8C"),
        city: "\u676D\u5DDE",
        occupation: "\u8FD0\u8425\u4E13\u5458",
        initialSavings: 3e4,
        monthlyIncome: 12e3,
        monthlyExpense: 6500,
        incomeGrowthRate: 0.06
      },
      {
        ...blank("b", "\u8131\u4EA7\u8003\u7814\xB7\u518D\u51FA\u53D1"),
        city: "\u6B66\u6C49",
        occupation: "\u5907\u8003\u5B66\u751F",
        initialSavings: 6e4,
        monthlyIncome: 0,
        monthlyExpense: 3500,
        incomeGrowthRate: 0,
        lifeEvents: [
          {
            eventId: "b-prep-1",
            eventType: "postgrad_prep",
            month: 1,
            title: "\u8131\u4EA7\u5907\u8003\uFF08\u865A\u6784\uFF09",
            description: "\u5168\u804C\u5907\u8003 14 \u4E2A\u6708\uFF0C\u6BCF\u6708\u5907\u8003\u6210\u672C\u8BA1\u5165\u652F\u51FA\u3002",
            financialImpact: { kind: "exam_prep", monthlyIncome: 0, prepCostPerMonth: 2e3 }
          },
          {
            eventId: "b-success-15",
            eventType: "postgrad_success",
            month: 15,
            title: "\u8003\u7814\u6210\u529F\u5165\u5B66\uFF08\u865A\u6784\uFF09",
            description: "\u7B2C 15 \u6708\u5165\u5B66\uFF0C\u8BFB\u7814\u8865\u8D34\u4E3A\u8BBE\u5B9A\u503C\uFF0C\u4E0D\u53C2\u4E0E\u5E74\u5EA6\u8C03\u85AA\u3002",
            financialImpact: { kind: "income_change", newMonthlyIncome: 3500, oneTimeCost: 8e3 },
            parameters: { school: "\u865A\u6784\u9662\u6821" }
          }
        ]
      }
    ];
    const sprint = [
      {
        ...blank("a", "\u9AD8\u85AA\u51B2\u523A\xB7\u5927\u5382"),
        city: "\u6DF1\u5733",
        occupation: "\u540E\u7AEF\u5DE5\u7A0B\u5E08",
        initialSavings: 5e4,
        monthlyIncome: 26e3,
        monthlyExpense: 14e3,
        incomeGrowthRate: 0.12
      },
      {
        ...blank("b", "\u81EA\u7531\u804C\u4E1A\xB7\u63A5\u5355"),
        city: "\u5927\u7406",
        occupation: "\u72EC\u7ACB\u987E\u95EE",
        initialSavings: 7e4,
        monthlyIncome: 16e3,
        monthlyExpense: 8e3,
        incomeGrowthRate: 0.1,
        lifeEvents: [
          {
            eventId: "b-drought-10",
            eventType: "unemployment",
            month: 10,
            title: "\u9879\u76EE\u7A7A\u7A97\uFF08\u865A\u6784\uFF09",
            description: "\u4E24\u4E2A\u6708\u6CA1\u6709\u7A33\u5B9A\u6536\u5165\u3002",
            financialImpact: { kind: "income_pause", durationMonths: 2 }
          },
          {
            eventId: "b-recover-12",
            eventType: "reemployment",
            month: 12,
            title: "\u63A5\u5230\u957F\u671F\u5408\u7EA6\uFF08\u865A\u6784\uFF09",
            description: "\u6536\u5165\u6062\u590D\u5E76\u4E0A\u8C03\u3002",
            financialImpact: { kind: "income_resume", monthlyIncome: 2e4 }
          }
        ]
      }
    ];
    const custom = [blank("a", "\u6211\u7684\u9009\u62E9 A"), blank("b", "\u6211\u7684\u9009\u62E9 B")];
    return [
      { id: "campus", label: "\u4E00\u7EBF\u5927\u5382 vs \u8001\u5BB6\u8003\u516C", tagline: "\u9AD8\u85AA\u9AD8\u538B vs \u7A33\u5B9A\u4E0A\u5CB8", routes: campus },
      { id: "study", label: "\u76F4\u63A5\u5DE5\u4F5C vs \u8131\u4EA7\u8003\u7814", tagline: "\u5148\u6512\u94B1 vs \u5148\u5145\u7535", routes: study },
      { id: "sprint", label: "\u9AD8\u85AA\u51B2\u523A vs \u81EA\u7531\u804C\u4E1A", tagline: "\u786E\u5B9A\u6027\u9AD8\u85AA vs \u6CE2\u52A8\u81EA\u7531", routes: sprint },
      { id: "custom", label: "\u7A7A\u767D\u81EA\u5B9A\u4E49", tagline: "\u586B\u5165\u4F60\u7684\u771F\u5B9E\u6570\u5B57", routes: custom }
    ];
  }

  // src/site/analysis.ts
  function clone3(x) {
    return JSON.parse(JSON.stringify(x));
  }
  var MAX_MONTHLY = 1e7;
  var MAX_AMOUNT = 1e9;
  var FIELD_LABELS = {
    routeId: "\u8DEF\u7EBF ID",
    routeName: "\u8DEF\u7EBF\u540D\u79F0",
    city: "\u57CE\u5E02",
    occupation: "\u804C\u4E1A",
    initialSavings: "\u521D\u59CB\u5B58\u6B3E",
    monthlyIncome: "\u7A0E\u540E\u6708\u85AA",
    monthlyExpense: "\u6BCF\u6708\u652F\u51FA",
    incomeGrowthRate: "\u5E74\u85AA\u6DA8\u5E45"
  };
  var NUMERIC_FIELDS = ["initialSavings", "monthlyIncome", "monthlyExpense", "incomeGrowthRate"];
  function adaptRouteInput(base, draft) {
    const candidate = clone3(base);
    const parseErrors = [];
    for (const [key, raw] of Object.entries(draft)) {
      if (!(key in candidate)) continue;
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
        candidate[key] = key === "incomeGrowthRate" && typeof raw === "string" && raw.includes("%") ? n / 100 : n;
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
    const working = clone3(base);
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
        announce: "\u{1F329} \u9ED1\u5929\u9E45\u6765\u88AD\uFF1A\u7B2C 15 \u6708\u8D77\u9879\u76EE\u88C1\u64A4\uFF0C3 \u4E2A\u6708\u6536\u5165\u5F52\u96F6\u3002"
      },
      {
        event: { eventId: "swan-active", eventType: "medical_expense", month: 16, title: "\u9ED1\u5929\u9E45\xB7\u7A81\u53D1\u533B\u7597", description: "\u5BB6\u4EBA\u7A81\u53D1\u4F4F\u9662\uFF0C\u81EA\u8D39\u90E8\u5206\u4E00\u6B21\u6027\u652F\u51FA\u3002", financialImpact: { kind: "one_time_expense", amount: Math.min(MAX_AMOUNT, Math.max(15e3, round2(income * 1.5))) } },
        announce: `\u{1F329} \u9ED1\u5929\u9E45\u6765\u88AD\uFF1A\u7B2C 16 \u6708\u7A81\u53D1\u533B\u7597\u652F\u51FA ${formatCNY(Math.max(15e3, round2(income * 1.5)))}\u3002`
      },
      {
        event: { eventId: "swan-active", eventType: "pay_cut", month: 17, title: "\u9ED1\u5929\u9E45\xB7\u884C\u4E1A\u964D\u85AA", description: "\u884C\u4E1A\u666F\u6C14\u4E0B\u884C\uFF0C\u516C\u53F8\u5168\u5458\u964D\u85AA 20%\u3002", financialImpact: { kind: "income_change", newMonthlyIncome: round2(income * 0.8) } },
        announce: `\u{1F329} \u9ED1\u5929\u9E45\u6765\u88AD\uFF1A\u7B2C 17 \u6708\u8D77\u884C\u4E1A\u964D\u85AA 20%\uFF0C\u6708\u85AA\u964D\u81F3 ${formatCNY(round2(income * 0.8))}\u3002`
      },
      {
        event: { eventId: "swan-active", eventType: "rent_change", month: 18, title: "\u9ED1\u5929\u9E45\xB7\u623F\u79DF\u8DF3\u6DA8", description: "\u7EED\u7EA6\u65F6\u79DF\u91D1\u5927\u5E45\u4E0A\u8C03 30%\u3002", financialImpact: { kind: "expense_change", newMonthlyExpense: Math.min(MAX_MONTHLY, round2(expense * 1.3)) } },
        announce: `\u{1F329} \u9ED1\u5929\u9E45\u6765\u88AD\uFF1A\u7B2C 18 \u6708\u8D77\u623F\u79DF\u8DF3\u6DA8\uFF0C\u6708\u652F\u51FA\u5347\u81F3 ${formatCNY(Math.min(MAX_MONTHLY, round2(expense * 1.3)))}\u3002`
      },
      {
        event: { eventId: "swan-active", eventType: "job_change", month: 16, title: "\u9ED1\u5929\u9E45\xB7\u730E\u5934\u6316\u89D2", description: "\u730E\u5934\u5F00\u51FA\u66F4\u9AD8\u62A5\u4EF7\uFF0C\u4F46\u5165\u804C\u524D\u6709\u7A7A\u7A97\u3002", financialImpact: { kind: "job_change", newMonthlyIncome: Math.min(MAX_MONTHLY, round2(income * 1.2)), gapMonths: 2 } },
        announce: `\u{1F329} \u9ED1\u5929\u9E45\u6765\u88AD\uFF1A\u7B2C 16 \u6708\u88AB\u6316\u89D2\uFF0C\u7A7A\u7A97 2 \u4E2A\u6708\u540E\u6708\u85AA ${formatCNY(Math.min(MAX_MONTHLY, round2(income * 1.2)))}\u3002`
      },
      {
        event: { eventId: "swan-active", eventType: "major_purchase", month: 17, title: "\u9ED1\u5929\u9E45\xB7\u8BBE\u5907\u62A5\u5E9F", description: "\u8C0B\u751F\u8BBE\u5907\u610F\u5916\u62A5\u5E9F\uFF0C\u88AB\u8FEB\u91CD\u7F6E\u3002", financialImpact: { kind: "one_time_expense", amount: 2e4 } },
        announce: "\u{1F329} \u9ED1\u5929\u9E45\u6765\u88AD\uFF1A\u7B2C 17 \u6708\u8C0B\u751F\u8BBE\u5907\u62A5\u5E9F\uFF0C\u4E00\u6B21\u6027\u652F\u51FA \xA520,000\u3002"
      },
      {
        event: { eventId: "swan-active", eventType: "pay_raise", month: 15, title: "\u9ED1\u5929\u9E45\xB7\u610F\u5916\u5956\u91D1\u8F6C\u6B63", description: "\u4E34\u65F6\u9879\u76EE\u5927\u83B7\u6210\u529F\uFF0C\u83B7\u6C38\u4E45\u52A0\u85AA 15%\u3002", financialImpact: { kind: "income_change", newMonthlyIncome: Math.min(MAX_MONTHLY, round2(income * 1.15)) } },
        announce: `\u{1F329} \u9ED1\u5929\u9E45\u6765\u88AD\uFF08\u597D\u8FD0\uFF09\uFF1A\u7B2C 15 \u6708\u8D77\u610F\u5916\u52A0\u85AA 15%\uFF0C\u6708\u85AA ${formatCNY(Math.min(MAX_MONTHLY, round2(income * 1.15)))}\u3002`
      },
      {
        event: { eventId: "swan-active", eventType: "relocation", month: 18, title: "\u9ED1\u5929\u9E45\xB7\u88AB\u8FEB\u642C\u5BB6", description: "\u623F\u4E1C\u6536\u623F\uFF0C\u7D27\u6025\u642C\u5BB6\u5E76\u652F\u4ED8\u62BC\u91D1\u4E2D\u4ECB\u8D39\u3002", financialImpact: { kind: "one_time_expense", amount: Math.max(8e3, round2(expense * 1.2)) } },
        announce: `\u{1F329} \u9ED1\u5929\u9E45\u6765\u88AD\uFF1A\u7B2C 18 \u6708\u88AB\u8FEB\u642C\u5BB6\uFF0C\u4E00\u6B21\u6027\u652F\u51FA ${formatCNY(Math.max(8e3, round2(expense * 1.2)))}\u3002`
      }
    ];
    const idx = Math.min(pool.length - 1, Math.floor(rand() * pool.length));
    return clone3(pool[idx]);
  }
  var SURVIVAL_FLOOR = 800;
  var EVEN_THRESHOLD = 500;
  var BISECT_ROUNDS = 20;
  function finalOf(route) {
    return simulateRoute(route).totals.finalSavings;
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
        expense: { status: "even", current: loser.monthlyExpense, required: null, message: msg }
      };
    }
    const incomeCur = loser.monthlyIncome;
    let incomeSide;
    const hiBound = Math.min(MAX_MONTHLY, Math.max(incomeCur * 10, winner.monthlyIncome * 3, 2e5));
    if (finalOf({ ...loser, monthlyIncome: hiBound }) < target) {
      incomeSide = { status: "unreachable", current: incomeCur, required: null, message: `\u5373\u4F7F\u6708\u85AA\u63D0\u5230 ${formatCNY(hiBound)}\uFF08\u5408\u7406\u4E0A\u9650\uFF09\uFF0C36 \u4E2A\u6708\u672B\u4ECD\u65E0\u6CD5\u8FFD\u5E73\u2014\u2014\u4E8B\u4EF6\u9501\u5B9A\u4E86\u540E\u671F\u6536\u5165\uFF0C\u52A0\u85AA\u6760\u6746\u5931\u6548\u3002` };
    } else {
      let lo = incomeCur;
      let hi = hiBound;
      for (let i = 0; i < BISECT_ROUNDS; i++) {
        const mid = (lo + hi) / 2;
        if (finalOf({ ...loser, monthlyIncome: mid }) >= target) hi = mid;
        else lo = mid;
      }
      const required = Math.ceil(hi / 100) * 100;
      incomeSide = { status: "ok", current: incomeCur, required, message: `\u8D77\u59CB\u6708\u85AA\u81F3\u5C11\u63D0\u5230 ${formatCNY(required)}\uFF08\u5F53\u524D ${formatCNY(incomeCur)}\uFF0C+${formatCNY(required - incomeCur)}\uFF09\uFF0C36 \u4E2A\u6708\u672B\u5373\u53EF\u8FFD\u5E73\u3002` };
    }
    const expenseCur = loser.monthlyExpense;
    let expenseSide;
    if (finalOf({ ...loser, monthlyExpense: 0 }) < target) {
      expenseSide = { status: "unreachable", current: expenseCur, required: null, message: "\u5373\u4F7F\u6BCF\u6708\u652F\u51FA\u538B\u5230 \xA50\uFF0C36 \u4E2A\u6708\u672B\u4ECD\u65E0\u6CD5\u8FFD\u5E73\u2014\u2014\u5DEE\u8DDD\u4E3B\u8981\u6765\u81EA\u6536\u5165\u7AEF\uFF0C\u7701\u94B1\u6760\u6746\u5931\u6548\u3002" };
    } else {
      let lo = 0;
      let hi = expenseCur;
      for (let i = 0; i < BISECT_ROUNDS; i++) {
        const mid = (lo + hi) / 2;
        if (finalOf({ ...loser, monthlyExpense: mid }) >= target) lo = mid;
        else hi = mid;
      }
      const required = Math.floor(lo / 100) * 100;
      if (required < SURVIVAL_FLOOR) {
        expenseSide = { status: "below_floor", current: expenseCur, required, message: `\u9700\u628A\u6708\u652F\u51FA\u538B\u5230 ${formatCNY(required)} \u624D\u80FD\u8FFD\u5E73\uFF0C\u4F4E\u4E8E\u751F\u5B58\u5E95\u7EBF ${formatCNY(SURVIVAL_FLOOR)}/\u6708\uFF0C\u4E0D\u53EF\u884C\u3002` };
      } else {
        expenseSide = { status: "ok", current: expenseCur, required, message: `\u6BCF\u6708\u652F\u51FA\u81F3\u5C11\u538B\u5230 ${formatCNY(required)}\uFF08\u5F53\u524D ${formatCNY(expenseCur)}\uFF0C\u2212${formatCNY(expenseCur - required)}\uFF09\uFF0C36 \u4E2A\u6708\u672B\u5373\u53EF\u8FFD\u5E73\u3002` };
      }
    }
    const status = incomeSide.status === "ok" || expenseSide.status === "ok" ? "ok" : incomeSide.status === "below_floor" || expenseSide.status === "below_floor" ? "below_floor" : "unreachable";
    return { status, gap, income: incomeSide, expense: expenseSide };
  }
  function dangerOf(result) {
    const { amount, atMonth } = result.totals.minBalance;
    const rec = result.months[atMonth - 1];
    const events = result.eventTimeline.filter((e) => e.month === atMonth).map((e) => e.title);
    const broke = amount < 0;
    const message = broke ? `\u300C${result.routeName}\u300D\u7B2C ${atMonth} \u6708\u8D44\u91D1\u65AD\u88C2\uFF0C\u7F3A\u53E3 ${formatCNY(-amount)}${events.length ? `\uFF08\u5F53\u6708\u4E8B\u4EF6\uFF1A${events.join("\u3001")}\uFF09` : ""}\u3002` : `\u300C${result.routeName}\u300D\u8D44\u91D1\u6700\u4F4E\u70B9\u5728\u7B2C ${atMonth} \u6708\uFF0C\u4EC5\u4F59 ${formatCNY(amount)}${events.length ? `\uFF08\u5F53\u6708\u4E8B\u4EF6\uFF1A${events.join("\u3001")}\uFF09` : ""}\u3002`;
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
    const headline = abs < EVEN_THRESHOLD ? `\u4E24\u6761\u822A\u7EBF\u4E09\u5E74\u672B\u5B58\u6B3E\u65D7\u9F13\u76F8\u5F53\uFF08\u5DEE\u989D ${formatCNY(abs)}\uFF09\uFF0C\u80DC\u8D1F\u624B\u5728\u98CE\u9669\u4E0E\u751F\u6D3B\u8D28\u91CF\u3002` : `\u4E09\u5E74\u540E\u300C${winner.routeName}\u300D\u9886\u5148 ${formatCNY(abs)}\uFF1B\u73B0\u91D1\u5E95\u7EBF ${formatCNY(winner.totals.minBalance.amount)}\uFF08\u7B2C ${winner.totals.minBalance.atMonth} \u6708\uFF09\uFF0C\u5B89\u5168\u7F13\u51B2 ${winner.safetyBufferMonths === null ? "\u2014" : `${winner.safetyBufferMonths} \u4E2A\u6708`}\u3002`;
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
      if (sd > 0) gained.push(`\u4E09\u5E74\u672B\u5B58\u6B3E\u591A ${formatCNY(sd)}`);
      else if (sd < 0) gaveUp.push(`\u4E09\u5E74\u672B\u5B58\u6B3E\u5C11 ${formatCNY(-sd)}`);
      if (id > 0) gained.push(`\u7D2F\u8BA1\u6536\u5165\u591A ${formatCNY(id)}`);
      else if (id < 0) gaveUp.push(`\u7D2F\u8BA1\u6536\u5165\u5C11 ${formatCNY(-id)}`);
      if (ed < 0) gained.push(`\u603B\u652F\u51FA\u5C11 ${formatCNY(-ed)}\uFF0C\u7701\u94B1\u80FD\u529B\u66F4\u5F3A`);
      else if (ed > 0) gaveUp.push(`\u603B\u652F\u51FA\u591A ${formatCNY(ed)}`);
      if (md > 0) gained.push(`\u73B0\u91D1\u5E95\u7EBF\u66F4\u9AD8\uFF08\u6700\u4F4E ${formatCNY(mine.totals.minBalance.amount)}\uFF09`);
      else if (md < 0) gaveUp.push(`\u73B0\u91D1\u5E95\u7EBF\u66F4\u4F4E\uFF08\u6700\u4F4E ${formatCNY(mine.totals.minBalance.amount)}\uFF0C\u7B2C ${mine.totals.minBalance.atMonth} \u6708\uFF09`);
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
      danger: [dangerOf(a), dangerOf(b)],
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
  if (typeof globalThis !== "undefined") {
    globalThis.OneDecisionAnalysis = {
      adaptRouteInput,
      SHOCKS,
      applyShocks,
      rollBlackSwan,
      findCatchUp,
      verdictOf,
      fullDiagnosis,
      SURVIVAL_FLOOR,
      compareRoutes
    };
  }

  // src/site/store.ts
  function clone4(x) {
    return JSON.parse(JSON.stringify(x));
  }
  var VoyageStore = class {
    constructor(base) {
      this._shocks = [];
      this._swan = null;
      this._listeners = [];
      this._base = clone4(base);
      this._initial = clone4(base);
      this._snap = this.compute();
    }
    get snapshot() {
      return this._snap;
    }
    subscribe(fn) {
      this._listeners.push(fn);
      return () => {
        this._listeners = this._listeners.filter((x) => x !== fn);
      };
    }
    compute() {
      const effective = applyShocks(this._base, this._shocks);
      if (this._swan) {
        for (const i of [0, 1]) {
          const side = i === 0 ? "A" : "B";
          if (this._swan.target === side || this._swan.target === "both") {
            const ev = clone4(this._swan.outcome.event);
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
        base: clone4(this._base),
        effective,
        results,
        comparison,
        shocks: this._shocks.map((s) => ({ ...s })),
        swan: this._swan ? clone4(this._swan) : null,
        error
      };
    }
    emit(source) {
      this._snap = this.compute();
      for (const fn of this._listeners) fn(this._snap, source);
    }
    setBase(side, route, source) {
      this._base[side] = clone4(route);
      this.emit(source);
    }
    applyPreset(routes, source) {
      this._base = clone4(routes);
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

  // src/site/art.ts
  var SEA_RATIO = 0.81;
  var CHART_PAD = { l: 58, r: 26, t: 26, b: 36 };
  var ART_WATER = { coast: 46, islands: 26, mast: 30, dest: 40 };
  function rng(seed) {
    let s = seed >>> 0;
    return () => {
      s = s * 1664525 + 1013904223 >>> 0;
      return s / 4294967296;
    };
  }
  function esc(s) {
    return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }
  function sharedDefs() {
    return `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>
    <pattern id="od-hatch45" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
      <line x1="0" y1="0" x2="0" y2="6" stroke="var(--od-ink)" stroke-width="0.7" opacity="0.08"/>
    </pattern>
    <radialGradient id="od-beam-glow">
      <stop offset="0%" style="stop-color:var(--od-beam)" stop-opacity=".55"/>
      <stop offset="100%" style="stop-color:var(--od-beam)" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="od-sky" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" style="stop-color:var(--od-sky-top)"/>
      <stop offset="100%" style="stop-color:var(--od-sky-bottom)"/>
    </linearGradient>
    <linearGradient id="od-sea-grad" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" style="stop-color:var(--od-sea)"/>
      <stop offset="100%" style="stop-color:var(--od-sea-deep)"/>
    </linearGradient>
    <filter id="od-wobble" x="-8%" y="-8%" width="116%" height="116%">
      <feTurbulence type="fractalNoise" baseFrequency=".035" numOctaves="1" seed="7" result="n"/>
      <feDisplacementMap in="SourceGraphic" in2="n" scale="1.2"/>
    </filter>
  </defs></svg>`;
  }
  function bgLayer(w, h) {
    const horizon = h * SEA_RATIO;
    const r = rng(41);
    let stars = "";
    for (let i = 0; i < 110; i++) {
      const sx = r() * w;
      const sy = r() * horizon * 0.62;
      const sr = 0.5 + r() * 1.1;
      stars += `<circle cx="${sx.toFixed(1)}" cy="${sy.toFixed(1)}" r="${sr.toFixed(2)}" fill="var(--od-ink)" opacity="${(0.25 + r() * 0.6).toFixed(2)}"/>`;
    }
    const ridge = (baseY, amp, seed, fill) => {
      const rr = rng(seed);
      const seg = 9;
      let d = `M 0 ${baseY}`;
      for (let i = 1; i <= seg; i++) {
        const x = w / seg * i;
        const px = w / seg * (i - 0.5);
        const py = baseY - amp * (0.35 + rr() * 0.65);
        const y = baseY - amp * 0.15 * rr();
        d += ` Q ${px.toFixed(1)} ${py.toFixed(1)} ${x.toFixed(1)} ${y.toFixed(1)}`;
      }
      d += ` L ${w} ${horizon + 4} L 0 ${horizon + 4} Z`;
      return `<path d="${d}" fill="${fill}" stroke="none"/>`;
    };
    let clouds = "";
    for (let i = 0; i < Math.max(4, Math.floor(w / 420)); i++) {
      const cx = r() * w;
      const cy = h * (0.08 + r() * 0.3);
      const s = 46 + r() * 70;
      clouds += `<path d="M ${cx - s} ${cy} q ${s * 0.3} ${-s * 0.34} ${s * 0.7} ${-s * 0.08} q ${s * 0.4} ${-s * 0.26} ${s * 0.8} 0 q ${s * 0.4} ${-s * 0.08} ${s * 0.5} ${s * 0.12}" fill="none" stroke="var(--od-tick)" stroke-width="0.9" opacity="0.4" stroke-linecap="round"/>`;
    }
    return `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" aria-hidden="true">
    <rect width="${w}" height="${h}" fill="url(#od-sky)"/>
    <g style="opacity:var(--od-star-op)">${stars}</g>
    ${ridge(horizon - h * 0.1, h * 0.1, 5, "var(--od-mtn1)")}
    ${ridge(horizon - h * 0.055, h * 0.075, 9, "var(--od-mtn2)")}
    ${ridge(horizon - h * 0.018, h * 0.05, 13, "var(--od-mtn3)")}
    ${clouds}
  </svg>`;
  }
  function seaLayer(w, h) {
    const horizon = h * SEA_RATIO;
    const seaH = h - horizon;
    const r = rng(77);
    let grid = "";
    for (let x = 90; x < w; x += 180) {
      grid += `<line x1="${x}" y1="${horizon + 6}" x2="${x}" y2="${h - 4}" stroke="var(--od-ink)" stroke-width="0.6" opacity="0.05"/>`;
    }
    for (const f of [0.38, 0.72]) {
      const y = horizon + seaH * f;
      grid += `<path d="M 0 ${y} Q ${w * 0.25} ${y - 1.5} ${w * 0.5} ${y} T ${w} ${y}" fill="none" stroke="var(--od-ink)" stroke-width="0.6" opacity="0.06"/>`;
    }
    let waves = "";
    for (let i = 0; i < Math.floor(w / 70); i++) {
      const wx = r() * w;
      const wy = horizon + 8 + r() * (seaH - 16);
      const ww = 22 + r() * 40;
      waves += `<path d="M ${wx} ${wy} q ${ww * 0.25} -2.4 ${ww * 0.5} 0 q ${ww * 0.25} 2.4 ${ww * 0.5} 0" fill="none" stroke="var(--od-tick)" stroke-width="0.9" opacity="${(0.16 + r() * 0.26).toFixed(2)}" stroke-linecap="round"/>`;
    }
    return `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" aria-hidden="true">
    <rect x="0" y="${horizon}" width="${w}" height="${seaH}" fill="url(#od-sea-grad)"/>
    ${grid}${waves}
    <path d="M 0 ${horizon} Q ${w * 0.25} ${horizon - 1.6} ${w * 0.5} ${horizon} T ${w} ${horizon}" fill="none" stroke="var(--od-ink)" stroke-width="1.2" opacity="0.55" stroke-linecap="round"/>
  </svg>`;
  }
  function fgLayer(w, h) {
    const horizon = h * SEA_RATIO;
    const r = rng(123);
    let ink = "";
    for (let i = 0; i < Math.floor(w / 260); i++) {
      const wx = r() * w;
      const wy = horizon + 14 + r() * (h - horizon - 26);
      const ww = 60 + r() * 90;
      ink += `<path d="M ${wx} ${wy} q ${ww * 0.2} -6 ${ww * 0.45} -1.5 q ${ww * 0.3} 4.5 ${ww * 0.55} -1" fill="none" stroke="var(--od-ink)" stroke-width="1.1" opacity="${(0.07 + r() * 0.12).toFixed(2)}" stroke-linecap="round"/>`;
    }
    return `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" aria-hidden="true">${ink}</svg>`;
  }
  function boatSVG(color, size) {
    const sailColor = color === "magenta" ? "var(--od-now)" : "var(--od-b)";
    const sailFill = color === "magenta" ? "var(--od-now-soft)" : "var(--od-b-soft)";
    return `<svg width="${size}" height="${size * 0.9}" viewBox="0 0 72 64" aria-hidden="true">
    <path d="M36 6 L36 44" stroke="var(--od-ink)" stroke-width="1.2" stroke-linecap="round"/>
    <path d="M36 8 Q54 22 50 42 L36 42 Z" fill="${sailFill}" stroke="${sailColor}" stroke-width="1.2" stroke-linejoin="round"/>
    <path d="M36 12 Q23 25 27 42 L36 42 Z" fill="var(--od-paper)" stroke="var(--od-ink)" stroke-width="1" stroke-linejoin="round" opacity="0.92"/>
    <path d="M36 6 L44 9 L36 12 Z" fill="${sailColor}" stroke="none"/>
    <path d="M16 46 Q36 57 56 46 L51 54 Q36 61 21 54 Z" fill="var(--od-wash-strong)" stroke="var(--od-ink)" stroke-width="1.2" stroke-linejoin="round"/>
    <path d="M20 48 Q36 55 52 48" fill="none" stroke="var(--od-ink)" stroke-width="0.7" opacity="0.5"/>
    <path d="M10 60 q8 -3.4 16 0 q8 3.4 16 0 q8 -3.4 16 0" fill="none" stroke="var(--od-tick)" stroke-width="1" stroke-linecap="round"/>
  </svg>`;
  }
  function lighthouse(x, baseY, towerH) {
    const topY = baseY - towerH;
    const lampY = topY + 12;
    const halfAt = (y) => 12 + (y - topY - 20) / (towerH - 20) * 10;
    let stripes = "";
    for (const t of [0.36, 0.6, 0.82]) {
      const y = topY + 20 + (towerH - 20) * t;
      const hw = halfAt(y);
      stripes += `<path d="M ${x - hw} ${y} L ${x + hw} ${y} L ${x + hw + 1.4} ${y + 7} L ${x - hw - 1.4} ${y + 7} Z" fill="var(--od-wash-strong)" stroke="none" opacity="0.6"/>`;
    }
    const shade = `<path d="M ${x + 3} ${topY + 20} L ${x + halfAt(baseY)} ${baseY} L ${x + halfAt(baseY) - 6} ${baseY} L ${x + 1} ${topY + 20} Z" fill="url(#od-hatch45)" stroke="none"/>`;
    return `<g>
    <path d="M ${x - 165} ${lampY - 26} L ${x} ${lampY - 5} L ${x} ${lampY + 5} L ${x - 165} ${lampY + 30} Z" class="od-beam" fill="var(--od-beam)" stroke="none"/>
    <circle cx="${x}" cy="${lampY}" r="17" fill="url(#od-beam-glow)" class="od-lamp-glow"/>
    <path d="M ${x - 22} ${baseY} L ${x - 12} ${topY + 20} L ${x + 12} ${topY + 20} L ${x + 22} ${baseY} Z" fill="var(--od-paper)" stroke="var(--od-ink)" stroke-width="1.2" stroke-linejoin="round"/>
    ${stripes}${shade}
    <path d="M ${x - 16} ${topY + 20} L ${x + 16} ${topY + 20} M ${x - 15} ${topY + 15} L ${x + 15} ${topY + 15}" stroke="var(--od-ink)" stroke-width="1" opacity="0.8"/>
    <path d="M ${x - 14} ${topY + 20} L ${x - 14} ${topY + 15} M ${x - 7} ${topY + 20} L ${x - 7} ${topY + 15} M ${x} ${topY + 20} L ${x} ${topY + 15} M ${x + 7} ${topY + 20} L ${x + 7} ${topY + 15} M ${x + 14} ${topY + 20} L ${x + 14} ${topY + 15}" stroke="var(--od-ink)" stroke-width="0.7" opacity="0.7"/>
    <path d="M ${x - 10} ${topY + 15} L ${x - 10} ${topY + 4} L ${x + 10} ${topY + 4} L ${x + 10} ${topY + 15} Z" fill="var(--od-wash-strong)" stroke="var(--od-ink)" stroke-width="1.1"/>
    <path d="M ${x - 3.5} ${topY + 4} L ${x - 3.5} ${topY + 15} M ${x + 3.5} ${topY + 4} L ${x + 3.5} ${topY + 15}" stroke="var(--od-ink)" stroke-width="0.7" opacity="0.6"/>
    <circle cx="${x}" cy="${lampY}" r="4.4" fill="var(--od-beam)" stroke="var(--od-ink)" stroke-width="1"/>
    <path d="M ${x - 11} ${topY + 4} Q ${x} ${topY - 9} ${x + 11} ${topY + 4}" fill="var(--od-paper)" stroke="var(--od-ink)" stroke-width="1.1"/>
    <path d="M ${x} ${topY - 7} L ${x} ${topY - 12}" stroke="var(--od-ink)" stroke-width="1"/><circle cx="${x}" cy="${topY - 13}" r="1.5" fill="var(--od-ink)"/>
    <path d="M ${x - 26} ${baseY} L ${x + 26} ${baseY}" stroke="var(--od-ink)" stroke-width="1.2"/>
  </g>`;
  }
  function coastSVG(w, h) {
    const waterY = h - ART_WATER.coast;
    const lhX = w * 0.34;
    const towerH = h * 0.52;
    const baseY = waterY - 10;
    const rocks = `M 0 ${waterY} L 0 ${waterY - 26} Q ${w * 0.08} ${waterY - 40} ${w * 0.16} ${waterY - 30} Q ${w * 0.24} ${waterY - 46} ${lhX - 30} ${baseY - 4} Q ${lhX} ${baseY - 12} ${lhX + 34} ${baseY - 2} Q ${w * 0.52} ${waterY - 18} ${w * 0.6} ${waterY - 6} Q ${w * 0.72} ${waterY - 12} ${w * 0.82} ${waterY} Z`;
    const breakwater = `<path d="M ${w * 0.6} ${waterY - 2} Q ${w * 0.78} ${waterY - 9} ${w * 0.98} ${waterY - 4}" fill="none" stroke="var(--od-ink)" stroke-width="1.1" opacity="0.5" stroke-linecap="round"/>`;
    const r = rng(19);
    let gulls = "";
    for (let i = 0; i < 3; i++) {
      const gx = w * (0.55 + r() * 0.4);
      const gy = h * (0.1 + r() * 0.2);
      gulls += `<path d="M ${gx - 7} ${gy} q 3.5 -4.4 7 0 q 3.5 -4.4 7 0" fill="none" stroke="var(--od-secondary)" stroke-width="1" stroke-linecap="round" opacity="0.65"/>`;
    }
    return `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" aria-hidden="true">
    <path d="${rocks}" fill="var(--od-sand)" fill-opacity="0.55" stroke="var(--od-ink)" stroke-width="1.1" stroke-linejoin="round"/>
    <path d="${rocks}" fill="url(#od-hatch45)" stroke="none"/>
    ${breakwater}${lighthouse(lhX, baseY, towerH)}${gulls}
    <line x1="0" y1="${waterY}" x2="${w}" y2="${waterY}" stroke="var(--od-ink)" stroke-width="0.8" opacity="0.3"/>
  </svg>`;
  }
  function islandsSVG(w, h) {
    const waterY = h - ART_WATER.islands;
    const r = rng(55);
    let islands = "";
    for (let i = 0; i < 3; i++) {
      const bx = w * (0.12 + i * 0.3 + r() * 0.06);
      const iw = 70 + r() * 60;
      const ih = 16 + r() * 14;
      const by = waterY - 2;
      const d = `M ${bx} ${by} Q ${bx + iw * 0.2} ${by - ih} ${bx + iw * 0.5} ${by - ih * 0.9} Q ${bx + iw * 0.8} ${by - ih * 0.7} ${bx + iw} ${by} Z`;
      const tree = `<path d="M ${bx + iw * 0.5} ${by - ih * 0.9} L ${bx + iw * 0.5} ${by - ih * 1.3} M ${bx + iw * 0.5} ${by - ih * 1.2} q 5 -3.4 9 -1 M ${bx + iw * 0.5} ${by - ih * 1.12} q -5 -3.4 -8 -1" stroke="var(--od-ink)" stroke-width="0.9" fill="none" stroke-linecap="round"/>`;
      islands += `<path d="${d}" fill="var(--od-sand)" fill-opacity="0.5" stroke="var(--od-ink)" stroke-width="1" stroke-linejoin="round"/><path d="${d}" fill="url(#od-hatch45)" stroke="none"/>${tree}`;
    }
    return `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" aria-hidden="true">${islands}
    <line x1="0" y1="${waterY}" x2="${w}" y2="${waterY}" stroke="var(--od-ink)" stroke-width="0.8" opacity="0.3"/></svg>`;
  }
  function mastSVG(w, h) {
    const waterY = h - ART_WATER.mast;
    const x = w * 0.5;
    const topY = h * 0.05;
    const yardY = topY + h * 0.1;
    return `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" aria-hidden="true">
    <path d="M ${x - 4} ${waterY} L ${x - 2} ${topY} L ${x + 2} ${topY} L ${x + 4} ${waterY} Z" fill="var(--od-wash-strong)" stroke="var(--od-ink)" stroke-width="1.1" stroke-linejoin="round"/>
    <path d="M ${x - 1} ${waterY - 8} L ${x - 0.6} ${topY + 10}" stroke="var(--od-ink)" stroke-width="0.6" opacity="0.4"/>
    <path d="M ${x - 2} ${yardY + 4} L ${x + w * 0.3} ${yardY - 6} L ${x + w * 0.3} ${yardY - 3} L ${x - 2} ${yardY + 7} Z" fill="var(--od-wash-strong)" stroke="var(--od-ink)" stroke-width="1" stroke-linejoin="round"/>
    <path d="M ${x} ${topY} L ${x + w * 0.3} ${yardY - 6} M ${x} ${topY + 6} L ${x - w * 0.26} ${waterY - 6} M ${x} ${topY + 6} L ${x + w * 0.28} ${waterY - 6}" stroke="var(--od-ink)" stroke-width="0.7" opacity="0.55" fill="none"/>
    <path d="M ${x + w * 0.3} ${yardY - 5} L ${x + w * 0.3} ${yardY + 12}" stroke="var(--od-ink)" stroke-width="0.7" opacity="0.6"/>
    <circle cx="${x}" cy="${topY - 3}" r="2.2" fill="var(--od-paper)" stroke="var(--od-ink)" stroke-width="1"/>
    <path d="M ${x - 16} ${waterY} Q ${x} ${waterY - 6} ${x + 16} ${waterY}" fill="var(--od-sand)" fill-opacity="0.6" stroke="var(--od-ink)" stroke-width="1"/>
    <line x1="0" y1="${waterY}" x2="${w}" y2="${waterY}" stroke="var(--od-ink)" stroke-width="0.8" opacity="0.3"/>
  </svg>`;
  }
  function flagClothSVG(label, sub) {
    return `<svg width="132" height="56" viewBox="0 0 132 56" aria-hidden="true">
    <line x1="3" y1="2" x2="3" y2="54" stroke="var(--od-ink)" stroke-width="1.1"/>
    <g filter="url(#od-wobble)">
      <path class="od-flag-face" d="M4 5 Q66 0 128 6 Q120 17 128 28 Q66 35 4 30 Z" fill="var(--od-paper)" stroke="var(--od-ink)" stroke-width="1.1" stroke-linejoin="round"/>
    </g>
    <text class="od-flag-label" x="12" y="19" font-size="14" font-weight="700" fill="var(--od-ink)" style="font-family:var(--od-sans)">${esc(label)}</text>
    <text class="od-flag-sub" x="12" y="28.5" font-size="12" fill="var(--od-secondary)" style="font-family:var(--od-mono)">${esc(sub)}</text>
  </svg>`;
  }
  function shortMoney(v) {
    const a = Math.abs(v);
    const sign = v < 0 ? "-" : "";
    if (a >= 1e4) return `${sign}\xA5${(a / 1e4).toFixed(a >= 1e6 ? 0 : 1)}\u4E07`;
    return `${sign}\xA5${Math.round(a).toLocaleString("zh-CN")}`;
  }
  function savingsChartSVG(a, b, w, h) {
    const { l, r, t, b: pb } = CHART_PAD;
    const iw = w - l - r;
    const ih = h - t - pb;
    const vals = [...a.months.map((m) => m.closingSavings), ...b.months.map((m) => m.closingSavings), 0];
    let lo = Math.min(...vals);
    let hi = Math.max(...vals);
    const span = Math.max(1, hi - lo);
    lo -= span * 0.08;
    hi += span * 0.08;
    const x = (m) => l + (m - 1) / 35 * iw;
    const y = (v) => t + (1 - (v - lo) / (hi - lo)) * ih;
    const zeroY = y(0);
    let grid = "";
    for (let i = 0; i <= 4; i++) {
      const v = lo + (hi - lo) * i / 4;
      const gy = y(v);
      grid += `<line x1="${l}" y1="${gy}" x2="${w - r}" y2="${gy}" stroke="var(--od-ink)" stroke-width="0.6" opacity="0.08"/>`;
      grid += `<text x="${l - 8}" y="${gy + 4}" text-anchor="end" font-size="12" fill="var(--od-secondary)" style="font-family:var(--od-mono)">${shortMoney(v)}</text>`;
    }
    for (const m of [1, 6, 12, 18, 24, 30, 36]) {
      grid += `<line x1="${x(m)}" y1="${t}" x2="${x(m)}" y2="${h - pb}" stroke="var(--od-ink)" stroke-width="0.6" opacity="0.06"/>`;
      grid += `<text x="${x(m)}" y="${h - pb + 18}" text-anchor="middle" font-size="12" fill="var(--od-secondary)" style="font-family:var(--od-mono)">${m}\u6708</text>`;
    }
    const deficit = lo < 0 ? `<rect x="${l}" y="${zeroY}" width="${iw}" height="${Math.max(0, h - pb - zeroY)}" fill="var(--od-risk-soft)"/><rect x="${l}" y="${zeroY}" width="${iw}" height="${Math.max(0, h - pb - zeroY)}" fill="url(#od-hatch45)"/><line x1="${l}" y1="${zeroY}" x2="${w - r}" y2="${zeroY}" stroke="var(--od-risk)" stroke-width="1" stroke-dasharray="5 4" opacity="0.7"/>` : "";
    const line = (res, color) => {
      const d = res.months.map((m, i) => `${i === 0 ? "M" : "L"} ${x(m.month).toFixed(1)} ${y(m.closingSavings).toFixed(1)}`).join(" ");
      let dots = "";
      for (const m of res.months) {
        if (m.appliedEventIds.length > 0) {
          dots += `<circle cx="${x(m.month).toFixed(1)}" cy="${y(m.closingSavings).toFixed(1)}" r="3" fill="var(--od-paper)" stroke="${color}" stroke-width="1.1"/>`;
        }
      }
      return `<path d="${d}" fill="none" stroke="${color}" stroke-width="1.25" stroke-linejoin="round" stroke-linecap="round"/>${dots}`;
    };
    let reefs = "";
    const negMonths = [...new Set([...a.months, ...b.months].filter((m) => m.closingSavings < 0).map((m) => m.month))];
    negMonths.forEach((m, i) => {
      const rx = x(m);
      const ry = zeroY + 7 + i % 2 * 6;
      reefs += `<path d="M ${rx - 5} ${ry + 6} L ${rx} ${ry} L ${rx + 5} ${ry + 6} Z" fill="var(--od-risk)" opacity="0.75"/>`;
    });
    return `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="36 \u4E2A\u6708\u8D44\u4EA7\u8D70\u52BF\u56FE">
    ${grid}${deficit}
    ${line(b, "var(--od-b)")}
    ${line(a, "var(--od-now)")}
    ${reefs}
    <g style="font-family:var(--od-sans)" font-size="12">
      <line x1="${w - r - 118}" y1="${t - 8}" x2="${w - r - 96}" y2="${t - 8}" stroke="var(--od-now)" stroke-width="1.25"/>
      <text x="${w - r - 90}" y="${t - 4}" fill="var(--od-secondary)">\u822A\u7EBF A</text>
      <line x1="${w - r - 46}" y1="${t - 8}" x2="${w - r - 24}" y2="${t - 8}" stroke="var(--od-b)" stroke-width="1.25"/>
      <text x="${w - r - 18}" y="${t - 4}" fill="var(--od-secondary)">\u822A\u7EBF B</text>
    </g>
  </svg>`;
  }
  function destSVG(w, h) {
    const waterY = h - ART_WATER.dest;
    const x = w * 0.68;
    const baseY = waterY - 8;
    const rocks = `M ${x - 70} ${waterY} Q ${x - 40} ${baseY - 12} ${x} ${baseY - 5} Q ${x + 44} ${baseY - 14} ${x + 78} ${waterY} Z`;
    return `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" aria-hidden="true">
    <path d="${rocks}" fill="var(--od-sand)" fill-opacity="0.55" stroke="var(--od-ink)" stroke-width="1.1" stroke-linejoin="round"/>
    <path d="${rocks}" fill="url(#od-hatch45)" stroke="none"/>
    ${lighthouse(x, baseY, h * 0.56)}
    <line x1="0" y1="${waterY}" x2="${w}" y2="${waterY}" stroke="var(--od-ink)" stroke-width="0.8" opacity="0.3"/>
  </svg>`;
  }
  function compassSVG() {
    return `<svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
    <circle cx="12" cy="12" r="9.5" fill="none" stroke="var(--od-ink)" stroke-width="1.1"/>
    <path d="M12 4.5 L14 12 L12 19.5 L10 12 Z" fill="var(--od-now)" stroke="none" opacity="0.85"/>
    <circle cx="12" cy="12" r="1.6" fill="var(--od-paper)" stroke="var(--od-ink)" stroke-width="0.9"/>
  </svg>`;
  }

  // src/site/voyage.ts
  var ACT_COUNT = 5;
  var LAMBDA = 4.5;
  var MAGNET_IDLE_MS = 240;
  var MAGNET_GLIDE_MS = 420;
  var JUMP_GLIDE_MS = 640;
  var SKY_DAY = [
    [[232, 223, 210], [244, 239, 228]],
    [[220, 230, 232], [242, 241, 233]],
    [[201, 212, 214], [232, 234, 228]],
    [[234, 217, 190], [244, 236, 220]],
    [[227, 198, 192], [240, 226, 214]]
  ];
  var SKY_NIGHT = [
    [[19, 28, 42], [15, 22, 32]],
    [[16, 26, 40], [15, 22, 32]],
    [[18, 32, 44], [16, 24, 35]],
    [[26, 34, 48], [19, 26, 38]],
    [[36, 36, 56], [22, 26, 40]]
  ];
  var WAKE_SVG = `<svg class="wake" width="72" height="12" viewBox="0 0 72 12" aria-hidden="true">
  <path d="M2 5 Q 18 1.5 34 5 T 70 5" fill="none" stroke="var(--od-tick)" stroke-width="1" stroke-linecap="round"/>
  <path d="M8 9 Q 24 6 40 9 T 66 9" fill="none" stroke="var(--od-tick)" stroke-width="0.7" opacity="0.6" stroke-linecap="round"/>
</svg>`;
  function easeInOutCubic(t) {
    return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  }
  function lerpColor(a, b, t) {
    const c = a.map((v, i) => Math.round(v + ((b[i] ?? v) - v) * t));
    return `rgb(${c[0]},${c[1]},${c[2]})`;
  }
  var Voyage = class {
    constructor(container, opts) {
      this.target = 0;
      this.cur = 0;
      this.raf = 0;
      this.lastT = 0;
      this.lastInputT = 0;
      this.glide = null;
      this.glideExpectedY = 0;
      this.heel = 0;
      this.chapter = -1;
      this.night = false;
      this.lastSky = "";
      this.W = 0;
      this.H = 0;
      this.range = 1;
      this.mobile = false;
      this.reduced = false;
      this.acts = [];
      this.markInput = () => {
        this.lastInputT = performance.now();
        this.glide = null;
      };
      this.onVis = () => {
        if (document.hidden) {
          cancelAnimationFrame(this.raf);
          this.raf = 0;
        } else if (!this.raf) {
          this.lastT = performance.now();
          this.raf = requestAnimationFrame(this.tick);
        }
      };
      this.layout = () => {
        this.W = window.innerWidth;
        this.H = window.innerHeight;
        this.mobile = this.W <= 900;
        this.container.classList.toggle("is-mobile", this.mobile);
        this.range = Math.max(1, this.container.offsetHeight - this.H);
        if (this.mobile) {
          this.bg.style.width = "100%";
          this.mid.style.width = "100%";
          this.fg.style.width = "100%";
          this.bg.innerHTML = "";
          this.fg.innerHTML = "";
          this.seaHost.innerHTML = seaLayer(this.W, this.H);
          this.acts.forEach((a) => {
            a.style.left = "";
            a.style.width = "";
          });
          this.bg.style.transform = "";
          this.mid.style.transform = "";
          this.fg.style.transform = "";
          return;
        }
        this.bg.style.width = `${this.W * 2.2}px`;
        this.mid.style.width = `${this.W * ACT_COUNT}px`;
        this.fg.style.width = `${this.W * 6}px`;
        this.bg.style.height = `${this.H}px`;
        this.mid.style.height = `${this.H}px`;
        this.fg.style.height = `${this.H}px`;
        this.bg.innerHTML = bgLayer(this.W * 2.2, this.H);
        this.seaHost.innerHTML = seaLayer(this.W * ACT_COUNT, this.H);
        this.fg.innerHTML = fgLayer(this.W * 6, this.H);
        this.acts.forEach((a, i) => {
          a.style.left = `${i * this.W}px`;
          a.style.width = `${this.W}px`;
        });
      };
      this.onScroll = () => {
        if (this.mobile) {
          const y = window.scrollY;
          let idx = 0;
          for (let i = 0; i < this.acts.length; i++) {
            const a = this.acts[i];
            if (a && a.offsetTop - this.H * 0.4 <= y) idx = i;
          }
          this.setChapter(idx);
          this.opts.onProgress(idx / (ACT_COUNT - 1));
          return;
        }
        if (this.glide && Math.abs(window.scrollY - this.glideExpectedY) > 3) {
          this.glide = null;
          this.lastInputT = performance.now();
        }
        const top = this.container.offsetTop;
        this.target = Math.min(1, Math.max(0, (window.scrollY - top) / this.range));
      };
      this.tick = (t) => {
        this.raf = requestAnimationFrame(this.tick);
        const dt = Math.min(0.05, Math.max(1e-3, (t - this.lastT) / 1e3));
        this.lastT = t;
        if (this.mobile) return;
        if (!this.reduced && !this.glide && t - this.lastInputT > MAGNET_IDLE_MS && !this.opts.isDrawerOpen?.()) {
          const nearest = Math.round(this.target * (ACT_COUNT - 1)) / (ACT_COUNT - 1);
          if (Math.abs(this.target - nearest) > 2e-3) {
            this.startGlide(this.container.offsetTop + nearest * this.range, MAGNET_GLIDE_MS);
          }
        }
        if (this.glide) {
          const k = Math.min(1, (t - this.glide.start) / this.glide.dur);
          const y = this.glide.from + (this.glide.to - this.glide.from) * easeInOutCubic(k);
          this.glideExpectedY = y;
          window.scrollTo(0, y);
          this.target = Math.min(1, Math.max(0, (y - this.container.offsetTop) / this.range));
          if (k >= 1) this.glide = null;
        }
        if (this.reduced) this.cur = this.target;
        else {
          this.cur += (this.target - this.cur) * (1 - Math.exp(-LAMBDA * dt));
          if (Math.abs(this.target - this.cur) < 4e-4) this.cur = this.target;
        }
        const p = this.cur;
        const travel = (ACT_COUNT - 1) * this.W;
        this.bg.style.transform = `translate3d(${-p * travel * 0.3}px,0,0)`;
        this.mid.style.transform = `translate3d(${-p * travel}px,0,0)`;
        this.fg.style.transform = `translate3d(${-p * travel * 1.25}px,0,0)`;
        this.paintSky(p);
        this.setChapter(Math.round(p * (ACT_COUNT - 1)));
        this.opts.onProgress(p);
        this.placeBoats(p, t, dt);
      };
      this.container = container;
      this.opts = opts;
      this.stage = container.querySelector(".stage");
      this.bg = container.querySelector(".layer-bg");
      this.mid = container.querySelector(".layer-mid");
      this.fg = container.querySelector(".layer-fg");
      this.seaHost = container.querySelector(".sea-host");
      this.reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const boats = document.createElement("div");
      boats.className = "boats";
      boats.innerHTML = `<div class="boat boat-a">${boatSVG("magenta", 76)}${WAKE_SVG}</div><div class="boat boat-b">${boatSVG("ink", 68)}${WAKE_SVG}</div>`;
      this.stage.appendChild(boats);
      this.boatA = boats.querySelector(".boat-a");
      this.boatB = boats.querySelector(".boat-b");
      this.wakeA = this.boatA.querySelector(".wake");
      this.wakeB = this.boatB.querySelector(".wake");
      this.acts = Array.from(this.mid.querySelectorAll(".act"));
      window.addEventListener("scroll", this.onScroll, { passive: true });
      window.addEventListener("resize", this.layout);
      window.addEventListener("wheel", this.markInput, { passive: true });
      window.addEventListener("touchstart", this.markInput, { passive: true });
      window.addEventListener("pointerdown", this.markInput, { passive: true });
      window.addEventListener("keydown", this.markInput);
      document.addEventListener("visibilitychange", this.onVis);
      this.layout();
      this.onScroll();
      this.lastT = performance.now();
      this.lastInputT = this.lastT;
      this.raf = requestAnimationFrame(this.tick);
    }
    setTheme(night) {
      this.night = night;
      this.lastSky = "";
    }
    setChapter(i) {
      if (i !== this.chapter) {
        this.chapter = i;
        this.opts.onChapter(i);
      }
    }
    startGlide(toY, dur) {
      if (this.reduced) {
        window.scrollTo(0, toY);
        this.target = Math.min(1, Math.max(0, (toY - this.container.offsetTop) / this.range));
        return;
      }
      this.glide = { from: window.scrollY, to: toY, start: performance.now(), dur };
      this.glideExpectedY = window.scrollY;
    }
    paintSky(p) {
      const kf = this.night ? SKY_NIGHT : SKY_DAY;
      const f = Math.min(3.999, Math.max(0, p * (ACT_COUNT - 1)));
      const i = Math.floor(f);
      const t = f - i;
      const top = lerpColor(kf[i][0], kf[i + 1][0], t);
      const bottom = lerpColor(kf[i][1], kf[i + 1][1], t);
      const key = `${top}|${bottom}`;
      if (key === this.lastSky) return;
      this.lastSky = key;
      this.stage.style.setProperty("--od-sky-top", top);
      this.stage.style.setProperty("--od-sky-bottom", bottom);
    }
    placeBoats(p, t, dt) {
      const seaY = this.H * SEA_RATIO;
      const x = this.W * (0.13 + p * 0.6);
      const diverge = Math.min(1, Math.max(0, (p - 0.12) / 0.3));
      const bobA = Math.sin(t / 620) * 3;
      const bobB = Math.sin(t / 700 + 1.4) * 3;
      const yA = seaY - 40 - diverge * 14 + bobA;
      const yB = seaY + 4 + diverge * 16 + bobB;
      const velocity = this.target - this.cur;
      const heelTarget = Math.max(-5, Math.min(5, velocity * 260));
      this.heel += (heelTarget - this.heel) * (1 - Math.exp(-9 * dt));
      const speed = Math.min(1, Math.abs(velocity) * 18);
      const wakeOp = Math.min(0.45, Math.abs(velocity) * 26);
      const dir = velocity >= 0 ? 1 : -1;
      for (const [boat, wake, y, bx, heelScale] of [
        [this.boatA, this.wakeA, yA, x, 1],
        [this.boatB, this.wakeB, yB, x - 26, 0.8]
      ]) {
        boat.style.transform = `translate3d(${bx}px, ${y}px, 0) rotate(${this.heel * heelScale}deg)`;
        wake.style.opacity = wakeOp.toFixed(3);
        wake.style.left = dir > 0 ? "-74px" : "80px";
        wake.style.transform = `scaleX(${dir * (0.4 + speed * 0.8)})`;
      }
    }
    goTo(index) {
      const i = Math.min(ACT_COUNT - 1, Math.max(0, index));
      this.lastInputT = performance.now();
      if (this.mobile) {
        this.acts[i]?.scrollIntoView({ behavior: this.reduced ? "auto" : "smooth", block: "start" });
        return;
      }
      this.startGlide(this.container.offsetTop + i / (ACT_COUNT - 1) * this.range, JUMP_GLIDE_MS);
    }
    next() {
      this.goTo(this.chapter + 1);
    }
    prev() {
      this.goTo(this.chapter - 1);
    }
    get currentChapter() {
      return Math.max(0, this.chapter);
    }
    destroy() {
      cancelAnimationFrame(this.raf);
      window.removeEventListener("scroll", this.onScroll);
      window.removeEventListener("resize", this.layout);
      window.removeEventListener("wheel", this.markInput);
      window.removeEventListener("touchstart", this.markInput);
      window.removeEventListener("pointerdown", this.markInput);
      window.removeEventListener("keydown", this.markInput);
      document.removeEventListener("visibilitychange", this.onVis);
    }
  };

  // src/site/nav.ts
  var CHAPTERS = ["01 \u8BBE\u5B9A\u8D77\u70B9", "02 \u7B2C\u4E00\u5E74", "03 \u5B63\u98CE\u53D8\u6570", "04 \u4E09\u5E74\u66F2\u7EBF", "05 \u7EC8\u5C40\u5224\u51B3"];
  var Nav = class {
    constructor(opts) {
      this.opts = opts;
      const nav = document.createElement("nav");
      nav.className = "topnav";
      nav.setAttribute("aria-label", "\u4E3B\u5BFC\u822A");
      nav.innerHTML = `
      <div class="nav-brand">
        <span class="brand-name">One Decision</span>
        <span class="brand-sub">36\u4E2A\u6708\u5E73\u884C\u4EBA\u751F\u6A21\u62DF\u5668</span>
      </div>
      <div class="nav-steps" role="tablist" aria-label="\u4E94\u5E55\u5BFC\u822A">
        ${CHAPTERS.map((c, i) => `<button class="nav-step" data-jump="${i}" type="button" role="tab">${c}</button>`).join("")}
      </div>
      <div class="nav-actions">
        <button class="nav-theme" data-theme type="button" aria-pressed="false">${compassSVG()}<span data-theme-label>\u7EB8\u672C\u767D\u5929</span></button>
        <button class="nav-drawer" data-drawer type="button"><span aria-hidden="true">\u2699</span> \u5168\u90E8\u53C2\u6570\u4E0E\u4E8B\u4EF6</button>
        <button class="nav-reset" data-reset type="button"><span aria-hidden="true">\u21BA</span> \u91CD\u7F6E</button>
      </div>`;
      document.body.appendChild(nav);
      this.root = nav;
      this.themeBtn = nav.querySelector("[data-theme]");
      this.themeBtn.addEventListener("click", () => this.opts.onToggleTheme());
      nav.querySelector("[data-drawer]")?.addEventListener("click", () => this.opts.onOpenDrawer());
      nav.querySelector("[data-reset]")?.addEventListener("click", () => this.opts.onReset());
      nav.querySelectorAll("[data-jump]").forEach((b) => {
        b.addEventListener("click", () => this.opts.onJump(Number(b.dataset.jump)));
      });
    }
    setChapter(i) {
      this.root.querySelectorAll("[data-jump]").forEach((b) => {
        const current = Number(b.dataset.jump) === i;
        b.classList.toggle("is-current", current);
        b.setAttribute("aria-selected", String(current));
      });
    }
    setTheme(night) {
      this.themeBtn.setAttribute("aria-pressed", String(night));
      this.themeBtn.querySelector("[data-theme-label]").textContent = night ? "\u591C\u822A\u6DF1\u8272" : "\u7EB8\u672C\u767D\u5929";
      this.themeBtn.title = night ? "\u5207\u6362\u5230\u7EB8\u672C\u767D\u5929\uFF08\u6D45\u8272\u6A21\u5F0F\uFF09" : "\u5207\u6362\u5230\u591C\u822A\u6DF1\u8272\uFF08\u6DF1\u8272\u6A21\u5F0F\uFF09";
    }
  };

  // src/site/drawer.ts
  function esc2(s) {
    return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }
  var TABS = ["\u822A\u7EBF A \u8BE6\u53C2", "\u822A\u7EBF B \u8BE6\u53C2", "\u4EBA\u751F\u4E8B\u4EF6\u7F16\u6392", "36 \u4E2A\u6708\u660E\u7EC6"];
  var FIELDS = [
    { key: "routeName", label: "\u8DEF\u7EBF\u540D\u79F0", kind: "text" },
    { key: "city", label: "\u57CE\u5E02", kind: "text" },
    { key: "occupation", label: "\u804C\u4E1A", kind: "text" },
    { key: "initialSavings", label: "\u521D\u59CB\u5B58\u6B3E\uFF08\xA5\uFF09", kind: "number" },
    { key: "monthlyIncome", label: "\u7A0E\u540E\u6708\u85AA\uFF08\xA5\uFF09", kind: "number" },
    { key: "monthlyExpense", label: "\u6BCF\u6708\u652F\u51FA\uFF08\xA5\uFF09", kind: "number" },
    { key: "incomeGrowthRate", label: "\u5E74\u85AA\u6DA8\u5E45\uFF08%\uFF09", kind: "percent" }
  ];
  var IMPACT_FIELDS = {
    income_change: [{ key: "newMonthlyIncome", label: "\u65B0\u6708\u6536\u5165\uFF08\xA5\uFF09" }],
    job_change: [{ key: "newMonthlyIncome", label: "\u65B0\u6708\u6536\u5165\uFF08\xA5\uFF09" }, { key: "gapMonths", label: "\u7A7A\u7A97\u6708\u6570\uFF080\u201336\uFF09", integer: true }],
    income_pause: [{ key: "durationMonths", label: "\u6301\u7EED\u6708\u6570\uFF08\u7559\u7A7A=\u76F4\u5230\u518D\u5C31\u4E1A\uFF09", nullable: true, integer: true }],
    income_resume: [{ key: "monthlyIncome", label: "\u6062\u590D\u6708\u85AA\uFF08\u7559\u7A7A=\u6062\u590D\u539F\u5DE5\u8D44\uFF09", nullable: true }],
    exam_prep: [{ key: "monthlyIncome", label: "\u5907\u8003\u671F\u6708\u6536\u5165\uFF08\xA5\uFF09" }, { key: "prepCostPerMonth", label: "\u6BCF\u6708\u5907\u8003\u6210\u672C\uFF08\xA5\uFF09" }],
    exam_failure: [{ key: "newMonthlyIncome", label: "\u5C31\u4E1A\u6708\u85AA\uFF08\u8BA1\u5212\u4E3A\u5DE5\u4F5C\u65F6\u5FC5\u586B\uFF09" }],
    one_time_expense: [{ key: "amount", label: "\u4E00\u6B21\u6027\u91D1\u989D\uFF08\xA5\uFF09" }],
    expense_change: [{ key: "newMonthlyExpense", label: "\u65B0\u6708\u652F\u51FA\uFF08\xA5\uFF09" }]
  };
  var eventSeq = 0;
  var Drawer = class {
    constructor(store) {
      this.panels = [];
      this.tabBtns = [];
      this.eventSide = 0;
      this.isOpen = false;
      this.store = store;
      const scrim = document.createElement("div");
      scrim.className = "drawer-scrim";
      scrim.addEventListener("click", () => this.close());
      document.body.appendChild(scrim);
      this.scrim = scrim;
      const el = document.createElement("aside");
      el.className = "drawer";
      el.setAttribute("aria-hidden", "true");
      el.innerHTML = `
      <header class="drawer-head">
        <div>
          <h2>\u5168\u90E8\u53C2\u6570\u4E0E\u4E8B\u4EF6</h2>
          <p class="drawer-sub">\u5FAE\u8C03\u822A\u884C\u53C2\u6570 \xB7 \u5B9E\u65F6\u91CD\u7B97 36 \u4E2A\u6708\u822A\u7A0B</p>
        </div>
        <button class="drawer-close" data-close type="button" aria-label="\u5173\u95ED">\xD7</button>
      </header>
      <div class="drawer-tabs" role="tablist">
        ${TABS.map((t, i) => `<button data-tab="${i}" type="button" role="tab" aria-selected="${i === 0}">${t}</button>`).join("")}
      </div>
      <div class="drawer-body">
        <section class="drawer-panel" data-panel="0"></section>
        <section class="drawer-panel" data-panel="1" hidden></section>
        <section class="drawer-panel" data-panel="2" hidden></section>
        <section class="drawer-panel" data-panel="3" hidden></section>
      </div>`;
      document.body.appendChild(el);
      this.el = el;
      this.panels = Array.from(el.querySelectorAll("[data-panel]"));
      this.tabBtns = Array.from(el.querySelectorAll("[data-tab]"));
      el.querySelector("[data-close]")?.addEventListener("click", () => this.close());
      this.tabBtns.forEach((b, i) => b.addEventListener("click", () => this.selectTab(i)));
      this.renderForm(0);
      this.renderForm(1);
      this.renderEvents();
      this.renderMonthly();
      store.subscribe((_, source) => {
        if (source !== "drawer") this.syncForms();
        if (source !== "drawer-event-focus") this.renderEvents();
        this.renderMonthly();
      });
    }
    selectTab(i) {
      this.tabBtns.forEach((b, j) => b.setAttribute("aria-selected", String(i === j)));
      this.panels.forEach((p, j) => {
        p.hidden = i !== j;
      });
    }
    /* —— 标签页 1/2：路线详参 —— */
    renderForm(side) {
      const panel = this.panels[side];
      const route = this.store.snapshot.base[side];
      panel.innerHTML = `
      <p class="panel-note">\u76F4\u63A5\u586B\u5199\u771F\u5B9E\u6570\u5B57\uFF1B\u8D8A\u754C\u4F1A\u7ED9\u51FA\u4E2D\u6587\u63D0\u793A\uFF0C\u753B\u9762\u4FDD\u7559\u4E0A\u4E00\u6B21\u5408\u6CD5\u7ED3\u679C\u3002</p>
      <div class="field-rows">
        ${FIELDS.map((f) => {
        const v = f.kind === "percent" ? Math.round(route[f.key] * 1e3) / 10 : route[f.key];
        return `<div class="field-row">
            <label for="df-${side}-${f.key}">${f.label}</label>
            <input id="df-${side}-${f.key}" data-field="${f.key}" data-kind="${f.kind}" type="${f.kind === "text" ? "text" : "number"}" ${f.kind !== "text" ? 'step="any"' : ""} value="${esc2(String(v))}">
          </div>`;
      }).join("")}
      </div>
      <div class="field-errors" data-errors hidden></div>`;
      panel.querySelectorAll("input[data-field]").forEach((input) => {
        input.addEventListener("input", () => this.onFieldInput(side));
      });
    }
    onFieldInput(side) {
      const panel = this.panels[side];
      const draft = {};
      panel.querySelectorAll("input[data-field]").forEach((input) => {
        const key = input.dataset.field;
        if (input.dataset.kind === "percent") {
          draft[key] = input.value === "" ? "" : Number(input.value) / 100;
        } else {
          draft[key] = input.value;
        }
      });
      const res = adaptRouteInput(this.store.snapshot.base[side], draft);
      const errBox = panel.querySelector("[data-errors]");
      if (res.input) {
        errBox.hidden = true;
        errBox.innerHTML = "";
        this.store.setBase(side, res.input, "drawer");
      } else {
        errBox.hidden = false;
        errBox.innerHTML = res.errors.map((e) => `<p>\u26A0 ${esc2(e)}</p>`).join("");
      }
    }
    syncForms() {
      for (const side of [0, 1]) {
        const route = this.store.snapshot.base[side];
        this.panels[side].querySelectorAll("input[data-field]").forEach((input) => {
          if (input === document.activeElement || input.getRootNode() instanceof ShadowRoot && input.getRootNode().activeElement === input) return;
          const key = input.dataset.field;
          const v = input.dataset.kind === "percent" ? Math.round(route[key] * 1e3) / 10 : route[key];
          if (input.value !== String(v)) input.value = String(v);
        });
      }
    }
    /* —— 标签页 3：18 类人生事件编排 —— */
    renderEvents() {
      const panel = this.panels[2];
      if (panel.contains(document.activeElement) && document.activeElement?.tagName === "INPUT") return;
      const side = this.eventSide;
      const route = this.store.snapshot.base[side];
      const events = editableEventsOf(route);
      const typeOptions = EVENT_TYPE_GROUPS.map((g) => `<optgroup label="${g.label}">${g.types.map((t) => `<option value="${t}">${EVENT_TYPE_LABELS[t]}</option>`).join("")}</optgroup>`).join("");
      panel.innerHTML = `
      <div class="event-side" role="tablist" aria-label="\u9009\u62E9\u822A\u7EBF">
        <button data-eside="0" type="button" aria-selected="${side === 0}">\u822A\u7EBF A \xB7 ${esc2(route.routeName)}</button>
        <button data-eside="1" type="button" aria-selected="${side === 1}">\u822A\u7EBF B \xB7 ${esc2(this.store.snapshot.base[1].routeName)}</button>
      </div>
      <div class="event-list">
        ${events.length === 0 ? '<p class="panel-note">\u8FD9\u6761\u822A\u7EBF\u8FD8\u6CA1\u6709\u4EBA\u751F\u4E8B\u4EF6\u3002\u5728\u4E0B\u65B9\u6DFB\u52A0\u7B2C\u4E00\u4EF6\u3002</p>' : events.map((e) => `
          <div class="event-item">
            <span class="event-month num">\u7B2C${e.month}\u6708</span>
            <span class="event-type">${EVENT_TYPE_LABELS[e.eventType]}</span>
            <span class="event-title">${esc2(e.title)}</span>
            <button data-del="${esc2(e.eventId)}" type="button" aria-label="\u5220\u9664\u4E8B\u4EF6">\u5220\u9664</button>
          </div>`).join("")}
      </div>
      <div class="event-add">
        <h3>\u6DFB\u52A0\u4EBA\u751F\u4E8B\u4EF6\uFF0818 \u7C7B\uFF09</h3>
        <div class="field-row"><label for="ev-type">\u4E8B\u4EF6\u7C7B\u578B</label><select id="ev-type" data-ev="type">${typeOptions}</select></div>
        <div class="field-row"><label for="ev-month">\u53D1\u751F\u6708\u4EFD\uFF081\u201336\uFF09</label><input id="ev-month" data-ev="month" type="number" min="1" max="36" step="1" value="15"></div>
        <div class="field-row"><label for="ev-title">\u4E8B\u4EF6\u540D\u79F0</label><input id="ev-title" data-ev="title" type="text" placeholder="\u5982\uFF1A\u8DF3\u69FD\u5230\u65B0\u516C\u53F8"></div>
        <div data-impact></div>
        <div class="event-add-actions">
          <button class="primary" data-add type="button">\uFF0B \u6DFB\u52A0\u5E76\u91CD\u7B97</button>
        </div>
        <div class="field-errors" data-ev-errors hidden></div>
      </div>`;
      panel.querySelectorAll("[data-eside]").forEach((b) => {
        b.addEventListener("click", () => {
          this.eventSide = Number(b.dataset.eside);
          this.renderEvents();
        });
      });
      panel.querySelectorAll("[data-del]").forEach((b) => {
        b.addEventListener("click", () => this.removeEvent(b.dataset.del));
      });
      const typeSel = panel.querySelector('[data-ev="type"]');
      typeSel.addEventListener("change", () => this.renderImpactFields());
      this.renderImpactFields();
      panel.querySelector("[data-add]")?.addEventListener("click", () => this.addEvent());
    }
    renderImpactFields() {
      const panel = this.panels[2];
      const type = panel.querySelector('[data-ev="type"]').value;
      const kind = EXPECTED_IMPACT_KIND[type];
      const fields = IMPACT_FIELDS[kind] ?? [];
      const extra = type === "postgrad_success" || type === "city_migration" ? [{ key: "oneTimeCost", label: "\u4E00\u6B21\u6027\u8D39\u7528\uFF08\xA5\uFF0C\u53EF\u7559\u7A7A\uFF09", nullable: true }] : [];
      const planRow = kind === "exam_failure" ? `<div class="field-row"><label for="ev-plan">\u5931\u8D25\u540E\u8BA1\u5212</label><select id="ev-plan" data-ev="plan"><option value="work">\u76F4\u63A5\u5DE5\u4F5C</option><option value="continue_prep">\u7EE7\u7EED\u5907\u8003</option></select></div>` : "";
      panel.querySelector("[data-impact]").innerHTML = planRow + [...fields, ...extra].map((f) => `
      <div class="field-row">
        <label for="ev-${f.key}">${f.label}</label>
        <input id="ev-${f.key}" data-ev="${f.key}" type="number" step="${f.integer ? "1" : "any"}" value="${f.key === "gapMonths" ? "0" : ""}">
      </div>`).join("");
    }
    collectEvent() {
      const panel = this.panels[2];
      const get = (k) => panel.querySelector(`[data-ev="${k}"]`)?.value ?? "";
      const type = get("type");
      const month = Number(get("month"));
      const kind = EXPECTED_IMPACT_KIND[type];
      const impact = { kind };
      const errors = [];
      if (kind === "exam_failure") {
        impact.plan = get("plan");
        if (impact.plan === "work") {
          const n = Number(get("newMonthlyIncome"));
          if (get("newMonthlyIncome") === "" || !Number.isFinite(n)) errors.push("\u8BA1\u5212\u4E3A\u300C\u76F4\u63A5\u5DE5\u4F5C\u300D\u65F6\u5FC5\u987B\u586B\u5199\u5C31\u4E1A\u6708\u85AA\u3002");
          else impact.newMonthlyIncome = n;
        }
      } else {
        for (const f of [...IMPACT_FIELDS[kind] ?? [], ...type === "postgrad_success" || type === "city_migration" ? [{ key: "oneTimeCost", label: "\u4E00\u6B21\u6027\u8D39\u7528", nullable: true }] : []]) {
          const raw = get(f.key);
          if (raw === "") {
            if (f.nullable) {
              if (f.key !== "oneTimeCost") impact[f.key] = null;
            } else errors.push(`\u300C${f.label}\u300D\u4E0D\u80FD\u4E3A\u7A7A\u3002`);
            continue;
          }
          const n = Number(raw);
          if (!Number.isFinite(n)) errors.push(`\u300C${f.label}\u300D\u5FC5\u987B\u662F\u6570\u5B57\u3002`);
          else impact[f.key] = n;
        }
      }
      if (errors.length) return { errors };
      eventSeq += 1;
      const title = get("title").trim() || EVENT_TYPE_LABELS[type];
      const event = {
        eventId: `usr-${Date.now().toString(36)}-${eventSeq}`,
        eventType: type,
        month,
        title,
        financialImpact: impact
      };
      return { event, errors: [] };
    }
    commitEvents(events, source) {
      const base = this.store.snapshot.base[this.eventSide];
      const candidate = { ...base, lifeEvents: events, unemploymentEvents: [], majorExpenses: [] };
      const v = validateRouteInput(candidate);
      const errBox = this.panels[2].querySelector("[data-ev-errors]");
      if (!v.valid) {
        errBox.hidden = false;
        errBox.innerHTML = v.errors.map((e) => `<p>\u26A0 ${esc2(e)}</p>`).join("");
        return false;
      }
      errBox.hidden = true;
      this.store.setBase(this.eventSide, candidate, source);
      return true;
    }
    addEvent() {
      const { event, errors } = this.collectEvent();
      const errBox = this.panels[2].querySelector("[data-ev-errors]");
      if (!event) {
        errBox.hidden = false;
        errBox.innerHTML = errors.map((e) => `<p>\u26A0 ${esc2(e)}</p>`).join("");
        return;
      }
      const events = [...editableEventsOf(this.store.snapshot.base[this.eventSide]), event];
      if (this.commitEvents(events, "drawer-event")) this.renderEvents();
    }
    removeEvent(eventId) {
      const events = editableEventsOf(this.store.snapshot.base[this.eventSide]).filter((e) => e.eventId !== eventId);
      if (this.commitEvents(events, "drawer-event")) this.renderEvents();
    }
    /* —— 标签页 4：36 个月明细 —— */
    renderMonthly() {
      const panel = this.panels[3];
      const snap = this.store.snapshot;
      if (!snap.results[0] || !snap.results[1]) {
        panel.innerHTML = `<p class="panel-note">\u8F93\u5165\u5F85\u5B8C\u5584\uFF1A${esc2(snap.error ?? "\u7B49\u5F85\u5408\u6CD5\u8F93\u5165")}</p>`;
        return;
      }
      const table = (side) => {
        const res = snap.results[side];
        const name = snap.base[side].routeName;
        const rows = res.months.map((m) => {
          const evTitles = m.appliedEventIds.map((id) => res.events.find((e) => e.eventId === id)?.title ?? "").filter(Boolean).join("\u3001");
          return `<tr class="${m.closingSavings < 0 ? "is-deficit" : ""}">
          <td class="num">${m.month}</td>
          <td class="num">${formatCNY(m.effectiveIncome)}</td>
          <td class="num">${formatCNY(m.livingExpense)}</td>
          <td class="num">${m.extraExpense ? formatCNY(m.extraExpense) : "\u2014"}</td>
          <td class="num strong">${formatCNY(m.closingSavings)}</td>
          <td>${CAREER_STATUS_LABELS[m.careerStatus]}${evTitles ? `<span class="row-event" title="${esc2(evTitles)}">\u25C8</span>` : ""}</td>
        </tr>`;
        }).join("");
        return `<div class="monthly-block">
        <h3 class="monthly-title side-${side === 0 ? "a" : "b"}">\u822A\u7EBF ${side === 0 ? "A" : "B"} \xB7 ${esc2(name)} <span class="meta">\u4E09\u5E74\u672B ${formatCNY(res.totals.finalSavings)}</span></h3>
        <div class="monthly-scroll">
          <table class="monthly-table">
            <thead><tr><th>\u6708</th><th>\u5165\u8D26\u6536\u5165</th><th>\u751F\u6D3B\u652F\u51FA</th><th>\u4E00\u6B21\u6027</th><th>\u6708\u672B\u7ED3\u4F59</th><th>\u72B6\u6001</th></tr></thead>
            <tbody>${rows}</tbody>
          </table>
        </div>
      </div>`;
      };
      panel.innerHTML = table(0) + table(1);
    }
    /* —— 开合 —— */
    open() {
      if (this.isOpen) return;
      this.isOpen = true;
      this.syncForms();
      this.renderMonthly();
      this.el.classList.add("is-open");
      this.el.setAttribute("aria-hidden", "false");
      this.scrim.classList.add("is-open");
      document.documentElement.classList.add("drawer-lock");
      this.el.querySelector("[data-close]")?.focus();
    }
    close() {
      if (!this.isOpen) return;
      this.isOpen = false;
      this.el.classList.remove("is-open");
      this.el.setAttribute("aria-hidden", "true");
      this.scrim.classList.remove("is-open");
      document.documentElement.classList.remove("drawer-lock");
    }
    toggle() {
      if (this.isOpen) this.close();
      else this.open();
    }
  };

  // src/site/acts.ts
  function esc3(s) {
    return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }
  var SLIDERS = [
    { key: "initialSavings", label: "\u521D\u59CB\u5B58\u6B3E \xA5", min: 0, max: 5e5, step: 1e3 },
    { key: "monthlyIncome", label: "\u7A0E\u540E\u6708\u85AA \xA5", min: 0, max: 6e4, step: 500 },
    { key: "monthlyExpense", label: "\u6BCF\u6708\u652F\u51FA \xA5", min: 0, max: 4e4, step: 250 },
    { key: "incomeGrowthRate", label: "\u5E74\u85AA\u6DA8\u5E45 %", min: -20, max: 30, step: 0.5, percent: true }
  ];
  var FLAGS = [
    { id: "freeze", target: "A", label: "A \xB7 \u85AA\u8D44\u505C\u6DA8", sub: "\u6DA8\u5E45\u5F52\u96F6" },
    { id: "raise25", target: "A", label: "A \xB7 \u610F\u5916\u9AD8\u85AA", sub: "+25% \xB7 \u7B2C15\u6708" },
    { id: "cost25", target: "B", label: "B \xB7 \u652F\u51FA +25%", sub: "\u751F\u6D3B\u6210\u672C \xD71.25" },
    { id: "gap3", target: "B", label: "B \xB7 \u7A7A\u7A97 3 \u6708", sub: "\u7B2C15\u201317\u6708" }
  ];
  function year1(res) {
    return res.yearlySnapshots.find((s) => s.atMonth === 12);
  }
  function minOf12(res) {
    let amount = Infinity;
    let atMonth = 1;
    for (const m of res.months.slice(0, 12)) {
      if (m.closingSavings < amount) {
        amount = m.closingSavings;
        atMonth = m.month;
      }
    }
    return { amount, atMonth };
  }
  var Acts = class {
    constructor(mid, store, presets, opts) {
      this.actEls = [];
      this.activePreset = "campus";
      this.buoyNote = null;
      this.mid = mid;
      this.store = store;
      this.presets = presets;
      this.opts = opts;
      mid.innerHTML = `<div class="sea-host"></div>
      ${this.act1HTML()}
      ${this.act2HTML()}
      ${this.act3HTML()}
      ${this.act4HTML()}
      ${this.act5HTML()}`;
      this.actEls = Array.from(mid.querySelectorAll(".act"));
      this.wireAct1();
      this.wireAct2();
      this.wireAct3();
      this.wireAct4();
      this.wireAct5();
      store.subscribe((snap, source) => {
        this.syncCards(snap);
        if (source === "preset" || source === "reset") this.markPreset(source === "reset" ? "campus" : this.activePreset);
        this.renderDynamic(snap);
      });
      this.renderDynamic(store.snapshot);
    }
    /* ================= 第 1 幕 · 设定起点 ================= */
    cardHTML(side) {
      const r = this.store.snapshot.base[side];
      return `<div class="journal-card side-${side === 0 ? "a" : "b"}" data-card="${side}">
      <div class="journal-head">
        <span class="journal-tag">\u822A\u7EBF ${side === 0 ? "A" : "B"}</span>
        <input class="j-name" data-f="routeName" type="text" value="${esc3(r.routeName)}" aria-label="\u8DEF\u7EBF\u540D\u79F0">
        <input class="j-city" data-f="city" type="text" value="${esc3(r.city)}" aria-label="\u57CE\u5E02">
      </div>
      <div class="slider-grid">
        ${SLIDERS.map((s) => {
        const raw = s.percent ? Math.round(r[s.key] * 1e3) / 10 : r[s.key];
        const sliderV = Math.min(s.max, Math.max(s.min, raw));
        return `<div class="slider-cell">
            <label>${s.label}</label>
            <div class="slider-line">
              <input type="range" data-s="${s.key}" min="${s.min}" max="${s.max}" step="${s.step}" value="${sliderV}" aria-label="${s.label}\u6ED1\u6746">
              <input type="number" data-n="${s.key}" step="any" value="${raw}" aria-label="${s.label}\u6570\u503C">
            </div>
          </div>`;
      }).join("")}
      </div>
    </div>`;
    }
    act1HTML() {
      return `<section class="act act-1" data-act="0">
      <div class="art-host" data-art="coast"></div>
      <div class="act-inner">
        <p class="act-kicker">\u7B2C 1 \u5E55 \xB7 \u8BBE\u5B9A\u8D77\u70B9</p>
        <h1 class="act-title">\u4E24\u6761\u822A\u7EBF\uFF0C\u4E00\u573A 36 \u4E2A\u6708\u7684\u5E73\u884C\u4EBA\u751F</h1>
        <p class="act-lede">\u586B\u5165\u4F60\u7684\u771F\u5B9E\u6570\u5B57\uFF0C\u771F\u5B9E\u5F15\u64CE\u9010\u6708\u63A8\u6F14\u6536\u5165\u3001\u652F\u51FA\u3001\u4EBA\u751F\u4E8B\u4EF6\u4E0E\u8D44\u91D1\u7F3A\u53E3\u2014\u2014\u4E0D\u4F30\u6982\u7387\uFF0C\u53EA\u7B97\u8D26\u3002</p>
        <div class="trust-badges">
          <span>\u25C8 100% \u7EAF\u524D\u7AEF\u672C\u5730\u8BA1\u7B97</span><span>\u25C8 \u514D\u767B\u5F55 \xB7 \u514D API \xB7 \u65E0\u540E\u7AEF</span><span>\u25C8 \u5237\u65B0\u5373\u6E05\u7A7A \xB7 \u6570\u636E\u4E0D\u51FA\u6D4F\u89C8\u5668</span>
        </div>
        <div class="preset-row" role="group" aria-label="\u4E00\u952E\u5267\u672C\u6A21\u677F">
          ${this.presets.map((p) => `<button class="preset-chip" data-preset="${p.id}" type="button" title="${esc3(p.tagline)}">${esc3(p.label)}</button>`).join("")}
        </div>
        <div class="journal-duo">${this.cardHTML(0)}${this.cardHTML(1)}</div>
        <div class="preview-strip">
          <span class="preview-text" data-preview>\u2026</span>
          <button class="primary" data-start type="button">\u5F00\u59CB 36 \u4E2A\u6708\u822A\u884C\u63A8\u6F14 \u2192</button>
        </div>
        <div class="sail-hint" data-hint>\u5411\u4E0B\u6EDA\u52A8\uFF0C\u542F\u822A \u2304</div>
      </div>
    </section>`;
    }
    wireAct1() {
      const act = this.actEls[0];
      act.querySelectorAll("[data-preset]").forEach((b) => {
        b.addEventListener("click", () => {
          const p = this.presets.find((x) => x.id === b.dataset.preset);
          if (!p) return;
          this.activePreset = p.id;
          this.store.applyPreset(p.routes, "preset");
          this.markPreset(p.id);
        });
      });
      this.markPreset(this.activePreset);
      act.querySelectorAll("[data-card]").forEach((card) => {
        const side = Number(card.dataset.card);
        card.querySelectorAll("input[data-f]").forEach((input) => {
          input.addEventListener("input", () => this.commitField(side, { [input.dataset.f]: input.value }));
        });
        for (const s of SLIDERS) {
          const range = card.querySelector(`[data-s="${s.key}"]`);
          const num = card.querySelector(`[data-n="${s.key}"]`);
          const push = (rawStr, from) => {
            const n = Number(rawStr);
            if (!Number.isFinite(n)) return;
            if (from === "range") num.value = rawStr;
            else range.value = String(Math.min(s.max, Math.max(s.min, n)));
            this.commitField(side, { [s.key]: s.percent ? n / 100 : n });
          };
          range.addEventListener("input", () => push(range.value, "range"));
          num.addEventListener("input", () => push(num.value, "num"));
        }
      });
      act.querySelector("[data-start]")?.addEventListener("click", () => this.opts.onStart());
      const hint = act.querySelector("[data-hint]");
      const onScroll = () => {
        hint.classList.toggle("is-gone", window.scrollY > 60);
      };
      window.addEventListener("scroll", onScroll, { passive: true });
    }
    commitField(side, draft) {
      const res = adaptRouteInput(this.store.snapshot.base[side], draft);
      if (res.input) this.store.setBase(side, res.input, "act1");
    }
    markPreset(id) {
      this.actEls[0].querySelectorAll("[data-preset]").forEach((b) => {
        b.classList.toggle("is-active", b.dataset.preset === id);
        b.setAttribute("aria-pressed", String(b.dataset.preset === id));
      });
    }
    syncCards(snap) {
      for (const side of [0, 1]) {
        const card = this.actEls[0].querySelector(`[data-card="${side}"]`);
        const r = snap.base[side];
        card.querySelectorAll("input[data-f]").forEach((input) => {
          if (input === document.activeElement) return;
          const v = String(r[input.dataset.f]);
          if (input.value !== v) input.value = v;
        });
        for (const s of SLIDERS) {
          const raw = s.percent ? Math.round(r[s.key] * 1e3) / 10 : r[s.key];
          const range = card.querySelector(`[data-s="${s.key}"]`);
          const num = card.querySelector(`[data-n="${s.key}"]`);
          if (num !== document.activeElement) num.value = String(raw);
          if (range !== document.activeElement) range.value = String(Math.min(s.max, Math.max(s.min, raw)));
        }
      }
    }
    /* ================= 第 2 幕 · 第一年 ================= */
    act2HTML() {
      return `<section class="act act-2" data-act="1">
      <div class="art-host" data-art="islands"></div>
      <div class="act-inner act2-grid">
        <div class="act2-left">
          <p class="act-kicker">\u7B2C 2 \u5E55 \xB7 \u7B2C\u4E00\u5E74</p>
          <h2 class="act-title">\u51FA\u6E2F\u5341\u4E8C\u4E2A\u6708\uFF0C\u8D26\u672C\u5148\u8BF4\u8BDD</h2>
          <div class="branch-host" data-branch></div>
          <div class="buoy-note" data-buoy-note hidden></div>
          <div class="tide-row" data-tides></div>
        </div>
        <div class="act2-right">
          <div class="kpi-grid" data-kpis2></div>
          <p class="act-summary" data-summary2></p>
          <p class="meta">\u70B9\u51FB\u7B2C 6 / 12 \u6708\u6D6E\u6807\uFF0C\u67E5\u770B\u5F53\u6708\u4E24\u6761\u822A\u7EBF\u7684\u8D26\u76EE\u4E0E\u4E8B\u4EF6\u3002</p>
        </div>
      </div>
    </section>`;
    }
    wireAct2() {
      const act = this.actEls[1];
      act.addEventListener("click", (e) => {
        const buoy = e.target.closest("[data-buoy]");
        if (buoy) this.showBuoyNote(Number(buoy.dataset.buoy), buoy);
        else if (!e.target.closest("[data-buoy-note]")) this.hideBuoyNote();
      });
    }
    branchChartSVG(a, b, w, h) {
      const l = 52;
      const r = 18;
      const t = 16;
      const pb = 26;
      const iw = w - l - r;
      const ih = h - t - pb;
      const vals = [...a.months.slice(0, 12).map((m) => m.closingSavings), ...b.months.slice(0, 12).map((m) => m.closingSavings), 0];
      let lo = Math.min(...vals);
      let hi = Math.max(...vals);
      const span = Math.max(1, hi - lo);
      lo -= span * 0.1;
      hi += span * 0.1;
      const x = (m) => l + (m - 1) / 11 * iw;
      const y = (v) => t + (1 - (v - lo) / (hi - lo)) * ih;
      let grid = "";
      for (let i = 0; i <= 3; i++) {
        const v = lo + (hi - lo) * i / 3;
        const gy = y(v);
        const av = Math.abs(v);
        const label = `${v < 0 ? "\u2212" : ""}\xA5${av >= 1e4 ? `${(av / 1e4).toFixed(1)}\u4E07` : Math.round(av).toLocaleString("zh-CN")}`;
        grid += `<line x1="${l}" y1="${gy}" x2="${w - r}" y2="${gy}" stroke="var(--od-ink)" stroke-width="0.6" opacity="0.08"/><text x="${l - 6}" y="${gy + 4}" text-anchor="end" font-size="12" fill="var(--od-secondary)" style="font-family:var(--od-mono)">${label}</text>`;
      }
      for (const m of [1, 6, 12]) {
        grid += `<text x="${x(m)}" y="${h - 6}" text-anchor="middle" font-size="12" fill="var(--od-secondary)" style="font-family:var(--od-mono)">${m}\u6708</text>`;
      }
      const line = (res, color) => {
        const d = res.months.slice(0, 12).map((m, i) => `${i === 0 ? "M" : "L"} ${x(m.month).toFixed(1)} ${y(m.closingSavings).toFixed(1)}`).join(" ");
        return `<path d="${d}" fill="none" stroke="${color}" stroke-width="1.25" stroke-linecap="round" stroke-linejoin="round"/>`;
      };
      let buoys = "";
      for (const m of [6, 12]) {
        const bx = x(m);
        const by = Math.min(y(a.months[m - 1].closingSavings), y(b.months[m - 1].closingSavings)) - 14;
        buoys += `<g class="buoy" data-buoy="${m}" role="button" tabindex="0" aria-label="\u7B2C${m}\u6708\u6D6E\u6807" style="cursor:pointer">
        <circle cx="${bx}" cy="${by}" r="9" fill="var(--od-paper)" stroke="var(--od-ink)" stroke-width="1.1"/>
        <text x="${bx}" y="${by + 4}" text-anchor="middle" font-size="11" font-weight="700" fill="var(--od-ink)" style="font-family:var(--od-mono)">${m}</text>
        <line x1="${bx}" y1="${by + 9}" x2="${bx}" y2="${by + 16}" stroke="var(--od-ink)" stroke-width="0.8" opacity="0.6"/>
      </g>`;
      }
      return `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="\u7B2C\u4E00\u5E74\u5B58\u6B3E\u5206\u5C94\u56FE">
      ${grid}${line(b, "var(--od-b)")}${line(a, "var(--od-now)")}${buoys}
      <g font-size="12" style="font-family:var(--od-sans)">
        <line x1="${l + 6}" y1="${h - pb - 8}" x2="${l + 28}" y2="${h - pb - 8}" stroke="var(--od-now)" stroke-width="1.25"/>
        <text x="${l + 34}" y="${h - pb - 4}" fill="var(--od-secondary)">\u822A\u7EBF A</text>
        <line x1="${l + 86}" y1="${h - pb - 8}" x2="${l + 108}" y2="${h - pb - 8}" stroke="var(--od-b)" stroke-width="1.25"/>
        <text x="${l + 114}" y="${h - pb - 4}" fill="var(--od-secondary)">\u822A\u7EBF B</text>
      </g>
    </svg>`;
    }
    showBuoyNote(month, buoy) {
      const snap = this.store.snapshot;
      const note = this.actEls[1].querySelector("[data-buoy-note]");
      if (!snap.results[0] || !snap.results[1]) return;
      const rows = [0, 1].map((i) => {
        const res = snap.results[i];
        const m = res.months[month - 1];
        const evs = res.eventTimeline.filter((e) => e.month === month).map((e) => e.title);
        return `<p><strong class="side-${i === 0 ? "a" : "b"}-text">\u822A\u7EBF ${i === 0 ? "A" : "B"}</strong> \u6708\u672B <span class="num">${formatCNY(m.closingSavings)}</span> \xB7 \u5165\u8D26 ${formatCNY(m.effectiveIncome)} / \u652F\u51FA ${formatCNY(m.livingExpense + m.extraExpense)}${evs.length ? `<br><span class="meta">\u4E8B\u4EF6\uFF1A${esc3(evs.join("\u3001"))}</span>` : ""}</p>`;
      }).join("");
      note.innerHTML = `<button class="buoy-close" type="button" aria-label="\u5173\u95ED">\xD7</button><h4>\u7B2C ${month} \u6708 \xB7 \u6D6E\u6807\u8BFB\u6570</h4>${rows}`;
      note.hidden = false;
      const host = this.actEls[1].querySelector("[data-branch]");
      const hr = host.getBoundingClientRect();
      const br = buoy.getBoundingClientRect();
      note.style.left = `${Math.min(hr.width - 280, Math.max(0, br.left - hr.left - 120))}px`;
      note.style.top = `${br.top - hr.top + 26}px`;
      buoy.classList.add("is-rippling");
      window.setTimeout(() => buoy.classList.remove("is-rippling"), 700);
      this.buoyNote = note;
      note.querySelector(".buoy-close")?.addEventListener("click", () => this.hideBuoyNote());
    }
    hideBuoyNote() {
      const note = this.actEls[1].querySelector("[data-buoy-note]");
      note.hidden = true;
      this.buoyNote = null;
    }
    renderAct2(snap) {
      const act = this.actEls[1];
      const host = act.querySelector("[data-branch]");
      const tides = act.querySelector("[data-tides]");
      const kpis = act.querySelector("[data-kpis2]");
      const summary = act.querySelector("[data-summary2]");
      if (!snap.results[0] || !snap.results[1]) {
        host.innerHTML = `<p class="panel-note">${esc3(snap.error ?? "\u8F93\u5165\u5F85\u5B8C\u5584")}</p>`;
        tides.innerHTML = "";
        kpis.innerHTML = "";
        summary.textContent = "";
        return;
      }
      const a = snap.results[0];
      const b = snap.results[1];
      const W = window.innerWidth;
      const H = window.innerHeight;
      const cw = Math.max(320, Math.min(560, W * 0.4));
      const ch = Math.max(160, Math.min(240, H * 0.28));
      host.innerHTML = this.branchChartSVG(a, b, cw, ch);
      const ya = year1(a);
      const yb = year1(b);
      const max = Math.max(1, Math.abs(ya.savings), Math.abs(yb.savings));
      tides.innerHTML = [ya, yb].map((s, i) => {
        const pct = Math.max(4, Math.min(100, Math.abs(s.savings) / max * 100));
        const name = snap.base[i].routeName;
        const neg = s.savings < 0;
        return `<div class="tide side-${i === 0 ? "a" : "b"}">
        <div class="tide-col"><div class="tide-fill${neg ? " is-negative" : ""}" style="height:${pct.toFixed(1)}%"><span class="tide-hatch"></span></div></div>
        <div class="tide-meta"><span class="tide-name">${esc3(name)}</span><span class="num tide-val${neg ? " risk-text" : ""}">${formatCNY(s.savings)}</span><span class="meta">\u7B2C 12 \u6708\u672B\u5B58\u6B3E${neg ? " \xB7 \u5DF2\u7A7F\u5E95" : ""}</span></div>
      </div>`;
      }).join("");
      const d = ya.savings - yb.savings;
      const ma = minOf12(a);
      const mb = minOf12(b);
      const lower = ma.amount <= mb.amount ? { ...ma, name: snap.base[0].routeName, side: "A" } : { ...mb, name: snap.base[1].routeName, side: "B" };
      kpis.innerHTML = `
      <div class="kpi"><span class="kpi-label">\u822A\u7EBF A \xB7 \u5E74\u672B\u5B58\u6B3E</span><span class="kpi-value num side-a-text">${formatCNY(ya.savings)}</span></div>
      <div class="kpi"><span class="kpi-label">\u822A\u7EBF B \xB7 \u5E74\u672B\u5B58\u6B3E</span><span class="kpi-value num side-b-text">${formatCNY(yb.savings)}</span></div>
      <div class="kpi"><span class="kpi-label">\u7B2C\u4E00\u5E74\u5DEE\u989D\uFF08A\u2212B\uFF09</span><span class="kpi-value num ${d >= 0 ? "side-a-text" : "side-b-text"}">${d >= 0 ? "+" : "\u2212"}${formatCNY(Math.abs(d))}</span></div>
      <div class="kpi"><span class="kpi-label">\u66F4\u4F4E\u73B0\u91D1\u5E95\u7EBF</span><span class="kpi-value num ${lower.amount < 0 ? "risk-text" : ""}">${formatCNY(lower.amount)}</span><span class="meta">${esc3(lower.name)} \xB7 \u7B2C ${lower.atMonth} \u6708</span></div>`;
      const evCount = a.eventTimeline.filter((e) => e.month <= 12).length + b.eventTimeline.filter((e) => e.month <= 12).length;
      summary.textContent = `\u7B2C\u4E00\u5E74\uFF0C\u300C${snap.base[0].routeName}\u300D\u5165\u8D26 ${formatCNY(ya.cumulativeIncome)}\u3001\u82B1\u6389 ${formatCNY(ya.cumulativeExpense)}\uFF1B\u300C${snap.base[1].routeName}\u300D\u5165\u8D26 ${formatCNY(yb.cumulativeIncome)}\u3001\u82B1\u6389 ${formatCNY(yb.cumulativeExpense)}\u3002\u4E24\u6761\u822A\u7EBF\u5171\u89E6\u53D1 ${evCount} \u4EF6\u4EBA\u751F\u4E8B\u4EF6\uFF0C\u8D26\u672C\u5DF2\u9010\u6708\u8BB0\u5165\u822A\u6D77\u65E5\u5FD7\u3002`;
    }
    /* ================= 第 3 幕 · 季风变数 ================= */
    act3HTML() {
      return `<section class="act act-3" data-act="2">
      <div class="art-host" data-art="mast"></div>
      <div class="act-inner act3-grid">
        <div class="act3-left">
          <p class="act-kicker">\u7B2C 3 \u5E55 \xB7 \u5B63\u98CE\u53D8\u6570</p>
          <h2 class="act-title">\u5347\u8D77\u7684\u6BCF\u4E00\u9762\u65D7\uFF0C\u90FD\u4F1A\u6539\u5199\u8D26\u672C</h2>
          <p class="act-lede">\u538B\u529B\u6D4B\u8BD5\u4E0D\u662F\u5047\u8BBE\u6E38\u620F\uFF1A\u6BCF\u9762\u65D7\u90FD\u4F5C\u4E3A\u771F\u5B9E\u4E8B\u4EF6\u8FDB\u5165\u5F15\u64CE\uFF0C\u843D\u5728\u7B2C 15\u201318 \u6708\u3002</p>
          <div class="flag-rack">
            ${FLAGS.map((f) => `<button class="flag" data-flag="${f.id}" data-target="${f.target}" type="button" aria-pressed="false">${flagClothSVG(f.label, f.sub)}</button>`).join("")}
          </div>
          <div class="swan-row">
            <label for="swan-target">\u9ED1\u5929\u9E45\u843D\u70B9</label>
            <select id="swan-target" data-swan-target>
              <option value="A">\u822A\u7EBF A</option>
              <option value="B">\u822A\u7EBF B</option>
              <option value="both">\u4E24\u6761\u822A\u7EBF</option>
            </select>
            <button data-swan-roll type="button">\u{1F3B2} \u63B7\u4E00\u679A\u9ED1\u5929\u9E45</button>
            <button data-swan-undo type="button" disabled>\u64A4\u9500</button>
          </div>
          <p class="swan-announce" data-swan-announce>\u5C1A\u672A\u63B7\u51FA\u9ED1\u5929\u9E45\u3002\u5B83\u53EF\u80FD\u662F\u4E00\u6B21\u88C1\u64A4\uFF0C\u4E5F\u53EF\u80FD\u662F\u4E00\u7B14\u610F\u5916\u4E4B\u8D22\u3002</p>
        </div>
        <div class="act3-right">
          <h3 class="stream-title">\u7B2C\u4E8C\u5E74\u4E8B\u4EF6\u6D41 <span class="meta">\u7B2C 13\u201324 \u6708 \xB7 \u5B9E\u65F6</span></h3>
          <div class="event-stream" data-stream></div>
        </div>
      </div>
    </section>`;
    }
    wireAct3() {
      const act = this.actEls[2];
      act.querySelectorAll("[data-flag]").forEach((b) => {
        b.addEventListener("click", () => {
          this.store.toggleShock(b.dataset.flag, b.dataset.target, "flag");
        });
      });
      act.querySelector("[data-swan-roll]")?.addEventListener("click", () => {
        const target = act.querySelector("[data-swan-target]").value;
        this.store.rollSwan(target, "swan");
      });
      act.querySelector("[data-swan-undo]")?.addEventListener("click", () => this.store.undoSwan("swan-undo"));
    }
    renderAct3(snap) {
      const act = this.actEls[2];
      act.querySelectorAll("[data-flag]").forEach((b) => {
        const on = this.store.isShockActive(b.dataset.flag, b.dataset.target);
        b.classList.toggle("is-active", on);
        b.setAttribute("aria-pressed", String(on));
      });
      const undo = act.querySelector("[data-swan-undo]");
      undo.disabled = !snap.swan;
      const announce = act.querySelector("[data-swan-announce]");
      announce.textContent = snap.swan ? `${snap.swan.outcome.announce}\uFF08\u843D\u70B9\uFF1A${snap.swan.target === "both" ? "\u4E24\u6761\u822A\u7EBF" : `\u822A\u7EBF ${snap.swan.target}`}\uFF09` : "\u5C1A\u672A\u63B7\u51FA\u9ED1\u5929\u9E45\u3002\u5B83\u53EF\u80FD\u662F\u4E00\u6B21\u88C1\u64A4\uFF0C\u4E5F\u53EF\u80FD\u662F\u4E00\u7B14\u610F\u5916\u4E4B\u8D22\u3002";
      announce.classList.toggle("is-hit", Boolean(snap.swan));
      const stream = act.querySelector("[data-stream]");
      if (!snap.results[0] || !snap.results[1]) {
        stream.innerHTML = `<p class="panel-note">${esc3(snap.error ?? "\u8F93\u5165\u5F85\u5B8C\u5584")}</p>`;
        return;
      }
      const items = [0, 1].flatMap(
        (i) => snap.results[i].eventTimeline.filter((e) => e.month >= 13 && e.month <= 24).map((e) => ({ ...e, side: i }))
      ).sort((x, y) => x.month - y.month || x.side - y.side);
      stream.innerHTML = items.length === 0 ? '<p class="panel-note">\u7B2C\u4E8C\u5E74\u98CE\u5E73\u6D6A\u9759\uFF1A\u6CA1\u6709\u4E8B\u4EF6\u89E6\u53D1\u3002\u5347\u8D77\u4E00\u9762\u65D7\u6216\u63B7\u4E00\u679A\u9ED1\u5929\u9E45\u8BD5\u8BD5\u3002</p>' : items.map((e) => `<div class="stream-item">
          <span class="stream-month num">\u7B2C${e.month}\u6708</span>
          <span class="stream-side side-${e.side === 0 ? "a" : "b"}-text">${e.side === 0 ? "A" : "B"}</span>
          <div class="stream-body"><strong>${esc3(e.title)}</strong><span class="meta">${esc3(e.summary)}</span></div>
        </div>`).join("");
    }
    /* ================= 第 4 幕 · 三年曲线 ================= */
    act4HTML() {
      return `<section class="act act-4" data-act="3">
      <div class="act-inner">
        <p class="act-kicker">\u7B2C 4 \u5E55 \xB7 \u4E09\u5E74\u66F2\u7EBF</p>
        <h2 class="act-title">36 \u4E2A\u6708\uFF0C\u4E24\u6761\u5B58\u6B3E\u66F2\u7EBF\u7684\u5168\u7A0B\u6D77\u56FE</h2>
        <div class="act4-grid">
          <div class="chart-wrap">
            <div class="chart-host" data-chart></div>
            <div class="chart-ruler" data-ruler hidden></div>
            <div class="chart-note" data-chart-note hidden></div>
          </div>
          <div class="act4-side">
            <div class="kpi-grid kpi-col" data-kpis4></div>
            <details class="reef-details">
              <summary>\u6697\u7901\u6E05\u5355 \xB7 \u8D44\u91D1\u8F6C\u8D1F\u6708\u4EFD</summary>
              <div data-reefs></div>
            </details>
            <p class="meta">\u5728\u56FE\u4E0A\u79FB\u52A8\u6307\u9488\uFF0C\u8BFB\u53D6\u4EFB\u610F\u6708\u4EFD\u7684\u53CC\u65B9\u4F59\u989D\u4E0E\u5DEE\u989D\u3002</p>
          </div>
        </div>
      </div>
    </section>`;
    }
    wireAct4() {
      const wrap = this.actEls[3].querySelector(".chart-wrap");
      const ruler = wrap.querySelector("[data-ruler]");
      const note = wrap.querySelector("[data-chart-note]");
      wrap.addEventListener("pointermove", (e) => {
        const snap = this.store.snapshot;
        const host = wrap.querySelector("[data-chart]");
        const svg = host.querySelector("svg");
        if (!svg || !snap.results[0] || !snap.results[1]) return;
        const rect = host.getBoundingClientRect();
        const w = rect.width;
        const x = e.clientX - rect.left;
        const { l, r, t, b } = CHART_PAD;
        const iw = w - l - r;
        if (x < l - 6 || x > w - r + 6) {
          ruler.hidden = true;
          note.hidden = true;
          return;
        }
        const month = Math.min(36, Math.max(1, Math.round((x - l) / iw * 35) + 1));
        const px = l + (month - 1) / 35 * iw;
        ruler.hidden = false;
        ruler.style.left = `${px}px`;
        ruler.style.top = `${t}px`;
        ruler.style.height = `${rect.height - t - b}px`;
        const ma = snap.results[0].months[month - 1];
        const mb = snap.results[1].months[month - 1];
        const d = ma.closingSavings - mb.closingSavings;
        note.hidden = false;
        note.innerHTML = `<h4>\u7B2C ${month} \u6708</h4>
        <p><span class="side-a-text">A</span> <span class="num">${formatCNY(ma.closingSavings)}</span></p>
        <p><span class="side-b-text">B</span> <span class="num">${formatCNY(mb.closingSavings)}</span></p>
        <p class="meta">\u5DEE ${d >= 0 ? "+" : "\u2212"}${formatCNY(Math.abs(d))}</p>`;
        note.style.left = `${px}px`;
        note.style.top = `${t + 8}px`;
        note.classList.toggle("flip", px > w * 0.62);
      });
      wrap.addEventListener("pointerleave", () => {
        ruler.hidden = true;
        note.hidden = true;
      });
    }
    renderAct4(snap) {
      const act = this.actEls[3];
      const host = act.querySelector("[data-chart]");
      const kpis = act.querySelector("[data-kpis4]");
      const reefs = act.querySelector("[data-reefs]");
      if (!snap.results[0] || !snap.results[1] || !snap.comparison) {
        host.innerHTML = `<p class="panel-note">${esc3(snap.error ?? "\u8F93\u5165\u5F85\u5B8C\u5584")}</p>`;
        kpis.innerHTML = "";
        reefs.innerHTML = "";
        return;
      }
      const a = snap.results[0];
      const b = snap.results[1];
      const W = window.innerWidth;
      const H = window.innerHeight;
      const cw = Math.max(360, Math.min(780, W * 0.55));
      const ch = Math.max(200, Math.min(320, H * 0.38));
      host.innerHTML = savingsChartSVG(a, b, cw, ch);
      const d = snap.comparison.differences.finalSavings;
      const buf = (r) => r.safetyBufferMonths === null ? "\u2014" : `${round1(r.safetyBufferMonths)} \u4E2A\u6708`;
      kpis.innerHTML = `
      <div class="kpi"><span class="kpi-label">\u822A\u7EBF A \xB7 \u4E09\u5E74\u672B\u5B58\u6B3E</span><span class="kpi-value num side-a-text">${formatCNY(a.totals.finalSavings)}</span><span class="meta">\u5B89\u5168\u7F13\u51B2 ${buf(a)}</span></div>
      <div class="kpi"><span class="kpi-label">\u822A\u7EBF B \xB7 \u4E09\u5E74\u672B\u5B58\u6B3E</span><span class="kpi-value num side-b-text">${formatCNY(b.totals.finalSavings)}</span><span class="meta">\u5B89\u5168\u7F13\u51B2 ${buf(b)}</span></div>
      <div class="kpi"><span class="kpi-label">\u7EC8\u5C40\u5DEE\u989D\uFF08A\u2212B\uFF09</span><span class="kpi-value num ${d >= 0 ? "side-a-text" : "side-b-text"}">${d >= 0 ? "+" : "\u2212"}${formatCNY(Math.abs(d))}</span></div>`;
      const reefList = (res, side) => {
        const negs = res.months.filter((m) => m.closingSavings < 0);
        if (negs.length === 0) return `<p class="meta">\u822A\u7EBF ${side}\uFF1A\u5168\u7A0B\u672A\u89E6\u7901\u3002</p>`;
        return `<p class="meta">\u822A\u7EBF ${side}\uFF1A${negs.map((m) => `\u7B2C${m.month}\u6708(${formatCNY(m.closingSavings)})`).join("\u3001")}</p>`;
      };
      reefs.innerHTML = reefList(a, "A") + reefList(b, "B");
    }
    /* ================= 第 5 幕 · 终局判决 ================= */
    act5HTML() {
      return `<section class="act act-5" data-act="4">
      <div class="art-host" data-art="dest"></div>
      <div class="act-inner">
        <p class="act-kicker">\u7B2C 5 \u5E55 \xB7 \u7EC8\u5C40\u5224\u51B3</p>
        <h2 class="act-title">\u822A\u6D77\u65E5\u5FD7\u7684\u6700\u540E\u4E00\u9875</h2>
        <div class="log-duo">
          <div class="log-page">
            <div class="stamp" data-stamp><span data-stamp-text>\u7A33\u5065\u8FDC\u822A</span></div>
            <p class="verdict-headline" data-headline></p>
            <h3>\u5371\u9669\u8BCA\u65AD</h3>
            <div class="danger-list" data-danger></div>
          </div>
          <div class="log-page">
            <h3>\u673A\u4F1A\u6210\u672C \xB7 \u5F97\u5230\u4E0E\u653E\u5F03</h3>
            <div class="opp-duo" data-opp></div>
            <h3>\u53CD\u8F6C\u4E34\u754C\u70B9</h3>
            <div class="catchup" data-catchup></div>
            <div class="log-actions">
              <button data-restart type="button">\u21BA \u56DE\u5230\u542F\u822A\u6E2F</button>
              <button data-open-drawer type="button">\u2699 \u6253\u5F00\u5168\u90E8\u53C2\u6570</button>
            </div>
          </div>
        </div>
      </div>
    </section>`;
    }
    wireAct5() {
      const act = this.actEls[4];
      act.querySelector("[data-restart]")?.addEventListener("click", () => this.opts.onRestart());
      act.querySelector("[data-open-drawer]")?.addEventListener("click", () => this.opts.onOpenDrawer());
    }
    renderAct5(snap) {
      const act = this.actEls[4];
      const headline = act.querySelector("[data-headline]");
      const danger = act.querySelector("[data-danger]");
      const opp = act.querySelector("[data-opp]");
      const catchup = act.querySelector("[data-catchup]");
      const stampText = act.querySelector("[data-stamp-text]");
      if (!snap.comparison) {
        headline.textContent = snap.error ?? "\u8F93\u5165\u5F85\u5B8C\u5584\u2026";
        danger.innerHTML = "";
        opp.innerHTML = "";
        catchup.innerHTML = "";
        return;
      }
      const { verdict, catchUp } = fullDiagnosis(snap.comparison, snap.effective);
      headline.textContent = verdict.headline;
      stampText.textContent = verdict.stamp;
      danger.innerHTML = verdict.danger.map((d) => `<p class="danger-item ${d.broke ? "is-broke" : ""}">${d.broke ? "\u26A0" : "\u25C8"} ${esc3(d.message)}</p>`).join("");
      const page = (name, list, cls) => `
      <div class="opp-col">
        <h4 class="${cls}">${esc3(name)}</h4>
        <p class="opp-label">\u5F97\u5230</p>
        <ul>${list.gained.map((g) => `<li>${esc3(g)}</li>`).join("")}</ul>
        <p class="opp-label">\u653E\u5F03</p>
        <ul>${list.gaveUp.map((g) => `<li>${esc3(g)}</li>`).join("")}</ul>
      </div>`;
      opp.innerHTML = page(`\u822A\u7EBF A \xB7 ${snap.base[0].routeName}`, verdict.opportunity.a, "side-a-text") + page(`\u822A\u7EBF B \xB7 ${snap.base[1].routeName}`, verdict.opportunity.b, "side-b-text");
      catchup.innerHTML = catchUp ? `<p class="meta">\u843D\u540E\u65B9\u89C6\u89D2 \xB7 \u5DEE\u989D ${formatCNY(Math.abs(catchUp.gap))}</p><p>${esc3(catchUp.income.message)}</p><p>${esc3(catchUp.expense.message)}</p>` : "";
    }
    /* ================= 动态渲染 / 美术锚定 ================= */
    renderDynamic(snap) {
      const preview = this.actEls[0].querySelector("[data-preview]");
      preview.textContent = this.store.previewLine();
      this.renderAct2(snap);
      this.renderAct3(snap);
      this.renderAct4(snap);
      this.renderAct5(snap);
      if (this.buoyNote) this.hideBuoyNote();
    }
    onChapter(i) {
      if (i === 4) {
        const stamp = this.actEls[4].querySelector("[data-stamp]");
        stamp.classList.remove("is-stamped");
        void stamp.offsetWidth;
        stamp.classList.add("is-stamped");
      }
    }
    /** 美术插画按真实视口锚定水线（resize 后由 main 调用） */
    renderArt() {
      const W = window.innerWidth;
      const H = window.innerHeight;
      if (W <= 900) {
        this.mid.querySelectorAll(".art-host").forEach((h) => {
          h.innerHTML = "";
        });
        return;
      }
      const horizon = H * SEA_RATIO;
      const place = (key, w, h, el, align) => {
        el.style.top = `${horizon - (h - ART_WATER[key])}px`;
        el.style.width = `${w}px`;
        el.style.height = `${h}px`;
        if (align === "left") {
          el.style.left = "0";
          el.style.right = "";
        } else {
          el.style.right = "0";
          el.style.left = "";
        }
      };
      const coast = this.mid.querySelector('[data-art="coast"]');
      place("coast", Math.min(W * 0.3, 440), H * 0.5, coast, "left");
      coast.innerHTML = coastSVG(Math.min(W * 0.3, 440), H * 0.5);
      const islands = this.mid.querySelector('[data-art="islands"]');
      place("islands", W, H * 0.2, islands, "left");
      islands.innerHTML = islandsSVG(W, H * 0.2);
      const mast = this.mid.querySelector('[data-art="mast"]');
      place("mast", 340, H * 0.6, mast, "left");
      mast.innerHTML = mastSVG(340, H * 0.6);
      const dest = this.mid.querySelector('[data-art="dest"]');
      const dw = Math.min(W * 0.34, 500);
      place("dest", dw, H * 0.52, dest, "right");
      dest.innerHTML = destSVG(dw, H * 0.52);
    }
  };

  // src/site/main.ts
  function focusInInput(e) {
    return e.composedPath().some((n) => {
      if (!(n instanceof HTMLElement)) return false;
      const tag = n.tagName;
      return tag === "INPUT" || tag === "SELECT" || tag === "TEXTAREA" || n.isContentEditable;
    });
  }
  function boot() {
    if ("scrollRestoration" in history) history.scrollRestoration = "manual";
    window.scrollTo(0, 0);
    document.body.insertAdjacentHTML("afterbegin", sharedDefs());
    const presets = buildPresets();
    const store = new VoyageStore(presets[0].routes);
    const container = document.getElementById("voyage");
    const mid = container.querySelector(".layer-mid");
    let night = false;
    const drawer = new Drawer(store);
    const acts = new Acts(mid, store, presets, {
      onStart: () => voyage.goTo(1),
      onOpenDrawer: () => drawer.open(),
      onRestart: () => voyage.goTo(0)
    });
    const nav = new Nav({
      onToggleTheme: () => {
        night = !night;
        document.documentElement.dataset.theme = night ? "night" : "day";
        nav.setTheme(night);
        voyage.setTheme(night);
      },
      onOpenDrawer: () => drawer.toggle(),
      onJump: (i) => voyage.goTo(i),
      onReset: () => {
        store.reset("reset");
        voyage.goTo(0);
      }
    });
    const voyage = new Voyage(container, {
      onChapter: (i) => {
        nav.setChapter(i);
        acts.onChapter(i);
      },
      onProgress: () => {
      },
      isDrawerOpen: () => drawer.isOpen
    });
    nav.setTheme(false);
    nav.setChapter(0);
    window.addEventListener("resize", () => acts.renderArt());
    requestAnimationFrame(() => acts.renderArt());
    window.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        drawer.close();
        return;
      }
      if (drawer.isOpen || focusInInput(e)) return;
      if (e.key === "ArrowRight" || e.key === "PageDown") {
        e.preventDefault();
        voyage.next();
      } else if (e.key === "ArrowLeft" || e.key === "PageUp") {
        e.preventDefault();
        voyage.prev();
      }
    });
    globalThis.OneDecisionVoyage = { store, voyage, drawer, acts, nav, presets };
  }
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
