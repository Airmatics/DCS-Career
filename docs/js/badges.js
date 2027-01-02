// Kampf- und Leistungsabzeichen ohne Band. Mitte (0,0), bis 55 breit und 60 hoch.
import { tr } from './sprache.js';
import { METAL, G, planform, nextId } from './symbols.js';
import { beads, bevel, bow, circle, edge, enamel, f, facetStar, metal, mirrorX, polar, relief, scroll, spin, starPts, swords, wreath } from './forge.js';
import { put, NAVY, TEAL, WHITE, HELI } from './motifs.js';

const clip = (d, inner) => { const id = nextId('clip'); return `<clipPath id="${id}"><path d="${d}"/></clipPath><g clip-path="url(#${id})">${inner}</g>`; };
const mirrorY = inner => `${inner}<g transform="scale(1 -1)">${inner}</g>`;

/** Feder von (x,y) nach (tx,ty), Breite w, mit Kiel */
const feather = (x, y, tx, ty, w, m) => {
  const L = f(Math.hypot(tx - x, ty - y)), h = w / 2;
  return `<g transform="translate(${f(x)} ${f(y)}) rotate(${f(Math.atan2(ty - y, tx - x) * 180 / Math.PI)})"><path d="M0 ${f(-h * .8)}Q${f(L * .55)} ${f(-h * 1.5)} ${L} ${f(-h * .35)}Q${f(L * .97)} ${f(h * .75)} ${f(L * .78)} ${f(h)}Q${f(L * .4)} ${f(h * 1.1)} 0 ${f(h * .8)}z" fill="url(#m-${m})" ${edge(m, .55)}/><path d="M1 0Q${f(L * .55)} ${f(-h * .5)} ${f(L * .92)} ${f(-h * .1)}" fill="none" stroke="${METAL[m].line}" stroke-opacity=".5" stroke-width=".45"/></g>`;
};
/** Rechte Pilotenschwinge: Handschwingen, Armschwingen, Deckfedern, Flügelbug. Feld 0..48 breit, -19..20 hoch */
const pinion = m => {
  const row = (n, base, tip, w) => Array.from({ length: n }, (_, i) => { const t = i / (n - 1); return feather(...base(t), ...tip(t), w, m); }).join('');
  return row(8, t => [1 + 21 * t, 9 - 21 * t], t => [13 + 35 * t ** .85, 20 - 33 * t ** 1.15], 6.4) + row(6, t => [14 * t, 4 - 17 * t], t => [11 + 21 * t, 12.5 - 26 * t], 5.8) + row(4, t => [8 * t, -2 - 11 * t], t => [9 + 12 * t, 4.5 - 18.5 * t], 5.4) +
    metal('M0-9C5-17 13-20.500 23-19.500 32-18.500 40-16.500 48-14 40-14.800 30-15.500 23-15.500 13-15.500 6-12 0-3z', m, .6);
};
export const pinions = (m, gap, s, sy) => bevel(mirrorX(`<g transform="translate(${gap} 0) scale(${s} ${sy})">${pinion(m)}</g>`));
export const shield = (color, m, s = 1) => put(bevel(metal('M0-25L17-19V-3C17 11 9 20 0 27-9 20-17 11-17-3V-19z', m, 1)) + enamel('M0-20.500L13.200-15.800V-3C13.200 8.500 7 16 0 21.800-7 16-13.200 8.500-13.200-3V-15.800z', color, m, .8), 0, 0, s);
const star = (R, m) => relief(`<polygon points="${starPts(0, 0, R, R * .42)}"/><path d="${[0, 72, 144, 216, 288].map(a => `M0 0L${polar(0, 0, R * .85, a).join(' ')}`).join('')}" fill="none" stroke="var(--cut)" stroke-width=".5"/>`, m);

