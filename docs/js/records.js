// Persönliche Rekorde. Wie die Orden werden sie immer aus dem Logbuch berechnet und nirgends gespeichert.
import { low, tr } from './sprache.js';
import { chronological, airKills, groundKills, allKills, kill, isCombat, returned, hhmm } from './stats.js';

const combat = f => s => (isCombat(s) ? f(s) : 0);
const time = v => tr`${hhmm(v)} Std.`, count = (one, many) => v => `${v} ${low(tr(v === 1 ? one : many))}`;

// by: flight = bester einzelner Flug, day/month = Summe je Tag oder Monat, streak = längste Folge
// min: ab diesem Wert zählt es als Rekord. chalk: Kurzname für die Tafel in der Staffelkneipe.
const RECORDS = [
  { id: 'flight', label: tr('Längster Flug'), chalk: tr('Längster Flug'), by: 'flight', of: s => s.minutes || 0, text: time },
  { id: 'air', label: tr('Meiste Luftsiege in einem Flug'), chalk: tr('Luftsiege'), by: 'flight', of: combat(airKills), text: count('Luftsieg', 'Luftsiege') },
  { id: 'ground', label: tr('Meiste Bodenziele in einem Flug'), chalk: tr('Bodenziele'), by: 'flight', of: combat(groundKills), text: count('Bodenziel', 'Bodenziele') },
  { id: 'safe', label: tr('Längste Serie ohne Verlust'), chalk: tr('Ohne Verlust'), by: 'streak', min: 2, of: returned, text: count('Flug', 'Flüge') },
  { id: 'hot', label: tr('Längste Abschussserie'), chalk: tr('Abschussserie'), by: 'streak', min: 2, only: isCombat, of: s => allKills(s) > 0, text: count('Kampfflug', 'Kampfflüge') },
  { id: 'dayflights', label: tr('Meiste Flüge an einem Tag'), chalk: tr('Flüge am Tag'), by: 'day', min: 2, of: () => 1, text: count('Flug', 'Flüge') },
  { id: 'night', label: tr('Längster Nachtflug'), chalk: tr('Nachtflug'), by: 'flight', of: s => (s.night ? s.minutes || 0 : 0), text: time },
  { id: 'traps', label: tr('Meiste Trägerlandungen in einem Flug'), chalk: tr('Trägerlandungen'), by: 'flight', of: s => s.traps || 0, text: count('Trägerlandung', 'Trägerlandungen') },
  { id: 'big', label: tr('Meiste Schiffe und Gebäude in einem Flug'), chalk: tr('Großziele'), by: 'flight', of: combat(s => kill(s, 'ship') + kill(s, 'building')), text: count('Großziel', 'Großziele') },
  { id: 'month', label: tr('Fleißigster Monat'), chalk: tr('Bester Monat'), by: 'month', of: s => s.minutes || 0, text: time },
];

/** Alle Kandidaten in zeitlicher Reihenfolge: { key, value, sorties, open } */
function candidates(r, list) {
  if (r.by === 'flight') return list.map(s => ({ key: s.id, value: r.of(s), sorties: [s] }));
  if (r.by === 'streak') {
    const runs = [];
    let run = null;
    for (const s of r.only ? list.filter(r.only) : list) {
      if (!r.of(s)) { run = null; continue; }
      if (!run) runs.push(run = { key: s.id, value: 0, sorties: [] });
      run.value++; run.sorties.push(s);
    }
    if (run) run.open = true;
    return runs;
  }
  const groups = new Map();
  for (const s of list) {
    const key = (s.date || '').slice(0, r.by === 'day' ? 10 : 7);
    if (!key) continue;
    if (!groups.has(key)) groups.set(key, { key, value: 0, sorties: [] });
    const g = groups.get(key);
    g.value += r.of(s); g.sorties.push(s);
  }
  return [...groups.values()];
}

/** Rekorde einer Flugliste. Bei Gleichstand behält der ältere den Titel. before = der zuvor gültige Rekord. */
export function computeRecords(sorties) {
  const list = chronological(sorties);
  return RECORDS.map(r => {
    let best = null, before = null;
    for (const c of candidates(r, list)) if (c.value >= (r.min || 1) && c.value > (best?.value || 0)) { before = best; best = c; }
    return { id: r.id, label: r.label, chalk: r.chalk, by: r.by, best: best && { ...best, text: r.text(best.value), short: r.text === time ? hhmm(best.value) : String(best.value) }, before: before && r.text(before.value) };
  });
}

/** Rekorde, die zwischen zwei Ständen gebrochen wurden. Der allererste Wert und das bloße Verlängern der eigenen Serie melden nichts. */
export const brokenRecords = (before, after) => after.filter((r, i) => {
  const old = before[i].best;
  return old && r.best && r.best.value > old.value && r.best.key !== old.key;
}).map(r => ({ ...r, old: before.find(x => x.id === r.id).best.text }));
