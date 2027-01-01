// Freischaltungen für die Piloten-Akte: Rahmen, Patches, Rufzeichen-Titel und Hintergründe.
// Wie Orden und Rang wird alles aus dem Logbuch berechnet. Gespeichert wird nur die Auswahl (pilot.look).
import { tr } from './sprache.js';
import { COINS, coinCount } from './awards.js';
import { awardOf } from './nations.js';

export const KINDS = { frame: tr('Rahmen'), patch: 'Patch', title: tr('Rufzeichen-Titel'), back: tr('Hintergrund') };

// Belohnungen für Beförderungen in dieser Reihenfolge. Sie verteilen sich gleichmäßig auf die Dienstgrade der
// gewählten Laufbahn; bei mindestens so vielen Einträgen wie Stufen schaltet jede Beförderung etwas frei.
const RANK_PATH = [
  ['frame', 'steel', tr('Stahlrahmen')], ['patch', 'wingman', tr('Flügelmann')], ['title', 'wingman', tr('Flügelmann')], ['back', 'dawn', tr('Morgenrot')],
  ['frame', 'bronze', tr('Bronzerahmen')], ['title', 'lead', 'Flight Lead'], ['patch', 'lead', 'Flight Lead'], ['back', 'runway', tr('Startbahn bei Nacht')],
  ['frame', 'silver', tr('Silberrahmen')], ['title', 'commander', 'Mission Commander'], ['patch', 'squadron', tr('Staffelwappen')], ['back', 'clouds', tr('Über den Wolken')],
  ['frame', 'gold', tr('Goldrahmen')], ['title', 'squadron', tr('Staffelkapitän')], ['back', 'map', tr('Lagekarte')], ['patch', 'wing', tr('Geschwaderwappen')],
  ['frame', 'laurel', tr('Goldener Lorbeer')], ['title', 'wing', tr('Kommodore')], ['back', 'stars', tr('Sternenhimmel')], ['patch', 'staff', tr('Kommandostab')],
  ['back', 'parade', tr('Ehrenformation')], ['title', 'general', tr('Stratege der Lüfte')], ['frame', 'general', tr('Generalsrahmen')], ['title', 'legend', tr('Lebende Legende')],
];

// Belohnungen für Orden: [Art, Kennung, Name, Orden, wie oft verliehen]
const AWARD_REWARDS = [
  ['frame', 'hazard', tr('Schleudersitz'), 'caterpillar', 1], ['frame', 'invasion', tr('Invasionsstreifen'), 'victory', 1], ['frame', 'night', tr('Nachtflug'), 'night', 1], ['frame', 'camo', tr('Panzerstahl'), 'tankkiller', 1],
  ['frame', 'rope', tr('Tauwerk'), 'tailhook', 1], ['frame', 'ice', tr('Polareis'), 'polar', 1], ['frame', 'ace', tr('Assrahmen'), 'ace', 2], ['frame', 'honor', tr('Ehrenrahmen'), 'moh', 1],

  ['patch', 'ace', tr('Pik-Ass'), 'ace', 1], ['patch', 'shark', tr('Haifischmaul'), 'dogfight', 1],
  ['patch', 'weasel', tr('SAM-Jäger'), 'weasel', 1], ['patch', 'tank', tr('Panzerknacker'), 'tankkiller', 1], ['patch', 'bomb', tr('Volltreffer'), 'strike', 1], ['patch', 'owl', tr('Nachteule'), 'night', 1],
  ['patch', 'anchor', tr('Seeflieger'), 'maritime', 1], ['patch', 'centurion', 'Centurion', 'centurion', 1], ['patch', 'heli', tr('Drehflügler'), 'aviator', 1], ['patch', 'rescue', tr('Rettungsflieger'), 'wingeds', 1],
  ['patch', 'rotte', tr('Rottenflieger'), 'rotte', 1], ['patch', 'heimkehr', tr('Heimkehr'), 'heimkehr', 1], ['patch', 'verbund', tr('Verbundene Waffen'), 'verbund', 1], ['patch', 'kreuz', tr('Staffelkreuz'), 'staffelkreuz', 1], ['patch', 'auftrag', tr('Auftrag erfüllt'), 'vollewoche', 1],

  ['title', 'ace', tr('Fliegerass'), 'ace', 1], ['title', 'ace2', tr('Doppelass'), 'ace', 2], ['title', 'ace3', tr('Dreifachass'), 'ace', 3], ['title', 'ace10', tr('Schrecken der Lüfte'), 'ace', 10],
  ['title', 'weasel', tr('SAM-Schreck'), 'weasel', 1], ['title', 'tank', tr('Panzerknacker'), 'tankkiller', 1], ['title', 'cas', tr('Freund der Infanterie'), 'cas', 1], ['title', 'ship', tr('Schiffeversenker'), 'maritime', 1],
  ['title', 'strike', tr('Präzisionsarbeit'), 'strike', 1], ['title', 'night', tr('Nachteule'), 'night', 1], ['title', 'hook', tr('Hakenprofi'), 'tailhook', 3], ['title', 'escort', tr('Schutzengel'), 'escort', 1],
  ['title', 'dogfight', tr('Kurvenprofi'), 'dogfight', 1], ['title', 'baron', tr('Blauer Baron'), 'pourlemerite', 1], ['title', 'polar', tr('Eisbär'), 'polar', 1], ['title', 'rescue', tr('Rettende Hand'), 'wingeds', 1],
  ['title', 'rotor', tr('Rotorass'), 'rotaryace', 5], ['title', 'safe', tr('Sichere Hand'), 'safety', 1], ['title', 'landing', tr('Butterlandung'), 'landing', 1], ['title', 'chute', tr('Fallschirmtester'), 'caterpillar', 1],
  ['title', 'tough', tr('Nicht kleinzukriegen'), 'purpleheart', 1], ['title', 'lucky', tr('Glückspilz'), 'brokenwing', 1], ['title', 'veteran', tr('Alter Hase'), 'veteran', 1], ['title', 'hero', tr('Held der Staffel'), 'moh', 1],
  ['title', 'wing2', tr('Treuer Flügelmann'), 'rotte', 3], ['title', 'brother', tr('Waffenbruder'), 'waffenbrueder', 1], ['title', 'bond', tr('Unzertrennlich'), 'treue', 1], ['title', 'watch', tr('Nachtwächter'), 'nachtwache', 1],
  ['title', 'duty', tr('Pflichtbewusst'), 'befehl', 10], ['title', 'orders', tr('Befehl ist Befehl'), 'vollewoche', 5], ['title', 'backbone', tr('Rückgrat der Staffel'), 'staffelauftrag', 5],

  ['back', 'sea', tr('Hohe See'), 'tailhook', 1], ['back', 'radar', tr('Radarschirm'), 'weasel', 1], ['back', 'camo', tr('Tarnmuster'), 'cas', 1], ['back', 'mountains', tr('Kaukasus'), 'kaukasus', 1],
  ['back', 'desert', tr('Wüstensturm'), 'gulf', 1], ['back', 'aurora', tr('Nordlicht'), 'polar', 1], ['back', 'bombers', tr('Geleitzug 1944'), 'victory', 1], ['back', 'jungle', tr('Dschungel'), 'vietnam', 1],
];

