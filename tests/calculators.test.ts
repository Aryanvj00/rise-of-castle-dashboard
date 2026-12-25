import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  XP,
  xpCost,
  xpChart,
  reach,
  skillBudget,
  skillCost,
  tally,
  duration,
  formations,
} from '../public/math.js';
const catalog = JSON.parse(readFileSync(new URL('../public/roster.json', import.meta.url), 'utf8'));
test('the level chart and reachable level use the same EXP thresholds', () => {
  assert.equal(XP.length, 51);
  assert.equal(xpCost(1, 50), 94172800);
  assert.equal(xpCost(35, 50), 78350000);
  assert.equal(xpCost(45, 50), 39050000);
  assert.equal(xpCost(50, 50), 0);
  assert.equal(xpCost(49, 50, 100000), 9260000);
  for (let level = 1; level <= 50; level++)
    for (let target = level; target <= 50; target++) {
      const progress = level === 50 ? 0 : Math.floor(XP[level + 1] / 2);
      const cost = xpCost(level, target, progress);
      assert.equal(reach(level, progress, cost).level, target);
      assert.equal(xpChart([{ level, target, progress }]).at(-1)?.cumulative ?? 0, cost);
    }
  const mix = xpChart([
    { level: 45, target: 47, progress: 5000 },
    { level: 46, target: 50, progress: 1000 },
  ]);
  assert.equal(mix.at(-1).cumulative, xpCost(45, 47) + xpCost(46, 50) - 6000);
  assert.equal(mix[1].count, 2);
  assert.equal(mix[2].count, 1);
  assert.equal(duration(tally({ 60: 6, 5: 3 })), '6h 15m');
  assert.equal(duration(1501), '1d 1h 1m');
  assert.equal(tally({ 1000000: 40, 5000: 20 }), 40100000);
});
test('total and partial skill costs for each ruleset', () => {
  const start = [1, 0, 0, 0, 0, 0, 0, 0];
  const normal = { wisdom: 10110, duplicate: 1, orange: 6, purple: 10, blue: 25 };
  assert.deepEqual(skillBudget('gold', start).totals, normal);
  assert.deepEqual(skillBudget('four', start).totals, { ...normal, duplicate: 3, orange: 4 });
  const modern = skillBudget('season', start);
  assert.deepEqual(modern.totals, { wisdom: 11335, duplicate: 33, orange: 9, purple: 45, blue: 54 });
  assert.deepEqual(
    modern.rows.slice(4).map((x: any) => [x.wisdom, x.duplicate]),
    [
      [1420, 9],
      [1470, 2],
      [1545, 4],
      [1620, 18],
    ],
  );
  assert.equal(skillCost('season', 8, 9).duplicate, 8);
  assert.equal(skillCost('season', 8, 10).duplicate, 0);
  assert.equal(skillCost('season', 8, 9).wisdom, 270);
  assert.equal(skillBudget('season', [10, 10, 10, 10, 10, 10, 10, 8]).totals.wisdom, 670);
  assert.equal(skillBudget('season', [1, 1, 0, 0, 0, 0, 0, 0], { wisdom: 50, blue: 3 }).totals.wisdom, 11285);
  for (const mode of ['season', 'four', 'gold'])
    assert.deepEqual(Object.values(skillBudget(mode, Array(8).fill(10)).totals), [0, 0, 0, 0, 0]);
});
test('roster and all published squads are internally consistent', () => {
  const heroes = new Map(catalog.heroes.map((h: any) => [h.id, h]));
  assert.ok(heroes.size >= 134);
  assert.equal(heroes.size, catalog.heroes.length);
  for (const troop of ['cavalry', 'archer', 'footmen']) {
    for (const team of catalog.lineups[troop].flat()) {
      assert.equal(new Set(team).size, 3);
      for (const id of team) assert.ok((heroes.get(id) as any)?.troops.includes(troop));
    }
    const top = catalog.lineups[troop][0][0];
    assert.deepEqual(formations(catalog, new Set(top), troop)[0].ids, top);
    const pool = new Set(
      catalog.heroes
        .filter((h: any) => h.troops.includes(troop))
        .slice(-3)
        .map((h: any) => h.id),
    );
    for (const result of formations(catalog, pool, troop)) assert.deepEqual(new Set(result.ids), pool);
  }
});
