// Zeichenhilfen für die Motive der Patch-Werkstatt.
import { tones, ramp, polyPath, sample } from './engine.js';
import { INK, D } from './motive.js';

/** Garnreihen von dunkel nach hell */
export const F = {
  braun: ['#2a1d12', '#46321f', '#6a4d2f', '#93714a', '#bb9c70'], creme: ['#8d8168', '#b5a888', '#d6cbaa', '#ece4cb'], weiss: ['#8e938f', '#bcbfb7', '#e0dfd4', '#f7f4ea'], elfenbein: ['#7d735a', '#aa9f80', '#d2c8a8', '#efe8cf'],
  gold: ['#5a4214', '#8a6724', '#b8923f', '#d8b75c', '#f1de9f'], silber: ['#4a555c', '#7a868c', '#a9b2b4', '#cfd4d1', '#eceee9'], stahl: ['#262c31', '#4a545b', '#7a868d', '#aeb8bc', '#e4e7e4'], grau: ['#23282c', '#3b4349', '#5c666d', '#828d94', '#aab3b8'],
  schwarz: ['#090b0d', '#14181b', '#232a2f', '#394349'], rot: ['#3f0f0f', '#701c1a', '#9c3029', '#c04e3f'], glut: ['#5c120c', '#8f2411', '#c4441a', '#e57a24', '#f3b03a', '#f8dc7c'], orange: ['#6b2d0e', '#a24a16', '#cf6f28', '#e8973f', '#f4bd72'],
  gelb: ['#8a5c10', '#c08a1c', '#e6b52e', '#f6d860'], gruen: ['#16241a', '#24402b', '#3a6340', '#5c8a58', '#8db280'], oliv: ['#1c2015', '#30361f', '#474e2f', '#626a43', '#868b61', '#aaab84'], blau: ['#0f1b33', '#1b315c', '#2b4a86', '#4a70ac', '#86a6cc'],
  himmel: ['#2b4a66', '#40637f', '#6286a0', '#8fabb8', '#bccac8'], wasser: ['#152c48', '#20405f', '#305877', '#5a8096', '#93b1b8'], leder: ['#2a160c', '#4b2a16', '#734525', '#9c693d', '#c49a68'], holz: ['#3a2211', '#5d3a1d', '#83562d', '#a97a47', '#cda572'],
  glas: ['#0a1012', '#14222a', '#2b4552', '#6b93a0', '#d5e4e2'], violett: ['#17122a', '#2a2148', '#43366b', '#695a94', '#9c90bd'], tuerkis: ['#0f2c2f', '#1b4c4e', '#2f7371', '#5fa19a', '#a5cfc4'],
};

/** Längsachse einer Form: Winkel in Grad, Länge und Breite */
const axis = pts => {
  let x = 0, y = 0, a = 0, b = 0, c = 0; for (const p of pts) { x += p[0]; y += p[1]; } x /= pts.length; y /= pts.length;
  for (const [u, v] of pts) { a += (u - x) ** 2; b += (v - y) ** 2; c += (u - x) * (v - y); }
  const t = .5 * Math.atan2(2 * c, a - b), co = Math.cos(t), si = Math.sin(t); let l0 = 1e9, l1 = -1e9, w0 = 1e9, w1 = -1e9;
  for (const [u, v] of pts) { const l = u * co + v * si, w = -u * si + v * co; l0 = Math.min(l0, l); l1 = Math.max(l1, l); w0 = Math.min(w0, w); w1 = Math.max(w1, w); }
  return { a: t / D, l: l1 - l0, w: w1 - w0 };
};
const box = pts => pts.reduce((b, [x, y]) => [Math.min(b[0], x), Math.min(b[1], y), Math.max(b[2], x), Math.max(b[3], y)], [1e9, 1e9, -1e9, -1e9]);

