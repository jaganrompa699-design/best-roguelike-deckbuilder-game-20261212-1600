// Rendering helpers: the painted backdrop, original SVG portraits for Wren
// and every enemy, and the card/status HTML the screens compose. All art is
// drawn from code — no image files, no network.

import { CARDS } from './cards.js';

export const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

const RARITY_MARK = { starter: '◆', common: '●', uncommon: '◆◆', rare: '★' };
const RARITY_COLOR = { starter: '#c9ccd6', common: '#a8d4ff', uncommon: '#9df0a8', rare: '#ffd97a' };

export function cardHtml(cardId, opts = {}) {
  const c = CARDS[cardId];
  const cls = ['card', c.type, cardId.endsWith('+') ? 'upgraded' : '', opts.cls || ''].join(' ');
  return `<button type="button" class="${cls}" data-card="${esc(cardId)}" ${opts.attrs || ''}
    aria-label="${esc(c.name)}, cost ${c.cost}. ${esc(c.text)}">
    <span class="cost">${c.cost}</span>
    <span class="rarity" style="color:${RARITY_COLOR[c.rarity]}" title="${c.rarity}">${RARITY_MARK[c.rarity]}</span>
    <span class="cname">${esc(c.name)}</span>
    <span class="art" aria-hidden="true">${c.art}</span>
    <span class="ctype">${c.type}</span>
    <span class="ctext">${esc(c.text)}</span>
    ${opts.key ? `<span class="key">[${opts.key}]</span>` : ''}
  </button>`;
}

const STATUS_META = {
  scorched: ['🔥 Scorched', 'fire'], exposed: ['🎯 Exposed', 'bad'],
  dulled: ['🌫️ Dulled', 'bad'], might: ['💪 Might', 'good'],
};
export function statusHtml(status) {
  return Object.entries(status)
    .filter(([, v]) => v > 0)
    .map(([k, v]) => `<span class="status ${STATUS_META[k][1]}">${STATUS_META[k][0]} ${v}</span>`)
    .join('');
}

// ---- portraits ------------------------------------------------------------
// One parametric SVG painter: body silhouette by shape, palette from the
// enemy definition, eyes/horns/accessory layered on top. Big, readable
// silhouettes are the point — intents sit above them.
function eyesSvg(n, cx, cy, gap, r = 7) {
  const xs = n === 1 ? [cx] : n === 2 ? [cx - gap, cx + gap]
    : n === 3 ? [cx - gap, cx, cx + gap] : [cx - gap - 8, cx - gap + 12, cx + gap - 12, cx + gap + 8];
  return xs.map((x, i) => `
    <circle cx="${x}" cy="${cy + (n === 4 && i % 2 ? 13 : 0)}" r="${r}" fill="#fff7e0"/>
    <circle cx="${x}" cy="${cy + (n === 4 && i % 2 ? 13 : 0)}" r="${r * 0.45}" fill="#191022"/>`).join('');
}

function hornsSvg(kind, cx, top, hue) {
  if (kind === 'curved') return `<path d="M ${cx - 52} ${top + 26} Q ${cx - 92} ${top - 18} ${cx - 58} ${top - 34} Q ${cx - 74} ${top + 6} ${cx - 38} ${top + 16} Z" fill="#e8dcc0"/>
    <path d="M ${cx + 52} ${top + 26} Q ${cx + 92} ${top - 18} ${cx + 58} ${top - 34} Q ${cx + 74} ${top + 6} ${cx + 38} ${top + 16} Z" fill="#e8dcc0"/>`;
  if (kind === 'stone') return `<path d="M ${cx - 58} ${top + 20} L ${cx - 44} ${top - 38} L ${cx - 22} ${top + 12} Z" fill="#8a7a6a"/>
    <path d="M ${cx + 58} ${top + 20} L ${cx + 44} ${top - 38} L ${cx + 22} ${top + 12} Z" fill="#8a7a6a"/>`;
  if (kind === 'fin') return `<path d="M ${cx} ${top - 44} L ${cx + 16} ${top + 6} L ${cx - 16} ${top + 6} Z" fill="${hue}" opacity=".85"/>`;
  if (kind === 'halo') return `<ellipse cx="${cx}" cy="${top - 30}" rx="46" ry="12" fill="none" stroke="#ffd97a" stroke-width="6" opacity=".9"/>`;
  if (kind === 'crown') return `<path d="M ${cx - 54} ${top + 8} L ${cx - 54} ${top - 34} L ${cx - 27} ${top - 8} L ${cx} ${top - 46} L ${cx + 27} ${top - 8} L ${cx + 54} ${top - 34} L ${cx + 54} ${top + 8} Z" fill="#e8b33a" stroke="#8a5a14" stroke-width="3"/>`;
  return '';
}

