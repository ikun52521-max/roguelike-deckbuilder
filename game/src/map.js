// The dungeon map: 9 floors of branching rooms, then the boss floor.
// Each floor holds 3 nodes; the player picks one node per floor and the run
// ends at the boss (floor 10) — victory or defeat.
import { pick, range } from './rng.js';

export const FLOORS = 9; // floors 1..9, then floor 10 is the boss

const NODE_TYPES = ['fight', 'fight', 'fight', 'elite', 'rest', 'shop', 'event'];
const GLYPH = { fight: '⚔️', elite: '💀', rest: '🔥', shop: '🛒', event: '❓', boss: '👹' };
const LABEL = { fight: 'Fight', elite: 'Elite', rest: 'Rest Site', shop: 'Shop', event: 'Event', boss: 'Boss' };

export function nodeGlyph(type) { return GLYPH[type]; }
export function nodeLabel(type) { return LABEL[type]; }

export function buildMap(rng) {
  const floors = [];
  for (let f = 1; f <= FLOORS; f++) {
    const nodes = [];
    const types = new Set();
    for (let i = 0; i < 3; i++) {
      let t = pick(rng, NODE_TYPES);
      // Guarantee a rest site and a shop show up regularly.
      if (f === 3 && i === 0) t = 'rest';
      if (f === 5 && i === 1) t = 'shop';
      if (f === 8 && i === 0) t = 'rest';
      if (f === 2 && i === 2) t = 'shop';
      if (types.has(t) && types.size < 3) t = pick(rng, NODE_TYPES.filter((x) => !types.has(x)));
      types.add(t);
      nodes.push({ id: `f${f}n${i}`, floor: f, index: i, type: t, taken: false });
    }
    floors.push(nodes);
  }
  // Boss floor: a single node.
  floors.push([{ id: 'f10n0', floor: 10, index: 0, type: 'boss', taken: false }]);
  return floors;
}

// What a fight room contains at a given depth: 1-2 enemies, elites are solo.
export function encounterFor(rng, floor, type) {
  if (type === 'boss') return ['moltenWarden'];
  if (type === 'elite') return ['stoneGolem'];
  const poolEarly = ['cinderRat', 'ashWisp', 'gloomBat'];
  const poolLate = ['rustHound', 'caveSpider', 'emberImp'];
  const pool = floor <= 3 ? poolEarly : [...poolEarly, ...poolLate];
  const n = floor <= 2 ? 1 : (rng() < 0.55 ? 2 : 1);
  const out = [];
  for (let i = 0; i < n; i++) out.push(pick(rng, pool));
  return out;
}

export function rewardGold(rng, type) {
  if (type === 'boss') return range(rng, 60, 80);
  if (type === 'elite') return range(rng, 30, 40);
  return range(rng, 12, 20);
}
