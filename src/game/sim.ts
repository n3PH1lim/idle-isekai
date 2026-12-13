// Real-time simulation. Pure logic: no DOM, no rendering.
// The renderer reads the state and the emitted events to animate things.

import {
  CLASSES,
  COMBAT,
  ENEMIES,
  GATHER_HERO_EXP_SHARE,
  ZONES,
  type EnemyId,
  type ItemId,
} from './data';
import { grantHeroExp, grantSkillExp } from './progression';
import type { Activity, EnemyInstance, GameState } from './state';
import { addItem, derivedStats, treeDef, unlockedTrees, woodcuttingDuration } from './stats';

export type Rng = () => number;

export type GameEvent =
  | { type: 'chop'; item: ItemId; added: number }
  | { type: 'heroAttack'; targetUid: number; damage: number; crit: boolean }
  | { type: 'ability'; name: string; hits: { targetUid: number; damage: number }[] }
  | { type: 'enemyAttack'; uid: number; damage: number }
  | { type: 'enemyDied'; uid: number; id: EnemyId; gold: number; drop?: ItemId }
  | { type: 'waveSpawned'; boss: boolean }
  | { type: 'bossDefeated' }
  | { type: 'heroDied' }
  | { type: 'heroRevived' }
  | { type: 'levelUp'; level: number }
  | { type: 'skillLevelUp'; level: number };

export interface TickContext {
  rng: Rng;
  events: GameEvent[];
}

export function tick(state: GameState, dt: number, ctx: TickContext): void {
  regen(state, dt);
  if (state.activity === 'woodcutting') tickWoodcutting(state, dt, ctx);
  else tickCombat(state, dt, ctx);
}

export function setActivity(state: GameState, activity: Activity): void {
  if (state.activity === activity) return;
  state.activity = activity;
  state.gather.progress = 0;
  const c = state.combat;
  c.enemies = [];
  c.waveTimer = COMBAT.waveDelay;
  c.heroAttackTimer = 0;
}

function regen(state: GameState, dt: number): void {
  const hero = state.hero;
  if (state.combat.respawnTimer > 0) return;
  const d = derivedStats(hero);
  // Faster regen when not fighting.
  const rate = state.activity === 'combat' ? d.hpRegen : d.hpRegen * 5;
  hero.hp = Math.min(d.maxHp, hero.hp + rate * dt);
}

// ---------------------------------------------------------------- gathering

/** Performs one completed chop. Shared by real-time and offline simulation. */
export function completeChop(state: GameState): { item: ItemId; added: number; heroLevels: number; skillLevels: number } {
  const tree = treeDef(state);
  const added = addItem(state, tree.item, 1);
  state.totals.logs += added;
  const skillLevels = grantSkillExp(state, tree.skillExp);
  const heroLevels = grantHeroExp(state, tree.skillExp * GATHER_HERO_EXP_SHARE);
  // Auto-switch to the best tree when a new one unlocks.
  if (skillLevels > 0) {
    const best = unlockedTrees(state).at(-1);
    if (best && best.requiredLevel > tree.requiredLevel) state.gather.tree = best.id;
  }
  return { item: tree.item, added, heroLevels, skillLevels };
}

function tickWoodcutting(state: GameState, dt: number, ctx: TickContext): void {
  state.gather.progress += dt;
  let duration = woodcuttingDuration(state);
  while (state.gather.progress >= duration) {
    state.gather.progress -= duration;
    const r = completeChop(state);
    ctx.events.push({ type: 'chop', item: r.item, added: r.added });
    if (r.skillLevels > 0) ctx.events.push({ type: 'skillLevelUp', level: state.skills.woodcutting.level });
    if (r.heroLevels > 0) ctx.events.push({ type: 'levelUp', level: state.hero.level });
    duration = woodcuttingDuration(state);
  }
}

// ------------------------------------------------------------------- combat

export function rollDamage(atk: number, targetDef: number, rng: Rng, multiplier = 1): number {
  const raw = atk * (0.9 + rng() * 0.2) * multiplier - targetDef * 0.5;
  return Math.max(1, Math.round(raw));
}

function spawnWave(state: GameState, ctx: TickContext): void {
  const c = state.combat;
  const zone = ZONES[c.zoneId];
  const boss = c.wavesCleared >= zone.wavesForBoss;
  const ids: EnemyId[] = boss
    ? [zone.boss]
    : Array.from({ length: 1 + Math.floor(ctx.rng() * 3) }, () =>
        zone.enemies[Math.floor(ctx.rng() * zone.enemies.length)],
      );
  c.enemies = ids.map((id) => {
    const def = ENEMIES[id];
    const e: EnemyInstance = {
      uid: c.nextUid++,
      id,
      hp: def.hp,
      maxHp: def.hp,
      attackTimer: def.interval * (0.6 + ctx.rng() * 0.6),
    };
    return e;
  });
  c.heroAttackTimer = Math.min(c.heroAttackTimer, 0.4);
  ctx.events.push({ type: 'waveSpawned', boss });
}

