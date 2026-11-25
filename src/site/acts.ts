/**
 * 七幕航海内容：全部数字来自真实引擎实时重算。
 * 第 0 幕选择起点 / 第 1 幕快捷变量 / 第 2 幕交互账本 / 第 3 幕信号旗甲板 / 第 4 幕播放竞速与曲线形变 / 第 5 幕三年复盘 / 第 6 幕彼岸停泊。
 */
import type { VoyageStore, Side, VoyageSnapshot } from './store';
import type { Preset } from './presets';
import { fullDiagnosis, adaptRouteInput, formatIntCNY, activeShockSummary, linkedIncomeRoute, SHOCKS, type FirstYearRhythm, type ShockTarget, type CatchUpSide, type ReverseGuard } from './analysis';
import { round1 } from './engine-api';
import {
  voyageChartSVG, logoSVG, milestoneBalloonSVG,
  CHART_PAD, type ChartSeries, type SeaEcologyData,
} from './art';
import { exportPostcard } from './postcard';
import type { RouteInput, RouteResult, LifeEvent } from '../types';

function pennantSVG(): string {
  return `<svg class="flag-pennant" width="28" height="24" viewBox="0 0 28 24" fill="none" aria-hidden="true">
    <path d="M4 2v20" stroke="var(--od-ink)" stroke-width="1.2" stroke-linecap="round"/>
    <circle cx="4" cy="2" r="1.4" fill="var(--od-ink)"/>
    <path class="flag-cloth" d="M5 4L25 7.5L19.5 11L25 14.5L5 17.5Z" fill="var(--flag-fill, var(--od-wash-strong))" stroke="var(--flag-stroke, var(--od-ink))" stroke-width="1.15" stroke-linejoin="round"/>
  </svg>`;
}

