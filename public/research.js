import { records, levelRows } from './research-data.js';
const production = [70, 70, 90, 110, 130, 170, 230, 350, 530, 790];
const preparation = [160, 160, 170, 180, 200, 220, 240, 290, 350, 420, 540, 700, 920, 1280, 1790];
const incentive = [100, 110, 110, 120, 130, 150, 160, 190, 230, 280, 360, 470, 610, 850, 1200];
const commemoration = [
  [
    ['Full Scale Production', production],
    ['Expedition Force', production],
  ],
  [['Advanced Rewards', [1190]]],
  [['Arms Expert', [90, 100, 120, 140, 170, 220, 310, 470, 700, 1060]]],
  [
    ['Fast Clearing', preparation],
    ['War Preparedness Training', preparation],
  ],
  [
    ['Load Increase', preparation],
    ['War Preparedness Capacity', preparation],
  ],
  [['Super Rewards', [1350]]],
  [
    ['Incentive - Gathering', incentive],
    ['Incentive - Killing Marauders', incentive],
  ],
  [
    ['Incentive - Building', incentive],
    ['Inspire: Wisdom', incentive],
  ],
  [
    ['Incentive - Technological Research', incentive],
    ['Inspire: Growth', [40, 40, 40, 50, 60, 70, 100, 130, 180, 250, 340, 520, 770, 1080, 1410]],
  ],
  [
    ['Incentive - Killing Enemies', incentive],
    ['Inspire: Recruitment', incentive],
  ],
  [
    [
      'Arms Expert',
      [
        260, 270, 290, 300, 320, 350, 380, 420, 460, 510, 560, 670, 810, 970, 1160, 1390, 1810, 2350, 3060,
        3980,
      ],
    ],
  ],
  [['One More Reward!', [2540]]],
];
const pair = (left, right, costs) => [
  [left, costs],
  [right, costs],
];
const conflict = [
  [['Medical Security', [30, 30, 40, 50, 60, 80, 110, 160, 240, 360]]],
  pair('Last Stand', 'Hunger for Battle', [60, 70, 80, 100, 120, 150, 210, 320, 480, 720]),
  pair('Building Walls', 'Temporary Fortifications', [90, 100, 120, 150, 180, 230, 320, 480, 720, 1080]),
  pair('Defenders of Peace', 'Campaign Toughness', [120, 140, 160, 190, 230, 300, 430, 640, 960, 1440]),
  [['Medical Security II', [180, 190, 200, 210, 230, 250, 270, 330, 390, 470, 610, 800, 1040, 1450, 2030]]],
  pair(
    'United Front',
    'Joint Attack',
    [210, 220, 230, 250, 270, 300, 330, 390, 470, 570, 740, 960, 1250, 1740, 2440],
  ),
  pair(
    'Defense Mobilization',
    'Allied Attack',
    [250, 260, 270, 290, 320, 350, 380, 460, 550, 660, 860, 1120, 1450, 2030, 2850],
  ),
  [['Super Legion', [1840]]],
  pair(
    'Carbon Fiber Bones',
    'Viral Spores',
    [280, 300, 310, 330, 360, 400, 440, 520, 630, 760, 980, 1280, 1660, 2320, 3250],
  ),
];
// Array indices are persisted in player profiles. Reorder the map, never the stored levels.
const legionRows = [[0], [1, 2], [8, 6, 11], [12], [13], [3], [4, 5], [7, 14, 9], [10]];
const layouts = {
  rapid: [[0, 7], [1, 8], [2, 9], [3], [10, 4], [11, 5], [12, 14], [13], [6]],
  combat: [[0], [1, 2, 3], [5], [6, 4], [11, 12, 10], [14], [15, 13], [7], [8, 9]],
  classLegion: legionRows,
  legion1: legionRows,
  legion2: legionRows,
  legion3: legionRows,
  t9: [[7, 8], [9], [10, 11], [12], [13, 14], [15], [0, 1], [2], [3], [4, 5], [6]],
};
const guardRows = {
  cavalry: [
    [3],
    [13],
    [18, 29],
    [37],
    [45, 55],
    [4],
    [12, 23],
    [30],
    [39, 50],
    [59],
    [6, 16],
    [24, 35],
    [42],
    [52],
  ],
  footmen: [
    [0],
    [10],
    [22, 32],
    [40],
    [48, 57],
    [8],
    [15, 25],
    [33],
    [44, 51],
    [2],
    [9, 19],
    [27, 36],
    [47],
    [54],
  ],
  archer: [
    [7],
    [17],
    [26, 34],
    [43],
    [53, 1],
    [11],
    [20, 28],
    [38],
    [46, 56],
    [5],
    [14, 21],
    [31, 41],
    [49],
    [58],
  ],
};
const training = {
  cavalry: [
    'Cavalry Recruitment',
    'Squirehood',
    'Warpath',
    'Cavalry Promotion III',
    'Plain Skirmish',
    'Ebony Barding',
    'Empire Defender (Cavalry)',
    'Ferocious Charge',
    'Enhanced Barding',
    'Rolling Pincushion',
    'Transport Cart',
    'Purebred Steeds',
    'Onslaught',
    'Ferocious Charge II',
    'Enhanced Barding II',
    'Cavalry Enhancement',
  ],
  footmen: [
    'Footmen Recruitment',
    'Footmen Conscription',
    'Royal Shield',
    'Footmen Promotion III',
    'Claymore',
    'Chain Armor',
    'Empire Defender (Footmen)',
    'Power Strike',
    'Mastercraft Armor',
    'Mastercraft Shield',
    'Fortified Shields',
    'Stand Your Ground',
    'Master Shield',
    'Power Strike II',
    'Mastercraft Armor II',
    'Footmen Enhancement',
  ],
  archer: [
    'Archer Recruitment',
    'Archer Conscription',
    'Hunt',
    'Archer Promotion III',
    'Arrow Hail',
    'Poisoned Arrow-Head',
    'Empire Defender (Archer)',
    'Enhanced Arrow',
    'Enhanced Arm Guard',
    'Target Weakness',
    'Focus Fire',
    'Dragon-Hide Armor',
    'Deadly Aim',
    'Enhanced Arrow II',
    'Ebony Arm Guard',
    'Archer Enhancement',
  ],
};
const place = (rows, nodes) => rows.map((row) => row.map((i) => nodes[i]));
const trainingTitle = (troop) => (troop === 'archer' ? 'Archer' : branches[troop]) + ' Training';
export function researchView(tree, troop) {
  if (tree.id === 't9') {
    const nodes = tree.nodes.map((n) => ({ ...n, title: training[troop][n.i] }));
    return { ...tree, name: trainingTitle(troop), symbol: troop, nodes, stages: place(layouts.t9, nodes) };
  }
  if (tree.id === 'guards') {
    const stages = place(guardRows[troop], tree.nodes);
    const nodes = stages.flat();
    return { ...tree, stages, nodes, full: total(nodes.map((n) => total(n.medals))), symbol: troop };
  }
  return tree;
}

