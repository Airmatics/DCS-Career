// Motive für das Staffelwappen, gestickt mit engine.js. Jedes Motiv liegt mittig und ist bei Größe 1 etwa 230 Einheiten breit.
import { tones, ramp, radial, ring, rounded, polyPath, sample } from './engine.js';
import { twinJet, deltaJet, propPlane, attackHeli, tank } from './model3d.js';

export const BW = 19, BONE = '#d8d1ba', INK = '#0d1013';
export const GREY = ['#23282c', '#3b4349', '#5c666d', '#828d94', '#aab3b8', '#d3d8d9'];
export const GOLD = ['#4d3812', '#7d5f22', '#a98537', '#cfae59', '#ead696'], STEEL = ['#262c31', '#4a545b', '#7a868d', '#aeb8bc', '#e4e7e4'], OLIVE = ['#1c2015', '#30361f', '#474e2f', '#626a43', '#868b61', '#aaab84'], COY = ['#2a2114', '#4b3c24', '#6d5936', '#8e774c', '#ad966a', '#cdba90'];
export const D = Math.PI / 180, pol = (r, a) => [r * Math.sin(a * D), -r * Math.cos(a * D)];

// ---------------------------------------------------------------- Bausteine
/** Textring mit zwei Zierkanten: äußere Fläche bis zum Rand, innen Bildfeld */
export const textRing = (P, r0, col, edge, o = {}) => { P.fill([ring(240) + ring(r0)], col, { polar: { around: true }, len: 12, ...o }); P.band(ring(r0), o.w || 7, edge, { puff: 4, slant: .3 }); };
export const star = (P, x, y, R, c = ['#ead696', '#a98537'], n = 5, k = .42) => { const s = [[], []]; for (let i = 0; i < n; i++) { const t = pol(R, i * 360 / n), a = pol(R * k, (i - .5) * 360 / n), b = pol(R * k, (i + .5) * 360 / n); s[0].push(polyPath([[0, 0], a, t])); s[1].push(polyPath([[0, 0], t, b])); } P.with({ x, y }, () => { P.fill(Array.from({ length: n * 2 }, (_, i) => 0) && polyPath(Array.from({ length: n * 2 }, (_, i) => pol(i % 2 ? R * k : R, i * 180 / n))), INK, { grow: 2, lift: .6 }); P.satin(s[0], c[0], { a: 20, puff: 3, lift: 1.4 }); P.satin(s[1], c[1], { a: 70, puff: 3, lift: 1.4 }); }); };
/** Blitz mit heller und dunkler Kante; Feld -50..50 */
export const bolt = (P, t, c = ['#f0d98a', '#b98a2c']) => P.with(t, () => { const b = [[14, -60], [-24, 6], [-3, 4], [-20, 60], [26, -12], [4, -9], [30, -60]]; P.fill(polyPath(b), INK, { grow: 3.4, lift: 1, a: 20 }); P.satin(polyPath(b), c[0], { a: -12, puff: 4 }); P.satin(polyPath([[30, -60], [4, -9], [26, -12], [-20, 60], [17, -8], [-4, -4], [22, -60]]), c[1], { a: 10, puff: 2, lift: .8 }); });
/** Feder, Spitze nach oben, Fuß bei 0/0 */
export const feather = (P, x, y, r, len, w, col, o = {}) => P.with({ x, y, r }, () => {
  const d = `M0 0C${-w * .5} ${-len * .2} ${-w * .62} ${-len * .72} ${-w * .12} ${-len}C${w * .38} ${-len * .9} ${w * .6} ${-len * .45} 0 0Z`; if (o.ink !== 0) P.fill(d, o.ink || INK, { grow: 1.5, lift: .5, a: 90 });
  P.satin(d, col, { a: o.a ?? 24, puff: 3.4, lift: o.lift ?? 1.2, d: 2.2 }); if (o.quill) P.run([[0, -3], [-w * .03, -len * .5], [-w * .1, -len * .88]], o.quill, { w: 1.5, len: 8 });
});
export const barred = (dark, light, n = 5, tip) => (len) => (x, y, r) => { const u = -y / len + (r() - .5) * .05; if (tip && u > .86) return tip; return Math.sin(u * n * 6.283 + Math.abs(x) * .12) > .1 ? dark[Math.min(dark.length - 1, r() * dark.length | 0)] : light[Math.min(light.length - 1, r() * light.length | 0)]; };
/** Ausgebreiteter Flügel nach rechts oben (Adler, heraldisch), Größe etwa 130 */
export const wing = (P, c, o = {}) => {
  const n = o.n || 8, sp = o.spread || [150, 38];
  for (let i = 0; i < n; i++) { const u = i / (n - 1), a = sp[0] + (sp[1] - sp[0]) * u, L = (o.len || 74) * (.72 + .42 * u); feather(P, 12 + 40 * u, 6 - 26 * u, a, L, 19, tones(c.pri, ramp(0, 0, 0, -L)), { quill: c.q }); }
  for (let i = 0; i < n - 1; i++) { const u = i / (n - 2), a = sp[0] - 4 + (sp[1] + 12 - sp[0]) * u; feather(P, 8 + 38 * u, 2 - 28 * u, a, 42 + 10 * u, 16, tones(c.sec, ramp(0, 0, 0, -48))); }
  for (let i = 0; i < 6; i++) { const u = i / 5, a = sp[0] - 14 + (sp[1] + 22 - sp[0]) * u; feather(P, 5 + 36 * u, -3 - 28 * u, a, 24 + 6 * u, 14, tones(c.cov, ramp(0, 0, 0, -28))); }
  P.fill('M-6 14C-4-12 14-34 40-44 54-47 60-36 50-30 32-24 16-6 8 16Z', INK, { grow: 1.5, lift: .5 }); P.satin('M-6 14C-4-12 14-34 40-44 54-47 60-36 50-30 32-24 16-6 8 16Z', tones(c.cov, ramp(50, -20, 0, -40)), { a: 60, puff: 5 });
};
/** Spruchband mit gefalteten Enden */
export const scroll = (P, y, w, h, bend, text, o = {}) => {
  const c = o.col || ['#a9997a', '#cfc3a4', '#e2d8bd'], q = (x, dy) => [x, y + dy + bend * (1 - (x / w) ** 2)], up = [], lo = []; for (let i = 0; i <= 30; i++) { const x = -w + i * w / 15; up.push(q(x, -h / 2)); lo.unshift(q(x, h / 2)); }
  P.mirror(() => { const e = [[w - 26, y - h / 2 + 11], [w + 26, y - h / 2 - 1 - bend * .3], [w + 14, y + 8 - bend * .3], [w + 26, y + h / 2 + 8 - bend * .3], [w - 26, y + h / 2 + 13]]; P.fill(polyPath(e), INK, { grow: 3, lift: 1 }); P.fill(polyPath(e), tones(c, ramp(w - 40, 0, w + 34, 0)), { a: 88, lift: 1.4 }); });
  const f = polyPath([...up, ...lo]); P.fill(f, INK, { grow: 3, lift: 2 }); P.fill(f, tones(c, (x) => 1.05 - .8 * Math.abs(x / w) ** 2.4), { a: 90, len: 9, lift: 2.4 });
  P.text(text, { y: y + bend * .78 + .5, size: o.size || h * .56, color: o.ink || '#2a1512', w: .19, track: o.track ?? .24, puff: 3, lift: 1.4, ...(o.arc ? { arc: o.arc, under: bend > 0, y: y + bend - (bend > 0 ? o.arc : -o.arc) } : {}) });
};
export const trees = (x0, x1, y, h, seed) => { const R = (i => () => (i = (i * 16807) % 2147483647) / 2147483647)(seed), p = [[x0, 260]]; for (let x = x0; x < x1;) { const w = 9 + R() * 12, k = h * (.55 + R() * .6); p.push([x, y], [x + w / 2, y - k], [x + w, y + 2]); x += w * .8; } p.push([x1, 260]); return polyPath(p); };

