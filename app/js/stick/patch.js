// Stickt einen eigenen Patch aus seinem Entwurf (Aufbau siehe ../patch.js): Stoff und Muster, Schriftfeld, Motive und Texte, Rand.
import { Patch, hex, mix, polyPath, radial, ramp, ring, rng, rounded, tones } from './engine.js';
import { BW, D, INK, star } from './motive.js';
import { FORMEN, bogenstreifen } from './formen.js';
import { TIERE } from './tiere.js';
import { GERAET } from './geraet.js';
import { ZEICHEN } from './zeichen.js';
import { MASS } from './mass.js';
import { BOGEN, SCHRIFT, abstand, breite } from './buchstaben.js';

export const MOTIVE = { ...TIERE, ...GERAET, ...ZEICHEN };
/** Ein Motiv mittig und in einheitlicher Größe sticken */
export const motiv = (P, id) => { const [x, y, k] = MASS[id]; P.with({ x: -x * k, y: -y * k, s: k }, () => MOTIVE[id](P)); };

// ---------------------------------------------------------------- Farben
const hell = c => { const [r, g, b] = hex(c); return r * .3 + g * .55 + b * .15; };
/** Garnreihe von dunkel nach hell rund um eine Farbe. Helle Stoffe werden nach unten weniger dunkel, sonst wirken sie schmutzig. */
const reihe = c => { const k = 1 - .55 * Math.min(1, hell(c) * 1.6); return [mix(c, '#05070a', .48 * k), mix(c, '#05070a', .25 * k), c, mix(c, '#f2ecdc', .14 + .1 * (1 - k))]; };
/** Farbe der Zierkanten: der Rand, etwas heller */
const kante = c => mix(c.rand, '#f6ecd2', .3);

// ---------------------------------------------------------------- Muster auf dem Stoff. s = Garnreihe des Stoffs, a = Garnreihe der zweiten Farbe, k = Zierkante
const ALL = 'M-260-260H260V260H-260Z';
const flaeche = (P, s) => P.fill(ALL, tones(s, ramp(-160, 210, 130, -190)), { a: 45, len: 13 });
const lage = (P, d, a, r, o = {}) => P.fill(d, tones(a, ramp(...r)), { len: 12, lift: 1.4, ...o });
const nimm = (list, R) => list[R() * list.length | 0];
/** Weiches Rauschen 0..1, Flecken etwa g Einheiten groß */
const rauschen = (seed, g) => { const R = rng(seed), n = 32, v = Array.from({ length: n * n }, () => R()), at = (i, j) => v[(j & 31) * n + (i & 31)], w = t => t * t * (3 - 2 * t); return (x, y) => { const a = x / g + 64, b = y / g + 64, i = Math.floor(a), j = Math.floor(b), u = w(a - i), q = w(b - j); return (at(i, j) * (1 - u) + at(i + 1, j) * u) * (1 - q) + (at(i, j + 1) * (1 - u) + at(i + 1, j + 1) * u) * q; }; };
const grat = (R, y, h, n) => { const p = [[-270, 270]]; for (let i = 0; i <= n; i++) p.push([-270 + 540 * i / n, y - (i % 2 ? h * (.55 + R() * .6) : h * R() * .3)]); p.push([270, 270]); return p; };

