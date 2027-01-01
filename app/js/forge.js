// Werkstatt: Bausteine, aus denen Anhänger und Abzeichen zusammengesetzt werden. Ursprung ist immer die Mitte.
// Plastisch werden die Teile durch die Filter #bevel (geprägtes Metall) und #emboss (feines Relief) aus art.js.
import { METAL, f, polar, poly, starPts, nextId } from './symbols.js';

export const GREEN = '#2f7a48', GREEN_DARK = '#173f25';
export const FONT = 'font-family="Bahnschrift,Segoe UI,sans-serif"';
export const edge = (m, w = 1) => `stroke="${METAL[m].line}" stroke-width="${f(w * .62)}"`;
const LIT = /^<g filter="url\(#(?:bevel|emboss)\)">/;
/** Ist der ganze Text eine einzige Gruppe? */
const single = s => { let depth = 0, m; const tag = /<g\b|<\/g>/g; while ((m = tag.exec(s))) { depth += m[0] === '</g>' ? -1 : 1; if (!depth) return tag.lastIndex === s.length; } return false; };
/** Setzt ein Teil an seinen Platz. Beleuchtete Teile werden innerhalb des Filters bewegt: So bleiben Relief und Kontur auch
 *  bei kleinen Motiven gleich kräftig, und das Licht kommt trotz Drehung immer von oben links. */
export const at = (inner, x = 60, y = 120, s = 1, rot = 0) => {
  const move = `<g transform="translate(${x} ${y})${rot ? ` rotate(${rot})` : ''}${s !== 1 ? ` scale(${s})` : ''}">`, lit = (s !== 1 || rot) && inner.match(LIT);
  return lit && single(inner) ? lit[0] + move + inner.slice(lit[0].length, -4).replace('stroke-width=".32"', `stroke-width="${f(.32 / s)}"`) + '</g></g>' : `${move}${inner}</g>`;
};
export const spin = (n, fn, offset = 0) => Array.from({ length: n }, (_, i) => `<g transform="rotate(${f(offset + i * 360 / n)})">${fn(i)}</g>`).join('');
export const mirrorX = inner => `${inner}<g transform="scale(-1 1)">${inner}</g>`;
export const bevel = inner => `<g filter="url(#bevel)">${inner}</g>`;

/** Metallteil mit Kante; d ist ein Pfad */
export const metal = (d, m, w = .8) => `<path d="${d}" fill="url(#m-${m})" ${edge(m, w)} stroke-linejoin="round"/>`;

