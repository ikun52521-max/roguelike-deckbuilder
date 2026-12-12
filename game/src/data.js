// All game data: cards, enemies, relics and events. Original names, art and text.
// A card's numbers are its base values; `up` holds the upgraded values.
export const CARDS = {
  strike:        { name: 'Strike',        cost: 1, type: 'attack', dmg: 6,  desc: 'Deal 6 damage.', up: { dmg: 9 } },
  defend:        { name: 'Defend',        cost: 1, type: 'skill',  block: 5, desc: 'Gain 5 Block.', up: { block: 8 } },
  emberSlash:    { name: 'Ember Slash',   cost: 1, type: 'attack', dmg: 9,  desc: 'Deal 9 damage.', up: { dmg: 13 } },
  heavyBlow:     { name: 'Heavy Blow',    cost: 2, type: 'attack', dmg: 14, desc: 'Deal 14 damage.', up: { dmg: 19 } },
  quickJab:      { name: 'Quick Jab',     cost: 0, type: 'attack', dmg: 3, draw: 1, desc: 'Deal 3 damage. Draw 1 card.', up: { dmg: 5, draw: 1 } },
  flameLash:     { name: 'Flame Lash',    cost: 1, type: 'attack', dmg: 5, vuln: 2, desc: 'Deal 5 damage. Apply 2 Vulnerable.', up: { dmg: 8, vuln: 2 } },
  leechBite:     { name: 'Leech Bite',    cost: 1, type: 'attack', dmg: 5, heal: 3, desc: 'Deal 5 damage. Heal 3 HP.', up: { dmg: 8, heal: 5 } },
  sweepingArc:   { name: 'Sweeping Arc',  cost: 1, type: 'attack', dmg: 4, all: true, desc: 'Deal 4 damage to ALL enemies.', up: { dmg: 7, all: true } },
  cinderBurst:   { name: 'Cinder Burst',  cost: 2, type: 'attack', dmg: 6, all: true, vuln: 1, desc: 'Deal 6 damage to ALL enemies. Apply 1 Vulnerable.', up: { dmg: 9, all: true, vuln: 1 } },
  finishingBlow: { name: 'Finishing Blow',cost: 1, type: 'attack', dmg: 5, execute: 8, desc: 'Deal 5 damage. +8 if the target is below half HP.', up: { dmg: 8, execute: 10 } },
  emberGuard:    { name: 'Ember Guard',   cost: 1, type: 'skill',  block: 8, desc: 'Gain 8 Block.', up: { block: 11 } },
  ironWall:      { name: 'Iron Wall',     cost: 2, type: 'skill',  block: 13, desc: 'Gain 13 Block.', up: { block: 18 } },
  brace:         { name: 'Brace',         cost: 0, type: 'skill',  block: 3, desc: 'Gain 3 Block.', up: { block: 5 } },
  focus:         { name: 'Focus',         cost: 1, type: 'skill',  str: 2, desc: 'Gain 2 Strength.', up: { str: 3 } },
  secondWind:    { name: 'Second Wind',   cost: 0, type: 'skill',  draw: 2, desc: 'Draw 2 cards.', up: { draw: 3 } },
  rally:         { name: 'Rally',         cost: 1, type: 'skill',  block: 4, draw: 1, desc: 'Gain 4 Block. Draw 1 card.', up: { block: 7, draw: 1 } },
  smokescreen:   { name: 'Smokescreen',   cost: 1, type: 'skill',  weak: 2, desc: 'Apply 2 Weak to an enemy.', up: { weak: 3 } },
  adrenaline:    { name: 'Adrenaline',    cost: 0, type: 'skill',  energy: 1, draw: 1, desc: 'Gain 1 Energy. Draw 1 card.', up: { energy: 1, draw: 2 } },
  sharpen:       { name: 'Sharpen',       cost: 1, type: 'skill',  str: 3, hpCost: 2, desc: 'Lose 2 HP. Gain 3 Strength.', up: { str: 4, hpCost: 2 } },
  kindle:        { name: 'Kindle',        cost: 1, type: 'skill',  kindle: 1, desc: 'Gain 1 Ember: +1 Energy at the start of every turn.', up: { kindle: 1 } },
};

