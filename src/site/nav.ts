import { compassSVG, logoSVG } from './art';

export const CHAPTERS = ['00 序幕', '01 设定', '02 第一年', '03 季风', '04 曲线', '05 结论', '06 终章'];

export interface NavOpts {
  onToggleTheme(): void;
  onOpenDrawer(): void;
  onJump(index: number): void;
  onReset(): void;
}

const ICON_DRAWER = '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" aria-hidden="true"><path d="M2 4h12M2 8h12M2 12h12"/><circle cx="5" cy="4" r="1.5" fill="var(--od-paper)"/><circle cx="11" cy="8" r="1.5" fill="var(--od-paper)"/><circle cx="7" cy="12" r="1.5" fill="var(--od-paper)"/></svg>';
const ICON_RESET = '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3.2 6.2A5.2 5.2 0 1 1 3 9.4"/><path d="M3.2 2.8v3.6h3.6"/></svg>';

/** 三段悬浮胶囊 HUD：品牌、七站航程、昼夜与调参工具。 */
export class Nav {
  private root: HTMLElement;
  private themeBtn: HTMLButtonElement;
  private compassNeedle: SVGGElement;
  private themeMode: 'auto' | 'paper' | 'night' = 'auto';
  private progress = 0;
  private resetBtn: HTMLButtonElement;
  private resetSlot: HTMLElement;
  private pill: HTMLElement;
  private resetTimer = 0;
  private opts: NavOpts;

