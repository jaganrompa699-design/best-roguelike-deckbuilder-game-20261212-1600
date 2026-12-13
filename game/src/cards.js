// The card pool of Cinder Ledger. Every card is data: cost, type, rarity and
// a small effect record the combat engine interprets (damage, block, draw,
// energy, statuses, healing, exhaust). Upgraded copies carry a "+" in the id
// and stronger numbers, so a deck is just a list of card ids.
//
// Statuses (all original to this game):
//   Scorched — burns for its stacks at the start of the owner's turn, then -1.
//   Exposed  — takes 50% more damage from attacks.
//   Dulled   — deals 25% less attack damage.
//   Might    — each stack adds +1 damage to every attack hit.

export const CARDS = {
  // ---- starting deck ----
  ember_jab:      { name: 'Ember Jab', cost: 1, type: 'attack', rarity: 'starter', art: '🔥', target: 'enemy', dmg: 6, text: 'Deal 6 damage.' },
  'ember_jab+':   { name: 'Ember Jab+', cost: 1, type: 'attack', rarity: 'starter', art: '🔥', target: 'enemy', dmg: 9, text: 'Deal 9 damage.' },
  bell_guard:     { name: 'Bell Guard', cost: 1, type: 'skill', rarity: 'starter', art: '🔔', block: 5, text: 'Gain 5 Block.' },
  'bell_guard+':  { name: 'Bell Guard+', cost: 1, type: 'skill', rarity: 'starter', art: '🔔', block: 8, text: 'Gain 8 Block.' },
  lantern_swing:  { name: 'Lantern Swing', cost: 2, type: 'attack', rarity: 'starter', art: '🏮', target: 'enemy', dmg: 11, text: 'Deal 11 damage.' },
  'lantern_swing+': { name: 'Lantern Swing+', cost: 2, type: 'attack', rarity: 'starter', art: '🏮', target: 'enemy', dmg: 15, text: 'Deal 15 damage.' },
  // ---- common rewards ----
  twin_sparks:    { name: 'Twin Sparks', cost: 1, type: 'attack', rarity: 'common', art: '✨', target: 'enemy', dmg: 4, hits: 2, text: 'Deal 4 damage twice.' },
  'twin_sparks+': { name: 'Twin Sparks+', cost: 1, type: 'attack', rarity: 'common', art: '✨', target: 'enemy', dmg: 5, hits: 2, text: 'Deal 5 damage twice.' },
  soot_veil:      { name: 'Soot Veil', cost: 1, type: 'skill', rarity: 'common', art: '🌫️', block: 4, draw: 1, text: 'Gain 4 Block. Draw 1 card.' },
  'soot_veil+':   { name: 'Soot Veil+', cost: 1, type: 'skill', rarity: 'common', art: '🌫️', block: 7, draw: 1, text: 'Gain 7 Block. Draw 1 card.' },
  kindle:         { name: 'Kindle', cost: 0, type: 'skill', rarity: 'common', art: '🕯️', energy: 1, exhaust: true, text: 'Gain 1 Energy. Exhaust.' },
  'kindle+':      { name: 'Kindle+', cost: 0, type: 'skill', rarity: 'common', art: '🕯️', energy: 2, exhaust: true, text: 'Gain 2 Energy. Exhaust.' },
  ash_mark:       { name: 'Ash Mark', cost: 1, type: 'attack', rarity: 'common', art: '🖋️', target: 'enemy', dmg: 5, apply: { exposed: 2 }, text: 'Deal 5 damage. Apply 2 Exposed.' },
  'ash_mark+':    { name: 'Ash Mark+', cost: 1, type: 'attack', rarity: 'common', art: '🖋️', target: 'enemy', dmg: 7, apply: { exposed: 3 }, text: 'Deal 7 damage. Apply 3 Exposed.' },
  cinder_toss:    { name: 'Cinder Toss', cost: 1, type: 'attack', rarity: 'common', art: '☄️', target: 'enemy', dmg: 4, apply: { scorched: 3 }, text: 'Deal 4 damage. Apply 3 Scorched.' },
  'cinder_toss+': { name: 'Cinder Toss+', cost: 1, type: 'attack', rarity: 'common', art: '☄️', target: 'enemy', dmg: 6, apply: { scorched: 4 }, text: 'Deal 6 damage. Apply 4 Scorched.' },
  steady_breath:  { name: 'Steady Breath', cost: 1, type: 'skill', rarity: 'common', art: '🍃', block: 6, heal: 2, text: 'Gain 6 Block. Heal 2 HP.' },
  'steady_breath+': { name: 'Steady Breath+', cost: 1, type: 'skill', rarity: 'common', art: '🍃', block: 9, heal: 3, text: 'Gain 9 Block. Heal 3 HP.' },
  rope_pull:      { name: 'Rope Pull', cost: 1, type: 'attack', rarity: 'common', art: '🪢', target: 'enemy', dmg: 7, apply: { dulled: 1 }, text: 'Deal 7 damage. Apply 1 Dulled.' },
  'rope_pull+':   { name: 'Rope Pull+', cost: 1, type: 'attack', rarity: 'common', art: '🪢', target: 'enemy', dmg: 10, apply: { dulled: 2 }, text: 'Deal 10 damage. Apply 2 Dulled.' },
  ledger_page:    { name: 'Ledger Page', cost: 1, type: 'skill', rarity: 'common', art: '📄', draw: 2, text: 'Draw 2 cards.' },
  'ledger_page+': { name: 'Ledger Page+', cost: 0, type: 'skill', rarity: 'common', art: '📄', draw: 2, text: 'Draw 2 cards.' },
  // ---- uncommon ----
  bell_toll:      { name: 'Bell Toll', cost: 2, type: 'attack', rarity: 'uncommon', art: '🎐', target: 'all', dmg: 8, text: 'Deal 8 damage to ALL enemies.' },
  'bell_toll+':   { name: 'Bell Toll+', cost: 2, type: 'attack', rarity: 'uncommon', art: '🎐', target: 'all', dmg: 11, text: 'Deal 11 damage to ALL enemies.' },
  iron_rung:      { name: 'Iron Rung', cost: 2, type: 'skill', rarity: 'uncommon', art: '🪜', block: 13, text: 'Gain 13 Block.' },
  'iron_rung+':   { name: 'Iron Rung+', cost: 2, type: 'skill', rarity: 'uncommon', art: '🪜', block: 17, text: 'Gain 17 Block.' },
  stoke:          { name: 'Stoke the Fire', cost: 1, type: 'power', rarity: 'uncommon', art: '♨️', might: 1, text: 'Gain 1 Might. (Attacks hit +1.)' },
  'stoke+':       { name: 'Stoke the Fire+', cost: 1, type: 'power', rarity: 'uncommon', art: '♨️', might: 2, text: 'Gain 2 Might. (Attacks hit +2.)' },
  wildfire:       { name: 'Wildfire', cost: 2, type: 'attack', rarity: 'uncommon', art: '🌋', target: 'all', apply: { scorched: 5 }, text: 'Apply 5 Scorched to ALL enemies.' },
  'wildfire+':    { name: 'Wildfire+', cost: 2, type: 'attack', rarity: 'uncommon', art: '🌋', target: 'all', apply: { scorched: 7 }, text: 'Apply 7 Scorched to ALL enemies.' },
  second_wind:    { name: 'Second Wind', cost: 1, type: 'skill', rarity: 'uncommon', art: '💨', block: 5, energy: 1, draw: 1, text: 'Gain 5 Block, 1 Energy. Draw 1.' },
  'second_wind+': { name: 'Second Wind+', cost: 1, type: 'skill', rarity: 'uncommon', art: '💨', block: 8, energy: 1, draw: 1, text: 'Gain 8 Block, 1 Energy. Draw 1.' },
  debt_collector: { name: 'Debt Collector', cost: 2, type: 'attack', rarity: 'uncommon', art: '🧾', target: 'enemy', dmg: 10, gold: 12, text: 'Deal 10 damage. Gain 12 Cinders.' },
  'debt_collector+': { name: 'Debt Collector+', cost: 2, type: 'attack', rarity: 'uncommon', art: '🧾', target: 'enemy', dmg: 14, gold: 18, text: 'Deal 14 damage. Gain 18 Cinders.' },
  glass_chime:    { name: 'Glass Chime', cost: 0, type: 'attack', rarity: 'uncommon', art: '🔮', target: 'enemy', dmg: 5, exhaust: true, text: 'Deal 5 damage. Exhaust.' },
  'glass_chime+': { name: 'Glass Chime+', cost: 0, type: 'attack', rarity: 'uncommon', art: '🔮', target: 'enemy', dmg: 8, exhaust: true, text: 'Deal 8 damage. Exhaust.' },
  // ---- rare ----
  grand_peal:     { name: 'The Grand Peal', cost: 3, type: 'attack', rarity: 'rare', art: '👑', target: 'all', dmg: 16, apply: { dulled: 1 }, text: 'Deal 16 damage to ALL enemies. Apply 1 Dulled to each.' },
  'grand_peal+':  { name: 'The Grand Peal+', cost: 3, type: 'attack', rarity: 'rare', art: '👑', target: 'all', dmg: 21, apply: { dulled: 2 }, text: 'Deal 21 damage to ALL enemies. Apply 2 Dulled to each.' },
  phoenix_ledger: { name: 'Phoenix Ledger', cost: 2, type: 'power', rarity: 'rare', art: '🦚', heal: 6, might: 1, draw: 1, text: 'Heal 6 HP. Gain 1 Might. Draw 1.' },
  'phoenix_ledger+': { name: 'Phoenix Ledger+', cost: 2, type: 'power', rarity: 'rare', art: '🦚', heal: 10, might: 2, draw: 1, text: 'Heal 10 HP. Gain 2 Might. Draw 1.' },
  falling_bell:   { name: 'Falling Bell', cost: 3, type: 'attack', rarity: 'rare', art: '💥', target: 'enemy', dmg: 26, text: 'Deal 26 damage.' },
  'falling_bell+': { name: 'Falling Bell+', cost: 3, type: 'attack', rarity: 'rare', art: '💥', target: 'enemy', dmg: 34, text: 'Deal 34 damage.' },
  unburnt_page:   { name: 'The Unburnt Page', cost: 1, type: 'skill', rarity: 'rare', art: '📜', block: 10, draw: 2, exhaust: true, text: 'Gain 10 Block. Draw 2. Exhaust.' },
  'unburnt_page+': { name: 'The Unburnt Page+', cost: 1, type: 'skill', rarity: 'rare', art: '📜', block: 14, draw: 3, exhaust: true, text: 'Gain 14 Block. Draw 3. Exhaust.' },
};

