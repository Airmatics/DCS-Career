// Alle Grafiken als SVG-Text: Orden, Bandschnallen, Flugzeug-Silhouetten.
import { lookUrl } from './sprache.js';
import { METAL, outline, planform, f, starPts, nextId } from './symbols.js';
import { at, bevel, edge } from './forge.js';
import { BADGE } from './badges.js';
import { pendant } from './pendants.js';
import { NATION_PENDANT, NATION_BADGE } from './nationart.js';

// Einmal ins Dokument einfügen, alle SVGs greifen darauf zu
// Metall: m = poliert (mit Spiegelkante), i = vertieftes Feld, r = erhabenes Relief.
// bevel und emboss beleuchten die Teile von oben links. Die Höhe kommt aus drei Quellen: feine Kante, breite Wölbung
// und Helligkeit der Zeichnung, dadurch wirken dunkle Linien wie eingraviert. emboss wirft zusätzlich einen weichen Schatten.
const light = (id, fine, broad, height, shine, shadow = '') => `<filter id="${id}" x="-22%" y="-22%" width="144%" height="144%" color-interpolation-filters="sRGB">
      <feColorMatrix in="SourceGraphic" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 .11 .28 .06 .55 0" result="h"/><feGaussianBlur in="h" stdDeviation="${fine}" result="h1"/>
      <feGaussianBlur in="SourceAlpha" stdDeviation="${broad}" result="h2"/><feComposite in="h1" in2="h2" operator="arithmetic" k2=".62" k3=".5" result="b"/>
      <feDiffuseLighting in="b" surfaceScale="${height}" diffuseConstant="1.060" lighting-color="#fff" result="d"><feDistantLight azimuth="235" elevation="50"/></feDiffuseLighting>
      <feComposite in="SourceGraphic" in2="d" operator="arithmetic" k1="1.230" result="g"/>
      <feSpecularLighting in="b" surfaceScale="${height}" specularConstant="${shine}" specularExponent="22" lighting-color="#fffaf0" result="s"><feDistantLight azimuth="235" elevation="46"/></feSpecularLighting>
      <feComposite in="s" in2="SourceAlpha" operator="in" result="t"/>
      <feComposite in="g" in2="t" operator="arithmetic" k2="1" k3=".620"${shadow ? ' result="top"' : ''}/>${shadow}</filter>`;
const CAST = '<feGaussianBlur in="SourceAlpha" stdDeviation=".7"/><feOffset dx="1" dy="1.300" result="o"/><feFlood flood-color="#160d03" flood-opacity=".62"/><feComposite in2="o" operator="in" result="c"/><feMerge><feMergeNode in="c"/><feMergeNode in="top"/></feMerge>';

