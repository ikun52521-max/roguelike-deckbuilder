// Turn-based card combat: energy, draw/discard piles, intents, status effects.
// A combat is { enemies, drawPile, discardPile, exhaustPile, hand, energy,
// maxEnergy, turn, log, over, won, player } where player holds hp/block/str.
import { shuffle, pick, range } from './rng.js';
import { cardStats, enemyDef } from './data.js';

export function startCombat(run, enemyIds) {
  const enemies = enemyIds.map((id, i) => {
    const def = enemyDef(id);
    const hp = range(run.rng, def.hp[0], def.hp[1]);
    return {
      id, index: i, name: def.name, glyph: def.glyph,
      hp, maxHp: hp,
      block: 0, str: 0, vuln: 0, weak: 0, intent: null, lastMove: -1,
    };
  });
  const c = {
    enemies,
    drawPile: shuffle(run.rng, run.deck.map((card) => ({ ...card }))),
    discardPile: [],
    exhaustPile: [],
    hand: [],
    energy: 3,
    maxEnergy: 3,
    turn: 0,
    log: [],
    over: false,
    won: false,
    kindle: 0,
    firstAttackDone: false,
  };
  if (run.relics.includes('guardCharm')) c.playerBlock = 6; else c.playerBlock = 0;
  c.player = { hp: run.hp, maxHp: run.maxHp, block: c.playerBlock, str: 0, vuln: 0, weak: 0 };
  rollIntents(run, c);
  startTurn(run, c);
  return c;
}

export function rollIntents(run, c) {
  for (const e of c.enemies) {
    if (e.hp <= 0) continue;
    const def = enemyDef(e.id);
    let idx;
    do { idx = Math.floor(run.rng() * def.moves.length); } while (idx === e.lastMove && def.moves.length > 1);
    e.lastMove = idx;
    e.intent = def.moves[idx];
  }
}

export function startTurn(run, c) {
  c.turn += 1;
  c.energy = c.maxEnergy + (c.turn === 1 && run.relics.includes('emberCharm') ? 1 : 0) + c.kindle;
  c.firstAttackDone = false;
  drawCards(run, c, 5);
  c.log.push(`— Turn ${c.turn} —`);
}

export function drawCards(run, c, n) {
  for (let i = 0; i < n; i++) {
    if (c.drawPile.length === 0) {
      if (c.discardPile.length === 0) break;
      c.drawPile = shuffle(run.rng, c.discardPile);
      c.discardPile = [];
      c.log.push('Shuffled the discard pile into the draw pile.');
    }
    c.hand.push(c.drawPile.pop());
  }
}

function dealDamage(c, target, amount, source) {
  // Vulnerable on the target adds 50%; Weak on the source cuts 25%.
  let dmg = amount;
  if (target.vuln > 0) dmg = Math.floor(dmg * 1.5);
  if (source && source.weak > 0) dmg = Math.floor(dmg * 0.75);
  let blocked = 0;
  if (target.block > 0) {
    blocked = Math.min(target.block, dmg);
    target.block -= blocked;
    dmg -= blocked;
  }
  target.hp -= dmg;
  return { dealt: dmg, blocked };
}

