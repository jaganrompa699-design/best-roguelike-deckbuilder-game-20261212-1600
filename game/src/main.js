// Cinder Ledger — climb the Drowned Bellworks, one room at a time.
// Wren the lantern-keeper owes the tower a debt of light. Every room is a
// page in the ledger: fight it with a deck of ember cards, rest, shop, or
// gamble on a strange event — until the Mother Bell, whose toll ends the run.
//
// Controls: mouse to play cards and pick rooms; 1–5 select a card, E ends
// the turn, D views the deck, H help, M mute, Esc cancels/closes.

import { CARDS, STARTER_DECK, RELICS, POTIONS, rollRewardCards, shopPrice, upgradeOf } from './cards.js';
import { ENCOUNTERS, spawnEnemy } from './enemies.js';
import { buildMap, reachableFrom, NODE_TYPES, FLOOR_NAMES } from './map.js';
import { startCombat, beginPlayerTurn, playCard, endPlayerTurn, canPlay, damageEnemy, drawCards } from './combat.js';
import { cardHtml, statusHtml, enemyPortrait, heroPortrait, paintBackdrop, esc } from './render.js';
import { makeRng, seedFromQuery } from './random.js';
import { sfx, setMuted, isMuted, unlockAudio } from './audio.js';
import { stageShot } from './shots.js';

const app = document.getElementById('app');
const overlay = document.getElementById('overlay');
const floaters = document.getElementById('floaters');
const backdrop = document.getElementById('backdrop');
const statusEl = document.getElementById('status');

const params = new URLSearchParams(location.search);
const { seed, label: seedLabel } = seedFromQuery();

export const G = {
  screen: 'title', run: null, combat: null, selected: -1,
  reward: null, shop: null, event: null, log: '', busy: false,
  stats: { fights: 0, cardsPlayed: 0, goldEarned: 0 },
};

function newRun() {
  const rng = makeRng(seed);
  G.run = {
    rng, seed, hp: 82, maxHp: 82, gold: 60,
    deck: STARTER_DECK.slice(), relics: [], potions: ['tonic'],
    map: buildMap(rng), currentNode: null, floor: 0, visited: [],
  };
  G.stats = { fights: 0, cardsPlayed: 0, goldEarned: 0 };
  G.combat = null; G.selected = -1;
}

function gainGold(n) {
  const total = G.run.relics.includes('coin_purse') ? Math.round(n * 1.25) : n;
  G.run.gold += total; G.stats.goldEarned += total;
  return total;
}

function gainRelic(id) {
  if (G.run.relics.includes(id)) { gainGold(40); return 'Already owned — sold for Cinders.'; }
  G.run.relics.push(id);
  if (id === 'ember_heart') { G.run.maxHp += 12; G.run.hp = Math.min(G.run.maxHp, G.run.hp + 12); }
  return RELICS[id].text;
}

function randomRelic() {
  const missing = Object.keys(RELICS).filter((id) => !G.run.relics.includes(id));
  return missing.length ? G.run.rng.pick(missing) : null;
}

// ---- chrome ----------------------------------------------------------------
function topbarHtml() {
  const r = G.run;
  if (!r) return '';
  const hpPct = Math.max(0, Math.round((r.hp / r.maxHp) * 100));
  return `<div class="topbar">
    <span class="brand">🔔 CINDER LEDGER</span>
    <span class="stat">❤️ <span class="hpbar"><i style="width:${hpPct}%"></i></span> <b>${r.hp}/${r.maxHp}</b></span>
    <span class="stat">🪙 <b>${r.gold}</b> Cinders</span>
    <span class="stat">🗺️ Floor <b>${Math.min(r.floor + 1, 9)}/9</b></span>
    <span class="stat">🂠 Deck <b>${r.deck.length}</b></span>
    <span class="relics">${r.relics.map((id) => `<span class="relic" title="${esc(RELICS[id].name)} — ${esc(RELICS[id].text)}">${RELICS[id].icon}</span>`).join('')}</span>
    <span class="spacer"></span>
    <button class="chipbtn" data-action="deck">Deck [D]</button>
    <button class="chipbtn" data-action="help">Help [H]</button>
    <button class="chipbtn" data-action="mute">${isMuted() ? '🔇 Sound [M]' : '🔊 Sound [M]'}</button>
  </div>`;
}

function announce(text) { statusEl.textContent = text; }

