// Index = level reached. Snapshot and cost sources are documented in README.md.
export const XP = [
  0, 0, 10, 50, 440, 2500, 5400, 7840, 8960, 10080, 12320, 13440, 14560, 47040, 54880, 62720, 70560, 86240,
  94080, 101920, 109760, 235200, 329280, 470400, 611520, 705600, 893760, 957600, 1021440, 1085280, 1149120,
  1212960, 1276800, 1404480, 1532160, 2234400, 2460000, 2710000, 2980000, 3280000, 3610000, 3970000, 4370000,
  4810000, 5290000, 5820000, 6400000, 7040000, 7740000, 8510000, 9360000,
];
export const gates = [1, 6, 12, 20, 25, 35, 45, 50];
export const step = [0, 0, 20, 30, 45, 60, 90, 130, 200, 270, 400];
export const sum = (nums) => nums.reduce((a, b) => a + b, 0);
export const xpCost = (from = 1, to = 50, progress = 0) =>
  Math.max(0, sum(XP.slice(from + 1, to + 1)) - progress);
export function reach(level, progress, available) {
  let n = level,
    left = available + progress;
  while (n < 50 && left >= XP[n + 1]) left -= XP[++n];
  return { level: n, left };
}
export function xpChart(plans) {
  const rows = [];
  for (let lv = 2; lv <= 50; lv++) {
    const active = plans.filter((p) => p.level < lv && p.target >= lv);
    if (!active.length) continue;
    const amount = sum(active.map((p) => XP[lv] - (p.level + 1 === lv ? p.progress : 0)));
    rows.push({ lv, count: active.length, amount, cumulative: amount + (rows.at(-1)?.cumulative || 0) });
  }
  return rows;
}
export function tally(items) {
  return sum(Object.entries(items).map(([unit, n]) => Number(unit) * n));
}
export const speedTypes = {
  universal: 'Universal',
  research: 'Research',
  training: 'Training',
  building: 'Building',
  recovery: 'Recovery',
  other: 'Other',
};
export function duration(minutes) {
  const parts = [Math.floor(minutes / 1440), Math.floor(minutes / 60) % 24, minutes % 60];
  return (
    parts
      .map((n, i) => (n ? n + ['d', 'h', 'm'][i] : ''))
      .filter(Boolean)
      .join(' ') || '0m'
  );
}
export const systems = { season: 'Season · 34 copies', four: 'Legacy · 4 copies', gold: 'Normal · 2 copies' };
export const suggested = (hero) => (hero.season === 'S00' ? 'gold' : 'season');
const copies = [
  { 1: 1, 3: 1, 5: 1, 7: 2, 9: 4 },
  { 1: 1, 7: 1 },
  { 1: 2, 7: 2 },
  { 1: 2, 3: 2, 5: 2, 7: 4, 9: 8 },
];
// A row is one step to a destination skill level, including the initial unlock.
// The modern chart aggregates early materials. Keep those out of the per-step rows.
export function skillCost(system, skill, level) {
  const i = skill - 1,
    open = level === 1;
  let wisdom = step[level],
    duplicate = 0,
    orange = 0,
    purple = 0,
    blue = 0;
  if (system === 'season') {
    if (open) wisdom = [0, 0, 0, 0, 175, 225, 300, 375][i];
    duplicate = copies[i - 4]?.[level] || 0;
    if (skill === 6) purple = { 1: 6, 3: 3, 5: 3, 9: 12 }[level] || 0;
    if (skill === 7) orange = { 1: 1, 3: 1, 5: 1, 9: 4 }[level] || 0;
    if (skill === 8 && open) orange = 2;
  } else if (open) {
    wisdom = [0, 50, 100, 0, 0, 0, 0, 0][i];
    blue = [0, 0, 3, 5, 7, 10, 0, 0][i];
    purple = skill === 4 ? 10 : 0;
    duplicate = Number(skill === 6 || (system === 'four' && skill > 6));
    orange = [0, 0, 0, 0, 1, 0, 2, 3][i] - (skill > 6 ? duplicate : 0);
  }
  return { wisdom, duplicate, orange, purple, blue };
}
export function skillBudget(system, levels, early = {}) {
  const totals = { wisdom: 0, duplicate: 0, orange: 0, purple: 0, blue: 0 };
  const add = (a, b) => {
    for (const k of Object.keys(a)) a[k] += b[k] || 0;
  };
  const rows = levels.map((current, i) => {
    const cost = { wisdom: 0, duplicate: 0, orange: 0, purple: 0, blue: 0 };
    for (let j = current + 1; j <= 10; j++) add(cost, skillCost(system, i + 1, j));
    add(totals, cost);
    return cost;
  });
  const pool = { wisdom: 0, purple: 0, blue: 0 };
  if (system === 'season') {
    const top = levels.slice(0, 4);
    const opened = top.every((l) => l > 0),
      maxed = top.every((l) => l === 10);
    pool.wisdom = opened ? 0 : 300 - (early.wisdom || 0);
    pool.purple = maxed ? 0 : 21 - (early.purple || 0);
    pool.blue = maxed ? 0 : 54 - (early.blue || 0);
    add(totals, pool);
  }
  return { rows, totals, pool };
}
export const troops = { cavalry: 'Cavalry', archer: 'Archers', footmen: 'Footmen' };
export const tiers = ['Current', 'Mid progression', 'Starter'];
export const positions = ['Front', 'Middle', 'Back'];

