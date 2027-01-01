// Fliegerjahr: Zahlen eines Jahres und das Bild zum Teilen. Gespeichert wird nichts, alles kommt aus dem Logbuch.
import { EN, LOCALE, lookUrl as look, low, tr } from './sprache.js';
import { awardsOf } from './nations.js';
import { POINTS, rankSystem } from './ranks.js';
import { calcStats, chronological, hhmm, isCombat, kill, returned, statsByAirframe } from './stats.js';
import { medal, sharedDefs } from './art.js';
import { insigniaUrl } from './insignia.js';

export const yearsOf = p => [...new Set(p.sorties.map(s => +s.date.slice(0, 4)))].sort((a, b) => b - a);
/** Bis Ende Januar geht es um das vergangene Jahr. Ohne Flüge darin zählt das letzte Jahr mit Flügen. */
export function currentYear(p, today) { const list = yearsOf(p), y = +today.slice(0, 4) - (today.slice(5, 7) === '01' ? 1 : 0); return list.includes(y) ? y : list[0]; }
/** Rund um den Jahreswechsel weist die Übersicht darauf hin */
export const inSeason = today => today.slice(5) >= '12-15' || today.slice(5, 7) === '01';

const value = s => (isCombat(s) ? Object.entries(POINTS.kills).reduce((n, [k, v]) => n + kill(s, k) * v, 0) : 0);
const top = (list, f) => list.reduce((a, b) => (f(b) > (a ? f(a) : 0) ? b : a), null);
const count = (list, key) => { const m = new Map(); for (const x of list) { const k = key(x); if (k) m.set(k, (m.get(k) || 0) + 1); } return [...m].sort((a, b) => b[1] - a[1]); };

const worth = a => a.kind === 'coin' ? 65 : a.pts;   // Münzen gibt es nur einmal, im Rückblick stehen sie deshalb weit vorn

export function yearOf(p, d, year) {
  const of = y => chronological(p.sorties.filter(s => s.date.startsWith(`${y}-`))), list = of(year), old = of(year - 1), inYear = x => x.date.startsWith(`${year}-`);
  const months = Array.from({ length: 12 }, (_, i) => { const m = list.filter(s => +s.date.slice(5, 7) === i + 1); return { date: new Date(year, i, 1), minutes: m.reduce((n, s) => n + s.minutes, 0), sorties: m.length }; });
  const won = awardsOf(p).map(a => { const g = d.awards[a.id].grants, now = g.filter(inYear); return { a, n: now.length, fresh: now.length > 0 && now.length === g.filter(x => x.date <= `${year}-12-31`).length }; }).filter(x => x.n).sort((x, y) => y.fresh - x.fresh || worth(y.a) - worth(x.a));
  const level = y => d.career.promotions.filter(x => +x.date.slice(0, 4) <= y).at(-1)?.level ?? d.career.start, ranks = rankSystem(p).ranks;
  const joint = list.filter(s => s.mates?.length), mates = new Map();
  for (const s of joint) for (const m of s.mates) { const x = mates.get(m.id) || { name: m.name, n: 0, minutes: 0 }; mates.set(m.id, { name: m.name, n: x.n + 1, minutes: x.minutes + s.minutes }); }
  return {
    year, list, stats: calcStats(list), before: old.length ? calcStats(old) : null, months, bestMonth: top(months, m => m.minutes),
    frames: statsByAirframe({ airframes: p.airframes, sorties: list }).filter(x => x.stats.sorties), maps: count(list, s => s.map),
    longest: top(list, s => s.minutes), best: top(list, value), safe: list.length ? Math.floor(list.filter(returned).length / list.length * 100) : 0,
    won, medals: won.reduce((n, x) => n + x.n, 0), fresh: won.filter(x => x.fresh).length,
    rank: { title: ranks[level(year)], code: rankSystem(p).insignia[level(year)], old: ranks[level(year - 1)], up: level(year) - level(year - 1) },
    joint, mates: [...mates.values()].sort((a, b) => b.n - a.n),
  };
}

// ---------------------------------------------------------------- Bild zum Teilen (1920 x 1080)

const W = 1600, H = 900, SCALE = 1.2, FONT = '"Bahnschrift","DIN Alternate","Segoe UI",sans-serif', INK = '#f3eee1', SOFT = '#d2d2c4', AMBER = '#ecd08a';
const load = src => new Promise(done => { if (!src) return done(null); const i = new Image(); i.onload = () => done(i); i.onerror = () => done(null); i.src = src; });
const svg = (markup, defs, w, h) => load(`data:image/svg+xml;charset=utf-8,${encodeURIComponent(markup.replace('<svg', `<svg xmlns="http://www.w3.org/2000/svg" width="${w * 2}" height="${h * 2}"`).replace('>', `>${defs.match(/<defs>[\s\S]*<\/defs>/)[0]}`))}`);

