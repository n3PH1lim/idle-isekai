import { Application } from 'pixi.js';
import { registerSW } from 'virtual:pwa-register';
import { applyOfflineProgress } from './game/offline';
import { clearSave, loadGame, saveGame } from './game/save';
import { setActivity, tick, type GameEvent } from './game/sim';
import { createGame, type Activity, type GameState } from './game/state';
import { WorldView } from './render/world';
import { showCreation } from './ui/creation';
import { Hud, type GameController } from './ui/hud';
import './style.css';

const SIM_STEP = 0.1; // seconds per simulation tick
const AUTOSAVE_MS = 10_000;
const MAX_FPS = 30; // plenty for an idle game, saves battery

const canvasHost = document.getElementById('world')!;
const uiRoot = document.getElementById('ui')!;
const rng = Math.random;

registerSW({ immediate: true });

async function boot(): Promise<void> {
  const saved = loadGame(localStorage);
  if (saved) {
    await startGame(saved);
    return;
  }
  document.body.classList.add('creating');
  showCreation(uiRoot, async (input) => {
    document.body.classList.remove('creating');
    const state = createGame(input, Date.now());
    saveGame(state, localStorage);
    await startGame(state, true);
  });
}

async function startGame(initial: GameState, fresh = false): Promise<void> {
  let state = initial;
  const report = applyOfflineProgress(state, Date.now(), rng);

  const app = new Application();
  await app.init({
    resizeTo: window,
    background: 0x9fd4f0,
    antialias: true,
    resolution: Math.min(window.devicePixelRatio || 1, 2),
    autoDensity: true,
  });
  app.ticker.maxFPS = MAX_FPS;
  canvasHost.replaceChildren(app.canvas);

  let world = new WorldView(app, state);

  const controller: GameController = {
    get state() {
      return state;
    },
    setActivity(activity: Activity) {
      setActivity(state, activity);
      save();
      hud.refresh();
    },
    save,
    replaceState(next: GameState) {
      state = next;
      state.lastSeen = Date.now();
      world.setState(state);
      // Rebuild the scene so the hero matches the imported save.
      app.stage.removeChildren().forEach((c) => c.destroy({ children: true }));
      world = new WorldView(app, state);
      save();
      hud.refresh();
    },
    resetGame() {
      clearSave(localStorage);
      location.reload();
    },
  };

  function save(): void {
    saveGame(state, localStorage);
  }

  const hud = new Hud(uiRoot, controller);
  if (report) hud.showOfflineReport(report);
  if (fresh) hud.toast(`Welcome to your new life, ${state.hero.name}!`);

  let acc = 0;
  let hudAcc = 0;
  app.ticker.add((ticker) => {
    const dt = Math.min(ticker.deltaMS / 1000, 1);
    acc += dt;
    const events: GameEvent[] = [];
    const ctx = { rng, events };
    while (acc >= SIM_STEP) {
      tick(state, SIM_STEP, ctx);
      acc -= SIM_STEP;
    }
    if (events.length) {
      world.handle(events);
      hud.handle(events);
    }
    world.update(dt);
    hudAcc += dt;
    if (hudAcc >= 0.2 || events.length) {
      hudAcc = 0;
      hud.refresh();
    }
  });

  setInterval(save, AUTOSAVE_MS);

  // iOS stops the page in the background; progress is computed on return.
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') {
      save();
      app.ticker.stop();
    } else {
      const r = applyOfflineProgress(state, Date.now(), rng);
      if (r) hud.showOfflineReport(r);
      acc = 0;
      app.ticker.start();
    }
  });
  window.addEventListener('pagehide', save);
}

boot();
