import test from 'node:test';
import assert from 'node:assert/strict';
import { bessel1, directivity } from '../src/physics/radiation.js';
import { DIM } from '../src/physics/trumpet.js';
import { air } from '../src/physics/air.js';

const near = (a, b, tol) => assert.ok(Math.abs(a - b) <= tol, `${a} instead of ${b}`);
const ka = (f) => (2 * Math.PI * f * DIM.rBell) / air(20).c;
const level = (f, deg) => { const d = directivity(ka(f)); return 10 * Math.log10(d((deg * Math.PI) / 180) / d(0)); };

test('Bessel functions against tables', () => {
  [[1, 0.440051, -0.781213], [3, 0.339059, 0.324674]].forEach(([x, j, y]) => { near(bessel1(x).j, j, 1e-5); near(bessel1(x).y, y, 1e-4); });
});

test('all directions together carry exactly the radiated power', () => {
  for (const k of [0.26, 1, 2, 3.65]) {
    const d = directivity(k), n = 90;
    let sum = 0;
    for (let i = 0; i < n; i++) { const t = ((i + 0.5) * Math.PI) / n; sum += (d(t) * Math.sin(t) * Math.PI) / n / 2; }
    near(sum, 1, 0.002);
  }
});

test('low partials spread evenly, high ones go forward, as measured on a trumpet', () => {
  assert.ok(level(233, 90) > -1 && level(233, 180) > -1);
  // Corcuera Marruffo et al. 2021, read from figure 2
  const measured = { 1212: [-1.6, -6.5, -8.4, -7.4, -7.0, -6.2], 3257: [-4.5, -13.1, -20.9, -25.8, -20.7, -15.2] };
  for (const [f, list] of Object.entries(measured)) list.forEach((m, i) => near(level(+f, 30 * (i + 1)), m, i ? 8 : 1.5));
});

test('the slider stays inside the range of the formula', () => assert.ok(ka(14 * 233.08) < 3.83));