// ---- title -----------------------------------------------------------------
function renderTitle() {
  G.screen = 'title';
  paintBackdrop(backdrop, 'title', seed);
  app.innerHTML = `<div class="title-screen">
    <h1>CINDER LEDGER</h1>
    <h2>CLIMB THE DROWNED BELLWORKS</h2>
    <p>Wren the lantern-keeper owes the tower a debt of light. Fight room by room
    with a deck of ember cards — read every enemy <b>intent</b>, spend your
    <b>3 Energy</b> wisely, grow the deck, and ring the <b>Mother Bell</b> at the top.
    Her toll ends the run, one way or the other.</p>
    <button class="bigbtn" data-action="start">🏮 Begin the Climb</button>
    <div class="title-keys">Seed <b>${esc(seedLabel)}</b> · <b>Click</b> cards &amp; rooms · <b>1–5</b> select card ·
    <b>E</b> end turn · <b>D</b> deck · <b>H</b> help · <b>M</b> mute</div>
  </div>`;
  announce('Cinder Ledger. Press Begin the Climb.');
}

// ---- map -------------------------------------------------------------------
function renderMap() {
  G.screen = 'map';
  paintBackdrop(backdrop, 'map', seed);
  const { map } = G.run;
  const reachable = new Set(reachableFrom(map, G.run.currentNode));
  const lines = map.nodes.flatMap((n) => n.next.map((id) => {
    const t = map.byId.get(id);
    const hot = reachable.has(id) && (G.run.currentNode === n.id || !G.run.currentNode);
    const walked = n.done && t.done;
    return `<line x1="${n.x}" y1="${n.y - 54}" x2="${t.x}" y2="${t.y - 54}"
      stroke="${hot ? '#ffd97a' : walked ? '#9df0a8' : 'rgba(180,200,240,.4)'}"
      stroke-width="${hot ? 5 : 3}" stroke-dasharray="${hot ? '2 9' : '7 8'}" stroke-linecap="round"/>`;
  })).join('');
  const nodes = map.nodes.map((n) => {
    const meta = NODE_TYPES[n.type];
    const cls = ['node', n.type === 'boss' ? 'boss' : '',
      reachable.has(n.id) ? 'reachable' : '', n.done ? 'done' : '',
      G.run.currentNode === n.id ? 'current' : ''].join(' ');
    return `<button type="button" class="${cls}" style="left:${n.x}px;top:${n.y - 54}px"
      data-node="${n.id}" ${reachable.has(n.id) ? '' : 'disabled'}
      aria-label="${meta.label} room, floor ${n.floor + 1}">${meta.icon}<small>${meta.label}</small></button>`;
  }).join('');
  app.innerHTML = `${topbarHtml()}<div class="mapwrap">
    <h2>THE CLIMB</h2>
    <div class="sub">Choose a glowing room. Every road ends at the Mother Bell — the room that ends the run.</div>
    <svg class="mapsvg" width="1280" height="666" viewBox="0 0 1280 666">${lines}</svg>
    ${nodes}
    <div class="legend"><b>⚔️ Fight</b> earn a card · <b>💀 Elite</b> earn a relic<br>
    <b>🕯️ Rest</b> heal/upgrade · <b>🪙 Shop</b> buy cards<br>
    <b>❓ Event</b> gamble · <b>🧰 Cache</b> loot · <b>🔔 Boss</b> finale</div>
  </div>`;
  announce('Map. Choose a glowing room.');
}

// ---- combat ----------------------------------------------------------------
function intentClass(kind) {
  return kind === 'def' ? 'def' : kind === 'buff' || kind === 'debuff' ? 'buff' : kind === 'mix' ? 'mix' : 'atk';
}

