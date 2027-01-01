// Kleine 3D-Modelle (x rechts, y vorn, z oben), damit Flugzeuge, Hubschrauber, Panzer und Bomben perspektivisch richtig sitzen.
import { N, K, Patch, hex } from './engine.js';
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = a => { const l = Math.hypot(...a) || 1; return a.map(v => v / l); }, clamp = (v, a, b) => v < a ? a : v > b ? b : v;

export class Mesh {
  constructor() { this.tris = []; this.lines = []; this.parts = {}; this.xf = p => p; }
  part(name, def) { this.parts[name] = def; return this; }
  tri(part, a, b, c, na, nb, nc, tint = 0) { a = this.xf(a); b = this.xf(b); c = this.xf(c); const T = n => norm(sub(this.xf(n), this.xf([0, 0, 0]))); const n = na ? null : norm(cross(sub(b, a), sub(c, a))); this.tris.push({ part, v: [a, b, c], n: na ? [T(na), T(nb), T(nc)] : [n, n, n], flat: !na, tint }); }
  quad(part, a, b, c, d, tint) { this.tri(part, a, b, c, 0, 0, 0, tint); this.tri(part, a, c, d, 0, 0, 0, tint); }
  /** Rumpf aus Querschnitten: [y, halbe Breite, halbe Höhe, z-Mitte, Exponent, x-Mitte] */
  loft(part, sec, seg = 28, tint = 0) {
    const R = sec.map(([y, w, h, z = 0, e = 2, x = 0]) => Array.from({ length: seg }, (_, i) => { const a = i / seg * Math.PI * 2, c = Math.cos(a), s = Math.sin(a); return [x + w * Math.sign(c) * Math.abs(c) ** (2 / e), y, z + h * Math.sign(s) * Math.abs(s) ** (2 / e)]; }));
    const nv = R.map((r, j) => r.map((p, i) => { const a = r[(i + 1) % seg], b = r[(i + seg - 1) % seg], u = (R[j + 1] || r)[i], d = (R[j - 1] || r)[i]; let n = cross(sub(a, b), sub(u, d)); const c = [sec[j][5] || 0, p[1], sec[j][3] || 0]; const o = sub(p, c); if (n[0] * o[0] + n[2] * o[2] < 0) n = n.map(v => -v); return norm(n); }));
    for (let j = 0; j < R.length - 1; j++) for (let i = 0; i < seg; i++) { const k = (i + 1) % seg; this.tri(part, R[j][i], R[j][k], R[j + 1][k], nv[j][i], nv[j][k], nv[j + 1][k], tint); this.tri(part, R[j][i], R[j + 1][k], R[j + 1][i], nv[j][i], nv[j + 1][k], nv[j + 1][i], tint); }
    for (const j of [0, R.length - 1]) { const c = [sec[j][5] || 0, sec[j][0], sec[j][3] || 0], n = [0, j ? Math.sign(sec[j][0] - sec[0][0]) : Math.sign(sec[0][0] - sec.at(-1)[0]), 0]; for (let i = 0; i < seg; i++) this.tri(part, c, R[j][i], R[j][(i + 1) % seg], n, n, n, tint); }
  }
  /** Platte (Flügel, Leitwerk): Eckpunkte mit Dicke [x,y,z,t] */
  plate(part, pts, tint = 0) {
    const n = norm(cross(sub(pts[1], pts[0]), sub(pts[2], pts[0]))), T = pts.map(p => [0, 1, 2].map(i => p[i] + n[i] * (p[3] ?? .6))), B = pts.map(p => [0, 1, 2].map(i => p[i] - n[i] * (p[3] ?? .6)));
    for (let i = 1; i < pts.length - 1; i++) { this.tri(part, T[0], T[i], T[i + 1], 0, 0, 0, tint); this.tri(part, B[0], B[i + 1], B[i], 0, 0, 0, tint); }
    for (let i = 0; i < pts.length; i++) { const j = (i + 1) % pts.length; this.quad(part, T[i], T[j], B[j], B[i], tint); }
  }
  /** Seitenprofil [y,z] von x0 bis x1 */
  extrude(part, prof, x0, x1, tint = 0, inset = 0) {
    const cy = prof.reduce((s, p) => s + p[0], 0) / prof.length, cz = prof.reduce((s, p) => s + p[1], 0) / prof.length, f = 1 - inset;
    const A = prof.map(([y, z]) => [x0, cy + (y - cy) * f, cz + (z - cz) * f]), B = prof.map(([y, z]) => [x1, cy + (y - cy) * f, cz + (z - cz) * f]);
    for (let i = 1; i < prof.length - 1; i++) { this.tri(part, A[0], A[i], A[i + 1], 0, 0, 0, tint); this.tri(part, B[0], B[i], B[i + 1], 0, 0, 0, tint); }
    for (let i = 0; i < prof.length; i++) { const j = (i + 1) % prof.length; this.quad(part, A[i], A[j], B[j], B[i], tint); }
  }
  /** Zylinder zwischen zwei Punkten */
  rod(part, a, b, r, r2 = r, seg = 14, tint = 0) {
    const d = norm(sub(b, a)), u = norm(cross(d, Math.abs(d[2]) < .9 ? [0, 0, 1] : [1, 0, 0])), v = cross(d, u), P = (c, q, i) => { const t = i / seg * 6.2832; return [0, 1, 2].map(k => c[k] + (u[k] * Math.cos(t) + v[k] * Math.sin(t)) * q); }, Q = i => { const t = i / seg * 6.2832; return [0, 1, 2].map(k => u[k] * Math.cos(t) + v[k] * Math.sin(t)); };
    for (let i = 0; i < seg; i++) { this.tri(part, P(a, r, i), P(a, r, i + 1), P(b, r2, i + 1), Q(i), Q(i + 1), Q(i + 1), tint); this.tri(part, P(a, r, i), P(b, r2, i + 1), P(b, r2, i), Q(i), Q(i + 1), Q(i), tint); const m = d.map(k => -k); this.tri(part, a, P(a, r, i), P(a, r, i + 1), m, m, m, tint); this.tri(part, b, P(b, r2, i), P(b, r2, i + 1), d, d, d, tint); }
  }
  line(pts, color = '#20252a', w = 1.9) { this.lines.push({ pts: pts.map(p => this.xf(p)), color, w }); }
  both(fn) { const o = this.xf; fn(1); this.xf = p => o([-p[0], p[1], p[2]]); fn(-1); this.xf = o; }
}