// Oberflächen als kleine Kacheln: sandgestrahltes Metall und Ripsband mit unregelmäßigen Fäden
let tiles;
function surfaces() {
  if (tiles) return tiles;
  let seed = 4711; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const tile = (w, h, shade) => {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const g = c.getContext('2d'), img = g.createImageData(w, h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const v = shade(x, y), i = (y * w + x) * 4; img.data[i] = img.data[i + 1] = img.data[i + 2] = v > 0 ? 255 : 0; img.data[i + 3] = Math.min(255, Math.abs(v) * 255); }
    g.putImageData(img, 0, 0); return c.toDataURL('image/png');
  };
  const S = 96, n = Array.from({ length: S * S }, rnd), at = (x, y) => n[(y + S) % S * S + (x + S) % S];
  const soft = (x, y) => (at(x, y) * 2 + at(x + 1, y) + at(x - 1, y) + at(x, y + 1) + at(x, y - 1)) / 6;
  const W = 128, threads = Array.from({ length: W }, () => .75 + rnd() * .5), slip = Array.from({ length: 8 }, () => .8 + rnd() * .4);
  tiles = {
    sand: tile(S, S, (x, y) => (soft(x, y) - soft(x + 1, y + 1)) * .5),
    rep: tile(W, 64, (x, y) => { const t = y % 8 / 8, k = slip[y >> 3] * threads[x]; return t < .5 ? .15 * Math.sin(t * 2 * Math.PI) * k : .3 * Math.sin(t * 2 * Math.PI) * k; }),
  };
  return tiles;
}
export const sharedDefs = () => `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>${
  Object.entries(METAL).map(([k, m]) => `
    <linearGradient id="m-${k}" x1="0" y1="0" x2="1" y2="1">${`<stop offset="0" stop-color="${m.hi}"/><stop offset=".2" stop-color="${m.a}"/><stop offset=".44" stop-color="${m.b}"/><stop offset=".56" stop-color="${m.a}"/><stop offset=".76" stop-color="${m.b}"/><stop offset="1" stop-color="${m.c}"/>`}</linearGradient>
    <linearGradient id="i-${k}" x1="1" y1="1" x2="0" y2="0"><stop offset="0" stop-color="${m.a}"/><stop offset=".4" stop-color="${m.b}"/><stop offset="1" stop-color="${m.c}"/></linearGradient>
    <linearGradient id="r-${k}" x1="0" y1="0" x2=".7" y2="1"><stop offset="0" stop-color="${m.hi}"/><stop offset=".55" stop-color="${m.a}"/><stop offset="1" stop-color="${m.b}"/></linearGradient>`).join('')}
    ${light('bevel', .5, 1.5, 3.1, .62)}${light('emboss', .34, 1.25, 2.5, .5, CAST)}
    <linearGradient id="fold" x1="0" x2="1"><stop offset="0" stop-color="#000" stop-opacity=".36"/><stop offset=".045" stop-color="#000" stop-opacity=".1"/><stop offset=".16" stop-color="#fff" stop-opacity=".03"/><stop offset=".36" stop-color="#fff" stop-opacity=".1"/><stop offset=".6" stop-color="#fff" stop-opacity="0"/><stop offset=".9" stop-color="#000" stop-opacity=".12"/><stop offset="1" stop-color="#000" stop-opacity=".42"/></linearGradient>
    <linearGradient id="drape" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#000" stop-opacity=".5"/><stop offset=".07" stop-color="#000" stop-opacity=".16"/><stop offset=".2" stop-color="#fff" stop-opacity=".02"/><stop offset=".4" stop-color="#fff" stop-opacity=".09"/><stop offset=".68" stop-color="#000" stop-opacity=".02"/><stop offset="1" stop-color="#000" stop-opacity=".5"/></linearGradient>
    <linearGradient id="bar" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".3"/><stop offset=".3" stop-color="#fff" stop-opacity=".05"/><stop offset=".7" stop-color="#000" stop-opacity=".04"/><stop offset="1" stop-color="#000" stop-opacity=".36"/></linearGradient>
    <linearGradient id="gloss" x1=".15" y1="0" x2=".6" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".46"/><stop offset=".34" stop-color="#fff" stop-opacity=".1"/><stop offset=".52" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".34"/></linearGradient>
    <linearGradient id="sheen" x1="0" y1=".2" x2="1" y2=".8"><stop offset="0" stop-color="#000" stop-opacity=".22"/><stop offset=".3" stop-color="#fff" stop-opacity=".2"/><stop offset=".48" stop-color="#fff" stop-opacity="0"/><stop offset=".72" stop-color="#fff" stop-opacity=".16"/><stop offset="1" stop-color="#000" stop-opacity=".1"/></linearGradient>
    <pattern id="weave" width="26" height="12" patternUnits="userSpaceOnUse"><image href="${surfaces().rep}" width="26" height="12" preserveAspectRatio="none"/></pattern>
    <pattern id="grain" width="19" height="19" patternUnits="userSpaceOnUse"><image href="${surfaces().sand}" width="19" height="19"/></pattern>
  </defs></svg>`;

// ------------------------------------------------------------ Orden am Band

function band(art, x, y, w, h) {
  if (!art.diag) return stripes(art.ribbon, x, y, w, h);
  const [a, b] = art.diag, step = art.step || 7, line = art.line || step;
  let out = `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${a}"/>`;
  for (let i = x - h; i < x + w; i += step * 2) out += `<path d="M${i} ${y}h${line}l${h} ${h}h-${line}z" fill="${b}"/>`;
  return out;
}
function stripes(bands, x, y, w, h) {
  const total = bands.reduce((n, b) => n + b[1], 0);
  let cx = x;
  return bands.map(([c, n]) => {
    const bw = w * n / total, r = `<rect x="${f(cx)}" y="${y}" width="${f(bw + .3)}" height="${h}" fill="${c}"/>`;
    cx += bw;
    return r;
  }).join('');
}

