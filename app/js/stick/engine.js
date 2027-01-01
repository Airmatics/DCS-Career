// Stick-Simulator: jede Form wird in einzelne Fäden zerlegt, die Fäden werden als Höhenbild gezeichnet und dann beleuchtet.
// Entwurfsfeld -256..256, Arbeitsauflösung 1536, Ausgabe 512.
export const N = 1536, K = 3;
const rad = Math.PI / 180;
export const rng = seed => { let a = seed >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
const lin = c => Math.pow(c / 255, 2.2);
const hexCache = {};
export const hex = h => hexCache[h] ||= [1, 3, 5].map(i => lin(parseInt(h.slice(i, i + 2), 16)));
const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v;
/** Zwei Farben mischen, t = Anteil der zweiten */
export const mix = (a, b, t) => '#' + [1, 3, 5].map(i => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - t) + parseInt(b.slice(i, i + 2), 16) * t).toString(16).padStart(2, '0')).join('');

// Farbverläufe: Skalarfeld 0..1 in lokalen Koordinaten, dazu eine Reihe Garnfarben
export const ramp = (x0, y0, x1, y1) => { const dx = x1 - x0, dy = y1 - y0, q = dx * dx + dy * dy; return (x, y) => ((x - x0) * dx + (y - y0) * dy) / q; };
export const radial = (cx, cy, r0, r1) => (x, y) => (Math.hypot(x - cx, y - cy) - r0) / (r1 - r0);
export const tones = (list, f, mix = .22) => ({ list: list.map(hex), f, mix });

/** SVG-Pfad in Streckenzüge auflösen (M L H V C S Q T A Z, groß und klein). Ohne document, damit es auch im Hintergrund läuft. */
const flat = d => {
  const tok = d.match(/[a-zA-Z]|-?(?:\d+\.?\d*|\.\d+)(?:e-?\d+)?/g), out = []; let i = 0, c = '', x = 0, y = 0, sx = 0, sy = 0, px = 0, py = 0, was = '';
  const n = () => +tok[i++], line = (X, Y) => { out.push([x = X, y = Y]); }, curve = f => { for (let k = 1; k <= 48; k++) out.push(f(k / 48)); [x, y] = out.at(-1); };
  while (i < tok.length) {
    if (/[a-zA-Z]/.test(tok[i])) c = tok[i++]; else if (c === 'M') c = 'L'; else if (c === 'm') c = 'l';
    const rel = c === c.toLowerCase(), C = c.toUpperCase(), ox = rel ? x : 0, oy = rel ? y : 0;
    if (C === 'M') { line(n() + ox, n() + oy); sx = x; sy = y; } else if (C === 'L') line(n() + ox, n() + oy); else if (C === 'H') line(n() + ox, y); else if (C === 'V') line(x, n() + oy); else if (C === 'Z') line(sx, sy);
    else if (C === 'C' || C === 'S') {
      const a = x, b = y, [p, q] = C === 'C' ? [n() + ox, n() + oy] : 'CS'.includes(was) ? [2 * x - px, 2 * y - py] : [x, y], r = n() + ox, t = n() + oy, X = n() + ox, Y = n() + oy; px = r; py = t;
      curve(u => { const v = 1 - u; return [v * v * v * a + 3 * v * v * u * p + 3 * v * u * u * r + u * u * u * X, v * v * v * b + 3 * v * v * u * q + 3 * v * u * u * t + u * u * u * Y]; });
    } else if (C === 'Q' || C === 'T') {
      const a = x, b = y, [p, q] = C === 'Q' ? [n() + ox, n() + oy] : 'QT'.includes(was) ? [2 * x - px, 2 * y - py] : [x, y], X = n() + ox, Y = n() + oy; px = p; py = q;
      curve(u => { const v = 1 - u; return [v * v * a + 2 * v * u * p + u * u * X, v * v * b + 2 * v * u * q + u * u * Y]; });
    } else if (C === 'A') {
      const a = x, b = y; let r = n(), q = n(); const h = n() * rad, big = n(), sw = n(), X = n() + ox, Y = n() + oy;
      const ch = Math.cos(h), sh = Math.sin(h), mx = (a - X) / 2, my = (b - Y) / 2, X1 = ch * mx + sh * my, Y1 = -sh * mx + ch * my, l = Math.sqrt(X1 * X1 / r / r + Y1 * Y1 / q / q); if (l > 1) { r *= l; q *= l; }
      const k = (big === sw ? -1 : 1) * Math.sqrt(Math.max(0, (r * r * q * q - r * r * Y1 * Y1 - q * q * X1 * X1) / (r * r * Y1 * Y1 + q * q * X1 * X1))), cx1 = k * r * Y1 / q, cy1 = -k * q * X1 / r, cx = ch * cx1 - sh * cy1 + (a + X) / 2, cy = sh * cx1 + ch * cy1 + (b + Y) / 2;
      const t0 = Math.atan2((Y1 - cy1) / q, (X1 - cx1) / r); let dt = Math.atan2((-Y1 - cy1) / q, (-X1 - cx1) / r) - t0; if (sw && dt < 0) dt += 2 * Math.PI; if (!sw && dt > 0) dt -= 2 * Math.PI;
      for (let j = 1; j <= 180; j++) { const t = t0 + dt * j / 180, u = r * Math.cos(t), v = q * Math.sin(t); out.push([ch * u - sh * v + cx, sh * u + ch * v + cy]); } x = X; y = Y;
    } else throw new Error('Pfad: ' + c);
    was = C;
  }
  return out;
};
/** Pfad in gleichmäßige Punkte zerlegen */
export const sample = (d, step = 1) => {
  if (Array.isArray(d)) return d;
  const p = flat(d), cum = [0]; for (let i = 1; i < p.length; i++) cum.push(cum[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]));
  const L = cum.at(-1), n = Math.max(2, Math.round(L / step)), out = [];
  for (let i = 0, k = 1; i <= n; i++) { const s = L * i / n; while (k < p.length - 1 && cum[k] < s) k++; const f = (s - cum[k - 1]) / (cum[k] - cum[k - 1] || 1); out.push([p[k - 1][0] + (p[k][0] - p[k - 1][0]) * f, p[k - 1][1] + (p[k][1] - p[k - 1][1]) * f]); }
  return out;
};
export const polyPath = pts => 'M' + pts.map(p => p.map(v => v.toFixed(2)).join(' ')).join('L') + 'Z';
export const ring = (r, cx = 0, cy = 0) => `M${cx} ${cy - r}A${r} ${r} 0 1 1 ${cx - .01} ${cy - r}Z`;
/** Vieleck mit runden Ecken */
export const rounded = (pts, r) => {
  let d = ''; const n = pts.length;
  pts.forEach((p, i) => {
    const a = pts[(i + n - 1) % n], b = pts[(i + 1) % n], q = Array.isArray(r) ? r[i] : r;
    const la = Math.hypot(a[0] - p[0], a[1] - p[1]), lb = Math.hypot(b[0] - p[0], b[1] - p[1]), k = Math.min(q, la / 2, lb / 2);
    const s = [p[0] + (a[0] - p[0]) * k / la, p[1] + (a[1] - p[1]) * k / la], e = [p[0] + (b[0] - p[0]) * k / lb, p[1] + (b[1] - p[1]) * k / lb];
    d += `${i ? 'L' : 'M'}${s[0].toFixed(2)} ${s[1].toFixed(2)}Q${p[0]} ${p[1]} ${e[0].toFixed(2)} ${e[1].toFixed(2)}`;
  });
  return d + 'Z';
};