/** Falkenkopf nach links, schreiend; Feld etwa -120..120 */
export const falcon = (P, c = {}) => {
  const all = ['M-66-26C-50-58-8-72 40-66 80-58 108-38 126-8L88 8 60 40 20 60-34 56C-46 52-54 44-58 38L-60 18-96 14-116 40C-126 6-104-30-66-26Z']; P.fill(all, INK, { grow: 5, lift: 1.6, a: 20 });
  const br = c.br || ['#2a1d12', '#46321f', '#6a4d2f', '#93714a', '#bb9c70'], cr = c.cr || ['#8d8168', '#b5a888', '#d6cbaa', '#ece4cb'], top = c.top || br, beak = c.beak || ['#1d2327', '#39444b', '#64737b', '#99a7ac', '#cdd4d3'];
  const F = [[88, -30, 96, 56], [82, -12, 106, 62], [76, 8, 117, 66], [62, 26, 129, 68], [42, 40, 142, 66], [20, 48, 156, 60], [-2, 48, 170, 48]];
  F.forEach(([x, y, a, l]) => feather(P, x - 14, y, a, l + 12, 27, tones(br, ramp(0, 0, 0, -l)), { quill: '#1a120b' })); F.slice(0, 7).forEach(([x, y, a, l]) => feather(P, x - 34, y - 6, a - 4, l * .86, 25, tones(cr, ramp(0, 4, 0, -l * .8)), { quill: '#5d4a30' }));
  P.fill('M-60-22C-20-46 30-36 56 0 60 22 46 44 20 58 0 62-20 58-34 48-48 40-56 24-60 8Z', tones(cr, ramp(0, 62, -10, -30)), { a: 28, len: 9, bend: .5 });
  P.fill('M-28-6C-18 6-14 26-22 56-10 62 2 58 6 48 10 26 2 6-8-8Z', tones(c.streak || br.slice(0, 4), ramp(-20, 60, 0, -10)), { a: 100, lift: 1.4, len: 8 });
  P.fill('M-68-28C-50-60-8-72 40-66 80-58 108-38 130-6 100-20 76-16 58 4 40-18 8-30-18-24-36-18-52-18-68-28Z', tones(top, ramp(20, -4, 0, -72)), { a: 12, len: 9, bend: -.8 });
  // Schnabel, weit geöffnet
  P.fill('M-60 12L-26 12C-22 28-26 46-40 58L-66 44-86 18Z', '#4d1210', { a: 0 }); P.satin('M-34 34C-46 24-66 24-84 34-70 36-52 44-36 46Z', '#b5493b', { a: 70 });
  P.satin('M-28 52C-44 46-60 46-80 54-68 70-48 76-26 66Z', tones(c.lower || ['#2b3338', '#56636b', '#8b989d'], ramp(0, 72, 0, 48)), { a: 80 });
  P.satin('M-62-24C-104-30-126 0-116 40-106 26-98 16-84 14L-44 14C-38 0-46-18-62-24Z', tones(beak, ramp(-104, 32, -72, -24)), { a: 118, puff: 6, mix: .1 });
  P.satin('M-66-25C-50-22-38-6-42 14L-58 14C-54 0-58-14-74-24Z', tones(['#a07a22', '#d0a63c', '#ecd07a'], ramp(-44, 12, -62, -24)), { a: 160, puff: 5 }); P.run([[-88, -9], [-78, -13]], INK, { w: 4 });
  // Auge
  P.fill('M-40-10C-30-20-4-20 8-10-2 8-24 10-40-10Z', INK, { a: 0 }); P.satin('M-32-8C-24-16-6-16 1-8-5 3-22 5-32-8Z', '#e9ae2e', { a: 90, puff: 3 }); P.satin(ring(5.4, -16, -6), '#08090a', { a: 0, puff: 2 }); P.run([[-19, -9], [-17, -9.4]], '#ffffff', { w: 2.8 });
  P.satin('M-58-18C-44-34-4-40 28-14 12-18-2-15-14-13-28-10-44-6-58-18Z', '#1a110a', { a: 65, puff: 7 });
};
/** Wolfskopf von vorn, zähnefletschend; Feld -100..100 */
export const wolf = P => {
  const g = ['#15191c', '#2a3136', '#465058', '#6b767d', '#969fa3', '#c4c8c5', '#e8e6dc'], half = [[0, -66], [22, -64], [56, -116], [74, -48], [92, -14], [104, 26], [84, 22], [92, 56], [70, 48], [66, 80], [48, 70], [40, 98], [22, 108], [0, 116]];
  const sil = polyPath([...half, ...half.slice().reverse().map(([x, y]) => [-x, y])]); P.fill(sil, INK, { grow: 5, lift: 2 });
  P.mirror(() => {
    const f = (pts, i0, i1, a, r, o = {}) => P.fill(polyPath(pts), tones(g.slice(i0, i1), r), { a, len: 8, lift: 1.2, ...o });
    f(half, 0, 4, 70, ramp(100, 20, 20, -40)); f([[22, -60], [56, -114], [73, -48], [50, -36]], 2, 6, 60, ramp(60, -40, 50, -108)); P.fill('M36-56L55-96 63-52 50-42Z', tones(['#120d0c', '#2f1c18', '#553128'], ramp(50, -42, 54, -92)), { a: 75 });
    for (const [x, y, a, l, w] of [[70, -30, 118, 44, 24], [66, -4, 132, 50, 26], [58, 20, 146, 50, 26], [46, 42, 158, 48, 24]]) feather(P, x - 6, y, a, l, w, tones(g.slice(1, 5), ramp(0, 0, 0, -l)), { ink: '#0d1013' });
    for (const [x, y, a, l, w] of [[56, -22, 122, 36, 20], [52, 0, 138, 42, 22], [44, 22, 152, 42, 22], [34, 42, 166, 38, 20]]) feather(P, x - 6, y, a, l, w, tones(g.slice(3, 7), ramp(0, 0, 0, -l)), { ink: '#2a3136' });
    f([[0, -64], [24, -62], [50, -38], [56, -24], [26, -4], [10, 4], [0, 4]], 1, 6, 72, ramp(50, -20, 4, -64)); f([[0, -62], [9, -60], [13, -22], [7, 2], [0, 2]], 0, 3, 90, ramp(0, 0, 0, -60), { lift: .8 });
    P.fill('M6 8L56-28 66-18 54 4 22 20 10 22Z', '#0b0d0f', { a: 20, lift: 1 });
    f([[0, -2], [10, 4], [18, 20], [26, 38], [22, 48], [0, 44]], 2, 6, 84, ramp(26, 30, 0, 4)); f([[14, 14], [26, 20], [44, 34], [46, 50], [30, 48], [22, 36]], 4, 7, 40, ramp(20, 14, 40, 50));
    // Augen, schmal und schräg
    P.satin('M17 11L48-11 51-3 37 9 24 14Z', '#e3a02a', { a: 60, puff: 3 }); P.satin('M31-1L37-5 38 6 32 9Z', '#0a0a0a', { a: 0, puff: 1 }); P.run([[27, 5], [29, 3.6]], '#fff', { w: 2.8 }); P.satin('M8 6L54-32 66-22 48-12 17 11Z', tones(g.slice(1, 5), ramp(20, 8, 40, -26)), { a: 100, puff: 6 });
    P.run('M8 18C14 22 18 28 20 36', '#1b2024', { w: 2.2 }); P.run('M5 10C11 14 15 18 17 24', '#1b2024', { w: 2 });
    // Maul
    P.fill('M0 58L22 50 44 48C46 66 40 84 26 98L0 106Z', '#2a0b0a', { a: 0 }); P.satin('M0 78C10 74 20 78 24 86L14 98 0 100Z', tones(['#7a221e', '#a43f35', '#c46653'], ramp(20, 96, 2, 76)), { a: 0, puff: 5 });
    const tooth = d => { P.fill(d, '#0b0d0f', { grow: 1.4, lift: .5 }); P.satin(d, '#efeadb', { a: 0, puff: 3.5 }); }; tooth('M17 52L30 50 25 77Z'); tooth('M32 50L40 49 37 61Z'); tooth('M1 58L8 57 5 66Z'); tooth('M9 56L15 55 13 65Z'); tooth('M18 97L25 90 23 73Z'); tooth('M3 101L9 100 6 92Z'); tooth('M10 100L16 98 14 90Z');
    f([[0, 108], [16, 102], [30, 92], [40, 70], [46, 66], [40, 94], [22, 107], [0, 115]], 3, 7, 60, ramp(30, 110, 10, 96)); P.satin('M0 52L16 46 28 44 46 46 44 52 24 53 12 58 0 62Z', '#101315', { a: 95, puff: 4 });
  });
  P.satin('M0 28L14 30 17 38 8 48 0 50-8 48-17 38-14 30Z', tones(['#050607', '#0f1214', '#1e2428'], ramp(0, 48, 0, 30)), { a: 0, puff: 8, lift: 2.5 }); P.run([[-7, 34], [7, 34]], '#7c878c', { w: 3 });
};
export const sword = (P, o = {}) => { // Spitze oben, Feld -14..14 / -150..110
  P.fill(['M0-156L11-136V58H-11V-136Z', 'M-46 56H46V72H-46Z', 'M-7 70H7V118H-7Z', ring(12, 0, 126)], INK, { grow: 3.4, lift: 2 }); P.satin('M0-156V58H-11V-136Z', '#c9d0d0', { a: 28, puff: 4 }); P.satin('M0-156L11-136V58H0Z', '#7b878d', { a: -28, puff: 4, lift: 1.8 }); P.run([[0, -120], [0, 50]], '#3c454b', { w: 2.2 });
  P.satin('M-46 60Q-52 56-46 54L0 57 46 54Q52 56 46 60L40 72 0 69-40 72Z', tones(GOLD.slice(1), ramp(0, 74, 0, 54)), { a: 90, puff: 5 }); P.band([[0, 72], [0, 114]], 13, (x, y) => ((y / 5 | 0) & 1 ? '#3a1613' : '#672520'), { puff: 5 }); P.satin(ring(11, 0, 125), tones(GOLD.slice(1), ramp(8, 134, -8, 116)), { a: 20, puff: 6 });
};

