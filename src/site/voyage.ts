import {
  bgLayer, terrainLayer, destinationLayer, seaLayer, fgLayer, boatSVG, miniBoatSVG, seaEcologyHTML,
  SEA_RATIO, PROLOGUE_SEA_RATIO, type SeaEcologyData,
} from './art';

export interface VoyageOpts {
  onChapter(index: number): void;
  onProgress(p: number): void;
  onJump(index: number): void;
  isDrawerOpen?(): boolean;
}

const ACT_COUNT = 6;
const WORLD_VW = 6.2;
const FG_VW = 7.75;
const LAMBDA = 4.5;
const MAGNET_IDLE_MS = 240;
const MAGNET_GLIDE_MS = 420;
const JUMP_GLIDE_MS = 640;
const SCALE_LABELS = ['00 序幕', '01 设定', '02 第一年', '03 季风', '04 曲线', '05 判决'];

/** 六幕天色关键帧：静默黎明 → 清晨暖雾 → 清朗白昼 → 季风青灰 → 暖金午后 → 灯塔微霞 */
const SKY_DAY: Array<[number[], number[]]> = [
  [[227, 216, 204], [244, 238, 226]],
  [[232, 223, 210], [244, 239, 228]],
  [[220, 230, 232], [242, 241, 233]],
  [[201, 212, 214], [232, 234, 228]],
  [[234, 217, 190], [244, 236, 220]],
  [[227, 198, 192], [240, 226, 214]],
];
const SKY_NIGHT: Array<[number[], number[]]> = [
  [[13, 20, 31], [12, 18, 27]],
  [[19, 28, 42], [15, 22, 32]],
  [[16, 26, 40], [15, 22, 32]],
  [[18, 32, 44], [16, 24, 35]],
  [[26, 34, 48], [19, 26, 38]],
  [[36, 36, 56], [22, 26, 40]],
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
 * sticky 纵向驱动横向航海：单一 rAF + 帧率无关指数阻尼（dt≤50ms，λ=4.5）。
 * 停滚 240ms 渐进磁吸整幕；goTo 亦走同一 glide 通道。任何输入立即取消磁吸与 glide。
 * 场景微交互：海面涟漪 / 连续月份帆船身位 / 漂流瓶与年度浮标 / 灯塔光束 / 六站刻度 / 数据天气。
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
  private wayfinding: HTMLElement;
  private boatA: HTMLElement;
  private boatB: HTMLElement;
  private wakeA: HTMLElement;
  private wakeB: HTMLElement;
  private boatNote: HTMLElement;
  private seaFx: HTMLElement;
  private seaLife: HTMLElement;
  private reflection: SVGGElement | null = null;
  private scaleBoat: HTMLElement;
  private scaleStops: HTMLElement[] = [];
  private opts: VoyageOpts;

  private target = 0;
  private cur = 0;
  private raf = 0;
  private lastT = 0;
  private lastInputT = 0;
  private glide: { from: number; to: number; start: number; dur: number } | null = null;
  private glideExpectedY = 0;
  private heel = 0;
  private chapter = -1;
  private night = false;
  private lastSky = '';
  private storm = false;
  private stormK = 0;
  private activeSkyP = -1;
  private W = 0;
  private H = 0;
  private range = 1;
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

    this.wayfinding = document.createElement('div');
    this.wayfinding.className = 'wayfinding';
    this.wayfinding.setAttribute('aria-hidden', 'true');
    this.wayfinding.innerHTML = `<i></i><i></i><span>01 · 装船起航</span>`;
    this.stage.appendChild(this.wayfinding);

    this.seaLife = document.createElement('div');
    this.seaLife.className = 'sea-life';
    this.stage.appendChild(this.seaLife);
    this.seaLife.addEventListener('click', this.onSeaLifeClick);

    const scale = document.createElement('div');
    scale.className = 'voyage-scale';
    scale.setAttribute('aria-label', '六站航程刻度');
    scale.innerHTML = `<div class="scale-track">
      ${SCALE_LABELS.map((s, i) => `<button class="scale-stop" data-stop="${i}" type="button" style="left:${(i / (ACT_COUNT - 1)) * 100}%" title="${s}">${s.slice(0, 2)}</button>`).join('')}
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
    this.lastInputT = this.lastT;
    this.raf = requestAnimationFrame(this.tick);
  }

  private markInput = (): void => {
    this.lastInputT = performance.now();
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

  setTheme(night: boolean): void {
    this.night = night;
    this.lastSky = '';
    this.activeSkyP = -1;
  }

  /** 赤字风暴：天空转沉 + 海面浪速加快 */
  setStorm(on: boolean): void {
    if (this.storm === on) return;
    this.storm = on;
    this.stage.classList.toggle('is-storm', on);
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
    this.mobile = this.W <= 900;
    this.container.classList.toggle('is-mobile', this.mobile);
    this.range = Math.max(1, this.container.offsetHeight - this.H);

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
      this.bg.style.transform = '';
      this.terrain.style.transform = '';
      this.mid.style.transform = '';
      this.seaLife.style.transform = '';
      this.fg.style.transform = '';
      return;
    }

    this.bg.style.width = `${this.W * WORLD_VW}px`;
    this.terrain.style.width = `${this.W * WORLD_VW}px`;
    this.mid.style.width = `${this.W * WORLD_VW}px`;
    this.seaLife.style.width = `${this.W * WORLD_VW}px`;
    this.seaLife.style.height = `${this.H}px`;
    this.fg.style.width = `${this.W * FG_VW}px`;
    this.bg.style.height = `${this.H}px`;
    this.terrain.style.height = `${this.H}px`;
    this.mid.style.height = `${this.H}px`;
    this.fg.style.height = `${this.H}px`;
    this.bg.innerHTML = bgLayer(this.W * WORLD_VW, this.H);
    this.terrain.innerHTML = terrainLayer(this.W * WORLD_VW, this.H);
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
      this.target = Math.min(1, Math.max(0, (toY - this.container.offsetTop) / this.range));
      return;
    }
    this.glide = { from: window.scrollY, to: toY, start: performance.now(), dur };
    this.glideExpectedY = window.scrollY;
  }

  private paintSky(p: number, dt: number): void {
    if (Math.abs(p - this.activeSkyP) < 0.0005 && !this.storm) return;
    this.activeSkyP = p;
    const kf = this.night ? SKY_NIGHT : SKY_DAY;
    const f = Math.min(kf.length - 1 - 0.001, Math.max(0, p * (ACT_COUNT - 1)));
    const i = Math.floor(f);
    const t = f - i;
    let top = lerpColor(kf[i]![0], kf[i + 1]![0], t);
    let bottom = lerpColor(kf[i]![1], kf[i + 1]![1], t);
    const stormTarget = this.storm ? 1 : 0;
    this.stormK += (stormTarget - this.stormK) * (1 - Math.exp(-3 * dt));
    if (this.stormK > 0.005) {
      const sk = this.night ? STORM_NIGHT : STORM_DAY;
      top = lerpColor(top, sk[0], this.stormK * 0.55);
      bottom = lerpColor(bottom, sk[1], this.stormK * 0.55);
    }
    const key = `${rgb(top)}|${rgb(bottom)}`;
    if (key === this.lastSky && this.stormK < 0.004) return;
    this.lastSky = key;
    this.stage.style.setProperty('--od-sky-top', rgb(top));
    this.stage.style.setProperty('--od-sky-bottom', rgb(bottom));
    document.documentElement.style.setProperty('--od-sky-top', rgb(top));
    document.documentElement.style.setProperty('--od-sky-bottom', rgb(bottom));
  }

  private tick = (t: number): void => {
    this.raf = requestAnimationFrame(this.tick);
    const dt = Math.min(0.05, Math.max(0.001, (t - this.lastT) / 1000));
    this.lastT = t;
    if (this.mobile) return;

    if (!this.reduced && !this.glide && t - this.lastInputT > MAGNET_IDLE_MS && !this.opts.isDrawerOpen?.()) {
      const nearest = Math.round(this.target * (ACT_COUNT - 1)) / (ACT_COUNT - 1);
      if (Math.abs(this.target - nearest) > 0.002) {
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
      if (Math.abs(this.target - this.cur) < 0.0004) this.cur = this.target;
    }

    const p = this.cur;
    const travel = (ACT_COUNT - 1) * this.W;
    this.bg.style.transform = `translate3d(${-p * travel * 0.25}px,0,0)`;
    this.terrain.style.transform = `translate3d(${-p * travel * 0.6}px,0,0)`;
    this.mid.style.transform = `translate3d(${-p * travel}px,0,0)`;
    this.seaLife.style.transform = `translate3d(${-p * travel}px,0,0)`;
    this.fg.style.transform = `translate3d(${-p * travel * 1.35}px,0,0)`;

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
      const raw = this.reduced ? 1 : Math.min(1, Math.max(0, 1 - (d - 0.04) / 0.14));
      const reveal = 1 - Math.pow(1 - raw, 3);
      act.style.opacity = (0.15 + 0.85 * reveal).toFixed(4);
      act.style.transform = `translate3d(0, ${((1 - reveal) * 18).toFixed(2)}px, 0)`;
      const active = Math.round(p * (ACT_COUNT - 1)) === i;
      act.inert = !active;
      act.setAttribute('aria-hidden', String(!active));
    }
    const waypoint = Math.round(p * (ACT_COUNT - 1));
    const labels = ['', '01 · 装船起航', '02 · 第一年', '03 · 季风变数', '04 · 三年全景', ''];
    const label = labels[waypoint] ?? '';
    const span = this.wayfinding.querySelector('span');
    if (span && span.textContent !== label) span.textContent = label;
    const d = Math.abs(p - waypoint / (ACT_COUNT - 1));
    const wr = this.reduced ? 1 : Math.min(1, Math.max(0, 1 - (d - 0.04) / 0.14));
    this.wayfinding.style.opacity = label && waypoint >= 1 && waypoint <= 4 ? String(0.25 + 0.75 * wr) : '0';
    this.stage.classList.toggle('is-destination', p >= 0.86);
    this.stage.classList.toggle('is-mooring', p >= 0.96);
  }

  private placeSky(p: number): void {
    const travel = (ACT_COUNT - 1) * this.W;
    const screenX = this.W * (0.16 + p * 0.68);
    const skyX = screenX + p * travel * 0.25;
    const skyY = this.H * (0.58 + 0.04 * Math.pow(2 * p - 1, 2));
    this.bg.style.setProperty('--celestial-x', `${skyX.toFixed(1)}px`);
    this.bg.style.setProperty('--celestial-y', `${skyY.toFixed(1)}px`);
    if (this.reflection) {
      this.reflection.style.transform = `translateX(${(screenX + p * travel).toFixed(1)}px)`;
    }
    this.stage.classList.toggle('is-windy', p >= 0.48 && p <= 0.72);
  }

  private placeSea(p: number): void {
    const opening = Math.min(1, Math.max(0, p / 0.2));
    this.seaRatio = PROLOGUE_SEA_RATIO + (SEA_RATIO - PROLOGUE_SEA_RATIO) * opening;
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
    const moor = Math.min(1, Math.max(0, (p - 0.96) / 0.04));
    const seaY = this.H * this.seaRatio;
    const x = this.W * (0.14 + p * 0.58 + launchEase * 0.02 - moor * 0.025);
    const diverge = Math.min(1, Math.max(0, (p - 0.2) / 0.8)) * (1 - moor);
    const bob = this.reduced ? 0 : 1 - moor;
    const bobA = Math.sin(t / 620) * 2.4 * bob;
    const bobB = Math.sin(t / 700 + 1.4) * 2.4 * bob;
    const yA = seaY - 34 * (1 - moor) - 8 + bobA;
    const yB = seaY + 2 * (1 - moor) + 4 + bobB;

    let [savA, savB] = this.savingsAtProgress(p);
    if (this.race) {
      savA = this.race.a;
      savB = this.race.b;
    }
    const targetLeadPx = p <= 0.2 && !this.race
      ? 0
      : Math.tanh((savA - savB) / 250_000) * 68;
    this.curLeadPx += (targetLeadPx - this.curLeadPx) * (1 - Math.exp(-6 * dt));
    const leadX = this.curLeadPx;
    const n = leadX / 68;

    const velocity = this.target - this.cur;
    const heelTarget = Math.max(-5, Math.min(5, velocity * 260));
    this.heel += (heelTarget - this.heel) * (1 - Math.exp(-9 * dt));
    const speed = Math.min(1, Math.abs(velocity) * 18) * (1 - moor * 0.85);
    const dir = velocity >= 0 ? 1 : -1;
    const launchWake = p > 0.002 && p < 0.16 ? Math.sin((p / 0.16) * Math.PI) * 0.34 : 0;
    const rows: Array<[HTMLElement, HTMLElement, number, number, number, number]> = [
      [this.boatA, this.wakeA, yA, x + leadX, 1, n > 0 ? Math.abs(n) * 0.2 : 0],
      [this.boatB, this.wakeB, yB, x - 26 - leadX, 0.8, n < 0 ? Math.abs(n) * 0.2 : 0],
    ];
    for (const [boat, wake, y, bx, heelScale, leadWake] of rows) {
      boat.style.transform = `translate3d(${bx.toFixed(1)}px, ${y.toFixed(1)}px, 0) rotate(${(this.heel * heelScale).toFixed(2)}deg)`;
      wake.style.opacity = Math.min(0.56, Math.abs(velocity) * 26 + leadWake + launchWake).toFixed(3);
      wake.style.left = dir > 0 ? '-98px' : '90px';
      wake.style.transform = `scaleX(${dir * (0.4 + speed * 0.8)})`;
    }
  }

  goTo(index: number): void {
    const i = Math.min(ACT_COUNT - 1, Math.max(0, index));
    this.lastInputT = performance.now();
    if (this.mobile) {
      this.acts[i]?.scrollIntoView({ behavior: this.reduced ? 'auto' : 'smooth', block: 'start' });
      return;
    }
    this.startGlide(this.container.offsetTop + (i / (ACT_COUNT - 1)) * this.range, JUMP_GLIDE_MS);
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

  destroy(): void {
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