const t9 = [
  pair(
    training.cavalry[0],
    training.cavalry[1],
    [180, 190, 200, 210, 230, 250, 280, 330, 400, 480, 620, 810, 1050, 1470, 2060],
  ),
  [[training.cavalry[2], [180, 220, 260, 340, 450, 640, 940, 1500, 2550, 4590]]],
  [[training.cavalry[3], [0]]],
  pair(
    training.cavalry[4],
    training.cavalry[5],
    [
      600, 630, 660, 690, 730, 800, 880, 970, 1060, 1170, 1290, 1540, 1850, 2220, 2670, 3200, 4160, 5410, 7030,
      9140,
    ],
  ),
  [[training.cavalry[6], [17500]]],
  // Append the opening skills after the seven existing medal slots for save compatibility.
  [5, 5, 10, 15, 15, 10, 15, 15, 1].map((max, k) => [training.cavalry[k + 7], Array(max).fill(0)]),
];
const catalog = [
  ['commemoration', 'Zone Commemoration', 'gift', 'Zone & T9', commemoration],
  ['conflict', 'Zone Conflict', 'swords', 'Zone & T9', conflict],
  ['t9', 'Cavalry Training', 'cavalry', 'Zone & T9', t9],
  ['rapid', 'Rapid Production', 'grain', 'City'],
  ['town', 'Town Development', 'castle', 'City'],
  ['medical', 'Improved Medical Facilities', 'shield', 'City'],
  ['combat', 'Basic Combat', 'swords', 'Military'],
  ['military', 'Basic Military', 'footmen', 'Military'],
  ['classLegion', 'Class Legion Research', 'star', 'Legions'],
  ['legion1', 'Research Legion I', 'people', 'Legions'],
  ['legion2', 'Research Legion II', 'people', 'Legions'],
  ['legion3', 'Research Legion III', 'people', 'Legions'],
  ['accessory', 'Accessory Production', 'hammer', 'City'],
  ['soldier', 'Advanced Soldier Training', 'tent', 'Military'],
  ['raid', 'Art of War - Raid', 'swords', 'Advanced'],
  ['warDefense', 'Art of War - Defense', 'shield', 'Advanced'],
  ['warrior', 'Lofty Warrior', 'footmen', 'Advanced'],
  ['raider', 'Raider Legion', 'cavalry', 'Legions'],
  ['command', 'Art of War Command', 'book', 'Advanced'],
  ['tactics', 'Solid Tactics', 'castle', 'Advanced'],
  ['dragon', 'Dragon Blood Blessing', 'medal', 'Advanced'],
  ['loftyLegion', 'Lofty Legion', 'star', 'Legions'],
  ['meleeDefense', 'Melee Legion - Defense', 'shield', 'Legions'],
  ['meleeCharge', 'Melee Legion - Charge', 'swords', 'Legions'],
  ['realm', 'Lofty Realm', 'castle', 'Advanced'],
  ['faithful', 'Faithful Guard', 'footmen', 'Advanced'],
  ['realm2', 'Lofty Realm II', 'castle', 'Advanced'],
  ['loftyCommand', 'Lofty Command', 'book', 'Advanced'],
  ['elite', 'Elite Troop', 'medal', 'Advanced'],
  ['warfare', 'Master Warfare', 'swords', 'Advanced'],
  ['defense', 'Master City Defense', 'castle', 'Advanced'],
  ['defenseLegion', 'Defense Legion Research', 'shield', 'Advanced'],
  ['guards', 'Imperial Guards', 'footmen', 'Advanced'],
  ['rally', 'Guard Rally', 'people', 'Advanced'],
];
const branches = { cavalry: 'Cavalry', archer: 'Archers', footmen: 'Footmen' };
const resources = ['Gold', 'Food', 'Lumber', 'Marble', 'Iron'];
const total = (arr) => arr.reduce((a, b) => a + b, 0);
export const trees = catalog.map(([id, name, symbol, group, rows = records[id]]) => {
  const levelOnly = !!levelRows[id];
  if (levelOnly) rows = levelRows[id].map((row) => row.map(([title, max]) => [title, Array(max).fill(0)]));
  let n = 0;
  const original = rows.map((row) =>
    row.map(([title, medals, materials]) => {
      const i = n++;
      return {
        i,
        title,
        medals,
        materials,
        max: medals.length,
        unlock: medals.length - (id === 't9' && i < 3 ? 1 : 0),
      };
    }),
  );
  const nodes = original.flat();
  const stages =
    id === 'guards'
      ? Object.values(guardRows).flatMap((rows) => place(rows, nodes))
      : layouts[id]
        ? place(layouts[id], nodes)
        : original;
  if (id === 'military') for (const i of [4, 5, 6]) nodes[i].title = nodes[i].title.replace(/ II$/, '');
  if (id === 'guards') for (const node of nodes) node.title = node.title.replace(' (T10 Unlock)', '');
  return {
    id,
    name,
    symbol,
    group,
    stages,
    nodes,
    levelOnly,
    timed: !!nodes[0].materials,
    full: total(nodes.map((n) => total(n.medals))),
  };
});
const keyFor = (tree, state) => (tree.id === 't9' ? 't9-' + state.troop : tree.id);
const integer = (v, max) => (Number.isInteger(v) && v >= 0 && v <= max ? v : 0);
export function restoreResearch(raw = {}) {
  const progress = {};
  for (const tree of trees) {
    const keys = tree.id === 't9' ? Object.keys(branches).map((key) => 't9-' + key) : [tree.id];
    for (const key of keys) progress[key] = tree.nodes.map((n) => integer(raw?.progress?.[key]?.[n.i], n.max));
  }
  return {
    troop: Object.hasOwn(branches, raw?.troop) && typeof raw?.troop === 'string' ? raw.troop : 'cavalry',
    unlock: raw?.unlock === true,
    courage: integer(raw?.courage, 999999999),
    progress,
  };
}
export function researchBalance(tree, state) {
  const levels = state.progress[keyFor(tree, state)];
  const nodes = tree.nodes.map((node) => {
    const { i, medals, max, materials } = node;
    const goal = tree.id === 't9' && state.unlock ? node.unlock : max;
    const level = levels[i],
      left = total(medals.slice(level, goal));
    return { ...node, goal, level, left, complete: level >= goal, needed: materials?.slice(level, goal) };
  });
  const needed = nodes.flatMap((n) => n.needed || []);
  const medals = total(nodes.map((n) => n.left));
  const cost = tree.timed
    ? Object.fromEntries(
        resources.map((key, i) => [key, total(needed.map((row) => row[i + 1]))]).filter(([, n]) => n),
      )
    : null;
  return {
    nodes,
    medals,
    cost,
    seconds: tree.timed ? total(needed.map((row) => row[0])) : null,
    missing: Math.max(0, medals - state.courage),
    goal: total(nodes.map((n) => n.goal)),
    done: total(nodes.map((n) => Math.min(n.goal, n.level))),
    budget: total(nodes.map((n) => total(n.medals.slice(0, n.goal)))),
  };
}
export function clockText(t) {
  return (
    [Math.floor(t / 86400), Math.floor(t / 3600) % 24, Math.floor(t / 60) % 60, t % 60]
      .map((n, i) => (n ? n + ['d', 'h', 'm', 's'][i] : ''))
      .filter(Boolean)
      .join(' ') || '0s'
  );
}
const nodeIcon = (title, fallback) => {
  for (const [pattern, icon] of [
    [/barracks|camp/i, 'tent'],
    [/gem/i, 'ore'],
    [/construction|engineering|production|building/i, 'hammer'],
    [/lumber|logging|deforestation/i, 'lumber'],
    [/smelting|refining|steel/i, 'iron'],
    [/charge|cavalry|knight|skirmish/i, 'cavalry'],
    [/archer|arrow|shooter/i, 'archer'],
    [/footmen/i, 'footmen'],
    [/reward/i, 'gift'],
    [/research|wisdom/i, 'book'],
    [/production|growth|gather|fertiliz/i, 'grain'],
    [/medical|aid|defen|armor|security|immunity|guard|shield/i, 'shield'],
    [/wall|fort|building/i, 'castle'],
    [/cavalry|expedition|charge/i, 'cavalry'],
    [/archer|arrow/i, 'archer'],
    [/recruit|legion|mobil|troop|capacity/i, 'people'],
    [/footmen|training/i, 'footmen'],
    [/promotion|unlock/i, 'star'],
    [/arms|battle|attack|kill|combat|assault/i, 'swords'],
    [/load|storage|transport/i, 'food'],
  ])
    if (pattern.test(title)) return icon;
  return fallback;
};

