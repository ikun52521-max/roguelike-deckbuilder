// DOM rendering: every screen of the game is built here from the run state.
// Cards, enemies, the map and the reward screens are plain DOM, no canvas.
import { cardStats, relicDef, CARDS } from './data.js';
import { nodeGlyph, nodeLabel } from './map.js';
import { intentText } from './combat.js';

function el(tag, cls, text) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined) e.textContent = text;
  return e;
}

export function cardEl(card, opts = {}) {
  const s = cardStats(card);
  const d = el('div', 'card ' + s.type + (card.upgraded ? ' upgraded' : '') + (opts.playable === false ? ' unplayable' : ''));
  const cost = el('div', 'card-cost', String(s.cost));
  const name = el('div', 'card-name', s.name);
  const art = el('div', 'card-art', artFor(s));
  const text = el('div', 'card-text', s.desc);
  d.append(cost, name, art, text);
  if (opts.onClick) d.addEventListener('click', opts.onClick);
  if (opts.index !== undefined) d.dataset.index = opts.index;
  return d;
}

function artFor(s) {
  const art = {
    strike: '🗡️', defend: '🛡️', emberslash: '🔥', heavyblow: '🔨', quickjab: '⚡',
    flamelash: '🌋', leechbite: '🧛', sweepingarc: '🌪️', cinderburst: '💥',
    finishingblow: '☠️', emberguard: '🔥', ironwall: '🧱', brace: '🦺',
    focus: '👁️', secondwind: '💨', rally: '📯', smokescreen: '🌫️',
    adrenaline: '💉', sharpen: '🔪', kindle: '🕯️',
  };
  return art[s.name.replace('+', '').toLowerCase().replace(/[^a-z]/g, '')] || '🂠';
}

function hpBar(cur, max, cls = '') {
  const wrap = el('div', 'hpbar ' + cls);
  const fill = el('div', 'hpfill');
  fill.style.width = Math.max(0, Math.min(100, (cur / max) * 100)) + '%';
  wrap.appendChild(fill);
  return wrap;
}

export function renderTopbar(run) {
  document.getElementById('hp-num').textContent = `${Math.max(0, run.hp)}/${run.maxHp}`;
  document.getElementById('gold-num').textContent = run.gold;
  document.getElementById('deck-num').textContent = run.deck.length;
  document.getElementById('floor-num').textContent = run.bossDown ? 'Victory!' : `Floor ${run.floor} / 10`;
  const relics = document.getElementById('stat-relics');
  relics.innerHTML = '';
  for (const id of run.relics) {
    const r = relicDef(id);
    const span = el('span', 'relic', r.glyph);
    span.title = `${r.name}: ${r.desc}`;
    relics.appendChild(span);
  }
}

export function render(run, act) {
  renderTopbar(run);
  const screen = document.getElementById('screen');
  screen.innerHTML = '';
  const fn = {
    title: renderTitle, map: renderMap, combat: renderCombat,
    reward: renderReward, rest: renderRest, shop: renderShop,
    event: renderEvent, victory: renderVictory, defeat: renderDefeat,
  }[run.screen] || renderTitle;
  fn(run, screen, act);
}

function renderTitle(run, screen, act) {
  const wrap = el('div', 'title-screen');
  wrap.append(el('div', 'title-glyph', '🔥'));
  wrap.append(el('h1', 'game-title', 'EMBERDEEP DELVE'));
  wrap.append(el('p', 'subtitle', 'A roguelike deckbuilder. Descend ten floors, build your deck, slay the Molten Warden.'));
  const rules = el('div', 'rules');
  rules.innerHTML = `<b>How to play</b><br>
    • Each turn you get <b>3 Energy</b> and draw 5 cards.<br>
    • Cards cost Energy. Enemies show their <b>intent</b> before they act — plan around it.<br>
    • Beat fights to add cards to your deck, earn gold and relics.<br>
    • Rest sites heal or upgrade. Shops sell cards and relics. The map ends at the boss on floor 10.<br>
    • Click a card to play it, click an enemy to target it. Keys: <b>1–9</b> play, <b>E</b> end turn, <b>M</b> map, <b>D</b> deck.`;
  wrap.appendChild(rules);
  const btn = el('button', 'big-btn', '▶ Begin the Descent');
  btn.addEventListener('click', () => act.startRun());
  wrap.appendChild(btn);
  const seed = el('p', 'muted', `Run seed ${run.seed} · deck of ${run.deck.length} cards · 70 HP`);
  wrap.appendChild(seed);
  screen.appendChild(wrap);
}

