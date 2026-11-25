/**
 * 站点启动器：纯内存状态，零网络、零存储、零 Key。
 * 默认随航程由昼入夜；手动主题仅存内存，刷新即还原。
 */
import { buildPresets } from './presets';
import { VoyageStore } from './store';
import { Voyage, type ThemeMode } from './voyage';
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
  let themeMode: ThemeMode = 'auto';
  let currentNight = false;
  let voyageRef: Voyage | null = null;

  const drawer = new Drawer(store);
  const acts = new Acts(mid, store, presets, {
    onStart: () => voyageRef?.goTo(1),
    onNext: () => voyageRef?.goTo(2),
    onOpenDrawer: (side, tab) => drawer.open(side, tab),
    onOpenLedger: () => {
      const tab = document.querySelector('.drawer [data-tab="3"]') as HTMLButtonElement | null;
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
    onSwanPulse: () => voyageRef?.pulseBlackSwan(),
  });
  function applyDocumentTheme(night: boolean, mode: ThemeMode): void {
    currentNight = night;
    document.documentElement.dataset.theme = night ? 'night' : 'paper';
    nav.setTheme(night, mode);
  }

  const nav = new Nav({
    onToggleTheme: () => {
      const apply = () => {
        const nextNight = !currentNight;
        themeMode = nextNight ? 'night' : 'paper';
        applyDocumentTheme(nextNight, themeMode);
        voyageRef?.setThemeMode(themeMode);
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
      themeMode = 'auto';
      voyageRef?.setThemeMode('auto');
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
    onProgress: (p) => nav.setProgress(p),
    onJump: (i) => voyage.goTo(i),
    onAutoTheme: (isNight) => {
      if (themeMode === 'auto') applyDocumentTheme(isNight, 'auto');
    },
    isDrawerOpen: () => drawer.isOpen,
  });
  voyageRef = voyage;
  voyage.setThemeMode('auto');
  nav.setChapter(0);
  nav.setProgress(0);
  acts.syncScene(store.snapshot);
  acts.renderClosing(store.snapshot);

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