/** Erhabenes Motiv aus hellem Metall; Wölbung, Gravur und Schatten macht der Filter emboss */
export function relief(inner, m, tone = 'a') {
  const M = METAL[m];
  return `<g filter="url(#emboss)"><g fill="${tone === 'a' ? `url(#r-${m})` : tone === 'b' ? `url(#i-${m})` : M[tone]}" color="${tone === 'a' ? M.hi : M[tone]}" stroke="${M.line}" stroke-width=".32" stroke-linejoin="round" style="--cut:${M.c}">${inner}</g></g>`;
}

/** Emailfläche in Metallfassung mit Glanz */
export const enamel = (d, color, m, w = 1.8) => `<path d="${d}" fill="${color}" stroke="url(#m-${m})" stroke-width="${w}" stroke-linejoin="round"/><path d="${d}" fill="url(#gloss)"/>`;
export const circle = r => `M0-${r}A${r} ${r} 0 1 1 0 ${r}A${r} ${r} 0 1 1 0-${r}z`;

/** Medaillon: Metallring mit Perlrand, darin Email */
export const medallion = (r, color, m) => bevel(`<circle r="${r}" fill="url(#m-${m})" ${edge(m, .8)}/>`) + beads(r - 1.500, m, .9) +
  `<circle r="${f(r - 3)}" fill="${color}" ${edge(m, .7)}/><circle r="${f(r - 3)}" fill="url(#gloss)"/>`;

export const beads = (r, m, size = 1.1) => `<circle r="${r}" fill="none" stroke="${METAL[m].hi}" stroke-width="${size}" stroke-linecap="round" stroke-dasharray="0 ${f(2 * Math.PI * r / Math.round(2 * Math.PI * r / (size * 1.75)))}"/>`;

/** Geprägte Scheibe: polierter Rand, Perlkreis, vertieftes gekörntes Feld */
export const disc = (r, m) => bevel(`<circle r="${r}" fill="url(#m-${m})" ${edge(m)}/>`) +
  `<circle r="${f(r - 2.8)}" fill="url(#i-${m})" ${edge(m, .9)}/><circle r="${f(r - 3.2)}" fill="url(#grain)"/><circle r="${f(r - 3.2)}" fill="url(#sheen)"/>${r > 20 ? beads(r - 1.450, m, .85) : ''}`;

/** Blätterkranz, unten geschlossen, oben offen. fill überschreibt das Metall (z. B. grünes Email) */
export function wreath(r, m, { fill = `url(#m-${m})`, line = METAL[m].line, s = 1, from = 14, to = 168, step = 15, berries = false } = {}) {
  let out = '';
  for (const side of [-1, 1])
    for (let a = from; a < to; a += step) {
      for (const inner of [0, 1]) {
        const [x, y] = polar(0, 0, r + (inner ? -2.3 : 2.3) * s, 180 - side * (a + inner * step / 2)), L = 4.9 * s, B = 2.2 * s;
        const rot = f(180 - side * a - side * 90 - side * (inner ? -20 : 20));
        out += `<g transform="translate(${x} ${y}) rotate(${rot})"><path d="M0 ${f(L)}C${f(-B * 1.35)} ${f(L * .3)} ${f(-B)} ${f(-L * .55)} 0 ${f(-L)}C${f(B)} ${f(-L * .55)} ${f(B * 1.35)} ${f(L * .3)} 0 ${f(L)}z" fill="${fill}" stroke="${line}" stroke-width="${f(.45 * s)}"/><path d="M0 ${f(L * .8)}V${f(-L * .6)}" stroke="${line}" stroke-opacity=".55" stroke-width="${f(.4 * s)}"/></g>`;
      }
      if (berries && (a - from) % (step * 2) === 0) { const [x, y] = polar(0, 0, r, 180 - side * (a + step * .7)); out += `<circle cx="${x}" cy="${y}" r="${f(1.1 * s)}" fill="${METAL[m].hi}" stroke="${line}" stroke-width=".3"/>`; }
    }
  return bevel(out);
}
/** Schleife am Fuß eines Kranzes */
export const bow = (y, m, s = 1) => bevel(`<g transform="translate(0 ${y}) scale(${s})">${mirrorX(metal('M0 0C4-4 9-4 9-1S4 2 0 0z', m, .6) + metal('M0 1L6 7 3 7 2 9z', m, .6))}<circle r="1.800" fill="url(#m-${m})" ${edge(m, .6)}/></g>`);

/** Geschliffener Stern: jede Zacke mit heller und dunkler Flanke, je nach Lage zum Licht (oben links) */
export function facetStar(R, r, m, n = 5, down = false, turn = 0) {
  const M = METAL[m], base = (down ? 180 : 0) + turn;
  const shade = deg => { const k = Math.cos((deg + 45) * Math.PI / 180); return k > .55 ? M.hi : k > .1 ? M.a : k > -.45 ? M.b : M.c; };
  return `<g filter="url(#emboss)">` + Array.from({ length: n }, (_, i) => {
    const a = base + i * 360 / n, [tx, ty] = polar(0, 0, R, a), [lx, ly] = polar(0, 0, r, a - 180 / n), [rx, ry] = polar(0, 0, r, a + 180 / n);
    return `<path d="M0 0L${lx} ${ly}L${tx} ${ty}z" fill="${shade(a - 90)}"/><path d="M0 0L${rx} ${ry}L${tx} ${ty}z" fill="${shade(a + 90)}"/>`;
  }).join('') + `<g transform="rotate(${base})"><polygon points="${starPts(0, 0, R, r, n)}" fill="url(#m-${m})" fill-opacity=".3" ${edge(m, .8)} stroke-linejoin="round"/></g></g>`;
}

/** Strahlenstern aus gebündelten Stäben: n Bündel, je k Strahlen, der mittlere am längsten */
export const rays = (R, m, n = 8, k = 5, short = .74, turn = 0) => bevel(spin(n, () => Array.from({ length: k }, (_, j) => {
  const o = j - (k - 1) / 2, w = 360 / n / k, len = R * (1 - (1 - short) * Math.abs(o) / ((k - 1) / 2 || 1)), h = len * Math.tan(w * Math.PI / 360) * .98;
  return `<path transform="rotate(${f(o * w)})" d="M0 0L${f(-h)} ${f(-len * .93)}L0 ${f(-len)}L${f(h)} ${f(-len * .93)}z" fill="url(#m-${m})" ${edge(m, .45)}/><path transform="rotate(${f(o * w)})" d="M0-10V${f(-len * .95)}" stroke="${METAL[m].hi}" stroke-opacity=".6" stroke-width=".5"/>`;
}).join(''), turn));

export function arcText(text, r, m, { size = 5.2, bottom = false, spacing = .5, color = METAL[m].line } = {}) {
  const id = nextId('arc'), d = bottom ? `M${-r} 0A${r} ${r} 0 0 0 ${r} 0` : `M${-r} 0A${r} ${r} 0 0 1 ${r} 0`;
  const line = (fill, extra = '') => `<text ${FONT} font-size="${size}" font-weight="700" letter-spacing="${spacing}" fill="${fill}" text-anchor="middle"${extra}><textPath href="#${id}" startOffset="50%">${text}</textPath></text>`;
  return `<path id="${id}" d="${d}" fill="none"/>${color === METAL[m].line ? line(METAL[m].hi, ' fill-opacity=".7" transform="translate(.35 .5)"') : ''}${line(color)}`;
}
export const label = (text, y, size, fill, extra = '') => `<text y="${y}" text-anchor="middle" ${FONT} font-weight="700" font-size="${size}" fill="${fill}" ${extra}>${text}</text>`;

export const PATTEE = 'M-5.500-8C-7-20-11-31-16-37Q0-33.500 16-37C11-31 7-20 5.500-8z';
export const cross = (m, d = PATTEE) => bevel(spin(4, () => `<path d="${d}" fill="url(#m-${m})" ${edge(m)}/>`));
/** Kreuz mit emaillierten Armen in Metallfassung */
export const enamelCross = (d, color, m, w = 2) => bevel(spin(4, () => `<path d="${d}" fill="url(#m-${m})" stroke="url(#m-${m})" stroke-width="${w + .8}" stroke-linejoin="round"/>`)) + spin(4, () => `<path d="${d}" fill="${color}" stroke="${METAL[m].line}" stroke-width=".4"/><path d="${d}" fill="url(#gloss)"/>`);

/** Schwert, Spitze oben, Länge L ober- und unterhalb der Mitte */
export const sword = (L, m) => metal(`M-1.700 ${L - 11}V${-L + 5}L0 ${-L}L1.700 ${-L + 5}V${L - 11}z`, m, .6) + `<path d="M0 ${-L + 4}V${L - 12}" stroke="${METAL[m].line}" stroke-opacity=".5" stroke-width=".5"/>` +
  metal(`M-7.500 ${L - 12}q7.500 2 15 0v2.800q-7.500 2-15 0z`, m, .6) + metal(`M-1.400 ${L - 9}h2.800v6h-2.800z`, m, .6) + `<circle cy="${L - 2}" r="2.200" fill="url(#m-${m})" ${edge(m, .6)}/>`;
export const swords = (L, m, angle = 45) => bevel([angle, -angle].map(r => `<g transform="rotate(${r})">${sword(L, m)}</g>`).join(''));

/** Blitz von der Mitte nach außen */
export const bolt = (L, m) => metal(`M-1.500-6L-4 ${f(-L * .55)}L-.5 ${f(-L * .5)}L-2 ${-L}L4.500 ${f(-L * .42)}L1 ${f(-L * .47)}L2.500-6z`, m, .6);

/** Rechte Schwinge aus drei Federreihen, Wurzel bei x=0, Spannweite L */
export function wing(L, m, rows = [[9, 1], [7, .64], [5, .36]]) {
  const H = L * .33;
  let out = '';
  for (const [n, len] of rows)
    for (let i = n - 1; i >= 0; i--) {
      const t = i / (n - 1), tx = f(L * len * (1 - .62 * t)), ty = f(-H * .55 + H * 1.25 * t * (.55 + .45 * len)), by = f(-H * .3 + H * .75 * t), w = f(L * .045 + 1);
      out += `<path d="M0 ${by}C${f(tx * .4)} ${f(by - w * 1.700)} ${f(tx * .8)} ${f(ty - w)} ${tx} ${ty}C${f(tx * .85)} ${f(+ty + w * 1.300)} ${f(tx * .45)} ${f(by + w * 1.300)} 0 ${f(by + w)}z" fill="url(#m-${m})" ${edge(m, .5)}/>`;
    }
  return out + metal(`M0 ${f(-H * .5)}C${f(L * .2)} ${f(-H * .95)} ${f(L * .6)} ${f(-H * .95)} ${L} ${f(-H * .55)}C${f(L * .65)} ${f(-H * .68)} ${f(L * .25)} ${f(-H * .6)} 0 ${f(-H * .22)}z`, m, .5);
}
export const wings = (L, m, gap = 6) => bevel(mirrorX(`<g transform="translate(${gap} 0)">${wing(L, m)}</g>`));

/** Schriftband */
export const scroll = (text, y, w, m, size = 5.2) => bevel(mirrorX(metal(`M${w - 3} ${y - 2}l6-1.500-2 4 2 4.500-6-.5z`, m, .6)) + metal(`M${-w} ${y - 3.500}Q0 ${y + 1} ${w} ${y - 3.500}V${y + 3.500}Q0 ${y + 8} ${-w} ${y + 3.500}z`, m, .7)) + (id => `<path id="${id}" d="M${-w} ${f(y - .6 + size * .34)}Q0 ${f(y + 3.6 + size * .34)} ${w} ${f(y - .6 + size * .34)}" fill="none"/><text ${FONT} font-size="${size}" font-weight="700" letter-spacing=".5" fill="${METAL[m].line}" text-anchor="middle"><textPath href="#${id}" startOffset="50%">${text}</textPath></text>`)(nextId('band'));
export { METAL, f, polar, poly, starPts, nextId };
