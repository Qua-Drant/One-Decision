import { simulateRoute } from './engine';
import { validateRouteInput } from './validate';
import { WhatIfError, type ScenarioBranch } from './whatif';
import type { RouteInput } from './types';

/** 最小存储接口：浏览器传 localStorage，Node 测试可注入内存实现 */
export interface KeyValueStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export const BRANCH_STORAGE_KEY = 'od-whatif-branches-v1';

function memoryStorage(): KeyValueStorage {
  const map = new Map<string, string>();
  return {
    getItem: (k) => map.get(k) ?? null,
    setItem: (k, v) => { map.set(k, v); },
    removeItem: (k) => { map.delete(k); },
  };
}

export function defaultStorage(): KeyValueStorage | null {
  try {
    if (typeof localStorage !== 'undefined') {
      const probe = '__od_probe__';
      localStorage.setItem(probe, '1');
      localStorage.removeItem(probe);
      return localStorage;
    }
  } catch {
    // 隐私模式 / file:// 限制等场景降级为会话内存
  }
  return null;
}

function clone<T>(x: T): T {
  return JSON.parse(JSON.stringify(x)) as T;
}

function isNonEmptyString(x: unknown): x is string {
  return typeof x === 'string' && x.trim() !== '';
}

/**
 * 恢复单条分支：结构校验 + 用当前引擎重新模拟。
 * 存储中的 simulationResult 不被信任（规则可能已更新），一律重算。
 */
function rehydrateBranch(raw: unknown): ScenarioBranch {
  const obj = (raw ?? {}) as Record<string, unknown>;
  for (const key of ['branchId', 'parentScenarioId', 'baseScenarioId', 'branchName', 'createdAt'] as const) {
    if (!isNonEmptyString(obj[key])) throw new WhatIfError(`存储分支缺少有效字段 ${key}。`);
  }
  if (typeof obj.description !== 'string') throw new WhatIfError('存储分支 description 必须是字符串。');
  for (const key of ['baseRouteInput', 'routeInput'] as const) {
    const v = validateRouteInput(obj[key]);
    if (!v.valid) throw new WhatIfError(`存储分支 ${key} 未通过输入校验：${v.errors[0] ?? ''}`);
  }
  if (!Array.isArray(obj.modifiedParameters) || !Array.isArray(obj.modifiedEvents)) {
    throw new WhatIfError('存储分支缺少 modifiedParameters / modifiedEvents 数组。');
  }
  const routeInput = clone(obj.routeInput) as RouteInput;
  return {
    branchId: obj.branchId as string,
    parentScenarioId: obj.parentScenarioId as string,
    baseScenarioId: obj.baseScenarioId as string,
    branchName: obj.branchName as string,
    description: obj.description,
    createdAt: obj.createdAt as string,
    baseRouteInput: clone(obj.baseRouteInput) as RouteInput,
    routeInput,
    modifiedParameters: clone(obj.modifiedParameters) as ScenarioBranch['modifiedParameters'],
    modifiedEvents: clone(obj.modifiedEvents) as ScenarioBranch['modifiedEvents'],
    simulationResult: simulateRoute(routeInput),
  };
}

/**
 * 分支持久化：localStorage（或注入的存储）。写入时剥离 simulationResult，
 * 读取时重新模拟恢复；损坏或非法的条目被丢弃并记入 restoreIssues，不影响其他分支。
 * 所有出入接口均深拷贝，杜绝分支之间、分支与宿主之间的引用污染。
 */
export class BranchStore {
  private _branches: ScenarioBranch[] = [];
  private _storage: KeyValueStorage;
  private _key: string;
  readonly restoreIssues: string[] = [];

  constructor(storage?: KeyValueStorage | null, key: string = BRANCH_STORAGE_KEY) {
    this._storage = storage ?? defaultStorage() ?? memoryStorage();
    this._key = key;
    this.load();
  }

  private load(): void {
    let raw: string | null = null;
    try {
      raw = this._storage.getItem(this._key);
    } catch {
      return;
    }
    if (raw === null) return;
    let arr: unknown;
    try {
      arr = JSON.parse(raw);
    } catch {
      this.restoreIssues.push('分支存储数据损坏（非法 JSON），已全部忽略。');
      return;
    }
    if (!Array.isArray(arr)) {
      this.restoreIssues.push('分支存储格式不正确（应为数组），已全部忽略。');
      return;
    }
    for (const item of arr) {
      try {
        const branch = rehydrateBranch(item);
        if (this._branches.some((b) => b.branchId === branch.branchId)) {
          this.restoreIssues.push(`分支 ${branch.branchId} 重复，保留先出现的一条。`);
          continue;
        }
        this._branches.push(branch);
      } catch (err) {
        this.restoreIssues.push(`一条分支无法恢复：${err instanceof Error ? err.message : String(err)}`);
      }
    }
  }

  private save(): void {
    const slim = this._branches.map(({ simulationResult: _result, ...rest }) => rest);
    try {
      this._storage.setItem(this._key, JSON.stringify(slim));
    } catch {
      // 存储不可用/超限时保持内存态，页面内功能不受影响
    }
  }

  list(): ScenarioBranch[] {
    return clone(this._branches);
  }

  listByBase(baseScenarioId: string): ScenarioBranch[] {
    return clone(this._branches.filter((b) => b.baseScenarioId === baseScenarioId));
  }

  get(branchId: string): ScenarioBranch | null {
    const found = this._branches.find((b) => b.branchId === branchId);
    return found ? clone(found) : null;
  }

  add(branch: ScenarioBranch): void {
    if (this._branches.some((b) => b.branchId === branch.branchId)) {
      throw new WhatIfError(`分支 ${branch.branchId} 已存在。`);
    }
    this._branches.push(rehydrateBranch(branch));
    this.save();
  }

  remove(branchId: string): boolean {
    const i = this._branches.findIndex((b) => b.branchId === branchId);
    if (i < 0) return false;
    this._branches.splice(i, 1);
    this.save();
    return true;
  }
}