function renderCombat() {
  G.screen = 'combat';
  const r = G.run, c = G.combat;
  paintBackdrop(backdrop, c.enemies.some((e) => e.def.boss) ? 'boss' : 'combat', seed + r.floor);
  const targeting = G.selected >= 0 && CARDS[c.hand[G.selected]]?.target === 'enemy';
  const enemies = c.enemies.map((e) => `
    <button type="button" class="enemy ${e.dead ? 'dead' : ''} ${targeting && !e.dead ? 'targetable' : ''}"
      data-enemy="${e.uid}" aria-label="${esc(e.name)}, ${e.hp} of ${e.maxHp} HP, intends ${esc(e.intent?.label || '')}">
      ${e.dead ? '' : `<span class="intent ${intentClass(e.intent.kind)}">${esc(e.intent.label)}</span>`}
      ${enemyPortrait(e.def, e.def.boss ? 248 : 196)}
      <div class="nameplate">${esc(e.name)}${e.block ? `<span class="blockbadge">🛡️ ${e.block}</span>` : ''}</div>
      <div class="ehp"><i style="width:${Math.max(0, (e.hp / e.maxHp) * 100)}%"></i><span>${e.hp} / ${e.maxHp} HP</span></div>
      <div class="statusrow">${statusHtml(e.status)}</div>
    </button>`).join('');
  const hand = c.hand.map((id, i) => cardHtml(id, {
    key: i + 1,
    cls: `${canPlay(c, id) ? '' : 'unplayable'} ${G.selected === i ? 'selected' : ''}`,
    attrs: `data-hand="${i}"`,
  })).join('');
  const potions = r.potions.map((id, i) =>
    `<button class="potion" data-potion="${i}" title="${esc(POTIONS[id].name)} — ${esc(POTIONS[id].text)}">${POTIONS[id].icon}</button>`).join('');
  app.innerHTML = `${topbarHtml()}<div class="combat">
    <div class="turnbanner">
      <div class="room">${esc(c.roomName)} · Turn ${c.turn}</div>
      <div class="hint">${targeting ? '🎯 Choose a target — or press Esc to cancel.'
        : 'Read the intents above each enemy. Play cards, then End Turn [E].'}</div>
    </div>
    ${G.log ? `<div class="logline">${esc(G.log)}</div>` : ''}
    <div class="floorline"></div>
    <div class="hero" id="hero">
      ${heroPortrait(190)}
      <div class="nameplate">Wren, Lantern-Keeper${c.playerBlock ? `<span class="blockbadge">🛡️ ${c.playerBlock}</span>` : ''}</div>
      <div class="hpnum">❤️ ${r.hp} / ${r.maxHp} HP</div>
      <div class="statusrow">${statusHtml(c.playerStatus)}</div>
      <div class="potions" style="justify-content:center;margin-top:4px">${potions}</div>
    </div>
    <div class="enemies">${enemies}</div>
    <div class="handzone">
      <div class="energy" aria-label="Energy ${c.energy} of ${c.maxEnergy}"><div><b>${c.energy}/${c.maxEnergy}</b><br><small>ENERGY</small></div></div>
      <div class="hand">${hand || '<div style="color:#cfe0ff;font-size:18px;padding-bottom:70px">Hand empty — End Turn.</div>'}</div>
      <button class="endturn" data-action="endturn" ${G.busy || c.over ? 'disabled' : ''}>End Turn ▶ [E]</button>
      <div class="piles">
        <div class="pile draw"><div class="stack">${c.drawPile.length}</div>Draw pile</div>
        <div class="pile discard"><div class="stack">${c.discardPile.length}</div>Discard</div>
        <div class="pile exhaust"><div class="stack">${c.exhaustPile.length}</div>Exhaust</div>
      </div>
    </div>
  </div>`;
}

function applyEvents(events) {
  for (const ev of events) {
    if (ev.kind === 'log') G.log = ev.text;
    else if (ev.kind === 'sfx') sfx[ev.name]?.();
    else if (ev.kind === 'floater') {
      const el = ev.target === 'hero'
        ? document.getElementById('hero')
        : document.querySelector(`[data-enemy="${ev.target}"]`);
      const rect = el?.getBoundingClientRect();
      const stageRect = document.getElementById('stage').getBoundingClientRect();
      const scale = stageRect.width / 1280;
      const x = rect ? (rect.left + rect.width / 2 - stageRect.left) / scale : 640;
      const y = rect ? (rect.top + 40 - stageRect.top) / scale : 300;
      const f = document.createElement('div');
      f.className = `floater ${ev.cls || ''}`;
      f.textContent = ev.text;
      f.style.left = `${x + (Math.random() * 36 - 18)}px`;
      f.style.top = `${y}px`;
      floaters.appendChild(f);
      el?.classList.remove('shake'); void el?.offsetWidth; el?.classList.add('shake');
      setTimeout(() => f.remove(), 1100);
    }
  }
  if (G.log) announce(G.log);
}

function afterCombatCheck() {
  const c = G.combat;
  if (!c.over) { renderCombat(); return; }
  renderCombat();
  G.busy = true;
  setTimeout(() => {
    G.busy = false;
    if (!c.won) return renderEnd(false);
    if (c.nodeType === 'boss') return renderEnd(true);
    G.run.hp = Math.min(G.run.maxHp, G.run.hp + 6); // the lantern relights a little
    const gold = gainGold(c.nodeType === 'elite' ? G.run.rng.int(38, 55) : G.run.rng.int(16, 30));
    G.reward = {
      cards: rollRewardCards(G.run.rng, c.nodeType === 'elite'),
      gold, relic: c.nodeType === 'elite' ? randomRelic() : null,
      potion: G.run.rng.chance(0.35) && G.run.potions.length < 3 ? G.run.rng.pick(Object.keys(POTIONS)) : null,
    };
    if (G.reward.potion) G.run.potions.push(G.reward.potion);
    if (G.reward.relic) gainRelic(G.reward.relic);
    renderReward();
  }, 950);
}