const D = Math.PI / 180;
// head/elev: Blick vom Boden aus (head 180 = Nase zum Betrachter, elev = Blickhöhe), bank = Schräglage; sonst yaw/tilt/roll
export const camera = ({ yaw = 0, tilt = 0, roll = 0, dist = 420, s = 1, x = 0, y = 0, head, elev = 12, bank = 0, pitch = 0 }) => {
  if (head !== undefined) { const C = a => Math.cos(a * D), S = a => Math.sin(a * D), e = 90 - elev; const rot = ([X, Y, Z]) => { let a = X * C(bank) + Z * S(bank), z = -X * S(bank) + Z * C(bank), b = Y * C(pitch) - z * S(pitch); z = Y * S(pitch) + z * C(pitch); const u = a * C(head) + b * S(head), v = -a * S(head) + b * C(head); return [u, v * C(e) + z * S(e), -v * S(e) + z * C(e)]; }; return { rot, proj: p => { const [a, b, z] = rot(p), f = dist / (dist - z); return [x + a * f * s, y - b * f * s, z]; } }; }
  const [cr, sr, ct, st, cy, sy] = [roll, tilt, yaw].flatMap(a => [Math.cos(a * D), Math.sin(a * D)]);
  const rot = ([X, Y, Z]) => { const a = X * cr + Z * sr, c = -X * sr + Z * cr, b = Y * ct - c * st, z = Y * st + c * ct; return [a * cy + b * sy, -a * sy + b * cy, z]; };
  return { rot, proj: p => { const [a, b, z] = rot(p), f = dist / (dist - z); return [x + a * f * s, y - b * f * s, z]; } };
};

/** Modell zeichnen: jedes Bauteil wird eigene Stickfläche, Garnton nach Licht */
Patch.prototype.model = function (mesh, cam, o = {}) {
  const c = camera(cam), names = Object.keys(mesh.parts), id = new Int16Array(N * N).fill(-1), sh = new Float32Array(N * N), zb = new Float32Array(N * N).fill(-1e9), L = norm(o.light || [-.5, .62, .6]);
  const pr = p => { const q = c.proj(p), a = this.px(q[0], q[1]); return [a[0], a[1], q[2]]; };
  for (const t of mesh.tris) {
    const [a, b, d] = t.v.map(pr), pi = names.indexOf(t.part); if (pi < 0) throw new Error('Bauteil ' + t.part); const ar = (b[0] - a[0]) * (d[1] - a[1]) - (b[1] - a[1]) * (d[0] - a[0]); if (Math.abs(ar) < .01) continue;
    const S = t.n.map(n => { let m = c.rot(n); if (t.flat && m[2] < 0) m = m.map(v => -v); const l = Math.max(0, m[0] * L[0] + m[1] * L[1] + m[2] * L[2]); return .12 + .78 * l + .1 * Math.max(0, m[2]) + t.tint; }); if (mesh.shade) t.v.forEach((v, i) => { S[i] += mesh.shade(v, t.part); });
    const x0 = Math.max(0, Math.floor(Math.min(a[0], b[0], d[0]))), x1 = Math.min(N - 1, Math.ceil(Math.max(a[0], b[0], d[0]))), y0 = Math.max(0, Math.floor(Math.min(a[1], b[1], d[1]))), y1 = Math.min(N - 1, Math.ceil(Math.max(a[1], b[1], d[1])));
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const w1 = ((x - a[0]) * (d[1] - a[1]) - (y - a[1]) * (d[0] - a[0])) / ar, w2 = ((b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0])) / ar, w0 = 1 - w1 - w2; if (w0 < -.002 || w1 < -.002 || w2 < -.002) continue;
      const z = a[2] * w0 + b[2] * w1 + d[2] * w2, i = y * N + x; if (z <= zb[i]) continue; zb[i] = z; id[i] = pi; sh[i] = S[0] * w0 + S[1] * w1 + S[2] * w2;
    }
  }
  const all = new Uint8Array(N * N); for (let i = 0; i < all.length; i++) all[i] = id[i] >= 0 ? 1 : 0; const sil = Patch.boxOf(all);
  // Kontaktschatten an Stellen, vor denen ein anderes Bauteil liegt
  const s2 = new Float32Array(sh), R = 8; for (let y = sil.y0; y <= sil.y1; y++) for (let x = sil.x0; x <= sil.x1; x++) { const i = y * N + x; if (id[i] < 0) continue; let m = 0; for (let k = 0; k < 8; k++) { const q = Math.round(y + R * Math.sin(k * .785)) * N + Math.round(x + R * Math.cos(k * .785)); if (q >= 0 && q < N * N && zb[q] > zb[i] + 2.2) m++; } if (m > 1) s2[i] -= .055 * m; }
  if (o.outline) this.fill(this.grow(sil, o.outlineW ?? 3), o.outline, { a: o.outlineA ?? 30, lift: 1.5, gloss: .7 });
  const lx = o.lum || ((x, y) => 0);
  names.forEach((name, pi) => {
    const P = mesh.parts[name], m = new Uint8Array(N * N); let n = 0, cx = 0, cy = 0; for (let y = sil.y0; y <= sil.y1; y++) for (let x = sil.x0; x <= sil.x1; x++) { const i = y * N + x; if (id[i] === pi) { m[i] = 1; n++; cx += x; cy += y; } } if (n < 30) return; if (globalThis.DBG) { let q = 0; for (let i = 0; i < m.length; i++) if (m[i]) q += s2[i]; DBG.push(name + ' n=' + n + ' shade=' + (q / n).toFixed(2)); }
    const T = P.tones.map(hex), ax = P.dir || [0, 1, 0], p0 = c.proj((P.at || [0, 0, 0]).map((v, i) => v - ax[i] * 8)), p1 = c.proj((P.at || [0, 0, 0]).map((v, i) => v + ax[i] * 8)), a = Math.atan2(p1[1] - p0[1], p1[0] - p0[0]) / D + (P.turn || 0);
    this.fill(Patch.boxOf(m), (x, y, r, X, Y) => { const i = clamp(Y | 0, 0, N - 1) * N + clamp(X | 0, 0, N - 1); let v = id[i] === pi ? s2[i] : .5; v = (v - .5) * (P.con || 1.38) + .5 + (P.add || 0) + lx(x, y) + (r() - .5) * (P.mix ?? .16); return T[clamp(Math.floor(v * T.length), 0, T.length - 1)]; }, { a, satin: P.satin, len: P.len || 8, lift: P.lift ?? 1.6, puff: P.puff ?? (P.satin ? 3.5 : 0), d: P.d, gloss: P.gloss, dive: 1.6 });
  });
  for (const l of mesh.lines) {
    let seg = []; const flush = () => { if (seg.length > 2) this.run(seg, l.color, { w: l.w, len: 6, lift: .2 }); seg = []; };
    const ends = l.pts; for (let i = 0; i < ends.length - 1; i++) { const n = Math.max(4, Math.ceil(Math.hypot(...sub(ends[i + 1], ends[i])) / 1.2)); for (let k = i ? 1 : 0; k <= n; k++) { const p = ends[i].map((v, j) => v + (ends[i + 1][j] - v) * k / n), q = c.proj(p), s = this.px(q[0], q[1]), j = (s[1] | 0) * N + (s[0] | 0); if (j >= 0 && j < N * N && zb[j] < q[2] + 2.4) seg.push([q[0], q[1]]); else flush(); } } flush();
  }
  return { sil, cam: c };
};

