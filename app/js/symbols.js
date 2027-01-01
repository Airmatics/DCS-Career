// Gemeinsame Bausteine für alle Zeichnungen: Metalle, Geometrie, Symbole.

let uid = 0;
export const nextId = kind => `art-${kind}-${++uid}`;

export const METAL = {
  gold: { hi: '#fff7d6', a: '#f7dc8c', b: '#cf9a34', c: '#86590f', line: '#53360a' },
  silver: { hi: '#ffffff', a: '#e6eaed', b: '#a9b3ba', c: '#626c74', line: '#3b434a' },
  bronze: { hi: '#ffe2bd', a: '#e6b07a', b: '#a9692f', c: '#613613', line: '#3d220c' },
  steel: { hi: '#dfe6ea', a: '#9aa6ae', b: '#59646c', c: '#2d353b', line: '#14181b' },
};
export const DARK = '#1b1712';

export const f = n => +n.toFixed(2);
export const polar = (cx, cy, r, deg) => [f(cx + r * Math.sin(deg * Math.PI / 180)), f(cy - r * Math.cos(deg * Math.PI / 180))];
export const poly = pts => pts.map(p => p.join(',')).join(' ');
export const starPts = (cx, cy, R, r, n = 5) => poly(Array.from({ length: n * 2 }, (_, i) => polar(cx, cy, i % 2 ? r : R, i * 180 / n)));

// ------------------------------------------------------------ Symbole (Feld -20..20)

