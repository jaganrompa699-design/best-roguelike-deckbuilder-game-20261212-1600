// The climb: a branching map of rooms up the Drowned Bellworks. Eight
// floors of choices, then the Mother Bell — the room that ends the run,
// one way or the other. Every path is walkable; types are dealt by floor so
// a run always offers fights, a rest, a shop and a strange event or two.

export const NODE_TYPES = {
  combat: { icon: '⚔️', label: 'Fight' },
  elite:  { icon: '💀', label: 'Elite' },
  rest:   { icon: '🕯️', label: 'Rest' },
  shop:   { icon: '🪙', label: 'Shop' },
  event:  { icon: '❓', label: 'Event' },
  treasure: { icon: '🧰', label: 'Cache' },
  boss:   { icon: '🔔', label: 'MOTHER BELL' },
  start:  { icon: '🏮', label: 'You' },
};

const FLOOR_PLAN = [
  ['combat', 'combat', 'combat'],
  ['combat', 'event', 'combat'],
  ['elite', 'combat', 'shop'],
  ['combat', 'rest', 'combat'],
  ['event', 'combat', 'elite'],
  ['shop', 'combat', 'treasure'],
  ['combat', 'elite', 'combat'],
  ['rest', 'rest', 'rest'],
];

export function buildMap(rng) {
  const floors = FLOOR_PLAN.length;
  const nodes = [];
  const byId = new Map();
  const add = (floor, col, type) => {
    const node = {
      id: `f${floor}c${col}`, floor, col, type,
      // Gentle seeded jitter so no two climbs draw the same road.
      x: 470 + col * 210 + rng.int(-30, 30),
      y: 640 - floor * 54 + rng.int(-4, 4),
      next: [], done: false,
    };
    nodes.push(node); byId.set(node.id, node);
    return node;
  };
  const rows = FLOOR_PLAN.map((types, floor) => {
    const shuffled = floor === 0 || floor === floors - 1 ? types : rng.shuffle(types);
    return shuffled.map((type, col) => add(floor, col, type));
  });
  // Wire each node to the same column and one neighbour on the next floor,
  // then repair any orphan so every room can be reached and left.
  for (let f = 0; f < floors - 1; f++) {
    for (const node of rows[f]) {
      const targets = new Set([node.col]);
      targets.add(Math.max(0, Math.min(2, node.col + (rng.chance(0.5) ? 1 : -1))));
      if (rng.chance(0.3)) targets.add(rng.int(0, 2));
      node.next = [...targets].sort().map((c) => rows[f + 1][c].id);
    }
    for (const up of rows[f + 1]) {
      if (!rows[f].some((n) => n.next.includes(up.id))) {
        const donor = rows[f][up.col];
        donor.next = [...new Set([...donor.next, up.id])];
      }
    }
  }
  const boss = { id: 'boss', floor: floors, col: 1, type: 'boss', x: 680, y: 640 - floors * 54 - 26, next: [], done: false };
  nodes.push(boss); byId.set(boss.id, boss);
  for (const node of rows[floors - 1]) node.next = ['boss'];
  return { nodes, byId, rows, boss, floors };
}

export const FLOOR_NAMES = [
  'The Flooded Vestibule', 'Ropewalk', 'The Toll Landing', 'Candle Gallery',
  'The Choir Loft', 'Floodgate Market', 'The Ashen Belfry', 'A Quiet Landing',
  'The Mother Bell',
];

export function reachableFrom(map, currentId) {
  if (!currentId) return map.rows[0].map((n) => n.id);
  const cur = map.byId.get(currentId);
  return cur ? cur.next.slice() : [];
}