function accessorySvg(acc, cx, cy) {
  if (acc === 'candle') return `<g><rect x="${cx + 62}" y="${cy + 6}" width="13" height="34" rx="4" fill="#f3e9d2"/>
    <ellipse cx="${cx + 68}" cy="${cy - 4}" rx="8" ry="14" fill="#ffb93e"/><ellipse cx="${cx + 68}" cy="${cy}" rx="4" ry="8" fill="#fff3c4"/></g>`;
  if (acc === 'bell') return `<g><path d="M ${cx + 58} ${cy + 34} Q ${cx + 58} ${cy} ${cx + 74} ${cy - 6} Q ${cx + 90} ${cy} ${cx + 90} ${cy + 34} Z" fill="#e8b33a" stroke="#8a5a14" stroke-width="3"/>
    <circle cx="${cx + 74}" cy="${cy + 40}" r="7" fill="#8a5a14"/></g>`;
  if (acc === 'ledger') return `<g><rect x="${cx - 96}" y="${cy + 2}" width="42" height="54" rx="5" fill="#5d3385" stroke="#ffd97a" stroke-width="3"/>
    <path d="M ${cx - 88} ${cy + 16} H ${cx - 62} M ${cx - 88} ${cy + 28} H ${cx - 62} M ${cx - 88} ${cy + 40} H ${cx - 70}" stroke="#ffd97a" stroke-width="3"/></g>`;
  if (acc === 'core') return `<circle cx="${cx}" cy="${cy + 46}" r="17" fill="#ffb93e"/><circle cx="${cx}" cy="${cy + 46}" r="9" fill="#fff3c4"/>`;
  if (acc === 'tail') return `<path d="M ${cx - 58} ${cy + 78} Q ${cx - 108} ${cy + 62} ${cx - 96} ${cy + 14}" fill="none" stroke="#5e2f22" stroke-width="9" stroke-linecap="round"/>
    <path d="M ${cx - 96} ${cy + 2} L ${cx - 84} ${cy + 24} L ${cx - 108} ${cy + 24} Z" fill="#5e2f22"/>`;
  return '';
}