function damageEnemy(state: GameState, enemy: EnemyInstance, damage: number, ctx: TickContext): void {
  enemy.hp -= damage;
  if (enemy.hp > 0) return;
  const def = ENEMIES[enemy.id];
  state.gold += def.gold;
  state.totals.kills += 1;
  let drop: ItemId | undefined;
  if (ctx.rng() < def.drop.chance && addItem(state, def.drop.item, 1) > 0) drop = def.drop.item;
  ctx.events.push({ type: 'enemyDied', uid: enemy.uid, id: enemy.id, gold: def.gold, drop });
  const levels = grantHeroExp(state, def.exp);
  if (levels > 0) ctx.events.push({ type: 'levelUp', level: state.hero.level });
}

function lowestHpTarget(enemies: EnemyInstance[]): EnemyInstance | undefined {
  let best: EnemyInstance | undefined;
  for (const e of enemies) if (e.hp > 0 && (!best || e.hp < best.hp)) best = e;
  return best;
}

function useAbility(state: GameState, atk: number, ctx: TickContext): void {
  const cls = CLASSES[state.hero.classId];
  const c = state.combat;
  const alive = c.enemies.filter((e) => e.hp > 0);
  if (alive.length === 0) return;
  const hits: { targetUid: number; damage: number }[] = [];
  const hit = (e: EnemyInstance, mult: number) => {
    if (e.hp <= 0) return;
    const dmg = rollDamage(atk, ENEMIES[e.id].def, ctx.rng, mult);
    hits.push({ targetUid: e.uid, damage: dmg });
    damageEnemy(state, e, dmg, ctx);
  };
  if (cls.id === 'warrior') alive.forEach((e) => hit(e, 1.2));
  else if (cls.id === 'ranger') {
    hit(lowestHpTarget(alive)!, 0.8);
    const second = lowestHpTarget(c.enemies);
    if (second) hit(second, 0.8);
  } else hit(lowestHpTarget(alive)!, 2.0);
  ctx.events.push({ type: 'ability', name: cls.ability.name, hits });
}

function tickCombat(state: GameState, dt: number, ctx: TickContext): void {
  const c = state.combat;
  const hero = state.hero;
  const d = derivedStats(hero);

  if (c.respawnTimer > 0) {
    c.respawnTimer -= dt;
    if (c.respawnTimer <= 0) {
      c.respawnTimer = 0;
      hero.hp = d.maxHp;
      c.waveTimer = COMBAT.waveDelay;
      ctx.events.push({ type: 'heroRevived' });
    }
    return;
  }

  if (c.enemies.length === 0) {
    c.waveTimer -= dt;
    if (c.waveTimer <= 0) spawnWave(state, ctx);
    return;
  }

  // Hero attacks.
  c.heroAttackTimer -= dt;
  c.abilityTimer -= dt;
  if (c.abilityTimer <= 0) {
    useAbility(state, d.atk, ctx);
    c.abilityTimer = COMBAT.abilityCooldown;
  } else if (c.heroAttackTimer <= 0) {
    const target = lowestHpTarget(c.enemies);
    if (target) {
      const crit = ctx.rng() < d.critChance;
      const dmg = rollDamage(d.atk, ENEMIES[target.id].def, ctx.rng, crit ? COMBAT.critMultiplier : 1);
      ctx.events.push({ type: 'heroAttack', targetUid: target.uid, damage: dmg, crit });
      damageEnemy(state, target, dmg, ctx);
    }
    c.heroAttackTimer = d.attackInterval;
  }

  // Enemies attack.
  for (const e of c.enemies) {
    if (e.hp <= 0) continue;
    e.attackTimer -= dt;
    if (e.attackTimer <= 0) {
      const def = ENEMIES[e.id];
      e.attackTimer += def.interval;
      const dmg = rollDamage(def.atk, d.def, ctx.rng);
      hero.hp -= dmg;
      ctx.events.push({ type: 'enemyAttack', uid: e.uid, damage: dmg });
      if (hero.hp <= 0) {
        hero.hp = 0;
        // Lost to the boss: farm another set of waves before the rematch.
        if (c.wavesCleared >= ZONES[c.zoneId].wavesForBoss) c.wavesCleared = 0;
        c.enemies = [];
        c.respawnTimer = COMBAT.respawnSeconds;
        state.totals.deaths += 1;
        ctx.events.push({ type: 'heroDied' });
        return;
      }
    }
  }

  // Wave cleared?
  c.enemies = c.enemies.filter((e) => e.hp > 0);
  if (c.enemies.length === 0) {
    const zone = ZONES[c.zoneId];
    if (c.wavesCleared >= zone.wavesForBoss) {
      c.wavesCleared = 0;
      state.totals.bossKills += 1;
      ctx.events.push({ type: 'bossDefeated' });
    } else {
      c.wavesCleared += 1;
    }
    c.waveTimer = COMBAT.waveDelay;
  }
}
