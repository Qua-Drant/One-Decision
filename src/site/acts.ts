/**
 * 六幕航海内容：全部数字来自真实引擎实时重算。
 * 第 0 幕选择起点 / 第 1 幕快捷变量 / 第 2 幕交互账本 / 第 3 幕信号旗甲板 / 第 4 幕播放竞速与曲线形变 / 第 5 幕判决书与临界点。
 */
import type { VoyageStore, Side, VoyageSnapshot } from './store';
import type { Preset } from './presets';
import { fullDiagnosis, adaptRouteInput, formatIntCNY, activeShockSummary, SHOCKS, type ShockTarget, type CatchUpSide, type ReverseGuard } from './analysis';
import { round1 } from './engine-api';
import {
  mastSVG, voyageChartSVG,
  CHART_PAD, type ChartSeries, type SeaEcologyData,
} from './art';
import { exportPostcard } from './postcard';
import type { RouteInput, RouteResult, LifeEvent } from '../types';

function esc(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

/** 引擎面向开发者的括号备注（如「（超出第 36 月部分截断）」）不进入展示文案。 */
function cleanSummary(s: string): string {
  return s.replace(/（[^）]*(?:截断|调试|开发备注)[^）]*）/g, '').replace(/\.00(?=\D|$)/g, '').trim();
}

/** 滑块已选进度：轨道左侧用本侧色线性渐变填充。 */
function paintSlider(range: HTMLInputElement): void {
  const min = Number(range.min);
  const max = Number(range.max);
  const pct = max > min ? ((Number(range.value) - min) / (max - min)) * 100 : 0;
  range.style.setProperty('--sl-pct', `${Math.min(100, Math.max(0, pct)).toFixed(2)}%`);
}

function clone<T>(x: T): T {
  return JSON.parse(JSON.stringify(x)) as T;
}

/** 15×15 细线图标：stroke 1.5 / currentColor，替代系统原生 Emoji。 */
const ICON = 'width="15" height="15" viewBox="0 0 15 15" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"';
const ICON_DICE = `<svg ${ICON}><rect x="1.25" y="1.25" width="12.5" height="12.5" rx="2.5"/><circle cx="5" cy="5" r="1" fill="currentColor" stroke="none"/><circle cx="10" cy="5" r="1" fill="currentColor" stroke="none"/><circle cx="7.5" cy="7.5" r="1" fill="currentColor" stroke="none"/><circle cx="5" cy="10" r="1" fill="currentColor" stroke="none"/><circle cx="10" cy="10" r="1" fill="currentColor" stroke="none"/></svg>`;
const ICON_POSTCARD = `<svg ${ICON}><rect x="1.25" y="1.25" width="12.5" height="12.5" rx="1.5"/><path d="M7.5 4v4.5"/><path d="M5.4 6.6l2.1 2.1 2.1-2.1"/><path d="M4.2 11h6.6"/></svg>`;
const ICON_SLIDERS = `<svg ${ICON}><path d="M2 4.5h11"/><path d="M2 10.5h11"/><circle cx="5.5" cy="4.5" r="1.7" fill="var(--od-paper)"/><circle cx="9.5" cy="10.5" r="1.7" fill="var(--od-paper)"/></svg>`;
const ICON_STORM = `<svg ${ICON}><path d="M8.6 1.5L3.6 8h3.1l-1.1 5.5L10.6 7H7.5l1.1-5.5z"/></svg>`;

export interface ActsOpts {
  onStart(): void;
  onNext(): void;
  onOpenDrawer(): void;
  onRestart(): void;
  onStorm(on: boolean): void;
  onBoatData(names: [string, string], savings: [number, number], series: [number[], number[]]): void;
  onSeaData(data: SeaEcologyData): void;
  onRace(month: number | null, a: number, b: number): void;
}

interface SliderDef {
  key: 'initialSavings' | 'monthlyIncome' | 'monthlyExpense' | 'incomeGrowthRate';
  label: string;
  min: number;
  max: number;
  step: number;
  percent?: boolean;
}

const SLIDERS: SliderDef[] = [
  { key: 'initialSavings', label: '初始存款 ¥', min: 0, max: 500_000, step: 1000 },
  { key: 'monthlyIncome', label: '税后月薪 ¥', min: 0, max: 60_000, step: 500 },
  { key: 'monthlyExpense', label: '每月支出 ¥', min: 0, max: 40_000, step: 250 },
  { key: 'incomeGrowthRate', label: '年薪涨幅 %', min: -20, max: 30, step: 0.5, percent: true },
];

const CHIPS: Array<{ id: string; label: string; make: (r: RouteInput) => LifeEvent }> = [
  {
    id: 'chip-raise12',
    label: '+ 第12月涨薪15%',
    make: (r) => ({
      eventId: 'chip-raise12', eventType: 'pay_raise', month: 12,
      title: '第 12 月涨薪 15%', description: '快捷变量：按当前月薪上调 15%。',
      financialImpact: { kind: 'income_change', newMonthlyIncome: Math.round(r.monthlyIncome * 1.15) },
    }),
  },
  {
    id: 'chip-gap2',
    label: '+ 遭遇2月空窗',
    make: () => ({
      eventId: 'chip-gap2', eventType: 'unemployment', month: 10,
      title: '遭遇 2 个月空窗', description: '快捷变量：第 10–11 月收入归零。',
      financialImpact: { kind: 'income_pause', durationMonths: 2 },
    }),
  },
  {
    id: 'chip-spend30k',
    label: '+ 大额支出¥3万',
    make: () => ({
      eventId: 'chip-spend30k', eventType: 'major_purchase', month: 20,
      title: '大额支出 ¥30,000', description: '快捷变量：第 20 月一次性支出。',
      financialImpact: { kind: 'one_time_expense', amount: 30_000 },
    }),
  },
];

const FLAGS: Array<{ id: string; label: string; sub: string }> = [
  { id: 'freeze', label: '薪资停涨', sub: '涨幅归零' },
  { id: 'cost25', label: '开支 +25%', sub: '×1.25 每月' },
  { id: 'hit30k', label: '突发医疗', sub: '−3万·第16月' },
  { id: 'gap3', label: '求职空窗', sub: '3月·第15–17月' },
];

const CHAPTER_MONTH = [1, 1, 12, 24, 36, 36];

function seriesOf(res: RouteResult, months: number, color: string): ChartSeries {
  return {
    points: res.months.slice(0, months).map((m) => m.closingSavings),
    color,
    events: [...new Set(res.eventTimeline.filter((e) => e.month <= months).map((e) => e.month))],
  };
}

function minOfRange(res: RouteResult, from: number, to: number): { amount: number; atMonth: number } {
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

function easeOutCubic(t: number): number {
  return 1 - Math.pow(1 - t, 3);
}

export class Acts {
  private mid: HTMLElement;
  private store: VoyageStore;
  private presets: Preset[];
  private opts: ActsOpts;
  private actEls: HTMLElement[] = [];
  private activePreset = 'campus';
  private chapter = 0;

  private act2Pinned = 12;
  private act2Hover: number | null = null;

  private act3Target: ShockTarget = 'A';
  private prevY2: [number, number] | null = null;

  private dispA: number[] = [];
  private dispB: number[] = [];
  private morph: { fromA: number[]; fromB: number[]; toA: number[]; toB: number[]; start: number } | null = null;
  private playing = false;
  private speed: 1 | 2 = 1;
  private playMonth = 36;
  private act4Raf = 0;
  private act4LastT = 0;
  private crossMonth: number | null = null;

  constructor(mid: HTMLElement, store: VoyageStore, presets: Preset[], opts: ActsOpts) {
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
      ${this.act5HTML()}`;
    this.actEls = Array.from(mid.querySelectorAll('.act')) as HTMLElement[];
    this.wireAct0();
    this.wireAct1();
    this.wireAct2();
    this.wireAct3();
    this.wireAct4();
    this.wireAct5();
    store.subscribe((snap, source) => {
      this.syncCards(snap);
      if (source === 'preset' || source === 'reset' || source === 'launch') this.markPreset(this.activePreset);
      this.renderDynamic(snap, source);
    });
    this.renderDynamic(store.snapshot, 'init');
  }

  /* ================= 第 0 幕 · 纯净启航序幕 ================= */

  private act0HTML(): string {
    const motifs = [
      ['M4 36C28 8 48 44 76 18S126 10 152 28S196 38 236 10', 'M4 40C34 42 52 18 82 28S130 44 158 22S202 12 236 26'],
      ['M4 14C34 40 58 10 88 28S132 42 160 18S202 36 236 20', 'M4 34C30 18 54 42 82 24S128 12 156 34S202 42 236 16'],
      ['M4 30C26 12 54 44 82 22S126 38 154 14S202 28 236 12', 'M4 18C32 38 58 14 86 34S130 18 158 36S204 20 236 30'],
      ['M4 34C42 34 42 12 82 12S122 36 162 36S202 12 236 12', 'M4 20C42 20 42 38 82 38S122 14 162 14S202 38 236 38'],
    ];
    return `<section class="act act-0" data-act="0">
      <div class="act-inner">
        <h1 class="act-title">如果人生可以并排航行</h1>
        <p class="act-lede">选一个与你相近的起点，或从空白开始。接下来的 36 个月，让真实账本替你推演。</p>
        <div class="launch-grid" role="group" aria-label="选择起航场景">
          ${this.presets.map((p, i) => {
            const title = p.id === 'custom' ? '自定义我的人生' : p.label;
            const sub = p.id === 'custom' ? '从两条空白航线开始' : p.tagline;
            return `<button class="launch-card" data-launch-preset="${p.id}" type="button" aria-pressed="false">
              <svg class="launch-card-route" viewBox="0 0 240 50" fill="none" aria-hidden="true">
                <path d="${motifs[i]![0]}" stroke="var(--od-now)" stroke-width="1.15" stroke-linecap="round"/>
                <path d="${motifs[i]![1]}" stroke="var(--od-b)" stroke-width="1.15" stroke-linecap="round" stroke-dasharray="4 4"/>
                <circle cx="4" cy="${i % 2 === 0 ? 36 : 14}" r="2.4" fill="var(--od-now)"/>
                <circle cx="236" cy="${i % 2 === 0 ? 10 : 20}" r="2.4" fill="var(--od-b)"/>
              </svg>
              <span class="launch-card-title">${esc(title)}</span>
              <span class="launch-card-sub">${esc(sub)}</span>
              <span class="launch-card-routes"><span><i class="route-a-dot"></i>A · ${esc(p.routes[0].routeName)}</span><span><i class="route-b-dot"></i>B · ${esc(p.routes[1].routeName)}</span></span>
            </button>`;
          }).join('')}
        </div>
        <div class="launch-actions"><button class="primary launch-start" data-launch type="button">选好了，向右启航 →</button></div>
        <div class="launch-hint" data-launch-hint>
          <svg width="18" height="22" viewBox="0 0 18 22" fill="none" stroke="currentColor" stroke-width="1.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 2v16M4 13l5 5 5-5"/></svg>
          <span>向下滑动滚轮 · 向右展开航程 →</span>
        </div>
      </div>
    </section>`;
  }

  private wireAct0(): void {
    const act = this.actEls[0]!;
    act.querySelectorAll<HTMLElement>('[data-launch-preset]').forEach((b) => {
      b.addEventListener('click', () => {
        const p = this.presets.find((x) => x.id === b.dataset.launchPreset);
        if (!p) return;
        this.activePreset = p.id;
        this.store.applyPreset(p.routes, 'launch');
        this.markPreset(p.id);
      });
    });
    act.querySelector('[data-launch]')?.addEventListener('click', () => this.opts.onStart());
    const hint = act.querySelector('[data-launch-hint]') as HTMLElement;
    window.addEventListener('scroll', () => hint.classList.toggle('is-gone', window.scrollY > 36), { passive: true });
    this.markPreset(this.activePreset);
  }

  /* ================= 第 1 幕 · 设定起点 ================= */

  private cardHTML(side: Side): string {
    const r = this.store.snapshot.base[side];
    return `<div class="journal-card side-${side === 0 ? 'a' : 'b'}" data-card="${side}">
      <div class="journal-head">
        <span class="journal-tag">航线 ${side === 0 ? 'A' : 'B'}</span>
        <input class="j-name" data-f="routeName" type="text" value="${esc(r.routeName)}" aria-label="路线名称">
        <input class="j-city" data-f="city" type="text" value="${esc(r.city)}" aria-label="城市">
      </div>
      <div class="slider-grid">
        ${SLIDERS.map((s) => {
          const raw = s.percent ? Math.round(r[s.key] * 1000) / 10 : r[s.key];
          const sliderV = Math.min(s.max, Math.max(s.min, raw));
          return `<div class="slider-cell">
            <label>${s.label}</label>
            <div class="slider-line">
              <input type="range" data-s="${s.key}" min="${s.min}" max="${s.max}" step="${s.step}" value="${sliderV}" aria-label="${s.label}滑杆">
              <input type="number" data-n="${s.key}" step="any" value="${raw}" aria-label="${s.label}数值">
            </div>
          </div>`;
        }).join('')}
      </div>
      <div class="chip-row" role="group" aria-label="快捷变量">
        ${CHIPS.map((c) => `<button class="chip" data-chip="${c.id}" type="button" aria-pressed="false">${c.label}</button>`).join('')}
      </div>
    </div>`;
  }

  private act1HTML(): string {
    return `<section class="act act-1" data-act="1">
      <div class="act-inner">
        <p class="act-kicker">第 1 幕 · 设定起点</p>
        <h1 class="act-title">两条航线，一场 36 个月的平行人生</h1>
        <p class="act-lede">填入你的真实数字，真实引擎逐月推演收入、支出、人生事件与资金缺口——不估概率，只算账。</p>
        <p class="act-subguide">先选剧本或直接改数字；下方实时预演会立即回应，不必一次填完。</p>
        <div class="trust-badges">
          <span>◈ 100% 纯前端本地计算</span><span>◈ 免登录 · 免 API · 无后端</span><span>◈ 刷新即清空 · 数据不出浏览器</span>
        </div>
        <div class="preset-row" role="group" aria-label="一键剧本模板">
          ${this.presets.map((p) => `<button class="preset-chip" data-preset="${p.id}" type="button" title="${esc(p.tagline)}">${esc(p.label)}</button>`).join('')}
        </div>
        <div class="journal-duo">${this.cardHTML(0)}${this.cardHTML(1)}</div>
        <div class="preview-strip">
          <span class="preview-text" data-preview>…</span>
          <button class="primary" data-start type="button">开始 36 个月实景航行 →</button>
        </div>
        <div class="sail-guide" data-hint>滚动滚轮 · 或按 → 键向右扬帆 <span class="guide-arrow" aria-hidden="true">→</span></div>
      </div>
    </section>`;
  }

  private wireAct1(): void {
    const act = this.actEls[1]!;
    act.querySelectorAll<HTMLElement>('[data-preset]').forEach((b) => {
      b.addEventListener('click', () => {
        const p = this.presets.find((x) => x.id === b.dataset.preset);
        if (!p) return;
        this.activePreset = p.id;
        this.store.applyPreset(p.routes, 'preset');
        this.markPreset(p.id);
      });
    });
    this.markPreset(this.activePreset);

    act.querySelectorAll<HTMLElement>('[data-card]').forEach((card) => {
      const side = Number(card.dataset.card) as Side;
      card.querySelectorAll<HTMLInputElement>('input[data-f]').forEach((input) => {
        input.addEventListener('input', () => this.commitField(side, { [input.dataset.f!]: input.value }));
      });
      for (const s of SLIDERS) {
        const range = card.querySelector<HTMLInputElement>(`[data-s="${s.key}"]`)!;
        const num = card.querySelector<HTMLInputElement>(`[data-n="${s.key}"]`)!;
        const push = (rawStr: string, from: 'range' | 'num') => {
          const n = Number(rawStr);
          if (!Number.isFinite(n)) return;
          if (from === 'range') num.value = rawStr;
          else range.value = String(Math.min(s.max, Math.max(s.min, n)));
          paintSlider(range);
          this.commitField(side, { [s.key]: s.percent ? n / 100 : n });
        };
        range.addEventListener('input', () => push(range.value, 'range'));
        num.addEventListener('input', () => push(num.value, 'num'));
      }
      card.querySelectorAll<HTMLElement>('[data-chip]').forEach((chip) => {
        chip.addEventListener('click', () => this.toggleChip(side, chip.dataset.chip!));
      });
    });

    act.querySelector('[data-start]')?.addEventListener('click', () => this.opts.onNext());
    act.querySelectorAll<HTMLInputElement>('.slider-line input[type="range"]').forEach(paintSlider);
    const hint = act.querySelector('[data-hint]') as HTMLElement;
    window.addEventListener('scroll', () => hint.classList.toggle('is-gone', window.scrollY > 60), { passive: true });
  }

  private toggleChip(side: Side, id: string): void {
    const def = CHIPS.find((c) => c.id === id);
    if (!def) return;
    const route = clone(this.store.snapshot.base[side]);
    const events = (route.lifeEvents ?? []).filter((e) => e.eventId !== id);
    if (events.length === (route.lifeEvents ?? []).length) events.push(def.make(route));
    route.lifeEvents = events;
    this.store.setBase(side, route, 'chip');
  }

  private commitField(side: Side, draft: Record<string, unknown>): void {
    const res = adaptRouteInput(this.store.snapshot.base[side], draft);
    if (res.input) this.store.setBase(side, res.input, 'act1');
  }

  private markPreset(id: string): void {
    const preset = this.presets.find((p) => p.id === id);
    const launch = this.actEls[0]!.querySelector('[data-launch]') as HTMLButtonElement;
    launch.textContent = preset?.id === 'custom' ? '去填写我的两条航线 →' : `以「${preset?.shortName ?? id}」启航 →`;
    for (const [actIndex, selector] of [[0, '[data-launch-preset]'], [1, '[data-preset]']] as const) {
      this.actEls[actIndex]!.querySelectorAll<HTMLElement>(selector).forEach((b) => {
        const selected = (b.dataset.launchPreset ?? b.dataset.preset) === id;
        b.classList.toggle('is-active', selected);
        b.setAttribute('aria-pressed', String(selected));
      });
    }
  }

  private syncCards(snap: VoyageSnapshot): void {
    for (const side of [0, 1] as const) {
      const card = this.actEls[1]!.querySelector(`[data-card="${side}"]`)!;
      const r = snap.base[side];
      card.querySelectorAll<HTMLInputElement>('input[data-f]').forEach((input) => {
        if (input === document.activeElement) return;
        const v = String((r as unknown as Record<string, string>)[input.dataset.f!]);
        if (input.value !== v) input.value = v;
      });
      for (const s of SLIDERS) {
        const raw = s.percent ? Math.round(r[s.key] * 1000) / 10 : r[s.key];
        const range = card.querySelector<HTMLInputElement>(`[data-s="${s.key}"]`)!;
        const num = card.querySelector<HTMLInputElement>(`[data-n="${s.key}"]`)!;
        if (num !== document.activeElement) num.value = String(raw);
        if (range !== document.activeElement) range.value = String(Math.min(s.max, Math.max(s.min, raw)));
        paintSlider(range);
      }
      card.querySelectorAll<HTMLElement>('[data-chip]').forEach((chip) => {
        const on = (r.lifeEvents ?? []).some((e) => e.eventId === chip.dataset.chip);
        chip.classList.toggle('is-on', on);
        chip.setAttribute('aria-pressed', String(on));
      });
    }
  }

  /* ================= 第 2 幕 · 第一年 ================= */

  private act2HTML(): string {
    return `<section class="act act-2" data-act="2">
      <div class="act-inner act2-grid">
        <div class="act2-left">
          <p class="act-kicker">第 2 幕 · 第一年</p>
          <h2 class="act-title">出港十二个月，账本先说话</h2>
          <p class="act-lede">悬停读取任意月份，点击钉住；右侧账本随浮标跳转。</p>
          <div class="chart-host" data-chart2></div>
        </div>
        <div class="act2-right">
          <div class="kpi-grid" data-kpis2></div>
          <div class="ledger-card">
            <div class="ledger-head">
              <h3 data-ledger-title>第 12 月航海账本与事件注记</h3>
              <div class="ledger-switch" role="group" aria-label="账本月份快捷切换">
                <button data-ledger="6" type="button">第 6 月</button>
                <button data-ledger="12" type="button" class="is-on">第 12 月</button>
                <button data-ledger="min" type="button">首年最险月</button>
              </div>
            </div>
            <div data-ledger-body></div>
          </div>
        </div>
      </div>
    </section>`;
  }

  private wireAct2(): void {
    const act = this.actEls[2]!;
    const host = act.querySelector('[data-chart2]') as HTMLElement;
    const monthAt = (clientX: number): number | null => {
      const svg = host.querySelector('svg');
      if (!svg) return null;
      const rect = svg.getBoundingClientRect();
      const x = clientX - rect.left;
      const iw = rect.width - CHART_PAD.l - CHART_PAD.r;
      if (x < CHART_PAD.l - 8 || x > rect.width - CHART_PAD.r + 8) return null;
      return Math.min(12, Math.max(1, Math.round(((x - CHART_PAD.l) / iw) * 11) + 1));
    };
    host.addEventListener('pointermove', (e) => {
      const m = monthAt(e.clientX);
      if (m !== this.act2Hover) {
        this.act2Hover = m;
        this.renderChart2(this.store.snapshot);
        this.renderKpis2(this.store.snapshot);
      }
    });
    host.addEventListener('pointerleave', () => {
      this.act2Hover = null;
      this.renderChart2(this.store.snapshot);
      this.renderKpis2(this.store.snapshot);
    });
    host.addEventListener('click', (e) => {
      const m = monthAt(e.clientX);
      if (m !== null) {
        this.act2Pinned = m;
        this.renderLedger(this.store.snapshot);
        this.renderChart2(this.store.snapshot);
        this.renderKpis2(this.store.snapshot);
      }
    });
    act.querySelectorAll<HTMLElement>('[data-ledger]').forEach((b) => {
      b.addEventListener('click', () => {
        const snap = this.store.snapshot;
        if (b.dataset.ledger === 'min') {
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

  private displayMonth2(): number {
    return this.act2Hover ?? this.act2Pinned;
  }

  private renderChart2(snap: VoyageSnapshot): void {
    const host = this.actEls[2]!.querySelector('[data-chart2]') as HTMLElement;
    if (!snap.results[0] || !snap.results[1]) {
      host.innerHTML = `<p class="panel-note">${esc(snap.error ?? '输入待完善')}</p>`;
      return;
    }
    const W = window.innerWidth;
    const H = window.innerHeight;
    const cw = Math.max(320, Math.min(620, W * 0.42));
    const ch = Math.max(180, Math.min(300, H * 0.34));
    host.innerHTML = voyageChartSVG({
      w: cw, h: ch, months: 12,
      series: [seriesOf(snap.results[0], 12, 'var(--od-now)'), seriesOf(snap.results[1], 12, 'var(--od-b)')],
      xLabels: [1, 3, 6, 9, 12],
      highlight: this.displayMonth2(),
      aria: '第一年 12 个月存款曲线',
    });
  }

  private renderKpis2(snap: VoyageSnapshot): void {
    const kpis = this.actEls[2]!.querySelector('[data-kpis2]') as HTMLElement;
    if (!snap.results[0] || !snap.results[1]) {
      kpis.innerHTML = '';
      return;
    }
    const m = this.displayMonth2();
    const a = snap.results[0];
    const b = snap.results[1];
    const ma = a.months[m - 1]!;
    const mb = b.months[m - 1]!;
    const cumA = a.months.slice(0, m).reduce((s, x) => s + x.effectiveIncome, 0);
    const cumB = b.months.slice(0, m).reduce((s, x) => s + x.effectiveIncome, 0);
    const d = ma.closingSavings - mb.closingSavings;
    const mina = minOfRange(a, 1, 12);
    const minb = minOfRange(b, 1, 12);
    const lower = mina.amount <= minb.amount ? { ...mina, name: snap.base[0].routeName } : { ...minb, name: snap.base[1].routeName };
    kpis.innerHTML = `
      <div class="kpi side-a"><span class="kpi-label">航线 A · 第 ${m} 月末存款</span><span class="kpi-value num ${ma.closingSavings < 0 ? 'risk-text' : 'side-a-text'}">${formatIntCNY(ma.closingSavings)}</span></div>
      <div class="kpi side-b"><span class="kpi-label">航线 B · 第 ${m} 月末存款</span><span class="kpi-value num ${mb.closingSavings < 0 ? 'risk-text' : 'side-b-text'}">${formatIntCNY(mb.closingSavings)}</span></div>
      <div class="kpi"><span class="kpi-label">累计收入 A / B</span><span class="kpi-duo num"><span class="side-a-text">A ${formatIntCNY(cumA)}</span><span class="side-b-text">B ${formatIntCNY(cumB)}</span></span></div>
      <div class="kpi ${d >= 0 ? 'side-a' : 'side-b'}"><span class="kpi-label">实时差额（A−B）</span><span class="kpi-value num ${d >= 0 ? 'side-a-text' : 'side-b-text'}">${d >= 0 ? '+' : '−'}${formatIntCNY(Math.abs(d))}</span></div>
      <div class="kpi risk"><span class="kpi-label">首年更低现金底线</span><span class="kpi-value num ${lower.amount < 0 ? 'risk-text' : ''}">${formatIntCNY(lower.amount)}</span><span class="meta">${esc(lower.name)} · 第&nbsp;${lower.atMonth}&nbsp;月</span></div>
      <div class="kpi good"><span class="kpi-label">当月净现金流 A / B</span><span class="kpi-duo num"><span class="side-a-text">A ${formatIntCNY(ma.effectiveIncome - ma.livingExpense - ma.extraExpense)}</span><span class="side-b-text">B ${formatIntCNY(mb.effectiveIncome - mb.livingExpense - mb.extraExpense)}</span></span></div>`;
  }

  private renderLedger(snap: VoyageSnapshot): void {
    const act = this.actEls[2]!;
    const title = act.querySelector('[data-ledger-title]') as HTMLElement;
    const body = act.querySelector('[data-ledger-body]') as HTMLElement;
    act.querySelectorAll<HTMLElement>('[data-ledger]').forEach((b) => {
      const isMin = b.dataset.ledger === 'min';
      let on = false;
      if (isMin && snap.results[0] && snap.results[1]) {
        const ma = minOfRange(snap.results[0], 1, 12);
        const mb = minOfRange(snap.results[1], 1, 12);
        on = this.act2Pinned === (ma.amount <= mb.amount ? ma.atMonth : mb.atMonth);
      } else if (!isMin) on = Number(b.dataset.ledger) === this.act2Pinned;
      b.classList.toggle('is-on', on);
    });
    if (!snap.results[0] || !snap.results[1]) {
      title.textContent = '航海账本';
      body.innerHTML = `<p class="panel-note">${esc(snap.error ?? '输入待完善')}</p>`;
      return;
    }
    const m = this.act2Pinned;
    title.textContent = `第 ${m} 月航海账本与事件注记`;
    body.innerHTML = [0, 1].map((i) => {
      const res = snap.results[i]!;
      const rec = res.months[m - 1]!;
      const evs = res.eventTimeline.filter((e) => e.month === m);
      const neg = rec.closingSavings < 0;
      return `<div class="ledger-row">
        <span class="ledger-side side-${i === 0 ? 'a' : 'b'}-text">航线 ${i === 0 ? 'A' : 'B'}</span>
        <div>
          <div class="ledger-nums">
            <span>入账 <span class="num">${formatIntCNY(rec.effectiveIncome)}</span></span>
            <span>生活支出 <span class="num">${formatIntCNY(rec.livingExpense)}</span></span>
            <span>大额 <span class="num">${formatIntCNY(rec.extraExpense)}</span></span>
            <span>月末 <span class="num ${neg ? 'risk-text' : ''}">${formatIntCNY(rec.closingSavings)}</span></span>
          </div>
          <p class="ledger-events">${evs.length ? `◈ ${evs.map((e) => esc(e.title)).join('、')}` : '当月无事件 · 风平浪静'}</p>
        </div>
      </div>`;
    }).join('');
  }

  /* ================= 第 3 幕 · 季风变数 ================= */

  private act3HTML(): string {
    return `<section class="act act-3" data-act="3">
      <div class="act-inner act3-grid">
        <div class="act3-left">
          <p class="act-kicker">第 3 幕 · 季风变数</p>
          <h2 class="act-title">升起的每一面旗，都会改写账本</h2>
          <div class="target-switch" data-target-switch-group role="group" aria-label="压力测试对象">
            <span class="meta" style="align-self:center;padding-left:10px">测试对象</span>
            <button data-target-switch="A" type="button" class="is-on">航线 A</button>
            <button data-target-switch="B" type="button">航线 B</button>
            <button data-target-switch="both" type="button">双航线</button>
          </div>
          <div class="mast-stage" data-target="A">
            <div class="mast-rope" aria-hidden="true"></div>
            <div class="flag-rack">
              ${FLAGS.map((f) => `<button class="signal-flag" data-flag="${f.id}" type="button" aria-pressed="false" style="--flag-color:var(--route-a)" title="${esc(SHOCKS.find((s) => s.id === f.id)?.hint ?? '')}"><strong>${f.label}</strong><span>${f.sub}</span></button>`).join('')}
            </div>
          </div>
          <div class="swan-row">
            <button class="primary swan-roll" data-swan-roll type="button">${ICON_DICE} 随机掷一枚黑天鹅</button>
            <button data-clear type="button" hidden>↺ 恢复风平浪静</button>
          </div>
          <p class="swan-announce" data-swan-announce>尚未掷出黑天鹅。它可能是一次裁撤，也可能是一笔意外之财。</p>
        </div>
        <div class="act3-right">
          <div class="kpi-grid" data-kpis3></div>
          <div class="shock-tags" data-tags></div>
          <h3 class="stream-title">第二年事件流 <span class="meta">第 13–24 月 · 实时</span></h3>
          <div class="event-stream" data-stream></div>
        </div>
      </div>
    </section>`;
  }

  private wireAct3(): void {
    const act = this.actEls[3]!;
    act.querySelectorAll<HTMLElement>('[data-target-switch]').forEach((b) => {
      b.addEventListener('click', () => {
        this.act3Target = b.dataset.targetSwitch as ShockTarget;
        const stage = act.querySelector('[data-target]') as HTMLElement;
        stage.dataset.target = this.act3Target;
        const group = act.querySelector('[data-target-switch-group]') as HTMLElement;
        group.style.setProperty('--target-color', this.act3Target === 'B' ? 'var(--route-b)' : this.act3Target === 'both' ? 'var(--od-ink)' : 'var(--route-a)');
        act.querySelectorAll<HTMLElement>('[data-target-switch]').forEach((x) => {
          x.classList.toggle('is-on', x === b);
          x.setAttribute('aria-pressed', String(x === b));
        });
        this.renderAct3(this.store.snapshot, 'target');
      });
    });
    act.querySelectorAll<HTMLElement>('[data-flag]').forEach((b) => {
      b.addEventListener('click', () => this.store.toggleShock(b.dataset.flag!, this.act3Target, 'flag'));
    });
    const roll = act.querySelector('[data-swan-roll]') as HTMLButtonElement;
    roll.addEventListener('click', () => {
      roll.classList.remove('is-rolling');
      void roll.offsetWidth;
      roll.classList.add('is-rolling');
      window.setTimeout(() => roll.classList.remove('is-rolling'), 520);
      this.store.rollSwan(this.act3Target, 'swan');
    });
    act.querySelector('[data-clear]')?.addEventListener('click', () => this.store.clearShocks('clear'));
    (act.querySelector('[data-tags]') as HTMLElement).addEventListener('click', (e) => {
      const btn = (e.target as HTMLElement).closest<HTMLButtonElement>('button[data-remove-shock], button[data-undo-swan]');
      if (!btn) return;
      if (btn.dataset.removeShock) this.store.toggleShock(btn.dataset.removeShock, btn.dataset.target as ShockTarget, 'clear-one');
      else this.store.undoSwan('swan-undo');
    });
  }

  private spawnBubble(kpiSel: string, delta: number): void {
    const parent = this.actEls[3]!.querySelector('.act3-right') as HTMLElement;
    const kpi = parent.querySelector(kpiSel) as HTMLElement | null;
    if (!kpi) return;
    const pr = parent.getBoundingClientRect();
    const kr = kpi.getBoundingClientRect();
    const vr = (kpi.querySelector('.kpi-value') as HTMLElement | null)?.getBoundingClientRect() ?? kr;
    const b = document.createElement('span');
    b.className = `kpi-bubble ${delta >= 0 ? 'up' : 'down'}`;
    b.dataset.for = kpiSel;
    parent.querySelectorAll(`.kpi-bubble[data-for="${kpiSel}"]`).forEach((old) => old.remove());
    b.textContent = `${delta >= 0 ? '+' : '−'}${formatIntCNY(Math.abs(delta))}`;
    b.style.left = `${vr.right - pr.left + 6}px`;
    b.style.top = `${vr.top - pr.top - 4}px`;
    b.style.translate = '-100% 0';
    parent.appendChild(b);
    window.setTimeout(() => b.remove(), 1200);
  }

  private renderAct3(snap: VoyageSnapshot, source: string): void {
    const act = this.actEls[3]!;
    const color = this.act3Target === 'B' ? 'var(--route-b)' : this.act3Target === 'both' ? 'var(--od-ink)' : 'var(--route-a)';
    act.querySelectorAll<HTMLElement>('[data-flag]').forEach((b) => {
      const on = this.store.isShockActive(b.dataset.flag!, this.act3Target);
      b.classList.toggle('is-active', on);
      b.setAttribute('aria-pressed', String(on));
      b.style.setProperty('--flag-color', color);
    });
    (act.querySelector('[data-clear]') as HTMLButtonElement).hidden = snap.shocks.length === 0 && !snap.swan;
    const announce = act.querySelector('[data-swan-announce]') as HTMLElement;
    announce.innerHTML = snap.swan
      ? `${ICON_STORM}${esc(`${snap.swan.outcome.announce}（落点：${snap.swan.target === 'both' ? '两条航线' : `航线 ${snap.swan.target}`}）`)}`
      : esc('尚未掷出黑天鹅。它可能是一次裁撤，也可能是一笔意外之财。');
    announce.classList.toggle('is-hit', Boolean(snap.swan));

    const kpis = act.querySelector('[data-kpis3]') as HTMLElement;
    const tags = act.querySelector('[data-tags]') as HTMLElement;
    const stream = act.querySelector('[data-stream]') as HTMLElement;
    if (!snap.results[0] || !snap.results[1]) {
      kpis.innerHTML = '';
      tags.innerHTML = '';
      stream.innerHTML = `<p class="panel-note">${esc(snap.error ?? '输入待完善')}</p>`;
      this.prevY2 = null;
      return;
    }
    const a = snap.results[0];
    const b = snap.results[1];
    const ya = a.yearlySnapshots.find((s) => s.atMonth === 24)!;
    const yb = b.yearlySnapshots.find((s) => s.atMonth === 24)!;
    const d = ya.savings - yb.savings;
    const mina = minOfRange(a, 13, 24);
    const minb = minOfRange(b, 13, 24);
    const lower = mina.amount <= minb.amount ? { ...mina, name: snap.base[0].routeName } : { ...minb, name: snap.base[1].routeName };
    kpis.innerHTML = `
      <div class="kpi side-a" data-kpi-a24><span class="kpi-label">航线 A · 第 24 月末存款</span><span class="kpi-value num ${ya.savings < 0 ? 'risk-text' : 'side-a-text'}">${formatIntCNY(ya.savings)}</span></div>
      <div class="kpi side-b" data-kpi-b24><span class="kpi-label">航线 B · 第 24 月末存款</span><span class="kpi-value num ${yb.savings < 0 ? 'risk-text' : 'side-b-text'}">${formatIntCNY(yb.savings)}</span></div>
      <div class="kpi ${d >= 0 ? 'side-a' : 'side-b'}"><span class="kpi-label">两年差额（A−B）</span><span class="kpi-value num ${d >= 0 ? 'side-a-text' : 'side-b-text'}">${d >= 0 ? '+' : '−'}${formatIntCNY(Math.abs(d))}</span></div>
      <div class="kpi risk"><span class="kpi-label">第二年更低现金底线</span><span class="kpi-value num ${lower.amount < 0 ? 'risk-text' : ''}">${formatIntCNY(lower.amount)}</span><span class="meta">${esc(lower.name)} · 第&nbsp;${lower.atMonth}&nbsp;月</span></div>`;

    if (this.prevY2 && ['flag', 'swan', 'swan-undo', 'clear', 'clear-one'].includes(source)) {
      const da = ya.savings - this.prevY2[0];
      const db = yb.savings - this.prevY2[1];
      if (Math.abs(da) >= 1) this.spawnBubble('[data-kpi-a24]', da);
      if (Math.abs(db) >= 1) this.spawnBubble('[data-kpi-b24]', db);
    }
    this.prevY2 = [ya.savings, yb.savings];

    tags.innerHTML = snap.shocks.length === 0 && !snap.swan
      ? '<span class="tag">当前海况：风平浪静</span>'
      : snap.shocks.map((s) => {
          const def = SHOCKS.find((x) => x.id === s.id);
          const t = s.target === 'both' ? 'A+B' : s.target;
          return `<span class="tag risk shock-tag">${esc(def?.label ?? s.id)} · ${t}<button type="button" data-remove-shock="${esc(s.id)}" data-target="${s.target}" aria-label="撤销${esc(def?.label ?? s.id)} · ${t}">×</button></span>`;
        }).join('') + (snap.swan ? `<span class="tag risk shock-tag">${ICON_STORM} 黑天鹅 · ${snap.swan.target === 'both' ? 'A+B' : snap.swan.target}<button type="button" data-undo-swan aria-label="撤销黑天鹅">×</button></span>` : '');

    const items = [0, 1].flatMap((i) =>
      snap.results[i]!.eventTimeline
        .filter((e) => e.month >= 13 && e.month <= 24)
        .map((e) => ({ ...e, side: i as Side }))
    ).sort((x, y) => x.month - y.month || x.side - y.side);
    stream.innerHTML = items.length === 0
      ? '<p class="panel-note">第二年风平浪静：没有事件触发。升起一面旗或掷一枚黑天鹅试试。</p>'
      : items.map((e) => `<div class="stream-item">
          <span class="stream-month num">第${e.month}月</span>
          <span class="stream-side side-${e.side === 0 ? 'a' : 'b'}-text">${e.side === 0 ? 'A' : 'B'}</span>
          <div class="stream-body"><strong>${esc(e.title)}</strong><span class="meta">${esc(cleanSummary(e.summary))}</span></div>
        </div>`).join('');
  }

  /* ================= 第 4 幕 · 三年曲线 ================= */

  private act4HTML(): string {
    return `<section class="act act-4" data-act="4">
      <div class="act-inner">
        <p class="act-kicker">第 4 幕 · 三年曲线</p>
        <h2 class="act-title">36 个月，两条存款曲线的全程海图</h2>
        <div class="act4-grid">
          <div class="act4-left">
            <div class="kpi-grid" data-kpis4></div>
            <details class="reef-details">
              <summary>风险暗礁诊断</summary>
              <div data-reefs></div>
            </details>
          </div>
          <div class="act4-right">
            <div class="theater-bar">
              <button data-play type="button">▶ 播放 36 个月竞速</button>
              <button data-speed="1" type="button" class="is-on">1x</button>
              <button data-speed="2" type="button">2x</button>
              <input type="range" class="race-cursor" data-cursor min="1" max="36" step="0.1" value="36" aria-label="播放进度（1–36 月）">
              <span class="meta" data-play-label>第 36 月</span>
            </div>
            <div class="odo-duo">
              <div class="odo"><span class="odo-label side-a-text">航线 A</span><span class="odo-value side-a-text" data-odo-a>¥0</span></div>
              <div class="odo"><span class="odo-label side-b-text">航线 B</span><span class="odo-value side-b-text" data-odo-b>¥0</span></div>
            </div>
            <div class="chart-wrap">
              <div class="chart-host" data-chart4></div>
              <div class="chart-ruler" data-ruler hidden></div>
              <div class="chart-note" data-chart-note hidden></div>
            </div>
          </div>
        </div>
      </div>
    </section>`;
  }

  private wireAct4(): void {
    const act = this.actEls[4]!;
    const play = act.querySelector('[data-play]') as HTMLButtonElement;
    play.addEventListener('click', () => {
      if (this.playing) {
        this.playing = false;
      } else {
        if (this.playMonth >= 36) this.playMonth = 1;
        this.playing = true;
        this.ensureAct4Loop();
      }
      this.updatePlayUI();
    });
    act.querySelectorAll<HTMLElement>('[data-speed]').forEach((b) => {
      b.addEventListener('click', () => {
        this.speed = Number(b.dataset.speed) === 2 ? 2 : 1;
        act.querySelectorAll<HTMLElement>('[data-speed]').forEach((x) => x.classList.toggle('is-on', x === b));
      });
    });
    const cursor = act.querySelector('[data-cursor]') as HTMLInputElement;
    cursor.addEventListener('input', () => {
      this.playing = false;
      this.playMonth = Number(cursor.value);
      this.updatePlayUI();
      this.renderChart4();
      this.updateOdo();
      this.emitRace();
    });

    const wrap = act.querySelector('.chart-wrap') as HTMLElement;
    const ruler = wrap.querySelector('[data-ruler]') as HTMLElement;
    const note = wrap.querySelector('[data-chart-note]') as HTMLElement;
    wrap.addEventListener('pointermove', (e) => {
      const snap = this.store.snapshot;
      const host = wrap.querySelector('[data-chart4]') as HTMLElement;
      const svg = host.querySelector('svg');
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
      const month = Math.min(36, Math.max(1, Math.round(((x - l) / iw) * 35) + 1));
      const px = l + ((month - 1) / 35) * iw;
      ruler.hidden = false;
      ruler.style.left = `${px}px`;
      ruler.style.top = `${t}px`;
      ruler.style.height = `${rect.height - t - b}px`;
      const ma = snap.results[0].months[month - 1]!;
      const mb = snap.results[1].months[month - 1]!;
      const d = ma.closingSavings - mb.closingSavings;
      const netA = ma.effectiveIncome - ma.livingExpense - ma.extraExpense;
      const netB = mb.effectiveIncome - mb.livingExpense - mb.extraExpense;
      const evs = [0, 1].flatMap((i) => snap.results[i]!.eventTimeline.filter((ev) => ev.month === month).map((ev) => `${i === 0 ? 'A' : 'B'}·${ev.title}`));
      note.hidden = false;
      note.innerHTML = `<h4>第 ${month} 月</h4>
        <p><span class="side-a-text">A 存款</span> <span class="num">${formatIntCNY(ma.closingSavings)}</span></p>
        <p><span class="side-b-text">B 存款</span> <span class="num">${formatIntCNY(mb.closingSavings)}</span></p>
        <p><span>净现金流 A/B</span> <span class="num">${formatIntCNY(netA)} / ${formatIntCNY(netB)}</span></p>
        <p><span>差额 A−B</span> <span class="num">${d >= 0 ? '+' : '−'}${formatIntCNY(Math.abs(d))}</span></p>
        ${evs.length ? `<p class="meta" style="display:block">◈ ${esc(evs.join('；'))}</p>` : ''}`;
      note.style.left = `${px}px`;
      note.style.top = `${t + 8}px`;
      note.classList.toggle('flip', px > w * 0.62);
      if (this.crossMonth !== month) {
        this.crossMonth = month;
        this.renderChart4();
      }
    });
    wrap.addEventListener('pointerleave', () => {
      ruler.hidden = true;
      note.hidden = true;
      this.crossMonth = null;
      this.renderChart4();
    });
  }

  private updatePlayUI(): void {
    const act = this.actEls[4]!;
    const play = act.querySelector('[data-play]') as HTMLButtonElement;
    play.textContent = this.playing ? '⏸ 暂停' : this.playMonth >= 36 ? '▶ 重播 36 个月竞速' : '▶ 播放 36 个月竞速';
    play.classList.toggle('is-on', this.playing);
    (act.querySelector('[data-cursor]') as HTMLInputElement).value = String(this.playMonth);
    (act.querySelector('[data-play-label]') as HTMLElement).textContent = `第 ${Math.floor(this.playMonth)} 月`;
  }

  private interpAt(arr: number[], month: number): number {
    if (arr.length === 0) return 0;
    const i = Math.min(arr.length - 1, Math.floor(month) - 1);
    const f = Math.min(1, Math.max(0, month - Math.floor(month)));
    const a = arr[Math.max(0, i)]!;
    const b = arr[Math.min(arr.length - 1, i + 1)]!;
    return month >= arr.length ? arr[arr.length - 1]! : a + (b - a) * f;
  }

  private updateOdo(): void {
    const act = this.actEls[4]!;
    const va = this.interpAt(this.dispA, this.playMonth);
    const vb = this.interpAt(this.dispB, this.playMonth);
    (act.querySelector('[data-odo-a]') as HTMLElement).textContent = formatIntCNY(Math.round(va));
    (act.querySelector('[data-odo-b]') as HTMLElement).textContent = formatIntCNY(Math.round(vb));
    (act.querySelector('[data-odo-a]') as HTMLElement).classList.toggle('risk-text', va < 0);
    (act.querySelector('[data-odo-b]') as HTMLElement).classList.toggle('risk-text', vb < 0);
  }

  private emitRace(): void {
    if (this.playMonth >= 36) {
      this.opts.onRace(null, 0, 0);
      return;
    }
    this.opts.onRace(this.playMonth, this.interpAt(this.dispA, this.playMonth), this.interpAt(this.dispB, this.playMonth));
  }

  private ensureAct4Loop(): void {
    if (this.act4Raf) return;
    this.act4LastT = performance.now();
    const loop = (t: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (t - this.act4LastT) / 1000));
      this.act4LastT = t;
      let busy = false;
      if (this.morph) {
        const k = Math.min(1, (t - this.morph.start) / 360);
        const e = easeOutCubic(k);
        this.dispA = this.morph.toA.map((v, i) => (this.morph!.fromA[i] ?? v) + (v - (this.morph!.fromA[i] ?? v)) * e);
        this.dispB = this.morph.toB.map((v, i) => (this.morph!.fromB[i] ?? v) + (v - (this.morph!.fromB[i] ?? v)) * e);
        if (k >= 1) {
          this.dispA = this.morph.toA;
          this.dispB = this.morph.toB;
          this.morph = null;
        } else busy = true;
      }
      if (this.playing) {
        this.playMonth = Math.min(36, this.playMonth + dt * 6 * this.speed);
        if (this.playMonth >= 36) this.playing = false;
        this.updatePlayUI();
        this.emitRace();
        busy = true;
      }
      this.renderChart4();
      this.updateOdo();
      if (busy || this.playing) this.act4Raf = requestAnimationFrame(loop);
      else {
        this.act4Raf = 0;
        this.emitRace();
      }
    };
    this.act4Raf = requestAnimationFrame(loop);
  }

  private startMorph(toA: number[], toB: number[]): void {
    if (this.dispA.length !== toA.length) {
      this.dispA = toA;
      this.dispB = toB;
      this.renderChart4();
      this.updateOdo();
      return;
    }
    this.morph = { fromA: [...this.dispA], fromB: [...this.dispB], toA, toB, start: performance.now() };
    this.ensureAct4Loop();
  }

  private renderChart4(): void {
    const host = this.actEls[4]!.querySelector('[data-chart4]') as HTMLElement;
    if (this.dispA.length === 0) {
      const snap = this.store.snapshot;
      host.innerHTML = `<p class="panel-note">${esc(snap.error ?? '输入待完善')}</p>`;
      return;
    }
    const snap = this.store.snapshot;
    const W = window.innerWidth;
    const H = window.innerHeight;
    const cw = Math.max(360, Math.min(720, W * 0.46));
    const ch = Math.max(220, Math.min(340, H * 0.36));
    const evA = snap.results[0] ? seriesOf(snap.results[0], 36, 'var(--od-now)').events : [];
    const evB = snap.results[1] ? seriesOf(snap.results[1], 36, 'var(--od-b)').events : [];
    host.innerHTML = voyageChartSVG({
      w: cw, h: ch, months: 36,
      series: [
        { points: this.dispA, color: 'var(--od-now)', events: evA },
        { points: this.dispB, color: 'var(--od-b)', events: evB },
      ],
      xLabels: [1, 6, 12, 18, 24, 30, 36],
      progress: this.playMonth,
      highlight: this.crossMonth,
      aria: '36 个月存款全程曲线',
    });
  }

  private renderAct4(snap: VoyageSnapshot): void {
    const act = this.actEls[4]!;
    const kpis = act.querySelector('[data-kpis4]') as HTMLElement;
    const reefs = act.querySelector('[data-reefs]') as HTMLElement;
    if (!snap.results[0] || !snap.results[1] || !snap.comparison) {
      kpis.innerHTML = '';
      reefs.innerHTML = '';
      this.dispA = [];
      this.dispB = [];
      this.renderChart4();
      return;
    }
    const a = snap.results[0];
    const b = snap.results[1];
    const buf = (r: RouteResult) => (r.safetyBufferMonths === null ? '—' : `${round1(r.safetyBufferMonths)} 个月`);
    const negCount = (r: RouteResult) => r.months.filter((m) => m.closingSavings < 0).length;
    kpis.innerHTML = `
      <div class="kpi side-a"><span class="kpi-label">A · 三年末存款</span><span class="kpi-value num ${a.totals.finalSavings < 0 ? 'risk-text' : 'side-a-text'}">${formatIntCNY(a.totals.finalSavings)}</span></div>
      <div class="kpi side-b"><span class="kpi-label">B · 三年末存款</span><span class="kpi-value num ${b.totals.finalSavings < 0 ? 'risk-text' : 'side-b-text'}">${formatIntCNY(b.totals.finalSavings)}</span></div>
      <div class="kpi risk"><span class="kpi-label">A · 最低现金底线</span><span class="kpi-value num ${a.totals.minBalance.amount < 0 ? 'risk-text' : ''}">${formatIntCNY(a.totals.minBalance.amount)}</span><span class="meta">第 ${a.totals.minBalance.atMonth} 月</span></div>
      <div class="kpi risk"><span class="kpi-label">B · 最低现金底线</span><span class="kpi-value num ${b.totals.minBalance.amount < 0 ? 'risk-text' : ''}">${formatIntCNY(b.totals.minBalance.amount)}</span><span class="meta">第 ${b.totals.minBalance.atMonth} 月</span></div>
      <div class="kpi good"><span class="kpi-label">A · 安全缓冲</span><span class="kpi-value num">${buf(a)}</span></div>
      <div class="kpi good"><span class="kpi-label">B · 安全缓冲</span><span class="kpi-value num">${buf(b)}</span></div>
      <div class="kpi ${negCount(a) > 0 ? 'risk' : 'good'}"><span class="kpi-label">A · 现金缺口月数</span><span class="kpi-value num ${negCount(a) > 0 ? 'risk-text' : 'good-text'}">${negCount(a)}</span></div>
      <div class="kpi ${negCount(b) > 0 ? 'risk' : 'good'}"><span class="kpi-label">B · 现金缺口月数</span><span class="kpi-value num ${negCount(b) > 0 ? 'risk-text' : 'good-text'}">${negCount(b)}</span></div>`;

    const rc = snap.comparison.riskComparison;
    const { verdict } = fullDiagnosis(snap.comparison, snap.effective);
    const side = (i: 0 | 1) => {
      const res = snap.results[i]!;
      const prof = i === 0 ? rc.routeA : rc.routeB;
      const cls = i === 0 ? 'side-a-text' : 'side-b-text';
      return `<p><strong class="${cls}">航线 ${i === 0 ? 'A' : 'B'} · ${esc(res.routeName)}</strong></p>
        <p class="meta">失业/空窗 ${prof.unemploymentMonths} 个月 · 资金转负 ${prof.negativeBalanceMonths} 个月 · 大额支出 ${prof.majorExpenseCount} 笔合计 ${formatIntCNY(prof.majorExpenseTotal)}</p>
        <p class="danger-item ${verdict.danger[i].broke ? 'is-broke' : ''}">${verdict.danger[i].broke ? '▲' : '◈'} ${esc(verdict.danger[i].message)}</p>`;
    };
    reefs.innerHTML = side(0) + side(1);

    this.startMorph(a.months.map((m) => m.closingSavings), b.months.map((m) => m.closingSavings));
  }

  /* ================= 第 5 幕 · 终局判决 ================= */

  private act5HTML(): string {
    return `<section class="act act-5" data-act="5">
      <div class="act-inner">
        <p class="act-kicker">第 5 幕 · 终局判决</p>
        <h2 class="act-title">航海日志的最后一页</h2>
        <div class="log-duo">
          <div class="log-page">
            <h3>航海判决书</h3>
            <div class="wind-notice" data-wind-notice role="status" hidden></div>
            <p class="verdict-headline" data-headline></p>
            <div data-danger></div>
            <h3>机会成本 · 得与失</h3>
            <div class="opp-duo" data-opp></div>
            <div class="stamp" data-stamp><span data-stamp-text>稳健远航</span><small data-stamp-name></small></div>
          </div>
          <div class="act5-right">
            <div class="catchup-card">
              <h3>反转临界点反推器</h3>
              <p class="meta" data-cu-gap></p>
              <div data-cu-sides></div>
            </div>
            <div class="log-actions">
              <button class="primary" data-postcard type="button">${ICON_POSTCARD} 保存航海判决明信片（PNG）</button>
              <button data-restart type="button">← 回到起点修改</button>
              <button data-open-drawer type="button">${ICON_SLIDERS} 微调参数与事件</button>
            </div>
          </div>
        </div>
      </div>
    </section>`;
  }

  private wireAct5(): void {
    const act = this.actEls[5]!;
    act.querySelector('[data-restart]')?.addEventListener('click', () => this.opts.onRestart());
    act.querySelector('[data-open-drawer]')?.addEventListener('click', () => this.opts.onOpenDrawer());
    const pc = act.querySelector('[data-postcard]') as HTMLButtonElement;
    pc.addEventListener('click', async () => {
      if (pc.disabled) return;
      const original = pc.innerHTML;
      pc.disabled = true;
      pc.classList.add('is-generating');
      pc.textContent = '生成明信片中…';
      const saved = await exportPostcard(this.store.snapshot);
      if (saved) {
        pc.classList.remove('is-generating');
        pc.classList.add('is-saved');
        pc.textContent = '✓ 已保存明信片';
        window.setTimeout(() => {
          pc.classList.remove('is-saved');
          pc.innerHTML = original;
          pc.disabled = false;
        }, 2000);
      } else {
        pc.classList.remove('is-generating');
        pc.innerHTML = original;
        pc.disabled = false;
      }
    });
    (act.querySelector('[data-wind-notice]') as HTMLElement).addEventListener('click', (e) => {
      if ((e.target as HTMLElement).closest('[data-clear-wind]')) this.store.clearShocks('clear-wind');
    });
    (act.querySelector('[data-cu-sides]') as HTMLElement).addEventListener('click', (e) => {
      const probe = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-probe]');
      if (!probe) return;
      const snap = this.store.snapshot;
      if (probe.dataset.probe === 'income-a') {
        const route = clone(snap.base[0]);
        route.monthlyIncome += 2000;
        this.store.setBase(0, route, 'probe');
      } else if (probe.dataset.probe === 'expense-b') {
        const route = clone(snap.base[1]);
        route.monthlyExpense = Math.max(0, route.monthlyExpense - 1000);
        this.store.setBase(1, route, 'probe');
      } else if (probe.dataset.probe === 'gap-a') {
        this.store.toggleShock('gap3', 'A', 'probe');
      }
    });
  }

  private cuSideHTML(label: string, s: CatchUpSide, kind: 'income' | 'expense', sideCls: string): string {
    if (s.status === 'even') return '';
    const ok = s.status === 'ok';
    const delta = ok && s.required !== null ? (kind === 'income' ? s.required - s.current : s.current - s.required) : 0;
    const rawMax = Math.max(s.current, s.required ?? 0, 1) * 1.12;
    const scaleMax = Math.max(5000, Math.ceil(rawMax / 5000) * 5000);
    const fillPct = Math.min(100, (s.current / scaleMax) * 100);
    const markPct = s.required !== null ? Math.min(100, (s.required / scaleMax) * 100) : null;
    const value = ok && s.required !== null
      ? `${formatIntCNY(s.required)}<small class="good-text">${kind === 'income' ? '+' : '−'}${formatIntCNY(Math.abs(delta))}</small>`
      : s.status === 'below_floor' ? `${formatIntCNY(s.required ?? 0)}<small class="risk-text">低于生存底线</small>` : '<span class="risk-text">不可达</span>';
    const required = s.required;
    const criticalLegend = required !== null ? `<span><i class="legend-critical"></i>临界 ${formatIntCNY(required)}</span>` : '';
    const currentLegend = `<span><i class="legend-current"></i>当前 ${formatIntCNY(s.current)}</span>`;
    const legends = required !== null && required < s.current ? criticalLegend + currentLegend : currentLegend + criticalLegend;
    return `<div class="cu-side ${sideCls}">
      <span class="cu-label">${label}</span>
      <div class="cu-value num">${value}</div>
      ${s.required !== null ? `<div class="cu-legend">${legends}</div>
      <div class="cu-track"><div class="cu-fill" style="width:${fillPct.toFixed(1)}%"></div><i class="cu-mark is-current" style="left:${fillPct.toFixed(1)}%"></i><i class="cu-mark" style="left:${markPct!.toFixed(1)}%"></i></div>
      <div class="cu-scale"><span>¥0</span><span>${formatIntCNY(scaleMax)}</span></div>` : ''}
      <p class="cu-msg">${esc(s.message)}</p>
    </div>`;
  }

  private cuReverseHTML(r: ReverseGuard, sideCls: string): string {
    const rawMax = Math.max(r.current, r.guard, 1) * 1.12;
    const scaleMax = Math.max(5000, Math.ceil(rawMax / 5000) * 5000);
    const fillPct = Math.min(100, (r.current / scaleMax) * 100);
    const markPct = Math.min(100, (r.guard / scaleMax) * 100);
    return `<div class="cu-side is-reverse ${sideCls}">
      <span class="cu-label">反向守擂 · 领先方降薪警戒线</span>
      <div class="cu-value num">${formatIntCNY(r.guard)}<small class="risk-text">降至此线以下将被反超</small></div>
      <div class="cu-legend"><span><i class="legend-critical"></i>临界 ${formatIntCNY(r.guard)}</span><span><i class="legend-current"></i>当前 ${formatIntCNY(r.current)}</span></div>
      <div class="cu-track"><div class="cu-fill" style="width:${fillPct.toFixed(1)}%"></div><i class="cu-mark is-current" style="left:${fillPct.toFixed(1)}%"></i><i class="cu-mark is-risk" style="left:${markPct.toFixed(1)}%"></i></div>
      <div class="cu-scale"><span>¥0</span><span>${formatIntCNY(scaleMax)}</span></div>
      <p class="cu-msg">${esc(r.message)}</p>
    </div>`;
  }

  private tieBreakHTML(snap: VoyageSnapshot): string {
    const gapActive = this.store.isShockActive('gap3', 'A');
    return `<div class="tie-break">
      <h4>旗鼓相当 · 打破僵局</h4>
      <p class="tie-break-copy">三年后几乎站在同一条线上。点一项小变量，让真实账本继续回答。</p>
      <div class="probe-list">
        <button class="probe-button side-a" data-probe="income-a" type="button"><strong>如果航线 A 月薪多 ¥2,000</strong><span>→</span></button>
        <button class="probe-button side-b" data-probe="expense-b" type="button"><strong>如果航线 B 每月省下 ¥1,000</strong><span>→</span></button>
        <button class="probe-button probe-risk" data-probe="gap-a" type="button" aria-pressed="${gapActive}"><strong>给航线 A 一次 3 个月空窗</strong><span>${gapActive ? '撤销 ×' : '→'}</span></button>
      </div>
    </div>`;
  }

  private renderAct5(snap: VoyageSnapshot): void {
    const act = this.actEls[5]!;
    const headline = act.querySelector('[data-headline]') as HTMLElement;
    const danger = act.querySelector('[data-danger]') as HTMLElement;
    const opp = act.querySelector('[data-opp]') as HTMLElement;
    const cuGap = act.querySelector('[data-cu-gap]') as HTMLElement;
    const cuSides = act.querySelector('[data-cu-sides]') as HTMLElement;
    const stampText = act.querySelector('[data-stamp-text]') as HTMLElement;
    const stampName = act.querySelector('[data-stamp-name]') as HTMLElement;
    const pc = act.querySelector('[data-postcard]') as HTMLButtonElement;
    const notice = act.querySelector('[data-wind-notice]') as HTMLElement;
    const windSummary = activeShockSummary(snap.shocks, snap.swan);
    notice.hidden = !windSummary;
    notice.innerHTML = windSummary
      ? `<span>已计入风向测试：${esc(windSummary)}</span><button type="button" data-clear-wind aria-label="恢复基准对比">× 恢复基准对比</button>`
      : '';
    if (!snap.comparison) {
      headline.textContent = snap.error ?? '输入待完善…';
      danger.innerHTML = '';
      opp.innerHTML = '';
      cuGap.textContent = '';
      cuSides.innerHTML = '';
      pc.disabled = true;
      return;
    }
    pc.disabled = false;
    const { verdict, catchUp } = fullDiagnosis(snap.comparison, snap.effective);
    headline.textContent = verdict.headline;
    stampText.textContent = verdict.stamp;
    stampName.textContent = verdict.winnerName;
    danger.innerHTML = verdict.danger.map((d) => `<p class="danger-item ${d.broke ? 'is-broke' : ''}">${d.broke ? '▲' : '◈'} ${esc(d.message)}</p>`).join('');
    const page = (name: string, list: { gained: string[]; gaveUp: string[] }, cls: string) => `
      <div class="opp-col">
        <h4 class="${cls}">${esc(name)}</h4>
        <p class="opp-label">得到</p>
        <ul>${list.gained.map((g) => `<li>${esc(g)}</li>`).join('')}</ul>
        <p class="opp-label">放弃</p>
        <ul>${list.gaveUp.map((g) => `<li>${esc(g)}</li>`).join('')}</ul>
      </div>`;
    opp.innerHTML = page(`选 A · ${snap.base[0].routeName}`, verdict.opportunity.a, 'side-a-text') + page(`选 B · ${snap.base[1].routeName}`, verdict.opportunity.b, 'side-b-text');
    if (!catchUp) {
      cuGap.textContent = '';
      cuSides.innerHTML = '';
      return;
    }
    cuGap.textContent = catchUp.status === 'even'
      ? `两条航线三年末差额 ${formatIntCNY(Math.abs(catchUp.gap))}`
      : `落后方视角 · 三年末差额 ${formatIntCNY(Math.abs(catchUp.gap))} · 二分法实时反推`;
    const loserCls = snap.comparison.differences.finalSavings > 0 ? 'side-b' : 'side-a';
    const winnerCls = loserCls === 'side-b' ? 'side-a' : 'side-b';
    const secondLever = catchUp.reverse
      ? this.cuReverseHTML(catchUp.reverse, winnerCls)
        + '<p class="cu-switch-note">注：单纯压缩落后方月支出无法追平，已自动切换为领先方降薪警戒线。</p>'
      : this.cuSideHTML('支出杠杆 · 每月支出需压到', catchUp.expense, 'expense', loserCls);
    cuSides.innerHTML = catchUp.status === 'even'
      ? `<p class="cu-msg good-text">${esc(catchUp.income.message)}</p>${this.tieBreakHTML(snap)}`
      : this.cuSideHTML('月薪杠杆 · 起始月薪需提到', catchUp.income, 'income', loserCls)
        + secondLever;
  }

  /* ================= 动态渲染 / 场景同步 / 美术锚定 ================= */

  private renderDynamic(snap: VoyageSnapshot, source: string): void {
    const preview = this.actEls[1]!.querySelector('[data-preview]') as HTMLElement;
    const cmp = snap.comparison;
    preview.textContent = cmp
      ? `${Math.abs(cmp.differences.finalSavings) < 500 ? '两条航线旗鼓相当' : `「${cmp.differences.finalSavings > 0 ? snap.base[0].routeName : snap.base[1].routeName}」领先 ${formatIntCNY(Math.abs(cmp.differences.finalSavings))}`} · 现金底线 A ${formatIntCNY(cmp.resultA.totals.minBalance.amount)} / B ${formatIntCNY(cmp.resultB.totals.minBalance.amount)}`
      : snap.error ?? '输入待完善…';
    if (['chip', 'preset', 'reset'].includes(source)) {
      preview.classList.remove('is-bump');
      void preview.offsetWidth;
      preview.classList.add('is-bump');
    }
    this.renderChart2(snap);
    this.renderKpis2(snap);
    this.renderLedger(snap);
    this.renderAct3(snap, source);
    this.renderAct4(snap);
    this.renderAct5(snap);
    this.renderArt();
    this.syncScene(snap);
  }

  private buildSeaData(snap: VoyageSnapshot): SeaEcologyData {
    const waiting = '完善参数后，这里会出现真实账本。';
    const a = snap.results[0];
    const b = snap.results[1];
    if (!a || !b) {
      return {
        bottles: [waiting, waiting, waiting, waiting],
        buoys: [12, 24, 36].map((month) => ({ month, text: `第 ${month} 月 · 等待有效参数` })),
      };
    }
    const lowerRes = a.totals.minBalance.amount <= b.totals.minBalance.amount ? a : b;
    const lowerSide = lowerRes === a ? 0 : 1;
    const lower = { ...lowerRes.totals.minBalance, name: snap.base[lowerSide]!.routeName };
    const firstYear = [a, b].map((r) => r.months.slice(0, 12));
    const income = firstYear.map((months) => months.reduce((sum, m) => sum + m.effectiveIncome, 0));
    const expense = firstYear.map((months) => months.reduce((sum, m) => sum + m.livingExpense + m.extraExpense, 0));
    let swing = { side: 0, month: 13, amount: 0 };
    for (const side of [0, 1] as const) {
      for (const m of snap.results[side]!.months.slice(12, 24)) {
        const net = m.effectiveIncome - m.livingExpense - m.extraExpense;
        if (Math.abs(net) > Math.abs(swing.amount)) swing = { side, month: m.month, amount: net };
      }
    }
    const buffer = lowerRes.safetyBufferMonths === null ? '已出现资金缺口' : `${round1(lowerRes.safetyBufferMonths)} 个月`;
    return {
      bottles: [
        `起跑线 · A 存款 ${formatIntCNY(a.months[0]!.closingSavings)} / B 存款 ${formatIntCNY(b.months[0]!.closingSavings)}`,
        `首年账本 · 累计收入 ${formatIntCNY(income[0]!)} / ${formatIntCNY(income[1]!)} · 累计支出 ${formatIntCNY(expense[0]!)} / ${formatIntCNY(expense[1]!)}`,
        `中期最大变数 · ${swing.side === 0 ? 'A' : 'B'} 第 ${swing.month} 月净现金流 ${formatIntCNY(swing.amount)}`,
        `风险与缓冲 · ${lower.name} 最低 ${formatIntCNY(lower.amount)}（第 ${lower.atMonth} 月）· 安全缓冲 ${buffer}`,
      ],
      buoys: [12, 24, 36].map((month) => ({
        month,
        text: `第 ${month} 月 · A ${formatIntCNY(a.months[month - 1]!.closingSavings)} / B ${formatIntCNY(b.months[month - 1]!.closingSavings)}`,
      })),
    };
  }

  /** 数据天气 + 小船探查数据 + 连续月份资产序列 + 海面生态。 */
  syncScene(snap: VoyageSnapshot): void {
    const deficit = snap.results.some((r) => r !== null && r.months.some((m) => m.closingSavings < 0));
    this.opts.onStorm(deficit);
    const month = CHAPTER_MONTH[this.chapter] ?? 36;
    const savings: [number, number] = [
      snap.results[0]?.months[month - 1]?.closingSavings ?? 0,
      snap.results[1]?.months[month - 1]?.closingSavings ?? 0,
    ];
    const series: [number[], number[]] = [
      snap.results[0]?.months.map((m) => m.closingSavings) ?? Array<number>(36).fill(0),
      snap.results[1]?.months.map((m) => m.closingSavings) ?? Array<number>(36).fill(0),
    ];
    this.opts.onBoatData([snap.base[0].routeName, snap.base[1].routeName], savings, series);
    this.opts.onSeaData(this.buildSeaData(snap));
  }

  onChapter(i: number): void {
    this.chapter = i;
    if (i === 5) {
      const stamp = this.actEls[5]!.querySelector('[data-stamp]') as HTMLElement;
      stamp.classList.remove('is-stamped');
      void stamp.offsetWidth;
      stamp.classList.add('is-stamped');
    }
    if (i !== 4 && (this.playing || this.playMonth < 36)) {
      this.playing = false;
      this.playMonth = 36;
      this.updatePlayUI();
      this.renderChart4();
      this.updateOdo();
      this.opts.onRace(null, 0, 0);
    }
    this.syncScene(this.store.snapshot);
  }

  /** 仅重建视口相关的图表与桅杆，海岸与海面由独立视差层持有。 */
  renderArt(): void {
    if (window.innerWidth <= 900) return;
    const rope = this.actEls[3]!.querySelector('.mast-rope') as HTMLElement;
    const mw = rope.clientWidth;
    const mh = rope.clientHeight;
    if (mw > 0 && mh > 0) rope.innerHTML = mastSVG(mw, mh);
    this.renderChart2(this.store.snapshot);
    this.renderChart4();
  }
}