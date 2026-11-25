import {
  bgLayer, terrainLayer, destinationLayer, seaLayer, fgLayer, boatSVG, miniBoatSVG, seaEcologyHTML,
  SEA_RATIO, PROLOGUE_SEA_RATIO, type SeaEcologyData,
} from './art';

export type ThemeMode = 'auto' | 'paper' | 'night';

export interface VoyageOpts {
  onChapter(index: number): void;
  onProgress(p: number): void;
  onJump(index: number): void;
  onAutoTheme?(night: boolean): void;
  isDrawerOpen?(): boolean;
}

const ACT_COUNT = 7;
const TRAVEL_VW = ACT_COUNT - 1;
const WORLD_VW = 7.24;
const MID_VW = ACT_COUNT;
const BG_PARALLAX = 0.25;
const COAST_VW = 4.6;
const COAST_TRAVEL_VW = 3.6;
const FG_PARALLAX = 1.35;
const BG_VW = WORLD_VW + TRAVEL_VW * BG_PARALLAX;
const FG_VW = WORLD_VW + TRAVEL_VW * FG_PARALLAX;
const LAMBDA = 6.8;
const JUMP_GLIDE_MS = 780;
const SCALE_NAMES = ['序幕', '设定', '第一年', '季风', '曲线', '结论', '终章'];

/** 七幕天色关键帧：静默黎明 → 清晨暖雾 → 清朗白昼 → 季风青灰 → 琥珀落日 → 暮紫霞 → 深夜星港 */
const SKY_JOURNEY: Array<[number[], number[]]> = [
  [[228, 217, 205], [244, 238, 226]],
  [[232, 224, 212], [244, 239, 228]],
  [[218, 229, 232], [242, 241, 233]],
  [[196, 207, 211], [228, 231, 226]],
  [[216, 189, 162], [238, 218, 194]],
  [[154, 138, 162], [208, 182, 182]],
  [[14, 21, 32], [14, 21, 32]],
];
const SKY_TWILIGHT_MID: [number[], number[]] = [[66, 70, 102], [60, 68, 96]];
const SEA_DAY: [number[], number[]] = [[227, 231, 228], [213, 220, 217]];
const SEA_DUSK: [number[], number[]] = [[194, 192, 198], [176, 178, 186]];
const SEA_NIGHT: [number[], number[]] = [[22, 32, 46], [18, 26, 38]];
const SKY_DAY: Array<[number[], number[]]> = [
  [[227, 216, 204], [244, 238, 226]],
  [[232, 223, 210], [244, 239, 228]],
  [[220, 230, 232], [242, 241, 233]],
  [[201, 212, 214], [232, 234, 228]],
  [[234, 217, 190], [244, 236, 220]],
  [[227, 198, 192], [240, 226, 214]],
  [[239, 234, 225], [234, 227, 215]],
];
const SKY_NIGHT: Array<[number[], number[]]> = [
  [[13, 20, 31], [12, 18, 27]],
  [[19, 28, 42], [15, 22, 32]],
  [[16, 26, 40], [15, 22, 32]],
  [[18, 32, 44], [16, 24, 35]],
  [[26, 34, 48], [19, 26, 38]],
  [[36, 36, 56], [22, 26, 40]],
  [[14, 21, 32], [14, 21, 32]],
];
const STORM_DAY: [number[], number[]] = [[164, 174, 180], [206, 210, 205]];
const STORM_NIGHT: [number[], number[]] = [[9, 15, 25], [11, 17, 27]];

const WAKE_SVG = `<svg class="wake" width="96" height="14" viewBox="0 0 96 14" aria-hidden="true">
  <path d="M2 5 Q 24 1.5 46 5 T 94 5" fill="none" stroke="var(--od-tick)" stroke-width="1" stroke-linecap="round"/>
  <path d="M10 10 Q 32 6.5 54 10 T 90 10" fill="none" stroke="var(--od-tick)" stroke-width="0.7" opacity="0.6" stroke-linecap="round"/>
</svg>`;

function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function lerpColor(a: number[], b: number[], t: number): number[] {
  return a.map((v, i) => v + ((b[i] ?? v) - v) * t);
}

function rgb(c: number[]): string {
  return `rgb(${Math.round(c[0] ?? 0)},${Math.round(c[1] ?? 0)},${Math.round(c[2] ?? 0)})`;
}

/**
 * 单一 sticky 纵向驱动横向七幕航海：一线性映射 + 帧率无关指数阻尼（λ=6.8）。
 * 只有显式导航使用可中断 glide；滚轮、触摸与指针输入立即交还滚动控制。
 * 场景微交互：海面涟漪 / 连续月份帆船身位 / 漂流瓶与年度浮标 / 灯塔光束 / 七站刻度 / 数据天气。
 */
