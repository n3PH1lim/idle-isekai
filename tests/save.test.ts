import { describe, expect, it } from 'vitest';
import { deserialize, exportSave, importSave, loadGame, saveGame, type StorageLike } from '../src/game/save';
import { newGame } from './helpers';

function memoryStorage(): StorageLike {
  const m = new Map<string, string>();
  return {
    getItem: (k) => m.get(k) ?? null,
    setItem: (k, v) => void m.set(k, v),
    removeItem: (k) => void m.delete(k),
  };
}

describe('save', () => {
  it('round-trips through storage', () => {
    const s = memoryStorage();
    const g = newGame({ name: 'Ünïcode ✨' });
    g.gold = 42;
    saveGame(g, s, 123);
    const loaded = loadGame(s)!;
    expect(loaded.gold).toBe(42);
    expect(loaded.lastSeen).toBe(123);
  });

  it('round-trips through export text', () => {
    const g = newGame({ name: 'Ünïcode ✨' });
    expect(importSave(exportSave(g))?.hero.name).toBe('Ünïcode ✨');
  });

  it('rejects garbage and future versions', () => {
    expect(deserialize('nope')).toBeNull();
    expect(deserialize('{}')).toBeNull();
    expect(importSave('%%%')).toBeNull();
    const g = newGame();
    g.version = 999;
    expect(deserialize(JSON.stringify(g))).toBeNull();
  });
});
