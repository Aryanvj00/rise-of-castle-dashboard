import test from 'node:test';
import assert from 'node:assert/strict';
import { buildings, buildingPlan, buildingResources, upgradeBudget, stockAmount } from '../public/math.js';

function route(active: string, from: number, to: number) {
  return buildingPlan({ active, ranges: { [active]: { from, to } } });
}

test('every building covers each upgrade once and every selectable interval sums exactly', () => {
  assert.equal(Object.keys(buildings).length, 9);
  for (const [id, b] of Object.entries(buildings)) {
    assert.equal(b.steps.length, b.max - b.min);
    b.steps.forEach(({ level, cost }, i) => {
      assert.equal(level, b.min + i + 1);
      assert.ok(Object.keys(cost).length > 0);
      for (const [key, n] of Object.entries(cost)) {
        assert.ok(buildingResources.includes(key));
        assert.ok(Number.isSafeInteger(n) && n > 0);
      }
    });
    for (let from = b.min; from <= b.max; from++) {
      const totals = {};
      for (let to = from + 1; to <= b.max; to++) {
        const { materials, rows } = upgradeBudget(route(id, from, to));
        const step = b.steps[to - b.min - 1];
        for (const [k, v] of Object.entries(step.cost)) totals[k] = (totals[k] || 0) + v;
        assert.deepEqual(Object.fromEntries(materials.map((m) => [m.key, m.required])), totals);
        assert.equal(rows.filter((r) => r.selected).length, to - from);
      }
    }
    assert.deepEqual(upgradeBudget(route(id, b.max, b.max)).materials, []);
  }
});
test('Castle estimates include both resource transitions, exclude prerequisite buildings and respect stock', () => {
  const p = route('castle', 25, 35);
  const { materials } = upgradeBudget(p);
  assert.equal(materials.find((m) => m.key === 'Orichalcum').required, 22790);
  assert.equal(materials.find((m) => m.key === 'Dragonbone steel').required, 105090);
  Object.assign(p.stock, buildings.castle.steps.find((r) => r.level === 26).cost);
  const next = upgradeBudget(p);
  assert.equal(next.reachable, 26);
  assert.equal(next.materials.find((m) => m.key === 'Orichalcum').missing, 21840);
  for (const m of materials) p.stock[m.key] = m.required + 1;
  assert.equal(upgradeBudget(p).reachable, 35);
  assert.ok(upgradeBudget(p).materials.every((m) => !m.missing));
  assert.deepEqual(upgradeBudget(route('castle', 1, 2)).rows[0].cost, { Gold: 210, Food: 50, Marble: 190 });
});
test('Food Storage I starts unbuilt and has ten levels of capacity and power', () => {
  const { materials, rows } = upgradeBudget(route('food', 0, 10));
  assert.deepEqual(
    materials.map((m) => m.required),
    [286000, 223100, 275000],
  );
  assert.equal(rows.at(-1).capacity, 1000000);
  assert.equal(rows.at(-1).power, 336);
});
test('Eden excludes summary rows and applies each discount to eligible upgrades only', () => {
  const p = route('camp1', 1, 20);
  assert.equal(upgradeBudget(p).materials[0].required, 7383200);
  p.campDiscount = true;
  p.reduction = 56;
  const { rows } = upgradeBudget(p);
  assert.equal(rows[13].cost['Military supplies'], 562800);
  assert.equal(rows[14].cost['Military supplies'], 405240);
  assert.equal(rows[18].cost['Military supplies'], 840600);
  const f = route('guardian', 1, 20);
  assert.equal(upgradeBudget(f).materials[0].required, 68505576);
  f.reduction = 9;
  assert.equal(upgradeBudget(f).rows[0].cost['Construction materials'], 6239);
});
test('saved levels and stock stay in their profile and invalid or legacy values are safe', () => {
  const p = route('food', 3, 7);
  p.stock.Gold = 9000;
  assert.deepEqual(buildingPlan(JSON.parse(JSON.stringify(p))), p);
  const fresh = buildingPlan();
  assert.equal(fresh.stock.Gold, 0);
  assert.deepEqual(
    buildingPlan({ active: '__proto__', stock: { Gold: -1 }, ranges: { castle: { from: 99, to: 0 } } }),
    fresh,
  );
  assert.equal(route('castle', 29, 29).ranges.castle.to, 30);
});

test('resource shortcuts support fractional millions and billions but never fractional units', () => {
  for (const [s, n] of [
    ['2.5M', 2500000],
    ['2,500,000', 2500000],
    ['0.000000001B', 1],
    ['12k', 12000],
    ['', 0],
    ['1.001 k', 1001],
    ['1.22b', 1220000000],
  ])
    assert.equal(stockAmount(s), n);
  for (const s of ['-5', '1.5', '1,,2', '2.5t', '1e9', '1,00', '1.0001K', '1000B'])
    assert.equal(stockAmount(s), null);
});

