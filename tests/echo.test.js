import test from 'node:test';
import assert from 'node:assert/strict';
import { outgoing, pressureAt, response, pushedSwing, R } from '../src/physics/echo.js';
import { respond, lipFlow, modalImpedance } from '../src/physics/lips.js';
import { modes, resonances } from '../src/ui/model.js';

const delay = 0.008;
const swing = (p, f, from) => { let m = 0; for (let i = 0; i <= 400; i++) m = Math.max(m, Math.abs(p(from + i / 400 / f))); return m; };

test('adding up echoes gives the resonance curve', () => {
  for (const f of [62.5, 100, 125, 187.5, 300, 437.5]) {
    const m = swing((t) => pressureAt(0, t, f, delay), f, 0.6);
    assert.ok(Math.abs(m - response(f, delay)) < 0.01, `${f}: ${m}`);
  }
});

test('a tube closed at the pump answers at 1, 3, 5 times its lowest frequency', () => {
  for (const q of [1, 3, 5]) assert.ok(Math.abs(response(q / (2 * delay), delay) - (1 + R) / (1 - R)) < 1e-9);
  for (const q of [2, 4, 6]) assert.ok(response(q / (2 * delay), delay) < 0.1);
});

test('nothing arrives before the wave does, and the open end stays at rest', () => {
  assert.equal(pressureAt(0.5, 0.0019, 300, delay), 0);
  assert.ok(Math.abs(pressureAt(1, 0.3, 300, delay)) < 1e-9);
  assert.equal(outgoing(-1, 100, delay), 0);
});

test('a swing answers best in time with itself, and also to every second swing', () => {
  const end = (every) => { const { x } = pushedSwing({ period: 2.5, every, seconds: 40 }); return Math.max(...x.subarray(-2500).map(Math.abs)); };
  assert.ok(end(2.5) > 2 * end(1.8));
  assert.ok(end(5) > 1.4 * end(3.75));
  assert.ok(end(2.5) > end(5));
});

test('the air column driven by a sine settles at the impedance', () => {
  const f = resonances()[3].f, rate = 44100, n = rate / 2;
  const { p } = respond(modes(), (i) => 1e-4 * Math.sin((2 * Math.PI * f * i) / rate), n, rate);
  const m = Math.max(...p.subarray(-2000).map(Math.abs)) / 1e-4, z = Math.hypot(...modalImpedance(modes(), f));
  assert.ok(Math.abs(m / z - 1) < 0.02, `${m} ${z}`);
});

test('lips fed by a steady mouth pressure cannot push the mouthpiece above it', () => {
  const f = resonances()[1].f, rate = 44100, pm = 4000;
  const { p, u } = respond(modes(), (i, P) => lipFlow(5e-4 * Math.sin((2 * Math.PI * f * i) / rate), pm, P, 1.16), rate / 2, rate);
  assert.ok(Math.max(...p) < 1.1 * pm, `${Math.max(...p)}`);
  assert.ok(Math.max(...p.subarray(-2000)) > 0.3 * pm);
  assert.ok(Math.max(...u) < 1.5e-3);
});
