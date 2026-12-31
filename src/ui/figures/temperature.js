// Temperature shifts every fingering alike; the tuning slide corrects only the open notes, the valve slides the rest.
import { canvas, controls, slider, choice, button, readout, colors } from '../figure.js';
import { prepare, text, line, axes, dot } from '../plot.js';
import { tr, num, signed, both } from '../lang.js';
import { COMBOS, PULL_START, PULL_MAX, VALVE_PULL_MAX, deviations, pullFor, slideFor, slideOf } from '../../physics/valves.js';

const START = deviations(20), LOW = -140;

export default function temperature(root, redraw) {
  let T = 20, pull = PULL_START, out = { 1: 0, 3: 0 }, fix = '';
  const heading = (bar, de, en) => bar.insertAdjacentHTML('beforeend', `<span class="heading">${both(de, en)}</span>`);
  const mm = (v) => `${num(v, 1)} mm`;
  const changed = () => { fix = ''; pick.set(''); redraw(); };

  const before = controls(root);
  before.classList.add('top');
  heading(before, 'Vor dem Spielen', 'Before playing');
  const sT = slider(before, { de: 'Luft im Rohr', en: 'Air in the tube', min: 0, max: 40, step: 1, value: T, format: (v) => `${num(v)} °C` }, (v) => { T = v; changed(); });
  const sP = slider(before, { de: 'Stimmzug herausgezogen', en: 'Tuning slide pulled out', min: 0, max: 1000 * PULL_MAX, step: 0.1, value: 1000 * pull, format: mm }, (v) => { pull = v / 1000; changed(); });
  button(before, 'Stimmzug nachstellen', 'Adjust tuning slide', () => { pull = pullFor(T); sP.set(1000 * pull); changed(); }, 'primary');

  const c = canvas(root, 390, 'Verstimmung der sieben Griffe bei verschiedenen Temperaturen und Zugstellungen', 'Tuning of the seven fingerings at different temperatures and slide positions');

  const during = controls(root), say = readout(root);
  heading(during, 'Beim Spielen', 'While playing');
  const valve = (v, de, en) => slider(during, { de, en, min: 0, max: 1000 * VALVE_PULL_MAX, step: 0.1, value: 0, format: mm }, (x) => { out[v] = x / 1000; changed(); });
  const sV = { 1: valve(1, '1. Zug herausgezogen', '1st slide pulled out'), 3: valve(3, '3. Zug herausgezogen', '3rd slide pulled out') };
  const move = (next) => { out = next; for (const v of [1, 3]) sV[v].set(1000 * out[v]); };
  const pick = choice(during, ['12', '23', '13', '123'].map((k) => [k, [...k].join(' + ')]), '', (k) => {
    move({ 1: 0, 3: 0, [slideOf(k)]: slideFor(k, T, pull) }); fix = k; redraw();
  }, 'Zug passend zum Griff stellen', 'Set the slide for a fingering');
  button(during, 'Zurücksetzen', 'Reset', () => { T = 20; pull = PULL_START; sT.set(T); sP.set(1000 * pull); move({ 1: 0, 3: 0 }); changed(); });

  // a slide: two fixed sleeves and a bow that moves out to the right; the part pulled out is orange
  const bow = (g, x, name, dist, sleeve, scale) => {
    const y0 = 34, y1 = 58, from = x + sleeve, to = from + scale * dist, end = to + 12;
    const path = [[to, y0], [end, y0]];
    for (let a = -90; a <= 90; a += 10) path.push([end + 12 * Math.cos((a * Math.PI) / 180), 46 + 12 * Math.sin((a * Math.PI) / 180)]);
    path.push([to, y1]);
    line(g, path, colors.brass, { width: 5 });
    g.fillStyle = colors.s2;
    for (const y of [y0, y1]) g.fillRect(from, y - 3.5, to - from, 7);
    g.fillStyle = colors.brass;
    for (const y of [y0, y1]) g.fillRect(x, y - 4.5, sleeve, 9);
    text(g, name, x - 4, 14, { color: colors.ink });
    text(g, `${num(1000 * dist, 1)} mm`, x - 4, 78);
  };

  return {
    draw() {
      const { g, w } = prepare(c), narrow = w < 620, scale = narrow ? 800 : 1500, step = narrow ? (w - 14) / 3 : 180;
      const d = deviations(T, pull, out);
      [[tr('Stimmzug', 'Tuning slide'), pull], [tr('1. Zug', '1st slide'), out[1]], [tr('3. Zug', '3rd slide'), out[3]]]
        .forEach(([name, dist], i) => bow(g, 14 + i * step, name, dist, narrow ? 16 : 30, scale));

      const box = { x: 44, y: 122, w: w - 60, h: 218 };
      const { X, Y } = axes(g, box, { x: [-0.5, 6.5], y: [LOW, 140], yt: [-100, -50, 0, 50, 100], yf: (v) => signed(v), yl: tr('Abweichung in Cent', 'Deviation in cents') });
      line(g, [[box.x, Y(0)], [box.x + box.w, Y(0)]], colors.ink2, { width: 1 });
      COMBOS.forEach((combo, k) => {
        const x = X(k), a = Y(START[k]), b = Y(Math.max(LOW, d[k]));
        line(g, [[x, a], [x, b]], colors.s1, { width: 2, alpha: 0.35 });
        g.beginPath(); g.arc(x, a, 8, 0, 7); g.strokeStyle = colors.ink2; g.lineWidth = 1.5; g.stroke();
        if (d[k] >= LOW) dot(g, x, b, colors.s1, 4.5);
        else { // below the scale: an arrow instead of a dot
          g.beginPath(); g.moveTo(x - 6, b - 11); g.lineTo(x + 6, b - 11); g.lineTo(x, b - 1); g.fillStyle = colors.s1; g.fill();
        }
        text(g, signed(d[k]), x, d[k] >= START[k] || d[k] < LOW + 25 ? Math.min(a, b) - 17 : Math.max(a, b) + 17, { align: 'center', color: colors.ink, halo: true });
        text(g, combo ? [...combo].join(narrow ? '+' : ' + ') : tr('leer', 'open'), x, box.y + box.h + 14, { align: 'center', color: colors.ink, bold: fix !== '' && combo === fix });
      });
      text(g, tr('Griff', 'Fingering'), box.x + box.w, box.y + box.h + 34, { align: 'right' });

      const moved = 1000 * (pull - PULL_START), inside = !out[1] && !out[3];
      let why;
      if (fix) {
        const v = slideOf(fix), name = [...fix].join(' + '), left = d[COMBOS.indexOf(fix)], nth = v === '3' ? '3rd' : '1st';
        why = left > 1
          ? tr(`Der ${v}. Zug ist ganz herausgezogen, der Griff ${name} liegt trotzdem noch zu hoch. Stelle zuerst den Stimmzug nach.`, `The ${nth} slide is fully out, and fingering ${name} is still sharp. Adjust the tuning slide first.`)
          : !out[v]
            ? tr(`Der Griff ${name} ist nicht zu hoch. Ein Zug kann ihn nur noch tiefer machen und bleibt deshalb drin.`, `Fingering ${name} is not sharp. A slide can only lower it further and therefore stays in.`)
            : tr(`Der ${v}. Zug muss <b>${num(100 * out[v], 1)} cm</b> heraus, dann stimmt der Griff ${name}. Die anderen Griffe mit dem ${v}. Ventil werden dadurch ebenfalls tiefer.`, `The ${nth} slide has to come out by <b>${num(100 * out[v], 1)} cm</b>, and fingering ${name} is in tune. The other fingerings with the ${nth} valve become lower as well.`);
      } else if (Math.abs(d[0]) > 2) {
        why = pull === 0 && d[0] < 0
          ? tr('Der Stimmzug ist ganz eingeschoben, die Trompete bleibt trotzdem zu tief.', 'The tuning slide is fully in, and the trumpet is still flat.')
          : Math.abs(moved) < 0.1 && inside
            ? tr('Alle Griffe haben sich gleich weit verschoben. Stelle jetzt den Stimmzug nach.', 'All fingerings have shifted by the same amount. Now adjust the tuning slide.')
            : tr('Die offenen Töne stimmen noch nicht.', 'The open notes are not in tune yet.');
      } else if (!inside) why = tr('Ein herausgezogener Ventilzug senkt alle Griffe, bei denen sein Ventil gedrückt ist. Die offenen Töne ändert er nicht.', 'A valve slide that is out lowers every fingering that uses its valve. It does not change the open notes.');
      else if (Math.abs(moved) < 1) why = tr('Das ist die Ausgangslage mit dem normalen Ventilfehler.', 'This is the starting point with the normal valve error.');
      else if (moved < 0) why = tr('Die offenen Töne stimmen wieder. Die gegriffenen liegen etwas tiefer als vorher, denn im Verhältnis zum kürzeren Rohr sind die Ventilstücke jetzt länger.', 'The open notes are in tune again. The valved ones are slightly lower than before, because the valve tubing is now longer in proportion to the shorter tube.');
      else why = tr('Die offenen Töne stimmen wieder. Die gegriffenen liegen höher als vorher, denn die Ventilstücke sind für das längere Rohr zu kurz.', 'The open notes are in tune again. The valved ones are higher than before, because the valve tubing is too short for the longer tube.');
      const whole = (s) => s.replaceAll(' + ', '\u00a0+\u00a0'); // keep a fingering on one line
      say(whole(tr(
        `Offen <b>${signed(d[0])} Cent</b>, Griff 1 + 3 <b>${signed(d[5])} Cent</b>, Griff 1 + 2 + 3 <b>${signed(d[6])} Cent</b>. ${why}`,
        `Open <b>${signed(d[0])} cents</b>, fingering 1 + 3 <b>${signed(d[5])} cents</b>, fingering 1 + 2 + 3 <b>${signed(d[6])} cents</b>. ${why}`)));
    },
  };
}
