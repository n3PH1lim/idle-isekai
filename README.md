# Idle Isekai

A mobile-first idle RPG for the browser: you are reborn in a fantasy world, and your hero chops wood and fights monsters on their own, even while the phone is in your pocket. Isometric view, auto-battle, offline progress, installable on the iPhone home screen (PWA).

- Game design: [docs/GAME_DESIGN.md](docs/GAME_DESIGN.md)

## Roadmap
1. Game design ✅ (draft)
2. Isometric prototype: character creation, woodcutting, auto-battle, offline progress, local save ✅ (this version)
3. Crafting, equipment, quests
4. Polish, more zones and activities

## Play
Once GitHub Pages is enabled (Settings → Pages → Source: **GitHub Actions**), every push to `main` deploys to
`https://n3ph1lim.github.io/idle-isekai/`.

On iPhone: open the link in Safari → Share → **Add to Home Screen**. The game then starts full screen and works offline.

## Develop
```bash
npm install
npm run dev      # dev server, also reachable from your phone on the same Wi-Fi
npm test         # game logic tests (Vitest)
npm run build    # type check + production build into dist/
npm run preview  # serve the production build locally
```

## Code layout
| Path | What it does |
|---|---|
| `src/game/` | Pure game logic, no rendering: data tables (`data.ts`), formulas (`stats.ts`), levels (`progression.ts`), real-time simulation (`sim.ts`), offline progress (`offline.ts`), save/load (`save.ts`). |
| `src/render/` | PixiJS isometric world. Reads the state and animates simulation events. Placeholder art is drawn with vector shapes in `sprites.ts`. |
| `src/ui/` | HTML overlay: character creation, HUD, menus. |
| `tests/` | Vitest tests for the game logic. |

Balancing numbers (enemy stats, drop rates, EXP curves, storage cap, offline cap) live in `src/game/data.ts`.
