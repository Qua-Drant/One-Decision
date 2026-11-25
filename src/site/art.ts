/**
 * 钢笔版画 × 手绘海图 插画生成器。
 * 全部描边 ≤1.25px、禁纯黑；像素坐标生成，resize 重绘。
 * 45° 版画斜线 pattern 用于暗部；远山为 3 层无描边水彩曲线；灯塔为细线建筑手稿风（可点击脉冲）。
 */
import type { RouteResult } from '../types';
import { formatCNY } from './engine-api';

export const SEA_RATIO = 0.80;
export const PROLOGUE_SEA_RATIO = 0.80;
export const CHART_PAD = { l: 62, r: 26, t: 26, b: 36 };

/** 各场景水线距 SVG 底边的偏移（acts 锚定用） */
export const ART_WATER = { coast: 46, islands: 26, dest: 40 } as const;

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
      <stop offset="0%" stop-color="#FFF5D6" stop-opacity=".85"/>
      <stop offset="32%" style="stop-color:var(--od-beam)" stop-opacity=".38"/>
      <stop offset="72%" style="stop-color:var(--od-beam)" stop-opacity=".09"/>
      <stop offset="100%" style="stop-color:var(--od-beam)" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="od-beam-grad" x1="1" y1="0.5" x2="0" y2="0.5">
      <stop offset="0%" style="stop-color:var(--od-beam)" stop-opacity=".72"/>
      <stop offset="22%" style="stop-color:var(--od-beam)" stop-opacity=".38"/>
      <stop offset="58%" style="stop-color:var(--od-beam)" stop-opacity=".11"/>
      <stop offset="100%" style="stop-color:var(--od-beam)" stop-opacity="0"/>
    </linearGradient>
    <linearGradient id="od-beam-core" x1="1" y1="0.5" x2="0" y2="0.5">
      <stop offset="0%" stop-color="#FFF6D8" stop-opacity=".82"/>
      <stop offset="30%" style="stop-color:var(--od-beam)" stop-opacity=".28"/>
      <stop offset="78%" style="stop-color:var(--od-beam)" stop-opacity=".04"/>
      <stop offset="100%" style="stop-color:var(--od-beam)" stop-opacity="0"/>
    </linearGradient>
    <filter id="od-beam-soft" x="-25%" y="-50%" width="150%" height="200%">
      <feGaussianBlur stdDeviation="6.5"/>
    </filter>
    <filter id="od-beam-core-soft" x="-20%" y="-40%" width="140%" height="180%">
      <feGaussianBlur stdDeviation="2.4"/>
    </filter>
    <linearGradient id="od-sky" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" style="stop-color:var(--od-sky-top)"/>
      <stop offset="100%" style="stop-color:var(--od-sky-bottom)"/>
    </linearGradient>
    <linearGradient id="od-sea-grad" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" style="stop-color:var(--od-sea)"/>
      <stop offset="100%" style="stop-color:var(--od-sea-deep)"/>
    </linearGradient>
    <linearGradient id="od-flame-outer" x1="0" y1="1" x2="0" y2="0">
      <stop offset="0%" stop-color="#D95B38"/>
      <stop offset="55%" stop-color="#F09A3A"/>
      <stop offset="100%" stop-color="#F8D26A"/>
    </linearGradient>
    <filter id="od-wobble" x="-8%" y="-8%" width="116%" height="116%">
      <feTurbulence type="fractalNoise" baseFrequency=".035" numOctaves="1" seed="7" result="n"/>
      <feDisplacementMap in="SourceGraphic" in2="n" scale="1.2"/>
    </filter>
  </defs></svg>`;
}

/** 天空：七幕天色、天体、云、海鸥与低对比海图刻度。 */
export function bgLayer(w: number, h: number): string {
  const horizon = h * SEA_RATIO;
  const r = rng(41);
  let stars = ['', '', ''];
  for (let i = 0; i < 110; i++) {
    const sx = r() * w;
    const sy = r() * horizon * 0.62;
    const sr = 0.5 + r() * 1.1;
    stars[i % 3] += `<circle cx="${sx.toFixed(1)}" cy="${sy.toFixed(1)}" r="${sr.toFixed(2)}" fill="var(--od-ink)" opacity="${(0.25 + r() * 0.6).toFixed(2)}"/>`;
  }
  let clouds = '';
  for (let i = 0; i < 8; i++) {
    const cx = w * (0.055 + i * 0.135);
    const cy = h * (0.11 + r() * 0.26);
    const s = 38 + r() * 54;
    clouds += `<g class="sky-cloud sky-cloud-${i % 3}" opacity="${(0.3 + r() * 0.22).toFixed(2)}">
      <path d="M ${cx - s} ${cy} q ${s * 0.25} ${-s * 0.28} ${s * 0.58} ${-s * 0.08} q ${s * 0.34} ${-s * 0.3} ${s * 0.74} ${-s * 0.02} q ${s * 0.4} ${-s * 0.12} ${s * 0.64} ${s * 0.08} q ${s * 0.32} ${s * 0.16} ${s * 0.74} ${s * 0.12} Z" fill="var(--od-cloud)"/>
      <path d="M ${cx - s * 0.82} ${cy + 3} q ${s * 0.48} ${s * 0.12} ${s * 0.92} 0 q ${s * 0.42} ${s * 0.1} ${s * 0.84} ${-1}" fill="none" stroke="var(--od-tick)" stroke-width="0.8" opacity=".45" stroke-linecap="round"/>
    </g>`;
  }
  const gull = (x: number, y: number, s: number, delay: number): string => `<g class="sky-gull" style="animation-delay:${delay}s" transform="translate(${x} ${y}) scale(${s})">
    <path d="M-12 2 Q-6-7 0 1 Q6-7 12 2" fill="none" stroke="var(--od-secondary)" stroke-width="1" stroke-linecap="round"/>
    <path d="M-5 8 Q0 3 5 8" fill="none" stroke="var(--od-secondary)" stroke-width="0.8" stroke-linecap="round" opacity=".55"/>
  </g>`;
  const compassX = w * 0.54;
  const compassY = h * 0.34;
  return `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" aria-hidden="true">
    <defs><linearGradient id="od-mist-grad" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" style="stop-color:var(--od-paper)" stop-opacity="0"/><stop offset="55%" style="stop-color:var(--od-paper)" stop-opacity=".32"/><stop offset="100%" style="stop-color:var(--od-paper)" stop-opacity="0"/></linearGradient></defs>
    <rect width="${w}" height="${h}" fill="url(#od-sky)"/>
    <g style="opacity:var(--od-star-op)">${stars.map((group, i) => `<g class="sky-stars-tier sky-stars-tier-${i}">${group}</g>`).join('')}</g>
    <line class="sky-meteor" x1="${w * 0.28}" y1="${h * 0.08}" x2="${w * 0.28 + 90}" y2="${h * 0.08 + 38}" stroke="var(--od-beam)" stroke-width="1" stroke-linecap="round"/>
    <g class="sky-chart" fill="none" stroke="var(--od-tick)" stroke-width="0.7" opacity=".13">
      <path d="M0 ${h * 0.47} Q ${w * 0.25} ${h * 0.36} ${w * 0.5} ${h * 0.47} T ${w} ${h * 0.47}"/>
      <path d="M0 ${h * 0.55} Q ${w * 0.25} ${h * 0.44} ${w * 0.5} ${h * 0.55} T ${w} ${h * 0.55}"/>
      <g class="sky-compass-rose" style="transform-origin:${compassX}px ${compassY}px">
        <circle cx="${compassX}" cy="${compassY}" r="${h * 0.13}"/>
        <circle cx="${compassX}" cy="${compassY}" r="${h * 0.105}" stroke-dasharray="2 7"/>
        <path d="M${compassX} ${compassY - h * 0.17} V${compassY + h * 0.17} M${compassX - h * 0.17} ${compassY} H${compassX + h * 0.17}"/>
        <path d="M${compassX} ${compassY - h * 0.15} l${h * 0.018} ${h * 0.075} l${-h * 0.018} ${h * 0.075} Z" fill="var(--od-now)" fill-opacity=".2" stroke="none"/>
        <path d="M${compassX} ${compassY + h * 0.15} l${h * 0.018} ${-h * 0.075} l${-h * 0.018} ${-h * 0.075} Z" fill="var(--od-b)" fill-opacity=".18" stroke="none"/>
      </g>
    </g>
    ${clouds}
    ${gull(w * 0.18, h * 0.22, 0.8, -1.2)}
    ${gull(w * 0.43, h * 0.17, 0.62, -3.8)}
    ${gull(w * 0.43 + 46, h * 0.17 + 18, 0.48, -4.2)}
    ${gull(w * 0.79, h * 0.25, 0.72, -2.4)}
    <path d="M0 ${horizon - 17}Q${w * 0.12} ${horizon - 48} ${w * 0.25} ${horizon - 24}T${w * 0.52} ${horizon - 20}T${w * 0.78} ${horizon - 34}T${w} ${horizon - 18}V${horizon}H0Z" fill="var(--od-mtn1)" opacity=".62"/>
    <path d="M0 ${horizon - 8}Q${w * 0.17} ${horizon - 39} ${w * 0.34} ${horizon - 15}T${w * 0.6} ${horizon - 13}T${w * 0.82} ${horizon - 28}T${w} ${horizon - 9}V${horizon}H0Z" fill="var(--od-mtn2)" opacity=".7"/>
    <rect class="sky-mist" x="-40" y="${horizon - 74}" width="${w + 80}" height="74" fill="url(#od-mist-grad)"/>
    <g class="wind-streaks" fill="none" stroke="var(--od-tick)" stroke-width="0.8" stroke-linecap="round" opacity="0">
      <path d="M${w * 0.1} ${h * 0.38} q${w * 0.05} -8 ${w * 0.11} 0 t${w * 0.11} 0" pathLength="100" stroke-dasharray="28 72"/>
      <path d="M${w * 0.58} ${h * 0.31} q${w * 0.04} -7 ${w * 0.09} 0 t${w * 0.09} 0" pathLength="100" stroke-dasharray="28 72"/>
      <path d="M${w * 0.77} ${h * 0.43} q${w * 0.045} -6 ${w * 0.1} 0 t${w * 0.1} 0" pathLength="100" stroke-dasharray="28 72"/>
    </g>
  </svg><div class="sky-celestial" aria-hidden="true"><i></i></div>`;
}

function pine(x: number, baseY: number, scale = 1): string {
  return `<g transform="translate(${x.toFixed(1)} ${baseY.toFixed(1)}) scale(${scale})" fill="none" stroke="var(--od-ink)" stroke-width="0.9" stroke-linecap="round" stroke-linejoin="round">
    <path d="M0 2V-35M0-30Q-9-24-13-14M0-23Q9-18 13-9M0-15Q-7-10-10-3" opacity=".72"/>
    <path d="M-10-3Q0-7 10-3" opacity=".45"/>
  </g>`;
}

function cottage(x: number, baseY: number, scale = 1): string {
  return `<g class="destination-cottage" transform="translate(${x.toFixed(1)} ${baseY.toFixed(1)}) scale(${scale})" stroke="var(--od-ink)" stroke-width="0.9" stroke-linejoin="round">
    <path d="M-19 0V-21L0-34L20-21V0Z" fill="var(--od-paper)" fill-opacity=".52"/>
    <path d="M-23-20L0-37L24-20" fill="var(--od-wash-strong)"/>
    <path d="M-4 0V-13H5V0M9-27V-36H14V-22" fill="var(--od-beam)" fill-opacity=".3"/>
    <path class="destination-window" d="M-14-16H-8V-10H-14Z" fill="var(--od-beam)" fill-opacity=".42"/>
  </g>`;
}

function cottageSmoke(x: number, y: number): string {
  return `<g class="cottage-smoke" transform="translate(${x.toFixed(1)} ${y.toFixed(1)})">
    <circle class="smoke-puff smoke-puff-0" cx="0" cy="-6" r="3.1" fill="var(--od-cloud)" stroke="var(--od-tick)" stroke-width="0.65"/>
    <circle class="smoke-puff smoke-puff-1" cx="5" cy="-16" r="4.4" fill="var(--od-cloud)" stroke="var(--od-tick)" stroke-width="0.65"/>
    <circle class="smoke-puff smoke-puff-2" cx="12" cy="-28" r="5.8" fill="var(--od-cloud)" stroke="var(--od-tick)" stroke-width="0.65"/>
    <circle class="smoke-puff smoke-puff-3" cx="20" cy="-40" r="7.1" fill="var(--od-cloud)" stroke="var(--od-tick)" stroke-width="0.65"/>
  </g>`;
}

function windmill(x: number, baseY: number, scale = 1, delay = 0): string {
  return `<g class="coastal-windmill" transform="translate(${x.toFixed(1)} ${baseY.toFixed(1)}) scale(${scale})">
    <path d="M-2.2 0 L-0.85 -36 L0.85 -36 L2.2 0 Z" fill="var(--od-paper)" stroke="var(--od-ink)" stroke-width="0.9" stroke-linejoin="round"/>
    <g transform="translate(0 -36)"><g class="windmill-blades" style="animation-delay:${delay}s">
      <path d="M0 0 C1.6 -5 1.2 -11 0 -15.5 C-1 -11 -1.2 -5 0 0 Z" fill="var(--od-paper)" stroke="var(--od-ink)" stroke-width="0.85" transform="rotate(0)"/>
      <path d="M0 0 C1.6 -5 1.2 -11 0 -15.5 C-1 -11 -1.2 -5 0 0 Z" fill="var(--od-paper)" stroke="var(--od-ink)" stroke-width="0.85" transform="rotate(120)"/>
      <path d="M0 0 C1.6 -5 1.2 -11 0 -15.5 C-1 -11 -1.2 -5 0 0 Z" fill="var(--od-paper)" stroke="var(--od-ink)" stroke-width="0.85" transform="rotate(240)"/>
      <circle cx="0" cy="0" r="1.7" fill="var(--od-wash-strong)" stroke="var(--od-ink)" stroke-width="0.85"/>
    </g></g>
  </g>`;
}

function harborCampfire(x: number, y: number): string {
  const embers = [
    [-14, -38, 1.5, 2, -4.1], [-8, -61, 1.2, -5, -1.7], [-2, -82, 1.8, 3, -3.2],
    [4, -48, 1.4, -7, -0.6], [9, -72, 1.7, 5, -4.5], [16, -34, 1.2, -2, -2.4],
    [13, -54, 1.9, 8, -1.1], [1, -31, 1.3, -9, -3.7],
  ].map(([cx, cy, r, ex, ey], i) => `<circle class="campfire-ember" cx="${cx}" cy="${cy}" r="${r}" fill="${i % 2 ? '#F8D26A' : '#F09A3A'}" style="--ex:${ex}px;--ey:${ey}px;animation-duration:${(2.9 + (i % 4) * 0.35).toFixed(2)}s;animation-delay:${(i * -0.47).toFixed(2)}s"/>`).join('');
  return `<g class="harbor-campfire" transform="translate(${x.toFixed(1)} ${y.toFixed(1)})">
    <ellipse cx="-17" cy="4" rx="9" ry="4" fill="var(--od-wash-strong)" stroke="var(--od-ink)" stroke-width="0.85"/>
    <ellipse cx="17" cy="4" rx="9" ry="4" fill="var(--od-wash-strong)" stroke="var(--od-ink)" stroke-width="0.85"/>
    <ellipse cx="-8" cy="8" rx="7" ry="3.5" fill="var(--od-wash-strong)" stroke="var(--od-ink)" stroke-width="0.85"/>
    <ellipse cx="8" cy="8" rx="7" ry="3.5" fill="var(--od-wash-strong)" stroke="var(--od-ink)" stroke-width="0.85"/>
    <path d="M-15 2 L12 -5 L14 -1 L-13 6 Z" fill="var(--od-sand)" stroke="var(--od-ink)" stroke-width="1"/>
    <path d="M-13 -5 L15 2 L13 6 L-15 -1 Z" fill="var(--od-sand)" stroke="var(--od-ink)" stroke-width="1"/>
    <path class="campfire-flame-outer" d="M0 -1 C-11 -3 -13 -15 -6 -25 C-2 -31 0 -37 1.5 -42 C5 -34 12 -26 12 -16 C12 -6 7 -1 0 -1 Z" fill="url(#od-flame-outer)" stroke="var(--od-risk)" stroke-width="0.8" stroke-opacity=".55"/>
    <path class="campfire-flame-mid" d="M0 -1 C-7.5 -3 -8.5 -12 -3.5 -20 C-1 -24 0.5 -28 1 -31 C4 -25 8 -19 8 -11 C8 -4 4.5 -1 0 -1 Z" fill="#F6BE4F"/>
    <path class="campfire-flame-core" d="M0 -2 C-4 -3 -4.5 -9 -1.5 -14 C0 -17 1 -19 1 -20 C3 -16 4.5 -12 4.5 -8 C4.5 -4 2.5 -2 0 -2 Z" fill="#FFF3C4" opacity=".92"/>
    <g class="campfire-embers">${embers}</g>
  </g>`;
}

export function milestoneBalloonSVG(tone: 'a' | 'b' | 'even'): string {
  const fill = tone === 'a' ? 'var(--od-now-soft)' : tone === 'b' ? 'var(--od-b-soft)' : 'var(--od-wash-strong)';
  const ink = tone === 'a' ? 'var(--od-now)' : tone === 'b' ? 'var(--od-b)' : 'var(--od-ink)';
  return `<svg width="34" height="44" viewBox="0 0 34 44" fill="none" aria-hidden="true">
    <path d="M17 3 C8 3 4 10 4 17 C4 24 11 29 13.5 32.5 H20.5 C23 29 30 24 30 17 C30 10 26 3 17 3 Z" fill="${fill}" fill-opacity=".7" stroke="${ink}" stroke-width="1.1"/>
    <path d="M17 3C12 10 12 24 17 32.5M17 3C22 10 22 24 17 32.5" stroke="${ink}" stroke-width="0.7" opacity=".45"/>
    <path d="M4 17H30" stroke="${ink}" stroke-width="0.7" opacity=".45"/>
    <path d="M13.5 32.5L14.5 36.5M20.5 32.5L19.5 36.5" stroke="var(--od-ink)" stroke-width="0.8"/>
    <rect x="13.5" y="36.5" width="7" height="5" rx="1" fill="var(--od-sand)" stroke="var(--od-ink)" stroke-width="0.9"/>
    <path d="M14.5 38H19.5" stroke="var(--od-ink)" stroke-width="0.65" opacity=".5"/>
  </svg>`;
}

function jetty(x: number, y: number, scale = 1): string {
  return `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${scale})" fill="none" stroke="var(--od-ink)" stroke-width="0.9" stroke-linecap="round">
    <path d="M0 0L84-15L112-8L27 8Z" fill="var(--od-wash-strong)" fill-opacity=".6"/>
    <path d="M15 2L94-12M30 5L108-9M19 1V24M53-4V19M88-10V13" opacity=".7"/>
    <path d="M4 19Q22 15 39 20T75 19" opacity=".4"/>
  </g>`;
}

function beaconTower(x: number, baseY: number): string {
  return `<g transform="translate(${x.toFixed(1)} ${baseY.toFixed(1)})" fill="none" stroke="var(--od-ink)" stroke-width="0.95" stroke-linejoin="round">
    <path d="M-13 0L-7-52H7L13 0Z" fill="var(--od-paper)" fill-opacity=".58"/>
    <path d="M-10-18H10M-11-34H11" opacity=".55"/>
    <path d="M-10-52H10V-66H-10Z" fill="var(--od-beam)" fill-opacity=".24"/>
    <path d="M-13-66L0-76L13-66M0-76V-84" stroke-linecap="round"/>
    <path d="M-22 0H22" stroke-linecap="round"/>
  </g>`;
}

/** 460vw 连续远岸：每幕占 60vw，随航程从 0 平滑移至 -360vw。 */
export function terrainLayer(w: number, h: number): string {
  const unit = w / 4.6;
  const pw = unit * 0.6;
  const horizon = h * SEA_RATIO;
  const far = (i: number, sw: number): string => {
    const r = rng(300 + i);
    let d = `M0 ${horizon}`;
    for (let x = 0; x <= sw; x += sw / 8) {
      const y = horizon - (12 + r() * 30) * (0.4 + Math.sin((x / sw) * Math.PI) * 0.6);
      d += ` Q${(x - sw / 16).toFixed(1)} ${(y - 12).toFixed(1)} ${x.toFixed(1)} ${y.toFixed(1)}`;
    }
    return `<path d="${d}L${sw} ${horizon + 3}H0Z" fill="var(--od-mtn3)" opacity=".58"/>`;
  };
  const scenes = Array.from({ length: 7 }, (_, i) => {
    const x = i * pw;
    const sw = i === 6 ? w - x : pw;
    let art = '';
    if (i === 0) {
      const cliff = `M0 ${horizon}V${horizon - 54}Q${pw * 0.08} ${horizon - 66} ${pw * 0.16} ${horizon - 42}Q${pw * 0.23} ${horizon - 74} ${pw * 0.32} ${horizon - 22}L${pw * 0.36} ${horizon}Z`;
      art = `<path d="${cliff}" fill="var(--od-sand)" fill-opacity=".58" stroke="var(--od-ink)" stroke-width="1.1" stroke-linejoin="round"/>
        <path d="${cliff}" fill="url(#od-hatch45)" opacity=".7"/>
        ${lighthouse(pw * 0.06, horizon - 10, Math.min(128, h * 0.145))}
        ${pine(pw * 0.19, horizon - 37, 0.9)}${pine(pw * 0.235, horizon - 31, 0.68)}${pine(pw * 0.275, horizon - 24, 0.55)}
        ${cottage(pw * 0.305, horizon - 16, 0.65)}${cottageSmoke(pw * 0.305 + 7.5, horizon - 39.4)}`;
    } else if (i === 1) {
      art = `<path d="M0 ${horizon}Q${pw * 0.12} ${horizon - 25} ${pw * 0.31} ${horizon - 5}T${pw * 0.55} ${horizon}Z" fill="var(--od-sand)" fill-opacity=".38" stroke="var(--od-ink)" stroke-width="0.9"/>
        ${jetty(pw * 0.04, horizon - 5, 1.05)}${jetty(pw * 0.78, horizon - 1, 0.72)}
        <path d="M${pw * 0.56} ${horizon}q${pw * 0.1} -12 ${pw * 0.22} 0" fill="var(--od-mtn2)" stroke="none"/>
        ${pine(pw * 0.88, horizon - 11, 0.6)}${pine(pw * 0.92, horizon - 8, 0.45)}
        ${windmill(pw * 0.16, horizon - 18, 0.96, 0)}
        ${windmill(pw * 0.245, horizon - 13, 0.74, -2.8)}
        ${windmill(pw * 0.665, horizon - 7, 0.84, -5.1)}`;
    } else if (i === 2) {
      art = `${[0.1, 0.42, 0.76].map((p, k) => {
        const bx = pw * p;
        const iw = pw * (0.12 + k * 0.012);
        const ih = 15 + k * 5;
        const d = `M${bx} ${horizon}Q${bx + iw * 0.2} ${horizon - ih} ${bx + iw * 0.52} ${horizon - ih * 0.82}Q${bx + iw * 0.82} ${horizon - ih * 0.64} ${bx + iw} ${horizon}Z`;
        return `<path d="${d}" fill="var(--od-sand)" fill-opacity=".42" stroke="var(--od-ink)" stroke-width="0.9"/><path d="${d}" fill="url(#od-hatch45)" opacity=".45"/>${pine(bx + iw * 0.52, horizon - ih * 0.82, 0.42 + k * 0.08)}`;
      }).join('')}
        <g transform="translate(${pw * 0.61} ${horizon - 12})" fill="none" stroke="var(--od-ink)" stroke-width="0.85" stroke-linejoin="round">
          <path d="M0 0V-40M0-38L22-8H0Z" fill="var(--od-paper)" fill-opacity=".85"/><path d="M-13 0Q0 8 15 0Z" fill="var(--od-b)" fill-opacity=".16"/>
        </g>
        <path d="M${pw * 0.34} ${horizon + 3}Q${pw * 0.48} ${horizon - 5} ${pw * 0.66} ${horizon + 3}" fill="none" stroke="var(--od-tick)" stroke-width="0.8" opacity=".45"/>`;
    } else if (i === 3) {
      art = `<path d="M${pw * 0.03} ${horizon}q${pw * 0.06} -17 ${pw * 0.15} -2q${pw * 0.05} -9 ${pw * 0.11} 2Z" fill="var(--od-mtn3)" stroke="var(--od-ink)" stroke-width="0.8"/>
        <path d="M${pw * 0.63} ${horizon}q${pw * 0.07} -13 ${pw * 0.16} -1q${pw * 0.05} -8 ${pw * 0.13} 1Z" fill="var(--od-mtn3)" stroke="var(--od-ink)" stroke-width="0.8"/>
        ${beaconTower(pw * 0.91, horizon - 3)}
        <path d="M${pw * 0.24} ${horizon + 4}q${pw * 0.05} -5 ${pw * 0.11} 0t${pw * 0.11} 0" fill="none" stroke="var(--od-tick)" stroke-width="0.8" opacity=".45"/>`;
    } else if (i === 4) {
      art = `<path d="M0 ${horizon}V${horizon - 30}Q${pw * 0.08} ${horizon - 58} ${pw * 0.17} ${horizon - 16}L${pw * 0.22} ${horizon}Z" fill="var(--od-sand)" fill-opacity=".48" stroke="var(--od-ink)" stroke-width="1"/>
        <path d="M${pw} ${horizon}V${horizon - 35}Q${pw * 0.91} ${horizon - 64} ${pw * 0.81} ${horizon - 18}L${pw * 0.77} ${horizon}Z" fill="var(--od-sand)" fill-opacity=".48" stroke="var(--od-ink)" stroke-width="1"/>
        ${pine(pw * 0.1, horizon - 39, 0.7)}${pine(pw * 0.145, horizon - 24, 0.52)}
        ${pine(pw * 0.9, horizon - 43, 0.72)}${pine(pw * 0.855, horizon - 25, 0.5)}`;
    } else if (i === 5) {
      art = `<path d="M0 ${horizon}Q${pw * 0.18} ${horizon - 21} ${pw * 0.38} ${horizon - 4}T${pw * 0.72} ${horizon - 3}T${pw} ${horizon}Z" fill="var(--od-sand)" fill-opacity=".28" stroke="var(--od-ink)" stroke-width="0.8"/>
        ${pine(pw * 0.17, horizon - 17, 0.48)}${pine(pw * 0.23, horizon - 12, 0.36)}
        <path d="M${pw * 0.58} ${horizon + 3}q${pw * 0.1} -5 ${pw * 0.2} 0t${pw * 0.2} 0" fill="none" stroke="var(--od-tick)" stroke-width="0.8" opacity=".4"/>`;
    } else {
      art = '';
    }
    return `<g class="terrain-scene terrain-scene-${i}" data-terrain-scene="${i}" transform="translate(${x.toFixed(1)} 0)">${far(i, sw)}${art}<path d="M0 ${horizon}H${sw}" fill="none" stroke="var(--od-ink)" stroke-width="0.8" opacity=".24"/></g>`;
  });
  return `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" aria-hidden="true">${scenes.join('')}</svg>`;
}

