// Motive der Patch-Werkstatt, Teil 2: Flugzeuge, Gerät und Waffen. Jedes Motiv liegt mittig und ist etwa 230 Einheiten breit.
import { tones, ramp, radial, ring, rounded, polyPath } from './engine.js';
import { D, INK, LIGHT, MOTIVE, bolt, feather, star, sword } from './motive.js';
import { Mesh, bomb, propPlane, utilityHeli } from './model3d.js';
import { BODY, HALF, outline } from '../symbols.js';
import { F, teil } from './bau.js';

const alt = id => P => P.with(MOTIVE[id][2], () => MOTIVE[id][1](P));
const pol = (r, a) => [r * Math.sin(a * D), -r * Math.cos(a * D)];
const ellipse = (x, y, rx, ry) => `M${x} ${y - ry}A${rx} ${ry} 0 1 1 ${x - .01} ${y - ry}Z`;

// ---------------------------------------------------------------- Flugzeuge von oben, Nase nach oben
const GRAU = ['#3b454b', '#616c73', '#89949a', '#b1babd', '#d6dbd9'], SAND = ['#4b3c24', '#75603b', '#a08a5a', '#c9b586', '#e4d5ac'], GRUEN = ['#1f2617', '#36412a', '#525e3c', '#737f55', '#9aa376'];
const vonoben = (form, c = GRAU, o = {}) => P => P.with({ s: o.s || 1.3, y: o.y || 0 }, () => {
  const h = HALF[form], [b, [cy, rx, ry], ln] = BODY[form], rumpf = outline(b), halb = 'M' + h.map(p => p.join(' ')).join('L') + 'Z';
  if (o.feuer) P.mirror(() => { for (const x of o.feuer) { teil(P, `M${x - 5} ${h.at(-1)[1] - 4}C${x - 7} ${h.at(-1)[1] + 14} ${x - 2} ${h.at(-1)[1] + 22} ${x} ${h.at(-1)[1] + 36} ${x + 2} ${h.at(-1)[1] + 22} ${x + 7} ${h.at(-1)[1] + 14} ${x + 5} ${h.at(-1)[1] - 4}Z`, F.glut.slice(1), { ink: 2, a: 0, r: [0, h.at(-1)[1] + 34, 0, h.at(-1)[1]] }); } });
  P.fill(outline(h), INK, { grow: 3, lift: 1.4 }); P.mirror(k => { P.fill(halb, tones(k > 0 ? c.slice(0, -1) : c.slice(1), ramp(70, 46, 4, -30)), { a: o.a ?? 22, len: 7, lift: 1.4 }); });
  P.mirror(() => { for (const s of ln.match(/M[^M]*/g)) P.run(s, '#23292d', { w: 1.9 }); if (o.waffen) for (const [x, y, l] of o.waffen) { teil(P, `M${x - 1.8} ${y}L${x} ${y - l} ${x + 1.8} ${y}V${y + l * .6}H${x - 1.8}Z`, F.weiss, { ink: 1.6, a: 0 }); } });
  P.fill(rumpf, INK, { grow: 1.5, lift: .7 }); P.satin(rumpf, tones(c, x => .62 - x / 24), { a: 6, puff: 6, lift: 1.4 });
  if (o.duesen) P.mirror(() => { for (const x of o.duesen) teil(P, `M${x - 4.6} ${h.at(-1)[1] - 13}H${x + 4.6}L${x + 3.4} ${h.at(-1)[1] + 1}H${x - 3.4}Z`, ['#141618', '#2c3033', '#5b5f60'], { ink: 1.6, a: 0 }); });
  P.fill(ellipse(0, cy, rx, ry), INK, { grow: 1.8, lift: .8 }); P.satin(ellipse(0, cy, rx, ry), tones(F.glas, ramp(4, cy + ry, -3, cy - ry)), { a: 0, puff: 4, gloss: 1.6 }); if (ry > 8) P.run([[-rx, cy + 1], [rx, cy + 1]], '#8b959b', { w: 1.7 });
  if (o.prop) { teil(P, `M-34 ${h[0][1] - 3}Q0 ${h[0][1] - 9} 34 ${h[0][1] - 3} 0 ${h[0][1] + 3}-34 ${h[0][1] - 3}Z`, ['#17191b', '#3a3e41', '#6d7272'], { ink: 1.6, a: 90 }); P.satin(ring(4, 0, h[0][1] - 3), '#b23a2c', { a: 0, puff: 4 }); }
  if (o.kreise) P.mirror(() => { for (const [x, y, r] of o.kreise) { P.fill(ring(r, x, y), '#1d3260', { a: 0, lift: .9 }); star(P, x, y, r * .86, ['#f3f0e4', '#d4d3c8']); } });
});