/** Stufen von Schwarz über die Garnfarbe bis zum Glanz: [Helligkeit 0..1, r, g, b] */
export const dye = color => { const c = hex(color), k = (t, w) => c.map(v => v * t + (1 - v) * w); return [[0, ...k(.012, 0)], [.34, ...k(.17, 0)], [.6, ...k(.78, 0)], [.78, ...k(1, .04)], [1, ...k(1, .3)]]; };
export const shadeOf = (stops, [r, g, b]) => { const l = Math.pow(clamp(r * .3 + g * .55 + b * .15), 1 / 2.2); let i = 1; while (i < stops.length - 1 && stops[i][0] < l) i++; const a = stops[i - 1], z = stops[i], t = clamp((l - a[0]) / (z[0] - a[0])); return [1, 2, 3].map(j => a[j] + (z[j] - a[j]) * t); };

const SHARED = {};
const maskCanvas = () => { if (!SHARED.c) { SHARED.c = new OffscreenCanvas(N, N); SHARED.x = SHARED.c.getContext('2d', { willReadFrequently: true }); } return SHARED.x; };

export class Patch {
  constructor(seed = 1) {
    this.R = rng(seed); this.H = new Float32Array(N * N); this.C = new Float32Array(N * N * 3); this.TX = new Float32Array(N * N); this.TY = new Float32Array(N * N);
    this.L = new Uint16Array(N * N); this.G = new Float32Array(N * N); this.A = new Uint8Array(N * N); this.id = 0; this.M = new DOMMatrix(); this.clipM = null; this.stack = [];
  }
  // --- Koordinaten
  with({ x = 0, y = 0, s = 1, sx, sy, r = 0, fx = false }, fn) {
    const old = this.M; this.M = old.multiply(new DOMMatrix().translate(x, y).rotate(r).scale((sx ?? s) * (fx ? -1 : 1), sy ?? s)); this.inv = null; fn(); this.M = old; this.inv = null;
  }
  mirror(fn) { fn(1); this.with({ fx: true }, () => fn(-1)); }
  px(x, y) { const m = this.M; return [(m.a * x + m.c * y + m.e) * K + N / 2, (m.b * x + m.d * y + m.f) * K + N / 2]; }
  local(X, Y) { const m = this.inv ||= this.M.inverse(), x = (X - N / 2) / K, y = (Y - N / 2) / K; return [m.a * x + m.c * y + m.e, m.b * x + m.d * y + m.f]; }
  ang(deg) { const m = this.M, c = Math.cos(deg * rad), s = Math.sin(deg * rad); return Math.atan2(m.b * c + m.d * s, m.a * c + m.c * s); }
  // --- Masken
  mask(shape, grow = 0) {
    if (shape.m) return shape;
    const c = maskCanvas(), m = this.M, [bx, by, bw, bh] = this.reach(shape, grow); if (!bw) return { m: new Uint8Array(N * N), x0: N, y0: N, x1: -1, y1: -1 }; c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(bx, by, bw, bh); c.setTransform(m.a * K, m.b * K, m.c * K, m.d * K, m.e * K + N / 2, m.f * K + N / 2);
    c.fillStyle = c.strokeStyle = '#fff'; c.lineJoin = 'round'; c.lineCap = 'round'; c.globalCompositeOperation = 'source-over';
    for (const s of Array.isArray(shape) ? shape : [shape]) {
      if (typeof s === 'function') { s(c); continue; }
      const p = new Path2D(s); c.fill(p, 'evenodd'); if (grow) { c.lineWidth = grow * 2; c.stroke(p); }
    }
    const d = c.getImageData(bx, by, bw, bh).data, out = new Uint8Array(N * N); let x0 = N, y0 = N, x1 = -1, y1 = -1;
    for (let v = 0, i = 3; v < bh; v++) for (let u = 0, y = by + v; u < bw; u++, i += 4) if (d[i] > 127) { const x = bx + u; out[y * N + x] = 1; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    return { m: out, x0, y0, x1, y1 };
  }
  /** Bereich in Pixeln, den eine Form höchstens belegt: [x, y, Breite, Höhe] */
  reach(shape, grow) {
    let x0 = N, y0 = N, x1 = 0, y1 = 0; const m = this.M, e = grow * Math.hypot(m.a, m.b, m.c, m.d) * K + 2;
    for (const s of Array.isArray(shape) ? shape : [shape]) { if (typeof s === 'function') return [0, 0, N, N]; for (const p of flat(s)) { const [x, y] = this.px(p[0], p[1]); if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; } }
    x0 = clamp(Math.floor(x0 - e), 0, N); y0 = clamp(Math.floor(y0 - e), 0, N); x1 = clamp(Math.ceil(x1 + e), 0, N); y1 = clamp(Math.ceil(y1 + e), 0, N); return x1 > x0 && y1 > y0 ? [x0, y0, x1 - x0, y1 - y0] : [0, 0, 0, 0];
  }
  static boxOf(out) { let x0 = N, y0 = N, x1 = -1, y1 = -1; for (let y = 0, i = 0; y < N; y++) for (let x = 0; x < N; x++, i++) if (out[i]) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; } return { m: out, x0, y0, x1, y1 }; }
  /** Maske um r Entwurfseinheiten vergrößern */
  grow(mask, r) {
    const c = maskCanvas(), img = new ImageData(N, N), R = r * K; for (let i = 0; i < N * N; i++) if (mask.m[i]) img.data[i * 4 + 3] = 255;
    const t = new OffscreenCanvas(N, N); t.getContext('2d').putImageData(img, 0, 0); c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, N, N); c.globalCompositeOperation = 'source-over';
    for (let k = 0; k < 28; k++) c.drawImage(t, Math.cos(k * Math.PI / 14) * R, Math.sin(k * Math.PI / 14) * R); c.drawImage(t, 0, 0);
    const d = c.getImageData(0, 0, N, N).data, out = new Uint8Array(N * N); for (let i = 0; i < N * N; i++) out[i] = d[i * 4 + 3] > 127 ? 1 : 0;
    return Patch.boxOf(out);
  }
  clip(shape, fn) { const old = this.clipM, m = this.mask(shape).m; if (old) for (let i = 0; i < m.length; i++) m[i] &= old[i]; this.clipM = m; fn(); this.clipM = old; }
  // --- Untergrundhöhe grob mitteln, damit neue Lagen aufliegen
  begin(lift) {
    this.id++; this.lift = lift; const g = 16, w = N / g, B = new Float32Array(w * w), H = this.H; this.gw = w;
    for (let j = 0; j < w; j++) for (let i = 0; i < w; i++) { let s = 0; for (let y = 2; y < g; y += 4) for (let x = 2; x < g; x += 4) s += H[(j * g + y) * N + i * g + x]; B[j * w + i] = s / 16; }
    const O = new Float32Array(w * w); for (let j = 0; j < w; j++) for (let i = 0; i < w; i++) { let s = 0, n = 0; for (let y = -1; y < 2; y++) for (let x = -1; x < 2; x++) { const a = i + x, b = j + y; if (a >= 0 && b >= 0 && a < w && b < w) { s += B[b * w + a]; n++; } } O[j * w + i] = s / n; }
    this.B = O;
  }
  base(x, y) { const w = this.gw, a = clamp(x / 16 - .5, 0, w - 1.01), b = clamp(y / 16 - .5, 0, w - 1.01), i = a | 0, j = b | 0, u = a - i, v = b - j, B = this.B, k = j * w + i; return (B[k] * (1 - u) + B[k + 1] * u) * (1 - v) + (B[k + w] * (1 - u) + B[k + w + 1] * u) * v; }
  pick(color, X, Y) { const c = this.yarn(color, X, Y); return this.tint ? this.tint(c) : c; }
  yarn(color, X, Y) {
    if (typeof color === 'string') return hex(color);
    const [x, y] = this.local(X, Y);
    if (typeof color === 'function') { const c = color(x, y, this.R, X, Y); return typeof c === 'string' ? hex(c) : c; }
    const n = color.list.length, v = color.f(x, y) + (this.R() - .5) * color.mix; return color.list[clamp(Math.floor(v * n), 0, n - 1)];
  }
  /** Alles innerhalb von fn in Tönen einer einzigen Garnfarbe sticken. Hell und Dunkel des Motivs bleiben erhalten. */
  dyed(color, fn) {
    if (!color) return fn();
    const old = this.tint, stops = dye(color); this.tint = c => shadeOf(stops, c); fn(); this.tint = old;
  }
  /** Ein Faden von (x0,y0) nach (x1,y1) in Pixeln; puff = Wölbung, dive = Eintauchen an den Enden, gloss = Glanz */
  thread(x0, y0, x1, y1, r, rgb, puff = 0, dive = 2.4, gloss = 1, skew = 0) {
    const { H, C, TX, TY, L, G, A, id, clipM } = this, R = this.R; let dx = x1 - x0, dy = y1 - y0; const len = Math.hypot(dx, dy); if (len < .8) return; dx /= len; dy /= len;
    const b0 = this.base(x0, y0) + this.lift, b1 = this.base(x1, y1) + this.lift, bm = Math.max(this.base((x0 + x1) / 2, (y0 + y1) / 2) + this.lift, (b0 + b1) / 2);
    const v = 1 + (R() - .5) * .13, cr = rgb[0] * v * (1 + (R() - .5) * .04), cg = rgb[1] * v, cb = rgb[2] * v * (1 + (R() - .5) * .04), tw = R() * 6.28, hump = r * .92, dz = (R() - .5) * .5;
    const xm = Math.abs(dx) >= Math.abs(dy), half = r / (xm ? Math.abs(dx) : Math.abs(dy)) + 1, ext = r * .5, s0 = xm ? Math.min(x0, x1) - ext : Math.min(y0, y1) - ext, s1 = xm ? Math.max(x0, x1) + ext : Math.max(y0, y1) + ext, end = Math.min(9, len * .32);
    for (let s = Math.max(0, Math.ceil(s0)); s <= s1 && s < N; s++) {
      const c = xm ? y0 + (s - x0) * dy / dx : x0 + (s - y0) * dx / dy;
      for (let q = Math.max(0, Math.ceil(c - half)), e = Math.min(N - 1, c + half); q <= e; q++) {
        const px = xm ? s : q, py = xm ? q : s, ax = px - x0, ay = py - y0, u = ax * dx + ay * dy, t = (ax * dy - ay * dx) / r;
        const o = u < 0 ? u / ext : u > len ? (u - len) / ext : 0, rr = t * t + o * o; if (rr >= 1) continue;
        const i = py * N + px; if (clipM && !clipM[i]) continue;
        const w = clamp(u / len), ed = Math.min(u, len - u), sag = ed < end ? dive * (1 - Math.max(0, ed) / end) ** 2 : 0, ww = skew ? Math.pow(w, 1 + skew) : w;
        const bas = w < .5 ? b0 + (bm - b0) * w * 2 : bm + (b1 - bm) * (w - .5) * 2;
        const h = bas + dz + puff * Math.sqrt(Math.max(0, 4 * ww * (1 - ww))) + hump * Math.sqrt(1 - rr) - sag + .32 * Math.sin(u * .85 + t * 2.4 + tw);
        if (L[i] === id && H[i] >= h) continue;
        H[i] = h; L[i] = id; TX[i] = dx; TY[i] = dy; G[i] = gloss; A[i] = 1; const j = i * 3, k = .93 + .07 * Math.sin(u * .85 + t * 2.4 + tw); C[j] = cr * k; C[j + 1] = cg * k; C[j + 2] = cb * k;
      }
    }
  }
  row(points, inside, color, o, idx) {
    // points: Funktion t -> [x,y], t in Pixeln entlang des Fadens; inside: Maske
    const { m } = inside, R = this.R; let start = null, last = 0;
    const emit = (a, b) => {
      const L = b - a; if (L < 2) return; a -= R() * o.rag; b += R() * o.rag; const cuts = [a];
      if (o.satin) { if (L > o.max) { const n = Math.ceil(L / o.max); for (let k = 1; k < n; k++) cuts.push(a + L * (k + (R() - .5) * .55) / n); } }
      else { const off = [0, .5, .25, .75, .12, .62, .37, .87][idx & 7] * o.len, first = Math.floor((a - off) / o.len) + 1; for (let k = first; off + k * o.len < b - o.len * .25; k++) { const t = off + k * o.len + (R() - .5) * o.len * .3; if (t > a + o.len * .25) cuts.push(t); } }
      cuts.push(b);
      for (let k = 1; k < cuts.length; k++) { const p = points(cuts[k - 1]), q = points(cuts[k]); this.thread(p[0], p[1], q[0], q[1], o.r, this.pick(color, (p[0] + q[0]) / 2, (p[1] + q[1]) / 2), o.puff, o.dive, o.gloss); }
    };
    for (let t = o.t0; t <= o.t1; t += 1) { const p = points(t), x = p[0] | 0, y = p[1] | 0, ok = x >= 0 && y >= 0 && x < N && y < N && m[y * N + x]; if (ok) { if (start === null) start = t; last = t; } else if (start !== null) { emit(start, last); start = null; } }
    if (start !== null) emit(start, last);
  }
  opts(o) { const d = (o.d ?? 2.35) * K; return { satin: false, len: 11 * K, max: 46 * K, rag: 1.6, lift: 2.2, puff: 0, dive: o.satin ? 4 : 1.7, gloss: o.satin ? 1.15 : .85, ...o, ...(o.len ? { len: o.len * K } : {}), ...(o.max ? { max: o.max * K } : {}), d, r: d * .62 }; }
  /** Fläche füllen. a = Fadenrichtung in Grad; polar: {x,y} radial oder {x,y,around:true} konzentrisch */
  fill(shape, color, opt = {}) {
    const M = this.mask(shape, opt.grow || 0), o = this.opts(opt), R = this.R; if (M.x1 < 0) return M; this.begin(o.lift);
    if (o.polar) {
      const [cx, cy] = this.px(o.polar.x || 0, o.polar.y || 0), far = Math.max(...[[M.x0, M.y0], [M.x1, M.y0], [M.x0, M.y1], [M.x1, M.y1]].map(([x, y]) => Math.hypot(x - cx, y - cy))) + 2;
      if (o.polar.around) { for (let r = o.d / 2, i = 0; r < far; r += o.d, i++) { const q = r + (R() - .5) * .8, w = R() * 6.28; o.t0 = 0; o.t1 = q * 6.283; const e = { ...o, len: Math.min(o.len, Math.max(9, q * .5)) }; this.row(t => [cx + q * Math.cos(t / q + w), cy + q * Math.sin(t / q + w)], M, color, e, i); } }
      else { // radial: Reihen halbieren sich nach innen
        for (let lo = 0, hi = 0, i = 0, r0 = 0; r0 < far; r0 = hi) { hi = r0 === 0 ? 24 * K : r0 * 1.75; lo = r0; const n = Math.ceil(6.283 * hi * .82 / o.d); for (let k = 0; k < n; k++) { const a = (k + (R() - .5) * .25) / n * 6.283, c = Math.cos(a), s = Math.sin(a); o.t0 = Math.max(0, lo - R() * 26); o.t1 = Math.min(far, hi + R() * 26); this.row(t => [cx + c * t, cy + s * t], M, color, o, i++); } }
      }
      return M;
    }
    const a = this.ang(o.a ?? 0), c = Math.cos(a), s = Math.sin(a), pr = [[M.x0, M.y0], [M.x1, M.y0], [M.x0, M.y1], [M.x1, M.y1]], ss = pr.map(([x, y]) => -x * s + y * c), tt = pr.map(([x, y]) => x * c + y * s);
    o.t0 = Math.min(...tt) - 2; o.t1 = Math.max(...tt) + 2; const smin = Math.min(...ss), smax = Math.max(...ss), bend = (o.bend || 0) / K;
    for (let q = Math.floor(smin / o.d) * o.d - (bend ? 60 * K : 0), i = 0, tm = (o.t0 + o.t1) / 2; q <= smax + (bend ? 60 * K : 0); q += o.d, i++) { const w = q + (R() - .5) * .9, tilt = (R() - .5) * .012; this.row(t => { const z = w + (t - tm) * tilt + bend * (t - tm) * (t - tm) * .01; return [t * c - z * s, t * s + z * c]; }, M, color, o, i); }
    return M;
  }
  satin(shape, color, opt = {}) { return this.fill(shape, color, { satin: true, puff: 4, ...opt }); }
  /** Satinband entlang eines Pfads (Fäden quer). w = Breite oder Funktion 0..1 -> Breite */
  band(path, w, color, opt = {}) {
    const o = this.opts({ satin: true, puff: 3.5, slant: .25, ...opt }), pts = sample(path, .5).map(p => this.px(p[0], p[1])), sc = Math.sqrt(Math.abs(this.M.a * this.M.d - this.M.b * this.M.c)), R = this.R; if (!o.same) this.begin(o.lift);
    let acc = 0, next = o.d / 2, total = 0; for (let i = 1; i < pts.length; i++) total += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1], b = pts[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (!l) continue;
      while (next <= acc + l) {
        const f = (next - acc) / l, A = pts[Math.max(0, i - 4)], B = pts[Math.min(pts.length - 1, i + 3)], tl = Math.hypot(B[0] - A[0], B[1] - A[1]) || 1, tx = (B[0] - A[0]) / tl, ty = (B[1] - A[1]) / tl, x = a[0] + (b[0] - a[0]) * f, y = a[1] + (b[1] - a[1]) * f;
        const u = next / total, hw = (typeof w === 'function' ? w(u) : w) * K * (o.abs ? 1 : sc) / 2, s1 = o.slant * hw;
        if (hw > .8) { const j = R() * o.rag, k = R() * o.rag; this.thread(x - ty * (hw + j) - tx * s1, y + tx * (hw + j) - ty * s1, x + ty * (hw + k) + tx * s1, y - tx * (hw + k) + ty * s1, o.r, this.pick(color, x, y), Math.min(o.puff, hw * .5), Math.min(o.dive, hw * .5), o.gloss); }
        next += o.d * (1 + (R() - .5) * .08);
      }
      acc += l;
    }
  }
  /** Laufstich entlang eines Pfads; w = Fadenstärke */
  run(path, color, opt = {}) {
    const o = { w: 2.4, len: 7, lift: .6, gloss: .9, ...opt }, pts = sample(path, .5).map(p => this.px(p[0], p[1])); if (!o.same) this.begin(o.lift); let a = pts[0], acc = 0; const step = o.len * K;
    for (let i = 1; i < pts.length; i++) { acc += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); if (acc >= step || i === pts.length - 1) { this.thread(a[0], a[1], pts[i][0], pts[i][1], o.w * K / 2, this.pick(color, a[0], a[1]), 0, 1.4, o.gloss); a = pts[i]; acc = 0; } }
  }
  /** Köpergewebe als Grundstoff */
  twill(shape, color, opt = {}) {
    const M = this.mask(shape), { H, C, TX, TY, L, G, A } = this, c = hex(color), p = 6.4, id = ++this.id, R = this.R, j0 = Array.from({ length: 400 }, () => 1 + (R() - .5) * .12), j1 = Array.from({ length: 400 }, () => 1 + (R() - .5) * .1);
    for (let y = M.y0; y <= M.y1; y++) for (let x = M.x0; x <= M.x1; x++) {
      const i = y * N + x; if (!M.m[i]) continue; const a = x / p, k = a | 0, t = (a - k) * 2 - 1, b = y / (p * 1.02) + k, f = (b / 3 - Math.floor(b / 3)) * 3; let h, v, tx = 0, ty = 1;
      if (f < 2.05) { const u = f / 2.05 * 2 - 1; h = 2.3 * Math.sqrt(1 - t * t * .96) * (1 - .55 * u * u); v = j0[k % 400]; } else { const u = (f - 2.05) / .95 * 2 - 1; h = 1.1 * (1 - u * u); v = .8 * j1[(y / p | 0) % 400]; tx = 1; ty = 0; }
      H[i] = h + (opt.h || 0); L[i] = id; TX[i] = tx; TY[i] = ty; G[i] = .22; A[i] = 1; C[i * 3] = c[0] * v; C[i * 3 + 1] = c[1] * v; C[i * 3 + 2] = c[2] * v;
    }
    return M;
  }
  /** Gekettelter Rand: dicke, schräg gewickelte Schlaufen */
  merrow(outline, w, color, opt = {}) {
    const o = { pitch: 5.4, strands: 3, slant: .34, puff: 13, lift: 1.5, ...opt }, raw = sample(outline, .6), R = this.R; this.begin(o.lift); const pts = raw.slice(0, -1).map(p => this.px(p[0], p[1])), n = pts.length;
    let area = 0; for (let i = 0; i < n; i++) { const a = pts[i], b = pts[(i + 1) % n]; area += a[0] * b[1] - b[0] * a[1]; } const sg = area > 0 ? 1 : -1;
    const cum = [0]; for (let i = 0; i < n; i++) { const a = pts[i], b = pts[(i + 1) % n]; cum.push(cum[i] + Math.hypot(b[0] - a[0], b[1] - a[1])); } const T = cum[n], cnt = Math.round(T / (o.pitch * K)), pit = T / cnt;
    const at = s => { s = (s % T + T) % T; let lo = 0, hi = n; while (hi - lo > 1) { const m = lo + hi >> 1; if (cum[m] <= s) lo = m; else hi = m; } const a = pts[lo % n], b = pts[(lo + 1) % n], f = (s - cum[lo]) / (cum[lo + 1] - cum[lo] || 1); return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]; };
    const nor = s => { const a = at(s - 14), b = at(s + 14), l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [sg * (b[1] - a[1]) / l, -sg * (b[0] - a[0]) / l]; }, W = w * K, sl = o.slant * W; const r = pit / o.strands * .64;
    // Unterlage in dunklerem Ton, damit zwischen den Schlaufen Tiefe entsteht
    for (let i = 0; i < cnt; i++) {
      const jit = (R() - .5) * 1.6, ex = (R() - .5) * 2.2, c = this.pick(typeof color === 'function' ? color(i, cnt) : color, 0, 0), vv = 1 + (R() - .5) * .08;
      for (let k = 0; k < o.strands; k++) {
        const q = (k - (o.strands - 1) / 2) / o.strands, s = i * pit + q * pit * .94 + jit, crown = 1 - Math.abs(q) * 2 * .5, a = at(s - sl / 2), na = nor(s - sl / 2), b = at(s + sl / 2), nb = nor(s + sl / 2);
        this.thread(a[0] - na[0] * W * .5, a[1] - na[1] * W * .5, b[0] + nb[0] * (W * .5 - 3 + ex), b[1] + nb[1] * (W * .5 - 3 + ex), r, [c[0] * vv, c[1] * vv, c[2] * vv], o.puff * (.86 + .14 * crown) + crown * 4.6, 3, 1);
      }
    }
  }
  // --- Blockschrift aus Satinstrichen
  text(str, opt = {}) {
    const o = { size: 30, w: .2, color: '#ddd', track: .24, x: 0, y: 0, puff: 5, lift: 2.5, d: 2.1, ...opt }, S = o.size / 10, sw = o.w * o.size; let width = 0; const L = [...str].map(ch => { const g = GLYPH[ch] || GLYPH[' ']; const e = { g, x: width }; width += g[0] * S * (o.cond || 1) + o.track * o.size; return e; }); width -= o.track * o.size;
    const draw = (color, w, puff, lift) => { for (const { g, x } of L) { const place = fn => {
      const cx = x + g[0] * S * (o.cond || 1) / 2 - width / 2;
      if (o.arc) { const R0 = o.arc, a = cx / (Math.abs(R0)) / rad; if (o.under) this.with({ x: o.x + R0 * Math.sin(a * rad), y: o.y + R0 * Math.cos(a * rad), r: -a }, fn); else this.with({ x: o.x + R0 * Math.sin(a * rad), y: o.y - R0 * Math.cos(a * rad), r: a }, fn); }
      else this.with({ x: o.x + cx, y: o.y }, fn); };
      place(() => g.slice(1).forEach(st => this.stroke(st.map(([a, b]) => [(a - g[0] / 2) * S * (o.cond || 1), (b - 5) * S]), w, color, { ...o, puff, lift }))); } };
    if (o.edge) draw(o.edge, sw + (o.edgeW || 4.5), 1, 1); draw(o.color, sw, o.puff, o.lift);
    return width;
  }
  /** Strichzug mit Gehrung an den Ecken */
  stroke(p, w, color, opt) {
    const o = this.opts({ satin: true, ...opt }), closed = p.length > 2 && p[0][0] === p.at(-1)[0] && p[0][1] === p.at(-1)[1], q = p.map(a => this.px(a[0], a[1])), hw = w * K / 2, R = this.R; this.begin(o.lift);
    const n = q.length - 1, dir = i => { const a = q[i], b = q[i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[0] - a[0]) / l, (b[1] - a[1]) / l, l]; };
    for (let i = 0; i < n; i++) {
      const [tx, ty, l] = dir(i), miter = (A, B) => { const cr = A[0] * B[1] - A[1] * B[0], d = A[0] * B[0] + A[1] * B[1]; return cr / (1 + d + 1e-6); };
      const mE = i < n - 1 ? miter([tx, ty], dir(i + 1)) : closed ? miter([tx, ty], dir(0)) : null, mS = i > 0 ? miter(dir(i - 1), [tx, ty]) : closed ? miter(dir(n - 1), [tx, ty]) : null;
      const e0 = mS === null ? 0 : -Math.abs(mS) * hw, e1 = mE === null ? l : l + Math.abs(mE) * hw, c = q[i];
      for (let s = e0 + o.d * .4; s <= e1 - o.d * .2; s += o.d) {
        let lo = -hw, hi = hw; // v entlang Normale (-ty,tx)
        if (mE !== null && Math.abs(mE) > 1e-4) { const lim = (l - s) / mE; if (mE > 0) hi = Math.min(hi, lim); else lo = Math.max(lo, lim); }
        if (mS !== null && Math.abs(mS) > 1e-4) { const lim = s / mS; if (mS > 0) hi = Math.min(hi, lim); else lo = Math.max(lo, lim); }
        if (hi - lo < 2.5) continue; const g = (hi - lo) / (2 * hw), j = R() * 1.4, k = R() * 1.4, x = c[0] + tx * s, y = c[1] + ty * s;
        this.thread(x - ty * (lo - j), y + tx * (lo - j), x - ty * (hi + k), y + tx * (hi + k), o.r, this.pick(color, x, y), o.puff * g, 3 * g, 1.1);
      }
    }
  }
  // --- Beleuchtung und Ausgabe
  async finish(o = {}) {
    const { H, C, TX, TY, G, A } = this, n = N * N, q0 = o.q || K, S = N / q0;
    const blur = (src, r) => { const t = new Float32Array(n), d = new Float32Array(n), w = 1 / (2 * r + 1); let a = src; for (let pass = 0; pass < 2; pass++) {
      for (let y = 0; y < N; y++) { let s = 0; const o = y * N; for (let x = -r; x <= r; x++) s += a[o + clamp(x, 0, N - 1)]; for (let x = 0; x < N; x++) { t[o + x] = s * w; s += a[o + Math.min(N - 1, x + r + 1)] - a[o + Math.max(0, x - r)]; } }
      for (let x = 0; x < N; x++) { let s = 0; for (let y = -r; y <= r; y++) s += t[clamp(y, 0, N - 1) * N + x]; for (let y = 0; y < N; y++) { d[y * N + x] = s * w; s += t[Math.min(N - 1, y + r + 1) * N + x] - t[Math.max(0, y - r) * N + x]; } } a = d; } return d; };
    const B1 = blur(H, 4), B2 = blur(H, 18), Lx = -.47, Ly = -.6, Lz = .65, hl = Math.hypot(Lx, Ly, Lz + 1), Hx = Lx / hl, Hy = Ly / hl, Hz = (Lz + 1) / hl, l2 = Math.hypot(Lx, Ly), sx = Lx / l2, sy = Ly / l2, tan = Lz / l2;
    const steps = Array.from({ length: 11 }, (_, i) => { const d = 1.6 + i * 2.3; return [Math.round(sy * d) * N + Math.round(sx * d), d * tan * .8]; });
    // großflächige, sanfte Wellen im Stoff
    const wav = (x, y) => .5 * Math.sin(x * .0052 + 1.3 + y * .0021) + .5 * Math.sin(y * .0047 - x * .0016 + .4);
    const out = new Float32Array(S * S * 4);
    for (let y = 2; y < N - 2; y++) for (let x = 2; x < N - 2; x++) {
      const i = y * N + x; if (!A[i]) continue; const h = H[i]; let gx = clamp((H[i + 1] - H[i - 1]) * .5, -2.2, 2.2), gy = clamp((H[i + N] - H[i - N]) * .5, -2.2, 2.2);
      const mx = (B1[i + 3] - B1[i - 3]) / 6, my = (B1[i + 3 * N] - B1[i - 3 * N]) / 6; const ax = gx * .72 + mx * .45, ay = gy * .72 + my * .45, il = 1 / Math.hypot(ax, ay, 1), nx = -ax * il, ny = -ay * il, nz = il;
      let occ = 0; for (const [q, z] of steps) { const k = i + q; if (k >= 0 && k < n) { const v = H[k] - h - z; if (v > occ) occ = v; } } const sh = 1 - .72 * Math.min(1, occ / 5);
      const ao = clamp(1 - .052 * Math.max(0, B1[i] - h) - .03 * Math.max(0, B2[i] - h), .34, 1) * (1 + .006 * clamp(h - B2[i], 0, 9));
      const df = Math.max(0, nx * Lx + ny * Ly + nz * Lz); let tx = TX[i], ty = TY[i]; const tz = gx * tx + gy * ty, tl = 1 / Math.hypot(1, tz), th = (tx * Hx + ty * Hy + tz * Hz) * tl;
      const kk = Math.pow(Math.max(0, 1 - th * th), 11), nh = Math.max(0, nx * Hx + ny * Hy + nz * Hz), sp = kk * Math.pow(nh, 7) * G[i] * sh;
      const lg = 1 + .1 * wav(x, y) - .00013 * (x + y - N), E = (ao * (.34 + .1 * nz) + 1.02 * df * sh) * lg, j = i * 3; const cr = C[j], cg = C[j + 1], cb = C[j + 2], lum = cr * .3 + cg * .55 + cb * .15, sw = sp * lg;
      const k = ((y / q0 | 0) * S + (x / q0 | 0)) * 4; out[k] += cr * E + sw * (cr * .62 + lum * .1 + .035); out[k + 1] += cg * E + sw * (cg * .62 + lum * .1 + .034); out[k + 2] += cb * E + sw * (cb * .62 + lum * .1 + .032); out[k + 3]++;
    }
    const cv = new OffscreenCanvas(S, S), c = cv.getContext('2d'), im = c.createImageData(S, S), k2 = q0 * q0, z = K / q0;
    for (let i = 0; i < S * S; i++) { const a = out[i * 4 + 3]; if (!a) continue; for (let q = 0; q < 3; q++) im.data[i * 4 + q] = 255 * Math.pow(clamp(out[i * 4 + q] / a), 1 / 2.2); im.data[i * 4 + 3] = 255 * a / k2; }
    c.putImageData(im, 0, 0); if (o.shadow === false) return cv; const f = new OffscreenCanvas(S, S), e = f.getContext('2d'); e.shadowColor = 'rgba(0,0,0,.55)'; e.shadowBlur = 5 * z; e.shadowOffsetX = 1.5 * z; e.shadowOffsetY = 2.5 * z; e.drawImage(cv, 0, 0); return f;
  }
}

