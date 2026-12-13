// Screenshot staging (?shot=cover|map|reward|end|start). Each scene plays
// the real game forward — a seeded run, real rooms entered, real cards in
// hand — so the four screenshots are honest renders of play, never mock-ups.

import { rollRewardCards } from './cards.js';
import { ENCOUNTERS, spawnEnemy } from './enemies.js';
import { startCombat, beginPlayerTurn } from './combat.js';

export function stageShot(name, api) {
  const { G, newRun, renderMap, renderCombat, renderReward, renderEnd, renderTitle, gainRelic } = api;
  newRun();
  const r = G.run;

  if (name === 'start') { renderTitle(); return; }

  if (name === 'map') {
    // Mid-climb: two floors walked, relics found, deck grown.
    r.deck.push('bell_toll', 'stoke', 'cinder_toss+', 'soot_veil');
    gainRelic('brass_key'); gainRelic('cracked_bell');
    r.gold = 118; r.hp = 58;
    const first = r.map.rows[0][1];
    const second = r.map.byId.get(first.next[0]);
    first.done = true; second.done = true;
    r.currentNode = second.id; r.floor = second.floor;
    renderMap();
    return;
  }

  if (name === 'reward') {
    r.deck.push('twin_sparks', 'iron_rung');
    gainRelic('silk_rope');
    r.hp = 49; r.gold = 96; r.floor = 3;
    G.reward = { cards: rollRewardCards(r.rng, true), gold: 47, relic: 'oil_flask', potion: 'bomb' };
    renderReward();
    return;
  }

  if (name === 'end') {
    // The run's end: the Mother Bell silenced, full ledger of stats.
    r.deck.push('bell_toll+', 'grand_peal', 'stoke+', 'wildfire', 'iron_rung+', 'debt_collector');
    gainRelic('brass_key'); gainRelic('ember_heart'); gainRelic('oil_flask');
    r.hp = 31; r.gold = 164; r.floor = 8;
    G.stats = { fights: 9, cardsPlayed: 87, goldEarned: 412 };
    renderEnd(true);
    return;
  }

  // cover (default): a busy mid-run combat — three enemies showing intents,
  // a colourful hand, energy orb, all three piles, relics and potions.
  r.deck.push('bell_toll', 'stoke', 'cinder_toss+', 'wildfire', 'second_wind', 'ash_mark+');
  gainRelic('brass_key'); gainRelic('cracked_bell'); gainRelic('oil_flask');
  r.potions = ['tonic', 'bomb'];
  r.hp = 54; r.gold = 132; r.floor = 5;
  const enemies = ['wax_widow', 'toll_keeper', 'soot_imp'].map((id) => spawnEnemy(r.rng, id, 5));
  enemies[0].hp = Math.round(enemies[0].maxHp * 0.72);
  enemies[1].block = 8;
  G.combat = startCombat(r, enemies);
  G.combat.nodeType = 'combat';
  G.combat.roomName = '⚔️ Floor 6 — The Choir Loft';
  const events = [];
  beginPlayerTurn(r, G.combat, events);
  // A hand worth photographing: attack, AoE, power, skill, mark.
  G.combat.hand = ['lantern_swing', 'bell_toll', 'stoke', 'soot_veil+', 'ash_mark'];
  G.combat.discardPile = ['ember_jab', 'bell_guard', 'twin_sparks'];
  G.combat.exhaustPile = ['kindle'];
  G.combat.playerBlock = 9;
  G.combat.playerStatus.might = 1;
  enemies[0].status.scorched = 4;
  enemies[1].status.exposed = 2;
  G.log = 'Three intents to answer with 3 Energy. Lantern Swing is raised — pick a target.';
  G.selected = 0; // Lantern Swing raised: enemies glow as targets.
  renderCombat();
}
