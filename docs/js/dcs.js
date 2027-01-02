// Macht aus einer DCS-Aufzeichnung fertige Flüge. Reine Funktionen, ohne Oberfläche.
//
// Quellen: 1. die Aufzeichnung des Skripts (dcs\DCS-Logbuch.lua), live mitgeschrieben,
//          2. die Ereignisliste der DCS-Auswertung (debrief.log), genauer, aber erst nach Missionsende.
// Ein Flug = eine Maschine vom ersten Start bis zum Aussteigen, Verlust oder Missionsende.
import { tr } from './sprache.js';
import { AIRFRAMES, DCS_TYPES, DCS_MAPS, KILLS } from './catalog.js';

const BOUNCE = 20;            // Sekunden: kürzere Hüpfer bei der Landung zählen nicht als neue Landung
const MIN_SECONDS = 60;       // kürzere Flüge ohne Verlust werden nicht eingetragen
const NIGHT_FROM = 21, NIGHT_TO = 6;   // Missionszeit, wie im DCS-eigenen Logbuch

// ---------------------------------------------------------------- Lua-Tabelle lesen

export function parseLuaEvents(text) {
  const start = text.search(/^events\s*=/m);
  if (start < 0) return [];
  let i = text.indexOf('=', start) + 1;
  const skip = () => {
    for (;;) {
      while (i < text.length && /[\s,;]/.test(text[i])) i++;
      if (text.startsWith('--', i)) { const n = text.indexOf('\n', i); i = n < 0 ? text.length : n; } else return;
    }
  };
  const string = () => {
    let out = '';
    for (i++; i < text.length && text[i] !== '"'; i++) {
      if (text[i] !== '\\') { out += text[i]; continue; }
      const c = text[++i], code = /^\d{1,3}/.exec(text.slice(i, i + 3));
      if (code) { out += String.fromCharCode(+code[0]); i += code[0].length - 1; } else out += { n: '\n', r: '\r', t: '\t' }[c] ?? c;
    }
    i++;
    return out;
  };
  const value = () => {
    skip();
    if (text[i] === '"') return string();
    if (text[i] !== '{') {
      const m = /^[^\s,;}\]]+/.exec(text.slice(i, i + 80));
      if (!m) throw new Error(tr('Unerwartetes Ende der DCS-Auswertung.'));
      i += m[0].length;
      return m[0] === 'true' ? true : m[0] === 'false' ? false : m[0] === 'nil' ? null : Number.isNaN(+m[0]) ? m[0] : +m[0];
    }
    const t = {};
    for (i++; ;) {
      skip();
      if (i >= text.length) throw new Error(tr('Unerwartetes Ende der DCS-Auswertung.'));
      if (text[i] === '}') { i++; return t; }
      let key;
      if (text[i] === '[') { i++; key = value(); skip(); i++; } else { const m = /^\w+/.exec(text.slice(i, i + 80)); if (!m) throw new Error(tr('Die DCS-Auswertung ist unlesbar.')); key = m[0]; i += key.length; }
      skip(); i++;                                   // "="
      t[key] = value();
    }
  };
  const t = value();
  return Object.keys(t).map(Number).sort((a, b) => a - b).map(k => t[k]);
}

export const parseRecord = text => text.split('\n').flatMap(line => {
  try { return line.trim() ? [JSON.parse(line)] : []; } catch { return []; }   // letzte Zeile kann nach einem Absturz halb sein
});

// ---------------------------------------------------------------- Namen

const pad = n => String(n).padStart(2, '0');
const day = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

export function airframeFor(type, displayName, heli) {
  const hit = DCS_TYPES.find(([rx]) => rx.test(type));
  const known = hit && AIRFRAMES.find(a => a.name === hit[1]);
  return known ? { type: known.name, category: known.category } : { type: displayName || type, category: heli ? 'heli' : 'jet' };
}

const TASKS = { CAP: 'cap', 'Fighter Sweep': 'cap', Escort: 'escort', Intercept: 'intercept', CAS: 'cas', AFAC: 'cas', 'Ground Attack': 'strike', 'Pinpoint Strike': 'strike',
  'Runway Attack': 'strike', SEAD: 'sead', 'Antiship Strike': 'antiship', Reconnaissance: 'recon', Transport: 'transport' };
function missionType(task, k) {
  // Was wirklich getroffen wurde, sagt mehr als die Voreinstellung im Missionseditor.
  const air = (k.plane || 0) + (k.heli || 0), ground = (k.tank || 0) + (k.vehicle || 0) + (k.infantry || 0);
  const most = Math.max(air, ground, k.airdef || 0, k.ship || 0, k.building || 0);
  const planned = TASKS[task];
  if (!most) return planned || 'other';
  const fits = { cap: air, escort: air, intercept: air, cas: ground, sead: k.airdef, antiship: k.ship, strike: ground + (k.building || 0) }[planned];
  if (fits) return planned;
  return most === air ? 'cap' : most === ground ? 'cas' : most === k.airdef ? 'sead' : most === k.ship ? 'antiship' : 'strike';
}

// ---------------------------------------------------------------- Auswertung