/** 终局目的地：124vw 独立图层，从右侧余量平滑驶入，保持 24vw 防白边。 */
export function destinationLayer(w: number, h: number): string {
  const canvas = w * 1.24;
  const horizon = h * SEA_RATIO;
  const steps = `M${w * 0.68} ${horizon}L${w * 0.71} ${horizon - 16}H${w * 0.77}V${horizon - 31}H${w * 0.83}V${horizon - 47}H${canvas}V${horizon}Z`;
  const fireRng = rng(618);
  let fireflies = '';
  let flyCount = 0;
  while (flyCount < 12) {
    const fx = w * (0.08 + fireRng() * 0.86);
    const fy = h * 0.16 + fireRng() * (horizon - 56 - h * 0.16);
    if (Math.abs(fx - w * 0.5) < w * 0.23 && fy < h * 0.45) continue;
    const dx = Math.round((fireRng() - 0.5) * 26);
    const dy = Math.round(-8 - fireRng() * 18);
    fireflies += `<circle class="harbor-firefly" cx="${fx.toFixed(1)}" cy="${fy.toFixed(1)}" r="${(1.2 + fireRng() * 0.9).toFixed(1)}" fill="var(--od-beam)" style="--fx:${dx}px;--fy:${dy}px;animation-delay:${(-flyCount * 0.73).toFixed(2)}s"/>`;
    flyCount += 1;
  }
  const aurora = `<g class="harbor-aurora">
    <path d="M${w * 0.04} ${h * 0.29} C${w * 0.2} ${h * 0.12} ${w * 0.36} ${h * 0.2} ${w * 0.52} ${h * 0.15} S${w * 0.82} ${h * 0.13} ${w * 0.96} ${h * 0.24} L${w * 0.96} ${h * 0.34} C${w * 0.75} ${h * 0.23} ${w * 0.58} ${h * 0.25} ${w * 0.42} ${h * 0.25} S${w * 0.16} ${h * 0.23} ${w * 0.04} ${h * 0.36} Z" fill="var(--od-now)"/>
    <path d="M${w * 0.04} ${h * 0.35} C${w * 0.24} ${h * 0.22} ${w * 0.38} ${h * 0.31} ${w * 0.57} ${h * 0.23} S${w * 0.82} ${h * 0.2} ${w * 0.96} ${h * 0.31} L${w * 0.96} ${h * 0.38} C${w * 0.76} ${h * 0.3} ${w * 0.55} ${h * 0.34} ${w * 0.35} ${h * 0.34} S${w * 0.16} ${h * 0.3} ${w * 0.04} ${h * 0.41} Z" fill="var(--od-b)"/>
  </g>`;
  const fireX = w * 0.852;
  const reflection = [10, 19, 29, 39].map((offset, i) => {
    const len = 28 - i * 6;
    return `<path d="M${(fireX - len / 2).toFixed(1)} ${horizon + offset}h${len}"/>`;
  }).join('');
  return `<svg width="${canvas}" height="${h}" viewBox="0 0 ${canvas} ${h}" aria-hidden="true">
    ${aurora}
    <g class="harbor-fireflies">${fireflies}</g>
    <path d="${steps}" fill="var(--od-sand)" fill-opacity=".58" stroke="var(--od-ink)" stroke-width="1" stroke-linejoin="round"/>
    <path d="${steps}" fill="url(#od-hatch45)" opacity=".55"/>
    ${lighthouse(w * 0.91, horizon - 49, Math.min(118, h * 0.132))}
    ${cottage(w * 0.795, horizon - 47, 0.82)}
    ${harborCampfire(fireX, horizon - 47)}
    ${jetty(w * 0.61, horizon - 1, 0.62)}
    <g class="campfire-water-reflect" fill="none" stroke="#F6BE4F" stroke-width="0.9" stroke-linecap="round">${reflection}</g>
    <g class="destination-reflection" fill="none" stroke="var(--od-beam)" stroke-linecap="round" opacity=".3">
      <path d="M${w * 0.87} ${horizon + 8}h26M${w * 0.86} ${horizon + 18}h44M${w * 0.875} ${horizon + 30}h22"/>
    </g>
  </svg>`;
}

