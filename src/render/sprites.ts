// Placeholder art drawn with vector shapes (no image assets needed).
// Each factory returns a Container whose origin (0, 0) is the point where the
// object touches the ground. Swap these for real sprites later.

import { Container, Graphics } from 'pixi.js';
import { CLASSES, LOOKS, type ClassId, type EnemyId } from '../game/data';
import type { Look } from '../game/state';
import { shade, TILE_H, TILE_W } from './iso';

function shadow(rx: number, ry: number): Graphics {
  return new Graphics().ellipse(0, 0, rx, ry).fill({ color: 0x000000, alpha: 0.22 });
}

// ------------------------------------------------------------------ scenery

export function createTree(kind: 'pine' | 'round', scale = 1): Container {
  const c = new Container();
  c.addChild(shadow(18, 8));
  const g = new Graphics();
  g.rect(-3, -16, 6, 16).fill(0x6b4423);
  if (kind === 'pine') {
    const greens = [0x2f6b3a, 0x377a43, 0x40894c];
    for (let i = 0; i < 3; i++) {
      const base = -12 - i * 14;
      const w = 22 - i * 5;
      g.poly([-w, base, 0, base - 26, w, base]).fill(greens[i]);
      g.poly([0, base, 0, base - 26, w, base]).fill(shade(greens[i], 0.82));
    }
  } else {
    g.circle(0, -34, 18).fill(0x4f9a46);
    g.circle(-9, -26, 12).fill(0x468c3e);
    g.circle(9, -27, 12).fill(0x3e7f37);
    g.circle(-4, -42, 9).fill(0x5fab55);
  }
  c.addChild(g);
  c.scale.set(scale);
  return c;
}

export function createStump(): Container {
  const c = new Container();
  c.addChild(shadow(10, 4));
  const g = new Graphics();
  g.rect(-7, -8, 14, 8).fill(0x7a5230);
  g.ellipse(0, -8, 7, 3.5).fill(0xc9a26b);
  c.addChild(g);
  return c;
}

/** Isometric box with a gabled roof, footprint in tiles. */
export function createHouse(wallColor: number, roofColor: number, w = 2, d = 2, h = 34): Container {
  const c = new Container();
  const hw = (w * TILE_W) / 2;
  const hd = (d * TILE_W) / 2;
  const qw = (w * TILE_H) / 2;
  const qd = (d * TILE_H) / 2;
  // Corner points of the footprint relative to the front-bottom corner (0, 0).
  const left = { x: -hd, y: -qd };
  const right = { x: hw, y: -qw };
  const back = { x: hw - hd, y: -qw - qd };
  const g = new Graphics();
  g.poly([left.x, left.y, 0, 0, right.x, right.y, back.x, back.y]).fill({ color: 0x000000, alpha: 0.2 });
  // Left wall.
  g.poly([left.x, left.y, 0, 0, 0, -h, left.x, left.y - h]).fill(shade(wallColor, 0.85));
  // Right wall.
  g.poly([0, 0, right.x, right.y, right.x, right.y - h, 0, -h]).fill(wallColor);
  // Door and window.
  g.poly([-hd * 0.55, -qd * 0.55, -hd * 0.3, -qd * 0.3, -hd * 0.3, -qd * 0.3 - 20, -hd * 0.55, -qd * 0.55 - 20]).fill(0x5a3a1e);
  g.poly([hw * 0.35, -qw * 0.35 - 12, hw * 0.65, -qw * 0.65 - 12, hw * 0.65, -qw * 0.65 - 24, hw * 0.35, -qw * 0.35 - 24]).fill(0x9fd3ff);
  // Gabled roof along the right axis.
  const rh = 24;
  const midL = { x: left.x / 2, y: left.y / 2 - h - rh };
  const midB = { x: (back.x + right.x) / 2, y: (back.y + right.y) / 2 - h - rh };
  g.poly([0, -h, right.x, right.y - h, midB.x, midB.y, midL.x, midL.y]).fill(roofColor);
  g.poly([left.x, left.y - h, 0, -h, midL.x, midL.y]).fill(shade(roofColor, 0.7));
  g.poly([left.x, left.y - h, midL.x, midL.y, midB.x, midB.y, back.x, back.y - h]).fill(shade(roofColor, 0.85));
  c.addChild(g);
  return c;
}

export function createWell(): Container {
  const c = new Container();
  c.addChild(shadow(16, 7));
  const g = new Graphics();
  g.ellipse(0, -10, 14, 7).fill(0x8a8a8a);
  g.rect(-14, -10, 28, 10).fill(0x7a7a7a);
  g.ellipse(0, 0, 14, 7).fill(0x7a7a7a);
  g.ellipse(0, -10, 10, 5).fill(0x2a4a6a);
  g.rect(-12, -34, 3, 24).fill(0x6b4423);
  g.rect(9, -34, 3, 24).fill(0x6b4423);
  g.poly([-16, -32, 0, -42, 16, -32]).fill(0xa2412f);
  c.addChild(g);
  return c;
}