// ---------------------------------------------------------------- Modelle
const rakete = () => {
  const m = new Mesh(), t = ['#5b6368', '#8d969a', '#bcc3c3', '#e0e2dc', '#f4f3ea'];
  m.part('flosse', { tones: ['#3a4247', '#626d73', '#929da1', '#c3c9c7'], dir: [0, 1, 0] }).part('rumpf', { tones: t, dir: [1, 0, 0], satin: true, puff: 5 }).part('ring', { tones: ['#7a5a13', '#b98a22', '#e4bd4e'], dir: [1, 0, 0], satin: true }).part('rot', { tones: F.rot, dir: [1, 0, 0], satin: true }).part('kopf', { tones: ['#121518', '#2d3338', '#59636a', '#a5afb2'], dir: [1, 0, 0], satin: true, gloss: 1.5 }).part('duese', { tones: ['#0c0d0f', '#26292b', '#55595a'], dir: [1, 0, 0] });
  m.loft('kopf', [[112, .5, .5, 0], [109, 3.4, 3.4, 0], [103, 6, 6, 0], [94, 7.6, 7.6, 0]]); m.loft('rumpf', [[94, 7.8, 7.8, 0], [58, 7.8, 7.8, 0]]); m.loft('ring', [[58, 8, 8, 0], [51, 8, 8, 0]]); m.loft('rumpf', [[51, 7.8, 7.8, 0], [-20, 7.8, 7.8, 0]]); m.loft('rot', [[-20, 8, 8, 0], [-28, 8, 8, 0]]); m.loft('rumpf', [[-28, 7.8, 7.8, 0], [-96, 7.8, 7.8, 0]]); m.loft('duese', [[-96, 7, 7, 0], [-102, 5.6, 5.6, 0]]);
  for (let i = 0; i < 4; i++) { const a = (45 + i * 90) * D, c = Math.cos(a), s = Math.sin(a), q = (r, y, w = .7) => [c * r, y, s * r, w]; m.plate('flosse', [q(7, 86), q(25, 72, .4), q(25, 66, .4), q(7, 66)]); m.plate('flosse', [q(7, -58), q(36, -84, .5), q(36, -98, .5), q(7, -98)]); }
  m.line([[-6, 20, 5.4], [0, 20, 8.2], [6, 20, 5.4]], '#4a5257', 1.8); return m;
};
const doppeldecker = t => {
  const m = new Mesh(), holz = ['#3a2211', '#6b431f', '#a4713a', '#cfa264'], ln = '#2a0d0b';
  m.part('unten', { tones: t, dir: [1, 0, 0], len: 7, add: -.05 }).part('strebe', { tones: ['#1b1510', '#4a3a28', '#8a7350'], dir: [0, 0, 1] }).part('rumpf', { tones: t, dir: [1, 0, 0], len: 6 }).part('haube', { tones: ['#1b1d1f', '#43484b', '#7e8586', '#bfc4c0'], dir: [1, 0, 0], satin: true }).part('leit', { tones: t, dir: [1, 0, 0] }).part('ruder', { tones: ['#8f9490', '#c2c4bc', '#ebe9de'], dir: [0, .3, 1] }).part('oben', { tones: t, dir: [1, 0, 0], len: 7 }).part('blatt', { tones: holz, dir: [1, 0, 0] }).part('rad', { tones: ['#0c0d0e', '#26292b', '#4d5254'], dir: [0, 0, 1] }).part('pilot', { tones: F.leder, dir: [1, 0, 0] });
  m.loft('haube', [[60, 8, 8, 0], [58, 11, 11, 0], [46, 11.6, 11.6, 0]]); m.loft('rumpf', [[46, 10.4, 11, 0, 2.4], [16, 9.6, 11.4, 0, 2.6], [-20, 6.6, 8.4, 1, 2.6], [-66, 2, 4, 2.4, 2.4]]); m.loft('pilot', [[6, .6, .6, 13], [3, 4.2, 4.6, 14.6], [-3, 4.4, 5, 14.8], [-7, .6, .6, 13]]);
  m.both(() => { m.plate('unten', [[6, 24, -8, 1.8], [70, 20, -5, .7], [76, 12, -4.6, .5], [74, 0, -4.8, .5], [68, -4, -5, .7], [6, -4, -8, 1.8]]); m.plate('oben', [[0, 42, 26, 1.8], [80, 38, 28, .7], [88, 28, 28.4, .5], [86, 16, 28.2, .5], [78, 12, 28, .7], [0, 14, 26, 1.8]]);
    for (const [y0, y1] of [[18, 34], [2, 18]]) m.rod('strebe', [58, y0, -5], [60, y1, 27], 1.1); for (const [y0, y1] of [[22, 32], [6, 18]]) m.rod('strebe', [8, y0, 8], [14, y1, 26], 1); m.plate('leit', [[2, -50, 3.6, .9], [27, -58, 3.6, .4], [29, -66, 3.6, .4], [22, -72, 3.6, .4], [2, -70, 3.6, .8]]); m.rod('strebe', [8, 26, -9], [16, 28, -25], 1.2); m.rod('rad', [14.6, 28, -26], [18.4, 28, -26], 8.4, 8.4, 20); m.line([[40, 39, 28.6], [40, 13, 28.4]], ln, 1.6); m.line([[84, 18, 28.8], [30, 17, 28.2]], ln, 1.6); });
  m.plate('ruder', [[0, -54, 5, .9], [0, -60, 22, .4], [0, -72, 25, .4], [0, -80, 16, .4], [0, -78, 2, .8]]);
  for (let i = 0; i < 2; i++) { const a = (28 + i * 180) * D, c = Math.cos(a), s = Math.sin(a), q = (r, w) => [c * r - s * w, 62, s * r + c * w, .6]; m.plate('blatt', [q(1, 2), q(18, 4), q(34, 2.6), q(35, -2), q(18, -3.2), q(1, -2)]); } m.loft('haube', [[66, .4, .4, 0], [63, 3, 3, 0], [60, 4, 4, 0]]); return m;
};