function bodySvg(def, cx, cy) {
  const { hue, belly } = def;
  switch (def.shape) {
    case 'imp': return `<ellipse cx="${cx}" cy="${cy + 44}" rx="58" ry="62" fill="${hue}"/>
      <ellipse cx="${cx}" cy="${cy + 62}" rx="34" ry="40" fill="${belly}"/>
      <circle cx="${cx}" cy="${cy - 26}" r="46" fill="${hue}"/>
      <path d="M ${cx - 20} ${cy - 4} Q ${cx} ${cy + 12} ${cx + 20} ${cy - 4}" fill="none" stroke="#2a1408" stroke-width="5" stroke-linecap="round"/>`;
    case 'hood': return `<path d="M ${cx - 62} ${cy + 106} Q ${cx - 58} ${cy - 10} ${cx} ${cy - 74} Q ${cx + 58} ${cy - 10} ${cx + 62} ${cy + 106} Z" fill="${hue}"/>
      <ellipse cx="${cx}" cy="${cy - 22}" rx="36" ry="42" fill="#141021"/>
      <path d="M ${cx - 30} ${cy + 106} L ${cx} ${cy + 30} L ${cx + 30} ${cy + 106} Z" fill="${belly}" opacity=".55"/>`;
    case 'rat': return `<ellipse cx="${cx}" cy="${cy + 52}" rx="66" ry="52" fill="${hue}"/>
      <ellipse cx="${cx}" cy="${cy + 70}" rx="38" ry="32" fill="${belly}"/>
      <circle cx="${cx - 40}" cy="${cy - 34}" r="21" fill="${hue}"/><circle cx="${cx + 40}" cy="${cy - 34}" r="21" fill="${hue}"/>
      <circle cx="${cx - 40}" cy="${cy - 34}" r="11" fill="#e8a8b8"/><circle cx="${cx + 40}" cy="${cy - 34}" r="11" fill="#e8a8b8"/>
      <ellipse cx="${cx}" cy="${cy - 12}" rx="44" ry="38" fill="${hue}"/>
      <path d="M ${cx - 16} ${cy + 8} L ${cx} ${cy + 26} L ${cx + 16} ${cy + 8}" fill="#e8a8b8"/>
      <rect x="${cx - 7}" y="${cy + 22}" width="14" height="16" rx="3" fill="#fff7e0"/>`;
    case 'golem': return `<path d="M ${cx - 74} ${cy + 106} L ${cx - 66} ${cy - 30} L ${cx - 30} ${cy - 62} L ${cx + 34} ${cy - 62} L ${cx + 68} ${cy - 26} L ${cx + 76} ${cy + 106} Z" fill="${hue}"/>
      <path d="M ${cx - 66} ${cy + 20} H ${cx + 68} M ${cx - 20} ${cy - 58} V ${cy + 106}" stroke="#33261e" stroke-width="5" opacity=".6"/>
      <rect x="${cx - 96}" y="${cy - 6}" width="30" height="86" rx="13" fill="${hue}"/>
      <rect x="${cx + 66}" y="${cy - 6}" width="30" height="86" rx="13" fill="${hue}"/>`;
    case 'spider': return `${[-1, 1].map((s) => [0, 1, 2, 3].map((i) =>
      `<path d="M ${cx + s * 44} ${cy + 30 + i * 16} Q ${cx + s * 104} ${cy + 6 + i * 26} ${cx + s * 96} ${cy + 84 + i * 8}" fill="none" stroke="${hue}" stroke-width="10" stroke-linecap="round"/>`).join('')).join('')}
      <ellipse cx="${cx}" cy="${cy + 58}" rx="62" ry="56" fill="${hue}"/>
      <ellipse cx="${cx}" cy="${cy + 74}" rx="34" ry="34" fill="${belly}"/>
      <circle cx="${cx}" cy="${cy - 14}" r="40" fill="${hue}"/>
      <path d="M ${cx - 18} ${cy + 12} L ${cx - 8} ${cy + 34} L ${cx} ${cy + 14} L ${cx + 8} ${cy + 34} L ${cx + 18} ${cy + 12}" fill="#fff7e0"/>`;
    case 'serpent': return `<path d="M ${cx - 70} ${cy + 106} Q ${cx + 78} ${cy + 96} ${cx + 40} ${cy + 44} Q ${cx + 6} ${cy} ${cx - 8} ${cy - 44}" fill="none" stroke="${hue}" stroke-width="46" stroke-linecap="round"/>
      <path d="M ${cx - 70} ${cy + 106} Q ${cx + 78} ${cy + 96} ${cx + 40} ${cy + 44}" fill="none" stroke="${belly}" stroke-width="18" stroke-linecap="round" opacity=".7"/>
      <ellipse cx="${cx - 10}" cy="${cy - 56}" rx="40" ry="32" fill="${hue}"/>
      <path d="M ${cx - 44} ${cy - 40} Q ${cx - 76} ${cy - 30} ${cx - 88} ${cy - 44}" fill="none" stroke="#d84a6b" stroke-width="5" stroke-linecap="round"/>`;
    case 'choir': return `${[-52, 0, 52].map((dx, i) => `
      <path d="M ${cx + dx - 34} ${cy + 106} Q ${cx + dx - 30} ${cy + 6 - i * 8} ${cx + dx} ${cy - 44 - i * 10} Q ${cx + dx + 30} ${cy + 6 - i * 8} ${cx + dx + 34} ${cy + 106} Z" fill="${hue}" opacity="${i === 1 ? 1 : 0.78}"/>
      <ellipse cx="${cx + dx}" cy="${cy - 16 - i * 10}" rx="20" ry="25" fill="#141021"/>`).join('')}`;
    case 'boss': return `<path d="M ${cx - 88} ${cy + 106} Q ${cx - 84} ${cy - 6} ${cx - 34} ${cy - 58} L ${cx + 34} ${cy - 58} Q ${cx + 84} ${cy - 6} ${cx + 88} ${cy + 106} Z" fill="${hue}"/>
      <path d="M ${cx - 88} ${cy + 106} Q ${cx} ${cy + 76} ${cx + 88} ${cy + 106} L ${cx + 88} ${cy + 118} L ${cx - 88} ${cy + 118} Z" fill="#6b4a10"/>
      <ellipse cx="${cx}" cy="${cy + 34}" rx="52" ry="44" fill="${belly}" opacity=".28"/>
      <path d="M ${cx - 60} ${cy - 34} Q ${cx} ${cy - 52} ${cx + 60} ${cy - 34}" fill="none" stroke="#6b4a10" stroke-width="7"/>
      <circle cx="${cx}" cy="${cy + 122}" r="15" fill="#5e2f22"/>`;
    default: return `<circle cx="${cx}" cy="${cy}" r="70" fill="${hue}"/>`;
  }
}