function esc(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function splitHeroChars(text: string): string {
  return [...text].map((ch, i) => `<span class="hero-char" style="--ci:${i}">${esc(ch)}</span>`).join('');
}

function shortWan(n: number): string {
  if (n >= 10_000) {
    const w = n / 10_000;
    return `¥${Number.isInteger(w) ? w : Number(w.toFixed(2))}万`;
  }
  return formatIntCNY(n);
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

const numberTweens = new WeakMap<HTMLElement, number>();
const activeNumberTweens = new Set<HTMLElement>();

function setNumberNow(el: HTMLElement, value: number, format: (n: number) => string = formatIntCNY): void {
  numberTweens.set(el, (numberTweens.get(el) ?? 0) + 1);
  activeNumberTweens.delete(el);
  el.dataset.value = String(value);
  el.textContent = format(value);
}

function tweenNumber(el: HTMLElement, value: number, format: (n: number) => string = formatIntCNY): void {
  const from = Number(el.dataset.value ?? '0');
  const token = (numberTweens.get(el) ?? 0) + 1;
  numberTweens.set(el, token);
  activeNumberTweens.add(el);
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || from === value) {
    activeNumberTweens.delete(el);
    el.dataset.value = String(value);
    el.textContent = format(value);
    return;
  }
  const start = performance.now();
  const step = (t: number) => {
    if (numberTweens.get(el) !== token) return;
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
  onOpenDrawer(side?: Side, tab?: number): void;
  onOpenLedger(): void;
  onRestart(): void;
  onJump(index: number): void;
  onStorm(on: boolean): void;
  onBoatData(names: [string, string], savings: [number, number], series: [number[], number[]]): void;
  onSeaData(data: SeaEcologyData): void;
  onRace(month: number | null, a: number, b: number): void;
  onShockLevel?(level: number): void;
  onSwanPulse?(): void;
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

const FLAGS: Array<{ id: string; label: string; sub: string }> = [
  { id: 'freeze', label: '薪资停涨', sub: '3 年涨幅归零' },
  { id: 'cost25', label: '开支 +25%', sub: '月支出 ×1.25' },
  { id: 'hit30k', label: '突发医疗', sub: '第 16 月 −¥3万' },
  { id: 'gap3', label: '求职空窗', sub: '第 15–17 月断薪' },
];

const CHAPTER_MONTH = [1, 1, 12, 24, 36, 36, 36];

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

function formatNumericInput(value: number): string {
  return value.toLocaleString('en-US', { maximumFractionDigits: 1, useGrouping: true });
}

function parseNumericInput(value: string): number | null {
  const n = Number(value.replace(/[,\s￥¥元%]/g, ''));
  return value.trim() && Number.isFinite(n) ? n : null;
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
  private rhythm: FirstYearRhythm = 'base';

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
  private appliedCatchUp: { side: Side; prevRoute: RouteInput; routeName: string; targetIncome: number } | null = null;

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
      ${this.act5HTML()}
      ${this.act6HTML()}`;
    this.actEls = Array.from(mid.querySelectorAll('.act')) as HTMLElement[];
    mid.addEventListener('click', (e) => {
      const drawerButton = (e.target as HTMLElement).closest<HTMLElement>('[data-open-drawer-side]');
      if (drawerButton) this.opts.onOpenDrawer(Number(drawerButton.dataset.openDrawerSide) as Side, 2);
      const btn = (e.target as HTMLElement).closest<HTMLElement>('[data-go-act]');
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
      if (source !== 'apply-catchup') this.appliedCatchUp = null;
      this.rhythm = snap.rhythm;
      if (source === 'preset' || source === 'reset' || source === 'launch') {
        this.markPreset(this.activePreset);
      }
      this.syncCards(snap);
      this.renderDynamic(snap, source);
    });
    this.renderDynamic(store.snapshot, 'init');
  }

  get isSettled(): boolean {
    return this.morph === null && !this.playing && activeNumberTweens.size === 0;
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
        <div class="opening-copy">
          <p class="hero-eyebrow">36 个月个人收支与财富路线对比器</p>
          <h1 class="act-title hero-drop-title" aria-label="算清未来三年，哪条路更值得选">${splitHeroChars('算清未来三年，哪条路更值得选')}</h1>
          <p class="act-lede hero-reveal-item" style="--ri:1">并排对比两条选择的收入、支出、年终奖与抗风险底线。</p>
        </div>
        <div class="launch-grid hero-reveal-item" role="group" aria-label="选择起航场景" style="--ri:2">
          ${this.presets.map((p, i) => {
            const title = p.id === 'custom' ? '自定义我的人生' : p.label;
            const sub = p.id === 'custom' ? '从两条空白航线开始' : p.tagline;
            const routes = p.id === 'custom'
              ? '<span>A · 自定义起点预算</span><span>B · 自定义起点预算</span>'
              : `<span><i class="route-a-dot"></i>A · 月薪 ${shortWan(p.routes[0].monthlyIncome)} / 支出 ${shortWan(p.routes[0].monthlyExpense)}</span><span><i class="route-b-dot"></i>B · 月薪 ${shortWan(p.routes[1].monthlyIncome)} / 支出 ${shortWan(p.routes[1].monthlyExpense)}</span>`;
            return `<button class="launch-card" data-launch-preset="${p.id}" type="button" aria-pressed="false">
              <span class="launch-card-check" aria-hidden="true">✓</span>
              <svg class="launch-card-route" viewBox="0 0 240 50" fill="none" aria-hidden="true">
                <path d="${motifs[i]![0]}" stroke="var(--od-now)" stroke-width="1.15" stroke-linecap="round"/>
                <path d="${motifs[i]![1]}" stroke="var(--od-b)" stroke-width="1.15" stroke-linecap="round" stroke-dasharray="4 4"/>
                <circle cx="4" cy="${i % 2 === 0 ? 36 : 14}" r="2.4" fill="var(--od-now)"/>
                <circle cx="236" cy="${i % 2 === 0 ? 10 : 20}" r="2.4" fill="var(--od-b)"/>
              </svg>
              <span class="launch-card-title">${esc(title)}</span>
              <span class="launch-card-sub">${esc(sub)}</span>
              <span class="launch-card-routes">${routes}</span>
            </button>`;
          }).join('')}
        </div>
        <div class="launch-actions hero-reveal-item" style="--ri:3"><button class="primary launch-start" data-launch type="button">选好了，向右启航 →</button></div>
        <div class="launch-hint" data-launch-hint>
          <svg width="18" height="22" viewBox="0 0 18 22" fill="none" stroke="currentColor" stroke-width="1.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 2v16M4 13l5 5 5-5"/></svg>
          <span>向下滚动 · 开启 36 个月航程</span>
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
        <input class="j-name" data-f="routeName" type="text" value="${esc(r.routeName)}" aria-label="路线名称" title="点击直接修改">
        <input class="j-city" data-f="city" type="text" value="${esc(r.city)}" aria-label="城市" title="点击直接修改">
      </div>
      <div class="slider-grid">
        ${SLIDERS.filter((s) => s.key !== 'incomeGrowthRate').map((s) => {
          const raw = s.percent ? Math.round(r[s.key] * 1000) / 10 : r[s.key];
          const sliderV = Math.min(s.max, Math.max(s.min, raw));
          return `<div class="slider-cell">
            <label>${s.label}</label>
            <div class="slider-line">
              <input type="range" data-s="${s.key}" min="${s.min}" max="${s.max}" step="${s.step}" value="${sliderV}" aria-label="${s.label}滑杆">
              <input class="numeric-input" type="text" inputmode="decimal" data-n="${s.key}" min="${s.min}" max="${s.max}" step="${s.step}" value="${formatNumericInput(sliderV)}" aria-label="${s.label}数值">
            </div>
          </div>`;
        }).join('')}
      </div>
      <div class="card-events-peek" data-card-events="${side}"></div>
    </div>`;
  }

  private act1HTML(): string {
    return `<section class="act act-1" data-act="1">
      <div class="act-inner">
        <p class="act-kicker">第 1 幕 · 装船起航</p>
        <h1 class="act-title">先定两条路线的起点预算</h1>
        <p class="act-lede">拖动滑块或点击数字改写，底部实时算出首年月均净增。</p>
        <div class="preset-row" role="group" aria-label="一键剧本模板">
          ${this.presets.map((p) => `<button class="preset-chip" data-preset="${p.id}" type="button" title="${esc(p.tagline)}">${esc(p.label)}</button>`).join('')}
        </div>
        <div class="journal-duo">${this.cardHTML(0)}${this.cardHTML(1)}</div>
        <div class="preview-strip" data-preview-wrap>
          <div><span class="preview-caption" title="含预置事件、年终奖与资金利息，按首年真实账本计算">首年月均净增</span><span class="preview-text" data-preview>…</span><p class="preview-warning" data-preview-warning role="status" hidden>当前每月入不敷出，先调整收入或开支再启航。</p></div>
          <button class="primary" data-start type="button">让账本向前走 →</button>
        </div>
        <div class="sail-guide" data-hint>不必一次填完，滚动就能看见时间的力量 <span class="guide-arrow" aria-hidden="true">→</span></div>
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
      for (const s of SLIDERS.filter((def) => def.key !== 'incomeGrowthRate')) {
        const range = card.querySelector<HTMLInputElement>(`[data-s="${s.key}"]`);
        const num = card.querySelector<HTMLInputElement>(`[data-n="${s.key}"]`);
        if (!range || !num) continue;
        const push = (rawStr: string, from: 'range' | 'num') => {
          const n = parseNumericInput(rawStr);
          if (n === null) {
            num.setAttribute('aria-invalid', 'true');
            num.title = `${s.label}必须是数字`;
            return;
          }
          num.removeAttribute('aria-invalid');
          num.removeAttribute('title');
          if (from === 'range') num.value = formatNumericInput(n);
          else range.value = String(Math.min(s.max, Math.max(s.min, n)));
          paintSlider(range);
          const res = adaptRouteInput(this.store.snapshot.base[side], { [s.key]: s.percent ? n / 100 : n });
          if (res.input) this.store.setBase(side, res.input, 'act1');
          else {
            num.setAttribute('aria-invalid', 'true');
            num.title = res.errors[0] ?? `${s.label}超出可填写范围`;
          }
        };
        range.addEventListener('input', () => push(range.value, 'range'));
        num.addEventListener('focus', () => {
          const n = parseNumericInput(num.value);
          if (n !== null) num.value = String(n);
        });
        num.addEventListener('input', () => push(num.value, 'num'));
        num.addEventListener('blur', () => {
          const n = parseNumericInput(num.value);
          if (n === null) return;
          const valid = adaptRouteInput(this.store.snapshot.base[side], { [s.key]: s.percent ? n / 100 : n }).input;
          num.value = formatNumericInput(valid ? n : (s.percent ? Math.round(this.store.snapshot.base[side][s.key] * 1000) / 10 : this.store.snapshot.base[side][s.key]));
          if (!valid) num.setAttribute('aria-invalid', 'true');
        });
      }
    });

    act.querySelector('[data-start]')?.addEventListener('click', () => this.opts.onNext());
    act.querySelectorAll<HTMLInputElement>('.slider-line input[type="range"]').forEach(paintSlider);
    const hint = act.querySelector('[data-hint]') as HTMLElement;
    window.addEventListener('scroll', () => hint.classList.toggle('is-gone', window.scrollY > 60), { passive: true });
  }

  private commitField(side: Side, draft: Record<string, unknown>): void {
    const res = adaptRouteInput(this.store.snapshot.base[side], draft);
    if (res.input) this.store.setBase(side, res.input, 'act1');
  }

  private markPreset(id: string): void {
    const preset = this.presets.find((p) => p.id === id);
    const launch = this.actEls[0]!.querySelector('[data-launch]') as HTMLButtonElement;
    launch.textContent = preset?.id === 'custom' ? '自定义我的两条路线 →' : `开始对比「${preset?.shortName ?? id}」→`;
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
      for (const s of SLIDERS.filter((def) => def.key !== 'incomeGrowthRate')) {
        const range = card.querySelector<HTMLInputElement>(`[data-s="${s.key}"]`);
        const num = card.querySelector<HTMLInputElement>(`[data-n="${s.key}"]`);
        if (!range || !num) continue;
        const raw = s.percent ? Math.round(r[s.key] * 1000) / 10 : r[s.key];
        if (num !== document.activeElement) {
          num.value = formatNumericInput(raw);
          num.removeAttribute('aria-invalid');
          num.removeAttribute('title');
        }
        if (range !== document.activeElement) range.value = String(Math.min(s.max, Math.max(s.min, raw)));
        paintSlider(range);
      }
    }
  }

  /* ================= 第 2 幕 · 第一年 ================= */

  private act2HTML(): string {
    return `<section class="act act-2" data-act="2">
      <div class="act-inner act2-grid">
        <div class="act2-left">
          <p class="act-kicker">第 2 幕 · 第一年</p>
          <h2 class="act-title">第一年，两条路先拉开多少差距？</h2>
          <p class="interact-hint">点击曲线锁定月份</p>
          <div class="chart-host" data-chart2></div>
        </div>
        <div class="act2-right">
          <div class="rhythm-label">试一个首年策略</div>
          <div class="rhythm-capsules" role="group" aria-label="第一年节奏选择">
            <button class="chip is-on" data-rhythm="base" type="button" aria-pressed="true">按原计划</button>
            <button class="chip" data-rhythm="frugal" type="button" aria-pressed="false">开支省 15%</button>
            <button class="chip" data-rhythm="upskill" type="button" aria-pressed="false">花 1.8 万进修 → 次年涨薪 +15%</button>
          </div>
          <div class="year-end-duo" data-kpis2></div>
          <p class="act-summary" data-insight2></p>
          <details class="ledger-card" open>
            <summary>关键月收支与事件注记</summary>
            <div class="ledger-head">
              <h3 data-ledger-title>第 12 月航海账本与事件注记</h3>
              <div class="ledger-switch" role="group" aria-label="账本月份快捷切换">
                <button data-ledger="6" type="button">第 6 月</button>
                <button data-ledger="12" type="button" class="is-on">第 12 月</button>
                <button data-ledger="min" type="button">首年最险月</button>
              </div>
            </div>
            <div data-ledger-body></div>
          </details>
          <div class="act-nav-bar">
            <button type="button" data-go-act="1">← 返回设定</button>
            <button class="primary" type="button" data-go-act="3">进入第 2 年季风测试 →</button>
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
        const rect = host.getBoundingClientRect();
        const ripple = document.createElement('span');
        ripple.className = 'chart-lock-ripple';
        ripple.style.left = `${e.clientX - rect.left}px`;
        ripple.style.top = `${e.clientY - rect.top}px`;
        host.appendChild(ripple);
        ripple.addEventListener('animationend', () => ripple.remove(), { once: true });
      }
    });
    act.querySelectorAll<HTMLElement>('[data-rhythm]').forEach((b) => {
      b.addEventListener('click', () => {
        const next = b.dataset.rhythm as FirstYearRhythm;
        this.store.setRhythm(next, 'rhythm');
      });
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
    const host = this.actEls[2]!.querySelector('[data-kpis2]') as HTMLElement;
    const insight = this.actEls[2]!.querySelector('[data-insight2]') as HTMLElement;
    if (!snap.results[0] || !snap.results[1]) {
      host.innerHTML = '';
      insight.textContent = snap.error ?? '输入待完善';
      return;
    }
    if (!host.querySelector('[data-year-a]')) {
      host.innerHTML = `<div class="year-end-number"><span>航线 A · 一年后</span><strong class="side-a-text num" data-year-a>¥0</strong></div>
        <div class="year-end-number"><span>航线 B · 一年后</span><strong class="side-b-text num" data-year-b>¥0</strong></div>`;
    }
    const a = snap.results[0].months[11]!.closingSavings;
    const b = snap.results[1].months[11]!.closingSavings;
    const ea = host.querySelector('[data-year-a]') as HTMLElement;
    const eb = host.querySelector('[data-year-b]') as HTMLElement;
    tweenNumber(ea, a);
    tweenNumber(eb, b);
    ea.classList.toggle('risk-text', a < 0);
    eb.classList.toggle('risk-text', b < 0);
    const d = a - b;
    insight.textContent = Math.abs(d) < 500
      ? '第 1 年末几乎持平，重点看现金最低点。'
      : `第 1 年末，${d > 0 ? 'A' : 'B'} 比 ${d > 0 ? 'B' : 'A'} 多存 ${formatIntCNY(Math.abs(d))}。`;
    this.actEls[2]!.querySelectorAll<HTMLElement>('[data-rhythm]').forEach((button) => {
      const on = button.dataset.rhythm === snap.rhythm;
      button.classList.toggle('is-on', on);
      button.setAttribute('aria-pressed', String(on));
    });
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
            ${rec.extraExpense !== 0 ? `<span>大额 <span class="num">${formatIntCNY(rec.extraExpense)}</span></span>` : ''}
            ${rec.bonusIncome > 0 ? `<span>年终奖 <span class="num good-text">+${formatIntCNY(rec.bonusIncome)}</span></span>` : ''}
            <span>月末 <span class="num ${neg ? 'risk-text' : ''}">${formatIntCNY(rec.closingSavings)}</span></span>
          </div>${evs.length ? `<p class="ledger-events">◈ ${evs.map((e) => esc(e.title)).join('、')}</p>` : ''}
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
          <h2 class="act-title">遇到意外，哪条路更扛得住？</h2>
          <div class="target-switch" data-target-switch-group role="group" aria-label="压力测试对象">
            <span class="meta" style="align-self:center;padding-left:10px">测试对象</span>
            <button data-target-switch="A" type="button" class="is-on">航线 A</button>
            <button data-target-switch="B" type="button">航线 B</button>
            <button data-target-switch="both" type="button">双航线</button>
          </div>
          <p class="interact-hint">选目标路线，点卡片加压测试（再点撤销）</p>
          <div class="risk-deck" data-target="A">
            <div class="flag-rack">
              ${FLAGS.map((f) => `<button class="signal-flag" data-flag="${f.id}" type="button" aria-pressed="false" style="--flag-color:var(--route-a)" title="${esc(f.sub)}">
                  <span class="flag-top">${pennantSVG()}<em class="flag-state" aria-hidden="true">点击施加</em></span>
                  <strong>${f.label}</strong>
                  <span class="flag-desc">${esc(f.sub)}</span>
                </button>`).join('')}
            </div>
          </div>
          <div class="swan-row">
            <button class="primary swan-roll" data-swan-roll type="button">${ICON_DICE} 随机掷一枚黑天鹅</button>
            <button data-clear type="button" hidden>↺ 恢复风平浪静</button>
          </div>
          <p class="swan-announce" data-swan-announce>点上方按钮随机叠加一条意外事件（裁员、医疗、涨薪等）。</p>
          <div class="act-nav-bar">
            <button type="button" data-go-act="2">← 第一年</button>
            <button class="primary" type="button" data-go-act="4">查看 36 个月全景曲线 →</button>
          </div>
        </div>
        <div class="act3-right">
          <div class="battle-card">
            <span class="battle-eyebrow">第 24 月 · 战报</span>
            <h3 class="battle-headline" data-battle-headline></h3>
            <strong class="battle-delta num" data-battle-value></strong>
          </div>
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
        const targetColor = this.act3Target === 'B'
          ? 'var(--route-b)'
          : this.act3Target === 'both'
            ? 'var(--od-ink)'
            : 'var(--route-a)';
        const targetInk = this.act3Target === 'B'
          ? 'var(--route-b)'
          : this.act3Target === 'both'
            ? 'var(--od-ink)'
            : 'var(--od-now-ink)';
        group.style.setProperty('--target-color', targetColor);
        group.style.setProperty('--target-ink', targetInk);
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
      this.opts.onSwanPulse?.();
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
    const anchor = parent.querySelector(kpiSel) as HTMLElement | null;
    if (!anchor) return;
    const pr = parent.getBoundingClientRect();
    const ar = anchor.getBoundingClientRect();
    const vr = (anchor.querySelector('.num') as HTMLElement | null)?.getBoundingClientRect() ?? ar;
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
      const state = b.querySelector('.flag-state') as HTMLElement | null;
      if (state) state.textContent = on ? '已生效 ✓' : '点击施加';
    });
    (act.querySelector('[data-clear]') as HTMLButtonElement).hidden = snap.shocks.length === 0 && !snap.swan;
    const announce = act.querySelector('[data-swan-announce]') as HTMLElement;
    announce.innerHTML = snap.swan
      ? `${ICON_STORM}${esc(`${snap.swan.outcome.announce}（落点：${snap.swan.target === 'both' ? '两条航线' : `航线 ${snap.swan.target}`}）`)}`
      : '点上方按钮随机叠加一条意外事件（裁员、医疗、涨薪等）。';
    announce.classList.toggle('is-hit', Boolean(snap.swan));

    const headline = act.querySelector('[data-battle-headline]') as HTMLElement;
    const delta = act.querySelector('[data-battle-value]') as HTMLElement;
    const tags = act.querySelector('[data-tags]') as HTMLElement;
    const stream = act.querySelector('[data-stream]') as HTMLElement;
    if (!snap.results[0] || !snap.results[1]) {
      headline.textContent = '输入待完善';
      delta.textContent = '';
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
    const leader = Math.abs(d) < 500 ? null : d > 0 ? 'A' : 'B';
    headline.textContent = leader
      ? `第 24 月：${leader} 领先 ${formatIntCNY(Math.abs(d))}`
      : '第 24 月：两线基本持平';
    const deficitMonths = new Set(snap.results.flatMap((r) => r!.months
      .filter((m) => m.month >= 13 && m.month <= 24 && m.closingSavings < 0)
      .map((m) => m.month))).size;
    delta.textContent = deficitMonths > 0 ? `现金预警 · 缺口 ${deficitMonths} 个月` : '海况平稳 · 零缺口';
    delta.className = `battle-delta num${deficitMonths > 0 ? ' is-warning' : ''}`;

    if (this.prevY2 && ['flag', 'swan', 'swan-undo', 'clear', 'clear-one'].includes(source)) {
      const da = ya.savings - this.prevY2[0];
      const db = yb.savings - this.prevY2[1];
      if (Math.abs(da - db) >= 1) this.spawnBubble('[data-battle-value]', da - db);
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
        <h2 class="act-title">36 个月存款走势全景</h2>
        <div class="act4-balloons" data-balloons aria-label="三年年度里程碑气球"></div>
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
              <button data-play type="button">▶ 播放 36 个月竞速</button>
              <button data-speed="1" type="button" class="is-on">1x</button>
              <button data-speed="2" type="button">2x</button>
              <input type="range" class="race-cursor" data-cursor min="1" max="36" step="0.1" value="36" aria-label="播放进度（1–36 月）">
              <span class="meta" data-play-label>第 36 月</span>
            </div>
            <p class="interact-hint">悬停查月明细 · 点击暂停</p>
            <div class="chart-wrap">
              <div class="chart-host" data-chart4></div>
              <div class="chart-ruler" data-ruler hidden></div>
              <div class="chart-note" data-chart-note hidden></div>
            </div>
            <div class="act-nav-bar">
              <button type="button" data-go-act="3">← 季风变数</button>
              <button class="primary" type="button" data-go-act="5">查看三年对比结论 →</button>
            </div>
          </div>
        </div>
      </div>
    </section>`;
  }

  private wireAct4(): void {
    const act = this.actEls[4]!;
    act.querySelector('[data-balloons]')?.addEventListener('click', (e) => {
      const btn = (e.target as HTMLElement).closest<HTMLElement>('[data-balloon-month]');
      if (!btn) return;
      this.playing = false;
      this.playMonth = Number(btn.dataset.balloonMonth);
      this.updatePlayUI();
      this.renderChart4();
      this.emitRace();
    });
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
    paintSlider(cursor);
    cursor.addEventListener('input', () => {
      this.playing = false;
      this.playMonth = Number(cursor.value);
      paintSlider(cursor);
      this.updatePlayUI();
      this.renderChart4();
      this.emitRace();
    });

    const wrap = act.querySelector('.chart-wrap') as HTMLElement;
    const ruler = wrap.querySelector('[data-ruler]') as HTMLElement;
    const note = wrap.querySelector('[data-chart-note]') as HTMLElement;
    wrap.addEventListener('pointerdown', () => {
      if (!this.playing) return;
      this.playing = false;
      this.updatePlayUI();
      this.emitRace();
    });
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
    paintSlider(act.querySelector('[data-cursor]') as HTMLInputElement);
    (act.querySelector('[data-play-label]') as HTMLElement).textContent = `第 ${Math.floor(this.playMonth)} 月`;
    this.syncAct4Balloons();
    this.renderAct4Race();
  }

  private startAct4AutoPlay(): void {
    const snap = this.store.snapshot;
    if (!snap.results[0] || !snap.results[1] || !snap.comparison) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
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

  private renderAct4Race(): void {
    const act = this.actEls[4];
    if (!act) return;
    const labelA = act.querySelector('[data-final-label-a]') as HTMLElement | null;
    const labelB = act.querySelector('[data-final-label-b]') as HTMLElement | null;
    const valueA = act.querySelector('[data-final-a]') as HTMLElement | null;
    const valueB = act.querySelector('[data-final-b]') as HTMLElement | null;
    if (!labelA || !labelB || !valueA || !valueB || this.dispA.length === 0 || this.dispB.length === 0) return;
    const atEnd = this.playMonth >= 36;
    const month = Math.min(36, Math.floor(this.playMonth));
    labelA.textContent = atEnd ? '航线 A · 三年末' : `航线 A · 第 ${month} 月`;
    labelB.textContent = atEnd ? '航线 B · 三年末' : `航线 B · 第 ${month} 月`;
    setNumberNow(valueA, atEnd ? this.dispA[35]! : this.interpAt(this.dispA, this.playMonth));
    setNumberNow(valueB, atEnd ? this.dispB[35]! : this.interpAt(this.dispB, this.playMonth));
  }

  private interpAt(arr: number[], month: number): number {
    if (arr.length === 0) return 0;
    const i = Math.min(arr.length - 1, Math.floor(month) - 1);
    const f = Math.min(1, Math.max(0, month - Math.floor(month)));
    const a = arr[Math.max(0, i)]!;
    const b = arr[Math.min(arr.length - 1, i + 1)]!;
    return month >= arr.length ? arr[arr.length - 1]! : a + (b - a) * f;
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

  private startMorph(toA: number[], toB: number[]): void {
    if (this.dispA.length !== toA.length) {
      this.dispA = toA;
      this.dispB = toB;
      this.renderChart4();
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
    const cw = Math.max(420, Math.min(920, W * 0.62));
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

  private syncAct4Balloons(): void {
    this.actEls[4]?.querySelectorAll<HTMLElement>('[data-balloon-month]').forEach((el) => {
      const month = Number(el.dataset.balloonMonth);
      el.classList.toggle('is-reached', this.playMonth >= month - 0.15);
      el.classList.toggle('is-selected', Math.abs(this.playMonth - month) < 0.6);
    });
  }

  private renderAct4Balloons(snap: VoyageSnapshot): void {
    const host = this.actEls[4]!.querySelector('[data-balloons]') as HTMLElement;
    if (!snap.results[0] || !snap.results[1]) {
      host.innerHTML = '';
      return;
    }
    host.innerHTML = [12, 24, 36].map((month, idx) => {
      const a = snap.results[0]!.yearlySnapshots.find((s) => s.atMonth === month)!.savings;
      const b = snap.results[1]!.yearlySnapshots.find((s) => s.atMonth === month)!.savings;
      const gap = a - b;
      const tone = Math.abs(gap) < 500 ? 'even' : gap > 0 ? 'a' : 'b';
      const label = tone === 'even' ? '打平' : `${tone.toUpperCase()} +${shortWan(Math.abs(gap))}`;
      return `<button type="button" class="sky-balloon sky-balloon-${idx} tone-${tone}" data-balloon-month="${month}" title="点击定格第 ${month} 月">
        ${milestoneBalloonSVG(tone)}<span class="balloon-tag"><span class="balloon-year">第 ${idx + 1} 年</span><strong class="balloon-gap num">${label}</strong></span>
      </button>`;
    }).join('');
    this.syncAct4Balloons();
  }

  private renderAct4(snap: VoyageSnapshot): void {
    const act = this.actEls[4]!;
    const kpis = act.querySelector('[data-kpis4]') as HTMLElement;
    const finish = act.querySelector('[data-finish]') as HTMLElement;
    const reefs = act.querySelector('[data-reefs]') as HTMLElement;
    if (!snap.results[0] || !snap.results[1] || !snap.comparison) {
      kpis.innerHTML = '';
      finish.textContent = '';
      reefs.innerHTML = '';
      (act.querySelector('[data-balloons]') as HTMLElement).innerHTML = '';
      this.dispA = [];
      this.dispB = [];
      this.renderChart4();
      return;
    }
    if (!kpis.querySelector('[data-final-a]')) {
      kpis.innerHTML = `<div class="final-number"><span data-final-label-a>航线 A · 三年末</span><strong class="side-a-text num" data-final-a>¥0</strong></div>
        <div class="final-number"><span data-final-label-b>航线 B · 三年末</span><strong class="side-b-text num" data-final-b>¥0</strong></div>`;
    }
    const a = snap.results[0];
    const b = snap.results[1];
    const fa = kpis.querySelector('[data-final-a]') as HTMLElement;
    const fb = kpis.querySelector('[data-final-b]') as HTMLElement;
    tweenNumber(fa, a.totals.finalSavings);
    tweenNumber(fb, b.totals.finalSavings);
    fa.classList.toggle('risk-text', a.totals.finalSavings < 0);
    fb.classList.toggle('risk-text', b.totals.finalSavings < 0);
    const gap = a.totals.finalSavings - b.totals.finalSavings;
    finish.textContent = Math.abs(gap) < 500
      ? '两条航线同时到港，存款没有分出胜负。'
      : `${gap > 0 ? '航线 A' : '航线 B'} 先抵达更宽的终点，多留下 ${formatIntCNY(Math.abs(gap))}。`;
    const rc = snap.comparison.riskComparison;
    const { verdict } = fullDiagnosis(snap.comparison, snap.effective);
    const side = (i: 0 | 1) => {
      const res = snap.results[i]!;
      const prof = i === 0 ? rc.routeA : rc.routeB;
      const cls = i === 0 ? 'side-a-text' : 'side-b-text';
      const broke = verdict.danger[i].broke;
      return `<div class="reef-row ${broke ? 'is-broke' : ''}">
        <strong class="${cls}">航线 ${i === 0 ? 'A' : 'B'}</strong>
        <span>最低 ${formatIntCNY(res.totals.minBalance.amount)}（第${res.totals.minBalance.atMonth}月）· 缺口 ${prof.negativeBalanceMonths}月 · 空窗 ${prof.unemploymentMonths}月</span>
      </div>`;
    };
    reefs.innerHTML = side(0) + side(1);

    this.startMorph(a.months.map((m) => m.closingSavings), b.months.map((m) => m.closingSavings));
    this.renderAct4Balloons(snap);
  }

  /* ================= 第 5 幕 · 三年复盘 ================= */

  private act5HTML(): string {
    return `<section class="act act-5" data-act="5">
      <div class="act-inner">
        <p class="act-kicker">第 5 幕 · 三年复盘</p>
        <h2 class="act-title">三年对比结论与反超条件</h2>
        <div class="log-duo">
          <div class="log-page">
            <h3>三年账本总览</h3>
            <div class="wind-notice" data-wind-notice role="status" hidden></div>
            <p class="verdict-headline" data-headline></p>
            <div data-danger></div>
            <h3 data-opp-title>各自优势</h3>
            <div class="opp-duo" data-opp></div>
            <div class="stamp" data-stamp><span data-stamp-text>稳健远航</span><small data-stamp-name></small></div>
          </div>
          <div class="act5-right">
            <div class="catchup-card">
              <h3>怎样才能反超？</h3>
              <p class="meta" data-cu-gap></p>
              <div class="apply-undo-bar" data-apply-undo role="status" hidden></div>
              <div data-cu-sides></div>
            </div>
            <div class="log-actions">
              <button class="primary" data-postcard type="button">${ICON_POSTCARD} 保存三年对比明信片（PNG）</button>
              <button data-restart type="button">← 重选剧本</button>
              <button data-open-drawer type="button">${ICON_SLIDERS} 调整参数/事件</button>
              <button class="act5-to-finale" type="button" data-go-act="6">前往终章小结 →</button>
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
    pc.addEventListener('click', () => void this.savePostcard(pc));
    (act.querySelector('[data-wind-notice]') as HTMLElement).addEventListener('click', (e) => {
      if ((e.target as HTMLElement).closest('[data-clear-wind]')) this.store.clearShocks('clear-wind');
    });
    (act.querySelector('[data-apply-undo]') as HTMLElement).addEventListener('click', (e) => {
      if (!(e.target as HTMLElement).closest('[data-undo-apply]') || !this.appliedCatchUp) return;
      const prev = this.appliedCatchUp;
      this.appliedCatchUp = null;
      this.store.setBase(prev.side, prev.prevRoute, 'undo-catchup');
    });
    (act.querySelector('[data-cu-sides]') as HTMLElement).addEventListener('click', (e) => {
      const apply = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-apply-income]');
      if (apply) {
        const snap = this.store.snapshot;
        if (!snap.comparison) return;
        const loserIdx = snap.comparison.differences.finalSavings > 0 ? 1 : 0;
        const targetIncome = Number(apply.dataset.applyIncome);
        const updated = linkedIncomeRoute(snap.base[loserIdx]!, targetIncome);
        this.appliedCatchUp = {
          side: loserIdx,
          prevRoute: clone(snap.base[loserIdx]!),
          routeName: snap.base[loserIdx]!.routeName,
          targetIncome
        };
        this.store.setBase(loserIdx, updated, 'apply-catchup');
        return;
      }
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

  /* ================= 第 6 幕 · 彼岸停泊 ================= */

  private act6HTML(): string {
    return `<section class="act act-6" data-act="6" aria-labelledby="closing-title">
      <div class="act-inner closing-content">
        <div class="closing-logo closing-reveal" style="--li:0">${logoSVG()}</div>
        <p class="act-kicker closing-reveal" style="--li:1">第 6 幕 · 彼岸停泊</p>
        <h2 class="closing-declaration" id="closing-title"><span class="nowrap closing-line" style="--li:2">人生没有标准答案，</span><span class="nowrap closing-line" style="--li:3">但算清代价后，</span><span class="nowrap closing-line" style="--li:4">每一步都是你的选择。</span></h2>
        <p class="closing-summary closing-reveal" style="--li:5" data-closing-summary>航线正在等待一份完整的起点。</p>
        <div class="closing-actions closing-reveal" style="--li:6">
          <button class="primary" data-closing-postcard type="button">${ICON_POSTCARD} 保存三年对比明信片 PNG</button>
          <button data-closing-return type="button">回到序幕</button>
          <button data-closing-ledger type="button">${ICON_SLIDERS} 查看 36 个月明细</button>
        </div>
        <p class="closing-footer closing-reveal" style="--li:7"><span>One Decision · 另一条航线</span> <span class="closing-sep" aria-hidden="true">·</span> <span>献给每一个正在做决定的人</span></p>
      </div>
    </section>`;
  }

  private wireAct6(): void {
    const act = this.actEls[6]!;
    const postcard = act.querySelector('[data-closing-postcard]') as HTMLButtonElement;
    postcard.addEventListener('click', () => void this.savePostcard(postcard));
    act.querySelector('[data-closing-return]')?.addEventListener('click', () => this.opts.onRestart());
    act.querySelector('[data-closing-ledger]')?.addEventListener('click', () => this.opts.onOpenLedger());
  }

  async savePostcard(button: HTMLButtonElement): Promise<void> {
    if (button.disabled) return;
    const original = button.innerHTML;
    button.disabled = true;
    button.classList.add('is-generating');
    button.textContent = '正在绘制双线明信片…';
    const saved = await exportPostcard(this.store.snapshot);
    if (saved) {
      button.classList.remove('is-generating');
      button.classList.add('is-saved');
      button.textContent = '✓ 已保存';
      window.setTimeout(() => {
        button.classList.remove('is-saved');
        button.innerHTML = original;
        button.disabled = false;
      }, 2000);
    } else {
      button.classList.remove('is-generating');
      button.innerHTML = original;
      button.disabled = false;
    }
  }

  renderClosing(snap: VoyageSnapshot): void {
    const act = this.actEls[6];
    const summary = act?.querySelector('[data-closing-summary]') as HTMLElement | null;
    const postcard = act?.querySelector('[data-closing-postcard]') as HTMLButtonElement | null;
    if (!summary || !postcard) return;
    postcard.disabled = !snap.comparison;
    if (!snap.comparison) {
      summary.textContent = '航线仍在等待一份完整的起点。';
      return;
    }
    const d = snap.comparison.differences.finalSavings;
    const gap = Math.abs(d) < 500
      ? '三年后，存款打平；差异留在风险与生活节奏里。'
      : `三年后，${d > 0 ? snap.base[0].routeName : snap.base[1].routeName} 多留下 ${formatIntCNY(Math.abs(d))}。`;
    summary.textContent = `${snap.base[0].routeName} 与 ${snap.base[1].routeName} · ${gap}`;
  }

  private cuSideHTML(label: string, s: CatchUpSide, kind: 'income' | 'expense', sideCls: string, routeName: string): string {
    if (s.status === 'even') return '';
    const sideLetter = sideCls === 'side-a' ? 'A' : 'B';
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
    const apply = kind === 'income' && ok && required !== null
      ? `<button class="cu-apply-btn" type="button" data-apply-income="${required}" title="把航线 ${sideLetter} 起始月薪设为 ${formatIntCNY(required)} 并实时重算，可一键恢复">设为航线 ${sideLetter} 月薪试算 →</button>`
      : '';
    const plainMessage = kind === 'income' && ok && required !== null
      ? `把「${routeName}」起薪提到 ${formatIntCNY(required)}（后期调薪同步上浮）即可追平；点上方按钮立即按此月薪重算。`
      : s.message;
    return `<div class="cu-side ${sideCls}">
      <span class="cu-label">${label}</span>
      <div class="cu-value num">${value}${apply}</div>
      ${s.required !== null ? `<div class="cu-legend">${legends}</div>
      <div class="cu-track"><div class="cu-fill" style="width:${fillPct.toFixed(1)}%"></div><i class="cu-mark is-current" style="left:${fillPct.toFixed(1)}%"></i><i class="cu-mark" style="left:${markPct!.toFixed(1)}%"></i></div>
      <div class="cu-scale"><span>¥0</span><span>${formatIntCNY(scaleMax)}</span></div>` : ''}
      <p class="cu-msg">${esc(plainMessage)}</p>
    </div>`;
  }

  private cuReverseHTML(r: ReverseGuard, sideCls: string, routeName: string): string {
    const rawMax = Math.max(r.current, r.guard, 1) * 1.12;
    const scaleMax = Math.max(5000, Math.ceil(rawMax / 5000) * 5000);
    const fillPct = Math.min(100, (r.current / scaleMax) * 100);
    const markPct = Math.min(100, (r.guard / scaleMax) * 100);
    return `<div class="cu-side is-reverse ${sideCls}">
      <span class="cu-label">领先方降薪警戒线</span>
      <div class="cu-value num">${formatIntCNY(r.guard)}<small class="risk-text">降至此线以下将被反超</small></div>
      <div class="cu-legend"><span><i class="legend-critical"></i>临界 ${formatIntCNY(r.guard)}</span><span><i class="legend-current"></i>当前 ${formatIntCNY(r.current)}</span></div>
      <div class="cu-track"><div class="cu-fill" style="width:${fillPct.toFixed(1)}%"></div><i class="cu-mark is-current" style="left:${fillPct.toFixed(1)}%"></i><i class="cu-mark is-risk" style="left:${markPct.toFixed(1)}%"></i></div>
      <div class="cu-scale"><span>¥0</span><span>${formatIntCNY(scaleMax)}</span></div>
      <p class="cu-msg">「${esc(routeName)}」起薪跌破 ${formatIntCNY(r.guard)} 将被反超</p>
    </div>`;
  }

  private tieBreakHTML(snap: VoyageSnapshot): string {
    const gapActive = this.store.isShockActive('gap3', 'A');
    return `<div class="tie-break">
      <h4>试着打破僵局</h4>
      <p class="tie-break-copy">点一项小变量，让真实账本继续回答。</p>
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
    const oppTitle = act.querySelector('[data-opp-title]') as HTMLElement;
    const opp = act.querySelector('[data-opp]') as HTMLElement;
    const cuGap = act.querySelector('[data-cu-gap]') as HTMLElement;
    const cuSides = act.querySelector('[data-cu-sides]') as HTMLElement;
    const undoApply = act.querySelector('[data-apply-undo]') as HTMLElement;
    const stampText = act.querySelector('[data-stamp-text]') as HTMLElement;
    const stampName = act.querySelector('[data-stamp-name]') as HTMLElement;
    const pc = act.querySelector('[data-postcard]') as HTMLButtonElement;
    const notice = act.querySelector('[data-wind-notice]') as HTMLElement;
    const windSummary = activeShockSummary(snap.shocks, snap.swan);
    if (this.appliedCatchUp) {
      undoApply.hidden = false;
      undoApply.innerHTML = `<span>已临时将航线 ${this.appliedCatchUp.side === 0 ? 'A' : 'B'} 起薪设为 ${formatIntCNY(this.appliedCatchUp.targetIncome)} 重算</span><button type="button" data-undo-apply>↺ 恢复原月薪</button>`;
    } else {
      undoApply.hidden = true;
      undoApply.innerHTML = '';
    }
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
    const absDiff = Math.abs(snap.comparison.differences.finalSavings);
    const even = absDiff < 500;
    headline.textContent = even
      ? `两条航线三年末存款打平（差额 ${formatIntCNY(absDiff)}），胜负在风险与生活节奏。`
      : verdict.headline;
    stampText.textContent = verdict.stamp;
    stampName.textContent = verdict.winnerName;
    const cashLines = snap.results.map((result, side) => {
      if (!result) return '';
      const min = result.totals.minBalance;
      return `${side === 0 ? 'A' : 'B'} ${formatIntCNY(min.amount)}（第${min.atMonth}月）`;
    }).filter(Boolean);
    const breakLines = snap.results.flatMap((result, side) => {
      if (!result) return [];
      const first = result.months.find((month) => month.closingSavings < 0);
      if (!first) return [];
      const worst = result.months.reduce((low, month) => month.closingSavings < low.closingSavings ? month : low, first);
      return [`${side === 0 ? 'A' : 'B'} 第${first.month}月断裂 · 缺口 ${formatIntCNY(Math.abs(worst.closingSavings))}（第${worst.month}月）`];
    });
    danger.innerHTML = `<p class="danger-item ${breakLines.length ? 'is-broke' : ''}">现金底线：${cashLines.join(' · ')}${breakLines.length ? `；${breakLines.join('；')}` : ' · 全程未断裂'}</p>`;
    const winCol = (name: string, gained: string[], cls: string) => `
      <div class="opp-col">
        <h4 class="${cls}">${esc(name)}</h4>
        <ul>${gained.slice(0, 3).map((g) => `<li>${esc(g)}</li>`).join('')}</ul>
      </div>`;
    oppTitle.textContent = '各自优势';
    opp.innerHTML = even
      ? [0, 1].map((side) => {
          const base = snap.base[side]!;
          const result = snap.results[side]!;
          return `<div class="opp-col">
          <h4 class="${side === 0 ? 'side-a' : 'side-b'}-text">${esc(base.routeName ?? `航线 ${side === 0 ? 'A' : 'B'}`)}</h4>
          <p class="ledger-events">现金底线 ${formatIntCNY(result.totals.minBalance.amount)}</p>
          <p class="ledger-events">每月生活支出 ${formatIntCNY(base.monthlyExpense ?? 0)}</p>
        </div>`;
        }).join('')
      : winCol(`A · ${snap.base[0].routeName}`, verdict.opportunity.a.gained, 'side-a-text')
        + winCol(`B · ${snap.base[1].routeName}`, verdict.opportunity.b.gained, 'side-b-text');
    if (!catchUp) {
      cuGap.textContent = '';
      cuSides.innerHTML = '';
      return;
    }
    cuGap.textContent = catchUp.status === 'even'
      ? '两船三年末存款差额不足 ¥500'
      : `落后方反超条件（差额 ${formatIntCNY(Math.abs(catchUp.gap))}）`;
    const loserCls = snap.comparison.differences.finalSavings > 0 ? 'side-b' : 'side-a';
    const winnerCls = loserCls === 'side-b' ? 'side-a' : 'side-b';
    const secondLever = catchUp.reverse
      ? this.cuReverseHTML(catchUp.reverse, winnerCls, snap.base[winnerCls === 'side-a' ? 0 : 1]!.routeName)
      : this.cuSideHTML('每月支出需压到', catchUp.expense, 'expense', loserCls, snap.base[loserCls === 'side-a' ? 0 : 1]!.routeName);
    cuSides.innerHTML = catchUp.status === 'even'
      ? `<p class="cu-msg good-text">旗鼓相当，无需追赶；胜负在风险与生活节奏。</p>${this.tieBreakHTML(snap)}`
      : this.cuSideHTML('加薪追平线', catchUp.income, 'income', loserCls, snap.base[loserCls === 'side-a' ? 0 : 1]!.routeName)
        + secondLever;
  }

  /* ================= 动态渲染 / 场景同步 / 美术锚定 ================= */

  private renderDynamic(snap: VoyageSnapshot, source: string): void {
    const preview = this.actEls[1]!.querySelector('[data-preview]') as HTMLElement;
    const previewWrap = this.actEls[1]!.querySelector('[data-preview-wrap]') as HTMLElement;
    const previewWarning = this.actEls[1]!.querySelector('[data-preview-warning]') as HTMLElement;
    const nets = [0, 1].map((side): number => {
      const res = snap.results[side];
      return res ? Math.round((res.months[11]!.closingSavings - (snap.base[side]?.initialSavings ?? 0)) / 12) : 0;
    });
    const short = snap.results.every(Boolean) && nets.some((net) => net < 0);
    preview.innerHTML = [0, 1].map((side) => `<span data-preview-net="${nets[side]!}" class="${nets[side]! < 0 ? 'risk-text' : ''}">${side === 0 ? 'A' : 'B'} ${formatIntCNY(nets[side]!)}</span>`).join(' · ');
    preview.classList.remove('risk-text');
    previewWrap.classList.toggle('is-short', short);
    previewWarning.hidden = !short;
    if (short) {
      const sides = nets.map((net, side) => net < 0 ? (side === 0 ? 'A' : 'B') : '').filter(Boolean).join(' 与 ');
      preview.title = `航线 ${sides} 首年月均净增为负，先调整收入或开支再启航。`;
    } else preview.title = '按首年真实账本计算，包含预置事件、年终奖与资金利息。';
    for (const side of [0, 1] as const) {
      const route = snap.base[side];
      const events = route.lifeEvents ?? [];
      const peek = this.actEls[1]!.querySelector(`[data-card-events="${side}"]`) as HTMLElement;
      const summary = `${events.length ? '含' : '暂无'} ${events.length} 个预设节点 · 年终 ${route.annualBonusMonths ?? 0} 薪 · 理财 ${Math.round((route.savingsYieldRate ?? 0) * 1000) / 10}%`;
      const editLabel = events.length ? '查看/修改 ↗' : '添加节点 ↗';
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
    this.opts.onShockLevel?.(Math.min(4, snap.shocks.length + (snap.swan ? 1 : 0)));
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
  renderArt(): void {
    if (window.innerWidth <= 900) return;
    this.renderChart2(this.store.snapshot);
    this.renderChart4();
  }
}