// Row suitability is a relative preference, not a win rate. Front / middle / back.
// Notes are based on range, trigger conditions and teammates, assuming skills are open.
export const fieldGuide = {
  'norths-rage': [
    [10, 5, 0],
    'Suppression',
    'Range 2 attacks need a forward row. Suppression can stop an enemy squad from acting.',
  ],
  kublai: [
    [8, 5, 1],
    'Close assault',
    'Start close so the short strikes can connect while the wider attack prepares.',
  ],
  'rough-rider': [
    [7, 8, 1],
    'Disruption',
    'Weakens an attacker at close range. Move up front if the legion lacks a defender.',
  ],
  'yukimura-sanada': [
    [6, 10, 0],
    'Silence',
    'Keep the short strikes in reach. Silence interrupts enemy skills while the back row attacks.',
  ],
  'queen-anne': [
    [6, 9, 3],
    'Control',
    'Range 3 lets Anne hit several targets from the middle and suppress one of them.',
  ],
  'heroine-of-courage': [
    [4, 9, 6],
    'Damage boost',
    'Boosts her own squad and one ally. The middle gives her area attack room to reach all three rows.',
  ],
  'william-wallace': [
    [1, 5, 10],
    'Long-range damage',
    'His wide attacks and heavy prepared strike can reach from safety. Give him time to cast.',
  ],
  'heavens-justice': [
    [1, 6, 10],
    'Area damage',
    'All three attacks reach from the back. Protect the squad through the later damage rounds.',
  ],
  'the-boneless': [
    [5, 10, 6],
    'Skill support',
    'Cuts incoming skill damage early and opens targets to harder skill hits from the rear.',
  ],
  'mary-tudor': [
    [0, 4, 10],
    'Scaling damage',
    'Each combat cast raises her skill damage. Keep her behind protection to build stacks.',
  ],
  leonidas: [
    [9, 10, 5],
    'Archer sustain',
    'Early healing protects all archers. Later damage reduction and silence help the front hold.',
  ],
  'william-the-conqueror': [
    [0, 5, 10],
    'Finisher',
    'Long-range shots pick off depleted squads. Put a support hero ahead of him.',
  ],
  'demon-spear': [
    [10, 7, 0],
    'Protection',
    'Range 2 favors the front. Damage reduction buys time before the mid-battle silence.',
  ],
  'isabella-i': [
    [9, 9, 6],
    'Burn & shield',
    'Burns several targets. Her shield helps absorb hits when her fire grants control immunity.',
  ],
  'black-prince': [
    [10, 8, 5],
    'Control',
    'Can disrupt two squads and steal resistance. The front gives the shorter debuff more targets.',
  ],
  'constantine-the-great': [
    [5, 10, 5],
    'Rear support',
    'Raises back-row skill damage. Pair with a hero who prepares a heavy attack.',
  ],
  lionheart: [
    [2, 5, 10],
    'Prepared strikes',
    'Two long-range attacks need preparation. Keep the squad behind a controller.',
  ],
  alfred: [
    [7, 9, 3],
    'Anti-healing',
    'Limits enemy recovery. Bring protection because his heavy attack also hurts allies.',
  ],
  'charles-the-great': [
    [6, 10, 6],
    'Archer support',
    'Reduces resistance and can grant dodges to the rear squad. Works ahead of a finisher.',
  ],
  'edward-the-confessor': [
    [9, 9, 3],
    'Opening dodge',
    'Protects the opening with dodges. Keep the range 3 crossbow in the front or middle.',
  ],
  'al-faith': [
    [2, 10, 7],
    'Basic attacks',
    'Build around normal attacks and critical hits. Pair with a hero who boosts physical damage.',
  ],
  'jiguang-qi': [
    [10, 7, 4],
    'Resistance',
    'Gains resistance as allies cast. Frequent combat skills help him hold the front.',
  ],
  'genghis-khan': [
    [7, 10, 6],
    'Bleed & recovery',
    'Spreads bleed and restores troops after allied casts. Pair with frequent combat skills.',
  ],
  'cao-cao': [
    [1, 5, 10],
    'Scaling damage',
    'Frequent range 5 casts build damage over time. Keep his squad protected.',
  ],
  octavius: [[10, 2, 0], 'Taunt', 'Draws attacks and reduces incoming damage. Put fragile cavalry behind him.'],
  'beast-queen': [
    [9, 10, 2],
    'Opening burst',
    'Boosts early basic attacks and pursuit damage. A front cavalry squad can also counterattack.',
  ],
  'the-immortal': [
    [3, 6, 10],
    'Pursuit',
    'Normal attacks trigger follow-up strikes. Use early attack buffs and keep him firing from the rear.',
  ],
  inquisitor: [
    [6, 10, 6],
    'Archer damage',
    'Makes enemies take more archer damage. Flammable targets can also be suppressed.',
  ],
  'witch-hunter': [
    [1, 6, 10],
    'Fire damage',
    'Long-range fire reaches every row. Early skill protection gives the team time to attack.',
  ],
  'peace-bringer': [
    [10, 2, 0],
    'Counterattack',
    'Takes pressure off the legion early and can counter basic attacks. Skill damage rises after round three.',
  ],
  'jade-rakshasa': [
    [1, 7, 10],
    'Multi-hit damage',
    'Damage grows each round. Protect the squad while its repeated strikes prepare.',
  ],
};

