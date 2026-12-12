// The run: health, gold, deck, relics, map position, and the flow between
// rooms — fight rewards, rest sites, shops, events, boss, victory, defeat.
import { makeRng, pick, range, shuffle } from './rng.js';
import { CARDS, STARTER_DECK, makeCard, RELICS, EVENTS } from './data.js';
import { buildMap, encounterFor, rewardGold } from './map.js';
import { startCombat } from './combat.js';

export const RUN_SEED = 20261212;

export function newRun(seed = RUN_SEED) {
  const rng = makeRng(seed);
  return {
    rng,
    seed,
    hp: 70,
    maxHp: 70,
    gold: 99,
    deck: STARTER_DECK.map((id) => makeCard(id)),
    relics: [],
    map: buildMap(rng),
    floor: 1,
    screen: 'title', // title | map | combat | reward | rest | shop | event | victory | defeat
    combat: null,
    combatKind: null,
    reward: null,
    shopStock: null,
    event: null,
    eventLog: [],
    kills: 0,
    roomsCleared: 0,
    bossDown: false,
  };
}

export function heal(run, n) {
  run.hp = Math.min(run.maxHp, run.hp + n);
}
export function damage(run, n) {
  run.hp = Math.max(0, run.hp - n);
}

export function addRelic(run, id) {
  if (run.relics.includes(id)) return false;
  run.relics.push(id);
  if (id === 'ironHeart') { run.maxHp += 8; heal(run, 8); }
  return true;
}

// Enter a map node and set up its room.
export function enterNode(run, node) {
  node.taken = true;
  run.floor = node.floor;
  run.roomsCleared += 1;
  if (node.type === 'fight' || node.type === 'elite' || node.type === 'boss') {
    run.combatKind = node.type;
    run.combat = startCombat(run, encounterFor(run.rng, node.floor, node.type));
    run.screen = 'combat';
  } else if (node.type === 'rest') {
    run.screen = 'rest';
  } else if (node.type === 'shop') {
    run.shopStock = buildShop(run);
    run.screen = 'shop';
  } else if (node.type === 'event') {
    run.event = pick(run.rng, EVENTS);
    run.screen = 'event';
  }
}

function buildShop(run) {
  const ids = shuffle(run.rng, Object.keys(CARDS)).slice(0, 5);
  const stock = ids.map((id) => ({ kind: 'card', id, price: range(run.rng, 35, 55) }));
  const relicIds = shuffle(run.rng, Object.keys(RELICS).filter((r) => !run.relics.includes(r)));
  if (relicIds.length) stock.push({ kind: 'relic', id: relicIds[0], price: range(run.rng, 120, 160) });
  stock.push({ kind: 'remove', price: 75 });
  return stock;
}

// Called when a combat ends in victory: build the reward screen.
export function combatWon(run) {
  const kind = run.combatKind;
  run.kills += run.combat.enemies.length;
  run.hp = run.combat.player.hp;
  let gold = rewardGold(run.rng, kind);
  if (run.relics.includes('copperPouch')) gold = Math.floor(gold * 1.25);
  run.gold += gold;
  if (run.relics.includes('bloodVial')) heal(run, 2);
  const pool = shuffle(run.rng, Object.keys(CARDS));
  const choices = pool.slice(0, 3);
  const relicChance = kind === 'elite' ? 1 : (kind === 'boss' ? 1 : 0.25);
  let relic = null;
  if (run.rng() < relicChance) {
    const avail = Object.keys(RELICS).filter((r) => !run.relics.includes(r));
    if (avail.length) relic = pick(run.rng, avail);
  }
  run.reward = { gold, choices, relic, kind, boss: kind === 'boss' };
  if (kind === 'boss') {
    run.bossDown = true;
    run.screen = 'victory';
  } else {
    run.screen = 'reward';
  }
}

export function combatLost(run) {
  run.hp = 0;
  run.screen = 'defeat';
}

// Pick a reward card (or null to skip) and return to the map.
export function takeRewardCard(run, cardId) {
  if (cardId) run.deck.push(makeCard(cardId));
  if (run.reward.relic) addRelic(run, run.reward.relic);
  run.reward = null;
  run.combat = null;
  run.screen = 'map';
}

export function restHeal(run) {
  heal(run, Math.floor(run.maxHp * 0.3));
  run.screen = 'map';
}

export function restUpgrade(run) {
  const upgradable = run.deck.filter((c) => !c.upgraded);
  if (!upgradable.length) return false;
  pick(run.rng, upgradable).upgraded = true;
  run.screen = 'map';
  return true;
}

export function buyFromShop(run, index) {
  const item = run.shopStock[index];
  if (!item || item.sold || run.gold < item.price) return false;
  run.gold -= item.price;
  item.sold = true;
  if (item.kind === 'card') run.deck.push(makeCard(item.id));
  if (item.kind === 'relic') addRelic(run, item.id);
  if (item.kind === 'remove') {
    const removable = run.deck.filter((c) => !c.upgraded);
    const victim = removable.length ? pick(run.rng, removable) : run.deck[0];
    run.deck.splice(run.deck.indexOf(victim), 1);
  }
  return true;
}

export function leaveShop(run) { run.screen = 'map'; }

export function chooseEvent(run, choiceIndex) {
  const choice = run.event.choices[choiceIndex];
  if (!choice || (choice.need && !choice.need(run))) return;
  const api = {
    get gold() { return run.gold; },
    set gold(v) { run.gold = v; },
    heal: (n) => heal(run, n),
    damage: (n) => damage(run, n),
    deck: run.deck,
  };
  const out = choice.apply(api) || {};
  if (out && out.relic) {
    const avail = Object.keys(RELICS).filter((r) => !run.relics.includes(r));
    if (avail.length) addRelic(run, pick(run.rng, avail));
  }
  if (out && out.upgrade) restUpgradeKeep(run);
  if (out && out.remove) {
    const victim = pick(run.rng, run.deck);
    run.deck.splice(run.deck.indexOf(victim), 1);
  }
  if (out && out.card) run.deck.push(makeCard(pick(run.rng, Object.keys(CARDS))));
  run.eventLog.push(choice.label);
  run.event = null;
  if (run.hp <= 0) { run.screen = 'defeat'; return; }
  run.screen = 'map';
}

function restUpgradeKeep(run) {
  const upgradable = run.deck.filter((c) => !c.upgraded);
  if (upgradable.length) pick(run.rng, upgradable).upgraded = true;
}
