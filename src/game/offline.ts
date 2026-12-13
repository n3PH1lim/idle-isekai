// Offline progress: computed in one go when the game is opened again,
// instead of simulating every tick (see GAME_DESIGN.md section 5).

import { COMBAT, ENEMIES, OFFLINE_CAP_SECONDS, ZONES, type ItemId } from './data';
import { grantHeroExp } from './progression';
import type { Rng } from './sim';
import { completeChop } from './sim';
import type { GameState } from './state';
import { addItem, derivedStats, woodcuttingDuration } from './stats';

export interface OfflineReport {
  /** Real time away, in seconds. */
  elapsed: number;
  /** Time that was actually credited (capped). */
  credited: number;
  activity: GameState['activity'];
  items: Partial<Record<ItemId, number>>;
  gold: number;
  kills: number;
  deaths: number;
  heroLevel: { from: number; to: number };
  skillLevel: { from: number; to: number };
  storageFull: boolean;
}

/** Ignore anything shorter than this (no dialog for a quick app switch). */
export const MIN_OFFLINE_SECONDS = 30;

export function applyOfflineProgress(state: GameState, now: number, rng: Rng): OfflineReport | null {
  const elapsed = (now - state.lastSeen) / 1000;
  state.lastSeen = now;
  // Negative jumps (clock set back) or tiny gaps give nothing.
  if (!Number.isFinite(elapsed) || elapsed < MIN_OFFLINE_SECONDS) return null;

  const credited = Math.min(elapsed, OFFLINE_CAP_SECONDS);
  const report: OfflineReport = {
    elapsed,
    credited,
    activity: state.activity,
    items: {},
    gold: 0,
    kills: 0,
    deaths: 0,
    heroLevel: { from: state.hero.level, to: state.hero.level },
    skillLevel: { from: state.skills.woodcutting.level, to: state.skills.woodcutting.level },
    storageFull: false,
  };

  if (state.activity === 'woodcutting') offlineWoodcutting(state, credited, report);
  else offlineCombat(state, credited, rng, report);

  // A fresh start after the break: full HP, no half-finished fight.
  state.combat.enemies = [];
  state.combat.respawnTimer = 0;
  state.combat.waveTimer = COMBAT.waveDelay;
  state.hero.hp = derivedStats(state.hero).maxHp;

  report.heroLevel.to = state.hero.level;
  report.skillLevel.to = state.skills.woodcutting.level;
  return report;
}

function offlineWoodcutting(state: GameState, seconds: number, report: OfflineReport): void {
  let remaining = state.gather.progress + seconds;
  let duration = woodcuttingDuration(state);
  while (remaining >= duration) {
    remaining -= duration;
    const r = completeChop(state);
    if (r.added > 0) report.items[r.item] = (report.items[r.item] ?? 0) + r.added;
    else report.storageFull = true;
    duration = woodcuttingDuration(state);
  }
  state.gather.progress = remaining;
}

/** Rounds x down or up at random so that the expected value stays x. */
function stochasticRound(x: number, rng: Rng): number {
  const f = Math.floor(x);
  return f + (rng() < x - f ? 1 : 0);
}

export interface CombatEstimate {
  wavesPerSecond: number;
  deathsPerSecond: number;
}

/**
 * Expected-value model of endless regular waves in a zone (bosses are not
 * fought offline). Used for offline progress and handy for balancing.
 */
export function estimateCombat(state: GameState): CombatEstimate {
  const zone = ZONES[state.combat.zoneId];
  const d = derivedStats(state.hero);
  const enemies = zone.enemies.map((id) => ENEMIES[id]);
  const avg = (f: (e: (typeof enemies)[number]) => number) =>
    enemies.reduce((sum, e) => sum + f(e), 0) / enemies.length;

  const avgWaveSize = 2; // 1-3 enemies, uniform
  const critFactor = 1 + d.critChance * (COMBAT.critMultiplier - 1);
  const heroHit = avg((e) => Math.max(1, d.atk - e.def * 0.5)) * critFactor;
  // The ability replaces a normal hit every cooldown; roughly +1 hit of value.
  const heroDps = heroHit / d.attackInterval + heroHit / COMBAT.abilityCooldown;
  const killTime = (avgWaveSize * avg((e) => e.hp)) / heroDps;
  const waveTime = killTime + COMBAT.waveDelay;

  // Enemies die one after another, so on average ~1.5 are alive, minus the delay before their first hit.
  const enemyDps = avg((e) => Math.max(1, e.atk - d.def * 0.5) / e.interval);
  const netLossPerWave = 1.1 * enemyDps * killTime - d.hpRegen * waveTime;

  if (netLossPerWave <= 0) return { wavesPerSecond: 1 / waveTime, deathsPerSecond: 0 };
  const wavesPerLife = d.maxHp / netLossPerWave;
  const cycle = wavesPerLife * waveTime + COMBAT.respawnSeconds;
  return { wavesPerSecond: wavesPerLife / cycle, deathsPerSecond: 1 / cycle };
}

function offlineCombat(state: GameState, seconds: number, rng: Rng, report: OfflineReport): void {
  const zone = ZONES[state.combat.zoneId];
  const enemies = zone.enemies.map((id) => ENEMIES[id]);
  const chunk = 60;
  let deaths = 0;
  let kills = 0;
  for (let t = 0; t < seconds; t += chunk) {
    const span = Math.min(chunk, seconds - t);
    const est = estimateCombat(state);
    const waves = est.wavesPerSecond * span * COMBAT.offlineEfficiency;
    deaths += est.deathsPerSecond * span;
    // Expected kills per enemy type (uniform mix, 2 per wave).
    const perType = (waves * 2) / enemies.length;
    let exp = 0;
    for (const e of enemies) {
      const n = stochasticRound(perType, rng);
      kills += n;
      exp += n * e.exp;
      state.gold += n * e.gold;
      report.gold += n * e.gold;
      const drops = stochasticRound(n * e.drop.chance, rng);
      const added = addItem(state, e.drop.item, drops);
      if (added < drops) report.storageFull = true;
      if (added > 0) report.items[e.drop.item] = (report.items[e.drop.item] ?? 0) + added;
    }
    grantHeroExp(state, exp);
  }
  report.kills = kills;
  report.deaths = Math.round(deaths);
  state.totals.kills += kills;
  state.totals.deaths += report.deaths;
}