// ---------------------------------------------------------------- Gerät
const propeller = P => {
  for (let i = 0; i < 3; i++) P.with({ r: i * 120 }, () => {
    const d = 'M-9-8C-13-30-19-60-17-88-15-112-6-124 3-124 13-122 16-100 14-78 12-50 9-28 9-8Z', h = 'M0-8C1-40 1-86 3-124 13-122 16-100 14-78 12-50 9-28 9-8Z'; P.fill(d, INK, { grow: 3.4, lift: 1.6 }); P.satin(d, tones(['#5a6469', '#8b959a', '#bcc3c3', '#e2e4de'], ramp(2, -10, -16, -110)), { a: 24, puff: 5, lift: 1.6 }); P.satin(h, tones(['#23292d', '#434c51', '#69747a'], ramp(16, -20, 4, -110)), { a: -20, puff: 4, lift: .9 });
    P.clip(d, () => P.fill('M-30-126H30V-105H-30Z', (x, y, r) => (x > 1 ? ['#a8741a', '#bd8620'] : ['#e6b52e', '#f3cc50'])[r() * 2 | 0], { satin: true, a: 0, puff: 3, lift: 1 }));
  });
  P.fill(ring(25), INK, { grow: 3.4, lift: 2 }); P.fill(ring(25), tones(F.rot.concat('#e39079'), radial(-7, -8, 36, 0)), { polar: { around: true }, len: 7, lift: 2.4 }); P.fill(ring(9), INK, { grow: 1.6, lift: 1 }); P.fill(ring(9), tones(F.stahl, radial(-3, -3, 13, 0)), { polar: { around: true }, len: 5, lift: 1.6 }); for (let i = 0; i < 6; i++) P.satin(ring(2.4, ...pol(17, i * 60 + 30)), '#e3dccb', { a: 0, puff: 3 });
};
const triebwerk = P => {
  P.fill(ring(120), INK, { grow: 3.4, lift: 1.8 }); P.fill(ring(120), '#07090b', { a: 0 }); P.band(ring(107), 25, tones(F.stahl, (x, y) => .52 - (x + y) / 330 + .22 * Math.sin(Math.atan2(y, x) * 4)), { puff: 8, slant: .1 }); P.band(ring(94), 4, '#0b0e10', { puff: 0 });
  for (let i = 0; i < 20; i++) P.with({ r: i * 18 }, () => { const d = 'M-2-26C-8-46-5-70 8-93L22-89C12-68 7-46 9-24Z'; P.fill(d, INK, { grow: 1.6, lift: .6 }); P.satin(d, tones(['#1f262b', '#47525a', '#7b8990', '#b5bfc2', '#e0e4e1'], ramp(12, -30, -4, -84)), { a: 26, puff: 4, lift: 1.4 }); });
  P.fill(ring(29), INK, { grow: 2.6, lift: 1.8 }); P.fill(ring(29), tones(['#14181b', '#2b3237', '#4c575e', '#839097'], radial(-9, -10, 42, 0)), { polar: { around: true }, len: 7, lift: 2.4 }); const sp = []; for (let i = 0; i <= 60; i++) sp.push(pol(2 + 23 * i / 60, i * 8.4 - 40)); P.band(sp, u => 2.4 + 3.4 * u, '#efece0', { puff: 3 });
};
const fallschirm = P => P.with({ y: 2 }, () => {
  const n = 7, top = [0, -116], q = i => [-104 + 208 * i / n, -26 + 14 * Math.cos((i / n - .5) * 3.1) - 8], farben = [F.orange, F.weiss];
  for (let i = 0; i <= n; i++) { const [x, y] = q(i); P.run([[x, y + 4], [x < 0 ? -9 : 9, 70]], '#1d2226', { w: 4 }); P.run([[x, y + 4], [x < 0 ? -9 : 9, 70]], '#d6d1bd', { w: 1.9 }); }
  const rand = i => `Q${(q(i)[0] + q(i + 1)[0]) / 2} ${(q(i)[1] + q(i + 1)[1]) / 2 - 11} ${q(i + 1)[0]} ${q(i + 1)[1]}`; const all = `M${q(0)}C-112-74-64-116 0-116S112-74 ${q(n)}` + Array.from({ length: n }, (_, i) => { const k = n - 1 - i; return `Q${(q(k)[0] + q(k + 1)[0]) / 2} ${(q(k)[1] + q(k + 1)[1]) / 2 - 11} ${q(k)[0]} ${q(k)[1]}`; }).join('') + 'Z'; P.fill(all, INK, { grow: 3.6, lift: 1.8 });
  for (let i = 0; i < n; i++) { const a = q(i), b = q(i + 1), k = x => `C${x * 1.06} ${-78} ${x * .62} ${-112} ${top}`, kr = x => `C${x * .62} ${-112} ${x * 1.06} ${-78}`; const d = `M${a}${k(a[0])}${kr(b[0])} ${b}Q${(a[0] + b[0]) / 2} ${(a[1] + b[1]) / 2 - 11} ${a}Z`; P.fill(d, tones(farben[i & 1], (x, y) => .95 - Math.abs(i - 2.6) * .13 - (y + 112) / 330), { a: 74 - i * 25, len: 9, lift: 1.5 }); if (i) P.run(`M${a}${k(a[0])}`, '#2a1509', { w: 2 }); }
  // Pilot am Gurt
  const o = F.oliv.slice(1, 5); P.mirror(() => { teil(P, 'M7 78L12 66 17 68 15 84Z', o, { ink: 2 }); teil(P, 'M1 98L11 97 13 118 5 122 3 110Z', o, { ink: 2 }); teil(P, 'M4 119L14 116 17 123 5 126Z', F.schwarz, { ink: 1.6 }); }); teil(P, 'M-11 78Q0 73 11 78L12 101H-12Z', o, { ink: 2.2, satin: false, a: 90 }); P.run([[-6, 77], [-5, 100]], '#c9b98a', { w: 2.4 }); P.run([[6, 77], [5, 100]], '#c9b98a', { w: 2.4 }); P.fill(ring(8.4, 0, 67), INK, { grow: 2, lift: 1 }); P.fill(ring(8.4, 0, 67), tones(F.weiss, radial(-3, 64, 13, 0)), { a: 0, len: 5, lift: 1.4 }); P.satin('M-7 66Q0 63 7 66L6 71Q0 73-6 71Z', '#16202a', { a: 90, puff: 2 });
});
const traeger = P => P.with({ y: 4 }, () => {
  const g = ['#20282d', '#3a454c', '#5a676f', '#7e8c93', '#a7b2b5'];
  teil(P, 'M18-14V-44H26V-62H32V-84H36V-62H42V-48H54V-14Z', g, { ink: 3.2, satin: false, a: 90 }); P.run([[34, -84], [34, -104]], INK, { w: 4 }); P.run([[34, -84], [34, -102]], '#7e8c93', { w: 2.4 }); P.run([[24, -72], [46, -72]], '#7e8c93', { w: 2.6 }); teil(P, 'M40-66L58-72 58-58 42-56Z', g.slice(1), { ink: 1.8 }); for (const x of [24, 31, 38, 45]) P.satin(`M${x} -40h4v5h-4z`, '#f0cc6a', { a: 0, puff: 1.5 });
  for (const [x, s] of [[-104, 1], [-72, 1], [-40, 1], [74, 1]]) P.with({ x, y: -16, s }, () => { teil(P, 'M-14 2L-6-3 2-4 6-14 10-14 9-3 13 0 12 3H-13Z', ['#5c686f', '#93a0a5', '#cdd4d3'], { ink: 1.8, a: 90 }); });
  const rumpf = 'M-132-13H128L112 14C104 32 92 44 78 46H-112C-120 34-128 12-132-13Z'; P.fill(rumpf, INK, { grow: 3.6, lift: 1.8 }); P.fill(rumpf, tones(g, ramp(-20, 46, -30, -12)), { a: 2, len: 10, lift: 1.6 }); teil(P, 'M-134-16H132V-9H-133Z', ['#2b3338', '#4d585e', '#7e8c93'], { ink: 0, a: 90 }); P.run([[-122, 6], [116, 6]], '#20282d', { w: 2 }); for (let x = -96; x < 100; x += 22) P.satin(`M${x} 12h9v7h-9z`, '#161c20', { a: 0, puff: 1 }); P.with({ x: 82, y: 3 }, () => P.text('72', { size: 13, w: .2, color: '#e8e6da', puff: 2 }));
  for (const [y, k, c] of [[38, 0, ['#1b3b5c', '#2e5a80', '#5686a3']], [56, 13, ['#142c48', '#20456a', '#3f6f93']]]) { let d = `M-138 ${y + 14}`; for (let i = 0; i < 11; i++) { const x = -138 + i * 25 + (k ? -6 : 0); d += `Q${x + 4} ${y - 6} ${x + 15} ${y - 5} ${x + 13} ${y + 3} ${x + 25} ${y + 8}`; } d += `Q96 ${y + 30} 0 ${y + 31}-96 ${y + 30}-138 ${y + 14}Z`; teil(P, d, c, { ink: 3, satin: false, a: 4, r: [0, y + 26, 0, y - 6] }); for (let i = 0; i < 10; i++) { const x = -132 + i * 25 + (k ? -6 : 0); P.run(`M${x + 1} ${y + 5}Q${x + 5} ${y - 3} ${x + 13} ${y - 2}`, '#dfe8e6', { w: 2.6 }); } }
});
const gatling = P => {
  P.fill(ring(112), INK, { grow: 3.4, lift: 1.8 }); P.fill(ring(112), tones(F.stahl.slice(0, 4), radial(-36, -40, 170, 0)), { polar: { around: true }, len: 10, lift: 1.8 }); P.band(ring(105), 9, tones(F.stahl, ramp(80, 80, -80, -80)), { puff: 6 }); P.band(ring(97), 3, '#0b0e10', { puff: 0 });
  for (let i = 0; i < 7; i++) { const [x, y] = pol(63, i * 360 / 7); P.fill(ring(25, x, y), INK, { grow: 2.6, lift: 1.4 }); P.fill(ring(25, x, y), tones(['#23292d', '#4d575d', '#838e94', '#bfc7c8', '#e6e8e3'], radial(x - 9, y - 10, 38, 0)), { polar: { x, y, around: true }, len: 7, lift: 2.4 }); P.fill(ring(13.5, x, y), '#030405', { grow: 1, a: 0, lift: 1.4 }); P.run(`M${x - 9} ${y + 6}A11 11 0 0 0 ${x + 9} ${y + 6}`, '#7a858b', { w: 2.2 }); }
  P.fill(ring(27), INK, { grow: 2, lift: 1.6 }); P.fill(ring(27), tones(F.stahl, radial(-8, -9, 40, 0)), { polar: { around: true }, len: 7, lift: 2 }); P.satin(polyPath([0, 1, 2, 3, 4, 5].map(i => pol(13, i * 60))), '#14181b', { a: 0, puff: 1 });
};

