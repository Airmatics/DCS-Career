// Szenen für runde Medaillen und historische Orden. Mitte (0,0), Radius bis 41, bei Szenen bis etwa 31.
import { tr } from './sprache.js';
import { METAL, planform, nextId } from './symbols.js';
import { FONT, arcText, bevel, circle, edge, facetStar, f, metal, polar, rays, relief, spin, starPts, sword } from './forge.js';
import { put, cut, WHITE } from './motifs.js';

/** Szene auf das vertiefte Feld der Scheibe beschneiden */
const field = inner => { const id = nextId('field'); return `<clipPath id="${id}"><circle r="33.200"/></clipPath><g clip-path="url(#${id})">${inner}</g>`; };
/** Abschnittslinie: trennt Szene und Umschrift wie auf geprägten Münzen */
const ground = (y, m) => relief(`<path d="M-34 ${y}h68v1.500h-68z"/>`, m);
const legend = (s, m, o) => arcText(s, 29.8, m, { size: 6.2, bottom: true, spacing: .7, ...o });
/** Strahlen über dem Horizont, von r0 bis r1 */
const sunrise = (n, r0, r1, w = 1.3, span = 172) => Array.from({ length: n }, (_, i) => `<path transform="rotate(${f(-span / 2 + i * span / (n - 1))})" d="M${-w * .35} ${-r0}L${-w} ${-r1}H${w}L${w * .35} ${-r0}z"/>`).join('');

/** Schlangenleib durch die Stützpunkte, Halbbreite w(t); dazu Rückenzacken und Schuppen */
function serpent(P, w, n = 44) {
  const at = t => {
    const k = Math.min(P.length - 2, Math.floor(t * (P.length - 1))), u = t * (P.length - 1) - k, q = i => P[Math.max(0, Math.min(P.length - 1, k + i))];
    return [0, 1].map(c => .5 * (2 * q(0)[c] + (q(1)[c] - q(-1)[c]) * u + (2 * q(-1)[c] - 5 * q(0)[c] + 4 * q(1)[c] - q(2)[c]) * u * u + (3 * q(0)[c] - q(-1)[c] - 3 * q(1)[c] + q(2)[c]) * u ** 3));
  };
  const S = Array.from({ length: n + 1 }, (_, i) => { const t = i / n, [x, y] = at(t), [a, b] = at(Math.max(0, t - .004)), [c, d] = at(Math.min(1, t + .004)), l = Math.hypot(c - a, d - b) || 1; return { x, y, w: w(t), nx: (d - b) / l, ny: -(c - a) / l }; });
  const pt = (s, k, dx = 0) => `${f(s.x + s.nx * (s.w * k + dx))} ${f(s.y + s.ny * (s.w * k + dx))}`;
  return S.slice(2, -3).map((s, i) => i % 3 ? '' : `<path d="M${pt(s, .7)}L${pt(S[i], .9, 2.8)}L${pt(S[i + 4], .7)}z"/>`).join('') +
    `<path d="M${S.map(s => pt(s, 1)).join('L')}L${S.slice().reverse().map(s => pt(s, -1)).join('L')}z"/>` +
    cut(S.slice(3, -2).filter((_, i) => i % 2 === 0).map(s => `M${pt(s, -.85)}Q${pt(s, 0, .1)} ${pt(s, .15)}`).join(''), .55) + cut('M' + S.slice(2, -1).map(s => pt(s, .2)).join('L'), .55);
}

