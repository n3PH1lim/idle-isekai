// Isometric helpers: tile coordinates (x, y) <-> screen pixels.

export const TILE_W = 64;
export const TILE_H = 32;

export interface Point {
  x: number;
  y: number;
}

/** Screen position of the center of tile (x, y). Works with fractional tiles. */
export function isoToScreen(x: number, y: number): Point {
  return { x: ((x - y) * TILE_W) / 2, y: ((x + y) * TILE_H) / 2 };
}

/** Draw order for an object standing on tile (x, y): further down = in front. */
export function depth(x: number, y: number): number {
  return Math.round((x + y) * 100);
}

/** Shades a 0xRRGGBB color: factor < 1 darkens, > 1 lightens. */
export function shade(color: number, factor: number): number {
  const r = Math.min(255, Math.round(((color >> 16) & 0xff) * factor));
  const g = Math.min(255, Math.round(((color >> 8) & 0xff) * factor));
  const b = Math.min(255, Math.round((color & 0xff) * factor));
  return (r << 16) | (g << 8) | b;
}