/** Tauwerk: gedrehter Ring */
const rope = (r, m, n = 34, w = 5) => bevel(`<circle r="${r}" fill="none" stroke="${METAL[m].c}" stroke-width="${f(w * .8)}"/>` + spin(n, () => `<path transform="translate(0 ${-r}) rotate(38)" d="M0 ${f(-w * .72)}C${f(w * .5)} ${f(-w * .4)} ${f(w * .5)} ${f(w * .4)} 0 ${f(w * .72)}C${f(-w * .5)} ${f(w * .4)} ${f(-w * .5)} ${f(-w * .4)} 0 ${f(-w * .72)}z" fill="url(#m-${m})" ${edge(m, .4)}/>`));
const ovalWreath = m => `<g transform="scale(1 1.180)">${wreath(37, m, { s: 1.4, from: 7, to: 184, step: 12.5, berries: true })}</g>` + bow(46, m, 1.3);

/** Fallschirmkappe aus Seidenbahnen mit Goldrippen, Radius r, Saum bei y=0 */
const canopy = r => {
  const h = r * .86, xs = [-1, -.72, -.27, .27, .72, 1].map(k => k * r), hem = x => f(-3.5 * (1 - (x / r) ** 2));
  return bevel(xs.slice(1).map((x2, i) => {
    const x1 = xs[i];
    return `<path d="M0 ${f(-h)}C${f(x1 * .75)} ${f(-h * .98)} ${f(x1)} ${f(-h * .45)} ${f(x1)} ${hem(x1)}Q${f((x1 + x2) / 2)} ${f(hem((x1 + x2) / 2) - 4.5)} ${f(x2)} ${hem(x2)}C${f(x2)} ${f(-h * .45)} ${f(x2 * .75)} ${f(-h * .98)} 0 ${f(-h)}z" fill="${i % 2 ? NAVY : WHITE}" stroke="url(#m-gold)" stroke-width="1.500" stroke-linejoin="round"/>`;
  }).join('') + `<ellipse cy="${f(-h)}" rx="3.600" ry="1.800" fill="url(#m-gold)" ${edge('gold', .5)}/>`) +
    `<path d="${xs.map(x => `M${f(x)} ${hem(x)}L0 ${f(r * .86)}`).join('')}" fill="none" stroke="${METAL.gold.a}" stroke-width=".9"/>`;
};
/** Raupe als Goldschmiedearbeit, von oben gesehen: Glieder entlang einer Welle, Rubinaugen */
const caterpillar = () => {
  const n = 12, p = t => [-37 + 68 * t, 6 * Math.sin(t * 6.6 + .5) - 5 * t * t], gold = `fill="url(#m-gold)"`;
  const all = Array.from({ length: n }, (_, i) => {
    const t = i / (n - 1), [x, y] = p(t), [a, b] = p(t + .01);
    return { h: f(4 + 4.2 * Math.sin(Math.PI * Math.min(1, t * .75 + .1))), at: `translate(${f(x)} ${f(y)}) rotate(${f(Math.atan2(b - y, a - x) * 180 / Math.PI)})` };
  });
  const body = all.slice(0, -1), each = (list, fn) => list.map(s => `<g transform="${s.at}">${fn(s.h)}</g>`).join('');
  const bead = (y, r) => `<circle cx=".8" cy="${f(y)}" r="${r}" fill="${METAL.gold.hi}" stroke="${METAL.gold.c}" stroke-width=".35"/>`, ruby = y => `<circle cx="4.400" cy="${y}" r="2" fill="#b80f2a" stroke="url(#m-gold)" stroke-width="1"/><circle cx="3.800" cy="${y - .7}" r=".6" fill="#ffd9dc"/>`;
  return bevel(each(body.slice(1), h => mirrorY(`<path d="M-1.200 ${h - 1}l-.8 4.200q1.700 1.300 3.200 0v-4.200z" ${gold} ${edge('gold', .5)}/>`))) + bevel(each(body, h => `<ellipse rx="4.600" ry="${h}" ${gold} ${edge('gold', .7)}/>`)) + each(body, h => bead(0, 1.15) + `<path d="M2.600 ${f(-h * .72)}Q4 0 2.600 ${f(h * .72)}" fill="none" stroke="${METAL.gold.c}" stroke-width=".6"/>`) +
    `<g transform="${all[n - 1].at}">${bevel(mirrorY('<path d="M6 2.500Q10 6 13 8.500" fill="none" stroke="url(#m-gold)" stroke-width="1.300" stroke-linecap="round"/>') + `<ellipse cx="2" rx="6.600" ry="6.800" ${gold} ${edge('gold', .8)}/>`)}${ruby(-3.9)}${ruby(3.9)}</g>`;
};
/** Großer Anker hinter dem Medaillon: Ring, Stock, Arme mit Flunken */
const anchor = m => bevel(`<circle cy="-50.500" r="6.500" fill="none" stroke="${METAL[m].line}" stroke-width="5.400"/><circle cy="-50.500" r="6.500" fill="none" stroke="url(#m-${m})" stroke-width="4"/>` + metal('M-3.500-44h7V48h-7z', m) + metal('M-24-39.500Q0-43.500 24-39.500V-33.500Q0-37.500-24-33.500z', m) + `<circle cx="-25" cy="-36.500" r="4" fill="url(#m-${m})" ${edge(m, .7)}/><circle cx="25" cy="-36.500" r="4" fill="url(#m-${m})" ${edge(m, .7)}/>` +
  metal('M0 57C-23 55-42 40-45.500 17L-54 21-46-8-28 13-37 15C-34 32-19 43 0 45 19 43 34 32 37 15L28 13 46-8 54 21 45.500 17C42 40 23 55 0 57z', m)) + `<path d="M0 51C-20 49-37 37-41.500 18M0 51C20 49 37 37 41.500 18" fill="none" stroke="${METAL[m].line}" stroke-opacity=".4" stroke-width=".8"/>`;