import {
  atlas,
  levelRows,
  restoreAtlas,
  dependencies,
  journey,
  journeySummary,
  startLevel,
} from '../public/atlas.js';
test('the level guide covers each documented range with factual milestones and positive reported costs', () => {
  assert.equal(Object.keys(atlas).length, 20);
  let count = 0;
  for (const [id, entry] of Object.entries(atlas)) {
    const end = id === 'castle' ? 35 : entry.group === 'Storage' ? 10 : entry.group === 'Eden' ? 20 : 25;
    const rows = levelRows(id, buildingPlan());
    assert.equal(rows.length, end);
    rows.forEach((row, index) => {
      count++;
      assert.equal(row.level, index + 1);
      assert.ok(row.start || row.power || Object.keys(row.cost).length);
      if (entry.group === 'Storage') assert.ok(row.capacity > 0 && row.power > 0);
      if (entry.group === 'Military') assert.ok(row.power > 0);
      for (const [key, n] of Object.entries(row.cost)) {
        assert.ok(buildingResources.includes(key));
        assert.ok(Number.isSafeInteger(n) && n > 0);
      }
    });
  }
  assert.equal(count, 355);
  assert.equal(atlas.stable.rows[24].unlock, 'Paladin');
  assert.deepEqual(atlas.barracks.rows[9].cost, {});
  assert.equal(atlas.barracks.rows[5].cost.Food, 41000);
  assert.equal(atlas.institute.rows[20].speed, '+100%');
  assert.equal(atlas.iron3.rows[9].capacity, 130000000);
  assert.equal(dependencies[35].length, 13);
  assert.equal(restoreAtlas({ id: 'constructor', levels: { archery: 99 } }).id, 'castle');
  assert.equal(restoreAtlas({ id: 'archery', levels: { archery: 23 } }).levels.archery, 23);
  assert.equal(restoreAtlas(null, { active: 'food', ranges: { food: { to: 9 } } }).levels.food, 9);
});

test('building journeys hide previous levels and end at the target or guide limit', () => {
  for (const [id, b] of Object.entries(atlas)) {
    const cap = b.rows.length;
    for (let i = startLevel(b); i <= cap; i++) {
      const levels = { [id]: i };
      const state = restoreAtlas({ id, levels });
      const steps = (a: typeof state) => journey(a, buildingPlan()).map((r) => r.level);
      assert.deepEqual(
        steps(state),
        Array.from({ length: cap - i }, (_, j) => i + j + 1),
      );
      const target = Math.min(cap, i + 4);
      const saved = restoreAtlas({ id, levels, targets: { [id]: target } });
      assert.deepEqual(
        steps(saved),
        Array.from({ length: target - i }, (_, j) => i + j + 1),
      );
      assert.equal(restoreAtlas({ id, levels, targets: { [id]: i } }).targets[id], undefined);
      assert.equal(restoreAtlas({ id, levels, targets: { [id]: cap + 1 } }).targets[id], undefined);
    }
  }
  const both = restoreAtlas({
    id: 'castle',
    levels: { castle: 24, food: 0 },
    targets: { castle: 30, food: 3 },
  });
  assert.deepEqual(both.targets, { castle: 30, food: 3 });
  assert.equal(both.levels.food, 0);
});

test('target summaries sum only remaining direct costs and report gaps and partial times', () => {
  const state = restoreAtlas({ id: 'castle', levels: { castle: 23 }, targets: { castle: 26 } });
  const summary = journeySummary(journey(state, buildingPlan()));
  assert.equal(summary.timed, 2);
  assert.equal(summary.seconds, (32 * 24 + 13 + 7) * 3600 + 30 * 60);
  assert.equal(summary.cost.Gold, atlas.castle.rows[23].cost.Gold + 34000000 + 40000000);
  assert.deepEqual(summary.incomplete, []);
  const incomplete = journeySummary([atlas.barracks.rows[9], atlas.archery.rows[0], atlas.stable.rows[16]]);
  assert.ok(incomplete.incomplete.includes(10));
  assert.equal(incomplete.seconds, 20 + 86400 + 15 * 3600 + 44 * 60 + 4);
  const camp = restoreAtlas({ id: 'camp1', levels: { camp1: 15 }, targets: { camp1: 17 } });
  const normal = journeySummary(journey(camp, buildingPlan()));
  const discounted = journeySummary(journey(camp, { ...buildingPlan(), campDiscount: true }));
  for (const key of Object.keys(normal.cost))
    assert.equal(discounted.cost[key], Math.round(normal.cost[key] * 0.6));
});
