import test from 'node:test';
import assert from 'node:assert/strict';
import {
  academyRows,
  trees,
  researchView,
  restoreResearch,
  researchBalance,
  clockText,
} from '../public/research.js';
import { heroRequirements, xpCost } from '../public/math.js';

test('all research trees track each step exactly once', () => {
  const state = restoreResearch();
  assert.equal(trees.length, 34);
  assert.equal(trees.filter((t) => t.levelOnly).length, 17);
  assert.equal(trees.filter((t) => t.timed).length, 9);
  for (const t of trees) {
    const start = researchBalance(t, state);
    assert.equal(start.done, 0);
    assert.equal(start.medals, t.full);
    const levels = state.progress[t.id === 't9' ? 't9-cavalry' : t.id];
    for (const n of t.nodes) {
      assert.ok(n.max > 0);
      assert.ok(n.medals.every((x) => Number.isInteger(x) && x >= 0));
      if (t.timed) {
        assert.equal(n.materials.length, n.max);
        assert.ok(
          n.materials.every(
            (r) => r.length === 6 && r[0] > 0 && r.every((x) => Number.isSafeInteger(x) && x >= 0),
          ),
        );
      }
      levels[n.i] = n.max;
    }
    const end = researchBalance(t, state);
    assert.equal(end.done, start.goal);
    assert.equal(end.medals, 0);
    assert.equal(end.seconds, t.timed ? 0 : null);
    assert.deepEqual(end.cost, t.timed ? {} : null);
  }
});
test('provided CM totals, thresholds and branch-specific optional levels', () => {
  const [comm, conflict, t9] = trees;
  assert.deepEqual([comm.full, conflict.full, t9.full], [104910, 105010, 140090]);
  const state = restoreResearch({
    unlock: true,
    courage: 2500,
    progress: { commemoration: [1, 2], conflict: [99] },
  });
  assert.equal(researchBalance(comm, state).missing, 104910 - 70 - 140 - 2500);
  assert.equal(researchBalance(conflict, state).medals, 105010);
  assert.equal(researchBalance(t9, state).medals, 131380);
  assert.deepEqual(
    researchBalance(t9, state).nodes.map((n) => n.goal),
    [14, 14, 9, 1, 20, 20, 1, 5, 5, 10, 15, 15, 10, 15, 15, 1],
  );
  state.progress['t9-cavalry'][0] = 15;
  assert.equal(researchBalance(t9, state).medals, 131380 - 6700);
  state.unlock = false;
  assert.equal(researchBalance(t9, state).medals, 140090 - 8760);
  state.troop = 'archer';
  assert.equal(researchBalance(t9, state).medals, 140090);
  state.troop = 'footmen';
  assert.equal(researchBalance(t9, state).done, 0);
  assert.deepEqual(restoreResearch(JSON.parse(JSON.stringify(state))), state);
});
test('community resource and timer estimates exclude completed levels', () => {
  const tree = trees.find((t) => t.id === 'rapid')!;
  const state = restoreResearch();
  const start = researchBalance(tree, state);
  assert.deepEqual(start.cost, { Gold: 562400, Food: 382600, Lumber: 640400, Marble: 340100, Iron: 257200 });
  assert.equal(clockText(start.seconds!), '1d 7h 2m 59s');
  state.progress.rapid[0] = 1;
  const next = researchBalance(tree, state);
  assert.equal(next.cost!.Gold, 561400);
  assert.equal(next.seconds, 111689);
  assert.deepEqual(
    trees.slice(-5).map((t) => t.full),
    [913130, 506390, 54120, 808860, 270310],
  );
});
test('team totals deduct one shared inventory and keep matching copies separate', () => {
  const entry = (id: string, season: string, level: number, target: number, kind = '') => ({
    hero: { id, season, kind },
    profile: { level, target, skills: [1, 0, 0, 0, 0, 0, 0, 0], early: {}, system: 'auto', progress: 1 },
  });
  const a = entry('a', 'S00', 1, 12),
    b = entry('b', 'S02', 25, 50),
    other = entry('c', 'S00', 12, 14, 'Development');
  const team = heroRequirements([a, b, other], { wisdom: 5000, blue: 1000 }, { a: 99, b: 3 }, 300);
  assert.equal(team.unsupported, 1);
  assert.equal(team.totals.exp.missing, xpCost(1, 12, 1) + xpCost(25, 50, 1) + xpCost(12, 14, 1) - 300);
  assert.equal(team.totals.wisdom.cost, 10110 + 11335);
  assert.equal(team.totals.wisdom.missing, team.totals.wisdom.cost - 5000);
  assert.equal(team.totals.blue.missing, 0);
  assert.deepEqual(
    team.rows.map((r) => r.missing),
    [0, 30, undefined],
  );
  const maxed = entry('d', 'S01', 50, 50);
  maxed.profile.skills.fill(10);
  assert.equal(heroRequirements([maxed]).totals.wisdom.cost, 0);
});

