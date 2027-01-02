// Eigene Entwürfe: Anhänger am Band. Mitte (0,0), Radius bis 41, oben bei y=-39 hängt die Öse.
import { tr } from './sprache.js';
import { METAL, G, planform } from './symbols.js';
import { bevel, bow, circle, disc, edge, enamel, enamelCross, facetStar, label, medallion, metal, mirrorX, rays, relief, scroll, spin, starPts, swords, wing, wreath } from './forge.js';
import { put, NAVY, RED, BLACK, FOREST, MIDNIGHT, SKY, ORANGE, WHITE, TANK, HELI, HELI_UTILITY, CARGO, OWL, BOMB, ANCHOR, HELMET, propPlane, oakCross } from './motifs.js';

const star = (R, x = 0, y = 0) => put(relief(`<polygon points="${starPts(0, 0, R, R * .4)}"/>`, 'gold'), x, y);
/** Steg zwischen Öse und Anhänger, unten bei y */
const lug = (y, m) => bevel(metal(`M-2.800-36.500h5.600L6 ${y}H-6z`, m, .7));
/** Volle Schwingen: k streckt die Federn in der Höhe, a hebt die Spitzen */
const pinions = (L, m, gap, k = 1.7, a = 12) => bevel(mirrorX(`<g transform="translate(${gap} 0) rotate(${-a}) scale(1 ${k})">${wing(L, m, [[7, 1], [6, .66], [4, .36]])}</g>`));
/** Breiter Blitz nach oben; paarweise gespiegelt einsetzen */
const flash = (L, m) => metal(`M-4.500-10L-6.500 ${-L * .66}L-1.500 ${-L * .62}L-1 ${-L}L7.500 ${-L * .5}L2.500 ${-L * .54}L4.500-10z`, m, .8);
const flashes = (L, m, ...angles) => bevel(mirrorX(angles.map(a => `<g transform="rotate(${a})">${flash(L, m)}</g>`).join('')));
/** Rotorblatt nach oben: schmale Wurzel, breites Blatt, farbige Spitze */
const blade = (L, m, w, tip) => metal(`M-1.800-8L-1.800-17-${w}-21V${-L + 1.500}Q0 ${-L - 1} ${w} ${-L + 1.500}V-21L1.800-17V-8z`, m, .8) + (tip ? `<path d="M${-w + .5} ${-L + 3}h${2 * w - 1}v4h${1 - 2 * w}z" fill="${tip}"/>` : '');