export const STARTER_DECK = [
  'ember_jab', 'ember_jab', 'ember_jab', 'ember_jab',
  'bell_guard', 'bell_guard', 'bell_guard', 'bell_guard',
  'lantern_swing', 'ash_mark', 'soot_veil',
];

export const REWARD_POOL = Object.keys(CARDS).filter(
  (id) => !id.endsWith('+') && CARDS[id].rarity !== 'starter',
);

export function rollRewardCards(rng, elite = false) {
  const weighted = [];
  for (const id of REWARD_POOL) {
    const r = CARDS[id].rarity;
    const w = r === 'rare' ? (elite ? 3 : 1) : r === 'uncommon' ? 4 : 7;
    for (let i = 0; i < w; i++) weighted.push(id);
  }
  const picks = [];
  while (picks.length < 3) {
    const id = rng.pick(weighted);
    if (!picks.includes(id)) picks.push(id);
  }
  return picks;
}

export function upgradeOf(cardId) {
  return !cardId.endsWith('+') && CARDS[cardId + '+'] ? cardId + '+' : null;
}

export function shopPrice(cardId) {
  const rarity = CARDS[cardId].rarity;
  return rarity === 'rare' ? 150 : rarity === 'uncommon' ? 95 : 60;
}

export const RELICS = {
  brass_key:   { name: 'Brass Key', icon: '🗝️', text: 'Start each combat with 6 Block.' },
  ember_heart: { name: 'Ember Heart', icon: '🧡', text: '+12 Max HP, heal 12 now.' },
  cracked_bell:{ name: 'Cracked Bell', icon: '🔔', text: 'Enemies start combat with 2 Scorched.' },
  silk_rope:   { name: 'Silk Rope', icon: '🧵', text: 'Draw 1 extra card on turn 1.' },
  coin_purse:  { name: 'Coin Purse', icon: '👛', text: 'Gain 25% more Cinders.' },
  oil_flask:   { name: 'Oil Flask', icon: '🫙', text: 'Your first attack each turn deals +4.' },
};

export const POTIONS = {
  tonic:  { name: 'Ember Tonic', icon: '🧪', text: 'Heal 14 HP.' },
  bomb:   { name: 'Soot Bomb', icon: '💣', text: 'Deal 12 damage to ALL enemies.' },
  surge:  { name: 'Surge Draught', icon: '⚡', text: 'Gain 2 Energy and draw 2.' },
};
