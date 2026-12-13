// Local save: versioned JSON in localStorage, plus text export/import.

import { SAVE_VERSION, type GameState } from './state';

export const SAVE_KEY = 'idle-isekai/save';

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export function serialize(state: GameState): string {
  return JSON.stringify(state);
}

/** Parses and migrates a save. Returns null if it is not a usable save. */
export function deserialize(json: string): GameState | null {
  let data: unknown;
  try {
    data = JSON.parse(json);
  } catch {
    return null;
  }
  if (!data || typeof data !== 'object') return null;
  const s = data as Partial<GameState>;
  if (typeof s.version !== 'number' || !s.hero || !s.skills || !s.combat) return null;
  if (s.version > SAVE_VERSION) return null;
  return migrate(s as GameState);
}

/** Upgrades older save versions step by step. */
function migrate(state: GameState): GameState {
  // Version 1 is the first format; add `if (state.version === 1) {...}` steps here.
  state.version = SAVE_VERSION;
  return state;
}

export function saveGame(state: GameState, storage: StorageLike, now = Date.now()): void {
  state.lastSeen = now;
  storage.setItem(SAVE_KEY, serialize(state));
}

export function loadGame(storage: StorageLike): GameState | null {
  const raw = storage.getItem(SAVE_KEY);
  return raw ? deserialize(raw) : null;
}

export function clearSave(storage: StorageLike): void {
  storage.removeItem(SAVE_KEY);
}

/** Save as a copy-pasteable text (base64 of UTF-8 JSON). */
export function exportSave(state: GameState): string {
  const bytes = new TextEncoder().encode(serialize(state));
  let bin = '';
  bytes.forEach((b) => (bin += String.fromCharCode(b)));
  return btoa(bin);
}

export function importSave(text: string): GameState | null {
  try {
    const bin = atob(text.trim());
    const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
    return deserialize(new TextDecoder().decode(bytes));
  } catch {
    return null;
  }
}
