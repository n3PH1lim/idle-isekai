import { describe, expect, it } from 'vitest';
import { derivedStats, expForLevel, skillExpForLevel, woodcuttingDuration } from '../src/game/stats';
import { autoDistribute, grantHeroExp, spendStatPoint } from '../src/game/progression';
import { newGame } from './helpers';

describe('formulas from the design doc', () => {
  it('EXP curve matches the documented examples', () => {
    expect(expForLevel(1)).toBe(50);
    expect(expForLevel(5)).toBe(657);
    expect(expForLevel(10)).toBe(1991);
    expect(expForLevel(20)).toBe(6034);
    expect(skillExpForLevel(1)).toBe(25);
  });

  it('derives warrior stats at level 1', () => {
    const g = newGame({ originId: 'gamer' });
    const d = derivedStats(g.hero);
    expect(d.maxHp).toBe(50 + 5 * 10 + 5);
    expect(d.atk).toBe(3 + 6 * 1.5);
    expect(d.def).toBe(2.5);
    expect(d.attackInterval).toBeCloseTo(1.94);
    expect(d.critChance).toBeCloseTo(0.065);
  });

  it('applies origin bonuses', () => {
    expect(derivedStats(newGame({ originId: 'athlete' }).hero).maxHp).toBe(Math.round(105 * 1.1));
    const office = newGame({ originId: 'officeWorker' });
    expect(woodcuttingDuration(office)).toBeCloseTo(4 / 1.1);
    const gamer = newGame({ originId: 'gamer' });
    grantHeroExp(gamer, 10);
    expect(gamer.hero.exp).toBeCloseTo(11);
  });
});

describe('progression', () => {
  it('levels up, grants stat points and +1 main stat', () => {
    const g = newGame({ originId: 'athlete' });
    const levels = grantHeroExp(g, expForLevel(1) + expForLevel(2));
    expect(levels).toBe(2);
    expect(g.hero.level).toBe(3);
    expect(g.hero.statPoints).toBe(6);
    expect(g.hero.stats.str).toBe(8);
  });

  it('caps at level 20', () => {
    const g = newGame();
    grantHeroExp(g, 1e9);
    expect(g.hero.level).toBe(20);
    expect(g.hero.exp).toBe(0);
  });

  it('spends and auto-distributes points', () => {
    const g = newGame();
    g.hero.statPoints = 4;
    expect(spendStatPoint(g, 'dex')).toBe(true);
    autoDistribute(g);
    expect(g.hero.statPoints).toBe(0);
    expect(g.hero.stats).toEqual({ str: 8, dex: 4, int: 2, vit: 6 });
  });
});