// Freiheit mit zerbrochenem Schwert: Heft in der Rechten, Klinge in der Linken, der Fuß auf dem Helm des Kriegsgottes
const LIBERTY = '<path d="M-3-14.500C-7-14-8.500-9-10.500-5.500L-14.500-1.500-13 .6-8.500-2.500-5-7z"/><path d="M3-14.500C7-14 8.500-9 10.500-5.500L14.500-1.500 13 .6 8.500-2.500 5-7z"/>' +
  '<path d="M-3.500-15.200C-1.500-14.200 1.500-14.200 3.500-15.200 5.500-14 5-9 3.800-5.500 5.500 2 9.500 12 10.500 22H-9C-8.500 12-5.500 2-3.800-5.500-5-9-5.500-14-3.500-15.200z"/>' +
  '<path d="M-3-20.500C-3-23.500-1-24.800.8-24.800 3-24.800 4.200-23 3.800-20.800 5-20 4.500-18.500 3.300-18.200 2.500-16.800 2-16.200 1.800-14.500H-1.600C-1.500-16.500-3-18-3-20.500z"/>' + cut('M-4-5.500Q0-3.500 4-5.500M-2-4C-2 5-4.500 14-5.500 21M.5-4C.5 6 0 14-.5 21M2.500-4C3.500 6 5 13 5.500 21M-2.500-13Q0-9 2.800-13M-2.800-20.500Q.5-22.500 3.800-20.500', .7);
const HILT = '<path d="M-1.100 0h2.200v-8l-1.500-1.500-.7 1.200z"/><path d="M-4.200-.8h8.400v1.800h-8.400z"/><path d="M-.8 1h1.600v4.500h-1.600z"/><circle cy="6.200" r="1.400"/>', BLADE = '<path d="M-1.200 0L0 1.500 1.200-.5V-11L0-14-1.200-11z"/>';

// Koreanisches Stadttor: Steinsockel mit Torbogen, zwei geschwungene Dächer
const koreaBase = '<path d="M-24.500 19L-22.500 4h45L24.500 19H6.500V13a6.500 6.500 0 0 0-13 0v6z"/>' + cut('M-23 8.500h46M-23.800 13.500h16M7.800 13.500h16M-15 4v4.500M-6 4v3M6 4v3M15 4v4.500M-19 8.500v5M-11 8.500v5M11 8.500v5M19 8.500v5M-15.500 13.500V19M15.500 13.500V19', .6);
const koreaHall = '<path d="M-17-1h34v5h-34zM-12.500-13h25v5h-25z"/>' + cut('M-11-1v5M-5.500-1v5M0-1v5M5.500-1v5M11-1v5M-7.500-13v5M-2.500-13v5M2.500-13v5M7.500-13v5', 1);
const roof = (w, y, h, r) => `<path d="M${-w} ${y - 2.6}C${-w * .82} ${y - 1.5} ${-r * 1.1} ${y - h * .5} ${-r} ${y - h}H${r}C${r * 1.1} ${y - h * .5} ${w * .82} ${y - 1.5} ${w} ${y - 2.6}L${w - 2} ${y + 1.2}Q0 ${y - .6} ${2 - w} ${y + 1.2}z"/><path d="M${-r - 1.5} ${y - h - 1.6}h${2 * r + 3}v2h${-2 * r - 3}z"/>` + cut([-.75, -.5, -.25, 0, .25, .5, .75].map(k => `M${f(k * r)} ${y - h + 1}L${f(k * (w - 5))} ${y - .8}`).join(''), .55);

const stalk = (x, top, s = 1) => `<path d="M${x - 1.9 * s} 17V${top}h${3.8 * s}V17z"/>` + cut([0, 1, 2, 3].filter(i => top + 7 + i * 9.5 < 15).map(i => `M${x - 2.2 * s} ${top + 7 + i * 9.500}h${4.4 * s}`).join(''), 1);
const leaves = (x, y, d) => put('<path d="M0 0C2-4 7-6 11-5 8-1.500 4 .8 0 0zM0 0C0-5 2.500-9 6-11 6.500-6.500 4-2 0 0zM0 0C4-1 8 .5 10 3.500 6 4 2 2.800 0 0z"/>', x, y, 1).replace('">', ` scale(${d} 1)">`);
const dragonHead = '<path d="M1-4C4-9 9-11 15-10.500 11-8.500 8-6 6.500-2.500zM-1-5C1-10 4-13 9-14 6.500-11 5-8 4-4z"/><path d="M5-2L13-3.500 8.500 0 13 2 7.500 2.800 10 7 3 5z"/><path d="M6 4C6-3 3-6.500-2-6.500L-5-6C-7-4.800-9-6.500-11.500-6.500-14.500-6.500-15.500-4-14.500-2.200L-13-1.300-7-.8-5.500 1.200-12 2.600-13.500 5.500C-10 7.500-6.500 7.200-3.500 6L0 8.500z"/>' +
  '<path d="M-9.500 6.500L-10 11-7 7zM-6.500 6.500L-6 11-3.500 6.500z"/><path d="M-13-5.500C-18-9-20-4-22-6.500" fill="none" stroke="currentColor" stroke-width="1"/><circle cx="-3.200" cy="-3.300" r="1.300" fill="var(--cut)"/>' + cut('M-6-4.800Q-3.500-6-.5-4.500M-12.500-4.200h1', .7);
