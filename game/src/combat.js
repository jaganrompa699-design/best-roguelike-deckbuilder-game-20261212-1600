// Combat engine: turns, energy, piles and statuses. Pure state transitions
// with an event list the renderer turns into damage numbers, shakes and log
// lines — the rules never touch the DOM, so they stay testable and seeded.

import { CARDS } from './cards.js';
import { rollIntent } from './enemies.js';

export function startCombat(run, enemies) {
  const combat = {
    enemies, turn: 0, energy: 0, maxEnergy: 3,
    drawPile: run.rng.shuffle(run.deck), hand: [], discardPile: [], exhaustPile: [],
    playerBlock: 0, playerStatus: { scorched: 0, exposed: 0, dulled: 0, might: 0 },
    firstAttackUsed: false, over: false, won: false, log: [],
  };
  if (run.relics.includes('brass_key')) combat.playerBlock += 6;
  if (run.relics.includes('cracked_bell')) {
    for (const e of enemies) e.status.scorched += 2;
  }
  for (const e of enemies) rollIntent(run.rng, e);
  return combat;
}

export function drawCards(run, combat, n, events) {
  for (let i = 0; i < n; i++) {
    if (combat.drawPile.length === 0) {
      if (combat.discardPile.length === 0) break;
      combat.drawPile = run.rng.shuffle(combat.discardPile);
      combat.discardPile = [];
      events.push({ kind: 'log', text: 'Discard pile shuffled back into the deck.' });
    }
    if (combat.hand.length >= 10) break;
    combat.hand.push(combat.drawPile.pop());
  }
}

export function beginPlayerTurn(run, combat, events) {
  combat.turn += 1;
  combat.energy = combat.maxEnergy;
  combat.firstAttackUsed = false;
  if (combat.turn > 1) combat.playerBlock = 0;
  // Scorched burns Wren first, then fades.
  if (combat.playerStatus.scorched > 0) {
    const burn = combat.playerStatus.scorched;
    combat.playerStatus.scorched -= 1;
    damagePlayer(run, combat, burn, events, 'Scorched');
    if (combat.over) return;
  }
  const draw = 5 + (combat.turn === 1 && run.relics.includes('silk_rope') ? 1 : 0);
  drawCards(run, combat, draw, events);
  events.push({ kind: 'sfx', name: 'draw' });
}

function scaledDamage(base, attackerStatus, defenderStatus) {
  let dmg = base + (attackerStatus.might || 0);
  if (attackerStatus.dulled > 0) dmg = Math.floor(dmg * 0.75);
  if (defenderStatus.exposed > 0) dmg = Math.floor(dmg * 1.5);
  return Math.max(0, dmg);
}

export function damageEnemy(run, combat, enemy, base, events, source = '') {
  if (enemy.dead) return;
  let dmg = scaledDamage(base, combat.playerStatus, enemy.status);
  if (run.relics.includes('oil_flask') && !combat.firstAttackUsed && source === 'attack') {
    dmg += 4; combat.firstAttackUsed = true;
    events.push({ kind: 'log', text: 'Oil Flask flares: +4 damage.' });
  }
  const blocked = Math.min(enemy.block, dmg);
  enemy.block -= blocked;
  const through = dmg - blocked;
  enemy.hp -= through;
  events.push({ kind: 'floater', target: enemy.uid, text: through > 0 ? `-${through}` : 'Blocked', cls: through > 0 ? '' : 'block' });
  events.push({ kind: 'sfx', name: through >= 14 ? 'bigHit' : 'hit' });
  if (enemy.hp <= 0 && !enemy.dead) {
    enemy.hp = 0; enemy.dead = true;
    events.push({ kind: 'log', text: `${enemy.name} is silenced.` });
    events.push({ kind: 'sfx', name: 'bell' });
  }
  checkEnd(combat, events);
}

export function damagePlayer(run, combat, base, events, source = '') {
  const dmg = Math.max(0, base);
  const blocked = Math.min(combat.playerBlock, dmg);
  combat.playerBlock -= blocked;
  const through = dmg - blocked;
  run.hp -= through;
  events.push({ kind: 'floater', target: 'hero', text: through > 0 ? `-${through}` : 'Blocked', cls: through > 0 ? 'hurt' : 'block' });
  if (through > 0) events.push({ kind: 'sfx', name: 'hurt' });
  if (run.hp <= 0) {
    run.hp = 0; combat.over = true; combat.won = false;
    events.push({ kind: 'log', text: 'The lantern goes out…' });
    events.push({ kind: 'sfx', name: 'defeat' });
  }
}

function checkEnd(combat, events) {
  if (!combat.over && combat.enemies.every((e) => e.dead)) {
    combat.over = true; combat.won = true;
    events.push({ kind: 'log', text: 'The room falls silent. The way up is open.' });
    events.push({ kind: 'sfx', name: 'victory' });
  }
}

export function canPlay(combat, cardId) {
  return !combat.over && CARDS[cardId].cost <= combat.energy;
}