// Order reflects the interaction of these skills. Later eras keep their published tier order.
const openingTeams = {
  cavalry: [
    ['octavius', 'beast-queen', 'the-immortal'],
    ['beast-queen', 'the-boneless', 'the-immortal'],
    ['black-prince', 'constantine-the-great', 'lionheart'],
    ['black-prince', 'beast-queen', 'the-immortal'],
    ['black-prince', 'alfred', 'mary-tudor'],
    ['norths-rage', 'the-boneless', 'mary-tudor'],
    ['norths-rage', 'the-boneless', 'william-wallace'],
    ['kublai', 'yukimura-sanada', 'heavens-justice'],
  ],
  archer: [
    ['isabella-i', 'inquisitor', 'witch-hunter'],
    ['leonidas', 'inquisitor', 'witch-hunter'],
    ['edward-the-confessor', 'al-faith', 'william-the-conqueror'],
    ['leonidas', 'charles-the-great', 'william-the-conqueror'],
    ['norths-rage', 'leonidas', 'william-the-conqueror'],
    ['leonidas', 'heroine-of-courage', 'heavens-justice'],
    ['kublai', 'queen-anne', 'william-wallace'],
  ],
  footmen: [
    ['peace-bringer', 'genghis-khan', 'jade-rakshasa'],
    ['peace-bringer', 'jade-rakshasa', 'cao-cao'],
    ['jiguang-qi', 'genghis-khan', 'cao-cao'],
    ['demon-spear', 'genghis-khan', 'cao-cao'],
    ['demon-spear', 'yukimura-sanada', 'william-wallace'],
    ['demon-spear', 'queen-anne', 'heavens-justice'],
    ['norths-rage', 'rough-rider', 'william-wallace'],
  ],
};
const links = [
  [
    'beast-queen',
    'the-immortal',
    8,
    'Beast Queen boosts the opening pursuit attacks that The Immortal triggers after basic hits.',
  ],
  [
    'constantine-the-great',
    'lionheart',
    7,
    'Constantine boosts the rear squad just where Lionheart’s prepared attacks land hardest.',
  ],
  [
    'constantine-the-great',
    'mary-tudor',
    5,
    'Constantine’s rear damage buff stacks well with Mary’s growing skill damage.',
  ],
  [
    'inquisitor',
    'witch-hunter',
    7,
    'Witch Hunter spreads fire across the enemy. Inquisitor amplifies archer damage and can suppress flammable targets.',
  ],
  [
    'edward-the-confessor',
    'al-faith',
    6,
    'Edward gives Al Faith time to attack, then boosts physical damage from round three.',
  ],
  [
    'charles-the-great',
    'william-the-conqueror',
    5,
    'Charles cuts resistance and protects the rear while William targets weakened squads.',
  ],
  [
    'jiguang-qi',
    'genghis-khan',
    6,
    'Allied casts build Jiguang’s resistance and trigger recovery from Genghis.',
  ],
  ['genghis-khan', 'cao-cao', 5, 'Cao Cao casts frequently, helping Genghis trigger troop recovery.'],
  [
    'peace-bringer',
    'jade-rakshasa',
    6,
    'Peace Bringer slows the opening fight while Jade builds damage for later rounds.',
  ],
  [
    'the-boneless',
    'mary-tudor',
    5,
    'The Boneless limits early skill damage and softens targets while Mary builds power.',
  ],
  [
    'the-boneless',
    'william-wallace',
    4,
    'The Boneless makes enemies vulnerable to skill hits before Wallace strikes from the back.',
  ],
  [
    'leonidas',
    'william-the-conqueror',
    4,
    'Leonidas keeps the archers alive while William aims for the weakest squad.',
  ],
  [
    'demon-spear',
    'yukimura-sanada',
    4,
    'Damage reduction and overlapping silence give the rear squad time for prepared attacks.',
  ],
];
const paired = (team, a, b) => team.indexOf(a) >= 0 && team.indexOf(a) < team.indexOf(b);
export function advice(ids) {
  const pair = links.find(([a, b]) => paired(ids, a, b));
  return pair?.[3] || '';
}
export function rowFit(roster, h, troop) {
  if (fieldGuide[h.id]) return fieldGuide[h.id][0];
  const counts = [0, 0, 0];
  for (const t of troop ? [troop] : h.troops)
    for (const tier of roster.lineups[t]) {
      tier.forEach((team, i) => {
        const j = team.indexOf(h.id);
        if (j >= 0) counts[j] += 1 / Math.sqrt(i + 1);
      });
    }
  const top = Math.max(...counts);
  return top ? counts.map((n) => Math.round((10 * n) / top)) : [4, 4, 4];
}
export function maxed(p) {
  const count = p?.count ?? 8;
  return p?.level === 50 && p.skills?.length >= count && p.skills.slice(0, count).every((n) => n === 10);
}
const seasonRank = (s) => (s === 'SP' ? -1 : s.startsWith('X') ? 100 + Number(s.slice(1)) : Number(s.slice(1)));
export const expSizes = [5000, 20000, 50000, 100000, 500000, 1000000];
const retired = new Set([100, 500, 1000, 10000]);
export const activeExp = (bag) =>
  Object.fromEntries(Object.entries(bag).filter(([unit]) => !retired.has(+unit)));