// ------------------------------------------------------------ Modelle
const GREY = ['#23282c', '#3b4349', '#5c666d', '#828d94', '#aab3b8', '#d3d8d9'];
// Flügel zur Hinterkante und zur Wurzel hin dunkler, Leitwerke dunkler
const JETSHADE = ([x, y, z], p) => p.startsWith('wing') ? -.2 + .0052 * (y + 34) - .001 * Math.abs(x) : p === 'stab' ? -.12 + .008 * (y + 70) : p === 'body' ? -.06 + .0014 * y - .006 * Math.max(0, Math.abs(x) - 6) : p === 'fin' ? -.05 : 0;
/** Zweistrahliger Jäger mit Doppelleitwerk, frei erfunden */
export const twinJet = (t = GREY, o = {}) => {
  const m = new Mesh(), acc = o.accent || t; m.shade = JETSHADE; const glass = o.glass || ['#0b1016', '#141d27', '#26394b', '#54758c', '#c9dbe3'];
  m.part('wing', { tones: t, dir: [1, -.28, 0], at: [36, 4, 0], len: 7 }).part('wing2', { tones: t, dir: [-1, -.28, 0], at: [-36, 4, 0], len: 7 }).part('stab', { tones: t, dir: [1, -.4, 0] }).part('body', { tones: t, dir: [1, 0, 0], at: [0, 0, 0], len: 6 }).part('nose', { tones: o.nose || t, dir: [1, 0, 0], satin: true, at: [0, 70, 0] })
    .part('intake', { tones: t, dir: [0, 1, 0] }).part('hole', { tones: ['#07090b', '#0e1114', '#171b1f'], dir: [1, 0, 0] }).part('noz', { tones: ['#0c0d0f', '#1c1e21', '#36393c', '#5a5c5c'], dir: [1, 0, 0] }).part('glass', { tones: glass, dir: [1, 0, 0], satin: true, at: [0, 50, 6], gloss: 1.6 }).part('fin', { tones: acc, dir: [0, .55, 1], at: [14, -55, 14] }).part('mis', { tones: ['#3a3f42', '#7c8386', '#c9cdca', '#efefe6'], dir: [1, 0, 0] });
  m.loft('nose', [[98, .3, .3, -1], [94, 1.3, 1.3, -.8], [86, 3, 3, -.4], [76, 4.7, 4.8, 0], [68, 5.8, 6, .4]]);
  m.loft('body', [[68, 5.8, 6, .4], [56, 7, 7, 1, 2.2], [40, 8.5, 7, .6, 2.4], [26, 11, 6.5, .4, 2.8], [8, 14, 6.4, 0, 3], [-20, 16, 6, 0, 3], [-50, 15, 5.4, 0, 3], [-70, 13, 4.4, 0, 3], [-80, 5, 2.5, 0, 3]]);
  m.loft('glass', [[64, .6, .6, 5.8], [59, 3.2, 3.8, 6.6], [52, 4.4, 5.6, 7.2], [44, 4.5, 5.8, 7], [35, 3.4, 4, 6.8], [27, 1, 1, 6.6]]);
  m.both(s => {
    const w = s > 0 ? 'wing' : 'wing2'; m.plate(w, [[12, 26, .8, 2.2], [64, -22, -.6, .4], [66, -34, -.6, .4], [40, -33, .2, .8], [13, -36, .8, 1.6]]); m.plate(w, [[7, 54, 1.6, .6], [14, 34, 1.2, 1.2], [15, 22, .8, 1.6], [9, 24, .8, 1.6]]);
    m.extrude('intake', [[34, -7.5], [38, 3.4], [4, 4.6], [-40, 4], [-40, -7], [0, -8.4]], 9.5, 17.5, 0); m.extrude('hole', [[36.6, -6.4], [38.6, 2.4], [37.2, 2.5], [35.2, -6.4]], 10.6, 16.6);
    m.plate('stab', [[13, -52, 0, 1.2], [42, -72, -1, .4], [43, -83, -1, .4], [30, -84, -.6, .5], [12, -76, 0, 1]]);
    m.plate('fin', [[13, -34, 5, 1.2], [18, -60, 26, .4], [18.4, -70, 27, .4], [14, -69, 5, 1.1]]);
    m.loft('noz', [[-66, 5.6, 5.6, 0, 2, 7.2], [-80, 5.4, 5.4, 0, 2, 7.2], [-89, 4, 4, 0, 2, 7.2]]); m.loft('hole', [[-88.9, 3.6, 3.6, 0, 2, 7.2], [-89.3, 3.4, 3.4, 0, 2, 7.2]]);
    m.loft('mis', [[2, .3, .3, -1, 2, 66], [-3, 1.5, 1.5, -1, 2, 66], [-36, 1.5, 1.5, -1, 2, 66], [-38, .9, .9, -1, 2, 66]]); m.plate('mis', [[63, -27, -1, .3], [69, -27, -1, .3], [69.5, -36, -1, .3], [62.5, -36, -1, .3]]);
    const ln = o.line || '#2b3237'; m.line([[17, -28, 2.4], [48, -28, 1.2], [50, -34, 1]], ln, 1.7); m.line([[20, 12, 2.8], [58, -23, .6]], ln, 1.5); m.line([[34, -1, 2], [36, -28, 1.8]], ln, 1.4); m.line([[6.2, 66, 3.6], [8.4, 40, 4]], ln, 1.4);
  });
  m.line([[-12, 10, 6.6], [0, 10, 7.4], [12, 10, 6.6]], o.line || '#2b3237', 1.5); m.line([[-13, -24, 6], [0, -24, 7], [13, -24, 6]], o.line || '#2b3237', 1.5); m.line([[0, 24, 8], [0, -70, 5.6]], o.line || '#2b3237', 1.3);
  return m;
};
/** Einstrahliger Deltajäger mit Entenflügeln */
export const deltaJet = (t = GREY, o = {}) => {
  const m = new Mesh(), glass = ['#0b1016', '#141d27', '#26394b', '#54758c', '#c9dbe3'], ln = o.line || '#2b3237'; m.shade = JETSHADE;
  m.part('wing', { tones: t, dir: [1, -.5, 0], len: 7 }).part('wing2', { tones: t, dir: [-1, -.5, 0], len: 7 }).part('can', { tones: t, dir: [1, 0, 0] }).part('body', { tones: t, dir: [1, 0, 0] }).part('nose', { tones: o.nose || t, dir: [1, 0, 0], satin: true, at: [0, 70, 0] }).part('hole', { tones: ['#07090b', '#0e1114', '#171b1f'], dir: [1, 0, 0] }).part('noz', { tones: ['#0c0d0f', '#1c1e21', '#36393c', '#5a5c5c'], dir: [1, 0, 0] }).part('glass', { tones: glass, dir: [1, 0, 0], satin: true, gloss: 1.6 }).part('fin', { tones: o.accent || t, dir: [0, .4, 1], at: [0, -55, 20] });
  m.loft('nose', [[98, .3, .3, 0], [92, 1.6, 1.6, 0], [82, 3.6, 3.6, .3], [70, 5.4, 5.6, .8]]); m.loft('body', [[70, 5.4, 5.6, .8], [56, 7, 7, 1], [40, 8.5, 7.5, .6, 2.3], [10, 10.5, 8, 0, 2.5], [-40, 10.5, 8, 0, 2.3], [-74, 7.5, 7, 0]]);
  m.loft('glass', [[66, .6, .6, 5.6], [60, 3.4, 4, 6.8], [52, 4.6, 6, 7.4], [42, 4.4, 5.6, 7.6], [30, 2, 2, 8]]); m.extrude('body', [[38, -6], [36, -14], [-20, -12], [-40, -6]], -8, 8, -.05); m.extrude('hole', [[38.6, -7], [36.8, -13], [35, -13], [36.6, -7]], -7, 7);
  m.loft('noz', [[-74, 7, 7, 0], [-88, 5, 5, 0]]);
  m.both(s => { m.plate(s > 0 ? 'wing' : 'wing2', [[9, 22, -1, 2], [62, -54, -1, .4], [62, -64, -1, .4], [10, -64, -1, 1.6]]); m.plate('can', [[7, 44, 3, .9], [30, 26, 4, .3], [30, 19, 4, .3], [8, 26, 3, .9]]); m.line([[13, -52, 1.4], [58, -57, .2]], ln, 1.6); m.line([[32, -13, 1], [33, -52, 1]], ln, 1.4); m.line([[14, 12, 1.4], [54, -46, .2]], ln, 1.4); });
  m.plate('fin', [[0, -26, 7, 1.2], [0, -66, 34, .4], [0, -78, 34, .4], [0, -72, 6, 1.1]]); m.line([[-10, -10, 5.6], [0, -10, 8.4], [10, -10, 5.6]], ln, 1.4);
  return m;
};
/** Propellerflugzeug: Schulflugzeug oder Jäger */
export const propPlane = (t, o = {}) => {
  const m = new Mesh(), ln = o.line || '#3a2f14', glass = ['#10161b', '#22303a', '#4c6a7a', '#a9c3cc'];
  m.part('wing', { tones: t, dir: [1, 0, 0], len: 7 }).part('wing2', { tones: t, dir: [-1, 0, 0], len: 7 }).part('tail', { tones: t, dir: [1, 0, 0] }).part('body', { tones: o.body || t, dir: [1, 0, 0], len: 6 }).part('cowl', { tones: o.cowl || ['#111417', '#22272b', '#3d444a', '#69727a'], dir: [1, 0, 0], satin: true }).part('spin', { tones: o.spin || ['#5b1714', '#8e2420', '#c0483c'], dir: [1, 0, 0] }).part('fin', { tones: o.fin || t, dir: [0, .3, 1], at: [0, -70, 12] }).part('glass', { tones: glass, dir: [1, 0, 0], satin: true, gloss: 1.5 }).part('blade', { tones: ['#17191b', '#2a2d30', '#4c4f50'], dir: [1, 0, 0] }).part('tip', { tones: ['#8f6b1c', '#d8ab3c'], dir: [1, 0, 0] }).part('mark', { tones: o.mark || t, dir: [1, 0, 0] });
  m.loft('cowl', [[66, 7, 7, 0], [63, 10, 10, 0], [54, 11.5, 11.5, 0], [44, 11.4, 11.6, 0]]); m.loft('body', [[44, 10.6, 11.4, 0], [24, 10.4, 12, .4], [0, 9.4, 11.6, .8], [-30, 6.4, 8.4, 1.6], [-60, 3.6, 5.4, 2.4], [-82, 1, 2.6, 3]]); m.loft('spin', [[78, .4, .4, 0], [74, 2.4, 2.4, 0], [68, 4, 4, 0], [66, 4.2, 4.2, 0]]);
  m.loft('glass', [[26, 1, 1, 11.4], [21, 5.4, 6, 11.6], [10, 6.4, 8, 12], [-8, 6, 7.4, 11.6], [-20, 1.6, 1.6, 10.4]]);
  m.both(s => { const w = s > 0 ? 'wing' : 'wing2'; m.plate(w, [[8, 28, -6, 2.4], [74, 19, -.6, .7], [84, 12, 0, .4], [82, 1, 0, .4], [72, -5, -.8, .6], [8, -8, -6, 2]]); m.plate('tail', [[3, -62, 3.4, .9], [28, -68, 3.4, .4], [32, -75, 3.4, .4], [27, -81, 3.4, .4], [2, -80, 3.4, .8]]); m.line([[40, -4, -1.4], [40, 3, -1], [76, 2, 1.4]], ln, 1.6); m.line([[26, 25, -1.4], [27, -6, -2]], ln, 1.4); if (o.mark) m.plate('mark', [[52, 21, .6, .5], [60, 20, 1.2, .5], [59, -4, 1.2, .5], [51, -5.6, .6, .5]]); });
  m.plate('fin', [[0, -56, 7, .9], [0, -70, 24, .4], [0, -80, 25, .4], [0, -86, 16, .4], [0, -86, 2, .8]]); m.line([[-6.4, 12, 14], [0, 12, 20.6], [6.4, 12, 14]], '#c9b98a', 1.8); m.line([[-6, -2, 14], [0, -2, 19.8], [6, -2, 14]], '#c9b98a', 1.8); m.line([[1, -78, 4], [28, -76, 4.4]], ln, 1.4); m.line([[0, -76, 8], [0, -76, 24]], ln, 1.4);
  const a0 = (o.prop ?? 20) * D, nb = o.blades || 3; for (let i = 0; i < nb; i++) { const a = a0 + i * 2 * Math.PI / nb, c = Math.cos(a), s = Math.sin(a), P = (r, w) => [c * r - s * w, 68, s * r + c * w, .5]; m.plate('blade', [P(3, 2), P(18, 3.4), P(28, 2.6), P(28, -2.2), P(18, -2.8), P(3, -2)]); m.plate('tip', [P(28, 2.6), P(33, 1), P(33, -1), P(28, -2.2)]); }
  return m;
};
/** Kampfhubschrauber mit Tandemkanzel */
export const attackHeli = (t, o = {}) => {
  const m = new Mesh(), dark = ['#0a0c0d', '#16191a', '#272c2d', '#444b4b'], ln = o.line || '#14180f'; const glass = ['#0a1012', '#14222a', '#2b4552', '#6b93a0', '#d5e4e2'];
  m.part('tailp', { tones: t, dir: [1, 0, 0], len: 6 }).part('body', { tones: t, dir: [0, .15, 1], len: 6 }).part('eng', { tones: t, dir: [0, 0, 1], add: -.03 }).part('stub', { tones: t, dir: [1, 0, 0] }).part('pod', { tones: ['#121512', '#262b22', '#454b3a', '#6d7358'], dir: [1, 0, 0], satin: true }).part('hole', { tones: ['#050606', '#0c0e0e'], dir: [1, 0, 0] }).part('glass', { tones: glass, dir: [1, 0, 0], gloss: 1.6, d: 2.2, add: -.42 }).part('gear', { tones: dark, dir: [0, 0, 1] }).part('mast', { tones: dark, dir: [1, 0, 0] }).part('sens', { tones: dark, dir: [1, 0, 0] }).part('hell', { tones: ['#2c2f27', '#5a5e4c', '#a0a28a', '#d8d6bd'], dir: [1, 0, 0] });
  if (!o.noRotor) m.part('rotor', { tones: ['#121414', '#232626', '#474b4a', '#84877f'], dir: [1, 0, 0], at: [30, 0, 30] });
  // Rumpf: schmal, hoch, gestuft
  m.loft('body', [[66, 3, 4, -5, 3], [62, 6, 7, -4.4, 3], [52, 7.4, 9.4, -2.6, 3.2], [34, 8, 12, 0, 3.4], [14, 9, 14, 1.6, 3.6], [-12, 9, 14, 2, 3.4], [-28, 6.4, 9, 5, 3]]);
  m.loft('tailp', [[-26, 6.4, 9, 5, 2.6], [-50, 4.2, 6, 7, 2.4], [-80, 2.8, 4, 8.4, 2.2], [-94, 2.4, 3.6, 9, 2.2]]); m.plate('tailp', [[0, -84, 9, 1.4], [0, -98, 34, .8], [0, -106, 34, .8], [0, -100, 8, 1.4]]); m.plate('tailp', [[-19, -88, 11, .6], [19, -88, 11, .6], [19, -97, 11, .6], [-19, -97, 11, .6]]);
  // Kanzeln: vorn Schütze, dahinter erhöht der Pilot, ebene Scheiben
  m.extrude('glass', [[55, 5.4], [44, 14.6], [34, 15], [33, 6]], -6.2, 6.2); m.extrude('glass', [[32.4, 13], [24, 24], [10, 24.6], [7, 12]], -6.6, 6.6);
  m.line([[-6.3, 55, 5.6], [-6.3, 44, 14.9], [-6.3, 33.6, 15.2], [-6.6, 32.4, 13.4], [-6.7, 24, 24.4], [-6.7, 10, 25]], '#8b8f6c', 2.2); m.line([[6.3, 55, 5.6], [6.3, 44, 14.9], [6.3, 33.6, 15.2], [6.6, 32.4, 13.4], [6.7, 24, 24.4], [6.7, 10, 25]], '#8b8f6c', 2.2); m.line([[-6.3, 44, 15], [6.3, 44, 15]], '#8b8f6c', 2.2); m.line([[-6.7, 24, 24.6], [6.7, 24, 24.6]], '#8b8f6c', 2.2); m.line([[-6.4, 55, 5.6], [6.4, 55, 5.6]], '#8b8f6c', 2.2); m.line([[-6.6, 32.6, 13.4], [6.6, 32.6, 13.4]], '#8b8f6c', 2.2);
  m.both(s => {
    m.loft('eng', [[14, 4.6, 5.6, 12.6, 2.8, 12.4], [8, 6, 7, 12.6, 2.8, 12.6], [-22, 5.6, 6.6, 12, 2.8, 12], [-34, 3.4, 4.6, 12, 2.4, 11.6]]); m.loft('hole', [[14.4, 3.6, 4.4, 12.6, 2.8, 12.4], [14.1, 3.6, 4.4, 12.6, 2.8, 12.4]]);
    m.plate('stub', [[8, 12, -1, 1.8], [44, 5, -2.4, 1.2], [44, -7, -2.4, 1.2], [8, -8, -1, 1.8]]);
    m.loft('pod', [[21, 5, 5, -9.6, 2, 37], [19, 6, 6, -9.6, 2, 37], [-15, 6, 6, -9.6, 2, 37], [-19, 4, 4, -9.6, 2, 37]]); m.loft('hole', [[21.4, 4.4, 4.4, -9.6, 2, 37], [21.1, 4.4, 4.4, -9.6, 2, 37]]);
    for (const [x, z] of [[20, -7.4], [25.4, -7.4], [20, -13], [25.4, -13]]) m.loft('hell', [[18, .5, .5, z, 2, x], [15, 2.2, 2.2, z, 2, x], [-10, 2.2, 2.2, z, 2, x]]);
    m.rod('gear', [8, 26, -10], [15, 22, -25], 1.8); m.loft('gear', [[27, 1, 1, -26, 2, 16], [25, 2.6, 4.6, -26, 2, 16], [17, 2.6, 4.6, -26, 2, 16], [15, 1, 1, -26, 2, 16]]);
    m.loft('eng', [[46, 1, 2, -9, 3, 7.4], [40, 3.4, 4.6, -7, 3, 8.4], [-6, 3.6, 5, -7, 3, 9.2], [-14, 1, 2, -6, 3, 8.4]]); m.line([[8.6, 30, 10], [9.4, 30, -9]], ln, 1.5); m.line([[9.6, 0, 12], [9.8, 0, -8]], ln, 1.5);
  });
  m.loft('sens', [[73, 2, 2, -6.4, 2], [71, 4.6, 4.6, -6.4, 2.4], [65, 5, 5, -6.4, 2.4], [62, 4, 4, -6, 2]]); m.loft('glass', [[73.6, 1.7, 1.7, -6.4, 2], [73, 1.7, 1.7, -6.4, 2]]);
  m.rod('gear', [0, 46, -11], [0, 46, -18], 3.4); m.rod('gear', [0, 44, -17], [0, 74, -21], 1.35); m.rod('gear', [0, 72, -20.6], [0, 78, -21.7], 2);
  m.loft('eng', [[12, 5, 3, 19, 2.6], [4, 7, 6, 21, 2.6], [-14, 7, 6, 20, 2.6], [-26, 3, 3, 16, 2.6]]); m.rod('mast', [0, 0, 24], [0, 0, 37], 2.6); m.rod('mast', [0, 0, 35], [0, 0, 38.6], 6);
  if (o.dome) m.loft('mast', [[7.6, .5, .5, 44, 2.2], [6, 5, 3.6, 44, 2.2], [0, 7.8, 5, 44, 2.2], [-6, 5, 3.6, 44, 2.2], [-7.6, .5, .5, 44, 2.2]]);
  if (!o.noRotor) for (let i = 0; i < 4; i++) { const a = ((o.rotor ?? 28) + i * 90) * D, c = Math.cos(a), s = Math.sin(a), r1 = o.R || 88, P = (r, w, z) => [c * r - s * w, s * r + c * w, 37.5 + z, .7]; m.plate('rotor', [P(5, 1.6, 0), P(18, 3, .2), P(r1, 3.4, 3.6), P(r1, -3, 3.6), P(18, -2.8, .2), P(5, -1.6, 0)]); }
  m.rod('rotor' in m.parts ? 'rotor' : 'mast', [4, -101, 14], [4, -101, 44], 1.4); m.rod('rotor' in m.parts ? 'rotor' : 'mast', [4, -87, 29], [4, -115, 29], 1.4);
  return m;
};
/** Rettungshubschrauber mit Kabine */
export const utilityHeli = (t, o = {}) => {
  const m = new Mesh(), dark = ['#0a0c0d', '#16191a', '#272c2d', '#4b5250'], ln = o.line || '#171c1a', glass = ['#0a1012', '#14222a', '#2b4552', '#6b93a0', '#d5e4e2'], fr = o.frame || '#6f7a72';
  m.part('tailp', { tones: t, dir: [0, 0, 1], len: 6 }).part('body', { tones: t, dir: [0, .1, 1], len: 6 }).part('stripe', { tones: o.stripe || t, dir: [0, 0, 1] }).part('eng', { tones: t, dir: [0, 0, 1], add: -.03 }).part('hole', { tones: ['#050606', '#0f1213', '#1c2122'], dir: [0, 0, 1] }).part('glass', { tones: glass, dir: [1, 0, 0], gloss: 1.6, add: -.42 }).part('gear', { tones: dark, dir: [0, 0, 1] }).part('mast', { tones: dark, dir: [1, 0, 0] }).part('rotor', { tones: ['#121414', '#232626', '#474b4a', '#84877f'], dir: [1, 0, 0] }).part('probe', { tones: ['#474b4a', '#84877f', '#c8c9be'], dir: [0, 0, 1] });
  m.loft('body', [[66, 3, 4, -6, 2.6], [62, 8, 8, -4.6, 3], [52, 12, 12, -1, 3.2], [40, 13.4, 14.6, 1.4, 3.6], [20, 14, 15, 1.6, 4], [-14, 14, 15, 1.6, 4], [-30, 10, 10.6, 5, 3.4]]);
  m.loft('stripe', [[-14, 14.3, 15.3, 1.6, 4], [-21, 12.8, 13.8, 2.8, 4]]);
  m.loft('tailp', [[-28, 10, 10.6, 5, 3], [-50, 5.4, 6.6, 8, 2.6], [-86, 3, 4.2, 10, 2.4]]); m.plate('tailp', [[0, -80, 11, 1.5], [0, -96, 38, .9], [0, -106, 38, .9], [0, -98, 9, 1.5]]); m.plate('tailp', [[-22, -86, 11, .6], [22, -86, 11, .6], [22, -97, 11, .6], [-22, -97, 11, .6]]);
  // Frontscheiben
  m.plate('glass', [[-1, 62.6, 4.2, .3], [-10, 57, 3, .3], [-11, 47.8, 13.4, .3], [-1, 50, 15, .3]]); m.plate('glass', [[1, 62.6, 4.2, .3], [10, 57, 3, .3], [11, 47.8, 13.4, .3], [1, 50, 15, .3]]);
  m.both(s => {
    m.plate('glass', [[13.6, 53, 1, .3], [14.2, 40, 0, .3], [14.2, 40, 11, .3], [13.4, 47, 11, .3]]); m.plate('hole', [[14.6, 32, -11, .4], [14.6, 10, -11, .4], [14.6, 10, 11, .4], [14.6, 32, 11, .4]]); m.plate('glass', [[14.6, 4, 2, .3], [14.6, -8, 2, .3], [14.6, -8, 10, .3], [14.6, 4, 10, .3]]);
    m.line([[14.8, 33, -12], [14.8, 9, -12], [14.8, 9, 12], [14.8, 33, 12], [14.8, 33, -12]], fr, 1.9); m.line([[13, 57, -4], [14.4, 38, -12], [14.4, 38, 12]], ln, 1.6);
    m.loft('eng', [[18, 4, 4.4, 20, 2.6, 8], [12, 5.6, 6, 20.4, 2.6, 8], [-20, 5.4, 5.6, 20, 2.6, 8], [-30, 3, 3.6, 19, 2.4, 9]]); m.loft('hole', [[18.4, 3.2, 3.6, 20, 2.6, 8], [18.1, 3.2, 3.6, 20, 2.6, 8]]);
    m.rod('gear', [13, 30, -10], [18, 34, -22], 1.7); m.loft('gear', [[39, 1, 1, -23, 2, 18.4], [37, 2.6, 5, -23, 2, 18.4], [29, 2.6, 5, -23, 2, 18.4], [27, 1, 1, -23, 2, 18.4]]);
  });
  m.line([[0, 63, 4.4], [0, 50, 15.4]], fr, 2.2); m.line([[-10.4, 57.6, 2.6], [0, 63.4, 3.6], [10.4, 57.6, 2.6]], fr, 2); m.line([[-11.2, 47.4, 14], [0, 49.4, 15.6], [11.2, 47.4, 14]], fr, 2);
  if (o.probe) m.rod('probe', [8, 44, -9], [8, 92, -11], 1.3);
  m.loft('eng', [[12, 5, 3, 23, 2.6], [4, 7, 5, 25, 2.6], [-14, 7, 5, 24, 2.6], [-26, 3, 3, 20, 2.6]]); m.rod('mast', [0, 0, 26], [0, 0, 39], 2.8); m.rod('mast', [0, 0, 37], [0, 0, 41], 6);
  for (let i = 0; i < 4; i++) { const a = ((o.rotor ?? 28) + i * 90) * D, c = Math.cos(a), s = Math.sin(a), r1 = o.R || 88, P = (r, w, z) => [c * r - s * w, s * r + c * w, 39.5 + z, .7]; m.plate('rotor', [P(5, 1.6, 0), P(18, 3, .2), P(r1, 3.4, 4), P(r1, -3, 4), P(18, -2.8, .2), P(5, -1.6, 0)]); }
  m.rod('rotor', [4, -101, 18], [4, -101, 50], 1.4); m.rod('rotor', [4, -85, 34], [4, -117, 34], 1.4);
  return m;
};
/** Kampfpanzer */
export const tank = (t, o = {}) => {
  const m = new Mesh(), ln = o.line || '#17160f', tr = ['#0b0b09', '#1a1915', '#302e26', '#514d3e'];
  m.part('track', { tones: tr, dir: [0, 0, 1], d: 3.2 }).part('wheel', { tones: ['#23211a', '#403d2f', '#6b664e', '#969070'], dir: [0, 1, 0], add: .22 }).part('hull', { tones: t, dir: [1, 0, 0], len: 7 }).part('skirt', { tones: t, dir: [0, 0, 1], add: -.04 }).part('turret', { tones: t, dir: [0, .2, 1], len: 7, add: .03 }).part('gun', { tones: t, dir: [1, 0, 0], satin: true, add: .04 }).part('hole', { tones: ['#050505', '#0c0c0a'], dir: [1, 0, 0] }).part('kit', { tones: ['#17170f', '#2e2d1f', '#504d37', '#7a7556'], dir: [0, 0, 1] }).part('lens', { tones: ['#4a1512', '#9b2f22', '#d9603a'], dir: [1, 0, 0] });
  m.extrude('hull', [[74, -3], [82, -9], [68, -21], [-70, -21], [-78, -4], [-72, 2], [44, 2]], -28, 28); m.extrude('hull', [[70, -2], [44, 3.4], [-74, 3.4], [-74, -3], [70, -4]], -45, 45);
  m.both(s => {
    m.extrude('track', [[77, -6], [81, -13], [76, -20], [60, -30], [-60, -30], [-76, -20], [-78, -8], [-72, -3], [70, -3]], 27, 44); for (const y of [58, 36, 14, -8, -30, -52]) { m.xfS = 0; m.rod('wheel', [44, y, -21], [45.6, y, -21], 9.4, 9.4, 20); }
    m.extrude('skirt', [[66, -2], [60, -14], [-66, -14], [-74, -3]], 45.6, 47, 0); for (const y of [40, 18, -4, -26, -48]) m.line([[47.4, y, -3], [47.4, y, -13.6]], ln, 1.7);
    m.rod('lens', [36, 71, -4], [36, 73, -4.6], 2.6);
  });
  // Turm: keilförmige Front
  m.plate('turret', [[-7, 34, 8, .1], [7, 34, 8, .1], [31, 14, 21, .1], [-31, 14, 21, .1]]);
  const top = [[-20, 16, 22], [20, 16, 22], [30, 8, 22], [30, -40, 22], [-30, -40, 22], [-30, 8, 22]], bot = [[-10, 36, 4], [10, 36, 4], [37, 10, 4], [36, -42, 4], [-36, -42, 4], [-37, 10, 4]];
  for (let i = 1; i < 5; i++) m.tri('turret', top[0], top[i], top[i + 1]); for (let i = 0; i < 6; i++) { const j = (i + 1) % 6; m.quad('turret', bot[i], bot[j], top[j], top[i]); }
  m.extrude('kit', [[-40, 6], [-54, 6], [-54, 19], [-40, 20]], -31, 31); m.rod('kit', [14, -14, 22], [14, -14, 27], 8.4, 8, 18); m.rod('kit', [-13, -8, 22], [-13, -8, 25], 7.6, 7.2, 18); m.extrude('turret', [[10, 22], [10, 29], [0, 29], [-2, 22]], -24, -15, .05); m.plate('lens', [[-23, 10.4, 23.4, .2], [-16, 10.4, 23.4, .2], [-16, 10.4, 27.6, .2], [-23, 10.4, 27.6, .2]]);
  m.rod('gun', [0, 26, 12], [0, 44, 12.6], 6, 5); m.rod('gun', [0, 44, 12.6], [0, 122, 15], 3.3, 3); m.rod('gun', [0, 76, 13.6], [0, 90, 14], 4.8); m.rod('gun', [0, 117, 14.8], [0, 126, 15.1], 4.2); m.rod('hole', [0, 126, 15.1], [0, 126.6, 15.12], 2.6);
  m.rod('kit', [14, -8, 30], [14, 16, 32], 1.3); m.rod('kit', [14, -14, 30], [14, -4, 31], 2.4); m.rod('kit', [-26, -36, 22], [-28, -40, 62], .55); m.rod('kit', [26, -36, 22], [28, -40, 56], .55);
  m.line([[-20, 15.6, 22.4], [20, 15.6, 22.4]], ln, 1.6); m.line([[-30, 8, 22.4], [-20, 15.6, 22.4]], ln, 1.4); m.line([[0, 36, 5], [0, 17, 22]], ln, 1.5); m.line([[-28, 60, 0], [28, 60, 0]], ln, 1.5); m.line([[-45, 45, 3.6], [45, 45, 3.6]], ln, 1.5);
  return m;
};
/** Lasergelenkte Bombe mit Klappflügeln */
export const bomb = (t, o = {}) => {
  const m = new Mesh();
  m.part('fins', { tones: o.fins || ['#1e2220', '#3a403b', '#646b61', '#979c8c'], dir: [0, 1, 0] }).part('body', { tones: t, dir: [1, 0, 0], satin: true, puff: 5, len: 9 }).part('band', { tones: ['#7a5a13', '#b98a22', '#e4bd4e'], dir: [1, 0, 0], satin: true }).part('seek', { tones: ['#15181a', '#30363a', '#5b646a', '#98a2a6'], dir: [1, 0, 0], satin: true }).part('eye', { tones: ['#5e1410', '#b5321f', '#f0a07a'], dir: [1, 0, 0] });
  m.loft('eye', [[98, .5, .5, 0], [97, 2.6, 2.6, 0], [94, 3.6, 3.6, 0]]); m.loft('seek', [[94, 4.4, 4.4, 0], [88, 5.6, 5.6, 0], [78, 5.8, 5.8, 0], [66, 8.6, 8.6, 0]]);
  m.loft('body', [[66, 8.6, 8.6, 0], [56, 13, 13, 0], [42, 16.4, 16.4, 0], [28, 17.4, 17.4, 0], [-10, 17.4, 17.4, 0], [-36, 14, 14, 0], [-52, 10.6, 10.6, 0], [-88, 10, 10, 0]]); m.loft('band', [[52, 14.6, 14.6, 0], [46, 16, 16, 0]]);
  for (let i = 0; i < 4; i++) { const a = (45 + i * 90) * D, c = Math.cos(a), s = Math.sin(a), P = (r, y, w = .8) => [c * r, y, s * r, w]; m.plate('fins', [P(9, -46), P(38, -66, .5), P(38, -86, .5), P(9, -86)]); m.plate('fins', [P(5, 88), P(20, 76, .5), P(20, 70, .5), P(7, 74)]); }
  m.line([[-10, -52, 4], [0, -52, 11.4], [10, -52, 4]], '#22261f', 2); m.line([[0, 30, 18], [0, -34, 15]], '#30362b', 1.5);
  return m;
};
