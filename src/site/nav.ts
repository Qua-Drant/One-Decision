import { compassSVG, logoSVG } from './art';

export const CHAPTERS = ['00 序幕', '01 设定', '02 第一年', '03 季风', '04 曲线', '05 判决'];

export interface NavOpts {
  onToggleTheme(): void;
  onOpenDrawer(): void;
  onJump(index: number): void;
  onReset(): void;
}

const ICON_DRAWER = '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" aria-hidden="true"><path d="M2 4h12M2 8h12M2 12h12"/><circle cx="5" cy="4" r="1.5" fill="var(--od-paper)"/><circle cx="11" cy="8" r="1.5" fill="var(--od-paper)"/><circle cx="7" cy="12" r="1.5" fill="var(--od-paper)"/></svg>';
const ICON_RESET = '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3.2 6.2A5.2 5.2 0 1 1 3 9.4"/><path d="M3.2 2.8v3.6h3.6"/></svg>';

/** 三段悬浮胶囊 HUD：品牌、六站航程、昼夜与调参工具。 */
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
      <button class="nav-brand" data-brand type="button" aria-label="One Decision，回到启航序幕">
        ${logoSVG()}<span class="brand-name">One Decision</span>
      </button>
      <div class="nav-steps" role="tablist" aria-label="六幕导航">
        ${CHAPTERS.map((c, i) => {
          const [index, name] = c.split(' ');
          return `<button class="nav-step" data-jump="${i}" type="button" role="tab" aria-selected="false" title="${c}" aria-label="${c}"><span class="nav-step-index">${index}</span><span class="nav-step-name">${name}</span></button>`;
        }).join('')}
      </div>
      <div class="nav-actions">
        <button class="nav-theme" data-theme type="button" aria-pressed="false" aria-label="切换纸本与夜航主题">${compassSVG()}<span data-theme-label>纸本</span></button>
        <button class="nav-drawer" data-drawer type="button" aria-label="打开全部参数与事件">${ICON_DRAWER}<span class="nav-tool-label">调参</span></button>
        <button class="nav-reset" data-reset type="button" title="重置为当前剧本初始值" aria-label="重置为当前剧本初始值">${ICON_RESET}<span class="nav-tool-label">重置</span></button>
      </div>`;
    document.body.appendChild(nav);
    this.root = nav;
    this.themeBtn = nav.querySelector('[data-theme]') as HTMLButtonElement;

    nav.querySelector('[data-brand]')?.addEventListener('click', () => this.opts.onJump(0));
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
      b.tabIndex = current ? 0 : -1;
    });
  }

  setTheme(night: boolean): void {
    this.themeBtn.setAttribute('aria-pressed', String(night));
    (this.themeBtn.querySelector('[data-theme-label]') as HTMLElement).textContent = night ? '夜航' : '纸本';
    this.themeBtn.title = night ? '切换到纸本白天（浅色模式）' : '切换到夜航深色（深色模式）';
  }
}
