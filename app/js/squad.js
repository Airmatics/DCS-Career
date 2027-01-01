// Staffel: Pilotendateien für Freunde schreiben, fremde Dateien prüfen und Piloten vergleichen. Reine Funktionen, ohne Oberfläche.
import { LANG, tr } from './sprache.js';
import { CATEGORIES, KILLS, MISSION_TYPES, PILOT_STATUS, RESULTS } from './catalog.js';
import { RANK_SYSTEMS, DEFAULT_SYSTEM } from './ranks.js';
import { KINDS, itemOf, ownItem } from './unlocks.js';
import { airKills, calcStats, groundKills, kill, returned } from './stats.js';
import { readOrders, readWeeks } from './weekly.js';
import { readWappen } from './wappen.js';
import { readPatch } from './patch.js';
import { isPortrait } from './portraits.js';

const FORMAT = 'dcs-logbuch-pilot', VERSION = 1;
export const EXTENSION = '.dcspilot';
const SOLO = /^(Automatisch aus DCS übernommen \(Einzelspieler\)|Imported automatically from DCS \(single-player\))/;   // so beginnt die Notiz eines automatisch eingetragenen Einzelspielerflugs, siehe dcs.js

// ---------------------------------------------------------------- Schreiben

/** Text als Teil eines Dateinamens */
export const fileName = s => s.replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss').replace(/Ä/g, 'Ae').replace(/Ö/g, 'Oe').replace(/Ü/g, 'Ue').normalize('NFD').replace(/[^A-Za-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
export const fileNameFor = p => `${fileName(p.callsign || p.name || '').slice(0, 40) || 'Pilot'}-${String(p.id).replace(/[^A-Za-z0-9]/g, '').slice(-12)}`;

/** Inhalt der Datei für Freunde. Notizen und eigenes Pilotenbild (photo = data:-Adresse) nur, wenn sie freigegeben sind. */
export function exportPilot(p, { me, notes = false, photo = null, crest = null }) {
  const note = v => (notes ? v || '' : '');
  return {
    format: FORMAT, version: VERSION, owner: me, saved: Date.now(), ...(crest && { crest }),
    pilot: {
      id: p.id, callsign: p.callsign, name: p.name, squadron: p.squadron, nation: p.nation, branch: p.branch, status: p.status, rankSystem: p.rankSystem, startRank: p.startRank,
      look: p.look || {}, ...(p.patch && p.look?.patch === ownItem(p.patch).id && { patch: p.patch }), photo, notes: note(p.notes), orders: p.orders || {}, weeks: p.weeks || {},
      airframes: p.airframes.map(a => ({ id: a.id, type: a.type, category: a.category, tail: a.tail, notes: note(a.notes) })),
      sorties: p.sorties.map(s => ({
        id: s.id, created: s.created, date: s.date, time: s.time, map: s.map, title: s.title, type: s.type, airframeId: s.airframeId, minutes: s.minutes, dep: s.dep, arr: s.arr,
        result: s.result, landings: s.landings, traps: s.traps, night: s.night, kills: s.kills, notes: note(s.notes), ...(SOLO.test(s.notes || '') && { solo: true }), ...(s.mates?.length && { mates: s.mates }),
      })),
    },
  };
}
/** Gleicher Inhalt, abgesehen vom Zeitpunkt des Speicherns? */
export const sameFile = (a, b) => !!a && !!b && JSON.stringify({ ...a, saved: 0 }) === JSON.stringify({ ...b, saved: 0 });

// ---------------------------------------------------------------- Lesen

const text = (v, max) => (typeof v === 'string' ? v.replace(/[\u0000-\u0008\u000b-\u001f\u202a-\u202e\u2066-\u2069]/g, '').slice(0, max) : '');
const int = (v, max) => (Number.isFinite(v) ? Math.min(max, Math.max(0, Math.round(v))) : 0);
const oneOf = (list, v, otherwise) => (typeof v === 'string' && Object.hasOwn(list, v) ? v : otherwise);
const list = (v, max) => (Array.isArray(v) ? v.slice(0, max) : []).filter(x => x && typeof x === 'object');
const validDate = v => typeof v === 'string' && /^\d{4}-\d\d-\d\d$/.test(v) && !Number.isNaN(Date.parse(v));
const readMates = v => { const mates = list(v, 16).map(m => ({ id: text(m.id, 80), name: text(m.name, 40), ok: m.ok === true, air: int(m.air, 9999), ground: int(m.ground, 9999), airdef: int(m.airdef, 9999), heli: m.heli === true })).filter(m => m.id && m.name); return mates.length ? { mates } : {}; };
const PHOTO = /^data:image\/(webp|jpeg|png);base64,[A-Za-z0-9+/]+=*$/;