function enterCombat(node) {
  const r = G.run;
  const tier = node.type === 'boss' ? 'boss' : node.type === 'elite' ? 'elite'
    : node.floor <= 1 ? 'early' : node.floor <= 4 ? 'mid' : 'late';
  const ids = r.rng.pick(ENCOUNTERS[tier]);
  const enemies = ids.map((id) => spawnEnemy(r.rng, id, node.floor));
  G.combat = startCombat(r, enemies);
  G.combat.nodeType = node.type;
  G.combat.roomName = node.type === 'boss' ? '🔔 The Mother Bell'
    : node.type === 'elite' ? `💀 Elite — ${FLOOR_NAMES[node.floor]}`
    : `⚔️ Floor ${node.floor + 1} — ${FLOOR_NAMES[node.floor]}`;
  G.selected = -1; G.log = enemies.map((e) => e.name).join(' & ') + ' — read their intents!';
  G.stats.fights += 1;
  const events = [];
  beginPlayerTurn(r, G.combat, events);
  renderCombat();
  applyEvents(events);
  if (node.type === 'boss') sfx.bell();
}

// ---- reward / shop / rest / event / cache -----------------------------------
function renderReward() {
  G.screen = 'reward';
  paintBackdrop(backdrop, 'combat', seed + 7);
  const rw = G.reward;
  app.innerHTML = `${topbarHtml()}<div class="panel-screen">
    <h2>🏆 VICTORY</h2>
    <div class="sub">Spoils: <b style="color:#ffd97a">+${rw.gold} 🪙 Cinders</b> · lantern relit <b style="color:#9df0a8">+6 HP</b>
      ${rw.relic ? ` · Relic: <b style="color:#ffd97a">${RELICS[rw.relic].icon} ${esc(RELICS[rw.relic].name)}</b> (${esc(RELICS[rw.relic].text)})` : ''}
      ${rw.potion ? ` · Potion: <b style="color:#ffd97a">${POTIONS[rw.potion].icon} ${esc(POTIONS[rw.potion].name)}</b>` : ''}
      <br>Choose <b>one card</b> to add to your deck (${G.run.deck.length} cards), or skip.</div>
    <div class="choices">${rw.cards.map((id) => cardHtml(id, { attrs: `data-reward="${id}"` })).join('')}</div>
    <button class="skipbtn" data-action="skip-reward">Skip — keep the deck lean</button>
  </div>`;
  announce('Victory. Choose a card reward.');
}

function renderShop() {
  G.screen = 'shop';
  paintBackdrop(backdrop, 'map', seed + 11);
  if (!G.shop) {
    const r = G.run;
    G.shop = {
      cards: rollRewardCards(r.rng, true).map((id) => ({ id, price: shopPrice(id), sold: false })),
      relic: randomRelic(), relicPrice: 160, relicSold: false,
      potion: r.rng.pick(Object.keys(POTIONS)), potionPrice: 45, potionSold: false,
      healPrice: 40, healed: false,
    };
  }
  const s = G.shop, r = G.run;
  const cardOffers = s.cards.map((o, i) => `<div>
      ${o.sold ? '<div class="optioncard" style="width:196px;min-height:272px"><div class="oicon">✔️</div><h3>Sold</h3></div>'
        : cardHtml(o.id, { attrs: `data-buy-card="${i}"` })}
      <div class="price ${r.gold < o.price && !o.sold ? 'cant' : ''}">${o.sold ? '—' : `🪙 ${o.price} Cinders`}</div></div>`).join('');
  app.innerHTML = `${topbarHtml()}<div class="panel-screen">
    <h2>🪙 THE TOLL SHOP</h2>
    <div class="sub">“Every light has its price, keeper.” You hold <b style="color:#ffd97a">${r.gold} 🪙</b>.</div>
    <div class="choices" style="gap:20px">${cardOffers}
      <div><button class="optioncard" style="width:196px;min-height:272px" data-action="buy-relic"
        ${s.relicSold || !s.relic || r.gold < s.relicPrice ? 'disabled' : ''}>
        <div class="oicon">${s.relic ? RELICS[s.relic].icon : '✨'}</div>
        <h3>${s.relic ? esc(RELICS[s.relic].name) : 'No relics left'}</h3>
        <p>${s.relic ? esc(RELICS[s.relic].text) : ''}</p></button>
        <div class="price ${r.gold < s.relicPrice ? 'cant' : ''}">${s.relicSold ? 'Sold' : `🪙 ${s.relicPrice}`}</div></div>
      <div><button class="optioncard" style="width:196px;min-height:272px" data-action="buy-potion"
        ${s.potionSold || r.gold < s.potionPrice || r.potions.length >= 3 ? 'disabled' : ''}>
        <div class="oicon">${POTIONS[s.potion].icon}</div><h3>${esc(POTIONS[s.potion].name)}</h3>
        <p>${esc(POTIONS[s.potion].text)}</p></button>
        <div class="price ${r.gold < s.potionPrice ? 'cant' : ''}">${s.potionSold ? 'Sold' : `🪙 ${s.potionPrice}`}</div></div>
    </div>
    <div style="display:flex;gap:16px;margin-top:26px">
      <button class="skipbtn" style="margin-top:0" data-action="buy-heal" ${s.healed || r.gold < s.healPrice || r.hp >= r.maxHp ? 'disabled' : ''}>
        🩹 Patch up +18 HP — 🪙 ${s.healPrice}</button>
      <button class="skipbtn" style="margin-top:0" data-action="leave">Leave shop ▶</button>
    </div>
  </div>`;
}