// Small, original line emblems for skills with a distinctive role in the tree.
const motifs = [
  [/one more reward/i, 'M3 11V8a9 5 0 0 1 18 0v3M3 11h18v10H3zM8 16h8m-4-3v6'],
  [/rewards/i, 'M7 3h10v5q0 7-5 7T7 8V3ZM7 5H3q0 6 5 6m9-6h4q0 6-5 6m-4 4v5m-5 1h10'],
  [/technological/i, 'M9 3h6m-5 0v6l-7 11q-1 1 2 1h14q3 0 2-1L14 9V3M7 14h10m-6 3h.2m3 1h.2'],
  [/growth|fertilizer/i, 'M12 21V11Q12 3 3 4q0 8 9 8m0 3q0-9 9-9 0 9-9 9m-6 6h12'],
  [/alloy horseshoe|barding|stirrup/i, 'M4 20Q-1 3 12 3t8 17h-5q6-13-3-13T9 20H4ZM5 12h.1M19 12h.1'],
  [
    /load increase|transport cart|supply unit/i,
    'M2 4h3l2 12h13l2-9H6m5 4 3-3 3 3m-3-3v6M11 20a1.5 1.5 0 1 1-3 0 1.5 1.5 0 1 1 3 0m9 0a1.5 1.5 0 1 1-3 0 1.5 1.5 0 1 1 3 0',
  ],
  [/medical|first.aid|treatment|hospital|veterinarian|healing/i, 'M9 3h6v6h6v6h-6v6H9v-6H3V9h6Z'],
  [/recall order/i, 'M10 3 2 10l8 7v-4q8-1 12 7-1-13-12-13V3Z'],
  [/promotion|enhancement|expansion/i, 'M4 19l8-6 8 6M4 10l8-6 8 6'],
  [
    /arms expert/i,
    'M7 21v-3l-4-6q-1-4 3-2V6q0-4 4-2 2-4 4 0 4-2 4 2 4-1 3 4l-1 5-3 3v3H7Zm-1-11 5 2-1 3M10 4v5m4-5v5m4-3v4M7 18h10',
  ],
  [
    /hero command|hero appointment|recruitment|empire defender|hero cooperation/i,
    'M3 14V9l3-4 6-3 6 3 3 4v5l-4 7-3-1v-8l5-2M5 10l5 2v8l-3 1-4-7m9-12v6',
  ],
  [
    /war preparedness training|warpath|slayer/i,
    'M2 2l5 2 13 15-1 1L4 7Zm20 0-5 2-3 4m8-6-2 5-5 5M9 14l-5 6m-1-6 7 7m4 0 7-7',
  ],
  [/capacity|commanding banner|loyalty/i, 'M2 4h20M5 4v13l7 5 7-5V4M9 10h6m-3-3v9'],
  [/fast clearing/i, 'M3 13h7V3H5M3 7h4m-6 3h5m4-5h6v8l6 3v4H9l-3-3v-1h4m1-7h4m-4 3h4'],
];
function skillIcon(title, fallback, icon) {
  const motif = motifs.find(([pattern]) => pattern.test(title));
  return motif
    ? `<svg class="icon" aria-hidden="true" viewBox="0 0 24 24"><path d="${motif[1]}"/></svg>`
    : icon(nodeIcon(title, fallback));
}
// The game uses a shared bar for forks and joins, and independent vertical lanes between paired rows.
function connector(row, next, cross) {
  if (!next) return '';
  const stems = (skills, side) =>
    skills
      .map((n, j) => `<i class="${side} lanes-${skills.length} lane-${j}" data-line="${n.i}"></i>`)
      .join('');
  const join = row.length !== next.length || cross;
  return `<div class="study-lines" aria-hidden="true">${stems(row, 'from')}${join ? `<b class="span-${Math.max(row.length, next.length)}"></b>` : ''}${stems(next, 'to')}</div>`;
}
// Each inner array is one Institute row. Never compact a short row into the next one.
const academyOrder = [
  ['rapid', 'town', 'combat'],
  ['legion1', 'classLegion', 'medical', 'military'],
  ['legion2', 'legion3', 'commemoration', 'conflict'],
  ['footmen', 'archer', 'cavalry', 'accessory'],
  ['warfare', 'defense', 'defenseLegion', 'soldier'],
  ['guards', 'rally', 'raid', 'warDefense'],
  ['warrior', 'raider', 'command', 'tactics'],
  ['dragon', 'loftyLegion', 'meleeDefense', 'meleeCharge'],
  ['realm', 'faithful', 'realm2', 'loftyCommand'],
  ['elite'],
];
const byId = new Map(trees.map((t) => [t.id, t]));
export const academyRows = academyOrder.map((row) =>
  row.map((key) =>
    Object.hasOwn(branches, key) ? { ...researchView(byId.get('t9'), key), troop: key } : byId.get(key),
  ),
);
const skillLabel = (tree, n) =>
  tree.nodes.some((other) => other.i !== n.i && other.title === n.title)
    ? n.title + ' (row ' + (tree.stages.findIndex((row) => row.includes(n)) + 1) + ')'
    : n.title;