/** 连续海面：地平线、三道柔波、细墨浪花与随天体移动的金色反光。 */
export function seaLayer(w: number, h: number): string {
  const horizon = h * SEA_RATIO;
  const seaH = h - horizon;
  const r = rng(77);
  let grid = '';
  for (let x = 90; x < w; x += 180) {
    grid += `<line x1="${x}" y1="${horizon + 6}" x2="${x}" y2="${h - 4}" stroke="var(--od-ink)" stroke-width="0.6" opacity="0.045"/>`;
  }
  const bands = [0.25, 0.56, 0.84].map((f, i) => {
    const y = horizon + seaH * f;
    let d = `M0 ${y.toFixed(1)}`;
    for (let x = 0; x <= w; x += w / 18) {
      const yy = y + Math.sin(x / 150 + i * 1.8) * (1.1 + i * 0.35);
      d += `${x === 0 ? 'M' : 'L'}${x.toFixed(1)} ${yy.toFixed(1)}`;
    }
    return `<path d="${d}" fill="none" stroke="var(--od-tick)" stroke-width="${0.7 + i * 0.1}" opacity="${0.1 + i * 0.025}"/>`;
  }).join('');
  let waves = ['', '', ''];
  const density = Math.max(42, Math.floor(w / 34));
  for (let i = 0; i < density; i++) {
    const wx = r() * w;
    const wy = horizon + 5 + r() * (seaH - 10);
    const depth = (wy - horizon) / seaH;
    const tier = depth < 1 / 3 ? 0 : depth < 2 / 3 ? 1 : 2;
    const ww = 14 + r() * 32;
    waves[tier] += `<path d="M ${wx.toFixed(1)} ${wy.toFixed(1)} q ${(ww * 0.25).toFixed(1)} -2.2 ${(ww * 0.5).toFixed(1)} 0 q ${(ww * 0.25).toFixed(1)} 2.2 ${(ww * 0.5).toFixed(1)} 0" fill="none" stroke="var(--od-tick)" stroke-width="0.85" opacity="${(0.18 + r() * 0.26).toFixed(2)}" stroke-linecap="round"/>`;
  }
  let reflection = ['', '', ''];
  for (let i = 0; i < 18; i++) {
    const y = horizon + 5 + (i / 17) * (seaH - 10);
    const spread = 8 + i * 2.1;
    const len = 4 + r() * (7 + i * 0.65);
    const x = (r() - 0.5) * spread;
    reflection[i % 3] += `<path d="M${(x - len).toFixed(1)} ${y.toFixed(1)}h${(len * 2).toFixed(1)}" stroke="var(--od-beam)" stroke-width="${(0.7 + r() * 0.4).toFixed(2)}" stroke-linecap="round" opacity="${(0.18 + r() * 0.28).toFixed(2)}"/>`;
  }
  return `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" aria-hidden="true">
    <rect x="0" y="${horizon}" width="${w}" height="${seaH}" fill="url(#od-sea-grad)"/>
    ${grid}${bands}${['far', 'mid', 'near'].map((name, i) => `<g class="od-waves od-waves-${name}">${waves[i]}</g>`).join('')}
    <g class="od-reflection">${reflection.map((group, i) => `<g class="od-glint-g od-glint-${i}">${group}</g>`).join('')}</g>
    <path d="M 0 ${horizon} Q ${w * 0.25} ${horizon - 1.6} ${w * 0.5} ${horizon} T ${w} ${horizon}" fill="none" stroke="var(--od-ink)" stroke-width="1.2" opacity="0.5" stroke-linecap="round"/>
  </svg>`;
}

