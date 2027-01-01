// Anhänger der Orden, einzeln nach ihren Vorbildern gezeichnet. Mittelpunkt (60,120), Radius bis 40.
import { METAL, G, f, polar, poly, starPts, planform } from './symbols.js';
import { GREEN, GREEN_DARK, edge, at, spin, bevel, relief, disc, wreath, facetStar, arcText, cross, swords, wings, bolt } from './forge.js';
import { ORDER } from './orders.js';
import { SCENES, HISTORIC } from './history.js';
import { HEAD } from './heads.js';

const CX = 60, CY = 120;

/** Verbindungsglied: hängt im Ring und reicht bis zum Anhänger (von/bis in Medaillenkoordinaten) */
const link = (to, m, from = 83, x = CX) => bevel([0, 1].map(i => `<ellipse cx="${x}" cy="${f((from + to) / 2)}" rx="2.500" ry="${f((to - from) / 2)}" fill="none" stroke="${i ? `url(#m-${m})` : METAL[m].line}" stroke-width="${i ? 1.500 : 2.400}"/>`).join(''));
/** Feder: Fußpunkt, Richtung (0 = oben), Länge, Breite */
const quill = (x, y, a, l, w) => `<path transform="translate(${x} ${y}) rotate(${a})" d="M${f(-w * .35)} 0C${f(-w * .65)} ${f(-l * .5)} ${f(-w * .6)} ${f(-l * .82)} 0 ${-l}C${f(w * .5)} ${f(-l * .85)} ${f(w * .6)} ${f(-l * .5)} ${f(w * .35)} 0z"/>`;
const cut = (d, w = .8) => `<path d="${d}" fill="none" stroke="var(--cut)" stroke-width="${w}" stroke-linecap="round"/>`;
/** Erzengel mit gesenktem Schwert, auch für die britische und die französische Fassung */
export const ARCHANGEL = m => relief([1, -1].map(s => [[128, 13], [108, 17], [88, 20.5], [68, 22.5], [48, 23.5], [29, 22]].map(([a, l]) => quill(3 * s, -6, a * s, l, 4.6)).join('') + [115, 90, 65, 42].map(a => quill(3 * s, -6, a * s, 11, 4.4)).join('')).join(''), m) +
      relief('<circle cy="-13.500" r="5.600" fill="none" stroke="currentColor" stroke-width="1.300"/>', m) + relief('<path d="M-3.500-1H3.500C4.500 6 6.500 12 8.500 17.500 3 20-3 20-8.500 17.500-6.500 12-4.500 6-3.500-1z"/>' + cut('M-2.500 3L-5 17M2.500 3L5 17'), m, 'b') +
      relief('<path d="M-5-9.500H5L3.800 1H-3.800z"/><path d="M-3-13.500a3 3.300 0 0 1 6 0c0 2-1 3.700-3 4.500-2-.8-3-2.500-3-4.500z"/><path d="M-4.500-10C-8-10-10-6-9.200-2L-1.500 2V-1.200L-5.800-3.500-4-7z"/><path d="M4.500-10C8-10 10-6 9.200-2L1.500 2V-1.200L5.800-3.500 4-7z"/><path d="M-1.500 1.500H1.500V17L0 20.500-1.500 17zM-6 .5H6V3H-6zM-1-5H1V1H-1z"/><circle cy="-5.500" r="1.500"/>' + cut('M-1.700-13.300H1.700M0-13.300V-10.700'), m);
const hexagon = (x, y, r, turn = 0) => poly([0, 60, 120, 180, 240, 300].map(d => polar(x, y, r, d + turn)));

// ------------------------------------------------------------ Szenen und Landkarten für Feldzugsmedaillen

const GEO = {
  iraq: [43.6, 33.2, 3.5, [42.4, 37.1, 44.8, 37.2, 45.4, 36, 46.2, 35.2, 45.6, 34.4, 45.5, 33.7, 46.2, 33, 47.7, 31.9, 47.7, 31, 48.5, 30, 47.9, 30, 47.1, 30.1, 46.5, 29.1, 44.7, 29.2, 42, 31.1, 39.2, 32.2, 38.8, 33.4, 41, 34.4, 41.3, 35.6, 41.4, 36.5]],
  afghanistan: [67.5, 33.8, 3.15, [61.2, 35.6, 62.3, 35.3, 63.1, 35.8, 64.5, 36.3, 64.8, 37.1, 66.5, 37.4, 67.8, 37.2, 69.3, 37.1, 70.1, 37.7, 71, 38.4, 71.6, 37.9, 71.5, 36.8, 73.3, 37.4, 74.9, 37.3, 73, 36.8, 71.2, 36, 71.5, 35, 70.9, 34, 69.9, 33.9, 70.3, 33.3, 69.3, 31.9, 67.7, 31.3, 66.4, 29.9, 64.2, 29.5, 62.5, 29.4, 60.9, 29.8, 61.8, 31, 60.8, 32.2, 60.5, 33.7, 61.1, 34.8]],
};
/** Landesumriss oder, mit eigener Punktliste, eine Linie (Fluss) in derselben Karte */
const geo = (name, line) => {
  const [lon, lat, s, area] = GEO[name], c = line || area, pts = [];
  for (let i = 0; i < c.length; i += 2) pts.push([f((c[i] - lon) * s * .84), f((lat - c[i + 1]) * s)]);
  return line ? cut('M' + pts.map(p => p.join(' ')).join('L'), 1.2) : `<polygon points="${poly(pts)}"/>`;
};
const WAVES = '<path d="M-25 12q4-3 8.300 0t8.300 0 8.300 0 8.300 0 8.300 0 8.300 0M-20 17q3.300-2.500 6.700 0t6.700 0 6.700 0 6.700 0 6.700 0 6.700 0" fill="none" stroke="currentColor" stroke-width="1.700"/>';
const plane = (x, y, rot, s = .1) => `<g transform="translate(${x} ${y}) rotate(${rot}) scale(${s})" stroke-width="4">${planform('prop')}</g>`;
const soldier = (x, y) => `<g transform="translate(${x} ${y})"><path d="M-2.200-6.500C-2.200-9.500 2.600-9.500 2.800-6.300z"/><path d="M-1.500-6H2C3-3 2.500 0 3.500 5H.8L0 1-2.500 5H-5L-2 0z"/><path d="M-4 0L6-5.500 6.500-4.500-3.500 1z"/></g>`;
const TANK = '<path d="M-19 1L-16-2.500H14L20 1.500 17 4H-19z"/><path d="M-10-2.500L-8-8H4L9-5.500 7.500-2.500z"/><path d="M7.500-6.500L25-7.500V-5.700L8-4.200zM-5-8v-2h5v2z"/><path d="M-19 4H18.500C21 5 20 9 16 10.500H-15C-20 10-21 6-19 4z"/><g fill="var(--cut)" stroke="none"><circle cx="-14" cy="7.300" r="2.100"/><circle cx="-8" cy="7.300" r="2.100"/><circle cx="-2" cy="7.300" r="2.100"/><circle cx="4" cy="7.300" r="2.100"/><circle cx="10" cy="7.300" r="2.100"/><circle cx="15.500" cy="7" r="1.600"/></g>';
const frond = (a, l, flip = 1) => `<path transform="rotate(${a}) scale(${flip} 1)" d="M0 1C${f(l * .2)} -4 ${f(l * .7)} -4.500 ${l} 3 ${f(l * .75)} .5 ${f(l * .6)} 0 ${f(l * .5)} 1.800 ${f(l * .4)} -.2 ${f(l * .2)} 0 0 1z"/>`;
const SHIELD = 'M0-21C5-18 10.500-17 16-17.500V-2C16 9 9.500 16 0 21-9.500 16-16 9-16-2V-17.500C-10.500-17-5-18 0-21z';
const SCENE = {
  // Landkarte mit Euphrat und Tigris im Palmenkranz
  iraq: m => wreath(26, m, { s: .9, to: 100, step: 14 }) + at(relief(geo('iraq') + geo('iraq', [42.8, 36.5, 43.4, 35.2, 44.4, 33.5, 45.8, 32.5, 47.2, 31.2]) + geo('iraq', [41.4, 34.2, 42.8, 33.6, 44, 32.3, 45.5, 31.3, 47.2, 31.2, 48, 30.3]), m), 0, -1) + arcText('IRAQ CAMPAIGN', 25, m, { size: 6.4 }),
  // Landkarte über einer Bergkette
  afghanistan: m => at(relief(geo('afghanistan'), m), 0, -3) + at(relief('<path d="M-26 9L-19-1-15 4-8-7-2 3 3-3 9 5 15-2 26 9C20 17 10 22 0 22S-20 17-26 9z"/>' + cut('M-22 11C-14 8-8 13 0 10S16 8 22 11M-17 15.500C-10 12.500-4 17 3 14.500S13 13.500 17 15.500'), m, 'b') + relief('<path d="M-19-1l3 6-2.500 2-3-3zM-8-7l5 9-3 2-2-3-3 3-2.500-2zM3-3l3 5-2 2.500-2-2-2 1.500zM15-2l4.500 5-3 2-2-2-2.500 2z"/>', m), 0, 10, .95) + arcText('AFGHANISTAN CAMPAIGN', 26, m, { size: 5.4, spacing: .1 }),
  // Aufgehende Sonne über der Wüste, Panzer und Hubschrauber
  gulf: m => at(relief([-80, -60, -40, -20, 0, 20, 40, 60, 80].map(a => `<path transform="rotate(${a})" d="M-1.400-10.500L0-19 1.400-10.500z"/>`).join('') + '<path d="M-9 0A9 9 0 0 1 9 0z"/>', m), -9, 2) +
    relief('<path d="M-29 1.500C-20-.5-12 3 0 1.500S20-.5 29 1.500V4.500C20 3 10 5.500 0 4.500S-20 3-29 4.500z"/>', m, 'b') + at(relief(TANK, m), -1.5, 15, .98) + at(relief(G.heli(), m), 13, -6.5, .52) + arcText('SOUTHWEST ASIA SERVICE', 26.5, m, { size: 5, spacing: .1 }),
  // Landungsschiff mit offener Bugklappe, stürmende Truppen, Jagdflugzeug
  europe: m => at(relief(`<path d="M-26 0H1L5-5H8L4 10H-23z"/><path d="M-22 0V-6h3v-4h6v4h3v6zM-17-10v-5h1.500v5z"/><path d="M6.500 0L19 10H12L4.500 6z"/>`, m) + `<path d="M-24 3.500H5" stroke="${METAL[m].line}" stroke-opacity=".6" stroke-width=".9"/>` + relief(soldier(12.5, 3) + soldier(21, 7.5) + plane(4, -14, -68, .115), m) + relief(WAVES, m), 0, 1) + arcText('EUROPEAN · AFRICAN', 26.5, m, { size: 5.2 }),
  // Schlachtschiff, Palme und Flugzeug
  pacific: m => at(relief(`<path d="M-27 4H-2L-5 11H-25z"/><path d="M-19 4V0h2v-4h2v-4h3v4h2v4h2v4zM-25 4V1.500h4V4zM-8 4V1.500h4V4zM-25.500 1l-2-.8.3-.9 3.200 1zM-3.500 1l2-.8-.3-.9-3.200 1z"/>${plane(-7, -14, 62, .105)}`, m) +
    relief('<path d="M8 14C9 4 10-3 14-11L16.500-10C13-2 12.500 5 13 14z"/>' + cut('M9.500 7l3 .5M10 2l3 .5M11.500-3l2.500.8') + `<g transform="translate(15.300 -9.500)">${frond(20, 12)}${frond(-20, 11)}${frond(-20, 14, -1)}${frond(12, 13, -1)}${frond(55, 11)}${frond(-60, 9)}<circle cx="-1" cy="2" r="1.400"/><circle cx="1.500" cy="2.300" r="1.400"/></g>`, m) + relief(WAVES, m), 0, 1) + arcText('ASIATIC · PACIFIC', 26.5, m, { size: 5.2 }),
  queen: m => at(relief(HEAD.queen, m), 0, 4.5, 1.06) + arcText('ELIZABETH II DEI GRATIA REGINA', 27.5, m, { size: 4.4, spacing: .1 }),
  // Offene Hand, schräg nach oben gereicht
  hand: m => `<circle r="29.500" fill="none" stroke="${METAL[m].line}" stroke-opacity=".55"/>` + at(relief([[-5.6, -4, -9, 16.5], [-1.7, -5, -3, 19], [2.3, -5, 3, 18], [5.9, -3, 11, 14.5]].map(([x, y, a, l]) => `<rect transform="translate(${x} ${y}) rotate(${a})" x="-2" y="${-l}" width="4" height="${l + 3}" rx="2"/>`).join('') +
    '<path d="M-7.500 8C-11 5-14.500 1-17-3-18-5.500-15.500-7-13.500-5.200L-7.500 0z"/><path d="M-7.800-4.500C-3-6.500 4-6.500 8-3.500 9 2 8.500 7 6 11L5.500 16H-5L-5.500 12C-8 8-8.500 2-7.800-4.500z"/><path d="M-7 15H7.500L8.500 22H-8z"/>' + cut('M-6.500 1C-3-1 2-1 7.500-2.500M-5.500 9C-3 5 0 2.500 5.500 2M-7 17.700H7.800') + cut('M-6.700-10.500h3M-2.700-13h3M1.500-12.500h3.200M6-9.500l3 .6', .6), m), 1, 1, 1.15, 38),
  adler: m => wreath(26, m, { s: .95 }) + at(relief(G.adler(), m), 0, 0, 1.12),
  nato: m => wreath(26, m, { s: .95 }) + relief('<circle r="11" fill="none" stroke="currentColor" stroke-width="1.800"/><path d="M0-15v-6M0 15v6M-15 0h-6M15 0h6" stroke="currentColor" stroke-width="1.800"/>', m) + facetStar(17, 4.5, m, 4),
  // Adler mit Blitzbündel in den FÃ¤ngen
  aerial: m => `<circle r="29.500" fill="none" stroke="${METAL[m].line}" stroke-opacity=".55"/>` + bevel([122, -122, 150, -150].map(a => `<g transform="rotate(${a})">${bolt(30, m)}</g>`).join('')) + at(relief(G.eagle(), m), 0, -1, 1.28),
  globe: m => swords(31, m) + at(relief(G.globe(), m), 0, 0, 1.12) + wreath(27.5, m, { s: .85, from: 66, to: 118, step: 13 }),
  // Erzengel Michael mit gesenktem Schwert über dem Drachen
  michael: m => wreath(28.5, m, { s: .8, to: 118, step: 13 }) +
    at(ARCHANGEL(m), 0, 1) +
    at(relief('<path d="M-20-1C-17-7-12-4-9 0S-2 5 3 2 9-2 13-3C15-6 19-6 21-3L17-2.500 20 0C16 1 14 1 11 2.500 7 6 1 8-5 5.500S-13-1-15-1-17 1-15 2.500C-18 4-20 2-20-1z"/>', m), 0, 21, .8),
  // Emailschild zwischen Schwingen: Flugzeug im Steigflug über goldenem und weißem Winkel
  safety: m => at(wings(21.5, m, 12), 0, -7) + at(bevel(`<path d="${SHIELD}" fill="url(#m-${m})" stroke="url(#m-${m})" stroke-width="3.500" stroke-linejoin="round"/>`) + `<path d="${SHIELD}" fill="#1f6b41" stroke="${METAL[m].line}" stroke-width=".6"/><path d="M-15 5L0-4 15 5C14.500 7 13.500 9 12.500 10.500L0 3-12.500 10.500C-13.500 9-14.500 7-15 5z" fill="#efb93a"/><path d="M-11.500 12L0 5 11.500 12C10.500 13.500 9 15 8 16L0 11-8 16C-9 15-10.500 13.500-11.500 12z" fill="#f4f1e7"/><path d="${SHIELD}" fill="url(#gloss)"/>` + at(relief(G.jet(), m), 0, -4, .82), 0, -4) + arcText('FLIGHT SAFETY', 31, m, { size: 6, bottom: true }),
};

// ------------------------------------------------------------ Einzelne Orden

const PENDANT = {
  // Fünfzackiger Stern mit der Spitze nach unten, grüner Lorbeerkranz, Minerva im Zentrum, am Balken „VALOR“
  moh: () => bevel([1, -1].map(s => [104, 82, 60].map(a => `<g fill="url(#m-gold)" ${edge('gold', .5)}>${quill(60 + s * 2, 92.5, s * a, 13, 3.600)}</g>`).join('')).join('')) + link(97, 'gold', 86) +
    `<g transform="translate(60 84)"><rect x="-19" y="-5" width="38" height="8.500" rx="1.500" fill="url(#m-gold)" ${edge('gold', .8)}/><text y="1.700" text-anchor="middle" font-family="Bahnschrift,Segoe UI,sans-serif" font-size="6.800" font-weight="700" letter-spacing="1.400" fill="${METAL.gold.line}">VALOR</text></g>` +
    at(wreath(27, 'gold', { fill: GREEN, line: GREEN_DARK, s: 1.1, from: 8, to: 180, step: 14 }) + facetStar(36, 15, 'gold', 5, true) +
      spin(5, () => `<circle cy="-36" r="2.300" fill="url(#m-gold)" ${edge('gold', .6)}/><circle cx="-2.800" cy="-33.500" r="1.700" fill="url(#m-gold)" ${edge('gold', .5)}/><circle cx="2.800" cy="-33.500" r="1.700" fill="url(#m-gold)" ${edge('gold', .5)}/><ellipse cy="-20" rx="2" ry="4.500" fill="${GREEN}" stroke="${GREEN_DARK}" stroke-width=".5"/>`, 180) +
      disc(13.5, 'gold') + at(relief(HEAD.liberty, 'gold'), 0, 1.200, .47), CX, CY + 6),
  // Bronzekreuz, vergoldeter Weißkopfseeadler vor Wolken, grün emaillierter Lorbeerkranz
  afc: () => at(cross('bronze') + `<circle r="17" fill="url(#i-bronze)" ${edge('bronze')}/><path d="M-13 5c1-4 5-4 6-2 2-4 7-4 8 0 2-3 7-2 7 2M-11-6c1-3 4-3 5-1M5-7c2-3 5-2 6 1" fill="none" stroke="${METAL.bronze.a}" stroke-opacity=".7" stroke-width="1.200"/>` +
    wreath(18, 'gold', { fill: GREEN, line: GREEN_DARK, s: .9, from: 8, to: 172, step: 16 }) + at(relief(G.eagle(), 'gold'), 0, -1, 1.2)),
  // Goldstern, Strahlen und Lorbeerkranz, darauf der kleine Silberstern
  silverstar: () => at(facetStar(41, 16.5, 'gold') + spin(18, () => `<path d="M0-4V-12.500" stroke="${METAL.gold.line}" stroke-opacity=".6" stroke-width=".7"/>`) + wreath(9.5, 'gold', { s: .52, step: 24 }) +
    `<polygon points="${starPts(0, 0, 6.2, 2.5)}" fill="url(#m-silver)" ${edge('silver', .6)}/>`, CX, CY + 3),
  bronzestar: () => at(facetStar(41, 16.5, 'bronze') + facetStar(9, 3.6, 'bronze'), CX, CY + 3),
  // Tatzenkreuz mit vierblättrigem Propeller, dahinter das Strahlenquadrat
  dfcus: () => at(`<rect x="-22" y="-22" width="44" height="44" fill="url(#i-bronze)" ${edge('bronze')}/>` + spin(4, () => [-14, -7, 0, 7, 14].map(a => `<path d="M0 0L0-29" transform="rotate(${45 + a})" stroke="${METAL.bronze.line}" stroke-opacity=".65" stroke-width="1"/>`).join('')) + cross('bronze') +
    bevel(spin(4, () => `<path d="M-1.800-3C-5.500-12-5-26-1-32 4-28 4.500-12 1.800-3z" fill="${METAL.bronze.a}" ${edge('bronze', .8)}/><path d="M0-6V-28" stroke="${METAL.bronze.c}" stroke-width=".7"/>`)) + `<circle r="5" fill="url(#m-bronze)" ${edge('bronze')}/><circle r="2" fill="${METAL.bronze.line}"/>`),
  // Weißes, fünfarmiges Kreuz mit karmesinrotem Rand und goldenen Kugeln, grüner Kranz, blaue Mitte mit 13 Sternen
  lom: () => link(96, 'gold') + at(wreath(24, 'gold', { fill: GREEN, line: GREEN_DARK, s: 1.15, from: 4, to: 182, step: 13 }) +
    spin(5, () => '<path d="M0-6V-30" stroke="url(#m-gold)" stroke-width="2.200"/><path d="M-3-26l3-6 3 6z" fill="url(#m-gold)"/>', 36) +
    spin(5, () => `<path d="M-4-7L-12-34 0-27 12-34 4-7z" fill="url(#m-gold)" stroke="url(#m-gold)" stroke-width="3.600" stroke-linejoin="round"/><path d="M-4-7L-12-34 0-27 12-34 4-7z" fill="#f6f3ea" stroke="#a3182f" stroke-width="2" stroke-linejoin="round"/><path d="M-4-7L-12-34 0-27 12-34 4-7z" fill="url(#gloss)"/><circle cx="-12" cy="-35" r="2.200" fill="url(#m-gold)" ${edge('gold', .5)}/><circle cx="12" cy="-35" r="2.200" fill="url(#m-gold)" ${edge('gold', .5)}/>`) +
    `<circle r="11" fill="#f6f3ea" stroke="url(#m-gold)" stroke-width="2.600"/><circle r="8.500" fill="#20418c"/>` + Array.from({ length: 13 }, (_, i) => { const [x, y] = i < 9 ? polar(0, 0, 6, i * 40) : polar(0, 0, 2.4, i * 90); return `<circle cx="${x}" cy="${y}" r=".95" fill="#fff"/>`; }).join(''), CX, CY + 2),
  // Purpurnes Herz, goldenes Washington-Profil, darüber sein Familienwappen zwischen grünen Blättern
  heart: () => {
    const h = 'M0 34C-23 17-33 4-31-12-29-26-10-31 0-15 10-31 29-26 31-12 33 4 23 17 0 34z';
    return link(114.500, 'gold', 103) + at(bevel(`<path d="${h}" fill="url(#m-gold)" ${edge('gold')}/>`) + `<path transform="translate(0 .5) scale(.82)" d="${h}" fill="#5a2482" stroke="${METAL.gold.line}"/><path transform="translate(0 .5) scale(.82)" d="${h}" fill="url(#gloss)"/>` + at(relief(HEAD.washington, 'gold'), .5, -1.5, .95), CX, CY + 6) + link(91, 'gold') +
      at([-1, 1].map(s => [28, 58, 88].map(a => `<ellipse cx="0" cy="-8" rx="2" ry="5" transform="rotate(${s * a}) " fill="${GREEN}" stroke="${GREEN_DARK}" stroke-width=".5"/>`).join('')).join('') +
        `<path d="M-6-7H6V2C6 6 3 8 0 10-3 8-6 6-6 2z" fill="#f4f1e7" ${edge('gold', .9)}/><path d="M-5.500-1h11v1.900h-11zM-5.500 2.800h11c0 .7-.2 1.300-.5 1.900h-10c-.3-.6-.5-1.200-.5-1.900z" fill="#b3202e"/>${[-3.3, 0, 3.3].map(x => `<polygon points="${starPts(x, -4, 1.7, .7)}" fill="#b3202e"/>`).join('')}`, CX, 95, 1.05);
  },
  // Je drei Strahlen zwischen den oberen Zacken, geschliffener Stern mit vertiefter Mitte, Adler auf Lorbeerzweigen
  msm: () => at(bevel([-54, -36, -18, 18, 36, 54].map(a => `<g transform="rotate(${a})" ${edge('bronze', .5)} stroke-linejoin="round"><path d="M0-8L-5.100-31.500 0-36z" fill="${METAL.bronze[a < 30 ? 'a' : 'b']}"/><path d="M0-8L5.100-31.500 0-36z" fill="${METAL.bronze[a < 0 ? 'b' : 'c']}"/></g>`).join('')) + facetStar(39, 16, 'bronze') +
    `<polygon points="${starPts(0, 0, 29, 12)}" fill="url(#i-bronze)" ${edge('bronze', .7)}/>` + wreath(25, 'bronze', { s: 1, to: 74, step: 13 }) + at(relief(G.eagle(), 'bronze'), 0, 8, 1)),
  // Windrose mit 16 Spitzen, Lilie als Aufhängung, Adler im Sturzflug mit Blitzen
  compass: () => at(`<path d="M0-44c3 3 3 6 0 9-3-3-3-6 0-9zM-2-37c-2-4-7-3-6 1 2-1 4 0 5 3zM2-37c2-4 7-3 6 1-2-1-4 0-5 3z" fill="url(#m-bronze)" ${edge('bronze', .7)}/>` + facetStar(33, 19, 'bronze', 16) + at(facetStar(34, 11, 'bronze', 4), 0, 0, 1, 45) + facetStar(38, 11, 'bronze', 4) +
    at(relief(G.eagle(true), 'bronze'), 0, -2, 1.02) + at(relief([0, 180].map(a => `<path transform="rotate(${a})" d="M-3-2.500L9-5 7.500-1.500 25-5 12 4.500 13.500 1-3 3z"/>`).join(''), 'bronze'), -1, 12.500, 1, -8), CX, CY + 4),
  // Vier verbundene grüne Sechsecke im goldenen Lorbeerkranz, goldener Adler
  jscm: () => at(wreath(31, 'gold', { s: 1.1, from: 8, to: 180, step: 11 }) + [[0, -13], [0, 13], [-19, 0], [19, 0]].map(([x, y]) => `<polygon points="${hexagon(x, y, 14.5, 30)}" fill="${GREEN}" stroke="url(#m-gold)" stroke-width="1.800"/><polygon points="${hexagon(x, y, 14.5, 30)}" fill="url(#gloss)"/>`).join('') +
    `<polygon points="${starPts(0, -20, 3.4, 1.4)}" fill="url(#m-gold)"/>` + at(relief(G.eagle(), 'gold'), 0, 2, 1.2)),
  // Bronzenes Sechseck, Adler auf dem Wappenschild, acht Blitze dahinter
  afcm: () => at(bevel(`<polygon points="${hexagon(0, 0, 38)}" fill="url(#m-bronze)" ${edge('bronze')}/>`) + `<polygon points="${hexagon(0, 0, 34)}" fill="url(#i-bronze)" ${edge('bronze', .6)}/><polygon points="${hexagon(0, 0, 34)}" fill="url(#grain)"/>` +
    at(bevel([92, 114, 136, 158].flatMap(a => [a, -a]).map(a => `<g transform="rotate(${a})">${bolt(a % 4 ? 25 : 27, 'bronze')}</g>`).join('')), 0, 4) +
    at(relief('<path d="M-11-9C-6-11 6-11 11-9V2C11 9 5 13 0 16-5 13-11 9-11 2z"/>', 'bronze', 'b') + relief('<path d="M-11-9C-6-11 6-11 11-9V-3.500H-11z"/><path d="M-1 0H1V13L0 14-1 13zM-7.500 0h2v8.500l-2-3zM7.500 0h-2v8.500l2-3z"/>', 'bronze'), 0, 14) + at(relief(G.eagle(), 'bronze'), 0, -7, 1.12)),
  // Florentiner Tatzenkreuz mit gekreuzten Schwertern, Marianne mit phrygischer Mütze
  croix: () => at(swords(41, 'bronze') + cross('bronze', 'M-5-9C-7-20-12-28-17-33L0-37 17-33C12-28 7-20 5-9z') + disc(14.5, 'bronze') + at(relief(HEAD.marianne, 'bronze'), 0, 1.200, .47)),
  // Blau emailliertes Malteserkreuz mit goldenen Adlern, Krone, F und Schriftzug
  maltese: () => {
    const arm = 'M0-1L-18-39 0-30 18-39z';
    const t = (x, y, s, size) => `<text x="${x}" y="${y}" text-anchor="middle" font-family="Georgia,serif" font-style="italic" font-weight="700" font-size="${size}" fill="${METAL.gold.a}">${s}</text>`;
    return link(92, 'gold') + at(bevel(spin(4, () => `<g transform="translate(0 -20) scale(.54)"><g fill="url(#m-gold)" ${edge('gold')}>${G.adler()}</g></g>`, 45)) +
      bevel(spin(4, () => `<path d="${arm}" fill="url(#m-gold)" stroke="url(#m-gold)" stroke-width="3" stroke-linejoin="round"/>`)) + spin(4, () => `<path d="${arm}" fill="#1b4aa6" stroke="${METAL.gold.line}" stroke-width=".4"/><path d="${arm}" fill="url(#gloss)"/>`) +
      `<path d="M-5-25l-.8-4.500 3 1.800L0-31l2.800 3.300 3-1.800L5-25z" fill="${METAL.gold.a}"/>` + t(0, -14.5, 'F', 10) + t(-22, 2, 'Pour', 5.8) + t(22, 2, 'le Mé', 5.6) + t(0, 24, 'rite', 7));
  },
  // Silbernes Lilienkreuz, Propeller auf den senkrechten und Schwingen auf den waagerechten Armen, RAF-Mitte im Kranz mit Krone
  dfcuk: () => at(bevel(spin(4, () => `<path d="M-5-8L-5.500-24C-12-23-14-30-9-34-7-31-5-31-4-33L0-40 4-33C5-31 7-31 9-34 14-30 12-23 5.500-24L5-8z" fill="url(#m-silver)" ${edge('silver')}/>`)) +
    [0, 180].map(r => `<path transform="rotate(${r})" d="M-1.500-8C-4-16-3-26 0-31 3-26 4-16 1.500-8z" fill="${METAL.silver.a}" ${edge('silver', .7)}/>`).join('') +
    [1, -1].map(s => `<g transform="scale(${s} 1)">${[-3.500, 0, 3.500].map((y, i) => `<path d="M10 ${y}C18 ${y - 3} 25 ${y - 2.500} ${30 - i * 3} ${y - 1.500}c-3 3-12 4-20 3z" fill="${METAL.silver.a}" ${edge('silver', .6)}/>`).join('')}</g>`).join('') +
    disc(12.5, 'silver') + `<circle r="7.500" fill="${METAL.silver.c}" ${edge('silver', .5)}/>` + wreath(9.8, 'silver', { s: .45, step: 20 }) + `<text y="2.100" text-anchor="middle" font-family="Georgia,serif" font-weight="700" font-size="5.700" fill="#fff">RAF</text><path d="M-5-10l-1.200-5.500 3.700 2.300L0-17l2.500 3.800 3.700-2.300L5-10z" fill="url(#m-silver)" ${edge('silver', .7)}/>`),
  // Goldenes Kreuz mit Bundesadler, in Anlehnung an den preußischen Kronenorden
  bwcross: () => at(cross('gold', 'M-5-8C-6-20-10-30-15-36 -8-34-4-36 0-38 4-36 8-34 15-36 10-30 6-20 5-8z') + `<circle r="15" fill="url(#m-gold)" ${edge('gold')}/><circle r="12.300" fill="url(#i-gold)" ${edge('gold', .6)}/>` + at(relief(G.adler(), 'gold'), 0, .3, .53)),
  round: a => at(disc(37, a.metal) + (SCENE[a.scene] || SCENES[a.scene] || SCENE.globe)(a.metal)),
};

const own = { ...ORDER, ...HISTORIC };
export const pendant = a => (own[a.shape] ? at(own[a.shape](a)) : (PENDANT[a.shape] || PENDANT.round)(a));
