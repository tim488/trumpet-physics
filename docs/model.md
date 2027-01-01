# The model behind the page

## Parts

| File | What it computes | Method |
|---|---|---|
| `acoustics.js` | input impedance, pressure along the tube, energy balance | transfer matrices, Zwikker-Kosten wall losses, unflanged radiation (Dalmont, Nederveen & Joly 2001), curved wavefronts measured along the wall (Hélie 2003) |
| `lips.js` | playing frequency, threshold, wave shapes | one mass per lip, outward-striking, Bernoulli flow, air column as a sum of modes fitted to the impedance (Velut et al. 2017, lip contact after Adachi & Sato 1996) |
| `radiation.js` | direction in which the sound leaves the bell | open tube end after Levine & Schwinger 1948 |
| `steepening.js` | steepening of loud waves, shock formation | simple-wave theory with Hopf-Lax solution, widening tube via stretched length |
| `echo.js` | the introductory echo and swing figures | exact sum of echoes with a constant 15 % loss per round trip; linear pendulum with short pushes |
| `family.js` | natural notes of other brass instruments, trombone slide, fourth valve, cylinder to cone | ideal multiples of the nominal fundamental; effective length c/2f; truncated-cone equation |
| `valves.js`, `music.js` | valve lengths, fingerings, note names, temperature with tuning and valve slides | arithmetic of tube length |

Air is dry, 30 °C on the page and 25 °C in the comparison with the measurement.

## Dimensions of the trumpet

Published: bore 11.66 mm (Bach ML), bell diameter about 122.5 mm, leadpipe
venturi about 8.8 mm, mouthpiece throat 3.66 mm, Bessel-like bell with exponent
0.5 to 0.65 (Benade 1973), tube length about 4.5 ft.

Fitted to the measured resonances of Chen, Smith & Wolfe (2012), because no
published value was found: start of the bell, shape of the cup, length of the leadpipe.
The good agreement in the table on the page is therefore partly a result of the
fit. The independent checks are listed below.

## Checks (`npm test`)

- Impedance peaks against OpenWind 0.12.4 (Inria) for the same bore: within 1 cent
  below 900 Hz, within 5 cents up to 1700 Hz. OpenWind is GPL software; it was only
  run for comparison, none of its code is used. Its results are in
  `tests/fixtures/openwind.json`.
- Closed and open cylinders and energy conservation against closed formulas.
- Steepening against the exact Fubini solution and the sawtooth (Fay) solution.
- Lip threshold against the range measured by Fletcher & Tarnopolsky (1999).
- Valve lengths against the values given by HyperPhysics after Backus: 17.8, 8.6 and 27.5 cm from the model,
  17.9, 8.6 and 27.8 cm in the literature.
- Echo sum against the closed response formula, and the air column driven by a sine
  against its impedance.
- Cone equation against the full solver.
- Every German text has an English partner.

## Known limits

- **Lips:** one direction of motion only. The model plays 80 to 140 cents above the
  resonance. Real players are closer to it and can bend to both sides
  (Boutin, Smith & Wolfe 2020).
- **Onset figure:** the motion of the lips is prescribed (shape from the lip simulation,
  40 cents above the resonance), because the simulated lips start from rest and take
  more than 0.1 s to build up. Timing is reliable; the low-pressure peaks are
  exaggerated, so the figure shows no units.
- **Lip equations:** h'' + (w/Q) h' + w² (h - H) = (p_mouth - p)/mu; flow u = b h sqrt(2 (p_mouth - p)/rho); p follows
  from u through the impedance, written as a sum of 13 modes. Closed lips are stiffer and strongly damped.
- **Steepening:** no wall losses, so it is slightly too strong. The input is a
  simplified pulse, not a measured mouthpiece signal. Local speed c + (γ+1)/2 · p/(ρc); shock distance
  x = 2ρc³ / ((γ+1) · (dp/dt)max); the widening tube is converted with z = ∫ D0/D(x) dx, which turns the 1.30 m
  from the leadpipe onwards into 0.88 m. A shock forms inside the tube once the pressure
  rises faster than about 47 kPa/ms (measured: Hirschberg 1996, photographed: Pandya 2003).
- **Mouthpiece shapes:** the funnel is a straight cone put into the model trumpet, not a
  measured horn mouthpiece in a horn. Differences in the flow of air are not modelled.
- **Backbore:** the model uses a straight cone. Bent profiles r = r0 + (r1 - r0)·u^e move the note of the mouthpiece
  from about 700 Hz to about 610 Hz (e = 2, narrow for long) or 750 Hz (e = 0.6, widens quickly). The 30 cents in the
  text are from the Vienna study (IWK), not from this model.
- **Valve position figure:** pressure in the model trumpet at 23 and 75 cm from the rim
  (positions: IWK Vienna). The limits of 40 % and 70 % for smooth and distinct slurs are ours.