export function enemyPortrait(def, size = 196) {
  const cx = 110, cy = 96;
  const eyeY = def.shape === 'boss' ? cy - 8 : def.shape === 'hood' || def.shape === 'choir' ? cy - 26 : cy - 30;
  return `<svg class="portrait" width="${size}" height="${size}" viewBox="0 0 220 220" role="img" aria-label="${esc(def.name)}">
    <ellipse cx="${cx}" cy="208" rx="76" ry="11" fill="rgba(0,0,0,.45)"/>
    ${hornsSvg(def.horns, cx, cy - 62, def.hue)}
    ${bodySvg(def, cx, cy)}
    ${def.shape === 'choir' ? eyesSvg(2, cx, cy - 40, 11, 5) : eyesSvg(def.eyes, cx, eyeY, 19, def.boss ? 9 : 7)}
    ${accessorySvg(def.acc, cx, cy)}
  </svg>`;
}

export function heroPortrait(size = 190) {
  return `<svg class="portrait" width="${size}" height="${size}" viewBox="0 0 220 220" role="img" aria-label="Wren, the lantern-keeper">
    <path d="M 62 208 Q 58 108 84 74 L 136 74 Q 162 108 158 208 Z" fill="#8e2f26"/>
    <path d="M 84 208 L 110 118 L 136 208 Z" fill="#c9573a"/>
    <circle cx="110" cy="56" r="34" fill="#f0c8a0"/>
    <path d="M 72 52 Q 76 12 110 10 Q 146 12 148 52 Q 128 34 110 36 Q 90 34 72 52 Z" fill="#3a2a1c"/>
    <circle cx="98" cy="58" r="4.5" fill="#241408"/><circle cx="122" cy="58" r="4.5" fill="#241408"/>
    <path d="M 100 74 Q 110 80 120 74" fill="none" stroke="#8a4a2a" stroke-width="3.5" stroke-linecap="round"/>
    <path d="M 140 96 Q 176 104 182 132" fill="none" stroke="#8e2f26" stroke-width="17" stroke-linecap="round"/>
    <g><rect x="164" y="128" width="38" height="50" rx="8" fill="#2a2f3d" stroke="#e8b33a" stroke-width="4"/>
    <ellipse cx="183" cy="153" rx="11" ry="17" fill="#ffb93e"/><ellipse cx="183" cy="156" rx="6" ry="10" fill="#fff3c4"/>
    <circle cx="183" cy="153" r="34" fill="#ffb93e" opacity=".16"/></g>
    <path d="M 66 150 L 44 196" stroke="#6b4a2a" stroke-width="9" stroke-linecap="round"/>
  </svg>`;
}

