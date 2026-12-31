// Centre line of the folded trumpet, with the detours through the pressed valves.
// The tube is a chain of straight pieces and bends; unrolling just fades out the bends.
import { DIM } from '../physics/trumpet.js';

const R1 = 0.032, R2 = 0.042, LEAD = 0.47, BACK = 0.29; // front bow, rear bow, upper and lower straight
const C = 0.004, U = 0.012, U2 = 0.009, W = 0.015, LOW = 0.02, HIGH = LOW + 2 * U; // corners, bows and ways in and out of the valves
export const LOWER = 2 * R1; // height of the lower tube below the leadpipe
export const EXTRA = { 1: 0.178, 2: 0.086, 3: 0.275 }; // valve tubing, from the acoustic model
const PLACE = { 3: BACK / 2 - 0.035, 2: BACK / 2, 1: BACK / 2 + 0.035 }; // the air meets valve 3 first
export const BYPASS = { 1: W + 2 * C, 2: 2 * U2 + 2 * C, 3: W + 2 * C }; // straight piece a pressed valve replaces

const Q = Math.PI / 2, corner = (sign) => [Q * C, sign * Q], bow = (r, sign) => [Math.PI * r, sign * Math.PI];
const sum = (list) => list.reduce((s, [len]) => s + len, 0);
const loop = {
  // up, forward, back above it, down again
  3: (a) => [corner(1), [LOW - 2 * C, 0], corner(1), [a, 0], bow(U, -1), [a + W, 0], corner(-1), [HIGH - 2 * C, 0], corner(1)],
  // up, towards the player, back below it, down again
  1: (a) => [corner(1), [HIGH - 2 * C, 0], corner(-1), [a, 0], bow(U, -1), [a - W, 0], corner(1), [LOW - 2 * C, 0], corner(1)],
  // really points sideways; drawn downwards
  2: (a) => [corner(-1), [a, 0], bow(U2, 1), [a, 0], corner(-1)],
};
const detour = (v) => { // legs as long as needed for the exact extra length
  const rest = sum(loop[v](0)) - BYPASS[v];
  return loop[v]((EXTRA[v] - rest) / 2);
};

// Points [x, y, heading, distance along the tube, valve or 0]. k = 1 folded, 0 straight.
export function trumpetPath(pressed = [], k = 1) {
  const chain = [[LEAD, 0, 0], [...bow(R1, 1), 0]], start = {};
  let at = 0;
  for (const v of [3, 2, 1]) {
    const a = PLACE[v] - BYPASS[v] / 2;
    chain.push([a - at, 0, 0]);
    start[v] = sum(chain);
    if (pressed.includes(v)) chain.push(...detour(v).map((p) => [...p, v])); else chain.push([BYPASS[v], 0, 0]);
    at = a + BYPASS[v];
  }
  chain.push([BACK - at, 0, 0], [...bow(R2, 1), 0]);
  const length = DIM.length + pressed.reduce((s, v) => s + EXTRA[v], 0);
  chain.push([length - sum(chain), 0, 0]);
  const pts = [[0, 0, 0, 0, 0]];
  let x = 0, y = 0, a = 0, s = 0;
  for (const [len, turn, v] of chain) {
    const n = Math.max(2, Math.ceil(len / 0.003), Math.ceil(Math.abs(turn) / 0.08)), d = len / n, da = (k * turn) / n;
    const chord = Math.abs(da) > 1e-9 ? (2 * Math.sin(da / 2)) / da : 1; // exact end point of every small arc
    for (let i = 0; i < n; i++) {
      x += d * chord * Math.cos(a + da / 2); y += d * chord * Math.sin(a + da / 2); a += da; s += d;
      pts.push([x, y, a, s, v]);
    }
  }
  return { pts, start, length };
}