/**
 * Prüft eine Pilotendatei und baut daraus einen Piloten neu auf. Übernommen wird nur, was das Logbuch kennt; alles andere fällt weg.
 * Wirft einen Fehler mit verständlicher Meldung, wenn die Datei nicht passt.
 */
export function readPilot(content, source = {}) {
  let f;
  try { f = JSON.parse(content); } catch { throw new Error(tr('Diese Datei ist keine vollständige Pilotendatei.')); }
  if (!f || f.format !== FORMAT || !f.pilot || typeof f.pilot !== 'object') throw new Error(tr('Diese Datei ist keine Pilotendatei aus DCS Career.'));
  if (!(f.version <= VERSION)) throw new Error(tr('Diese Datei stammt aus einer neueren Version. Bitte aktualisiere DCS Career.'));
  const p = f.pilot, id = text(p.id, 80), callsign = text(p.callsign, 40).trim() || text(p.name, 80).trim();
  if (!id || !callsign) throw new Error(tr('In dieser Datei fehlen Angaben zum Piloten.'));
  const airframes = list(p.airframes, 200).map(a => ({ id: text(a.id, 80), type: text(a.type, 60).trim(), category: oneOf(CATEGORIES, a.category, 'jet'), tail: text(a.tail, 60), notes: text(a.notes, 2000), image: null }))
    .filter(a => a.id && a.type && !(a.type in {}));
  const known = new Set(airframes.map(a => a.id)), seen = new Set(), own = readPatch(p.patch), worn = own && p.look?.patch === ownItem(own).id && ownItem(own);
  const sorties = list(p.sorties, 20000).map(s => {
    const landings = int(s.landings, 99);
    return {
      id: text(s.id, 80), created: int(s.created, 1e14), date: s.date, time: typeof s.time === 'string' && /^\d\d:\d\d$/.test(s.time) ? s.time : '', map: text(s.map, 60), title: text(s.title, 120), type: oneOf(MISSION_TYPES, s.type, 'other'),
      airframeId: text(s.airframeId, 80), minutes: int(s.minutes, 2939), dep: text(s.dep, 60), arr: text(s.arr, 60), result: oneOf(RESULTS, s.result, 'open'), landings, traps: Math.min(landings, int(s.traps, 99)), night: s.night === true,
      kills: Object.fromEntries(Object.keys(KILLS).map(k => [k, int(s.kills?.[k], 999)]).filter(([, n]) => n)), notes: text(s.notes, 4000), ...(s.solo === true && { solo: true }), ...readMates(s.mates),
    };
  }).filter(s => s.id && s.minutes && validDate(s.date) && known.has(s.airframeId) && !seen.has(s.id) && seen.add(s.id));
  return {
    id: `f:${id}`, callsign, name: text(p.name, 80), squadron: text(p.squadron, 80), nation: text(p.nation, 60), branch: text(p.branch, 60), status: oneOf(PILOT_STATUS, p.status, 'active'),
    rankSystem: oneOf(RANK_SYSTEMS, p.rankSystem, DEFAULT_SYSTEM), startRank: int(p.startRank, 30), notes: text(p.notes, 4000),
    photo: isPortrait(p.photo) || (typeof p.photo === 'string' && p.photo.length < 3e6 && PHOTO.test(p.photo)) ? p.photo : null,
    look: Object.fromEntries(Object.keys(KINDS).map(k => [k, ((k === 'patch' && worn) || itemOf(k, p.look?.[k]))?.id || null])), ...(worn && { patch: own }), airframes, sorties, orders: readOrders(p.orders, text), weeks: readWeeks(p.weeks),
    friend: { pilotId: id, owner: text(f.owner, 80), saved: int(f.saved, 1e14), crest: readWappen(f.crest), ...source },
  };
}

/** Von mehreren Dateien desselben Piloten zählt die neueste (Cloud-Dienste legen bei Konflikten Kopien an). */
export function newestOnly(pilots) {
  const by = new Map();
  for (const p of pilots) { const o = by.get(p.id); if (!o || p.friend.saved > o.friend.saved) by.set(p.id, p); }
  return [...by.values()].sort((a, b) => a.callsign.localeCompare(b.callsign, LANG));
}

// ---------------------------------------------------------------- Vergleich
// members: [{ p, d, owner }] mit d = abgeleiteten Werten (Orden, Laufbahn, Statistik, Rekorde)