const OVAL = 'M0-37.500A29 37.500 0 0 1 0 37.500 29 37.500 0 0 1 0-37.500z';

export const BADGE = {
  // Flugstunden: Pilotenschwingen mit Schild, Stern im Kranz darüber
  pilot: m => put(pinions(m, 9, .96, 1.15) + put(wreath(12, m, { s: .68, from: 8, to: 180, step: 22 }) + star(8.5, 'gold'), 0, -41) + shield('#1f4384', m, 1.15) + put(relief(planform('fighter'), 'gold'), 0, 0, .185), 0, 9),
  aviator: m => put(pinions(m, 9, .96, 1.15) + put(star(12, m), 0, -35.500) + shield('#3f2c17', m, 1.15) + put(relief(HELI, 'gold'), -.5, -1, .55), 0, 8),
  // Trägerlandung: Anker, darauf im Tauring das Flugdeck, der Jet hängt mit dem Haken im Fangseil
  tailhook: m => anchor(m) + bevel(`<circle r="33" fill="url(#m-${m})" ${edge(m)}/>`) + rope(32, m) + enamel(circle(28), NAVY, m, 1.2) +
    clip(circle(27.3), `<path d="M-15 30L-9-30H9L15 30z" fill="${METAL.steel.c}" stroke="${METAL.gold.a}" stroke-width="1"/><path d="M0-28V28" stroke="${WHITE}" stroke-width="1.300" stroke-dasharray="4 3"/>` + relief('<path d="M-30 21.500L0 14 30 21.500V24.700L0 17.200-30 24.700z"/>', 'silver')) +
    put(relief(planform('fighter'), 'silver'), 0, -11, .17) + put(relief('<path d="M-1.600-11h3.200V4C1.600 9-1.500 11.500-5.500 11.500-10 11.500-12.500 8-12 2.500L-14.500 3.500-10.500-4-6.500 3-9 2.500C-9.200 6-8 8-5.700 8-3 8-1.600 6.500-1.600 4z"/>', 'gold'), 0, 11),
  // Musterberechtigung: Schwingen, Zahnrad als Zeichen der Technik, Jet
  typerating: m => put(pinions(m, 14, .86, 1.1) + bevel(spin(16, () => metal('M-3.600-25l1-5h5.200l1 5z', m, .5)) + `<circle r="26.500" fill="url(#m-${m})" ${edge(m)}/>`) + enamel(circle(21), TEAL, 'gold', 1.4) + beads(18.5, 'gold', .8) + put(relief(planform('twin'), 'gold'), 0, 0, .185) + put(scroll('QUALIFIED', 30, 36, 'gold', 7.6)), 0, -5),
  // Caterpillar Club: Seidenschirm, darunter die goldene Raupe mit Rubinaugen
  caterpillar: () => put(canopy(41), 0, -16) + put(caterpillar(), -1, 30, 1.15),
  // Broken Wing: eine heile, eine gebrochene Schwinge am Schild, dahinter der Kranz des Meisters
  brokenwing: () => {
    const wing = `<g transform="translate(9 0) scale(.96 1.150)">${pinion('silver')}</g>`;
    return put(put(wreath(33, 'gold', { s: 1.25, from: 10, to: 62, step: 13 }) + bow(34, 'gold', 1.2), 0, 7) + bevel(`<g transform="scale(-1 1)">${wing}</g>`) + bevel(clip('M0-50H34L31-15 34-11 29-6 31-1 26 4 28 9 22 40H0z', wing)) +
      `<g transform="translate(6 9) rotate(36 29 -4)">${bevel(clip('M34-50H70V50H22L28 9 26 4 31-1 29-6 34-11 31-15z', wing))}</g>` + shield('#8f1f2b', 'silver', 1.15) + put(relief(HELI, 'gold'), -.5, -1, .55), -3, -2, .92);
  },
  // Landemeister: Landebahn im Kranz, darüber der Jet im Endanflug vor der Sonne
  landing: m => ovalWreath(m) + bevel(`<ellipse rx="33.500" ry="42" fill="url(#m-${m})" ${edge(m)}/>`) + enamel(OVAL, '#1d3d66', 'gold', 1.3) +
    clip(OVAL, `<g transform="translate(0 6)" fill="${METAL.gold.a}" opacity=".55">${Array.from({ length: 13 }, (_, i) => `<path transform="rotate(${-84 + i * 14})" d="M0 0L-1.600-60h3.200z"/>`).join('')}</g><path d="M-40 6h80v40h-80z" fill="url(#i-${m})"/><path d="M-40 6h80v40h-80z" fill="url(#grain)"/>` + relief('<path d="M-40 4.800h80v2.400h-80z"/>', 'gold') +
      `<path d="M-4.500 7h9L21 42h-42z" fill="#1b2026" stroke="url(#m-gold)" stroke-width="1.600"/><path d="M-.6 9h1.200l.3 4h-1.800zM-1.200 16h2.400l.4 6h-3.200zM-2 26h4l.7 10h-5.400z" fill="${WHITE}"/>`) +
    put(relief('<path d="M0-13l1.600 7.500c2.600.4 4 2.500 4.200 4.700L26 2v2.200L5.500 4C4 6.500 2 7 0 7S-4 6.500-5.500 4L-26 4.200V2l20.200-2.800C-5.600-3-4.200-5.100-1.600-5.500z"/><path d="M-10 4.500h1.800v5h-1.800zM8.200 4.500H10v5H8.200zM-.9 7H.9v4.500H-.9z"/><path d="M-11 9h3.800v4h-3.800zM7.200 9H11v4H7.200zM-1.600 11h3.200v3.500h-3.200z"/><circle cy=".5" r="2.700" fill="var(--cut)"/>', 'silver'), 0, -14, 1.02),
  // Adlerauge (Aufklärung): Kameraobjektiv mit Blende, darin das Auge des Adlers, der darüber wacht
  recon: m => put(wreath(38, m, { s: 1.2, from: 8, to: 125, step: 12.5 }) + bow(38, m, 1.2) + bevel(`<circle r="33" fill="url(#m-steel)" ${edge('steel')}/>`) + spin(48, i => `<path d="M0-32V${i % 4 ? -30.5 : -29}" stroke="${METAL.silver.a}" stroke-width=".7"/>`) + bevel(`<circle r="28" fill="url(#m-${m})" ${edge(m, .8)}/>`) + '<circle r="25" fill="#0d1318"/>' +
    bevel(clip(circle(24.5), spin(7, () => '<path d="M-7-12.500L34-20 20-34-22-30z" fill="url(#m-steel)" stroke="#0b0e11" stroke-width=".7"/>'))) + bevel('<circle r="14" fill="#d9921c" stroke="url(#m-gold)" stroke-width="1.600"/>') + spin(24, i => `<path d="M0-6V${i % 2 ? -11 : -13}" stroke="${i % 2 ? '#7a3f08' : '#ffdf86'}" stroke-width=".9"/>`) + '<circle r="6.600" fill="#07090b"/><circle r="13.500" fill="url(#gloss)"/><ellipse cx="-4.500" cy="-5" rx="3" ry="2" transform="rotate(-40 -4.500 -5)" fill="#fff" opacity=".9"/>', 0, 14) + put(relief(G.eagle(), 'gold'), 0, -34, 1.5),
  // >>> Staffel und Wochenaufträge
  // Kriegsschauplatz: Weltkugel auf der Kompassrose, zwei Jäger auf gleicher Bahn, Kranz
  schauplatz: m => ovalWreath(m) + put(facetStar(37, 12, 'silver', 4), 0, 0, 1, 45) + facetStar(47, 13, m, 4) + bevel(`<circle r="29" fill="url(#m-${m})" ${edge(m)}/>`) + enamel(circle(25.500), '#1d4a6e', m, 1) +
    `<g fill="none" stroke="#dcebf5" stroke-width="1" opacity=".65"><ellipse rx="11" ry="25"/><path d="M-25 0h50M-22-12h44M-22 12h44M0-25v50"/></g><path d="M-18-13C-12-19-4-18-3-13S-9-6-8-1-14 6-16 1-22-7-18-13zM4-9C10-14 17-12 20-7S18 5 13 4 10 12 6 11 3 2 5-1 1-6 4-9z" fill="#6f8a5c" stroke="${METAL.gold.a}" stroke-width=".7"/>` +
    put(relief(planform('fighter'), 'gold'), -7, 8, .15, 52) + put(relief(planform('fighter'), 'silver'), 9, -5, .15, 52),
  // Alle drei Befehle: drei goldene Winkel im Schild, Stern und Schwert
  vollewoche: m => ovalWreath(m) + put(bevel(metal('M-29-33Q0-42 29-33V6C29 24 15 36 0 45-15 36-29 24-29 6z', m, 1.1)) + enamel('M-24.500-29Q0-36.500 24.500-29V6C24.500 21 12.500 32 0 39.500-12.500 32-24.500 21-24.500 6z', '#38402a', m, 1) + [0, 11, 22].map(y => bevel(metal(`M-19 ${6 + y * .9}L0 ${-6 + y}L19 ${6 + y * .9}V${f(12.5 + y * .82)}L0 ${.8 + y}L-19 ${f(12.5 + y * .82)}z`, 'gold', .7))).join('') + put(star(11.5, 'gold'), 0, -19), 0, -2),
  // Einsatzbefehl: gefaltetes Schreiben mit rotem Wachssiegel über gekreuzten Schwertern
  befehl: m => put(swords(52, 'silver', 52), 0, 0) + put(bevel(`<path d="M-34-23H34V25H-34z" fill="#d9cda4" stroke="${METAL.bronze.line}" stroke-width=".9"/>`) + `<path d="M-34-23H34V25H-34z" fill="url(#grain)" opacity=".5"/><path d="M-34 25L-7-1M34 25L7-1" stroke="#8a7a4e" stroke-width=".9"/>` + bevel(`<path d="M-34-23H34L3.500 5Q0 8-3.500 5z" fill="#e6dcb8" stroke="#8a7a4e" stroke-width=".9" stroke-linejoin="round"/>`) + `<g stroke="#8a7a4e" stroke-width="1"><path d="M-14-17.500h28M-9.500-13.500h19"/></g>` +
    bevel(`<path d="${Array.from({ length: 14 }, (_, i) => { const a = i / 14 * Math.PI * 2, r = [14.5, 13.3, 15, 13.8, 14.8, 13.2, 14.2][i % 7]; return `${i ? 'L' : 'M'}${f(r * Math.sin(a))} ${f(-r * Math.cos(a))}`; }).join('')}z" transform="translate(0 6)" fill="#9b1c22" stroke="#4d0a0e" stroke-width=".9" stroke-linejoin="round"/>`) + `<circle cy="6" r="10.500" fill="#7f1419" stroke="#c44a48" stroke-width=".8"/>` + put(relief(planform('fighter'), m), 0, 6, .09), 0, 0) + put(scroll(tr('BEFEHL'), 0, 29, m, 6.6), 0, 33.500, 1.3),
  // <<<
};
