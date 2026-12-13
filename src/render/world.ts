// The isometric world: map, scenery, hero, enemies and combat effects.
// It only reads game state and reacts to simulation events; it never changes
// the state.

import { Application, Container, Graphics, Text } from 'pixi.js';
import { ENEMIES, ITEMS } from '../game/data';
import type { GameEvent } from '../game/sim';
import type { GameState } from '../game/state';
import { depth, isoToScreen, shade, TILE_H, TILE_W, type Point } from './iso';
import {
  createHouse,
  createRock,
  createStump,
  createTree,
  createWell,
  EnemyView,
  HeroView,
} from './sprites';

const MAP_SIZE = 20;
const WALK_SPEED = 4; // tiles per second

const SPOTS = {
  village: { x: 5.5, y: 7.2 },
  chop: { x: 11.3, y: 8.45 },
  chopTree: { x: 12, y: 8 },
  battle: { x: 8.6, y: 14 },
} satisfies Record<string, Point>;

const ENEMY_SLOTS: Point[] = [
  { x: 9.9, y: 13.3 },
  { x: 10.4, y: 14.3 },
  { x: 9.7, y: 15.1 },
];
const BOSS_SLOT: Point = { x: 10.3, y: 13.9 };

type Ground = 'grass' | 'forest' | 'meadow' | 'path' | 'plaza';

function groundAt(x: number, y: number): Ground {
  if ((y === 9 && x >= 1 && x <= 18) || (x === 5 && y >= 1 && y <= 9)) return 'path';
  if (x >= 4 && x <= 6 && y >= 4 && y <= 6) return 'plaza';
  if (x >= 11 && y <= 8) return 'forest';
  if (y >= 11) return 'meadow';
  return 'grass';
}

const GROUND_COLORS: Record<Ground, number> = {
  grass: 0x7cbf5a,
  forest: 0x4f8f45,
  meadow: 0x95cc62,
  path: 0xc8a46a,
  plaza: 0xb9b2a4,
};

/** Small deterministic hash so the map looks the same every time. */
function hash(x: number, y: number): number {
  let h = (x * 374761393 + y * 668265263) >>> 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0;
  return (h ^ (h >>> 16)) / 4294967296;
}

interface Floater {
  view: Container;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
}

interface Projectile {
  view: Graphics;
  from: Point;
  to: Point;
  t: number;
  duration: number;
}

export class WorldView {
  private scene = new Container();
  private objects = new Container();
  private fx = new Container();
  private hero: HeroView;
  private heroPos: Point;
  private chopTree!: Container;
  private chopTreeKind = '';
  private chopShakeT = 0;
  private enemies = new Map<number, EnemyView>();
  private floaters: Floater[] = [];
  private projectiles: Projectile[] = [];
  private lungeT = 0;
  private camera: Point = { x: 0, y: 0 };

  constructor(
    private app: Application,
    private state: GameState,
  ) {
    this.objects.sortableChildren = true;
    this.scene.addChild(this.drawGround(), this.objects, this.fx);
    app.stage.addChild(this.scene);
    this.placeScenery();
    this.hero = new HeroView(state.hero.classId, state.hero.look);
    this.objects.addChild(this.hero);
    this.heroPos = { ...this.targetSpot() };
    this.placeAt(this.hero, this.heroPos);
    const s = isoToScreen(this.heroPos.x, this.heroPos.y);
    this.camera = { x: s.x, y: s.y };
  }

  // ------------------------------------------------------------- building

  private drawGround(): Graphics {
    const g = new Graphics();
    const hw = TILE_W / 2;
    const hh = TILE_H / 2;
    // Cliff edges along the two front sides for a "floating island" look.
    const edge = 18;
    for (let i = 0; i < MAP_SIZE; i++) {
      const a = isoToScreen(MAP_SIZE - 1, i);
      g.poly([a.x + hw, a.y, a.x, a.y + hh, a.x, a.y + hh + edge, a.x + hw, a.y + edge]).fill(0x8a6a44);
      const b = isoToScreen(i, MAP_SIZE - 1);
      g.poly([b.x - hw, b.y, b.x, b.y + hh, b.x, b.y + hh + edge, b.x - hw, b.y + edge]).fill(0x6f5235);
    }
    for (let y = 0; y < MAP_SIZE; y++) {
      for (let x = 0; x < MAP_SIZE; x++) {
        const type = groundAt(x, y);
        const c = shade(GROUND_COLORS[type], 0.94 + hash(x, y) * 0.12);
        const p = isoToScreen(x, y);
        g.poly([p.x, p.y - hh, p.x + hw, p.y, p.x, p.y + hh, p.x - hw, p.y]).fill(c);
        // A few flowers and grass tufts.
        const r = hash(y + 31, x + 7);
        if (type === 'meadow' && r < 0.35) {
          const fx = p.x + (r - 0.17) * 80;
          const fy = p.y + (hash(x, y + 99) - 0.5) * 12;
          g.circle(fx, fy, 2).fill(r < 0.12 ? 0xffffff : r < 0.24 ? 0xf2d24b : 0xe07aa0);
        } else if ((type === 'grass' || type === 'forest') && r < 0.25) {
          const fx = p.x + (r - 0.12) * 90;
          g.poly([fx - 3, p.y + 2, fx, p.y - 5, fx + 3, p.y + 2]).fill(shade(c, 0.8));
        }
      }
    }
    return g;
  }