function renderMap(run, screen, act) {
  const wrap = el('div', 'map-screen');
  wrap.append(el('h2', '', 'The Descent — choose your next room'));
  const hint = el('p', 'muted', 'Rooms you have cleared are dimmed. The boss waits on floor 10.');
  wrap.appendChild(hint);
  const mapEl = el('div', 'map');
  for (const floorNodes of run.map) {
    const col = el('div', 'map-col');
    col.append(el('div', 'map-floor-label', `F${floorNodes[0].floor}`));
    for (const node of floorNodes) {
      const n = el('button', 'map-node ' + node.type + (node.taken ? ' taken' : '') + (node.floor === run.floor + 1 || (run.floor === 0 && node.floor === 1) ? ' available' : ''));
      n.innerHTML = `<span class="node-glyph">${nodeGlyph(node.type)}</span><span class="node-label">${nodeLabel(node.type)}</span>`;
      n.disabled = !(node.floor === run.floor + 1 || (run.floor === 0 && node.floor === 1));
      n.addEventListener('click', () => act.enterNode(node));
      col.appendChild(n);
    }
    mapEl.appendChild(col);
  }
  wrap.appendChild(mapEl);
  const status = el('p', 'map-status', `You stand at floor ${run.floor}. ${run.roomsCleared} room${run.roomsCleared === 1 ? '' : 's'} cleared, ${run.kills} foe${run.kills === 1 ? '' : 's'} slain.`);
  wrap.appendChild(status);
  screen.appendChild(wrap);
}

function renderCombat(run, screen, act) {
  const c = run.combat;
  const wrap = el('div', 'combat-screen');
  // Enemy row
  const foes = el('div', 'foes');
  for (const e of c.enemies) {
    const tile = el('div', 'enemy' + (e.hp <= 0 ? ' dead' : '') + (e.selected ? ' targeted' : ''));
    tile.append(el('div', 'enemy-glyph', e.glyph));
    tile.append(el('div', 'enemy-name', e.name));
    tile.append(el('div', 'intent', e.hp > 0 ? intentText(e) : '💀 Defeated'));
    tile.append(hpBar(e.hp, e.maxHp));
    tile.append(el('div', 'enemy-hp', `${Math.max(0, e.hp)} / ${e.maxHp} HP`));
    const status = [];
    if (e.block > 0) status.push(`🛡️ ${e.block}`);
    if (e.str > 0) status.push(`💪 ${e.str}`);
    if (e.vuln > 0) status.push(`💔 Vuln ${e.vuln}`);
    if (e.weak > 0) status.push(`😖 Weak ${e.weak}`);
    if (status.length) tile.append(el('div', 'enemy-status', status.join(' · ')));
    tile.addEventListener('click', () => act.targetEnemy(e));
    foes.appendChild(tile);
  }
  wrap.appendChild(foes);
  // Player row: energy, piles, log
  const mid = el('div', 'combat-mid');
  const player = el('div', 'player-panel');
  const pstatus = [];
  if (c.player.block > 0) pstatus.push(`🛡️ Block ${c.player.block}`);
  if (c.player.str > 0) pstatus.push(`💪 Str ${c.player.str}`);
  if (c.player.vuln > 0) pstatus.push(`💔 Vulnerable ${c.player.vuln}`);
  if (c.player.weak > 0) pstatus.push(`😖 Weak ${c.player.weak}`);
  if (c.kindle > 0) pstatus.push(`🕯️ Ember ${c.kindle}`);
  player.innerHTML = `<div class="player-title">🧙 You — the Delver</div>`;
  player.append(hpBar(c.player.hp, c.player.maxHp));
  player.append(el('div', 'enemy-hp', `${Math.max(0, c.player.hp)} / ${c.player.maxHp} HP`));
  if (pstatus.length) player.append(el('div', 'enemy-status', pstatus.join(' · ')));
  const energy = el('div', 'energy', `⚡ ${c.energy}`);
  energy.title = 'Energy — cards cost energy to play';
  const piles = el('div', 'piles', `Draw ${c.drawPile.length} · Discard ${c.discardPile.length}`);
  const endBtn = el('button', 'end-btn', 'End Turn (E)');
  endBtn.addEventListener('click', () => act.endTurn());
  const log = el('div', 'combat-log', c.log.slice(-6).join('\n'));
  mid.append(player, energy, piles, endBtn, log);
  wrap.appendChild(mid);
  // Hand
  const hand = el('div', 'hand');
  c.hand.forEach((card, i) => {
    const s = cardStats(card);
    const cardElNode = cardEl(card, {
      index: i,
      playable: s.cost <= c.energy,
      onClick: () => act.playCard(i),
    });
    const key = el('div', 'card-key', String((i + 1) % 10));
    cardElNode.appendChild(key);
    hand.appendChild(cardElNode);
  });
  wrap.appendChild(hand);
  screen.appendChild(wrap);
}