// Auflagen auf dem Band: Eichenlaub (Silber = 5 weitere), Sterne oder Ziffer
const leaf = (x, y, m, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})" fill="url(#m-${m})" stroke="${METAL[m].line}" stroke-width=".5"><ellipse rx="1.700" ry="3.400" transform="translate(-2.600 .6) rotate(-48)"/><ellipse rx="1.700" ry="3.400" transform="translate(2.600 .6) rotate(48)"/><ellipse rx="1.900" ry="3.900" transform="translate(0 -1)"/><circle cy="2.200" r="1"/></g>`;

function devices(kind, count, cx, cy, width, scale) {
  if (count < 2 || !kind) return '';
  const extra = count - 1, silver = Math.floor(extra / 5), rest = extra % 5;
  const items = [...Array(silver).fill('silver'), ...Array(rest).fill(kind === 'gold' ? 'gold' : 'bronze')];   // Marine: goldene Sterne
  if (kind === 'num' || items.length > 5)
    return `<text x="${cx}" y="${f(cy + 3.8 * scale)}" text-anchor="middle" font-family="Bahnschrift,Segoe UI,sans-serif" font-weight="700" font-size="${f(10.6 * scale)}" letter-spacing=".3" fill="#ffe7a6" stroke="#241703" stroke-width="${f(1.9 * scale)}" stroke-linejoin="round" paint-order="stroke">${count}</text>`;
  const step = Math.min(10 * scale, width / items.length);
  return bevel(items.map((m, i) => {
    const x = f(cx + (i - (items.length - 1) / 2) * step);
    return kind === 'star' || kind === 'gold'
      ? `<polygon points="${starPts(x, cy, 4.6 * scale, 1.9 * scale)}" fill="url(#m-${m})" stroke="${METAL[m].line}" stroke-width=".5"/>`
      : leaf(x, cy, m, scale);
  }).join(''));
}

// Bandformen: Umriss, Falten, Fassung oben und die Verbindung zum Anhänger (Öse bei y=81, Radius 4.7)
const eyelet = (y, m, r = 4.7) => bevel(`<circle cx="60" cy="${y}" r="${r}" fill="none" stroke="${METAL[m].line}" stroke-width="3"/><circle cx="60" cy="${y}" r="${r}" fill="none" stroke="url(#m-${m})" stroke-width="2.200"/>`);
const plate = (x, y, w, h, m) => bevel(`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="1.700" fill="url(#m-${m})" ${edge(m, .7)}/>`);
const FOLD = 'stroke="#000" stroke-opacity=".35" stroke-width="2.600" fill="none"';
const HANG = {
  us: { shape: 'M34 4h52v56L66 78H54L34 60z', x: 34, w: 52, h: 76, fold: 'M34 60L54 78M86 60L66 78', extra: m => plate(31.5, 1.5, 57, 5.6, m) + eyelet(81, m) },
  de: { shape: 'M36 4h48v54L66 78H54L36 58z', x: 36, w: 48, h: 76, fold: 'M36 58L54 78M84 58L66 78', extra: m => eyelet(81, m) },
  fr: { shape: 'M38 4h44v66l-5 6H43l-5-6z', x: 38, w: 44, h: 74, fold: 'M38 70l5 6M82 70l-5 6', extra: m => eyelet(80, m, 5.2) },
  uk: { shape: 'M37 4h46v68H37z', x: 37, w: 46, h: 70, fold: 'M37 71h46', extra: m => plate(34, 70.5, 52, 4, m) + bevel(`<path d="M55.500 74.500h9c0 3-1.500 4 .5 9.500H55c2-5.500.5-6.500.5-9.500z" fill="url(#m-${m})" ${edge(m, .7)}/>`) },
  ukring: { shape: 'M37 4h46v70H37z', x: 37, w: 46, h: 72, fold: 'M37 73h46', extra: m => eyelet(79, m, 5) },
  // Fünfeckige Spange der russischen und sowjetischen Orden
  ru: { shape: 'M42 5h36L89 57 60 79 31 57z', x: 31, w: 58, h: 76, fold: 'M31 57L60 79 89 57', extra: m => eyelet(81, m, 4.2) },
  // Rechteckige Spange der Heldensterne
  held: { shape: 'M43 34h34v36H43z', x: 43, w: 34, h: 38, y: 33, fold: '', at: 52, extra: m => plate(41, 30, 38, 5, m) + plate(41, 69, 38, 5, m) + eyelet(79, m, 4.2) },
};
/** Spange aus Metall quer über dem Band, mit dem Namen des Einsatzes */
const clasp = (t, cx, cy, w, h, m) => bevel(`<rect x="${f(cx - w / 2)}" y="${f(cy - h / 2)}" width="${w}" height="${h}" rx=".8" fill="url(#m-${m})" ${edge(m, .6)}/>`) + `<text x="${cx}" y="${f(cy + h * .24)}" text-anchor="middle" font-family="Bahnschrift,Segoe UI,sans-serif" font-weight="700" font-size="${f(Math.min(h * .72, w * 1.5 / t.length))}" fill="${METAL[m].line}">${t}</text>`;

function ribbonMedal(def, count) {
  const a = def.art, id = nextId('ribbon'), H = HANG[a.hang] || HANG.us, top = H.y || 4;
  return `<clipPath id="${id}"><path d="${H.shape}"/></clipPath>
    <g clip-path="url(#${id})">${band(a, H.x, top, H.w, H.h)}
      ${a.stars ? Array.from({ length: a.stars }, (_, i) => `<polygon points="${starPts(...[[52, 16], [68, 16], [44, 25], [60, 25], [76, 25], [52, 34], [68, 34], [44, 43], [60, 43], [76, 43], [52, 52], [68, 52], [60, 61]][i], 3.2, 1.3)}" fill="#fff"/>`).join('') : ''}
      <path d="${H.shape}" fill="url(#weave)"/><path d="${H.shape}" fill="url(#fold)"/><path d="${H.shape}" fill="url(#drape)"/>
      ${H.fold ? `<path d="${H.fold}" ${FOLD}/>` : ''}</g><path d="${H.shape}" fill="none" stroke="#fff" stroke-opacity=".2" stroke-width=".6"/>
    ${a.clasp ? clasp(a.clasp, 60, 46, H.w - 2, 9, a.metal) : ''}
    ${devices(def.device, count, 60, H.at || (a.stars ? 60 : a.clasp ? 24 : 32), 44, 1.25)}
    ${H.extra(a.metal)}
    ${NATION_PENDANT[a.shape] ? at(NATION_PENDANT[a.shape](a)) : pendant(a)}`;
}

/** Orden mit Band erscheinen auch in der Ordensspange, Abzeichen nicht. */
export const isRibbon = def => !def.art.badge;

/** Fertiges Bild (Challenge Coins) statt Zeichnung */
export const artUrl = a => lookUrl(a.image);
/** Großes Bild eines Ordens. Ein eigenes Bild (imageUrl) ersetzt die Zeichnung. */
export function medal(def, count = 1, imageUrl = null) {
  if (imageUrl) return `<img class="medal-art" src="${imageUrl}" alt="">`;
  const a = def.art;
  if (a.image) return `<img class="medal-art coin" src="${artUrl(a)}" alt="" draggable="false">`;
  const inner = isRibbon(def) ? ribbonMedal(def, count) : at((BADGE[a.badge] || NATION_BADGE[a.badge])(a.metal), 60, 84);
  return `<svg class="medal-art" viewBox="0 0 120 164" aria-hidden="true">${inner}</svg>`;
}

/** Bandschnalle für die Ordensspange */
export function ribbonBar(def, count) {
  return `<svg class="ribbon" viewBox="0 0 66 18" aria-hidden="true">${band(def.art, 0, 0, 66, 18)}
    ${def.art.stars ? [13, 23, 33, 43, 53].map((x, i) => `<polygon points="${starPts(x, count > 1 ? (i === 2 ? 99 : 9) : 9, 3, 1.2)}" fill="#fff"/>`).join('') : ''}
    <rect width="66" height="18" fill="url(#weave)"/><rect width="66" height="18" fill="url(#bar)"/><rect x=".4" y=".4" width="65.200" height="17.200" fill="none" stroke="#fff" stroke-opacity=".22" stroke-width=".8"/>${def.art.clasp ? clasp(def.art.clasp, 33, 9, count > 1 ? 36 : 44, 7.4, def.art.metal) : ''}${devices(def.device, count, def.art.clasp ? 59 : 33, 9, 56, def.art.clasp ? .8 : 1)}</svg>`;
}

// ------------------------------------------------------------ Silhouetten (Draufsicht, Nase oben)

const rotor = (y, r) => `<circle cy="${y}" r="${r}" fill="none" stroke="currentColor" stroke-opacity=".35" stroke-dasharray="3 4"/>` +
  [28, 118, 208, 298].map(d => `<path transform="translate(0 ${y}) rotate(${d})" d="M-1.800 0h3.600l1 -${r}h-5.600z" opacity=".75"/>`).join('') + `<circle cy="${y}" r="5"/>`;

export function silhouette(shape) {
  let body;
  if (shape === 'heli') body = `<path d="${outline([[0, -62], [7, -58], [11, -42], [12, -22], [28, -20], [28, -10], [12, -8], [10, 14], [4, 28], [3, 74], [17, 76], [17, 83], [3, 84], [0, 90]])}"/><path d="M8 72h3v22H8z"/>${rotor(-16, 72)}`;
  else if (shape === 'tandem') body = `<path d="${outline([[0, -72], [8, -68], [13, -54], [15, -30], [15, 34], [12, 58], [8, 70], [0, 72]])}"/>${rotor(-46, 46)}${rotor(48, 46)}`;
  else body = `<path d="M0-99V99" fill="none" stroke-opacity=".4" stroke-width=".6" stroke-dasharray="9 3 2 3"/>${planform(shape)}${shape === 'prop' ? '<path d="M-26-65h52v2.500h-52z" opacity=".6"/>' : ''}`;
  return `<svg class="silhouette" viewBox="-100 -100 200 200" fill="currentColor" aria-hidden="true">${body}</svg>`;
}

export const pilotPlaceholder = () => `<img class="pilot-ph" src="${new URL('../look/pilot.webp', import.meta.url).pathname}" alt="" draggable="false">`;