export function createRock(): Container {
  const c = new Container();
  c.addChild(shadow(10, 4));
  c.addChild(new Graphics().poly([-9, 0, -7, -8, 1, -11, 9, -5, 8, 0]).fill(0x9a9a9a).poly([1, -11, 9, -5, 8, 0, 2, 0]).fill(0x828282));
  return c;
}

// --------------------------------------------------------------------- hero

export type HeroTool = 'weapon' | 'axe';

function drawWeapon(g: Graphics, classId: ClassId): void {
  g.clear();
  if (classId === 'warrior') {
    g.rect(-1.5, -22, 3, 18).fill(0xd8dde3);
    g.rect(-5, -5, 10, 2.5).fill(0x8a6a2a);
    g.rect(-1.5, -3, 3, 5).fill(0x5a3a1e);
  } else if (classId === 'ranger') {
    // Held upright in front of the hero.
    g.arc(-8, -4, 14, -1.1, 1.1).stroke({ width: 2.5, color: 0x8a5a2a });
    g.moveTo(-1.7, -16.5).lineTo(-1.7, 8.5).stroke({ width: 1, color: 0xeeeeee });
  } else {
    g.rect(-1.5, -26, 3, 30).fill(0x7a5230);
    g.circle(0, -28, 4.5).fill(0x7fd0ff);
    g.circle(-1, -29, 1.8).fill(0xffffff);
  }
}

function drawAxe(g: Graphics): void {
  g.clear();
  g.rect(-1.5, -20, 3, 22).fill(0x7a5230);
  g.poly([1, -20, 9, -23, 9, -11, 1, -14]).fill(0xb8bec6);
}

export class HeroView extends Container {
  private body = new Graphics();
  private toolPivot = new Container();
  private tool = new Graphics();
  private classId: ClassId;
  private swingT = 0;
  private bobT = 0;
  walking = false;
  lying = false;

  constructor(classId: ClassId, look: Look) {
    super();
    this.classId = classId;
    this.addChild(shadow(13, 5.5));
    const inner = new Container();
    inner.addChild(this.body, this.toolPivot);
    this.toolPivot.addChild(this.tool);
    this.addChild(inner);
    this.drawBody(look);
    this.setTool('weapon');
  }

  private drawBody(look: Look): void {
    const cls = CLASSES[this.classId];
    const skin = LOOKS.skinTones[look.skin] ?? LOOKS.skinTones[0];
    const hair = LOOKS.hairColors[look.hair] ?? LOOKS.hairColors[0];
    const bw = look.body === 1 ? 18 : 14;
    const g = this.body;
    g.clear();
    g.roundRect(-6, -15, 5, 15, 2).fill(0x3a3a4a);
    g.roundRect(1, -15, 5, 15, 2).fill(0x34343f);
    g.roundRect(-bw / 2, -33, bw, 20, 5).fill(cls.color);
    g.rect(-bw / 2, -17, bw, 3).fill(0x4a3420);
    g.circle(0, -42, 9.5).fill(hair);
    g.circle(1, -40, 8).fill(skin);
    g.ellipse(0, -47, 9, 4.5).fill(hair);
    g.circle(4, -40, 1.3).fill(0x222222);
    g.circle(7.5, -40, 1.3).fill(0x222222);
    if (this.classId === 'mage') {
      g.poly([-12, -46, 12, -46, 2, -66]).fill(cls.color);
      g.rect(-12, -48, 24, 3).fill(shade(cls.color, 0.7));
    }
    this.toolPivot.position.set(bw / 2 + 1, -22);
  }

  private currentTool?: HeroTool;
  private hurtT = 0;

  setTool(tool: HeroTool): void {
    if (tool === this.currentTool) return;
    this.currentTool = tool;
    if (tool === 'axe') drawAxe(this.tool);
    else drawWeapon(this.tool, this.classId);
  }

  /** Plays one tool swing (chop or melee hit). */
  swing(): void {
    this.swingT = 0.3;
  }

  /** Short red flash when taking damage. */
  hurt(): void {
    this.hurtT = 0.12;
  }