function renderReward(run, screen, act) {
  const r = run.reward;
  const wrap = el('div', 'reward-screen');
  wrap.append(el('h2', '', '🏆 Victory!'));
  wrap.append(el('p', '', `You earned ${r.gold} gold${r.relic ? ` and found a relic: ${relicDef(r.relic).glyph} ${relicDef(r.relic).name} — ${relicDef(r.relic).desc}` : ''}.`));
  wrap.append(el('h3', '', 'Choose a card to add to your deck:'));
  const choices = el('div', 'reward-cards');
  for (const id of r.choices) {
    const card = { id, upgraded: false };
    choices.appendChild(cardEl(card, { onClick: () => act.takeReward(id) }));
  }
  wrap.appendChild(choices);
  const skip = el('button', 'big-btn ghost', 'Skip — take nothing');
  skip.addEventListener('click', () => act.takeReward(null));
  wrap.appendChild(skip);
  screen.appendChild(wrap);
}

function renderRest(run, screen, act) {
  const wrap = el('div', 'rest-screen');
  wrap.append(el('div', 'title-glyph', '🔥'));
  wrap.append(el('h2', '', 'Rest Site'));
  wrap.append(el('p', '', 'A campfire crackles in the dark. You have time for one thing before the cold returns.'));
  const opts = el('div', 'rest-opts');
  const healBtn = el('button', 'big-btn', `💤 Rest — heal ${Math.floor(run.maxHp * 0.3)} HP`);
  healBtn.addEventListener('click', () => act.restHeal());
  const upBtn = el('button', 'big-btn', '⚒️ Sharpen — upgrade a random card');
  upBtn.disabled = !run.deck.some((c) => !c.upgraded);
  upBtn.addEventListener('click', () => act.restUpgrade());
  opts.append(healBtn, upBtn);
  wrap.appendChild(opts);
  screen.appendChild(wrap);
}