export function calculatorOrder(priority, progress) {
  const group = (id) => (maxed(progress[id]) ? 2 : id === priority ? 0 : 1);
  return (a, b) => group(a) - group(b);
}
export function rosterOrder(owned, progress) {
  const full = (h) => Number(owned.has(h.id) && maxed(progress[h.id]));
  return (a, b) =>
    full(b) - full(a) || seasonRank(b.season) - seasonRank(a.season) || a.name.localeCompare(b.name);
}
// This is a lineup preference, not an estimate of combat damage.
// A freshly recruited hero has no advantage over one with no recorded stats.
export function readiness(p) {
  if (!p) return 0;
  const trained = sum(p.skills.map((lv, i) => (p.level >= gates[i] ? Math.max(0, lv - (i === 0 ? 1 : 0)) : 0)));
  return (20 * (p.level - 1)) / 49 + (28 * trained) / 79 + (maxed(p) ? 10 : 0);
}
export function legionOptions(roster, owned, troop, seasons = [], anchor = '', progress = {}) {
  const eligible = roster.heroes.filter(
    (h) => h.troops.includes(troop) && (!seasons.length || seasons.includes(h.season)),
  );
  const available = eligible.filter((h) => owned.has(h.id));
  const pool = available.length >= 3 ? available : eligible;
  if (pool.length < 3) return [];
  const allowed = new Set(pool.map((h) => h.id));
  const strength = new Map(pool.map((h) => [h.id, owned.has(h.id) ? readiness(progress[h.id]) : 0]));
  const adjust = new Set(available.map((h) => strength.get(h.id))).size > 1;
  const teams = new Map();
  let preferredKey,
    preferredScore = -Infinity;
  const seats = new Map(pool.map((h) => [h.id, rowFit(roster, h, troop)]));
  function add(ids, base, kind) {
    if ((anchor && !ids.includes(anchor)) || !ids.every((id) => allowed.has(id)) || new Set(ids).size !== 3)
      return;
    const key = ids.join('|');
    const have = ids.filter((id) => owned.has(id)).length;
    if (have < Math.min(available.length, 3)) return;
    const fit = sum(ids.map((id, j) => seats.get(id)[j]));
    const bonus = sum(links.map(([a, b, n]) => (paired(ids, a, b) ? n : 0)));
    // Compress the original tier gaps only when comparing different training levels.
    // Retain formation, skill synergy and row fit as separate signals.
    if (base + fit + bonus > preferredScore) {
      preferredKey = key;
      preferredScore = base + fit + bonus;
    }
    const rank = adjust && kind === 'Ranked' ? 16 + base / 50000 : base;
    const score = rank + fit + bonus + (adjust ? sum(ids.map((id) => strength.get(id))) : 0);
    if (!teams.has(key) || teams.get(key).score < score) teams.set(key, { ids, have, score, kind });
  }
  // Tier breaks outweigh position ties. Within a tier, keep the original order.
  for (const [i, group] of roster.lineups[troop].entries())
    group.forEach((ids, idx) => {
      const early = ids.every((id) => fieldGuide[id]);
      add(ids, early ? 8 : 1000000 - i * 200000 - idx * 100, early ? 'Starter' : 'Ranked');
    });
  openingTeams[troop].forEach((ids, i) => add(ids, 25 - i, 'Starter'));
  // Every owned hero competes for every seat. Shortlist only on large, mixed-era rosters.
  const options = positions.map((_, j) => {
    const sorted = pool
      .map((h) => h.id)
      .sort(
        (a, b) =>
          Number(owned.has(b)) - Number(owned.has(a)) ||
          strength.get(b) + seats.get(b)[j] - strength.get(a) - seats.get(a)[j] ||
          a.localeCompare(b),
      );
    if (pool.length <= 22) return sorted;
    return [
      ...new Set([
        ...sorted.slice(0, 9),
        ...sorted.filter((id) => id === anchor || (owned.has(id) && available.length < 3)),
      ]),
    ];
  });
  for (const a of options[0])
    for (const b of options[1]) {
      if (a === b) continue;
      for (const c of options[2]) if (c !== a && c !== b) add([a, b, c], 0, 'Row fit');
    }
  // Keep only the winning order for each unique trio.
  const used = new Set();
  // A less trained reserve should never displace a fully maxed first choice.
  const preferred = teams.get(preferredKey);
  const keepFirst = adjust && preferred?.ids.every((id) => owned.has(id) && maxed(progress[id]));
  return [...teams.values()]
    .sort((a, b) => (keepFirst ? Number(b === preferred) - Number(a === preferred) : 0) || b.score - a.score)
    .filter((row) => {
      const key = [...row.ids].sort().join('|');
      if (used.has(key)) return false;
      used.add(key);
      return true;
    })
    .slice(0, 8);
}

