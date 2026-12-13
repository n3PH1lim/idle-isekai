import {
  CLASSES,
  type ClassId,
  type EnemyId,
  type ItemId,
  type OriginId,
  type Stats,
  type TreeId,
  type ZoneId,
} from './data';
import { derivedStats } from './stats';

export const SAVE_VERSION = 1;

export type Activity = 'woodcutting' | 'combat';

export interface Look {
  body: number;
  hair: number;
  skin: number;
}

export interface Hero {
  name: string;
  classId: ClassId;
  originId: OriginId;
  look: Look;
  level: number;
  exp: number;
  statPoints: number;
  stats: Stats;
  hp: number;
}

export interface SkillState {
  level: number;
  exp: number;
}

export interface EnemyInstance {
  uid: number;
  id: EnemyId;
  hp: number;
  maxHp: number;
  attackTimer: number;
}

export interface CombatState {
  zoneId: ZoneId;
  enemies: EnemyInstance[];
  /** Waves cleared since the last boss. */
  wavesCleared: number;
  heroAttackTimer: number;
  abilityTimer: number;
  /** > 0 while the hero recovers from a defeat. */
  respawnTimer: number;
  /** > 0 while waiting for the next wave. */
  waveTimer: number;
  nextUid: number;
}

export interface GameState {
  version: number;
  createdAt: number;
  lastSeen: number;
  hero: Hero;
  activity: Activity;
  skills: { woodcutting: SkillState };
  gather: { tree: TreeId; progress: number };
  combat: CombatState;
  gold: number;
  inventory: Partial<Record<ItemId, number>>;
  totals: { kills: number; bossKills: number; deaths: number; logs: number };
}

export interface NewHeroInput {
  name: string;
  classId: ClassId;
  originId: OriginId;
  look: Look;
}

export function createGame(input: NewHeroInput, now: number): GameState {
  const cls = CLASSES[input.classId];
  const state: GameState = {
    version: SAVE_VERSION,
    createdAt: now,
    lastSeen: now,
    hero: {
      name: input.name,
      classId: input.classId,
      originId: input.originId,
      look: { ...input.look },
      level: 1,
      exp: 0,
      statPoints: 0,
      stats: { ...cls.baseStats },
      hp: 1,
    },
    activity: 'woodcutting',
    skills: { woodcutting: { level: 1, exp: 0 } },
    gather: { tree: 'pine', progress: 0 },
    combat: {
      zoneId: 'meadow',
      enemies: [],
      wavesCleared: 0,
      heroAttackTimer: 0,
      abilityTimer: 0,
      respawnTimer: 0,
      waveTimer: 0,
      nextUid: 1,
    },
    gold: 0,
    inventory: {},
    totals: { kills: 0, bossKills: 0, deaths: 0, logs: 0 },
  };
  state.hero.hp = derivedStats(state.hero).maxHp;
  return state;
}
