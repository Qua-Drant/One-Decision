"use strict";
(() => {
  // src/types.ts
  var SIMULATION_MONTHS = 36;
  var RAISE_INTERVAL_MONTHS = 12;
  var SNAPSHOT_MONTHS = [12, 24, 36];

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
    if (isFiniteNumber(obj.monthlyExpense) && obj.monthlyExpense === 0) {
      warnings.push("\u6708\u751F\u6D3B\u652F\u51FA\u4E3A 0\uFF0C\u5B89\u5168\u7F13\u51B2\u6708\u6570\u5C06\u8F93\u51FA null\uFF08\u9664\u6570\u4E3A 0\uFF09\u3002");
    }
    return { valid: errors.length === 0, errors, warnings };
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
  function buildYearlySnapshots(months, monthlyExpense) {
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
        safetyBufferMonths: bufferMonths(savings, monthlyExpense)
      };
    });
  }
  function bufferMonths(savings, monthlyLivingExpense) {
    if (monthlyLivingExpense <= 0) return null;
    if (savings <= 0) return 0;
    return round1(savings / monthlyLivingExpense);
  }
  function simulateRoute(input) {
    assertValidRouteInput(input);
    const route = input;
    const unemploymentMonths = buildUnemploymentMonthSet(route.unemploymentEvents);
    const extraByMonth = /* @__PURE__ */ new Map();
    for (const e of route.majorExpenses) {
      const prev = extraByMonth.get(e.month) ?? { amount: 0, labels: [] };
      prev.amount += e.amount;
      prev.labels.push(e.label ?? "\u5927\u989D\u652F\u51FA");
      extraByMonth.set(e.month, prev);
    }
    const months = [];
    const riskEvents = [];
    let balance = route.initialSavings;
    let minBalance = Infinity;
    let minBalanceMonth = 1;
    for (let m = 1; m <= SIMULATION_MONTHS; m++) {
      const unemployed = unemploymentMonths.has(m);
      const income = round2(effectiveIncomeAt(route, m, unemployed));
      const living = round2(route.monthlyExpense);
      const extraEntry = extraByMonth.get(m);
      const extra = extraEntry ? round2(extraEntry.amount) : 0;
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
        majorExpenseLabels: extraEntry ? [...extraEntry.labels] : []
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
      if (extra > 0) {
      }
    }
    const sortedStarts = [...route.unemploymentEvents].map((e) => e.startMonth).filter((s) => unemploymentMonths.has(s)).sort((a, b) => a - b);
    const visited = /* @__PURE__ */ new Set();
    for (const start of sortedStarts) {
      if (visited.has(start)) continue;
      let span = 0;
      let m = start;
      while (m <= SIMULATION_MONTHS && unemploymentMonths.has(m)) {
        visited.add(m);
        span++;
        m++;
      }
      riskEvents.unshift({
        month: start,
        type: "unemployment",
        severity: span >= 6 ? "critical" : "warning",
        message: `\u7B2C ${start} \u6708\u8D77\u5931\u4E1A\uFF0C\u6536\u5165\u5F52\u96F6 ${span} \u4E2A\u6708\uFF0C\u4E4B\u540E\u6309\u539F\u85AA\u8D44\u6C34\u5E73\u6062\u590D\u3002`
      });
    }
    const totalIncome = round2(months.reduce((s, r) => s + r.effectiveIncome, 0));
    const totalLivingExpense = round2(months.reduce((s, r) => s + r.livingExpense, 0));
    const totalExtraExpense = round2(months.reduce((s, r) => s + r.extraExpense, 0));
    const finalSavings = months[months.length - 1].closingSavings;
    return {
      routeId: route.routeId,
      routeName: route.routeName,
      months,
      yearlySnapshots: buildYearlySnapshots(months, route.monthlyExpense),
      totals: {
        totalIncome,
        totalLivingExpense,
        totalExtraExpense,
        totalExpense: round2(totalLivingExpense + totalExtraExpense),
        finalSavings,
        minBalance: { amount: round2(minBalance), atMonth: minBalanceMonth }
      },
      safetyBufferMonths: bufferMonths(finalSavings, route.monthlyExpense),
      riskEvents
    };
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
      routeName: "\u6DF1\u5733\xB7\u4E92\u8054\u7F51\u5927\u5382",
      city: "\u6DF1\u5733",
      occupation: "\u4E92\u8054\u7F51\u4EA7\u54C1\u7ECF\u7406",
      initialSavings: 8e4,
      monthlyIncome: 22e3,
      monthlyExpense: 12e3,
      incomeGrowthRate: 0.08,
      unemploymentEvents: [{ startMonth: 19, durationMonths: 4, reason: "\u884C\u4E1A\u88C1\u5458\uFF08\u865A\u6784\uFF09" }],
      majorExpenses: [
        { month: 6, amount: 6e4, label: "\u8D2D\u623F\u9996\u4ED8\u50A8\u5907\uFF08\u865A\u6784\uFF09" },
        { month: 30, amount: 3e4, label: "\u8FDB\u4FEE\u5B66\u8D39\uFF08\u865A\u6784\uFF09" }
      ]
    },
    {
      routeId: "route-b",
      routeName: "\u957F\u6C99\xB7\u56FD\u4F01\u7A33\u5B9A\u5C97",
      city: "\u957F\u6C99",
      occupation: "\u56FD\u4F01\u804C\u80FD\u5C97",
      initialSavings: 8e4,
      monthlyIncome: 11e3,
      monthlyExpense: 7500,
      incomeGrowthRate: 0.03,
      unemploymentEvents: [],
      majorExpenses: [{ month: 12, amount: 4e4, label: "\u8D2D\u8F66\uFF08\u865A\u6784\uFF09" }]
    }
  ];

  // src/index.ts
  var OneDecision = {
    version: "0.1.0",
    SIMULATION_MONTHS,
    RAISE_INTERVAL_MONTHS,
    SNAPSHOT_MONTHS,
    simulateRoute,
    compareRoutes,
    validateRouteInput,
    effectiveIncomeAt,
    formatCNY,
    RouteInputError,
    EXAMPLE_ROUTES
  };
  if (typeof globalThis !== "undefined") {
    globalThis.OneDecision = OneDecision;
  }
  var index_default = OneDecision;
})();
