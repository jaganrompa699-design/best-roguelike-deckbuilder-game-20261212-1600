// The denizens of the Drowned Bellworks. Each enemy is a portrait recipe
// (body shape, palette, eyes, horns, accessory) drawn as inline SVG, a hit
// point range, and an intent pattern the player can read and plan around.
// Intent kinds: atk (damage), atk2 (two hits), def (block), buff (might),
// debuff (applies Dulled/Exposed to Wren), mix (attack + block).

export const ENEMIES = {
  soot_imp: {
    name: 'Soot Imp', hp: [20, 26], shape: 'imp', hue: '#8e4a3a', belly: '#d99a6c', eyes: 2, horns: 'curved', acc: 'tail',
    moves: [
      { kind: 'atk', dmg: 6, label: '⚔️ Attack 6' },
      { kind: 'atk', dmg: 8, label: '⚔️ Attack 8' },
      { kind: 'buff', might: 2, label: '⬆️ Stoking +2 Might' },
    ],
  },
  drowned_acolyte: {
    name: 'Drowned Acolyte', hp: [26, 32], shape: 'hood', hue: '#3a5a7a', belly: '#9fc4e0', eyes: 2, horns: 'none', acc: 'candle',
    moves: [
      { kind: 'atk', dmg: 7, label: '⚔️ Attack 7' },
      { kind: 'def', block: 10, label: '🛡️ Guard 10' },
      { kind: 'debuff', apply: { dulled: 1 }, label: '🌫️ Dulling Chant' },
    ],
  },
  bell_rat: {
    name: 'Bell Rat', hp: [15, 20], shape: 'rat', hue: '#6b6f7d', belly: '#c9ccd6', eyes: 2, horns: 'none', acc: 'bell',
    moves: [
      { kind: 'atk2', dmg: 3, hits: 2, label: '⚔️ Gnaw 3×2' },
      { kind: 'atk', dmg: 7, label: '⚔️ Attack 7' },
    ],
  },
  cinder_golem: {
    name: 'Cinder Golem', hp: [44, 53], shape: 'golem', hue: '#5a4a42', belly: '#ff9a4e', eyes: 1, horns: 'stone', acc: 'core',
    moves: [
      { kind: 'atk', dmg: 12, label: '⚔️ Slam 12' },
      { kind: 'def', block: 14, label: '🛡️ Harden 14' },
      { kind: 'atk', dmg: 15, label: '⚔️ Slam 15' },
    ],
  },
  wax_widow: {
    name: 'Wax Widow', hp: [29, 36], shape: 'spider', hue: '#7a3a5e', belly: '#e8b7d4', eyes: 4, horns: 'none', acc: 'candle',
    moves: [
      { kind: 'atk', dmg: 9, label: '⚔️ Bite 9' },
      { kind: 'debuff', apply: { exposed: 2 }, label: '🕸️ Wax Web — Exposed' },
      { kind: 'atk2', dmg: 4, hits: 2, label: '⚔️ Skitter 4×2' },
    ],
  },
  toll_keeper: {
    name: 'Toll Keeper', hp: [37, 46], shape: 'hood', hue: '#7a6a2e', belly: '#e8d48a', eyes: 2, horns: 'curved', acc: 'ledger',
    moves: [
      { kind: 'mix', dmg: 8, block: 8, label: '⚔️🛡️ Toll 8 + Guard 8' },
      { kind: 'atk', dmg: 11, label: '⚔️ Attack 11' },
      { kind: 'buff', might: 2, label: '⬆️ Interest +2 Might' },
    ],
  },
  flood_serpent: {
    name: 'Flood Serpent', hp: [34, 42], shape: 'serpent', hue: '#2e6b5e', belly: '#a8e0c8', eyes: 2, horns: 'fin', acc: 'none',
    moves: [
      { kind: 'atk2', dmg: 5, hits: 2, label: '⚔️ Coil 5×2' },
      { kind: 'atk', dmg: 13, label: '⚔️ Lunge 13' },
      { kind: 'def', block: 12, label: '🛡️ Submerge 12' },
    ],
  },
  choir_of_ash: {
    name: 'Choir of Ash', hp: [49, 58], shape: 'choir', hue: '#4a3a6b', belly: '#c4a8e8', eyes: 3, horns: 'halo', acc: 'candle',
    moves: [
      { kind: 'debuff', apply: { dulled: 2 }, label: '🎵 Dirge — Dulled 2' },
      { kind: 'atk', dmg: 14, label: '⚔️ Crescendo 14' },
      { kind: 'mix', dmg: 7, block: 12, label: '⚔️🛡️ Hymn 7 + Guard 12' },
    ],
  },
  // Boss: the last bell itself, rung by a drowned giant.
  mother_bell: {
    name: 'MOTHER BELL', hp: [108, 108], shape: 'boss', hue: '#8a6a1e', belly: '#ffd97a', eyes: 2, horns: 'crown', acc: 'bell', boss: true,
    moves: [
      { kind: 'atk', dmg: 15, label: '⚔️ First Toll 15' },
      { kind: 'mix', dmg: 9, block: 16, label: '⚔️🛡️ Bronze Guard 9+16' },
      { kind: 'atk2', dmg: 7, hits: 3, label: '⚔️ Triple Peal 7×3' },
      { kind: 'buff', might: 3, label: '⬆️ She Remembers +3 Might' },
      { kind: 'debuff', apply: { exposed: 2, dulled: 1 }, label: '🔔 Deafening — Exposed+Dulled' },
    ],
  },
};

export const ENCOUNTERS = {
  early: [['soot_imp'], ['bell_rat', 'bell_rat'], ['drowned_acolyte'], ['soot_imp', 'bell_rat']],
  mid: [['wax_widow'], ['toll_keeper'], ['soot_imp', 'drowned_acolyte'], ['flood_serpent'], ['bell_rat', 'bell_rat', 'bell_rat']],
  late: [['cinder_golem'], ['choir_of_ash'], ['wax_widow', 'toll_keeper'], ['flood_serpent', 'soot_imp']],
  elite: [['cinder_golem', 'soot_imp'], ['choir_of_ash'], ['toll_keeper', 'wax_widow']],
  boss: [['mother_bell']],
};

export function spawnEnemy(rng, id, floor) {
  const def = ENEMIES[id];
  const scale = 1 + Math.max(0, floor - 1) * 0.06;
  const hp = Math.round(rng.int(def.hp[0], def.hp[1]) * (def.boss ? 1 : scale));
  return {
    id, def, name: def.name, hp, maxHp: hp, block: 0,
    status: { scorched: 0, exposed: 0, dulled: 0, might: 0 },
    moveIndex: rng.int(0, def.moves.length - 1),
    intent: null, dead: false, uid: Math.floor(rng.next() * 1e9),
  };
}

export function rollIntent(rng, enemy) {
  // Mostly walk the pattern (readable), sometimes skip a beat (surprising).
  if (rng.chance(0.72)) enemy.moveIndex = (enemy.moveIndex + 1) % enemy.def.moves.length;
  else enemy.moveIndex = rng.int(0, enemy.def.moves.length - 1);
  const move = enemy.def.moves[enemy.moveIndex];
  // The banner must tell the truth: fold Might and Dulled into the shown
  // damage, so what the player reads is exactly what will land.
  let label = move.label;
  if (move.dmg) {
    let shown = move.dmg + enemy.status.might;
    if (enemy.status.dulled > 0) shown = Math.floor(shown * 0.75);
    label = label.replace(String(move.dmg), String(shown));
  }
  enemy.intent = { ...move, label };
  return enemy.intent;
}
