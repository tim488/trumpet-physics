// The drawing of the trumpet: true lengths, and valve loops that lead back into the tube.
import test from 'node:test';
import assert from 'node:assert/strict';
import { trumpetPath, EXTRA, LOWER } from '../src/ui/trumpet-path.js';
import { DIM } from '../src/physics/trumpet.js';
import { valveLength } from '../src/physics/valves.js';

const near = (x, goal, tol) => assert.ok(Math.abs(x - goal) <= tol, `${x} instead of ${goal}`);
const COMBOS = [[], [1], [2], [3], [1, 2], [2, 3], [1, 3], [1, 2, 3]];

test('the drawn tube has the length of the model, with every fingering', () => {
  for (const v of COMBOS) for (const k of [1, 0.5, 0]) {
    const { pts, length } = trumpetPath(v, k);
    near(length, DIM.length + v.reduce((s, q) => s + EXTRA[q], 0), 1e-9);
    near(pts.at(-1)[3], length, 1e-9);
    if (k === 0) near(pts.at(-1)[0], length, 1e-9);
  }
});

test('pressing valves leaves the rest of the instrument in place', () => {
  const [x, y] = trumpetPath().pts.at(-1);
  for (const v of COMBOS) { const q = trumpetPath(v).pts.at(-1); near(q[0], x, 1e-9); near(q[1], y, 1e-9); }
});

test('the air passes the valves on the lower tube, third valve first', () => {
  const { start, pts } = trumpetPath();
  assert.ok(start[3] < start[2] && start[2] < start[1]);
  for (const v of [1, 2, 3]) near(pts.find((p) => p[3] >= start[v])[1], LOWER, 1e-6);
});

test('valve tubing agrees with the acoustic model', () => {
  for (const [v, semitones] of [[1, 2], [2, 1], [3, 3]]) near(EXTRA[v], valveLength(semitones, { T: 30, tol: 0.04 }), 0.002);
});