  private placeAt(obj: Container, p: Point): void {
    const s = isoToScreen(p.x, p.y);
    obj.position.set(s.x, s.y);
    obj.zIndex = depth(p.x, p.y);
  }

  private addObject(obj: Container, p: Point): Container {
    this.placeAt(obj, p);
    this.objects.addChild(obj);
    return obj;
  }

  private placeScenery(): void {
    this.addObject(createHouse(0xe8d8b8, 0xb5452f), { x: 2.5, y: 2.5 });
    this.addObject(createHouse(0xd8c8a8, 0x3f6fa5), { x: 8.5, y: 2.5 });
    this.addObject(createHouse(0xeadcc4, 0x5a8a3a, 2, 2, 28), { x: 2.5, y: 7.5 });
    this.addObject(createWell(), { x: 7.4, y: 5.6 });
    for (let y = 0; y <= 8; y++) {
      for (let x = 11; x < MAP_SIZE; x++) {
        // Keep the chopping spot at the forest edge visible.
        if (Math.abs(x - SPOTS.chopTree.x) + Math.abs(y - SPOTS.chopTree.y) <= 1.5) continue;
        if (y >= 7 && x <= 14) continue;
        const r = hash(x * 3, y * 5);
        if (r < 0.5) {
          const jitter = { x: x + (hash(x, y) - 0.5) * 0.5, y: y + (hash(y, x) - 0.5) * 0.5 };
          this.addObject(createTree(r < 0.38 ? 'pine' : 'round', 0.85 + hash(y, x * 2) * 0.35), jitter);
        } else if (r < 0.6) {
          this.addObject(createStump(), { x, y });
        }
      }
    }
    // A loose tree line between the village and the meadow, plus some rocks.
    for (const [x, y] of [[0, 11], [1, 13], [0, 16], [2, 18], [17, 17], [18, 12], [15, 19], [19, 15]]) {
      this.addObject(createTree('round', 0.9), { x, y });
    }
    for (const [x, y] of [[4, 12], [13, 16], [6, 17], [16, 13]]) this.addObject(createRock(), { x, y });
    this.refreshChopTree();
  }

  private refreshChopTree(): void {
    const kind = this.state.gather.tree;
    if (kind === this.chopTreeKind) return;
    this.chopTreeKind = kind;
    if (this.chopTree) this.chopTree.destroy({ children: true });
    this.chopTree = createTree(kind === 'pine' ? 'pine' : 'round', 1.15);
    if (kind === 'maple') this.chopTree.children[1].tint = 0xffa060;
    this.addObject(this.chopTree, SPOTS.chopTree);
  }

  // ---------------------------------------------------------------- state

  setState(state: GameState): void {
    this.state = state;
  }

  private targetSpot(): Point {
    if (this.state.activity === 'woodcutting') return SPOTS.chop;
    return SPOTS.battle;
  }

  private heroScreen(): Point {
    return isoToScreen(this.heroPos.x, this.heroPos.y);
  }

  private enemyScreen(uid: number): Point | undefined {
    const v = this.enemies.get(uid);
    return v ? { x: v.position.x, y: v.position.y } : undefined;
  }

  // --------------------------------------------------------------- events

  handle(events: GameEvent[]): void {
    for (const e of events) this.handleOne(e);
  }

