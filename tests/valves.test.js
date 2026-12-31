import test from 'node:test';
import assert from 'node:assert/strict';
import { valveLength, VALVE_SEMITONES } from '../src/physics/valves.js';
import { FINGERINGS, noteName, midiToHz } from '../src/physics/music.js';

test('valve tubes come out as long as Backus gives them (17.9, 8.6, 27.8 cm)', () => {
  const ref = { 1: 0.179, 2: 0.086, 3: 0.278 };
  for (const [v, s] of Object.entries(VALVE_SEMITONES)) {
    assert.ok(Math.abs(valveLength(s, { T: 30, tol: 0.04 }) / ref[v] - 1) < 0.02, `valve ${v}`);
  }
});

test('the fingering table covers F♯3 to C6 once each', () => {
  const m = FINGERINGS.map((f) => f.midi);
  assert.deepEqual(m, Array.from({ length: 31 }, (_, i) => 54 + i));
  assert.equal(FINGERINGS.find((f) => f.midi === 62).valves, '13');
});

test('note names in both languages', () => {
  assert.equal(noteName(70), 'B♭4');
  assert.equal(noteName(70, 'de'), 'b′');
  assert.equal(noteName(71, 'de'), 'h′');
  assert.equal(noteName(58, 'de'), 'b');
  assert.equal(noteName(46, 'de'), 'B');
  assert.ok(Math.abs(midiToHz(58) - 233.08) < 0.01);
});
