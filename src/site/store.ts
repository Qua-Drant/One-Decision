/**
 * VoyageStore v2：唯一状态源，纯浏览器内存，零 localStorage / sessionStorage / 网络。
 * base 路线 + 压力冲击（A/B/both）+ 黑天鹅 → 派生 effective / results / comparison。
 * 刷新页面即还原初始演示。所有数值来自真实引擎。
 */
import { simulateRoute, compareRoutes, formatCNY } from './engine-api';
import { applyFirstYearRhythm, applyShocks, rollBlackSwan, SHOCKS, type ActiveShock, type FirstYearRhythm, type ShockTarget, type SwanOutcome } from './analysis';
import type { ComparisonResult, RouteInput, RouteResult } from '../types';

export type Side = 0 | 1;

function clone<T>(x: T): T {
  return JSON.parse(JSON.stringify(x)) as T;
}

export interface SwanState {
  target: ShockTarget;
  outcome: SwanOutcome;
}

export interface VoyageSnapshot {
  base: [RouteInput, RouteInput];
  rhythm: FirstYearRhythm;
  effective: [RouteInput, RouteInput];
  results: [RouteResult | null, RouteResult | null];
  comparison: ComparisonResult | null;
  shocks: ActiveShock[];
  swan: SwanState | null;
  error: string | null;
}

type Listener = (snap: VoyageSnapshot, source: string) => void;

export class VoyageStore {
  private _base: [RouteInput, RouteInput];
  private _initial: [RouteInput, RouteInput];
  private _rhythm: FirstYearRhythm = 'base';
  private _shocks: ActiveShock[] = [];
  private _swan: SwanState | null = null;
  private _listeners: Listener[] = [];
  private _snap: VoyageSnapshot;

  constructor(base: [RouteInput, RouteInput]) {
    this._base = clone(base);
    this._initial = clone(base);
    this._snap = this.compute();
  }

  get snapshot(): VoyageSnapshot {
    return this._snap;
  }

  get isDirty(): boolean {
    return this._rhythm !== 'base' || this._shocks.length > 0 || this._swan !== null || JSON.stringify(this._base) !== JSON.stringify(this._initial);
  }

  subscribe(fn: Listener): () => void {
    this._listeners.push(fn);
    return () => {
      this._listeners = this._listeners.filter((x) => x !== fn);
    };
  }

  private compute(): VoyageSnapshot {
    const effective = applyShocks(applyFirstYearRhythm(this._base, this._rhythm), this._shocks);
    if (this._swan) {
      for (const i of [0, 1] as const) {
        const side = i === 0 ? 'A' : 'B';
        if (this._swan.target === side || this._swan.target === 'both') {
          const ev = clone(this._swan.outcome.event);
          effective[i].lifeEvents = [...(effective[i].lifeEvents ?? []).filter((e) => e.eventId !== ev.eventId), ev];
        }
      }
    }
    const results: [RouteResult | null, RouteResult | null] = [null, null];
    let error: string | null = null;
    try {
      results[0] = simulateRoute(effective[0]);
      results[1] = simulateRoute(effective[1]);
    } catch (err) {
      error = err instanceof Error ? err.message : String(err);
    }
    const comparison = results[0] && results[1] ? compareRoutes(effective[0], effective[1]) : null;
    return {
      base: clone(this._base),
      rhythm: this._rhythm,
      effective,
      results,
      comparison,
      shocks: this._shocks.map((s) => ({ ...s })),
      swan: this._swan ? clone(this._swan) : null,
      error,
    };
  }

  private emit(source: string): void {
    this._snap = this.compute();
    for (const fn of this._listeners) fn(this._snap, source);
  }

  setBase(side: Side, route: RouteInput, source: string): void {
    this._base[side] = clone(route);
    this.emit(source);
  }

  setRhythm(rhythm: FirstYearRhythm, source: string): void {
    if (rhythm === this._rhythm) return;
    this._rhythm = rhythm;
    this.emit(source);
  }

  applyPreset(routes: [RouteInput, RouteInput], source: string): void {
    this._initial = clone(routes);
    this._base = clone(routes);
    this._rhythm = 'base';
    this._shocks = [];
    this._swan = null;
    this.emit(source);
  }

  toggleShock(id: string, target: ShockTarget, source: string): void {
    if (!SHOCKS.some((s) => s.id === id)) return;
    const idx = this._shocks.findIndex((s) => s.id === id && s.target === target);
    if (idx >= 0) this._shocks.splice(idx, 1);
    else this._shocks.push({ id, target });
    this.emit(source);
  }

  isShockActive(id: string, target: ShockTarget): boolean {
    return this._shocks.some((s) => s.id === id && s.target === target);
  }

  /** 恢复风平浪静：清空全部压力旗与黑天鹅。 */
  clearShocks(source: string): void {
    if (this._shocks.length === 0 && !this._swan) return;
    this._shocks = [];
    this._swan = null;
    this.emit(source);
  }

  /** 掷一枚黑天鹅（同时只保留一枚）；金额按受影响侧当前基数计算。 */
  rollSwan(target: ShockTarget, source: string, rand: () => number = Math.random): SwanOutcome {
    const ref = target === 'B' ? this._base[1] : this._base[0];
    const outcome = rollBlackSwan(ref, rand);
    this._swan = { target, outcome };
    this.emit(source);
    return outcome;
  }

  undoSwan(source: string): void {
    if (!this._swan) return;
    this._swan = null;
    this.emit(source);
  }

  reset(source: string): void {
    this.applyPreset(this._initial, source);
  }

  /** 实时预演战报：三年存款差额 + 双方现金底线。 */
  previewLine(): string {
    const s = this._snap;
    if (!s.comparison) return s.error ?? '输入待完善…';
    const d = s.comparison.differences.finalSavings;
    const a = s.comparison.resultA.totals.minBalance;
    const b = s.comparison.resultB.totals.minBalance;
    const lead = Math.abs(d) < 500 ? '两条航线旗鼓相当' : `「${d > 0 ? s.base[0].routeName : s.base[1].routeName}」领先 ${formatCNY(Math.abs(d))}`;
    return `${lead} · 现金底线 A ${formatCNY(a.amount)} / B ${formatCNY(b.amount)}`;
  }
}

if (typeof globalThis !== 'undefined') {
  (globalThis as unknown as Record<string, unknown>).OneDecisionStore = { VoyageStore };
}