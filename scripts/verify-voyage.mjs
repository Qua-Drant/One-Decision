import { createHash } from 'node:crypto';
import { spawn } from 'node:child_process';
import { rmSync } from 'node:fs';
import { access, mkdir, mkdtemp, readFile, rename, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(fileURLToPath(new URL('.', import.meta.url)), '..');
const SHOTS = join(ROOT, 'shots');
const MANIFEST = join(SHOTS, 'v3-acceptance.json');
const args = process.argv.slice(2);
const UPDATE = args.includes('--update');
const option = (name, fallback) => {
  const i = args.indexOf(name);
  return i >= 0 && args[i + 1] ? args[i + 1] : fallback;
};
const BASE_URL = option('--url', 'http://127.0.0.1:8787/site-dist/index.html');
let CDP_URL = option('--cdp', 'http://127.0.0.1:9222');
const LAUNCH_CHROME = args.includes('--launch-chrome');
let browserProcess = null;
let browserProfile = null;
const VIEWPORT = { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false };
const WIDE_VIEWPORT = { width: 1920, height: 1080, deviceScaleFactor: 1, mobile: false };
const SHORT_VIEWPORT = { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false };
const SHORT_LAPTOP_VIEWPORT = { width: 1280, height: 620, deviceScaleFactor: 1, mobile: false };
const COMPACT_VIEWPORT = { width: 1024, height: 768, deviceScaleFactor: 1, mobile: false };
const MOBILE_VIEWPORT = { width: 390, height: 844, deviceScaleFactor: 1, mobile: true };
const NARROW_VIEWPORT = { width: 360, height: 740, deviceScaleFactor: 1, mobile: true };
const runId = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
const actualDir = UPDATE ? SHOTS : join(tmpdir(), `od-voyage-${runId}`);
const baseOrigin = new URL(BASE_URL).origin;

const scenes = [
  { id: 'prologue', file: 'v3-01-prologue-paper.png', chapter: 0, theme: 'paper', primary: false, setup: 'fresh default campus route' },
  { id: 'setup', file: 'v3-02-act1-paper.png', chapter: 1, theme: 'paper', primary: true, setup: 'fresh default campus route; click navigation 01' },
  { id: 'year-one', file: 'v3-03-year-one-paper.png', chapter: 2, theme: 'paper', primary: false, setup: 'fresh default campus route; click navigation 02; click skill upskilling rhythm' },
  { id: 'monsoon', file: 'v3-03b-monsoon-paper.png', chapter: 3, theme: 'paper', primary: false, setup: 'fresh default campus route; click navigation 03; activate medical shock on route A' },
  { id: 'panorama', file: 'v3-04-act4-paper.png', chapter: 4, theme: 'paper', primary: true, setup: 'fresh default campus route; click navigation 02; click skill upskilling rhythm; click navigation 04' },
  { id: 'destination-even', file: 'v3-05-act5-paper.png', chapter: 5, theme: 'paper', primary: true, setup: 'fresh default campus route; build equal route B through drawer controls; click navigation 05' },
  { id: 'finale-paper', file: 'v3-06a-finale-paper.png', chapter: 6, theme: 'paper', primary: true, setup: 'fresh default campus route; enter finale automatically at night; toggle once to lock paper' },
  { id: 'closing-night', file: 'v3-06-finale-night.png', chapter: 6, theme: 'night', primary: true, setup: 'fresh default campus route; enter finale in automatic night mode' },
  { id: 'drawer-night', file: 'v3-07-drawer-night.png', chapter: 6, theme: 'night', drawer: true, primary: true, setup: 'fresh default campus route; enter automatic night finale; open drawer tab 4' },
  { id: 'mobile-finale', file: 'v3-08-mobile-finale-paper.png', chapter: 6, theme: 'night', primary: true, viewport: MOBILE_VIEWPORT, setup: 'fresh default campus route at 390×844; enter finale in automatic night mode' },
  { id: 'wide-prologue', file: 'v4-01-wide-prologue.png', chapter: 0, theme: 'paper', primary: false, viewport: WIDE_VIEWPORT, setup: 'fresh default campus route at 1920×1080' },
  { id: 'verdict-short', file: 'v4-02-verdict-1280x720.png', chapter: 5, theme: 'paper', primary: true, viewport: SHORT_VIEWPORT, setup: 'fresh equal route at 1280×720; click navigation 05' },
  { id: 'verdict-default-wind', file: 'v4-06-verdict-default-wind.png', chapter: 5, theme: 'paper', primary: true, setup: 'fresh default campus route; activate medical shock in chapter 03; click navigation 05' },
  { id: 'mobile-monsoon', file: 'v4-07-mobile-monsoon-390x844.png', chapter: 3, theme: 'paper', primary: false, viewport: MOBILE_VIEWPORT, setup: 'fresh default campus route at 390×844; activate medical shock in chapter 03' },
  { id: 'monsoon-compact', file: 'v4-03-monsoon-1024x768.png', chapter: 3, theme: 'paper', primary: false, viewport: COMPACT_VIEWPORT, setup: 'fresh default campus route at 1024×768; activate medical shock' },
  { id: 'mobile-setup', file: 'v4-04-mobile-setup-390x844.png', chapter: 1, theme: 'paper', primary: false, viewport: MOBILE_VIEWPORT, setup: 'fresh default campus route at 390×844; click navigation 01' },
  { id: 'mobile-finale-narrow', file: 'v4-05-mobile-finale-360x740.png', chapter: 6, theme: 'night', primary: true, viewport: NARROW_VIEWPORT, setup: 'fresh default campus route at 360×740; enter finale in automatic night mode' },
  { id: 'short-laptop-setup', file: 'v4-08-short-1280x620.png', chapter: 1, theme: 'paper', primary: true, viewport: SHORT_LAPTOP_VIEWPORT, setup: 'fresh default campus route at 1280×620; enter chapter 01' },
];

const delay = (ms) => new Promise((resolvePromise) => setTimeout(resolvePromise, ms));
const q = (value) => JSON.stringify(value);

async function waitFor(label, predicate, timeout = 20_000) {
  const started = Date.now();
  let last = 'not run';
  while (Date.now() - started < timeout) {
    try {
      last = await predicate();
      if (last) return last;
    } catch (error) {
      last = error instanceof Error ? error.message : String(error);
    }
    await delay(50);
  }
  throw new Error(`${label} 超时；最后状态：${typeof last === 'string' ? last : JSON.stringify(last)}`);
}

async function exists(filePath) {
  try {
    await access(filePath);
    return true;
  } catch {
    return false;
  }
}

async function launchChrome() {
  const candidates = [
    option('--chrome', ''),
    process.env.CHROME_PATH,
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
    '/usr/bin/google-chrome',
    '/usr/bin/chromium',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  ].filter(Boolean);
  const executable = candidates[0] && await exists(candidates[0]) ? candidates[0] : (await Promise.all(candidates.map(async (candidate) => await exists(candidate) ? candidate : ''))).find(Boolean);
  if (!executable) throw new Error('找不到 Chrome/Edge；请用 --chrome <可执行文件路径> 指定。');
  browserProfile = await mkdtemp(join(tmpdir(), 'od-voyage-chrome-'));
  browserProcess = spawn(executable, [
    '--headless=new',
    '--disable-gpu',
    '--deterministic-mode',
    '--disable-dev-shm-usage',
    '--disable-background-networking',
    '--no-first-run',
    '--no-default-browser-check',
    '--remote-debugging-port=0',
    `--user-data-dir=${browserProfile}`,
    'about:blank',
  ], { stdio: 'ignore' });
  const started = Date.now();
  while (Date.now() - started < 15_000) {
    if (browserProcess.exitCode !== null) throw new Error('确定性 Chrome 启动后立即退出。');
    try {
      const portFile = await readFile(join(browserProfile, 'DevToolsActivePort'), 'utf8');
      const port = Number(portFile.split(/\r?\n/)[0]);
      if (port) return `http://127.0.0.1:${port}`;
    } catch {
      // 首次启动时端口文件尚未写入。
    }
    await delay(100);
  }
  throw new Error('等待确定性 Chrome 调试端口超时。');
}

if (LAUNCH_CHROME) {
  if (args.includes('--cdp')) throw new Error('--launch-chrome 与 --cdp 不能同时使用。');
  CDP_URL = await launchChrome();
}

process.on('exit', () => {
  if (browserProcess && browserProcess.exitCode === null) browserProcess.kill();
  if (browserProfile) rmSync(browserProfile, { recursive: true, force: true });
});

const targets = await (await fetch(`${CDP_URL}/json/list`)).json();
const target = targets.find((item) => item.type === 'page' && item.url.includes('127.0.0.1:8787'))
  ?? targets.find((item) => item.type === 'page' && item.webSocketDebuggerUrl);
if (!target?.webSocketDebuggerUrl) throw new Error('找不到可用 Chrome 页面；请先启动 Chrome 调试端口。');

const ws = new WebSocket(target.webSocketDebuggerUrl);
await new Promise((resolvePromise, rejectPromise) => {
  ws.onopen = resolvePromise;
  ws.onerror = rejectPromise;
});
let sequence = 0;
const pending = new Map();
const runtimeErrors = [];
const consoleErrors = [];
const networkRequests = [];
ws.onmessage = (event) => {
  const message = JSON.parse(event.data);
  if (message.id && pending.has(message.id)) {
    const { resolvePromise, rejectPromise } = pending.get(message.id);
    pending.delete(message.id);
    if (message.error) rejectPromise(new Error(`${message.error.message}: ${JSON.stringify(message.error.data ?? '')}`));
    else resolvePromise(message.result);
  }
  if (message.method === 'Runtime.exceptionThrown') {
    runtimeErrors.push(message.params.exceptionDetails.exception?.description ?? message.params.exceptionDetails.text);
  }
  if (message.method === 'Runtime.consoleAPICalled' && message.params.type === 'error') {
    consoleErrors.push(message.params.args.map((argument) => argument.value ?? argument.description ?? '').join(' '));
  }
  if (message.method === 'Network.requestWillBeSent') networkRequests.push(message.params.request.url);
};
ws.onclose = () => {
  for (const { rejectPromise } of pending.values()) rejectPromise(new Error('CDP 连接已关闭'));
  pending.clear();
};

function send(method, params = {}) {
  return new Promise((resolvePromise, rejectPromise) => {
    const id = ++sequence;
    pending.set(id, { resolvePromise, rejectPromise });
    ws.send(JSON.stringify({ id, method, params }));
  });
}

async function evaluate(expression) {
  const result = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
  if (result.exceptionDetails) throw new Error(result.exceptionDetails.exception?.description ?? result.exceptionDetails.text);
  return result.result.value;
}

async function click(selector) {
  const ok = await evaluate(`(() => { const el = document.querySelector(${q(selector)}); if (!el) return false; el.click(); return true; })()`);
  if (!ok) throw new Error(`找不到可点击控件：${selector}`);
}

async function setInput(selector, value) {
  const ok = await evaluate(`(() => {
    const el = document.querySelector(${q(selector)});
    if (!el) return false;
    el.value = ${q(String(value))};
    el.dispatchEvent(new Event('input', { bubbles: true }));
    return true;
  })()`);
  if (!ok) throw new Error(`找不到输入控件：${selector}`);
}

async function setSelect(selector, value) {
  const ok = await evaluate(`(() => {
    const el = document.querySelector(${q(selector)});
    if (!el) return false;
    el.value = ${q(value)};
    el.dispatchEvent(new Event('change', { bubbles: true }));
    return true;
  })()`);
  if (!ok) throw new Error(`找不到选择控件：${selector}`);
}

async function state() {
  return evaluate(`(() => {
    const app = window.OneDecisionVoyage;
    const snap = app.store.snapshot;
    const rect = (selector, root = document) => {
      const box = root.querySelector(selector)?.getBoundingClientRect();
      return box ? { left: box.left, right: box.right, top: box.top, bottom: box.bottom, width: box.width, height: box.height } : null;
    };
    const color = (value) => {
      const raw = String(value).trim();
      const hex = /^#([0-9a-f]{6})$/i.exec(raw);
      if (hex) return [0, 2, 4].map((offset) => parseInt(hex[1].slice(offset, offset + 2), 16));
      const parts = raw.match(/[\\d.]+/g)?.map(Number) ?? [0, 0, 0];
      return parts.slice(0, 3);
    };
    const luminance = (rgbValue) => rgbValue.map((channel) => {
      const c = channel / 255;
      return c <= .04045 ? c / 12.92 : Math.pow((c + .055) / 1.055, 2.4);
    }).reduce((sum, channel, index) => sum + channel * [.2126, .7152, .0722][index], 0);
    const contrast = (a, b) => {
      const la = luminance(color(a));
      const lb = luminance(color(b));
      return (Math.max(la, lb) + .05) / (Math.min(la, lb) + .05);
    };
    const stageStyle = getComputedStyle(document.querySelector('.stage'));
    const closing = document.querySelector('.act-6');
    const closingStyle = closing ? getComputedStyle(closing) : null;
    const declaration = document.querySelector('.closing-declaration');
    const summary = document.querySelector('.closing-summary');
    const skyTop = stageStyle.getPropertyValue('--od-sky-top').trim();
    const skyBottom = stageStyle.getPropertyValue('--od-sky-bottom').trim();
    const drawerInput = document.querySelector('.drawer input');
    const drawerSelect = document.querySelector('.drawer select');
    const drawerOption = document.querySelector('.drawer option');
    const activeTitleEl = document.querySelector('.act[aria-hidden="false"] .act-title');
    const activeTitleText = (() => {
      if (!activeTitleEl) return null;
      const range = document.createRange();
      range.selectNodeContents(activeTitleEl);
      const box = range.getBoundingClientRect();
      return box.width ? { left: box.left, right: box.right, top: box.top, bottom: box.bottom, width: box.width, height: box.height } : null;
    })();
    return {
      chapter: app.voyage.currentChapter,
      progress: app.voyage.progress,
      settled: app.voyage.isSettled,
      glide: Boolean(app.voyage.glide),
      heel: app.voyage.heel,
      lead: app.voyage.curLeadPx,
      targetLead: app.voyage.targetLeadPx,
      stormK: app.voyage.stormK,
      actsSettled: app.acts.isSettled,
      theme: document.documentElement.dataset.theme,
      themeMode: app.voyage.mode,
      isNight: app.voyage.isNight,
      starOp: Number(stageStyle.getPropertyValue('--od-star-op')),
      seaColor: stageStyle.getPropertyValue('--od-sea').trim(),
      seaDeepColor: stageStyle.getPropertyValue('--od-sea-deep').trim(),
      themeOverrides: {
        rootSea: document.documentElement.style.getPropertyValue('--od-sea').trim(),
        rootSeaDeep: document.documentElement.style.getPropertyValue('--od-sea-deep').trim(),
        rootStars: document.documentElement.style.getPropertyValue('--od-star-op').trim(),
        stageSea: document.querySelector('.stage').style.getPropertyValue('--od-sea').trim(),
        stageSeaDeep: document.querySelector('.stage').style.getPropertyValue('--od-sea-deep').trim(),
        stageStars: document.querySelector('.stage').style.getPropertyValue('--od-star-op').trim(),
      },
      rootSkyInline: {
        top: document.documentElement.style.getPropertyValue('--od-sky-top').trim(),
        bottom: document.documentElement.style.getPropertyValue('--od-sky-bottom').trim(),
      },
      celestial: (() => {
        const style = getComputedStyle(document.querySelector('.layer-bg'));
        return { x: parseFloat(style.getPropertyValue('--celestial-x')), y: parseFloat(style.getPropertyValue('--celestial-y')) };
      })(),
      navThemeMode: document.querySelector('button[data-theme]')?.dataset.mode ?? '',
      navThemeTitle: document.querySelector('button[data-theme]')?.getAttribute('title') ?? '',
      compassDeg: parseFloat(getComputedStyle(document.querySelector('button[data-theme]')).getPropertyValue('--compass-deg') || '0'),
      drawerOpen: app.drawer.isOpen,
      rhythm: app.acts.rhythm,
      shockCount: snap.shocks.length,
      routeA: snap.base[0].routeName,
      routeB: snap.base[1].routeName,
      baseRoutes: JSON.parse(JSON.stringify(snap.base)),
      diff: snap.comparison?.differences.finalSavings ?? null,
      headline: document.querySelector('.verdict-headline')?.textContent ?? '',
      closingSummary: summary?.textContent ?? '',
      closingOpacity: closingStyle ? Number(closingStyle.opacity) : 0,
      closingVisibility: closingStyle?.visibility ?? 'hidden',
      closingContrast: declaration ? Math.min(contrast(getComputedStyle(declaration).color, skyTop), contrast(getComputedStyle(declaration).color, skyBottom)) : 0,
      summaryContrast: summary ? Math.min(contrast(getComputedStyle(summary).color, skyTop), contrast(getComputedStyle(summary).color, skyBottom)) : 0,
      closingForeground: declaration ? getComputedStyle(declaration).color : '',
      closingBackgrounds: [skyTop, skyBottom],
      drawerContrast: drawerInput ? contrast(getComputedStyle(drawerInput).color, getComputedStyle(drawerInput).backgroundColor) : null,
      drawerSelectContrast: drawerSelect ? contrast(getComputedStyle(drawerSelect).color, getComputedStyle(drawerSelect).backgroundColor) : null,
      drawerOptionContrast: drawerOption ? contrast(getComputedStyle(drawerOption).color, getComputedStyle(drawerOption).backgroundColor) : null,
      prologueOpacity: Number(getComputedStyle(document.querySelector('.opening-copy')).opacity),
      activeElement: document.activeElement?.outerHTML?.slice(0, 160) ?? '',
      drawerLock: document.documentElement.classList.contains('drawer-lock'),
      mobile: window.OneDecisionVoyage.voyage.mobile,
      stageTop: document.querySelector('.stage').getBoundingClientRect().top,
      stagePosition: getComputedStyle(document.querySelector('.stage')).position,
      closingContent: rect('.closing-content'),
      actCount: document.querySelectorAll('.act').length,
      curtainCount: document.querySelectorAll('.closing-curtain, .voyage-curtain').length,
      scrollWidth: document.documentElement.scrollWidth,
      viewportWidth: innerWidth,
      scrollHeight: document.documentElement.scrollHeight,
      viewportHeight: innerHeight,
      seaTop: parseFloat(stageStyle.getPropertyValue('--sea-top')),
      boatA: rect('.boat-a'),
      boatB: rect('.boat-b'),
      voyageScale: rect('.voyage-scale'),
      campfireGlowCount: document.querySelectorAll('.campfire-glow, .destination-haze').length,
      layerRights: Object.fromEntries(['.layer-bg', '.layer-terrain', '.sea-host', '.layer-fg', '.destination-scene'].map((selector) => [selector, rect(selector)?.right ?? 0])),
      wayfindingCount: document.querySelectorAll('.wayfinding').length,
      preview: rect('[data-preview-wrap]'),
      reefBox: rect('.act-4 .reef-box'),
      act5Actions: rect('.log-actions'),
      act4Nav: rect('.act-4 .act-nav-bar'),
      logPage: rect('.act-5 .log-page'),
      act5Right: rect('.act-5 .act5-right'),
      stamp: rect('.act-5 .stamp'),
      verdictScroll: (() => {
        const page = document.querySelector('.act-5 .log-page');
        const right = document.querySelector('.act-5 .act5-right');
        return page && right ? {
          page: { clientHeight: page.clientHeight, scrollHeight: page.scrollHeight },
          right: { clientHeight: right.clientHeight, scrollHeight: right.scrollHeight },
        } : null;
      })(),
      oppTitle: document.querySelector('[data-opp-title]')?.textContent ?? '',
      oppListCounts: [...document.querySelectorAll('.act-5 .opp-col ul')].map((list) => list.children.length),
      catchupCard: rect('.act-5 .catchup-card'),
      actionButtons: [...document.querySelectorAll('.act-5 .log-actions button')].map((el) => {
        const box = el.getBoundingClientRect();
        return { top: box.top, bottom: box.bottom, left: box.left, right: box.right };
      }),
      catchupScroll: (() => {
        const el = document.querySelector('.act-5 .catchup-card');
        return el ? { clientHeight: el.clientHeight, scrollHeight: el.scrollHeight } : null;
      })(),
      probeButtons: [...document.querySelectorAll('.act-5 .probe-button')].map((el) => el.getBoundingClientRect().bottom),
      cuTracks: [...document.querySelectorAll('.act-5 .cu-track')].map((el) => ({ height: el.getBoundingClientRect().height })),
      cuSides: [...document.querySelectorAll('.act-5 .cu-side')].map((el) => {
        const box = el.getBoundingClientRect();
        return { left: box.left, right: box.right, top: box.top, bottom: box.bottom, width: box.width, height: box.height };
      }),
      windNotice: (() => {
        const el = document.querySelector('.act-5 .wind-notice');
        if (!el) return null;
        const style = getComputedStyle(el);
        return { display: style.display, visibility: style.visibility, borderStyle: style.borderStyle, borderWidth: style.borderWidth, backgroundColor: style.backgroundColor };
      })(),
      stageStorm: document.querySelector('.stage').classList.contains('is-storm'),
      shockLevel: Number(document.querySelector('.stage')?.dataset.shockLevel ?? 0),
      sceneAmbience: {
        smoke: document.querySelectorAll('.cottage-smoke .smoke-puff').length,
        windmills: document.querySelectorAll('.terrain-scene-1 .coastal-windmill').length,
        campfire: document.querySelectorAll('.destination-scene .harbor-campfire').length,
        embers: document.querySelectorAll('.destination-scene .campfire-ember').length,
        fireflies: document.querySelectorAll('.destination-scene .harbor-firefly').length,
        aurora: document.querySelectorAll('.destination-scene .harbor-aurora').length,
        seaHint: Boolean(document.querySelector('.sea-hint')),
      },
      seaHint: (() => {
        const el = document.querySelector('.sea-hint');
        if (!el) return null;
        const style = getComputedStyle(el);
        return { text: el.textContent.trim(), display: style.display, opacity: Number(style.opacity), discovered: el.classList.contains('is-discovered'), mooring: document.querySelector('.stage').classList.contains('is-mooring'), rect: rect('.sea-hint') };
      })(),
      act4Balloons: [...document.querySelectorAll('.act-4 [data-balloon-month]')].map((el) => {
        const box = el.getBoundingClientRect();
        const style = getComputedStyle(el);
        return { month: Number(el.dataset.balloonMonth), rect: rect('[data-balloon-month="' + el.dataset.balloonMonth + '"]', el.closest('.act-4')), reached: el.classList.contains('is-reached'), display: style.display, visibility: style.visibility };
      }),
      act4Theater: rect('.act-4 .act-nav-bar'),
      riskDeck: rect('.act-3 .risk-deck'),
      flagCards: [...document.querySelectorAll('.act-3 .signal-flag')].map((el) => {
        const box = el.getBoundingClientRect();
        return { left: box.left, right: box.right, top: box.top, bottom: box.bottom, offsetLeft: el.offsetLeft, offsetTop: el.offsetTop, pennant: Boolean(el.querySelector('.flag-pennant')), state: el.querySelector('.flag-state')?.textContent ?? '', pressed: el.getAttribute('aria-pressed') };
      }),
      backgroundLayers: Object.fromEntries(['.od-waves-far', '.od-waves-mid', '.od-waves-near', '.sky-compass-rose', '.sky-stars-tier-0', '.sky-stars-tier-1', '.sky-stars-tier-2', '.sky-mist', '.sky-meteor'].map((selector) => [selector, Boolean(document.querySelector(selector))])),
      cottage: rect('.destination-scene .destination-cottage'),
      openingScene: rect('.terrain-scene-0'),
      openingCottage: rect('.terrain-scene-0 .destination-cottage'),
      openingLighthouse: rect('.terrain-scene-0 .od-lighthouse'),
      islandScene: rect('.terrain-scene-2'),
      weatherScene: rect('.terrain-scene-3'),
      headlandScene: rect('.terrain-scene-4'),
      destination: rect('.destination-scene'),
      scaleStops: [...document.querySelectorAll('.voyage-scale .scale-stop')].map((el) => {
        const box = el.getBoundingClientRect();
        const style = getComputedStyle(el);
        return { name: el.querySelector('.scale-name')?.textContent ?? '', num: el.querySelector('.scale-num')?.textContent ?? '', text: el.textContent.trim(), left: box.left, right: box.right, top: box.top, bottom: box.bottom, display: style.display, visibility: style.visibility, opacity: Number(style.opacity) };
      }),
      goActButtons: [2, 3, 4, 5].map((chapter) => {
        const root = document.querySelector('.act-' + chapter);
        const rootStyle = root ? getComputedStyle(root) : null;
        return {
          chapter,
          rootOpacity: rootStyle ? Number(rootStyle.opacity) : 0,
          rootVisibility: rootStyle?.visibility ?? 'hidden',
          buttons: [...(root?.querySelectorAll('[data-go-act]') ?? [])].map((el) => {
            const box = el.getBoundingClientRect();
            const style = getComputedStyle(el);
            return { target: Number(el.dataset.goAct), left: box.left, right: box.right, top: box.top, bottom: box.bottom, display: style.display, visibility: style.visibility, pointerEvents: style.pointerEvents };
          }),
        };
      }),
      ledgerOpen: document.querySelector('.act-2 .ledger-card')?.open ?? false,
      reefVisible: Boolean(document.querySelector('.act-4 .reef-box')?.getBoundingClientRect().height),
      removedElements: Object.fromEntries(['.safety-badge', '.reef-details', '.sea-condition', '.cu-switch-note'].map((selector) => [selector, document.querySelectorAll(selector).length])),
      heroCharCount: document.querySelectorAll('.hero-char').length,
      heroTitleLabel: document.querySelector('.hero-drop-title')?.getAttribute('aria-label') ?? '',
      drawerEventSide: app.drawer.eventSide,
      drawerTab: document.querySelector('.drawer [data-tab][aria-selected="true"]')?.dataset.tab ?? '',
      interactHints: [...document.querySelectorAll('.interact-hint')].map((el) => el.textContent.trim()),
      setupCards: [...document.querySelectorAll('.act-1 .journal-card')].map((el) => {
        const box = el.getBoundingClientRect();
        return { left: box.left, right: box.right, top: box.top, bottom: box.bottom, width: box.width, height: box.height };
      }),
      act4Race: { playing: app.acts.playing, month: app.acts.playMonth, speed: app.acts.speed, labelA: document.querySelector('[data-final-label-a]')?.textContent ?? '', labelB: document.querySelector('[data-final-label-b]')?.textContent ?? '', valueA: document.querySelector('[data-final-a]')?.textContent ?? '', valueB: document.querySelector('[data-final-b]')?.textContent ?? '' },
      previewText: (document.querySelector('.preview-caption')?.textContent + ' ' + document.querySelector('[data-preview]')?.textContent).replace(/\s+/g, ' ').trim(),
      previewNets: [...document.querySelectorAll('[data-preview-net]')].map((el) => Number(el.dataset.previewNet ?? el.textContent?.replace(/[^\\d.-]/g, '') ?? NaN)),
      eventPeeks: [...document.querySelectorAll('[data-card-events]')].map((el) => el.textContent.replace(/\\s+/g, ' ').trim()),
      rhythmEvents: snap.effective.map((route) => (route.lifeEvents ?? []).filter((event) => event.eventId.startsWith('rhythm-')).map((event) => ({ id: event.eventId, month: event.month, impact: event.financialImpact }))),
      firstYearA: snap.results[0]?.months[11]?.closingSavings ?? null,
      firstYearB: snap.results[1]?.months[11]?.closingSavings ?? null,
      month6ExtraA: snap.results[0]?.months[5]?.extraExpense ?? null,
      month13IncomeA: snap.results[0]?.months[12]?.effectiveIncome ?? null,
      month1ExpenseA: snap.results[0]?.months[0]?.livingExpense ?? null,
      month13ExpenseA: snap.results[0]?.months[12]?.livingExpense ?? null,
      monthlyExpenseA: snap.base[0]?.monthlyExpense ?? null,
      monthlyIncomeA: snap.base[0]?.monthlyIncome ?? null,
      monthlyIncomeB: snap.base[1]?.monthlyIncome ?? null,
      annualBonusA: snap.results[0]?.totals.totalBonus ?? null,
      annualBonusB: snap.results[1]?.totals.totalBonus ?? null,
      ledgerText: document.querySelector('.act-2 .ledger-card')?.innerText ?? '',
      catchUpApply: (() => {
        const el = document.querySelector('[data-apply-income]');
        return el ? Number(el.dataset.applyIncome) : null;
      })(),
      seaCondition: document.querySelector('[data-battle-value]')?.textContent ?? '',
      seaConditionClass: document.querySelector('[data-battle-value]')?.className ?? '',
      upskillIncome: snap.effective[0].lifeEvents?.find((event) => event.eventId === 'rhythm-study-gain')?.financialImpact.newMonthlyIncome ?? null,
      finalSavingsA: snap.results[0]?.totals.finalSavings ?? null,
      finalSavingsB: snap.results[1]?.totals.finalSavings ?? null,
      totalBonusA: snap.results[0]?.totals.totalBonus ?? null,
      monthlyTableText: document.querySelector('[data-panel="3"]')?.textContent ?? '',
      monthlyRowCount: document.querySelectorAll('[data-panel="3"] .monthly-table tbody tr').length,
      closingFontSize: declaration ? parseFloat(getComputedStyle(declaration).fontSize) : null,
      closingTextWrap: declaration ? getComputedStyle(declaration).textWrap : '',
      paperBeamOpacity: document.querySelector('.destination-scene .od-beam') ? Number(getComputedStyle(document.querySelector('.destination-scene .od-beam')).opacity) : null,
      navLast: rect('[data-jump="6"]'),
      navBrand: rect('.nav-brand'),
      navSteps: rect('.nav-steps'),
      navActions: rect('.nav-actions'),
      navBackground: getComputedStyle(document.querySelector('.nav-brand')).backgroundColor,
      navStepNames: [...document.querySelectorAll('.nav-step-name')].map((el) => ({ text: el.textContent, display: getComputedStyle(el).display, width: el.getBoundingClientRect().width })),
      activeContent: rect('.act[aria-hidden="false"] .act-inner'),
      activeTitle: rect('.act[aria-hidden="false"] .act-title'),
      activeTitleText,
      activeGrid: rect('.act[aria-hidden="false"] .journal-duo, .act[aria-hidden="false"] .act2-grid, .act[aria-hidden="false"] .act3-grid, .act[aria-hidden="false"] .act4-grid, .act[aria-hidden="false"] .log-duo'),
      activePreview: rect('.act[aria-hidden="false"] [data-preview-wrap]'),
      activeRiskDeck: rect('.act[aria-hidden="false"] .risk-deck'),
      act3Nav: rect('.act-3 .act-nav-bar'),
      activeFlags: rect('.act[aria-hidden="false"] .flag-rack'),
      numericValues: [...document.querySelectorAll('.act-1 input.numeric-input')].map((el) => el.value),
      numericInvalid: [...document.querySelectorAll('.act-1 input.numeric-input')].map((el) => el.getAttribute('aria-invalid')),
      finaleNowrap: [...document.querySelectorAll('.closing-declaration .nowrap')].map((el) => ({ text: el.textContent, left: el.getBoundingClientRect().left, right: el.getBoundingClientRect().right, width: el.getBoundingClientRect().width, scrollWidth: el.scrollWidth, whiteSpace: getComputedStyle(el).whiteSpace })),
      closingFooter: document.querySelector('.closing-footer')?.textContent?.replace(/\\s+/g, ' ').trim() ?? '',
      closingCascade: [...document.querySelectorAll('.act-6 .closing-reveal, .act-6 .closing-line')].map((el) => {
        const style = getComputedStyle(el);
        return { index: Number(el.style.getPropertyValue('--li')), opacity: Number(style.opacity), transform: style.transform, filter: style.filter, transition: style.transition };
      }),
      closingEntered: document.querySelector('.act-6')?.classList.contains('is-entered') ?? false,
      lighthouseBeam: (() => {
        const beam = document.querySelector('.destination-scene .od-beam');
        return {
          outerCount: beam?.querySelectorAll('.od-beam-outer').length ?? 0,
          coreCount: beam?.querySelectorAll('.od-beam-core').length ?? 0,
          filters: [...(beam?.querySelectorAll('path') ?? [])].map((path) => path.getAttribute('filter')),
          stroke: [...(beam?.querySelectorAll('path') ?? [])].map((path) => path.getAttribute('stroke')),
        };
      })(),
      applyUndo: (() => {
        const bar = document.querySelector('[data-apply-undo]');
        return { hidden: bar?.hidden ?? true, text: bar?.textContent?.replace(/\\s+/g, ' ').trim() ?? '', rect: rect('[data-apply-undo]') };
      })(),
      catchUpApplyText: document.querySelector('[data-apply-income]')?.textContent?.trim() ?? '',
      catchUpApplyTitle: document.querySelector('[data-apply-income]')?.getAttribute('title') ?? '',
      act5Buttons: [...document.querySelectorAll('.act-5 .log-actions button')].map((el) => el.textContent.replace(/\\s+/g, ' ').trim()),
      glassSurfaces: Object.fromEntries(['.nav-brand', '.nav-steps', '.nav-actions', '.launch-card', '.journal-card', '.ledger-card', '.battle-card', '.log-page', '.act5-right', '.signal-flag', '.chart-note', '.boat-note', '.sky-balloon', '.hero-eyebrow', '.preview-strip'].map((selector) => {
        const el = document.querySelector(selector);
        if (!el) return [selector, null];
        const style = getComputedStyle(el);
        return [selector, { backdrop: style.backdropFilter, borderWidth: style.borderTopWidth, borderStyle: style.borderTopStyle, background: style.backgroundImage, shadow: style.boxShadow }];
      })),
      sceneStrokes: [...new Set([...document.querySelectorAll('.layer-bg svg, .layer-bg svg *, .layer-terrain svg, .layer-terrain svg *, .layer-fg svg, .layer-fg svg *, .sea-host svg, .sea-host svg *')].flatMap((el) => {
        const style = getComputedStyle(el);
        return style.stroke && style.stroke !== 'none' ? [style.stroke + '|' + style.strokeWidth] : [];
      }))],
      visibleText: document.body.innerText.replace(/\\s+/g, ' ').trim(),
      chapterMask: getComputedStyle(document.querySelector('.nav-steps')).maskImage,
      drawerWidth: rect('.drawer')?.width ?? 0,
      minButtonHeight: Math.min(...[...document.querySelectorAll('button')].filter((el) => !el.hidden && el.getBoundingClientRect().height > 0).map((el) => el.getBoundingClientRect().height)),
      chartRippleCount: document.querySelectorAll('.chart-lock-ripple').length,
      scrollY,
    };
  })()`);
}

async function load(scene) {
  runtimeErrors.length = 0;
  consoleErrors.length = 0;
  networkRequests.length = 0;
  const url = new URL(BASE_URL);
  url.searchParams.set('acceptance', `${runId}-${scene.id}`);
  await send('Page.navigate', { url: url.href });
  await waitFor(`${scene.id} 页面加载`, () => evaluate(`Boolean(window.OneDecisionVoyage && document.querySelector('.act-5') && document.fonts.status === 'loaded')`));
  if (scene.viewport?.mobile) {
    await evaluate(`window.scrollTo(0, 0)`);
    await evaluate(`new Promise((resolvePromise) => requestAnimationFrame(() => requestAnimationFrame(resolvePromise)))`);
  }
  await waitFor(`${scene.id} 初始稳定`, async () => {
    const value = await state();
    const ready = value.chapter === 0 && value.settled && value.actsSettled && value.theme === 'paper' && !value.drawerOpen;
    return ready || JSON.stringify({ chapter: value.chapter, progress: value.progress, settled: value.settled, actsSettled: value.actsSettled, theme: value.theme, drawerOpen: value.drawerOpen, stormK: value.stormK, scrollY: value.scrollY });
  });
}

async function waitForScene(scene) {
  const started = Date.now();
  let value;
  while (Date.now() - started < 20_000) {
    value = await state();
    if (value.chapter === scene.chapter
      && value.settled
      && value.actsSettled
      && value.theme === scene.theme
      && value.drawerOpen === Boolean(scene.drawer)) break;
    await delay(50);
  }
  if (!value || value.chapter !== scene.chapter || !value.settled || !value.actsSettled || value.theme !== scene.theme || value.drawerOpen !== Boolean(scene.drawer)) {
    throw new Error(`${scene.id} 场景稳定超时：${JSON.stringify(value)}`);
  }
  await waitForStableFrames(`${scene.id} 画面稳定`);
}

async function waitForStableFrames(label, count = 8) {
  await waitFor(label, () => evaluate(`new Promise((resolvePromise) => {
    const selectors = ['.boat-a', '.boat-b', '.layer-bg', '.layer-terrain', '.layer-mid', '.layer-fg', '.nav-active-pill', '.act-6'];
    let previous = '';
    let stable = 0;
    const frame = () => {
      const signature = JSON.stringify({
        scrollY,
        theme: document.documentElement.dataset.theme,
        nodes: selectors.map((selector) => {
          const el = document.querySelector(selector);
          if (!el) return null;
          const rect = el.getBoundingClientRect();
          const style = getComputedStyle(el);
          return [rect.x, rect.y, rect.width, rect.height, style.transform, style.opacity];
        }),
      });
      stable = signature === previous ? stable + 1 : 0;
      previous = signature;
      if (stable >= ${count}) resolvePromise(true);
      else requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  })`), 15_000);
}

async function finishFiniteAnimations() {
  await waitFor('有限动画结束', () => evaluate(`Promise.all(document.getAnimations().filter((animation) => {
    const timing = animation.effect?.getComputedTiming();
    return !timing || timing.iterations !== Infinity;
  }).map((animation) => animation.finished.catch(() => undefined))).then(() => true)`), 10_000);
}

async function navigate(chapter) {
  await click(`[data-jump="${chapter}"]`);
  await waitFor(`导航到第 ${chapter} 幕`, async () => {
    const value = await state();
    if (value.chapter !== chapter || !value.settled) throw new Error(JSON.stringify(value));
    return true;
  });
}

async function chooseUpskill() {
  await click('[data-rhythm="upskill"]');
  await waitFor('技能深造状态', async () => (await state()).rhythm === 'upskill');
}

async function addEvent(type, month, title, fields) {
  const before = await evaluate(`document.querySelectorAll('[data-del]').length`);
  await setSelect('[data-ev="type"]', type);
  await setInput('[data-ev="month"]', month);
  await setInput('[data-ev="title"]', title);
  for (const [key, value] of Object.entries(fields)) await setInput(`[data-ev="${key}"]`, value);
  await click('[data-add]');
  await waitFor(`添加事件 ${title}`, async () => {
    const after = await evaluate(`document.querySelectorAll('[data-del]').length`);
    if (after !== before + 1) return false;
    const error = await evaluate(`(() => { const box = document.querySelector('[data-ev-errors]'); return box?.hidden ? '' : box?.textContent ?? ''; })()`);
    if (error) throw new Error(error);
    return true;
  });
}

async function makeEqualRoute() {
  await click('[data-drawer]');
  await waitFor('抽屉打开', async () => (await state()).drawerOpen);
  await click('[data-tab="1"]');
  const fields = {
    routeName: '同节奏 · 对照航线',
    city: '深圳',
    occupation: '互联网产品经理',
    initialSavings: '60000',
    monthlyIncome: '19000',
    monthlyExpense: '11500',
    incomeGrowthRate: '6',
    annualBonusMonths: '2.5',
    savingsYieldRate: '2.2',
    debtInterestRate: '8',
    expenseInflationRate: '2.5',
  };
  for (const [key, value] of Object.entries(fields)) await setInput(`#df-1-${key}`, value);

  await click('[data-tab="2"]');
  await click('[data-eside="1"]');
  await waitFor('切换到航线 B 事件', () => evaluate(`document.querySelector('[data-eside="1"]').getAttribute('aria-selected') === 'true'`));
  while (await evaluate(`Boolean(document.querySelector('[data-del]'))`)) {
    const before = await evaluate(`document.querySelectorAll('[data-del]').length`);
    await click('[data-del]');
    await waitFor('删除航线 B 旧事件', async () => (await evaluate(`document.querySelectorAll('[data-del]').length`)) < before);
  }
  await addEvent('promotion', 10, '晋升高级产品经理', { newMonthlyIncome: 22000 });
  await addEvent('job_change', 19, '跳槽到新公司', { newMonthlyIncome: 24500, gapMonths: 2 });
  await addEvent('rent_change', 26, '改善居住', { newMonthlyExpense: 12800 });
  await addEvent('medical_expense', 31, '突发医疗支出', { amount: 12000 });
  await click('[data-close]');
  await waitFor('抽屉关闭', async () => !(await state()).drawerOpen);
  await waitFor('平局数据成立', async () => {
    const value = await state();
    return value.routeB === fields.routeName && value.diff === 0 && value.headline.includes('存款打平');
  });
}

async function pressKey(key, code, windowsVirtualKeyCode) {
  await send('Input.dispatchKeyEvent', { type: 'keyDown', key, code, windowsVirtualKeyCode, nativeVirtualKeyCode: windowsVirtualKeyCode });
  await send('Input.dispatchKeyEvent', { type: 'keyUp', key, code, windowsVirtualKeyCode, nativeVirtualKeyCode: windowsVirtualKeyCode });
}

const overlap = (a, b) => Boolean(a && b && a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top);

async function verifyBehavior() {
  const source = await readFile(join(ROOT, 'src/site/voyage.ts'), 'utf8');
  for (const pattern of [
    /const ACT_COUNT = 7;/,
    /const WORLD_VW = 7\.24;/,
    /const COAST_VW = 4\.6;/,
    /const COAST_TRAVEL_VW = 3\.6;/,
    /const LAMBDA = 6\.8;/,
    /1 - Math\.exp\(-LAMBDA \* dt\)/,
    /\(i \/ \(ACT_COUNT - 1\)\) \* maxScroll/,
  ]) assertMatch(source, pattern);
  assertMatch(source, /window\.addEventListener\('wheel', this\.markInput/);
  assertMatch(source, /window\.addEventListener\('touchstart', this\.markInput/);
  assertMatch(source, /window\.addEventListener\('pointerdown', this\.markInput/);

  const art = await readFile(join(ROOT, 'src/site/art.ts'), 'utf8');
  const drawer = await readFile(join(ROOT, 'src/site/drawer.ts'), 'utf8');
  const css = await readFile(join(ROOT, 'site/voyage.css'), 'utf8');
  assertMatch(art, /const unit = w \/ 4\.6;/);
  assertMatch(art, /const pw = unit \* 0\.6;/);
  assertMatch(art, /const canvas = w \* 1\.24;/);
  assert(!/mastSVG|mast-bg|od-mast/.test(art), '第 3 幕不得残留旧信号桅绘制代码');
  assertMatch(art, /sky-stars-tier/);
  assertMatch(art, /\['far', 'mid', 'near'\]\.map\(\(name, i\) => `<g class="od-waves od-waves-\$\{name\}">/);
  assert(!/mast-stage|mast-rope|--rope-rise/.test(css), '样式不得残留旧桅杆或垂绳规则');
  assertMatch(css, /\.flag-rack \{ display: grid; grid-template-columns: repeat\(2, minmax\(0, 1fr\)\);/);
  assertMatch(drawer, /import \{ adaptRouteInput, formatIntCNY \} from '\.\/analysis'/);
  assert(!drawer.includes('formatCNY('), '抽屉金额必须统一使用整元格式');
  assertMatch(css, /@keyframes beam-sweep \{ 0% \{ opacity: \.18; \} 35% \{ opacity: \.24; \} 100% \{ opacity: 0; \} \}/);
  assertMatch(css, /@keyframes beam-sweep-night \{ 0% \{ opacity: \.45; \} 35% \{ opacity: \.95; \} 100% \{ opacity: \.45; \} \}/);
  assertMatch(css, /\.closing-declaration \{[^}]*text-wrap: balance;/);
  assert(!/closing-drop/.test(css), '终章不得残留强制重播的旧关键帧');
  assertMatch(css, /\.act-6\.is-entered \.closing-reveal \{[^}]*filter: blur\(0\);/);
  assertMatch(css, /@media \(prefers-reduced-motion: reduce\)[\s\S]*?\.closing-line, \.closing-reveal \{[^}]*opacity: 1 !important;[^}]*transition: none !important;/);
  assertMatch(art, /class="od-beam-outer"/);
  assertMatch(art, /class="od-beam-core"/);
  assertMatch(art, /id="od-beam-core-soft"/);
  assertMatch(css, /@media \(max-width: 599px\) \{\s*\.closing-declaration \{ font-size: clamp\(24px, 6\.4vw, 30px\); \}/);
  assertMatch(css, /@keyframes node-follow \{ 0% \{ opacity: \.8; transform: scale\(\.7\); \} 100% \{ opacity: 0; transform: scale\(1\.7\); \} \}/);
  assertMatch(css, /@keyframes chart-lock \{ 0% \{ opacity: \.6; transform: scale\(\.25\); \} 100% \{ opacity: 0; transform: scale\(1\.8\); \} \}/);
  assertMatch(css, /mask-image: linear-gradient\(to right, transparent 0, #000 18px, #000 calc\(100% - 18px\), transparent 100%\);/);
  const navSource = await readFile(join(ROOT, 'src/site/nav.ts'), 'utf8');
  const mainSource = await readFile(join(ROOT, 'src/site/main.ts'), 'utf8');
  assertMatch(navSource, /new ResizeObserver/);
  assertMatch(source, /export type ThemeMode = 'auto' \| 'paper' \| 'night';/);
  assertMatch(source, /const SKY_JOURNEY: Array<\[number\[\], number\[\]\]>/);
  assertMatch(source, /const SKY_TWILIGHT_MID: \[number\[\], number\[\]\]/);
  assertMatch(source, /const JUMP_GLIDE_MS = 780;/);
  assertMatch(source, /const SEA_DAY: \[number\[\], number\[\]\]/);
  assertMatch(source, /const SEA_DUSK: \[number\[\], number\[\]\] = \[\[194, 192, 198\], \[176, 178, 186\]\];/);
  assertMatch(source, /const SEA_NIGHT: \[number\[\], number\[\]\]/);
  assertMatch(source, /this\.resolvedNight \? p > 0\.865 : p >= 0\.905/);
  assertMatch(source, /p >= 0\.915\) act\.classList\.add\('is-entered'\)/);
  assertMatch(source, /const s = t \* t \* \(3 - 2 \* t\);/);
  assertMatch(source, /0\.56 - 0\.30 \* Math\.sin\(u \* Math\.PI\)/);
  assertMatch(source, /const u = \(p - 0\.68\) \/ \(0\.833 - 0\.68\);/);
  assertMatch(source, /const compact = !this\.mobile && this\.H <= 800;/);
  assertMatch(source, /const boatScale = compact \? 0\.82 : 1;/);
  assertMatch(source, /seaY - 12 \* \(1 - moor\) - 2 \+ bobA/);
  assertMatch(source, /seaY \+ 12 \* \(1 - moor\) \+ 4 \+ bobB/);
  assertMatch(source, /scale\(\$\{boatScale\}\)/);
  assert(!/od-fire-glow|campfire-glow|destination-haze/.test(art), '目的地不得残留突兀篝火或港湾椭圆光晕');
  assert(!/campfire-glow|destination-haze/.test(css), '样式不得残留已移除光晕规则');
  assertMatch(art, /class="compass-needle"/);
  assertMatch(navSource, /setProgress\(p: number\): void/);
  assertMatch(navSource, /this\.progress \* 180\)\.toFixed\(2\)/);
  assertMatch(mainSource, /onProgress: \(p\) => nav\.setProgress\(p\)/);
  assertMatch(mainSource, /nav\.setProgress\(0\);/);
  assertMatch(css, /\.compass-needle \{[^}]*transform-origin: 12px 12px;[^}]*transform: rotate\(var\(--compass-deg, 0deg\)\);[^}]*transition: transform 460ms var\(--ease-spring\);/);
  assertMatch(css, /\.nav-theme\[data-mode='auto'\] \.compass-needle \{ transition: none; \}/);
  assertMatch(css, /\.boat \{[^}]*transform-origin: center bottom;/);
  assertMatch(css, /\.stage::after \{[^}]*transition: background 620ms var\(--ease-apple\);/);
  assertMatch(source, /0\.54 - 0\.24 \* m/);
  assert(!/this\.night\b/.test(source), '航程不得残留旧布尔主题状态');
  assertMatch(mainSource, /onAutoTheme: \(isNight\) => \{[\s\S]*?if \(themeMode === 'auto'\) applyDocumentTheme\(isNight, 'auto'\);/);
  assert(!/onAutoTheme:[^{]*\{[^}]*startViewTransition/.test(mainSource), '自动昼夜切换不得触发滚动冻结式 View Transition');
  assertMatch(navSource, /this\.themeBtn\.dataset\.mode = mode;/);
  assertMatch(navSource, /随航程自动由昼入夜（终章步入夜航）/);
  assertMatch(css, /\.nav-brand, \.nav-steps, \.nav-actions, \.nav-step, \.nav-actions button, \.voyage-scale, \.scale-stop \{[^}]*background 620ms var\(--ease-apple\)[^}]*color 620ms var\(--ease-apple\)[^}]*border-color 620ms var\(--ease-apple\)[^}]*box-shadow 620ms var\(--ease-apple\)/);
  assertMatch(css, /@media \(min-width: 901px\) and \(max-height: 780px\) \{\s*\.sea-hint \{ display: none; \}/);
  assertMatch(css, /@media \(min-width: 901px\) and \(max-height: 820px\) \{\s*\.boat \{ transform-origin: center top; \}\s*\.act-5 \.act-inner \{ padding-top: 66px; \}/);
  assertMatch(css, /\.log-duo \{ min-height: 330px; margin-top: 6px; gap: 18px; \}/);

  const geometry = [];
  for (const viewport of [
    { width: 1440, height: 900, deviceScaleFactor: 1, pageScaleFactor: 1 },
    { width: 1024, height: 768, deviceScaleFactor: 1, pageScaleFactor: 1 },
    { width: 1920, height: 1080, deviceScaleFactor: 1, pageScaleFactor: 1 },
    { width: 1280, height: 720, deviceScaleFactor: 1, pageScaleFactor: 1 },
    { width: 1024, height: 768, deviceScaleFactor: 1, pageScaleFactor: 1 },
    { width: 1440, height: 900, deviceScaleFactor: 1, pageScaleFactor: 1.25 },
  ]) {
    const { pageScaleFactor, ...metrics } = viewport;
    await send('Emulation.setPageScaleFactor', { pageScaleFactor });
    await send('Emulation.setDeviceMetricsOverride', { ...metrics, mobile: false, screenWidth: viewport.width, screenHeight: viewport.height });
    await waitFor(`视口 ${viewport.width}×${viewport.height}@${viewport.pageScaleFactor}`, () => evaluate(`window.OneDecisionVoyage.voyage.W === innerWidth && innerHeight === ${viewport.height} && document.documentElement.scrollHeight === innerHeight * 7 && !window.OneDecisionVoyage.voyage.mobile`));
    await evaluate(`window.scrollTo(0, Math.max(0, document.documentElement.scrollHeight - innerHeight))`);
    await waitFor('终点线性映射稳定', async () => {
      const value = await state();
      return value.chapter === 6 && value.settled && Math.abs(value.progress - 1) < 0.0001 && Math.abs(value.stageTop) < 1;
    });
    await waitForStableFrames(`终点图层稳定 ${viewport.width}×${viewport.height}@${viewport.pageScaleFactor}`);
    const value = await state();
    assert(value.actCount === 7, '桌面必须恰好七幕');
    assert(value.curtainCount === 0, '不得存在独立垂直收尾帘');
    assert(Math.abs(value.scrollHeight - value.viewportHeight * 7) <= 1, `桌面航程高度必须为 700vh：${JSON.stringify({ viewport, scrollHeight: value.scrollHeight, viewportHeight: value.viewportHeight, stagePosition: value.stagePosition })}`);
    assert(value.scrollWidth <= value.viewportWidth, '桌面不得产生横向页面溢出');
    for (const [layer, right] of Object.entries(value.layerRights)) assert(right >= value.viewportWidth - 1, `${layer} 在终点未覆盖右边缘：${JSON.stringify({ viewport, right, viewportWidth: value.viewportWidth, progress: value.progress, settled: value.settled })}`);
    assert(value.layerRights['.destination-scene'] >= viewport.width * 1.24 - 1, '目的地图层终点必须保留 24vw 右侧溢出');
    assert(value.openingScene.right <= 1 && value.openingCottage.right <= 1, `终点仍可见启航海岸：${JSON.stringify({ viewport, openingScene: value.openingScene, openingCottage: value.openingCottage, progress: value.progress })}`);
    geometry.push({ viewport, maxScroll: value.scrollHeight - value.viewportHeight, layerRights: value.layerRights });
  }

  await send('Emulation.setDeviceMetricsOverride', { ...VIEWPORT, screenWidth: VIEWPORT.width, screenHeight: VIEWPORT.height });
  await send('Emulation.setPageScaleFactor', { pageScaleFactor: 1 });
  await waitFor('恢复桌面视口', () => evaluate(`window.OneDecisionVoyage.voyage.W === innerWidth`));
  await navigate(0);
  const target = await evaluate(`(2 / 6) * Math.max(1, document.documentElement.scrollHeight - innerHeight)`);
  await navigate(2);
  assert(Math.abs((await state()).scrollY - target) <= 1, '显式跳转必须使用 i/6×maxScroll');

  await click('[data-jump="3"]');
  await delay(70);
  await send('Input.dispatchMouseEvent', { type: 'mouseWheel', x: 700, y: 700, deltaX: 0, deltaY: -120 });
  assert(!(await state()).glide, '滚轮必须立即取消导航 glide');
  await navigate(3);
  await delay(70);
  await send('Input.dispatchMouseEvent', { type: 'mousePressed', x: 700, y: 700, button: 'left', clickCount: 1 });
  await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: 700, y: 700, button: 'left', clickCount: 1 });
  assert(!(await state()).glide, '指针按下必须立即取消导航 glide');
  await navigate(3);
  await delay(70);
  await evaluate(`window.dispatchEvent(new Event('touchstart', { bubbles: true }))`);
  assert(!(await state()).glide, '触摸开始必须立即取消导航 glide');

  await click('[data-target-switch="both"]');
  await click('[data-flag="gap3"]');
  await click('[data-flag="cost25"]');
  await waitFor('压力旗生效且海况如实更新', async () => {
    const value = await state();
    return value.shockCount === 2 && value.seaCondition === '海况平稳 · 零缺口' && !value.seaConditionClass.includes('is-warning');
  });

  await navigate(0);
  await evaluate(`document.activeElement?.blur()`);
  await pressKey('ArrowRight', 'ArrowRight', 39);
  await waitFor('方向键前进一幕', async () => (await state()).chapter === 1);
  await evaluate(`document.querySelector('.act-1 .j-name').focus()`);
  const inputY = (await state()).scrollY;
  await pressKey('ArrowRight', 'ArrowRight', 39);
  await delay(120);
  assert((await state()).chapter === 1 && Math.abs((await state()).scrollY - inputY) <= 1, '输入框焦点时方向键不得切幕');
  const range = await evaluate(`(() => { const el = document.querySelector('.act-1 input[type="range"]'); el.focus(); return el.value; })()`);
  await pressKey('ArrowRight', 'ArrowRight', 39);
  await delay(120);
  const rangeAfter = await evaluate(`document.querySelector('.act-1 input[type="range"]').value`);
  assert(rangeAfter !== range && (await state()).chapter === 1, '滑块方向键应调整滑块而不是切幕');

  const groupedBeforeFocus = (await state()).numericValues[0];
  assert(groupedBeforeFocus.includes(','), '数字框失焦状态必须先显示千分位');
  await evaluate(`document.querySelector('.act-1 input.numeric-input').focus()`);
  assert((await state()).numericValues[0] === String(Number(groupedBeforeFocus.replace(/,/g, ''))), '数字框聚焦时必须切换为无千分位编辑值');
  await setInput('.act-1 input.numeric-input', '80,000');
  await evaluate(`document.querySelector('.act-1 input.numeric-input').blur()`);
  assert((await state()).numericValues[0] === '80,000', '数字框失焦时必须恢复千分位');
  await evaluate(`document.querySelector('.act-1 input.numeric-input').focus()`);
  await setInput('.act-1 input.numeric-input', '非法数值');
  await evaluate(`document.querySelector('.act-1 input.numeric-input').blur()`);
  assert((await state()).numericInvalid[0] === 'true', '非法数字失焦后必须保留校验提示');
  await evaluate(`(() => { const el = document.querySelector('.act-1 input.numeric-input'); el.value = '80000'; el.dispatchEvent(new Event('input', { bubbles: true })); el.blur(); })()`);
  await navigate(2);
  const rippleCount = await evaluate(`(() => {
    const host = document.querySelector('.act-2 .chart-host');
    const rect = host.getBoundingClientRect();
    host.dispatchEvent(new MouseEvent('click', { bubbles: true, clientX: rect.left + rect.width * .55, clientY: rect.top + rect.height * .5 }));
    return document.querySelectorAll('.act-2 .chart-lock-ripple').length;
  })()`);
  assert(rippleCount === 1, '第 2 幕点击锁定必须创建细墨扩散反馈');

  const baseRhythm = await state();
  await click('[data-rhythm="upskill"]');
  await waitFor('技能深造双侧生效', async () => {
    const value = await state();
    return value.rhythm === 'upskill' && value.month6ExtraA === 18000 && value.month13IncomeA === value.upskillIncome && value.upskillIncome > baseRhythm.month13IncomeA;
  });
  const reducedExpense = Math.round(baseRhythm.monthlyExpenseA * 0.85 / 50) * 50;
  const restoredExpense = baseRhythm.monthlyExpenseA;
  await click('[data-rhythm="frugal"]');
  await waitFor('首年节流双侧生效', async () => {
    const value = await state();
    return value.rhythm === 'frugal' && value.month1ExpenseA === reducedExpense && value.month13ExpenseA === restoredExpense && value.rhythmEvents.every((events) => events.length === 2 && events.every((event) => event.id.startsWith('rhythm-frugal-')));
  });
  await click('[data-rhythm="base"]');
  await waitFor('节奏可逆且无重复事件', async () => {
    const value = await state();
    return value.rhythm === 'base' && value.rhythmEvents.every((events) => events.length === 0) && value.month13IncomeA === baseRhythm.month13IncomeA;
  });

  await navigate(5);
  await click('[data-drawer]');
  await waitFor('抽屉锁滚', async () => (await state()).drawerLock);
  const locked = await state();
  await pressKey('ArrowRight', 'ArrowRight', 39);
  await send('Input.dispatchMouseEvent', { type: 'mouseWheel', x: 100, y: 300, deltaX: 0, deltaY: -160 });
  await delay(180);
  const stillLocked = await state();
  assert(stillLocked.drawerOpen && stillLocked.drawerLock, '抽屉应保持打开并锁定背景滚动');
  assert(Math.abs(stillLocked.scrollY - locked.scrollY) <= 1 && stillLocked.chapter === locked.chapter, '抽屉内滚轮与方向键不得移动背景');
  await click('[data-close]');
  await waitFor('抽屉解锁', async () => !(await state()).drawerLock);
  const closed = await state();
  assert(Math.abs(closed.scrollY - locked.scrollY) <= 1 && closed.chapter === locked.chapter, '关闭抽屉必须保留原滚动位置');

  await send('Emulation.setDeviceMetricsOverride', { ...MOBILE_VIEWPORT, screenWidth: MOBILE_VIEWPORT.width, screenHeight: MOBILE_VIEWPORT.height });
  await evaluate(`new Promise((resolvePromise) => requestAnimationFrame(() => requestAnimationFrame(resolvePromise)))`);
  await waitFor('移动端纵向布局', () => evaluate(`window.OneDecisionVoyage.voyage.mobile && getComputedStyle(document.querySelector('.stage')).position === 'static' && document.documentElement.scrollHeight > innerHeight * 6 && document.querySelector('.act-6').getBoundingClientRect().top + scrollY > document.querySelector('.act-5').getBoundingClientRect().top + scrollY`));
  let mobileState = await state();
  assert(mobileState.actCount === 7 && mobileState.curtainCount === 0, '移动端必须保留自然七幕纵向流');
  assert(mobileState.scrollWidth <= mobileState.viewportWidth, '移动端不得横向溢出');
  assert(mobileState.scrollHeight > mobileState.viewportHeight * 6, '移动端应自然展开七幕内容');
  await waitForStableFrames('移动端章节栏稳定');
  await navigate(6);
  await waitFor('移动端自动夜航终章稳定', async () => {
    const value = await state();
    return value.chapter === 6 && value.theme === 'night' && value.themeMode === 'auto'
      && value.closingOpacity === 1 && value.closingContrast >= 4.5 && value.summaryContrast >= 4.5;
  });
  mobileState = await state();
  assert(mobileState.theme === 'night' && mobileState.themeMode === 'auto' && mobileState.isNight, '移动端终章必须自动进入夜航模式');
  assert(mobileState.closingOpacity === 1 && mobileState.closingContrast >= 4.5 && mobileState.summaryContrast >= 4.5, '移动端夜航终章必须完整可见且高对比');
  assert(mobileState.rootSkyInline.top === '' && mobileState.rootSkyInline.bottom === '', '移动端正文底色必须由纸本 / 夜航主题接管');
  assert(mobileState.closingContent.left >= 0 && mobileState.closingContent.right <= mobileState.viewportWidth + 1, '移动端终章内容不得横向越界');
  assert(mobileState.closingContent.top >= -1 && mobileState.closingContent.top < mobileState.viewportHeight, `移动端终章标题必须进入首屏：${JSON.stringify({ chapter: mobileState.chapter, scrollY: mobileState.scrollY, closingContent: mobileState.closingContent, viewportHeight: mobileState.viewportHeight })}`);
  assert(mobileState.closingTextWrap === 'balance' && mobileState.closingFontSize >= 24 && mobileState.closingFontSize <= 30, '移动端终章标题必须使用平衡断行与 24–30px 字号');
  const footerVisible = await evaluate(`(() => {
    const footer = document.querySelector('.closing-footer');
    footer.scrollIntoView({ block: 'end' });
    const box = footer.getBoundingClientRect();
    return box.top >= 0 && box.bottom <= innerHeight + 1;
  })()`);
  assert(footerVisible, '移动端终章署名必须可滚动到达');
  await send('Emulation.setDeviceMetricsOverride', { ...VIEWPORT, screenWidth: VIEWPORT.width, screenHeight: VIEWPORT.height });
  await waitFor('恢复默认桌面', () => evaluate(`!window.OneDecisionVoyage.voyage.mobile && document.documentElement.scrollHeight === innerHeight * 7`));
  await load(scenes[0]);
  const resetState = await state();
  assert(resetState.chapter === 0 && resetState.rhythm === 'base' && resetState.shockCount === 0 && resetState.scrollY === 0, '验收结束必须恢复干净的默认启航状态');
  return { geometry, wheelCancels: true, pointerCancels: true, touchCancels: true, inputArrowsIsolated: true, drawerPreservesScroll: true, mobileVerticalFlow: true };
}

async function verifyAct4AutoPlay() {
  await load(scenes[0]);
  await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'no-preference' }] });
  await evaluate(`(() => {
    window.__act4Trace = [];
    window.__act4TraceStop = false;
    const sample = () => {
      const app = window.OneDecisionVoyage;
      const act = document.querySelector('.act-4');
      window.__act4Trace.push({
        playing: app.acts.playing,
        month: app.acts.playMonth,
        labelA: act.querySelector('[data-final-label-a]')?.textContent ?? '',
        labelB: act.querySelector('[data-final-label-b]')?.textContent ?? '',
        valueA: act.querySelector('[data-final-a]')?.textContent ?? '',
        valueB: act.querySelector('[data-final-b]')?.textContent ?? '',
        raceMonth: app.voyage.race?.month ?? null,
        chartPaths: [...act.querySelectorAll('[data-chart4] svg > path')].map((path) => path.getAttribute('d') ?? ''),
        boats: ['.boat-a', '.boat-b'].map((selector) => document.querySelector(selector)?.style.transform ?? ''),
      });
      if (!window.__act4TraceStop) requestAnimationFrame(sample);
    };
    requestAnimationFrame(sample);
  })()`);
  await navigate(4);
  const trace = await evaluate(`(() => {
    window.__act4TraceStop = true;
    return window.__act4Trace;
  })()`);
  const active = trace.filter((frame) => frame.playing && frame.month >= 1 && frame.month < 36);
  assert(active.length > 0, '进入第 4 幕必须自动开始播放');
  const started = active[0];
  assert(started.labelA.includes('第 ') && started.labelB.includes('第 '), '自动播放必须同步月份标签');
  assert(trace.some((frame) => frame.month > started.month + .01), '自动播放必须按月推进曲线');
  assert(active.every((frame) =>
    Math.abs((frame.raceMonth ?? -1) - frame.month) < .001
      && frame.chartPaths.length === 2
      && frame.chartPaths.every((path) => path.length > 0)
  ), '播放月份必须同步到帆船竞速与双曲线');
  assert(new Set(trace.map((frame) => JSON.stringify(frame.boats))).size > 1, '自动播放必须同步两条帆船运动');
  assert(trace.some((frame) => frame.valueA !== started.valueA || frame.valueB !== started.valueB), '自动播放必须同步插值余额');

  const replay = await evaluate(`(() => {
    document.querySelector('.act-4 [data-play]').click();
    const act = window.OneDecisionVoyage.acts;
    return { playing: act.playing, month: act.playMonth };
  })()`);
  assert(replay.playing && replay.month < 36, '重播按钮必须立即恢复播放');

  const hovered = await evaluate(`(() => {
    const chart = document.querySelector('.act-4 .chart-wrap');
    const box = chart.getBoundingClientRect();
    chart.dispatchEvent(new PointerEvent('pointermove', {
      bubbles: true,
      clientX: box.left + box.width * .5,
      clientY: box.top + box.height * .5,
    }));
    return window.OneDecisionVoyage.acts.playing;
  })()`);
  assert(hovered, '悬停海图不得打断自动播放');

  const paused = await evaluate(`(() => {
    const chart = document.querySelector('.act-4 .chart-wrap');
    const box = chart.getBoundingClientRect();
    chart.dispatchEvent(new PointerEvent('pointerdown', {
      bubbles: true,
      clientX: box.left + box.width * .5,
      clientY: box.top + box.height * .5,
    }));
    const act = window.OneDecisionVoyage.acts;
    return { playing: act.playing, month: act.playMonth };
  })()`);
  assert(!paused.playing, '点击海图必须立即暂停自动播放');
  await delay(180);
  assert(Math.abs((await state()).act4Race.month - paused.month) < .001, '暂停后播放月份必须保持不变');

  await click('.act-4 [data-balloon-month="12"]');
  const balloonLocked = (await state()).act4Race;
  assert(balloonLocked.month === 12 && !balloonLocked.playing, '点击第 12 月气球必须暂停并定格双船与曲线');
  const reachedBalloons = await state();
  assert(reachedBalloons.act4Balloons.length === 3
    && reachedBalloons.act4Balloons[0].reached
    && !reachedBalloons.act4Balloons[1].reached
    && !reachedBalloons.act4Balloons[2].reached,
  '第 12 月只应点亮首枚年度气球');

  await click('.act-4 [data-play]');
  await waitFor('第 4 幕自动播放到达终态', async () => {
    const value = await state();
    return !value.act4Race.playing && value.act4Race.month >= 36;
  }, 8_000);
  const finished = (await state()).act4Race;
  assert(finished.labelA === '航线 A · 三年末' && finished.labelB === '航线 B · 三年末', '播放结束必须恢复三年末标签');

  await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
  await navigate(0);
  await navigate(4);
  const reduced = (await state()).act4Race;
  assert(!reduced.playing && reduced.month === 36 && reduced.labelA === '航线 A · 三年末', '减少动态偏好必须直接显示终态');
  await navigate(0);
  return { autoStarts: true, speed: 1, hoverKeepsPlaying: true, pointerDownPauses: true, balloonLocksMonth12: true, balloonMilestonesSequential: true, reachesMonth36: true, reducedMotionFinal: true };
}

async function verifySeaAndShock() {
  await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'no-preference' }] });
  await load(scenes[0]);
  await navigate(3);
  await click('[data-flag="hit30k"]');
  await waitFor('医疗压力同步天气', async () => (await state()).shockLevel === 1);
  await click('.act-3 [data-swan-roll]');
  const pulse = await evaluate(`(() => {
    const app = window.OneDecisionVoyage;
    const stage = document.querySelector('.stage');
    const seaTop = parseFloat(getComputedStyle(stage).getPropertyValue('--sea-top'));
    const pulseActive = stage.classList.contains('is-swan-pulse');
    const shockLevel = Number(stage.dataset.shockLevel);
    stage.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, clientX: 500, clientY: seaTop + 40 }));
    return { pulseActive, shockLevel, seaDiscovered: document.querySelector('.sea-hint').classList.contains('is-discovered'), swan: Boolean(app.store.snapshot.swan) };
  })()`);
  assert(pulse.pulseActive && pulse.swan, '黑天鹅必须触发天空风险脉冲');
  assert(pulse.shockLevel === 2, '黑天鹅必须在无赤字时继续增强压力天气');
  assert(pulse.seaDiscovered, '首次点击海面必须淡出互动提示');
  await waitFor('黑天鹅脉冲结束', () => evaluate(`!document.querySelector('.stage').classList.contains('is-swan-pulse')`));
  await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
  await navigate(0);
  assert((await state()).shockLevel === 0, '回到序幕必须清除压力天气作用域');
  return { flagShockLevel: 1, swanShockLevel: 2, pulseActive: true, seaHintDiscovered: true, prologueShockLevel: 0 };
}

async function verifyFinaleCascade() {
  await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'no-preference' }] });
  await load(scenes[0]);
  await evaluate(`(() => {
    window.__closingTrace = [];
    window.__closingTraceStop = false;
    const sample = () => {
      const act = document.querySelector('.act-6');
      window.__closingTrace.push({
        progress: window.OneDecisionVoyage.voyage.progress,
        theme: document.documentElement.dataset.theme,
        compassDeg: parseFloat(getComputedStyle(document.querySelector('button[data-theme]')).getPropertyValue('--compass-deg') || '0'),
        foreground: getComputedStyle(act.querySelector('.closing-declaration')).color,
        entered: act.classList.contains('is-entered'),
        actOpacity: Number(getComputedStyle(act).opacity),
        items: [...act.querySelectorAll('.closing-reveal, .closing-line')].map((el) => Number(getComputedStyle(el).opacity)),
      });
      if (!window.__closingTraceStop) requestAnimationFrame(sample);
    };
    requestAnimationFrame(sample);
    window.scrollTo(0, document.documentElement.scrollHeight * .9 - innerHeight * .9);
  })()`);
  await delay(120);
  await evaluate(`window.scrollTo(0, document.documentElement.scrollHeight - innerHeight)`);
  await waitFor('终章到达终点', async () => {
    const value = await state();
    return value.chapter === 6 && value.progress >= .9999 && value.settled;
  });
  await finishFiniteAnimations();
  const trace = await evaluate(`(() => {
    window.__closingTraceStop = true;
    return window.__closingTrace;
  })()`);
  assert(trace.length > 10 && trace.some((frame) => frame.entered), '终章级联必须由真实滚动触发');
  assert(trace.filter((frame) => frame.entered).every((frame) =>
    frame.progress >= .915
      && frame.theme === 'night'
      && Math.abs(frame.compassDeg - frame.progress * 180) <= 1
      && frame.foreground === 'rgb(245, 242, 235)'
  ), '终章字幕必须在进度 0.915、自动夜航与同步罗盘角度就位后开始落下');
  for (let index = 0; index < 8; index++) {
    assert(trace.every((frame) => frame.items[index] >= 0 && frame.items[index] <= 1), `终章第 ${index} 项透明度越界`);
    assert(trace.every((frame, frameIndex) => frameIndex === 0 || frame.items[index] + .001 >= trace[frameIndex - 1].items[index]), `终章第 ${index} 项入场发生回跳`);
  }
  assert(trace.at(-1).items.every((opacity) => opacity === 1), '终章级联必须完整显现');
  assert(trace.every((frame, index) => index === 0 || frame.actOpacity + .05 >= trace[index - 1].actOpacity), '终章容器透明度不得闪断');
  const settledItems = trace.at(-1).items;
  await click('[data-jump="6"]');
  await delay(120);
  const repeated = await state();
  assert(repeated.closingEntered && JSON.stringify(repeated.closingCascade.map((item) => item.opacity)) === JSON.stringify(settledItems), '重复点击当前终章不得重播或闪断级联');
  await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
  await navigate(0);
  return { items: 8, monotonic: true, noContainerFlash: true, currentChapterNoReplay: true };
}

async function verifyAutoDayToNight() {
  await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'no-preference' }] });
  await load(scenes[0]);
  const opening = await state();
  assert(opening.chapter === 0 && opening.theme === 'paper' && opening.themeMode === 'auto' && !opening.isNight, '初始序幕必须处于自动纸本模式');
  assert(opening.navThemeMode === 'auto' && opening.navThemeTitle.includes('随航程自动由昼入夜'), '自动昼间主题缺少机制说明');
  assert(Math.abs(opening.compassDeg) <= 1, '序幕自动罗盘必须停在 0°');

  await navigate(2);
  const noon = await state();
  assert(Math.abs(noon.compassDeg - 60) <= 1, '第一年自动罗盘必须转到 60°');
  await navigate(3);
  const monsoon = await state();
  assert(Math.abs(monsoon.compassDeg - 90) <= 2, '季风自动罗盘必须转到 90°');
  await navigate(5);
  const dusk = await state();
  assert(dusk.theme === 'paper' && dusk.themeMode === 'auto' && !dusk.isNight, '第 5 幕玫瑰暮霞必须仍保持纸本主题');
  assert(dusk.starOp > 0, '第 5 幕末必须初现首批微星');
  assert(Math.abs(dusk.compassDeg - 150) <= 1, '结论自动罗盘必须转到 150°');
  assert(noon.celestial.y < dusk.celestial.y, '太阳必须从第一年高空随航程落向第 5 幕海平线');

  await navigate(6);
  const night = await state();
  assert(night.theme === 'night' && night.themeMode === 'auto' && night.isNight, '终章必须自动切入夜航主题');
  assert(night.starOp >= 0.84 && night.navThemeMode === 'auto' && night.navThemeTitle.includes('已随航程驶入夜航彼岸'), '终章必须自动呈现满天星斗与夜航状态说明');
  assert(Math.abs(night.compassDeg - 180) <= 1, '终章自动罗盘必须翻满 180°');
  assert(night.celestial.y < dusk.celestial.y, '暮色后微月必须从海平线升入夜空');

  await navigate(1);
  const returned = await state();
  assert(returned.theme === 'paper' && returned.themeMode === 'auto' && !returned.isNight && returned.starOp === 0, '返回第 1 幕必须自动恢复白昼与无星天空');
  assert(Math.abs(returned.compassDeg - 30) <= 1, '返回设定后自动罗盘必须回到 30°');

  await click('button[data-theme]');
  await waitFor('手动锁定夜航', async () => {
    const value = await state();
    return value.theme === 'night' && value.themeMode === 'night' && value.navThemeMode === 'night';
  });
  assert(Math.abs((await state()).compassDeg - 180) <= 1, '手动锁定夜航必须将罗盘归位到 180°');
  await navigate(0);
  const lockedNight = await state();
  assert(lockedNight.theme === 'night', '手动锁定夜航后返回序幕不得自动恢复纸本');
  assert(Math.abs(lockedNight.compassDeg - 180) <= 1, '手动锁定夜航后罗盘必须保持 180°');

  await click('button[data-theme]');
  await waitFor('手动锁定纸本', async () => {
    const value = await state();
    return value.theme === 'paper' && value.themeMode === 'paper' && value.navThemeMode === 'paper';
  });
  assert(Math.abs((await state()).compassDeg) <= 1, '手动锁定纸本必须将罗盘归位到 0°');
  await navigate(6);
  const lockedPaper = await state();
  assert(lockedPaper.theme === 'paper' && lockedPaper.themeMode === 'paper' && !lockedPaper.isNight, '手动锁定纸本后进入终章不得自动入夜');
  assert(Math.abs(lockedPaper.compassDeg) <= 1, '手动锁定纸本后罗盘必须保持 0°');
  assert(Object.values(lockedPaper.themeOverrides).every((value) => value === '') && lockedPaper.starOp === 0, '手动锁定必须清理连续昼夜海面与星辰内联覆盖');

  await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
  await navigate(0);
  return {
    openingAutoPaper: true,
    duskEarlyStars: true,
    finaleAutoNight: true,
    returnsToDay: true,
    sunArcAndMoonRise: true,
    manualNightLocks: true,
    manualPaperLocks: true,
    manualOverridesClean: true,
    compassJourney: true,
  };
}

async function verifyCatchUpApply() {
  const scene = scenes.find((item) => item.id === 'verdict-default-wind');
  await load(scene);
  await setup(scene);
  await waitForScene(scene);
  const before = await state();
  const loserIdx = before.diff > 0 ? 1 : 0;
  const beforeIncome = loserIdx === 0 ? before.monthlyIncomeA : before.monthlyIncomeB;
  await click('[data-apply-income]');
  await waitFor('临界月薪代入完成', async () => {
    const current = await state();
    const income = loserIdx === 0 ? current.monthlyIncomeA : current.monthlyIncomeB;
    return income === before.catchUpApply && current.settled;
  });
  const after = await state();
  assert(after.monthlyIncomeA !== before.monthlyIncomeA || after.monthlyIncomeB !== before.monthlyIncomeB, '代入试算未更新落后航线月薪');
  assert(!after.applyUndo.hidden && after.applyUndo.text.includes('恢复原月薪'), '试算后必须显示可一键恢复提示');
  assert(after.baseRoutes[loserIdx].monthlyIncome === before.catchUpApply, '试算只应更新目标航线起始月薪');
  assert(JSON.stringify(after.baseRoutes[1 - loserIdx]) === JSON.stringify(before.baseRoutes[1 - loserIdx]), '试算不得改动领先航线');
  const tolerance = Math.max(2_000, Math.abs(before.diff) * .02);
  assert(Math.abs(after.diff) < Math.abs(before.diff) && Math.abs(after.diff) <= tolerance, `代入试算未收敛终值差额：${before.diff} → ${after.diff}`);
  const updatedIncome = loserIdx === 0 ? after.monthlyIncomeA : after.monthlyIncomeB;
  await click('[data-undo-apply]');
  await waitFor('试算完整恢复', async () => {
    const restored = await state();
    return restored.applyUndo.hidden && JSON.stringify(restored.baseRoutes) === JSON.stringify(before.baseRoutes);
  });
  await click('[data-apply-income]');
  await waitFor('再次试算', async () => !(await state()).applyUndo.hidden);
  await navigate(1);
  await click('.act-1 [data-preset]:nth-of-type(2)');
  await waitFor('切换剧本清理试算撤销', async () => (await state()).applyUndo.hidden);
  return { loser: loserIdx === 0 ? 'A' : 'B', beforeIncome, requiredIncome: before.catchUpApply, updatedIncome, savingsGapBefore: before.diff, savingsGapAfter: after.diff, restoredFullRoute: true, presetClearsUndo: true };
}

async function verifyPeekEdit() {
  const scene = scenes.find((item) => item.id === 'setup');
  await load(scene);
  await setup(scene);
  await waitForScene(scene);
  const opened = [];
  for (const side of [1, 0]) {
    await click(`.act-1 [data-open-drawer-side="${side}"]`);
    await waitFor('摘要快捷编辑打开抽屉', async () => {
      const value = await state();
      return value.drawerOpen && value.drawerEventSide === side && value.drawerTab === '2';
    });
    opened.push((await state()).drawerEventSide);
    await click('.drawer [data-close]');
    await waitFor('摘要快捷编辑关闭抽屉', async () => !(await state()).drawerOpen);
  }
  return { openedSides: opened, tab: '人生事件编排' };
}

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

function assertMatch(source, pattern) {
  assert(pattern.test(source), `源码不变量缺失：${pattern}`);
}

async function setup(scene) {
  if (scene.id === 'setup' || scene.id === 'short-laptop-setup') await navigate(1);
  if (scene.id === 'year-one') {
    await navigate(2);
    await chooseUpskill();
  }
  if (scene.id === 'monsoon' || scene.id === 'monsoon-compact' || scene.id === 'mobile-monsoon') {
    await navigate(3);
    await click('[data-flag="hit30k"]');
    await waitFor('医疗冲击生效', async () => (await state()).shockCount === 1);
  }
  if (scene.id === 'panorama') {
    await navigate(2);
    await chooseUpskill();
    await navigate(4);
  }
  if (scene.id === 'verdict-default-wind') {
    await navigate(3);
    await click('[data-flag="hit30k"]');
    await waitFor('默认剧本医疗冲击生效', async () => (await state()).shockCount === 1);
    await navigate(5);
  }
  if (scene.id === 'destination-even' || scene.id === 'verdict-short') {
    await makeEqualRoute();
    await navigate(5);
  }
  if (scene.id === 'finale-paper' || scene.id === 'closing-night' || scene.id === 'mobile-finale' || scene.id === 'mobile-finale-narrow' || scene.id === 'mobile-setup') {
    await navigate(scene.chapter);
  }
  if (scene.id === 'finale-paper') {
    await waitFor('终章自动入夜', async () => {
      const value = await state();
      return value.theme === 'night' && value.themeMode === 'auto';
    });
    await click('button[data-theme]');
    await waitFor('手动切回纸本终章', async () => {
      const value = await state();
      return value.theme === 'paper' && value.themeMode === 'paper';
    });
  }
  if (scene.id === 'closing-night') {
    await waitFor('终章自动夜航', async () => {
      const value = await state();
      return value.theme === 'night' && value.themeMode === 'auto';
    });
  }
  if (scene.id === 'drawer-night') {
    await navigate(6);
    await waitFor('抽屉场景自动夜航', async () => {
      const value = await state();
      return value.theme === 'night' && value.themeMode === 'auto';
    });
    await click('[data-drawer]');
    await click('[data-tab="3"]');
    await waitFor('抽屉展开', async () => (await state()).drawerOpen);
  }
}

async function assertScene(scene) {
  const value = await state();
  const expectedChapter = scene.chapter;
  if (value.chapter !== expectedChapter) throw new Error(`${scene.id} 章节错误：${value.chapter}`);
  if (value.theme !== scene.theme) throw new Error(`${scene.id} 主题错误：${value.theme}`);
  if (!value.settled || !value.actsSettled || value.drawerOpen !== Boolean(scene.drawer)) throw new Error(`${scene.id} 未进入稳定态：${JSON.stringify(value)}`);
  assert(value.actCount === 7 && value.curtainCount === 0, `${scene.id} 七幕结构错误`);
  const expectedCompass = value.themeMode === 'paper' ? 0 : value.themeMode === 'night' ? 180 : value.chapter * 30;
  assert(Math.abs(value.compassDeg - expectedCompass) <= 1, `${scene.id} 罗盘角度错误：${value.compassDeg}°，应为 ${expectedCompass}°`);
  assert(value.wayfindingCount === 0, `${scene.id} 仍残留微型路牌`);
  assert(value.ledgerOpen && value.reefVisible, `${scene.id} 核心账本或风险区块未默认展开`);
  assert(Object.values(value.removedElements).every((count) => count === 0), `${scene.id} 仍残留本批删除的重复信息结构`);
  assert(
    value.interactHints.length === 3
      && ['点卡片加压测试', '点击曲线锁定月份', '悬停查月明细'].every((hint) => value.interactHints.some((text) => text.includes(hint))),
    `${scene.id} 缺少显性风浪或图表交互提示：${JSON.stringify(value.interactHints)}`
  );
  if (value.viewportWidth > 900 && value.viewportHeight >= 680) {
    assert(value.campfireGlowCount === 0, '必须已移除突兀的篝火与港湾椭圆光晕');
    assert(value.scaleStops.length === 7, `${scene.id} 航程刻度不是七站`);
    assert(JSON.stringify(value.scaleStops.map((stop) => stop.text)) === JSON.stringify(['00序幕', '01设定', '02第一年', '03季风', '04曲线', '05结论', '06终章']), `${scene.id} 七站刻度文本错误`);
    assert(value.scaleStops.every((stop) => stop.bottom <= value.viewportHeight + 1), `${scene.id} 七站刻度被视口底边裁切`);
    assert(value.scaleStops.every((stop) => stop.display !== 'none' && stop.visibility === 'visible' && stop.opacity > 0 && stop.left >= 0 && stop.right <= value.viewportWidth + 1), `${scene.id} 七站刻度不可见或横向越界`);
    assert(Object.values(value.backgroundLayers).every(Boolean), `${scene.id} 背景动效分层结构缺失`);
    assert(value.sceneAmbience.smoke === 4
      && value.sceneAmbience.windmills >= 3
      && value.sceneAmbience.campfire === 1
      && value.sceneAmbience.embers >= 8
      && value.sceneAmbience.fireflies >= 10
      && value.sceneAmbience.aurora >= 1
      && value.sceneAmbience.seaHint,
    `${scene.id} 全景环境动效缺失：${JSON.stringify(value.sceneAmbience)}`);
    if (value.viewportHeight <= 780) {
      assert(value.seaHint && value.seaHint.display === 'none', `${scene.id} 矮屏必须隐藏海面提示`);
    } else {
      assert(value.seaHint && value.seaHint.text.includes('海面可互动') && value.seaHint.display !== 'none' && (value.seaHint.mooring ? value.seaHint.opacity === 0 : value.seaHint.opacity > 0), `${scene.id} 海面互动提示显隐错误`);
      if (value.seaHint.display !== 'none') {
        const scaleTop = Math.min(...value.scaleStops.filter((stop) => stop.display !== 'none').map((stop) => stop.top));
        assert(value.seaHint.rect.bottom <= scaleTop - 4, `${scene.id} 矮屏海面提示与航程刻度间距不足：${JSON.stringify({ hint: value.seaHint.rect, scaleTop })}`);
      }
    }
  }
  assert(Object.entries(value.glassSurfaces).every(([selector, surface]) => !surface
    || (surface.backdrop !== 'none' && surface.borderStyle !== 'none' && Number.parseFloat(surface.borderWidth) > 0 && surface.shadow.includes('inset'))), `${scene.id} 液态玻璃材质不完整：${JSON.stringify(value.glassSurfaces)}`);
  assert(!/判决/.test(value.visibleText), `${scene.id} 可见界面仍使用判决措辞`);
  assert(value.sceneStrokes.every((stroke) => Number.parseFloat(stroke.split('|')[1]) <= 1.25), `${scene.id} 场景描边超过 1.25px：${value.sceneStrokes.join(', ')}`);
  assert(value.sceneStrokes.every((stroke) => !/rgb\(0, 0, 0\)/.test(stroke)), `${scene.id} 场景描边含纯黑`);
  if (value.destination && !value.mobile) {
    assert(value.lighthouseBeam.outerCount === 1 && value.lighthouseBeam.coreCount === 1
      && value.lighthouseBeam.filters.includes('url(#od-beam-soft)')
      && value.lighthouseBeam.filters.includes('url(#od-beam-core-soft)')
      && value.lighthouseBeam.stroke.every((stroke) => stroke === 'none'), `${scene.id} 灯塔体积光束结构缺失`);
  }
  if (scene.id === 'prologue' || scene.id === 'finale-paper' || scene.id === 'closing-night') {
    assert(value.shockLevel === 0, `${scene.id} 压力天气泄漏到序幕或终章：${value.shockLevel}`);
  }
  if (scene.id === 'monsoon' || scene.id === 'monsoon-compact') {
    assert(value.shockLevel === 1, `${scene.id} 医疗压力未同步到海天天气：${value.shockLevel}`);
  }
  assert(value.flagCards.length === 4 && value.flagCards.every((card) => card.pennant && ['点击施加', '已生效 ✓'].includes(card.state)), `${scene.id} 风浪卡必须为四枚带燕尾旗与状态的风险卡`);
  assert(Math.abs(value.flagCards[0].offsetTop - value.flagCards[1].offsetTop) <= 1 && Math.abs(value.flagCards[2].offsetTop - value.flagCards[3].offsetTop) <= 1, `${scene.id} 风浪卡不是 2×2 矩阵：${JSON.stringify(value.flagCards)}`);
  assert(value.flagCards[0].offsetLeft < value.flagCards[1].offsetLeft && value.flagCards[2].offsetLeft < value.flagCards[3].offsetLeft && value.flagCards[2].offsetTop >= value.flagCards[0].offsetTop + value.flagCards[0].bottom - value.flagCards[0].top - 1, `${scene.id} 风浪卡矩阵碰撞或列错位：${JSON.stringify(value.flagCards)}`);
  if (value.chapter === 3) assert(value.riskDeck && value.riskDeck.left >= 0 && value.riskDeck.right <= value.viewportWidth + 1, `${scene.id} 风浪卡区域横向越界`);
  if (value.chapter >= 2 && value.chapter <= 5) {
    const activeJump = value.goActButtons.find((group) => group.chapter === value.chapter);
    assert(activeJump && activeJump.rootOpacity > .99 && activeJump.rootVisibility === 'visible' && activeJump.buttons.length >= (value.chapter === 5 ? 1 : 2), `${scene.id} 当前幕缺少可见跳转栏：${JSON.stringify(activeJump)}`);
    assert(activeJump.buttons.every((button) => button.display !== 'none' && button.visibility === 'visible' && button.pointerEvents !== 'none' && button.top >= 0 && button.bottom <= value.viewportHeight + 1), `${scene.id} 跳转按钮未完整显示：${JSON.stringify(activeJump)}`);
  }
  assert(value.scrollWidth <= value.viewportWidth, `${scene.id} 出现横向页面溢出：${JSON.stringify({ scrollWidth: value.scrollWidth, viewportWidth: value.viewportWidth, layerRights: value.layerRights })}`);
  assert(!overlap(value.navBrand, value.navSteps) && !overlap(value.navBrand, value.navActions) && !overlap(value.navSteps, value.navActions), `${scene.id} 顶栏三段胶囊互相碰撞`);
  assert(value.navBrand.left >= 0 && value.navActions.right <= value.viewportWidth + 1, `${scene.id} 顶栏超出视口`);
  if (value.viewportWidth > 900 && value.viewportWidth <= 1240) {
    assert(value.navStepNames.length === 7 && value.navStepNames.every((name) => name.display !== 'none' && name.width > 0), `${scene.id} 中窄屏导航必须保留章节名称`);
  }
  assert(!/(?:免登录|免\s*API|纯前端|无后端|刷新即清空|数据不出浏览器|本地计算)/i.test(value.visibleText), `${scene.id} 界面仍暴露技术口号`);
  if (value.activeTitle && value.navSteps) assert(value.activeTitle.top >= value.navSteps.bottom - 1, `${scene.id} 标题碰撞顶栏：${JSON.stringify({ title: value.activeTitle, nav: value.navSteps })}`);
  if (value.viewportWidth <= 900) {
    assert(value.chapterMask.includes('linear-gradient'), `${scene.id} 移动端章节栏缺少边缘渐隐`);
    assert(value.drawerWidth === value.viewportWidth, `${scene.id} 移动端抽屉必须为 100vw`);
    assert(value.minButtonHeight >= 42, `${scene.id} 移动端按钮触控高度不足 42px`);
  }
  if (scene.id === 'prologue') {
    assert(value.heroCharCount === 14, `序幕标题必须逐字分为 14 个字符：${value.heroCharCount}`);
    assert(value.heroTitleLabel === '算清未来三年，哪条路更值得选', '序幕标题缺少完整无障碍文本');
  }
  if (scene.id === 'setup' && !value.mobile) {
    assert(value.previewText.startsWith('首年月均净增 A '), `第 1 幕首年净增文案错误：${value.previewText}`);
    const expectedNets = [0, 1].map((side) => Math.round(((side === 0 ? value.firstYearA : value.firstYearB) - (side === 0 ? 60000 : 60000)) / 12));
    assert(JSON.stringify(value.previewNets) === JSON.stringify(expectedNets), `第 1 幕净增必须来自真实首年账本：${JSON.stringify({ value: value.previewNets, expectedNets })}`);
    assert(value.eventPeeks.length === 2 && value.eventPeeks.every((text) => text.includes('年终') && text.includes('理财') && text.includes('查看/修改')), '第 1 幕卡片缺少单行事件摘要或快捷编辑');
  }
  if (scene.id === 'year-one' || scene.id === 'panorama') {
    if (value.rhythm !== 'upskill') throw new Error(`${scene.id} 缺少技能深造状态`);
    assert(value.month6ExtraA === 18000, `${scene.id} 技能深造投入错误：${value.month6ExtraA}`);
    assert(value.month13IncomeA === value.upskillIncome && value.upskillIncome > 0, `${scene.id} 次年加薪未按真实第 13 月基数生效：${JSON.stringify({ income: value.month13IncomeA, event: value.upskillIncome })}`);
    assert(value.rhythmEvents[0].length === 2 && value.rhythmEvents[1].length === 2, `${scene.id} 双侧节奏事件数量错误`);
    assert(value.finalSavingsA > value.firstYearA && value.totalBonusA > 0, `${scene.id} 三年账本或年终奖未正确汇总`);
    if (scene.id === 'year-one') assert(value.annualBonusA > 0 && value.annualBonusB > 0 && value.ledgerText.includes('年终奖'), '第 2 幕账本未透出双侧真实年终奖');
    assert(value.openingScene.right <= 1 && value.openingCottage.right <= 1 && value.openingLighthouse.right <= 1, `${scene.id} 启航海岸仍黏在左侧`);
    if (scene.id === 'year-one') assert(value.islandScene.left < value.viewportWidth && value.islandScene.right > 0, '第 2 幕近海岛屿未进入视野');
  }
  if (scene.id === 'mobile-monsoon') {
    assert(value.shockCount === 1, '移动端医疗冲击未生效');
    assert(value.flagCards.some((card) => card.pressed === 'true' && card.state === '已生效 ✓'), '移动端信号旗激活态未同步');
  }
  if (scene.id === 'monsoon' || scene.id === 'monsoon-compact') {
    if (value.shockCount !== 1) throw new Error('第 3 幕医疗冲击未生效');
    assert(/^(海况平稳 · 零缺口|现金预警 · 缺口 \d+ 个月)$/.test(value.seaCondition), `第 3 幕海况胶囊缺少增量信息：${value.seaCondition}`);
    assert(!value.seaCondition.includes('A − B') && !value.seaCondition.includes('B − A'), '第 3 幕胶囊不得重复主标题差额');
    assert(value.weatherScene.left < value.viewportWidth && value.weatherScene.right > 0, '第 3 幕外海气象航标未进入视野');
    assert(value.flagCards.some((card) => card.pressed === 'true' && card.state === '已生效 ✓'), '桌面信号旗激活态未同步');
    assert(value.activeRiskDeck && value.activeRiskDeck.bottom <= value.seaTop + 1, '风浪卡矩阵压入海面');
  }
  if (scene.id === 'prologue' || scene.id === 'finale-paper' || scene.id === 'closing-night') assert(!value.stageStorm, `${scene.id} 风暴不得在序幕或终章生效`);
  if (scene.id === 'destination-even' || scene.id === 'verdict-short') {
    if (value.diff !== 0 || value.routeB !== '同节奏 · 对照航线' || !value.headline.includes('存款打平')) {
      throw new Error(`平局场景错误：${JSON.stringify(value)}`);
    }
  }
  if (scene.id === 'panorama') {
    assert(value.act4Nav && value.act4Nav.bottom <= value.seaTop + 1, `第 4 幕跳转栏掉入海面：${JSON.stringify({ nav: value.act4Nav, seaTop: value.seaTop })}`);
    assert(value.reefBox.top >= 0 && value.reefBox.bottom <= value.seaTop - 4, `第 4 幕风险底线压入海面：${JSON.stringify({ reef: value.reefBox, seaTop: value.seaTop })}`);
    assert(value.headlandScene.left < value.viewportWidth && value.headlandScene.right > 0, '第 4 幕海峡岬角未进入视野');
    assert(value.finalSavingsA > 630_000 && value.finalSavingsB > 280_000, `技能深造未保住后期溢价：A=${value.finalSavingsA} B=${value.finalSavingsB}`);
    assert(value.act4Balloons.length === 3
      && value.act4Balloons.map((balloon) => balloon.month).join(',') === '12,24,36'
      && value.act4Balloons.every((balloon) => balloon.reached && balloon.display !== 'none' && balloon.visibility === 'visible'),
    `第 4 幕三枚年度气球未按终态点亮：${JSON.stringify(value.act4Balloons)}`);
    assert(value.act4Balloons.every((balloon) => balloon.rect
      && balloon.rect.left >= 0 && balloon.rect.right <= value.viewportWidth + 1
      && balloon.rect.top >= 0 && balloon.rect.bottom <= value.viewportHeight + 1
      && !overlap(balloon.rect, value.navBrand)
      && !overlap(balloon.rect, value.navSteps)
      && !overlap(balloon.rect, value.navActions)
      && !overlap(balloon.rect, value.activeTitleText)
      && !overlap(balloon.rect, value.act4Theater)),
    `第 4 幕气球越界或遮挡标题、顶栏、播放条：${JSON.stringify({ balloons: value.act4Balloons, title: value.activeTitleText, theater: value.act4Theater })}`);
    for (let i = 1; i < value.act4Balloons.length; i++) {
      assert(!overlap(value.act4Balloons[i - 1].rect, value.act4Balloons[i].rect), '第 4 幕年度气球彼此重叠');
    }
  }
  if (scene.id === 'short-laptop-setup') {
    assert(value.stagePosition === 'static', '1280×620 宽屏矮窗必须切换静态纵向流');
    assert(value.scrollWidth <= value.viewportWidth, '1280×620 宽屏矮窗出现横向溢出');
    assert(value.seaHint.display === 'none', '1280×620 宽屏矮窗必须隐藏海面提示');
    assert(value.setupCards.length === 2, '1280×620 双栏路线卡片缺失');
    assert(value.setupCards.every((card) => card.width > 0 && card.left >= 0 && card.right <= value.viewportWidth + 1), '1280×620 双栏卡片被横向裁切');
    assert(Math.abs(value.setupCards[0].top - value.setupCards[1].top) <= 1 && value.setupCards[0].right <= value.setupCards[1].left + 1, '1280×620 必须保留桌面双栏卡片');
  }
  if (scene.id === 'destination-even' || scene.id === 'verdict-short') {
    assert(value.act5Actions.top >= 0 && value.act5Actions.bottom <= value.viewportHeight, '第 5 幕操作区超出视口');
    assert(!overlap(value.act5Actions, value.cottage), '第 5 幕操作区与目的地小屋重叠');
    assert(value.activeGrid.bottom <= value.seaTop + 1, `第 5 幕卡片压入海面：${JSON.stringify({ grid: value.activeGrid, seaTop: value.seaTop })}`);
  }
  if (scene.id === 'verdict-short') {
    assert(value.seaHint.display === 'none', '1280×720 必须隐藏海面提示，避免小船压字');
    assert(Math.abs(value.seaTop - value.viewportHeight * .83) <= 1, '矮屏海面高度应约为 17vh');
    assert(value.probeButtons.length === 3 && value.probeButtons.every((bottom) => bottom >= 0 && bottom <= value.act5Actions.top + 1), '矮屏三枚试探按钮必须完整显示且不与底部行动区重叠');
    const lastProbeBottom = value.probeButtons.at(-1);
    assert(lastProbeBottom <= value.act5Actions.top + 1, '矮屏最后一枚试探按钮不得遮挡底部行动区');
    assert(value.actionButtons.length === 4 && value.actionButtons.every((button) => button.top >= 0 && button.bottom <= value.viewportHeight && button.left >= 0 && button.right <= value.viewportWidth), '矮屏四枚底部行动按钮必须完整显示');
    assert(value.catchupScroll && value.catchupScroll.scrollHeight <= value.catchupScroll.clientHeight + 1, '矮屏临界点卡片仍需要滚动');
  }
  if (scene.id === 'verdict-short' || scene.id === 'verdict-default-wind') {
    assert(value.verdictScroll && value.verdictScroll.page.scrollHeight <= value.verdictScroll.page.clientHeight + 2, `第 5 幕左卡仍有内部滚动：${JSON.stringify(value.verdictScroll)}`);
    assert(value.verdictScroll && value.verdictScroll.right.scrollHeight <= value.verdictScroll.right.clientHeight + 2, `第 5 幕右卡仍有内部滚动：${JSON.stringify(value.verdictScroll)}`);
    assert(value.stamp && value.logPage && value.stamp.bottom <= value.logPage.bottom + 1, `红印章被裁切：${JSON.stringify({ stamp: value.stamp, page: value.logPage })}`);
    assert(value.activeGrid.bottom <= value.seaTop + 1, `第 5 幕双卡压入海面：${JSON.stringify({ grid: value.activeGrid, seaTop: value.seaTop })}`);
    assert(value.boatA && value.boatB && !overlap(value.activeGrid, value.boatA) && !overlap(value.activeGrid, value.boatB), `第 5 幕卡片不得与帆船重叠遮挡：${JSON.stringify({ grid: value.activeGrid, boatA: value.boatA, boatB: value.boatB })}`);
    const visibleScaleTop = Math.min(...value.scaleStops.filter((stop) => stop.display !== 'none').map((stop) => stop.top));
    assert(value.boatB.bottom <= visibleScaleTop, `第 5 幕后船必须高于航程刻度：${JSON.stringify({ boatB: value.boatB, visibleScaleTop })}`);
  }
  if (scene.id === 'verdict-default-wind') {
    assert(value.shockCount === 1, '默认剧本风向场景缺少医疗冲击');
    assert(value.oppTitle === '各自优势' && value.oppListCounts.length === 2 && value.oppListCounts.every((count) => count > 0 && count <= 3), '非平局判决未精简为每侧至多三条真实优势');
    assert(value.catchUpApply !== null && Number.isFinite(value.catchUpApply), '临界月薪缺少代入试算按钮');
    assert(/设为航线 [AB] 月薪试算/.test(value.catchUpApplyText) && /可一键恢复/.test(value.catchUpApplyTitle), '临界月薪按钮必须明确试算对象与可恢复性');
    assert(value.act5Buttons.some((text) => text.includes('保存三年对比明信片')) && value.act5Buttons.some((text) => text.includes('前往终章小结')), '第 5 幕保存与前往终章按钮语义不清晰');
    assert(value.cuTracks.length > 0 && value.cuTracks.every((track) => track.height >= 5), '默认剧本缺少可读的临界点轨道');
    assert(value.windNotice && value.windNotice.display !== 'none' && value.windNotice.visibility === 'visible' && value.windNotice.borderStyle !== 'none' && Number.parseFloat(value.windNotice.borderWidth) > 0 && value.windNotice.backgroundColor !== 'rgba(0, 0, 0, 0)', '纸本风向提示缺少边框或背景');
    assert(value.catchupCard && value.act5Actions.top >= value.catchupCard.bottom - 1, '第 5 幕底部行动区必须位于临界点滚动区之外');
    assert(value.cuSides.length > 0 && value.cuSides.every((side) => {
      const visibleSide = { ...side, bottom: Math.min(side.bottom, value.catchupCard.bottom) };
      return visibleSide.bottom <= visibleSide.top || !overlap(value.act5Actions, visibleSide);
    }), '第 5 幕底部行动区遮挡可见临界点明细');
  }
  if (scene.id === 'monsoon-compact') {
    assert(value.seaHint.display === 'none', '1024×768 必须隐藏海面提示，避免小船压字');
    assert(value.activeFlags && value.activeFlags.left >= 0 && value.activeFlags.right <= value.viewportWidth + 1, '1024px 信号旗区横向越界');
    assert(value.act3Nav && value.act3Nav.bottom <= value.seaTop - 4, `1024px 第 3 幕跳转栏压入海面：${JSON.stringify({ nav: value.act3Nav, seaTop: value.seaTop })}`);
    assert(value.activeRiskDeck && value.activeRiskDeck.bottom <= value.seaTop + 1, '1024px 风浪卡矩阵压入海面');
  }
  if (scene.id === 'closing-night' || scene.id === 'drawer-night') {
    assert(value.themeMode === 'auto' && value.isNight, `${scene.id} 夜航必须来自自动航程主题`);
  }
  if (scene.id === 'finale-paper') {
    assert(value.themeMode === 'paper' && !value.isNight, '纸本终章必须来自手动锁定');
  }
  if (scene.id === 'finale-paper' || scene.id === 'closing-night' || scene.id === 'mobile-finale' || scene.id === 'mobile-finale-narrow') {
    assert(value.closingOpacity === 1 && value.closingVisibility === 'visible', `${scene.id} 终章未完整显现`);
    assert(value.closingEntered && value.closingCascade.length === 8
      && value.closingCascade.every((item, index) => item.index === index && item.opacity === 1 && item.filter === 'none'), `${scene.id} 终章级联未进入清晰终态：${JSON.stringify(value.closingCascade)}`);
    assert(value.closingContrast >= 4.5 && value.summaryContrast >= 4.5, `${scene.id} 终章文字对比度不足`);
    assert(value.closingSummary.includes('省会体制内·考公上岸'), `${scene.id} 终章缺少真实航线摘要`);
    assert(value.closingFooter === 'One Decision · 另一条航线 · 献给每一个正在做决定的人', `${scene.id} 终章署名错误`);
    assert(value.finaleNowrap.length === 3
      && value.finaleNowrap[0].text === '人生没有标准答案，'
      && value.finaleNowrap[1].text === '但算清代价后，'
      && value.finaleNowrap[2].text === '每一步都是你的选择。',
    `${scene.id} 终章语义分句分组错误`);
    assert(value.finaleNowrap.every((part) => part.whiteSpace === 'nowrap' && part.scrollWidth <= part.width + 1), `${scene.id} 终章短语被拆散或裁切`);
    assert(value.closingContent.left >= 0 && value.closingContent.right <= value.viewportWidth + 1, `${scene.id} 终章内容横向越界`);
    if (!value.mobile) {
      assert(value.openingScene.right <= 1 && value.openingCottage.right <= 1, `${scene.id} 左下角仍出现启航松树小屋`);
      assert(value.destination.right >= value.viewportWidth * 1.24 - 1, `${scene.id} 目的地图层缺少 24vw 右侧溢出`);
    }
    if (scene.id === 'finale-paper') assert(Math.abs(value.paperBeamOpacity - 0.24) < 0.01, `纸本终章光束不够柔和：${value.paperBeamOpacity}`);
    if (scene.id === 'closing-night') assert(value.paperBeamOpacity >= 0.4, `夜航暖金光束被意外柔化：${value.paperBeamOpacity}`);
    if (scene.id === 'mobile-finale' || scene.id === 'mobile-finale-narrow') {
      assert(value.themeMode === 'auto' && value.isNight, '移动端终章必须保持自动夜航模式');
      assert(value.rootSkyInline.top === '' && value.rootSkyInline.bottom === '', '移动端终章正文底色必须由夜航主题接管');
      assert(value.closingTextWrap === 'balance', '移动端终章标题未启用平衡断行');
      assert(value.closingFontSize >= 24 && value.closingFontSize <= 30, `移动端终章字号越界：${value.closingFontSize}`);
    }
  }
  if (scene.id === 'drawer-night') {
    assert(value.drawerContrast >= 4.5 && value.drawerSelectContrast >= 4.5 && value.drawerOptionContrast >= 4.5, '夜航抽屉表单对比度不足');
    assert(value.monthlyRowCount === 72 && value.monthlyTableText.includes('¥'), '夜航抽屉缺少 36 个月双航线真实明细');
    assert(value.monthlyTableText.includes('+奖') && value.monthlyTableText.includes('息+'), '夜航抽屉缺少年终奖或利息整元标注');
    assert(!/\.00(?:\D|$)/.test(value.monthlyTableText), '夜航抽屉月明细仍包含 .00');
  }
  const external = networkRequests.filter((url) => {
    if (url.startsWith('data:') || url.startsWith('blob:')) return false;
    try {
      const parsed = new URL(url);
      return parsed.origin !== baseOrigin;
    } catch {
      return true;
    }
  });
  if (runtimeErrors.length) throw new Error(`${scene.id} 运行时异常：${runtimeErrors.join('\n')}`);
  if (consoleErrors.length) throw new Error(`${scene.id} 控制台异常：${consoleErrors.join('\n')}`);
  if (external.length) throw new Error(`${scene.id} 外部请求：${external.join('\n')}`);
  return value;
}

async function capture(scene) {
  await finishFiniteAnimations();
  await waitForStableFrames(`${scene.id} 截图前稳定`, 10);
  await evaluate(`window.OneDecisionVoyage.voyage.destroy()`);
  await evaluate(`(() => {
    const nav = document.querySelector('.topnav');
    nav.style.display = 'none';
    void nav.offsetWidth;
    nav.style.display = '';
  })()`);
  await waitForStableFrames(`${scene.id} 截图材质稳定`, 8);
  const value = await assertScene(scene);
  const result = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false });
  const png = Buffer.from(result.data, 'base64');
  const sha256 = createHash('sha256').update(png).digest('hex');
  const temporary = join(actualDir, `.${scene.file}.${runId}.tmp`);
  await writeFile(temporary, png);
  await rename(temporary, join(actualDir, scene.file));
  return { ...scene, sha256, base64: result.data, bytes: png.byteLength, state: value };
}

async function compareImages(actualBase64, baselineBase64) {
  return evaluate(`(async () => {
    const load = (source) => new Promise((resolvePromise, rejectPromise) => {
      const image = new Image();
      image.onload = () => resolvePromise(image);
      image.onerror = () => rejectPromise(new Error('PNG 解码失败'));
      image.src = source;
    });
    const [actual, baseline] = await Promise.all([
      load('data:image/png;base64,${actualBase64}'),
      load('data:image/png;base64,${baselineBase64}'),
    ]);
    const width = Math.max(actual.width, baseline.width);
    const height = Math.max(actual.height, baseline.height);
    const actualCanvas = document.createElement('canvas');
    const baselineCanvas = document.createElement('canvas');
    actualCanvas.width = baselineCanvas.width = width;
    actualCanvas.height = baselineCanvas.height = height;
    const actualContext = actualCanvas.getContext('2d', { willReadFrequently: true });
    const baselineContext = baselineCanvas.getContext('2d', { willReadFrequently: true });
    actualContext.drawImage(actual, 0, 0);
    baselineContext.drawImage(baseline, 0, 0);
    const a = actualContext.getImageData(0, 0, width, height).data;
    const b = baselineContext.getImageData(0, 0, width, height).data;
    let changed = 0;
    let beyondTolerance = 0;
    let maximum = 0;
    let total = 0;
    for (let i = 0; i < a.length; i += 4) {
      const delta = Math.max(Math.abs(a[i] - b[i]), Math.abs(a[i + 1] - b[i + 1]), Math.abs(a[i + 2] - b[i + 2]));
      if (delta) changed++;
      if (delta > 3) beyondTolerance++;
      if (delta > maximum) maximum = delta;
      total += delta;
    }
    return {
      actualWidth: actual.width,
      actualHeight: actual.height,
      baselineWidth: baseline.width,
      baselineHeight: baseline.height,
      changed,
      beyondTolerance,
      maximum,
      mean: total / (width * height * 3),
    };
  })()`);
}

await mkdir(actualDir, { recursive: true });
await send('Page.enable');
await send('Runtime.enable');
await send('Network.enable');
await send('Network.setCacheDisabled', { cacheDisabled: true });
await send('Emulation.setPageScaleFactor', { pageScaleFactor: 1 });
await send('Emulation.setScrollbarsHidden', { hidden: true });
await send('Emulation.setDeviceMetricsOverride', { ...VIEWPORT, screenWidth: VIEWPORT.width, screenHeight: VIEWPORT.height });
await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
await send('Page.bringToFront');

const captured = [];
const behaviorChecks = [];
let passed = false;
try {
  for (const scene of scenes) {
    process.stdout.write(`验收 ${scene.id} … `);
    const viewport = scene.viewport ?? VIEWPORT;
    await send('Emulation.setPageScaleFactor', { pageScaleFactor: 1 });
    await send('Emulation.setDeviceMetricsOverride', { ...viewport, screenWidth: viewport.width, screenHeight: viewport.height });
    await evaluate(`new Promise((resolvePromise) => requestAnimationFrame(() => requestAnimationFrame(resolvePromise)))`);
    await load(scene);
    await setup(scene);
    await waitForScene(scene);
    captured.push(await capture(scene));
    process.stdout.write(`${captured.at(-1).bytes} bytes\n`);
  }
  await send('Emulation.setDeviceMetricsOverride', { ...VIEWPORT, screenWidth: VIEWPORT.width, screenHeight: VIEWPORT.height });
  process.stdout.write('验收滚动、抽屉与响应式行为 … ');
  await load(scenes[0]);
  behaviorChecks.push(await verifyBehavior());
  process.stdout.write('通过\n');
  process.stdout.write('验收第 4 幕自动播放 … ');
  behaviorChecks.push(await verifyAct4AutoPlay());
  process.stdout.write('通过\n');
  process.stdout.write('验收海面提示与压力脉冲 … ');
  behaviorChecks.push(await verifySeaAndShock());
  process.stdout.write('通过\n');
  process.stdout.write('验收终章零跳变级联 … ');
  behaviorChecks.push(await verifyFinaleCascade());
  process.stdout.write('通过\n');
  process.stdout.write('验收随航程自动昼夜与手动锁定 … ');
  behaviorChecks.push(await verifyAutoDayToNight());
  process.stdout.write('通过\n');
  process.stdout.write('验收临界月薪试算与完整撤销 … ');
  behaviorChecks.push(await verifyCatchUpApply());
  process.stdout.write('通过\n');
  process.stdout.write('验收第 1 幕摘要快捷编辑 … ');
  behaviorChecks.push(await verifyPeekEdit());
  process.stdout.write('通过\n');

  const manifest = {
    version: 2,
    capturedAt: new Date().toISOString(),
    url: BASE_URL,
    viewport: VIEWPORT,
    conditions: {
      freshDocumentPerScene: true,
      cacheDisabled: true,
      scrollbarsHidden: true,
      reducedMotion: true,
      drive: 'scene setup uses visible DOM controls only; behavior checks additionally exercise real wheel, pointer, keyboard and viewport input',
      stable: 'voyage.isSettled && acts.isSettled && stable frames && finite animations finished',
      comparison: 'same dimensions; maximum RGB channel delta <= 3/255 with at most 0.001% pixels beyond tolerance; SHA-256 is a capture fingerprint',
      renderer: LAUNCH_CHROME ? 'dedicated headless Chrome/Edge; --disable-gpu --deterministic-mode' : 'connected CDP browser',
    },
    behaviorChecks,
    scenes: captured.map((scene) => ({
      viewport: scene.viewport ?? VIEWPORT,
      id: scene.id,
      file: scene.file,
      chapter: scene.chapter,
      theme: scene.theme,
      primary: scene.primary,
      setup: scene.setup,
      sha256: scene.sha256,
      bytes: scene.bytes,
    })),
  };

  if (UPDATE) {
    await writeFile(MANIFEST, `${JSON.stringify(manifest, null, 2)}\n`);
    console.log(`已更新验收基线：${MANIFEST}`);
  } else {
    const expected = JSON.parse(await readFile(MANIFEST, 'utf8'));
    const expectedById = new Map(expected.scenes.map((scene) => [scene.id, scene]));
    const mismatches = [];
    for (const actual of captured) {
      const baseline = expectedById.get(actual.id);
      if (!baseline) {
        mismatches.push(`${actual.id}:missing-baseline`);
        continue;
      }
      const baselinePng = await readFile(join(SHOTS, baseline.file));
      const comparison = await compareImages(actual.base64, baselinePng.toString('base64'));
      const sameDimensions = comparison.actualWidth === comparison.baselineWidth
        && comparison.actualHeight === comparison.baselineHeight;
      const pixelBudget = Math.ceil(comparison.actualWidth * comparison.actualHeight * 0.00001);
      if (!sameDimensions || comparison.maximum > 3 || comparison.beyondTolerance > pixelBudget) {
        mismatches.push(`${actual.id}:max-delta-${comparison.maximum}-pixels-${comparison.beyondTolerance}/${pixelBudget}`);
      }
    }
    if (mismatches.length) {
      throw new Error(`截图不一致：${mismatches.join(', ')}。实际文件：${actualDir}`);
    }
    passed = true;
    console.log(`验收通过：${captured.length} 个场景视觉一致（允许 3/255 抗锯齿差，且最多 0.001% 像素超差）。`);
  }
} finally {
  if (!UPDATE && passed) await rm(actualDir, { recursive: true, force: true });
  ws.close();
  if (browserProcess && browserProcess.exitCode === null) {
    const exited = new Promise((resolvePromise) => browserProcess.once('exit', resolvePromise));
    browserProcess.kill();
    await Promise.race([exited, delay(3000)]);
  }
  if (browserProfile) await rm(browserProfile, { recursive: true, force: true });
}
