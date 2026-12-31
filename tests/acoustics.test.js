import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { besselRatio, instrument, sweep, peaks, openEnd } from '../src/physics/acoustics.js';
import { cylinder, cone, besselHorn } from '../src/physics/bore.js';
import { trumpetBore, pipeOnly, hornFunction, bellReflection, BELLS } from '../src/physics/trumpet.js';
import { air } from '../src/physics/air.js';

const cents = (a, b) => 1200 * Math.log2(a / b);

test('Bessel ratio J1/J0 matches its power series and is continuous where the method changes', () => {
  // z = m e^{-iπ/4}, z² = -i m²; sum the defining series directly
  const m = 3;
  const sum = (nu) => {
    let re = 1, im = 0, a = 1, b = 0;
    for (let k = 1; k < 40; k++) {
      const q = (m * m) / 4 / (k * (k + nu)); // term *= -z²/4/(k(k+ν)) = i m²/4/(…)
      [a, b] = [-b * q, a * q];
      re += a; im += b;
    }
    return [re, im];
  };
  const [ar, ai] = sum(1), [br, bi] = sum(0), d = br * br + bi * bi;
  const zr = (m * Math.SQRT1_2) / 2, zi = -zr;
  const qr = (ar * br + ai * bi) / d, qi = (ai * br - ar * bi) / d;
  const [re, im] = besselRatio(m);
  assert.ok(Math.hypot(re - (qr * zr - qi * zi), im - (qr * zi + qi * zr)) < 1e-9);
  const a = besselRatio(13.99999), b = besselRatio(14.00001);
  assert.ok(Math.hypot(a[0] - b[0], a[1] - b[1]) < 1e-5);
});

test('a closed-open cylinder resonates at odd multiples of c / 4(L + end correction)', () => {
  const L = 1.39, r = 0.00583;
  const inst = instrument(pipeOnly(), { losses: false });
  const f0 = inst.air.c / (4 * (L + 0.6133 * r));
  for (const n of [1, 3, 5, 7, 9]) { // lossless peaks are extremely sharp, so look closely
    const [p] = peaks(sweep(inst, n * f0 - 1, n * f0 + 1, 0.005));
    assert.ok(Math.abs(cents(p.f, n * f0)) < 1, `mode ${n}`);
  }
});

test('without wall losses all energy leaves through the bell', () => {
  const inst = instrument(trumpetBore(), { losses: false });
  for (const f of [100, 229, 700, 1500]) assert.ok(Math.abs(inst.energy(f).radiatedFraction - 1) < 1e-6);
});

test('the result does not depend on how finely the bore is sliced', () => {
  const a = peaks(sweep(instrument(trumpetBore(), { tol: 0.04 }), 60, 1300, 2));
  const b = peaks(sweep(instrument(trumpetBore(), { tol: 0.01, }), 60, 1300, 2));
  a.forEach((p, i) => assert.ok(Math.abs(cents(p.f, b[i].f)) < 1, `peak ${i + 1}`));
});

test('impedance agrees with OpenWind, an independent finite-element code', () => {
  const ref = JSON.parse(readFileSync(new URL('./fixtures/openwind.json', import.meta.url)));
  const bore = [cone(0, 0.2823, 0.001825, 0.00582), cylinder(0.2823, 0.7823, 0.00582),
    besselHorn(0.7823, 1.4010041, 0.00582, 0.061, 0.67)];
  for (const wavefronts of ['plane', 'curved']) {
    const pk = peaks(sweep(instrument(bore, { T: 25, wavefronts }), 20, 1700, 1));
    ref[wavefronts].forEach(([f, z], i) => {
      assert.ok(Math.abs(cents(pk[i].f, f)) < (f < 900 ? 1 : 6), `${wavefronts} ${f} Hz`);
      assert.ok(Math.abs(20 * Math.log10(pk[i].z / 1e6 / z)) < 0.4, `${wavefronts} height at ${f} Hz`);
    });
  }
});

test('open-end correction tends to 0.61 radii and full reflection for long waves', () => {
  const { mag, delta } = openEnd(1e-4);
  assert.ok(Math.abs(mag - 1) < 1e-3 && Math.abs(delta - 0.6133) < 1e-3);
});

