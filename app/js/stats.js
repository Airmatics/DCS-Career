// Reine Statistikfunktionen, ohne Oberfläche.
import { LOCALE } from './sprache.js';
import { KILLS } from './catalog.js';

const KILL_KEYS = Object.keys(KILLS);
export const kill = (s, k) => s.kills?.[k] || 0;
export const airKills = s => kill(s, 'plane') + kill(s, 'heli');
export const hardTargets = s => kill(s, 'tank') + kill(s, 'vehicle') + kill(s, 'airdef');
export const groundKills = s => hardTargets(s) + kill(s, 'infantry');
export const allKills = s => KILL_KEYS.reduce((n, k) => n + kill(s, k), 0);
export const isCombat = s => s.type !== 'training';
export const returned = s => s.result === 'safe' || s.result === 'emergency';

export const chronological = sorties => [...sorties].sort((a, b) =>
  (a.date || '').localeCompare(b.date || '') || (a.time || '').localeCompare(b.time || '') || (a.created || 0) - (b.created || 0));

export function calcStats(sorties) {
  const t = {
    sorties: sorties.length, minutes: 0, nightMinutes: 0, landings: 0, traps: 0,
    emergency: 0, crash: 0, shot: 0, kia: 0,
    kills: Object.fromEntries(KILL_KEYS.map(k => [k, 0])),
  };
  for (const s of sorties) {
    t.minutes += s.minutes || 0;
    if (s.night) t.nightMinutes += s.minutes || 0;
    t.landings += s.landings || 0;
    t.traps += s.traps || 0;
    if (s.result in t) t[s.result]++;
    for (const k of KILL_KEYS) t.kills[k] += kill(s, k);
  }
  t.losses = t.crash + t.shot + t.kia;
  t.air = t.kills.plane + t.kills.heli;
  t.ground = t.kills.tank + t.kills.vehicle + t.kills.airdef + t.kills.infantry;
  t.other = t.kills.ship + t.kills.building;
  t.totalKills = t.air + t.ground + t.other;
  return t;
}

export function statsByAirframe(pilot) {
  return pilot.airframes
    .map(a => ({ airframe: a, stats: calcStats(pilot.sorties.filter(s => s.airframeId === a.id)) }))
    .sort((x, y) => y.stats.minutes - x.stats.minutes || x.airframe.type.localeCompare(y.airframe.type));
}

// Flugzeit der letzten n Monate bis zum letzten Flug, lückenlos
export function minutesByMonth(sorties, n = 12) {
  const dates = sorties.map(s => s.date).filter(Boolean).sort();
  if (!dates.length) return [];
  const [y, m] = dates.at(-1).split('-').map(Number);
  const months = [];
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date(y, m - 1 - i, 1);
    months.push({ key: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`, date: d, minutes: 0, sorties: 0 });
  }
  const index = new Map(months.map(x => [x.key, x]));
  for (const s of sorties) {
    const e = index.get((s.date || '').slice(0, 7));
    if (e) { e.minutes += s.minutes || 0; e.sorties++; }
  }
  return months;
}

export const hhmm = min => { const m = Math.round(min); return `${fmtHours.format(Math.floor(m / 60))}:${String(m % 60).padStart(2, '0')}`; };
const fmtHours = new Intl.NumberFormat(LOCALE);
