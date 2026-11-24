/**
 * 站点启动器：纯内存状态，零网络、零存储、零 Key。
 * 默认纸本白天；主题切换仅存内存，刷新即还原。
 */
import { buildPresets } from './presets';
import { VoyageStore } from './store';
import { Voyage } from './voyage';
import { Nav } from './nav';
import { Drawer } from './drawer';
import { Acts } from './acts';
import { sharedDefs } from './art';

function focusInInput(e: KeyboardEvent): boolean {
  return e.composedPath().some((n) => {
    if (!(n instanceof HTMLElement)) return false;
    const tag = n.tagName;
    return tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA' || n.isContentEditable;
  });
}

function boot(): void {
  document.documentElement.classList.add('js');
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  window.scrollTo(0, 0);
  document.body.insertAdjacentHTML('afterbegin', sharedDefs());

  const presets = buildPresets();
  const store = new VoyageStore(presets[0]!.routes);
  const container = document.getElementById('voyage') as HTMLElement;
  const mid = container.querySelector('.layer-mid') as HTMLElement;
  let night = false;
  let voyageRef: Voyage | null = null;

  const drawer = new Drawer(store);
  const acts = new Acts(mid, store, presets, {
    onStart: () => voyageRef?.goTo(1),
    onNext: () => voyageRef?.goTo(2),
    onOpenDrawer: () => drawer.open(),
    onRestart: () => voyageRef?.goTo(0),
    onStorm: (on) => voyageRef?.setStorm(on),
    onBoatData: (names, savings, series) => voyageRef?.setBoatData(names, savings, series),
    onSeaData: (data) => voyageRef?.setSeaData(data),
    onRace: (m, a, b) => voyageRef?.setRace(m, a, b),
  });
  const nav = new Nav({
    onToggleTheme: () => {
      const apply = () => {
        night = !night;
        document.documentElement.dataset.theme = night ? 'night' : 'day';
        nav.setTheme(night);
        voyageRef?.setTheme(night);
      };
      if (document.startViewTransition && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        document.startViewTransition(apply);
      } else {
        apply();
      }
    },
    onOpenDrawer: () => drawer.toggle(),
    onJump: (i) => voyageRef?.goTo(i),
    onReset: () => {
      store.reset('reset');
      voyageRef?.goTo(0);
    },
  });
  store.subscribe(() => nav.setDirty(store.isDirty));
  nav.setDirty(store.isDirty);
  const voyage = new Voyage(container, {
    onChapter: (i) => {
      nav.setChapter(i);
      acts.onChapter(i);
    },
    onProgress: () => {},
    onJump: (i) => voyage.goTo(i),
    isDrawerOpen: () => drawer.isOpen,
  });
  voyageRef = voyage;
  nav.setTheme(false);
  nav.setChapter(0);
  acts.syncScene(store.snapshot);
  acts.renderClosing(store.snapshot);

  document.querySelector('[data-closing-postcard]')?.addEventListener('click', (event) => {
    void acts.savePostcard(event.currentTarget as HTMLButtonElement);
  });
  document.querySelector('[data-closing-return]')?.addEventListener('click', () => voyage.goTo(0));
  document.querySelector('[data-closing-ledger]')?.addEventListener('click', () => {
    const tab = document.querySelector('.drawer [data-tab="3"]') as HTMLButtonElement | null;
    tab?.click();
    drawer.open();
  });

  window.addEventListener('resize', () => acts.renderArt());
  requestAnimationFrame(() => acts.renderArt());

  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      drawer.close();
      return;
    }
    if (drawer.isOpen || focusInInput(e)) return;
    if (e.key === 'ArrowRight' || e.key === 'PageDown') {
      e.preventDefault();
      voyage.next();
    } else if (e.key === 'ArrowLeft' || e.key === 'PageUp') {
      e.preventDefault();
      voyage.prev();
    }
  });

  (globalThis as unknown as Record<string, unknown>).OneDecisionVoyage = { store, voyage, drawer, acts, nav, presets };
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', boot);
} else {
  boot();
}