// Static game data: classes, origins, enemies, zones, resources.
// Numbers follow docs/GAME_DESIGN.md (v0.1). Tweak balancing here.

export type StatKey = 'str' | 'dex' | 'int' | 'vit';
export type Stats = Record<StatKey, number>;

export type ClassId = 'warrior' | 'ranger' | 'mage';
export type OriginId = 'officeWorker' | 'athlete' | 'gamer';

export interface ClassDef {
  id: ClassId;
  name: string;
  description: string;
  baseStats: Stats;
  mainStat: Exclude<StatKey, 'vit'>;
  weapon: string;
  /** Starting weapon damage (no equipment system in the prototype yet). */
  weaponDamage: number;
  ability: { name: string; description: string };
  color: number;
}

export const CLASSES: Record<ClassId, ClassDef> = {
  warrior: {
    id: 'warrior',
    name: 'Warrior',
    description: 'Sturdy melee fighter.',
    baseStats: { str: 6, dex: 3, int: 2, vit: 5 },
    mainStat: 'str',
    weapon: 'Sword',
    weaponDamage: 3,
    ability: { name: 'Whirlwind', description: 'Hits all enemies for 120% damage.' },
    color: 0xb5452f,
  },
  ranger: {
    id: 'ranger',
    name: 'Ranger',
    description: 'Fast, lands critical hits.',
    baseStats: { str: 3, dex: 6, int: 3, vit: 4 },
    mainStat: 'dex',
    weapon: 'Bow',
    weaponDamage: 3,
    ability: { name: 'Double Shot', description: 'Two hits for 80% damage each.' },
    color: 0x3f8a3a,
  },
  mage: {
    id: 'mage',
    name: 'Mage',
    description: 'High damage, fragile.',
    baseStats: { str: 2, dex: 3, int: 7, vit: 4 },
    mainStat: 'int',
    weapon: 'Staff',
    weaponDamage: 3,
    ability: { name: 'Fireball', description: '200% damage to one target.' },
    color: 0x4a4fb5,
  },
};

export interface OriginDef {
  id: OriginId;
  name: string;
  bonus: string;
  flavor: string;
}

export const ORIGINS: Record<OriginId, OriginDef> = {
  officeWorker: {
    id: 'officeWorker',
    name: 'Office Worker',
    bonus: '+10% gathering speed',
    flavor: 'Spreadsheet efficiency, now applied to trees.',
  },
  athlete: {
    id: 'athlete',
    name: 'Athlete',
    bonus: '+10% max HP',
    flavor: 'Never skipped leg day. Not even in the afterlife.',
  },
  gamer: {
    id: 'gamer',
    name: 'Gamer',
    bonus: '+10% EXP',
    flavor: 'Finally, a world with a proper EXP bar.',
  },
};

export const ORIGIN_BONUS = {
  gatherSpeed: 0.1,
  maxHp: 0.1,
  exp: 0.1,
} as const;

export const LOOKS = {
  bodyTypes: ['Slim', 'Broad'],
  hairColors: [0x2b2118, 0xd9a441, 0xb83a2c, 0x8fa6d9],
  skinTones: [0xf3d2b3, 0xd6a27a, 0x8d5a3b],
} as const;

export type ItemId =
  | 'pineLog'
  | 'oakLog'
  | 'mapleLog'
  | 'slimeGel'
  | 'ratPelt'
  | 'kingSlimeCore';

export interface ItemDef {
  id: ItemId;
  name: string;
  sellPrice: number;
}

export const ITEMS: Record<ItemId, ItemDef> = {
  pineLog: { id: 'pineLog', name: 'Pine Log', sellPrice: 1 },
  oakLog: { id: 'oakLog', name: 'Oak Log', sellPrice: 3 },
  mapleLog: { id: 'mapleLog', name: 'Maple Log', sellPrice: 8 },
  slimeGel: { id: 'slimeGel', name: 'Slime Gel', sellPrice: 2 },
  ratPelt: { id: 'ratPelt', name: 'Rat Pelt', sellPrice: 3 },
  kingSlimeCore: { id: 'kingSlimeCore', name: 'King Slime Core', sellPrice: 25 },
};

/** Storage cap per item type (design: 200 at start, upgradable later). */
export const STORAGE_CAP = 200;

export type TreeId = 'pine' | 'oak' | 'maple';

export interface TreeDef {
  id: TreeId;
  name: string;
  requiredLevel: number;
  item: ItemId;
  skillExp: number;
}

export const TREES: TreeDef[] = [
  { id: 'pine', name: 'Pine', requiredLevel: 1, item: 'pineLog', skillExp: 5 },
  { id: 'oak', name: 'Oak', requiredLevel: 10, item: 'oakLog', skillExp: 12 },
  { id: 'maple', name: 'Maple', requiredLevel: 25, item: 'mapleLog', skillExp: 25 },
];

export const WOODCUTTING_BASE_SECONDS = 4;
/** Share of skill EXP the hero also receives as character EXP. */
export const GATHER_HERO_EXP_SHARE = 0.1;

export type EnemyId = 'slime' | 'giantRat' | 'kingSlime';

export interface EnemyDef {
  id: EnemyId;
  name: string;
  hp: number;
  atk: number;
  def: number;
  /** Seconds between attacks. */
  interval: number;
  exp: number;
  gold: number;
  drop: { item: ItemId; chance: number };
  boss?: boolean;
}

export const ENEMIES: Record<EnemyId, EnemyDef> = {
  slime: {
    id: 'slime',
    name: 'Slime',
    hp: 22,
    atk: 5,
    def: 0,
    interval: 2.4,
    exp: 8,
    gold: 2,
    drop: { item: 'slimeGel', chance: 0.4 },
  },
  giantRat: {
    id: 'giantRat',
    name: 'Giant Rat',
    hp: 30,
    atk: 7,
    def: 1,
    interval: 1.8,
    exp: 12,
    gold: 3,
    drop: { item: 'ratPelt', chance: 0.35 },
  },
  kingSlime: {
    id: 'kingSlime',
    name: 'King Slime',
    hp: 260,
    atk: 13,
    def: 3,
    interval: 2.2,
    exp: 150,
    gold: 60,
    drop: { item: 'kingSlimeCore', chance: 1 },
    boss: true,
  },
};

export type ZoneId = 'meadow';

export interface ZoneDef {
  id: ZoneId;
  name: string;
  recommendedLevel: string;
  enemies: EnemyId[];
  boss: EnemyId;
  wavesForBoss: number;
}

export const ZONES: Record<ZoneId, ZoneDef> = {
  meadow: {
    id: 'meadow',
    name: 'Village Meadow',
    recommendedLevel: '1-5',
    enemies: ['slime', 'giantRat'],
    boss: 'kingSlime',
    wavesForBoss: 10,
  },
};

export const COMBAT = {
  abilityCooldown: 8,
  respawnSeconds: 10,
  waveDelay: 1.2,
  critMultiplier: 1.5,
  /** Offline combat yields this share of the estimated online rate. */
  offlineEfficiency: 0.7,
} as const;

export const LEVEL_CAP = 20;
export const STAT_POINTS_PER_LEVEL = 3;
export const SKILL_LEVEL_CAP = 99;
export const OFFLINE_CAP_SECONDS = 8 * 60 * 60;