// Challenge Coins: Jede Münze bringt einen Titel oder einen Patch, den es sonst nirgends gibt. Dazu kommt etwas für die Sammlung.
const COIN_REWARDS = [
  ['title', 'c-assday', tr('Ass der Asse')], ['patch', 'c-nacht', tr('Schwarze Nacht')], ['title', 'c-flanke', tr('Türöffner')], ['title', 'c-beute', tr('Jägerschreck')], ['patch', 'c-phoenix', tr('Phönix')], ['title', 'c-unantastbar', tr('Unantastbar')],
  ['patch', 'c-zuzweit', tr('Zu zweit gegen alle')], ['title', 'c-panzer', tr('Eiserner Regen')], ['title', 'c-seewolf', tr('Seewolf')], ['title', 'c-dreikampf', tr('Alleskönner')], ['patch', 'c-alteschule', tr('Alte Schule')], ['title', 'c-letztekraft', tr('Zäher Hund')],
];

export const ITEMS = [
  { kind: 'patch', id: 'school', name: tr('Flugschule'), free: true }, { kind: 'title', id: 'student', name: tr('Flugschüler'), free: true },
  { kind: 'patch', id: 'h100', name: tr('Club der 100'), hours: 100 }, { kind: 'patch', id: 'h500', name: tr('Club der 500'), hours: 500 },
  ...RANK_PATH.map(([kind, id, name], order) => ({ kind, id, name, order })),
  ...AWARD_REWARDS.map(([kind, id, name, award, times]) => ({ kind, id, name, award, times })),
  ...COIN_REWARDS.map(([kind, id, name]) => ({ kind, id, name, award: id, times: 1 })),
  { kind: 'frame', id: 'coins', name: tr('Kommandeursrahmen'), coins: 5 }, { kind: 'back', id: 'coins', name: tr('Die Sammlung'), coins: COINS.length },
];
export const itemOf = (kind, id) => ITEMS.find(x => x.kind === kind && x.id === id) || null;
export const rewardsForAward = id => ITEMS.filter(x => x.award === id).sort((a, b) => a.times - b.times);

/** Laufbahnstufe, ab der ein Rang-Gegenstand offen ist (top = höchste Stufe der Laufbahn) */
export const levelOf = (item, top) => 1 + Math.floor(item.order * top / RANK_PATH.length);
export const rewardsForLevel = (level, top) => ITEMS.filter(x => x.order !== undefined && levelOf(x, top) === level);

export const isOpen = (item, { career, awards, stats }) => item.free || (item.hours ? stats.minutes >= item.hours * 60 : item.award ? awards[item.award].count >= item.times : item.coins ? coinCount(awards) >= item.coins : career.level >= levelOf(item, career.top));

export const conditionOf = (item, career, ranks, pilot) => item.free ? tr('Von Anfang an') : item.hours ? tr`${item.hours} Flugstunden` : item.award ? `${awardOf(item.award, pilot).name}${item.times > 1 ? ` ×${item.times}` : ''}` : item.coins ? tr`${item.coins} Challenge Coins` : tr`Ab ${ranks[levelOf(item, career.top)]}`;

/** Was zwischen zwei Ständen neu dazugekommen ist */
export const newlyOpen = (before, after) => ITEMS.filter(x => !isOpen(x, before) && isOpen(x, after));

/** Ein selbst gestalteter Patch als Teil der Akte. Der Pilot, der ihn trägt, hat den ganzen Entwurf dabei (pilot.patch). */
export const ownItem = design => ({ kind: 'patch', id: `eigen:${design.id}`, name: design.name, own: design, free: true });

/** Gültige Auswahl eines Piloten. Gesperrtes (etwa nach dem Löschen eines Flugs) wird nicht gezeigt, bleibt aber gespeichert. */
export const lookOf = (pilot, derived) => Object.fromEntries(Object.keys(KINDS).map(kind => {
  const own = kind === 'patch' && pilot.patch && ownItem(pilot.patch), item = own && own.id === pilot.look?.patch ? own : itemOf(kind, pilot.look?.[kind]);
  return [kind, item && isOpen(item, derived) ? item : null];
}));
