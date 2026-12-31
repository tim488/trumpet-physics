import test from 'node:test';
import assert from 'node:assert/strict';
import { FAMILY, slideOut, coneMode, lowered } from '../src/physics/family.js';
import { instrument, sweep, peaks } from '../src/physics/acoustics.js';
import { cone } from '../src/physics/bore.js';
import { air } from '../src/physics/air.js';

test('cone formula agrees with the full solver', () => {
  const L = 2, R = 0.01, c = air(30).c;
  for (const ratio of [0.6, 0.3, 0.1]) {
    const pk = peaks(sweep(instrument([cone(0, L, R * ratio, R)], { T: 30, tol: 0.04, losses: false }), 20, 450, 0.25)).slice(0, 4);
    pk.forEach((p, i) => assert.ok(Math.abs((p.f * 2 * (L + 0.6133 * R)) / c - coneMode(i + 1, ratio)) < 0.004, `${ratio} ${i + 1}`));
  }
});

test('cylinder gives odd multiples, a complete cone gives all', () => {
  for (let n = 1; n <= 6; n++) {
    assert.equal(coneMode(n, 1), n - 0.5);
    assert.ok(Math.abs(coneMode(n, 1e-4) - n) < 0.001);
  }
});

test('slide steps grow, and seventh position is within reach of a real slide', () => {
  const step = [0, 1, 2, 3, 4, 5].map((q) => slideOut(q + 1) - slideOut(q));
  step.reduce((a, b) => { assert.ok(b > a); return b; });
  assert.ok(step[0] > 0.08 && step[0] < 0.09 && step[5] > 0.11 && step[5] < 0.12);
  assert.ok(Math.abs(slideOut(6) - 0.6) < 0.03);
});

test('tube length and fundamental belong together', () => {
  for (const { id, length, f } of FAMILY) { // effective length c/2f is a little longer than the tube
    const q = 346 / (2 * f) / length;
    assert.ok(q > 1.02 && q < 1.12, `${id} ${q}`);
  }
});

test('a fourth valve covers most of the low octave but not all of it', () => {
  assert.ok(Math.abs(lowered([5]) - 5) < 1e-9);
  assert.ok(Math.abs(lowered([2, 1, 3]) - 5.46) < 0.01);
  assert.ok(Math.abs(lowered([1, 3, 5]) - 8) < 0.05); // piccolo: sounding D4
  assert.ok(lowered([2, 1, 3, 5]) > 9.2 && lowered([2, 1, 3, 5]) < 9.3);
  const quarter = (343.4 / (2 * 116.54)) * (2 ** (0.5 / 12) - 1); // m of tube on a B-flat trumpet
  assert.ok(quarter > 0.04 && quarter < 0.045);
});
