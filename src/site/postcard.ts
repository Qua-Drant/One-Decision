/**
 * 航海判决明信片：离屏 Canvas 1440×960 @2x，跟随当前昼夜主题。
 * 纯本地 toBlob → objectURL → a.download，零网络。
 */
import type { VoyageSnapshot } from './store';
import { fullDiagnosis, formatIntCNY, activeShockSummary } from './analysis';
import { round1 } from './engine-api';

const fmt = formatIntCNY;

const W = 1440;
const H = 960;

function token(name: string): string {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
}

function rng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function wrapText(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, maxW: number, lineH: number): number {
  const tokens = text.match(/[¥￥+-]?[\d,]+(?:\.\d+)?%?|[A-Za-z0-9._-]+|[。，：；）】」、]|./g) || [];
  let line = '';
  let cy = y;
  for (const token of tokens) {
    const test = line + token;
    if (ctx.measureText(test).width > maxW && line.length > 0) {
      ctx.fillText(line, x, cy);
      line = token;
      cy += lineH;
    } else line = test;
  }
  if (line) ctx.fillText(line, x, cy);
  return cy + lineH;
}

export async function exportPostcard(snap: VoyageSnapshot): Promise<boolean> {
  if (!snap.comparison || !snap.results[0] || !snap.results[1]) return false;
  const { verdict, catchUp } = fullDiagnosis(snap.comparison, snap.effective);
  const a = snap.results[0];
  const b = snap.results[1];

  const paper = token('--od-paper');
  const ink = token('--od-ink');
  const label = token('--od-label');
  const now = token('--od-now');
  const bcol = token('--od-b');
  const risk = token('--od-risk');
  const tick = token('--od-tick');
  const line = token('--od-line');
  const serif = token('--od-serif');
  const sans = token('--od-sans');
  const mono = token('--od-mono');

  const canvas = document.createElement('canvas');
  canvas.width = W * 2;
  canvas.height = H * 2;
  const ctx = canvas.getContext('2d');
  if (!ctx) return false;
  ctx.scale(2, 2);

  ctx.fillStyle = paper;
  ctx.fillRect(0, 0, W, H);
  const r = rng(97);
  ctx.fillStyle = ink;
  for (let i = 0; i < 2600; i++) {
    ctx.globalAlpha = 0.02 + r() * 0.03;
    ctx.fillRect(r() * W, r() * H, 1, 1);
  }
  ctx.globalAlpha = 1;

  ctx.strokeStyle = tick;
  ctx.lineWidth = 0.8;
  ctx.strokeRect(22.5, 22.5, W - 45, H - 45);
  ctx.strokeStyle = line;
  ctx.lineWidth = 0.6;
  ctx.strokeRect(28.5, 28.5, W - 57, H - 57);

  ctx.fillStyle = ink;
  ctx.font = `700 34px ${serif}`;
  ctx.fillText('One Decision · 另一条航线', 64, 84);
  ctx.fillStyle = label;
  ctx.font = `16px ${mono}`;
  ctx.textAlign = 'right';
  const windSummary = activeShockSummary(snap.shocks, snap.swan);
  ctx.fillText(windSummary ? `含风向测试：${windSummary}` : '航海判决明信片 · 第 36 月终局', W - 64, 82);
  ctx.textAlign = 'left';
  ctx.strokeStyle = tick;
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(64, 104);
  ctx.lineTo(W - 64, 104);
  ctx.stroke();
  ctx.strokeStyle = line;
  ctx.lineWidth = 0.8;
  ctx.beginPath();
  ctx.moveTo(64, 109);
  ctx.lineTo(W - 64, 109);
  ctx.stroke();

  ctx.fillStyle = ink;
  ctx.font = `700 26px ${serif}`;
  let y = wrapText(ctx, verdict.headline, 64, 152, W - 128, 38);

  y = Math.max(y + 18, 250);
  const colW = 600;
  const drawSide = (x: number, name: string, res: typeof a, color: string, tag: string) => {
    ctx.fillStyle = color;
    ctx.font = `700 16px ${sans}`;
    ctx.fillText(tag, x, y);
    ctx.fillStyle = ink;
    ctx.font = `700 22px ${serif}`;
    ctx.fillText(name, x, y + 30);
    ctx.fillStyle = res.totals.finalSavings < 0 ? risk : color;
    ctx.font = `700 44px ${mono}`;
    ctx.fillText(fmt(res.totals.finalSavings), x, y + 82);
    ctx.fillStyle = label;
    ctx.font = `15px ${sans}`;
    const buf = res.safetyBufferMonths === null ? '—' : `${round1(res.safetyBufferMonths)} 个月`;
    const negs = res.months.filter((m) => m.closingSavings < 0).length;
    ctx.fillText(`三年末存款 · 最低现金 ${fmt(res.totals.minBalance.amount)}（第 ${res.totals.minBalance.atMonth} 月）`, x, y + 110);
    ctx.fillText(`安全缓冲 ${buf} · 现金缺口 ${negs} 个月`, x, y + 134);
  };
  drawSide(64, snap.base[0].routeName, a, now, '航线 A');
  drawSide(760, snap.base[1].routeName, b, bcol, '航线 B');
  ctx.strokeStyle = line;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(720, y - 16);
  ctx.lineTo(720, y + 140);
  ctx.stroke();

  const chartX = 64;
  const chartY = y + 180;
  const chartW = 820;
  const chartH = 240;
  ctx.fillStyle = label;
  ctx.font = `700 16px ${sans}`;
  ctx.fillText('36 个月存款曲线', chartX, chartY - 12);
  const all = [...a.months.map((m) => m.closingSavings), ...b.months.map((m) => m.closingSavings), 0];
  const lo = Math.min(...all);
  const hi = Math.max(...all);
  const span = Math.max(1, hi - lo);
  const px = (m: number) => chartX + ((m - 1) / 35) * chartW;
  const py = (v: number) => chartY + (1 - (v - lo) / span) * chartH;
  ctx.strokeStyle = line;
  ctx.lineWidth = 0.8;
  ctx.strokeRect(chartX, chartY, chartW, chartH);
  if (lo < 0) {
    const hatch = document.createElement('canvas');
    hatch.width = 8;
    hatch.height = 8;
    const hctx = hatch.getContext('2d');
    if (hctx) {
      hctx.strokeStyle = risk;
      hctx.globalAlpha = 0.16;
      hctx.lineWidth = 1;
      hctx.beginPath();
      hctx.moveTo(-2, 10);
      hctx.lineTo(10, -2);
      hctx.stroke();
      const pat = ctx.createPattern(hatch, 'repeat');
      if (pat) {
        ctx.fillStyle = pat;
        ctx.fillRect(chartX, py(0), chartW, chartY + chartH - py(0));
      }
    }
  }
  ctx.strokeStyle = risk;
  ctx.setLineDash([5, 4]);
  ctx.beginPath();
  ctx.moveTo(chartX, py(0));
  ctx.lineTo(chartX + chartW, py(0));
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = risk;
  ctx.font = `12px ${mono}`;
  ctx.fillText('¥0', chartX + 6, py(0) - 5);
  const drawCurve = (res: typeof a, color: string) => {
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    res.months.forEach((m, i) => {
      const x = px(m.month);
      const yy = py(m.closingSavings);
      if (i === 0) ctx.moveTo(x, yy);
      else ctx.lineTo(x, yy);
    });
    ctx.stroke();
  };
  drawCurve(b, bcol);
  drawCurve(a, now);
  const endA = py(a.totals.finalSavings);
  const endB = py(b.totals.finalSavings);
  ctx.font = `700 14px ${mono}`;
  ctx.textAlign = 'right';
  ctx.fillStyle = now;
  ctx.fillText(fmt(a.totals.finalSavings), chartX + chartW - 6, endA - 8);
  ctx.fillStyle = bcol;
  ctx.fillText(fmt(b.totals.finalSavings), chartX + chartW - 6, Math.abs(endA - endB) < 18 ? endB + 18 : endB - 8);
  ctx.textAlign = 'left';
  ctx.fillStyle = label;
  ctx.font = `13px ${mono}`;
  ctx.fillText('1月', chartX, chartY + chartH + 20);
  ctx.textAlign = 'center';
  for (const m of [12, 24]) ctx.fillText(`${m}月`, px(m), chartY + chartH + 20);
  ctx.textAlign = 'right';
  ctx.fillText('36月', chartX + chartW, chartY + chartH + 20);
  ctx.textAlign = 'left';

  const diff = snap.comparison.differences;
  const opportunity: string[] = [];
  if (Math.abs(diff.finalSavings) >= 1) opportunity.push(`选 ${diff.finalSavings >= 0 ? 'A' : 'B'} 多存 ${fmt(Math.abs(diff.finalSavings))}`);
  if (Math.abs(diff.totalExpense) >= 1) opportunity.push(`选 ${diff.totalExpense <= 0 ? 'A' : 'B'} 少花 ${fmt(Math.abs(diff.totalExpense))}`);
  if (opportunity.length) {
    ctx.fillStyle = label;
    ctx.font = `13px ${mono}`;
    ctx.fillText(opportunity.join(' · '), chartX, chartY + chartH + 48);
  }

  const tipX = 940;
  ctx.fillStyle = ink;
  ctx.font = `700 18px ${serif}`;
  ctx.fillText('反转临界点', tipX, chartY - 12);
  let ty = chartY + 14;
  const lever = (name: string, msg: string, color: string) => {
    ctx.fillStyle = color;
    ctx.font = `700 13px ${sans}`;
    ctx.fillText(name, tipX, ty);
    ty += 20;
    ctx.fillStyle = label;
    ctx.font = `15px ${sans}`;
    ty = wrapText(ctx, msg, tipX, ty, 436, 23) + 10;
  };
  if (catchUp) {
    lever('月薪杠杆', catchUp.income.message, now);
    if (catchUp.reverse) lever('反向守擂 · 领先方降薪警戒线', catchUp.reverse.message, risk);
    else lever('支出杠杆', catchUp.expense.message, bcol);
  }

  ctx.save();
  ctx.translate(1240, H - 170);
  ctx.rotate((-8 * Math.PI) / 180);
  ctx.strokeStyle = now;
  ctx.lineWidth = 2.4;
  ctx.strokeRect(-96, -44, 192, 88);
  ctx.lineWidth = 1;
  ctx.strokeRect(-90, -38, 180, 76);
  ctx.fillStyle = now;
  ctx.textAlign = 'center';
  ctx.font = `700 28px ${serif}`;
  ctx.fillText(verdict.stamp, 0, -2);
  ctx.font = `700 14px ${sans}`;
  ctx.fillText(verdict.winnerName, 0, 24);
  ctx.textAlign = 'left';
  ctx.restore();

  const horizonY = H - 78;
  for (const [dy, alpha, lw] of [[0, 0.75, 1.2], [7, 0.4, 0.9]] as const) {
    ctx.strokeStyle = ink;
    ctx.globalAlpha = alpha;
    ctx.lineWidth = lw;
    ctx.beginPath();
    ctx.moveTo(0, horizonY + dy);
    for (let x = 0; x <= W; x += 60) ctx.quadraticCurveTo(x + 30, horizonY + dy - 4, x + 60, horizonY + dy);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  ctx.fillStyle = label;
  ctx.font = `13px ${sans}`;
  ctx.fillText('100% 纯前端本地计算 · 免 API · 数据不出浏览器', 64, H - 30);
  ctx.textAlign = 'right';
  ctx.fillText('One Decision · 36 个月平行人生模拟器', W - 64, H - 30);
  ctx.textAlign = 'left';

  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'));
  if (!blob) return false;
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'one-decision-postcard.png';
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 2000);
  return true;
}