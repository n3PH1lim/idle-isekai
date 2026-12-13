import { createGame, type GameState, type NewHeroInput } from '../src/game/state';

/** Small deterministic PRNG (mulberry32) for reproducible tests. */
export function seededRng(seed = 1): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function newGame(overrides: Partial<NewHeroInput> = {}, now = 0): GameState {
  return createGame(
    {
      name: 'Tester',
      classId: 'warrior',
      originId: 'athlete',
      look: { body: 0, hair: 0, skin: 0 },
      ...overrides,
    },
    now,
  );
}