const claw = '<path d="M-2.200-3C-2 1-4 3-7 4L-10 3.500-7.500 5.500-10.500 7.500-6.500 7-6.500 10-4 6.800C-.5 6 2.500 2 2.500-3z"/>';

// Säulenreihe von Palmyra: korinthische Säulen, das Gebälk rechts abgebrochen
const column = (x, top, w = 2.5) => `<path d="M${x - w} 12L${x - w * .86} ${top}h${f(w * 1.72)}L${x + w} 12z"/><path d="M${x - w - 1.2} 10h${2 * w + 2.4}v2.800h${-2 * w - 2.4}z"/><path d="M${x - w - 1.4} ${top - 4.2}h${2 * w + 2.8}l-1.200 2.200-.8 2.600h${-2 * w + 1.2}l-.8-2.600z"/>` + cut(`M${x - .9} ${top + 2}V9M${x + .9} ${top + 2}V9`, .6);

// Brandenburger Tor mit Quadriga
const quadriga = [-6.500, -2.300, 2.300, 6.500].map(x => { const s = Math.sign(x), o = Math.abs(x) > 4 ? 1.6 : .4; return `<path d="M${x - 1.700}-15L${x - 1.500}-19.500 ${x + s * o - 1.2}-22.500 ${x + s * o}-23.800 ${x + s * o + 1.2}-22.500 ${x + 1.500}-19.500 ${x + 1.700}-15z"/>`; }).join('') +
  '<path d="M-1.500-22C-5-23-6.500-26-6.200-29-3.500-28.500-1.500-27-1-25.200zM1.500-22C5-23 6.500-26 6.200-29 3.500-28.500 1.500-27 1-25.200z"/><path d="M-1.700-18V-25.500h3.400V-18z"/><circle cy="-27.200" r="1.700"/>';
const gateHouse = '<path d="M-29 12.500h58v2.700h-58z"/><path d="M-26.500-7.500h53v4.300h-53z"/><path d="M-20.500-12.300h41v4.800h-41zM-14-15h28v2.700h-28z"/>' + [-24, -14.600, -5.200, 5.200, 14.600, 24].map(x => `<path d="M${x - 2.1}-1.800h4.200L${x + 2.300} 12.500h-4.600z"/><path d="M${x - 2.800}-3.200h5.600v1.800h-5.600z"/>`).join('') + cut('M-26-5.500h52M-19-10h38M-24 0V11M-14.600 0V11M-5.200 0V11M5.200 0V11M14.600 0V11M24 0V11', .65);

