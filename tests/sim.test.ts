import { describe, expect, it } from 'vitest';
import { setActivity, tick, type GameEvent } from '../src/game/sim';
import { STORAGE_CAP } from '../src/game/data';
import { newGame, seededRng } from './helpers';

function run(g: ReturnType<typeof newGame>, seconds: number, seed = 1): GameEvent[] {
  const ctx = { rng: seededRng(seed), events: [] as GameEvent[] };
  for (let t = 0; t < seconds; t += 0.1) tick(g, 0.1, ctx);
  return ctx.events;
}

describe('woodcutting', () => {
  it('produces one pine log every 4 seconds at level 1', () => {
    const g = newGame();
    run(g, 40.05);
    expect(g.inventory.pineLog).toBeGreaterThanOrEqual(10);
    expect(g.skills.woodcutting.level).toBeGreaterThan(1);
  });

  it('respects the storage cap but keeps giving skill EXP', () => {
    const g = newGame();
    g.inventory.pineLog = STORAGE_CAP;
    const before = g.skills.woodcutting.exp;
    run(g, 5);
    expect(g.inventory.pineLog).toBe(STORAGE_CAP);
    expect(g.skills.woodcutting.exp).toBeGreaterThan(before);
  });
});

describe('auto-battle', () => {
  for (const classId of ['warrior', 'ranger', 'mage'] as const) {
    it(`${classId} makes progress in the meadow`, () => {
      const g = newGame({ classId, originId: 'gamer' });
      setActivity(g, 'combat');
      const events = run(g, 600);
      expect(g.totals.kills).toBeGreaterThan(40);
      expect(g.hero.level).toBeGreaterThanOrEqual(3);
      expect(g.gold).toBeGreaterThan(0);
      expect(events.some((e) => e.type === 'ability')).toBe(true);
    });
  }

  it('spawns the boss after 10 cleared waves', () => {
    const g = newGame();
    setActivity(g, 'combat');
    g.combat.wavesCleared = 10;
    run(g, 2);
    expect(g.combat.enemies.map((e) => e.id)).toEqual(['kingSlime']);
  });

  it('revives the hero after a defeat', () => {
    const g = newGame();
    setActivity(g, 'combat');
    g.hero.hp = 1;
    const events = run(g, 20);
    expect(events.some((e) => e.type === 'heroDied')).toBe(true);
    expect(events.some((e) => e.type === 'heroRevived')).toBe(true);
  });
});