// ---------------------------------------------------------------- Waffen
const klinge = (P, c0, c1, d, h) => { P.fill(d, INK, { grow: 3.2, lift: 1.8 }); P.satin(d, c0, { a: 28, puff: 4, lift: 1.8 }); P.satin(h, c1, { a: -28, puff: 4, lift: 1 }); };
const stiel = (P, y0, y1, w = 9, c = F.holz) => { P.band([[0, y0], [0, y1]], w + 5, INK, { puff: 0 }); P.band([[0, y0], [0, y1]], w, tones(c, x => .55 - x / 14, .5), { puff: 5 }); };
const speer = P => { stiel(P, -70, 132, 8); klinge(P, '#cdd4d2', '#6f7b82', 'M0-138L15-98 6-66H-6L-15-98Z', 'M0-138L15-98 6-66H0Z'); P.run([[0, -126], [0, -72]], '#39424a', { w: 2 }); P.band([[0, -68], [0, -50]], 12, tones(F.rot, () => .6, .8), { puff: 5 }); for (const [a, l] of [[-26, 34], [26, 34], [-10, 40], [10, 40]]) feather(P, 0, -52, 180 + a, l, 11, tones(F.rot, ramp(0, 0, 0, -l))); };
const dreizack = P => P.with({ y: -2 }, () => {
  stiel(P, -34, 134, 10, F.gold); teil(P, 'M-12 118H12L8 134 0 142-8 134Z', F.gold, { ink: 2.6 }); const zacke = 'M-7-34L-7-92-19-86 0-138 19-86 7-92 7-34Z';
  P.mirror(() => { teil(P, 'M0-22C22-22 40-30 44-52L46-92 34-86 56-134 74-84 61-90 58-48C54-20 32-6 0-6Z', F.gold, { ink: 3.2, satin: true, a: 40, r: [60, -10, 10, -120] }); }); teil(P, zacke, F.gold, { ink: 3.2, a: 20, satin: true, r: [18, -40, -14, -120] }); P.run([[0, -126], [0, -44]], '#6b4d18', { w: 2 }); P.band([[0, -8], [0, 8]], 22, tones(F.gold.slice(1), x => .6 - x / 30), { puff: 6 });
});
const pfeile = P => { for (const r of [-38, 38, 0]) P.with({ r }, () => { stiel(P, -96, 96, 6.4); klinge(P, '#d5dad7', '#76828a', 'M0-140L15-96 0-104-15-96Z', 'M0-140L15-96 0-104Z'); for (const [y, l] of [[60, 34], [74, 34], [88, 34]]) for (const s of [-1, 1]) teil(P, `M0 ${y}L${s * 17} ${y + 13}V${y + 30}L0 ${y + 17}Z`, F.rot, { ink: 1.6, a: 60 * s }); }); P.band([[-26, 26], [26, 26]], 17, INK, { puff: 0 }); P.band([[-25, 26], [25, 26]], 12, tones(F.gold, (x, y) => .7 - (y - 20) / 24), { puff: 5 }); };
const axt = P => { stiel(P, -112, 134, 10); P.band([[0, 74], [0, 126]], 11, (x, y, r) => ((y + x * .5) % 9 < 4 ? '#4b2a16' : '#734525'), { puff: 5 }); P.mirror(() => { teil(P, 'M4-92C22-92 36-104 50-124 74-96 76-50 54-20 40-42 22-54 4-54Z', F.stahl, { ink: 3.4, satin: false, a: 90, r: [70, -30, 0, -90] }); P.band('M51-122C74-96 76-50 55-22', 5.6, '#eef0ec', { puff: 3 }); P.run('M12-84C24-84 34-92 42-102', '#262c31', { w: 2.2 }); P.run('M12-62C24-62 36-54 44-44', '#262c31', { w: 2.2 }); }); teil(P, 'M-9-100H9V-46H-9Z', F.gold, { ink: 2.4, a: 0 }); for (const y of [-88, -73, -58]) P.satin(ring(2.8, 0, y), '#fbf0c4', { a: 0, puff: 3 }); };
const dolch = P => P.with({ y: 4 }, () => { klinge(P, '#d9deda', '#717d84', 'M0 138L-17 88V-26H17V88Z', 'M0 138L17 88V-26H0Z'); P.run([[0, 116], [0, -14]], '#39424a', { w: 2.6 }); teil(P, 'M-44-40Q0-30 44-40L40-22Q0-14-40-22Z', F.gold, { ink: 3, a: 90 }); P.band([[0, -40], [0, -104]], 22, INK, { puff: 0 }); P.band([[0, -40], [0, -104]], 16, (x, y) => (((y - x * .4) % 10 + 10) % 10 < 4 ? '#0f1214' : '#2b3238'), { puff: 6 }); teil(P, 'M-15-104H15L11-124Q0-132-11-124Z', F.gold, { ink: 3, a: 90 }); });
const rundschild = P => { P.fill(ring(118), INK, { grow: 3.4, lift: 1.8 }); for (let i = 0; i < 8; i++) { const a = i * 45, b = a + 45, s = `M0 0L${pol(108, a)}A108 108 0 0 1 ${pol(108, b)}Z`; P.fill(s, tones(i & 1 ? F.elfenbein : F.rot, radial(-30, -34, 170, 0)), { a: a + 22 - 90, len: 10, lift: 1.4 }); } P.band(ring(108), 17, tones(F.stahl, ramp(80, 80, -80, -80)), { puff: 7 }); for (let i = 0; i < 16; i++) P.satin(ring(3, ...pol(108, i * 22.5)), '#eceee9', { a: 0, puff: 4 }); P.fill(ring(31), INK, { grow: 3, lift: 1.8 }); P.fill(ring(31), tones(F.stahl, radial(-9, -11, 46, 0)), { polar: { around: true }, len: 8, lift: 3 }); };
const patronen = P => { for (const [x, y, r] of [[-54, 10, -14], [54, 10, 14], [0, -2, 0]]) P.with({ x, y, r }, () => { teil(P, 'M-20 112V-28C-20-40-15-46-13-58H13C15-46 20-40 20-28V112Z', F.gold, { ink: 3.4, satin: true, a: 0, puff: 7, f: x2 => .74 - x2 / 44 }); teil(P, 'M-13-58C-13-92-6-116 0-128 6-116 13-92 13-58Z', ['#4a2110', '#7d3f1c', '#b46a35', '#dc9b60', '#f0c393'], { ink: 3, a: 0, puff: 6, f: x2 => .72 - x2 / 30 }); teil(P, 'M-22 112H22V124H-22Z', F.gold, { ink: 2.6, a: 0, f: x2 => .7 - x2 / 48 }); P.run([[-19, 104], [19, 104]], '#4d3812', { w: 2.6 }); P.run([[-19, -26], [19, -26]], '#6b4d18', { w: 2 }); }); };