export const formations = legionOptions;

export function allocate(plans, available) {
  return plans.map(({ level, progress, target }) => {
    const need = xpCost(level, target, progress);
    const spent = Math.min(need, available);
    available -= spent;
    const after = reach(level, progress, spent);
    return { need, spent, after };
  });
}

// Each row describes the cost to reach the named level. See README for sources and conflicts.
const cityMaterials = [
  'Gold',
  'Food',
  'Lumber',
  'Charcoal',
  'Marble',
  'Iron',
  'Orichalcum',
  'Dragonbone steel',
];
const construction = 'Construction materials';
const supplies = 'Military supplies';
export const buildingResources = [...cityMaterials, construction, supplies];

function costs(keys, amounts) {
  return Object.fromEntries(amounts.flatMap((n, i) => (n === 0 ? [] : [[keys[i], n]])));
}
// prettier-ignore
const castleSteps = [
  // Level, [gold, food, lumber, charcoal, marble, iron, orichalcum, steel], milestones, reported duration
  [2, [210, 50, 0, 0, 190, 0], 'Tutorial upgrade', '12s'],
  [3, [320, 100, 200, 0, 290, 0], 'Tavern 2 · 180 population', '50s'],
  [4, [710, 800, 800, 0, 860, 0], 'House 3 · Tavern 3 · 295 population'],
  [5, [1100, 960, 1000, 0, 1500, 500], 'House 4 · Tavern 4', '11m 50s'],
  [6, [3200, 1800, 1800, 0, 3600, 1300], 'House 5 · Fortress 5 · Mint 5 · Tavern 5', '35m 20s'],
  [7, [8500, 1300, 1300, 4900, 25000, 19000], 'House 6 · Charcoal Workshop 6 · Tavern 6', '1h 34m'],
  [8, [58000, 25000, 25000, 9900, 50000, 37000], 'House 7 · Quarry 7 · Tavern 7', '3h 7m'],
  [9, [100000, 49000, 49000, 18000, 100000, 74000], 'House 8 · Encampment 8 · Tavern 8', '4h 21m'],
  [10, [180000, 69000, 69000, 28000, 150000, 100000], 'House 9 · Medical Tent 9 · Tavern 9', '5h 39m'],
  [11, [280000, 96000, 96000, 42000, 200000, 150000], 'Quarry 10 · House 10 · Tavern 10', '7h 23m'],
  [12, [420000, 160000, 160000, 62000, 300000, 250000], 'Farm 10 · Tavern 10'],
  [13, [590000, 260000, 260000, 93000, 500000, 400000], 'Quarry 12 · Tavern 12', '12h 29m'],
  [14, [830000, 410000, 410000, 140000, 800000, 600000], 'Archery Range 13 · Tavern 13', '14h 41m'],
  [15, [1100000, 730000, 730000, 200000, 1000000, 1000000], 'Mint 14 · Tavern 14', '20h 33m'],
  [16, [1600000, 1000000, 1000000, 300000, 2000000, 1500000], 'Alliance Hall 15 · Tavern 15 · 70k population', '1d 4h 46m'],
  [17, [2500000, 2000000, 2000000, 500000, 3000000, 2500000], 'Garrison Hall 16 · Stable 16 · Tavern 16', '1d 16h 6m'],
  [18, [4400000, 4000000, 4000000, 700000, 5000000, 4000000], 'Farm 17 · Tavern 17', '2d 8h 8m'],
  [19, [7700000, 7000000, 7000000, 1000000, 10000000, 8000000], 'Charcoal Factory 18 · Tavern 18 · 120k population', '3d 6h 35m'],
  [20, [13000000, 12000000, 12000000, 1400000, 20000000, 16000000], 'Lumber Yard 19 · Tavern 19', '4d 14h'],
  [21, [17000000, 19000000, 19000000, 1800000, 38000000, 28000000], 'Distillery 20 · Tavern 20', '6d 12h 24m'],
  [22, [21000000, 28000000, 28000000, 2300000, 57000000, 42000000], 'Mint 21 · Tavern 21 · 210k population', '7d 14h 38m'],
  [23, [25000000, 38000000, 38000000, 3000000, 76000000, 57000000], 'Iron Mine 22 · Tavern 22', '8d 15h 58m'],
  [24, [29000000, 50000000, 50000000, 3400000, 99000000, 74000000], 'Stable 23 · Tavern 23', '13d 13h 12m'],
  [25, [34000000, 60000000, 60000000, 3900000, 120000000, 89000000], 'Alliance Hall 24 · Tavern 24 · 350k population', '19d 7h 18m'],
  [26, [40000000, 80000000, 80000000, 5000000, 150000000, 110000000, 950, 0], 'Institute 25 · Tavern 25'],
  [27, [52800000, 84870000, 84870000, 5375100, 188600000, 124476000, 2800, 0], 'Trading House 26 · Stable 26 · Tavern 26 · Iron Storage IV 2 · Iron Mine 26 · Food Storage IV 1'],
  [28, [72300000, 109512000, 164268000, 6832800, 216216000, 162302400, 4480, 0], 'Training Ground I 27 · Tavern 27 · Food Storage IV 2 · Farm 26'],
  [29, [99700000, 144126000, 216188992, 8760600, 284954976, 217884592, 5600, 0], 'Barracks 28 · Tavern 28 · Marble Storage IV 4 · Quarry 26 · Lumber Storage IV 2 · Lumber Yard 26 · Food and Iron Storage IV 3 · 600k population'],
  [30, [135600000, 186861008, 280936768, 11174100, 369684320, 266820240, 8960, 0], 'Arena 29 · Bar 29 · Tavern 29 · Food Storage IV 8 · Farm 28 · Iron Storage IV 6 · 680k population'],
  [31, [96818400, 129704232, 210133888, 7756182, 256605824, 199575056, 0, 4340], 'Tavern 30'],
  [32, [98754768, 118633680, 192198480, 7094175, 234703920, 182540880, 0, 13010], 'Trading House 31 · Archery Range 31 · Tavern 31'],
  [33, [100729864, 121006352, 196042464, 7236058, 239398000, 186191680, 0, 19520], 'Training Ground I 31 · Tavern 32'],
  [34, [102744464, 123426480, 199963312, 7380779, 244185952, 189915520, 0, 29270], 'Stable 33 · Tavern 33'],
  [35, [104799352, 127213296, 206098320, 7607227, 251667760, 195155040, 0, 38950], 'Arena 34 · Bar 34 · Tavern 34 · Mint 34'],
].map(([level, values, note, time]) => ({level, cost:costs(cityMaterials,values), note, time}));

