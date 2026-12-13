// In-game HTML overlay: HUD, bottom bar, sheets (hero, bag, woodcutting,
// menu), toasts and the "welcome back" dialog.

import { CLASSES, COMBAT, ENEMIES, ITEMS, ORIGINS, STORAGE_CAP, TREES, ZONES, type ItemId, type StatKey } from '../game/data';
import type { OfflineReport } from '../game/offline';
import { autoDistribute, spendStatPoint } from '../game/progression';
import { exportSave, importSave } from '../game/save';
import type { GameEvent } from '../game/sim';
import type { Activity, GameState } from '../game/state';
import { derivedStats, expForLevel, itemCount, sellItem, skillExpForLevel, woodcuttingDuration } from '../game/stats';
import { bar, fmt, fmtDuration, h, setBar } from './dom';

export interface GameController {
  readonly state: GameState;
  setActivity(activity: Activity): void;
  save(): void;
  replaceState(state: GameState): void;
  resetGame(): void;
}

interface Sheet {
  title: string;
  render: () => HTMLElement;
  /** Re-render only when this key changes (keeps taps from being swallowed). */
  key: () => string;
}

export class Hud {
  private root: HTMLElement;
  private name = h('div', { class: 'hero-name' });
  private hpBar = bar(1, 'hp');
  private hpText = h('span', { class: 'bar-text' });
  private expBar = bar(0, 'exp');
  private gold = h('div', { class: 'gold' });
  private chip = h('button', { class: 'activity-chip' });
  private chipText = h('span');
  private chipBar = bar(0, 'progress');
  private buttons: Record<string, HTMLButtonElement> = {};
  private sheetLayer = h('div', { class: 'sheet-layer hidden' });
  private sheetBody = h('div', { class: 'sheet-body' });
  private sheetTitle = h('h2');
  private sheet: Sheet | null = null;
  private sheetKey = '';
  private toasts = h('div', { class: 'toasts' });

  constructor(
    root: HTMLElement,
    private game: GameController,
  ) {
    this.root = root;
    this.chip.append(this.chipText, this.chipBar);
    this.chip.addEventListener('click', () => {
      if (this.game.state.activity === 'woodcutting') this.open(this.woodcuttingSheet());
      else this.open(this.combatSheet());
    });

    const nav = h('nav', { class: 'bottom-bar' });
    const add = (id: string, icon: string, label: string, onClick: () => void) => {
      const b = h('button', { class: 'nav-btn', onClick }, h('span', { class: 'icon' }, icon), h('span', {}, label));
      this.buttons[id] = b;
      nav.append(b);
    };
    add('woodcutting', '🪓', 'Chop', () => this.game.setActivity('woodcutting'));
    add('combat', '⚔️', 'Fight', () => this.game.setActivity('combat'));
    add('hero', '🧙', 'Hero', () => this.open(this.heroSheet()));
    add('bag', '🎒', 'Bag', () => this.open(this.bagSheet()));
    add('menu', '⚙️', 'Menu', () => this.open(this.menuSheet()));

    const close = h('button', { class: 'icon-btn', 'aria-label': 'Close', onClick: () => this.close() }, '✕');
    this.sheetLayer.append(
      h('div', { class: 'sheet-backdrop', onClick: () => this.close() }),
      h('div', { class: 'sheet' }, h('div', { class: 'sheet-head' }, this.sheetTitle, close), this.sheetBody),
    );

    root.replaceChildren(
      h(
        'div',
        { class: 'hud' },
        h(
          'div',
          { class: 'hud-top' },
          h('div', { class: 'hero-card' }, this.name, h('div', { class: 'bar-wrap' }, this.hpBar, this.hpText), this.expBar),
          this.gold,
        ),
        this.chip,
      ),
      this.toasts,
      nav,
      this.sheetLayer,
    );
    this.refresh();
  }

  // -------------------------------------------------------------- refresh