export const owl = P => {
  const dk = ['#2b2015', '#3a2b1c', '#4a3724'], lt = ['#a48a5f', '#b89d70', '#8d744d'], md = ['#4a3724', '#6a5235', '#8d744d', '#b89d70', '#d6c196'];
  P.with({ y: 6 }, () => {
    P.mirror(() => {
      const B = barred(dk, lt, 4, '#2b2015'); for (let i = 0; i < 9; i++) { const u = i / 8, a = 122 - 88 * u, L = 92 + 42 * Math.sin(u * 2.4); feather(P, 40 + 50 * u, 0 - 40 * u, a, L, 25, B(L), { quill: '#1a130c' }); }
      for (let i = 0; i < 8; i++) { const u = i / 7, a = 128 - 86 * u, L = 58 + 14 * u; feather(P, 30 + 52 * u, -6 - 40 * u, a, L, 21, tones(md.slice(0, 4), ramp(0, 0, 0, -L)), { quill: '#2b2015' }); }
      for (let i = 0; i < 7; i++) { const u = i / 6, a = 130 - 80 * u; feather(P, 24 + 52 * u, -12 - 40 * u, a, 34 + 6 * u, 18, tones(md.slice(1), ramp(0, 0, 0, -36))); }
      P.fill('M8 10C10-30 34-58 78-80 94-86 100-72 88-64 60-48 40-22 34 16Z', INK, { grow: 1.6 }); P.fill('M8 10C10-30 34-58 78-80 94-86 100-72 88-64 60-48 40-22 34 16Z', tones(md, ramp(60, -30, 20, -50)), { a: 125, len: 7 });
    });
    for (const [a, l] of [[-24, 58], [24, 58], [-11, 66], [11, 66], [0, 70]]) feather(P, 0, 62, 180 + a, l, 24, barred(dk, lt, 3, '#2b2015')(l), { quill: '#1a130c' });
    // Rumpf
    P.fill('M0-40C34-36 48 0 42 42 36 78 18 94 0 98-18 94-36 78-42 42-48 0-34-36 0-40Z', INK, { grow: 3 }); P.fill('M0-40C34-36 48 0 42 42 36 78 18 94 0 98-18 94-36 78-42 42-48 0-34-36 0-40Z', tones(['#7a6240', '#a48a5f', '#c9b387', '#e0d2ab'], radial(0, 10, 66, 6)), { a: 90, len: 7 });
    for (let r = 0; r < 6; r++) for (let i = -2; i <= 2; i++) { const x = i * 15 + (r & 1 ? 7.5 : 0), y = 2 + r * 14; if (Math.hypot(x / 38, (y - 34) / 58) < .96) P.satin(`M${x - 4.5} ${y}Q${x} ${y + 15} ${x + 4.5} ${y}Q${x} ${y + 4} ${x - 4.5} ${y}Z`, '#3a2b1c', { a: 0, puff: 2, lift: .8 }); }
    // Fänge nach vorn
    P.mirror(() => P.with({ x: 33, y: 74, s: 1.32, r: -9 }, () => { P.fill('M-14-22C0-28 14-22 16-8L10 12H-12Z', INK, { grow: 2 }); P.fill('M-14-22C0-28 14-22 16-8L10 12H-12Z', tones(md.slice(1), ramp(0, 10, 0, -24)), { a: 80 }); for (const [x, a] of [[-12, 20], [0, 2], [12, -16]]) P.with({ x, y: 6, r: a }, () => { P.fill('M-6-6Q0-10 6-6L6 14Q4 34-3 44-7 30-6 14Z', INK, { grow: 2.2 }); P.satin('M-6-6Q0-10 6-6L6 12Q0 18-6 12Z', tones(['#8a6a25', '#c39c3c', '#e6cc7e'], ramp(6, 8, -5, -6)), { a: 0, puff: 6 }); P.satin('M-6 12Q0 18 6 12Q4 34-3 44-7 30-6 12Z', tones(['#2b3236', '#68737a', '#b9c0be'], ramp(7, 30, -6, 16)), { a: 8, puff: 5 }); }); }));
    // Kopf
    P.with({ y: -2, s: .92 }, () => { const hd = 'M0-98C16-102 34-106 58-124 56-100 58-84 50-64 46-38 24-22 0-20-24-22-46-38-50-64-58-84-56-100-58-124-34-106-16-102 0-98Z'; P.fill(hd, INK, { grow: 3.4, lift: 2.4 }); P.fill(hd, tones(md, ramp(30, -24, -10, -110)), { a: 76, len: 7 });
    P.mirror(() => { P.fill('M2-58C8-86 34-92 46-76 50-52 32-32 8-32Z', tones(['#b89d70', '#d6c196', '#ece0bd'], radial(24, -60, 34, 8)), { polar: { x: 23, y: -60 }, lift: 1.4 }); P.satin(ring(16, 22, -61), INK, { a: 0, puff: 2 }); P.satin(ring(13, 22, -61), tones(['#d9861f', '#f0b437', '#f8d56a'], radial(18, -66, 18, 0)), { a: 90, puff: 3 }); P.satin(ring(6, 21, -61), '#060606', { a: 0, puff: 2 }); P.run([[16, -66], [19, -66.6]], '#fff', { w: 4 }); P.satin('M0-58C6-76 30-86 60-108 57-88 50-74 42-69 28-69 14-64 4-46Z', '#2b2015', { a: 118, puff: 6 }); });
    P.fill('M0-60C9-56 10-42 0-24-10-42-9-56 0-60Z', INK, { grow: 2.2 }); P.satin('M0-60C9-56 10-42 0-24-10-42-9-56 0-60Z', tones(['#23282b', '#4e585e', '#8c979b'], ramp(7, -36, -6, -52)), { a: 0, puff: 7 }); });
  });
};
export const anchor = P => {
    const shank = 'M-11-104H11L15 126H-15Z', arms = 'M0 168C-60 160-104 122-116 62L-136 78-126 16-78 58-98 60C-88 98-52 122-14 126H14C52 122 88 98 98 60L78 58 126 16 136 78 116 62C104 122 60 160 0 168Z', stock = 'M-66-92H66V-74H-66Z';
    P.fill([shank, arms], INK, { grow: 5, lift: 2 }); P.fill(stock, INK, { grow: 5, lift: 1 }); P.band(ring(20, 0, -124), 18, INK, { puff: 0 }); P.band(ring(20, 0, -124), 10, tones(GOLD.slice(1), ramp(14, -108, -14, -142)), { puff: 6 });
    P.satin(arms, tones(GOLD, ramp(40, 172, -30, 40)), { a: 90, puff: 6 }); P.mirror(() => P.satin('M126 16L136 78 116 62 98 60 78 58Z', tones(GOLD.slice(1), ramp(128, 74, 100, 34)), { a: 45, puff: 5, lift: 1 }));
    const tau = (a, b) => { const p = []; for (let i = 0; i <= 40; i++) { const t = a + (b - a) * i / 40; p.push([31 * Math.sin(t), -58 + t * 9.2]); } return p; }, rope = d => { P.band(d, 14, INK, { puff: 0 }); P.band(d, 10, (x, y, r) => ['#a08a5c', '#c8b485', '#e0d2a8'][r() * 3 | 0], { puff: 5, slant: .5, d: 3 }); }; rope(tau(-.4, 19.6)); P.fill(shank, INK, { grow: 3, lift: 2 }); P.satin('M-11-104H0V130H-15Z', '#dcc070', { a: 20, puff: 5 }); P.satin('M0-104H11L15 126V130H0Z', '#8f6d2a', { a: -20, puff: 5, lift: 1.8 }); P.satin(stock, tones(GOLD.slice(1), ramp(0, -72, 0, -94)), { a: 90, puff: 6 }); P.satin([ring(12, -70, -83), ring(12, 70, -83)], '#cfae59', { a: 30, puff: 7 });
    for (const t of [3.1416, 9.4248, 15.708]) rope(tau(t - 1.5, t + 1.5));
};
export const legion = P => {
    // Helmbusch: Büschel für Büschel
    const arc = 'M-52-92C-20-128 52-126 86-84 108-56 112-14 106 34'; P.fill('M-60-78C-60-96-46-112-30-118 30-138 92-112 116-62 126-34 128 14 118 52L92 46C92 10 90-22 74-44 50-76-10-84-48-66Z', INK, { grow: 4 });
    const A = sample('M-52-70C-10-88 46-78 74-46 92-22 94 10 94 44', 1), n = 25; for (let i = 0; i < n; i++) { const q = A[i * (A.length - 1) / (n - 1) | 0], u = i / (n - 1), a = -34 + 134 * u + (i % 2 ? 4 : -4), L = 40 + 7 * Math.sin(u * 3.1) - 8 * (u > .85 ? 1 : 0); feather(P, q[0], q[1], a, L, 15, tones(['#3f0f0f', '#701c1a', '#9c3029', '#c04e3f'], ramp(4, 0, -3, -L)), { ink: '#1c0607' }); }
    P.band('M-52-66C-10-84 46-74 72-44 90-20 92 10 92 46', 10, tones(GOLD.slice(1), ramp(90, 40, -40, -70)), { puff: 5 });
    // Gesicht im Schatten
    const face = 'M-50 0L-54 14C-60 24-68 34-70 40L-68 46-60 45-57 47-57 50-63 54-62 57-58 59-57 60-60 64-60 68-54 70-54 74-58 80-58 90-48 98-34 100L6 96 20 60 20-4Z'; P.fill(face, INK, { grow: 3.4 }); P.fill(face, tones(['#1f110b', '#3f2617', '#6e472c', '#a06f48', '#c4946a'], (x, y) => .98 - (x + 66) / 52 - Math.max(0, 22 - y) / 26), { a: 82, len: 7 }); P.satin('M-46 16L-26 18-30 25-42 24Z', '#e5dcc4', { a: 90, puff: 1 }); P.satin(ring(3.4, -38, 20), '#0c0806', { a: 0, puff: 1 }); P.run('M-50 12L-24 14', '#160c07', { w: 5 }); P.run('M-61 57L-46 58', '#2a120c', { w: 3 }); P.run('M-60 42L-54 40', '#2a120c', { w: 2.6 }); P.run('M-50 76L-40 80', '#3f2617', { w: 2.4 });
    // Glocke, Stirnbügel, Wangenklappe, Nackenschirm
    const bowl = 'M-60-6C-66-52-24-78 18-72 60-66 82-36 82-2L78 26 34 14-6 2Z'; P.fill(bowl, INK, { grow: 3.4, lift: 2 }); P.fill(bowl, tones(['#2c2a24', '#565146', '#8b8470', '#bdb596', '#e6dfc4'], (x, y) => 1.02 - Math.hypot(x + 18, y + 48) / 108), { a: 60, len: 8, bend: 1.2 });
    const neck = 'M70 12C84 26 104 40 118 62 100 66 74 62 56 50Z'; P.fill(neck, INK, { grow: 3.2 }); P.satin(neck, tones(STEEL.map((_, i) => ['#3a352a', '#6b644f', '#a39b7c', '#d9d1b3'][Math.min(i, 3)]), ramp(80, 66, 84, 20)), { a: 125, puff: 5 });
    const cheek = 'M-4 4L52 14C60 40 50 66 34 82 22 94 6 100-10 96-14 84-2 74 2 58 4 40-6 24-4 4Z'; P.fill(cheek, INK, { grow: 3.4 }); P.fill(cheek, tones(['#4d3812', '#7d5f22', '#a98537', '#cfae59', '#ead696'], ramp(50, 80, 0, 10)), { a: 20, len: 7, lift: 1.6 }); P.band('M2 14L46 22C50 42 44 60 30 74 20 84 10 88 0 88', 4, '#5e4517', { puff: 2 }); P.satin(ring(7, 26, 44), '#ead696', { a: 0, puff: 5 });
    const brow = 'M-78-2C-68-20-20-16 30-6 54 0 74 12 84 24L80 36C62 22 40 12 14 8-20 2-56 6-76 10Z'; P.fill(brow, INK, { grow: 3 }); P.satin(brow, tones(GOLD.slice(1), ramp(0, 24, 0, -14)), { a: 84, puff: 7 }); P.satin(ring(6, 44, 10), '#ead696', { a: 0, puff: 5 }); P.run('M-50-34C-30-56 10-62 40-50', '#f3ecd4', { w: 3 });
};
export const SILVER = { pri: ['#5e6a71', '#8d999e', '#b9c1c2', '#dfe1dc'], sec: ['#4a555c', '#7a868c', '#a9b2b4'], cov: ['#8d999e', '#bcc4c4', '#e6e6df'], q: '#3a444a' };
export const LIGHT = ['#39434a', '#5c686f', '#87939a', '#adb7ba', '#d0d6d5', '#eceee9'];
export const spade = P => {
  const sp = 'M0-164C26-104 142-44 142 42 142 112 58 132 22 82 26 118 38 142 62 158H-62C-38 142-26 118-22 82-58 132-142 112-142 42-142-44-26-104 0-164Z';
  P.with({ s: .84, y: 2 }, () => { P.fill(sp, INK, { grow: 11, lift: 2, a: 45 }); P.fill(sp, BONE, { grow: 6, lift: 1, a: 45 }); P.fill(sp, tones(['#0c0e10', '#14171a', '#1d2226', '#2b3238'], ramp(90, 120, -60, -120)), { a: 45, len: 12, lift: 2 }); });
  P.with({ y: 10, s: .62 }, () => P.mirror(() => P.with({ x: 8, y: 8, r: 8 }, () => wing(P, SILVER, { len: 62, n: 7, spread: [140, 40] }))));
  star(P, 0, 6, 27);
};