  private handleOne(e: GameEvent): void {
    const hs = this.heroScreen();
    switch (e.type) {
      case 'chop': {
        this.hero.swing();
        this.chopShakeT = 0.25;
        const t = isoToScreen(SPOTS.chopTree.x, SPOTS.chopTree.y);
        this.floatText(e.added > 0 ? `+1 ${ITEMS[e.item].name}` : 'Storage full', t.x, t.y - 70, e.added > 0 ? 0xffe9a8 : 0xff9a8a);
        this.chips(t.x - 10, t.y - 18);
        break;
      }
      case 'heroAttack':
        this.attackVisual(e.targetUid, false);
        this.damageNumber(e.targetUid, e.damage, e.crit);
        break;
      case 'ability':
        this.floatText(e.name + '!', hs.x, hs.y - 80, 0x9fe8ff, 18);
        for (const h of e.hits) {
          this.attackVisual(h.targetUid, true);
          this.damageNumber(h.targetUid, h.damage, true);
        }
        break;
      case 'enemyAttack': {
        const v = this.enemies.get(e.uid);
        if (v) v.x -= 6; // small lunge, eased back in update()
        this.hero.hurt();
        this.floatText(`-${e.damage}`, hs.x + 6, hs.y - 58, 0xff6a5a, 14);
        break;
      }
      case 'enemyDied': {
        const v = this.enemies.get(e.uid);
        if (v) {
          v.dyingT = 0;
          const label = e.drop ? `+${e.gold}g  +${ITEMS[e.drop].name}` : `+${e.gold}g`;
          this.floatText(label, v.x, v.y - 50, 0xffd75a, 13);
        }
        break;
      }
      case 'heroDied':
        for (const v of this.enemies.values()) v.dyingT = 0;
        this.floatText('Defeated...', hs.x, hs.y - 70, 0xff6a5a, 18);
        break;
      case 'bossDefeated':
        this.floatText('Boss defeated!', hs.x, hs.y - 95, 0xffd75a, 22);
        break;
      case 'levelUp':
        this.floatText(`LEVEL UP! Lv ${e.level}`, hs.x, hs.y - 100, 0x9fffb0, 20);
        break;
      case 'skillLevelUp':
        this.floatText(`Woodcutting Lv ${e.level}`, hs.x, hs.y - 90, 0x9fe8ff, 16);
        break;
      case 'waveSpawned':
        if (e.boss) this.floatText('A boss appears!', hs.x + 60, hs.y - 110, 0xff9a3a, 20);
        break;
      case 'heroRevived':
        // Wake up in the village and walk back.
        this.heroPos = { ...SPOTS.village };
        break;
    }
  }

  private attackVisual(targetUid: number, ability: boolean): void {
    const to = this.enemyScreen(targetUid);
    if (!to) return;
    this.enemies.get(targetUid)?.hit();
    const cls = this.state.hero.classId;
    if (cls === 'warrior') {
      this.hero.swing();
      this.lungeT = 0.2;
      return;
    }
    this.hero.swing();
    const from = this.heroScreen();
    const g = new Graphics();
    if (cls === 'ranger') {
      g.moveTo(-8, 0).lineTo(8, 0).stroke({ width: 2, color: 0x6b4423 });
      g.poly([8, -3, 13, 0, 8, 3]).fill(0xd8dde3);
    } else {
      const r = ability ? 9 : 5;
      g.circle(0, 0, r + 3).fill({ color: 0xff9a3a, alpha: 0.4 });
      g.circle(0, 0, r).fill(ability ? 0xff6a2a : 0x8fd8ff);
    }
    const start = { x: from.x + 12, y: from.y - 30 };
    const end = { x: to.x, y: to.y - 14 };
    g.rotation = Math.atan2(end.y - start.y, end.x - start.x);
    g.position.set(start.x, start.y);
    this.fx.addChild(g);
    this.projectiles.push({ view: g, from: start, to: end, t: 0, duration: 0.18 });
  }

  private damageNumber(targetUid: number, damage: number, crit: boolean): void {
    const p = this.enemyScreen(targetUid);
    if (!p) return;
    this.floatText(crit ? `${damage}!` : `${damage}`, p.x + (Math.random() - 0.5) * 16, p.y - 40, crit ? 0xffd75a : 0xffffff, crit ? 18 : 14);
  }

  private floatText(text: string, x: number, y: number, color: number, size = 14): void {
    const t = new Text({
      text,
      style: {
        fontFamily: '-apple-system, system-ui, sans-serif',
        fontSize: size,
        fontWeight: '800',
        fill: color,
        stroke: { color: 0x1a1a1a, width: 3 },
      },
      resolution: Math.min(window.devicePixelRatio || 1, 2) * 1.5,
    });
    t.anchor.set(0.5);
    t.position.set(x, y);
    this.fx.addChild(t);
    this.floaters.push({ view: t, vx: 0, vy: -28, life: 1.1, maxLife: 1.1 });
  }