  refresh(): void {
    const s = this.game.state;
    const hero = s.hero;
    const d = derivedStats(hero);
    this.name.textContent = `${hero.name} · Lv ${hero.level} ${CLASSES[hero.classId].name}`;
    setBar(this.hpBar, hero.hp / d.maxHp);
    this.hpText.textContent = `${Math.ceil(hero.hp)} / ${d.maxHp}`;
    setBar(this.expBar, hero.level >= 20 ? 1 : hero.exp / expForLevel(hero.level));
    this.gold.textContent = `🪙 ${fmt(s.gold)}`;

    this.buttons.woodcutting.classList.toggle('active', s.activity === 'woodcutting');
    this.buttons.combat.classList.toggle('active', s.activity === 'combat');
    this.buttons.hero.classList.toggle('badge', hero.statPoints > 0);

    if (s.activity === 'woodcutting') {
      const tree = TREES.find((t) => t.id === s.gather.tree)!;
      const count = itemCount(s, tree.item);
      const full = count >= STORAGE_CAP ? ' · storage full!' : '';
      this.chipText.textContent = `🪓 Woodcutting Lv ${s.skills.woodcutting.level} · ${tree.name} ${count}/${STORAGE_CAP}${full}`;
      setBar(this.chipBar, s.gather.progress / woodcuttingDuration(s));
    } else {
      const c = s.combat;
      const zone = ZONES[c.zoneId];
      let text: string;
      let frac: number;
      if (c.respawnTimer > 0) {
        text = `💫 Recovering in the village… ${Math.ceil(c.respawnTimer)}s`;
        frac = 1 - c.respawnTimer / COMBAT.respawnSeconds;
      } else if (c.wavesCleared >= zone.wavesForBoss) {
        text = `👑 Boss fight: ${ENEMIES[zone.boss].name}`;
        const boss = c.enemies[0];
        frac = boss ? boss.hp / boss.maxHp : 1;
      } else {
        text = `⚔️ ${zone.name} · Wave ${c.wavesCleared + 1}/${zone.wavesForBoss}`;
        frac = c.wavesCleared / zone.wavesForBoss;
      }
      this.chipText.textContent = text;
      setBar(this.chipBar, frac);
    }

    if (this.sheet) {
      const key = this.sheet.key();
      if (key !== this.sheetKey) this.renderSheet();
    }
  }

  handle(events: GameEvent[]): void {
    for (const e of events) {
      if (e.type === 'levelUp') this.toast(`🎉 Level ${e.level}! +3 stat points`);
      else if (e.type === 'skillLevelUp') this.toast(`🪓 Woodcutting level ${e.level}`);
      else if (e.type === 'bossDefeated') this.toast('👑 Boss defeated!');
      else if (e.type === 'heroDied') this.toast('💀 You were defeated. Back in 10 seconds.');
    }
  }

  toast(text: string): void {
    const t = h('div', { class: 'toast' }, text);
    this.toasts.append(t);
    setTimeout(() => t.classList.add('out'), 2600);
    setTimeout(() => t.remove(), 3100);
  }

  // --------------------------------------------------------------- sheets

  private open(sheet: Sheet): void {
    this.sheet = sheet;
    this.sheetTitle.textContent = sheet.title;
    this.renderSheet();
    this.sheetLayer.classList.remove('hidden');
  }

  close(): void {
    this.sheet = null;
    this.sheetLayer.classList.add('hidden');
  }

  private renderSheet(): void {
    if (!this.sheet) return;
    this.sheetKey = this.sheet.key();
    this.sheetBody.replaceChildren(this.sheet.render());
  }