export const SCENES = {
  victory: m => field(put(relief(sunrise(15, 9, 40, 1.7, 176), m, 'b'), 0, 2)) + put(relief(HILT, m), -14, -1, 1.050, -28) + put(relief(BLADE, m), 14, -.5, 1.050, 24) + put(relief('<path d="M-6 4C-7-3-3-6 1-6 6-6 8-2 7.500 4L4 3.500 2 .5 0 4z"/><path d="M-5-4C-3-9 5-10 9-5 6-7 2-7-1-5.500z"/>', m), 13, 20.500) + relief(LIBERTY, m) +
    field(ground(25, m)) + [['WORLD', -19.500], ['WAR II', 19.500]].map(([s, x]) => `<text x="${x}" y="11.500" text-anchor="middle" ${FONT} font-weight="700" font-size="5.600" letter-spacing=".2" fill="${METAL[m].line}">${s}</text>`).join(''),
  korea: m => field(ground(21, m)) + put(relief(koreaBase, m) + relief(koreaHall, m, 'b') + relief(roof(27.500, 0, 6.200, 15) + roof(20.500, -12, 6, 10.500), m), 0, 2.500) + arcText('KOREAN SERVICE', 27, m, { size: 5.900, spacing: .5 }),
  vietnam: m => put(relief(put(claw, -13, 11) + put(claw, 14, 11, 1, -10) + serpent([[-29, -12], [-28, -2], [-22, 7], [-13, 9], [-7, 2], [0, -5], [7, 2], [14, 9], [23, 6], [25, -4], [18, -12], [9, -15]], t => .5 + 4.300 * Math.min(1, t * 1.900)) + put(dragonHead, 7, -15.500, 1.050), m), 0, -3.500, .92) +
    put(relief(stalk(-20, -23) + stalk(1, -5, .9) + leaves(-19, -15, 1) + leaves(-20, -3, -1) + leaves(2, 5, 1), m), 0, -4) + legend('VIETNAM SERVICE', m, { size: 5.600, spacing: .3 }),
  // Doppelgipfel des Elbrus, davor Grate; Jet mit Kondensstreifen
  kaukasus: m => field(relief('<path d="M-40 13L-27-7-20-1-14-6 0 13zM40 13L30-10 24-3 19-8 6 13z"/>', m, 'b') + relief('<path d="M-30 13L-12-14-8-19-4-16 1-9 6-13 10-20 14-15 29 13z"/><g fill="var(--cut)" stroke="none" opacity=".5"><path d="M-8-19L-4-16 1-9-2-3 1 4-4 13H-11L-7 3-10-4zM10-20L14-15 29 13H13L9 4 12-3 9-10z"/></g>' + cut('M-14.500-10L-11-8-9-11-6-7-3-10M4.500-11.500L7-8 9-11 12-8 15-11', 1), m) + relief('<path d="M-40 14C-28 4-18 8-8 10 4 12 14 4 40 12V16H-40z"/>', m) + ground(13, m)) +
    `<path d="M-29-13L-13-24" stroke="${METAL[m].hi}" stroke-width="1.300" stroke-opacity=".8" stroke-linecap="round"/>` + put(relief(planform('fighter'), m), -7.500, -27, .075, 57) + legend(tr('KAUKASUS'), m, { size: 7, spacing: 1.200 }),
  levante: m => field(put(relief(sunrise(13, 13, 44, 1.500, 180), m, 'b') + relief('<path d="M-10.500 0a10.500 10.500 0 0 1 21 0z"/>', m), 4, 12) + relief(column(-22, -14) + column(-12.500, -14) + column(-3, -14) + column(6.500, -14) + '<path d="M-27-23.500H12L10-21.500 11.500-18.200H-26zM-28.500-25.500H9.500L12-23.500H-27.500z"/>' + column(20, -5) + '<path d="M25 13l1-3.500 5-1 3 4.500z"/>' + cut('M-26-20.500H10', .6), m) + ground(12.500, m)) + legend(tr('LEVANTE'), m, { size: 7, spacing: 1.800 }),
  // Nordlicht als Vorhang, Polarstern, Fjordküste
  polar: m => field(`<g fill="${METAL[m].hi}">${Array.from({ length: 25 }, (_, i) => { const x = -33 + i * 2.75, y = -5 + 5 * Math.sin(i * .55), h = 12 + 5 * Math.sin(i * .9 + 1); return `<path d="M${f(x - 1.100)} ${f(y)}L${f(x)} ${f(y - h)} ${f(x + 1.100)} ${f(y)} ${f(x)} ${f(y + 2)}z" opacity="${i % 2 ? .55 : .9}"/>`; }).join('')}</g>` +
    relief('<path d="M-40 13L-26-3-19 5-10-5-2 5 8-7 16 3 24-4 40 13z"/><g fill="var(--cut)" stroke="none" opacity=".5"><path d="M-26-3L-19 5-14 13H-26l2-7zM-10-5L-2 5 2 13H-10L-7 5zM8-7L16 3 20 13H7L11 4zM24-4L40 13H26L27 5z"/></g>', m) + ground(12.500, m)) +
    put(relief(`<polygon points="${starPts(0, 0, 8, 2.300, 4)}" transform="rotate(45)"/><polygon points="${starPts(0, 0, 15, 3, 4)}"/>`, m), 0, -17) + legend(tr('POLARKREIS'), m, { size: 6.800, spacing: 1 }),
  coldwar: m => field(put(relief('<path d="M-22 14L-40-34-26-40zM22 14L40-34 26-40z"/>', m, 'b'), 0, 0) + ground(15, m)) + put(relief(gateHouse + quadriga, m), 0, .5, .96) + legend(tr('KALTER KRIEG'), m, { size: 6, spacing: .7 }),
};
// Historische Orden, frei nach den Vorbildern
export const HISTORIC = {
  // Air Crew Europe Star: sechsstrahliger Bronzestern, Kreis mit Krone und Königschiffre
  aircrew: () => facetStar(41, 23.500, 'bronze', 6) + bevel(`<circle r="20" fill="url(#m-bronze)" ${edge('bronze')}/>`) + `<circle r="13.300" fill="url(#i-bronze)" ${edge('bronze', .8)}/>` + arcText('AIR CREW EUROPE', 18.300, 'bronze', { size: 4.500, spacing: .400, bottom: true }) +
    bevel(`<g text-anchor="middle" font-family="Georgia,serif" font-weight="700" fill="${METAL.bronze.hi}" stroke="${METAL.bronze.line}" stroke-width=".5" paint-order="stroke"><text y="3.500" font-size="13">GR</text><text y="10.300" font-size="6.500">VI</text></g>`) +
    put(relief('<path d="M-7.500 3.500L-9-4-4.800-.5C-4-4.500-2-6 0-6S4-4.500 4.800-.5L9-4 7.500 3.500z"/><path d="M-7.500 3.200h15v2.300h-15z"/><path d="M-.7-10h1.400v1.300H2v1.400H.7v1.500H-.7v-1.500H-2v-1.400h1.300z"/><circle cx="-9" cy="-4.500" r="1.200"/><circle cx="9" cy="-4.500" r="1.200"/>' + cut('M0-5.500V3M-4.500 0Q-3-3 0-5M4.500 0Q3-3 0-5', .6), 'bronze'), 0, -15.500, 1.050),
  // Orden des Vaterländischen Krieges: goldene Strahlen, rubinroter Emailstern, Säbel und Gewehr
  patriotic: () => rays(39, 'gold', 5, 7, .78, 36) + bevel(put(sword(40, 'silver'), 0, 0, 1, 52) + put(metal('M-1.400-38h2.800V10l2 5 1 21-7 3 0-24-1-5z', 'silver', .6), 0, 0, 1, -52)) +
    bevel(`<polygon points="${starPts(0, 0, 38, 15.500)}" fill="url(#m-gold)" ${edge('gold')}/>`) + `<polygon points="${starPts(0, 0, 34, 13.800)}" fill="#a5172a"/><polygon points="${starPts(0, 0, 34, 13.800)}" fill="url(#gloss)"/>` + spin(5, () => '<path d="M0-13V-32" stroke="#fff" stroke-opacity=".28" stroke-width=".7"/>') +
    bevel(`<circle r="14.500" fill="${WHITE}" stroke="url(#m-gold)" stroke-width="1.800"/>`) + arcText('ОТЕЧЕСТВЕННАЯ', 10.600, 'gold', { size: 3.400, spacing: .150, color: '#7d5510' }) + arcText('ВОЙНА', 12.900, 'gold', { size: 3.400, spacing: .400, bottom: true, color: '#7d5510' }) + `<path d="${circle(9.400)}" fill="#8f1424" stroke="url(#m-gold)" stroke-width="1"/>` +
    put(relief('<path d="M-.5-7.200C6-7 8.800 0 5 4.500 2 8-3 7.500-5.300 5L-7.300 7.200-8.800 5.800-6.600 3.400C-3.500 6 .5 5.600 2.600 2.800 5-.5 3.500-5-.5-7.200z"/><path d="M-6.500-2.800L-2-7 .2-4.700-1.200-3.400 6.800 5.300 5.200 6.800-2.800-1.900-4.300-.5z"/>', 'gold'), 0, 0, .9),
};