/**
 * Eine Form sticken: dunkle Kontur, darüber Satin (schmale Formen) oder Füllstich (breite).
 * d: Pfad oder Punkte. farbe: Garnreihe, einzelne Farbe oder Funktion. o.r: Licht von dunkel nach hell [x0, y0, x1, y1]. o.ink: Breite der Kontur, 0 = keine.
 */
export const teil = (P, d, farbe, o = {}) => {
  const p = typeof d === 'string' ? d : polyPath(d), pts = sample(p, 2), ax = axis(pts), b = box(pts), satin = o.satin ?? ax.w < 30;
  if (o.ink !== 0) P.fill(p, o.inkc || INK, { grow: o.ink ?? 2.4, lift: o.il ?? .8, a: ax.a + 60 });
  const c = Array.isArray(farbe) ? tones(farbe, o.f || ramp(...(o.r || [b[2] - (b[2] - b[0]) * .15, b[3], b[0] + (b[2] - b[0]) * .15, b[1]])), o.mix ?? .22) : farbe;
  P.fill(p, c, { satin, a: o.a ?? (satin ? ax.a + 72 : ax.a), puff: o.puff ?? (satin ? Math.min(6, 2 + ax.w * .16) : 0), lift: o.lift ?? 1.4, len: o.len || 8, ...(o.bend && { bend: o.bend }), ...(o.polar && { polar: o.polar }), ...(o.max && { max: o.max }) });
  return p;
};

/** Zeichnung aus einem kleinen SVG-Text sticken (g und path mit transform, circle), so wie die Motive der Orden aufgebaut sind */
export const svg = (P, text, farbe, o = {}) => {
  const tag = /<(\/?)(g|path|circle)\b([^>]*)>/g, get = (s, n) => (s.match(new RegExp(`(?:^|\\s)${n}="([^"]*)"`)) || [])[1], stack = [P.M]; let m;
  const place = (M, t) => { for (const [, f, v] of (t || '').matchAll(/(\w+)\(([^)]*)\)/g)) { const n = v.split(/[\s,]+/).filter(Boolean).map(Number); M = f === 'translate' ? M.translate(n[0], n[1] || 0) : f === 'rotate' ? (n.length > 1 ? M.translate(n[1], n[2]).rotate(n[0]).translate(-n[1], -n[2]) : M.rotate(n[0])) : M.scale(n[0], n[1] ?? n[0]); } return M; };
  const old = P.M;
  while ((m = tag.exec(text))) {
    const [, end, kind, at] = m;
    if (kind === 'g') { if (end) stack.pop(); else stack.push(place(stack.at(-1), get(at, 'transform'))); continue; }
    P.M = place(stack.at(-1), get(at, 'transform')); P.inv = null;
    const d = kind === 'circle' ? (r => { const x = +get(at, 'cx') || 0, y = +get(at, 'cy') || 0; return `M${x} ${y - r}A${r} ${r} 0 1 1 ${x - .01} ${y - r}Z`; })(+get(at, 'r')) : get(at, 'd'), cut = /--cut/.test(at), w = +get(at, 'stroke-width') || 1, u = o.u || 1;
    if (get(at, 'fill') === 'none') { for (const part of d.match(/M[^M]*/g)) { if (cut) P.run(part, INK, { w: Math.max(1.8, w * u * .9) }); else { P.band(part, w * 1.7, INK, { puff: 0 }); P.band(part, w * 1.15, tones(farbe, () => .6), { puff: 3 }); } } }
    else if (cut) P.fill(d, INK, { a: 0, lift: .8 });
    else { const pts = sample(d, .4), ax = axis(pts), satin = ax.w * u < 34, b = box(pts); P.fill(d, INK, { grow: (o.ink ?? 2) / u, lift: .7 }); P.fill(d, tones(farbe, ramp(b[2], b[3], b[0], b[1])), { satin, a: satin ? ax.a + 74 : ax.a, puff: satin ? 4 : 0, lift: 1.4, len: 8 }); }
  }
  P.M = old; P.inv = null;
};