// Kennung: [Name, Zeichnung, Größe, Verschiebung]. s und y gleichen aus, dass die Motive verschieden groß gezeichnet sind.
export const MOTIVE = {
  falke: ['Falke', falcon, { s: 1.2, x: 8, y: 2 }],
  wolf: ['Wolf', wolf, { s: 1.16, y: -4 }],
  eule: ['Eule', owl, { s: .98, y: 12 }],
  jet: ['Jagdflugzeug', P => P.model(twinJet(GREY), { yaw: 42, tilt: 40, roll: -34, s: 1.66, x: 0, y: 0, dist: 400 }, { outline: INK, outlineW: 3.6 }), {}],
  rotte: ['Rotte', P => { P.model(twinJet(LIGHT), { yaw: 13, tilt: 38, roll: -20, s: 1.08, x: 48, y: -58, dist: 430 }, { outline: INK }); P.model(twinJet(LIGHT), { yaw: 13, tilt: 38, roll: -20, s: 1.24, x: -40, y: 52, dist: 430 }, { outline: INK, outlineW: 3.6 }); }, {}],
  delta: ['Deltaflügler', P => P.model(deltaJet(LIGHT), { yaw: 34, tilt: 36, roll: -28, s: 1.5, x: 0, y: 4, dist: 420 }, { outline: INK, outlineW: 3.6 }), {}],
  propeller: ['Propellerjäger', P => P.model(propPlane(['#1d2114', '#343b21', '#4f5733', '#6f7749', '#989d6c'], { prop: 12, fin: ['#4d1513', '#7a221e', '#a43a31', '#c25a4a'], mark: ['#14181d', '#20262d', '#353e47'] }), { yaw: 38, tilt: 34, roll: -26, s: 1.8, x: 0, y: 2, dist: 380 }, { outline: INK, outlineW: 3.4 }), {}],
  heli: ['Kampfhubschrauber', P => P.model(attackHeli(['#14170d', '#282d1a', '#41482b', '#5e6640', '#83885e', '#adae86'], { rotor: 20, R: 92 }), { head: 208, elev: 10, bank: 8, pitch: -6, s: 2.02, x: 4, y: 14, dist: 380 }, { outline: '#080a05', outlineW: 3.8 }), {}],
  panzer: ['Kampfpanzer', P => P.model(tank(['#1d2013', '#383d24', '#565c38', '#787e52', '#a0a375', '#c8c79b']), { head: 236, elev: 13, s: 1.42, x: 12, y: 40, dist: 420 }, { outline: INK, outlineW: 3.8 }), {}],
  schwingen: ['Schwert und Schwingen', P => { P.mirror(() => P.with({ x: 12, y: 6, s: 1.2, r: 8 }, () => wing(P, SILVER, { len: 70, n: 9, spread: [158, 40] }))); P.with({ y: 6, s: .84 }, () => sword(P)); }, {}],
  schwerter: ['Gekreuzte Schwerter', P => { for (const r of [-45, 45]) P.with({ r }, () => P.with({ y: 14, s: .98 }, () => sword(P))); star(P, 0, 0, 42); }, {}],
  blitz: ['Blitz', P => { bolt(P, { x: -62, y: 10, s: 1.3, r: 26 }, ['#c9a75a', '#8a6724']); P.mirror(k => k < 0 && bolt(P, { x: -62, y: 10, s: 1.3, r: 26 }, ['#c9a75a', '#8a6724'])); bolt(P, { x: 0, y: 0, s: 2.05, r: 8 }); }, {}],
  pik: ['Pik-Ass', spade, {}],
  legion: ['Legionär', legion, { s: 1.12, x: 2, y: 8 }],
  anker: ['Anker', anchor, { s: .72, y: -8 }],
};
export const motiv = (P, id, t) => P.with(t, () => P.with(MOTIVE[id][2], () => MOTIVE[id][1](P)));