export class Voyage {
  private container: HTMLElement;
  private stage: HTMLElement;
  private bg: HTMLElement;
  private terrain: HTMLElement;
  private mid: HTMLElement;
  private fg: HTMLElement;
  private seaHost: HTMLElement;
  private destination: HTMLElement;
  private boatA: HTMLElement;
  private boatB: HTMLElement;
  private wakeA: HTMLElement;
  private wakeB: HTMLElement;
  private boatNote: HTMLElement;
  private seaFx: HTMLElement;
  private seaLife: HTMLElement;
  private seaHint: HTMLElement;
  private reflection: SVGGElement | null = null;
  private scaleBoat: HTMLElement;
  private scaleStops: HTMLElement[] = [];
  private opts: VoyageOpts;

  private target = 0;
  private cur = 0;
  private raf = 0;
  private lastT = 0;
  private glide: { from: number; to: number; start: number; dur: number } | null = null;
  private glideExpectedY = 0;
  private heel = 0;
  private wakeLevel: [number, number] = [0, 0];
  private chapter = -1;
  private themeMode: ThemeMode = 'auto';
  private resolvedNight = false;
  private lastSky = '';
  private storm = false;
  private stormK = 0;
  private shockLevel = 0;
  private swanTimer = 0;
  private activeSkyP = -1;
  private W = 0;
  private H = 0;
  private shortViewport = false;
  mobile = false;
  private reduced = false;
  private acts: HTMLElement[] = [];
  private boatNames: [string, string] = ['航线 A', '航线 B'];
  private boatSavings: [number, number] = [0, 0];
  private boatSeries: [number[], number[]] = [Array<number>(36).fill(0), Array<number>(36).fill(0)];
  private seaData: SeaEcologyData = {
    bottles: ['等待真实账本。', '等待真实账本。', '等待真实账本。', '等待真实账本。'],
    buoys: [12, 24, 36].map((month) => ({ month, text: `第 ${month} 月 · 等待真实账本` })),
  };
  private race: { month: number; a: number; b: number } | null = null;
  private noteSide: 0 | 1 | null = null;
  private curLeadPx = 0;
  private targetLeadPx = 0;
  private seaRatio = SEA_RATIO;