export const MUSTER = {
  stoff: () => {},
  gestickt: (P, s) => flaeche(P, s),
  balken: (P, s, a, k) => { flaeche(P, s); lage(P, 'M-260 104L260-122V-22L-260 204Z', a.slice(0, 3), [-200, 0, 200, 0], { a: 67 }); P.band([[-260, 104], [260, -122]], 7, k); P.band([[-260, 204], [260, -22]], 7, k); },
  geteilt: (P, s, a, k) => { flaeche(P, s); lage(P, 'M0-260H260V260H0Z', a.slice(0, 3).reverse(), [0, -160, 160, 160], { a: -45 }); P.band([[0, -260], [0, 260]], 7, k); },
  halb: (P, s, a, k) => { flaeche(P, s); lage(P, 'M-260 0H260V260H-260Z', a.slice(0, 3).reverse(), [-160, 0, 160, 200], { a: -45 }); P.band([[-260, 0], [260, 0]], 7, k); },
  schraeg: (P, s, a, k) => { flaeche(P, s); lage(P, 'M-260-260L260 260H-260Z', a.slice(0, 3), [60, 200, -200, -60], { a: -45 }); P.band([[-260, -260], [260, 260]], 7, k); },
  sparren: (P, s, a, k) => { flaeche(P, s); lage(P, 'M-260 152L0-68L260 152V240L0 20L-260 240Z', a.slice(0, 3), [0, 210, 0, -60], { a: 90 }); for (const y of [-68, 20]) P.band([[-260, y + 220], [0, y], [260, y + 220]], 7, k); },
  kreuz: (P, s, a, k) => { flaeche(P, s); for (const r of [0, 90]) P.with({ r }, () => lage(P, 'M-300-34H300V34H-300Z', a.slice(0, 3), [-220, 0, 220, 0], { a: 90 })); for (const r of [0, 90, 180, 270]) P.with({ r }, () => P.band([[34, -320], [34, -34], [320, -34]], 6, k)); },
  andreas: (P, s, a, k) => P.with({}, () => { flaeche(P, s); for (const r of [45, 135]) P.with({ r }, () => lage(P, 'M-380-32H380V32H-380Z', a.slice(0, 3), [-260, 0, 260, 0], { a: 90 })); for (const r of [45, 135, 225, 315]) P.with({ r }, () => P.band([[32, -400], [32, -32], [400, -32]], 6, k)); }),
  strahlen: (P, s, a) => P.fill(ALL, (x, y, R) => nimm(Math.floor((Math.atan2(x, 250 - y) / D + 200) / 9.5) & 1 ? a.slice(1) : [s[0], s[1], s[1], s[2]], R), { a: 90, len: 11 }),
  sonne: (P, s, a) => P.fill(ALL, (x, y, R) => nimm(Math.floor((Math.atan2(x, -y) / D + 367.5) / 15) & 1 ? a.slice(1) : [s[0], s[1], s[1], s[2]], R), { polar: {}, len: 12 }),
  ringe: (P, s, a) => P.fill(ALL, (x, y, R) => nimm(Math.floor(Math.hypot(x, y) / 40) & 1 ? a.slice(1) : s.slice(1), R), { polar: { around: true }, len: 12 }),
  bahnen: (P, s, a) => { for (let i = 0; i < 7; i++) lage(P, `M${-245 + i * 70}-260h70V260h-70Z`, i & 1 ? a.slice(1) : s.slice(1), [0, 220, 0, -200], { a: 0, lift: 2 }); },
  schach: (P, s, a) => { for (let j = -5; j < 5; j++) for (let i = -5; i < 5; i++) lage(P, `M${i * 52} ${j * 52}h52v52h-52Z`, (i + j) & 1 ? a.slice(1) : s.slice(1), [200, 200, -200, -200], { a: (i + j) & 1 ? 0 : 90, len: 9, lift: 2 }); },
  horizont: (P, s, a) => { P.fill(ALL, tones([...s, mix(s[3], '#f2ecdc', .3)], ramp(0, -240, 0, 90)), { a: 0, len: 13 }); lage(P, 'M-270 82C-170 52-90 92 10 74S190 54 270 80V270H-270Z', a.slice(1).reverse(), [0, 60, 0, 190], { a: 6 }); lage(P, 'M-270 142C-180 122-60 160 50 134S210 128 270 144V270H-270Z', a.slice(0, 3).reverse(), [0, 120, 0, 240], { a: -5 }); },
  berge: (P, s, a) => {
    const R = rng(12), fern = s.map((c, i) => mix(c, a[i], .5)); P.fill(ALL, tones([s[1], s[2], s[3], mix(s[3], '#f2ecdc', .3)], ramp(0, -240, 0, 60)), { a: 0, len: 13 });
    for (const [y, h, n, c] of [[58, 128, 8, fern], [112, 118, 6, a]]) { const g = grat(R, y, h, n), d = polyPath(g); P.fill(d, INK, { grow: 1.6, lift: .8 }); lage(P, d, c, [60, y + 70, -40, y - h], { a: 62 }); for (let i = 2; i < g.length - 1; i += 2) { const [x, v] = g[i], [x1, v1] = g[i + 1] || [x + 40, v + 60]; lage(P, polyPath([[x, v], [x1, v1], [x1 - 6, 270], [x + (x1 - x) * .25, 270], [x + (x1 - x) * .3, v + (v1 - v) * .6]]), c.slice(0, 2), [x1, v1, x, v], { a: 118, lift: .8 }); } }
  },
  wellen: (P, s, a) => {
    P.fill(ALL, tones([s[1], s[2], s[3]], ramp(0, -240, 0, 40)), { a: 0, len: 13 });
    for (let j = 0; j < 5; j++) { const y = 26 + j * 46, w = 74, x0 = -300 + (j & 1 ? 37 : 0); let d = `M${x0} ${y}`; for (let x = x0; x < 270; x += w) d += `Q${x + w * .3} ${y + 26} ${x + w * .62} ${y + 6}Q${x + w * .86} ${y - 12} ${x + w * .84} ${y - 20}Q${x + w * .98} ${y - 14} ${x + w} ${y}`; const c = a.map(v => mix(v, INK, j * .07)); P.fill(d + 'V270H-300Z', INK, { grow: 1.8, lift: 1 }); lage(P, d + 'V270H-300Z', c, [0, y + 60, 0, y - 20], { a: 4 }); P.band(d, 5, mix(a[3], '#f7f4ea', .45), { puff: 3 }); }
  },
  sterne: (P, s, a) => { const R = rng(41); flaeche(P, s); for (let i = 0; i < 64; i++) { const x = -238 + (i % 8) * 68 + (R() - .5) * 56, y = -238 + (i / 8 | 0) * 68 + (R() - .5) * 56, k = R(); if (k > .74) star(P, x, y, 11 + R() * 9, [a[3], a[2]]); else P.satin(ring(2.2 + 2.6 * k, x, y), a[3], { a: 0, puff: 3, lift: .8 }); } },
  tarn: (P, s, a) => { const f1 = rauschen(23, 74), f2 = rauschen(5, 62), f3 = rauschen(77, 50), dk = [mix(s[0], '#0b0d0a', .55), mix(s[0], '#0b0d0a', .35)], li = [mix(s[3], a[3], .35), mix(s[3], '#e9e0c2', .35)]; P.fill(ALL, (x, y, R) => { const q = y * 1.35; return nimm(f3(x * .8, q) > .66 ? dk : f1(x, q) > .56 ? a.slice(1, 3) : f2(x, q) > .64 ? li : s.slice(1, 3), R); }, { a: 18, len: 9 }); },
  tiger: (P, s, a) => { const R = rng(9); flaeche(P, s.slice(1)); for (let j = 0; j < 11; j++) for (const l of [-1, 1]) { const y = -236 + j * 47 + (l > 0 ? 22 : 0) + (R() - .5) * 14, t = 150 + R() * 120, h = 9 + R() * 8, b = 16 + R() * 22; lage(P, `M${l * 262} ${y - h}C${l * 190} ${y - h - b} ${l * (262 - t * .7)} ${y + b * .4} ${l * (262 - t)} ${y + b * .2}C${l * (262 - t * .6)} ${y + b * .9} ${l * 200} ${y + h - b * .2} ${l * 262} ${y + h}Z`, a.slice(0, 3), [l * 262, y, l * (262 - t), y], { a: 90, satin: true, puff: 3 }); } },
};

