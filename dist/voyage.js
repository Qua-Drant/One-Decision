"use strict";
(() => {
  // src/site/presets.ts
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
      savingsYieldRate: 0.022,
      debtInterestRate: 0.08,
      expenseInflationRate: 0.02,
      annualBonusMonths: 1,
      unemploymentEvents: [],
      majorExpenses: [],
      lifeEvents: []
    };
  }
  function buildPresets() {
    const campus = [
      {
        ...blank("a", "\u4E00\u7EBF\u5927\u5382\xB7\u4EA7\u54C1\u5C97"),
        city: "\u6DF1\u5733",
        occupation: "\u4E92\u8054\u7F51\u4EA7\u54C1\u7ECF\u7406",
        initialSavings: 6e4,
        monthlyIncome: 19e3,
        monthlyExpense: 11500,
        incomeGrowthRate: 0.06,
        savingsYieldRate: 0.022,
        debtInterestRate: 0.08,
        expenseInflationRate: 0.025,
        annualBonusMonths: 2.5,
        lifeEvents: [
          {
            eventId: "campus-a-promotion-10",
            eventType: "promotion",
            month: 10,
            title: "\u664B\u5347\u9AA8\u5E72\u4EA7\u54C1\u7ECF\u7406",
            description: "\u664B\u5347\u540E\u627F\u62C5\u6838\u5FC3\u4EA7\u54C1\u7EBF\uFF0C\u7A0E\u540E\u6708\u85AA\u4E0A\u8C03\u3002",
            financialImpact: { kind: "income_change", newMonthlyIncome: 22e3 }
          },
          {
            eventId: "campus-a-job-change-19",
            eventType: "job_change",
            month: 19,
            title: "\u4E1A\u52A1\u8C03\u6574\xB7\u8DF3\u69FD\u7A7A\u7A97",
            description: "\u4E1A\u52A1\u7EBF\u6536\u7F29\uFF0C\u6362\u5DE5\u4F5C\u524D\u6709\u4E24\u4E2A\u6708\u7A7A\u7A97\u3002",
            financialImpact: { kind: "job_change", newMonthlyIncome: 24500, gapMonths: 2 }
          },
          {
            eventId: "campus-a-rent-26",
            eventType: "rent_change",
            month: 26,
            title: "\u623F\u79DF\u7EED\u7EA6\u4E0A\u8C03",
            description: "\u901A\u52E4\u8DDD\u79BB\u7F29\u77ED\uFF0C\u4F46\u4F4F\u623F\u6210\u672C\u589E\u52A0\u3002",
            financialImpact: { kind: "expense_change", newMonthlyExpense: 12800 },
            parameters: { reason: "\u7EED\u7EA6" }
          },
          {
            eventId: "campus-a-medical-31",
            eventType: "medical_expense",
            month: 31,
            title: "\u52A0\u73ED\u4F53\u68C0\u4E0E\u533B\u7597\u81EA\u8D39",
            description: "\u9AD8\u5F3A\u5EA6\u5DE5\u4F5C\u540E\u7684\u68C0\u67E5\u4E0E\u81EA\u8D39\u6CBB\u7597\u3002",
            financialImpact: { kind: "one_time_expense", amount: 12e3 }
          }
        ]
      },
      {
        ...blank("b", "\u7701\u4F1A\u4F53\u5236\u5185\xB7\u8003\u516C\u4E0A\u5CB8"),
        city: "\u6B66\u6C49",
        occupation: "\u7701\u76F4\u516C\u52A1\u5458",
        initialSavings: 6e4,
        monthlyIncome: 8500,
        monthlyExpense: 4200,
        incomeGrowthRate: 0.04,
        savingsYieldRate: 0.022,
        debtInterestRate: 0.08,
        expenseInflationRate: 0.02,
        annualBonusMonths: 3.5,
        lifeEvents: [
          {
            eventId: "campus-b-relocation-1",
            eventType: "relocation",
            month: 1,
            title: "\u8FD4\u4E61\u6B66\u6C49\u5B89\u987F",
            description: "\u642C\u56DE\u6B66\u6C49\uFF0C\u652F\u4ED8\u62BC\u91D1\u4E0E\u5B89\u7F6E\u8D39\u7528\u3002",
            financialImpact: { kind: "one_time_expense", amount: 5e3 }
          },
          {
            eventId: "campus-b-prep-2",
            eventType: "civil_prep",
            month: 2,
            title: "\u534A\u5E74\u51B2\u523A\u5907\u8003",
            description: "\u517C\u804C\u7EF4\u6301\u57FA\u672C\u751F\u6D3B\uFF0C\u540C\u65F6\u51C6\u5907\u7701\u8003\u3002",
            financialImpact: { kind: "exam_prep", monthlyIncome: 1500, prepCostPerMonth: 1e3 },
            parameters: { target: "\u7701\u8003" }
          },
          {
            eventId: "campus-b-success-8",
            eventType: "civil_success",
            month: 8,
            title: "\u7701\u8003\u6210\u529F\u4E0A\u5CB8\u5165\u804C",
            description: "\u8FDB\u5165\u7701\u76F4\u5355\u4F4D\uFF0C\u6536\u5165\u8F6C\u4E3A\u7A33\u5B9A\u7A0E\u540E\u5DE5\u8D44\u3002",
            financialImpact: { kind: "income_change", newMonthlyIncome: 8800 }
          },
          {
            eventId: "campus-b-raise-20",
            eventType: "pay_raise",
            month: 20,
            title: "\u8F6C\u6B63\u5B9A\u7EA7\u8C03\u85AA",
            description: "\u8F6C\u6B63\u4E0E\u804C\u7EA7\u8BC4\u5B9A\u540E\u8C03\u6574\u5F85\u9047\u3002",
            financialImpact: { kind: "income_change", newMonthlyIncome: 10200 }
          },
          {
            eventId: "campus-b-car-30",
            eventType: "major_purchase",
            month: 30,
            title: "\u8D2D\u7F6E\u5BB6\u7528\u4EE3\u6B65\u8F66\u9996\u4ED8",
            description: "\u4E3A\u901A\u52E4\u8D2D\u7F6E\u5BB6\u7528\u4EE3\u6B65\u8F66\uFF0C\u652F\u4ED8\u9996\u4ED8\u3002",
            financialImpact: { kind: "one_time_expense", amount: 25e3 }
          }
        ]
      }
    ];
    const study = [
      {
        ...blank("a", "\u76F4\u63A5\u5DE5\u4F5C\xB7\u5148\u6512\u7ECF\u9A8C"),
        city: "\u676D\u5DDE",
        occupation: "\u8FD0\u8425\u4E13\u5458",
        initialSavings: 3e4,
        monthlyIncome: 10500,
        monthlyExpense: 6e3,
        incomeGrowthRate: 0.06,
        savingsYieldRate: 0.022,
        debtInterestRate: 0.08,
        expenseInflationRate: 0.025,
        annualBonusMonths: 1.5,
        lifeEvents: [
          {
            eventId: "study-a-promotion-18",
            eventType: "promotion",
            month: 18,
            title: "\u5347\u4EFB\u9AD8\u7EA7\u8FD0\u8425",
            description: "\u72EC\u7ACB\u8D1F\u8D23\u9879\u76EE\u540E\u83B7\u5F97\u664B\u5347\u3002",
            financialImpact: { kind: "income_change", newMonthlyIncome: 13500 }
          },
          {
            eventId: "study-a-rent-24",
            eventType: "rent_change",
            month: 24,
            title: "\u6539\u5584\u79DF\u623F",
            description: "\u66F4\u6362\u66F4\u5B89\u9759\u3001\u901A\u52E4\u66F4\u4FBF\u5229\u7684\u4F4F\u5904\u3002",
            financialImpact: { kind: "expense_change", newMonthlyExpense: 6800 },
            parameters: { reason: "\u6539\u5584\u5C45\u4F4F" }
          }
        ]
      },
      {
        ...blank("b", "\u8131\u4EA7\u8003\u7814\xB7\u5B66\u5386\u8DC3\u5347"),
        city: "\u5357\u4EAC",
        occupation: "\u7855\u58EB\u7814\u7A76\u751F",
        initialSavings: 5e4,
        monthlyIncome: 0,
        monthlyExpense: 3e3,
        incomeGrowthRate: 0.06,
        savingsYieldRate: 0.022,
        debtInterestRate: 0.08,
        expenseInflationRate: 0.02,
        annualBonusMonths: 2,
        lifeEvents: [
          {
            eventId: "study-b-prep-1",
            eventType: "postgrad_prep",
            month: 1,
            title: "\u8131\u4EA7\u5907\u8003 9 \u4E2A\u6708",
            description: "\u517C\u804C\u6536\u5165\u4E0E\u5907\u8003\u652F\u51FA\u5E76\u884C\uFF0C\u4E3A\u8003\u7814\u96C6\u4E2D\u51C6\u5907\u3002",
            financialImpact: { kind: "exam_prep", monthlyIncome: 1e3, prepCostPerMonth: 1200 },
            parameters: { target: "\u7855\u58EB\u7814\u7A76\u751F" }
          },
          {
            eventId: "study-b-success-10",
            eventType: "postgrad_success",
            month: 10,
            title: "\u8003\u7814\u4E0A\u5CB8\u5165\u5B66",
            description: "\u8FDB\u5165\u7814\u7A76\u751F\u9636\u6BB5\uFF0C\u9886\u53D6\u8865\u8D34\u5E76\u652F\u4ED8\u5B66\u8D39\u3002",
            financialImpact: { kind: "income_change", newMonthlyIncome: 3e3, oneTimeCost: 1e4 },
            parameters: { school: "\u5357\u4EAC\u9AD8\u6821" }
          },
          {
            eventId: "study-b-intern-22",
            eventType: "job_start",
            month: 22,
            title: "\u7814\u4E8C\u4F01\u4E1A\u5B9E\u4E60\u8865\u8D34",
            description: "\u8FDB\u5165\u4F01\u4E1A\u5B9E\u4E60\uFF0C\u5F00\u59CB\u83B7\u5F97\u66F4\u9AD8\u7684\u8865\u8D34\u6536\u5165\u3002",
            financialImpact: { kind: "income_change", newMonthlyIncome: 6500 }
          },
          {
            eventId: "study-b-job-32",
            eventType: "promotion",
            month: 32,
            title: "\u79CB\u62DB\u63D0\u524D\u6279\u9AD8\u85AA\u5165\u804C",
            description: "\u6BD5\u4E1A\u524D\u62FF\u5230\u6B63\u5F0F\u5C97\u4F4D offer\u3002",
            financialImpact: { kind: "income_change", newMonthlyIncome: 2e4 }
          }
        ]
      }
    ];
    const sprint = [
      {
        ...blank("a", "\u9AD8\u85AA\u51B2\u523A\xB7\u4E00\u7EBF\u5927\u5382"),
        city: "\u5317\u4EAC",
        occupation: "\u540E\u7AEF\u5DE5\u7A0B\u5E08",
        initialSavings: 6e4,
        monthlyIncome: 24e3,
        monthlyExpense: 13500,
        incomeGrowthRate: 0.07,
        savingsYieldRate: 0.022,
        debtInterestRate: 0.08,
        expenseInflationRate: 0.025,
        annualBonusMonths: 2.5,
        lifeEvents: [
          {
            eventId: "sprint-a-cut-22",
            eventType: "pay_cut",
            month: 22,
            title: "\u884C\u4E1A\u5468\u671F\u964D\u85AA\u6536\u7F29",
            description: "\u884C\u4E1A\u6536\u7F29\u540E\u4E0B\u8C03\u85AA\u916C\uFF0C\u5DE5\u4F5C\u5F3A\u5EA6\u4ECD\u7136\u5F88\u9AD8\u3002",
            financialImpact: { kind: "income_change", newMonthlyIncome: 21e3 }
          },
          {
            eventId: "sprint-a-medical-28",
            eventType: "medical_expense",
            month: 28,
            title: "\u8FD0\u52A8\u4E0E\u5065\u5EB7\u7406\u7597",
            description: "\u957F\u671F\u4F0F\u6848\u540E\u7684\u5EB7\u590D\u4E0E\u7406\u7597\u652F\u51FA\u3002",
            financialImpact: { kind: "one_time_expense", amount: 1e4 }
          }
        ]
      },
      {
        ...blank("b", "\u81EA\u7531\u804C\u4E1A\xB7\u72EC\u7ACB\u987E\u95EE"),
        city: "\u6210\u90FD",
        occupation: "\u72EC\u7ACB\u4EA7\u54C1\u987E\u95EE",
        initialSavings: 6e4,
        monthlyIncome: 15e3,
        monthlyExpense: 6500,
        incomeGrowthRate: 0.09,
        savingsYieldRate: 0.022,
        debtInterestRate: 0.08,
        expenseInflationRate: 0.02,
        annualBonusMonths: 0,
        lifeEvents: [
          {
            eventId: "sprint-b-gap-9",
            eventType: "unemployment",
            month: 9,
            title: "\u9879\u76EE\u6DE1\u5B63\u7A7A\u7A97",
            description: "\u4E24\u4E2A\u9879\u76EE\u4EA4\u63A5\u671F\u95F4\u6CA1\u6709\u7A33\u5B9A\u6536\u5165\u3002",
            financialImpact: { kind: "income_pause", durationMonths: 2 }
          },
          {
            eventId: "sprint-b-reemployment-11",
            eventType: "reemployment",
            month: 11,
            title: "\u7B7E\u7EA6\u957F\u671F\u5927\u5BA2\u6237",
            description: "\u7B7E\u8BA2\u957F\u671F\u987E\u95EE\u5408\u7EA6\uFF0C\u6708\u6536\u5165\u63D0\u5347\u4F46\u652F\u51FA\u81EA\u7406\u3002",
            financialImpact: { kind: "income_resume", monthlyIncome: 19500 },
            parameters: { occupation: "\u72EC\u7ACB\u987E\u95EE" }
          },
          {
            eventId: "sprint-b-equipment-24",
            eventType: "major_purchase",
            month: 24,
            title: "\u5347\u7EA7\u5DE5\u4F5C\u7AD9\u4E0E\u8BBE\u5907",
            description: "\u66F4\u65B0\u751F\u4EA7\u5DE5\u5177\u4E0E\u529E\u516C\u8BBE\u5907\u3002",
            financialImpact: { kind: "one_time_expense", amount: 18e3 }
          }
        ]
      }
    ];
    const custom = [blank("a", "\u6211\u7684\u9009\u62E9 A"), blank("b", "\u6211\u7684\u9009\u62E9 B")];
    return [
      { id: "campus", shortName: "\u5927\u5382 vs \u4F53\u5236\u5185", label: "\u4E00\u7EBF\u5927\u5382 vs \u7701\u4F1A\u4F53\u5236\u5185", tagline: "\u9AD8\u85AA\u9AD8\u8017\u6CE2\u52A8 vs \u7A33\u5065\u4F4E\u8017\u5B89\u7A33", routes: campus },
      { id: "study", shortName: "\u5DE5\u4F5C vs \u8003\u7814", label: "\u76F4\u63A5\u5DE5\u4F5C vs \u8131\u4EA7\u8003\u7814", tagline: "\u5148\u6512\u73B0\u91D1\u6D41 vs \u8BFB\u7814\u84C4\u529B\u8DC3\u5347", routes: study },
      { id: "sprint", shortName: "\u5927\u5382 vs \u81EA\u7531\u804C\u4E1A", label: "\u9AD8\u85AA\u5927\u5382 vs \u81EA\u7531\u804C\u4E1A", tagline: "\u786E\u5B9A\u6027\u9AD8\u85AA vs \u4F4E\u8017\u9AD8\u5F39\u6027", routes: sprint },
      { id: "custom", shortName: "", label: "\u7A7A\u767D\u81EA\u5B9A\u4E49", tagline: "\u586B\u5165\u4F60\u7684\u771F\u5B9E\u6570\u5B57", routes: custom }
    ];
  }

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

  // src/whatif.ts
  function clone(x) {
    return JSON.parse(JSON.stringify(x));
  }
  function editableEventsOf(route) {
    return clone([...normalizeLegacyEvents(route), ...route.lifeEvents ?? []]);
  }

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

  // src/site/analysis.ts
  function clone2(x) {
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
      const route = clone2(input);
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
    const candidate = clone2(base);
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
    const working = clone2(base);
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
    return clone2(pool[idx]);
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
    const lifeEvents = clone2(route.lifeEvents ?? []);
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
  function clone3(x) {
    return JSON.parse(JSON.stringify(x));
  }
  var VoyageStore = class {
    constructor(base) {
      this._rhythm = "base";
      this._shocks = [];
      this._swan = null;
      this._listeners = [];
      this._base = clone3(base);
      this._initial = clone3(base);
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
            const ev = clone3(this._swan.outcome.event);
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
        base: clone3(this._base),
        rhythm: this._rhythm,
        effective,
        results,
        comparison,
        shocks: this._shocks.map((s) => ({ ...s })),
        swan: this._swan ? clone3(this._swan) : null,
        error
      };
    }
    emit(source) {
      this._snap = this.compute();
      for (const fn of this._listeners) fn(this._snap, source);
    }
    setBase(side, route, source) {
      this._base[side] = clone3(route);
      this.emit(source);
    }
    setRhythm(rhythm, source) {
      if (rhythm === this._rhythm) return;
      this._rhythm = rhythm;
      this.emit(source);
    }
    applyPreset(routes, source) {
      this._initial = clone3(routes);
      this._base = clone3(routes);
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

  // src/site/art.ts
  var SEA_RATIO = 0.8;
  var PROLOGUE_SEA_RATIO = 0.8;
  var CHART_PAD = { l: 62, r: 26, t: 26, b: 36 };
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
    <pattern id="od-hatch-risk" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
      <line x1="0" y1="0" x2="0" y2="7" stroke="var(--od-risk)" stroke-width="0.8" opacity="0.14"/>
    </pattern>
    <radialGradient id="od-beam-glow">
      <stop offset="0%" stop-color="#FFF5D6" stop-opacity=".85"/>
      <stop offset="32%" style="stop-color:var(--od-beam)" stop-opacity=".38"/>
      <stop offset="72%" style="stop-color:var(--od-beam)" stop-opacity=".09"/>
      <stop offset="100%" style="stop-color:var(--od-beam)" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="od-beam-grad" x1="1" y1="0.5" x2="0" y2="0.5">
      <stop offset="0%" style="stop-color:var(--od-beam)" stop-opacity=".72"/>
      <stop offset="22%" style="stop-color:var(--od-beam)" stop-opacity=".38"/>
      <stop offset="58%" style="stop-color:var(--od-beam)" stop-opacity=".11"/>
      <stop offset="100%" style="stop-color:var(--od-beam)" stop-opacity="0"/>
    </linearGradient>
    <linearGradient id="od-beam-core" x1="1" y1="0.5" x2="0" y2="0.5">
      <stop offset="0%" stop-color="#FFF6D8" stop-opacity=".82"/>
      <stop offset="30%" style="stop-color:var(--od-beam)" stop-opacity=".28"/>
      <stop offset="78%" style="stop-color:var(--od-beam)" stop-opacity=".04"/>
      <stop offset="100%" style="stop-color:var(--od-beam)" stop-opacity="0"/>
    </linearGradient>
    <filter id="od-beam-soft" x="-25%" y="-50%" width="150%" height="200%">
      <feGaussianBlur stdDeviation="6.5"/>
    </filter>
    <filter id="od-beam-core-soft" x="-20%" y="-40%" width="140%" height="180%">
      <feGaussianBlur stdDeviation="2.4"/>
    </filter>
    <linearGradient id="od-sky" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" style="stop-color:var(--od-sky-top)"/>
      <stop offset="100%" style="stop-color:var(--od-sky-bottom)"/>
    </linearGradient>
    <linearGradient id="od-sea-grad" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" style="stop-color:var(--od-sea)"/>
      <stop offset="100%" style="stop-color:var(--od-sea-deep)"/>
    </linearGradient>
    <linearGradient id="od-flame-outer" x1="0" y1="1" x2="0" y2="0">
      <stop offset="0%" stop-color="#D95B38"/>
      <stop offset="55%" stop-color="#F09A3A"/>
      <stop offset="100%" stop-color="#F8D26A"/>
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
    let stars = ["", "", ""];
    for (let i = 0; i < 110; i++) {
      const sx = r() * w;
      const sy = r() * horizon * 0.62;
      const sr = 0.5 + r() * 1.1;
      stars[i % 3] += `<circle cx="${sx.toFixed(1)}" cy="${sy.toFixed(1)}" r="${sr.toFixed(2)}" fill="var(--od-ink)" opacity="${(0.25 + r() * 0.6).toFixed(2)}"/>`;
    }
    let clouds = "";
    for (let i = 0; i < 8; i++) {
      const cx = w * (0.055 + i * 0.135);
      const cy = h * (0.11 + r() * 0.26);
      const s = 38 + r() * 54;
      clouds += `<g class="sky-cloud sky-cloud-${i % 3}" opacity="${(0.3 + r() * 0.22).toFixed(2)}">
      <path d="M ${cx - s} ${cy} q ${s * 0.25} ${-s * 0.28} ${s * 0.58} ${-s * 0.08} q ${s * 0.34} ${-s * 0.3} ${s * 0.74} ${-s * 0.02} q ${s * 0.4} ${-s * 0.12} ${s * 0.64} ${s * 0.08} q ${s * 0.32} ${s * 0.16} ${s * 0.74} ${s * 0.12} Z" fill="var(--od-cloud)"/>
      <path d="M ${cx - s * 0.82} ${cy + 3} q ${s * 0.48} ${s * 0.12} ${s * 0.92} 0 q ${s * 0.42} ${s * 0.1} ${s * 0.84} ${-1}" fill="none" stroke="var(--od-tick)" stroke-width="0.8" opacity=".45" stroke-linecap="round"/>
    </g>`;
    }
    const gull = (x, y, s, delay) => `<g class="sky-gull" style="animation-delay:${delay}s" transform="translate(${x} ${y}) scale(${s})">
    <path d="M-12 2 Q-6-7 0 1 Q6-7 12 2" fill="none" stroke="var(--od-secondary)" stroke-width="1" stroke-linecap="round"/>
    <path d="M-5 8 Q0 3 5 8" fill="none" stroke="var(--od-secondary)" stroke-width="0.8" stroke-linecap="round" opacity=".55"/>
  </g>`;
    const compassX = w * 0.54;
    const compassY = h * 0.34;
    return `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" aria-hidden="true">
    <defs><linearGradient id="od-mist-grad" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" style="stop-color:var(--od-paper)" stop-opacity="0"/><stop offset="55%" style="stop-color:var(--od-paper)" stop-opacity=".32"/><stop offset="100%" style="stop-color:var(--od-paper)" stop-opacity="0"/></linearGradient></defs>
    <rect width="${w}" height="${h}" fill="url(#od-sky)"/>
    <g style="opacity:var(--od-star-op)">${stars.map((group, i) => `<g class="sky-stars-tier sky-stars-tier-${i}">${group}</g>`).join("")}</g>
    <line class="sky-meteor" x1="${w * 0.28}" y1="${h * 0.08}" x2="${w * 0.28 + 90}" y2="${h * 0.08 + 38}" stroke="var(--od-beam)" stroke-width="1" stroke-linecap="round"/>
    <g class="sky-chart" fill="none" stroke="var(--od-tick)" stroke-width="0.7" opacity=".13">
      <path d="M0 ${h * 0.47} Q ${w * 0.25} ${h * 0.36} ${w * 0.5} ${h * 0.47} T ${w} ${h * 0.47}"/>
      <path d="M0 ${h * 0.55} Q ${w * 0.25} ${h * 0.44} ${w * 0.5} ${h * 0.55} T ${w} ${h * 0.55}"/>
      <g class="sky-compass-rose" style="transform-origin:${compassX}px ${compassY}px">
        <circle cx="${compassX}" cy="${compassY}" r="${h * 0.13}"/>
        <circle cx="${compassX}" cy="${compassY}" r="${h * 0.105}" stroke-dasharray="2 7"/>
        <path d="M${compassX} ${compassY - h * 0.17} V${compassY + h * 0.17} M${compassX - h * 0.17} ${compassY} H${compassX + h * 0.17}"/>
        <path d="M${compassX} ${compassY - h * 0.15} l${h * 0.018} ${h * 0.075} l${-h * 0.018} ${h * 0.075} Z" fill="var(--od-now)" fill-opacity=".2" stroke="none"/>
        <path d="M${compassX} ${compassY + h * 0.15} l${h * 0.018} ${-h * 0.075} l${-h * 0.018} ${-h * 0.075} Z" fill="var(--od-b)" fill-opacity=".18" stroke="none"/>
      </g>
    </g>
    ${clouds}
    ${gull(w * 0.18, h * 0.22, 0.8, -1.2)}
    ${gull(w * 0.43, h * 0.17, 0.62, -3.8)}
    ${gull(w * 0.43 + 46, h * 0.17 + 18, 0.48, -4.2)}
    ${gull(w * 0.79, h * 0.25, 0.72, -2.4)}
    <path d="M0 ${horizon - 17}Q${w * 0.12} ${horizon - 48} ${w * 0.25} ${horizon - 24}T${w * 0.52} ${horizon - 20}T${w * 0.78} ${horizon - 34}T${w} ${horizon - 18}V${horizon}H0Z" fill="var(--od-mtn1)" opacity=".62"/>
    <path d="M0 ${horizon - 8}Q${w * 0.17} ${horizon - 39} ${w * 0.34} ${horizon - 15}T${w * 0.6} ${horizon - 13}T${w * 0.82} ${horizon - 28}T${w} ${horizon - 9}V${horizon}H0Z" fill="var(--od-mtn2)" opacity=".7"/>
    <rect class="sky-mist" x="-40" y="${horizon - 74}" width="${w + 80}" height="74" fill="url(#od-mist-grad)"/>
    <g class="wind-streaks" fill="none" stroke="var(--od-tick)" stroke-width="0.8" stroke-linecap="round" opacity="0">
      <path d="M${w * 0.1} ${h * 0.38} q${w * 0.05} -8 ${w * 0.11} 0 t${w * 0.11} 0" pathLength="100" stroke-dasharray="28 72"/>
      <path d="M${w * 0.58} ${h * 0.31} q${w * 0.04} -7 ${w * 0.09} 0 t${w * 0.09} 0" pathLength="100" stroke-dasharray="28 72"/>
      <path d="M${w * 0.77} ${h * 0.43} q${w * 0.045} -6 ${w * 0.1} 0 t${w * 0.1} 0" pathLength="100" stroke-dasharray="28 72"/>
    </g>
  </svg><div class="sky-celestial" aria-hidden="true"><i></i></div>`;
  }
  function pine(x, baseY, scale = 1) {
    return `<g transform="translate(${x.toFixed(1)} ${baseY.toFixed(1)}) scale(${scale})" fill="none" stroke="var(--od-ink)" stroke-width="0.9" stroke-linecap="round" stroke-linejoin="round">
    <path d="M0 2V-35M0-30Q-9-24-13-14M0-23Q9-18 13-9M0-15Q-7-10-10-3" opacity=".72"/>
    <path d="M-10-3Q0-7 10-3" opacity=".45"/>
  </g>`;
  }
  function cottage(x, baseY, scale = 1) {
    return `<g class="destination-cottage" transform="translate(${x.toFixed(1)} ${baseY.toFixed(1)}) scale(${scale})" stroke="var(--od-ink)" stroke-width="0.9" stroke-linejoin="round">
    <path d="M-19 0V-21L0-34L20-21V0Z" fill="var(--od-paper)" fill-opacity=".52"/>
    <path d="M-23-20L0-37L24-20" fill="var(--od-wash-strong)"/>
    <path d="M-4 0V-13H5V0M9-27V-36H14V-22" fill="var(--od-beam)" fill-opacity=".3"/>
    <path class="destination-window" d="M-14-16H-8V-10H-14Z" fill="var(--od-beam)" fill-opacity=".42"/>
  </g>`;
  }
  function cottageSmoke(x, y) {
    return `<g class="cottage-smoke" transform="translate(${x.toFixed(1)} ${y.toFixed(1)})">
    <circle class="smoke-puff smoke-puff-0" cx="0" cy="-6" r="3.1" fill="var(--od-cloud)" stroke="var(--od-tick)" stroke-width="0.65"/>
    <circle class="smoke-puff smoke-puff-1" cx="5" cy="-16" r="4.4" fill="var(--od-cloud)" stroke="var(--od-tick)" stroke-width="0.65"/>
    <circle class="smoke-puff smoke-puff-2" cx="12" cy="-28" r="5.8" fill="var(--od-cloud)" stroke="var(--od-tick)" stroke-width="0.65"/>
    <circle class="smoke-puff smoke-puff-3" cx="20" cy="-40" r="7.1" fill="var(--od-cloud)" stroke="var(--od-tick)" stroke-width="0.65"/>
  </g>`;
  }
  function windmill(x, baseY, scale = 1, delay = 0) {
    return `<g class="coastal-windmill" transform="translate(${x.toFixed(1)} ${baseY.toFixed(1)}) scale(${scale})">
    <path d="M-2.2 0 L-0.85 -36 L0.85 -36 L2.2 0 Z" fill="var(--od-paper)" stroke="var(--od-ink)" stroke-width="0.9" stroke-linejoin="round"/>
    <g transform="translate(0 -36)"><g class="windmill-blades" style="animation-delay:${delay}s">
      <path d="M0 0 C1.6 -5 1.2 -11 0 -15.5 C-1 -11 -1.2 -5 0 0 Z" fill="var(--od-paper)" stroke="var(--od-ink)" stroke-width="0.85" transform="rotate(0)"/>
      <path d="M0 0 C1.6 -5 1.2 -11 0 -15.5 C-1 -11 -1.2 -5 0 0 Z" fill="var(--od-paper)" stroke="var(--od-ink)" stroke-width="0.85" transform="rotate(120)"/>
      <path d="M0 0 C1.6 -5 1.2 -11 0 -15.5 C-1 -11 -1.2 -5 0 0 Z" fill="var(--od-paper)" stroke="var(--od-ink)" stroke-width="0.85" transform="rotate(240)"/>
      <circle cx="0" cy="0" r="1.7" fill="var(--od-wash-strong)" stroke="var(--od-ink)" stroke-width="0.85"/>
    </g></g>
  </g>`;
  }
  function harborCampfire(x, y) {
    const embers = [
      [-14, -38, 1.5, 2, -4.1],
      [-8, -61, 1.2, -5, -1.7],
      [-2, -82, 1.8, 3, -3.2],
      [4, -48, 1.4, -7, -0.6],
      [9, -72, 1.7, 5, -4.5],
      [16, -34, 1.2, -2, -2.4],
      [13, -54, 1.9, 8, -1.1],
      [1, -31, 1.3, -9, -3.7]
    ].map(([cx, cy, r, ex, ey], i) => `<circle class="campfire-ember" cx="${cx}" cy="${cy}" r="${r}" fill="${i % 2 ? "#F8D26A" : "#F09A3A"}" style="--ex:${ex}px;--ey:${ey}px;animation-duration:${(2.9 + i % 4 * 0.35).toFixed(2)}s;animation-delay:${(i * -0.47).toFixed(2)}s"/>`).join("");
    return `<g class="harbor-campfire" transform="translate(${x.toFixed(1)} ${y.toFixed(1)})">
    <ellipse cx="-17" cy="4" rx="9" ry="4" fill="var(--od-wash-strong)" stroke="var(--od-ink)" stroke-width="0.85"/>
    <ellipse cx="17" cy="4" rx="9" ry="4" fill="var(--od-wash-strong)" stroke="var(--od-ink)" stroke-width="0.85"/>
    <ellipse cx="-8" cy="8" rx="7" ry="3.5" fill="var(--od-wash-strong)" stroke="var(--od-ink)" stroke-width="0.85"/>
    <ellipse cx="8" cy="8" rx="7" ry="3.5" fill="var(--od-wash-strong)" stroke="var(--od-ink)" stroke-width="0.85"/>
    <path d="M-15 2 L12 -5 L14 -1 L-13 6 Z" fill="var(--od-sand)" stroke="var(--od-ink)" stroke-width="1"/>
    <path d="M-13 -5 L15 2 L13 6 L-15 -1 Z" fill="var(--od-sand)" stroke="var(--od-ink)" stroke-width="1"/>
    <path class="campfire-flame-outer" d="M0 -1 C-11 -3 -13 -15 -6 -25 C-2 -31 0 -37 1.5 -42 C5 -34 12 -26 12 -16 C12 -6 7 -1 0 -1 Z" fill="url(#od-flame-outer)" stroke="var(--od-risk)" stroke-width="0.8" stroke-opacity=".55"/>
    <path class="campfire-flame-mid" d="M0 -1 C-7.5 -3 -8.5 -12 -3.5 -20 C-1 -24 0.5 -28 1 -31 C4 -25 8 -19 8 -11 C8 -4 4.5 -1 0 -1 Z" fill="#F6BE4F"/>
    <path class="campfire-flame-core" d="M0 -2 C-4 -3 -4.5 -9 -1.5 -14 C0 -17 1 -19 1 -20 C3 -16 4.5 -12 4.5 -8 C4.5 -4 2.5 -2 0 -2 Z" fill="#FFF3C4" opacity=".92"/>
    <g class="campfire-embers">${embers}</g>
  </g>`;
  }
  function milestoneBalloonSVG(tone) {
    const fill = tone === "a" ? "var(--od-now-soft)" : tone === "b" ? "var(--od-b-soft)" : "var(--od-wash-strong)";
    const ink = tone === "a" ? "var(--od-now)" : tone === "b" ? "var(--od-b)" : "var(--od-ink)";
    return `<svg width="34" height="44" viewBox="0 0 34 44" fill="none" aria-hidden="true">
    <path d="M17 3 C8 3 4 10 4 17 C4 24 11 29 13.5 32.5 H20.5 C23 29 30 24 30 17 C30 10 26 3 17 3 Z" fill="${fill}" fill-opacity=".7" stroke="${ink}" stroke-width="1.1"/>
    <path d="M17 3C12 10 12 24 17 32.5M17 3C22 10 22 24 17 32.5" stroke="${ink}" stroke-width="0.7" opacity=".45"/>
    <path d="M4 17H30" stroke="${ink}" stroke-width="0.7" opacity=".45"/>
    <path d="M13.5 32.5L14.5 36.5M20.5 32.5L19.5 36.5" stroke="var(--od-ink)" stroke-width="0.8"/>
    <rect x="13.5" y="36.5" width="7" height="5" rx="1" fill="var(--od-sand)" stroke="var(--od-ink)" stroke-width="0.9"/>
    <path d="M14.5 38H19.5" stroke="var(--od-ink)" stroke-width="0.65" opacity=".5"/>
  </svg>`;
  }
  function jetty(x, y, scale = 1) {
    return `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${scale})" fill="none" stroke="var(--od-ink)" stroke-width="0.9" stroke-linecap="round">
    <path d="M0 0L84-15L112-8L27 8Z" fill="var(--od-wash-strong)" fill-opacity=".6"/>
    <path d="M15 2L94-12M30 5L108-9M19 1V24M53-4V19M88-10V13" opacity=".7"/>
    <path d="M4 19Q22 15 39 20T75 19" opacity=".4"/>
  </g>`;
  }
  function beaconTower(x, baseY) {
    return `<g transform="translate(${x.toFixed(1)} ${baseY.toFixed(1)})" fill="none" stroke="var(--od-ink)" stroke-width="0.95" stroke-linejoin="round">
    <path d="M-13 0L-7-52H7L13 0Z" fill="var(--od-paper)" fill-opacity=".58"/>
    <path d="M-10-18H10M-11-34H11" opacity=".55"/>
    <path d="M-10-52H10V-66H-10Z" fill="var(--od-beam)" fill-opacity=".24"/>
    <path d="M-13-66L0-76L13-66M0-76V-84" stroke-linecap="round"/>
    <path d="M-22 0H22" stroke-linecap="round"/>
  </g>`;
  }
  function terrainLayer(w, h) {
    const unit = w / 4.6;
    const pw = unit * 0.6;
    const horizon = h * SEA_RATIO;
    const far = (i, sw) => {
      const r = rng(300 + i);
      let d = `M0 ${horizon}`;
      for (let x = 0; x <= sw; x += sw / 8) {
        const y = horizon - (12 + r() * 30) * (0.4 + Math.sin(x / sw * Math.PI) * 0.6);
        d += ` Q${(x - sw / 16).toFixed(1)} ${(y - 12).toFixed(1)} ${x.toFixed(1)} ${y.toFixed(1)}`;
      }
      return `<path d="${d}L${sw} ${horizon + 3}H0Z" fill="var(--od-mtn3)" opacity=".58"/>`;
    };
    const scenes = Array.from({ length: 7 }, (_, i) => {
      const x = i * pw;
      const sw = i === 6 ? w - x : pw;
      let art = "";
      if (i === 0) {
        const cliff = `M0 ${horizon}V${horizon - 54}Q${pw * 0.08} ${horizon - 66} ${pw * 0.16} ${horizon - 42}Q${pw * 0.23} ${horizon - 74} ${pw * 0.32} ${horizon - 22}L${pw * 0.36} ${horizon}Z`;
        art = `<path d="${cliff}" fill="var(--od-sand)" fill-opacity=".58" stroke="var(--od-ink)" stroke-width="1.1" stroke-linejoin="round"/>
        <path d="${cliff}" fill="url(#od-hatch45)" opacity=".7"/>
        ${lighthouse(pw * 0.06, horizon - 10, Math.min(128, h * 0.145))}
        ${pine(pw * 0.19, horizon - 37, 0.9)}${pine(pw * 0.235, horizon - 31, 0.68)}${pine(pw * 0.275, horizon - 24, 0.55)}
        ${cottage(pw * 0.305, horizon - 16, 0.65)}${cottageSmoke(pw * 0.305 + 7.5, horizon - 39.4)}`;
      } else if (i === 1) {
        art = `<path d="M0 ${horizon}Q${pw * 0.12} ${horizon - 25} ${pw * 0.31} ${horizon - 5}T${pw * 0.55} ${horizon}Z" fill="var(--od-sand)" fill-opacity=".38" stroke="var(--od-ink)" stroke-width="0.9"/>
        ${jetty(pw * 0.04, horizon - 5, 1.05)}${jetty(pw * 0.78, horizon - 1, 0.72)}
        <path d="M${pw * 0.56} ${horizon}q${pw * 0.1} -12 ${pw * 0.22} 0" fill="var(--od-mtn2)" stroke="none"/>
        ${pine(pw * 0.88, horizon - 11, 0.6)}${pine(pw * 0.92, horizon - 8, 0.45)}
        ${windmill(pw * 0.16, horizon - 18, 0.96, 0)}
        ${windmill(pw * 0.245, horizon - 13, 0.74, -2.8)}
        ${windmill(pw * 0.665, horizon - 7, 0.84, -5.1)}`;
      } else if (i === 2) {
        art = `${[0.1, 0.42, 0.76].map((p, k) => {
          const bx = pw * p;
          const iw = pw * (0.12 + k * 0.012);
          const ih = 15 + k * 5;
          const d = `M${bx} ${horizon}Q${bx + iw * 0.2} ${horizon - ih} ${bx + iw * 0.52} ${horizon - ih * 0.82}Q${bx + iw * 0.82} ${horizon - ih * 0.64} ${bx + iw} ${horizon}Z`;
          return `<path d="${d}" fill="var(--od-sand)" fill-opacity=".42" stroke="var(--od-ink)" stroke-width="0.9"/><path d="${d}" fill="url(#od-hatch45)" opacity=".45"/>${pine(bx + iw * 0.52, horizon - ih * 0.82, 0.42 + k * 0.08)}`;
        }).join("")}
        <g transform="translate(${pw * 0.61} ${horizon - 12})" fill="none" stroke="var(--od-ink)" stroke-width="0.85" stroke-linejoin="round">
          <path d="M0 0V-40M0-38L22-8H0Z" fill="var(--od-paper)" fill-opacity=".85"/><path d="M-13 0Q0 8 15 0Z" fill="var(--od-b)" fill-opacity=".16"/>
        </g>
        <path d="M${pw * 0.34} ${horizon + 3}Q${pw * 0.48} ${horizon - 5} ${pw * 0.66} ${horizon + 3}" fill="none" stroke="var(--od-tick)" stroke-width="0.8" opacity=".45"/>`;
      } else if (i === 3) {
        art = `<path d="M${pw * 0.03} ${horizon}q${pw * 0.06} -17 ${pw * 0.15} -2q${pw * 0.05} -9 ${pw * 0.11} 2Z" fill="var(--od-mtn3)" stroke="var(--od-ink)" stroke-width="0.8"/>
        <path d="M${pw * 0.63} ${horizon}q${pw * 0.07} -13 ${pw * 0.16} -1q${pw * 0.05} -8 ${pw * 0.13} 1Z" fill="var(--od-mtn3)" stroke="var(--od-ink)" stroke-width="0.8"/>
        ${beaconTower(pw * 0.91, horizon - 3)}
        <path d="M${pw * 0.24} ${horizon + 4}q${pw * 0.05} -5 ${pw * 0.11} 0t${pw * 0.11} 0" fill="none" stroke="var(--od-tick)" stroke-width="0.8" opacity=".45"/>`;
      } else if (i === 4) {
        art = `<path d="M0 ${horizon}V${horizon - 30}Q${pw * 0.08} ${horizon - 58} ${pw * 0.17} ${horizon - 16}L${pw * 0.22} ${horizon}Z" fill="var(--od-sand)" fill-opacity=".48" stroke="var(--od-ink)" stroke-width="1"/>
        <path d="M${pw} ${horizon}V${horizon - 35}Q${pw * 0.91} ${horizon - 64} ${pw * 0.81} ${horizon - 18}L${pw * 0.77} ${horizon}Z" fill="var(--od-sand)" fill-opacity=".48" stroke="var(--od-ink)" stroke-width="1"/>
        ${pine(pw * 0.1, horizon - 39, 0.7)}${pine(pw * 0.145, horizon - 24, 0.52)}
        ${pine(pw * 0.9, horizon - 43, 0.72)}${pine(pw * 0.855, horizon - 25, 0.5)}`;
      } else if (i === 5) {
        art = `<path d="M0 ${horizon}Q${pw * 0.18} ${horizon - 21} ${pw * 0.38} ${horizon - 4}T${pw * 0.72} ${horizon - 3}T${pw} ${horizon}Z" fill="var(--od-sand)" fill-opacity=".28" stroke="var(--od-ink)" stroke-width="0.8"/>
        ${pine(pw * 0.17, horizon - 17, 0.48)}${pine(pw * 0.23, horizon - 12, 0.36)}
        <path d="M${pw * 0.58} ${horizon + 3}q${pw * 0.1} -5 ${pw * 0.2} 0t${pw * 0.2} 0" fill="none" stroke="var(--od-tick)" stroke-width="0.8" opacity=".4"/>`;
      } else {
        art = "";
      }
      return `<g class="terrain-scene terrain-scene-${i}" data-terrain-scene="${i}" transform="translate(${x.toFixed(1)} 0)">${far(i, sw)}${art}<path d="M0 ${horizon}H${sw}" fill="none" stroke="var(--od-ink)" stroke-width="0.8" opacity=".24"/></g>`;
    });
    return `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" aria-hidden="true">${scenes.join("")}</svg>`;
  }
  function destinationLayer(w, h) {
    const canvas = w * 1.24;
    const horizon = h * SEA_RATIO;
    const steps = `M${w * 0.68} ${horizon}L${w * 0.71} ${horizon - 16}H${w * 0.77}V${horizon - 31}H${w * 0.83}V${horizon - 47}H${canvas}V${horizon}Z`;
    const fireRng = rng(618);
    let fireflies = "";
    let flyCount = 0;
    while (flyCount < 12) {
      const fx = w * (0.08 + fireRng() * 0.86);
      const fy = h * 0.16 + fireRng() * (horizon - 56 - h * 0.16);
      if (Math.abs(fx - w * 0.5) < w * 0.23 && fy < h * 0.45) continue;
      const dx = Math.round((fireRng() - 0.5) * 26);
      const dy = Math.round(-8 - fireRng() * 18);
      fireflies += `<circle class="harbor-firefly" cx="${fx.toFixed(1)}" cy="${fy.toFixed(1)}" r="${(1.2 + fireRng() * 0.9).toFixed(1)}" fill="var(--od-beam)" style="--fx:${dx}px;--fy:${dy}px;animation-delay:${(-flyCount * 0.73).toFixed(2)}s"/>`;
      flyCount += 1;
    }
    const aurora = `<g class="harbor-aurora">
    <path d="M${w * 0.04} ${h * 0.29} C${w * 0.2} ${h * 0.12} ${w * 0.36} ${h * 0.2} ${w * 0.52} ${h * 0.15} S${w * 0.82} ${h * 0.13} ${w * 0.96} ${h * 0.24} L${w * 0.96} ${h * 0.34} C${w * 0.75} ${h * 0.23} ${w * 0.58} ${h * 0.25} ${w * 0.42} ${h * 0.25} S${w * 0.16} ${h * 0.23} ${w * 0.04} ${h * 0.36} Z" fill="var(--od-now)"/>
    <path d="M${w * 0.04} ${h * 0.35} C${w * 0.24} ${h * 0.22} ${w * 0.38} ${h * 0.31} ${w * 0.57} ${h * 0.23} S${w * 0.82} ${h * 0.2} ${w * 0.96} ${h * 0.31} L${w * 0.96} ${h * 0.38} C${w * 0.76} ${h * 0.3} ${w * 0.55} ${h * 0.34} ${w * 0.35} ${h * 0.34} S${w * 0.16} ${h * 0.3} ${w * 0.04} ${h * 0.41} Z" fill="var(--od-b)"/>
  </g>`;
    const fireX = w * 0.852;
    const reflection = [10, 19, 29, 39].map((offset, i) => {
      const len = 28 - i * 6;
      return `<path d="M${(fireX - len / 2).toFixed(1)} ${horizon + offset}h${len}"/>`;
    }).join("");
    return `<svg width="${canvas}" height="${h}" viewBox="0 0 ${canvas} ${h}" aria-hidden="true">
    ${aurora}
    <g class="harbor-fireflies">${fireflies}</g>
    <path d="${steps}" fill="var(--od-sand)" fill-opacity=".58" stroke="var(--od-ink)" stroke-width="1" stroke-linejoin="round"/>
    <path d="${steps}" fill="url(#od-hatch45)" opacity=".55"/>
    ${lighthouse(w * 0.91, horizon - 49, Math.min(118, h * 0.132))}
    ${cottage(w * 0.795, horizon - 47, 0.82)}
    ${harborCampfire(fireX, horizon - 47)}
    ${jetty(w * 0.61, horizon - 1, 0.62)}
    <g class="campfire-water-reflect" fill="none" stroke="#F6BE4F" stroke-width="0.9" stroke-linecap="round">${reflection}</g>
    <g class="destination-reflection" fill="none" stroke="var(--od-beam)" stroke-linecap="round" opacity=".3">
      <path d="M${w * 0.87} ${horizon + 8}h26M${w * 0.86} ${horizon + 18}h44M${w * 0.875} ${horizon + 30}h22"/>
    </g>
  </svg>`;
  }
  function seaLayer(w, h) {
    const horizon = h * SEA_RATIO;
    const seaH = h - horizon;
    const r = rng(77);
    let grid = "";
    for (let x = 90; x < w; x += 180) {
      grid += `<line x1="${x}" y1="${horizon + 6}" x2="${x}" y2="${h - 4}" stroke="var(--od-ink)" stroke-width="0.6" opacity="0.045"/>`;
    }
    const bands = [0.25, 0.56, 0.84].map((f, i) => {
      const y = horizon + seaH * f;
      let d = `M0 ${y.toFixed(1)}`;
      for (let x = 0; x <= w; x += w / 18) {
        const yy = y + Math.sin(x / 150 + i * 1.8) * (1.1 + i * 0.35);
        d += `${x === 0 ? "M" : "L"}${x.toFixed(1)} ${yy.toFixed(1)}`;
      }
      return `<path d="${d}" fill="none" stroke="var(--od-tick)" stroke-width="${0.7 + i * 0.1}" opacity="${0.1 + i * 0.025}"/>`;
    }).join("");
    let waves = ["", "", ""];
    const density = Math.max(42, Math.floor(w / 34));
    for (let i = 0; i < density; i++) {
      const wx = r() * w;
      const wy = horizon + 5 + r() * (seaH - 10);
      const depth = (wy - horizon) / seaH;
      const tier = depth < 1 / 3 ? 0 : depth < 2 / 3 ? 1 : 2;
      const ww = 14 + r() * 32;
      waves[tier] += `<path d="M ${wx.toFixed(1)} ${wy.toFixed(1)} q ${(ww * 0.25).toFixed(1)} -2.2 ${(ww * 0.5).toFixed(1)} 0 q ${(ww * 0.25).toFixed(1)} 2.2 ${(ww * 0.5).toFixed(1)} 0" fill="none" stroke="var(--od-tick)" stroke-width="0.85" opacity="${(0.18 + r() * 0.26).toFixed(2)}" stroke-linecap="round"/>`;
    }
    let reflection = ["", "", ""];
    for (let i = 0; i < 18; i++) {
      const y = horizon + 5 + i / 17 * (seaH - 10);
      const spread = 8 + i * 2.1;
      const len = 4 + r() * (7 + i * 0.65);
      const x = (r() - 0.5) * spread;
      reflection[i % 3] += `<path d="M${(x - len).toFixed(1)} ${y.toFixed(1)}h${(len * 2).toFixed(1)}" stroke="var(--od-beam)" stroke-width="${(0.7 + r() * 0.4).toFixed(2)}" stroke-linecap="round" opacity="${(0.18 + r() * 0.28).toFixed(2)}"/>`;
    }
    return `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" aria-hidden="true">
    <rect x="0" y="${horizon}" width="${w}" height="${seaH}" fill="url(#od-sea-grad)"/>
    ${grid}${bands}${["far", "mid", "near"].map((name, i) => `<g class="od-waves od-waves-${name}">${waves[i]}</g>`).join("")}
    <g class="od-reflection">${reflection.map((group, i) => `<g class="od-glint-g od-glint-${i}">${group}</g>`).join("")}</g>
    <path d="M 0 ${horizon} Q ${w * 0.25} ${horizon - 1.6} ${w * 0.5} ${horizon} T ${w} ${horizon}" fill="none" stroke="var(--od-ink)" stroke-width="1.2" opacity="0.5" stroke-linecap="round"/>
  </svg>`;
  }
  function fgLayer(w, h) {
    const r = rng(123);
    const base = h - 38;
    let ink = "";
    for (let i = 0; i < Math.floor(w / 240); i++) {
      const wx = r() * w;
      const lift = 6 + r() * 12;
      const ww = 90 + r() * 130;
      ink += `<path d="M${wx.toFixed(1)} ${base}Q${(wx + ww * 0.2).toFixed(1)} ${(base - lift).toFixed(1)} ${(wx + ww * 0.46).toFixed(1)} ${(base - lift * 0.38).toFixed(1)}Q${(wx + ww * 0.72).toFixed(1)} ${(base - lift * 0.7).toFixed(1)} ${(wx + ww).toFixed(1)} ${base}Z" fill="var(--od-fg-wash)" stroke="none"/>`;
    }
    let grass = "";
    for (let i = 0; i < Math.floor(w / 520); i++) {
      const gx = r() * w;
      const gh = 8 + r() * 12;
      grass += `<g transform="translate(${gx.toFixed(1)} ${base})" fill="none" stroke="var(--od-ink)" stroke-width="0.85" stroke-linecap="round" opacity=".28">
      <path d="M0 0Q-3 ${-gh * 0.55} -10 ${-gh}M0 0Q1 ${-gh * 0.7} 5 ${-gh * 1.1}M0 0Q7 ${-gh * 0.4} 13 ${-gh * 0.66}"/>
    </g>`;
    }
    return `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" aria-hidden="true"><g opacity=".28">${ink}${grass}</g>
    <path d="M0 ${h - 48}Q${w * 0.2} ${h - 56} ${w * 0.4} ${h - 48}T${w * 0.8} ${h - 48}T${w} ${h - 48}" fill="none" stroke="var(--od-tick)" stroke-width="1" opacity=".18"/>
  </svg>`;
  }
  function boatSVG(color, size) {
    const sailColor = color === "magenta" ? "var(--od-now)" : "var(--od-b)";
    const sailFill = color === "magenta" ? "var(--od-now-soft)" : "var(--od-b-soft)";
    return `<svg width="${size}" height="${size * 0.944}" viewBox="0 0 72 68" aria-hidden="true">
    <path d="M36 6 L36 44" stroke="var(--od-ink)" stroke-width="1.2" stroke-linecap="round"/>
    <path class="boat-mast-flag" d="M36 7L47 10L36 13Z" fill="${sailColor}" stroke="none"/>
    <path class="boat-main-sail" d="M36 8 Q54 22 50 42 L36 42 Z" fill="${sailFill}" stroke="${sailColor}" stroke-width="1.2" stroke-linejoin="round"/>
    <path d="M36 12 Q23 25 27 42 L36 42 Z" fill="var(--od-paper)" stroke="var(--od-ink)" stroke-width="1" stroke-linejoin="round" opacity="0.92"/>
    <path d="M36 6 L44 9 L36 12 Z" fill="${sailColor}" stroke="none"/>
    <path d="M16 46 Q36 57 56 46 L51 54 Q36 61 21 54 Z" fill="var(--od-wash-strong)" stroke="var(--od-ink)" stroke-width="1.2" stroke-linejoin="round"/>
    <path d="M20 48 Q36 55 52 48" fill="none" stroke="var(--od-ink)" stroke-width="0.7" opacity="0.5"/>
    <g class="water-reflection" stroke="${sailColor}" stroke-width="0.7" stroke-linecap="round" opacity="0.12">
      <path d="M28 64h7M38 67h5M45 64h3"/>
    </g>
    <g class="water-ripples" fill="none" stroke="var(--od-tick)" stroke-width="0.9">
      <ellipse cx="36" cy="60" rx="27" ry="1.8" opacity="0.26"/>
      <ellipse cx="36" cy="64" rx="20" ry="1.25" opacity="0.14"/>
    </g>
  </svg>`;
  }
  function miniBoatSVG() {
    return `<svg width="20" height="18" viewBox="0 0 20 18" aria-hidden="true">
    <path d="M10 1 L10 12" stroke="var(--od-ink)" stroke-width="0.9"/>
    <path d="M10 2 Q15 6 14 11 L10 11 Z" fill="var(--od-now-soft)" stroke="var(--od-now)" stroke-width="1"/>
    <path d="M4 13 Q10 16.5 16 13 L14.5 16 Q10 17.6 5.5 16 Z" fill="var(--od-wash-strong)" stroke="var(--od-ink)" stroke-width="0.9"/>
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
    return `<g class="od-lighthouse" role="button" tabindex="0" aria-label="\u706F\u5854\uFF1A\u70B9\u51FB\u89E6\u53D1\u5149\u675F\u626B\u5C04">
    <g class="od-beam">
      <path class="od-beam-outer" d="M ${x - 270} ${lampY - 52} L ${x} ${lampY - 5} L ${x} ${lampY + 5} L ${x - 270} ${lampY + 56} Z" fill="url(#od-beam-grad)" filter="url(#od-beam-soft)" stroke="none"/>
      <path class="od-beam-core" d="M ${x - 205} ${lampY - 19} L ${x} ${lampY - 2.4} L ${x} ${lampY + 2.4} L ${x - 205} ${lampY + 21} Z" fill="url(#od-beam-core)" filter="url(#od-beam-core-soft)" stroke="none"/>
    </g>
    <circle cx="${x}" cy="${lampY}" r="28" fill="url(#od-beam-glow)" class="od-lamp-glow"/>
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
  function niceScale(lo, hi, maxTicks = 5) {
    lo = Math.min(lo, 0);
    hi = Math.max(hi, 0);
    const span = Math.max(1, hi - lo);
    const raw = span / maxTicks;
    const mag = Math.pow(10, Math.floor(Math.log10(raw)));
    const norm = raw / mag;
    const step = (norm < 1.5 ? 1 : norm < 3 ? 2 : norm < 7 ? 5 : 10) * mag;
    const sLo = Math.floor(lo / step) * step;
    const sHi = Math.ceil(hi / step) * step;
    const ticks = [];
    for (let v = sLo; v <= sHi + step * 1e-3; v += step) ticks.push(Math.round(v));
    return { lo: sLo, hi: sHi, step, ticks };
  }
  function moneyTick(v) {
    const sign = v < 0 ? "\u2212" : "";
    const a = Math.abs(v);
    if (a >= 1e4) {
      const w = a / 1e4;
      return `${sign}\xA5${Number.isInteger(w) ? w : w.toFixed(1)}\u4E07`;
    }
    return `${sign}\xA5${Math.round(a).toLocaleString("zh-CN")}`;
  }
  function voyageChartSVG(o) {
    const { l, r, t, b: pb } = CHART_PAD;
    const iw = o.w - l - r;
    const ih = o.h - t - pb;
    const all = [...o.series[0].points, ...o.series[1].points];
    const sc = niceScale(Math.min(...all), Math.max(...all));
    const x = (m) => l + (m - 1) / (o.months - 1) * iw;
    const y = (v) => t + (1 - (v - sc.lo) / (sc.hi - sc.lo)) * ih;
    const zeroY = y(0);
    const prog = o.progress ?? o.months;
    let grid = "";
    for (const v of sc.ticks) {
      const gy = y(v);
      grid += `<line x1="${l}" y1="${gy}" x2="${o.w - r}" y2="${gy}" stroke="var(--od-ink)" stroke-width="0.6" opacity="${v === 0 ? 0 : 0.08}"/>`;
      grid += `<text x="${l - 8}" y="${gy + 4}" text-anchor="end" font-size="13" fill="var(--od-label)" style="font-family:var(--od-mono)">${moneyTick(v)}</text>`;
    }
    for (const m of o.xLabels) {
      grid += `<line x1="${x(m)}" y1="${t}" x2="${x(m)}" y2="${o.h - pb}" stroke="var(--od-ink)" stroke-width="0.6" opacity="0.06"/>`;
      grid += `<text x="${x(m)}" y="${o.h - pb + 20}" text-anchor="middle" font-size="13" fill="var(--od-label)" style="font-family:var(--od-mono)">${m}\u6708</text>`;
    }
    const deficit = sc.lo < 0 ? `<rect x="${l}" y="${zeroY}" width="${iw}" height="${Math.max(0, o.h - pb - zeroY)}" fill="var(--od-risk-soft)" opacity="0.5"/><rect x="${l}" y="${zeroY}" width="${iw}" height="${Math.max(0, o.h - pb - zeroY)}" fill="url(#od-hatch-risk)"/><line x1="${l}" y1="${zeroY}" x2="${o.w - r}" y2="${zeroY}" stroke="var(--od-risk)" stroke-width="1" stroke-dasharray="5 4" opacity="0.75"/>` : `<line x1="${l}" y1="${zeroY}" x2="${o.w - r}" y2="${zeroY}" stroke="var(--od-risk)" stroke-width="1" stroke-dasharray="5 4" opacity="0.5"/>`;
    const line = (s) => {
      const n = Math.min(s.points.length, Math.floor(prog));
      let d = "";
      for (let i = 0; i < n; i++) d += `${i === 0 ? "M" : "L"} ${x(i + 1).toFixed(1)} ${y(s.points[i]).toFixed(1)} `;
      if (prog > n && n < s.points.length) {
        const f = prog - n;
        const v = (s.points[n - 1] ?? s.points[0]) + ((s.points[n] ?? s.points[n - 1]) - (s.points[n - 1] ?? s.points[0])) * f;
        d += `L ${x(prog).toFixed(1)} ${y(v).toFixed(1)}`;
      }
      let dots = "";
      for (const m of s.events) {
        if (m <= prog) dots += `<circle cx="${x(m).toFixed(1)}" cy="${y(s.points[m - 1]).toFixed(1)}" r="3.2" fill="var(--od-paper)" stroke="${s.color}" stroke-width="1.1"/>`;
      }
      return `<path d="${d}" fill="none" stroke="${s.color}" stroke-width="1.25" stroke-linejoin="round" stroke-linecap="round"/>${dots}`;
    };
    let rings = "";
    if (o.highlight != null && o.highlight <= prog) {
      for (const s of o.series) {
        rings += `<circle class="node-ring" cx="${x(o.highlight).toFixed(1)}" cy="${y(s.points[o.highlight - 1]).toFixed(1)}" r="7" fill="none" stroke="${s.color}" stroke-width="1.2"/>`;
        rings += `<circle cx="${x(o.highlight).toFixed(1)}" cy="${y(s.points[o.highlight - 1]).toFixed(1)}" r="4" fill="var(--od-paper)" stroke="${s.color}" stroke-width="1.25"/>`;
      }
    }
    return `<svg width="${o.w}" height="${o.h}" viewBox="0 0 ${o.w} ${o.h}" role="img" aria-label="${esc(o.aria)}">
    ${grid}${deficit}
    ${line(o.series[1])}
    ${line(o.series[0])}
    ${rings}
    <g style="font-family:var(--od-sans)" font-size="13">
      <line x1="${o.w - r - 128}" y1="${t - 10}" x2="${o.w - r - 106}" y2="${t - 10}" stroke="var(--od-now)" stroke-width="1.25"/>
      <text x="${o.w - r - 100}" y="${t - 6}" fill="var(--od-label)">\u822A\u7EBF A</text>
      <line x1="${o.w - r - 52}" y1="${t - 10}" x2="${o.w - r - 30}" y2="${t - 10}" stroke="var(--od-b)" stroke-width="1.25"/>
      <text x="${o.w - r - 24}" y="${t - 6}" fill="var(--od-label)">\u822A\u7EBF B</text>
    </g>
  </svg>`;
  }
  function logoSVG() {
    return `<svg class="brand-logo" width="28" height="28" viewBox="0 0 28 28" fill="none" aria-hidden="true">
    <path d="M14 3.5V20.5" stroke="var(--od-b)" stroke-width="1.2" stroke-linecap="round"/>
    <path d="M13.4 4.4C17.6 7.7 18.8 11.5 17.8 16.8H13.4Z" fill="var(--od-now-soft)" stroke="var(--od-now)" stroke-width="1.15" stroke-linejoin="round"/>
    <path d="M14.6 7.2C10.6 10.1 9.4 13.7 10.5 18.4H14.6Z" fill="var(--od-b-soft)" stroke="var(--od-b)" stroke-width="1.15" stroke-linejoin="round"/>
    <path d="M8.2 19.1Q11.1 17.7 14 19.1T19.8 19.1" stroke="var(--od-now)" stroke-width="1.2" stroke-linecap="round"/>
    <path d="M5 22.3Q8.5 20.8 12 22.3T19 22.3T26 22.3" stroke="var(--od-b)" stroke-width="1.4" stroke-linecap="round"/>
    <path d="M8.5 24.7Q12 23.6 15.5 24.7T22.5 24.7" stroke="var(--od-now)" stroke-width="1.4" stroke-linecap="round"/>
  </svg>`;
  }
  function bottleSVG(tone) {
    const color = tone === "magenta" ? "var(--od-now)" : "var(--od-b)";
    return `<svg width="24" height="64" viewBox="0 0 24 64" fill="none" aria-hidden="true">
    <path d="M9.5 3h5v5.5c0 1.8 4.5 4.2 4.5 9.2v24.6c0 3.6-2.4 6.2-6 6.2h-2.5c-3.6 0-6-2.6-6-6.2V17.7c0-5 4.5-7.4 4.5-9.2V3Z" fill="var(--od-panel)" stroke="${color}" stroke-width="1.1" stroke-linejoin="round"/>
    <path d="M9 3h6v4H9z" fill="var(--od-wash-strong)" stroke="var(--od-ink)" stroke-width=".9"/>
    <path d="M10.5 18.5h3v13h-3z" fill="var(--od-paper)" stroke="${color}" stroke-width=".9" transform="rotate(8 12 25)"/>
    <path d="M8 35.5c2.5-1.6 5.2 1.6 8 0" stroke="${color}" stroke-width=".8" stroke-linecap="round" opacity=".7"/>
    <path d="M7.5 18c-1.2 3-1.2 6.5-.6 9.5" stroke="var(--od-paper)" stroke-width="1.1" stroke-linecap="round" opacity=".8"/>
    <g class="water-reflection" stroke="${color}" stroke-width="0.7" stroke-linecap="round" opacity="0.12"><path d="M9 55h5M14 59h4"/></g>
    <g class="water-ripples" fill="none" stroke="var(--od-tick)" stroke-width="0.9"><ellipse cx="12" cy="52" rx="10" ry="1.5" opacity="0.26"/><ellipse cx="12" cy="56" rx="7.5" ry="1.1" opacity="0.14"/></g>
  </svg>`;
  }
  function buoySVG() {
    return `<svg width="54" height="82" viewBox="0 0 54 82" fill="none" aria-hidden="true">
    <path d="M27 4v43" stroke="var(--od-ink)" stroke-width="1.05" stroke-linecap="round"/>
    <path d="M27 7l17 5-17 6Z" fill="var(--od-now-soft)" stroke="var(--od-now)" stroke-width="1" stroke-linejoin="round"/>
    <path d="M14 43c0-7 5.8-12 13-12s13 5 13 12-5.8 13-13 13-13-6-13-13Z" fill="var(--od-paper)" stroke="var(--od-ink)" stroke-width="1.1"/>
    <path d="M14 43h26M18 50h18" stroke="var(--od-now)" stroke-width="1.1"/>
    <g class="water-reflection" stroke="var(--od-ink)" stroke-width="0.7" stroke-linecap="round" opacity="0.12"><path d="M23 73h8M30 77h5"/></g>
    <g class="water-ripples" fill="none" stroke="var(--od-tick)" stroke-width="0.9"><ellipse cx="27" cy="62" rx="22" ry="1.8" opacity="0.26"/><ellipse cx="27" cy="67" rx="16" ry="1.2" opacity="0.14"/></g>
    <circle cx="27" cy="4" r="1.8" fill="var(--od-now)"/>
  </svg>`;
  }
  function dockSVG() {
    return `<svg width="220" height="126" viewBox="0 0 220 126" fill="none" aria-hidden="true">
    <path d="M10 104L176 56l34 12-166 49Z" fill="var(--od-wash-strong)" stroke="var(--od-ink)" stroke-width="1.05" stroke-linejoin="round"/>
    <path d="M28 100l145-42M43 110l145-42M59 117l145-42" stroke="var(--od-ink)" stroke-width=".75" opacity=".55"/>
    <path d="M24 92v29M72 79v32M122 65v32M174 54v31" stroke="var(--od-ink)" stroke-width="1.1" stroke-linecap="round"/>
    <path d="M20 94q4-7 8 0M68 81q4-7 8 0M118 67q4-7 8 0M170 56q4-7 8 0" stroke="var(--od-ink)" stroke-width=".9" stroke-linecap="round"/>
    <path d="M42 91q28-19 70-29" stroke="var(--od-secondary)" stroke-width=".85" stroke-dasharray="3 3" opacity=".7"/>
    <circle cx="181" cy="92" r="7" stroke="var(--od-now)" stroke-width="1"/>
    <path d="M181 85q-9 7 0 14 9-7 0-14Z" stroke="var(--od-now)" stroke-width=".9"/>
    <path d="M0 117q28-4 55 0t55 0 55 0 55 0" stroke="var(--od-tick)" stroke-width=".9" stroke-linecap="round"/>
  </svg>`;
  }
  function gullSVG() {
    return `<svg width="34" height="16" viewBox="0 0 34 16" fill="none" aria-hidden="true">
    <path d="M2 10q7-7 14 0 7-7 14 0" stroke="var(--od-secondary)" stroke-width="1" stroke-linecap="round"/>
  </svg>`;
  }
  function rainSVG(_w, h) {
    const r = rng(907);
    let lines = "";
    for (let i = 0; i < Math.max(34, Math.floor(_w / 34)); i++) {
      const x = r() * 1440;
      const y = r() * h;
      const len = 8 + r() * 14;
      lines += `<path d="M${x.toFixed(1)} ${y.toFixed(1)}l-3.5 ${len.toFixed(1)}" stroke="var(--od-tick)" stroke-width=".7" stroke-linecap="round" opacity="${(0.12 + r() * 0.24).toFixed(2)}"/>`;
    }
    return `<svg class="weather-rain" width="100%" height="${h}" viewBox="0 0 1440 ${h}" preserveAspectRatio="none" aria-hidden="true">${lines}</svg>`;
  }
  function glintSVG(_w, h) {
    const r = rng(311);
    const horizon = h * SEA_RATIO;
    let glints = "";
    for (let i = 0; i < 30; i++) {
      const x = r() * 1440;
      const y = horizon + 7 + r() * (h - horizon - 14);
      const len = 2 + r() * 7;
      glints += `<path d="M${(x - len).toFixed(1)} ${y.toFixed(1)}h${(len * 2).toFixed(1)}M${x.toFixed(1)} ${(y - 1.5).toFixed(1)}v3" stroke="var(--od-beam)" stroke-width=".75" stroke-linecap="round" opacity="${(0.2 + r() * 0.45).toFixed(2)}"/>`;
    }
    return `<svg class="water-glints" width="100%" height="${h}" viewBox="0 0 1440 ${h}" preserveAspectRatio="none" aria-hidden="true">${glints}</svg>`;
  }
  function seaEcologyHTML(data, w, h) {
    return `<div class="sky-gulls" aria-hidden="true">
      <span style="left:12%;top:62%;animation-delay:-1.2s">${gullSVG()}</span>
      <span style="left:18%;top:66%;animation-delay:-3.8s">${gullSVG()}</span>
      <span style="left:71%;top:60%;animation-delay:-2.4s">${gullSVG()}</span>
    </div>
    <div class="sea-ecology-band">
      <div class="sea-dock" aria-hidden="true">${dockSVG()}</div>
      ${data.buoys.map((b, i) => `<button class="year-buoy year-buoy-${i}" type="button" data-buoy="${i}" aria-expanded="false" aria-label="\u67E5\u770B\u7B2C ${b.month} \u6708\u5E74\u5EA6\u6D6E\u6807">
        ${buoySVG()}<span class="buoy-year">${b.month}\u6708</span><span class="buoy-note">${esc(b.text)}</span>
      </button>`).join("")}
      ${data.bottles.map((text, i) => `<button class="drift-bottle drift-bottle-${i}" type="button" data-bottle="${i}" aria-expanded="false" aria-label="\u67E5\u770B\u7B2C ${i + 1} \u53EA\u6F02\u6D41\u74F6">
        ${bottleSVG(i % 2 === 0 ? "magenta" : "blue")}<span class="bottle-note">${esc(text)}</span>
      </button>`).join("")}
      <div class="sea-fog" aria-hidden="true"><i></i><i></i><i></i></div>
    </div>
    ${rainSVG(w, h)}${glintSVG(w, h)}`;
  }
  function compassSVG() {
    return `<svg class="compass-icon" width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
    <circle cx="12" cy="12" r="9.5" fill="none" stroke="var(--od-ink)" stroke-width="1.05"/>
    <path d="M12 2.8v1.6M12 19.6v1.6M2.8 12h1.6M19.6 12h1.6" stroke="var(--od-tick)" stroke-width="0.8" stroke-linecap="round"/>
    <g class="compass-needle">
      <path d="M12 4.4 L14.1 12 L9.9 12 Z" fill="var(--od-now)" stroke="none"/>
      <path d="M12 19.6 L14.1 12 L9.9 12 Z" fill="var(--od-beam)" stroke="none" opacity="0.92"/>
      <circle cx="12" cy="12" r="1.55" fill="var(--od-paper)" stroke="var(--od-ink)" stroke-width="0.9"/>
    </g>
  </svg>`;
  }

  // src/site/voyage.ts
  var ACT_COUNT = 7;
  var TRAVEL_VW = ACT_COUNT - 1;
  var WORLD_VW = 7.24;
  var MID_VW = ACT_COUNT;
  var BG_PARALLAX = 0.25;
  var COAST_VW = 4.6;
  var COAST_TRAVEL_VW = 3.6;
  var FG_PARALLAX = 1.35;
  var BG_VW = WORLD_VW + TRAVEL_VW * BG_PARALLAX;
  var FG_VW = WORLD_VW + TRAVEL_VW * FG_PARALLAX;
  var LAMBDA = 6.8;
  var JUMP_GLIDE_MS = 780;
  var SCALE_NAMES = ["\u5E8F\u5E55", "\u8BBE\u5B9A", "\u7B2C\u4E00\u5E74", "\u5B63\u98CE", "\u66F2\u7EBF", "\u7ED3\u8BBA", "\u7EC8\u7AE0"];
  var SKY_JOURNEY = [
    [[228, 217, 205], [244, 238, 226]],
    [[232, 224, 212], [244, 239, 228]],
    [[218, 229, 232], [242, 241, 233]],
    [[196, 207, 211], [228, 231, 226]],
    [[216, 189, 162], [238, 218, 194]],
    [[154, 138, 162], [208, 182, 182]],
    [[14, 21, 32], [14, 21, 32]]
  ];
  var SKY_TWILIGHT_MID = [[66, 70, 102], [60, 68, 96]];
  var SEA_DAY = [[227, 231, 228], [213, 220, 217]];
  var SEA_DUSK = [[194, 192, 198], [176, 178, 186]];
  var SEA_NIGHT = [[22, 32, 46], [18, 26, 38]];
  var SKY_DAY = [
    [[227, 216, 204], [244, 238, 226]],
    [[232, 223, 210], [244, 239, 228]],
    [[220, 230, 232], [242, 241, 233]],
    [[201, 212, 214], [232, 234, 228]],
    [[234, 217, 190], [244, 236, 220]],
    [[227, 198, 192], [240, 226, 214]],
    [[239, 234, 225], [234, 227, 215]]
  ];
  var SKY_NIGHT = [
    [[13, 20, 31], [12, 18, 27]],
    [[19, 28, 42], [15, 22, 32]],
    [[16, 26, 40], [15, 22, 32]],
    [[18, 32, 44], [16, 24, 35]],
    [[26, 34, 48], [19, 26, 38]],
    [[36, 36, 56], [22, 26, 40]],
    [[14, 21, 32], [14, 21, 32]]
  ];
  var STORM_DAY = [[164, 174, 180], [206, 210, 205]];
  var STORM_NIGHT = [[9, 15, 25], [11, 17, 27]];
  var WAKE_SVG = `<svg class="wake" width="96" height="14" viewBox="0 0 96 14" aria-hidden="true">
  <path d="M2 5 Q 24 1.5 46 5 T 94 5" fill="none" stroke="var(--od-tick)" stroke-width="1" stroke-linecap="round"/>
  <path d="M10 10 Q 32 6.5 54 10 T 90 10" fill="none" stroke="var(--od-tick)" stroke-width="0.7" opacity="0.6" stroke-linecap="round"/>
</svg>`;
  function easeInOutCubic(t) {
    return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  }
  function lerpColor(a, b, t) {
    return a.map((v, i) => v + ((b[i] ?? v) - v) * t);
  }
  function rgb(c) {
    return `rgb(${Math.round(c[0] ?? 0)},${Math.round(c[1] ?? 0)},${Math.round(c[2] ?? 0)})`;
  }
  var Voyage = class {
    constructor(container, opts) {
      this.reflection = null;
      this.scaleStops = [];
      this.target = 0;
      this.cur = 0;
      this.raf = 0;
      this.lastT = 0;
      this.glide = null;
      this.glideExpectedY = 0;
      this.heel = 0;
      this.wakeLevel = [0, 0];
      this.chapter = -1;
      this.themeMode = "auto";
      this.resolvedNight = false;
      this.lastSky = "";
      this.storm = false;
      this.stormK = 0;
      this.shockLevel = 0;
      this.swanTimer = 0;
      this.activeSkyP = -1;
      this.W = 0;
      this.H = 0;
      this.shortViewport = false;
      this.mobile = false;
      this.reduced = false;
      this.acts = [];
      this.boatNames = ["\u822A\u7EBF A", "\u822A\u7EBF B"];
      this.boatSavings = [0, 0];
      this.boatSeries = [Array(36).fill(0), Array(36).fill(0)];
      this.seaData = {
        bottles: ["\u7B49\u5F85\u771F\u5B9E\u8D26\u672C\u3002", "\u7B49\u5F85\u771F\u5B9E\u8D26\u672C\u3002", "\u7B49\u5F85\u771F\u5B9E\u8D26\u672C\u3002", "\u7B49\u5F85\u771F\u5B9E\u8D26\u672C\u3002"],
        buoys: [12, 24, 36].map((month) => ({ month, text: `\u7B2C ${month} \u6708 \xB7 \u7B49\u5F85\u771F\u5B9E\u8D26\u672C` }))
      };
      this.race = null;
      this.noteSide = null;
      this.curLeadPx = 0;
      this.targetLeadPx = 0;
      this.seaRatio = SEA_RATIO;
      this.markInput = () => {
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
      this.onSeaLifeClick = (e) => {
        const trigger = e.target.closest("[data-bottle], [data-buoy]");
        if (!trigger) return;
        const open = !trigger.classList.contains("is-open");
        this.seaHint.classList.add("is-discovered");
        this.seaLife.querySelectorAll("[data-bottle], [data-buoy]").forEach((el) => {
          el.classList.remove("is-open");
          el.setAttribute("aria-expanded", "false");
        });
        trigger.classList.toggle("is-open", open);
        trigger.setAttribute("aria-expanded", String(open));
        if (open) this.fitSeaNote(trigger);
      };
      this.onSeaClick = (e) => {
        if (this.mobile || this.reduced) return;
        const seaY = this.H * this.seaRatio;
        if (e.clientY < seaY + 2) return;
        if (e.target.closest("button, input, select, a, .boat")) return;
        this.seaHint.classList.add("is-discovered");
        const rip = document.createElement("div");
        rip.className = "sea-ripple";
        rip.style.left = `${e.clientX}px`;
        rip.style.top = `${e.clientY}px`;
        let splash = "";
        for (let i = 0; i < 4; i++) {
          const sx = (i - 1.5) * 9;
          const sy = -14 - i % 2 * 8;
          splash += `<b style="--sx:${sx}px; --sy:${sy}px; left:${sx / 3}px"></b>`;
        }
        rip.innerHTML = `<i></i><i></i>${splash}`;
        this.seaFx.appendChild(rip);
        window.setTimeout(() => rip.remove(), 760);
      };
      this.onLighthouse = (e) => {
        const g = e.target.closest(".od-lighthouse");
        if (!g) return;
        g.classList.remove("is-pulsing");
        void g.getBoundingClientRect();
        g.classList.add("is-pulsing");
        window.setTimeout(() => g.classList.remove("is-pulsing"), 950);
      };
      this.onLighthouseKey = (e) => {
        if (e.key !== "Enter" && e.key !== " ") return;
        const g = e.target.closest?.(".od-lighthouse");
        if (!g) return;
        e.preventDefault();
        g.classList.add("is-pulsing");
        window.setTimeout(() => g.classList.remove("is-pulsing"), 950);
      };
      this.layout = () => {
        this.W = window.innerWidth;
        this.H = window.innerHeight;
        this.shortViewport = this.W > 900 && this.H < 680;
        this.mobile = this.W <= 900 || this.H < 680;
        this.container.classList.toggle("is-mobile", this.W <= 900);
        this.container.classList.toggle("is-vertical", this.mobile);
        if (this.mobile) {
          this.bg.style.width = "100%";
          this.terrain.style.width = "100%";
          this.mid.style.width = "100%";
          this.fg.style.width = "100%";
          this.bg.innerHTML = "";
          this.terrain.innerHTML = "";
          this.fg.innerHTML = "";
          this.seaHost.innerHTML = seaLayer(this.W, this.H);
          this.destination.innerHTML = "";
          this.reflection = null;
          this.seaLife.innerHTML = "";
          this.acts.forEach((a) => {
            a.style.left = "";
            a.style.width = "";
            a.style.transform = "";
            a.style.opacity = "";
            a.inert = false;
            a.removeAttribute("aria-hidden");
          });
          this.acts[6]?.classList.add("is-entered");
          this.bg.style.transform = "";
          this.terrain.style.transform = "";
          this.mid.style.transform = "";
          this.seaLife.style.transform = "";
          this.fg.style.transform = "";
          this.glide = null;
          this.heel = 0;
          this.curLeadPx = this.targetLeadPx = 0;
          this.stormK = this.storm ? 1 : 0;
          this.syncAutoMobileTheme();
          return;
        }
        this.bg.style.width = `${this.W * BG_VW}px`;
        this.terrain.style.width = `${this.W * COAST_VW}px`;
        this.mid.style.width = `${this.W * MID_VW}px`;
        this.seaLife.style.width = `${this.W * WORLD_VW}px`;
        this.seaLife.style.height = `${this.H}px`;
        this.fg.style.width = `${this.W * FG_VW}px`;
        this.bg.style.height = `${this.H}px`;
        this.terrain.style.height = `${this.H}px`;
        this.mid.style.height = `${this.H}px`;
        this.fg.style.height = `${this.H}px`;
        this.bg.innerHTML = bgLayer(this.W * BG_VW, this.H);
        this.terrain.innerHTML = terrainLayer(this.W * COAST_VW, this.H);
        this.seaHost.innerHTML = seaLayer(this.W * WORLD_VW, this.H);
        this.reflection = this.seaHost.querySelector(".od-reflection");
        this.fg.innerHTML = fgLayer(this.W * FG_VW, this.H);
        this.destination.innerHTML = destinationLayer(this.W, this.H);
        this.renderSeaLife();
        this.acts.forEach((a, i) => {
          a.style.left = `${i * this.W}px`;
          a.style.width = `${this.W}px`;
        });
      };
      this.onScroll = () => {
        this.hideBoatNote();
        if (this.mobile) {
          const y = window.scrollY;
          let idx = 0;
          for (let i = 0; i < this.acts.length; i++) {
            const a = this.acts[i];
            if (a && a.offsetTop - this.H * 0.4 <= y) idx = i;
          }
          this.setChapter(idx);
          this.target = this.cur = idx / (ACT_COUNT - 1);
          this.opts.onProgress(this.cur);
          this.syncAutoMobileTheme();
          return;
        }
        if (this.glide && Math.abs(window.scrollY - this.glideExpectedY) > 3) {
          this.glide = null;
        }
        this.target = this.progressAt(window.scrollY);
      };
      this.tick = (t) => {
        this.raf = requestAnimationFrame(this.tick);
        const dt = Math.min(0.05, Math.max(1e-3, (t - this.lastT) / 1e3));
        this.lastT = t;
        if (this.mobile) return;
        if (this.glide) {
          const k = Math.min(1, (t - this.glide.start) / this.glide.dur);
          const y = this.glide.from + (this.glide.to - this.glide.from) * easeInOutCubic(k);
          this.glideExpectedY = y;
          window.scrollTo(0, y);
          this.target = this.progressAt(y);
          if (k >= 1) this.glide = null;
        }
        if (this.reduced) this.cur = this.target;
        else {
          this.cur += (this.target - this.cur) * (1 - Math.exp(-LAMBDA * dt));
        }
        const p = this.cur;
        const travel = (ACT_COUNT - 1) * this.W;
        this.bg.style.transform = `translate3d(${-p * travel * BG_PARALLAX}px,0,0)`;
        this.terrain.style.transform = `translate3d(${-p * this.W * COAST_TRAVEL_VW}px,0,0)`;
        const destinationReveal = Math.min(1, Math.max(0, (p - 0.8) / 0.2));
        this.destination.style.transform = `translate3d(${(1 - destinationReveal) * this.W * 0.24}px,0,0)`;
        this.mid.style.transform = `translate3d(${-p * travel}px,0,0)`;
        this.seaLife.style.transform = `translate3d(${-p * travel}px,0,0)`;
        this.fg.style.transform = `translate3d(${-p * travel * FG_PARALLAX}px,0,0)`;
        this.paintSky(p, dt);
        this.placeSky(p);
        this.revealActs(p);
        this.setChapter(Math.round(p * (ACT_COUNT - 1)));
        this.opts.onProgress(p);
        this.scaleBoat.style.left = `${(p * 100).toFixed(2)}%`;
        this.placeSea(p);
        this.placeBoats(p, t, dt);
        this.positionBoatNote();
      };
      this.container = container;
      this.opts = opts;
      this.stage = container.querySelector(".stage");
      this.bg = container.querySelector(".layer-bg");
      this.terrain = container.querySelector(".layer-terrain");
      this.mid = container.querySelector(".layer-mid");
      this.fg = container.querySelector(".layer-fg");
      this.seaHost = container.querySelector(".sea-host");
      this.reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const boats = document.createElement("div");
      boats.className = "boats";
      boats.innerHTML = `<div class="boat boat-a" role="button" tabindex="0" aria-label="\u63A2\u67E5\u822A\u7EBF A \u5C0F\u8239">${boatSVG("magenta", 95)}${WAKE_SVG}</div><div class="boat boat-b" role="button" tabindex="0" aria-label="\u63A2\u67E5\u822A\u7EBF B \u5C0F\u8239">${boatSVG("ink", 85)}${WAKE_SVG}</div>`;
      this.stage.appendChild(boats);
      this.boatA = boats.querySelector(".boat-a");
      this.boatB = boats.querySelector(".boat-b");
      this.wakeA = this.boatA.querySelector(".wake");
      this.wakeB = this.boatB.querySelector(".wake");
      this.boatNote = document.createElement("div");
      this.boatNote.className = "boat-note";
      this.boatNote.hidden = true;
      this.stage.appendChild(this.boatNote);
      this.seaFx = document.createElement("div");
      this.seaFx.className = "sea-fx";
      this.stage.appendChild(this.seaFx);
      this.destination = document.createElement("div");
      this.destination.className = "destination-scene";
      this.destination.setAttribute("aria-hidden", "true");
      this.stage.appendChild(this.destination);
      this.seaLife = document.createElement("div");
      this.seaLife.className = "sea-life";
      this.stage.appendChild(this.seaLife);
      this.seaLife.addEventListener("click", this.onSeaLifeClick);
      this.seaHint = document.createElement("p");
      this.seaHint.className = "sea-hint";
      this.seaHint.setAttribute("aria-hidden", "true");
      this.seaHint.textContent = "\u6D77\u9762\u53EF\u4E92\u52A8 \xB7 \u70B9\u51FB\u8D77\u6D9F\u6F2A \xB7 \u60AC\u505C\u5C0F\u8239 / \u6D6E\u6807 / \u6F02\u6D41\u74F6\u67E5\u5B9E\u65F6\u8D26\u672C";
      this.stage.appendChild(this.seaHint);
      const scale = document.createElement("div");
      scale.className = "voyage-scale";
      scale.setAttribute("aria-label", "\u4E03\u7AD9\u822A\u7A0B\u523B\u5EA6");
      scale.innerHTML = `<div class="scale-track">
      ${SCALE_NAMES.map((name, i) => {
        const num = String(i).padStart(2, "0");
        return `<button class="scale-stop" data-stop="${i}" type="button" style="left:${i / (ACT_COUNT - 1) * 100}%" title="\u8DF3\u8F6C\u81F3 ${num} ${name}"><span class="scale-num">${num}</span><span class="scale-name">${name}</span></button>`;
      }).join("")}
      <span class="scale-boat">${miniBoatSVG()}</span>
    </div>`;
      this.stage.appendChild(scale);
      this.scaleBoat = scale.querySelector(".scale-boat");
      this.scaleStops = Array.from(scale.querySelectorAll(".scale-stop"));
      this.scaleStops.forEach((b) => b.addEventListener("click", () => this.opts.onJump(Number(b.dataset.stop))));
      this.acts = Array.from(this.mid.querySelectorAll(".act"));
      window.addEventListener("scroll", this.onScroll, { passive: true });
      window.addEventListener("resize", this.layout);
      window.addEventListener("wheel", this.markInput, { passive: true });
      window.addEventListener("touchstart", this.markInput, { passive: true });
      window.addEventListener("pointerdown", this.markInput, { passive: true });
      window.addEventListener("keydown", this.markInput);
      document.addEventListener("visibilitychange", this.onVis);
      this.stage.addEventListener("pointerdown", this.onSeaClick);
      this.container.addEventListener("click", this.onLighthouse);
      this.container.addEventListener("keydown", this.onLighthouseKey);
      for (const [boat, side] of [[this.boatA, 0], [this.boatB, 1]]) {
        boat.addEventListener("pointerenter", () => this.showBoatNote(side));
        boat.addEventListener("click", () => this.showBoatNote(side));
        boat.addEventListener("pointerleave", () => this.hideBoatNote());
        boat.addEventListener("keydown", (e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            this.showBoatNote(side);
          }
        });
      }
      this.layout();
      this.onScroll();
      this.lastT = performance.now();
      this.raf = requestAnimationFrame(this.tick);
    }
    get mode() {
      return this.themeMode;
    }
    get isNight() {
      return this.resolvedNight;
    }
    setThemeMode(mode) {
      this.themeMode = mode;
      this.lastSky = "";
      this.activeSkyP = -1;
      if (mode !== "auto") {
        for (const root of [document.documentElement, this.stage]) {
          root.style.removeProperty("--od-sea");
          root.style.removeProperty("--od-sea-deep");
          root.style.removeProperty("--od-star-op");
        }
        this.resolvedNight = mode === "night";
      } else {
        this.resolvedNight = this.mobile ? this.chapter >= 6 : this.cur >= 0.905;
      }
      this.paintSky(this.cur, 0);
      this.opts.onAutoTheme?.(this.resolvedNight);
    }
    setTheme(night) {
      this.setThemeMode(night ? "night" : "paper");
    }
    isStormActive(p = this.cur) {
      return this.storm && p >= 0.25 && p <= 0.78;
    }
    setShockLevel(level) {
      this.shockLevel = Math.max(0, Math.min(4, Math.round(level)));
      this.stage.dataset.shockLevel = String(this.mobile ? this.shockLevel : this.cur >= 0.25 && this.cur <= 0.78 ? this.shockLevel : 0);
    }
    pulseBlackSwan() {
      if (this.reduced || this.mobile) return;
      window.clearTimeout(this.swanTimer);
      this.stage.classList.remove("is-swan-pulse");
      void this.stage.offsetWidth;
      this.stage.classList.add("is-swan-pulse");
      this.swanTimer = window.setTimeout(() => this.stage.classList.remove("is-swan-pulse"), 850);
    }
    /** 赤字风暴：天空转沉 + 海面浪速加快 */
    setStorm(on) {
      if (this.storm === on) return;
      this.storm = on;
      this.stage.classList.toggle("is-storm", this.mobile ? on : this.isStormActive(this.cur));
      if (this.mobile) this.stormK = on ? 1 : 0;
      this.lastSky = "";
      this.activeSkyP = -1;
    }
    /** 小船探查数据：航线名、当前幕存款与完整 36 月连续序列。 */
    setBoatData(names, savings, series) {
      this.boatNames = names;
      this.boatSavings = savings;
      this.boatSeries = series;
      if (this.noteSide !== null) this.fillBoatNote(this.noteSide);
    }
    setSeaData(data) {
      this.seaData = data;
      this.renderSeaLife();
    }
    renderSeaLife() {
      this.seaLife.innerHTML = this.mobile ? "" : seaEcologyHTML(this.seaData, this.W, this.H);
    }
    fitSeaNote(trigger) {
      const note = trigger.querySelector(".buoy-note, .bottle-note");
      if (!note) return;
      trigger.style.setProperty("--note-shift", "0px");
      const rect = note.getBoundingClientRect();
      let shift = 0;
      if (rect.left < 12) shift += 12 - rect.left;
      if (rect.right > this.W - 12) shift -= rect.right - (this.W - 12);
      trigger.style.setProperty("--note-shift", `${shift.toFixed(1)}px`);
    }
    /** 第 4 幕播放期间：船身位跟随播放月份实时拉锯，仍经过同一低通通道。 */
    setRace(month, a = 0, b = 0) {
      this.race = month === null ? null : { month, a, b };
    }
    showBoatNote(side) {
      this.seaHint.classList.add("is-discovered");
      this.noteSide = side;
      this.fillBoatNote(side);
      this.boatNote.hidden = false;
      this.positionBoatNote();
    }
    fillBoatNote(side) {
      const current = this.savingsAtProgress(this.cur);
      const s = this.race ? side === 0 ? this.race.a : this.race.b : this.cur <= 0.2 ? this.boatSavings[side] : current[side];
      const cls = side === 0 ? "side-a-text" : "side-b-text";
      const money = `${s < 0 ? "\u2212" : ""}\xA5${Math.abs(Math.round(s)).toLocaleString("zh-CN")}`;
      const name = this.boatNames[side].replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c] ?? c);
      this.boatNote.innerHTML = `<strong class="${cls}">${name}</strong> \xB7 \u5F53\u524D\u5B58\u6B3E <span class="num ${s < 0 ? "risk-text" : cls}">${money}</span>`;
    }
    positionBoatNote() {
      if (this.noteSide === null || this.boatNote.hidden) return;
      const boat = this.noteSide === 0 ? this.boatA : this.boatB;
      const m = /translate3d\(([-\d.]+)px, ([-\d.]+)px/.exec(boat.style.transform);
      if (!m) return;
      const bx = Number(m[1]) + (this.noteSide === 0 ? 47 : 42);
      const by = Number(m[2]) - 4;
      this.boatNote.style.left = `${Math.min(this.W - 130, Math.max(130, bx))}px`;
      this.boatNote.style.top = `${by}px`;
    }
    hideBoatNote() {
      this.noteSide = null;
      this.boatNote.hidden = true;
    }
    progressAt(y) {
      const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      return Math.min(1, Math.max(0, y / maxScroll));
    }
    syncAutoMobileTheme() {
      if (!this.mobile || this.themeMode !== "auto") return;
      const nextNight = this.chapter >= 6;
      if (nextNight !== this.resolvedNight) {
        this.resolvedNight = nextNight;
        this.opts.onAutoTheme?.(nextNight);
      }
      document.documentElement.style.removeProperty("--od-sky-top");
      document.documentElement.style.removeProperty("--od-sky-bottom");
      this.paintSky(this.cur, 0);
    }
    setChapter(i) {
      if (i !== this.chapter) {
        this.chapter = i;
        this.scaleStops.forEach((b, k) => b.classList.toggle("is-current", k === i));
        this.opts.onChapter(i);
      }
    }
    startGlide(toY, dur) {
      if (this.reduced) {
        window.scrollTo(0, toY);
        this.target = this.progressAt(toY);
        return;
      }
      this.glide = { from: window.scrollY, to: toY, start: performance.now(), dur };
      this.glideExpectedY = window.scrollY;
    }
    paintSky(p, dt) {
      const stormOn = this.isStormActive(p);
      this.stage.classList.toggle("is-storm", stormOn);
      const activeShock = p >= 0.25 && p <= 0.78 ? this.shockLevel : 0;
      if (this.stage.dataset.shockLevel !== String(activeShock)) this.stage.dataset.shockLevel = String(activeShock);
      const stormTarget = stormOn ? 1 : 0;
      if (this.reduced) this.stormK = stormTarget;
      else this.stormK += (stormTarget - this.stormK) * (1 - Math.exp(-3 * dt));
      if (Math.abs(stormTarget - this.stormK) < 1e-3) this.stormK = stormTarget;
      if (this.themeMode === "auto") {
        const nextNight = this.mobile ? this.chapter >= 6 : this.reduced ? p >= 0.905 : this.resolvedNight ? p > 0.865 : p >= 0.905;
        if (nextNight !== this.resolvedNight) {
          this.resolvedNight = nextNight;
          this.opts.onAutoTheme?.(nextNight);
        }
        let seaTop;
        let seaDeep;
        if (p <= 0.68) {
          [seaTop, seaDeep] = SEA_DAY;
        } else if (p <= 0.833) {
          const u = (p - 0.68) / (0.833 - 0.68);
          const su = u * u * (3 - 2 * u);
          seaTop = lerpColor(SEA_DAY[0], SEA_DUSK[0], su);
          seaDeep = lerpColor(SEA_DAY[1], SEA_DUSK[1], su);
        } else {
          const u = Math.min(1, (p - 0.833) / 0.167);
          const su = u * u * (3 - 2 * u);
          seaTop = lerpColor(SEA_DUSK[0], SEA_NIGHT[0], su);
          seaDeep = lerpColor(SEA_DUSK[1], SEA_NIGHT[1], su);
        }
        const starOp = p < 0.68 ? 0 : p < 0.833 ? (p - 0.68) / 0.153 * 0.2 : 0.2 + Math.min(1, (p - 0.833) / 0.147) * 0.65;
        this.stage.style.setProperty("--od-sea", rgb(seaTop));
        this.stage.style.setProperty("--od-sea-deep", rgb(seaDeep));
        this.stage.style.setProperty("--od-star-op", starOp.toFixed(3));
      }
      if (Math.abs(p - this.activeSkyP) < 5e-4 && this.stormK === stormTarget) return;
      this.activeSkyP = p;
      const f = Math.min(SKY_JOURNEY.length - 1 - 1e-3, Math.max(0, p * (ACT_COUNT - 1)));
      const i = Math.floor(f);
      const t = f - i;
      let top;
      let bottom;
      if (this.themeMode === "auto") {
        if (i < 5) {
          top = lerpColor(SKY_JOURNEY[i][0], SKY_JOURNEY[i + 1][0], t);
          bottom = lerpColor(SKY_JOURNEY[i][1], SKY_JOURNEY[i + 1][1], t);
        } else {
          const s = t * t * (3 - 2 * t);
          if (s < 0.55) {
            const u = s / 0.55;
            top = lerpColor(SKY_JOURNEY[5][0], SKY_TWILIGHT_MID[0], u);
            bottom = lerpColor(SKY_JOURNEY[5][1], SKY_TWILIGHT_MID[1], u);
          } else {
            const u = (s - 0.55) / 0.45;
            top = lerpColor(SKY_TWILIGHT_MID[0], SKY_JOURNEY[6][0], u);
            bottom = lerpColor(SKY_TWILIGHT_MID[1], SKY_JOURNEY[6][1], u);
          }
        }
      } else {
        const kf = this.resolvedNight ? SKY_NIGHT : SKY_DAY;
        top = lerpColor(kf[i][0], kf[i + 1][0], t);
        bottom = lerpColor(kf[i][1], kf[i + 1][1], t);
      }
      if (this.stormK > 5e-3) {
        const sk = this.resolvedNight ? STORM_NIGHT : STORM_DAY;
        top = lerpColor(top, sk[0], this.stormK * 0.55);
        bottom = lerpColor(bottom, sk[1], this.stormK * 0.55);
      }
      const key = `${rgb(top)}|${rgb(bottom)}`;
      if (key === this.lastSky && this.stormK < 4e-3) return;
      this.lastSky = key;
      this.stage.style.setProperty("--od-sky-top", rgb(top));
      this.stage.style.setProperty("--od-sky-bottom", rgb(bottom));
      if (this.mobile) {
        document.documentElement.style.removeProperty("--od-sky-top");
        document.documentElement.style.removeProperty("--od-sky-bottom");
      } else {
        document.documentElement.style.setProperty("--od-sky-top", rgb(top));
        document.documentElement.style.setProperty("--od-sky-bottom", rgb(bottom));
      }
    }
    revealActs(p) {
      const openingFade = this.reduced ? 1 : Math.min(1, Math.max(0, 1 - p / 0.11));
      this.acts[0]?.style.setProperty("--opening-fade", openingFade.toFixed(4));
      this.acts[0]?.style.setProperty("--opening-shift", `${(-32 * (1 - openingFade)).toFixed(2)}px`);
      this.acts[0]?.style.setProperty("--opening-scale", (1 + 0.03 * (1 - openingFade)).toFixed(4));
      const prologue = this.acts[0];
      const prologueActive = Math.round(p * (ACT_COUNT - 1)) === 0;
      if (prologue) {
        prologue.inert = !prologueActive;
        prologue.setAttribute("aria-hidden", String(!prologueActive));
      }
      for (let i = 1; i < this.acts.length; i++) {
        const act = this.acts[i];
        const center = i / (ACT_COUNT - 1);
        const d = Math.abs(p - center);
        const raw = this.reduced ? 1 : i === 6 ? Math.min(1, Math.max(0, (p - 0.84) / 0.04)) : Math.min(1, Math.max(0, 1 - (d - 0.04) / 0.14));
        const reveal = i === 6 ? raw : 1 - Math.pow(1 - raw, 3);
        act.style.opacity = (i === 6 ? reveal : 0.15 + 0.85 * reveal).toFixed(4);
        act.style.transform = i === 6 ? "none" : `translate3d(0, ${((1 - reveal) * 18).toFixed(2)}px, 0)`;
        if (i === 6) {
          if (this.reduced || p >= 0.915) act.classList.add("is-entered");
          else if (p < 0.8) act.classList.remove("is-entered");
        }
        const active = Math.round(p * (ACT_COUNT - 1)) === i;
        act.inert = !active;
        act.setAttribute("aria-hidden", String(!active));
      }
      const waypoint = Math.round(p * (ACT_COUNT - 1));
      this.stage.classList.toggle("is-charting", waypoint === 4);
      this.stage.classList.toggle("is-destination", p >= 0.82);
      this.stage.classList.toggle("is-mooring", p >= 0.92);
    }
    placeSky(p) {
      const travel = (ACT_COUNT - 1) * this.W;
      const screenX = this.W * (0.16 + p * 0.68);
      const skyX = screenX + p * travel * BG_PARALLAX;
      let arcY;
      if (p <= 0.86) {
        const u = p / 0.86;
        arcY = 0.56 - 0.3 * Math.sin(u * Math.PI);
      } else {
        const m = Math.min(1, (p - 0.86) / 0.14);
        arcY = 0.54 - 0.24 * m;
      }
      const skyY = this.H * arcY;
      this.bg.style.setProperty("--celestial-x", `${skyX.toFixed(1)}px`);
      this.bg.style.setProperty("--celestial-y", `${skyY.toFixed(1)}px`);
      if (this.reflection) {
        this.reflection.style.transform = `translateX(${(screenX + p * travel).toFixed(1)}px)`;
      }
      this.stage.classList.toggle("is-windy", p >= 0.48 && p <= 0.72);
    }
    placeSea(p) {
      const opening = Math.min(1, Math.max(0, p / 0.2));
      const baseRatio = !this.mobile && this.H <= 780 ? 0.83 : SEA_RATIO;
      this.seaRatio = PROLOGUE_SEA_RATIO + (baseRatio - PROLOGUE_SEA_RATIO) * opening;
      const seaHeight = 1 - this.seaRatio;
      const scaleY = seaHeight / (1 - SEA_RATIO);
      const shiftY = (this.seaRatio - SEA_RATIO) * this.H;
      this.stage.style.setProperty("--sea-top", `${(this.seaRatio * this.H).toFixed(2)}px`);
      this.stage.style.setProperty("--sea-height", `${(seaHeight * this.H).toFixed(2)}px`);
      this.stage.style.setProperty("--sea-shift", `${shiftY.toFixed(2)}px`);
      this.stage.style.setProperty("--sea-scale", scaleY.toFixed(5));
    }
    savingsAtProgress(p) {
      if (p <= 0.2) return [this.boatSavings[0], this.boatSavings[1]];
      const u = (p - 0.2) / 0.8;
      const m = u * 35;
      const i0 = Math.floor(m);
      const i1 = Math.min(35, i0 + 1);
      const frac = m - i0;
      const a0 = this.boatSeries[0][i0] ?? 0;
      const a1 = this.boatSeries[0][i1] ?? a0;
      const b0 = this.boatSeries[1][i0] ?? 0;
      const b1 = this.boatSeries[1][i1] ?? b0;
      return [a0 + (a1 - a0) * frac, b0 + (b1 - b0) * frac];
    }
    placeBoats(p, t, dt) {
      const launch = Math.min(1, Math.max(0, p / 0.16));
      const launchEase = 1 - Math.pow(1 - launch, 3);
      const moor = Math.min(1, Math.max(0, (p - 0.9) / 0.1));
      const seaY = this.H * this.seaRatio;
      const compact = !this.mobile && this.H <= 800;
      const boatScale = compact ? 0.82 : 1;
      const x = this.W * (0.17 + p * 0.58 + launchEase * 0.02 - moor * 0.045);
      const diverge = Math.min(1, Math.max(0, (p - 0.2) / 0.8)) * (1 - moor);
      const bob = this.reduced ? 0 : 1 - moor;
      const phase = t / 1e3;
      const bobA = Math.sin(phase / 3.6 * Math.PI * 2) * 1.6 * bob;
      const bobB = Math.sin((phase - 1.4) / 4.3 * Math.PI * 2) * 1.6 * bob;
      const rollA = Math.sin(phase / 3.6 * Math.PI * 2) * 1.4 * bob;
      const rollB = Math.sin((phase - 1.4) / 4.3 * Math.PI * 2) * 1.4 * bob;
      const yA = compact ? seaY - 12 * (1 - moor) - 2 + bobA : seaY - 34 * (1 - moor) - 8 + bobA;
      const yB = compact ? seaY + 12 * (1 - moor) + 4 + bobB : seaY + 2 * (1 - moor) + 4 + bobB;
      let [savA, savB] = this.savingsAtProgress(p);
      if (this.race) {
        savA = this.race.a;
        savB = this.race.b;
      }
      const targetLeadPx = p <= 0.2 && !this.race ? 0 : Math.tanh((savA - savB) / 25e4) * 68 * (1 - moor);
      this.targetLeadPx = targetLeadPx;
      this.curLeadPx += (targetLeadPx - this.curLeadPx) * (1 - Math.exp(-6 * dt));
      const leadX = this.curLeadPx;
      const n = leadX / 68;
      const velocity = this.target - this.cur;
      const heelTarget = Math.max(-4.5, Math.min(4.5, velocity * 180));
      this.heel += (heelTarget - this.heel) * (1 - Math.exp(-9 * dt));
      const speed = Math.min(1, Math.abs(velocity) * 18) * (1 - moor);
      const dir = velocity >= 0 ? 1 : -1;
      const launchWake = p > 2e-3 && p < 0.16 ? Math.sin(p / 0.16 * Math.PI) * 0.34 : 0;
      const rows = [
        [this.boatA, this.wakeA, yA, x + leadX, 1, n > 0 ? Math.abs(n) * 0.2 : 0, rollA, 0],
        [this.boatB, this.wakeB, yB, x - 26 - leadX, 0.8, n < 0 ? Math.abs(n) * 0.2 : 0, rollB, 1]
      ];
      for (const [boat, wake, y, bx, heelScale, leadWake, roll, wakeIndex] of rows) {
        boat.style.transform = `translate3d(${bx.toFixed(1)}px, ${y.toFixed(1)}px, 0) rotate(${(this.heel * heelScale + roll).toFixed(2)}deg) scale(${boatScale})`;
        const wakeTarget = this.reduced ? 0 : Math.min(0.56, 0.16 * (1 - moor) + Math.abs(velocity) * 26 + leadWake + launchWake);
        this.wakeLevel[wakeIndex] = (this.wakeLevel[wakeIndex] ?? 0) + (wakeTarget - (this.wakeLevel[wakeIndex] ?? 0)) * (1 - Math.exp(-8 * dt));
        wake.style.opacity = (this.wakeLevel[wakeIndex] ?? 0).toFixed(3);
        wake.style.left = dir > 0 ? "-98px" : "90px";
        wake.style.transform = `scaleX(${dir * (0.4 + speed * 0.8)})`;
      }
    }
    goTo(index) {
      if (this.opts.isDrawerOpen?.()) return;
      const i = Math.min(ACT_COUNT - 1, Math.max(0, index));
      if (this.mobile) {
        this.acts[i]?.scrollIntoView({ behavior: this.reduced ? "auto" : "smooth", block: "start" });
        return;
      }
      const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      this.startGlide(i / (ACT_COUNT - 1) * maxScroll, JUMP_GLIDE_MS);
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
    get progress() {
      return this.cur;
    }
    get isSettled() {
      if (this.mobile) {
        return this.glide === null && Math.abs(this.target - this.cur) < 4e-4 && Math.abs(this.heel) < 0.01 && Math.abs(this.targetLeadPx - this.curLeadPx) < 0.01 && Math.abs((this.storm ? 1 : 0) - this.stormK) < 1e-3;
      }
      return this.glide === null && Math.abs(this.target - this.cur) < 4e-4 && Math.abs(this.heel) < 0.01 && Math.abs(this.targetLeadPx - this.curLeadPx) < 0.01 && Math.abs((this.isStormActive(this.cur) ? 1 : 0) - this.stormK) < 1e-3;
    }
    destroy() {
      window.clearTimeout(this.swanTimer);
      this.stage.classList.remove("is-swan-pulse");
      cancelAnimationFrame(this.raf);
      window.removeEventListener("scroll", this.onScroll);
      window.removeEventListener("resize", this.layout);
      window.removeEventListener("wheel", this.markInput);
      window.removeEventListener("touchstart", this.markInput);
      window.removeEventListener("pointerdown", this.markInput);
      window.removeEventListener("keydown", this.markInput);
      document.removeEventListener("visibilitychange", this.onVis);
      this.stage.removeEventListener("pointerdown", this.onSeaClick);
      this.seaLife.removeEventListener("click", this.onSeaLifeClick);
      this.container.removeEventListener("click", this.onLighthouse);
      this.container.removeEventListener("keydown", this.onLighthouseKey);
    }
  };

  // src/site/nav.ts
  var CHAPTERS = ["00 \u5E8F\u5E55", "01 \u8BBE\u5B9A", "02 \u7B2C\u4E00\u5E74", "03 \u5B63\u98CE", "04 \u66F2\u7EBF", "05 \u7ED3\u8BBA", "06 \u7EC8\u7AE0"];
  var ICON_DRAWER = '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" aria-hidden="true"><path d="M2 4h12M2 8h12M2 12h12"/><circle cx="5" cy="4" r="1.5" fill="var(--od-paper)"/><circle cx="11" cy="8" r="1.5" fill="var(--od-paper)"/><circle cx="7" cy="12" r="1.5" fill="var(--od-paper)"/></svg>';
  var ICON_RESET = '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3.2 6.2A5.2 5.2 0 1 1 3 9.4"/><path d="M3.2 2.8v3.6h3.6"/></svg>';
  var Nav = class {
    constructor(opts) {
      this.themeMode = "auto";
      this.progress = 0;
      this.resetTimer = 0;
      this.opts = opts;
      const nav = document.createElement("nav");
      nav.className = "topnav";
      nav.setAttribute("aria-label", "\u4E3B\u5BFC\u822A");
      nav.innerHTML = `
      <button class="nav-brand" data-brand type="button" aria-label="One Decision\uFF0C\u56DE\u5230\u542F\u822A\u5E8F\u5E55">
        ${logoSVG()}<span class="brand-name">One Decision</span>
      </button>
      <div class="nav-steps" role="tablist" aria-label="\u4E03\u5E55\u5BFC\u822A">
        <span class="nav-active-pill" aria-hidden="true"></span>
        ${CHAPTERS.map((c, i) => {
        const [index, name] = c.split(" ");
        return `<button class="nav-step" data-jump="${i}" type="button" role="tab" aria-selected="false" title="${c}" aria-label="${c}"><span class="nav-step-index">${index}</span><span class="nav-step-name">${name}</span></button>`;
      }).join("")}
      </div>
      <div class="nav-actions">
        <button class="nav-theme" data-theme type="button" aria-pressed="false" aria-label="\u5207\u6362\u7EB8\u672C\u4E0E\u591C\u822A\u4E3B\u9898">${compassSVG()}<span data-theme-label>\u7EB8\u672C</span></button>
        <button class="nav-drawer" data-drawer type="button" aria-label="\u6253\u5F00\u53C2\u6570\u4E0E\u4E8B\u4EF6">${ICON_DRAWER}<span class="nav-tool-label">\u53C2\u6570\u4E0E\u4E8B\u4EF6</span><span class="nav-tool-short">\u53C2\u6570</span></button>
        <div class="nav-reset-slot"><button class="nav-reset" data-reset type="button" title="\u91CD\u7F6E\u4E3A\u5F53\u524D\u5267\u672C\u521D\u59CB\u503C" aria-label="\u91CD\u7F6E\u4E3A\u5F53\u524D\u5267\u672C\u521D\u59CB\u503C" hidden>${ICON_RESET}<span class="nav-tool-label" data-reset-label>\u91CD\u7F6E</span></button></div>
      </div>`;
      document.body.appendChild(nav);
      this.root = nav;
      this.themeBtn = nav.querySelector("[data-theme]");
      this.compassNeedle = nav.querySelector(".compass-needle");
      this.resetBtn = nav.querySelector("[data-reset]");
      this.resetSlot = nav.querySelector(".nav-reset-slot");
      this.pill = nav.querySelector(".nav-active-pill");
      const steps = nav.querySelector(".nav-steps");
      const realign = new ResizeObserver(() => {
        this.pill.style.transition = "none";
        this.movePill();
        requestAnimationFrame(() => {
          this.pill.style.transition = "";
        });
      });
      realign.observe(this.root);
      realign.observe(steps);
      document.fonts.ready.then(() => realign.observe(steps));
      nav.querySelector("[data-brand]")?.addEventListener("click", () => this.opts.onJump(0));
      this.themeBtn.addEventListener("click", () => this.opts.onToggleTheme());
      nav.querySelector("[data-drawer]")?.addEventListener("click", () => this.opts.onOpenDrawer());
      this.resetBtn.addEventListener("click", () => {
        if (!this.resetBtn.classList.contains("is-confirming")) {
          this.confirmReset();
          return;
        }
        this.cancelReset();
        this.opts.onReset();
      });
      this.resetBtn.addEventListener("pointerleave", () => this.cancelReset());
      document.addEventListener("pointerdown", (e) => {
        if (!this.resetBtn.contains(e.target)) this.cancelReset();
      }, true);
      document.addEventListener("keydown", (e) => {
        if (e.key === "Escape") this.cancelReset();
      });
      nav.querySelectorAll("[data-jump]").forEach((b) => {
        b.addEventListener("click", () => this.opts.onJump(Number(b.dataset.jump)));
      });
    }
    setProgress(p) {
      this.progress = Math.min(1, Math.max(0, p));
      if (this.themeMode === "auto") {
        this.themeBtn.style.setProperty("--compass-deg", `${(this.progress * 180).toFixed(2)}deg`);
      }
    }
    setDirty(dirty) {
      this.resetSlot.hidden = !dirty;
      this.resetBtn.hidden = !dirty;
      if (!dirty) this.cancelReset();
    }
    confirmReset() {
      this.resetBtn.classList.add("is-confirming");
      this.resetBtn.title = "\u518D\u6B21\u70B9\u51FB\u786E\u8BA4\u91CD\u7F6E\uFF1B3 \u79D2\u540E\u6216\u70B9\u51FB\u522B\u5904\u53D6\u6D88";
      this.resetBtn.setAttribute("aria-label", "\u786E\u8BA4\u91CD\u7F6E\u5F53\u524D\u5267\u672C\uFF1F\u518D\u6B21\u70B9\u51FB\u6267\u884C");
      this.resetBtn.querySelector("[data-reset-label]").textContent = "\u786E\u8BA4\u91CD\u7F6E\uFF1F";
      window.clearTimeout(this.resetTimer);
      this.resetTimer = window.setTimeout(() => this.cancelReset(), 3e3);
    }
    cancelReset() {
      window.clearTimeout(this.resetTimer);
      this.resetTimer = 0;
      this.resetBtn.classList.remove("is-confirming");
      this.resetBtn.title = "\u91CD\u7F6E\u4E3A\u5F53\u524D\u5267\u672C\u521D\u59CB\u503C";
      this.resetBtn.setAttribute("aria-label", "\u91CD\u7F6E\u4E3A\u5F53\u524D\u5267\u672C\u521D\u59CB\u503C");
      this.resetBtn.querySelector("[data-reset-label]").textContent = "\u91CD\u7F6E";
    }
    setChapter(i) {
      this.root.querySelectorAll("[data-jump]").forEach((b) => {
        const current = Number(b.dataset.jump) === i;
        b.classList.toggle("is-current", current);
        b.setAttribute("aria-selected", String(current));
        b.tabIndex = current ? 0 : -1;
      });
      this.movePill();
      if (window.matchMedia("(max-width: 900px)").matches) {
        const active = this.root.querySelector("[data-jump].is-current");
        active?.scrollIntoView({ behavior: this.root.ownerDocument.defaultView?.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", inline: "center", block: "nearest" });
      }
    }
    movePill() {
      const current = this.root.querySelector("[data-jump].is-current");
      if (!current) return;
      this.pill.style.width = `${current.offsetWidth}px`;
      this.pill.style.transform = `translate3d(${current.offsetLeft}px, 0, 0)`;
      this.pill.style.opacity = "1";
    }
    setTheme(night, mode = night ? "night" : "paper") {
      this.themeMode = mode;
      this.themeBtn.setAttribute("aria-pressed", String(night));
      this.themeBtn.dataset.mode = mode;
      this.themeBtn.style.setProperty("--compass-deg", mode === "auto" ? `${(this.progress * 180).toFixed(2)}deg` : mode === "night" ? "180deg" : "0deg");
      this.themeBtn.querySelector("[data-theme-label]").textContent = night ? "\u591C\u822A" : "\u7EB8\u672C";
      this.themeBtn.title = mode === "auto" ? night ? "\u5DF2\u968F\u822A\u7A0B\u9A76\u5165\u591C\u822A\u5F7C\u5CB8 \xB7 \u70B9\u51FB\u5207\u6362\u4E3A\u7EB8\u672C\u767D\u663C" : "\u968F\u822A\u7A0B\u81EA\u52A8\u7531\u663C\u5165\u591C\uFF08\u7EC8\u7AE0\u6B65\u5165\u591C\u822A\uFF09\xB7 \u70B9\u51FB\u7ACB\u5373\u5207\u6362\u4E3A\u5168\u7AD9\u591C\u822A" : mode === "night" ? "\u5DF2\u624B\u52A8\u9501\u5B9A\u591C\u822A\u6DF1\u8272 \xB7 \u70B9\u51FB\u5207\u6362\u4E3A\u7EB8\u672C\u767D\u663C" : "\u5DF2\u624B\u52A8\u9501\u5B9A\u7EB8\u672C\u767D\u663C \xB7 \u70B9\u51FB\u5207\u6362\u4E3A\u591C\u822A\u6DF1\u8272";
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
    { key: "incomeGrowthRate", label: "\u5E74\u85AA\u6DA8\u5E45\uFF08%\uFF09", kind: "percent" },
    { key: "annualBonusMonths", label: "\u5E74\u7EC8\u5956\uFF08\u6708\u85AA\u500D\u6570\uFF09", kind: "number" },
    { key: "savingsYieldRate", label: "\u7406\u8D22\u5E74\u5316\uFF08%\uFF09", kind: "percent" },
    { key: "debtInterestRate", label: "\u900F\u652F\u501F\u6B3E\u5229\u7387\uFF08%\uFF09", kind: "percent" },
    { key: "expenseInflationRate", label: "\u652F\u51FA\u5E74\u901A\u80C0\uFF08%\uFF09", kind: "percent" }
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
        const rawValue = route[f.key] ?? 0;
        const v = f.kind === "percent" ? Math.round(Number(rawValue) * 1e3) / 10 : rawValue;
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
          const rawValue = route[key] ?? 0;
          const v = input.dataset.kind === "percent" ? Math.round(Number(rawValue) * 1e3) / 10 : rawValue;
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
          <td class="num">${formatIntCNY(m.effectiveIncome)}${m.bonusIncome > 0 ? `<span class="meta"> +\u5956${formatIntCNY(m.bonusIncome)}</span>` : ""}</td>
          <td class="num">${formatIntCNY(m.livingExpense)}</td>
          <td class="num">${m.extraExpense ? formatIntCNY(m.extraExpense) : "\u2014"}</td>
          <td class="num strong">${formatIntCNY(m.closingSavings)}</td>
          <td>${CAREER_STATUS_LABELS[m.careerStatus]}${Math.abs(m.interestDelta) >= 1 ? `<span class="meta"> ${m.interestDelta > 0 ? "\u606F+" : "\u501F\u2212"}${formatIntCNY(Math.abs(m.interestDelta))}</span>` : ""}${evTitles ? `<span class="row-event" title="${esc2(evTitles)}">\u25C8</span>` : ""}</td>
        </tr>`;
        }).join("");
        return `<div class="monthly-block">
        <h3 class="monthly-title side-${side === 0 ? "a" : "b"}">\u822A\u7EBF ${side === 0 ? "A" : "B"} \xB7 ${esc2(name)} <span class="meta">\u4E09\u5E74\u672B ${formatIntCNY(res.totals.finalSavings)}</span></h3>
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
    open(side, tab) {
      if (side !== void 0 && side !== this.eventSide) {
        this.eventSide = side;
        this.renderEvents();
      }
      if (tab !== void 0) this.selectTab(tab);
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

  // src/site/postcard.ts
  var fmt = formatIntCNY;
  var W = 1440;
  var H = 960;
  function token(name) {
    return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  }
  function rng2(seed) {
    let s = seed >>> 0;
    return () => {
      s = s * 1664525 + 1013904223 >>> 0;
      return s / 4294967296;
    };
  }
  function wrapText(ctx, text, x, y, maxW, lineH) {
    const tokens = text.match(/[¥￥+-]?[\d,]+(?:\.\d+)?%?|[A-Za-z0-9._-]+|[。，：；）】」、]|./g) || [];
    let line = "";
    let cy = y;
    for (const token2 of tokens) {
      const test = line + token2;
      if (ctx.measureText(test).width > maxW && line.length > 0) {
        ctx.fillText(line, x, cy);
        line = token2;
        cy += lineH;
      } else line = test;
    }
    if (line) ctx.fillText(line, x, cy);
    return cy + lineH;
  }
  async function exportPostcard(snap) {
    if (!snap.comparison || !snap.results[0] || !snap.results[1]) return false;
    const { verdict, catchUp } = fullDiagnosis(snap.comparison, snap.effective);
    const a = snap.results[0];
    const b = snap.results[1];
    const paper = token("--od-paper");
    const ink = token("--od-ink");
    const label = token("--od-label");
    const now = token("--od-now");
    const bcol = token("--od-b");
    const risk = token("--od-risk");
    const tick = token("--od-tick");
    const line = token("--od-line");
    const serif = token("--od-serif");
    const sans = token("--od-sans");
    const mono = token("--od-mono");
    const canvas = document.createElement("canvas");
    canvas.width = W * 2;
    canvas.height = H * 2;
    const ctx = canvas.getContext("2d");
    if (!ctx) return false;
    ctx.scale(2, 2);
    ctx.fillStyle = paper;
    ctx.fillRect(0, 0, W, H);
    const r = rng2(97);
    ctx.fillStyle = ink;
    for (let i = 0; i < 2600; i++) {
      ctx.globalAlpha = 0.02 + r() * 0.03;
      ctx.fillRect(r() * W, r() * H, 1, 1);
    }
    ctx.globalAlpha = 1;
    ctx.strokeStyle = tick;
    ctx.lineWidth = 0.8;
    ctx.strokeRect(22.5, 22.5, W - 45, H - 45);
    ctx.strokeStyle = line;
    ctx.lineWidth = 0.6;
    ctx.strokeRect(28.5, 28.5, W - 57, H - 57);
    ctx.fillStyle = ink;
    ctx.font = `700 34px ${serif}`;
    ctx.fillText("One Decision \xB7 \u53E6\u4E00\u6761\u822A\u7EBF", 64, 84);
    ctx.fillStyle = label;
    ctx.font = `16px ${mono}`;
    ctx.textAlign = "right";
    const windSummary = activeShockSummary(snap.shocks, snap.swan);
    ctx.fillText(windSummary ? `\u542B\u98CE\u5411\u6D4B\u8BD5\uFF1A${windSummary}` : "\u4E09\u5E74\u822A\u7EBF\u5BF9\u6BD4\u624B\u8BB0 \xB7 \u7B2C 36 \u6708\u590D\u76D8", W - 64, 82);
    ctx.textAlign = "left";
    ctx.strokeStyle = tick;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(64, 104);
    ctx.lineTo(W - 64, 104);
    ctx.stroke();
    ctx.strokeStyle = line;
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.moveTo(64, 109);
    ctx.lineTo(W - 64, 109);
    ctx.stroke();
    ctx.fillStyle = ink;
    ctx.font = `700 26px ${serif}`;
    let y = wrapText(ctx, verdict.headline, 64, 152, W - 128, 38);
    y = Math.max(y + 18, 250);
    const colW = 600;
    const drawSide = (x, name, res, color, tag) => {
      ctx.fillStyle = color;
      ctx.font = `700 16px ${sans}`;
      ctx.fillText(tag, x, y);
      ctx.fillStyle = ink;
      ctx.font = `700 22px ${serif}`;
      ctx.fillText(name, x, y + 30);
      ctx.fillStyle = res.totals.finalSavings < 0 ? risk : color;
      ctx.font = `700 44px ${mono}`;
      ctx.fillText(fmt(res.totals.finalSavings), x, y + 82);
      ctx.fillStyle = label;
      ctx.font = `15px ${sans}`;
      const buf = res.safetyBufferMonths === null ? "\u2014" : `${round1(res.safetyBufferMonths)} \u4E2A\u6708`;
      const negs = res.months.filter((m) => m.closingSavings < 0).length;
      ctx.fillText(`\u4E09\u5E74\u672B\u5B58\u6B3E \xB7 \u6700\u4F4E\u73B0\u91D1 ${fmt(res.totals.minBalance.amount)}\uFF08\u7B2C ${res.totals.minBalance.atMonth} \u6708\uFF09`, x, y + 110);
      ctx.fillText(`\u5B89\u5168\u7F13\u51B2 ${buf} \xB7 \u73B0\u91D1\u7F3A\u53E3 ${negs} \u4E2A\u6708`, x, y + 134);
    };
    drawSide(64, snap.base[0].routeName, a, now, "\u822A\u7EBF A");
    drawSide(760, snap.base[1].routeName, b, bcol, "\u822A\u7EBF B");
    ctx.strokeStyle = line;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(720, y - 16);
    ctx.lineTo(720, y + 140);
    ctx.stroke();
    const chartX = 64;
    const chartY = y + 180;
    const chartW = 820;
    const chartH = 240;
    ctx.fillStyle = label;
    ctx.font = `700 16px ${sans}`;
    ctx.fillText("36 \u4E2A\u6708\u5B58\u6B3E\u66F2\u7EBF", chartX, chartY - 12);
    const all = [...a.months.map((m) => m.closingSavings), ...b.months.map((m) => m.closingSavings), 0];
    const lo = Math.min(...all);
    const hi = Math.max(...all);
    const span = Math.max(1, hi - lo);
    const px = (m) => chartX + (m - 1) / 35 * chartW;
    const py = (v) => chartY + (1 - (v - lo) / span) * chartH;
    ctx.strokeStyle = line;
    ctx.lineWidth = 0.8;
    ctx.strokeRect(chartX, chartY, chartW, chartH);
    if (lo < 0) {
      const hatch = document.createElement("canvas");
      hatch.width = 8;
      hatch.height = 8;
      const hctx = hatch.getContext("2d");
      if (hctx) {
        hctx.strokeStyle = risk;
        hctx.globalAlpha = 0.16;
        hctx.lineWidth = 1;
        hctx.beginPath();
        hctx.moveTo(-2, 10);
        hctx.lineTo(10, -2);
        hctx.stroke();
        const pat = ctx.createPattern(hatch, "repeat");
        if (pat) {
          ctx.fillStyle = pat;
          ctx.fillRect(chartX, py(0), chartW, chartY + chartH - py(0));
        }
      }
    }
    ctx.strokeStyle = risk;
    ctx.setLineDash([5, 4]);
    ctx.beginPath();
    ctx.moveTo(chartX, py(0));
    ctx.lineTo(chartX + chartW, py(0));
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = risk;
    ctx.font = `12px ${mono}`;
    ctx.fillText("\xA50", chartX + 6, py(0) - 5);
    const drawCurve = (res, color) => {
      ctx.strokeStyle = color;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      res.months.forEach((m, i) => {
        const x = px(m.month);
        const yy = py(m.closingSavings);
        if (i === 0) ctx.moveTo(x, yy);
        else ctx.lineTo(x, yy);
      });
      ctx.stroke();
    };
    drawCurve(b, bcol);
    drawCurve(a, now);
    const endA = py(a.totals.finalSavings);
    const endB = py(b.totals.finalSavings);
    ctx.font = `700 14px ${mono}`;
    ctx.textAlign = "right";
    ctx.fillStyle = now;
    ctx.fillText(fmt(a.totals.finalSavings), chartX + chartW - 6, endA - 8);
    ctx.fillStyle = bcol;
    ctx.fillText(fmt(b.totals.finalSavings), chartX + chartW - 6, Math.abs(endA - endB) < 18 ? endB + 18 : endB - 8);
    ctx.textAlign = "left";
    ctx.fillStyle = label;
    ctx.font = `13px ${mono}`;
    ctx.fillText("1\u6708", chartX, chartY + chartH + 20);
    ctx.textAlign = "center";
    for (const m of [12, 24]) ctx.fillText(`${m}\u6708`, px(m), chartY + chartH + 20);
    ctx.textAlign = "right";
    ctx.fillText("36\u6708", chartX + chartW, chartY + chartH + 20);
    ctx.textAlign = "left";
    const diff = snap.comparison.differences;
    const opportunity = [];
    if (Math.abs(diff.finalSavings) >= 1) opportunity.push(`\u9009 ${diff.finalSavings >= 0 ? "A" : "B"} \u591A\u5B58 ${fmt(Math.abs(diff.finalSavings))}`);
    if (Math.abs(diff.totalExpense) >= 1) opportunity.push(`\u9009 ${diff.totalExpense <= 0 ? "A" : "B"} \u5C11\u82B1 ${fmt(Math.abs(diff.totalExpense))}`);
    if (opportunity.length) {
      ctx.fillStyle = label;
      ctx.font = `13px ${mono}`;
      ctx.fillText(opportunity.join(" \xB7 "), chartX, chartY + chartH + 48);
    }
    const tipX = 940;
    ctx.fillStyle = ink;
    ctx.font = `700 18px ${serif}`;
    ctx.fillText("\u53CD\u8F6C\u4E34\u754C\u70B9", tipX, chartY - 12);
    let ty = chartY + 14;
    const lever = (name, msg, color) => {
      ctx.fillStyle = color;
      ctx.font = `700 13px ${sans}`;
      ctx.fillText(name, tipX, ty);
      ty += 20;
      ctx.fillStyle = label;
      ctx.font = `15px ${sans}`;
      ty = wrapText(ctx, msg, tipX, ty, 436, 23) + 10;
    };
    if (catchUp) {
      lever("\u6708\u85AA\u6760\u6746", catchUp.income.message, now);
      if (catchUp.reverse) lever("\u53CD\u5411\u5B88\u64C2 \xB7 \u9886\u5148\u65B9\u964D\u85AA\u8B66\u6212\u7EBF", catchUp.reverse.message, risk);
      else lever("\u652F\u51FA\u6760\u6746", catchUp.expense.message, bcol);
    }
    ctx.save();
    ctx.translate(1240, H - 170);
    ctx.rotate(-8 * Math.PI / 180);
    ctx.strokeStyle = now;
    ctx.lineWidth = 2.4;
    ctx.strokeRect(-96, -44, 192, 88);
    ctx.lineWidth = 1;
    ctx.strokeRect(-90, -38, 180, 76);
    ctx.fillStyle = now;
    ctx.textAlign = "center";
    ctx.font = `700 28px ${serif}`;
    ctx.fillText(verdict.stamp, 0, -2);
    ctx.font = `700 14px ${sans}`;
    ctx.fillText(verdict.winnerName, 0, 24);
    ctx.textAlign = "left";
    ctx.restore();
    const horizonY = H - 78;
    for (const [dy, alpha, lw] of [[0, 0.75, 1.2], [7, 0.4, 0.9]]) {
      ctx.strokeStyle = ink;
      ctx.globalAlpha = alpha;
      ctx.lineWidth = lw;
      ctx.beginPath();
      ctx.moveTo(0, horizonY + dy);
      for (let x = 0; x <= W; x += 60) ctx.quadraticCurveTo(x + 30, horizonY + dy - 4, x + 60, horizonY + dy);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    ctx.fillStyle = label;
    ctx.font = `13px ${sans}`;
    ctx.fillText("One Decision \xB7 \u53E6\u4E00\u6761\u822A\u7EBF", 64, H - 30);
    ctx.textAlign = "right";
    ctx.fillText("\u4E09\u5341\u516D\u4E2A\u6708\u5E73\u884C\u63A8\u6F14\u624B\u8BB0", W - 64, H - 30);
    ctx.textAlign = "left";
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
    if (!blob) return false;
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "one-decision-postcard.png";
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 2e3);
    return true;
  }

  // src/site/acts.ts
  function pennantSVG() {
    return `<svg class="flag-pennant" width="28" height="24" viewBox="0 0 28 24" fill="none" aria-hidden="true">
    <path d="M4 2v20" stroke="var(--od-ink)" stroke-width="1.2" stroke-linecap="round"/>
    <circle cx="4" cy="2" r="1.4" fill="var(--od-ink)"/>
    <path class="flag-cloth" d="M5 4L25 7.5L19.5 11L25 14.5L5 17.5Z" fill="var(--flag-fill, var(--od-wash-strong))" stroke="var(--flag-stroke, var(--od-ink))" stroke-width="1.15" stroke-linejoin="round"/>
  </svg>`;
  }
  function esc3(s) {
    return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }
  function splitHeroChars(text) {
    return [...text].map((ch, i) => `<span class="hero-char" style="--ci:${i}">${esc3(ch)}</span>`).join("");
  }
  function shortWan(n) {
    if (n >= 1e4) {
      const w = n / 1e4;
      return `\xA5${Number.isInteger(w) ? w : Number(w.toFixed(2))}\u4E07`;
    }
    return formatIntCNY(n);
  }
  function cleanSummary(s) {
    return s.replace(/（[^）]*(?:截断|调试|开发备注)[^）]*）/g, "").replace(/\.00(?=\D|$)/g, "").trim();
  }
  function paintSlider(range) {
    const min = Number(range.min);
    const max = Number(range.max);
    const pct = max > min ? (Number(range.value) - min) / (max - min) * 100 : 0;
    range.style.setProperty("--sl-pct", `${Math.min(100, Math.max(0, pct)).toFixed(2)}%`);
  }
  var numberTweens = /* @__PURE__ */ new WeakMap();
  var activeNumberTweens = /* @__PURE__ */ new Set();
  function setNumberNow(el, value, format = formatIntCNY) {
    numberTweens.set(el, (numberTweens.get(el) ?? 0) + 1);
    activeNumberTweens.delete(el);
    el.dataset.value = String(value);
    el.textContent = format(value);
  }
  function tweenNumber(el, value, format = formatIntCNY) {
    const from = Number(el.dataset.value ?? "0");
    const token2 = (numberTweens.get(el) ?? 0) + 1;
    numberTweens.set(el, token2);
    activeNumberTweens.add(el);
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || from === value) {
      activeNumberTweens.delete(el);
      el.dataset.value = String(value);
      el.textContent = format(value);
      return;
    }
    const start = performance.now();
    const step = (t) => {
      if (numberTweens.get(el) !== token2) return;
      const k = Math.min(1, (t - start) / 220);
      const e = 1 - Math.pow(1 - k, 3);
      const n = from + (value - from) * e;
      el.dataset.value = String(n);
      el.textContent = format(n);
      if (k < 1) requestAnimationFrame(step);
      else activeNumberTweens.delete(el);
    };
    requestAnimationFrame(step);
  }
  function clone4(x) {
    return JSON.parse(JSON.stringify(x));
  }
  var ICON = 'width="15" height="15" viewBox="0 0 15 15" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"';
  var ICON_DICE = `<svg ${ICON}><rect x="1.25" y="1.25" width="12.5" height="12.5" rx="2.5"/><circle cx="5" cy="5" r="1" fill="currentColor" stroke="none"/><circle cx="10" cy="5" r="1" fill="currentColor" stroke="none"/><circle cx="7.5" cy="7.5" r="1" fill="currentColor" stroke="none"/><circle cx="5" cy="10" r="1" fill="currentColor" stroke="none"/><circle cx="10" cy="10" r="1" fill="currentColor" stroke="none"/></svg>`;
  var ICON_POSTCARD = `<svg ${ICON}><rect x="1.25" y="1.25" width="12.5" height="12.5" rx="1.5"/><path d="M7.5 4v4.5"/><path d="M5.4 6.6l2.1 2.1 2.1-2.1"/><path d="M4.2 11h6.6"/></svg>`;
  var ICON_SLIDERS = `<svg ${ICON}><path d="M2 4.5h11"/><path d="M2 10.5h11"/><circle cx="5.5" cy="4.5" r="1.7" fill="var(--od-paper)"/><circle cx="9.5" cy="10.5" r="1.7" fill="var(--od-paper)"/></svg>`;
  var ICON_STORM = `<svg ${ICON}><path d="M8.6 1.5L3.6 8h3.1l-1.1 5.5L10.6 7H7.5l1.1-5.5z"/></svg>`;
  var SLIDERS = [
    { key: "initialSavings", label: "\u521D\u59CB\u5B58\u6B3E \xA5", min: 0, max: 5e5, step: 1e3 },
    { key: "monthlyIncome", label: "\u7A0E\u540E\u6708\u85AA \xA5", min: 0, max: 6e4, step: 500 },
    { key: "monthlyExpense", label: "\u6BCF\u6708\u652F\u51FA \xA5", min: 0, max: 4e4, step: 250 },
    { key: "incomeGrowthRate", label: "\u5E74\u85AA\u6DA8\u5E45 %", min: -20, max: 30, step: 0.5, percent: true }
  ];
  var FLAGS = [
    { id: "freeze", label: "\u85AA\u8D44\u505C\u6DA8", sub: "3 \u5E74\u6DA8\u5E45\u5F52\u96F6" },
    { id: "cost25", label: "\u5F00\u652F +25%", sub: "\u6708\u652F\u51FA \xD71.25" },
    { id: "hit30k", label: "\u7A81\u53D1\u533B\u7597", sub: "\u7B2C 16 \u6708 \u2212\xA53\u4E07" },
    { id: "gap3", label: "\u6C42\u804C\u7A7A\u7A97", sub: "\u7B2C 15\u201317 \u6708\u65AD\u85AA" }
  ];
  var CHAPTER_MONTH = [1, 1, 12, 24, 36, 36, 36];
  function seriesOf(res, months, color) {
    return {
      points: res.months.slice(0, months).map((m) => m.closingSavings),
      color,
      events: [...new Set(res.eventTimeline.filter((e) => e.month <= months).map((e) => e.month))]
    };
  }
  function minOfRange(res, from, to) {
    let amount = Infinity;
    let atMonth = from;
    for (const m of res.months.slice(from - 1, to)) {
      if (m.closingSavings < amount) {
        amount = m.closingSavings;
        atMonth = m.month;
      }
    }
    return { amount, atMonth };
  }
  function formatNumericInput(value) {
    return value.toLocaleString("en-US", { maximumFractionDigits: 1, useGrouping: true });
  }
  function parseNumericInput(value) {
    const n = Number(value.replace(/[,\s￥¥元%]/g, ""));
    return value.trim() && Number.isFinite(n) ? n : null;
  }
  function easeOutCubic(t) {
    return 1 - Math.pow(1 - t, 3);
  }
  var Acts = class {
    constructor(mid, store, presets, opts) {
      this.actEls = [];
      this.activePreset = "campus";
      this.chapter = 0;
      this.act2Pinned = 12;
      this.act2Hover = null;
      this.rhythm = "base";
      this.act3Target = "A";
      this.prevY2 = null;
      this.dispA = [];
      this.dispB = [];
      this.morph = null;
      this.playing = false;
      this.speed = 1;
      this.playMonth = 36;
      this.act4Raf = 0;
      this.act4LastT = 0;
      this.crossMonth = null;
      this.appliedCatchUp = null;
      this.mid = mid;
      this.store = store;
      this.presets = presets;
      this.opts = opts;
      mid.innerHTML = `<div class="sea-host"></div>
      ${this.act0HTML()}
      ${this.act1HTML()}
      ${this.act2HTML()}
      ${this.act3HTML()}
      ${this.act4HTML()}
      ${this.act5HTML()}
      ${this.act6HTML()}`;
      this.actEls = Array.from(mid.querySelectorAll(".act"));
      mid.addEventListener("click", (e) => {
        const drawerButton = e.target.closest("[data-open-drawer-side]");
        if (drawerButton) this.opts.onOpenDrawer(Number(drawerButton.dataset.openDrawerSide), 2);
        const btn = e.target.closest("[data-go-act]");
        if (btn) this.opts.onJump(Number(btn.dataset.goAct));
      });
      this.wireAct0();
      this.wireAct1();
      this.wireAct2();
      this.wireAct3();
      this.wireAct4();
      this.wireAct5();
      this.wireAct6();
      store.subscribe((snap, source) => {
        if (source !== "apply-catchup") this.appliedCatchUp = null;
        this.rhythm = snap.rhythm;
        if (source === "preset" || source === "reset" || source === "launch") {
          this.markPreset(this.activePreset);
        }
        this.syncCards(snap);
        this.renderDynamic(snap, source);
      });
      this.renderDynamic(store.snapshot, "init");
    }
    get isSettled() {
      return this.morph === null && !this.playing && activeNumberTweens.size === 0;
    }
    /* ================= 第 0 幕 · 纯净启航序幕 ================= */
    act0HTML() {
      const motifs = [
        ["M4 36C28 8 48 44 76 18S126 10 152 28S196 38 236 10", "M4 40C34 42 52 18 82 28S130 44 158 22S202 12 236 26"],
        ["M4 14C34 40 58 10 88 28S132 42 160 18S202 36 236 20", "M4 34C30 18 54 42 82 24S128 12 156 34S202 42 236 16"],
        ["M4 30C26 12 54 44 82 22S126 38 154 14S202 28 236 12", "M4 18C32 38 58 14 86 34S130 18 158 36S204 20 236 30"],
        ["M4 34C42 34 42 12 82 12S122 36 162 36S202 12 236 12", "M4 20C42 20 42 38 82 38S122 14 162 14S202 38 236 38"]
      ];
      return `<section class="act act-0" data-act="0">
      <div class="act-inner">
        <div class="opening-copy">
          <p class="hero-eyebrow">36 \u4E2A\u6708\u4E2A\u4EBA\u6536\u652F\u4E0E\u8D22\u5BCC\u8DEF\u7EBF\u5BF9\u6BD4\u5668</p>
          <h1 class="act-title hero-drop-title" aria-label="\u7B97\u6E05\u672A\u6765\u4E09\u5E74\uFF0C\u54EA\u6761\u8DEF\u66F4\u503C\u5F97\u9009">${splitHeroChars("\u7B97\u6E05\u672A\u6765\u4E09\u5E74\uFF0C\u54EA\u6761\u8DEF\u66F4\u503C\u5F97\u9009")}</h1>
          <p class="act-lede hero-reveal-item" style="--ri:1">\u5E76\u6392\u5BF9\u6BD4\u4E24\u6761\u9009\u62E9\u7684\u6536\u5165\u3001\u652F\u51FA\u3001\u5E74\u7EC8\u5956\u4E0E\u6297\u98CE\u9669\u5E95\u7EBF\u3002</p>
        </div>
        <div class="launch-grid hero-reveal-item" role="group" aria-label="\u9009\u62E9\u8D77\u822A\u573A\u666F" style="--ri:2">
          ${this.presets.map((p, i) => {
        const title = p.id === "custom" ? "\u81EA\u5B9A\u4E49\u6211\u7684\u4EBA\u751F" : p.label;
        const sub = p.id === "custom" ? "\u4ECE\u4E24\u6761\u7A7A\u767D\u822A\u7EBF\u5F00\u59CB" : p.tagline;
        const routes = p.id === "custom" ? "<span>A \xB7 \u81EA\u5B9A\u4E49\u8D77\u70B9\u9884\u7B97</span><span>B \xB7 \u81EA\u5B9A\u4E49\u8D77\u70B9\u9884\u7B97</span>" : `<span><i class="route-a-dot"></i>A \xB7 \u6708\u85AA ${shortWan(p.routes[0].monthlyIncome)} / \u652F\u51FA ${shortWan(p.routes[0].monthlyExpense)}</span><span><i class="route-b-dot"></i>B \xB7 \u6708\u85AA ${shortWan(p.routes[1].monthlyIncome)} / \u652F\u51FA ${shortWan(p.routes[1].monthlyExpense)}</span>`;
        return `<button class="launch-card" data-launch-preset="${p.id}" type="button" aria-pressed="false">
              <span class="launch-card-check" aria-hidden="true">\u2713</span>
              <svg class="launch-card-route" viewBox="0 0 240 50" fill="none" aria-hidden="true">
                <path d="${motifs[i][0]}" stroke="var(--od-now)" stroke-width="1.15" stroke-linecap="round"/>
                <path d="${motifs[i][1]}" stroke="var(--od-b)" stroke-width="1.15" stroke-linecap="round" stroke-dasharray="4 4"/>
                <circle cx="4" cy="${i % 2 === 0 ? 36 : 14}" r="2.4" fill="var(--od-now)"/>
                <circle cx="236" cy="${i % 2 === 0 ? 10 : 20}" r="2.4" fill="var(--od-b)"/>
              </svg>
              <span class="launch-card-title">${esc3(title)}</span>
              <span class="launch-card-sub">${esc3(sub)}</span>
              <span class="launch-card-routes">${routes}</span>
            </button>`;
      }).join("")}
        </div>
        <div class="launch-actions hero-reveal-item" style="--ri:3"><button class="primary launch-start" data-launch type="button">\u9009\u597D\u4E86\uFF0C\u5411\u53F3\u542F\u822A \u2192</button></div>
        <div class="launch-hint" data-launch-hint>
          <svg width="18" height="22" viewBox="0 0 18 22" fill="none" stroke="currentColor" stroke-width="1.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 2v16M4 13l5 5 5-5"/></svg>
          <span>\u5411\u4E0B\u6EDA\u52A8 \xB7 \u5F00\u542F 36 \u4E2A\u6708\u822A\u7A0B</span>
        </div>
      </div>
    </section>`;
    }
    wireAct0() {
      const act = this.actEls[0];
      act.querySelectorAll("[data-launch-preset]").forEach((b) => {
        b.addEventListener("click", () => {
          const p = this.presets.find((x) => x.id === b.dataset.launchPreset);
          if (!p) return;
          this.activePreset = p.id;
          this.store.applyPreset(p.routes, "launch");
          this.markPreset(p.id);
        });
      });
      act.querySelector("[data-launch]")?.addEventListener("click", () => this.opts.onStart());
      const hint = act.querySelector("[data-launch-hint]");
      window.addEventListener("scroll", () => hint.classList.toggle("is-gone", window.scrollY > 36), { passive: true });
      this.markPreset(this.activePreset);
    }
    /* ================= 第 1 幕 · 设定起点 ================= */
    cardHTML(side) {
      const r = this.store.snapshot.base[side];
      return `<div class="journal-card side-${side === 0 ? "a" : "b"}" data-card="${side}">
      <div class="journal-head">
        <span class="journal-tag">\u822A\u7EBF ${side === 0 ? "A" : "B"}</span>
        <input class="j-name" data-f="routeName" type="text" value="${esc3(r.routeName)}" aria-label="\u8DEF\u7EBF\u540D\u79F0" title="\u70B9\u51FB\u76F4\u63A5\u4FEE\u6539">
        <input class="j-city" data-f="city" type="text" value="${esc3(r.city)}" aria-label="\u57CE\u5E02" title="\u70B9\u51FB\u76F4\u63A5\u4FEE\u6539">
      </div>
      <div class="slider-grid">
        ${SLIDERS.filter((s) => s.key !== "incomeGrowthRate").map((s) => {
        const raw = s.percent ? Math.round(r[s.key] * 1e3) / 10 : r[s.key];
        const sliderV = Math.min(s.max, Math.max(s.min, raw));
        return `<div class="slider-cell">
            <label>${s.label}</label>
            <div class="slider-line">
              <input type="range" data-s="${s.key}" min="${s.min}" max="${s.max}" step="${s.step}" value="${sliderV}" aria-label="${s.label}\u6ED1\u6746">
              <input class="numeric-input" type="text" inputmode="decimal" data-n="${s.key}" min="${s.min}" max="${s.max}" step="${s.step}" value="${formatNumericInput(sliderV)}" aria-label="${s.label}\u6570\u503C">
            </div>
          </div>`;
      }).join("")}
      </div>
      <div class="card-events-peek" data-card-events="${side}"></div>
    </div>`;
    }
    act1HTML() {
      return `<section class="act act-1" data-act="1">
      <div class="act-inner">
        <p class="act-kicker">\u7B2C 1 \u5E55 \xB7 \u88C5\u8239\u8D77\u822A</p>
        <h1 class="act-title">\u5148\u5B9A\u4E24\u6761\u8DEF\u7EBF\u7684\u8D77\u70B9\u9884\u7B97</h1>
        <p class="act-lede">\u62D6\u52A8\u6ED1\u5757\u6216\u70B9\u51FB\u6570\u5B57\u6539\u5199\uFF0C\u5E95\u90E8\u5B9E\u65F6\u7B97\u51FA\u9996\u5E74\u6708\u5747\u51C0\u589E\u3002</p>
        <div class="preset-row" role="group" aria-label="\u4E00\u952E\u5267\u672C\u6A21\u677F">
          ${this.presets.map((p) => `<button class="preset-chip" data-preset="${p.id}" type="button" title="${esc3(p.tagline)}">${esc3(p.label)}</button>`).join("")}
        </div>
        <div class="journal-duo">${this.cardHTML(0)}${this.cardHTML(1)}</div>
        <div class="preview-strip" data-preview-wrap>
          <div><span class="preview-caption" title="\u542B\u9884\u7F6E\u4E8B\u4EF6\u3001\u5E74\u7EC8\u5956\u4E0E\u8D44\u91D1\u5229\u606F\uFF0C\u6309\u9996\u5E74\u771F\u5B9E\u8D26\u672C\u8BA1\u7B97">\u9996\u5E74\u6708\u5747\u51C0\u589E</span><span class="preview-text" data-preview>\u2026</span><p class="preview-warning" data-preview-warning role="status" hidden>\u5F53\u524D\u6BCF\u6708\u5165\u4E0D\u6577\u51FA\uFF0C\u5148\u8C03\u6574\u6536\u5165\u6216\u5F00\u652F\u518D\u542F\u822A\u3002</p></div>
          <button class="primary" data-start type="button">\u8BA9\u8D26\u672C\u5411\u524D\u8D70 \u2192</button>
        </div>
        <div class="sail-guide" data-hint>\u4E0D\u5FC5\u4E00\u6B21\u586B\u5B8C\uFF0C\u6EDA\u52A8\u5C31\u80FD\u770B\u89C1\u65F6\u95F4\u7684\u529B\u91CF <span class="guide-arrow" aria-hidden="true">\u2192</span></div>
      </div>
    </section>`;
    }
    wireAct1() {
      const act = this.actEls[1];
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
        for (const s of SLIDERS.filter((def) => def.key !== "incomeGrowthRate")) {
          const range = card.querySelector(`[data-s="${s.key}"]`);
          const num = card.querySelector(`[data-n="${s.key}"]`);
          if (!range || !num) continue;
          const push = (rawStr, from) => {
            const n = parseNumericInput(rawStr);
            if (n === null) {
              num.setAttribute("aria-invalid", "true");
              num.title = `${s.label}\u5FC5\u987B\u662F\u6570\u5B57`;
              return;
            }
            num.removeAttribute("aria-invalid");
            num.removeAttribute("title");
            if (from === "range") num.value = formatNumericInput(n);
            else range.value = String(Math.min(s.max, Math.max(s.min, n)));
            paintSlider(range);
            const res = adaptRouteInput(this.store.snapshot.base[side], { [s.key]: s.percent ? n / 100 : n });
            if (res.input) this.store.setBase(side, res.input, "act1");
            else {
              num.setAttribute("aria-invalid", "true");
              num.title = res.errors[0] ?? `${s.label}\u8D85\u51FA\u53EF\u586B\u5199\u8303\u56F4`;
            }
          };
          range.addEventListener("input", () => push(range.value, "range"));
          num.addEventListener("focus", () => {
            const n = parseNumericInput(num.value);
            if (n !== null) num.value = String(n);
          });
          num.addEventListener("input", () => push(num.value, "num"));
          num.addEventListener("blur", () => {
            const n = parseNumericInput(num.value);
            if (n === null) return;
            const valid = adaptRouteInput(this.store.snapshot.base[side], { [s.key]: s.percent ? n / 100 : n }).input;
            num.value = formatNumericInput(valid ? n : s.percent ? Math.round(this.store.snapshot.base[side][s.key] * 1e3) / 10 : this.store.snapshot.base[side][s.key]);
            if (!valid) num.setAttribute("aria-invalid", "true");
          });
        }
      });
      act.querySelector("[data-start]")?.addEventListener("click", () => this.opts.onNext());
      act.querySelectorAll('.slider-line input[type="range"]').forEach(paintSlider);
      const hint = act.querySelector("[data-hint]");
      window.addEventListener("scroll", () => hint.classList.toggle("is-gone", window.scrollY > 60), { passive: true });
    }
    commitField(side, draft) {
      const res = adaptRouteInput(this.store.snapshot.base[side], draft);
      if (res.input) this.store.setBase(side, res.input, "act1");
    }
    markPreset(id) {
      const preset = this.presets.find((p) => p.id === id);
      const launch = this.actEls[0].querySelector("[data-launch]");
      launch.textContent = preset?.id === "custom" ? "\u81EA\u5B9A\u4E49\u6211\u7684\u4E24\u6761\u8DEF\u7EBF \u2192" : `\u5F00\u59CB\u5BF9\u6BD4\u300C${preset?.shortName ?? id}\u300D\u2192`;
      for (const [actIndex, selector] of [[0, "[data-launch-preset]"], [1, "[data-preset]"]]) {
        this.actEls[actIndex].querySelectorAll(selector).forEach((b) => {
          const selected = (b.dataset.launchPreset ?? b.dataset.preset) === id;
          b.classList.toggle("is-active", selected);
          b.setAttribute("aria-pressed", String(selected));
        });
      }
    }
    syncCards(snap) {
      for (const side of [0, 1]) {
        const card = this.actEls[1].querySelector(`[data-card="${side}"]`);
        const r = snap.base[side];
        card.querySelectorAll("input[data-f]").forEach((input) => {
          if (input === document.activeElement) return;
          const v = String(r[input.dataset.f]);
          if (input.value !== v) input.value = v;
        });
        for (const s of SLIDERS.filter((def) => def.key !== "incomeGrowthRate")) {
          const range = card.querySelector(`[data-s="${s.key}"]`);
          const num = card.querySelector(`[data-n="${s.key}"]`);
          if (!range || !num) continue;
          const raw = s.percent ? Math.round(r[s.key] * 1e3) / 10 : r[s.key];
          if (num !== document.activeElement) {
            num.value = formatNumericInput(raw);
            num.removeAttribute("aria-invalid");
            num.removeAttribute("title");
          }
          if (range !== document.activeElement) range.value = String(Math.min(s.max, Math.max(s.min, raw)));
          paintSlider(range);
        }
      }
    }
    /* ================= 第 2 幕 · 第一年 ================= */
    act2HTML() {
      return `<section class="act act-2" data-act="2">
      <div class="act-inner act2-grid">
        <div class="act2-left">
          <p class="act-kicker">\u7B2C 2 \u5E55 \xB7 \u7B2C\u4E00\u5E74</p>
          <h2 class="act-title">\u7B2C\u4E00\u5E74\uFF0C\u4E24\u6761\u8DEF\u5148\u62C9\u5F00\u591A\u5C11\u5DEE\u8DDD\uFF1F</h2>
          <p class="interact-hint">\u70B9\u51FB\u66F2\u7EBF\u9501\u5B9A\u6708\u4EFD</p>
          <div class="chart-host" data-chart2></div>
        </div>
        <div class="act2-right">
          <div class="rhythm-label">\u8BD5\u4E00\u4E2A\u9996\u5E74\u7B56\u7565</div>
          <div class="rhythm-capsules" role="group" aria-label="\u7B2C\u4E00\u5E74\u8282\u594F\u9009\u62E9">
            <button class="chip is-on" data-rhythm="base" type="button" aria-pressed="true">\u6309\u539F\u8BA1\u5212</button>
            <button class="chip" data-rhythm="frugal" type="button" aria-pressed="false">\u5F00\u652F\u7701 15%</button>
            <button class="chip" data-rhythm="upskill" type="button" aria-pressed="false">\u82B1 1.8 \u4E07\u8FDB\u4FEE \u2192 \u6B21\u5E74\u6DA8\u85AA +15%</button>
          </div>
          <div class="year-end-duo" data-kpis2></div>
          <p class="act-summary" data-insight2></p>
          <details class="ledger-card" open>
            <summary>\u5173\u952E\u6708\u6536\u652F\u4E0E\u4E8B\u4EF6\u6CE8\u8BB0</summary>
            <div class="ledger-head">
              <h3 data-ledger-title>\u7B2C 12 \u6708\u822A\u6D77\u8D26\u672C\u4E0E\u4E8B\u4EF6\u6CE8\u8BB0</h3>
              <div class="ledger-switch" role="group" aria-label="\u8D26\u672C\u6708\u4EFD\u5FEB\u6377\u5207\u6362">
                <button data-ledger="6" type="button">\u7B2C 6 \u6708</button>
                <button data-ledger="12" type="button" class="is-on">\u7B2C 12 \u6708</button>
                <button data-ledger="min" type="button">\u9996\u5E74\u6700\u9669\u6708</button>
              </div>
            </div>
            <div data-ledger-body></div>
          </details>
          <div class="act-nav-bar">
            <button type="button" data-go-act="1">\u2190 \u8FD4\u56DE\u8BBE\u5B9A</button>
            <button class="primary" type="button" data-go-act="3">\u8FDB\u5165\u7B2C 2 \u5E74\u5B63\u98CE\u6D4B\u8BD5 \u2192</button>
          </div>
        </div>
      </div>
    </section>`;
    }
    wireAct2() {
      const act = this.actEls[2];
      const host = act.querySelector("[data-chart2]");
      const monthAt = (clientX) => {
        const svg = host.querySelector("svg");
        if (!svg) return null;
        const rect = svg.getBoundingClientRect();
        const x = clientX - rect.left;
        const iw = rect.width - CHART_PAD.l - CHART_PAD.r;
        if (x < CHART_PAD.l - 8 || x > rect.width - CHART_PAD.r + 8) return null;
        return Math.min(12, Math.max(1, Math.round((x - CHART_PAD.l) / iw * 11) + 1));
      };
      host.addEventListener("pointermove", (e) => {
        const m = monthAt(e.clientX);
        if (m !== this.act2Hover) {
          this.act2Hover = m;
          this.renderChart2(this.store.snapshot);
          this.renderKpis2(this.store.snapshot);
        }
      });
      host.addEventListener("pointerleave", () => {
        this.act2Hover = null;
        this.renderChart2(this.store.snapshot);
        this.renderKpis2(this.store.snapshot);
      });
      host.addEventListener("click", (e) => {
        const m = monthAt(e.clientX);
        if (m !== null) {
          this.act2Pinned = m;
          this.renderLedger(this.store.snapshot);
          this.renderChart2(this.store.snapshot);
          this.renderKpis2(this.store.snapshot);
          const rect = host.getBoundingClientRect();
          const ripple = document.createElement("span");
          ripple.className = "chart-lock-ripple";
          ripple.style.left = `${e.clientX - rect.left}px`;
          ripple.style.top = `${e.clientY - rect.top}px`;
          host.appendChild(ripple);
          ripple.addEventListener("animationend", () => ripple.remove(), { once: true });
        }
      });
      act.querySelectorAll("[data-rhythm]").forEach((b) => {
        b.addEventListener("click", () => {
          const next = b.dataset.rhythm;
          this.store.setRhythm(next, "rhythm");
        });
      });
      act.querySelectorAll("[data-ledger]").forEach((b) => {
        b.addEventListener("click", () => {
          const snap = this.store.snapshot;
          if (b.dataset.ledger === "min") {
            if (!snap.results[0] || !snap.results[1]) return;
            const ma = minOfRange(snap.results[0], 1, 12);
            const mb = minOfRange(snap.results[1], 1, 12);
            this.act2Pinned = ma.amount <= mb.amount ? ma.atMonth : mb.atMonth;
          } else {
            this.act2Pinned = Number(b.dataset.ledger);
          }
          this.act2Hover = null;
          this.renderLedger(snap);
          this.renderChart2(snap);
          this.renderKpis2(snap);
        });
      });
    }
    displayMonth2() {
      return this.act2Hover ?? this.act2Pinned;
    }
    renderChart2(snap) {
      const host = this.actEls[2].querySelector("[data-chart2]");
      if (!snap.results[0] || !snap.results[1]) {
        host.innerHTML = `<p class="panel-note">${esc3(snap.error ?? "\u8F93\u5165\u5F85\u5B8C\u5584")}</p>`;
        return;
      }
      const W2 = window.innerWidth;
      const H2 = window.innerHeight;
      const cw = Math.max(320, Math.min(620, W2 * 0.42));
      const ch = Math.max(180, Math.min(300, H2 * 0.34));
      host.innerHTML = voyageChartSVG({
        w: cw,
        h: ch,
        months: 12,
        series: [seriesOf(snap.results[0], 12, "var(--od-now)"), seriesOf(snap.results[1], 12, "var(--od-b)")],
        xLabels: [1, 3, 6, 9, 12],
        highlight: this.displayMonth2(),
        aria: "\u7B2C\u4E00\u5E74 12 \u4E2A\u6708\u5B58\u6B3E\u66F2\u7EBF"
      });
    }
    renderKpis2(snap) {
      const host = this.actEls[2].querySelector("[data-kpis2]");
      const insight = this.actEls[2].querySelector("[data-insight2]");
      if (!snap.results[0] || !snap.results[1]) {
        host.innerHTML = "";
        insight.textContent = snap.error ?? "\u8F93\u5165\u5F85\u5B8C\u5584";
        return;
      }
      if (!host.querySelector("[data-year-a]")) {
        host.innerHTML = `<div class="year-end-number"><span>\u822A\u7EBF A \xB7 \u4E00\u5E74\u540E</span><strong class="side-a-text num" data-year-a>\xA50</strong></div>
        <div class="year-end-number"><span>\u822A\u7EBF B \xB7 \u4E00\u5E74\u540E</span><strong class="side-b-text num" data-year-b>\xA50</strong></div>`;
      }
      const a = snap.results[0].months[11].closingSavings;
      const b = snap.results[1].months[11].closingSavings;
      const ea = host.querySelector("[data-year-a]");
      const eb = host.querySelector("[data-year-b]");
      tweenNumber(ea, a);
      tweenNumber(eb, b);
      ea.classList.toggle("risk-text", a < 0);
      eb.classList.toggle("risk-text", b < 0);
      const d = a - b;
      insight.textContent = Math.abs(d) < 500 ? "\u7B2C 1 \u5E74\u672B\u51E0\u4E4E\u6301\u5E73\uFF0C\u91CD\u70B9\u770B\u73B0\u91D1\u6700\u4F4E\u70B9\u3002" : `\u7B2C 1 \u5E74\u672B\uFF0C${d > 0 ? "A" : "B"} \u6BD4 ${d > 0 ? "B" : "A"} \u591A\u5B58 ${formatIntCNY(Math.abs(d))}\u3002`;
      this.actEls[2].querySelectorAll("[data-rhythm]").forEach((button) => {
        const on = button.dataset.rhythm === snap.rhythm;
        button.classList.toggle("is-on", on);
        button.setAttribute("aria-pressed", String(on));
      });
    }
    renderLedger(snap) {
      const act = this.actEls[2];
      const title = act.querySelector("[data-ledger-title]");
      const body = act.querySelector("[data-ledger-body]");
      act.querySelectorAll("[data-ledger]").forEach((b) => {
        const isMin = b.dataset.ledger === "min";
        let on = false;
        if (isMin && snap.results[0] && snap.results[1]) {
          const ma = minOfRange(snap.results[0], 1, 12);
          const mb = minOfRange(snap.results[1], 1, 12);
          on = this.act2Pinned === (ma.amount <= mb.amount ? ma.atMonth : mb.atMonth);
        } else if (!isMin) on = Number(b.dataset.ledger) === this.act2Pinned;
        b.classList.toggle("is-on", on);
      });
      if (!snap.results[0] || !snap.results[1]) {
        title.textContent = "\u822A\u6D77\u8D26\u672C";
        body.innerHTML = `<p class="panel-note">${esc3(snap.error ?? "\u8F93\u5165\u5F85\u5B8C\u5584")}</p>`;
        return;
      }
      const m = this.act2Pinned;
      title.textContent = `\u7B2C ${m} \u6708\u822A\u6D77\u8D26\u672C\u4E0E\u4E8B\u4EF6\u6CE8\u8BB0`;
      body.innerHTML = [0, 1].map((i) => {
        const res = snap.results[i];
        const rec = res.months[m - 1];
        const evs = res.eventTimeline.filter((e) => e.month === m);
        const neg = rec.closingSavings < 0;
        return `<div class="ledger-row">
        <span class="ledger-side side-${i === 0 ? "a" : "b"}-text">\u822A\u7EBF ${i === 0 ? "A" : "B"}</span>
        <div>
          <div class="ledger-nums">
            <span>\u5165\u8D26 <span class="num">${formatIntCNY(rec.effectiveIncome)}</span></span>
            <span>\u751F\u6D3B\u652F\u51FA <span class="num">${formatIntCNY(rec.livingExpense)}</span></span>
            ${rec.extraExpense !== 0 ? `<span>\u5927\u989D <span class="num">${formatIntCNY(rec.extraExpense)}</span></span>` : ""}
            ${rec.bonusIncome > 0 ? `<span>\u5E74\u7EC8\u5956 <span class="num good-text">+${formatIntCNY(rec.bonusIncome)}</span></span>` : ""}
            <span>\u6708\u672B <span class="num ${neg ? "risk-text" : ""}">${formatIntCNY(rec.closingSavings)}</span></span>
          </div>${evs.length ? `<p class="ledger-events">\u25C8 ${evs.map((e) => esc3(e.title)).join("\u3001")}</p>` : ""}
        </div>
      </div>`;
      }).join("");
    }
    /* ================= 第 3 幕 · 季风变数 ================= */
    act3HTML() {
      return `<section class="act act-3" data-act="3">
      <div class="act-inner act3-grid">
        <div class="act3-left">
          <p class="act-kicker">\u7B2C 3 \u5E55 \xB7 \u5B63\u98CE\u53D8\u6570</p>
          <h2 class="act-title">\u9047\u5230\u610F\u5916\uFF0C\u54EA\u6761\u8DEF\u66F4\u625B\u5F97\u4F4F\uFF1F</h2>
          <div class="target-switch" data-target-switch-group role="group" aria-label="\u538B\u529B\u6D4B\u8BD5\u5BF9\u8C61">
            <span class="meta" style="align-self:center;padding-left:10px">\u6D4B\u8BD5\u5BF9\u8C61</span>
            <button data-target-switch="A" type="button" class="is-on">\u822A\u7EBF A</button>
            <button data-target-switch="B" type="button">\u822A\u7EBF B</button>
            <button data-target-switch="both" type="button">\u53CC\u822A\u7EBF</button>
          </div>
          <p class="interact-hint">\u9009\u76EE\u6807\u8DEF\u7EBF\uFF0C\u70B9\u5361\u7247\u52A0\u538B\u6D4B\u8BD5\uFF08\u518D\u70B9\u64A4\u9500\uFF09</p>
          <div class="risk-deck" data-target="A">
            <div class="flag-rack">
              ${FLAGS.map((f) => `<button class="signal-flag" data-flag="${f.id}" type="button" aria-pressed="false" style="--flag-color:var(--route-a)" title="${esc3(f.sub)}">
                  <span class="flag-top">${pennantSVG()}<em class="flag-state" aria-hidden="true">\u70B9\u51FB\u65BD\u52A0</em></span>
                  <strong>${f.label}</strong>
                  <span class="flag-desc">${esc3(f.sub)}</span>
                </button>`).join("")}
            </div>
          </div>
          <div class="swan-row">
            <button class="primary swan-roll" data-swan-roll type="button">${ICON_DICE} \u968F\u673A\u63B7\u4E00\u679A\u9ED1\u5929\u9E45</button>
            <button data-clear type="button" hidden>\u21BA \u6062\u590D\u98CE\u5E73\u6D6A\u9759</button>
          </div>
          <p class="swan-announce" data-swan-announce>\u70B9\u4E0A\u65B9\u6309\u94AE\u968F\u673A\u53E0\u52A0\u4E00\u6761\u610F\u5916\u4E8B\u4EF6\uFF08\u88C1\u5458\u3001\u533B\u7597\u3001\u6DA8\u85AA\u7B49\uFF09\u3002</p>
          <div class="act-nav-bar">
            <button type="button" data-go-act="2">\u2190 \u7B2C\u4E00\u5E74</button>
            <button class="primary" type="button" data-go-act="4">\u67E5\u770B 36 \u4E2A\u6708\u5168\u666F\u66F2\u7EBF \u2192</button>
          </div>
        </div>
        <div class="act3-right">
          <div class="battle-card">
            <span class="battle-eyebrow">\u7B2C 24 \u6708 \xB7 \u6218\u62A5</span>
            <h3 class="battle-headline" data-battle-headline></h3>
            <strong class="battle-delta num" data-battle-value></strong>
          </div>
          <div class="shock-tags" data-tags></div>
          <h3 class="stream-title">\u7B2C\u4E8C\u5E74\u4E8B\u4EF6\u6D41 <span class="meta">\u7B2C 13\u201324 \u6708 \xB7 \u5B9E\u65F6</span></h3>
          <div class="event-stream" data-stream></div>
        </div>
      </div>
    </section>`;
    }
    wireAct3() {
      const act = this.actEls[3];
      act.querySelectorAll("[data-target-switch]").forEach((b) => {
        b.addEventListener("click", () => {
          this.act3Target = b.dataset.targetSwitch;
          const stage = act.querySelector("[data-target]");
          stage.dataset.target = this.act3Target;
          const group = act.querySelector("[data-target-switch-group]");
          const targetColor = this.act3Target === "B" ? "var(--route-b)" : this.act3Target === "both" ? "var(--od-ink)" : "var(--route-a)";
          const targetInk = this.act3Target === "B" ? "var(--route-b)" : this.act3Target === "both" ? "var(--od-ink)" : "var(--od-now-ink)";
          group.style.setProperty("--target-color", targetColor);
          group.style.setProperty("--target-ink", targetInk);
          act.querySelectorAll("[data-target-switch]").forEach((x) => {
            x.classList.toggle("is-on", x === b);
            x.setAttribute("aria-pressed", String(x === b));
          });
          this.renderAct3(this.store.snapshot, "target");
        });
      });
      act.querySelectorAll("[data-flag]").forEach((b) => {
        b.addEventListener("click", () => this.store.toggleShock(b.dataset.flag, this.act3Target, "flag"));
      });
      const roll = act.querySelector("[data-swan-roll]");
      roll.addEventListener("click", () => {
        this.opts.onSwanPulse?.();
        roll.classList.remove("is-rolling");
        void roll.offsetWidth;
        roll.classList.add("is-rolling");
        window.setTimeout(() => roll.classList.remove("is-rolling"), 520);
        this.store.rollSwan(this.act3Target, "swan");
      });
      act.querySelector("[data-clear]")?.addEventListener("click", () => this.store.clearShocks("clear"));
      act.querySelector("[data-tags]").addEventListener("click", (e) => {
        const btn = e.target.closest("button[data-remove-shock], button[data-undo-swan]");
        if (!btn) return;
        if (btn.dataset.removeShock) this.store.toggleShock(btn.dataset.removeShock, btn.dataset.target, "clear-one");
        else this.store.undoSwan("swan-undo");
      });
    }
    spawnBubble(kpiSel, delta) {
      const parent = this.actEls[3].querySelector(".act3-right");
      const anchor = parent.querySelector(kpiSel);
      if (!anchor) return;
      const pr = parent.getBoundingClientRect();
      const ar = anchor.getBoundingClientRect();
      const vr = anchor.querySelector(".num")?.getBoundingClientRect() ?? ar;
      const b = document.createElement("span");
      b.className = `kpi-bubble ${delta >= 0 ? "up" : "down"}`;
      b.dataset.for = kpiSel;
      parent.querySelectorAll(`.kpi-bubble[data-for="${kpiSel}"]`).forEach((old) => old.remove());
      b.textContent = `${delta >= 0 ? "+" : "\u2212"}${formatIntCNY(Math.abs(delta))}`;
      b.style.left = `${vr.right - pr.left + 6}px`;
      b.style.top = `${vr.top - pr.top - 4}px`;
      b.style.translate = "-100% 0";
      parent.appendChild(b);
      window.setTimeout(() => b.remove(), 1200);
    }
    renderAct3(snap, source) {
      const act = this.actEls[3];
      const color = this.act3Target === "B" ? "var(--route-b)" : this.act3Target === "both" ? "var(--od-ink)" : "var(--route-a)";
      act.querySelectorAll("[data-flag]").forEach((b2) => {
        const on = this.store.isShockActive(b2.dataset.flag, this.act3Target);
        b2.classList.toggle("is-active", on);
        b2.setAttribute("aria-pressed", String(on));
        b2.style.setProperty("--flag-color", color);
        const state = b2.querySelector(".flag-state");
        if (state) state.textContent = on ? "\u5DF2\u751F\u6548 \u2713" : "\u70B9\u51FB\u65BD\u52A0";
      });
      act.querySelector("[data-clear]").hidden = snap.shocks.length === 0 && !snap.swan;
      const announce = act.querySelector("[data-swan-announce]");
      announce.innerHTML = snap.swan ? `${ICON_STORM}${esc3(`${snap.swan.outcome.announce}\uFF08\u843D\u70B9\uFF1A${snap.swan.target === "both" ? "\u4E24\u6761\u822A\u7EBF" : `\u822A\u7EBF ${snap.swan.target}`}\uFF09`)}` : "\u70B9\u4E0A\u65B9\u6309\u94AE\u968F\u673A\u53E0\u52A0\u4E00\u6761\u610F\u5916\u4E8B\u4EF6\uFF08\u88C1\u5458\u3001\u533B\u7597\u3001\u6DA8\u85AA\u7B49\uFF09\u3002";
      announce.classList.toggle("is-hit", Boolean(snap.swan));
      const headline = act.querySelector("[data-battle-headline]");
      const delta = act.querySelector("[data-battle-value]");
      const tags = act.querySelector("[data-tags]");
      const stream = act.querySelector("[data-stream]");
      if (!snap.results[0] || !snap.results[1]) {
        headline.textContent = "\u8F93\u5165\u5F85\u5B8C\u5584";
        delta.textContent = "";
        tags.innerHTML = "";
        stream.innerHTML = `<p class="panel-note">${esc3(snap.error ?? "\u8F93\u5165\u5F85\u5B8C\u5584")}</p>`;
        this.prevY2 = null;
        return;
      }
      const a = snap.results[0];
      const b = snap.results[1];
      const ya = a.yearlySnapshots.find((s) => s.atMonth === 24);
      const yb = b.yearlySnapshots.find((s) => s.atMonth === 24);
      const d = ya.savings - yb.savings;
      const leader = Math.abs(d) < 500 ? null : d > 0 ? "A" : "B";
      headline.textContent = leader ? `\u7B2C 24 \u6708\uFF1A${leader} \u9886\u5148 ${formatIntCNY(Math.abs(d))}` : "\u7B2C 24 \u6708\uFF1A\u4E24\u7EBF\u57FA\u672C\u6301\u5E73";
      const deficitMonths = new Set(snap.results.flatMap((r) => r.months.filter((m) => m.month >= 13 && m.month <= 24 && m.closingSavings < 0).map((m) => m.month))).size;
      delta.textContent = deficitMonths > 0 ? `\u73B0\u91D1\u9884\u8B66 \xB7 \u7F3A\u53E3 ${deficitMonths} \u4E2A\u6708` : "\u6D77\u51B5\u5E73\u7A33 \xB7 \u96F6\u7F3A\u53E3";
      delta.className = `battle-delta num${deficitMonths > 0 ? " is-warning" : ""}`;
      if (this.prevY2 && ["flag", "swan", "swan-undo", "clear", "clear-one"].includes(source)) {
        const da = ya.savings - this.prevY2[0];
        const db = yb.savings - this.prevY2[1];
        if (Math.abs(da - db) >= 1) this.spawnBubble("[data-battle-value]", da - db);
      }
      this.prevY2 = [ya.savings, yb.savings];
      tags.innerHTML = snap.shocks.length === 0 && !snap.swan ? '<span class="tag">\u5F53\u524D\u6D77\u51B5\uFF1A\u98CE\u5E73\u6D6A\u9759</span>' : snap.shocks.map((s) => {
        const def = SHOCKS.find((x) => x.id === s.id);
        const t = s.target === "both" ? "A+B" : s.target;
        return `<span class="tag risk shock-tag">${esc3(def?.label ?? s.id)} \xB7 ${t}<button type="button" data-remove-shock="${esc3(s.id)}" data-target="${s.target}" aria-label="\u64A4\u9500${esc3(def?.label ?? s.id)} \xB7 ${t}">\xD7</button></span>`;
      }).join("") + (snap.swan ? `<span class="tag risk shock-tag">${ICON_STORM} \u9ED1\u5929\u9E45 \xB7 ${snap.swan.target === "both" ? "A+B" : snap.swan.target}<button type="button" data-undo-swan aria-label="\u64A4\u9500\u9ED1\u5929\u9E45">\xD7</button></span>` : "");
      const items = [0, 1].flatMap(
        (i) => snap.results[i].eventTimeline.filter((e) => e.month >= 13 && e.month <= 24).map((e) => ({ ...e, side: i }))
      ).sort((x, y) => x.month - y.month || x.side - y.side);
      stream.innerHTML = items.length === 0 ? '<p class="panel-note">\u7B2C\u4E8C\u5E74\u98CE\u5E73\u6D6A\u9759\uFF1A\u6CA1\u6709\u4E8B\u4EF6\u89E6\u53D1\u3002\u5347\u8D77\u4E00\u9762\u65D7\u6216\u63B7\u4E00\u679A\u9ED1\u5929\u9E45\u8BD5\u8BD5\u3002</p>' : items.map((e) => `<div class="stream-item">
          <span class="stream-month num">\u7B2C${e.month}\u6708</span>
          <span class="stream-side side-${e.side === 0 ? "a" : "b"}-text">${e.side === 0 ? "A" : "B"}</span>
          <div class="stream-body"><strong>${esc3(e.title)}</strong><span class="meta">${esc3(cleanSummary(e.summary))}</span></div>
        </div>`).join("");
    }
    /* ================= 第 4 幕 · 三年曲线 ================= */
    act4HTML() {
      return `<section class="act act-4" data-act="4">
      <div class="act-inner">
        <p class="act-kicker">\u7B2C 4 \u5E55 \xB7 \u4E09\u5E74\u66F2\u7EBF</p>
        <h2 class="act-title">36 \u4E2A\u6708\u5B58\u6B3E\u8D70\u52BF\u5168\u666F</h2>
        <div class="act4-balloons" data-balloons aria-label="\u4E09\u5E74\u5E74\u5EA6\u91CC\u7A0B\u7891\u6C14\u7403"></div>
        <div class="act4-grid">
          <div class="act4-left">
            <div class="final-duo" data-kpis4></div>
            <p class="finish-line" data-finish></p>
            <div class="reef-box">
              <div data-reefs></div>
            </div>
          </div>
          <div class="act4-right">
            <div class="theater-bar">
              <button data-play type="button">\u25B6 \u64AD\u653E 36 \u4E2A\u6708\u7ADE\u901F</button>
              <button data-speed="1" type="button" class="is-on">1x</button>
              <button data-speed="2" type="button">2x</button>
              <input type="range" class="race-cursor" data-cursor min="1" max="36" step="0.1" value="36" aria-label="\u64AD\u653E\u8FDB\u5EA6\uFF081\u201336 \u6708\uFF09">
              <span class="meta" data-play-label>\u7B2C 36 \u6708</span>
            </div>
            <p class="interact-hint">\u60AC\u505C\u67E5\u6708\u660E\u7EC6 \xB7 \u70B9\u51FB\u6682\u505C</p>
            <div class="chart-wrap">
              <div class="chart-host" data-chart4></div>
              <div class="chart-ruler" data-ruler hidden></div>
              <div class="chart-note" data-chart-note hidden></div>
            </div>
            <div class="act-nav-bar">
              <button type="button" data-go-act="3">\u2190 \u5B63\u98CE\u53D8\u6570</button>
              <button class="primary" type="button" data-go-act="5">\u67E5\u770B\u4E09\u5E74\u5BF9\u6BD4\u7ED3\u8BBA \u2192</button>
            </div>
          </div>
        </div>
      </div>
    </section>`;
    }
    wireAct4() {
      const act = this.actEls[4];
      act.querySelector("[data-balloons]")?.addEventListener("click", (e) => {
        const btn = e.target.closest("[data-balloon-month]");
        if (!btn) return;
        this.playing = false;
        this.playMonth = Number(btn.dataset.balloonMonth);
        this.updatePlayUI();
        this.renderChart4();
        this.emitRace();
      });
      const play = act.querySelector("[data-play]");
      play.addEventListener("click", () => {
        if (this.playing) {
          this.playing = false;
        } else {
          if (this.playMonth >= 36) this.playMonth = 1;
          this.playing = true;
          this.ensureAct4Loop();
        }
        this.updatePlayUI();
      });
      act.querySelectorAll("[data-speed]").forEach((b) => {
        b.addEventListener("click", () => {
          this.speed = Number(b.dataset.speed) === 2 ? 2 : 1;
          act.querySelectorAll("[data-speed]").forEach((x) => x.classList.toggle("is-on", x === b));
        });
      });
      const cursor = act.querySelector("[data-cursor]");
      paintSlider(cursor);
      cursor.addEventListener("input", () => {
        this.playing = false;
        this.playMonth = Number(cursor.value);
        paintSlider(cursor);
        this.updatePlayUI();
        this.renderChart4();
        this.emitRace();
      });
      const wrap = act.querySelector(".chart-wrap");
      const ruler = wrap.querySelector("[data-ruler]");
      const note = wrap.querySelector("[data-chart-note]");
      wrap.addEventListener("pointerdown", () => {
        if (!this.playing) return;
        this.playing = false;
        this.updatePlayUI();
        this.emitRace();
      });
      wrap.addEventListener("pointermove", (e) => {
        const snap = this.store.snapshot;
        const host = wrap.querySelector("[data-chart4]");
        const svg = host.querySelector("svg");
        if (!svg || !snap.results[0] || !snap.results[1]) return;
        const rect = svg.getBoundingClientRect();
        const w = rect.width;
        const x = e.clientX - rect.left;
        const { l, r, t, b } = CHART_PAD;
        const iw = w - l - r;
        if (x < l - 6 || x > w - r + 6) {
          ruler.hidden = true;
          note.hidden = true;
          this.crossMonth = null;
          this.renderChart4();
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
        const netA = ma.effectiveIncome - ma.livingExpense - ma.extraExpense;
        const netB = mb.effectiveIncome - mb.livingExpense - mb.extraExpense;
        const evs = [0, 1].flatMap((i) => snap.results[i].eventTimeline.filter((ev) => ev.month === month).map((ev) => `${i === 0 ? "A" : "B"}\xB7${ev.title}`));
        note.hidden = false;
        note.innerHTML = `<h4>\u7B2C ${month} \u6708</h4>
        <p><span class="side-a-text">A \u5B58\u6B3E</span> <span class="num">${formatIntCNY(ma.closingSavings)}</span></p>
        <p><span class="side-b-text">B \u5B58\u6B3E</span> <span class="num">${formatIntCNY(mb.closingSavings)}</span></p>
        <p><span>\u51C0\u73B0\u91D1\u6D41 A/B</span> <span class="num">${formatIntCNY(netA)} / ${formatIntCNY(netB)}</span></p>
        <p><span>\u5DEE\u989D A\u2212B</span> <span class="num">${d >= 0 ? "+" : "\u2212"}${formatIntCNY(Math.abs(d))}</span></p>
        ${evs.length ? `<p class="meta" style="display:block">\u25C8 ${esc3(evs.join("\uFF1B"))}</p>` : ""}`;
        note.style.left = `${px}px`;
        note.style.top = `${t + 8}px`;
        note.classList.toggle("flip", px > w * 0.62);
        if (this.crossMonth !== month) {
          this.crossMonth = month;
          this.renderChart4();
        }
      });
      wrap.addEventListener("pointerleave", () => {
        ruler.hidden = true;
        note.hidden = true;
        this.crossMonth = null;
        this.renderChart4();
      });
    }
    updatePlayUI() {
      const act = this.actEls[4];
      const play = act.querySelector("[data-play]");
      play.textContent = this.playing ? "\u23F8 \u6682\u505C" : this.playMonth >= 36 ? "\u25B6 \u91CD\u64AD 36 \u4E2A\u6708\u7ADE\u901F" : "\u25B6 \u64AD\u653E 36 \u4E2A\u6708\u7ADE\u901F";
      play.classList.toggle("is-on", this.playing);
      act.querySelector("[data-cursor]").value = String(this.playMonth);
      paintSlider(act.querySelector("[data-cursor]"));
      act.querySelector("[data-play-label]").textContent = `\u7B2C ${Math.floor(this.playMonth)} \u6708`;
      this.syncAct4Balloons();
      this.renderAct4Race();
    }
    startAct4AutoPlay() {
      const snap = this.store.snapshot;
      if (!snap.results[0] || !snap.results[1] || !snap.comparison) return;
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        this.playing = false;
        this.playMonth = 36;
        this.updatePlayUI();
        this.renderChart4();
        this.emitRace();
        return;
      }
      this.playing = false;
      this.playMonth = 1;
      this.playing = true;
      this.updatePlayUI();
      this.emitRace();
      this.ensureAct4Loop();
    }
    renderAct4Race() {
      const act = this.actEls[4];
      if (!act) return;
      const labelA = act.querySelector("[data-final-label-a]");
      const labelB = act.querySelector("[data-final-label-b]");
      const valueA = act.querySelector("[data-final-a]");
      const valueB = act.querySelector("[data-final-b]");
      if (!labelA || !labelB || !valueA || !valueB || this.dispA.length === 0 || this.dispB.length === 0) return;
      const atEnd = this.playMonth >= 36;
      const month = Math.min(36, Math.floor(this.playMonth));
      labelA.textContent = atEnd ? "\u822A\u7EBF A \xB7 \u4E09\u5E74\u672B" : `\u822A\u7EBF A \xB7 \u7B2C ${month} \u6708`;
      labelB.textContent = atEnd ? "\u822A\u7EBF B \xB7 \u4E09\u5E74\u672B" : `\u822A\u7EBF B \xB7 \u7B2C ${month} \u6708`;
      setNumberNow(valueA, atEnd ? this.dispA[35] : this.interpAt(this.dispA, this.playMonth));
      setNumberNow(valueB, atEnd ? this.dispB[35] : this.interpAt(this.dispB, this.playMonth));
    }
    interpAt(arr, month) {
      if (arr.length === 0) return 0;
      const i = Math.min(arr.length - 1, Math.floor(month) - 1);
      const f = Math.min(1, Math.max(0, month - Math.floor(month)));
      const a = arr[Math.max(0, i)];
      const b = arr[Math.min(arr.length - 1, i + 1)];
      return month >= arr.length ? arr[arr.length - 1] : a + (b - a) * f;
    }
    emitRace() {
      if (this.playMonth >= 36) {
        this.opts.onRace(null, 0, 0);
        return;
      }
      this.opts.onRace(this.playMonth, this.interpAt(this.dispA, this.playMonth), this.interpAt(this.dispB, this.playMonth));
    }
    ensureAct4Loop() {
      if (this.act4Raf) return;
      this.act4LastT = performance.now();
      const loop = (t) => {
        const dt = Math.min(0.05, Math.max(1e-3, (t - this.act4LastT) / 1e3));
        this.act4LastT = t;
        let busy = false;
        if (this.morph) {
          const k = Math.min(1, (t - this.morph.start) / 360);
          const e = easeOutCubic(k);
          this.dispA = this.morph.toA.map((v, i) => (this.morph.fromA[i] ?? v) + (v - (this.morph.fromA[i] ?? v)) * e);
          this.dispB = this.morph.toB.map((v, i) => (this.morph.fromB[i] ?? v) + (v - (this.morph.fromB[i] ?? v)) * e);
          if (k >= 1) {
            this.dispA = this.morph.toA;
            this.dispB = this.morph.toB;
            this.morph = null;
          } else busy = true;
        }
        if (this.playing) {
          this.playMonth = Math.min(36, this.playMonth + dt * 7.5 * this.speed);
          if (this.playMonth >= 36) this.playing = false;
          this.updatePlayUI();
          this.emitRace();
          busy = true;
        }
        this.renderChart4();
        if (busy || this.playing) this.act4Raf = requestAnimationFrame(loop);
        else {
          this.act4Raf = 0;
          this.renderAct4Race();
          this.emitRace();
        }
      };
      this.act4Raf = requestAnimationFrame(loop);
    }
    startMorph(toA, toB) {
      if (this.dispA.length !== toA.length) {
        this.dispA = toA;
        this.dispB = toB;
        this.renderChart4();
        return;
      }
      this.morph = { fromA: [...this.dispA], fromB: [...this.dispB], toA, toB, start: performance.now() };
      this.ensureAct4Loop();
    }
    renderChart4() {
      const host = this.actEls[4].querySelector("[data-chart4]");
      if (this.dispA.length === 0) {
        const snap2 = this.store.snapshot;
        host.innerHTML = `<p class="panel-note">${esc3(snap2.error ?? "\u8F93\u5165\u5F85\u5B8C\u5584")}</p>`;
        return;
      }
      const snap = this.store.snapshot;
      const W2 = window.innerWidth;
      const H2 = window.innerHeight;
      const cw = Math.max(420, Math.min(920, W2 * 0.62));
      const ch = Math.max(220, Math.min(340, H2 * 0.36));
      const evA = snap.results[0] ? seriesOf(snap.results[0], 36, "var(--od-now)").events : [];
      const evB = snap.results[1] ? seriesOf(snap.results[1], 36, "var(--od-b)").events : [];
      host.innerHTML = voyageChartSVG({
        w: cw,
        h: ch,
        months: 36,
        series: [
          { points: this.dispA, color: "var(--od-now)", events: evA },
          { points: this.dispB, color: "var(--od-b)", events: evB }
        ],
        xLabels: [1, 6, 12, 18, 24, 30, 36],
        progress: this.playMonth,
        highlight: this.crossMonth,
        aria: "36 \u4E2A\u6708\u5B58\u6B3E\u5168\u7A0B\u66F2\u7EBF"
      });
    }
    syncAct4Balloons() {
      this.actEls[4]?.querySelectorAll("[data-balloon-month]").forEach((el) => {
        const month = Number(el.dataset.balloonMonth);
        el.classList.toggle("is-reached", this.playMonth >= month - 0.15);
        el.classList.toggle("is-selected", Math.abs(this.playMonth - month) < 0.6);
      });
    }
    renderAct4Balloons(snap) {
      const host = this.actEls[4].querySelector("[data-balloons]");
      if (!snap.results[0] || !snap.results[1]) {
        host.innerHTML = "";
        return;
      }
      host.innerHTML = [12, 24, 36].map((month, idx) => {
        const a = snap.results[0].yearlySnapshots.find((s) => s.atMonth === month).savings;
        const b = snap.results[1].yearlySnapshots.find((s) => s.atMonth === month).savings;
        const gap = a - b;
        const tone = Math.abs(gap) < 500 ? "even" : gap > 0 ? "a" : "b";
        const label = tone === "even" ? "\u6253\u5E73" : `${tone.toUpperCase()} +${shortWan(Math.abs(gap))}`;
        return `<button type="button" class="sky-balloon sky-balloon-${idx} tone-${tone}" data-balloon-month="${month}" title="\u70B9\u51FB\u5B9A\u683C\u7B2C ${month} \u6708">
        ${milestoneBalloonSVG(tone)}<span class="balloon-tag"><span class="balloon-year">\u7B2C ${idx + 1} \u5E74</span><strong class="balloon-gap num">${label}</strong></span>
      </button>`;
      }).join("");
      this.syncAct4Balloons();
    }
    renderAct4(snap) {
      const act = this.actEls[4];
      const kpis = act.querySelector("[data-kpis4]");
      const finish = act.querySelector("[data-finish]");
      const reefs = act.querySelector("[data-reefs]");
      if (!snap.results[0] || !snap.results[1] || !snap.comparison) {
        kpis.innerHTML = "";
        finish.textContent = "";
        reefs.innerHTML = "";
        act.querySelector("[data-balloons]").innerHTML = "";
        this.dispA = [];
        this.dispB = [];
        this.renderChart4();
        return;
      }
      if (!kpis.querySelector("[data-final-a]")) {
        kpis.innerHTML = `<div class="final-number"><span data-final-label-a>\u822A\u7EBF A \xB7 \u4E09\u5E74\u672B</span><strong class="side-a-text num" data-final-a>\xA50</strong></div>
        <div class="final-number"><span data-final-label-b>\u822A\u7EBF B \xB7 \u4E09\u5E74\u672B</span><strong class="side-b-text num" data-final-b>\xA50</strong></div>`;
      }
      const a = snap.results[0];
      const b = snap.results[1];
      const fa = kpis.querySelector("[data-final-a]");
      const fb = kpis.querySelector("[data-final-b]");
      tweenNumber(fa, a.totals.finalSavings);
      tweenNumber(fb, b.totals.finalSavings);
      fa.classList.toggle("risk-text", a.totals.finalSavings < 0);
      fb.classList.toggle("risk-text", b.totals.finalSavings < 0);
      const gap = a.totals.finalSavings - b.totals.finalSavings;
      finish.textContent = Math.abs(gap) < 500 ? "\u4E24\u6761\u822A\u7EBF\u540C\u65F6\u5230\u6E2F\uFF0C\u5B58\u6B3E\u6CA1\u6709\u5206\u51FA\u80DC\u8D1F\u3002" : `${gap > 0 ? "\u822A\u7EBF A" : "\u822A\u7EBF B"} \u5148\u62B5\u8FBE\u66F4\u5BBD\u7684\u7EC8\u70B9\uFF0C\u591A\u7559\u4E0B ${formatIntCNY(Math.abs(gap))}\u3002`;
      const rc = snap.comparison.riskComparison;
      const { verdict } = fullDiagnosis(snap.comparison, snap.effective);
      const side = (i) => {
        const res = snap.results[i];
        const prof = i === 0 ? rc.routeA : rc.routeB;
        const cls = i === 0 ? "side-a-text" : "side-b-text";
        const broke = verdict.danger[i].broke;
        return `<div class="reef-row ${broke ? "is-broke" : ""}">
        <strong class="${cls}">\u822A\u7EBF ${i === 0 ? "A" : "B"}</strong>
        <span>\u6700\u4F4E ${formatIntCNY(res.totals.minBalance.amount)}\uFF08\u7B2C${res.totals.minBalance.atMonth}\u6708\uFF09\xB7 \u7F3A\u53E3 ${prof.negativeBalanceMonths}\u6708 \xB7 \u7A7A\u7A97 ${prof.unemploymentMonths}\u6708</span>
      </div>`;
      };
      reefs.innerHTML = side(0) + side(1);
      this.startMorph(a.months.map((m) => m.closingSavings), b.months.map((m) => m.closingSavings));
      this.renderAct4Balloons(snap);
    }
    /* ================= 第 5 幕 · 三年复盘 ================= */
    act5HTML() {
      return `<section class="act act-5" data-act="5">
      <div class="act-inner">
        <p class="act-kicker">\u7B2C 5 \u5E55 \xB7 \u4E09\u5E74\u590D\u76D8</p>
        <h2 class="act-title">\u4E09\u5E74\u5BF9\u6BD4\u7ED3\u8BBA\u4E0E\u53CD\u8D85\u6761\u4EF6</h2>
        <div class="log-duo">
          <div class="log-page">
            <h3>\u4E09\u5E74\u8D26\u672C\u603B\u89C8</h3>
            <div class="wind-notice" data-wind-notice role="status" hidden></div>
            <p class="verdict-headline" data-headline></p>
            <div data-danger></div>
            <h3 data-opp-title>\u5404\u81EA\u4F18\u52BF</h3>
            <div class="opp-duo" data-opp></div>
            <div class="stamp" data-stamp><span data-stamp-text>\u7A33\u5065\u8FDC\u822A</span><small data-stamp-name></small></div>
          </div>
          <div class="act5-right">
            <div class="catchup-card">
              <h3>\u600E\u6837\u624D\u80FD\u53CD\u8D85\uFF1F</h3>
              <p class="meta" data-cu-gap></p>
              <div class="apply-undo-bar" data-apply-undo role="status" hidden></div>
              <div data-cu-sides></div>
            </div>
            <div class="log-actions">
              <button class="primary" data-postcard type="button">${ICON_POSTCARD} \u4FDD\u5B58\u4E09\u5E74\u5BF9\u6BD4\u660E\u4FE1\u7247\uFF08PNG\uFF09</button>
              <button data-restart type="button">\u2190 \u91CD\u9009\u5267\u672C</button>
              <button data-open-drawer type="button">${ICON_SLIDERS} \u8C03\u6574\u53C2\u6570/\u4E8B\u4EF6</button>
              <button class="act5-to-finale" type="button" data-go-act="6">\u524D\u5F80\u7EC8\u7AE0\u5C0F\u7ED3 \u2192</button>
            </div>
          </div>
        </div>
      </div>
    </section>`;
    }
    wireAct5() {
      const act = this.actEls[5];
      act.querySelector("[data-restart]")?.addEventListener("click", () => this.opts.onRestart());
      act.querySelector("[data-open-drawer]")?.addEventListener("click", () => this.opts.onOpenDrawer());
      const pc = act.querySelector("[data-postcard]");
      pc.addEventListener("click", () => void this.savePostcard(pc));
      act.querySelector("[data-wind-notice]").addEventListener("click", (e) => {
        if (e.target.closest("[data-clear-wind]")) this.store.clearShocks("clear-wind");
      });
      act.querySelector("[data-apply-undo]").addEventListener("click", (e) => {
        if (!e.target.closest("[data-undo-apply]") || !this.appliedCatchUp) return;
        const prev = this.appliedCatchUp;
        this.appliedCatchUp = null;
        this.store.setBase(prev.side, prev.prevRoute, "undo-catchup");
      });
      act.querySelector("[data-cu-sides]").addEventListener("click", (e) => {
        const apply = e.target.closest("[data-apply-income]");
        if (apply) {
          const snap2 = this.store.snapshot;
          if (!snap2.comparison) return;
          const loserIdx = snap2.comparison.differences.finalSavings > 0 ? 1 : 0;
          const targetIncome = Number(apply.dataset.applyIncome);
          const updated = linkedIncomeRoute(snap2.base[loserIdx], targetIncome);
          this.appliedCatchUp = {
            side: loserIdx,
            prevRoute: clone4(snap2.base[loserIdx]),
            routeName: snap2.base[loserIdx].routeName,
            targetIncome
          };
          this.store.setBase(loserIdx, updated, "apply-catchup");
          return;
        }
        const probe = e.target.closest("[data-probe]");
        if (!probe) return;
        const snap = this.store.snapshot;
        if (probe.dataset.probe === "income-a") {
          const route = clone4(snap.base[0]);
          route.monthlyIncome += 2e3;
          this.store.setBase(0, route, "probe");
        } else if (probe.dataset.probe === "expense-b") {
          const route = clone4(snap.base[1]);
          route.monthlyExpense = Math.max(0, route.monthlyExpense - 1e3);
          this.store.setBase(1, route, "probe");
        } else if (probe.dataset.probe === "gap-a") {
          this.store.toggleShock("gap3", "A", "probe");
        }
      });
    }
    /* ================= 第 6 幕 · 彼岸停泊 ================= */
    act6HTML() {
      return `<section class="act act-6" data-act="6" aria-labelledby="closing-title">
      <div class="act-inner closing-content">
        <div class="closing-logo closing-reveal" style="--li:0">${logoSVG()}</div>
        <p class="act-kicker closing-reveal" style="--li:1">\u7B2C 6 \u5E55 \xB7 \u5F7C\u5CB8\u505C\u6CCA</p>
        <h2 class="closing-declaration" id="closing-title"><span class="nowrap closing-line" style="--li:2">\u4EBA\u751F\u6CA1\u6709\u6807\u51C6\u7B54\u6848\uFF0C</span><span class="nowrap closing-line" style="--li:3">\u4F46\u7B97\u6E05\u4EE3\u4EF7\u540E\uFF0C</span><span class="nowrap closing-line" style="--li:4">\u6BCF\u4E00\u6B65\u90FD\u662F\u4F60\u7684\u9009\u62E9\u3002</span></h2>
        <p class="closing-summary closing-reveal" style="--li:5" data-closing-summary>\u822A\u7EBF\u6B63\u5728\u7B49\u5F85\u4E00\u4EFD\u5B8C\u6574\u7684\u8D77\u70B9\u3002</p>
        <div class="closing-actions closing-reveal" style="--li:6">
          <button class="primary" data-closing-postcard type="button">${ICON_POSTCARD} \u4FDD\u5B58\u4E09\u5E74\u5BF9\u6BD4\u660E\u4FE1\u7247 PNG</button>
          <button data-closing-return type="button">\u56DE\u5230\u5E8F\u5E55</button>
          <button data-closing-ledger type="button">${ICON_SLIDERS} \u67E5\u770B 36 \u4E2A\u6708\u660E\u7EC6</button>
        </div>
        <p class="closing-footer closing-reveal" style="--li:7"><span>One Decision \xB7 \u53E6\u4E00\u6761\u822A\u7EBF</span> <span class="closing-sep" aria-hidden="true">\xB7</span> <span>\u732E\u7ED9\u6BCF\u4E00\u4E2A\u6B63\u5728\u505A\u51B3\u5B9A\u7684\u4EBA</span></p>
      </div>
    </section>`;
    }
    wireAct6() {
      const act = this.actEls[6];
      const postcard = act.querySelector("[data-closing-postcard]");
      postcard.addEventListener("click", () => void this.savePostcard(postcard));
      act.querySelector("[data-closing-return]")?.addEventListener("click", () => this.opts.onRestart());
      act.querySelector("[data-closing-ledger]")?.addEventListener("click", () => this.opts.onOpenLedger());
    }
    async savePostcard(button) {
      if (button.disabled) return;
      const original = button.innerHTML;
      button.disabled = true;
      button.classList.add("is-generating");
      button.textContent = "\u6B63\u5728\u7ED8\u5236\u53CC\u7EBF\u660E\u4FE1\u7247\u2026";
      const saved = await exportPostcard(this.store.snapshot);
      if (saved) {
        button.classList.remove("is-generating");
        button.classList.add("is-saved");
        button.textContent = "\u2713 \u5DF2\u4FDD\u5B58";
        window.setTimeout(() => {
          button.classList.remove("is-saved");
          button.innerHTML = original;
          button.disabled = false;
        }, 2e3);
      } else {
        button.classList.remove("is-generating");
        button.innerHTML = original;
        button.disabled = false;
      }
    }
    renderClosing(snap) {
      const act = this.actEls[6];
      const summary = act?.querySelector("[data-closing-summary]");
      const postcard = act?.querySelector("[data-closing-postcard]");
      if (!summary || !postcard) return;
      postcard.disabled = !snap.comparison;
      if (!snap.comparison) {
        summary.textContent = "\u822A\u7EBF\u4ECD\u5728\u7B49\u5F85\u4E00\u4EFD\u5B8C\u6574\u7684\u8D77\u70B9\u3002";
        return;
      }
      const d = snap.comparison.differences.finalSavings;
      const gap = Math.abs(d) < 500 ? "\u4E09\u5E74\u540E\uFF0C\u5B58\u6B3E\u6253\u5E73\uFF1B\u5DEE\u5F02\u7559\u5728\u98CE\u9669\u4E0E\u751F\u6D3B\u8282\u594F\u91CC\u3002" : `\u4E09\u5E74\u540E\uFF0C${d > 0 ? snap.base[0].routeName : snap.base[1].routeName} \u591A\u7559\u4E0B ${formatIntCNY(Math.abs(d))}\u3002`;
      summary.textContent = `${snap.base[0].routeName} \u4E0E ${snap.base[1].routeName} \xB7 ${gap}`;
    }
    cuSideHTML(label, s, kind, sideCls, routeName) {
      if (s.status === "even") return "";
      const sideLetter = sideCls === "side-a" ? "A" : "B";
      const ok = s.status === "ok";
      const delta = ok && s.required !== null ? kind === "income" ? s.required - s.current : s.current - s.required : 0;
      const rawMax = Math.max(s.current, s.required ?? 0, 1) * 1.12;
      const scaleMax = Math.max(5e3, Math.ceil(rawMax / 5e3) * 5e3);
      const fillPct = Math.min(100, s.current / scaleMax * 100);
      const markPct = s.required !== null ? Math.min(100, s.required / scaleMax * 100) : null;
      const value = ok && s.required !== null ? `${formatIntCNY(s.required)}<small class="good-text">${kind === "income" ? "+" : "\u2212"}${formatIntCNY(Math.abs(delta))}</small>` : s.status === "below_floor" ? `${formatIntCNY(s.required ?? 0)}<small class="risk-text">\u4F4E\u4E8E\u751F\u5B58\u5E95\u7EBF</small>` : '<span class="risk-text">\u4E0D\u53EF\u8FBE</span>';
      const required = s.required;
      const criticalLegend = required !== null ? `<span><i class="legend-critical"></i>\u4E34\u754C ${formatIntCNY(required)}</span>` : "";
      const currentLegend = `<span><i class="legend-current"></i>\u5F53\u524D ${formatIntCNY(s.current)}</span>`;
      const legends = required !== null && required < s.current ? criticalLegend + currentLegend : currentLegend + criticalLegend;
      const apply = kind === "income" && ok && required !== null ? `<button class="cu-apply-btn" type="button" data-apply-income="${required}" title="\u628A\u822A\u7EBF ${sideLetter} \u8D77\u59CB\u6708\u85AA\u8BBE\u4E3A ${formatIntCNY(required)} \u5E76\u5B9E\u65F6\u91CD\u7B97\uFF0C\u53EF\u4E00\u952E\u6062\u590D">\u8BBE\u4E3A\u822A\u7EBF ${sideLetter} \u6708\u85AA\u8BD5\u7B97 \u2192</button>` : "";
      const plainMessage = kind === "income" && ok && required !== null ? `\u628A\u300C${routeName}\u300D\u8D77\u85AA\u63D0\u5230 ${formatIntCNY(required)}\uFF08\u540E\u671F\u8C03\u85AA\u540C\u6B65\u4E0A\u6D6E\uFF09\u5373\u53EF\u8FFD\u5E73\uFF1B\u70B9\u4E0A\u65B9\u6309\u94AE\u7ACB\u5373\u6309\u6B64\u6708\u85AA\u91CD\u7B97\u3002` : s.message;
      return `<div class="cu-side ${sideCls}">
      <span class="cu-label">${label}</span>
      <div class="cu-value num">${value}${apply}</div>
      ${s.required !== null ? `<div class="cu-legend">${legends}</div>
      <div class="cu-track"><div class="cu-fill" style="width:${fillPct.toFixed(1)}%"></div><i class="cu-mark is-current" style="left:${fillPct.toFixed(1)}%"></i><i class="cu-mark" style="left:${markPct.toFixed(1)}%"></i></div>
      <div class="cu-scale"><span>\xA50</span><span>${formatIntCNY(scaleMax)}</span></div>` : ""}
      <p class="cu-msg">${esc3(plainMessage)}</p>
    </div>`;
    }
    cuReverseHTML(r, sideCls, routeName) {
      const rawMax = Math.max(r.current, r.guard, 1) * 1.12;
      const scaleMax = Math.max(5e3, Math.ceil(rawMax / 5e3) * 5e3);
      const fillPct = Math.min(100, r.current / scaleMax * 100);
      const markPct = Math.min(100, r.guard / scaleMax * 100);
      return `<div class="cu-side is-reverse ${sideCls}">
      <span class="cu-label">\u9886\u5148\u65B9\u964D\u85AA\u8B66\u6212\u7EBF</span>
      <div class="cu-value num">${formatIntCNY(r.guard)}<small class="risk-text">\u964D\u81F3\u6B64\u7EBF\u4EE5\u4E0B\u5C06\u88AB\u53CD\u8D85</small></div>
      <div class="cu-legend"><span><i class="legend-critical"></i>\u4E34\u754C ${formatIntCNY(r.guard)}</span><span><i class="legend-current"></i>\u5F53\u524D ${formatIntCNY(r.current)}</span></div>
      <div class="cu-track"><div class="cu-fill" style="width:${fillPct.toFixed(1)}%"></div><i class="cu-mark is-current" style="left:${fillPct.toFixed(1)}%"></i><i class="cu-mark is-risk" style="left:${markPct.toFixed(1)}%"></i></div>
      <div class="cu-scale"><span>\xA50</span><span>${formatIntCNY(scaleMax)}</span></div>
      <p class="cu-msg">\u300C${esc3(routeName)}\u300D\u8D77\u85AA\u8DCC\u7834 ${formatIntCNY(r.guard)} \u5C06\u88AB\u53CD\u8D85</p>
    </div>`;
    }
    tieBreakHTML(snap) {
      const gapActive = this.store.isShockActive("gap3", "A");
      return `<div class="tie-break">
      <h4>\u8BD5\u7740\u6253\u7834\u50F5\u5C40</h4>
      <p class="tie-break-copy">\u70B9\u4E00\u9879\u5C0F\u53D8\u91CF\uFF0C\u8BA9\u771F\u5B9E\u8D26\u672C\u7EE7\u7EED\u56DE\u7B54\u3002</p>
      <div class="probe-list">
        <button class="probe-button side-a" data-probe="income-a" type="button"><strong>\u5982\u679C\u822A\u7EBF A \u6708\u85AA\u591A \xA52,000</strong><span>\u2192</span></button>
        <button class="probe-button side-b" data-probe="expense-b" type="button"><strong>\u5982\u679C\u822A\u7EBF B \u6BCF\u6708\u7701\u4E0B \xA51,000</strong><span>\u2192</span></button>
        <button class="probe-button probe-risk" data-probe="gap-a" type="button" aria-pressed="${gapActive}"><strong>\u7ED9\u822A\u7EBF A \u4E00\u6B21 3 \u4E2A\u6708\u7A7A\u7A97</strong><span>${gapActive ? "\u64A4\u9500 \xD7" : "\u2192"}</span></button>
      </div>
    </div>`;
    }
    renderAct5(snap) {
      const act = this.actEls[5];
      const headline = act.querySelector("[data-headline]");
      const danger = act.querySelector("[data-danger]");
      const oppTitle = act.querySelector("[data-opp-title]");
      const opp = act.querySelector("[data-opp]");
      const cuGap = act.querySelector("[data-cu-gap]");
      const cuSides = act.querySelector("[data-cu-sides]");
      const undoApply = act.querySelector("[data-apply-undo]");
      const stampText = act.querySelector("[data-stamp-text]");
      const stampName = act.querySelector("[data-stamp-name]");
      const pc = act.querySelector("[data-postcard]");
      const notice = act.querySelector("[data-wind-notice]");
      const windSummary = activeShockSummary(snap.shocks, snap.swan);
      if (this.appliedCatchUp) {
        undoApply.hidden = false;
        undoApply.innerHTML = `<span>\u5DF2\u4E34\u65F6\u5C06\u822A\u7EBF ${this.appliedCatchUp.side === 0 ? "A" : "B"} \u8D77\u85AA\u8BBE\u4E3A ${formatIntCNY(this.appliedCatchUp.targetIncome)} \u91CD\u7B97</span><button type="button" data-undo-apply>\u21BA \u6062\u590D\u539F\u6708\u85AA</button>`;
      } else {
        undoApply.hidden = true;
        undoApply.innerHTML = "";
      }
      notice.hidden = !windSummary;
      notice.innerHTML = windSummary ? `<span>\u5DF2\u8BA1\u5165\u98CE\u5411\u6D4B\u8BD5\uFF1A${esc3(windSummary)}</span><button type="button" data-clear-wind aria-label="\u6062\u590D\u57FA\u51C6\u5BF9\u6BD4">\xD7 \u6062\u590D\u57FA\u51C6\u5BF9\u6BD4</button>` : "";
      if (!snap.comparison) {
        headline.textContent = snap.error ?? "\u8F93\u5165\u5F85\u5B8C\u5584\u2026";
        danger.innerHTML = "";
        opp.innerHTML = "";
        cuGap.textContent = "";
        cuSides.innerHTML = "";
        pc.disabled = true;
        return;
      }
      pc.disabled = false;
      const { verdict, catchUp } = fullDiagnosis(snap.comparison, snap.effective);
      const absDiff = Math.abs(snap.comparison.differences.finalSavings);
      const even = absDiff < 500;
      headline.textContent = even ? `\u4E24\u6761\u822A\u7EBF\u4E09\u5E74\u672B\u5B58\u6B3E\u6253\u5E73\uFF08\u5DEE\u989D ${formatIntCNY(absDiff)}\uFF09\uFF0C\u80DC\u8D1F\u5728\u98CE\u9669\u4E0E\u751F\u6D3B\u8282\u594F\u3002` : verdict.headline;
      stampText.textContent = verdict.stamp;
      stampName.textContent = verdict.winnerName;
      const cashLines = snap.results.map((result, side) => {
        if (!result) return "";
        const min = result.totals.minBalance;
        return `${side === 0 ? "A" : "B"} ${formatIntCNY(min.amount)}\uFF08\u7B2C${min.atMonth}\u6708\uFF09`;
      }).filter(Boolean);
      const breakLines = snap.results.flatMap((result, side) => {
        if (!result) return [];
        const first = result.months.find((month) => month.closingSavings < 0);
        if (!first) return [];
        const worst = result.months.reduce((low, month) => month.closingSavings < low.closingSavings ? month : low, first);
        return [`${side === 0 ? "A" : "B"} \u7B2C${first.month}\u6708\u65AD\u88C2 \xB7 \u7F3A\u53E3 ${formatIntCNY(Math.abs(worst.closingSavings))}\uFF08\u7B2C${worst.month}\u6708\uFF09`];
      });
      danger.innerHTML = `<p class="danger-item ${breakLines.length ? "is-broke" : ""}">\u73B0\u91D1\u5E95\u7EBF\uFF1A${cashLines.join(" \xB7 ")}${breakLines.length ? `\uFF1B${breakLines.join("\uFF1B")}` : " \xB7 \u5168\u7A0B\u672A\u65AD\u88C2"}</p>`;
      const winCol = (name, gained, cls) => `
      <div class="opp-col">
        <h4 class="${cls}">${esc3(name)}</h4>
        <ul>${gained.slice(0, 3).map((g) => `<li>${esc3(g)}</li>`).join("")}</ul>
      </div>`;
      oppTitle.textContent = "\u5404\u81EA\u4F18\u52BF";
      opp.innerHTML = even ? [0, 1].map((side) => {
        const base = snap.base[side];
        const result = snap.results[side];
        return `<div class="opp-col">
          <h4 class="${side === 0 ? "side-a" : "side-b"}-text">${esc3(base.routeName ?? `\u822A\u7EBF ${side === 0 ? "A" : "B"}`)}</h4>
          <p class="ledger-events">\u73B0\u91D1\u5E95\u7EBF ${formatIntCNY(result.totals.minBalance.amount)}</p>
          <p class="ledger-events">\u6BCF\u6708\u751F\u6D3B\u652F\u51FA ${formatIntCNY(base.monthlyExpense ?? 0)}</p>
        </div>`;
      }).join("") : winCol(`A \xB7 ${snap.base[0].routeName}`, verdict.opportunity.a.gained, "side-a-text") + winCol(`B \xB7 ${snap.base[1].routeName}`, verdict.opportunity.b.gained, "side-b-text");
      if (!catchUp) {
        cuGap.textContent = "";
        cuSides.innerHTML = "";
        return;
      }
      cuGap.textContent = catchUp.status === "even" ? "\u4E24\u8239\u4E09\u5E74\u672B\u5B58\u6B3E\u5DEE\u989D\u4E0D\u8DB3 \xA5500" : `\u843D\u540E\u65B9\u53CD\u8D85\u6761\u4EF6\uFF08\u5DEE\u989D ${formatIntCNY(Math.abs(catchUp.gap))}\uFF09`;
      const loserCls = snap.comparison.differences.finalSavings > 0 ? "side-b" : "side-a";
      const winnerCls = loserCls === "side-b" ? "side-a" : "side-b";
      const secondLever = catchUp.reverse ? this.cuReverseHTML(catchUp.reverse, winnerCls, snap.base[winnerCls === "side-a" ? 0 : 1].routeName) : this.cuSideHTML("\u6BCF\u6708\u652F\u51FA\u9700\u538B\u5230", catchUp.expense, "expense", loserCls, snap.base[loserCls === "side-a" ? 0 : 1].routeName);
      cuSides.innerHTML = catchUp.status === "even" ? `<p class="cu-msg good-text">\u65D7\u9F13\u76F8\u5F53\uFF0C\u65E0\u9700\u8FFD\u8D76\uFF1B\u80DC\u8D1F\u5728\u98CE\u9669\u4E0E\u751F\u6D3B\u8282\u594F\u3002</p>${this.tieBreakHTML(snap)}` : this.cuSideHTML("\u52A0\u85AA\u8FFD\u5E73\u7EBF", catchUp.income, "income", loserCls, snap.base[loserCls === "side-a" ? 0 : 1].routeName) + secondLever;
    }
    /* ================= 动态渲染 / 场景同步 / 美术锚定 ================= */
    renderDynamic(snap, source) {
      const preview = this.actEls[1].querySelector("[data-preview]");
      const previewWrap = this.actEls[1].querySelector("[data-preview-wrap]");
      const previewWarning = this.actEls[1].querySelector("[data-preview-warning]");
      const nets = [0, 1].map((side) => {
        const res = snap.results[side];
        return res ? Math.round((res.months[11].closingSavings - (snap.base[side]?.initialSavings ?? 0)) / 12) : 0;
      });
      const short = snap.results.every(Boolean) && nets.some((net) => net < 0);
      preview.innerHTML = [0, 1].map((side) => `<span data-preview-net="${nets[side]}" class="${nets[side] < 0 ? "risk-text" : ""}">${side === 0 ? "A" : "B"} ${formatIntCNY(nets[side])}</span>`).join(" \xB7 ");
      preview.classList.remove("risk-text");
      previewWrap.classList.toggle("is-short", short);
      previewWarning.hidden = !short;
      if (short) {
        const sides = nets.map((net, side) => net < 0 ? side === 0 ? "A" : "B" : "").filter(Boolean).join(" \u4E0E ");
        preview.title = `\u822A\u7EBF ${sides} \u9996\u5E74\u6708\u5747\u51C0\u589E\u4E3A\u8D1F\uFF0C\u5148\u8C03\u6574\u6536\u5165\u6216\u5F00\u652F\u518D\u542F\u822A\u3002`;
      } else preview.title = "\u6309\u9996\u5E74\u771F\u5B9E\u8D26\u672C\u8BA1\u7B97\uFF0C\u5305\u542B\u9884\u7F6E\u4E8B\u4EF6\u3001\u5E74\u7EC8\u5956\u4E0E\u8D44\u91D1\u5229\u606F\u3002";
      for (const side of [0, 1]) {
        const route = snap.base[side];
        const events = route.lifeEvents ?? [];
        const peek = this.actEls[1].querySelector(`[data-card-events="${side}"]`);
        const summary = `${events.length ? "\u542B" : "\u6682\u65E0"} ${events.length} \u4E2A\u9884\u8BBE\u8282\u70B9 \xB7 \u5E74\u7EC8 ${route.annualBonusMonths ?? 0} \u85AA \xB7 \u7406\u8D22 ${Math.round((route.savingsYieldRate ?? 0) * 1e3) / 10}%`;
        const editLabel = events.length ? "\u67E5\u770B/\u4FEE\u6539 \u2197" : "\u6DFB\u52A0\u8282\u70B9 \u2197";
        peek.innerHTML = `<div><span>${summary}</span></div><button type="button" class="peek-edit-btn" data-open-drawer-side="${side}">${editLabel}</button>`;
      }
      this.renderChart2(snap);
      this.renderKpis2(snap);
      this.renderLedger(snap);
      this.renderAct3(snap, source);
      this.renderAct4(snap);
      this.renderAct5(snap);
      this.renderClosing(snap);
      this.renderArt();
      this.syncScene(snap);
    }
    buildSeaData(snap) {
      const waiting = "\u5B8C\u5584\u53C2\u6570\u540E\uFF0C\u8FD9\u91CC\u4F1A\u51FA\u73B0\u771F\u5B9E\u8D26\u672C\u3002";
      const a = snap.results[0];
      const b = snap.results[1];
      if (!a || !b) {
        return {
          bottles: [waiting, waiting, waiting, waiting],
          buoys: [12, 24, 36].map((month) => ({ month, text: `\u7B2C ${month} \u6708 \xB7 \u7B49\u5F85\u6709\u6548\u53C2\u6570` }))
        };
      }
      const lowerRes = a.totals.minBalance.amount <= b.totals.minBalance.amount ? a : b;
      const lowerSide = lowerRes === a ? 0 : 1;
      const lower = { ...lowerRes.totals.minBalance, name: snap.base[lowerSide].routeName };
      const firstYear = [a, b].map((r) => r.months.slice(0, 12));
      const income = firstYear.map((months) => months.reduce((sum, m) => sum + m.effectiveIncome, 0));
      const expense = firstYear.map((months) => months.reduce((sum, m) => sum + m.livingExpense + m.extraExpense, 0));
      let swing = { side: 0, month: 13, amount: 0 };
      for (const side of [0, 1]) {
        for (const m of snap.results[side].months.slice(12, 24)) {
          const net = m.effectiveIncome - m.livingExpense - m.extraExpense;
          if (Math.abs(net) > Math.abs(swing.amount)) swing = { side, month: m.month, amount: net };
        }
      }
      const buffer = lowerRes.safetyBufferMonths === null ? "\u5DF2\u51FA\u73B0\u8D44\u91D1\u7F3A\u53E3" : `${round1(lowerRes.safetyBufferMonths)} \u4E2A\u6708`;
      return {
        bottles: [
          `\u8D77\u8DD1\u7EBF \xB7 A \u5B58\u6B3E ${formatIntCNY(a.months[0].closingSavings)} / B \u5B58\u6B3E ${formatIntCNY(b.months[0].closingSavings)}`,
          `\u9996\u5E74\u8D26\u672C \xB7 \u7D2F\u8BA1\u6536\u5165 ${formatIntCNY(income[0])} / ${formatIntCNY(income[1])} \xB7 \u7D2F\u8BA1\u652F\u51FA ${formatIntCNY(expense[0])} / ${formatIntCNY(expense[1])}`,
          `\u4E2D\u671F\u6700\u5927\u53D8\u6570 \xB7 ${swing.side === 0 ? "A" : "B"} \u7B2C ${swing.month} \u6708\u51C0\u73B0\u91D1\u6D41 ${formatIntCNY(swing.amount)}`,
          `\u98CE\u9669\u4E0E\u7F13\u51B2 \xB7 ${lower.name} \u6700\u4F4E ${formatIntCNY(lower.amount)}\uFF08\u7B2C ${lower.atMonth} \u6708\uFF09\xB7 \u5B89\u5168\u7F13\u51B2 ${buffer}`
        ],
        buoys: [12, 24, 36].map((month) => ({
          month,
          text: `\u7B2C ${month} \u6708 \xB7 A ${formatIntCNY(a.months[month - 1].closingSavings)} / B ${formatIntCNY(b.months[month - 1].closingSavings)}`
        }))
      };
    }
    /** 数据天气 + 小船探查数据 + 连续月份资产序列 + 海面生态。 */
    syncScene(snap) {
      this.opts.onShockLevel?.(Math.min(4, snap.shocks.length + (snap.swan ? 1 : 0)));
      const deficit = snap.results.some((r) => r !== null && r.months.some((m) => m.closingSavings < 0));
      this.opts.onStorm(deficit);
      const month = CHAPTER_MONTH[this.chapter] ?? 36;
      const savings = [
        snap.results[0]?.months[month - 1]?.closingSavings ?? 0,
        snap.results[1]?.months[month - 1]?.closingSavings ?? 0
      ];
      const series = [
        snap.results[0]?.months.map((m) => m.closingSavings) ?? Array(36).fill(0),
        snap.results[1]?.months.map((m) => m.closingSavings) ?? Array(36).fill(0)
      ];
      this.opts.onBoatData([snap.base[0].routeName, snap.base[1].routeName], savings, series);
      this.opts.onSeaData(this.buildSeaData(snap));
    }
    onChapter(i) {
      this.chapter = i;
      if (i === 5) {
        const stamp = this.actEls[5].querySelector("[data-stamp]");
        stamp.classList.remove("is-stamped");
        void stamp.offsetWidth;
        stamp.classList.add("is-stamped");
      }
      if (i === 4) this.startAct4AutoPlay();
      if (i !== 4 && (this.playing || this.playMonth < 36)) {
        this.playing = false;
        this.playMonth = 36;
        this.updatePlayUI();
        this.renderChart4();
        this.opts.onRace(null, 0, 0);
      }
      this.syncScene(this.store.snapshot);
    }
    /** 仅重建视口相关的图表，海岸与海面由独立视差层持有。 */
    renderArt() {
      if (window.innerWidth <= 900) return;
      this.renderChart2(this.store.snapshot);
      this.renderChart4();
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
    document.documentElement.classList.add("js");
    if ("scrollRestoration" in history) history.scrollRestoration = "manual";
    window.scrollTo(0, 0);
    document.body.insertAdjacentHTML("afterbegin", sharedDefs());
    const presets = buildPresets();
    const store = new VoyageStore(presets[0].routes);
    const container = document.getElementById("voyage");
    const mid = container.querySelector(".layer-mid");
    let themeMode = "auto";
    let currentNight = false;
    let voyageRef = null;
    const drawer = new Drawer(store);
    const acts = new Acts(mid, store, presets, {
      onStart: () => voyageRef?.goTo(1),
      onNext: () => voyageRef?.goTo(2),
      onOpenDrawer: (side, tab) => drawer.open(side, tab),
      onOpenLedger: () => {
        const tab = document.querySelector('.drawer [data-tab="3"]');
        tab?.click();
        drawer.open();
      },
      onRestart: () => voyageRef?.goTo(0),
      onJump: (i) => voyageRef?.goTo(i),
      onStorm: (on) => voyageRef?.setStorm(on),
      onBoatData: (names, savings, series) => voyageRef?.setBoatData(names, savings, series),
      onSeaData: (data) => voyageRef?.setSeaData(data),
      onRace: (m, a, b) => voyageRef?.setRace(m, a, b),
      onShockLevel: (n) => voyageRef?.setShockLevel(n),
      onSwanPulse: () => voyageRef?.pulseBlackSwan()
    });
    function applyDocumentTheme(night, mode) {
      currentNight = night;
      document.documentElement.dataset.theme = night ? "night" : "paper";
      nav.setTheme(night, mode);
    }
    const nav = new Nav({
      onToggleTheme: () => {
        const apply = () => {
          const nextNight = !currentNight;
          themeMode = nextNight ? "night" : "paper";
          applyDocumentTheme(nextNight, themeMode);
          voyageRef?.setThemeMode(themeMode);
        };
        if (document.startViewTransition && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
          document.startViewTransition(apply);
        } else {
          apply();
        }
      },
      onOpenDrawer: () => drawer.toggle(),
      onJump: (i) => voyageRef?.goTo(i),
      onReset: () => {
        store.reset("reset");
        themeMode = "auto";
        voyageRef?.setThemeMode("auto");
        voyageRef?.goTo(0);
      }
    });
    store.subscribe(() => nav.setDirty(store.isDirty));
    nav.setDirty(store.isDirty);
    const voyage = new Voyage(container, {
      onChapter: (i) => {
        nav.setChapter(i);
        acts.onChapter(i);
      },
      onProgress: (p) => nav.setProgress(p),
      onJump: (i) => voyage.goTo(i),
      onAutoTheme: (isNight) => {
        if (themeMode === "auto") applyDocumentTheme(isNight, "auto");
      },
      isDrawerOpen: () => drawer.isOpen
    });
    voyageRef = voyage;
    voyage.setThemeMode("auto");
    nav.setChapter(0);
    nav.setProgress(0);
    acts.syncScene(store.snapshot);
    acts.renderClosing(store.snapshot);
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