// prettier-ignore
const foodSteps = [
  // Level, gold, marble, iron, listed capacity and power
  [1,0,100,0,30000,54], [2,3200,3800,0,50000,57], [3,4700,5700,0,100000,60],
  [4,7100,8500,11000,200000,65], [5,11000,13000,16000,300000,72],
  [6,16000,14000,26000,400000,86], [7,26000,25000,31000,500000,113],
  [8,43000,35000,44000,600000,166], [9,78000,49000,61000,800000,240],
  [10,97000,69000,86000,1000000,336]
].map(([level,gold,marble,iron,capacity,power]) => ({level,cost:costs(['Gold','Marble','Iron'],[gold,marble,iron]),capacity,power}));

// Eden buildings start at 1. The final aggregate on the reference sheet is not another upgrade.
function eden(name, amounts, resource = construction) {
  return {
    name,
    min: 1,
    max: 20,
    resource,
    group: 'Eden',
    steps: amounts.map((value, i) => ({ level: i + 2, cost: { [resource]: value } })),
  };
}
const fortressCosts = [
  6856, 22854, 41138, 74049, 133288, 239919, 431855, 777339, 1399210, 2518578, 3022394, 3626752, 4352103,
  5222523, 6267028, 7520434, 9024521, 10829425, 12995310,
];
export const buildings = {
  castle: { name: 'Castle', min: 1, max: 35, group: 'City', steps: castleSteps },
  food: { name: 'Food Storage I', min: 0, max: 10, group: 'City', steps: foodSteps },
  workshop: eden(
    'Frontline Workshop',
    [
      685, 2285, 4118, 7404, 13328, 23991, 43185, 77733, 139921, 251887, 302209, 362209, 435210, 522252, 626702,
      752043, 902462, 1082942, 1299530,
    ],
  ),
  assault: eden('Assault Fortress', fortressCosts),
  guardian: eden('Guardian Fortress', fortressCosts),
  camp1: eden(
    'Coalition Camp 1',
    [
      700, 2500, 4400, 8000, 14400, 25900, 46500, 83800, 150800, 271400, 325700, 390800, 469000, 562800, 675400,
      810500, 972600, 1167000, 1401000,
    ],
    supplies,
  ),
  camp2: eden(
    'Coalition Camp 2',
    [
      2200, 7400, 13300, 23900, 43100, 77600, 139600, 251300, 452300, 814100, 977100, 1173000, 1407000, 1688000,
      2026000, 2431000, 2918000, 3501000, 4201000,
    ],
    supplies,
  ),
  camp3: eden(
    'Coalition Camp 3',
    [
      4400, 14800, 26600, 47900, 86200, 155100, 279200, 502600, 904700, 1629000, 1954000, 2345000, 2814000,
      3377000, 4052000, 4863000, 5835000, 7002000, 8403000,
    ],
    supplies,
  ),
  camp4: eden(
    'Coalition Camp 4',
    [
      7400, 24600, 44300, 79800, 143600, 258500, 465400, 837700, 1508000, 2714000, 3257000, 3908000, 4690000,
      5628000, 6753000, 8104000, 9725000, 11670000, 14004000,
    ],
    supplies,
  ),
};

