# Idle Isekai – Game Design (v0.1)

> Updated: 2026-12-13 · Status: draft for review before step 2 (prototype)

## 1. Vision in one sentence

You are reborn into a fantasy world and build a life there: your hero fights automatically, gathers resources and crafts gear, even while the iPhone is in your pocket. You open the app for short sessions (1–3 minutes), collect your gains, make a few decisions and close it again.

**Design pillars**

1. **Short sessions, long progression:** Every session yields something visible (level, new item, new zone).
2. **Decisions, not clicking:** The player chooses *what* happens (activity, gear, zone), not *how* (no tap spam).
3. **A living isometric world:** You watch the hero chop wood or fight instead of just numbers.
4. **Fair offline play:** Offline progress is guaranteed but capped, so coming back pays off.

---

## 2. Character creation

One screen, done in under a minute.

| Choice | Options (prototype) | Effect |
|---|---|---|
| Name | free text, 2–16 characters | cosmetic only |
| Appearance | 2 body types × 4 hair colors × 3 skin tones | cosmetic only (sprite tint) |
| **Origin** (life before the isekai) | Office Worker, Athlete, Gamer | small starting bonus, see below |
| **Class** | Warrior, Ranger, Mage | starting stats + weapon type |

**Origin (flavour + small bonus):**
- *Office Worker:* +10% yield from background activities ("spreadsheet efficiency")
- *Athlete:* +10% max HP
- *Gamer:* +10% EXP

**Classes (starting stats at level 1):**

| Class | STR | DEX | INT | VIT | Weapon | Feel |
|---|---|---|---|---|---|---|
| Warrior | 6 | 3 | 2 | 5 | Sword | sturdy, melee |
| Ranger | 3 | 6 | 3 | 4 | Bow | fast, critical hits |
| Mage | 2 | 3 | 7 | 4 | Staff | high damage, fragile |

Prologue: a short text scene (truck, white light, goddess), then the hero spawns in the starting village.

---

## 3. Stats and level curve

### Primary stats
- **STR** – melee damage, carry capacity
- **DEX** – attack speed, crit chance, ranged damage
- **INT** – magic damage, crafting quality
- **VIT** – max HP, HP regeneration

### Derived stats
| Stat | Formula |
|---|---|
| Max HP | `50 + VIT × 10 + level × 5` |
| Attack (ATK) | `weapon damage + main stat × 1.5` (main stat = STR/DEX/INT by class) |
| Defense (DEF) | sum of armor + `VIT × 0.5` |
| Attack interval | `max(0.6 s, 2.0 s − DEX × 0.02 s)` |
| Crit chance | `5% + DEX × 0.5%` (max 50%), crit = ×1.5 damage |

### Levels
- **EXP to next level:** `EXP(n) = round(50 × n^1.6)`
  - Lv 1→2: 50 · Lv 5→6: 657 · Lv 10→11: 1,991 · Lv 20→21: 6,034
- **Per level:** +3 free stat points (manual or "auto-assign") plus an automatic +1 to the class's main stat.
- **Prototype level cap:** 20. Can be raised later (class change/prestige possible, out of scope).

### Skill levels
Each background activity has its own level (1–99) with its own curve: `SkillEXP(n) = round(25 × n^1.5)`. A higher skill level means faster gathering and access to better resources.

---

## 4. Auto-battle

**Flow:** The player picks a **zone** (e.g. "Village Meadow"). The hero then fights wave after wave endlessly on their own. No manual input needed.

**Rules:**
- 1 hero vs. 1–3 enemies per wave, enemies targeted one at a time (lowest HP first).
- Real-time ticks based on attack intervals (see above), no turns.
- **Damage:** `max(1, ATK × random(0.9–1.1) − target DEF × 0.5)`, ×1.5 on crit.
- **One skill per class** (automatic, 8 s cooldown):
  - Warrior: *Whirlwind* – hits all enemies for 120% damage
  - Ranger: *Double Shot* – 2 hits at 80% each
  - Mage: *Fireball* – 200% on a single target