function renderRest() {
  G.screen = 'rest';
  paintBackdrop(backdrop, 'map', seed + 13);
  const heal = Math.round(G.run.maxHp * 0.32);
  app.innerHTML = `${topbarHtml()}<div class="panel-screen">
    <h2>🕯️ A QUIET LANDING</h2>
    <div class="sub">The floodwater stills. Wren's lantern steadies. Choose one.</div>
    <div class="choices">
      <button class="optioncard" data-action="rest-heal">
        <div class="oicon">🛏️</div><h3>Rest</h3><p>Heal <b>${heal} HP</b> (${G.run.hp}/${G.run.maxHp} → ${Math.min(G.run.maxHp, G.run.hp + heal)}).</p></button>
      <button class="optioncard" data-action="rest-upgrade">
        <div class="oicon">🔨</div><h3>Forge</h3><p>Upgrade one card in your deck forever. Stronger numbers, same cost.</p></button>
    </div>
  </div>`;
}

function renderUpgrade() {
  G.screen = 'upgrade';
  const upgradable = [...new Set(G.run.deck.filter((id) => upgradeOf(id)))];
  app.innerHTML = `${topbarHtml()}<div class="panel-screen">
    <h2>🔨 FORGE A CARD</h2>
    <div class="sub">Pick one card to upgrade. Every copy choice is final for this landing.</div>
    <div class="choices" style="flex-wrap:wrap;justify-content:center;max-width:1150px">
      ${upgradable.slice(0, 5).map((id) => `<div>${cardHtml(id + '+', { attrs: `data-upgrade="${id}"` })}
        <div class="price">was ${esc(CARDS[id].name)}</div></div>`).join('') || '<div class="sub">Nothing left to forge.</div>'}
    </div>
    <button class="skipbtn" data-action="leave">Back</button>
  </div>`;
}

const EVENTS = [
  {
    title: '❓ THE SUNKEN OFFERING BOWL',
    body: 'A bronze bowl bobs in the floodwater, full of old Cinders — and something pale is holding it from below.',
    options: [
      { label: '🪙 Take the Cinders', text: 'Gain 55 Cinders. Lose 6 HP to the thing below.', run() { gainGold(55); G.run.hp = Math.max(1, G.run.hp - 6); return '+55 🪙, −6 HP. Worth it. Probably.'; } },
      { label: '🏮 Light a candle', text: 'Heal 10 HP. The pale thing lets go.', run() { G.run.hp = Math.min(G.run.maxHp, G.run.hp + 10); return '+10 HP. The water calms.'; } },
    ],
  },
  {
    title: '❓ A DOOR WITH NO BELL',
    body: 'Every door here has a bell. This one has a keyhole shaped like a flame, and warm air breathing through it.',
    options: [
      { label: '🔥 Push it open', text: 'Gain a random rare card. Take 8 damage from the backdraft.', run() { const id = G.run.rng.pick(['grand_peal', 'falling_bell', 'phoenix_ledger', 'unburnt_page']); G.run.deck.push(id); G.run.hp = Math.max(1, G.run.hp - 8); return `Gained ${CARDS[id].name}! −8 HP.`; } },
      { label: '🚶 Walk on', text: 'Nothing happens. The breathing follows you a while.', run() { return 'You walk on. The breathing fades.'; } },
    ],
  },
  {
    title: '❓ THE LEDGER OF NAMES',
    body: 'A dry page lists every keeper who climbed before you. The last line is blank, waiting. The ink is still wet.',
    options: [
      { label: '✒️ Sign your name', text: 'Gain a relic. Lose 5 Max HP — the tower keeps a deposit.', run() { const id = randomRelic(); const msg = id ? gainRelic(id) : '+40 🪙'; if (!id) gainGold(40); G.run.maxHp -= 5; G.run.hp = Math.min(G.run.hp, G.run.maxHp); return `${id ? RELICS[id].name + ': ' + msg : msg} −5 Max HP.`; } },
      { label: '📄 Tear out the page', text: 'Gain 35 Cinders from the gilded edge.', run() { gainGold(35); return '+35 🪙. Somewhere, a bell disapproves.'; } },
    ],
  },
];