  private chips(x: number, y: number): void {
    for (let i = 0; i < 4; i++) {
      const g = new Graphics().rect(-2, -1.5, 4, 3).fill(0xd9b27a);
      g.position.set(x, y);
      this.fx.addChild(g);
      this.floaters.push({ view: g, vx: (Math.random() - 0.3) * 60, vy: -40 - Math.random() * 30, life: 0.5, maxLife: 0.5 });
    }
  }

  // --------------------------------------------------------------- update

  private syncEnemies(): void {
    const c = this.state.combat;
    const live = new Set(c.enemies.map((e) => e.uid));
    c.enemies.forEach((e, i) => {
      let v = this.enemies.get(e.uid);
      if (!v) {
        v = new EnemyView(e.uid, e.id);
        const slot = ENEMIES[e.id].boss ? BOSS_SLOT : ENEMY_SLOTS[i % ENEMY_SLOTS.length];
        this.addObject(v, slot);
        v.homeX = v.x;
        this.enemies.set(e.uid, v);
      }
      v.setHp(e.hp / e.maxHp);
    });
    for (const [uid, v] of this.enemies) {
      if (!live.has(uid) && v.dyingT < 0) v.dyingT = 0;
    }
  }

  update(dt: number): void {
    this.refreshChopTree();
    this.syncEnemies();
    this.updateHero(dt);

    for (const [uid, v] of this.enemies) {
      v.x += (v.homeX - v.x) * Math.min(1, dt * 10);
      if (!v.update(dt)) {
        v.destroy({ children: true });
        this.enemies.delete(uid);
      }
    }

    if (this.chopShakeT > 0) {
      this.chopShakeT -= dt;
      this.chopTree.rotation = Math.sin(this.chopShakeT * 60) * 0.04 * Math.max(0, this.chopShakeT / 0.25);
    }

    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      p.t += dt;
      const k = Math.min(1, p.t / p.duration);
      p.view.position.set(p.from.x + (p.to.x - p.from.x) * k, p.from.y + (p.to.y - p.from.y) * k - Math.sin(k * Math.PI) * 10);
      if (k >= 1) {
        p.view.destroy();
        this.projectiles.splice(i, 1);
      }
    }

    for (let i = this.floaters.length - 1; i >= 0; i--) {
      const f = this.floaters[i];
      f.life -= dt;
      f.view.y += f.vy * dt;
      if (f.vx !== 0) {
        f.view.x += f.vx * dt;
        f.vy += 260 * dt;
      }
      f.view.alpha = Math.min(1, (f.life / f.maxLife) * 2);
      if (f.life <= 0) {
        f.view.destroy();
        this.floaters.splice(i, 1);
      }
    }

    this.updateCamera(dt);
  }

  private updateHero(dt: number): void {
    const respawning = this.state.combat.respawnTimer > 0;
    this.hero.lying = respawning;
    if (respawning) {
      this.hero.walking = false;
      this.hero.update(dt);
      return;
    }

    const target = this.targetSpot();
    const dx = target.x - this.heroPos.x;
    const dy = target.y - this.heroPos.y;
    const dist = Math.hypot(dx, dy);
    const step = WALK_SPEED * dt;
    this.hero.walking = dist > 0.05;
    if (dist > 0.05) {
      const k = Math.min(1, step / dist);
      this.heroPos.x += dx * k;
      this.heroPos.y += dy * k;
      // Face the walking direction on screen.
      this.hero.scale.x = dx - dy >= 0 ? 1 : -1;
    } else {
      this.hero.scale.x = 1; // both the tree and the enemies are to the right
    }
    this.hero.setTool(this.state.activity === 'woodcutting' ? 'axe' : 'weapon');
    this.placeAt(this.hero, this.heroPos);
    if (this.lungeT > 0) {
      this.lungeT -= dt;
      this.hero.x += Math.sin((this.lungeT / 0.2) * Math.PI) * 10;
    }
    this.hero.update(dt);
  }

  private updateCamera(dt: number): void {
    const screen = this.app.screen;
    const zoom = Math.max(0.7, Math.min(1.6, Math.min(screen.width / 400, screen.height / 760)));
    const target = this.heroScreen();
    // Look a bit ahead of the hero towards the action.
    const focus = this.state.activity === 'combat' ? { x: target.x + 50, y: target.y - 20 } : { x: target.x + 20, y: target.y - 30 };
    const k = Math.min(1, dt * 3);
    this.camera.x += (focus.x - this.camera.x) * k;
    this.camera.y += (focus.y - this.camera.y) * k;
    this.scene.scale.set(zoom);
    this.scene.position.set(screen.width / 2 - this.camera.x * zoom, screen.height * 0.5 - this.camera.y * zoom);
  }
}
