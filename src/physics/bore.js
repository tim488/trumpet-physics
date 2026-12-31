// Bore profiles: a list of segments { x0, x1, r(x), kind }, all in metres.
// x runs from the mouthpiece rim (0) to the rim of the bell.

export const cylinder = (x0, x1, r) => ({ kind: 'cylinder', x0, x1, r: () => r });

export const cone = (x0, x1, r0, r1) => ({
  kind: 'cone', x0, x1, r: (x) => r0 + ((r1 - r0) * (x - x0)) / (x1 - x0),
});

// Bessel horn r = b / (distance from a point just outside the bell)^alpha, the
// family Benade uses to describe brass bells.
export function besselHorn(x0, x1, r0, r1, alpha) {
  const q = (r1 / r0) ** (1 / alpha);
  const y0 = (x1 - x0) / (q - 1);
  return {
    kind: 'bell', x0, x1, alpha, y0,
    r: (x) => r1 * (y0 / (x1 - x + y0)) ** alpha,
  };
}

// Smooth monotone transition with zero slope at both ends.
export const smooth = (x0, x1, r0, r1) => ({
  kind: 'smooth', x0, x1,
  r: (x) => {
    const s = (x - x0) / (x1 - x0);
    return r0 + (r1 - r0) * s * s * (3 - 2 * s);
  },
});

export const boreLength = (bore) => bore.at(-1).x1;

export function radiusAt(bore, x) {
  const seg = bore.find((s) => x <= s.x1) ?? bore.at(-1);
  return seg.r(Math.max(seg.x0, Math.min(seg.x1, x)));
}

// Cut the bore into short slices. Cylinders stay whole (their matrix is exact);
// elsewhere the radius changes by at most `tol` per slice.
export function slices(bore, tol = 0.02, maxLen = 0.01) {
  const out = [];
  for (const s of bore) {
    if (s.kind === 'cylinder') {
      out.push({ x: s.x0, dx: s.x1 - s.x0, len: s.x1 - s.x0, r: s.r(s.x0) });
      continue;
    }
    let x = s.x0;
    while (x < s.x1 - 1e-12) {
      let dx = Math.min(maxLen, s.x1 - x);
      const r = s.r(x);
      while (Math.abs(s.r(x + dx) - r) > tol * r && dx > 1e-6) dx /= 2;
      const dr = s.r(x + dx) - r;
      // len: length along the wall, used by the curved-wavefront model
      out.push({ x, dx, len: Math.hypot(dx, dr), r: s.r(x + dx / 2) });
      x += dx;
    }
  }
  return out;
}

// Rough size of the effect of a bend (tube radius r, bend radius R of the axis): how many
// cents the wave runs faster inside it. Long waves only, from the smaller inertia of the
// air in a torus. The whole instrument shifts by less, as the bend is only part of it.
export const bendCents = (r, R) => {
  const b = r / R;
  return 600 * Math.log2((1 - Math.sqrt(1 - b * b)) / (b * b / 2));
};
