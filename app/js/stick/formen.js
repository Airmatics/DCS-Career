// Grundformen der Patch-Werkstatt im Feld -256..256.
// d: Umriss. yo, yu: Kante des oberen und unteren Schriftfelds. oben, mitte, unten: Platz für Schrift als [x, y, Breite, Bogen] (Bogen wie bei den Texten, 0 = gerade).
// innen(abstand): Umriss einer Linie, die überall diesen Abstand zum Rand hat.
import { polyPath, ring, rounded, sample } from './engine.js';

const rad = Math.PI / 180, pol = (r, a, y = 0) => [r * Math.sin(a * rad), y - r * Math.cos(a * rad)], fest = v => v.map(n => n.toFixed(2)).join(' ');
/** Umriss um eine Mitte verkleinern */
const kleiner = (d, x, y, kx, ky = kx) => polyPath(sample(d, 3).slice(0, -1).map(([u, v]) => [x + (u - x) * kx, y + (v - y) * ky]));
/** Vielecke mit Innenkreis: rundum gleicher Abstand */
const eckig = (d, x, y, r) => a => kleiner(d, x, y, Math.max(.2, 1 - a / r));
/** Alles andere: Abstand links/rechts und oben/unten getrennt */
const glatt = d => { const p = sample(d, 6), xs = p.map(v => v[0]), ys = p.map(v => v[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys); return a => kleiner(d, (x0 + x1) / 2, (y0 + y1) / 2, Math.max(.2, 1 - 2 * a / (x1 - x0)), Math.max(.2, 1 - 2 * a / (y1 - y0))); };
const strahl = (r, n, a0 = 0) => Array.from({ length: n }, (_, i) => pol(r, a0 + i * 360 / n));

/** Gebogener Streifen: Radius außen und innen, halber Winkel, Mittelpunkt, runde Ecken. unten = nach unten gewölbt */
export const bogenstreifen = (ra, ri, w, my, c, unten = false) => {
  const s = unten ? -1 : 1, q = (r, a) => fest([r * Math.sin(a * rad), s * (my - r * Math.cos(a * rad))]), da = c / ra / rad, di = c / ri / rad, f = unten ? 0 : 1, g = 1 - f;
  return `M${q(ra, -w + da)}A${ra} ${ra} 0 0 ${f} ${q(ra, w - da)}Q${q(ra, w)} ${q(ra - c, w)}L${q(ri + c, w)}Q${q(ri, w)} ${q(ri, w - di)}A${ri} ${ri} 0 0 ${g} ${q(ri, -w + di)}Q${q(ri, -w)} ${q(ri + c, -w)}L${q(ra - c, -w)}Q${q(ra, -w)} ${q(ra, -w + da)}Z`;
};

const oval = 'M0-178A247 178 0 1 1-.01-178Z';
const stern = rounded(Array.from({ length: 10 }, (_, i) => pol(i % 2 ? 142 : 262, i * 36, 14)), 16);
const form = (d, o) => ({ d, innen: glatt(d), ...o });
export const FORMEN = {
  rund: form(ring(240), { yo: -146, yu: 146, oben: [0, -194, 390, 46], mitte: [0, 0, 400, 0], unten: [0, 194, 390, -46] }),
  oval: form(oval, { ring: 64, yo: -92, yu: 92, oben: [0, -132, 260, 29], mitte: [0, 0, 410, 0], unten: [0, 132, 260, -29] }),
  schild: form('M-196-240H196Q214-240 214-222V-20C214 96 128 186 0 240-128 186-214 96-214-20V-222Q-214-240-196-240Z', { yo: -152, yu: 116, oben: [0, -192, 380, 0], mitte: [0, -20, 380, 0], unten: [0, 150, 220, -10] }),
  wappen: form('M0-242C50-214 130-206 200-216Q216-216 216-198V-10C216 110 120 192 0 240-120 192-216 110-216-10V-198Q-216-216-200-216C-130-206-50-214 0-242Z', { yo: -136, yu: 118, oben: [0, -174, 380, 0], mitte: [0, -10, 380, 0], unten: [0, 152, 220, -10] }),
  spitz: form('M-216-226Q0-252 216-226Q240-222 238-198C230-70 150 110 26 232Q0 254-26 232C-150 110-230-70-238-198Q-240-222-216-226Z', { yo: -146, yu: 92, oben: [0, -190, 400, 7], mitte: [0, -30, 340, 0], unten: [0, 128, 160, -10] }),
  hoch: form(rounded([[-162, -242], [162, -242], [162, 242], [-162, 242]], 26), { yo: -158, yu: 158, oben: [0, -196, 280, 0], mitte: [0, 0, 280, 0], unten: [0, 196, 280, 0] }),
  quadrat: form(rounded([[-224, -224], [224, -224], [224, 224], [-224, 224]], 40), { yo: -138, yu: 138, oben: [0, -177, 400, 0], mitte: [0, 0, 400, 0], unten: [0, 177, 400, 0] }),
  rechteck: form(rounded([[-243, -160], [243, -160], [243, 160], [-243, 160]], 26), { ring: 58, yo: -80, yu: 80, oben: [0, -116, 430, 0], mitte: [0, 0, 430, 0], unten: [0, 116, 430, 0] }),
  streifen: form(rounded([[-244, -74], [244, -74], [244, 74], [-244, 74]], 12), { ring: 24, yo: 0, yu: 0, oben: [0, -29, 440, 0], mitte: [0, 0, 440, 0], unten: [0, 29, 440, 0] }),
  bogen: { d: bogenstreifen(402, 288, 36, 317, 13), innen: a => bogenstreifen(402 - a, 288 + a, 36 - a / 345 / rad, 317, Math.max(3, 13 - a * .4)), ring: 24, yo: 0, yu: 0, oben: [0, -28, 380, 26], mitte: [0, -28, 380, 26], unten: [0, -28, 380, 26] },
  tafel: form(rounded([[-186, -218], [186, -218], [240, -164], [240, 164], [186, 218], [-186, 218], [-240, 164], [-240, -164]], 20), { yo: -138, yu: 138, oben: [0, -175, 350, 0], mitte: [0, 0, 420, 0], unten: [0, 175, 350, 0] }),
  achteck: form(rounded([[-100, -241], [100, -241], [241, -100], [241, 100], [100, 241], [-100, 241], [-241, 100], [-241, -100]], 26), { yo: -148, yu: 148, oben: [0, -188, 250, 0], mitte: [0, 0, 420, 0], unten: [0, 188, 250, 0] }),
  sechseck: form(rounded([[-122, -226], [122, -226], [242, 0], [122, 226], [-122, 226], [-242, 0]], 30), { innen: null, r: 211, yo: -144, yu: 144, oben: [0, -181, 250, 0], mitte: [0, 0, 400, 0], unten: [0, 181, 250, 0] }),
  wabe: form(rounded(strahl(246, 6), 28), { innen: null, r: 213, yo: -112, yu: 112, oben: [0, -146, 240, 0], mitte: [0, 0, 370, 0], unten: [0, 146, 240, 0] }),
  raute: form(rounded([[0, -262], [262, 0], [0, 262], [-262, 0]], 48), { innen: null, r: 185, yo: -92, yu: 92, oben: [0, -122, 180, 0], mitte: [0, 0, 380, 0], unten: [0, 122, 180, 0] }),
  dreieck: form(rounded([[0, -278], [262, 208], [-262, 208]], [70, 52, 52]), { innen: null, m: 52, r: 156, yo: -96, yu: 124, oben: [0, -124, 110, 0], mitte: [0, 60, 230, 0], unten: [0, 162, 370, 0] }),
  delta: form(rounded([[-262, -208], [262, -208], [0, 278]], [52, 52, 70]), { innen: null, m: -52, r: 156, yo: -124, yu: 96, oben: [0, -162, 370, 0], mitte: [0, -60, 230, 0], unten: [0, 124, 110, 0] }),
  kuppel: form('M-206 236Q-228 236-228 214V-14C-228-140-128-240 0-240S228-140 228-14V214Q228 236 206 236Z', { yo: -118, yu: 154, oben: [0, -193, 330, 50], mitte: [0, 10, 400, 0], unten: [0, 193, 400, 0] }),
  tonne: form('M-176-236Q0-252 176-236Q198-234 200-212Q222 0 200 212Q198 234 176 236Q0 252-176 236Q-198 234-200 212Q-222 0-200-212Q-198-234-176-236Z', { yo: -156, yu: 156, oben: [0, -196, 330, 0], mitte: [0, 0, 380, 0], unten: [0, 196, 330, 0] }),
  fahne: form(rounded([[-216, -236], [216, -236], [216, 222], [0, 136], [-216, 222]], [20, 20, 16, 16, 16]), { yo: -148, yu: 48, oben: [0, -188, 380, 0], mitte: [0, -40, 380, 0], unten: [0, 86, 380, 0] }),
  stern: { d: stern, innen: a => kleiner(stern, 0, 14, Math.max(.2, 1 - a / 150)), ring: 56, yo: -60, yu: 90, oben: [0, -44, 170, 0], mitte: [0, 8, 210, 0], unten: [0, 60, 190, 0] },
};
for (const f of Object.values(FORMEN)) f.innen ||= eckig(f.d, 0, f.m || 0, f.r);
