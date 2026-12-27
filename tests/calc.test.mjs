import test from 'node:test';
import assert from 'node:assert/strict';
import { calculate, draw, DUCTS, ROOMS } from '../web/static/calc.js';

test('air = area × height × rate; the duct keeps air at or below 5 m/s', () => {
  const r = calculate('cafe', 80, 3);
  assert.deepEqual([r.air, r.duct, r.systems, r.cold], [1920, 400, 1, 12]);
});

test('every slider position gives a standard duct that really carries the air', () => {
  for (const room of Object.keys(ROOMS)) for (let area = 10; area <= 400; area += 5) for (const h of [2.4, 3, 6]) {
    const r = calculate(room, area, h), speed = r.air / r.systems / 3600 / (Math.PI * (r.duct / 2000) ** 2);
    assert.ok(DUCTS.includes(r.duct) && speed <= 5.0001, `${room} ${area} ${h}: ${speed}`);
    assert.ok(!/NaN|Infinity|undefined/.test(draw(room, area, h, r)), `${room} ${area} ${h}`);
  }
});