- **Potions:** a healing potion is used automatically below 30% HP if available.
- **Defeat:** the hero falls, regenerates for 10 s in the village, then automatically returns to the zone. No item loss, only time.
- **Reward per enemy:** EXP, gold, chance to drop materials (e.g. slime gel, wolf pelt).
- **Boss:** each zone has a boss that appears after 10 cleared waves. Defeating it unlocks the next zone.

**Prototype zones:**

| Zone | Rec. level | Enemies | Drops | Boss |
|---|---|---|---|---|
| Village Meadow | 1–5 | Slime, Giant Rat | Slime Gel, Rat Pelt | King Slime |
| Darkwood | 5–12 | Wolf, Goblin | Wolf Pelt, Goblin Tooth | Goblin Chief |

**Battle vs. background activity:** the hero does *one* thing at a time: either fighting **or** gathering. That is the player's core decision. (Later: companions/NPCs can gather in parallel.)

---

## 5. Background activities and offline progress

### Activities (prototype: woodcutting only, the rest follows in step 3)

| Activity | Resources (by skill level) | Base time per yield |
|---|---|---|
| **Woodcutting** | Pine Log (1), Oak Log (10), Maple Log (25) | 4 s |
| Mining | Copper Ore (1), Iron Ore (10), Coal (15) | 5 s |
| Herbalism | Healing Herb (1), Mana Flower (12) | 4 s |
| Fishing | Trout (1), Salmon (15) | 6 s |

- **Time per yield:** `base time × 0.99^(skill level − 1)`, with tool bonus (e.g. iron axe −15%).
- Each action grants skill EXP, and the hero also gets a little character EXP (10% of the skill EXP).

### Offline progress
- On close/tab switch we save `lastSeen` (timestamp).
- On open: `elapsed = now − lastSeen`, capped at **8 hours** (later raisable to 24 h via upgrades).
- The simulation does **not** run tick by tick; it is computed:
  - *Gathering:* `count = floor(elapsed / timePerYield)` → resources + EXP credited directly.
  - *Battle:* from zone and hero stats we estimate average kills per minute and a defeat rate, which yield EXP, gold and drops (expected value, slightly randomized). Offline battle gives 70% of the online yield, so actively watching stays a small bonus.
- Welcome-back dialog: "While you were away (3 h 12 min): +540 Pine Logs, Woodcutting Lv 7 → 9".
- **Clock-cheat protection:** negative or unrealistic time jumps are ignored (optional server time later).

**iPhone note:** a web app does not keep running in the background on iOS. That is fine, because progress is always computed on open. Push notifications ("Your storage is full") are possible for installed PWAs since iOS 16.4, but not in the prototype.

---

## 6. Resources and crafting

### Resources
- **Gold** – from battles and selling items
- **Raw materials** – from activities (wood, ore, herbs, fish)
- **Monster materials** – from battles (gel, pelt, tooth)
- **Storage:** capped at 200 per resource at first, upgradable later (a reason to come back).

### Workstations
- **Workbench** (wood/leather): tools, bows, staves, light armor
- **Forge** (ore → bars → weapons/armor)
- **Alchemy table** (herbs → potions)

Crafting costs materials and time (runs like a background activity with its own skill level).

### Recipes (first set)

| Item | Station | Ingredients | Time | Effect |
|---|---|---|---|---|
| Wooden Sword | Workbench | 10 Pine Log | 10 s | weapon, damage 4 |
| Short Bow | Workbench | 12 Pine Log, 2 Rat Pelt | 15 s | weapon, damage 4, +2 DEX |
| Apprentice Staff | Workbench | 8 Pine Log, 3 Slime Gel | 15 s | weapon, damage 5 |
| Stone Axe | Workbench | 15 Pine Log | 10 s | woodcutting −10% time |
| Leather Vest | Workbench | 6 Rat Pelt, 4 Wolf Pelt | 30 s | armor, DEF 3 |
| Copper Bar | Forge | 3 Copper Ore | 5 s | intermediate |
| Iron Bar | Forge | 2 Iron Ore, 1 Coal | 8 s | intermediate |
| Iron Sword | Forge | 5 Iron Bar, 3 Oak Log | 45 s | weapon, damage 12 |
| Iron Axe | Forge | 3 Iron Bar, 5 Oak Log | 40 s | woodcutting −15% time |
| Minor Healing Potion | Alchemy | 2 Healing Herb, 1 Slime Gel | 8 s | heals 40% HP |