- **Bends:** only a long-wave estimate (`bendCents`), not part of the impedance model.
- **Piano strings in the puzzle:** lengths are exactly 1/n for ideal natural notes and equal thickness and
  tension. Real pianos use thicker, shorter bass strings and equal temperament (up to 31 cents off at n = 7).
- **Fanfare:** the call uses four neighbouring notes of each series (trumpet 3-4-5-6, plain closed-open tube
  3-5-7-9 with end correction, 30 °C). Both use the same synthetic spectrum; the tube has no mouthpiece.
- **Bell barrier:** with ψ = r·p, Webster's equation becomes ψ″ + (k² − r″/r)·ψ = 0; the local cutoff is where
  r″/r = k². x is measured along the wall because the wavefronts are curved (Hélie 2003); flat wavefronts would
  wrongly put the barrier near 10 kHz instead of 1.5 kHz.
- **Bell shapes:** the early and late bells change only the flare exponent (1 and 0.35 instead of 0.5); length and
  rim stay the same. They are worked examples, not measured instruments.
- **Matching an early bell (exponent 1):** mean deviation of resonances 2 to 8 from whole numbers 52 cents; with the
  mouthpiece changed (cup depth, throat) 32, with the leadpipe changed 43, with both 13; model trumpet 18. The
  leadpipe brings resonance 2 from 83 to 11 cents, the mouthpiece resonance 8 from -74 to -32. A calculation within
  plausible limits, not the design of a real instrument. A straight cone as bell matched worse.
- **Piccolo trumpet:** the late bell only resembles one. Checked with a bell half as long and a 101 mm rim (Yamaha
  YTR-9835; how it widens is assumed, exponents 0.4 to 0.6): barrier at 1650 to 2430 Hz, 56 to 75 % reflected at
  1200 Hz, against 2280 Hz and 57 % for the late bell and 1530 Hz and 33 % for the trumpet.
- **First figure:** tube length, width and valve tubing are to scale; the layout is simplified.
  The leadpipe is shown up to the tuning slide (30 cm), of which 23 cm are tapered,
  and the bell section from the first valve on (63 cm), of which 54 cm widen.
  Valves sit 68 to 75 cm from the rim, the second valve loop is drawn downwards. On narrow
  screens thin tubes are drawn slightly too wide so that their colour stays visible.
- **Temperature figure:** uniform air temperature, effective open length 1.45 m, every valve
  exact on its own at 20 °C with the tuning slide out by 10 mm (an assumption). Breath
  warming and the expansion of the brass are left out. The first and third slides can be set
  freely or matched to one fingering (third slide, or the first for 1 + 2); travel is limited to
  45 mm (also an assumption). The second slide stays in, which leaves about 2 cents at 35 °C.
  A test compares the slide arithmetic with the full bore.
- **Valve chart:** assumes exactly harmonic natural notes and valves that are each
  in tune alone. Real instruments differ by up to about 30 cents.
- **Direction of the sound:** the exact solution for an open, thin-walled tube end (Levine & Schwinger 1948) with the
  radius of the bell, 6.13 cm, in air at 20 °C; valid up to ka = 3.83 (3400 Hz). The flare, the player and the room are
  left out. Compared with a trumpet measured without a player (Corcuera Marruffo et al. 2021, curves read from figure 2,
  level relative to the front in dB at 30, 60, 90, 120, 150, 180°): 1212 Hz measured -2, -7, -8, -7, -7, -6, computed
  -1, -3, -6, -7, -7, -5; 3257 Hz measured -5, -13, -21, -26, -21, -15, computed -4, -15, -28, -29, -26, -21.
- **Other instruments:** only the trumpet is modelled in full. Horn, trombone, euphonium
  and tuba use nominal lengths, ideal natural notes and published results. Brassiness: trombone
  and tuba from Myers et al. 2010, flugelhorn (0.46 to 0.52, later trumpets 0.58 to 0.70) from Myers 2012, euphonium
  from Campbell & Myers 2023.
- **Pedal note:** on the trumpet good players can produce it, supported by the resonances above (Benade 1973; Wolfe,
  UNSW). That it is weak there and easier on the flugelhorn is players' experience; it fits Velut et al. (2014): in
  conical instruments such as saxhorns the first resonance lies close to the harmonic series, in trumpet and trombone
  far below. Their simulations cover trombone and saxhorn, not the trumpet. A tube of our model that widens from
  40 cm on has its first resonance at the pedal note, the trumpet six semitones below. No flugelhorn was measured.
- **Geometry:** bends, valve passages and leaks are ignored, as are wall vibrations.
- **Measured resonances** were read off a printed figure, about ±5 Hz.
- **Sounds** are synthetic and only illustrate pitch and spectrum.
