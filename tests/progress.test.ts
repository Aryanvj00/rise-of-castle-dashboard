import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  activeExp,
  expSizes,
  calculatorOrder,
  maxed,
  readiness,
  rosterOrder,
  legionOptions,
} from '../public/math.js';

const catalog = JSON.parse(readFileSync(new URL('../public/roster.json', import.meta.url), 'utf8'));
const full = { level: 50, skills: Array(8).fill(10) };
test('only owned, fully trained heroes lead each season-sorted list', () => {
  const partial = { level: 50, skills: [10, 10, 10, 10, 10, 10, 10, 9] };
  assert.ok(maxed(full));
  assert.ok(!maxed(partial));
  assert.ok(!maxed({ ...full, level: 49 }));
  assert.ok(maxed({ ...partial, count: 7 }));
  assert.ok(readiness(partial) < readiness(full));
  const entries = ['S00', 'S02', 'X12', 'S01', 'X20', 'S04'].map((season, i) => ({
    name: 'Hero ' + i,
    id: String(i),
    season,
  }));
  const stats = { 0: full, 1: partial, 3: full, 5: full };
  assert.deepEqual(
    entries.sort(rosterOrder(new Set(['0', '1', '3']), stats)).map((h) => h.id),
    ['3', '0', '4', '2', '5', '1'],
  );
});
test('personal picks respond to training, ideal picks ignore ownership and progress', () => {
  const best = ['norths-rage', 'the-boneless', 'mary-tudor'];
  const extra = 'william-wallace';
  const owned = new Set([...best, extra]);
  const pick = (pool: Set<string>, stats = {}) =>
    legionOptions(catalog, pool, 'cavalry', ['S00'], '', stats)[0];
  assert.deepEqual(pick(owned).ids, best);
  const trained = { [extra]: full };
  assert.ok(pick(owned, trained).ids.includes(extra));
  assert.deepEqual(pick(new Set(), trained).ids, best);
  owned.delete(best[1]);
  assert.deepEqual(new Set(pick(owned, trained).ids), owned);
  owned.delete(best[0]);
  assert.equal(pick(owned, trained).have, 2);
  assert.ok([...owned].every((h) => pick(owned, trained).ids.includes(h)));
});

test('a less trained reserve cannot displace a fully maxed ideal formation', () => {
  const owned = new Set<string>(catalog.heroes.map((h: { id: string }) => h.id));
  for (const troop of Object.keys(catalog.lineups)) {
    const best = legionOptions(catalog, new Set(), troop)[0].ids;
    const stats = Object.fromEntries([...owned].map((id) => [id, full]));
    const reserve = catalog.heroes.find(
      (h: { id: string; troops: string[] }) => h.troops.includes(troop) && !best.includes(h.id),
    );
    delete stats[reserve.id];
    assert.deepEqual(legionOptions(catalog, owned, troop, [], '', stats)[0].ids, best);
  }
});

test('calculator priority is independent of roster order and a maxed star always comes last', () => {
  const stats = { a: full, b: { level: 50, skills: [10, 10, 10, 10, 10, 10, 10, 9] } };
  assert.deepEqual(['a', 'b', 'c', 'd'].sort(calculatorOrder('d', stats)), ['d', 'b', 'c', 'a']);
  assert.deepEqual(['a', 'b', 'c'].sort(calculatorOrder('a', stats)), ['b', 'c', 'a']);
});
test('retired EXP sizes stay out of defaults and totals without losing existing counts', () => {
  const saved = { 100: 3, 500: 2, 1000: 1, 5000: 4, 10000: 5, 25000: 2 };
  assert.deepEqual(activeExp(saved), { 5000: 4, 25000: 2 });
  assert.equal(saved[100], 3);
  assert.deepEqual(expSizes, [5000, 20000, 50000, 100000, 500000, 1000000]);
});
