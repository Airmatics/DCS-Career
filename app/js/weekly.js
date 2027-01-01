// Wochenaufträge: drei Befehle je Pilot und ein Ziel für die ganze Staffel. Reine Funktionen, ohne Oberfläche.
//
// Die Befehle einer Woche werden einmal aus den bisherigen Flügen bestimmt und beim Piloten gespeichert (pilot.orders), damit sie sich
// später nicht mehr ändern. Ob sie erfüllt sind, wird wie alles andere aus den Flügen berechnet.
// Das Staffelziel ergibt sich nur aus der Kalenderwoche und ist deshalb in jedem Logbuch gleich, ohne dass etwas verschickt wird.
import { tr } from './sprache.js';
import { MAP } from './catalog.js';
import { airKills, chronological, groundKills, isCombat, kill, returned } from './stats.js';

// ---------------------------------------------------------------- Kalenderwochen (Montag bis Sonntag)

const DAY = 864e5, WEEK = 7 * DAY, iso = ms => new Date(ms).toISOString().slice(0, 10), monday = date => { const t = Date.parse(date + 'T00:00Z'); return t - ((new Date(t).getUTCDay() + 6) % 7) * DAY; };
/** '2026-12-31' -> '2026-W53' */
export function weekOf(date) {
  const thu = monday(date) + 3 * DAY, y = new Date(thu).getUTCFullYear();
  return `${y}-W${String(1 + Math.floor((thu - Date.UTC(y, 0, 1)) / WEEK)).padStart(2, '0')}`;
}
/** Erster und letzter Tag einer Woche */
export function weekDays(week) { const [y, w] = week.split('-W').map(Number), from = monday(`${y}-01-04`) + (w - 1) * WEEK; return [iso(from), iso(from + 6 * DAY)]; }
export const weekNumber = week => +week.slice(6);
export const weekBefore = week => weekOf(iso(Date.parse(weekDays(week)[0] + 'T00:00Z') - DAY));
export const isWeek = v => /^\d{4}-W(0[1-9]|[1-4]\d|5[0-3])$/.test(v);
/** Tage bis Sonntag, heute eingeschlossen: 1 = endet heute */
export const daysLeft = (week, today) => 1 + Math.round((Date.parse(weekDays(week)[1]) - Date.parse(today)) / DAY);
const inWeek = (sorties, week) => { const [a, b] = weekDays(week); return chronological(sorties.filter(s => s.date >= a && s.date <= b)); };

// ---------------------------------------------------------------- Aufgaben

const fight = f => s => (isCombat(s) ? f(s) : 0), big = s => kill(s, 'ship') + kill(s, 'building'), one = (n, a, b) => (n === 1 ? a : b);
// of = Beitrag eines Flugs. unit/single = Mehrzahl und Einzahl. ask/team = Auftragstext für einen Piloten bzw. die Staffel. peak: es zählt der beste einzelne Flug statt der Summe.
export const TASKS = {
  air: { of: fight(airKills), unit: tr('Luftsiege'), single: tr('Luftsieg'), ask: n => tr`Erringe ${one(n, tr('einen Luftsieg'), tr`${n} Luftsiege`)}`, team: n => tr`Erringt zusammen ${n} Luftsiege` },
  ground: { of: fight(groundKills), unit: tr('Bodenziele'), single: tr('Bodenziel'), ask: n => tr`Zerstöre ${n} Bodenziele`, team: n => tr`Zerstört zusammen ${n} Bodenziele` },
  tank: { of: fight(s => kill(s, 'tank')), unit: tr('Panzer'), single: tr('Panzer|einer'), ask: n => tr`Zerstöre ${n} Panzer`, team: n => tr`Zerstört zusammen ${n} Panzer` },
  airdef: { of: fight(s => kill(s, 'airdef')), unit: tr('Luftabwehrziele'), single: tr('Luftabwehrziel'), ask: n => tr`Schalte ${one(n, tr('eine Luftabwehrstellung'), tr`${n} Luftabwehrziele`)} aus`, team: n => tr`Schaltet zusammen ${n} Luftabwehrziele aus` },
  big: { of: fight(big), unit: tr('Schiffe und Gebäude'), single: tr('Schiff oder Gebäude'), ask: n => tr`Zerstöre ${one(n, tr('ein Schiff oder Gebäude'), tr`${n} Schiffe oder Gebäude`)}`, team: n => tr`Zerstört zusammen ${n} Schiffe oder Gebäude` },
  back: { of: fight(s => +returned(s)), unit: tr('Kampfeinsätze'), single: tr('Kampfeinsatz'), ask: n => tr`Kehre aus ${n} Kampfeinsätzen zurück`, team: n => tr`Kehrt zusammen aus ${n} Kampfeinsätzen zurück` },
  night: { of: fight(s => +(s.night && returned(s))), unit: tr('Nachteinsätze'), single: tr('Nachteinsatz'), ask: n => tr`Fliege ${one(n, tr('einen Nachteinsatz'), tr`${n} Nachteinsätze`)} und komm zurück`, team: n => tr`Fliegt zusammen ${n} Nachteinsätze` },
  hours: { of: s => s.minutes / 60, unit: tr('Flugstunden'), single: tr('Flugstunde'), ask: n => tr`Fliege ${one(n, tr('eine Stunde'), tr`${n} Stunden`)}`, team: n => tr`Fliegt zusammen ${n} Stunden` },
  land: { of: s => s.landings || 0, unit: tr('Landungen'), ask: n => tr`Lande ${n} Mal` },
  traps: { of: s => s.traps || 0, unit: tr('Trägerlandungen'), ask: n => tr`Lande ${n} Mal auf dem Träger` },
  long: { of: s => (s.result === 'safe' ? s.minutes : 0), peak: true, unit: tr('Minuten'), ask: n => tr`Fliege ${n} Minuten am Stück und lande sicher` },
  visit: { of: fight(s => +returned(s)), unit: tr('Einsätze'), ask: n => tr`Fliege ${one(n, tr('einen Kampfeinsatz'), tr`${n} Kampfeinsätze`)} und komm zurück` },
  joint: { of: fight(s => +!!s.mates?.length), peak: 'pilot', unit: tr('gemeinsame Einsätze'), single: tr('gemeinsamer Einsatz'), team: n => tr`Fliegt ${n} gemeinsame Kampfeinsätze` },
};
/** Auftragstext: [Befehl, Zusatz] */
export const orderText = o => [TASKS[o.k].ask(o.n), o.type ? tr`Nur im Muster ${o.type}` : o.map ? tr`Nur auf der Karte ${MAP.show(o.map)}` : ''];