// ---------------------------------------------------------------- Stoff, Schriftfeld und Rand
function grund(P, c, F) {
  const s = reihe(c.grund), k = kante(c), f = c.feldfarbe;
  P.twill(F.d, c.grund);
  P.clip(F.d, () => {
    MUSTER[c.muster](P, s, reihe(c.zweit), k);
    if (c.feld === 'linie') P.band(F.innen(23), 4.5, k, { puff: 3 });
    if (c.feld === 'ring') { const i = F.innen(F.ring || 74); P.fill(F.d + i, f, { polar: { around: true }, len: 12, lift: 2 }); P.band(i, 7, k, { puff: 4, slant: .3 }); }
    for (const [an, y0, y1] of [['oben', -262, F.yo], ['unten', F.yu, 262]]) if (c.feld === an || c.feld === 'beide') { const y = y0 < -261 ? y1 : y0; P.fill(`M-262 ${y0}H262V${y1}H-262Z`, f, { a: 0, len: 12, lift: 2 }); P.band([[-262, y], [262, y]], 7, k); }
  });
}
const rand = (P, c, F) => { if (c.saum === 'kettel') P.merrow(F.d, BW, c.rand); else if (c.saum === 'satin') P.band(F.d, 14, c.rand, { puff: 7, slant: .12, lift: 2.4 }); else P.band(F.d, 5, c.rand, { puff: 2, lift: 1.6 }); };

