import test from 'node:test';
import assert from 'node:assert/strict';
import { instrument, sweep, peaks } from '../src/physics/acoustics.js';
import { trumpetBore } from '../src/physics/trumpet.js';
import { fitModes, modalImpedance, play, threshold, frequencyOf } from '../src/physics/lips.js';

const inst = instrument(trumpetBore(), { T: 30, tol: 0.04 });
const sw = sweep(inst, 20, 1700, 4);
const pk = peaks(sweep(inst, 60, 1600, 2));
const modes = fitModes(sw, pk.slice(0, 13));

test('the sum of modes reproduces the impedance', () => {
  sw.f.forEach((f, i) => {
    if (f > 1300) return;
    const [a, b] = modalImpedance(modes, f);
    const error = Math.hypot(a - sw.re[i], b - sw.im[i]);
    assert.ok(error < 0.01 * Math.max(...sw.z), `${f} Hz`);
  });
});

for (const n of [2, 3, 4, 5, 6, 8]) {
  test(`note ${n}: realistic threshold, plays just above resonance ${n}, lips close when loud`, () => {
    const res = pk[n - 1].f, fLip = res * (n === 8 ? 0.96 : 0.94);
    const th = threshold((f) => modalImpedance(modes, f), fLip);
    // Fletcher & Tarnopolsky 1999 measured 4-8 Pa per Hz on three players
    assert.ok(th.pm / th.f > 4 && th.pm / th.f < 8, `${th.pm / th.f} Pa/Hz`);
    const quiet = play(modes, { fLip, pm: th.pm * 0.8, seconds: 0.4 });
    const loud = play(modes, { fLip, pm: th.pm * 2.6, seconds: 0.6 });
    const swing = (x) => Math.max(...x.subarray(-4000)) - Math.min(...x.subarray(-4000));
    assert.ok(swing(quiet.p) < 20, 'silent below threshold');
    const ratio = frequencyOf(loud.p, loud.rate) / res;
    assert.ok(ratio > 1 && ratio < 1.09, `plays at ${ratio} × resonance`);
    assert.ok(Math.min(...loud.h.subarray(-4000)) <= 0, 'lips close');
    assert.ok(Math.max(...loud.h.subarray(-4000)) < 0.002, 'opening below 2 mm');
  });
}

test('between two resonances the note needs twice the blowing pressure and jumps to the next one', () => {
  const Z = (f) => modalImpedance(modes, f), f4 = pk[3].f, f5 = pk[4].f;
  const on = threshold(Z, 0.94 * f4), between = threshold(Z, 1.015 * f4);
  assert.ok(between.pm > 2 * on.pm, `${between.pm} and ${on.pm} Pa`);
  assert.ok(Math.abs(on.f / f4 - 1) < 0.06 && Math.abs(between.f / f5 - 1) < 0.06);
});