### Equipment slots
Weapon · Head · Chest · Legs · Tool (active for the current activity) · Accessory.
Later: rarities (Common/Rare/Epic) with random stats, influenced by INT when crafting.

### Quests (outlook, step 3)
A quest board in the village with short tasks ("Bring 50 Pine Logs", "Defeat 20 Slimes") for gold and EXP, plus a light storyline with the goddess.

---

## 7. Recommended tech stack

| Area | Choice | Why |
|---|---|---|
| Language | **TypeScript** | Game stats and save data are lots of data logic; types prevent bugs. |
| Build | **Vite** | Fast dev server, hot reload, builds static files for GitHub Pages. |
| Rendering | **PixiJS v8** (WebGL/WebGPU) | Fastest 2D renderer in the browser, runs very well in iPhone Safari, lightweight. Isometry is just a coordinate transform; no full engine needed. |
| UI (menus, inventory) | **HTML/CSS overlay** on top of the canvas | Menus, lists and text are much easier in HTML, sharp on Retina and accessible. The canvas only shows the world. |
| Game logic | plain TS modules (no rendering) | Battle, gathering and offline computation share the same functions, testable with **Vitest**. |
| Saving | **localStorage** (versioned JSON) + export/import as text | Enough for one save, simple. IndexedDB or cloud sync later. |
| PWA | web app manifest + service worker (**vite-plugin-pwa**) | "Add to Home Screen", fullscreen without the Safari bar, playable offline. |
| Art | free isometric asset packs (e.g. Kenney, CC0) as placeholders | Visible results fast; custom art can be swapped in later. |
| Hosting | **GitHub Pages** via GitHub Actions | Free, deploys automatically on every push. |

**Why not Phaser?** Phaser would work too, but it ships physics, scene management etc. that an idle game barely uses. PixiJS is smaller and lets us build the isometry exactly as needed. **Why not Unity/Godot web export?** Large downloads, slow startup on iPhone, trickier PWA behavior.

**Mobile details:** portrait first, respect safe areas (notch), large touch targets (≥ 44 pt), cap at 30 FPS when idle to save battery, pause rendering when the tab is hidden.

---

## 8. Prototype scope (step 2)

**In:**
1. Project scaffold (Vite + TS + PixiJS), runs on iPhone via GitHub Pages or locally.
2. Character creation: name, class (3), origin (3), simple appearance options.
3. Isometric village/forest map (one scene, ~20×20 tiles), hero as an animated sprite.
4. One background activity: **woodcutting** with skill level and visible animation.
5. Auto-battle in **one** zone (Village Meadow) incl. boss, EXP, level-ups, gold, drops.
6. Switching between "chop wood" and "fight".
7. Offline progress (max 8 h) with welcome-back dialog.
8. Local save/load (autosave every 10 s and on close).
9. Simple HUD: level, EXP bar, HP, gold, wood.

**Out (step 3 and later):** crafting, equipment slots, quests, more activities and zones, sound, cloud sync, push notifications, balancing polish.

**Success criterion:** launch from the iPhone home screen, create a hero, watch and interact for 5 minutes, close the app, reopen it an hour later and see the offline gains.

---

## 9. Open questions for Sebastian

1. Tone of the world: humorous (poking fun at isekai clichés) or serious?
2. Keep the origins and classes as they are, or do you have your own ideas?
3. Art style: pixel art or "smooth" low-poly/cartoon isometric?
4. Is an 8-hour offline cap okay for you?