// Ereignis aus der DCS-Auswertung einer Maschine zuordnen
const belongs = (seat, obj, unit) => (seat.obj && obj ? +obj === +seat.obj : !!seat.unit && unit != null && String(unit) === String(seat.unit));

const DEBRIEF_NAMES = { takeoff: 'takeoff', 'runway takeoff': 'takeoff', land: 'landing', crash: 'crash', dead: 'crash', 'unit lost': 'crash', eject: 'eject', 'pilot dead': 'pilot_death' };
const LIVE = ['takeoff', 'landing', 'crash', 'eject', 'pilot_death', 'hit', 'kill'];

export function flightsFromSession(recordText, debriefText = '', types = {}) {
  const rows = parseRecord(recordText), head = rows.find(r => r.e === 'start') || {};
  let debrief = [];
  try { debrief = parseLuaEvents(debriefText).filter(e => e && typeof e === 'object'); } catch { /* dann zählt allein die Aufzeichnung */ }

  // Typ und Seite jeder Einheit: aus der Mission, ergänzt um alles, was in den Ereignissen auftaucht (nachträglich erzeugte Einheiten)
  const units = new Map((head.units || []).map(([id, type, side, name, fixed]) => [String(id), { type, side, name, fixed }]));
  for (const e of debrief) {
    if (e.initiatorMissionID && e.initiator_unit_type && !units.has(String(e.initiatorMissionID))) units.set(String(e.initiatorMissionID), { type: e.initiator_unit_type, side: e.initiator_coalition });
    if (e.targetMissionID && e.target_unit_type && !units.has(String(e.targetMissionID))) units.set(String(e.targetMissionID), { type: e.target_unit_type, side: e.target_coalition });
  }
  const carriers = new Set((head.carriers || []).filter(Boolean));

  // Sitzplatzwechsel in zeitlicher Reihenfolge
  const seats = [];
  for (const r of rows) {
    if (r.e === 'enter') seats.push({ ...r, from: r.t, to: null, why: null, rows: [] });
    const s = seats.at(-1);
    if (!s) continue;
    if (r.e === 'leave' && s.to === null) { s.to = r.t; s.why = r.why; }
    s.rows.push(r);
  }
  seats.forEach((s, i) => {
    s.end = s.to ?? s.rows.at(-1).t;
    s.until = seats[i + 1]?.from ?? Infinity;
  });

  return seats.flatMap(s => seatFlights(s, { head, debrief, units, carriers, types }));
}

function victims(seat, ctx) {
  const { debrief, units, types } = ctx, seen = new Set(), list = [];
  const kindOf = (type, ws) => types[type]?.[0] || ({ 1: 'plane', 3: 'ship' }[ws] ?? null);
  for (const e of debrief) {
    if (e.type !== 'kill' || !seat.has(e.t) || !belongs(seat, e.initiator_object_id, e.initiatorMissionID)) continue;
    const id = e.target_object_id || e.targetMissionID, unit = units.get(String(e.targetMissionID));
    if (!id || seen.has(id) || belongs(seat, e.target_object_id, e.targetMissionID)) continue;
    const type = e.target_unit_type || unit?.type || (types[e.target] ? e.target : null), found = kindOf(type, e.target_ws_type1);
    const kind = unit?.fixed && (found === 'plane' || found === 'heli') ? 'building' : found;   // abgestellte Attrappen sind keine Luftsiege
    if (!kind) continue;                               // Bäume, Masten und andere Kartenobjekte
    seen.add(id);
    const side = e.target_coalition ?? unit?.side, own = e.initiator_coalition ?? seat.side;
    if (side != null && side === own) continue;        // Eigenbeschuss
    list.push({ t: e.t, kind, name: types[type]?.[1] || type || KILLS[kind].label, weapon: e.weapon });
  }
  if (list.length) return list;
  // Keine Auswertung oder darin nichts vermerkt (z. B. als Gast auf einem Server): live gemeldete Abschüsse
  return seat.rows.filter(r => r.e === 'kill' && r.side !== r.vside).map(r => ({ t: r.t, kind: kindOf(r.victim) || 'vehicle', name: types[r.victim]?.[1] || r.victim, weapon: r.weapon, player: r.player }));
}