// ---------------------------------------------------------------- Schrift
function text(P, t) {
  const size = SCHRIFT * t.s, track = abstand(t.hinter), w = breite(t.text, size, track), h = size * (t.hinter === 'band' ? 1.72 : 1.8), hw = w / 2 + size * (t.hinter === 'band' ? .62 : .58);
  const unten = t.bogen < 0, R = t.bogen ? Math.max(BOGEN / Math.abs(t.bogen), h * .7, t.hinter === 'ohne' || t.hinter === 'kontur' ? 0 : hw / 2.9) : 0, bow = R ? { arc: R, under: unten, y: unten ? -R : R } : {};
  // Punkt auf dem Streifen: u entlang der Schrift, v nach unten
  const q = (u, v) => { if (!R) return [u, v]; const a = u / R, r = unten ? R + v : R - v; return [r * Math.sin(a), unten ? r * Math.cos(a) - R : R - r * Math.cos(a)]; };
  const kantig = (...p) => polyPath(p.map(([u, v]) => q(u, v)));
  if (t.hinter === 'streifen') {
    const d = R ? bogenstreifen(R + h / 2, Math.max(4, R - h / 2), hw / R / D, R, Math.min(7, h * .16), unten) : rounded([[-hw, -h / 2], [hw, -h / 2], [hw, h / 2], [-hw, h / 2]], Math.min(7, h * .16));
    P.fill(d, INK, { grow: 6, lift: 1.4 }); P.fill(d, t.band, { a: 0, len: 12, lift: 2.4, grow: 1 });
    P.text(t.text, { size, color: t.farbe, w: .19, track, ...bow }); P.merrow(d, Math.max(8, Math.min(13, size * .34)), t.kante, { pitch: 5, puff: 9 }); return;
  }
  if (t.hinter === 'band') {
    const [dk, md, c, li] = reihe(t.band), e = size * .95, tief = h * .3;
    P.mirror(() => {
      const ende = kantig([hw - e * .62, -h / 2 + tief], [hw + e, -h / 2 + tief * .8], [hw + e * .52, tief], [hw + e, h / 2 + tief * 1.05], [hw - e * .62, h / 2 + tief]);
      P.fill(ende, INK, { grow: 2.8, lift: 1 }); P.fill(ende, tones([dk, md, c], ramp(...q(hw - e * .5, 0), ...q(hw + e, 0))), { a: 88, lift: 1.4, len: 9 });
      const falte = kantig([hw - e * .62, h / 2 - 2], [hw + 1, h / 2 - 2], [hw - e * .62, h / 2 + tief]); P.fill(falte, mix(t.band, '#05070a', .7), { a: 90, lift: 1 });
    });
    const o = [], l = [], n = 28; for (let i = 0; i <= n; i++) { const u = -hw + 2 * hw * i / n; o.push([u, -h / 2]); l.unshift([u, h / 2]); } const d = kantig(...o, ...l);
    P.fill(d, INK, { grow: 2.8, lift: 2 }); P.fill(d, tones([md, c, li], x => 1.05 - .8 * Math.abs(x / hw) ** 2.4), { a: 90, len: 9, lift: 2.4 });
    P.text(t.text, { size, color: t.farbe, w: .19, track, puff: 3, lift: 1.4, ...bow, y: (bow.y || 0) + .5 }); return;
  }
  P.text(t.text, { size, color: t.farbe, w: .2, track, ...bow, ...(t.hinter === 'kontur' && { edge: t.band, edgeW: Math.max(4, size * .15) }) });
}

// ---------------------------------------------------------------- Teile
export function teil(P, t) {
  const zeichne = () => P.with({ x: t.x, y: t.y, r: t.r, ...(t.motiv && { s: t.s, fx: t.flip }) }, () => (t.motiv ? P.dyed(t.farbe, () => motiv(P, t.motiv)) : text(P, t)));
  if (t.paar) P.mirror(zeichne); else zeichne();
}

/** Ganzen Patch sticken. pause() wird zwischen den Schritten abgewartet, damit ein neuer Auftrag den alten ablösen kann. */
export async function stickePatch(c, pause = async () => {}) {
  const P = new Patch(601), F = FORMEN[c.form], feld = P.mask(F.d);
  grund(P, c, F); await pause();
  for (const t of c.teile) if (!t.vorn) { P.clip(feld, () => teil(P, t)); await pause(); }
  rand(P, c, F); await pause();
  for (const t of c.teile) if (t.vorn) { teil(P, t); await pause(); }
  return P;
}
/** Eine einzelne Lage auf durchsichtigem Grund, zum Verschieben im Editor: { grund }, { rand } (jeweils ein Entwurf) oder { teil } */
export function stickeLage(x) {
  const P = new Patch(601);
  if (x.grund) grund(P, x.grund, FORMEN[x.grund.form]); else if (x.rand) rand(P, x.rand, FORMEN[x.rand.form]); else teil(P, x.teil);
  return P;
}