// ---------------------------------------------------------------- Verzeichnis: Kennung -> Zeichnung
export const GERAET = {
  jet: alt('jet'), rotte: alt('rotte'), delta: alt('delta'), propeller: alt('propeller'),
  doppeldecker: P => P.model(doppeldecker(['#3f0f0f', '#701c1a', '#9c3029', '#c04e3f', '#dd7a63']), { head: 212, elev: 20, bank: 13, pitch: -8, s: 1.68, x: 0, y: 14, dist: 380 }, { outline: INK, outlineW: 3.4 }),
  heli: alt('heli'), transporthubschrauber: P => P.model(utilityHeli(['#14170d', '#282d1a', '#41482b', '#5e6640', '#83885e', '#adae86'], { rotor: 22, R: 90 }), { head: 214, elev: 12, bank: 7, pitch: -5, s: 1.66, x: 2, y: 22, dist: 380 }, { outline: '#080a05', outlineW: 3.6 }), panzer: alt('panzer'), traeger,
  'oben-jaeger': vonoben('fighter', GRAU, { duesen: [0], waffen: [[60, 24, 13]] }), 'oben-zweistrahler': vonoben('twin', GRAU, { duesen: [8] }), 'oben-delta': vonoben('delta', GRAU, { duesen: [0], a: 40 }), 'oben-canard': vonoben('canard', GRAU, { duesen: [6], a: 40 }), 'oben-pfeilfluegel': vonoben('swept', ['#4a555c', '#7a868c', '#a9b2b4', '#cfd4d1', '#eceee9'], { duesen: [0], a: 44, kreise: [[42, 18, 8]] }), 'oben-erdkampf': vonoben('attack', GRUEN, { s: 1.24, a: 90 }), 'oben-propeller': vonoben('prop', SAND, { s: 1.28, prop: true, a: 90, kreise: [[52, -12, 8]] }), 'oben-transporter': vonoben('transport', GRUEN, { s: 1.2, a: 90 }), nachbrenner: vonoben('twin', ['#1d2328', '#333c43', '#525e66', '#7b8890', '#a9b4b8'], { y: -18, s: 1.14, feuer: [8] }),
  luftschraube: propeller, triebwerk, fallschirm,
  rakete: P => { P.with({ x: -78, y: 78, r: 45 }, () => { teil(P, 'M-9-6C-15 14-7 24-4 46 0 34 3 34 5 50 9 26 16 14 9-6Z', F.glut.slice(1), { ink: 2.4, a: 0, r: [0, 46, 0, -4] }); teil(P, 'M-4-4C-6 8-2 14 0 24 2 14 6 8 4-4Z', ['#f3b03a', '#f8dc7c', '#fff6d8'], { ink: 0, a: 0 }); }); P.model(rakete(), { yaw: 45, tilt: 34, roll: 12, s: 1.22, x: 4, y: -4, dist: 420 }, { outline: INK, outlineW: 3.2 }); },
  bombe: P => P.model(bomb(['#1c2015', '#30361f', '#474e2f', '#626a43', '#868b61', '#aaab84']), { yaw: 138, tilt: 32, roll: 14, s: 1.28, x: 2, y: 2, dist: 420 }, { outline: INK, outlineW: 3.4 }),
  schwert: P => P.with({ y: 6, s: .88 }, () => sword(P)), schwerter: alt('schwerter'), 'schwert-schwingen': alt('schwingen'), dolch, speere: P => { for (const r of [-36, 36]) P.with({ r }, () => speer(P)); }, dreizack, pfeile, axt, aexte: P => { for (const r of [-38, 38]) P.with({ r, s: .94 }, () => axt(P)); }, rundschild, gatling, patronen,
  blitz: P => bolt(P, { s: 2.05, r: 8 }), blitze: alt('blitz'),
};
export { LIGHT, ellipse, pol, rounded, vonoben };