  update(dt: number): void {
    this.bobT += dt;
    const inner = this.children[1];
    this.hurtT -= dt;
    this.body.tint = this.hurtT > 0 ? 0xff9090 : 0xffffff;
    if (this.lying) {
      inner.rotation = -Math.PI / 2;
      inner.position.set(-10, -2);
      this.toolPivot.rotation = 0;
      return;
    }
    inner.rotation = 0;
    inner.position.x = 0;
    const bob = this.walking ? Math.abs(Math.sin(this.bobT * 10)) * 3 : Math.sin(this.bobT * 2.5) * 0.8;
    inner.position.y = -bob;
    if (this.swingT > 0) {
      this.swingT = Math.max(0, this.swingT - dt);
      const p = 1 - this.swingT / 0.3;
      // Wind up back, then strike forward.
      this.toolPivot.rotation = p < 0.35 ? -1.2 * (p / 0.35) : -1.2 + 2.6 * ((p - 0.35) / 0.65);
    } else {
      this.toolPivot.rotation = this.walking ? Math.sin(this.bobT * 10) * 0.3 : 0.15;
    }
  }
}

// ------------------------------------------------------------------ enemies

export function drawEnemy(g: Graphics, id: EnemyId): number {
  // Returns the height of the sprite (for HP bar placement).
  if (id === 'slime' || id === 'kingSlime') {
    const s = id === 'kingSlime' ? 2.2 : 1;
    const color = id === 'kingSlime' ? 0x3fa6d9 : 0x6fcf5a;
    g.ellipse(0, -9 * s, 14 * s, 10 * s).fill(color);
    g.ellipse(0, -2 * s, 14 * s, 4 * s).fill(color);
    g.ellipse(-4 * s, -13 * s, 4 * s, 2.5 * s).fill({ color: 0xffffff, alpha: 0.45 });
    g.circle(3 * s, -10 * s, 1.8 * s).fill(0x1a1a1a);
    g.circle(8 * s, -10 * s, 1.8 * s).fill(0x1a1a1a);
    if (id === 'kingSlime') {
      g.poly([-14, -40, -14, -52, -7, -45, 0, -56, 7, -45, 14, -52, 14, -40]).fill(0xf2c233);
      g.circle(0, -47, 2).fill(0xd9363e);
    }
    return 22 * s;
  }
  // Giant rat.
  g.moveTo(-12, -6).quadraticCurveTo(-26, -4, -24, -16).stroke({ width: 2, color: 0xd49a9a });
  g.ellipse(0, -9, 14, 8.5).fill(0x8a7f78);
  g.ellipse(11, -11, 7, 6).fill(0x9a8f88);
  g.circle(8, -18, 3.5).fill(0xd4a5a5);
  g.circle(14, -13, 1.4).fill(0x1a1a1a);
  g.circle(18, -10, 1.6).fill(0xd47a8a);
  return 22;
}

export class EnemyView extends Container {
  readonly uid: number;
  private sprite = new Container();
  private hpBar = new Graphics();
  private flashT = 0;
  private t = Math.random() * 10;
  private spriteHeight: number;
  private spawnT = 0.35;
  dyingT = -1;
  /** Resting x position; the view eases back here after a lunge. */
  homeX = 0;
  private bodyGfx = new Graphics();

  constructor(uid: number, id: EnemyId) {
    super();
    this.uid = uid;
    this.addChild(shadow(id === 'kingSlime' ? 28 : 13, id === 'kingSlime' ? 11 : 5));
    this.spriteHeight = drawEnemy(this.bodyGfx, id);
    this.sprite.addChild(this.bodyGfx);
    this.addChild(this.sprite, this.hpBar);
    this.scale.x = -1; // enemies face the hero (left)
    this.hpBar.scale.x = -1;
  }

  setHp(frac: number): void {
    const w = 26;
    const y = -this.spriteHeight - 10;
    this.hpBar.clear();
    if (frac >= 1 || this.dyingT >= 0) return;
    this.hpBar.rect(-w / 2, y, w, 4).fill(0x2a2a2a);
    this.hpBar.rect(-w / 2, y, w * Math.max(0, frac), 4).fill(0xe04a3a);
  }

  hit(): void {
    this.flashT = 0.15;
  }

  update(dt: number): boolean {
    this.t += dt;
    if (this.spawnT > 0) this.spawnT = Math.max(0, this.spawnT - dt);
    const pop = 1 - this.spawnT / 0.35;
    const squish = 1 + Math.sin(this.t * 6) * 0.05;
    this.sprite.scale.set(pop / squish, pop * squish);
    this.bodyGfx.tint = this.flashT > 0 ? 0xff8080 : 0xffffff;
    this.flashT -= dt;
    if (this.dyingT >= 0) {
      this.dyingT += dt;
      this.alpha = Math.max(0, 1 - this.dyingT / 0.4);
      this.sprite.scale.set(1 + this.dyingT, Math.max(0, 1 - this.dyingT * 2.5));
      return this.dyingT < 0.4;
    }
    return true;
  }
}