function renderEvent() {
  G.screen = 'event';
  paintBackdrop(backdrop, 'map', seed + 17);
  if (!G.event) G.event = G.run.rng.pick(EVENTS);
  const ev = G.event;
  app.innerHTML = `${topbarHtml()}<div class="panel-screen">
    <h2>${ev.title}</h2>
    <div class="sub">${ev.body}</div>
    <div class="choices">${ev.options.map((o, i) => `
      <button class="optioncard" data-event="${i}"><h3>${o.label}</h3><p>${o.text}</p></button>`).join('')}
    </div>
    ${G.eventResult ? `<div class="sub" style="margin-top:30px;color:#ffd97a">${esc(G.eventResult)}</div>
      <button class="bigbtn" data-action="leave">Climb on ▶</button>` : ''}
  </div>`;
}

function renderCache() {
  G.screen = 'cache';
  paintBackdrop(backdrop, 'map', seed + 19);
  if (!G.cacheLoot) {
    const relic = randomRelic();
    G.cacheLoot = { gold: gainGold(G.run.rng.int(30, 50)), relic };
    if (relic) gainRelic(relic);
    sfx.coin();
  }
  app.innerHTML = `${topbarHtml()}<div class="panel-screen">
    <h2>🧰 A KEEPER'S CACHE</h2>
    <div class="sub">Someone hid this for the next climber. Today, that's you.</div>
    <div class="endstats">
      <div><b>+${G.cacheLoot.gold} 🪙</b><span>CINDERS</span></div>
      ${G.cacheLoot.relic ? `<div><b>${RELICS[G.cacheLoot.relic].icon}</b><span>${esc(RELICS[G.cacheLoot.relic].name.toUpperCase())}</span></div>` : ''}
      <div><b>${G.run.deck.length}</b><span>CARDS IN DECK</span></div>
    </div>
    ${G.cacheLoot.relic ? `<div class="sub">${esc(RELICS[G.cacheLoot.relic].text)}</div>` : ''}
    <button class="bigbtn" data-action="leave">Climb on ▶</button>
  </div>`;
}

// ---- end -------------------------------------------------------------------
function renderEnd(won) {
  G.screen = 'end';
  paintBackdrop(backdrop, won ? 'map' : 'boss', seed + 23);
  const r = G.run;
  app.innerHTML = `${topbarHtml()}<div class="panel-screen">
    <h2 style="font-size:64px">${won ? '🔔 THE BELL RINGS TRUE' : '🌊 THE LANTERN GOES OUT'}</h2>
    <div class="sub">${won
      ? 'The Mother Bell tolls once, clear and kind, and the floodwater lets the tower go. Wren\'s debt is paid in full — the ledger closes itself.'
      : `The Drowned Bellworks keeps another keeper. Wren reached floor ${r.floor + 1} of 9. The ledger waits for the next climber.`}</div>
    <div class="endstats">
      <div><b>${r.floor + 1}/9</b><span>FLOOR REACHED</span></div>
      <div><b>${G.stats.fights}</b><span>ROOMS FOUGHT</span></div>
      <div><b>${r.deck.length}</b><span>FINAL DECK</span></div>
      <div><b>${r.relics.length}</b><span>RELICS</span></div>
      <div><b>${G.stats.goldEarned} 🪙</b><span>CINDERS EARNED</span></div>
    </div>
    <button class="bigbtn" data-action="again">🏮 Climb Again (new seed)</button>
    <div class="title-keys">Same seed <b>${esc(seedLabel)}</b> always deals the same tower — add <b>?seed=anything</b> to the address for a new one.</div>
  </div>`;
  announce(won ? 'Victory. The bell rings true.' : 'Defeat. The lantern goes out.');
}

// ---- overlays ---------------------------------------------------------------
function showDeck() {
  const counts = {};
  for (const id of G.run.deck) counts[id] = (counts[id] || 0) + 1;
  const cards = Object.entries(counts)
    .sort((a, b) => CARDS[a[0]].cost - CARDS[b[0]].cost || a[0].localeCompare(b[0]))
    .map(([id, n]) => `<div>${cardHtml(id)}<div class="price">× ${n}</div></div>`).join('');
  overlay.innerHTML = `<div class="scrim"><div class="sheet">
    <h2>🂠 Your Deck — ${G.run.deck.length} cards</h2>
    <p>Draw 5 each turn, spend <b>3 Energy</b>, discard the rest. Powers and Exhaust cards leave the fight once played.</p>
    <div class="deckgrid">${cards}</div>
    <button class="skipbtn close" data-action="close-overlay">Close [Esc]</button>
  </div></div>`;
}