export function buildingPlan(raw) {
  const valid = (v, min, max, fallback) => (Number.isSafeInteger(v) && v >= min && v <= max ? v : fallback);
  const ranges = {};
  for (const [id, b] of Object.entries(buildings)) {
    const r = raw?.ranges?.[id];
    const from = valid(r?.from, b.min, b.max, id === 'castle' ? 24 : b.min);
    ranges[id] = { from, to: valid(r?.to, Math.min(from + 1, b.max), b.max, Math.min(from + 1, b.max)) };
  }
  return {
    active: typeof raw?.active === 'string' && Object.hasOwn(buildings, raw.active) ? raw.active : 'castle',
    ranges,
    stock: Object.fromEntries(buildingResources.map((k) => [k, valid(raw?.stock?.[k], 0, 999999999999, 0)])),
    reduction: valid(raw?.reduction, 0, 56, 0),
    campDiscount: raw?.campDiscount === true,
  };
}
export function upgradeBudget(plan) {
  const b = buildings[plan.active];
  const { from, to } = plan.ranges[plan.active];
  let reachable = from;
  const totals = {};
  const rows = b.steps.map((step) => {
    const rate =
      b.resource === construction
        ? plan.reduction
        : b.resource === supplies && plan.campDiscount && step.level >= 16
          ? 40
          : 0;
    const cost = Object.fromEntries(
      Object.entries(step.cost).map(([key, n]) => [key, Math.round((n * (100 - rate)) / 100)]),
    );
    const selected = step.level > from && step.level <= to;
    if (selected) {
      for (const [key, n] of Object.entries(cost)) totals[key] = (totals[key] || 0) + n;
      if (Object.entries(totals).every(([key, n]) => plan.stock[key] >= n)) reachable = step.level;
    }
    return { ...step, cost, selected };
  });
  const materials = buildingResources
    .filter((k) => totals[k])
    .map((key) => ({ key, required: totals[key], missing: Math.max(0, totals[key] - plan.stock[key]) }));
  return { rows, materials, reachable };
}