export function mountResearch(work, state, { icon, esc, fmt, changed, openDialog, modal, materialList }) {
  let returnScroll = 0,
    returnSlot = '',
    guardTroop = state.troop,
    query = '',
    prev = null;
  const $ = (s, root = work) => root.querySelector(s);

  const meter = (b) => `<div class="study-meter"><i style="width:${(b.done * 100) / b.goal}%"></i></div>`;

  const amount = (tree, b) => (tree.full ? fmt(b.medals) + ' CM' : clockText(b.seconds));
  function library() {
    work.innerHTML = `<div class="academy academy-overview"><header class="district-head"><h1>Academy</h1>
    <div class="study-search">
      <label class="search" ${query ? '' : 'hidden'}><input type="search" id="find-study" aria-label="Search research" placeholder="Find a tree or skill" value="${esc(query)}"></label>
      <button class="icon-btn" id="study-find" aria-label="Search research" aria-expanded="${!!query}" aria-controls="find-study">${icon(query ? 'close' : 'search')}</button>
    </div></header>
    <div class="study-library"></div></div>`;
    function cards() {
      const term = query.trim().toLowerCase();
      const match = (t) =>
        !term ||
        [t.name, ...t.nodes.map((n) => n.title), t.troop ? 'T9 Tier 9 ' + branches[t.troop] : ''].some((s) =>
          s.toLowerCase().includes(term),
        );
      const slot = (t, col) => {
        if (!match(t)) return '';
        const b = researchBalance(t, t.troop ? { ...state, troop: t.troop } : state);
        const pct = Math.floor((100 * b.done) / b.goal);
        const status = pct === 100 ? 'MAX' : pct + '%';
        const help =
          b.done === b.goal
            ? 'Complete'
            : t.levelOnly
              ? b.goal - b.done + ' levels left'
              : amount(t, b) + ' left';
        const subtitle = `${b.done} / ${b.goal} levels · ${help}`;
        const symbol = t.id === 'medical' ? skillIcon('Medical', t.symbol, icon) : icon(t.symbol);
        const rank = { legion1: 'I', legion2: 'II', legion3: 'III', realm2: 'II' }[t.id];
        return `<button class="study-card" data-symbol="${t.symbol}" style="grid-column:${col + 1};--progress:${pct}%" data-study="${t.id}" data-branch="${t.troop || ''}" aria-label="Open ${esc(t.name)}" aria-description="${esc(subtitle)}" title="${esc(subtitle)}">
          <span class="academy-medallion">${symbol}${rank ? `<i>${rank}</i>` : ''}<span class="academy-progress">${status}</span></span>
          <span class="academy-name">${esc(t.name)}</span></button>`;
      };
      $('.study-library').innerHTML =
        academyRows
          .map((row, i) => {
            const content = row.map(slot).join('');
            return content
              ? `<div class="academy-row" role="group" aria-label="Academy row ${i + 1}">${content}</div>`
              : '';
          })
          .join('') || '<p class="empty">No matching trees or skills.</p>';
    }
    cards();
    $('#find-study').oninput = (e) => {
      query = e.target.value;
      cards();
    };
    const find = $('#study-find'),
      field = $('#find-study');
    function toggleSearch() {
      const opening = field.parentElement.hidden;
      field.parentElement.hidden = !opening;
      find.setAttribute('aria-expanded', opening);
      find.setAttribute('aria-label', opening ? 'Close search' : 'Search research');
      find.innerHTML = icon(opening ? 'close' : 'search');
      if (opening) field.focus();
      else {
        query = field.value = '';
        cards();
        find.focus();
      }
    }
    find.onclick = toggleSearch;
    field.onkeydown = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        toggleSearch();
      }
    };
    $('.study-library').onclick = (e) => {
      const btn = e.target.closest('[data-study]');
      if (!btn) return;
      prev = null;
      returnScroll = window.scrollY;
      returnSlot = `[data-study="${btn.dataset.study}"][data-branch="${btn.dataset.branch}"]`;
      if (btn.dataset.branch && state.troop !== btn.dataset.branch) {
        state.troop = btn.dataset.branch;
        changed();
      }
      if (btn.dataset.study === 'guards') {
        const guards = trees.find((t) => t.id === 'guards');
        guardTroop =
          Object.keys(branches).find((k) =>
            researchView(guards, k).nodes.some(
              (n) => n.title.toLowerCase().includes(query.trim().toLowerCase()) && query.trim(),
            ),
          ) || state.troop;
      }
      detail(trees.find((t) => t.id === btn.dataset.study));
      window.scrollTo(0, 0);
    };
  }
  function detail(source) {
    const simplified = ['warrior', 'raider', 'tactics', 'meleeCharge'].includes(source.id);
    const guards = source.id === 'guards';
    const tree = researchView(source, guards ? guardTroop : state.troop);
    const id = tree.id,
      key = keyFor(tree, state),
      levels = state.progress[key];
    const t9mode = id === 't9';
    const toggle = (options, active, name) =>
      `<div class="segment">${Object.entries(options)
        .map(([k, v]) => `<button data-${name}="${k}" aria-pressed="${active === k}">${v}</button>`)
        .join('')}</div>`;
    work.innerHTML = `<div class="academy">
    <div class="build-links"><button class="why" id="back-study">${icon('left')} Academy</button><div class="row"><button class="why" id="undo-study" hidden>Undo</button><button class="why" id="reset-study">Reset</button></div></div>
    <header class="study-banner"><div><h1>${tree.name}</h1></div><div id="tree-progress"></div></header>
    ${guards ? `<div class="branch-controls">${toggle(branches, guardTroop, 'guardkey')}</div>` : t9mode ? `<div class="branch-controls">${toggle(branches, state.troop, 'troopkey')}${toggle({ unlock: 'Unlock T9', max: 'Max tree' }, state.unlock ? 'unlock' : 'max', 'goalkey')}</div>` : ''}
    <div class="study-layout">
     <aside class="study-bill">
       <div id="tree-total" aria-live="polite"></div>
       ${tree.full ? `<label class="cm-field">Courage Medals on hand<input id="cm-bag" type="number" inputmode="numeric" min="0" max="999999999" placeholder="0" value="${state.courage || ''}"></label><div class="cm-gap" id="cm-gap"></div>` : ''}
       <p class="study-note" ${tree.full && !t9mode && !guards && !tree.timed ? 'hidden' : ''}>${t9mode ? `Unlock T9 skips the last level of ${tree.nodes[0].title}, ${tree.nodes[1].title} and ${tree.nodes[2].title}. The first six rows track levels only.` : tree.levelOnly ? 'Level tracking only. Costs and research times are unverified.' + (simplified ? ' Skill positions are approximate.' : '') : guards ? 'This view tracks one troop type. The Academy shows all three.' : tree.timed ? 'Times exclude your personal boosts and alliance help.' : 'Only Courage Medal costs are available.'}</p>
     </aside>
     <div class="study-path"><div class="between"><small>Skill levels</small><button class="why" id="finish-study">${guards ? 'Complete branch' : 'Mark all complete'}</button></div>
     <div class="research-map">${tree.stages
       .map(
         (row, r) =>
           `<div class="study-row cols-${row.length}">${row
             .map((n) => {
               const label = esc(skillLabel(tree, n));
               return `<article class="study-node" data-node="${n.i}">
       <button class="node-main" data-info="${n.i}" aria-label="${label} ${tree.levelOnly ? 'levels' : 'level costs'}">
       <span class="node-seal">${skillIcon(n.title, tree.symbol, icon)}<span class="node-goal"></span></span>
       <strong>${esc(n.title)}</strong></button>
       <div class="node-level"><button data-shift="-1" aria-label="Decrease ${label}">−</button>
       <input aria-label="${label} level" inputmode="numeric" type="number" min="0" max="${n.max}" value="${levels[n.i]}">
       <button data-shift="1" aria-label="Increase ${label}">+</button></div>
       <button class="node-next" data-info="${n.i}"></button></article>`;
             })
             .join('')}</div>${connector(row, tree.stages[r + 1], guards && r === 10)}`,
       )
       .join('')}</div>

     </div>
    </div></div>`;
    function paint() {
      const b = researchBalance(tree, state);
      $('#tree-progress').innerHTML =
        `<span>${b.done} / ${b.goal} levels</span><b>${Math.floor((b.done * 1000) / b.goal) / 10}%</b>${meter(b)}`;
      $('#tree-total').innerHTML =
        `<span class="kicker">${b.done === b.goal ? 'Goal reached' : state.unlock && t9mode ? 'To unlock' : 'To max'}</span>
    ${tree.levelOnly ? `<strong class="study-amount">${fmt(b.goal - b.done)} <small>levels left</small></strong>` : ''}
    ${tree.full ? `<strong class="study-amount">${fmt(b.medals)} <small>CM</small></strong>${b.budget > b.medals ? `<small>${fmt(b.budget - b.medals)} of ${fmt(b.budget)} CM spent</small>` : ''}` : ''}
    ${tree.timed ? `<strong class="study-amount">${clockText(b.seconds)}</strong><small>Estimated time remaining</small>${b.seconds ? `<div class="folio-cost">${materialList(b.cost)}</div>` : ''}` : ''}`;
      if (tree.full) $('#cm-gap').hidden = !state.courage;
      if (tree.full)
        $('#cm-gap').innerHTML =
          `<span>${b.missing ? 'Still needed' : state.courage === b.medals ? 'Covered' : 'Surplus'}</span><strong class="${b.missing ? '' : 'enough'}">${fmt(Math.abs(b.medals - state.courage))} CM</strong>`;
      $('#reset-study').disabled = !tree.nodes.some((n) => levels[n.i]);
      $('#undo-study').hidden = !prev;
      $('#finish-study').disabled = b.done === b.goal;
      for (const n of b.nodes) {
        const card = $('[data-node="' + n.i + '"]');
        const field = $('input', card);
        if (field !== document.activeElement) field.value = n.level;
        card.classList.toggle('studied', n.complete);
        card.classList.toggle('learning', n.level > 0 && !n.complete);
        $('.node-goal', card).textContent = n.level === n.max ? 'MAX' : n.level + ' / ' + n.goal;
        for (const line of work.querySelectorAll('[data-line="' + n.i + '"]'))
          line.classList.toggle('lit', n.level > 0);
        $('.node-next', card).setAttribute('aria-label', skillLabel(tree, n) + ' level list');
        $('[data-shift="-1"]', card).disabled = !n.level;
        $('[data-shift="1"]', card).disabled = n.complete;
        $('.node-next', card).textContent = n.complete
          ? n.level >= n.max
            ? 'Maxed'
            : 'Unlock target met'
          : n.materials
            ? 'Next · ' + clockText(n.materials[n.level][0])
            : n.medals[n.level]
              ? 'Next · ' + fmt(n.medals[n.level]) + ' CM'
              : 'Level list';
      }
    }
    function commit(i, v) {
      if (levels[i] === v) return;
      prev = [...levels];
      levels[i] = v;
      changed();
      paint();
    }
    function showSteps(i) {
      const n = researchBalance(tree, state).nodes.find((n) => n.i === i);
      const summary = n.materials
        ? clockText(total(n.needed.map((r) => r[0])))
        : tree.levelOnly || (t9mode && n.i >= 7)
          ? n.max - n.level + ' levels'
          : fmt(n.left) + ' CM';
      openDialog(
        n.title,
        `<div class="research-sheet"><div class="between"><span>Level ${n.level} / ${n.max}</span><strong>${summary} left</strong></div>
     <div class="between"><button data-record="0">Clear skill</button><button class="primary" data-record="${Math.max(n.level, n.goal)}" ${n.complete ? 'disabled' : ''}>Set level ${n.goal}</button></div>
     <small>Choose a level to record it as completed.</small>
     ${n.medals
       .map(
         (cost, j) =>
           `<button data-record="${j + 1}" class="level-record ${j < n.level ? 'recorded' : ''}"><span>Lv. ${j + 1} ${j < n.level ? '✓' : ''}${j >= n.unlock ? ' · optional' : ''}</span><strong>${tree.full && !(t9mode && n.i >= 7) ? fmt(cost) + ' CM' : ''}${n.materials ? ' ' + clockText(n.materials[j][0]) : ''}</strong>${
             n.materials
               ? `<small>${resources
                   .map((k, kIndex) =>
                     n.materials[j][kIndex + 1] ? k + ' ' + fmt(n.materials[j][kIndex + 1]) : '',
                   )
                   .filter(Boolean)
                   .join(' · ')}</small>`
               : ''
           }</button>`,
       )
       .join('')}</div>`,
      );
      $('.research-sheet', modal).onclick = (e) => {
        const button = e.target.closest('[data-record]');
        if (!button) return;
        commit(i, +button.dataset.record);
        modal.close();
      };
    }
    $('.research-map').onclick = (e) => {
      const btn = e.target.closest('button');
      if (!btn) return;
      const i = +btn.closest('[data-node]').dataset.node;
      if (btn.dataset.shift) commit(i, levels[i] + Number(btn.dataset.shift));
      else showSteps(i);
    };
    for (const field of work.querySelectorAll('.node-level input')) {
      const i = +field.closest('[data-node]').dataset.node;
      field.oninput = () => {
        if (field.value !== '' && field.validity.valid) commit(i, +field.value);
      };
      field.onblur = () => (field.value = levels[i]);
    }
    if (tree.full) {
      const bag = $('#cm-bag');
      bag.oninput = () => {
        if (!bag.validity.valid) return;
        state.courage = Number(bag.value);
        changed();
        paint();
      };
      bag.onblur = () => (bag.value = state.courage || '');
    }
    $('#back-study').onclick = () => {
      library();
      $(returnSlot)?.focus({ preventScroll: true });
      window.scrollTo(0, returnScroll);
    };
    $('#reset-study').onclick = () => {
      prev = [...levels];
      for (const n of tree.nodes) levels[n.i] = 0;
      changed();
      paint();
    };
    $('#finish-study').onclick = () => {
      prev = [...levels];
      for (const n of researchBalance(tree, state).nodes) levels[n.i] = Math.max(n.level, n.goal);
      changed();
      paint();
    };
    $('#undo-study').onclick = () => {
      levels.splice(0, levels.length, ...prev);
      prev = null;
      changed();
      paint();
    };
    if (guards)
      $('.branch-controls').onclick = (e) => {
        const button = e.target.closest('[data-guardkey]');
        if (button) {
          guardTroop = button.dataset.guardkey;
          prev = null;
          detail(source);
        }
      };
    if (t9mode)
      $('.branch-controls').onclick = (e) => {
        const btn = e.target.closest('button');
        if (!btn) return;
        if (btn.dataset.troopkey) state.troop = btn.dataset.troopkey;
        else state.unlock = btn.dataset.goalkey === 'unlock';
        prev = null;
        changed();
        detail(source);
      };
    paint();
  }
  library();
}