  constructor(opts: NavOpts) {
    this.opts = opts;
    const nav = document.createElement('nav');
    nav.className = 'topnav';
    nav.setAttribute('aria-label', '主导航');
    nav.innerHTML = `
      <button class="nav-brand" data-brand type="button" aria-label="One Decision，回到启航序幕">
        ${logoSVG()}<span class="brand-name">One Decision</span>
      </button>
      <div class="nav-steps" role="tablist" aria-label="七幕导航">
        <span class="nav-active-pill" aria-hidden="true"></span>
        ${CHAPTERS.map((c, i) => {
          const [index, name] = c.split(' ');
          return `<button class="nav-step" data-jump="${i}" type="button" role="tab" aria-selected="false" title="${c}" aria-label="${c}"><span class="nav-step-index">${index}</span><span class="nav-step-name">${name}</span></button>`;
        }).join('')}
      </div>
      <div class="nav-actions">
        <button class="nav-theme" data-theme type="button" aria-pressed="false" aria-label="切换纸本与夜航主题">${compassSVG()}<span data-theme-label>纸本</span></button>
        <button class="nav-drawer" data-drawer type="button" aria-label="打开参数与事件">${ICON_DRAWER}<span class="nav-tool-label">参数与事件</span><span class="nav-tool-short">参数</span></button>
        <div class="nav-reset-slot"><button class="nav-reset" data-reset type="button" title="重置为当前剧本初始值" aria-label="重置为当前剧本初始值" hidden>${ICON_RESET}<span class="nav-tool-label" data-reset-label>重置</span></button></div>
      </div>`;
    document.body.appendChild(nav);
    this.root = nav;
    this.themeBtn = nav.querySelector('[data-theme]') as HTMLButtonElement;
    this.compassNeedle = nav.querySelector('.compass-needle') as SVGGElement;
    this.resetBtn = nav.querySelector('[data-reset]') as HTMLButtonElement;
    this.resetSlot = nav.querySelector('.nav-reset-slot') as HTMLElement;
    this.pill = nav.querySelector('.nav-active-pill') as HTMLElement;
    const steps = nav.querySelector('.nav-steps') as HTMLElement;
    const realign = new ResizeObserver(() => {
      this.pill.style.transition = 'none';
      this.movePill();
      requestAnimationFrame(() => { this.pill.style.transition = ''; });
    });
    realign.observe(this.root);
    realign.observe(steps);
    document.fonts.ready.then(() => realign.observe(steps));

    nav.querySelector('[data-brand]')?.addEventListener('click', () => this.opts.onJump(0));
    this.themeBtn.addEventListener('click', () => this.opts.onToggleTheme());
    nav.querySelector('[data-drawer]')?.addEventListener('click', () => this.opts.onOpenDrawer());
    this.resetBtn.addEventListener('click', () => {
      if (!this.resetBtn.classList.contains('is-confirming')) {
        this.confirmReset();
        return;
      }
      this.cancelReset();
      this.opts.onReset();
    });
    this.resetBtn.addEventListener('pointerleave', () => this.cancelReset());
    document.addEventListener('pointerdown', (e) => {
      if (!this.resetBtn.contains(e.target as Node)) this.cancelReset();
    }, true);
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') this.cancelReset();
    });
    nav.querySelectorAll<HTMLElement>('[data-jump]').forEach((b) => {
      b.addEventListener('click', () => this.opts.onJump(Number(b.dataset.jump)));
    });
  }

  setProgress(p: number): void {
    this.progress = Math.min(1, Math.max(0, p));
    if (this.themeMode === 'auto') {
      this.themeBtn.style.setProperty('--compass-deg', `${(this.progress * 180).toFixed(2)}deg`);
    }
  }

  setDirty(dirty: boolean): void {
    this.resetSlot.hidden = !dirty;
    this.resetBtn.hidden = !dirty;
    if (!dirty) this.cancelReset();
  }

  private confirmReset(): void {
    this.resetBtn.classList.add('is-confirming');
    this.resetBtn.title = '再次点击确认重置；3 秒后或点击别处取消';
    this.resetBtn.setAttribute('aria-label', '确认重置当前剧本？再次点击执行');
    (this.resetBtn.querySelector('[data-reset-label]') as HTMLElement).textContent = '确认重置？';
    window.clearTimeout(this.resetTimer);
    this.resetTimer = window.setTimeout(() => this.cancelReset(), 3000);
  }

  private cancelReset(): void {
    window.clearTimeout(this.resetTimer);
    this.resetTimer = 0;
    this.resetBtn.classList.remove('is-confirming');
    this.resetBtn.title = '重置为当前剧本初始值';
    this.resetBtn.setAttribute('aria-label', '重置为当前剧本初始值');
    (this.resetBtn.querySelector('[data-reset-label]') as HTMLElement).textContent = '重置';
  }

  setChapter(i: number): void {
    this.root.querySelectorAll<HTMLElement>('[data-jump]').forEach((b) => {
      const current = Number(b.dataset.jump) === i;
      b.classList.toggle('is-current', current);
      b.setAttribute('aria-selected', String(current));
      b.tabIndex = current ? 0 : -1;
    });
    this.movePill();
    if (window.matchMedia('(max-width: 900px)').matches) {
      const active = this.root.querySelector<HTMLElement>('[data-jump].is-current');
      active?.scrollIntoView({ behavior: this.root.ownerDocument.defaultView?.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', inline: 'center', block: 'nearest' });
    }
  }

  private movePill(): void {
    const current = this.root.querySelector<HTMLElement>('[data-jump].is-current');
    if (!current) return;
    this.pill.style.width = `${current.offsetWidth}px`;
    this.pill.style.transform = `translate3d(${current.offsetLeft}px, 0, 0)`;
    this.pill.style.opacity = '1';
  }

  setTheme(night: boolean, mode: 'auto' | 'paper' | 'night' = night ? 'night' : 'paper'): void {
    this.themeMode = mode;
    this.themeBtn.setAttribute('aria-pressed', String(night));
    this.themeBtn.dataset.mode = mode;
    this.themeBtn.style.setProperty('--compass-deg', mode === 'auto'
      ? `${(this.progress * 180).toFixed(2)}deg`
      : mode === 'night' ? '180deg' : '0deg');
    (this.themeBtn.querySelector('[data-theme-label]') as HTMLElement).textContent = night ? '夜航' : '纸本';
    this.themeBtn.title = mode === 'auto'
      ? night
        ? '已随航程驶入夜航彼岸 · 点击切换为纸本白昼'
        : '随航程自动由昼入夜（终章步入夜航）· 点击立即切换为全站夜航'
      : mode === 'night'
        ? '已手动锁定夜航深色 · 点击切换为纸本白昼'
        : '已手动锁定纸本白昼 · 点击切换为夜航深色';
  }
}
