import {
  CLASSES,
  ITEMS,
  ORIGIN_BONUS,
  STORAGE_CAP,
  TREES,
  WOODCUTTING_BASE_SECONDS,
  type ItemId,
  type TreeDef,
} from './data';
import type { GameState, Hero } from './state';

export interface DerivedStats {
  maxHp: number;
  atk: number;
  def: number;
  attackInterval: number;
  critChance: number;
  hpRegen: number;
}

export function derivedStats(hero: Hero): DerivedStats {
  const cls = CLASSES[hero.classId];
  const s = hero.stats;
  let maxHp = 50 + s.vit * 10 + hero.level * 5;
  if (hero.originId === 'athlete') maxHp *= 1 + ORIGIN_BONUS.maxHp;
  return {
    maxHp: Math.round(maxHp),
    atk: cls.weaponDamage + s[cls.mainStat] * 1.5,
    def: s.vit * 0.5,
    attackInterval: Math.max(0.6, 2.0 - s.dex * 0.02),
    critChance: Math.min(0.5, 0.05 + s.dex * 0.005),
    hpRegen: s.vit * 0.1,
  };
}

/** EXP needed to go from level n to n + 1. */
export function expForLevel(n: number): number {
  return Math.round(50 * Math.pow(n, 1.6));
}

/** Skill EXP needed to go from skill level n to n + 1. */
export function skillExpForLevel(n: number): number {
  return Math.round(25 * Math.pow(n, 1.5));
}

export function expMultiplier(hero: Hero): number {
  return hero.originId === 'gamer' ? 1 + ORIGIN_BONUS.exp : 1;
}

/** Seconds per log for the current woodcutting level. */
export function woodcuttingDuration(state: GameState): number {
  const lvl = state.skills.woodcutting.level;
  let d = WOODCUTTING_BASE_SECONDS * Math.pow(0.99, lvl - 1);
  if (state.hero.originId === 'officeWorker') d /= 1 + ORIGIN_BONUS.gatherSpeed;
  return d;
}

export function treeDef(state: GameState): TreeDef {
  return TREES.find((t) => t.id === state.gather.tree) ?? TREES[0];
}

export function unlockedTrees(state: GameState): TreeDef[] {
  return TREES.filter((t) => t.requiredLevel <= state.skills.woodcutting.level);
}

export function itemCount(state: GameState, id: ItemId): number {
  return state.inventory[id] ?? 0;
}

/** Adds items up to the storage cap. Returns how many were actually added. */
export function addItem(state: GameState, id: ItemId, amount: number): number {
  const have = itemCount(state, id);
  const added = Math.max(0, Math.min(amount, STORAGE_CAP - have));
  if (added > 0) state.inventory[id] = have + added;
  return added;
}

export function sellItem(state: GameState, id: ItemId, amount: number): number {
  const sold = Math.min(amount, itemCount(state, id));
  if (sold <= 0) return 0;
  state.inventory[id] = itemCount(state, id) - sold;
  state.gold += sold * ITEMS[id].sellPrice;
  return sold;
}
