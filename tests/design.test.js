// Numbers used in the text about temperature, mouthpiece shapes, valve positions and bends.
import test from 'node:test';
import assert from 'node:assert/strict';
import { instrument, sweep, peaks } from '../src/physics/acoustics.js';
import { trumpetBore, mouthpieceOnly, volume, pressureShare, VALVES_AT } from '../src/physics/trumpet.js';
import { bendCents } from '../src/physics/bore.js';
import { air } from '../src/physics/air.js';
import { deviations, pullFor, slideFor, COMBOS, valveLength, peakNear, PULL_START } from '../src/physics/valves.js';

const O = { T: 30, tol: 0.04 };
const run = (d, extra = 0) => peaks(sweep(instrument(trumpetBore(extra, d), O), 40, 1300, 2));
const cup = run({}), cents = (a, b) => 1200 * Math.log2(a.f / b.f);
const near = (x, goal, tol) => assert.ok(Math.abs(x - goal) <= tol, `${x} instead of ${goal}`);

test('a funnel with the volume of the cup behaves almost like the cup', () => {
  const d = { funnel: true, cupDepth: 0.0144 }, p = run(d);
  near(volume(trumpetBore(0, d), 0, 0.0144) / volume(trumpetBore(), 0, 0.0115), 1, 0.01);
  for (let i = 1; i < 10; i++) { assert.ok(Math.abs(cents(p[i], cup[i])) < 15); near(p[i].z / cup[i].z, 1, 0.16); }
});

test('a deep funnel weakens the high resonances and detunes unevenly', () => {
  const d = { funnel: true, cupDepth: 0.03 }, p = run(d), q = run(d, -0.043);
  near(volume(trumpetBore(0, d), 0, 0.03) / volume(trumpetBore(), 0, 0.0115), 2, 0.1);
  near(p[7].z / cup[7].z, 0.33, 0.03);
  near(cents(p[3], cup[3]), -50, 3); near(cents(p[7], cup[7]), -11, 3);
  near(cents(q[3], cup[3]), 0, 3); near(cents(q[1], cup[1]), 39, 4); near(cents(q[7], cup[7]), 43, 4);
});

test('twice the air lowers the note of the mouthpiece from about 700 to 575 Hz', () => {
  const pop = (d) => peaks(sweep(instrument(mouthpieceOnly(d), O), 300, 1500, 4))[0].f;
  near(pop({}), 700, 10); near(pop({ funnel: true, cupDepth: 0.03 }), 575, 10);
  const tall = cup.filter((q) => q.z > 0.8 * Math.max(...cup.map((v) => v.z))).map((q) => q.f);
  assert.ok(tall[0] > 450 && tall.at(-1) < 810);
});

test('a backbore that stays narrow lowers the note of the mouthpiece, one that widens quickly raises it', () => {
  const pop = (e) => {
    const bore = mouthpieceOnly(), s = bore[3], r0 = s.r(s.x0), r1 = s.r(s.x1);
    bore[3] = { ...s, kind: 'smooth', r: (x) => r0 + (r1 - r0) * ((x - s.x0) / (s.x1 - s.x0)) ** e };
    return peaks(sweep(instrument(bore, O), 300, 1500, 4))[0].f;
  };
  assert.ok(pop(2) < pop(1) - 60 && pop(0.6) > pop(1) + 40);
});

test('valve positions: C5 differs most, E5 the other way round', () => {
  const inst = instrument(trumpetBore(), O), at = (n, k) => pressureShare(inst.field(cup[n - 1].f), VALVES_AT[k]);
  assert.ok(at(4, 'rotary') < 0.35 && at(4, 'piston') > 0.95);
  assert.ok(at(5, 'rotary') > 0.8 && at(5, 'piston') < 0.3);
});

test('wide bends shift a whole trumpet by about a cent at most, tight ones by much more', () => {
  const whole = (r, R) => 2 * bendCents(r, R) * (Math.PI * R) / 1390; // twice: worst place in the wave
  assert.ok(whole(7, 45) < 1.15 && whole(7, 70) < 1 && 2 * bendCents(6, 130) < 1);
  assert.ok(bendCents(5.83, 14) > 30);
});

test('high natural notes against equal temperament', () => {
  const off = (n) => { const s = 12 * Math.log2(n); return Math.round(100 * (s - Math.round(s))); };
  assert.deepEqual([off(11), off(13)], [-49, 41]);
});

test('pitch at 0 and 35 degrees compared with 20, and expansion of the brass', () => {
  const off = (T) => 1200 * Math.log2(air(T).c / air(20).c);
  near(off(0), -61, 0.5); near(off(35), 43, 0.5);
  assert.ok(1200 * Math.log2(1 + 20 * 19e-6) < 1); // brass: about 19e-6 per degree
});

test('tuning slide and valves at 35 and 0 degrees', () => {
  const cold = deviations(20), hot = deviations(35, pullFor(35)), all = deviations(35, pullFor(35), { 1: 0.0022, 3: 0.0035 });
  deviations(35).forEach((d, k) => near(d - cold[k], 43, 0.5)); // air alone shifts everything alike
  near(1000 * (pullFor(35) - PULL_START), 18.3, 0.2);
  near(hot[0], 0, 0.01); near(hot[5] - cold[5], 10, 0.5); near(hot[6] - cold[6], 11.6, 0.1);
  all.forEach((d, k) => near(d, cold[k], COMBOS[k].includes('2') ? 2.5 : 0.2)); // the second slide stays in
  const one = deviations(20, PULL_START, { 1: 0.01 }); // one slide moves only the fingerings that use its valve
  COMBOS.forEach((k, i) => (k.includes('1') ? assert.ok(one[i] < cold[i] - 10) : near(one[i], cold[i], 1e-9)));
  assert.equal(pullFor(0), 0); assert.ok(deviations(0, 0)[0] < -30);
  assert.ok(deviations(10, pullFor(10))[5] < cold[5]);
});

test('the full bore agrees with the simple slide arithmetic', () => {
  const extra = 2 * (pullFor(35) - PULL_START), v = [2, 3].reduce((s, k) => s + valveLength(k, { T: 20, tol: 0.04 }), 0);
  const f = (T, more) => peakNear(instrument(trumpetBore(more), { T, tol: 0.04 }), 460 * 2 ** (-(more > 0.2 ? 5 : 0) / 12), 0.1);
  const ct = (a, b) => 1200 * Math.log2(a / b);
  near(ct(f(35, extra), f(20, 0)), 0, 3);
  near(ct(f(35, extra + v), f(20, v)) - ct(f(35, extra), f(20, 0)), 10, 2);
});

test('how far a valve slide must come out to correct one fingering', () => {
  const cm = (combo, T) => 100 * slideFor(combo, T, pullFor(T));
  [['12', 0.53, 0.87], ['23', 0.82, 1.29], ['13', 1.68, 2.29], ['123', 3.12, 3.88]].forEach(([k, a, b]) => { near(cm(k, 20), a, 0.01); near(cm(k, 35), b, 0.01); });
  for (const first of [0, 0.004]) near(deviations(35, pullFor(35), { 1: first, 3: slideFor('13', 35, pullFor(35), { 1: first }) })[COMBOS.indexOf('13')], 0, 0.01);
  assert.ok(deviations(20, PULL_START, { 3: slideFor('13', 20) })[COMBOS.indexOf('23')] < -5);
  assert.equal(slideFor('12', 0, 0), 0); // already flat: pulling cannot help
});