/** 近景浪墨与海岸剪影：1.35x 视差，不遮挡可点击生态。 */
export function fgLayer(w: number, h: number): string {
  const r = rng(123);
  const base = h - 38;
  let ink = '';
  for (let i = 0; i < Math.floor(w / 240); i++) {
    const wx = r() * w;
    const lift = 6 + r() * 12;
    const ww = 90 + r() * 130;
    ink += `<path d="M${wx.toFixed(1)} ${base}Q${(wx + ww * 0.2).toFixed(1)} ${(base - lift).toFixed(1)} ${(wx + ww * 0.46).toFixed(1)} ${(base - lift * 0.38).toFixed(1)}Q${(wx + ww * 0.72).toFixed(1)} ${(base - lift * 0.7).toFixed(1)} ${(wx + ww).toFixed(1)} ${base}Z" fill="var(--od-fg-wash)" stroke="none"/>`;
  }
  let grass = '';
  for (let i = 0; i < Math.floor(w / 520); i++) {
    const gx = r() * w;
    const gh = 8 + r() * 12;
    grass += `<g transform="translate(${gx.toFixed(1)} ${base})" fill="none" stroke="var(--od-ink)" stroke-width="0.85" stroke-linecap="round" opacity=".28">
      <path d="M0 0Q-3 ${-gh * 0.55} -10 ${-gh}M0 0Q1 ${-gh * 0.7} 5 ${-gh * 1.1}M0 0Q7 ${-gh * 0.4} 13 ${-gh * 0.66}"/>
    </g>`;
  }
  return `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" aria-hidden="true"><g opacity=".28">${ink}${grass}</g>
    <path d="M0 ${h - 48}Q${w * 0.2} ${h - 56} ${w * 0.4} ${h - 48}T${w * 0.8} ${h - 48}T${w} ${h - 48}" fill="none" stroke="var(--od-tick)" stroke-width="1" opacity=".18"/>
  </svg>`;
}