// Convert a player's inventory entry to a whole resource count, without rounding partial units.
export function stockAmount(text) {
  const value = text.trim();
  if (!value) return 0;
  const match = /^(\d{1,3}(?:,\d{3})+|\d+)(?:\.(\d+))?\s*([KMB])?$/i.exec(value);
  if (!match) return null;
  const [, whole, fraction = '', unit = ''] = match;
  const places = { K: 3, M: 6, B: 9, '': 0 }[unit.toUpperCase()];
  if (/[^0]/.test(fraction.slice(places))) return null;
  const n = Number(whole.replaceAll(',', '') + fraction.slice(0, places).padEnd(places, '0'));
  return Number.isSafeInteger(n) && n <= 999999999999 ? n : null;
}

// The bag is shared by a selection. Spare copies belong to one hero only.
export const medalNames = { wisdom: 'Wisdom', orange: 'Gold', purple: 'Purple', blue: 'Blue' };
export function heroRequirements(entries, stock = {}, copies = {}, exp = 0) {
  const rows = entries.map(({ hero, profile: p }) => {
    const required = xpCost(p.level, p.target, p.progress);
    if (hero.kind) return { id: hero.id, required, medals: null };
    const system = p.system === 'auto' ? suggested(hero) : p.system;
    const medals = skillBudget(system, p.skills, p.early).totals;
    const owned = copies[hero.id] || 0;
    const estimated =
      system === 'season' &&
      p.skills.slice(0, 4).some((n, i) => n > (i ? 0 : 1)) &&
      p.skills.slice(0, 4).some((n) => n < 10);
    return { id: hero.id, required, medals, estimated, owned, missing: Math.max(0, medals.duplicate - owned) };
  });
  const balance = (cost, have = 0) => ({ cost, have, missing: Math.max(0, cost - have) });
  const totals = { exp: balance(sum(rows.map((r) => r.required)), exp) };
  for (const k of Object.keys(medalNames))
    totals[k] = balance(sum(rows.map((r) => r.medals?.[k] || 0)), stock[k]);
  return {
    rows,
    totals,
    estimated: rows.some((r) => r.estimated),
    unsupported: rows.filter((r) => !r.medals).length,
  };
}
