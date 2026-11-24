/**
 * 钢笔版画 × 手绘海图 插画生成器。
 * 全部描边 ≤1.25px、禁纯黑；像素坐标生成，resize 重绘。
 * 45° 版画斜线 pattern 用于暗部；远山为 3 层无描边水彩曲线；灯塔为细线建筑手稿风（可点击脉冲）。
 */
import type { RouteResult } from '../types';
import { formatCNY } from './engine-api';

export const SEA_RATIO = 0.855;
export const CHART_PAD = { l: 62, r: 26, t: 26, b: 36 };

/** 各场景水线距 SVG 底边的偏移（acts 锚定用） */
export const ART_WATER = { coast: 46, islands: 26, mast: 30, dest: 40 } as const;

/** 第 3 幕横桁上 4 面信号旗的悬挂位置（宽度比例） */
export const FLAG_HANGS = [0.12, 0.335, 0.55, 0.765] as const;

function rng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function esc(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

/** 全局共享 defs：45° 版画斜线 / 风险斜线 / 光束辉光 / 天空渐变 / 小幅抖动 */
export function sharedDefs(): string {
  return `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>
    <pattern id="od-hatch45" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
      <line x1="0" y1="0" x2="0" y2="6" stroke="var(--od-ink)" stroke-width="0.7" opacity="0.08"/>
    </pattern>
    <pattern id="od-hatch-risk" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
      <line x1="0" y1="0" x2="0" y2="7" stroke="var(--od-risk)" stroke-width="0.8" opacity="0.14"/>
    </pattern>
    <radialGradient id="od-beam-glow">
      <stop offset="0%" style="stop-color:var(--od-beam)" stop-opacity=".55"/>
      <stop offset="100%" style="stop-color:var(--od-beam)" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="od-sky" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" style="stop-color:var(--od-sky-top)"/>
      <stop offset="100%" style="stop-color:var(--od-sky-bottom)"/>
    </linearGradient>
    <linearGradient id="od-sea-grad" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" style="stop-color:var(--od-sea)"/>
      <stop offset="100%" style="stop-color:var(--od-sea-deep)"/>
    </linearGradient>
    <filter id="od-wobble" x="-8%" y="-8%" width="116%" height="116%">
      <feTurbulence type="fractalNoise" baseFrequency=".035" numOctaves="1" seed="7" result="n"/>
      <feDisplacementMap in="SourceGraphic" in2="n" scale="1.2"/>
    </filter>
  </defs></svg>`;
}

/** 远景：天色渐变 + 星野（夜航）+ 3 层无描边水彩远山 + 细线云 */
export function bgLayer(w: number, h: number): string {
  const horizon = h * SEA_RATIO;
  const r = rng(41);
  let stars = '';
  for (let i = 0; i < 110; i++) {
    const sx = r() * w;
    const sy = r() * horizon * 0.62;
    const sr = 0.5 + r() * 1.1;
    stars += `<circle cx="${sx.toFixed(1)}" cy="${sy.toFixed(1)}" r="${sr.toFixed(2)}" fill="var(--od-ink)" opacity="${(0.25 + r() * 0.6).toFixed(2)}"/>`;
  }
  const ridge = (baseY: number, amp: number, seed: number, fill: string): string => {
    const rr = rng(seed);
    const seg = 9;
    let d = `M 0 ${baseY}`;
    for (let i = 1; i <= seg; i++) {
      const x = (w / seg) * i;
      const px = (w / seg) * (i - 0.5);
      const py = baseY - amp * (0.35 + rr() * 0.65);
      const y = baseY - amp * 0.15 * rr();
      d += ` Q ${px.toFixed(1)} ${py.toFixed(1)} ${x.toFixed(1)} ${y.toFixed(1)}`;
    }
    d += ` L ${w} ${horizon + 4} L 0 ${horizon + 4} Z`;
    return `<path d="${d}" fill="${fill}" stroke="none"/>`;
  };
  let clouds = '';
  for (let i = 0; i < Math.max(4, Math.floor(w / 420)); i++) {
    const cx = r() * w;
    const cy = h * (0.08 + r() * 0.3);
    const s = 46 + r() * 70;
    clouds += `<path d="M ${cx - s} ${cy} q ${s * 0.3} ${-s * 0.34} ${s * 0.7} ${-s * 0.08} q ${s * 0.4} ${-s * 0.26} ${s * 0.8} 0 q ${s * 0.4} ${-s * 0.08} ${s * 0.5} ${s * 0.12}" fill="none" stroke="var(--od-tick)" stroke-width="0.9" opacity="0.4" stroke-linecap="round"/>`;
  }
  return `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" aria-hidden="true">
    <rect width="${w}" height="${h}" fill="url(#od-sky)"/>
    <g style="opacity:var(--od-star-op)">${stars}</g>
    ${ridge(horizon - h * 0.085, h * 0.085, 5, 'var(--od-mtn1)')}
    ${ridge(horizon - h * 0.048, h * 0.062, 9, 'var(--od-mtn2)')}
    ${ridge(horizon - h * 0.016, h * 0.042, 13, 'var(--od-mtn3)')}
    ${clouds}
  </svg>`;
}

/** 连续海面：地平线 + 海图经纬刻度 + 细浪（微波漂移组，风暴加速） */
export function seaLayer(w: number, h: number): string {
  const horizon = h * SEA_RATIO;
  const seaH = h - horizon;
  const r = rng(77);
  let grid = '';
  for (let x = 90; x < w; x += 180) {
    grid += `<line x1="${x}" y1="${horizon + 6}" x2="${x}" y2="${h - 4}" stroke="var(--od-ink)" stroke-width="0.6" opacity="0.05"/>`;
  }
  for (const f of [0.38, 0.72]) {
    const y = horizon + seaH * f;
    grid += `<path d="M 0 ${y} Q ${w * 0.25} ${y - 1.5} ${w * 0.5} ${y} T ${w} ${y}" fill="none" stroke="var(--od-ink)" stroke-width="0.6" opacity="0.06"/>`;
  }
  let waves = '';
  for (let i = 0; i < Math.floor(w / 70); i++) {
    const wx = r() * w;
    const wy = horizon + 8 + r() * (seaH - 16);
    const ww = 22 + r() * 40;
    waves += `<path d="M ${wx} ${wy} q ${ww * 0.25} -2.4 ${ww * 0.5} 0 q ${ww * 0.25} 2.4 ${ww * 0.5} 0" fill="none" stroke="var(--od-tick)" stroke-width="0.9" opacity="${(0.16 + r() * 0.26).toFixed(2)}" stroke-linecap="round"/>`;
  }
  return `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" aria-hidden="true">
    <rect x="0" y="${horizon}" width="${w}" height="${seaH}" fill="url(#od-sea-grad)"/>
    ${grid}<g class="od-waves">${waves}</g>
    <path d="M 0 ${horizon} Q ${w * 0.25} ${horizon - 1.6} ${w * 0.5} ${horizon} T ${w} ${horizon}" fill="none" stroke="var(--od-ink)" stroke-width="1.2" opacity="0.55" stroke-linecap="round"/>
  </svg>`;
}

/** 前景稀疏浪墨 */
export function fgLayer(w: number, h: number): string {
  const horizon = h * SEA_RATIO;
  const r = rng(123);
  let ink = '';
  for (let i = 0; i < Math.floor(w / 260); i++) {
    const wx = r() * w;
    const wy = horizon + 14 + r() * (h - horizon - 26);
    const ww = 60 + r() * 90;
    ink += `<path d="M ${wx} ${wy} q ${ww * 0.2} -6 ${ww * 0.45} -1.5 q ${ww * 0.3} 4.5 ${ww * 0.55} -1" fill="none" stroke="var(--od-ink)" stroke-width="1.1" opacity="${(0.07 + r() * 0.12).toFixed(2)}" stroke-linecap="round"/>`;
  }
  return `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" aria-hidden="true">${ink}</svg>`;
}

/** 主角小船：细墨线 + 版画排线船体 */
export function boatSVG(color: 'magenta' | 'ink', size: number): string {
  const sailColor = color === 'magenta' ? 'var(--od-now)' : 'var(--od-b)';
  const sailFill = color === 'magenta' ? 'var(--od-now-soft)' : 'var(--od-b-soft)';
  return `<svg width="${size}" height="${size * 0.9}" viewBox="0 0 72 64" aria-hidden="true">
    <path d="M36 6 L36 44" stroke="var(--od-ink)" stroke-width="1.2" stroke-linecap="round"/>
    <path d="M36 8 Q54 22 50 42 L36 42 Z" fill="${sailFill}" stroke="${sailColor}" stroke-width="1.2" stroke-linejoin="round"/>
    <path d="M36 12 Q23 25 27 42 L36 42 Z" fill="var(--od-paper)" stroke="var(--od-ink)" stroke-width="1" stroke-linejoin="round" opacity="0.92"/>
    <path d="M36 6 L44 9 L36 12 Z" fill="${sailColor}" stroke="none"/>
    <path d="M16 46 Q36 57 56 46 L51 54 Q36 61 21 54 Z" fill="var(--od-wash-strong)" stroke="var(--od-ink)" stroke-width="1.2" stroke-linejoin="round"/>
    <path d="M20 48 Q36 55 52 48" fill="none" stroke="var(--od-ink)" stroke-width="0.7" opacity="0.5"/>
    <path d="M10 60 q8 -3.4 16 0 q8 3.4 16 0 q8 -3.4 16 0" fill="none" stroke="var(--od-tick)" stroke-width="1" stroke-linecap="round"/>
  </svg>`;
}

/** 刻度条迷你品红帆船 */
export function miniBoatSVG(): string {
  return `<svg width="20" height="18" viewBox="0 0 20 18" aria-hidden="true">
    <path d="M10 1 L10 12" stroke="var(--od-ink)" stroke-width="0.9"/>
    <path d="M10 2 Q15 6 14 11 L10 11 Z" fill="var(--od-now-soft)" stroke="var(--od-now)" stroke-width="1"/>
    <path d="M4 13 Q10 16.5 16 13 L14.5 16 Q10 17.6 5.5 16 Z" fill="var(--od-wash-strong)" stroke="var(--od-ink)" stroke-width="0.9"/>
  </svg>`;
}

/** 细线建筑手稿风灯塔（可点击光束脉冲；夜航暖金光束） */
function lighthouse(x: number, baseY: number, towerH: number): string {
  const topY = baseY - towerH;
  const lampY = topY + 12;
  const halfAt = (y: number) => 12 + ((y - topY - 20) / (towerH - 20)) * 10;
  let stripes = '';
  for (const t of [0.36, 0.6, 0.82]) {
    const y = topY + 20 + (towerH - 20) * t;
    const hw = halfAt(y);
    stripes += `<path d="M ${x - hw} ${y} L ${x + hw} ${y} L ${x + hw + 1.4} ${y + 7} L ${x - hw - 1.4} ${y + 7} Z" fill="var(--od-wash-strong)" stroke="none" opacity="0.6"/>`;
  }
  const shade = `<path d="M ${x + 3} ${topY + 20} L ${x + halfAt(baseY)} ${baseY} L ${x + halfAt(baseY) - 6} ${baseY} L ${x + 1} ${topY + 20} Z" fill="url(#od-hatch45)" stroke="none"/>`;
  return `<g class="od-lighthouse" role="button" tabindex="0" aria-label="灯塔：点击触发光束扫射">
    <path d="M ${x - 165} ${lampY - 26} L ${x} ${lampY - 5} L ${x} ${lampY + 5} L ${x - 165} ${lampY + 30} Z" class="od-beam" fill="var(--od-beam)" stroke="none"/>
    <circle cx="${x}" cy="${lampY}" r="17" fill="url(#od-beam-glow)" class="od-lamp-glow"/>
    <path d="M ${x - 22} ${baseY} L ${x - 12} ${topY + 20} L ${x + 12} ${topY + 20} L ${x + 22} ${baseY} Z" fill="var(--od-paper)" stroke="var(--od-ink)" stroke-width="1.2" stroke-linejoin="round"/>
    ${stripes}${shade}
    <path d="M ${x - 16} ${topY + 20} L ${x + 16} ${topY + 20} M ${x - 15} ${topY + 15} L ${x + 15} ${topY + 15}" stroke="var(--od-ink)" stroke-width="1" opacity="0.8"/>
    <path d="M ${x - 14} ${topY + 20} L ${x - 14} ${topY + 15} M ${x - 7} ${topY + 20} L ${x - 7} ${topY + 15} M ${x} ${topY + 20} L ${x} ${topY + 15} M ${x + 7} ${topY + 20} L ${x + 7} ${topY + 15} M ${x + 14} ${topY + 20} L ${x + 14} ${topY + 15}" stroke="var(--od-ink)" stroke-width="0.7" opacity="0.7"/>
    <path d="M ${x - 10} ${topY + 15} L ${x - 10} ${topY + 4} L ${x + 10} ${topY + 4} L ${x + 10} ${topY + 15} Z" fill="var(--od-wash-strong)" stroke="var(--od-ink)" stroke-width="1.1"/>
    <path d="M ${x - 3.5} ${topY + 4} L ${x - 3.5} ${topY + 15} M ${x + 3.5} ${topY + 4} L ${x + 3.5} ${topY + 15}" stroke="var(--od-ink)" stroke-width="0.7" opacity="0.6"/>
    <circle cx="${x}" cy="${lampY}" r="4.4" fill="var(--od-beam)" stroke="var(--od-ink)" stroke-width="1"/>
    <path d="M ${x - 11} ${topY + 4} Q ${x} ${topY - 9} ${x + 11} ${topY + 4}" fill="var(--od-paper)" stroke="var(--od-ink)" stroke-width="1.1"/>
    <path d="M ${x} ${topY - 7} L ${x} ${topY - 12}" stroke="var(--od-ink)" stroke-width="1"/><circle cx="${x}" cy="${topY - 13}" r="1.5" fill="var(--od-ink)"/>
    <path d="M ${x - 26} ${baseY} L ${x + 26} ${baseY}" stroke="var(--od-ink)" stroke-width="1.2"/>
  </g>`;
}

/** 第 1 幕左侧岩岸 + 灯塔（灯塔位于视口左缘 5–10%，高度受上方内容留白约束） */
export function coastSVG(w: number, h: number, towerH?: number): string {
  const waterY = h - ART_WATER.coast;
  const lhX = w * 0.26;
  const th = towerH ?? h * 0.52;
  const baseY = waterY - 10;
  const rocks = `M 0 ${waterY} L 0 ${waterY - 26} Q ${w * 0.08} ${waterY - 40} ${w * 0.16} ${waterY - 30} Q ${w * 0.24} ${waterY - 46} ${lhX - 30} ${baseY - 4} Q ${lhX} ${baseY - 12} ${lhX + 34} ${baseY - 2} Q ${w * 0.52} ${waterY - 18} ${w * 0.6} ${waterY - 6} Q ${w * 0.72} ${waterY - 12} ${w * 0.82} ${waterY} Z`;
  const breakwater = `<path d="M ${w * 0.6} ${waterY - 2} Q ${w * 0.78} ${waterY - 9} ${w * 0.98} ${waterY - 4}" fill="none" stroke="var(--od-ink)" stroke-width="1.1" opacity="0.5" stroke-linecap="round"/>`;
  const r = rng(19);
  let gulls = '';
  for (let i = 0; i < 3; i++) {
    const gx = w * (0.55 + r() * 0.4);
    const gy = h * (0.1 + r() * 0.2);
    gulls += `<path d="M ${gx - 7} ${gy} q 3.5 -4.4 7 0 q 3.5 -4.4 7 0" fill="none" stroke="var(--od-secondary)" stroke-width="1" stroke-linecap="round" opacity="0.65"/>`;
  }
  return `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" aria-hidden="true">
    <path d="${rocks}" fill="var(--od-sand)" fill-opacity="0.55" stroke="var(--od-ink)" stroke-width="1.1" stroke-linejoin="round"/>
    <path d="${rocks}" fill="url(#od-hatch45)" stroke="none"/>
    ${breakwater}${lighthouse(lhX, baseY, th)}${gulls}
    <line x1="0" y1="${waterY}" x2="${w}" y2="${waterY}" stroke="var(--od-ink)" stroke-width="0.8" opacity="0.3"/>
  </svg>`;
}

/** 第 2 幕近海小岛 */
export function islandsSVG(w: number, h: number): string {
  const waterY = h - ART_WATER.islands;
  const r = rng(55);
  let islands = '';
  for (let i = 0; i < 3; i++) {
    const bx = w * (0.12 + i * 0.3 + r() * 0.06);
    const iw = 70 + r() * 60;
    const ih = 16 + r() * 14;
    const by = waterY - 2;
    const d = `M ${bx} ${by} Q ${bx + iw * 0.2} ${by - ih} ${bx + iw * 0.5} ${by - ih * 0.9} Q ${bx + iw * 0.8} ${by - ih * 0.7} ${bx + iw} ${by} Z`;
    const tree = `<path d="M ${bx + iw * 0.5} ${by - ih * 0.9} L ${bx + iw * 0.5} ${by - ih * 1.3} M ${bx + iw * 0.5} ${by - ih * 1.2} q 5 -3.4 9 -1 M ${bx + iw * 0.5} ${by - ih * 1.12} q -5 -3.4 -8 -1" stroke="var(--od-ink)" stroke-width="0.9" fill="none" stroke-linecap="round"/>`;
    islands += `<path d="${d}" fill="var(--od-sand)" fill-opacity="0.5" stroke="var(--od-ink)" stroke-width="1" stroke-linejoin="round"/><path d="${d}" fill="url(#od-hatch45)" stroke="none"/>${tree}`;
  }
  return `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" aria-hidden="true">${islands}
    <line x1="0" y1="${waterY}" x2="${w}" y2="${waterY}" stroke="var(--od-ink)" stroke-width="0.8" opacity="0.3"/></svg>`;
}

/** 第 3 幕信号桅：左立细桅 + 横桁拉索 + 4 个旗挂点 */
export function mastSVG(w: number, h: number): string {
  const waterY = h - ART_WATER.mast;
  const x = w * 0.07;
  const topY = h * 0.06;
  const yardY = h * 0.1;
  let hangers = '';
  for (const f of FLAG_HANGS) {
    const hx = w * f;
    const hy = yardY + (hx - x) * (-6 / (w * 0.9));
    hangers += `<line x1="${hx}" y1="${hy}" x2="${hx}" y2="${hy + 12}" stroke="var(--od-ink)" stroke-width="0.8" opacity="0.7"/>`;
  }
  return `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" aria-hidden="true">
    <path d="M ${x - 4} ${waterY} L ${x - 2} ${topY} L ${x + 2} ${topY} L ${x + 4} ${waterY} Z" fill="var(--od-wash-strong)" stroke="var(--od-ink)" stroke-width="1.1" stroke-linejoin="round"/>
    <path d="M ${x - 1} ${waterY - 8} L ${x - 0.6} ${topY + 10}" stroke="var(--od-ink)" stroke-width="0.6" opacity="0.4"/>
    <path d="M ${x - 2} ${yardY + 4} L ${w * 0.97} ${yardY - 6} L ${w * 0.97} ${yardY - 3} L ${x - 2} ${yardY + 7} Z" fill="var(--od-wash-strong)" stroke="var(--od-ink)" stroke-width="1" stroke-linejoin="round"/>
    <path d="M ${x} ${topY} L ${x - w * 0.05} ${waterY - 6}" stroke="var(--od-ink)" stroke-width="0.7" opacity="0.55" fill="none"/>
    ${hangers}
    <circle cx="${x}" cy="${topY - 3}" r="2.2" fill="var(--od-paper)" stroke="var(--od-ink)" stroke-width="1"/>
    <path d="M ${x - 16} ${waterY} Q ${x} ${waterY - 6} ${x + 16} ${waterY}" fill="var(--od-sand)" fill-opacity="0.6" stroke="var(--od-ink)" stroke-width="1"/>
    <line x1="0" y1="${waterY}" x2="${w}" y2="${waterY}" stroke="var(--od-ink)" stroke-width="0.8" opacity="0.3"/>
  </svg>`;
}

/** 微弧布面信号旗：不透明融纸底 + 有机墨线 + 主标 14px 粗 / 副标 12px */
export function flagClothSVG(label: string, sub: string): string {
  return `<svg width="120" height="70" viewBox="0 0 120 70" aria-hidden="true">
    <line x1="3" y1="2" x2="3" y2="68" stroke="var(--od-ink)" stroke-width="1.1"/>
    <g filter="url(#od-wobble)">
      <path class="od-flag-face" d="M4 4 Q60 0 116 5 Q110 27 116 51 Q60 57 4 52 Z" fill="var(--od-paper)" stroke-width="1.1" stroke-linejoin="round"/>
    </g>
    <text class="od-flag-label" x="14" y="27" font-size="14" font-weight="700" fill="var(--od-ink)" style="font-family:var(--od-sans)">${esc(label)}</text>
    <text class="od-flag-sub" x="14" y="49" font-size="12" fill="var(--od-label)" style="font-family:var(--od-mono)">${esc(sub)}</text>
  </svg>`;
}

/** 规整整数刻度：1/2/5×10^n 步进，始终包含 ¥0 */
export function niceScale(lo: number, hi: number, maxTicks = 5): { lo: number; hi: number; step: number; ticks: number[] } {
  lo = Math.min(lo, 0);
  hi = Math.max(hi, 0);
  const span = Math.max(1, hi - lo);
  const raw = span / maxTicks;
  const mag = Math.pow(10, Math.floor(Math.log10(raw)));
  const norm = raw / mag;
  const step = (norm < 1.5 ? 1 : norm < 3 ? 2 : norm < 7 ? 5 : 10) * mag;
  const sLo = Math.floor(lo / step) * step;
  const sHi = Math.ceil(hi / step) * step;
  const ticks: number[] = [];
  for (let v = sLo; v <= sHi + step * 0.001; v += step) ticks.push(Math.round(v));
  return { lo: sLo, hi: sHi, step, ticks };
}

export function moneyTick(v: number): string {
  const sign = v < 0 ? '−' : '';
  const a = Math.abs(v);
  if (a >= 10_000) {
    const w = a / 10_000;
    return `${sign}¥${Number.isInteger(w) ? w : w.toFixed(1)}万`;
  }
  return `${sign}¥${Math.round(a).toLocaleString('zh-CN')}`;
}

export interface ChartSeries {
  points: number[];
  color: string;
  events: number[];
}

export interface VoyageChartOpts {
  w: number;
  h: number;
  months: number;
  series: [ChartSeries, ChartSeries];
  xLabels: number[];
  progress?: number;
  highlight?: number | null;
  aria: string;
}

/** 手绘资产曲线：规整刻度 / 经纬网格 / ¥0 警戒线 / 零下 45° 暖赭红危险区 / 事件圆点 / 播放进度裁剪 */
export function voyageChartSVG(o: VoyageChartOpts): string {
  const { l, r, t, b: pb } = CHART_PAD;
  const iw = o.w - l - r;
  const ih = o.h - t - pb;
  const all = [...o.series[0].points, ...o.series[1].points];
  const sc = niceScale(Math.min(...all), Math.max(...all));
  const x = (m: number) => l + ((m - 1) / (o.months - 1)) * iw;
  const y = (v: number) => t + (1 - (v - sc.lo) / (sc.hi - sc.lo)) * ih;
  const zeroY = y(0);
  const prog = o.progress ?? o.months;

  let grid = '';
  for (const v of sc.ticks) {
    const gy = y(v);
    grid += `<line x1="${l}" y1="${gy}" x2="${o.w - r}" y2="${gy}" stroke="var(--od-ink)" stroke-width="0.6" opacity="${v === 0 ? 0 : 0.08}"/>`;
    grid += `<text x="${l - 8}" y="${gy + 4}" text-anchor="end" font-size="13" fill="var(--od-label)" style="font-family:var(--od-mono)">${moneyTick(v)}</text>`;
  }
  for (const m of o.xLabels) {
    grid += `<line x1="${x(m)}" y1="${t}" x2="${x(m)}" y2="${o.h - pb}" stroke="var(--od-ink)" stroke-width="0.6" opacity="0.06"/>`;
    grid += `<text x="${x(m)}" y="${o.h - pb + 20}" text-anchor="middle" font-size="13" fill="var(--od-label)" style="font-family:var(--od-mono)">${m}月</text>`;
  }

  const deficit = sc.lo < 0
    ? `<rect x="${l}" y="${zeroY}" width="${iw}" height="${Math.max(0, o.h - pb - zeroY)}" fill="var(--od-risk-soft)" opacity="0.5"/><rect x="${l}" y="${zeroY}" width="${iw}" height="${Math.max(0, o.h - pb - zeroY)}" fill="url(#od-hatch-risk)"/><line x1="${l}" y1="${zeroY}" x2="${o.w - r}" y2="${zeroY}" stroke="var(--od-risk)" stroke-width="1" stroke-dasharray="5 4" opacity="0.75"/>`
    : `<line x1="${l}" y1="${zeroY}" x2="${o.w - r}" y2="${zeroY}" stroke="var(--od-risk)" stroke-width="1" stroke-dasharray="5 4" opacity="0.5"/>`;

  const line = (s: ChartSeries): string => {
    const n = Math.min(s.points.length, Math.floor(prog));
    let d = '';
    for (let i = 0; i < n; i++) d += `${i === 0 ? 'M' : 'L'} ${x(i + 1).toFixed(1)} ${y(s.points[i]!).toFixed(1)} `;
    if (prog > n && n < s.points.length) {
      const f = prog - n;
      const v = (s.points[n - 1] ?? s.points[0]!) + ((s.points[n] ?? s.points[n - 1]!) - (s.points[n - 1] ?? s.points[0]!)) * f;
      d += `L ${x(prog).toFixed(1)} ${y(v).toFixed(1)}`;
    }
    let dots = '';
    for (const m of s.events) {
      if (m <= prog) dots += `<circle cx="${x(m).toFixed(1)}" cy="${y(s.points[m - 1]!).toFixed(1)}" r="3.2" fill="var(--od-paper)" stroke="${s.color}" stroke-width="1.1"/>`;
    }
    return `<path d="${d}" fill="none" stroke="${s.color}" stroke-width="1.25" stroke-linejoin="round" stroke-linecap="round"/>${dots}`;
  };

  let rings = '';
  if (o.highlight != null && o.highlight <= prog) {
    for (const s of o.series) {
      rings += `<circle class="node-ring" cx="${x(o.highlight).toFixed(1)}" cy="${y(s.points[o.highlight - 1]!).toFixed(1)}" r="7" fill="none" stroke="${s.color}" stroke-width="1.2"/>`;
      rings += `<circle cx="${x(o.highlight).toFixed(1)}" cy="${y(s.points[o.highlight - 1]!).toFixed(1)}" r="4" fill="var(--od-paper)" stroke="${s.color}" stroke-width="1.25"/>`;
    }
  }

  return `<svg width="${o.w}" height="${o.h}" viewBox="0 0 ${o.w} ${o.h}" role="img" aria-label="${esc(o.aria)}">
    ${grid}${deficit}
    ${line(o.series[1])}
    ${line(o.series[0])}
    ${rings}
    <g style="font-family:var(--od-sans)" font-size="13">
      <line x1="${o.w - r - 128}" y1="${t - 10}" x2="${o.w - r - 106}" y2="${t - 10}" stroke="var(--od-now)" stroke-width="1.25"/>
      <text x="${o.w - r - 100}" y="${t - 6}" fill="var(--od-label)">航线 A</text>
      <line x1="${o.w - r - 52}" y1="${t - 10}" x2="${o.w - r - 30}" y2="${t - 10}" stroke="var(--od-b)" stroke-width="1.25"/>
      <text x="${o.w - r - 24}" y="${t - 6}" fill="var(--od-label)">航线 B</text>
    </g>
  </svg>`;
}

/** 第 5 幕彼岸灯塔（右下角，精致手稿风；高度受上方卡片留白约束） */
export function destSVG(w: number, h: number, towerH?: number): string {
  const waterY = h - ART_WATER.dest;
  const x = w * 0.68;
  const baseY = waterY - 8;
  const rocks = `M ${x - 70} ${waterY} Q ${x - 40} ${baseY - 12} ${x} ${baseY - 5} Q ${x + 44} ${baseY - 14} ${x + 78} ${waterY} Z`;
  return `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" aria-hidden="true">
    <path d="${rocks}" fill="var(--od-sand)" fill-opacity="0.55" stroke="var(--od-ink)" stroke-width="1.1" stroke-linejoin="round"/>
    <path d="${rocks}" fill="url(#od-hatch45)" stroke="none"/>
    ${lighthouse(x, baseY, towerH ?? h * 0.56)}
    <line x1="0" y1="${waterY}" x2="${w}" y2="${waterY}" stroke="var(--od-ink)" stroke-width="0.8" opacity="0.3"/>
  </svg>`;
}

/** 导航昼夜罗盘小图标 */
export function compassSVG(): string {
  return `<svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
    <circle cx="12" cy="12" r="9.5" fill="none" stroke="var(--od-ink)" stroke-width="1.1"/>
    <path d="M12 4.5 L14 12 L12 19.5 L10 12 Z" fill="var(--od-now)" stroke="none" opacity="0.85"/>
    <circle cx="12" cy="12" r="1.6" fill="var(--od-paper)" stroke="var(--od-ink)" stroke-width="0.9"/>
  </svg>`;
}

export { formatCNY };