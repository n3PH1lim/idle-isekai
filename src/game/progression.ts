import {
  CLASSES,
  LEVEL_CAP,
  SKILL_LEVEL_CAP,
  STAT_POINTS_PER_LEVEL,
  type StatKey,
} from './data';
import type { GameState } from './state';
import { derivedStats, expForLevel, expMultiplier, skillExpForLevel } from './stats';

/** Grants hero EXP (origin bonus applied). Returns the number of levels gained. */
export function grantHeroExp(state: GameState, rawAmount: number): number {
  const hero = state.hero;
  if (hero.level >= LEVEL_CAP) return 0;
  hero.exp += rawAmount * expMultiplier(hero);
  let gained = 0;
  while (hero.level < LEVEL_CAP && hero.exp >= expForLevel(hero.level)) {
    hero.exp -= expForLevel(hero.level);
    hero.level += 1;
    hero.statPoints += STAT_POINTS_PER_LEVEL;
    hero.stats[CLASSES[hero.classId].mainStat] += 1;
    gained += 1;
  }
  if (hero.level >= LEVEL_CAP) hero.exp = 0;
  if (gained > 0) hero.hp = derivedStats(hero).maxHp;
  return gained;
}

/** Grants woodcutting skill EXP. Returns the number of skill levels gained. */
export function grantSkillExp(state: GameState, amount: number): number {
  const skill = state.skills.woodcutting;
  if (skill.level >= SKILL_LEVEL_CAP) return 0;
  skill.exp += amount;
  let gained = 0;
  while (skill.level < SKILL_LEVEL_CAP && skill.exp >= skillExpForLevel(skill.level)) {
    skill.exp -= skillExpForLevel(skill.level);
    skill.level += 1;
    gained += 1;
  }
  if (skill.level >= SKILL_LEVEL_CAP) skill.exp = 0;
  return gained;
}

export function spendStatPoint(state: GameState, stat: StatKey): boolean {
  const hero = state.hero;
  if (hero.statPoints <= 0) return false;
  const before = derivedStats(hero).maxHp;
  hero.statPoints -= 1;
  hero.stats[stat] += 1;
  // Keep the HP bar proportional when VIT raises max HP.
  hero.hp += derivedStats(hero).maxHp - before;
  return true;
}

/** Spends all free points: 2 of 3 into the class main stat, 1 into VIT. */
export function autoDistribute(state: GameState): void {
  const main = CLASSES[state.hero.classId].mainStat;
  let i = 0;
  while (state.hero.statPoints > 0) {
    spendStatPoint(state, i % 3 === 2 ? 'vit' : main);
    i += 1;
  }
}