test('research rows preserve the original profile slots and game order', () => {
  const state = restoreResearch({
    progress: { combat: { 14: 4 }, legion1: { 10: 1 }, 't9-cavalry': [2, 3, 4, 1, 5, 6, 0] },
  });
  for (const tree of trees) {
    assert.deepEqual(
      tree.stages
        .flat()
        .map((n) => n.i)
        .sort((a, b) => a - b),
      tree.nodes.map((n) => n.i),
    );
    assert.ok(tree.stages.every((row) => row.length >= 1 && row.length <= 3));
  }
  const rows = (id: string) => trees.find((t) => t.id === id)!.stages.map((row) => row.map((n) => n.title));
  assert.deepEqual(rows('combat').slice(-4), [
    ['Hero Training'],
    ['Intermediate Rebel Slayer', 'Intermediate Empire Defender'],
    ['Battlefield First Aid'],
    ['Advance Rebel Slayer', 'Advance Empire Defender'],
  ]);
  assert.deepEqual(rows('legion1').slice(-3), [
    ['Alloy Horseshoe', 'Supply Unit'],
    ['Footmen Assault', 'Archer Assault', 'Cavalry Assault'],
    ['Hero Command'],
  ]);
  assert.deepEqual(rows('commemoration').slice(-4), [
    ['Incentive - Technological Research', 'Inspire: Growth'],
    ['Incentive - Killing Enemies', 'Inspire: Recruitment'],
    ['Arms Expert'],
    ['One More Reward!'],
  ]);
  assert.equal(state.progress.combat[trees.find((t) => t.id === 'combat')!.stages[5][0].i], 4);
  assert.equal(state.progress.legion1[trees.find((t) => t.id === 'legion1')!.stages[8][0].i], 1);
  const tree = researchView(trees[2], 'cavalry');
  assert.equal(tree.stages[9][1].title, 'Ebony Barding');
  assert.equal(state.progress['t9-cavalry'][tree.stages[9][1].i], 6);
  assert.equal(researchBalance(tree, state).goal, 173);
  assert.equal(researchBalance(tree, { ...state, unlock: true }).goal, 170);
});
test('troop trees and Imperial Guards show each skill in one branch only', () => {
  const guard = trees.find((t) => t.id === 'guards')!;
  const troops = ['cavalry', 'archer', 'footmen'];
  const ids = troops.flatMap((troop) => {
    const view = researchView(guard, troop);
    assert.equal(view.nodes.length, 20);
    assert.equal(view.stages.length, 14);
    const t9 = researchView(trees[2], troop);
    assert.deepEqual(
      t9.stages.map((row) => row.length),
      [2, 1, 2, 1, 2, 1, 2, 1, 1, 2, 1],
    );
    assert.equal(t9.nodes[3].title.toLowerCase(), troop + ' promotion iii');
    return view.nodes.map((n) => n.i);
  });
  assert.equal(new Set(ids).size, 60);
  const state = restoreResearch();
  const cav = researchView(guard, 'cavalry');
  for (const n of cav.nodes) state.progress.guards[n.i] = n.max;
  assert.equal(researchBalance(cav, state).medals, 0);
  assert.equal(researchBalance(researchView(guard, 'footmen'), state).done, 0);
  assert.equal(
    researchBalance(guard, state).medals,
    troops.slice(1).reduce((sum, k) => sum + researchBalance(researchView(guard, k), state).medals, 0),
  );
});

test('Academy uses fixed game rows with separate T9 troop slots', () => {
  assert.deepEqual(
    academyRows.map((row) => row.map((t) => t.name).join('|')),
    [
      'Rapid Production|Town Development|Basic Combat',
      'Research Legion I|Class Legion Research|Improved Medical Facilities|Basic Military',
      'Research Legion II|Research Legion III|Zone Commemoration|Zone Conflict',
      'Footmen Training|Archer Training|Cavalry Training|Accessory Production',
      'Master Warfare|Master City Defense|Defense Legion Research|Advanced Soldier Training',
      'Imperial Guards|Guard Rally|Art of War - Raid|Art of War - Defense',
      'Lofty Warrior|Raider Legion|Art of War Command|Solid Tactics',
      'Dragon Blood Blessing|Lofty Legion|Melee Legion - Defense|Melee Legion - Charge',
      'Lofty Realm|Faithful Guard|Lofty Realm II|Lofty Command',
      'Elite Troop',
    ],
  );
  assert.deepEqual(new Set(academyRows.flat().map((t) => t.id)), new Set(trees.map((t) => t.id)));
  const state = restoreResearch({ progress: { rapid: [1], 't9-archer': [7] } });
  assert.equal(state.progress.accessory.length, 28);
  assert.equal(state.progress['t9-archer'][0], 7);
  assert.equal(state.progress.rapid[0], 1);
  state.progress.accessory[0] = 1;
  const restored = restoreResearch(JSON.parse(JSON.stringify(state)));
  assert.equal(researchBalance(academyRows[3][3], restored).done, 1);
  assert.equal(researchBalance(academyRows[3][3], restored).goal, 389);
});