function showHelp() {
  overlay.innerHTML = `<div class="scrim"><div class="sheet">
    <h2>🏮 How to climb</h2>
    <ul>
      <li><b>Goal:</b> cross the branching map of rooms and defeat the <b>Mother Bell</b> on floor 9. That room ends the run.</li>
      <li><b>Combat:</b> you draw <b>5 cards</b> and gain <b>3 Energy</b> each turn. Click a card to play it; attack cards then ask for a target — click an enemy. Keys <b>1–5</b> select, <b>E</b> ends the turn.</li>
      <li><b>Intents:</b> the banner above each enemy is exactly what it will do after your turn — ⚔️ attack, 🛡️ guard, ⬆️ buff, 🌫️ curse. Plan Block around the big numbers.</li>
      <li><b>Block</b> absorbs damage and fades at the start of your next turn. <b>Draw / Discard / Exhaust</b> piles sit bottom-right; Energy is the amber orb, bottom-left.</li>
      <li><b>Statuses:</b> 🔥 Scorched burns each turn, 🎯 Exposed takes +50% attack damage, 🌫️ Dulled deals −25%, 💪 Might adds +1 to every hit.</li>
      <li><b>Between fights:</b> pick 1 of 3 reward cards, rest to heal or forge an upgrade, shop with Cinders, gamble on events, and grab relics from elites and caches.</li>
      <li><b>Potions</b> under Wren are free to drink mid-fight. <b>D</b> deck, <b>H</b> help, <b>M</b> mute, <b>Esc</b> cancel/close.</li>
    </ul>
    <button class="skipbtn close" data-action="close-overlay">Close [Esc]</button>
  </div></div>`;
}

function closeOverlay() { overlay.innerHTML = ''; }

// ---- flow -------------------------------------------------------------------
function enterNode(node) {
  const r = G.run;
  node.done = true;
  r.currentNode = node.id;
  r.floor = node.floor;
  r.visited.push(node.id);
  G.shop = null; G.event = null; G.eventResult = null; G.cacheLoot = null; G.reward = null;
  if (node.type === 'combat' || node.type === 'elite' || node.type === 'boss') enterCombat(node);
  else if (node.type === 'shop') renderShop();
  else if (node.type === 'rest') renderRest();
  else if (node.type === 'event') renderEvent();
  else if (node.type === 'treasure') renderCache();
}

function playFromHand(index, target = null) {
  const c = G.combat;
  const card = CARDS[c.hand[index]];
  if (!card || G.busy) return;
  if (!canPlay(c, c.hand[index])) { G.log = `Not enough Energy for ${card.name} (cost ${card.cost}).`; renderCombat(); return; }
  if (card.target === 'enemy' && !target) {
    G.selected = G.selected === index ? -1 : index;
    renderCombat();
    return;
  }
  const events = [];
  if (playCard(G.run, c, index, target, events)) {
    G.stats.cardsPlayed += 1;
    G.selected = -1;
    renderCombat();
    applyEvents(events);
    afterCombatCheck();
  }
}

function usePotion(index) {
  const r = G.run, c = G.combat;
  if (!c || c.over || G.busy) return;
  const id = r.potions[index];
  if (!id) return;
  r.potions.splice(index, 1);
  const events = [];
  if (id === 'tonic') {
    const healed = Math.min(r.maxHp - r.hp, 14);
    r.hp += healed;
    events.push({ kind: 'floater', target: 'hero', text: `+${healed} HP`, cls: 'heal' }, { kind: 'sfx', name: 'heal' });
  } else if (id === 'bomb') {
    for (const e of c.enemies.filter((x) => !x.dead)) damageEnemy(r, c, e, 12, events, 'potion');
  } else if (id === 'surge') {
    c.energy += 2; drawCards(r, c, 2, events);
    events.push({ kind: 'sfx', name: 'turn' });
  }
  G.log = `Wren drinks ${POTIONS[id].name}.`;
  renderCombat();
  applyEvents(events);
  afterCombatCheck();
}

// ---- input ------------------------------------------------------------------
app.addEventListener('click', (ev) => {
  unlockAudio();
  const nodeBtn = ev.target.closest('[data-node]');
  if (nodeBtn && !nodeBtn.disabled) {
    const node = G.run.map.byId.get(nodeBtn.dataset.node);
    if (node) { sfx.card(); enterNode(node); }
    return;
  }
  const enemyBtn = ev.target.closest('[data-enemy]');
  if (enemyBtn && G.screen === 'combat' && G.selected >= 0) {
    const enemy = G.combat.enemies.find((e) => String(e.uid) === enemyBtn.dataset.enemy);
    if (enemy && !enemy.dead) playFromHand(G.selected, enemy);
    return;
  }
  const handBtn = ev.target.closest('[data-hand]');
  if (handBtn) { playFromHand(Number(handBtn.dataset.hand)); return; }
  const rewardBtn = ev.target.closest('[data-reward]');
  if (rewardBtn) {
    G.run.deck.push(rewardBtn.dataset.reward);
    sfx.coin();
    G.reward = null;
    renderMap();
    return;
  }
  const buyBtn = ev.target.closest('[data-buy-card]');
  if (buyBtn) {
    const offer = G.shop.cards[Number(buyBtn.dataset.buyCard)];
    if (!offer.sold && G.run.gold >= offer.price) {
      G.run.gold -= offer.price; offer.sold = true;
      G.run.deck.push(offer.id); sfx.coin(); renderShop();
    }
    return;
  }
  const upgradeBtn = ev.target.closest('[data-upgrade]');
  if (upgradeBtn) {
    const idx = G.run.deck.indexOf(upgradeBtn.dataset.upgrade);
    if (idx >= 0) G.run.deck[idx] = upgradeBtn.dataset.upgrade + '+';
    sfx.bell();
    renderMap();
    return;
  }
  const eventBtn = ev.target.closest('[data-event]');
  if (eventBtn && !G.eventResult) {
    G.eventResult = G.event.options[Number(eventBtn.dataset.event)].run();
    sfx.coin();
    renderEvent();
    return;
  }
  const potionBtn = ev.target.closest('[data-potion]');
  if (potionBtn) { usePotion(Number(potionBtn.dataset.potion)); return; }

  const action = ev.target.closest('[data-action]')?.dataset.action;
  if (!action) return;
  handleAction(action);
});