const fits = (o, s, types) => (!o.type || types.get(s.airframeId) === o.type) && (!o.map || s.map === o.map);
const typesOf = p => new Map(p.airframes.map(a => [a.id, a.type]));

/** Stand eines Befehls: { cur, need, done: Flug, mit dem er erfüllt war, oder null } */
export function orderState(o, p, week, flights = inWeek(p.sorties, week)) {
  const t = TASKS[o.k], types = typesOf(p); let cur = 0, done = null;
  for (const s of flights) {
    if (!fits(o, s, types)) continue;
    cur = t.peak ? Math.max(cur, t.of(s)) : cur + t.of(s);
    if (!done && cur + 1e-9 >= o.n) done = s;
  }
  return { cur, need: o.n, done };
}

// ---------------------------------------------------------------- Befehle zuteilen

function dice(text) {
  let h = 2166136261; for (const c of text) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return () => { h = h + 0x6D2B79F5 | 0; let t = Math.imul(h ^ h >>> 15, 1 | h); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}
const clamp = (v, a, b) => Math.min(b, Math.max(a, Math.round(v)));

/** Drei Befehle für diese Woche: einer zum Fliegen, einer zum Kämpfen, ein besonderer. Die Höhe richtet sich nach den letzten Flügen. */
export function assignOrders(p, week) {
  const R = dice(`${week}|${p.id}`), pick = list => list[Math.floor(R() * list.length)], [from] = weekDays(week);
  const old = chronological(p.sorties.filter(s => s.date < from)), last = old.slice(-24), combat = last.filter(isCombat), types = typesOf(p);
  const lastWeek = new Set((p.orders?.[weekBefore(week)] || []).map(o => o.k)), fresh = list => { const l = list.filter(o => !lastWeek.has(o.k)); return pick(l.length ? l : list); };
  const minutes = last.length ? last.reduce((n, s) => n + s.minutes, 0) / last.length : 45;

  const fly = fresh([{ k: 'hours', n: clamp(minutes * 3 / 60, 2, 6) }, { k: 'back', n: 3 }, { k: 'land', n: 4 }, { k: 'long', n: clamp(minutes * 1.25 / 15, 3, 10) * 15 }]);

  // Etwa das, was sonst in zweieinhalb Einsätzen gelingt
  const LIMIT = { air: [1, 8], ground: [5, 40], tank: [2, 15], airdef: [1, 8], big: [1, 6] };
  const rate = (k, list) => (list.length ? list.reduce((n, s) => n + TASKS[k].of(s), 0) / list.length : 0), size = (k, list) => clamp(rate(k, list) * 2.5, ...LIMIT[k]);
  const can = Object.keys(LIMIT).filter(k => rate(k, combat) >= .15);
  let hit = can.length ? fresh(can.map(k => ({ k, n: size(k, combat) }))) : { k: 'ground', n: 5 };
  // Hin und wieder an das Muster gebunden, das dieser Pilot dafür am liebsten nimmt
  const by = new Map(); for (const s of combat) { const t = types.get(s.airframeId); if (t && TASKS[hit.k].of(s)) by.set(t, [...(by.get(t) || []), s]); }
  const [type, list] = [...by].sort((a, b) => b[1].length - a[1].length)[0] || [];
  if (type && new Set(types.values()).size > 1 && list.length > 1 && R() < .5) hit = { k: hit.k, n: size(hit.k, combat.filter(s => types.get(s.airframeId) === type)), type };

  const seen = f => { const m = new Map(); old.forEach((s, i) => { const v = f(s); if (v) m.set(v, i); }); return [...m].sort((a, b) => a[1] - b[1]).map(x => x[0]); };   // am längsten nicht mehr geflogen zuerst
  const maps = seen(s => s.map), crafts = seen(s => types.get(s.airframeId)), extra = [{ k: 'night', n: 2 }];
  if (old.some(s => s.traps)) extra.push({ k: 'traps', n: 3 });
  if (maps.length > 1) extra.push({ k: 'visit', n: 2, map: maps[0] });
  if (crafts.length > 1) extra.push({ k: 'visit', n: 2, type: crafts[0] });
  return [fly, hit, fresh(extra)];
}

// ---------------------------------------------------------------- Staffelziel

// Feste Reihenfolge, damit sich zwei Wochen hintereinander nie gleichen. Ausgelegt auf zwei Piloten.
const GOALS = [['tank', 30], ['hours', 10], ['joint', 3], ['air', 12], ['back', 12], ['ground', 60], ['night', 6], ['airdef', 12], ['big', 10]];
export const squadGoal = week => { const [k, n] = GOALS[Math.round((monday(weekDays(week)[0]) - monday('2026-01-05')) / WEEK % GOALS.length + GOALS.length) % GOALS.length]; return { k, n }; };
export const goalText = g => TASKS[g.k].team(g.n);

/**
 * Stand des Staffelziels. members: [{ p, owner }]. Erfüllt ist es, wenn die Zahl erreicht ist und mindestens zwei Leute beigetragen haben.
 * Ergebnis: { cur, need, parts: [{ m, v }], crew: Zahl der Leute, done }
 */
export function goalState(g, members, week) {
  const t = TASKS[g.k], parts = members.map(m => ({ m, v: inWeek(m.p.sorties, week).reduce((n, s) => n + t.of(s), 0) }));
  const cur = t.peak === 'pilot' ? Math.max(0, ...parts.map(x => x.v)) : parts.reduce((n, x) => n + x.v, 0), crew = new Set(parts.filter(x => x.v > 0).map(x => x.m.owner)).size;
  return { cur, need: g.n, parts, crew, done: cur + 1e-9 >= g.n && crew > 1 };
}

// ---------------------------------------------------------------- Für die Orden (awards.js)

/** Erfüllte Befehle: [{ week, s: Flug, reason }] in zeitlicher Reihenfolge, dazu die Wochen, in denen alle erfüllt sind */
export function ordersDone(p) {
  const each = [], full = [];
  for (const week of Object.keys(p.orders || {}).sort()) {
    const flights = inWeek(p.sorties, week); if (!flights.length) continue;
    const done = p.orders[week].map(o => ({ week, s: orderState(o, p, week, flights).done, reason: orderText(o).filter(Boolean).join(', ') })).filter(x => x.s);
    const at = x => flights.indexOf(x.s); done.sort((a, b) => at(a) - at(b)); each.push(...done);
    if (done.length && done.length === p.orders[week].length) full.push({ week, s: done.at(-1).s, reason: tr`Kalenderwoche ${weekNumber(week)}` });
  }
  return { each, full };
}
/** Erfüllte Staffelziele (pilot.weeks), zu denen dieser Pilot beigetragen hat */
export const goalsDone = p => Object.keys(p.weeks || {}).sort().map(week => ({ week, s: inWeek(p.sorties, week).filter(s => TASKS[p.weeks[week].k].of(s) > 0).at(-1), reason: goalText(p.weeks[week]) })).filter(x => x.s);

// ---------------------------------------------------------------- Prüfung fremder Dateien

const number = v => Number.isInteger(v) && v > 0 && v < 10000;
export function readOrders(v, text) {
  const out = {};
  for (const [week, list] of Object.entries(v && typeof v === 'object' ? v : {}).slice(-600)) if (isWeek(week) && Array.isArray(list)) {
    const good = list.slice(0, 3).filter(o => o && Object.hasOwn(TASKS, o.k) && TASKS[o.k].ask && number(o.n)).map(o => ({ k: o.k, n: o.n, ...(o.type && { type: text(o.type, 60) }), ...(o.map && { map: text(o.map, 60) }) }));
    if (good.length) out[week] = good;
  }
  return out;
}
export function readWeeks(v) {
  const out = {};
  for (const [week, g] of Object.entries(v && typeof v === 'object' ? v : {}).slice(-600)) if (isWeek(week) && g && Object.hasOwn(TASKS, g.k) && TASKS[g.k].team && number(g.n)) out[week] = { k: g.k, n: g.n };
  return out;
}