// ---- backdrop -------------------------------------------------------------
// A drowned bell-tower interior: arched windows, hanging bells, floodwater
// reflections and drifting embers. Painted once per screen kind; animated
// embers ride on top via requestAnimationFrame in main.js.
export function paintBackdrop(canvas, kind, seed = 1) {
  const g = canvas.getContext('2d');
  const W = 1280, H = 720;
  let a = seed >>> 0 || 1;
  const rnd = () => { a = (Math.imul(a, 1664525) + 1013904223) >>> 0; return a / 4294967296; };
  const sky = g.createLinearGradient(0, 0, 0, H);
  if (kind === 'boss') { sky.addColorStop(0, '#2a1020'); sky.addColorStop(0.55, '#3d1626'); sky.addColorStop(1, '#160a14'); }
  else if (kind === 'map') { sky.addColorStop(0, '#101a30'); sky.addColorStop(0.6, '#18263f'); sky.addColorStop(1, '#0c1220'); }
  else { sky.addColorStop(0, '#1a2440'); sky.addColorStop(0.55, '#232f4d'); sky.addColorStop(1, '#10182c'); }
  g.fillStyle = sky; g.fillRect(0, 0, W, H);

  // stone courses
  g.strokeStyle = 'rgba(255,255,255,0.045)'; g.lineWidth = 2;
  for (let y = 60; y < H - 150; y += 54) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }
  for (let row = 0; row < 10; row++) {
    for (let x = (row % 2) * 70; x < W; x += 140) {
      g.beginPath(); g.moveTo(x, 60 + row * 54); g.lineTo(x, 114 + row * 54); g.stroke();
    }
  }
  // arched windows with moonlight
  for (const wx of [150, 470, 790, 1080]) {
    const grad = g.createLinearGradient(0, 70, 0, 430);
    grad.addColorStop(0, kind === 'boss' ? 'rgba(255,150,110,.5)' : 'rgba(170,205,255,.55)');
    grad.addColorStop(1, 'rgba(120,160,230,.06)');
    g.fillStyle = grad;
    g.beginPath();
    g.moveTo(wx, 430); g.lineTo(wx, 180); g.quadraticCurveTo(wx + 55, 74, wx + 110, 180); g.lineTo(wx + 110, 430);
    g.closePath(); g.fill();
    g.strokeStyle = 'rgba(20,16,10,.85)'; g.lineWidth = 7; g.stroke();
    g.beginPath(); g.moveTo(wx + 55, 96); g.lineTo(wx + 55, 430); g.stroke();
  }
  // hanging bells on ropes
  for (const [bx, by, s] of [[330, 128, 1], [640, 92, 1.35], [950, 138, 0.9]]) {
    g.strokeStyle = 'rgba(220,190,140,.75)'; g.lineWidth = 4;
    g.beginPath(); g.moveTo(bx, 0); g.lineTo(bx, by); g.stroke();
    g.fillStyle = kind === 'boss' ? '#a87c22' : '#7d6428';
    g.beginPath();
    g.moveTo(bx - 34 * s, by + 52 * s);
    g.quadraticCurveTo(bx - 30 * s, by, bx, by - 8 * s);
    g.quadraticCurveTo(bx + 30 * s, by, bx + 34 * s, by + 52 * s);
    g.closePath(); g.fill();
    g.fillStyle = 'rgba(255,220,150,.5)';
    g.fillRect(bx - 34 * s, by + 44 * s, 68 * s, 6 * s);
    g.beginPath(); g.arc(bx, by + 60 * s, 8 * s, 0, Math.PI * 2); g.fillStyle = '#4a3410'; g.fill();
  }
  // floor + floodwater sheen
  const floor = g.createLinearGradient(0, H - 190, 0, H);
  floor.addColorStop(0, '#1c2438'); floor.addColorStop(1, '#0a0f1e');
  g.fillStyle = floor; g.fillRect(0, H - 190, W, 190);
  for (let i = 0; i < 90; i++) {
    const x = rnd() * W, y = H - 180 + rnd() * 160, len = 24 + rnd() * 90;
    g.strokeStyle = `rgba(${kind === 'boss' ? '255,170,110' : '150,190,255'},${0.05 + rnd() * 0.14})`;
    g.lineWidth = 2;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + len, y); g.stroke();
  }
  // warm lantern glow, lower left
  const glow = g.createRadialGradient(190, 470, 20, 190, 470, 430);
  glow.addColorStop(0, 'rgba(255,180,80,.34)'); glow.addColorStop(1, 'rgba(255,180,80,0)');
  g.fillStyle = glow; g.fillRect(0, 0, W, H);
  // vignette
  const vig = g.createRadialGradient(640, 340, 320, 640, 360, 860);
  vig.addColorStop(0, 'rgba(0,0,0,0)'); vig.addColorStop(1, 'rgba(0,0,0,.55)');
  g.fillStyle = vig; g.fillRect(0, 0, W, H);
}