// Plays hand[index]; target is an enemy object for single-target cards.
export function playCard(run, combat, index, target, events) {
  const cardId = combat.hand[index];
  const card = CARDS[cardId];
  if (!card || !canPlay(combat, cardId)) return false;
  combat.energy -= card.cost;
  combat.hand.splice(index, 1);
  events.push({ kind: 'sfx', name: 'card' });
  const targets = card.target === 'all'
    ? combat.enemies.filter((e) => !e.dead)
    : card.target === 'enemy' ? [target].filter(Boolean) : [];
  if (card.dmg) {
    for (const enemy of targets) {
      for (let h = 0; h < (card.hits || 1); h++) {
        damageEnemy(run, combat, enemy, card.dmg, events, 'attack');
      }
    }
  }
  if (card.apply) {
    for (const enemy of targets) {
      for (const [status, stacks] of Object.entries(card.apply)) {
        enemy.status[status] += stacks;
        events.push({ kind: 'floater', target: enemy.uid, text: `${status} +${stacks}`, cls: 'block' });
      }
    }
  }
  if (card.block) {
    combat.playerBlock += card.block;
    events.push({ kind: 'floater', target: 'hero', text: `🛡️ +${card.block}`, cls: 'block' });
    events.push({ kind: 'sfx', name: 'block' });
  }
  if (card.might) {
    combat.playerStatus.might += card.might;
    events.push({ kind: 'floater', target: 'hero', text: `💪 Might +${card.might}`, cls: 'heal' });
  }
  if (card.energy) combat.energy += card.energy;
  if (card.heal) {
    const healed = Math.min(run.maxHp - run.hp, card.heal);
    run.hp += healed;
    events.push({ kind: 'floater', target: 'hero', text: `+${healed} HP`, cls: 'heal' });
    events.push({ kind: 'sfx', name: 'heal' });
  }
  if (card.gold) {
    run.gold += card.gold;
    events.push({ kind: 'floater', target: 'hero', text: `+${card.gold} 🪙`, cls: 'heal' });
    events.push({ kind: 'sfx', name: 'coin' });
  }
  if (card.draw) drawCards(run, combat, card.draw, events);
  if (card.exhaust || card.type === 'power') combat.exhaustPile.push(cardId);
  else combat.discardPile.push(cardId);
  events.push({ kind: 'log', text: `Wren plays ${card.name}.` });
  checkEnd(combat, events);
  return true;
}

// Enemy phase: Scorched ticks, then each living enemy performs the intent
// it showed all turn — what you read is exactly what happens.
export function endPlayerTurn(run, combat, events) {
  combat.discardPile.push(...combat.hand);
  combat.hand = [];
  for (const enemy of combat.enemies) {
    if (combat.over) break;
    if (enemy.dead) continue;
    if (enemy.status.scorched > 0) {
      const burn = enemy.status.scorched;
      enemy.status.scorched -= 1;
      enemy.hp -= burn;
      events.push({ kind: 'floater', target: enemy.uid, text: `🔥 -${burn}`, cls: '' });
      if (enemy.hp <= 0) {
        enemy.hp = 0; enemy.dead = true;
        events.push({ kind: 'log', text: `${enemy.name} burns away.` });
        checkEnd(combat, events);
        continue;
      }
    }
    enemy.block = 0;
    const move = enemy.intent;
    if (!move) continue;
    if (move.kind === 'atk' || move.kind === 'atk2' || move.kind === 'mix') {
      const hits = move.hits || 1;
      for (let h = 0; h < hits; h++) {
        const dmg = scaledDamage(move.dmg, enemy.status, combat.playerStatus);
        events.push({ kind: 'log', text: `${enemy.name} hits for ${dmg}.` });
        damagePlayer(run, combat, dmg, events, 'attack');
        if (combat.over) break;
      }
    }
    if (move.block) {
      enemy.block += move.block;
      events.push({ kind: 'log', text: `${enemy.name} guards for ${move.block}.` });
    }
    if (move.might) {
      enemy.status.might += move.might;
      events.push({ kind: 'log', text: `${enemy.name} grows stronger (+${move.might} Might).` });
    }
    if (move.apply) {
      for (const [status, stacks] of Object.entries(move.apply)) {
        combat.playerStatus[status] += stacks;
      }
      events.push({ kind: 'log', text: `${enemy.name} curses Wren: ${Object.keys(move.apply).join(' + ')}.` });
    }
  }
  // Timed statuses fade at the end of the round; Might is permanent.
  for (const e of combat.enemies) {
    if (e.status.exposed > 0) e.status.exposed -= 1;
    if (e.status.dulled > 0) e.status.dulled -= 1;
    if (!e.dead) rollIntent(run.rng, e);
  }
  if (combat.playerStatus.exposed > 0) combat.playerStatus.exposed -= 1;
  if (combat.playerStatus.dulled > 0) combat.playerStatus.dulled -= 1;
  if (!combat.over) beginPlayerTurn(run, combat, events);
}
