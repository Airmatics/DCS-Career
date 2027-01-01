// Stickt ein Staffelwappen aus der Auswahl { form, motiv, muster, grund, akzent, rand, name, motto }.
import { GLYPH, Patch, tones, ramp, ring, rounded, hex, mix } from './engine.js';
import { BW, motiv, scroll, star, textRing } from './motive.js';
import { AKZENT, GRUND, RAND } from '../wappen.js';

const D = Math.PI / 180;
/** Garnreihe von dunkel nach hell rund um eine Farbe */
const shades = c => [mix(c, '#05070a', .5), mix(c, '#05070a', .26), c, mix(c, '#cfd6d2', .17)];
const bright = c => { const [r, g, b] = hex(c); return r * .3 + g * .55 + b * .15; };

const HEXA = rounded([[-122, -226], [122, -226], [242, 0], [122, 226], [-122, 226], [-242, 0]], 30);
const FORM = {
  schild: { out: 'M-196-170C-130-168-60-178 0-198 60-178 130-168 196-170Q212-170 212-152V-10C212 100 120 186 0 238-120 186-212 100-212-10V-152Q-212-170-196-170Z', at: { x: 0, y: -14, s: 1.12 }, y0: -200, y1: 240 },
  rund: { out: ring(240), at: { x: 0, y: 0, s: 1.02 }, y0: -164, y1: 164 },
  spitz: { out: 'M-216-226Q0-252 216-226Q240-222 238-198C230-70 150 110 26 232Q0 254-26 232C-150 110-230-70-238-198Q-240-222-216-226Z', at: { x: 0, y: -28, s: 1.02 }, y0: -150, y1: 230 },
  tafel: { out: rounded([[-186, -218], [186, -218], [240, -164], [240, 164], [186, 218], [-186, 218], [-240, 164], [-240, -164]], 20), at: { x: 0, y: 0, s: 1.02 }, y0: -146, y1: 146 },
  sechseck: { out: HEXA, at: { x: 0, y: 0, s: 1.1 }, y0: -150, y1: 150 },
};

/** Schriftgröße, bei der der Text höchstens so breit wird */
const fit = (text, size, width, o = {}) => { const t = o.track ?? .24, w = [...text].reduce((n, ch) => n + (GLYPH[ch] || GLYPH[' '])[0] + t * 10, 0) * size / 10; return Math.min(size, size * width / w); };