/** 主角小船：细墨线 + 版画排线船体 */
export function boatSVG(color: 'magenta' | 'ink', size: number): string {
  const sailColor = color === 'magenta' ? 'var(--od-now)' : 'var(--od-b)';
  const sailFill = color === 'magenta' ? 'var(--od-now-soft)' : 'var(--od-b-soft)';
  return `<svg width="${size}" height="${size * 0.944}" viewBox="0 0 72 68" aria-hidden="true">
    <path d="M36 6 L36 44" stroke="var(--od-ink)" stroke-width="1.2" stroke-linecap="round"/>
    <path class="boat-mast-flag" d="M36 7L47 10L36 13Z" fill="${sailColor}" stroke="none"/>
    <path class="boat-main-sail" d="M36 8 Q54 22 50 42 L36 42 Z" fill="${sailFill}" stroke="${sailColor}" stroke-width="1.2" stroke-linejoin="round"/>
    <path d="M36 12 Q23 25 27 42 L36 42 Z" fill="var(--od-paper)" stroke="var(--od-ink)" stroke-width="1" stroke-linejoin="round" opacity="0.92"/>
    <path d="M36 6 L44 9 L36 12 Z" fill="${sailColor}" stroke="none"/>
    <path d="M16 46 Q36 57 56 46 L51 54 Q36 61 21 54 Z" fill="var(--od-wash-strong)" stroke="var(--od-ink)" stroke-width="1.2" stroke-linejoin="round"/>
    <path d="M20 48 Q36 55 52 48" fill="none" stroke="var(--od-ink)" stroke-width="0.7" opacity="0.5"/>
    <g class="water-reflection" stroke="${sailColor}" stroke-width="0.7" stroke-linecap="round" opacity="0.12">
      <path d="M28 64h7M38 67h5M45 64h3"/>
    </g>
    <g class="water-ripples" fill="none" stroke="var(--od-tick)" stroke-width="0.9">
      <ellipse cx="36" cy="60" rx="27" ry="1.8" opacity="0.26"/>
      <ellipse cx="36" cy="64" rx="20" ry="1.25" opacity="0.14"/>
    </g>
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
    <g class="od-beam">
      <path class="od-beam-outer" d="M ${x - 270} ${lampY - 52} L ${x} ${lampY - 5} L ${x} ${lampY + 5} L ${x - 270} ${lampY + 56} Z" fill="url(#od-beam-grad)" filter="url(#od-beam-soft)" stroke="none"/>
      <path class="od-beam-core" d="M ${x - 205} ${lampY - 19} L ${x} ${lampY - 2.4} L ${x} ${lampY + 2.4} L ${x - 205} ${lampY + 21} Z" fill="url(#od-beam-core)" filter="url(#od-beam-core-soft)" stroke="none"/>
    </g>
    <circle cx="${x}" cy="${lampY}" r="28" fill="url(#od-beam-glow)" class="od-lamp-glow"/>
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

/** 原创双帆交汇标记：品红与海蓝两面帆，下方两道圆头潮汐。 */
export function logoSVG(): string {
  return `<svg class="brand-logo" width="28" height="28" viewBox="0 0 28 28" fill="none" aria-hidden="true">
    <path d="M14 3.5V20.5" stroke="var(--od-b)" stroke-width="1.2" stroke-linecap="round"/>
    <path d="M13.4 4.4C17.6 7.7 18.8 11.5 17.8 16.8H13.4Z" fill="var(--od-now-soft)" stroke="var(--od-now)" stroke-width="1.15" stroke-linejoin="round"/>
    <path d="M14.6 7.2C10.6 10.1 9.4 13.7 10.5 18.4H14.6Z" fill="var(--od-b-soft)" stroke="var(--od-b)" stroke-width="1.15" stroke-linejoin="round"/>
    <path d="M8.2 19.1Q11.1 17.7 14 19.1T19.8 19.1" stroke="var(--od-now)" stroke-width="1.2" stroke-linecap="round"/>
    <path d="M5 22.3Q8.5 20.8 12 22.3T19 22.3T26 22.3" stroke="var(--od-b)" stroke-width="1.4" stroke-linecap="round"/>
    <path d="M8.5 24.7Q12 23.6 15.5 24.7T22.5 24.7" stroke="var(--od-now)" stroke-width="1.4" stroke-linecap="round"/>
  </svg>`;
}

export interface SeaEcologyData {
  bottles: [string, string, string, string];
  buoys: Array<{ month: number; text: string }>;
}

function bottleSVG(tone: 'magenta' | 'blue'): string {
  const color = tone === 'magenta' ? 'var(--od-now)' : 'var(--od-b)';
  return `<svg width="24" height="64" viewBox="0 0 24 64" fill="none" aria-hidden="true">
    <path d="M9.5 3h5v5.5c0 1.8 4.5 4.2 4.5 9.2v24.6c0 3.6-2.4 6.2-6 6.2h-2.5c-3.6 0-6-2.6-6-6.2V17.7c0-5 4.5-7.4 4.5-9.2V3Z" fill="var(--od-panel)" stroke="${color}" stroke-width="1.1" stroke-linejoin="round"/>
    <path d="M9 3h6v4H9z" fill="var(--od-wash-strong)" stroke="var(--od-ink)" stroke-width=".9"/>
    <path d="M10.5 18.5h3v13h-3z" fill="var(--od-paper)" stroke="${color}" stroke-width=".9" transform="rotate(8 12 25)"/>
    <path d="M8 35.5c2.5-1.6 5.2 1.6 8 0" stroke="${color}" stroke-width=".8" stroke-linecap="round" opacity=".7"/>
    <path d="M7.5 18c-1.2 3-1.2 6.5-.6 9.5" stroke="var(--od-paper)" stroke-width="1.1" stroke-linecap="round" opacity=".8"/>
    <g class="water-reflection" stroke="${color}" stroke-width="0.7" stroke-linecap="round" opacity="0.12"><path d="M9 55h5M14 59h4"/></g>
    <g class="water-ripples" fill="none" stroke="var(--od-tick)" stroke-width="0.9"><ellipse cx="12" cy="52" rx="10" ry="1.5" opacity="0.26"/><ellipse cx="12" cy="56" rx="7.5" ry="1.1" opacity="0.14"/></g>
  </svg>`;
}

function buoySVG(): string {
  return `<svg width="54" height="82" viewBox="0 0 54 82" fill="none" aria-hidden="true">
    <path d="M27 4v43" stroke="var(--od-ink)" stroke-width="1.05" stroke-linecap="round"/>
    <path d="M27 7l17 5-17 6Z" fill="var(--od-now-soft)" stroke="var(--od-now)" stroke-width="1" stroke-linejoin="round"/>
    <path d="M14 43c0-7 5.8-12 13-12s13 5 13 12-5.8 13-13 13-13-6-13-13Z" fill="var(--od-paper)" stroke="var(--od-ink)" stroke-width="1.1"/>
    <path d="M14 43h26M18 50h18" stroke="var(--od-now)" stroke-width="1.1"/>
    <g class="water-reflection" stroke="var(--od-ink)" stroke-width="0.7" stroke-linecap="round" opacity="0.12"><path d="M23 73h8M30 77h5"/></g>
    <g class="water-ripples" fill="none" stroke="var(--od-tick)" stroke-width="0.9"><ellipse cx="27" cy="62" rx="22" ry="1.8" opacity="0.26"/><ellipse cx="27" cy="67" rx="16" ry="1.2" opacity="0.14"/></g>
    <circle cx="27" cy="4" r="1.8" fill="var(--od-now)"/>
  </svg>`;
}

function dockSVG(): string {
  return `<svg width="220" height="126" viewBox="0 0 220 126" fill="none" aria-hidden="true">
    <path d="M10 104L176 56l34 12-166 49Z" fill="var(--od-wash-strong)" stroke="var(--od-ink)" stroke-width="1.05" stroke-linejoin="round"/>
    <path d="M28 100l145-42M43 110l145-42M59 117l145-42" stroke="var(--od-ink)" stroke-width=".75" opacity=".55"/>
    <path d="M24 92v29M72 79v32M122 65v32M174 54v31" stroke="var(--od-ink)" stroke-width="1.1" stroke-linecap="round"/>
    <path d="M20 94q4-7 8 0M68 81q4-7 8 0M118 67q4-7 8 0M170 56q4-7 8 0" stroke="var(--od-ink)" stroke-width=".9" stroke-linecap="round"/>
    <path d="M42 91q28-19 70-29" stroke="var(--od-secondary)" stroke-width=".85" stroke-dasharray="3 3" opacity=".7"/>
    <circle cx="181" cy="92" r="7" stroke="var(--od-now)" stroke-width="1"/>
    <path d="M181 85q-9 7 0 14 9-7 0-14Z" stroke="var(--od-now)" stroke-width=".9"/>
    <path d="M0 117q28-4 55 0t55 0 55 0 55 0" stroke="var(--od-tick)" stroke-width=".9" stroke-linecap="round"/>
  </svg>`;
}

function gullSVG(): string {
  return `<svg width="34" height="16" viewBox="0 0 34 16" fill="none" aria-hidden="true">
    <path d="M2 10q7-7 14 0 7-7 14 0" stroke="var(--od-secondary)" stroke-width="1" stroke-linecap="round"/>
  </svg>`;
}

function rainSVG(_w: number, h: number): string {
  const r = rng(907);
  let lines = '';
  for (let i = 0; i < Math.max(34, Math.floor(_w / 34)); i++) {
    const x = r() * 1440;
    const y = r() * h;
    const len = 8 + r() * 14;
    lines += `<path d="M${x.toFixed(1)} ${y.toFixed(1)}l-3.5 ${len.toFixed(1)}" stroke="var(--od-tick)" stroke-width=".7" stroke-linecap="round" opacity="${(0.12 + r() * 0.24).toFixed(2)}"/>`;
  }
  return `<svg class="weather-rain" width="100%" height="${h}" viewBox="0 0 1440 ${h}" preserveAspectRatio="none" aria-hidden="true">${lines}</svg>`;
}

function glintSVG(_w: number, h: number): string {
  const r = rng(311);
  const horizon = h * SEA_RATIO;
  let glints = '';
  for (let i = 0; i < 30; i++) {
    const x = r() * 1440;
    const y = horizon + 7 + r() * (h - horizon - 14);
    const len = 2 + r() * 7;
    glints += `<path d="M${(x - len).toFixed(1)} ${y.toFixed(1)}h${(len * 2).toFixed(1)}M${x.toFixed(1)} ${(y - 1.5).toFixed(1)}v3" stroke="var(--od-beam)" stroke-width=".75" stroke-linecap="round" opacity="${(0.2 + r() * 0.45).toFixed(2)}"/>`;
  }
  return `<svg class="water-glints" width="100%" height="${h}" viewBox="0 0 1440 ${h}" preserveAspectRatio="none" aria-hidden="true">${glints}</svg>`;
}

/** 海面生态：四个可探查漂流瓶、三座年度浮标、码头、海鸥与天气层。 */
export function seaEcologyHTML(data: SeaEcologyData, w: number, h: number): string {
  return `<div class="sky-gulls" aria-hidden="true">
      <span style="left:12%;top:62%;animation-delay:-1.2s">${gullSVG()}</span>
      <span style="left:18%;top:66%;animation-delay:-3.8s">${gullSVG()}</span>
      <span style="left:71%;top:60%;animation-delay:-2.4s">${gullSVG()}</span>
    </div>
    <div class="sea-ecology-band">
      <div class="sea-dock" aria-hidden="true">${dockSVG()}</div>
      ${data.buoys.map((b, i) => `<button class="year-buoy year-buoy-${i}" type="button" data-buoy="${i}" aria-expanded="false" aria-label="查看第 ${b.month} 月年度浮标">
        ${buoySVG()}<span class="buoy-year">${b.month}月</span><span class="buoy-note">${esc(b.text)}</span>
      </button>`).join('')}
      ${data.bottles.map((text, i) => `<button class="drift-bottle drift-bottle-${i}" type="button" data-bottle="${i}" aria-expanded="false" aria-label="查看第 ${i + 1} 只漂流瓶">
        ${bottleSVG(i % 2 === 0 ? 'magenta' : 'blue')}<span class="bottle-note">${esc(text)}</span>
      </button>`).join('')}
      <div class="sea-fog" aria-hidden="true"><i></i><i></i><i></i></div>
    </div>
    ${rainSVG(w, h)}${glintSVG(w, h)}`;
}

/** 导航昼夜罗盘小图标 */
export function compassSVG(): string {
  return `<svg class="compass-icon" width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
    <circle cx="12" cy="12" r="9.5" fill="none" stroke="var(--od-ink)" stroke-width="1.05"/>
    <path d="M12 2.8v1.6M12 19.6v1.6M2.8 12h1.6M19.6 12h1.6" stroke="var(--od-tick)" stroke-width="0.8" stroke-linecap="round"/>
    <g class="compass-needle">
      <path d="M12 4.4 L14.1 12 L9.9 12 Z" fill="var(--od-now)" stroke="none"/>
      <path d="M12 19.6 L14.1 12 L9.9 12 Z" fill="var(--od-beam)" stroke="none" opacity="0.92"/>
      <circle cx="12" cy="12" r="1.55" fill="var(--od-paper)" stroke="var(--od-ink)" stroke-width="0.9"/>
    </g>
  </svg>`;
}

export { formatCNY };