export const PERIODS = { all: tr('Insgesamt'), month: tr('Letzte 30 Tage') };
const daysAgo = n => { const d = new Date(); d.setDate(d.getDate() - n); return d.toLocaleDateString('sv-SE'); };

/** Zeilen der Rangliste mit Zahlen je Spalte */
export function standings(members, period) {
  const from = daysAgo(30);
  return members.map(m => {
    const s = period === 'all' ? m.d.stats : calcStats(m.p.sorties.filter(x => x.date >= from));
    return { ...m, values: {
      points: m.d.career.points, minutes: s.minutes, sorties: s.sorties, air: s.air, ground: s.ground, traps: s.traps, losses: s.losses,
      medals: Object.values(m.d.awards).filter(r => r.count).length, streak: m.d.records.find(r => r.id === 'safe').best?.value || 0,
    } };
  });
}

// Mindestens zehn Minuten (bei kurzen Flügen die Hälfte) müssen sich überschneiden.
const overlap = (a, b) => Math.min(a.end, b.end) - Math.max(a.start, b.start) >= Math.min(600000, (a.end - a.start) / 2, (b.end - b.start) / 2);

/** Flüge verschiedener Leute auf derselben Karte zur selben Zeit. Neueste zuerst: [{ map, start, flights: [{ m, s }] }] */
export function jointFlights(members) {
  const all = members.flatMap(m => m.p.sorties.filter(s => s.time && !s.solo && !SOLO.test(s.notes || '')).map(s => { const start = Date.parse(`${s.date}T${s.time}`); return { m, s, start, end: start + s.minutes * 60000 }; }))
    .sort((a, b) => a.start - b.start);
  const open = new Map(), groups = [];
  for (const f of all) {
    const g = open.get(f.s.map);
    if (g?.flights.some(o => overlap(o, f))) g.flights.push(f); else { const n = { map: f.s.map, start: f.start, flights: [f] }; open.set(f.s.map, n); groups.push(n); }
  }
  return groups.filter(g => new Set(g.flights.map(f => f.m.owner)).size > 1).reverse();
}

/**
 * Wer war bei den eigenen Flügen dabei? Ergebnis: Map(Flug -> mates), nur für Flüge, bei denen sich etwas ändert.
 * Einträge zu Freunden, deren Datei gerade fehlt, bleiben stehen. So verschwindet kein Orden, nur weil der Ordner nicht erreichbar ist.
 */
export function matesOf(members, own) {
  const idOf = m => m.p.friend?.pilotId || m.p.id, seen = new Set(members.filter(m => m.p.friend).map(idOf)), mine = new Set(own.map(p => p.id)), found = new Map();
  for (const g of jointFlights(members)) for (const f of g.flights) {
    if (!mine.has(f.m.p.id)) continue;
    const by = new Map();
    for (const o of g.flights) if (o.m.owner !== f.m.owner && overlap(o, f)) {
      const id = idOf(o.m), x = by.get(id) || { id, name: o.m.p.callsign, ok: true, air: 0, ground: 0, airdef: 0, heli: o.m.p.airframes.find(a => a.id === o.s.airframeId)?.category === 'heli' };
      by.set(id, { ...x, ok: x.ok && returned(o.s), air: x.air + airKills(o.s), ground: x.ground + groundKills(o.s), airdef: x.airdef + kill(o.s, 'airdef') });
    }
    found.set(f.s, [...by.values()]);
  }
  const changes = new Map();
  for (const p of own) for (const s of p.sorties) {
    const old = s.mates || [], now = [...old.filter(m => !seen.has(m.id)), ...(found.get(s) || [])].sort((a, b) => (a.id < b.id ? -1 : 1));
    if (JSON.stringify(old) !== JSON.stringify(now)) changes.set(s, now);
  }
  return changes;
}

/** Was zuletzt los war, je Pilot und Tag zusammengefasst */
export function news(members, max = 8) {
  const days = new Map();
  const at = (m, date) => { const k = `${date}|${m.p.id}`; if (!days.has(k)) days.set(k, { m, date, flights: [], awards: [], level: null }); return days.get(k); };
  for (const m of members) {
    for (const s of m.p.sorties) at(m, s.date).flights.push(s);
    for (const [id, r] of Object.entries(m.d.awards)) if (r.count) at(m, r.grants[0].date).awards.push(id);
    for (const x of m.d.career.promotions) at(m, x.date).level = x.level;
  }
  return [...days.values()].sort((a, b) => b.date.localeCompare(a.date) || a.m.p.callsign.localeCompare(b.m.p.callsign, 'de')).slice(0, max);
}