test('the model trumpet matches a measured one (Chen, Smith & Wolfe 2012, Fig. 4)', () => {
  // read off the published figure, about ±5 Hz and ±1 dB
  const f = [81, 227, 340, 459, 569, 683, 789, 896, 1006];
  const z = [69, 57, 66, 103, 123, 143, 119, 90, 48];
  const pk = peaks(sweep(instrument(trumpetBore(), { T: 25 }), 60, 1100, 2));
  f.forEach((m, i) => {
    assert.ok(Math.abs(pk[i].f / m - 1) < 0.015, `resonance ${i + 1}: ${pk[i].f} vs ${m}`);
    assert.ok(Math.abs(20 * Math.log10(pk[i].z / 1e6 / z[i])) < 3.5, `height ${i + 1}`);
  });
  const tallest = pk.reduce((a, b) => (b.z > a.z ? b : a));
  assert.equal(pk.indexOf(tallest), 5, 'the sixth peak is the tallest');
});

test('the bell stops reflecting at about 1500 Hz (Benade 1973)', () => {
  const bore = trumpetBore();
  let top = 0;
  for (let d = 0; d < 0.3; d += 0.001) top = Math.max(top, hornFunction(bore, 1.39 - d));
  const fc = (346 * Math.sqrt(top)) / (2 * Math.PI);
  assert.ok(fc > 1300 && fc < 1700, `${fc}`);
});

test('only the trumpet bell brings resonances 2 to 6 close to whole numbers', () => {
  const second = {}, worst = {}, top = {};
  for (const id of Object.keys(BELLS)) {
    const bore = trumpetBore(0, BELLS[id]);
    const f = peaks(sweep(instrument(bore, { T: 30, tol: 0.04 }), 160, 760, 2)).map((q) => q.f).slice(0, 5);
    const off = f.map((v, i) => 1200 * Math.log2((4 * v) / f[2] / (i + 2)));
    second[id] = off[0]; worst[id] = Math.max(...off.map(Math.abs));
    top[id] = Math.max(...Array.from({ length: 400 }, (_, i) => (air(30).c * Math.sqrt(hornFunction(bore, 1.39 - i * 0.001))) / (2 * Math.PI)));
  }
  assert.ok(worst.trumpet < 25 && worst.late > 50 && worst.early > 70);
  assert.ok(Math.abs(second.early - 85) < 5 && Math.abs(second.late + 60) < 5);
  assert.ok(top.late > 2200 && top.late < 2300 && Math.abs(top.early / top.trumpet - 0.5) < 0.02);
});

test('for an early-opening bell the mouthpiece corrects the high resonances and the leadpipe the low ones', () => {
  const off = (changes) => {
    const f = peaks(sweep(instrument(trumpetBore(0, { flare: 1, ...changes }), { T: 30, tol: 0.06 }), 150, 1050, 3)).map((q) => q.f).slice(0, 7);
    const d = f.map((v, i) => cents(4 * v, f[2] * (i + 2)));
    return { low: Math.abs(d[0]), high: Math.abs(d[6]), mean: Math.sqrt(d.reduce((sum, v) => sum + v * v, 0) / 7) };
  };
  const mouthpiece = { cupDepth: 0.006, rThroat: 0.0026 }, leadpipe = { rLeadIn: 0.0056, xLeadEnd: 0.4725 };
  const none = off({}), m = off(mouthpiece), l = off(leadpipe), both = off({ ...mouthpiece, ...leadpipe });
  assert.ok(m.high < none.high / 2 && m.low > 0.8 * none.low, 'the mouthpiece acts on the high ones');
  assert.ok(l.low < none.low / 4 && l.high >= none.high, 'the leadpipe acts on the low ones');
  assert.ok(both.mean < 18 && m.mean > 28 && l.mean > 38, 'neither is enough on its own');
});

test('in a tube that widens early the first resonance moves up to the pedal note', () => {
  const gap = (changes) => {
    const f = peaks(sweep(instrument(trumpetBore(0, changes), { T: 30, tol: 0.05 }), 40, 700, 2)).map((q) => q.f);
    return cents(f[0], f[3] / 4) / 100; // semitones between resonance 1 and the pedal note
  };
  assert.ok(Math.abs(gap({}) + 6) < 0.5);
  assert.ok(Math.abs(gap({ flare: 1, xLeadEnd: 0.3, xBell: 0.4, rBell: 0.076 })) < 1);
});