// An enemy move: what the enemy will do next (its intent), shown before it acts.
export const ENEMIES = {
  cinderRat: {
    name: 'Cinder Rat', glyph: '🐀', hp: [24, 30], gold: [12, 18],
    moves: [
      { type: 'attack', dmg: 6, label: 'Bite' },
      { type: 'attack', dmg: 4, hits: 2, label: 'Gnaw' },
      { type: 'block', block: 7, label: 'Curl Up' },
    ],
  },
  ashWisp: {
    name: 'Ash Wisp', glyph: '👻', hp: [20, 26], gold: [12, 18],
    moves: [
      { type: 'attack', dmg: 5, heal: 5, label: 'Drain' },
      { type: 'debuff', vuln: 2, label: 'Hex' },
      { type: 'attack', dmg: 7, label: 'Ember Touch' },
    ],
  },
  gloomBat: {
    name: 'Gloom Bat', glyph: '🦇', hp: [22, 28], gold: [12, 18],
    moves: [
      { type: 'debuff', weak: 2, label: 'Screech' },
      { type: 'attack', dmg: 7, label: 'Bite' },
      { type: 'attack', dmg: 3, hits: 3, label: 'Flurry' },
    ],
  },
  rustHound: {
    name: 'Rust Hound', glyph: '🐺', hp: [28, 34], gold: [14, 20],
    moves: [
      { type: 'attack', dmg: 8, label: 'Maul' },
      { type: 'attack', dmg: 5, hits: 2, label: 'Snap Snap' },
      { type: 'buff', str: 3, label: 'Growl' },
    ],
  },
  caveSpider: {
    name: 'Cave Spider', glyph: '🕷️', hp: [26, 32], gold: [14, 20],
    moves: [
      { type: 'attack', dmg: 6, vuln: 1, label: 'Venom Bite' },
      { type: 'debuff', weak: 1, vuln: 1, label: 'Web' },
      { type: 'attack', dmg: 4, hits: 2, label: 'Pounce' },
    ],
  },
  emberImp: {
    name: 'Ember Imp', glyph: '😈', hp: [28, 34], gold: [14, 20],
    moves: [
      { type: 'attack', dmg: 8, label: 'Fireball' },
      { type: 'buff', str: 3, label: 'Cackle' },
      { type: 'attack', dmg: 5, label: 'Stab' },
    ],
  },
  stoneGolem: {
    name: 'Stone Golem', glyph: '🗿', hp: [54, 58], gold: [30, 40], elite: true,
    moves: [
      { type: 'attack', dmg: 12, label: 'Slam' },
      { type: 'block', block: 13, label: 'Fortify' },
      { type: 'attack', dmg: 9, label: 'Quake' },
    ],
  },
  moltenWarden: {
    name: 'The Molten Warden', glyph: '👹', hp: [86, 90], gold: [60, 80], boss: true,
    moves: [
      { type: 'attack', dmg: 14, label: 'Molten Slam' },
      { type: 'attack', dmg: 6, hits: 2, label: 'Ember Wave' },
      { type: 'block', block: 15, str: 3, label: 'Harden' },
    ],
  },
};

export const RELICS = {
  emberCharm:  { name: 'Ember Charm',  glyph: '🔥', desc: 'Start each combat with 4 Energy on turn 1.' },
  whetstone:   { name: 'Whetstone',    glyph: '🪨', desc: 'Your first attack each combat deals +4 damage.' },
  copperPouch: { name: 'Copper Pouch', glyph: '👛', desc: 'Gain 25% more gold from fights.' },
  ironHeart:   { name: 'Iron Heart',   glyph: '🫀', desc: 'Raise max HP by 8 and heal 8 HP.' },
  guardCharm:  { name: 'Guard Charm',  glyph: '🛡️', desc: 'Gain 6 Block at the start of each combat.' },
  bloodVial:   { name: 'Blood Vial',   glyph: '🧪', desc: 'Heal 2 HP after every fight.' },
};

export const EVENTS = [
  {
    id: 'shrine', title: 'The Ember Shrine', glyph: '⛩️',
    text: 'A small shrine glows in the dark. A brass bowl holds a single smouldering coal. The air smells of old smoke.',
    choices: [
      { label: 'Offer 10 gold', sub: 'Gain a random relic', need: (r) => r.gold >= 10, apply: (r) => { r.gold -= 10; return { relic: true }; } },
      { label: 'Warm your hands', sub: 'Heal 10 HP', apply: (r) => { r.heal(10); return {}; } },
      { label: 'Leave it be', sub: 'Nothing happens', apply: () => ({}) },
    ],
  },
  {
    id: 'merchant', title: 'A Wandering Peddler', glyph: '🧳',
    text: 'A peddler with a lantern offers you a trade: coin for a sharper edge, or a card for a lighter pack.',
    choices: [
      { label: 'Pay 30 gold, upgrade a card', sub: 'Upgrade a random card', need: (r) => r.gold >= 30, apply: (r) => { r.gold -= 30; return { upgrade: true }; } },
      { label: 'Trade a card for 25 gold', sub: 'Remove a random card, gain 25 gold', need: (r) => r.deck.length > 5, apply: (r) => { r.gold += 25; return { remove: true }; } },
      { label: 'Walk away', sub: 'Nothing happens', apply: () => ({}) },
    ],
  },
  {
    id: 'mimic', title: 'The Gilded Chest', glyph: '🧰',
    text: 'A chest sits open, spilling gold. Something inside it breathes.',
    choices: [
      { label: 'Grab the gold', sub: 'Gain 40 gold, take 6 damage', apply: (r) => { r.gold += 40; r.damage(6); return {}; } },
      { label: 'Slam it shut', sub: 'Gain a random card', apply: () => ({ card: true }) },
      { label: 'Back away slowly', sub: 'Nothing happens', apply: () => ({}) },
    ],
  },
];

export function cardDef(id) { return CARDS[id]; }
export function enemyDef(id) { return ENEMIES[id]; }
export function relicDef(id) { return RELICS[id]; }

// A card instance in a deck: { id, upgraded }
export function makeCard(id, upgraded = false) { return { id, upgraded }; }
export function cardStats(card) {
  const base = CARDS[card.id];
  const s = { ...base };
  if (card.upgraded && base.up) Object.assign(s, base.up);
  s.name = base.name + (card.upgraded ? '+' : '');
  return s;
}

export const STARTER_DECK = [
  'strike', 'strike', 'strike', 'strike',
  'defend', 'defend', 'defend', 'defend',
  'emberSlash', 'leechBite',
];