/** y = yearOf(...), opt = { name, sub, photo, frame, patch (Adresse oder Versprechen darauf), back, crest, awardImage(id), lines: [[Titel, Text]] }. Ergebnis: Canvas */
export async function yearImage(y, opt) {
  const list = y.won.slice(0, 7);
  const [back, photo, frame, patch, crest, rank, ...medals] = await Promise.all([load(look(`back-${opt.back || 'dawn'}`)), load(opt.photo || look('pilot')), load(opt.frame && look(`frame-${opt.frame}`)), Promise.resolve(opt.patch).then(load, () => null), load(opt.crest),
    load(insigniaUrl(y.rank.code)),
    ...list.map(x => { const own = opt.awardImage(x.a.id); return own ? load(own) : x.a.art.image ? load(look(x.a.art.image)) : svg(medal(x.a, x.n), sharedDefs(), 120, 164); })]);
  const c = document.createElement('canvas'); c.width = W * SCALE; c.height = H * SCALE;
  const g = c.getContext('2d'); g.scale(SCALE, SCALE); g.imageSmoothingQuality = 'high'; g.textBaseline = 'alphabetic';
  const cover = (img, x, py, w, h, fx = .5) => { if (!img) return; const k = Math.max(w / img.width, h / img.height), sw = w / k, sh = h / k; g.drawImage(img, (img.width - sw) * fx, (img.height - sh) / 2, sw, sh, x, py, w, h); };
  const fit = (img, x, py, w, h) => { if (!img) return; const k = Math.min(w / img.width, h / img.height); g.drawImage(img, x + (w - img.width * k) / 2, py + (h - img.height * k) / 2, img.width * k, img.height * k); };
  const text = (t, x, py, size, { color = INK, weight = 600, max = 0, spacing = 0, align = 'left' } = {}) => { g.font = `${weight} ${size}px ${FONT}`; g.letterSpacing = `${spacing}px`; g.fillStyle = color; g.textAlign = align;
    let s = String(t); if (max) { while (size > 15 && g.measureText(s).width > max && size > 24) g.font = `${weight} ${--size}px ${FONT}`; while (s.length > 2 && g.measureText(s).width > max) s = `${s.replace(/…$/, '').slice(0, -1).trimEnd()}…`; } g.fillText(s, x, py); const w = g.measureText(s).width; g.letterSpacing = '0px'; return w; };
  const shade = (x0, y0, x1, y1, ...stops) => { const l = g.createLinearGradient(x0, y0, x1, y1); stops.forEach(([o, col]) => l.addColorStop(o, col)); g.fillStyle = l; g.fillRect(0, 0, W, H); };
  const soft = (on, y0 = 6) => { g.shadowColor = on ? '#000c' : 'transparent'; g.shadowBlur = on ? 14 * SCALE : 0; g.shadowOffsetY = on ? y0 : 0; };

  g.fillStyle = '#0d1312'; g.fillRect(0, 0, W, H); cover(back, 0, 0, W, H, .6);
  shade(0, 0, W, 0, [0, '#080d0cea'], [.55, '#080d0cb8'], [1, '#080d0c5c']); shade(0, 380, 0, H, [0, '#080d0c00'], [.55, '#080d0c9c'], [1, '#080d0cee']);

  text(tr`Fliegerjahr ${y.year}`, 80, 112, 36, { color: AMBER, spacing: 1 });
  text(opt.name, 76, 228, 118, { weight: 700, max: 1000 });
  if (rank) g.drawImage(rank, 80, 262, 126, 70);
  text(y.rank.title, 228, 294, 34, { max: 850 }); text(opt.sub, 228, 328, 22, { color: SOFT, weight: 400, max: 850 });

  // Kennzahlen
  const s = y.stats, facts = [[hhmm(s.minutes), tr('Flugstunden')], [s.sorties, s.sorties === 1 ? tr('Flug') : tr('Flüge')], s.air && [s.air, s.air === 1 ? tr('Luftsieg') : tr('Luftsiege')], s.ground && [s.ground.toLocaleString(LOCALE), s.ground === 1 ? tr('Bodenziel') : tr('Bodenziele')], s.other && [s.other, tr('Schiffe und Gebäude')], [`${y.safe}${EN ? '%' : ' %'}`, tr('heil zurück')]].filter(Boolean).slice(0, 5);
  let x = 80; for (const [v, k] of facts) { const a = text(v, x, 456, 72, { weight: 700 }), b = text(k, x + 2, 490, 22, { color: SOFT, weight: 400 }); x += Math.max(a, b) + 52; }
  g.fillStyle = '#ffffff2e'; g.fillRect(80, 526, 1010, 1.5);
  const colW = 1010 / opt.lines.length; opt.lines.forEach(([k, v, sub], i) => { const px = 80 + i * colW; text(k, px, 566, 21, { color: SOFT, weight: 400 }); text(v, px, 600, 29, { max: colW - 28 }); text(sub, px, 630, 21, { color: SOFT, weight: 400, max: colW - 28 }); });

  // Bild des Piloten mit Rahmen und Patch, darunter das Staffelwappen
  const pw = 284, ph = 355, px = 1212, py = 92; soft(true); g.fillStyle = '#000'; g.fillRect(px, py, pw, ph); soft(false); cover(photo, px, py, pw, ph);
  if (frame) { soft(true, 4); g.drawImage(frame, px - pw * .08108, py - ph * .06486, pw * 1.16216, ph * 1.12973); soft(false); }
  if (patch) { soft(true, 4); fit(patch, px + pw * .68, py + ph * 1.1 - pw * .47, pw * .47, pw * .47); soft(false); }
  if (crest) { soft(true, 5); fit(crest, 1234, 542, 240, 240); soft(false); }

  // Auszeichnungen
  if (list.length) { list.forEach((_, i) => { soft(true, 5); fit(medals[i], 74 + i * 128, 676, 112, 153); soft(false); });
    if (y.medals > list.length || y.fresh) text(`${y.medals.toLocaleString(LOCALE)} ${low(tr(y.medals === 1 ? 'Verleihung' : 'Verleihungen'))}${y.fresh ? tr`, ${y.fresh} davon zum ersten Mal` : ''}`, 80, 862, 21, { color: SOFT, weight: 400 }); }
  text('DCS Career', W - 80, 862, 21, { color: SOFT, align: 'right' });
  return c;
}
