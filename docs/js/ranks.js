// Rangprogression: Laufbahnpunkte -> Dienstgrad. Wird wie die Orden immer aus dem Logbuch berechnet.
import { tr } from './sprache.js';
import { AWARD_BY_ID } from './awards.js';
import { chronological, isCombat, kill } from './stats.js';

// Tempo der Beförderungen. CAREER_POINTS ist die Punktzahl für den höchsten Dienstgrad (je nach Erfolg weit über 2.000 Flugstunden):
// kleiner = schneller, größer = langsamer. CURVE bestimmt, wie stark die Abstände nach oben wachsen.
export const CAREER_POINTS = 80000;
const CURVE = 2.4;
export const thresholdFor = (level, top) => Math.round(CAREER_POINTS * (level / top) ** CURVE / 10) * 10;

export const POINTS = {
  hour: 10, safeLanding: 5,
  kills: { plane: 10, heli: 8, airdef: 6, tank: 4, vehicle: 2, infantry: 1, ship: 12, building: 3 },
};

// Die Abzeichen liegen als Bilder in look\rank-<Laufbahn>-<Stufe>.webp, in derselben Reihenfolge wie hier.
const US_OFFICERS = ['Second Lieutenant', 'First Lieutenant', 'Captain', 'Major', 'Lieutenant Colonel', 'Colonel',
  'Brigadier General', 'Major General', 'Lieutenant General', 'General'];

// Nur Dienstgrade, in denen Piloten tatsächlich fliegen: Anwärter, Offiziere und die Warrant Officers der US Army.
const SYSTEMS = {
  usaf: ['US Air Force', ['Officer Cadet', ...US_OFFICERS, 'General of the Air Force']],
  usarmy: ['US Army', ['Warrant Officer Candidate', 'Warrant Officer 1', 'Chief Warrant Officer 2', 'Chief Warrant Officer 3', 'Chief Warrant Officer 4', 'Chief Warrant Officer 5', ...US_OFFICERS, 'General of the Army']],
  usnavy: ['US Navy', ['Midshipman', 'Ensign', 'Lieutenant Junior Grade', 'Lieutenant', 'Lieutenant Commander', 'Commander', 'Captain', 'Rear Admiral (lower half)', 'Rear Admiral', 'Vice Admiral', 'Admiral', 'Fleet Admiral']],
  usmc: ['US Marine Corps', ['Officer Candidate', ...US_OFFICERS]],
  luftwaffe: ['Bundeswehr (Luftwaffe / Heer)', ['Fahnenjunker', 'Fähnrich', 'Oberfähnrich', 'Leutnant', 'Oberleutnant', 'Hauptmann', 'Stabshauptmann', 'Major', 'Oberstleutnant', 'Oberst',
    'Brigadegeneral', 'Generalmajor', 'Generalleutnant', 'General']],
  raf: ['Royal Air Force', ['Officer Cadet', 'Pilot Officer', 'Flying Officer', 'Flight Lieutenant', 'Squadron Leader', 'Wing Commander', 'Group Captain', 'Air Commodore', 'Air Vice-Marshal', 'Air Marshal', 'Air Chief Marshal', 'Marshal of the RAF']],
  france: ['Frankreich (Armée de l’Air)', ['Élève-officier', 'Aspirant', 'Sous-lieutenant', 'Lieutenant', 'Capitaine', 'Commandant', 'Lieutenant-colonel', 'Colonel',
    'Général de brigade aérienne', 'Général de division aérienne', 'Général de corps aérien', 'Général d’armée aérienne']],
  russia: ['Russland / Sowjetunion', ['Kursant', 'Mladschi Leitenant', 'Leitenant', 'Starschi Leitenant', 'Kapitan', 'Major', 'Podpolkownik', 'Polkownik', 'General-Major', 'General-Leitenant', 'General-Polkownik', 'General Armii']],
};
export const RANK_SYSTEMS = Object.fromEntries(Object.entries(SYSTEMS).map(([k, [label, ranks]]) => [k, { label: tr(label), ranks: ranks.map(r => tr(r)), insignia: ranks.map((_, i) => `${k}-${i}`) }]));
export const DEFAULT_SYSTEM = 'usaf';

export const rankSystem = pilot => RANK_SYSTEMS[pilot.rankSystem] || RANK_SYSTEMS[DEFAULT_SYSTEM];
const levelFor = (points, top) => { let l = 0; while (l < top && points >= thresholdFor(l + 1, top)) l++; return l; };

/** Laufbahn eines Piloten aus Flügen und (bereits berechneten) Orden. */
export function computeCareer(pilot, awards) {
  const sys = rankSystem(pilot), top = sys.ranks.length - 1;
  const start = Math.min(Math.max(pilot.startRank | 0, 0), top);
  const parts = { hours: 0, landings: 0, kills: 0, awards: 0 };
  const medalPoints = new Map();
  for (const [id, r] of Object.entries(awards))
    for (const g of r.grants) medalPoints.set(g.sortieId, (medalPoints.get(g.sortieId) || 0) + AWARD_BY_ID[id].pts);

  let level = start;
  const promotions = [];
  const sum = () => thresholdFor(start, top) + Math.floor(parts.hours + 1e-9) + parts.landings + parts.kills + parts.awards;
  for (const s of chronological(pilot.sorties)) {
    parts.hours += (s.minutes || 0) / 60 * POINTS.hour;
    if (s.result === 'safe') parts.landings += POINTS.safeLanding;
    if (isCombat(s)) for (const [k, p] of Object.entries(POINTS.kills)) parts.kills += kill(s, k) * p;
    parts.awards += medalPoints.get(s.id) || 0;
    const now = levelFor(sum(), top);
    while (level < now) { level++; promotions.push({ level, date: s.date, sortieId: s.id }); }
  }
  parts.hours = Math.floor(parts.hours + 1e-9);
  const points = sum();
  const from = thresholdFor(level, top), to = level < top ? thresholdFor(level + 1, top) : null;
  return {
    start, level, top, points, parts, promotions, from, to,
    title: sys.ranks[level], insignia: sys.insignia[level],
    nextTitle: to === null ? null : sys.ranks[level + 1],
    progress: to === null ? 1 : (points - from) / (to - from),
  };
}