  constructor(container: HTMLElement, opts: VoyageOpts) {
    this.container = container;
    this.opts = opts;
    this.stage = container.querySelector('.stage') as HTMLElement;
    this.bg = container.querySelector('.layer-bg') as HTMLElement;
    this.terrain = container.querySelector('.layer-terrain') as HTMLElement;
    this.mid = container.querySelector('.layer-mid') as HTMLElement;
    this.fg = container.querySelector('.layer-fg') as HTMLElement;
    this.seaHost = container.querySelector('.sea-host') as HTMLElement;
    this.reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const boats = document.createElement('div');
    boats.className = 'boats';
    boats.innerHTML = `<div class="boat boat-a" role="button" tabindex="0" aria-label="探查航线 A 小船">${boatSVG('magenta', 95)}${WAKE_SVG}</div><div class="boat boat-b" role="button" tabindex="0" aria-label="探查航线 B 小船">${boatSVG('ink', 85)}${WAKE_SVG}</div>`;
    this.stage.appendChild(boats);
    this.boatA = boats.querySelector('.boat-a') as HTMLElement;
    this.boatB = boats.querySelector('.boat-b') as HTMLElement;
    this.wakeA = this.boatA.querySelector('.wake') as HTMLElement;
    this.wakeB = this.boatB.querySelector('.wake') as HTMLElement;
    this.boatNote = document.createElement('div');
    this.boatNote.className = 'boat-note';
    this.boatNote.hidden = true;
    this.stage.appendChild(this.boatNote);

    this.seaFx = document.createElement('div');
    this.seaFx.className = 'sea-fx';
    this.stage.appendChild(this.seaFx);

    this.destination = document.createElement('div');
    this.destination.className = 'destination-scene';
    this.destination.setAttribute('aria-hidden', 'true');
    this.stage.appendChild(this.destination);

    this.seaLife = document.createElement('div');
    this.seaLife.className = 'sea-life';
    this.stage.appendChild(this.seaLife);
    this.seaLife.addEventListener('click', this.onSeaLifeClick);

    this.seaHint = document.createElement('p');
    this.seaHint.className = 'sea-hint';
    this.seaHint.setAttribute('aria-hidden', 'true');
    this.seaHint.textContent = '海面可互动 · 点击起涟漪 · 悬停小船 / 浮标 / 漂流瓶查实时账本';
    this.stage.appendChild(this.seaHint);

    const scale = document.createElement('div');
    scale.className = 'voyage-scale';
    scale.setAttribute('aria-label', '七站航程刻度');
    scale.innerHTML = `<div class="scale-track">
      ${SCALE_NAMES.map((name, i) => {
    const num = String(i).padStart(2, '0');
    return `<button class="scale-stop" data-stop="${i}" type="button" style="left:${(i / (ACT_COUNT - 1)) * 100}%" title="跳转至 ${num} ${name}"><span class="scale-num">${num}</span><span class="scale-name">${name}</span></button>`;
  }).join('')}
      <span class="scale-boat">${miniBoatSVG()}</span>
    </div>`;
    this.stage.appendChild(scale);
    this.scaleBoat = scale.querySelector('.scale-boat') as HTMLElement;
    this.scaleStops = Array.from(scale.querySelectorAll('.scale-stop')) as HTMLElement[];
    this.scaleStops.forEach((b) => b.addEventListener('click', () => this.opts.onJump(Number(b.dataset.stop))));

    this.acts = Array.from(this.mid.querySelectorAll('.act')) as HTMLElement[];

    window.addEventListener('scroll', this.onScroll, { passive: true });
    window.addEventListener('resize', this.layout);
    window.addEventListener('wheel', this.markInput, { passive: true });
    window.addEventListener('touchstart', this.markInput, { passive: true });
    window.addEventListener('pointerdown', this.markInput, { passive: true });
    window.addEventListener('keydown', this.markInput);
    document.addEventListener('visibilitychange', this.onVis);
    this.stage.addEventListener('pointerdown', this.onSeaClick);
    this.container.addEventListener('click', this.onLighthouse);
    this.container.addEventListener('keydown', this.onLighthouseKey);
    for (const [boat, side] of [[this.boatA, 0], [this.boatB, 1]] as Array<[HTMLElement, 0 | 1]>) {
      boat.addEventListener('pointerenter', () => this.showBoatNote(side));
      boat.addEventListener('click', () => this.showBoatNote(side));
      boat.addEventListener('pointerleave', () => this.hideBoatNote());
      boat.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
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

  private markInput = (): void => {
    this.glide = null;
  };

  private onVis = (): void => {
    if (document.hidden) {
      cancelAnimationFrame(this.raf);
      this.raf = 0;
    } else if (!this.raf) {
      this.lastT = performance.now();
      this.raf = requestAnimationFrame(this.tick);
    }
  };

  get mode(): ThemeMode {
    return this.themeMode;
  }

  get isNight(): boolean {
    return this.resolvedNight;
  }

  setThemeMode(mode: ThemeMode): void {
    this.themeMode = mode;
    this.lastSky = '';
    this.activeSkyP = -1;
    if (mode !== 'auto') {
      for (const root of [document.documentElement, this.stage]) {
        root.style.removeProperty('--od-sea');
        root.style.removeProperty('--od-sea-deep');
        root.style.removeProperty('--od-star-op');
      }
      this.resolvedNight = mode === 'night';
    } else {
      this.resolvedNight = this.mobile ? this.chapter >= 6 : this.cur >= 0.905;
    }
    this.paintSky(this.cur, 0);
    this.opts.onAutoTheme?.(this.resolvedNight);
  }

  setTheme(night: boolean): void {
    this.setThemeMode(night ? 'night' : 'paper');
  }

  private isStormActive(p = this.cur): boolean {
    return this.storm && p >= 0.25 && p <= 0.78;
  }

  setShockLevel(level: number): void {
    this.shockLevel = Math.max(0, Math.min(4, Math.round(level)));
    this.stage.dataset.shockLevel = String(this.mobile ? this.shockLevel : (this.cur >= 0.25 && this.cur <= 0.78 ? this.shockLevel : 0));
  }

  pulseBlackSwan(): void {
    if (this.reduced || this.mobile) return;
    window.clearTimeout(this.swanTimer);
    this.stage.classList.remove('is-swan-pulse');
    void this.stage.offsetWidth;
    this.stage.classList.add('is-swan-pulse');
    this.swanTimer = window.setTimeout(() => this.stage.classList.remove('is-swan-pulse'), 850);
  }

  /** 赤字风暴：天空转沉 + 海面浪速加快 */
  setStorm(on: boolean): void {
    if (this.storm === on) return;
    this.storm = on;
    this.stage.classList.toggle('is-storm', this.mobile ? on : this.isStormActive(this.cur));
    if (this.mobile) this.stormK = on ? 1 : 0;
    this.lastSky = '';
    this.activeSkyP = -1;
  }

  /** 小船探查数据：航线名、当前幕存款与完整 36 月连续序列。 */
  setBoatData(names: [string, string], savings: [number, number], series: [number[], number[]]): void {
    this.boatNames = names;
    this.boatSavings = savings;
    this.boatSeries = series;
    if (this.noteSide !== null) this.fillBoatNote(this.noteSide);
  }

  setSeaData(data: SeaEcologyData): void {
    this.seaData = data;
    this.renderSeaLife();
  }

  private renderSeaLife(): void {
    this.seaLife.innerHTML = this.mobile ? '' : seaEcologyHTML(this.seaData, this.W, this.H);
  }

  private onSeaLifeClick = (e: MouseEvent): void => {
    const trigger = (e.target as HTMLElement).closest<HTMLElement>('[data-bottle], [data-buoy]');
    if (!trigger) return;
    const open = !trigger.classList.contains('is-open');
    this.seaHint.classList.add('is-discovered');
    this.seaLife.querySelectorAll<HTMLElement>('[data-bottle], [data-buoy]').forEach((el) => {
      el.classList.remove('is-open');
      el.setAttribute('aria-expanded', 'false');
    });
    trigger.classList.toggle('is-open', open);
    trigger.setAttribute('aria-expanded', String(open));
    if (open) this.fitSeaNote(trigger);
  };

  private fitSeaNote(trigger: HTMLElement): void {
    const note = trigger.querySelector<HTMLElement>('.buoy-note, .bottle-note');
    if (!note) return;
    trigger.style.setProperty('--note-shift', '0px');
    const rect = note.getBoundingClientRect();
    let shift = 0;
    if (rect.left < 12) shift += 12 - rect.left;
    if (rect.right > this.W - 12) shift -= rect.right - (this.W - 12);
    trigger.style.setProperty('--note-shift', `${shift.toFixed(1)}px`);
  }

  /** 第 4 幕播放期间：船身位跟随播放月份实时拉锯，仍经过同一低通通道。 */
  setRace(month: number | null, a = 0, b = 0): void {
    this.race = month === null ? null : { month, a, b };
  }

  private showBoatNote(side: 0 | 1): void {
    this.seaHint.classList.add('is-discovered');
    this.noteSide = side;
    this.fillBoatNote(side);
    this.boatNote.hidden = false;
    this.positionBoatNote();
  }

  private fillBoatNote(side: 0 | 1): void {
    const current = this.savingsAtProgress(this.cur);
    const s = this.race ? (side === 0 ? this.race.a : this.race.b) : (this.cur <= 0.2 ? this.boatSavings[side] : current[side]);
    const cls = side === 0 ? 'side-a-text' : 'side-b-text';
    const money = `${s < 0 ? '−' : ''}¥${Math.abs(Math.round(s)).toLocaleString('zh-CN')}`;
    const name = this.boatNames[side].replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] ?? c);
    this.boatNote.innerHTML = `<strong class="${cls}">${name}</strong> · 当前存款 <span class="num ${s < 0 ? 'risk-text' : cls}">${money}</span>`;
  }