export async function stickeWappen(c) {
  const P = new Patch(601), F = FORM[c.form], g = GRUND[c.grund][1], a = AKZENT[c.akzent][1], r = RAND[c.rand][1], [s0, g1, g2, g3] = shades(g), g0 = bright(g) < .16 ? s0 : mix(g, '#05070a', .74);   // Schrift steht immer auf dunklem Grund
  const thread = RAND[c.rand][2], second = '#dcd6c2', edge = thread, A = shades(a);
  P.twill(F.out, g1);
  const field = () => {
    const all = 'M-260-260H260V260H-260Z', y = F.at.y;
    if (c.muster === 'strahlen') P.fill(all, (x, yy, R) => { const w = Math.atan2(x, 236 - yy) / D, k = Math.floor((w + 200) / 9.5) & 1, t = (k ? [g2, g2, g3] : [s0, s0, g1]); return t[R() * 3 | 0]; }, { a: 90, len: 11 });
    else P.fill(all, tones([s0, g1, g2, g3], ramp(-160, 210, 130, -190)), { a: 45, len: 13 });
    if (c.muster === 'balken') { P.fill('M-260 62L260-164V-84L-260 142Z', tones(A.slice(0, 3), ramp(-200, 0, 200, 0)), { a: 67, lift: 1.4 }); P.band([[-260, 62], [260, -164]], 7, edge); P.band([[-260, 142], [260, -84]], 7, edge); }
    if (c.muster === 'geteilt') { P.fill('M0-260H260V260H0Z', tones(A.slice(0, 3).reverse(), ramp(0, -160, 160, 160)), { a: -45, len: 12, lift: 1.4 }); P.band([[0, -260], [0, 260]], 7, edge); }
    if (c.muster === 'sparren') { P.fill(`M-260 ${y + 150}L0 ${y - 70}L260 ${y + 150}V${y + 232}L0 ${y + 12}L-260 ${y + 232}Z`, tones(A.slice(0, 3), ramp(0, y + 200, 0, y - 60)), { a: 90, lift: 1.4 }); for (const k of [-70, 12]) P.band([[-260, y + k + 220], [0, y + k], [260, y + k + 220]], 7, edge); }
    if (c.muster === 'kreuz') { for (const q of [0, 90]) P.with({ y, r: q }, () => { P.fill('M-300-34H300V34H-300Z', tones(A.slice(0, 3), ramp(-220, 0, 220, 0)), { a: 90, lift: 1.4 }); }); for (const q of [0, 90, 180, 270]) P.with({ y, r: q }, () => P.band([[34, -320], [34, -34], [320, -34]], 6, edge)); }
  };
  const name = c.name.toUpperCase().replace(/ß/g, 'SS'), motto = c.motto.toUpperCase().replace(/ß/g, 'SS'), bar = (y0, y1) => { P.fill(`M-260 ${y0}H260V${y1}H-260Z`, g0, { a: 0, len: 12, lift: 2 }); P.band([[-260, y0 < 0 ? y1 : y0], [260, y0 < 0 ? y1 : y0]], 7, edge); };

  if (c.form === 'rund') {
    P.clip(ring(164), field); textRing(P, 164, g0, edge); P.band(ring(225), 4, edge, { puff: 2 });
    motiv(P, c.motiv, F.at);
    // Zwischen beiden Schriftzügen bleibt links und rechts Platz für einen Stern.
    const arc = (R, w) => R * w * D; P.text(name, { arc: 196, size: fit(name, 36, arc(196, motto ? 146 : 190)), color: thread }); if (motto) P.text(motto, { arc: 196, under: true, size: fit(motto, 31, arc(196, 146), { track: .2 }), color: second, track: .2 });
    for (const s of [-1, 1]) star(P, s * 194, motto ? 2 : 60, 14, [edge, mix(edge, '#1a1206', .35)]);
    P.merrow(F.out, BW, r); return P;
  }
  P.clip(F.out, () => {
    field();
    if (c.form === 'spitz') { P.fill('M-260-260H260V-136Q0-160-260-136Z', g0, { a: 0, len: 12, lift: 2 }); P.band('M-260-138Q0-162 260-138', 7, edge); }
    if (c.form === 'tafel') { bar(-260, -142); if (motto) bar(142, 260); }
    if (c.form === 'sechseck') { bar(-260, -146); if (motto) bar(146, 260); }
  });
  motiv(P, c.motiv, { ...F.at, ...(!motto && (c.form === 'tafel' || c.form === 'sechseck') && { y: 36, s: F.at.s * 1.12 }) });
  if (c.form === 'schild') {
    const tab = 'M-168-236Q0-256 168-236Q184-234 184-218V-196Q184-180 168-182Q0-202-168-182Q-184-180-184-196V-218Q-184-234-168-236Z';
    P.merrow(F.out, BW, r); P.twill(tab, g0); P.fill(tab, g0, { a: 0 }); P.text(name, { arc: 1300, y: 1300 - 220, size: fit(name, 28, 312), color: thread, track: .22 }); P.merrow(tab, 15, r, { pitch: 5 });
    if (motto) scroll(P, 172, 150, 42, 14, motto, { size: fit(motto, 25, 262, { track: .2 }), arc: 900, track: .2 });
  } else if (c.form === 'spitz') {
    P.text(name, { arc: 1300, y: 1300 - 190, size: fit(name, 46, 400), color: thread, w: .2 }); P.merrow(F.out, BW, r);
    if (motto) scroll(P, 136, 150, 42, 14, motto, { size: fit(motto, 25, 262, { track: .2 }), arc: 900, track: .2 });
  } else {
    const six = c.form === 'sechseck', y = six ? 181 : 179; P.text(name, { y: -y, size: fit(name, six ? 40 : 42, six ? 256 : 356), color: thread, w: .2 });
    if (motto) P.text(motto, { y, size: fit(motto, 34, six ? 262 : 396, { track: .2 }), color: second, w: .2, track: .2 }); P.merrow(F.out, BW, r);
  }
  return P;
}