export function playCard(run, c, handIndex) {
  const card = c.hand[handIndex];
  if (!card) return { ok: false, why: 'No such card.' };
  const s = cardStats(card);
  if (s.cost > c.energy) return { ok: false, why: 'Not enough Energy.' };
  const target = c.enemies.find((e) => e.hp > 0 && e.selected) || c.enemies.find((e) => e.hp > 0);
  if (!target && s.dmg) return { ok: false, why: 'No enemy left.' };
  c.energy -= s.cost;
  c.hand.splice(handIndex, 1);
  c.discardPile.push(card);
  const lines = [];
  if (s.hpCost) {
    c.player.hp = Math.max(1, c.player.hp - s.hpCost);
    lines.push(`You lose ${s.hpCost} HP.`);
  }
  if (s.energy) { c.energy += s.energy; lines.push(`+${s.energy} Energy.`); }
  if (s.draw) { drawCards(run, c, s.draw); lines.push(`Drew ${s.draw}.`); }
  if (s.str) { c.player.str += s.str; lines.push(`+${s.str} Strength.`); }
  if (s.block) { c.player.block += s.block; lines.push(`+${s.block} Block.`); }
  if (s.kindle) { c.kindle += s.kindle; lines.push(`Ember lit: +1 Energy each turn.`); }
  if (s.heal) {
    const healed = Math.min(s.heal, c.player.maxHp - c.player.hp);
    c.player.hp += healed;
    lines.push(`Healed ${healed} HP.`);
  }
  if (s.dmg) {
    let dmg = s.dmg + c.player.str;
    if (!c.firstAttackDone && run.relics.includes('whetstone')) { dmg += 4; lines.push('Whetstone: +4 damage.'); }
    c.firstAttackDone = true;
    const targets = s.all ? c.enemies.filter((e) => e.hp > 0) : [target];
    for (const t of targets) {
      let total = dmg;
      if (s.execute && t.hp <= t.maxHp / 2) { total += s.execute; lines.push('Finishing Blow!'); }
      const r = dealDamage(c, t, total, c.player);
      if (s.vuln) { t.vuln += s.vuln; }
      lines.push(`${s.name} hits ${t.name} for ${r.dealt}${r.blocked ? ` (${r.blocked} blocked)` : ''}.`);
    }
  } else if (s.vuln || s.weak) {
    if (target) {
      if (s.vuln) target.vuln += s.vuln;
      if (s.weak) target.weak += s.weak;
      lines.push(`${s.name}: ${target.name} is ${s.vuln ? `Vulnerable ${s.vuln}` : ''}${s.vuln && s.weak ? ' and ' : ''}${s.weak ? `Weak ${s.weak}` : ''}.`);
    }
  }
  c.log.push(...lines);
  // Deaths
  for (const e of c.enemies) {
    if (e.hp <= 0 && !e.dead) { e.dead = true; c.log.push(`${e.name} falls!`); }
  }
  if (c.enemies.every((e) => e.hp <= 0)) {
    c.over = true;
    c.won = true;
    c.log.push('Victory!');
  }
  return { ok: true, lines };
}

export function endTurn(run, c) {
  // Discard the hand, then every living enemy acts on its intent.
  c.discardPile.push(...c.hand);
  c.hand = [];
  for (const e of c.enemies) {
    if (e.hp <= 0) continue;
    const m = e.intent;
    if (!m) continue;
    if (m.type === 'attack') {
      const hits = m.hits || 1;
      for (let h = 0; h < hits; h++) {
        const r = dealDamage(c, c.player, m.dmg + e.str, e);
        c.log.push(`${e.name} ${m.label} hits you for ${r.dealt}${r.blocked ? ` (${r.blocked} blocked)` : ''}.`);
      }
    } else if (m.type === 'block') {
      e.block += m.block;
      c.log.push(`${e.name} gains ${m.block} Block.`);
    } else if (m.type === 'buff') {
      c.log.push(`${e.name} gains ${m.str} Strength.`);
    } else if (m.type === 'debuff') {
      if (m.vuln) { c.player.vuln += m.vuln; c.log.push(`You are Vulnerable ${m.vuln}.`); }
      if (m.weak) { c.player.weak += m.weak; c.log.push(`You are Weak ${m.weak}.`); }
    }
    if (m.heal) { e.hp = Math.min(e.maxHp, e.hp + m.heal); c.log.push(`${e.name} heals ${m.heal}.`); }
    if (m.str) { e.str += m.str; }
  }
  // Block fades at the end of the round; statuses tick down.
  c.player.block = 0;
  for (const e of c.enemies) e.block = 0;
  if (c.player.vuln > 0) c.player.vuln -= 1;
  if (c.player.weak > 0) c.player.weak -= 1;
  for (const e of c.enemies) {
    if (e.vuln > 0) e.vuln -= 1;
    if (e.weak > 0) e.weak -= 1;
  }
  if (c.player.hp <= 0) {
    c.over = true;
    c.won = false;
    c.log.push('You fall...');
    return;
  }
  rollIntents(run, c);
  startTurn(run, c);
}

// Human-readable intent line, shown above each enemy before it acts.
export function intentText(e) {
  const m = e.intent;
  if (!m) return '';
  if (m.type === 'attack') {
    const total = (m.dmg + e.str) * (m.hits || 1);
    return `⚔️ ${m.label}: ${total} dmg${(m.hits || 1) > 1 ? ` (${m.hits}×${m.dmg + e.str})` : ''}`;
  }
  if (m.type === 'block') return `🛡️ ${m.label}: +${m.block} Block`;
  if (m.type === 'buff') return `💪 ${m.label}: +${m.str} Strength`;
  if (m.type === 'debuff') {
    const parts = [];
    if (m.vuln) parts.push(`Vulnerable ${m.vuln}`);
    if (m.weak) parts.push(`Weak ${m.weak}`);
    return `😈 ${m.label}: ${parts.join(' + ')}`;
  }
  return m.label;
}
