import { describe, expect, it } from 'vitest';
import { applyOfflineProgress, estimateCombat } from '../src/game/offline';
import { setActivity } from '../src/game/sim';
import { OFFLINE_CAP_SECONDS } from '../src/game/data';
import { newGame, seededRng } from './helpers';

const HOUR = 3600 * 1000;

describe('offline progress', () => {
  it('ignores short gaps and clock rollbacks', () => {
    const g = newGame({}, 1_000_000);
    expect(applyOfflineProgress(g, 1_000_000 + 5000, seededRng())).toBeNull();
    expect(applyOfflineProgress(g, 0, seededRng())).toBeNull();
    expect(g.inventory.pineLog).toBeUndefined();
  });

  it('credits woodcutting for one hour', () => {
    const g = newGame();
    const r = applyOfflineProgress(g, HOUR, seededRng())!;
    expect(r.credited).toBe(3600);
    expect(r.items.pineLog).toBe(200); // storage cap reached
    expect(r.storageFull).toBe(true);
    expect(r.skillLevel.to).toBeGreaterThan(5);
  });

  it('caps offline time at 8 hours', () => {
    const g = newGame();
    const r = applyOfflineProgress(g, 48 * HOUR, seededRng())!;
    expect(r.credited).toBe(OFFLINE_CAP_SECONDS);
    expect(g.lastSeen).toBe(48 * HOUR);
  });

  it('credits combat rewards with a reasonable rate', () => {
    const g = newGame();
    setActivity(g, 'combat');
    const est = estimateCombat(g);
    expect(est.wavesPerSecond).toBeGreaterThan(0.05);
    const r = applyOfflineProgress(g, HOUR, seededRng())!;
    expect(r.kills).toBeGreaterThan(100);
    expect(r.gold).toBeGreaterThan(0);
    expect(r.heroLevel.to).toBeGreaterThan(r.heroLevel.from);
  });
});
