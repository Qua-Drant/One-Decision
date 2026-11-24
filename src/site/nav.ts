import { compassSVG } from './art';

export const CHAPTERS = ['01 设定起点', '02 第一年', '03 季风变数', '04 三年曲线', '05 终局判决'];

export interface NavOpts {
  onToggleTheme(): void;
  onOpenDrawer(): void;
  onJump(index: number): void;
  onReset(): void;
}

/** 顶部固定 58px 清晰导航：品牌 + 5 幕文字步骤 + 双主题 / 全部参数与事件 / 重置。 */
export class Nav {
  private root: HTMLElement;
  private themeBtn: HTMLButtonElement;
  private opts: NavOpts;

  constructor(opts: NavOpts) {
    this.opts = opts;
    const nav = document.createElement('nav');
    nav.className = 'topnav';
    nav.setAttribute('aria-label', '主导航');
    nav.innerHTML = `
      <div class="nav-brand">
        <span class="brand-name">One Decision</span>
        <span class="brand-sub">36个月平行人生模拟器</span>
      </div>
      <div class="nav-steps" role="tablist" aria-label="五幕导航">
        ${CHAPTERS.map((c, i) => `<button class="nav-step" data-jump="${i}" type="button" role="tab">${c}</button>`).join('')}
      </div>
      <div class="nav-actions">
        <button class="nav-theme" data-theme type="button" aria-pressed="false">${compassSVG()}<span data-theme-label>纸本白天</span></button>
        <button class="nav-drawer" data-drawer type="button"><span aria-hidden="true">⚙</span> 全部参数与事件</button>
        <button class="nav-reset" data-reset type="button"><span aria-hidden="true">↺</span> 重置</button>
      </div>`;
    document.body.appendChild(nav);
    this.root = nav;
    this.themeBtn = nav.querySelector('[data-theme]') as HTMLButtonElement;

    this.themeBtn.addEventListener('click', () => this.opts.onToggleTheme());
    nav.querySelector('[data-drawer]')?.addEventListener('click', () => this.opts.onOpenDrawer());
    nav.querySelector('[data-reset]')?.addEventListener('click', () => this.opts.onReset());
    nav.querySelectorAll<HTMLElement>('[data-jump]').forEach((b) => {
      b.addEventListener('click', () => this.opts.onJump(Number(b.dataset.jump)));
    });
  }

  setChapter(i: number): void {
    this.root.querySelectorAll<HTMLElement>('[data-jump]').forEach((b) => {
      const current = Number(b.dataset.jump) === i;
      b.classList.toggle('is-current', current);
      b.setAttribute('aria-selected', String(current));
    });
  }

  setTheme(night: boolean): void {
    this.themeBtn.setAttribute('aria-pressed', String(night));
    (this.themeBtn.querySelector('[data-theme-label]') as HTMLElement).textContent = night ? '夜航深色' : '纸本白天';
    this.themeBtn.title = night ? '切换到纸本白天（浅色模式）' : '切换到夜航深色（深色模式）';
  }
}