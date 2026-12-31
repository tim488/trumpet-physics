// Temperature shifts every fingering alike; the tuning slide corrects only the open notes.
import { canvas, controls, slider, choice, button, readout, colors } from '../figure.js';
import { prepare, text, line, axes, dot } from '../plot.js';
import { tr, num, signed } from '../lang.js';
import { COMBOS, PULL_START, PULL_MAX, deviations, pullFor, valvePull, correction, slideOf } from '../../physics/valves.js';

const START = deviations(20);

export default function temperature(root, redraw) {
  const c = canvas(root, 390, 'Verstimmung der sieben Griffe bei verschiedenen Temperaturen und Zugstellungen', 'Tuning of the seven fingerings at different temperatures and slide positions');
  let T = 20, pull = PULL_START, too = false, fix = '';
  const bar = controls(root), say = readout(root);
  const sT = slider(bar, { de: 'Luft im Rohr', en: 'Air in the tube', min: 0, max: 40, step: 1, value: T, format: (v) => `${num(v)} °C` }, (v) => { T = v; redraw(); });
  const sP = slider(bar, { de: 'Stimmzug herausgezogen', en: 'Tuning slide pulled out', min: 0, max: 1000 * PULL_MAX, step: 0.1, value: 1000 * pull, format: (v) => `${num(v, 1)} mm` }, (v) => { pull = v / 1000; redraw(); });
  button(bar, 'Stimmzug nachstellen', 'Adjust tuning slide', () => { pull = pullFor(T); sP.set(1000 * pull); redraw(); }, 'primary');
  const valves = button(bar, 'Ventilzüge mitziehen', 'Move valve slides too', () => { too = !too; redraw(); });
  const pick = choice(bar, [['', 'aus', 'off'], ...['12', '23', '13', '123'].map((k) => [k, [...k].join(' + ')])], '', (k) => { fix = k; redraw(); }, 'Griff ganz ausgleichen', 'Correct one fingering fully');
  button(bar, 'Zurücksetzen', 'Reset', () => { T = 20; pull = PULL_START; too = false; fix = ''; pick.set(''); sT.set(T); sP.set(1000 * pull); redraw(); });

  // a slide: two fixed sleeves and a bow that moves out to the right; the part pulled out is orange
  const bow = (g, x, name, out, sleeve, scale) => {
    const y0 = 34, y1 = 58, from = x + sleeve, to = from + scale * out, end = to + 12;
    const path = [[to, y0], [end, y0]];
    for (let a = -90; a <= 90; a += 10) path.push([end + 12 * Math.cos((a * Math.PI) / 180), 46 + 12 * Math.sin((a * Math.PI) / 180)]);
    path.push([to, y1]);
    line(g, path, colors.brass, { width: 5 });
    g.fillStyle = colors.s2;
    for (const y of [y0, y1]) g.fillRect(from, y - 3.5, to - from, 7);
    g.fillStyle = colors.brass;
    for (const y of [y0, y1]) g.fillRect(x, y - 4.5, sleeve, 9);
    text(g, name, x - 4, 14, { color: colors.ink });
    text(g, `${num(1000 * out, 1)} mm`, x - 4, 78);
  };

  return {
    draw() {
      const { g, w } = prepare(c), narrow = w < 620, scale = narrow ? 700 : 1500;
      const more = fix ? correction(fix, T, pull, too) : 0, d = deviations(T, pull, too, fix ? { [slideOf(fix)]: more } : {});
      const out = (v) => (too ? valvePull(v, pull) : 0) + (fix && v === slideOf(fix) ? more : 0);
      valves.setAttribute('aria-pressed', String(too));
      const step = narrow ? (w - 124) / 3 : 124, first = narrow ? 110 : 180;
      bow(g, 14, tr('Stimmzug', 'Tuning slide'), pull, 30, scale);
      ['1', '2', '3'].forEach((v, i) => bow(g, first + i * step, narrow ? tr(`Ventil ${v}`, `Valve ${v}`) : tr(`Zug Ventil ${v}`, `Valve slide ${v}`), out(v), narrow ? 14 : 24, scale));

      const box = { x: 44, y: 122, w: w - 60, h: 218 };
      const { X, Y } = axes(g, box, { x: [-0.5, 6.5], y: [-140, 140], yt: [-100, -50, 0, 50, 100], yf: (v) => signed(v), yl: tr('Abweichung in Cent', 'Deviation in cents') });
      line(g, [[box.x, Y(0)], [box.x + box.w, Y(0)]], colors.ink2, { width: 1 });
      COMBOS.forEach((combo, k) => {
        const x = X(k), a = Y(START[k]), b = Y(d[k]);
        line(g, [[x, a], [x, b]], colors.s1, { width: 2, alpha: 0.35 });
        g.beginPath(); g.arc(x, a, 8, 0, 7); g.strokeStyle = colors.ink2; g.lineWidth = 1.5; g.stroke();
        dot(g, x, b, colors.s1, 4.5);
        text(g, signed(d[k]), x, d[k] >= START[k] ? Math.min(a, b) - 17 : Math.max(a, b) + 17, { align: 'center', color: colors.ink, halo: true });
        text(g, combo ? [...combo].join(narrow ? '+' : ' + ') : tr('leer', 'open'), x, box.y + box.h + 14, { align: 'center', color: colors.ink });
      });
      text(g, tr('Griff', 'Fingering'), box.x + box.w, box.y + box.h + 34, { align: 'right' });

      const open = d[0], moved = 1000 * (pull - PULL_START);
      let why;
      if (Math.abs(open) > 2) {
        why = pull === 0 && open < 0
          ? tr('Der Stimmzug ist ganz eingeschoben, die Trompete bleibt trotzdem zu tief.', 'The tuning slide is fully in, and the trumpet is still flat.')
          : Math.abs(moved) < 0.1
            ? tr('Alle Griffe haben sich gleich weit verschoben. Stelle jetzt den Stimmzug nach.', 'All fingerings have shifted by the same amount. Now adjust the tuning slide.')
            : tr('Die offenen Töne stimmen noch nicht.', 'The open notes are not in tune yet.');
      } else if (Math.abs(moved) < 1) why = tr('Das ist die Ausgangslage mit dem normalen Ventilfehler.', 'This is the starting point with the normal valve error.');
      else if (moved < 0) why = tr('Die offenen Töne stimmen wieder. Die gegriffenen liegen etwas tiefer als vorher, denn im Verhältnis zum kürzeren Rohr sind die Ventilstücke jetzt länger.', 'The open notes are in tune again. The valved ones are slightly lower than before, because the valve tubing is now longer in proportion to the shorter tube.')
        + (too ? tr(' Die Ventilzüge sind schon ganz eingeschoben.', ' The valve slides are already fully in.') : '');
      else why = too
        ? tr('Die offenen Töne stimmen wieder, und alle Verhältnisse sind wie vorher. Übrig bleibt der normale Ventilfehler.', 'The open notes are in tune again, and all the proportions are as before. Only the normal valve error remains.')
        : tr('Die offenen Töne stimmen wieder. Die gegriffenen liegen höher als vorher, denn die Ventilstücke sind für das längere Rohr zu kurz.', 'The open notes are in tune again. The valved ones are higher than before, because the valve tubing is too short for the longer tube.');
      if (fix) {
        const v = slideOf(fix), name = [...fix].join(' + '), left = d[COMBOS.indexOf(fix)], cm = num(100 * out(v), 1), nth = v === '3' ? 'third' : 'first';
        say(left > 1
          ? tr(`Der ${v}. Zug ist <b>${cm} cm</b> herausgezogen, weiter geht es hier nicht. Der Griff ${name} liegt noch bei <b>${signed(left)} Cent</b>. Stelle zuerst den Stimmzug nach.`,
            `The ${nth} slide is out by <b>${cm} cm</b>, which is the limit here. Fingering ${name} is still at <b>${signed(left)} cents</b>. Adjust the tuning slide first.`)
          : more < 0.0005
            ? tr(`Der Griff ${name} liegt bei <b>${signed(left)} Cent</b>. Er ist nicht zu hoch, und Herausziehen macht ihn nur noch tiefer.`,
              `Fingering ${name} is at <b>${signed(left)} cents</b>. It is not sharp, and pulling a slide can only lower it further.`)
            : tr(`Der ${v}. Zug muss <b>${cm} cm</b> heraus, dann stimmt der Griff ${name}. Die anderen Griffe mit dem ${v}. Ventil werden dadurch ebenfalls tiefer. Deshalb zieht man ihn nur für einzelne Töne heraus.`,
              `The ${nth} slide has to come out by <b>${cm} cm</b>, and fingering ${name} is in tune. The other fingerings with the ${nth} valve become lower as well. That is why it is pulled out only for single notes.`));
        return;
      }
      say(tr(
        `Offen <b>${signed(d[0])} Cent</b>, Griff 1 + 3 <b>${signed(d[5])} Cent</b> (bei 20 °C ${signed(START[5])}), Griff 1 + 2 + 3 <b>${signed(d[6])} Cent</b> (bei 20 °C ${signed(START[6])}). ${why}`,
        `Open <b>${signed(d[0])} cents</b>, fingering 1 + 3 <b>${signed(d[5])} cents</b> (at 20 °C ${signed(START[5])}), fingering 1 + 2 + 3 <b>${signed(d[6])} cents</b> (at 20 °C ${signed(START[6])}). ${why}`));
    },
  };
}