// Buchstaben als Strichzüge, Höhe 10 (0 oben, 10 unten): [Breite, Strich, Strich, ...]. Achteckige Form wie auf Namensschildern.
const O = w => [[1.5, 0], [w - 1.5, 0], [w, 1.5], [w, 8.5], [w - 1.5, 10], [1.5, 10], [0, 8.5], [0, 1.5], [1.5, 0]];
export const GLYPH = {
  ' ': [3], '.': [.6, [[.3, 8.9], [.3, 11]]], '-': [3, [[0, 5], [3, 5]]], "'": [.6, [[.3, -1], [.3, 2.4]]], '/': [4, [[0, 11], [4, -1]]],
  A: [6, [[0, 11], [0, 2], [2, 0], [4, 0], [6, 2], [6, 11]], [[1, 6.3], [5, 6.3]]], B: [5.6, [[0, 5], [4.1, 5], [5.2, 3.9], [5.2, 1.2], [4, 0], [0, 0], [0, 10], [4.2, 10], [5.6, 8.6], [5.6, 6.4], [4.2, 5]]],
  C: [5.6, [[5.6, 3.2], [5.6, 1.5], [4.1, 0], [1.5, 0], [0, 1.5], [0, 8.5], [1.5, 10], [4.1, 10], [5.6, 8.5], [5.6, 6.8]]], D: [5.8, [[0, 0], [4, 0], [5.8, 1.8], [5.8, 8.2], [4, 10], [0, 10], [0, 0]]],
  E: [5, [[5.8, 0], [0, 0], [0, 10], [5.8, 10]], [[1, 4.9], [4.6, 4.9]]], F: [5, [[5.8, 0], [0, 0], [0, 11]], [[1, 5], [4.6, 5]]], G: [5.8, [[5.8, 3], [5.8, 1.5], [4.3, 0], [1.5, 0], [0, 1.5], [0, 8.5], [1.5, 10], [4.3, 10], [5.8, 8.5], [5.8, 5.4], [3, 5.4]]],
  H: [5.8, [[0, -1], [0, 11]], [[5.8, -1], [5.8, 11]], [[1, 5], [4.8, 5]]], I: [.4, [[.2, -1], [.2, 11]]], J: [4.8, [[4.8, -1], [4.8, 8.5], [3.3, 10], [1.4, 10], [0, 8.6], [0, 6.8]]], K: [5.6, [[0, -1], [0, 11]], [[5.8, -1], [1, 5.6]], [[2.2, 4.6], [6, 11]]],
  L: [4.8, [[0, -1], [0, 10], [5.6, 10]]], M: [7.4, [[0, 11], [0, 0], [.6, 0], [3.7, 5.6], [6.8, 0], [7.4, 0], [7.4, 11]]], N: [6, [[0, 11], [0, 0], [.8, 0], [5.2, 10], [6, 10], [6, -1]]], O: [5.8, O(5.8)], Q: [5.8, O(5.8), [[3.4, 7], [6.2, 11.2]]],
  P: [5.4, [[0, 11], [0, 0], [4, 0], [5.4, 1.4], [5.4, 4.4], [4, 5.8], [1, 5.8]]], R: [5.6, [[0, 11], [0, 0], [4, 0], [5.4, 1.4], [5.4, 4], [4, 5.4], [1, 5.4]], [[2.8, 6.2], [5.8, 11]]],
  S: [5.4, [[5.4, 2.8], [5.4, 1.4], [4, 0], [1.4, 0], [0, 1.4], [0, 3.7], [1.4, 5], [4, 5], [5.4, 6.3], [5.4, 8.6], [4, 10], [1.4, 10], [0, 8.6], [0, 7.2]]], T: [5.6, [[-.6, 0], [6.2, 0]], [[2.8, 1], [2.8, 11]]], U: [5.8, [[0, -1], [0, 8.5], [1.5, 10], [4.3, 10], [5.8, 8.5], [5.8, -1]]],
  V: [6, [[0, -1], [0, 3], [2.7, 10], [3.3, 10], [6, 3], [6, -1]]], W: [8, [[0, -1], [0, 3], [1.7, 10], [2.3, 10], [4, 4.4], [5.7, 10], [6.3, 10], [8, 3], [8, -1]]], X: [6, [[-.2, -1], [6.2, 11]], [[6.2, -1], [3.6, 4.1]], [[2.4, 5.9], [-.2, 11]]], Y: [6, [[0, -1], [0, 2], [3, 5.6], [6, 2], [6, -1]], [[3, 6.4], [3, 11]]], Z: [5.4, [[-.4, 0], [5.4, 0], [5.4, 1], [0, 9], [0, 10], [6, 10]]],
  0: [5.6, O(5.6)], 1: [2.6, [[-.2, 2.6], [2, .4], [2.2, .4], [2.2, 11]]], 2: [5.4, [[0, 2.8], [0, 1.4], [1.4, 0], [4, 0], [5.4, 1.4], [5.4, 3.6], [0, 8.8], [0, 10], [6.3, 10]]], 3: [5.4, [[0, 1.5], [1.4, 0], [4, 0], [5.4, 1.4], [5.4, 3.7], [4.1, 5], [5.4, 6.3], [5.4, 8.6], [4, 10], [1.4, 10], [0, 8.5]]],
  4: [5.8, [[4.4, 11], [4.4, 0], [3.6, 0], [0, 6], [0, 7.4], [6.6, 7.4]]], 5: [5.5, [[6, 0], [0, 0], [0, 4.2], [4.1, 4.2], [5.5, 5.6], [5.5, 8.5], [4, 10], [1.5, 10], [0, 8.6], [0, 7.4]]], 6: [5.5, [[5.5, 2.4], [5.5, 1.4], [4.1, 0], [1.5, 0], [0, 1.5], [0, 8.5], [1.5, 10], [4, 10], [5.5, 8.5], [5.5, 5.8], [4.2, 4.6], [1, 4.6]]],
  7: [5.4, [[-.9, 0], [5.4, 0], [5.4, 1.6], [2, 11]]], 8: [5.6, [[1.5, 0], [4.1, 0], [5.4, 1.3], [5.4, 3.7], [4.2, 4.9], [5.6, 6.3], [5.6, 8.6], [4.2, 10], [1.4, 10], [0, 8.6], [0, 6.3], [1.4, 4.9], [.2, 3.7], [.2, 1.3], [1.5, 0]], [[1.8, 4.9], [3.8, 4.9]]], 9: [5.5, [[0, 7.6], [0, 8.6], [1.4, 10], [4, 10], [5.5, 8.5], [5.5, 1.5], [4, 0], [1.5, 0], [0, 1.5], [0, 4.2], [1.3, 5.4], [4.5, 5.4]]],
};
const dots = (g, w) => [w, ...g.slice(1).map(s => s.map(([a, b]) => [a, b < 0 ? b : 1.6 + b * .84])), [[w * .27, -1.9], [w * .27, .1]], [[w * .73, -1.9], [w * .73, .1]]];
GLYPH.Ä = dots(GLYPH.A, 6); GLYPH.Ö = dots(GLYPH.O, 5.8);
GLYPH.Ü = [5.8, [[0, 1.2], [0, 8.5], [1.5, 10], [4.3, 10], [5.8, 8.5], [5.8, 1.2]], [[1.6, -2.2], [1.6, -.2]], [[4.2, -2.2], [4.2, -.2]]]; GLYPH.Ä = [6, [[0, 11], [0, 3.4], [1.8, 1.8], [4.2, 1.8], [6, 3.4], [6, 11]], [[1, 7], [5, 7]], [[1.6, -2.2], [1.6, -.2]], [[4.4, -2.2], [4.4, -.2]]];
