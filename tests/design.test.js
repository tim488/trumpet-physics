// Numbers used in the text about temperature, mouthpiece shapes, valve positions and bends.
import test from 'node:test';
import assert from 'node:assert/strict';
import { instrument, sweep, peaks } from '../src/physics/acoustics.js';
import { trumpetBore, volume, pressureShare, VALVES_AT } from '../src/physics/trumpet.js';
import { bendCents } from '../src/physics/bore.js';
import { air } from '../src/physics/air.js';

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
