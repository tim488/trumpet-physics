import test from 'node:test';
import assert from 'node:assert/strict';
import { air } from '../src/physics/air.js';
import { steepen, shockDistance, maxSlope, harmonics } from '../src/physics/steepening.js';

const a = air(30), N = 1024, period = 1 / 233, P = 5000;
const sine = Float64Array.from({ length: N }, (_, i) => P * Math.sin((2 * Math.PI * i) / N));
const shock = shockDistance(maxSlope(sine, period), a);
const J = (n, x) => { // Bessel function by its integral
  let s = 0;
  for (let i = 0; i < 2000; i++) { const t = (Math.PI * (i + 0.5)) / 2000; s += Math.cos(n * t - x * Math.sin(t)); }
  return s / 2000;
};

test('speed of sound: 343 m/s at 20 °C', () => assert.ok(Math.abs(air(20).c - 343.4) < 0.3));

test('before the shock a sine follows the exact Fubini solution', () => {
  for (const s of [0.3, 0.6, 0.9]) {
    const c = harmonics(steepen(sine, period, s * shock, a), 5);
    for (let n = 1; n <= 5; n++) {
      assert.ok(Math.abs(Math.hypot(...c[n]) / P - (2 / (n * s)) * J(n, n * s)) < 0.004, `σ=${s}, n=${n}`);
    }
  }
});

test('far beyond the shock it becomes a sawtooth with amplitudes 2/(n(1+σ))', () => {
  const s = 5, c = harmonics(steepen(sine, period, s * shock, a), 5);
  for (let n = 1; n <= 5; n++) assert.ok(Math.abs((Math.hypot(...c[n]) / P) * n * (1 + s) - 2) < 0.05, `n=${n}`);
});

test('the crest runs ahead: the rising flank gets steeper, the falling one flatter', () => {
  const p = steepen(sine, period, 0.8 * shock, a);
  assert.ok(maxSlope(p, period) > 3 * maxSlope(sine, period));
  assert.ok(maxSlope(p.map((v) => -v), period) < maxSlope(sine, period));
});