export const G = {
  star: () => `<polygon points="${starPts(0, 0, 17, 7)}"/>`,
  // Weißkopfseeadler, Schwingen erhoben und ausgebreitet: Handschwingen, Armschwingen, Decken, Flügelbug. swoop: im Sturzflug, Schwingen hochgerissen
  eagle: (swoop = false) => {
    const q = (x, y, a, l, w = 3.600) => `<path transform="translate(${x} ${y}) rotate(${a})" d="M-${f(w * .35)} 0C-${f(w * .65)}-${f(l * .5)}-${f(w * .6)}-${f(l * .82)}-.300-${l}C${f(w * .4)}-${f(l * .9)} ${f(w * .6)}-${f(l * .5)} ${f(w * .35)} 0z"/>`;
    const row = list => list.map(a => q(...a)).join('');
    const wing = row([[8, -7, 146, 14], [9, -8, 127, 14.500], [9.500, -9, 108, 14], [10, -10, 89, 13], [10, -11, 70, 12], [9.500, -11.500, 50, 11], [8.500, -11.500, 30, 9.500]]) + row([[2.500, -2, 170, 10], [4.500, -4, 164, 11.500], [6.500, -6, 156, 12.500]]) +
      row([[3, -4, 160, 6.500], [5, -6, 150, 7.500], [7, -8, 135, 8], [8.500, -9.500, 112, 8], [9, -10.500, 86, 7.500], [9, -11.500, 58, 6.500]]) + '<path d="M1-1C1-7 4.500-11.500 8.500-14.500 10.500-15.800 12.300-14.500 11.300-12.800 8.500-10.500 6-7 4.500-2z"/>';
    const leg = '<path d="M1 4C4 4 5 6.500 4.200 9L6.500 11.500 4.600 11.300 4.300 13.300 2.800 11.500 1.200 12.500 1.500 9.500z"/>', both = inner => `${inner}<g transform="scale(-1 1)">${inner}</g>`;
    return both(swoop ? `<g transform="rotate(-13 2 -4)">${wing}</g>` : wing) + `<g${swoop ? ' transform="rotate(-24 0 -5)"' : ''}>` + row([-28, 28, -14, 14, 0].map(a => [0, 5, 180 + a, 13.500, 4])) + (swoop ? '' : both(leg)) +
      `<path d="M0-9C3-8 4.200-3 3.700 1.500 3.200 6 1.600 8.500 0 10-1.600 8.500-3.200 6-3.700 1.500-4.200-3-3-8 0-9z"/><path d="M-2-1.500l2 1.800 2-1.800M-2.200 2l2.200 1.800L2.200 2M-1.500 5.300L0 6.800 1.500 5.300" fill="none" stroke="var(--cut, #4a330f)" stroke-width=".7"/>
      <path d="M-3-5.500C-3.300-8-3.200-9.500-3-11.500-2.700-14-.5-15.200 1.300-14.900 3.600-14.500 3.900-12 3.600-10L4.200-5 2.600-6.300 1.600-3.800.2-5.600-1.200-3.600-1.900-5.900z"/><path d="M-2.300-13.900C-4.500-14.700-7.600-13.800-7.300-10-6.600-11.200-5.300-11.500-3-11.200z"/><path d="M-1.900-13l2.600.6-1.500 1z" fill="var(--cut, #4a330f)" stroke="none"/></g>` + (swoop ? `<g transform="translate(-1 1)">${both(leg)}</g>` : '');
  },
  // Bundesadler: strenge Form, je sechs gefächerte Schwungfedern, Kopf nach links
  adler: () => {
    const q = ([x, y, a, l, w = 3.400]) => `<path transform="translate(${x} ${y}) rotate(${a})" d="M-${f(w * .35)} 0L-${f(w * .5)}-${f(l * .82)}Q-${f(w * .45)}-${l} 0-${l}T${f(w * .5)}-${f(l * .82)}L${f(w * .35)} 0z"/>`;
    const wing = [[4, -3, 174, 13], [6, -5, 166, 15.500], [7.500, -6.500, 156, 16.500], [9, -8, 144, 16], [10, -9.500, 130, 14], [11, -11, 113, 11]].map(q).join('') + '<path d="M1.500-2C2.500-9 7-14.500 12-15.500 16-16.200 18-13 15.800-11.300 14-10.500 13-12 11.500-11 8-8.500 6-5 5 1z"/>';
    return [-28, 28, 0].map(a => q([0, 6, 180 + a, 13, 4.500])).join('') + [1, -1].map(s => `<g transform="scale(${s} 1)">${wing}<path d="M1.500 4.500L6 8 10 8.300 8 10 9.800 12.500 6.700 11.500 6 14.300 4.500 11 1 8.500z"/></g>`).join('') +
      `<path d="M0-9C2.800-7.500 4.200-3 3.700 2 3.200 6 1.600 8.500 0 10-1.600 8.500-3.200 6-3.700 2-4.200-3-2.800-7.500 0-9z"/><path d="M-2.600-6C-2.500-8.500-3.100-9.500-2.900-11.500-2.700-14.500 0-15.900 2-14.700 4-13.300 3.500-9.500 3-5.500 1.300-7-1.200-7-2.600-6z"/><path d="M-2.200-13.900C-4.700-14.900-7.500-13.500-7.200-10-6-11.200-5-10.900-2.900-10.500z"/><path d="M-1.700-12.900l2.400.6-1.400.9z" fill="var(--cut, #4a330f)" stroke="none"/>`;
  },
  propeller: () => [45, 135, 225, 315].map(a => `<path transform="rotate(${a})" d="M-2-3C-6-10-5-17 0-19 5-17 6-10 2-3z"/>`).join('') + '<circle r="4"/>',
  chevron: () => '<path d="M0-12 12-3v6L0-6-12 3v-6zM0 0l12 9v6L0 6l-12 9V9z"/>',
  wings: () => '<path d="M0-6l4 5 15-6c-1 8-7 12-14 12L0 11l-5-6c-7 0-13-4-14-12l15 6z"/>',
  compass: () => `<polygon points="${starPts(0, 0, 18, 4, 4)}"/><circle r="11" fill="none" stroke="currentColor" stroke-width="1.6"/>`,
  globe: () => '<circle r="15" fill="var(--cut)"/><path d="M-15 0h30M-13-7.500q13 3.500 26 0M-13 7.500q13-3.500 26 0M0-15v30M-1-15C-10.500-9-10.500 9-1 15M1-15C10.500-9 10.500 9 1 15" fill="none" stroke="currentColor" stroke-opacity=".6" stroke-width=".8"/><path d="M-6.500-1.500C-3-3.500 3-3.500 5.500-2L8-.5 7.500.500 10.500 1.500C10 4 7.500 5.500 7.500 8 7 11 4.500 12.800 3 12.600 1.500 10 1.500 7 .500 4.500-2.500 5-6.500 4-7.500 1z"/><path d="M-6.500-4.500L-6-7.300-3.200-8-4-10C-2-13 3-14.200 6-13 10-11 13-7 13.800-3L11.500 1 8.800-1.200 6.500-4.300 3-5 2.200-3.600.5-6-2-5.500-3.500-4zM-6.800-8.500l1.500-3 .8 2.300z"/>',
  shield: () => '<path d="M0-17C4-14.500 8.500-13.500 13-14V-2C13 7 7.500 13.500 0 18-7.500 13.500-13 7-13-2V-14C-8.500-13.500-4-14.500 0-17z"/><path d="M0-13C3-11.200 6.500-10.300 10-10.500V-2C10 5 6 10.500 0 14.200-6 10.500-10 5-10-2V-10.500C-6.500-10.300-3-11.200 0-13z" fill="none" stroke="var(--cut)" stroke-width="1"/><path d="M-7 1L0-5.500 7 1V5L0-1.500-7 5zM-5.500 8L0 3 5.500 8 4 10.300 0 7-4 10.300z" fill="var(--cut)"/>',
  sword: () => '<path d="M0-19L2-15.500V6H8.500C9.500 6 9.500 9 8.500 9H1.700V14.500H-1.700V9H-8.500C-9.500 9-9.500 6-8.500 6H-2V-15.500z"/><circle cy="16.500" r="2.500"/><path d="M0-15V5" fill="none" stroke="var(--cut)" stroke-width=".8"/>',
  ace: () => '<path d="M0-18C4-10 15-5 15 4c0 7-9 9-12 3 0 5 2 8 5 10H-8c3-2 5-5 5-10-3 6-12 4-12-3 0-9 11-14 15-22z"/>',
  heli: () => '<path d="M-18-10h36v2.500H1.500V-4H7c5 0 9 4 9 8 0 3-3 5-6 5H-1c-4 0-6-3-7-6l-9-2-2-5h2l2 3 8 .5C-5-3-3-4-1.500-4v-3.500H-18z"/><path d="M-5 13h18" stroke="currentColor" stroke-width="2"/>',
  sam: () => '<path d="M-15 14h30v3h-30z"/><path d="M-12 11L6-10l1-8 6 4-3 6L-7 13z"/><path d="M-3 13L13-4" stroke="currentColor" stroke-width="2.500"/>',
  tank: () => '<path d="M-6-8H6l3 5h11v2.500H9l1 2.500h6l3 5-3 5h-30l-4-5 3-5h5z"/><g fill="var(--cut)"><circle cx="-9" cy="7" r="2"/><circle cx="-2" cy="7" r="2"/><circle cx="5" cy="7" r="2"/><circle cx="12" cy="7" r="2"/></g>',
  target: () => '<g fill="none" stroke="currentColor" stroke-width="2.200"><circle r="13"/><circle r="6"/><path d="M0-19v9M0 10v9M-19 0h9M10 0h9"/></g><circle r="2"/>',
  anchor: () => '<g fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"><circle cy="-13" r="3.500"/><path d="M0-9v25M-8-4H8M-14 4c1 8 7 12 14 12s13-4 14-12"/></g>',
  bomb: () => '<path d="M0 18c-5-4-6-9-6-14 0-6 2-9 3-13l-5-3v-6l5 3h6l5-3v6l-5 3c1 4 3 7 3 13 0 5-1 10-6 14z"/>',
  moon: () => `<path d="M5-16A16 16 0 1 0 15 8 13 13 0 0 1 5-16z"/><polygon points="${starPts(10, -7, 5, 2)}"/>`,
  hook: () => '<path d="M-19 13h38v3h-38z"/><path d="M-16-15h3L5 2c4 4 3 9-2 9-4 0-5-3-5-6h3c0 2 1 3 2 3 2 0 2-2 0-4z"/><path d="M9 9l8-6" stroke="currentColor" stroke-width="2"/>',
  hundred: () => '<text y="6.500" text-anchor="middle" font-size="19" font-weight="700" font-family="Bahnschrift,Segoe UI,sans-serif">100</text>',
  jet: () => '<path d="M0-19l2 5 1 8 14 10v3L3 4v6l5 4v3l-8-2-8 2v-3l5-4V4l-14 3V4L-3-6l1-8z"/>',
  chute: () => '<path d="M-17-3a17 15 0 0 1 34 0c-3-3-6-3-8.500 0-2.500-3-6-3-8.500 0-2.500-3-6-3-8.500 0-2.500-3-5.500-3-8.500 0z"/><path d="M-16-2L0 13 16-2M-7-2l7 15 7-15" fill="none" stroke="currentColor" stroke-width="1.300"/><circle cy="15" r="3"/>',
  bolt: () => '<path d="M4-18L-10 3h8l-4 15L11-5H2z"/>',
  rescue: () => '<path d="M-5-16H5v11h11V5H5v11H-5V5h-11V-5h11z"/>',
  brokenwing: () => '<path d="M-3-7l-15-5c1 9 6 13 13 13l3 8zM3-5l6 1-3 4 13-8c0 8-6 13-13 13L2 13z"/><path d="M0-14v28" stroke="currentColor" stroke-width="1.500" stroke-dasharray="3 3"/>',
};
// Flugzeug-Umrisse in der Draufsicht (Nase oben, Feld -92..92), nur die rechte Hälfte
const HALF = {
  fighter: [[0, -92], [3, -80], [7, -62], [9, -42], [16, -20], [58, 20], [60, 32], [22, 32], [18, 46], [42, 68], [43, 78], [14, 74], [10, 84], [0, 84]],
  twin: [[0, -92], [4, -80], [8, -62], [11, -44], [22, -22], [27, -6], [66, 26], [67, 38], [30, 38], [28, 50], [54, 72], [54, 84], [24, 80], [20, 90], [5, 86], [0, 78]],
  delta: [[0, -92], [4, -78], [8, -54], [12, -26], [58, 52], [58, 62], [16, 62], [11, 76], [0, 78]],
  canard: [[0, -92], [4, -78], [9, -52], [13, -34], [32, -12], [32, -4], [15, -4], [22, 12], [56, 54], [56, 64], [18, 66], [12, 78], [0, 80]],
  swept: [[0, -84], [6, -80], [9, -56], [12, -28], [62, 24], [62, 38], [14, 18], [11, 50], [32, 70], [32, 80], [8, 74], [6, 86], [0, 86]],
  attack: [[0, -84], [6, -78], [9, -54], [10, -20], [84, -8], [84, 8], [12, 14], [21, 18], [22, 46], [10, 50], [8, 62], [34, 66], [34, 80], [7, 82], [0, 88]],
  prop: [[0, -66], [5, -58], [9, -54], [10, -30], [72, -24], [84, -14], [74, 0], [10, 8], [6, 52], [30, 58], [30, 70], [4, 74], [0, 82]],
  transport: [[0, -90], [8, -84], [12, -66], [12, -26], [32, -26], [32, -38], [39, -38], [39, -25], [60, -24], [60, -35], [67, -35], [67, -23], [94, -18], [94, -8], [12, -2], [10, 46], [6, 62], [36, 68], [36, 80], [5, 82], [0, 90]],
};
const outline = pts => 'M' + [...pts, ...pts.slice(1, -1).reverse().map(([x, y]) => [-x, y])].map(p => p.join(' ')).join('L') + 'Z';
// Rumpf (rechte Hälfte), Kanzel [y, rx, ry] und Fugen der Klappen, damit kleine Flugzeuge nicht wie ausgeschnitten wirken
const BODY = {
  fighter: [[[0, -92], [3, -80], [7, -62], [9, -42], [11, -12], [11, 40], [8, 80], [0, 84]], [-54, 4, 13], 'M18 23H55M20 69L38 71'],
  twin: [[[0, -92], [4, -80], [8, -62], [10, -44], [9, 10], [5, 60], [0, 74]], [-56, 4.4, 14], 'M30 29H62M20-16V80M32 58L50 74'],
  delta: [[[0, -92], [4, -78], [8, -54], [11, -22], [12, 40], [10, 74], [0, 78]], [-54, 4, 13], 'M20 51H54M34 51V62'],
  canard: [[[0, -92], [4, -78], [9, -52], [12, -32], [13, 30], [10, 76], [0, 80]], [-54, 4.4, 14], 'M22 54H52M36 54V63'],
  swept: [[[0, -84], [6, -80], [9, -56], [10, -20], [10, 50], [6, 84], [0, 86]], [-44, 5, 14], 'M16 11L59 30M14 66L30 76'],
  attack: [[[0, -84], [6, -78], [8, -54], [8, 20], [7, 60], [5, 84], [0, 88]], [-56, 5, 12], 'M14 7L80 1M14 20V46M12 72H32'],
  prop: [[[0, -66], [5, -58], [8, -54], [8, -10], [5, 50], [3, 76], [0, 82]], [-12, 4.6, 13], 'M14 1L68-6M8 64H27'],
  transport: [[[0, -90], [8, -84], [12, -66], [12, 20], [8, 60], [4, 84], [0, 90]], [-80, 5, 4], 'M16-10L90-15M35.500-36V-22M63.500-33V-20M10 74H34'],
};
export const planform = shape => {
  const [body, [y, rx, ry], lines] = BODY[shape] || BODY.fighter, seam = `<path d="${lines}" fill="none" stroke="var(--cut, #0005)" stroke-width="2.200"/>`;
  return `<path d="${outline(HALF[shape] || HALF.fighter)}"/>${seam}<g transform="scale(-1 1)">${seam}</g><path d="${outline(body)}"/><ellipse cy="${y}" rx="${rx}" ry="${ry}" fill="var(--cut, #0005)" stroke="none"/>`;
};
export { HALF, BODY, outline };

export const glyph = (name, x, y, s, fill, cut = DARK) =>
  `<g transform="translate(${x} ${y}) scale(${s})" fill="${fill}" color="${fill}" style="--cut:${cut}">${(G[name] || G.star)()}</g>`;