  private heroSheet(): Sheet {
    const g = this.game;
    return {
      title: 'Hero',
      key: () => {
        const hero = g.state.hero;
        return JSON.stringify([hero.level, hero.statPoints, hero.stats, g.state.totals]);
      },
      render: () => {
        const s = g.state;
        const hero = s.hero;
        const cls = CLASSES[hero.classId];
        const d = derivedStats(hero);
        const statRow = (key: StatKey, label: string, hint: string) =>
          h(
            'div',
            { class: 'stat-row' },
            h('div', {}, h('strong', {}, `${label} ${hero.stats[key]}`), h('div', { class: 'muted' }, hint)),
            h(
              'button',
              {
                class: 'small',
                disabled: hero.statPoints <= 0,
                onClick: () => {
                  spendStatPoint(s, key);
                  g.save();
                  this.refresh();
                },
              },
              '+1',
            ),
          );
        return h(
          'div',
          {},
          h('p', {}, h('strong', {}, `${hero.name}, Lv ${hero.level} ${cls.name}`), h('br'), h('span', { class: 'muted' }, `Formerly: ${ORIGINS[hero.originId].name} (${ORIGINS[hero.originId].bonus})`)),
          h(
            'div',
            { class: 'points-row' },
            h('span', {}, `Free points: ${hero.statPoints}`),
            h(
              'button',
              {
                class: 'small',
                disabled: hero.statPoints <= 0,
                onClick: () => {
                  autoDistribute(s);
                  g.save();
                  this.refresh();
                },
              },
              'Auto',
            ),
          ),
          statRow('str', 'STR', cls.mainStat === 'str' ? 'Main stat: damage' : 'Melee damage'),
          statRow('dex', 'DEX', cls.mainStat === 'dex' ? 'Main stat: damage, speed, crits' : 'Attack speed, crits'),
          statRow('int', 'INT', cls.mainStat === 'int' ? 'Main stat: damage' : 'Magic damage'),
          statRow('vit', 'VIT', 'Max HP, defense, regeneration'),
          h(
            'div',
            { class: 'derived' },
            h('span', {}, `HP ${d.maxHp}`),
            h('span', {}, `ATK ${d.atk.toFixed(1)}`),
            h('span', {}, `DEF ${d.def.toFixed(1)}`),
            h('span', {}, `Speed ${d.attackInterval.toFixed(2)}s`),
            h('span', {}, `Crit ${(d.critChance * 100).toFixed(1)}%`),
            h('span', {}, `Ability: ${cls.ability.name}`),
          ),
          h('p', { class: 'muted' }, `Kills ${fmt(s.totals.kills)} · Bosses ${s.totals.bossKills} · Defeats ${s.totals.deaths} · Logs ${fmt(s.totals.logs)}`),
        );
      },
    };
  }

  private bagSheet(): Sheet {
    const g = this.game;
    return {
      title: 'Bag',
      key: () => JSON.stringify([g.state.inventory, g.state.gold]),
      render: () => {
        const s = g.state;
        const ids = (Object.keys(ITEMS) as ItemId[]).filter((id) => itemCount(s, id) > 0);
        if (ids.length === 0) return h('p', { class: 'muted' }, 'Your bag is empty. Go chop some wood!');
        return h(
          'div',
          {},
          h('p', { class: 'muted' }, `Storage holds ${STORAGE_CAP} of each item. Crafting arrives in the next update; for now you can sell.`),
          ...ids.map((id) => {
            const n = itemCount(s, id);
            return h(
              'div',
              { class: 'item-row' },
              h('div', {}, h('strong', {}, ITEMS[id].name), h('div', { class: 'muted' }, `${n}/${STORAGE_CAP} · ${ITEMS[id].sellPrice}g each`)),
              h(
                'button',
                {
                  class: 'small',
                  onClick: () => {
                    sellItem(s, id, n);
                    g.save();
                    this.refresh();
                  },
                },
                `Sell all (${fmt(n * ITEMS[id].sellPrice)}g)`,
              ),
            );
          }),
        );
      },
    };
  }

  private woodcuttingSheet(): Sheet {
    const g = this.game;
    return {
      title: 'Woodcutting',
      key: () => JSON.stringify([g.state.skills.woodcutting.level, g.state.gather.tree, g.state.activity]),
      render: () => {
        const s = g.state;
        const skill = s.skills.woodcutting;
        return h(
          'div',
          {},
          h('p', {}, `Level ${skill.level} · ${fmt(skill.exp)}/${fmt(skillExpForLevel(skill.level))} EXP · ${woodcuttingDuration(s).toFixed(2)}s per log`),
          ...TREES.map((t) => {
            const locked = skill.level < t.requiredLevel;
            return h(
              'button',
              {
                class: `card wide ${s.gather.tree === t.id ? 'selected' : ''}`,
                disabled: locked,
                onClick: () => {
                  s.gather.tree = t.id;
                  g.setActivity('woodcutting');
                  this.refresh();
                },
              },
              h('strong', {}, `${t.name} tree`),
              h('span', { class: 'muted' }, locked ? `🔒 Needs level ${t.requiredLevel}` : `${ITEMS[t.item].name} · ${t.skillExp} EXP`),
            );
          }),
        );
      },
    };
  }