  private positionBoatNote(): void {
    if (this.noteSide === null || this.boatNote.hidden) return;
    const boat = this.noteSide === 0 ? this.boatA : this.boatB;
    const m = /translate3d\(([-\d.]+)px, ([-\d.]+)px/.exec(boat.style.transform);
    if (!m) return;
    const bx = Number(m[1]) + (this.noteSide === 0 ? 47 : 42);
    const by = Number(m[2]) - 4;
    this.boatNote.style.left = `${Math.min(this.W - 130, Math.max(130, bx))}px`;
    this.boatNote.style.top = `${by}px`;
  }

  private hideBoatNote(): void {
    this.noteSide = null;
    this.boatNote.hidden = true;
  }

  private onSeaClick = (e: PointerEvent): void => {
    if (this.mobile || this.reduced) return;
    const seaY = this.H * this.seaRatio;
    if (e.clientY < seaY + 2) return;
    if ((e.target as HTMLElement).closest('button, input, select, a, .boat')) return;
    this.seaHint.classList.add('is-discovered');
    const rip = document.createElement('div');
    rip.className = 'sea-ripple';
    rip.style.left = `${e.clientX}px`;
    rip.style.top = `${e.clientY}px`;
    let splash = '';
    for (let i = 0; i < 4; i++) {
      const sx = (i - 1.5) * 9;
      const sy = -14 - (i % 2) * 8;
      splash += `<b style="--sx:${sx}px; --sy:${sy}px; left:${sx / 3}px"></b>`;
    }
    rip.innerHTML = `<i></i><i></i>${splash}`;
    this.seaFx.appendChild(rip);
    window.setTimeout(() => rip.remove(), 760);
  };

  private onLighthouse = (e: MouseEvent): void => {
    const g = (e.target as HTMLElement).closest('.od-lighthouse');
    if (!g) return;
    g.classList.remove('is-pulsing');
    void (g as SVGElement).getBoundingClientRect();
    g.classList.add('is-pulsing');
    window.setTimeout(() => g.classList.remove('is-pulsing'), 950);
  };

  private onLighthouseKey = (e: KeyboardEvent): void => {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    const g = (e.target as HTMLElement).closest?.('.od-lighthouse');
    if (!g) return;
    e.preventDefault();
    g.classList.add('is-pulsing');
    window.setTimeout(() => g.classList.remove('is-pulsing'), 950);
  };

  layout = (): void => {
    this.W = window.innerWidth;
    this.H = window.innerHeight;
    this.shortViewport = this.W > 900 && this.H < 680;
    this.mobile = this.W <= 900 || this.H < 680;
    this.container.classList.toggle('is-mobile', this.W <= 900);
    this.container.classList.toggle('is-vertical', this.mobile);

    if (this.mobile) {
      this.bg.style.width = '100%';
      this.terrain.style.width = '100%';
      this.mid.style.width = '100%';
      this.fg.style.width = '100%';
      this.bg.innerHTML = '';
      this.terrain.innerHTML = '';
      this.fg.innerHTML = '';
      this.seaHost.innerHTML = seaLayer(this.W, this.H);
      this.destination.innerHTML = '';
      this.reflection = null;
      this.seaLife.innerHTML = '';
      this.acts.forEach((a) => {
        a.style.left = '';
        a.style.width = '';
        a.style.transform = '';
        a.style.opacity = '';
        a.inert = false;
        a.removeAttribute('aria-hidden');
      });
      this.acts[6]?.classList.add('is-entered');
      this.bg.style.transform = '';
      this.terrain.style.transform = '';
      this.mid.style.transform = '';
      this.seaLife.style.transform = '';
      this.fg.style.transform = '';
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
    this.reflection = this.seaHost.querySelector<SVGGElement>('.od-reflection');
    this.fg.innerHTML = fgLayer(this.W * FG_VW, this.H);
    this.destination.innerHTML = destinationLayer(this.W, this.H);
    this.renderSeaLife();
    this.acts.forEach((a, i) => {
      a.style.left = `${i * this.W}px`;
      a.style.width = `${this.W}px`;
    });
  };

  private progressAt(y: number): number {
    const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    return Math.min(1, Math.max(0, y / maxScroll));
  }

  private syncAutoMobileTheme(): void {
    if (!this.mobile || this.themeMode !== 'auto') return;
    const nextNight = this.chapter >= 6;
    if (nextNight !== this.resolvedNight) {
      this.resolvedNight = nextNight;
      this.opts.onAutoTheme?.(nextNight);
    }
    document.documentElement.style.removeProperty('--od-sky-top');
    document.documentElement.style.removeProperty('--od-sky-bottom');
    this.paintSky(this.cur, 0);
  }

  private onScroll = (): void => {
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

  private setChapter(i: number): void {
    if (i !== this.chapter) {
      this.chapter = i;
      this.scaleStops.forEach((b, k) => b.classList.toggle('is-current', k === i));
      this.opts.onChapter(i);
    }
  }

  private startGlide(toY: number, dur: number): void {
    if (this.reduced) {
      window.scrollTo(0, toY);
      this.target = this.progressAt(toY);
      return;
    }
    this.glide = { from: window.scrollY, to: toY, start: performance.now(), dur };
    this.glideExpectedY = window.scrollY;
  }

  private paintSky(p: number, dt: number): void {
    const stormOn = this.isStormActive(p);
    this.stage.classList.toggle('is-storm', stormOn);
    const activeShock = p >= 0.25 && p <= 0.78 ? this.shockLevel : 0;
    if (this.stage.dataset.shockLevel !== String(activeShock)) this.stage.dataset.shockLevel = String(activeShock);
    const stormTarget = stormOn ? 1 : 0;
    if (this.reduced) this.stormK = stormTarget;
    else this.stormK += (stormTarget - this.stormK) * (1 - Math.exp(-3 * dt));
    if (Math.abs(stormTarget - this.stormK) < 0.001) this.stormK = stormTarget;

    if (this.themeMode === 'auto') {
      const nextNight = this.mobile
        ? this.chapter >= 6
        : this.reduced ? p >= 0.905 : (this.resolvedNight ? p > 0.865 : p >= 0.905);
      if (nextNight !== this.resolvedNight) {
        this.resolvedNight = nextNight;
        this.opts.onAutoTheme?.(nextNight);
      }
      let seaTop: number[];
      let seaDeep: number[];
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
      const starOp = p < 0.68
        ? 0
        : p < 0.833 ? ((p - 0.68) / 0.153) * 0.20 : 0.20 + Math.min(1, (p - 0.833) / 0.147) * 0.65;
      this.stage.style.setProperty('--od-sea', rgb(seaTop));
      this.stage.style.setProperty('--od-sea-deep', rgb(seaDeep));
      this.stage.style.setProperty('--od-star-op', starOp.toFixed(3));
    }

    if (Math.abs(p - this.activeSkyP) < 0.0005 && this.stormK === stormTarget) return;
    this.activeSkyP = p;
    const f = Math.min(SKY_JOURNEY.length - 1 - 0.001, Math.max(0, p * (ACT_COUNT - 1)));
    const i = Math.floor(f);
    const t = f - i;
    let top: number[];
    let bottom: number[];
    if (this.themeMode === 'auto') {
      if (i < 5) {
        top = lerpColor(SKY_JOURNEY[i]![0], SKY_JOURNEY[i + 1]![0], t);
        bottom = lerpColor(SKY_JOURNEY[i]![1], SKY_JOURNEY[i + 1]![1], t);
      } else {
        const s = t * t * (3 - 2 * t);
        if (s < 0.55) {
          const u = s / 0.55;
          top = lerpColor(SKY_JOURNEY[5]![0], SKY_TWILIGHT_MID[0], u);
          bottom = lerpColor(SKY_JOURNEY[5]![1], SKY_TWILIGHT_MID[1], u);
        } else {
          const u = (s - 0.55) / 0.45;
          top = lerpColor(SKY_TWILIGHT_MID[0], SKY_JOURNEY[6]![0], u);
          bottom = lerpColor(SKY_TWILIGHT_MID[1], SKY_JOURNEY[6]![1], u);
        }
      }
    } else {
      const kf = this.resolvedNight ? SKY_NIGHT : SKY_DAY;
      top = lerpColor(kf[i]![0], kf[i + 1]![0], t);
      bottom = lerpColor(kf[i]![1], kf[i + 1]![1], t);
    }
    if (this.stormK > 0.005) {
      const sk = this.resolvedNight ? STORM_NIGHT : STORM_DAY;
      top = lerpColor(top, sk[0], this.stormK * 0.55);
      bottom = lerpColor(bottom, sk[1], this.stormK * 0.55);
    }
    const key = `${rgb(top)}|${rgb(bottom)}`;
    if (key === this.lastSky && this.stormK < 0.004) return;
    this.lastSky = key;
    this.stage.style.setProperty('--od-sky-top', rgb(top));
    this.stage.style.setProperty('--od-sky-bottom', rgb(bottom));
    if (this.mobile) {
      document.documentElement.style.removeProperty('--od-sky-top');
      document.documentElement.style.removeProperty('--od-sky-bottom');
    } else {
      document.documentElement.style.setProperty('--od-sky-top', rgb(top));
      document.documentElement.style.setProperty('--od-sky-bottom', rgb(bottom));
    }
  }

  private tick = (t: number): void => {
    this.raf = requestAnimationFrame(this.tick);
    const dt = Math.min(0.05, Math.max(0.001, (t - this.lastT) / 1000));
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

  private revealActs(p: number): void {
    const openingFade = this.reduced ? 1 : Math.min(1, Math.max(0, 1 - p / 0.11));
    this.acts[0]?.style.setProperty('--opening-fade', openingFade.toFixed(4));
    this.acts[0]?.style.setProperty('--opening-shift', `${(-32 * (1 - openingFade)).toFixed(2)}px`);
    this.acts[0]?.style.setProperty('--opening-scale', (1 + 0.03 * (1 - openingFade)).toFixed(4));
    const prologue = this.acts[0];
    const prologueActive = Math.round(p * (ACT_COUNT - 1)) === 0;
    if (prologue) {
      prologue.inert = !prologueActive;
      prologue.setAttribute('aria-hidden', String(!prologueActive));
    }
    for (let i = 1; i < this.acts.length; i++) {
      const act = this.acts[i]!;
      const center = i / (ACT_COUNT - 1);
      const d = Math.abs(p - center);
      const raw = this.reduced ? 1 : i === 6
        ? Math.min(1, Math.max(0, (p - 0.84) / 0.04))
        : Math.min(1, Math.max(0, 1 - (d - 0.04) / 0.14));
      const reveal = i === 6 ? raw : 1 - Math.pow(1 - raw, 3);
      act.style.opacity = (i === 6 ? reveal : 0.15 + 0.85 * reveal).toFixed(4);
      act.style.transform = i === 6 ? 'none' : `translate3d(0, ${((1 - reveal) * 18).toFixed(2)}px, 0)`;
      if (i === 6) {
        if (this.reduced || p >= 0.915) act.classList.add('is-entered');
        else if (p < 0.80) act.classList.remove('is-entered');
      }
      const active = Math.round(p * (ACT_COUNT - 1)) === i;
      act.inert = !active;
      act.setAttribute('aria-hidden', String(!active));
    }
    const waypoint = Math.round(p * (ACT_COUNT - 1));
    this.stage.classList.toggle('is-charting', waypoint === 4);
    this.stage.classList.toggle('is-destination', p >= 0.82);
    this.stage.classList.toggle('is-mooring', p >= 0.92);
  }

  private placeSky(p: number): void {
    const travel = (ACT_COUNT - 1) * this.W;
    const screenX = this.W * (0.16 + p * 0.68);
    const skyX = screenX + p * travel * BG_PARALLAX;
    let arcY: number;
    if (p <= 0.86) {
      const u = p / 0.86;
      arcY = 0.56 - 0.30 * Math.sin(u * Math.PI);
    } else {
      const m = Math.min(1, (p - 0.86) / 0.14);
      arcY = 0.54 - 0.24 * m;
    }
    const skyY = this.H * arcY;
    this.bg.style.setProperty('--celestial-x', `${skyX.toFixed(1)}px`);
    this.bg.style.setProperty('--celestial-y', `${skyY.toFixed(1)}px`);
    if (this.reflection) {
      this.reflection.style.transform = `translateX(${(screenX + p * travel).toFixed(1)}px)`;
    }
    this.stage.classList.toggle('is-windy', p >= 0.48 && p <= 0.72);
  }

  private placeSea(p: number): void {
    const opening = Math.min(1, Math.max(0, p / 0.2));
    const baseRatio = !this.mobile && this.H <= 780 ? 0.83 : SEA_RATIO;
    this.seaRatio = PROLOGUE_SEA_RATIO + (baseRatio - PROLOGUE_SEA_RATIO) * opening;
    const seaHeight = 1 - this.seaRatio;
    const scaleY = seaHeight / (1 - SEA_RATIO);
    const shiftY = (this.seaRatio - SEA_RATIO) * this.H;
    this.stage.style.setProperty('--sea-top', `${(this.seaRatio * this.H).toFixed(2)}px`);
    this.stage.style.setProperty('--sea-height', `${(seaHeight * this.H).toFixed(2)}px`);
    this.stage.style.setProperty('--sea-shift', `${shiftY.toFixed(2)}px`);
    this.stage.style.setProperty('--sea-scale', scaleY.toFixed(5));
  }

  private savingsAtProgress(p: number): [number, number] {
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

  private placeBoats(p: number, t: number, dt: number): void {
    const launch = Math.min(1, Math.max(0, p / 0.16));
    const launchEase = 1 - Math.pow(1 - launch, 3);
    const moor = Math.min(1, Math.max(0, (p - 0.90) / 0.10));
    const seaY = this.H * this.seaRatio;
    const compact = !this.mobile && this.H <= 800;
    const boatScale = compact ? 0.82 : 1;
    const x = this.W * (0.17 + p * 0.58 + launchEase * 0.02 - moor * 0.045);
    const diverge = Math.min(1, Math.max(0, (p - 0.2) / 0.8)) * (1 - moor);
    const bob = this.reduced ? 0 : 1 - moor;
    const phase = t / 1000;
    const bobA = Math.sin(phase / 3.6 * Math.PI * 2) * 1.6 * bob;
    const bobB = Math.sin((phase - 1.4) / 4.3 * Math.PI * 2) * 1.6 * bob;
    const rollA = Math.sin(phase / 3.6 * Math.PI * 2) * 1.4 * bob;
    const rollB = Math.sin((phase - 1.4) / 4.3 * Math.PI * 2) * 1.4 * bob;
    const yA = compact ? (seaY - 12 * (1 - moor) - 2 + bobA) : (seaY - 34 * (1 - moor) - 8 + bobA);
    const yB = compact ? (seaY + 12 * (1 - moor) + 4 + bobB) : (seaY + 2 * (1 - moor) + 4 + bobB);

    let [savA, savB] = this.savingsAtProgress(p);
    if (this.race) {
      savA = this.race.a;
      savB = this.race.b;
    }
    const targetLeadPx = p <= 0.2 && !this.race
      ? 0
      : Math.tanh((savA - savB) / 250_000) * 68 * (1 - moor);
    this.targetLeadPx = targetLeadPx;
    this.curLeadPx += (targetLeadPx - this.curLeadPx) * (1 - Math.exp(-6 * dt));
    const leadX = this.curLeadPx;
    const n = leadX / 68;

    const velocity = this.target - this.cur;
    const heelTarget = Math.max(-4.5, Math.min(4.5, velocity * 180));
    this.heel += (heelTarget - this.heel) * (1 - Math.exp(-9 * dt));
    const speed = Math.min(1, Math.abs(velocity) * 18) * (1 - moor);
    const dir = velocity >= 0 ? 1 : -1;
    const launchWake = p > 0.002 && p < 0.16 ? Math.sin((p / 0.16) * Math.PI) * 0.34 : 0;
    const rows: Array<[HTMLElement, HTMLElement, number, number, number, number, number, number]> = [
      [this.boatA, this.wakeA, yA, x + leadX, 1, n > 0 ? Math.abs(n) * 0.2 : 0, rollA, 0],
      [this.boatB, this.wakeB, yB, x - 26 - leadX, 0.8, n < 0 ? Math.abs(n) * 0.2 : 0, rollB, 1],
    ];
    for (const [boat, wake, y, bx, heelScale, leadWake, roll, wakeIndex] of rows) {
      boat.style.transform = `translate3d(${bx.toFixed(1)}px, ${y.toFixed(1)}px, 0) rotate(${(this.heel * heelScale + roll).toFixed(2)}deg) scale(${boatScale})`;
      const wakeTarget = this.reduced
        ? 0
        : Math.min(0.56, 0.16 * (1 - moor) + Math.abs(velocity) * 26 + leadWake + launchWake);
      this.wakeLevel[wakeIndex] = (this.wakeLevel[wakeIndex] ?? 0) + (wakeTarget - (this.wakeLevel[wakeIndex] ?? 0)) * (1 - Math.exp(-8 * dt));
      wake.style.opacity = (this.wakeLevel[wakeIndex] ?? 0).toFixed(3);
      wake.style.left = dir > 0 ? '-98px' : '90px';
      wake.style.transform = `scaleX(${dir * (0.4 + speed * 0.8)})`;
    }
  }

  goTo(index: number): void {
    if (this.opts.isDrawerOpen?.()) return;
    const i = Math.min(ACT_COUNT - 1, Math.max(0, index));
    if (this.mobile) {
      this.acts[i]?.scrollIntoView({ behavior: this.reduced ? 'auto' : 'smooth', block: 'start' });
      return;
    }
    const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    this.startGlide((i / (ACT_COUNT - 1)) * maxScroll, JUMP_GLIDE_MS);
  }

  next(): void {
    this.goTo(this.chapter + 1);
  }
  prev(): void {
    this.goTo(this.chapter - 1);
  }
  get currentChapter(): number {
    return Math.max(0, this.chapter);
  }

  get progress(): number {
    return this.cur;
  }

  get isSettled(): boolean {
    if (this.mobile) {
      return this.glide === null
        && Math.abs(this.target - this.cur) < 0.0004
        && Math.abs(this.heel) < 0.01
        && Math.abs(this.targetLeadPx - this.curLeadPx) < 0.01
        && Math.abs((this.storm ? 1 : 0) - this.stormK) < 0.001;
    }
    return this.glide === null
      && Math.abs(this.target - this.cur) < 0.0004
      && Math.abs(this.heel) < 0.01
      && Math.abs(this.targetLeadPx - this.curLeadPx) < 0.01
      && Math.abs((this.isStormActive(this.cur) ? 1 : 0) - this.stormK) < 0.001;
  }

  destroy(): void {
    window.clearTimeout(this.swanTimer);
    this.stage.classList.remove('is-swan-pulse');
    cancelAnimationFrame(this.raf);
    window.removeEventListener('scroll', this.onScroll);
    window.removeEventListener('resize', this.layout);
    window.removeEventListener('wheel', this.markInput);
    window.removeEventListener('touchstart', this.markInput);
    window.removeEventListener('pointerdown', this.markInput);
    window.removeEventListener('keydown', this.markInput);
    document.removeEventListener('visibilitychange', this.onVis);
    this.stage.removeEventListener('pointerdown', this.onSeaClick);
    this.seaLife.removeEventListener('click', this.onSeaLifeClick);
    this.container.removeEventListener('click', this.onLighthouse);
    this.container.removeEventListener('keydown', this.onLighthouseKey);
  }
}