function seatFlights(seat, ctx) {
  const { head, debrief, carriers } = ctx;
  seat.has = t => t >= seat.from - 2 && t < seat.until - 0.5;

  const fromDebrief = debrief.flatMap(e => {
    if (e.type === 'hit' && seat.has(e.t) && belongs(seat, e.target_object_id, e.targetMissionID) && !belongs(seat, e.initiator_object_id, e.initiatorMissionID)) return [{ e: 'hit', t: e.t }];
    const name = DEBRIEF_NAMES[e.type];
    return name && seat.has(e.t) && belongs(seat, e.initiator_object_id, e.initiatorMissionID) ? [{ e: name, t: e.t, place: e.placeDisplayName || e.place || '' }] : [];
  });
  const live = seat.rows.filter(r => LIVE.includes(r.e) && r.e !== 'kill');
  const moves = r => r.e === 'takeoff' || r.e === 'landing';
  let legs = fromDebrief.some(moves) ? fromDebrief.filter(moves) : live.filter(moves);
  if (!legs.length) legs = seat.rows.filter(r => r.e === 'air' || r.e === 'ground').map(r => ({ e: r.e === 'air' ? 'takeoff' : 'landing', t: r.t, place: '' }));
  const fate = [...fromDebrief, ...live].filter(r => !moves(r))
    // Was mit der Maschine beim Aussteigen oder nach Missionsende passiert, zählt nicht.
    .filter(r => seat.why === 'gone' || seat.why === null || r.t < seat.end - 1.2);
  const events = [...legs, ...fate].sort((a, b) => a.t - b.t || (moves(a) ? -1 : 1));

  const flights = [];
  let cur = null, air = false, since = 0, hitAt = null;
  const begin = (t, place = '') => { cur = { t, dep: place, arr: '', seconds: 0, landings: 0, traps: 0, last: t, lost: null }; flights.push(cur); };
  const down = t => { if (air) { cur.seconds += Math.max(0, t - since); air = false; } cur.last = t; };
  if (seat.air) { begin(seat.from); air = true; since = seat.from; }

  for (const e of events) {
    if (e.e === 'hit') { hitAt = e.t; continue; }
    if (e.e === 'takeoff') {
      if (cur?.lost) cur = null;                       // neue Maschine nach einem Verlust
      if (!cur) begin(e.t, e.place);
      if (!air) { air = true; since = e.t; }
    } else if (e.e === 'landing') {
      if (cur?.lost) continue;
      if (!cur) { begin(seat.from); air = true; since = seat.from; }
      if (!air) continue;
      const hop = e.t - since < BOUNCE && cur.landings > 0;
      down(e.t);
      if (e.place) cur.arr = e.place;
      if (!hop) { cur.landings++; if (carriers.has(e.place)) cur.traps++; }
    } else if (cur) {
      down(e.t);
      if (e.e === 'eject') cur.lost ||= 'shot';
      else if (e.e === 'crash') cur.lost ||= hitAt !== null && hitAt >= cur.t ? 'shot' : 'crash';
      else if (e.e === 'pilot_death') cur.lost = 'kia';
    }
  }
  let unclear = false;
  if (air) {
    // Fehlt die Landemeldung, hilft der mitgeschriebene Flugzustand.
    const state = seat.rows.filter(r => r.e === 'air' || r.e === 'ground').at(-1);
    if (state?.e === 'ground' && state.t > since + BOUNCE) { down(state.t); cur.landings++; } else { down(seat.end); cur.open = true; unclear = seat.why === 'gone'; }
  }

  const kills = victims(seat, ctx);
  return flights.filter(f => f.lost || f.seconds >= MIN_SECONDS).map((f, i, all) => {
    const mine = kills.filter(k => (i === 0 || k.t >= f.t) && (i === all.length - 1 || k.t < all[i + 1].t));
    const count = {};
    for (const k of mine) count[k.kind] = (count[k.kind] || 0) + 1;
    const ref = seat.rows[0], started = new Date((ref.w + wallShift(seat, f.t)) * 1000);
    const clock = (((head.clock || 0) + f.t + f.seconds / 2) / 3600) % 24;
    return {
      frame: { dcs: seat.type, ...airframeFor(seat.type, seat.name, seat.heli) },
      sortie: {
        date: day(started), time: `${pad(started.getHours())}:${pad(started.getMinutes())}`,
        map: DCS_MAPS[head.theatre] || head.theatre || 'Unbekannt', title: String(head.mission || tr('DCS-Mission')).slice(0, 120),
        type: missionType(seat.task, count), minutes: Math.max(1, Math.round(f.seconds / 60)), dep: f.dep.slice(0, 60), arr: f.lost ? '' : f.arr.slice(0, 60),
        result: f.lost || (f.open ? 'open' : 'safe'), landings: f.landings, traps: f.traps, night: clock >= NIGHT_FROM || clock < NIGHT_TO, kills: count,
        notes: notes(head, mine, unclear),
      },
    };
  });
}

// Missionszeit und Uhrzeit laufen bei Pause oder Zeitraffer auseinander: nächstgelegene Zeile als Bezug nehmen.
function wallShift(seat, t) {
  let best = seat.rows[0];
  for (const r of seat.rows) if (Math.abs(r.t - t) < Math.abs(best.t - t)) best = r;
  return best.w - seat.rows[0].w + (t - best.t);
}

function notes(head, kills, unclear) {
  const list = new Map();
  for (const k of kills) { const n = k.player ? `${k.name} (${k.player})` : k.name; list.set(n, (list.get(n) || 0) + 1); }
  return [
    tr`Automatisch aus DCS übernommen (${head.mp ? tr('Mehrspieler') : tr('Einzelspieler')}).`,
    list.size ? tr`Abschüsse: ${[...list].map(([n, c]) => `${c}× ${n}`).join(', ')}.` : '',
    unclear ? tr('DCS hat zum Ende dieses Flugs nichts gemeldet. Bitte das Ergebnis prüfen.') : '',
  ].filter(Boolean).join('\n');
}