  private combatSheet(): Sheet {
    const g = this.game;
    return {
      title: 'Battle',
      key: () => JSON.stringify([g.state.totals.bossKills, g.state.hero.level]),
      render: () => {
        const zone = ZONES[g.state.combat.zoneId];
        return h(
          'div',
          {},
          h('p', {}, h('strong', {}, zone.name), ` (recommended Lv ${zone.recommendedLevel})`),
          h('p', { class: 'muted' }, `Enemies: ${zone.enemies.map((e) => ENEMIES[e].name).join(', ')}. After ${zone.wavesForBoss} waves the ${ENEMIES[zone.boss].name} shows up.`),
          h('p', { class: 'muted' }, 'Your hero fights on their own. More zones unlock in a later update.'),
        );
      },
    };
  }

  private menuSheet(): Sheet {
    const g = this.game;
    let confirmReset = false;
    return {
      title: 'Menu',
      key: () => 'menu',
      render: () => {
        const area = h('textarea', { rows: 4, placeholder: 'Paste a save here to import it' });
        const msg = h('p', { class: 'muted' });
        const resetBtn = h('button', { class: 'danger' }, 'Start over');
        resetBtn.addEventListener('click', () => {
          if (!confirmReset) {
            confirmReset = true;
            resetBtn.textContent = 'Tap again to delete your hero';
            return;
          }
          this.close();
          g.resetGame();
        });
        return h(
          'div',
          {},
          h('h3', {}, 'Play like an app'),
          h('p', { class: 'muted' }, 'On iPhone: tap Share in Safari, then "Add to Home Screen". The game then starts full screen and works offline.'),
          h('h3', {}, 'Save'),
          h('p', { class: 'muted' }, 'The game saves automatically on this device. Export the text below to keep a backup or move to another device.'),
          area,
          h(
            'div',
            { class: 'button-row' },
            h('button', {
              onClick: async () => {
                area.value = exportSave(g.state);
                area.select();
                try {
                  await navigator.clipboard.writeText(area.value);
                  msg.textContent = 'Copied to clipboard.';
                } catch {
                  msg.textContent = 'Select the text and copy it.';
                }
              },
            }, 'Export'),
            h('button', {
              onClick: () => {
                const imported = importSave(area.value);
                if (!imported) {
                  msg.textContent = 'That does not look like a valid save.';
                  return;
                }
                g.replaceState(imported);
                this.close();
                this.toast('Save imported.');
              },
            }, 'Import'),
          ),
          msg,
          h('h3', {}, 'Danger zone'),
          resetBtn,
          h('p', { class: 'muted version' }, `Idle Isekai prototype v${__APP_VERSION__}`),
        );
      },
    };
  }

  // ---------------------------------------------------------- welcome back

  showOfflineReport(r: OfflineReport): void {
    const s = this.game.state;
    const lines: HTMLElement[] = [];
    const items = Object.entries(r.items) as [ItemId, number][];
    for (const [id, n] of items) lines.push(h('li', {}, `+${fmt(n)} ${ITEMS[id].name}`));
    if (r.gold > 0) lines.push(h('li', {}, `+${fmt(r.gold)} gold`));
    if (r.kills > 0) lines.push(h('li', {}, `${fmt(r.kills)} monsters defeated`));
    if (r.heroLevel.to > r.heroLevel.from) lines.push(h('li', {}, `Level ${r.heroLevel.from} → ${r.heroLevel.to}`));
    if (r.skillLevel.to > r.skillLevel.from) lines.push(h('li', {}, `Woodcutting ${r.skillLevel.from} → ${r.skillLevel.to}`));
    if (lines.length === 0) lines.push(h('li', {}, 'Nothing much happened.'));

    const capped = r.elapsed > r.credited;
    const dialog = h(
      'div',
      { class: 'modal-layer' },
      h(
        'div',
        { class: 'modal' },
        h('h2', {}, 'Welcome back!'),
        h('p', { class: 'muted' }, `You were away for ${fmtDuration(r.elapsed)}. While you were gone, ${s.hero.name} kept ${r.activity === 'woodcutting' ? 'chopping wood' : 'fighting'}:`),
        h('ul', {}, ...lines),
        capped ? h('p', { class: 'muted' }, `Offline progress is capped at ${fmtDuration(r.credited)}.`) : null,
        r.storageFull ? h('p', { class: 'warn' }, 'Your storage filled up. Sell some items in the bag.') : null,
        h('button', { class: 'primary big', onClick: () => dialog.remove() }, 'Collect'),
      ),
    );
    this.root.append(dialog);
  }
}