overlay.addEventListener('click', (ev) => {
  if (ev.target.classList.contains('scrim')) closeOverlay();
  const action = ev.target.closest('[data-action]')?.dataset.action;
  if (action) handleAction(action);
});

function handleAction(action) {
  const r = G.run;
  switch (action) {
    case 'start': newRun(); sfx.bell(); renderMap(); break;
    case 'again': location.search = `?seed=${Math.floor(Math.random() * 900000 + 100000)}`; break;
    case 'deck': if (r) showDeck(); break;
    case 'help': showHelp(); break;
    case 'mute': setMuted(!isMuted()); if (G.screen === 'combat') renderCombat(); else if (r) renderMap(); break;
    case 'close-overlay': closeOverlay(); break;
    case 'endturn': {
      if (G.screen !== 'combat' || G.busy || G.combat.over) break;
      G.selected = -1; G.busy = true;
      const events = [];
      endPlayerTurn(r, G.combat, events);
      renderCombat();
      applyEvents(events);
      G.busy = false;
      afterCombatCheck();
      break;
    }
    case 'skip-reward': G.reward = null; renderMap(); break;
    case 'leave': renderMap(); break;
    case 'rest-heal':
      r.hp = Math.min(r.maxHp, r.hp + Math.round(r.maxHp * 0.32));
      sfx.heal(); renderMap(); break;
    case 'rest-upgrade': renderUpgrade(); break;
    case 'buy-relic':
      if (G.shop.relic && !G.shop.relicSold && r.gold >= G.shop.relicPrice) {
        r.gold -= G.shop.relicPrice; G.shop.relicSold = true;
        gainRelic(G.shop.relic); sfx.coin(); renderShop();
      } break;
    case 'buy-potion':
      if (!G.shop.potionSold && r.gold >= G.shop.potionPrice && r.potions.length < 3) {
        r.gold -= G.shop.potionPrice; G.shop.potionSold = true;
        r.potions.push(G.shop.potion); sfx.coin(); renderShop();
      } break;
    case 'buy-heal':
      if (!G.shop.healed && r.gold >= G.shop.healPrice && r.hp < r.maxHp) {
        r.gold -= G.shop.healPrice; G.shop.healed = true;
        r.hp = Math.min(r.maxHp, r.hp + 18); sfx.heal(); renderShop();
      } break;
  }
}

window.addEventListener('keydown', (ev) => {
  const key = ev.key.toLowerCase();
  if (key === 'escape') {
    if (overlay.innerHTML) closeOverlay();
    else if (G.selected >= 0) { G.selected = -1; renderCombat(); }
    return;
  }
  if (key === 'm') { handleAction('mute'); return; }
  if (key === 'h') { showHelp(); return; }
  if (key === 'd' && G.run) { showDeck(); return; }
  if (G.screen === 'title' && (key === 'enter' || key === ' ')) { handleAction('start'); return; }
  if (G.screen !== 'combat') return;
  if (key === 'e') handleAction('endturn');
  const n = Number(key);
  if (n >= 1 && n <= 9 && G.combat.hand[n - 1]) playFromHand(n - 1);
});

// ---- stage scaling ------------------------------------------------------------
function fitStage() {
  const scale = Math.min(window.innerWidth / 1280, window.innerHeight / 720);
  document.getElementById('stage').style.transform = `translate(-50%, -50%) scale(${scale})`;
}
window.addEventListener('resize', fitStage);
fitStage();

// ---- boot ---------------------------------------------------------------------
newRun();
const shot = params.get('shot');
if (shot) {
  stageShot(shot, { G, newRun, enterNode, renderMap, renderCombat, renderReward, renderEnd, renderTitle, gainRelic });
} else {
  renderTitle();
}
window.__game = G;
window.__shotReady = true;
