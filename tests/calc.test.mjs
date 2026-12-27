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

test('the 3D room: finite geometry inside the walls for every room and size', async () => {
  const { Mesh, STRIDE } = await import('../web/static/mesh.js'), { buildRoom, camera } = await import('../web/static/room3d.js');
  const m = new Mesh();
  for (const room of Object.keys(ROOMS)) for (const area of [10, 15, 30, 80, 200, 400]) for (const h of [2.4, 3, 6]) {
    const g = buildRoom(m, room, area, h, calculate(room, area, h)), at = `${room} ${area} ${h}`;
    assert.ok(m.k > 3000 && m.n < 420000 && g.split < m.k, `${at}: ${m.n} points`);
    let hi = [0, 0, 0], lo = [0, 0, 0]; for (let i = 0; i < m.n; i += 1) { const p = m.v.subarray(i * STRIDE, i * STRIDE + STRIDE); for (const v of p) assert.ok(Number.isFinite(v), at); for (const k of [0, 1, 2]) { hi[k] = Math.max(hi[k], p[k]); lo[k] = Math.min(lo[k], p[k]); } }
    for (let i = 0; i < m.k; i += 1) if (m.i[i] >= m.n) assert.fail(`${at}: index`);
    assert.ok(hi[0] < g.a + 0.45 && hi[2] < g.b + 0.45 && lo[0] > -0.4 && lo[2] > -0.4 && hi[1] < h + 0.3, `${at}: ${hi} ${lo} of ${g.a} × ${g.b}`);
    for (const turn of [-0.6, 0, 0.6]) assert.ok(camera(g, turn, 1.36).M.every(Number.isFinite), at);
  }
});