function renderShop(run, screen, act) {
  const wrap = el('div', 'shop-screen');
  wrap.append(el('h2', '', '🛒 The Deep Market'));
  wrap.append(el('p', '', `A hooded trader counts your coins. You have ${run.gold} gold.`));
  const stock = el('div', 'shop-stock');
  run.shopStock.forEach((item, i) => {
    const tile = el('div', 'shop-item' + (item.sold ? ' sold' : ''));
    if (item.kind === 'card') {
      tile.appendChild(cardEl({ id: item.id, upgraded: false }, {}));
    } else if (item.kind === 'relic') {
      const r = relicDef(item.id);
      tile.append(el('div', 'shop-relic-glyph', r.glyph));
      tile.append(el('div', 'shop-relic-name', r.name));
      tile.append(el('div', 'muted', r.desc));
    } else {
      tile.append(el('div', 'shop-relic-glyph', '✂️'));
      tile.append(el('div', 'shop-relic-name', 'Card Removal'));
      tile.append(el('div', 'muted', 'Remove a random card from your deck.'));
    }
    const btn = el('button', 'buy-btn', item.sold ? 'Sold' : `Buy — ${item.price} gold`);
    btn.disabled = item.sold || run.gold < item.price;
    btn.addEventListener('click', () => act.buy(i));
    tile.appendChild(btn);
    stock.appendChild(tile);
  });
  wrap.appendChild(stock);
  const leave = el('button', 'big-btn ghost', 'Leave the market');
  leave.addEventListener('click', () => act.leaveShop());
  wrap.appendChild(leave);
  screen.appendChild(wrap);
}

function renderEvent(run, screen, act) {
  const ev = run.event;
  const wrap = el('div', 'event-screen');
  wrap.append(el('div', 'title-glyph', ev.glyph));
  wrap.append(el('h2', '', ev.title));
  wrap.append(el('p', 'event-text', ev.text));
  const opts = el('div', 'event-opts');
  ev.choices.forEach((choice, i) => {
    const ok = !choice.need || choice.need(run);
    const btn = el('button', 'big-btn', `${choice.label} — ${choice.sub}`);
    btn.disabled = !ok;
    btn.addEventListener('click', () => act.chooseEvent(i));
    opts.appendChild(btn);
  });
  wrap.appendChild(opts);
  screen.appendChild(wrap);
}

function renderVictory(run, screen, act) {
  const wrap = el('div', 'end-screen victory');
  wrap.append(el('div', 'title-glyph', '👑'));
  wrap.append(el('h1', '', 'THE WARDEN FALLS'));
  wrap.append(el('p', '', `You slew the Molten Warden and the Emberdeep is yours. The run is won!`));
  wrap.append(el('p', '', `Rooms cleared: ${run.roomsCleared} · Foes slain: ${run.kills} · Final deck: ${run.deck.length} cards · Gold: ${run.gold}`));
  const btn = el('button', 'big-btn', '↻ Delve Again (new run)');
  btn.addEventListener('click', () => act.newRun());
  wrap.appendChild(btn);
  screen.appendChild(wrap);
}

function renderDefeat(run, screen, act) {
  const wrap = el('div', 'end-screen defeat');
  wrap.append(el('div', 'title-glyph', '💀'));
  wrap.append(el('h1', '', 'THE DEEP CLAIMS YOU'));
  wrap.append(el('p', '', `Your run ends on floor ${run.floor}. The embers fade — but every delver returns.`));
  wrap.append(el('p', '', `Rooms cleared: ${run.roomsCleared} · Foes slain: ${run.kills} · Final deck: ${run.deck.length} cards`));
  const btn = el('button', 'big-btn', '↻ Try Again (new run)');
  btn.addEventListener('click', () => act.newRun());
  wrap.appendChild(btn);
  screen.appendChild(wrap);
}

// Deck viewer overlay.
export function showDeck(run) {
  const ov = document.getElementById('overlay');
  ov.innerHTML = '';
  const panel = el('div', 'deck-panel');
  panel.append(el('h2', '', `Your Deck — ${run.deck.length} cards`));
  const grid = el('div', 'deck-grid');
  const sorted = [...run.deck].sort((a, b) => {
    const sa = cardStats(a), sb = cardStats(b);
    return sa.cost - sb.cost || sa.name.localeCompare(sb.name);
  });
  for (const card of sorted) grid.appendChild(cardEl(card, {}));
  panel.appendChild(grid);
  const close = el('button', 'big-btn', 'Close (D)');
  close.addEventListener('click', () => { ov.innerHTML = ''; ov.classList.remove('open'); });
  panel.appendChild(close);
  ov.appendChild(panel);
  ov.classList.add('open');
}

export function closeOverlay() {
  const ov = document.getElementById('overlay');
  ov.innerHTML = '';
  ov.classList.remove('open');
}