export const ORDER = {
  // Fliegerass: Strahlenstern mit Schwertern, silberne Schwingen, schwarzes Medaillon mit Pik-Ass
  ace: () => rays(41, 'gold', 8, 5, .74) + swords(39, 'silver') + put(pinions(29, 'silver', 11, 1.5, 8), 0, 1) + medallion(18, BLACK, 'gold') + put(relief(G.ace(), 'gold'), 0, .5, .68),
  // Hubschrauberjäger: vier Rotorblätter über einem Kranz, Kampfhubschrauber vor orangefarbenem Email
  helihunter: () => wreath(31, 'bronze', { s: 1.1, from: 8, to: 178, step: 14, berries: true }) + bevel(spin(4, () => blade(41, 'silver', 4.2, ORANGE), 45)) + medallion(24, '#a34d14', 'bronze') + put(relief(HELI, 'silver'), -1, 1, .84),
  // Wild Weasel: Strahlenkreuz und Blitze, Radarschirm mit Abtaststrahl, davor der Flugkörper
  weasel: () => rays(41, 'gold', 4, 7, .56) + flashes(41, 'silver', 45, 135) + medallion(21.500, '#10271c', 'gold') +
    `<g fill="none" stroke="#69c98a" stroke-width=".9" opacity=".9"><circle r="13.500"/><circle r="7"/><path d="M-18 0h36M0-18v36"/></g><path d="M0 0L-15.500-9A18 18 0 0 1-5-17.300z" fill="#69c98a" opacity=".55"/>` +
    put(relief('<path d="M0-22l2.600 7V9l5 7v5l-5-3h-5.200l-5 3v-5l5-7v-24z"/><path d="M-2.500-6L-6-1v3l3.500-2zM2.500-6L6-1v3L2.500 0z"/>', 'gold'), 0, 0, .86, 45),
  // Tank Killer: Zahnkranz eines Kettenantriebs, dunkelgrünes Email, Kampfpanzer
  tankkiller: () => bevel(spin(12, () => metal('M-4.800-30L-3.500-38.500h7L4.800-30z', 'steel', .7)) + `<circle r="33" fill="url(#m-steel)" ${edge('steel')}/>`) + spin(12, () => `<circle cy="-30" r="1.500" fill="${METAL.steel.line}"/>`, 15) +
    medallion(27, FOREST, 'gold') + put(relief(TANK, 'gold'), -2.500, 0, .92) + star(4, 0, -16.500) + star(4, 0, 18),
  // Close Air Support: Wappenschild der Bodentruppe über Schwertern, Schlachtflugzeug im Anflug
  cas: () => swords(42, 'silver', 47) + lug(-28, 'bronze') + bevel(metal('M-22-29Q0-36 22-29V3C22 18 11 29 0 36-11 29-22 18-22 3z', 'bronze', 1)) + enamel('M-18-25.500Q0-31 18-25.500V3C18 15 9 24.500 0 30.500-9 24.500-18 15-18 3z', '#3d4a2b', 'bronze', .8) +
    [0, 7.500].map(y => enamel(`M${-13.500 + y / 3} ${11 + y * .85}L0 ${4 + y}L${13.500 - y / 3} ${11 + y * .85}v4.200L0 ${8.500 + y}L${-13.500 + y / 3} ${15.200 + y * .85}z`, y ? RED : WHITE, 'bronze', .9)).join('') + put(relief(planform('attack'), 'gold'), 0, -10.500, .185),
  // Maritime Strike: unklarer Anker über blauem Email, Tauring, Wellen
  maritime: () => facetStar(41, 26, 'silver', 8) + bevel(`<circle r="28" fill="url(#m-gold)" ${edge('gold')}/>`) + spin(36, () => `<path d="M-1.600-24.200L1.600-27.800" stroke="${METAL.gold.line}" stroke-width=".9"/>`) + enamel(circle(23.500), NAVY, 'gold', .8) +
    `<g fill="none" stroke="#cfe3f2" stroke-width="1.300" opacity=".85"><path d="M-19 9q3.200-3 6.400 0t6.400 0 6.400 0 6.400 0 6.400 0 6 0M-15.500 14.500q3-3 6 0t6 0 6 0 6 0 6 0"/></g>` + put(relief(ANCHOR, 'gold'), 0, 1, 1.12) + put(bevel(`<path d="M-4-18C10-16 8-5 0-3S-9 8 3 12" fill="none" stroke="url(#m-silver)" stroke-width="2" stroke-dasharray="2.600 .7"/>`)),
  // Precision Strike: Zielscheibe auf silbernem Vierstrahl, Bombe im Zentrum
  strike: () => put(facetStar(39, 15, 'steel', 4), 0, 0, 1, 45) + rays(41, 'silver', 4, 7, .5) + bevel(`<circle r="26" fill="url(#m-silver)" ${edge('silver')}/>`) + enamel(circle(23), RED, 'silver', .7) + enamel(circle(16), WHITE, 'silver', .7) + enamel(circle(9), RED, 'silver', .7) + put(relief(BOMB, 'steel'), 0, 0, 1.080),
  // Night Owl: Mondsichel, Eule im Anflug, Sterne auf nachtblauem Email
  night: () => rays(40, 'silver', 12, 3, .84) + medallion(30, MIDNIGHT, 'silver') + `<path d="M8-24A25 25 0 1 0 24 10 20 20 0 1 1 8-24z" fill="#dfe3ea" opacity=".16"/>` + bevel(metal('M-6-25A25.500 25.500 0 1 0 21 14.500 21.500 21.500 0 1 1-6-25z', 'silver', .6)) +
    [[14, -17, 2.600], [21, -7, 1.900], [4, -21, 1.600], [18, 4, 1.600]].map(([x, y, r]) => `<polygon points="${starPts(x, y, r, r * .4)}" fill="#fff7d6"/>`).join('') + put(relief(OWL, 'gold'), 1, 3, .74),
  // Centurion: römischer Langschild auf Lorbeerkranz, Helm und die römische Hundert
  centurion: () => wreath(32, 'gold', { s: 1.35, from: 10, to: 176, step: 16, berries: true }) + bevel(metal('M-20-33Q0-39 20-33Q23 0 20 33Q0 39-20 33Q-23 0-20-33z', 'gold', 1)) + enamel('M-16-29Q0-34 16-29Q18.500 0 16 29Q0 34-16 29Q-18.500 0-16-29z', '#7a1626', 'gold', .9) +
    put(relief(HELMET, 'gold'), -1.500, -9, .84) + put(relief(label('C', 25, 21, 'currentColor', 'stroke-width=".3"'), 'gold')) + [-1, 1].map(s => star(2.800, s * 11.500, 17.500)).join(''),
  // Langstreckenflug: Weltkugel auf Kompassrose, Jet mit Kondensstreifen
  longrange: () => put(facetStar(35, 13, 'gold', 4), 0, 0, 1, 45) + facetStar(41, 13, 'silver', 4) + medallion(25.500, '#1f5c92', 'silver') +
    `<g fill="none" stroke="#dcebf5" stroke-width="1" opacity=".7"><ellipse rx="10" ry="22"/><path d="M-22 0h44M-19.500-10.500h39M-19.500 10.500h39M0-22v44"/></g>` + bevel(metal('M-19 11C-9 16 2 9 6 1L9 4C4 14-8 20-19 11z', 'gold', .6)) + put(relief(planform('twin'), 'gold'), 9, -5, .17, 38),
  // Luftsieg im Hubschrauber: rotes Emailkreuz im Rotorkreis
  rotaryace: () => bevel(`<circle r="31" fill="none" stroke="${METAL.gold.line}" stroke-width="4.600"/><circle r="31" fill="none" stroke="url(#m-gold)" stroke-width="3.400"/>`) + bevel(spin(4, () => blade(37, 'silver', 2.800), 45)) + enamelCross('M-4-6C-5-18-9-28-14-34L0-39 14-34C9-28 5-18 4-6z', RED, 'gold') + medallion(21, BLACK, 'gold') + put(relief(HELI, 'silver'), -.5, -1.500, .72) + star(3.200, 0, 12),
  // Rettungsflieger: Rettungsring zwischen Schwingen, Hubschrauber mit Winde
  rescue: () => put(pinions(32, 'gold', 9, 1.9, 20), 0, 4) + bevel([0, 180].map(a => `<g transform="rotate(${a})">${metal('M-8-16C-9-24-11-29-14-33L0-37 14-33C11-29 9-24 8-16z', 'gold', .8)}</g>`).join('')) + [0, 180].map(a => `<g transform="rotate(${a})">${enamel('M-6-16C-7-24-8.500-28-11-32L0-35 11-32C8.500-28 7-24 6-16z', NAVY, 'gold', .5)}</g>`).join('') +
    bevel(`<circle r="24" fill="${WHITE}" ${edge('gold', 1)}/>` + spin(4, () => `<path d="M-8-22.300A23.700 23.700 0 0 1 8-22.300L6-16H-6z" fill="${ORANGE}"/>`, 45)) + enamel(circle(17.500), SKY, 'gold', 1.4) + put(relief(HELI_UTILITY, 'silver'), -.5, -3, .68) + `<path d="M-3 2v6.500" stroke="#fff" stroke-width="1"/><circle cx="-3" cy="11" r="2.500" fill="none" stroke="#fff" stroke-width="1.700"/>`,
  // Meister des Kurvenkampfs: zwei Propellerjäger im Kreis
  dogfight: () => wreath(33, 'gold', { s: 1.050, from: 8, to: 178, step: 12 }) + bow(35, 'gold', .9) + medallion(28.500, SKY, 'gold') + `<path d="M-16 7A17.500 17.500 0 0 1 4-17M16-7A17.500 17.500 0 0 1-4 17" fill="none" stroke="#fff" stroke-opacity=".75" stroke-width="1.800" stroke-dasharray="3.500 2"/>` +
    put(relief(propPlane, 'silver'), 10.500, -10.500, .8, 118) + put(relief(propPlane, 'gold'), -10.500, 10.500, .8, 298),
  // Schutzengel (Begleitschutz): Schild zwischen Engelsschwingen, zwei Jäger begleiten den Transporter
  escort: () => put(pinions(33, 'silver', 9, 1.9, 24), 0, -3) + lug(-27, 'silver') + bevel(metal('M-18-29Q0-35 18-29V5C18 19 9 30 0 38-9 30-18 19-18 5z', 'silver', 1)) + enamel('M-14.500-25.500Q0-30.500 14.500-25.500V5C14.500 16.500 7.500 26 0 33-7.500 26-14.500 16.500-14.500 5z', NAVY, 'gold', .9) +
    put(relief(planform('transport'), 'gold'), 0, 5, .145) + [-1, 1].map(s => put(relief(planform('fighter'), 'silver'), s * 7.500, -14.500, .1)).join('') + star(3, 0, 25.500),
  // Abfangjäger: Pfeilspitze im steilen Aufstieg durch das Visier, Blitze zu beiden Seiten
  intercept: () => bevel(`<circle r="28" fill="none" stroke="${METAL.gold.line}" stroke-width="6"/><circle r="28" fill="none" stroke="url(#m-gold)" stroke-width="4.600"/>`) + flashes(41, 'gold', 68) + bevel(`<circle cy="-34.500" r="3.200" fill="url(#m-silver)" ${edge('silver')}/>`) + bevel(metal('M0-37L30 31 0 18-30 31z', 'silver', 1)) + enamel('M0-27L22 23.500 0 14-22 23.500z', RED, 'silver', .8) +
    put(relief(planform('delta'), 'silver'), 0, -2, .2) + put(medallion(10, BLACK, 'gold') + star(4.800), 0, 26),
  // Kampfveteran: grün emailliertes Kreuz mit Eichenkranz und Schwertern
  veteran: () => swords(40, 'silver') + wreath(25, 'gold', { s: 1.150, from: 6, to: 182, step: 14 }) + lug(-31, 'gold') + enamelCross(oakCross, '#1f4a33', 'gold', 2.600) + medallion(16, RED, 'gold') + put(relief(label('100', 5.300, 15, 'currentColor'), 'gold')),
  // Nachtjäger im Drehflügler: Hubschrauber als Schattenriss vor dem Vollmond
  nightrotor: () => facetStar(41, 27, 'steel', 12) + medallion(29, MIDNIGHT, 'silver') + `<circle cy="-2" r="22.500" fill="#f3e9c4" stroke="#fff" stroke-width=".7"/><g fill="#c9bb8a" opacity=".6"><circle cx="9" cy="-17" r="3"/><circle cx="-8" cy="-18" r="2"/><circle cx="14" cy="5" r="2.500"/></g>` +
    put(`<g fill="${BLACK}" color="${BLACK}" style="--cut:#e9c766">${HELI}</g>`, -1, -1, .9) + `<path d="M-24.500 8l6.500-1 6 5 7-3 7 5 7-5 6 2 9.500-3.500A26 26 0 0 1-24.500 8z" fill="${BLACK}" stroke="${METAL.silver.b}" stroke-width=".6"/>`,
  // Panzerjäger im Hubschrauber: Rotor als Schildhaupt, Hubschrauber über dem Panzer
  helitank: () => bevel(metal('M-29-27H29V8C29 23 14 33 0 40-14 33-29 23-29 8z', 'bronze', 1)) + enamel('M-25-22H25V4H-25z', '#b9782c', 'gold', .8) + enamel('M-25 4H25V8C25 20 12 29 0 35-12 29-25 20-25 8z', FOREST, 'gold', .8) + lug(-28, 'silver') +
    bevel([90, -90].map(a => `<g transform="translate(0 -28) rotate(${a})">${blade(41, 'silver', 3.200)}</g>`).join('') + `<circle cy="-28" r="5.500" fill="url(#m-gold)" ${edge('gold')}/>`) + put(relief(HELI, 'silver'), -1, -7.500, .92) + put(relief(TANK, 'gold'), -2.500, 15.500, .8),
  // Luftbrücke: Transporter über einer Bogenbrücke, Schriftband
  airbridge: () => disc(37, 'silver') + enamel(circle(32), SKY, 'silver', .8) + `<path d="M-30.500 9.500H30.500A32 32 0 0 1-30.500 9.500z" fill="${NAVY}"/>` +
    bevel(metal('M-32 0H32V4.500L31 8 29.500 12H26.500a7 7 0 0 0-14 0V21H7V12a7 7 0 0 0-14 0V21h-5.500V12a7 7 0 0 0-14 0h-3L-31 8-32 4.500z', 'silver', .8)) + `<path d="M-31 3.500h62" stroke="${METAL.silver.line}" stroke-width=".8"/>` +
    put(relief(CARGO, 'gold'), 1, -12, 1.05) + put(scroll(tr('LUFTBRÜCKE'), 29, 27, 'silver', 6.300)),
  // >>> Staffel und Wochenaufträge
  // Großes Staffelkreuz: rubinrotes Kreuz auf Goldstrahlen, Schwerter, im Eichenkranz die Rotte
  staffelkreuz: () => rays(41, 'gold', 4, 9, .6, 45) + swords(41, 'silver') + wreath(26.5, 'gold', { s: 1.2, from: 6, to: 182, step: 13, berries: true }) + enamelCross('M-4.500-7C-6-19-10-28-16-36L0-32.500 16-36C10-28 6-19 4.500-7z', '#7a1420', 'gold', 2.600) + medallion(18, BLACK, 'gold') +
    put(relief(planform('fighter'), 'gold'), -5.500, 3, .105) + put(relief(planform('fighter'), 'silver'), 5.500, -3, .105),
  // Treue zur Staffel: zwei ineinander geschmiedete Ringe auf blauem Email, umschlossen von Lorbeer
  treue: () => facetStar(41, 30, 'gold', 12) + bevel(`<circle r="31" fill="url(#m-gold)" ${edge('gold')}/>`) + enamel(circle(28), NAVY, 'gold', .8) + wreath(23.5, 'gold', { s: .85, from: 10, to: 158, step: 14, berries: true }) +
    `<g filter="url(#bevel)"><g fill="none"><circle cx="6" cy="1" r="9" stroke="${METAL.silver.line}" stroke-width="5"/><circle cx="6" cy="1" r="9" stroke="url(#m-silver)" stroke-width="3.800"/><circle cx="-6" cy="1" r="9" stroke="${METAL.gold.line}" stroke-width="5"/><circle cx="-6" cy="1" r="9" stroke="url(#m-gold)" stroke-width="3.800"/><path d="M-2.300-2.500A9 9 0 0 1 2.700-7.400" stroke="${METAL.silver.line}" stroke-width="5"/><path d="M-3-1A9 9 0 0 1 3.400-7.700" stroke="url(#m-silver)" stroke-width="3.800"/></g></g>` + star(4.600, 0, -18.500),
  // Waffenbrüder: zwei Schilde Seite an Seite, dahinter gekreuzte Schwerter
  waffenbrueder: () => swords(43, 'silver', 40) + lug(-22, 'silver') + [-1, 1].map(k => put(bevel(metal('M-14.500-23Q0-28 14.500-23V3C14.500 14 8 22 0 28-8 22-14.500 14-14.500 3z', k < 0 ? 'silver' : 'gold', 1)) + enamel('M-11.300-19.800Q0-24 11.300-19.800V3C11.300 12 6 18.500 0 23.500-6 18.500-11.300 12-11.300 3z', k < 0 ? BLACK : RED, k < 0 ? 'silver' : 'gold', .8) +
    put(relief(planform('fighter'), k < 0 ? 'silver' : 'gold'), 0, -2, .125), k * 13.5, 1, 1, k * 9)).join('') + put(medallion(8, WHITE, 'gold') + star(4), 0, 25),
  // Schutzschirm: Radarschirm über dem Schild, Blitze gegen die Luftabwehr, darunter der Panzer
  schirm: () => flashes(42, 'gold', 62, 84) + lug(-30, 'gold') + bevel(metal('M-26-31Q0-39 26-31V4C26 20 13 31 0 39-13 31-26 20-26 4z', 'gold', 1)) + enamel('M-22-27.500Q0-34 22-27.500V4C22 5 22 6 21.700 7H-21.700C-22 6-22 5-22 4z', '#10271c', 'gold', .8) + enamel('M-21.700 7H21.700C20 20 10 28.500 0 34.500-10 28.500-20 20-21.700 7z', '#5b4a2a', 'gold', .8) +
    `<g fill="none" stroke="#69c98a" stroke-width="1" opacity=".9"><path d="M-20 5A20 20 0 0 1 20 5M-13.500 5A13.500 13.500 0 0 1 13.500 5M-7 5A7 7 0 0 1 7 5M0 5V-26M0 5L-15.500-14.500M0 5L15.500-14.500"/></g><path d="M0 5L-15.500-14.500A25 25 0 0 1 0-20z" fill="#69c98a" opacity=".4"/>` + put(relief(planform('attack'), 'gold'), 3, -10, .15, 24) + put(relief(TANK, 'silver'), -1.500, 17, .72),
  // Hammer und Amboss auf dem Zahnrad
  hammer: () => bevel(spin(14, () => metal('M-4.600-32L-3.400-39.500h6.800L4.600-32z', 'bronze', .7)) + `<circle r="34.500" fill="url(#m-bronze)" ${edge('bronze')}/>`) + enamel(circle(30), '#23262b', 'bronze', 1) + `<g fill="#e08a3a">${[[-14, -3, 1], [-18, -9, .8], [-10, -13, .8], [15, -5, 1], [19, -12, .8], [21, 0, .7], [-22, 0, .7]].map(([x, y, r]) => `<polygon points="${starPts(x, y, r * 2.400, r * .7, 4)}"/>`).join('')}</g>` +
    put(relief('<path d="M-25-4H15L26-7.500C25 1 17 4.500 9 5.500L8 11 14 18V22H-14V18L-8 11-9 5.500C-17 5-24 2-25-4z"/>', 'steel'), 0, 5) + put(bevel(metal('M-1.900-10h3.800V24q-1.900 2-3.800 0z', 'bronze', .6) + metal('M-11-19.500h17L11-16v5l-5 2.500h-17z', 'silver', .8)), -1, -8, 1, -58),
  // Verbundene Waffen: geteiltes Emailfeld, oben der Jet, unten der Hubschrauber
  verbund: () => rays(41, 'silver', 8, 5, .8) + bevel(`<circle r="30" fill="url(#m-gold)" ${edge('gold')}/>`) + enamel('M-26.800 0A26.800 26.800 0 0 1 26.800 0L-26.800 0z', SKY, 'gold', .8) + enamel('M-26.800 0H26.800A26.800 26.800 0 0 1-26.800 0z', '#454b30', 'gold', .8) + bevel(metal('M-28-1.700H28V1.700H-28z', 'gold', .6)) +
    put(relief(planform('fighter'), 'silver'), 0, -14, .15, 62) + put(relief(HELI, 'gold'), -.5, 14, .72),
  // Keiner bleibt zurück: zwei Jäger im Anflug auf die Bahn, hinter ihnen die untergehende Sonne
  heimkehr: () => { const O = R => 'M' + Array.from({ length: 8 }, (_, i) => { const a = (22.5 + i * 45) * Math.PI / 180; return `${(R * Math.sin(a)).toFixed(2)} ${(-R * Math.cos(a)).toFixed(2)}`; }).join('L') + 'z';
    const jet = '<path d="M0-13l1.600 7.500c2.600.4 4 2.500 4.200 4.700L26 2v2.200L5.500 4C4 6.500 2 7 0 7S-4 6.500-5.500 4L-26 4.200V2l20.200-2.800C-5.600-3-4.200-5.100-1.600-5.500z"/><path d="M-10 4.500h1.800v5h-1.800zM8.200 4.500H10v5H8.200zM-.9 7H.9v4.500H-.9z"/><circle cy=".5" r="2.700" fill="var(--cut)"/>';
    return bevel(metal(O(42), 'gold', 1)) + enamel(O(36), '#5a2f4a', 'gold', 1) + `<g fill="#f2b45c" opacity=".8">${Array.from({ length: 11 }, (_, i) => `<path transform="translate(0 6) rotate(${-80 + i * 16})" d="M0 0L-1.900-30h3.800z"/>`).join('')}</g><circle cy="5" r="9" fill="#ffd98a"/>` +
      `<path d="M-32.500 6H32.500V13L13.500 32.500H-13.500L-32.500 13z" fill="#26301f"/><path d="M-3.500 6h7L15 32.500h-30z" fill="#1b2026" stroke="url(#m-gold)" stroke-width="1"/><path d="M-.6 8h1.200l.3 4h-1.800zM-1.200 15h2.400l.4 5h-3.200zM-1.900 24h3.800l.6 7h-5z" fill="${WHITE}"/>` + relief('<path d="M-32.500 5h65v1.800h-65z"/>', 'gold') + put(relief(jet, 'silver'), 13, -16, .6) + put(relief(jet, 'silver'), -8.500, -7, .86); },
  // Rottenflieger: zwei Jäger gestaffelt zwischen Silberschwingen
  rotte: () => put(pinions(33, 'silver', 9, 1.9, 22), 0, 4) + lug(-22, 'gold') + bevel(metal('M0-33L25-4 0 37-25-4z', 'gold', 1)) + enamel('M0-27.500L20.300-3.800 0 30.500-20.300-3.800z', '#1f5c92', 'gold', .9) + put(relief(planform('fighter'), 'silver'), 5, -9, .125) + put(relief(planform('fighter'), 'gold'), -5, 5, .125) + star(3.200, 0, 21),
  // Nachtwache: zwei Suchscheinwerfer kreuzen sich am Nachthimmel
  nachtwache: () => facetStar(41, 25, 'gold', 8) + medallion(29.5, '#0f1330', 'silver') + `<g fill="#ffeeb0"><path d="M-14 19L4-24 14-20z" opacity=".55"/><path d="M14 19L-4-24-14-20z" opacity=".55"/></g>${[[-19, -8, 1.700], [20, -5, 1.900], [-16, 2, 1.300], [18, 6, 1.300], [-21, 4, 1.100]].map(([x, y, r]) => `<polygon points="${starPts(x, y, r, r * .4)}" fill="#fff7d6"/>`).join('')}` +
    `<path d="M-25 9q6-3 12 0t13-1 13 1 12 0A26.500 26.500 0 0 1-25 9z" fill="${BLACK}" stroke="${METAL.silver.b}" stroke-width=".6"/>` + [-1, 1].map(k => put(relief('<path d="M-5-3L4-6V5L-5 3z"/><path d="M-3 4h5l2 6H-5z"/>', 'silver'), k * 14, 17, .8, k < 0 ? -66 : -114)).join('') + put(relief(planform('fighter'), 'gold'), 0, -9, .155),
  // Staffelauftrag: Einsatzkarte mit Ziel und Route, Schriftband
  staffelauftrag: () => wreath(35, 'bronze', { s: 1.2, from: 12, to: 172, step: 13 }) + disc(33, 'bronze') + enamel(circle(28), '#c3b583', 'bronze', .8) + `<path d="M-27 6C-20 2-17 9-10 10S-6 20-9 26A28 28 0 0 1-27 6z" fill="#6d929c"/><g stroke="#7c7049" stroke-width=".7" opacity=".8"><path d="M-26-10H26M-28 0H28M-26 10H26M-10-26V26M0-28V28M10-26V26"/></g>` +
    `<path d="M-15 12L-9-4 3-3 10-11" fill="none" stroke="#8c1f28" stroke-width="2" stroke-dasharray="3.400 1.800"/>` + bevel(`<circle cx="12" cy="-12" r="7.500" fill="none" stroke="#a3262f" stroke-width="2.600"/><path d="M12-23v7M12-8v7M1-12h7M16-12h7" stroke="#a3262f" stroke-width="2.200"/>`) + put(relief(planform('fighter'), 'steel'), -4, 0, .13, 48) + put(relief('<path d="M-1-9h1.800V9H-1z"/><path d="M.8-9L11-5.500.8-2z"/>', 'gold'), -15.500, 10, .95) + put(scroll(tr('AUFTRAG'), 27, 29, 'bronze', 7)),
  // <<<
};
