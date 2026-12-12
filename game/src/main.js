// Bootstrap: wires the run state to the renderer, keyboard input, and the
// ?scene= debug hook used to pose the game for screenshots.
import { newRun, enterNode, combatWon, combatLost, takeRewardCard, restHeal, restUpgrade, buyFromShop, leaveShop, chooseEvent, RUN_SEED } from './run.js';
import { playCard, endTurn } from './combat.js';
import { render, showDeck, closeOverlay } from './render.js';

let run = newRun(RUN_SEED);

const actions = {
  startRun() { run.screen = 'map'; run.floor = 0; render(run, actions); },
  newRun() { run = newRun(RUN_SEED); render(run, actions); },
  enterNode(node) { enterNode(run, node); render(run, actions); },
  targetEnemy(e) {
    if (!run.combat) return;
    for (const x of run.combat.enemies) x.selected = false;
    e.selected = true;
    render(run, actions);
  },
  playCard(i) {
    const res = playCard(run, run.combat, i);
    if (!res.ok) { flash(res.why); return; }
    if (run.combat.over) {
      if (run.combat.won) combatWon(run); else combatLost(run);
    }
    render(run, actions);
  },
  endTurn() {
    endTurn(run, run.combat);
    if (run.combat.over) {
      if (run.combat.won) combatWon(run); else combatLost(run);
    }
    render(run, actions);
  },
  takeReward(id) { takeRewardCard(run, id); render(run, actions); },
  restHeal() { restHeal(run); render(run, actions); },
  restUpgrade() { restUpgrade(run); render(run, actions); },
  buy(i) { buyFromShop(run, i); render(run, actions); },
  leaveShop() { leaveShop(run); render(run, actions); },
  chooseEvent(i) { chooseEvent(run, i); render(run, actions); },
};

function flash(msg) {
  const bar = document.getElementById('helpbar');
  const old = bar.textContent;
  bar.textContent = msg;
  setTimeout(() => { bar.textContent = old; }, 1200);
}

document.addEventListener('keydown', (e) => {
  if (e.key >= '1' && e.key <= '9' && run.screen === 'combat' && run.combat) {
    const i = Number(e.key) - 1;
    if (i < run.combat.hand.length) actions.playCard(i);
  } else if ((e.key === 'e' || e.key === 'E') && run.screen === 'combat') {
    actions.endTurn();
  } else if (e.key === 'm' || e.key === 'M') {
    if (run.screen !== 'combat' && run.screen !== 'title') { run.screen = 'map'; render(run, actions); }
  } else if (e.key === 'd' || e.key === 'D') {
    const ov = document.getElementById('overlay');
    if (ov.classList.contains('open')) closeOverlay(); else showDeck(run);
  } else if (e.key === 'Escape') {
    closeOverlay();
  }
});

// Debug scenes for screenshots: ?scene=map|combat|reward|shop|rest|boss|victory|defeat
// &seed=... picks the run seed. These build states from the game's own code.
function applyScene() {
  const params = new URLSearchParams(location.search);
  const scene = params.get('scene');
  const seed = Number(params.get('seed') || RUN_SEED);
  if (seed !== RUN_SEED) run = newRun(seed);
  if (!scene) { render(run, actions); return; }
  run.screen = 'map';
  run.floor = 0;
  if (scene === 'map') {
    run.floor = 3;
    run.roomsCleared = 3;
    run.kills = 5;
    for (const f of run.map) for (const n of f) if (n.floor <= 3) n.taken = true;
  } else if (scene === 'combat' || scene === 'boss') {
    const floor = scene === 'boss' ? 10 : 2;
    const type = scene === 'boss' ? 'boss' : 'fight';
    enterNode(run, { floor, index: 0, type, taken: false });
    // Play a couple of cards so the state looks lived-in.
    if (scene === 'combat') {
      const c = run.combat;
      const idx = c.hand.findIndex((card) => card.id === 'emberSlash');
      if (idx >= 0) playCard(run, c, idx);
    }
  } else if (scene === 'reward') {
    enterNode(run, { floor: 1, index: 0, type: 'fight', taken: false });
    run.combat.enemies.forEach((e) => { e.hp = 0; });
    run.combat.over = true; run.combat.won = true;
    combatWon(run);
  } else if (scene === 'shop') {
    enterNode(run, { floor: 2, index: 0, type: 'shop', taken: false });
  } else if (scene === 'rest') {
    enterNode(run, { floor: 3, index: 0, type: 'rest', taken: false });
  } else if (scene === 'victory') {
    run.bossDown = true;
    run.floor = 10;
    run.kills = 14;
    run.roomsCleared = 10;
    run.screen = 'victory';
  } else if (scene === 'defeat') {
    run.hp = 0;
    run.floor = 6;
    run.kills = 8;
    run.roomsCleared = 6;
    run.screen = 'defeat';
  }
  render(run, actions);
}

applyScene();
