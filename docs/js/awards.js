// Orden und Abzeichen: Definitionen + Regelwerk.
//
// Orden werden nie gespeichert, sondern immer aus dem Logbuch berechnet. Wird ein Flug
// geändert oder gelöscht, stimmen die Auszeichnungen dadurch automatisch wieder.
//
// Regelarten:
//   valor : Tapferkeit im einzelnen Einsatz. Pro Einsatz wird nur der höchste passende Orden verliehen.
//   sum   : alle `every` Einheiten von `of(flug, muster)` erneut (Schwelle in der App änderbar)
//   each  : jedes Mal, wenn `when(flug, muster)` zutrifft
//   group : wie sum, aber je Gruppe (Karte bzw. Muster) genau einmal
//   streak: alle `every` Flüge in Folge, die `ok` erfüllen; mit `only` zählen nur bestimmte Flüge, andere unterbrechen die Serie nicht
//   order, fullweek, squadweek: erfüllte Wochenaufträge (weekly.js)
//   coin  : besondere Tat, wird nur ein einziges Mal verliehen; mit `secret` bleibt sie bis dahin verdeckt
//
// Staffel-Orden nutzen sortie.mates: wer beim Flug dabei war. Das Logbuch trägt es ein, sobald es die Flüge der Freunde kennt.
//
// Reihenfolge = Rangfolge (wichtig für die Ordensspange).
//
// Hier stehen die Regeln und die amerikanische Fassung. Was Pilotinnen und Piloten anderer Nationen dafür erhalten, steht in nations.js.
import { low, tr } from './sprache.js';
import { airKills, groundKills, hardTargets, allKills, kill, isCombat, returned, chronological } from './stats.js';
import { hasEjectionSeat, inEra, MAP } from './catalog.js';
import { goalsDone, ordersDone } from './weekly.js';
import { C, mirror } from './ribbons.js';
import { awardsOf } from './nations.js';

const combat = f => (s, a) => (isCombat(s) ? f(s, a) : 0);
const hours = s => (s.minutes || 0) / 60;
const isHeli = a => a?.category === 'heli';
// Gemeinsamer Kampfeinsatz: f(flug, mitflieger, muster)
const joint = f => combat((s, a) => (s.mates?.length ? +f(s, s.mates, a) : 0));
const allBack = (s, mates) => returned(s) && mates.every(m => m.ok);
const softTargets = x => (x.ground ?? groundKills(x)) - (x.airdef ?? kill(x, 'airdef'));

export const GROUPS = {
  valor: [tr('Tapferkeit'), tr('Für Leistungen in einem einzelnen Einsatz. Pro Einsatz zählt nur der höchste Orden.')],
  service: [tr('Einsatz und Verdienst'), tr('Für beständige Leistung über viele Flüge hinweg.')],
  campaign: [tr('Feldzüge'), tr('Für Kampfeinsätze auf bestimmten Karten.')],
  foreign: [tr('Verbündete Orden'), tr('Auszeichnungen befreundeter Streitkräfte.')],
  history: [tr('Historische Orden'), tr('Nur mit historischen Mustern zu verdienen. Als Weltkriegsflugzeuge zählen Bf 109, Fw 190, Spitfire, Mosquito, P-47, P-51, TF-51, F4U und I-16.')],
  skill: [tr('Kampf- und Leistungsabzeichen'), tr('Für Abschüsse, Spezialisierung und fliegerisches Können.')],
  rotary: [tr('Hubschrauber'), tr('Nur mit Drehflüglern zu verdienen.')],
  squad: [tr('Staffel-Orden'), tr('Nur für gemeinsame Kampfeinsätze mit Freunden. Ihr müsst dafür zur selben Zeit auf derselben Karte fliegen und unter „Staffel“ verbunden sein.')],
  weekly: [tr('Wochenaufträge'), tr('Jede Woche gibt es drei Befehle für dich und ein Ziel für die ganze Staffel.')],
  coin: ['Challenge Coins', tr('Münzen für besondere Taten. Jede gibt es nur ein einziges Mal. Verdiente Münzen stehen auf der Theke der Staffelkneipe. Drei sind geheim, bis du sie dir verdienst.')],
};

const onMap = (...maps) => combat(s => (maps.includes(s.map) ? 1 : 0));
// Kampfeinsatz in einem Muster dieser Zeit, wahlweise nur auf bestimmten Karten
const historic = (era, value = () => 1, maps = null) => combat((s, a) => (inEra(a, era) && (!maps || maps.includes(s.map)) ? value(s) : 0));

export const AWARDS = [
  // ------------------------------------------------------------ US-Orden in amtlicher Rangfolge
  { id: 'moh', group: 'valor', name: 'Medal of Honor', origin: 'USA', pts: 200, kind: 'valor', device: 'num',
    text: tr('Mindestens 8 Luftsiege in einem Einsatz, oder 30 Fahrzeuge, Panzer und Luftabwehrziele, davon 6 Luftabwehr. Auch posthum.'),
    when: s => airKills(s) >= 8 || (hardTargets(s) >= 30 && kill(s, 'airdef') >= 6),
    art: { ribbon: [['#6fa9d8', 1]], stars: 13, shape: 'moh', metal: 'gold' } },
  { id: 'dsc', group: 'valor', name: 'Air Force Cross', origin: 'USA', pts: 120, kind: 'valor', device: 'olc',
    text: tr('Fliegerass an einem Tag: 5 Luftsiege in einem Einsatz, oder 20 Fahrzeuge, Panzer und Luftabwehrziele, oder 6 Luftabwehrziele. Auch posthum.'),
    when: s => airKills(s) >= 5 || hardTargets(s) >= 20 || kill(s, 'airdef') >= 6,
    art: { ribbon: mirror([C.red, 8], [C.white, 4], [C.brittany, 64]), shape: 'afc', metal: 'bronze' } },
  { id: 'silverstar', group: 'valor', name: 'Silver Star', origin: 'USA', pts: 70, kind: 'valor', device: 'olc',
    text: tr('Rückkehr aus einem Einsatz mit 3 Luftsiegen, oder 12 Fahrzeugen, Panzern und Luftabwehrzielen, oder 4 Luftabwehrzielen.'),
    when: s => returned(s) && (airKills(s) >= 3 || hardTargets(s) >= 12 || kill(s, 'airdef') >= 4),
    art: { ribbon: mirror([C.ultra, 6], [C.white, 3], [C.ultra, 14], [C.white, 14], [C.red, 14]), shape: 'silverstar', metal: 'gold' } },
  { id: 'lom', group: 'service', name: 'Legion of Merit', origin: 'USA', pts: 60, kind: 'sum', every: 50, unit: tr('Kampfeinsätze mit Rückkehr'), device: 'olc',
    text: tr('Je 50 Kampfeinsätze mit Rückkehr.'), of: combat(s => (returned(s) ? 1 : 0)),
    art: { ribbon: mirror([C.white, 4], [C.crimson, 80]), shape: 'lom', metal: 'gold' } },
  { id: 'dfc', group: 'valor', name: 'Distinguished Flying Cross', origin: 'USA', pts: 45, kind: 'valor', device: 'olc',
    text: tr('Rückkehr aus einem Einsatz mit 2 Luftsiegen, oder 8 Fahrzeugen, Panzern und Luftabwehrzielen, oder eine Notlandung nach mindestens einem Abschuss.'),
    when: s => returned(s) && (airKills(s) >= 2 || hardTargets(s) >= 8 || (s.result === 'emergency' && allKills(s) >= 1)),
    art: { ribbon: mirror([C.ultra, 6], [C.white, 9], [C.ultra, 22], [C.white, 3], [C.red, 6]), shape: 'dfcus', metal: 'bronze' } },
  { id: 'bronzestar', group: 'valor', name: 'Bronze Star Medal', origin: tr('USA, Kriterium frei interpretiert'), pts: 25, kind: 'valor', device: 'olc',
    text: tr('Rückkehr aus einem Einsatz mit 5 Fahrzeugen, Panzern und Luftabwehrzielen, oder 1 Luftsieg und 3 Bodenzielen.'),
    when: s => returned(s) && (hardTargets(s) >= 5 || (airKills(s) >= 1 && groundKills(s) >= 3)),
    art: { ribbon: mirror([C.white, 2], [C.scarlet, 36], [C.white, 2], [C.ultra, 8]), shape: 'bronzestar', metal: 'bronze' } },
  { id: 'purpleheart', group: 'service', name: 'Purple Heart', origin: 'USA', pts: 15, kind: 'each', device: 'olc',
    text: tr('Im Kampfeinsatz abgeschossen oder gefallen.'),
    when: s => isCombat(s) && (s.result === 'shot' || s.result === 'kia'),
    art: { ribbon: mirror([C.white, 8], [C.purple, 72]), shape: 'heart', metal: 'gold' } },
  { id: 'msm', group: 'service', name: 'Meritorious Service Medal', origin: 'USA', pts: 40, kind: 'sum', every: 100, unit: tr('Flugstunden'), device: 'olc',
    text: tr('Je 100 Flugstunden.'), of: hours,
    art: { ribbon: mirror([C.crimson, 8], [C.white, 16], [C.crimson, 40]), shape: 'msm', metal: 'bronze' } },
  { id: 'airmedal', group: 'service', name: 'Air Medal', origin: 'USA', pts: 25, kind: 'sum', every: 10, unit: tr('Kampfeinsätze'), device: 'olc',
    text: tr('Je 10 Kampfeinsätze.'), of: combat(() => 1),
    art: { ribbon: mirror([C.ultra, 8], [C.orange, 16], [C.ultra, 40]), shape: 'compass', metal: 'bronze' } },
  { id: 'aam', group: 'service', name: 'Aerial Achievement Medal', origin: 'USA', pts: 15, kind: 'sum', every: 20, unit: tr('Flüge'), device: 'olc',
    text: tr('Je 20 Flüge, Training zählt mit.'), of: () => 1,
    art: { ribbon: mirror([C.ultra, 12], [C.yellow, 8], [C.red, 8], [C.bluebird, 32]), shape: 'round', scene: 'aerial', metal: 'bronze' } },
  { id: 'jointcom', group: 'service', name: 'Joint Service Commendation', origin: 'USA', pts: 20, kind: 'sum', every: 5, unit: tr('Swing-Role-Einsätze'), device: 'olc',
    text: tr('Je 5 Einsätze, in denen du Luft- und Bodenziele bekämpft hast.'), of: combat(s => (airKills(s) && groundKills(s) ? 1 : 0)),
    art: { ribbon: mirror([C.green, 14], [C.white, 4], [C.green, 8], [C.white, 4], [C.bluebird, 28]), shape: 'jscm', metal: 'gold' } },
  { id: 'afcm', group: 'service', name: 'Air Force Commendation', origin: 'USA', pts: 20, kind: 'sum', every: 15, unit: tr('erfolgreiche Einsätze'), device: 'olc',
    text: tr('Je 15 Einsätze mit mindestens einem zerstörten Ziel und Rückkehr.'), of: combat(s => (returned(s) && allKills(s) ? 1 : 0)),
    art: { ribbon: mirror([C.ultra, 5], [C.yellow, 13], [C.ultra, 4], [C.yellow, 14], [C.ultra, 16]), shape: 'afcm', metal: 'bronze' } },
  { id: 'safety', group: 'service', name: 'Flight Safety Award', origin: tr('Inspiriert von US/NATO-Flugsicherheit'), pts: 20, kind: 'streak', every: 15, unit: tr('sichere Flüge in Folge'), device: 'star',
    text: tr('Je 15 Flüge in Folge mit sicherer Landung.'), ok: s => s.result === 'safe',
    art: { ribbon: mirror([C.green, 18], [C.yellow, 5], [C.white, 42]), shape: 'round', scene: 'safety', metal: 'silver' } },
  { id: 'humanitarian', group: 'service', name: 'Humanitarian Service Medal', origin: 'USA', pts: 20, kind: 'sum', every: 10, unit: tr('Transport-/CSAR-Flüge'), device: 'star',
    text: tr('Je 10 Transport-, CSAR- oder MEDEVAC-Flüge mit Rückkehr, auch im Flugzeug.'), of: s => (returned(s) && (s.type === 'csar' || s.type === 'transport') ? 1 : 0),
    art: { ribbon: mirror([C.purple, 9], [C.white, 4], [C.bluebird, 17], [C.white, 4], [C.flag, 20]), shape: 'round', scene: 'hand', metal: 'bronze' } },

  // ------------------------------------------------------------ Feldzüge
  { id: 'gulf', group: 'campaign', name: 'Southwest Asia Service Medal', origin: 'USA', pts: 20, kind: 'sum', every: 10, unit: tr('Einsätze am Persischen Golf'), device: 'star',
    text: tr('Je 10 Kampfeinsätze auf der Karte Persischer Golf.'), of: onMap('Persischer Golf'),
    art: { ribbon: mirror([C.black, 4], [C.chamois, 8], [C.flag, 4], [C.white, 2], [C.scarlet, 4], [C.chamois, 8], [C.green, 6], [C.chamois, 6], [C.black, 4]), shape: 'round', scene: 'gulf', metal: 'bronze' } },
  { id: 'afghanistan', group: 'campaign', name: 'Afghanistan Campaign Medal', origin: 'USA', pts: 20, kind: 'sum', every: 10, unit: tr('Einsätze in Afghanistan'), device: 'star',
    text: tr('Je 10 Kampfeinsätze auf der Karte Afghanistan.'), of: onMap('Afghanistan'),
    art: { ribbon: mirror([C.green, 4], [C.scarlet, 12], [C.black, 11], [C.white, 8], [C.red, 4], [C.white, 3], [C.flag, 4]), shape: 'round', scene: 'afghanistan', metal: 'bronze' } },
  { id: 'iraq', group: 'campaign', name: 'Iraq Campaign Medal', origin: 'USA', pts: 20, kind: 'sum', every: 10, unit: tr('Einsätze im Irak'), device: 'star',
    text: tr('Je 10 Kampfeinsätze auf der Karte Irak.'), of: onMap('Irak'),
    art: { ribbon: mirror([C.scarlet, 10], [C.white, 4], [C.green, 2], [C.white, 4], [C.black, 10], [C.chamois, 28]), shape: 'round', scene: 'iraq', metal: 'bronze' } },
  { id: 'kaukasus', group: 'campaign', name: tr('Kaukasus-Medaille'), origin: tr('Eigener Entwurf'), pts: 15, kind: 'sum', every: 10, unit: tr('Einsätze im Kaukasus'), device: 'star',
    text: tr('Je 10 Kampfeinsätze auf der Karte Kaukasus.'), of: onMap('Kaukasus'),
    art: { ribbon: mirror(['#2f5d3a', 12], [C.white, 5], ['#7d8c94', 10], [C.white, 5], ['#2f5d3a', 6], ['#a5282b', 8]), shape: 'round', scene: 'kaukasus', metal: 'silver' } },
  { id: 'levante', group: 'campaign', name: tr('Levante-Medaille'), origin: tr('Eigener Entwurf'), pts: 15, kind: 'sum', every: 10, unit: tr('Einsätze über Syrien und Sinai'), device: 'star',
    text: tr('Je 10 Kampfeinsätze auf den Karten Syrien und Sinai.'), of: onMap('Syrien', 'Sinai'),
    art: { ribbon: mirror(['#c79a5b', 18], ['#7c2f22', 5], ['#e3cfa4', 12], ['#2f6e8a', 14]), shape: 'round', scene: 'levante', metal: 'gold' } },
  { id: 'polar', group: 'campaign', name: tr('Polarkreis-Medaille'), origin: tr('Eigener Entwurf'), pts: 15, kind: 'sum', every: 10, unit: tr('Einsätze über Kola'), device: 'star',
    text: tr('Je 10 Kampfeinsätze auf der Karte Kola.'), of: onMap('Kola'),
    art: { ribbon: mirror([C.white, 12], ['#8fc1d8', 8], ['#1d3f66', 14], ['#4fae93', 6], ['#1d3f66', 8]), shape: 'round', scene: 'polar', metal: 'silver' } },
  { id: 'coldwar', group: 'campaign', name: tr('Medaille Kalter Krieg'), origin: tr('Eigener Entwurf'), pts: 15, kind: 'sum', every: 10, unit: tr('Einsätze über Deutschland'), device: 'star',
    text: tr('Je 10 Kampfeinsätze auf der Karte Deutschland (Kalter Krieg).'), of: onMap('Deutschland (Kalter Krieg)'),
    art: { ribbon: [['#2b4f91', 26], [C.white, 4], ['#6d7378', 9], [C.black, 4], ['#6d7378', 9], [C.white, 4], ['#a5282b', 26]], shape: 'round', scene: 'coldwar', metal: 'bronze' } },
  { id: 'campaign', group: 'campaign', name: tr('Feldzugsmedaille'), origin: tr('Eigener Entwurf nach US Campaign Medals'), pts: 20, kind: 'group', every: 5, unit: tr('Kampfeinsätze'), device: 'star',
    by: s => (isCombat(s) ? s.map : ''), text: tr('Für jede Karte, auf der du 5 Kampfeinsätze geflogen bist.'), of: () => 1,
    art: { ribbon: mirror([C.chamois, 16], ['#4c6b45', 8], [C.red, 4], [C.chamois, 32]), shape: 'round', scene: 'globe', metal: 'bronze' } },

  // ------------------------------------------------------------ Verbündete und historische Orden
  { id: 'nato', group: 'foreign', name: tr('NATO-Medaille'), origin: tr('NATO, Band der Jugoslawien-Einsätze'), pts: 25, kind: 'sum', every: 25, unit: tr('Kampfeinsätze'), device: 'num',
    text: tr('Je 25 Kampfeinsätze.'), of: combat(() => 1),
    art: { ribbon: mirror([C.nato, 10], [C.white, 4], [C.nato, 6], [C.white, 4], [C.nato, 40]), shape: 'round', scene: 'nato', metal: 'bronze' } },
  { id: 'ehrenkreuz', group: 'foreign', name: tr('Ehrenkreuz der Bundeswehr'), origin: tr('Deutschland'), pts: 40, kind: 'sum', every: 5, unit: tr('herausragende Einsätze'), device: 'num',
    text: tr('Je 5 Einsätze mit mindestens 10 zerstörten Zielen und Rückkehr.'), of: combat(s => (returned(s) && allKills(s) >= 10 ? 1 : 0)),
    art: { ribbon: [[C.black, 1], [C.red, 1], [C.gold, 1]], shape: 'bwcross', metal: 'gold' } },
  { id: 'bweinsatz', group: 'foreign', name: tr('Einsatzmedaille der Bundeswehr'), origin: tr('Deutschland'), pts: 25, kind: 'sum', every: 30, unit: tr('Einsatzstunden'), device: 'num',
    text: tr('Je 30 Flugstunden im Kampfeinsatz.'), of: combat(hours),
    art: { ribbon: mirror([C.black, 5], ['#d3222a', 5], [C.gold, 5], ['#a3202b', 45]), shape: 'round', scene: 'adler', metal: 'gold' } },
  { id: 'dfcuk', group: 'foreign', name: 'Distinguished Flying Cross (UK)', origin: tr('Großbritannien'), pts: 40, kind: 'sum', every: 3, unit: tr('Einsätze mit Mehrfachabschuss'), device: 'num',
    text: tr('Je 3 Einsätze mit mindestens 2 Luftsiegen.'), of: combat(s => (airKills(s) >= 2 ? 1 : 0)),
    art: { diag: [C.white, '#5d3a8c'], shape: 'dfcuk', metal: 'silver' } },

  // ------------------------------------------------------------ Historische Orden (nur mit Mustern der jeweiligen Zeit)
  { id: 'pourlemerite', group: 'history', name: 'Pour le Mérite', origin: tr('Preußen, historisch („Blauer Max“)'), pts: 60, kind: 'sum', every: 20, unit: tr('Luftsiege'), device: 'num',
    text: tr('Je 20 Luftsiege mit Weltkriegsflugzeugen. Verliehen wurde er nur bis 1918, hier steht er allen Propellerjägern offen.'), of: historic('ww2', airKills),
    art: { ribbon: mirror([C.black, 3], [C.silver, 8], [C.black, 66]), shape: 'maltese', metal: 'gold' } },
  { id: 'croix', group: 'history', name: 'Croix de Guerre 1939–1945', origin: tr('Frankreich, historisch'), pts: 30, kind: 'sum', every: 50, unit: tr('zerstörte Ziele'), device: 'star',
    text: tr('Je 50 zerstörte Ziele aller Art mit Weltkriegsflugzeugen.'), of: historic('ww2', allKills),
    art: { ribbon: mirror([C.red, 24], ['#3b7048', 5], [C.red, 5], ['#3b7048', 5], [C.red, 5]), shape: 'croix', metal: 'bronze' } },
  { id: 'patriotic', group: 'history', name: tr('Orden des Vaterländischen Krieges'), origin: tr('Sowjetunion, Kriterium frei interpretiert'), pts: 20, kind: 'sum', every: 5, unit: tr('Luftsiege in der I-16'), device: 'num',
    text: tr('Je 5 Luftsiege in der I-16.'), of: combat((s, a) => (/^I-16/i.test(a?.type || '') ? airKills(s) : 0)),
    art: { ribbon: mirror(['#7a1626', 34], ['#d0303a', 20]), shape: 'patriotic', metal: 'gold' } },
  { id: 'dogfight', group: 'history', name: tr('Meister des Kurvenkampfs'), origin: tr('Eigener Entwurf'), pts: 20, kind: 'sum', every: 5, unit: tr('Luftsiege mit Weltkriegsflugzeugen'), device: 'num',
    text: tr('Je 5 Luftsiege mit Weltkriegsflugzeugen.'), of: historic('ww2', airKills),
    art: { ribbon: mirror(['#3a7fb5', 14], [C.white, 5], ['#3a7fb5', 14], [C.gold, 22]), shape: 'dogfight', metal: 'gold' } },
  { id: 'aircrew', group: 'history', name: 'Air Crew Europe Star', origin: tr('Großbritannien, Zweiter Weltkrieg'), pts: 15, kind: 'sum', every: 10, unit: tr('Einsätze mit Spitfire oder Mosquito'), device: 'num',
    text: tr('Je 10 Kampfeinsätze mit Spitfire oder Mosquito.'), of: combat((s, a) => (/^(Spitfire|Mosquito|Hurricane|Typhoon|Tempest|Lancaster)/i.test(a?.type || '') ? 1 : 0)),
    art: { ribbon: mirror([C.black, 8], [C.yellow, 8], ['#9cc4e4', 56]), shape: 'aircrew', metal: 'bronze' } },
  { id: 'europe', group: 'history', name: 'European Campaign Medal', origin: tr('USA, Zweiter Weltkrieg'), pts: 20, kind: 'sum', every: 10, unit: tr('Einsätze über Normandie und Kanal'), device: 'star',
    text: tr('Je 10 Kampfeinsätze mit Weltkriegsflugzeugen auf den Karten Normandie 2.0 und Ärmelkanal.'), of: historic('ww2', () => 1, ['Normandie 2.0', 'Ärmelkanal']),
    art: { ribbon: [[C.brown, 12], [C.green, 4], [C.white, 4], [C.scarlet, 4], [C.green, 16], [C.flag, 2.7], [C.white, 2.7], [C.scarlet, 2.6], [C.green, 16], [C.white, 4], [C.black, 4], [C.white, 4], [C.brown, 12]], shape: 'round', scene: 'europe', metal: 'bronze' } },
  { id: 'pacific', group: 'history', name: 'Asiatic-Pacific Campaign Medal', origin: tr('USA, Zweiter Weltkrieg'), pts: 20, kind: 'sum', every: 10, unit: tr('Einsätze im Pazifik'), device: 'star',
    text: tr('Je 10 Kampfeinsätze mit Weltkriegsflugzeugen auf der Karte Marianen (WWII).'), of: historic('ww2', () => 1, ['Marianen (WWII)']),
    art: { ribbon: [[C.yellow, 12], [C.white, 4], [C.scarlet, 4], [C.white, 4], [C.yellow, 16], [C.flag, 2.7], [C.white, 2.7], [C.scarlet, 2.6], [C.yellow, 16], [C.white, 4], [C.scarlet, 4], [C.white, 4], [C.yellow, 12]], shape: 'round', scene: 'pacific', metal: 'bronze' } },
  { id: 'victory', group: 'history', name: 'World War II Victory Medal', origin: tr('USA, Zweiter Weltkrieg'), pts: 15, kind: 'sum', every: 25, unit: tr('Einsätze mit Weltkriegsflugzeugen'), device: 'star',
    text: tr('Je 25 Kampfeinsätze mit Weltkriegsflugzeugen, auf jeder Karte.'), of: historic('ww2'),
    art: { ribbon: mirror(['#5b2784', 3], ['#27408f', 3], ['#2c7a47', 3], ['#e8b931', 4], ['#e07a2a', 3], ['#e8b931', 3], ['#2c7a47', 3], ['#27408f', 3], [C.white, 1.5], [C.red, 36]), shape: 'round', scene: 'victory', metal: 'bronze' } },
  { id: 'korea', group: 'history', name: 'Korean Service Medal', origin: tr('USA, Koreakrieg'), pts: 20, kind: 'sum', every: 10, unit: tr('Einsätze mit Sabre oder MiG-15'), device: 'star',
    text: tr('Je 10 Kampfeinsätze mit F-86F Sabre oder MiG-15bis.'), of: historic('korea'),
    art: { ribbon: mirror([C.white, 2], ['#5b97cb', 38], [C.white, 8]), shape: 'round', scene: 'korea', metal: 'bronze' } },
  { id: 'vietnam', group: 'history', name: 'Vietnam Service Medal', origin: tr('USA, Vietnamkrieg'), pts: 20, kind: 'sum', every: 10, unit: tr('Einsätze mit Vietnam-Mustern'), device: 'star',
    text: tr('Je 10 Kampfeinsätze mit F-4E, A-4E, A-7E, F-5E, F-8E, OV-10A oder UH-1H.'), of: historic('vietnam'),
    art: { ribbon: mirror(['#3b7048', 8], [C.yellow, 24], [C.red, 4], [C.yellow, 5], [C.red, 4]), shape: 'round', scene: 'vietnam', metal: 'bronze' } },
  { id: 'southatlantic', group: 'history', name: 'South Atlantic Medal', origin: tr('Großbritannien, 1982'), pts: 20, kind: 'sum', every: 10, unit: tr('Einsätze im Südatlantik'), device: 'num',
    text: tr('Je 10 Kampfeinsätze auf der Karte Südatlantik mit Mustern des Falklandkriegs: Harrier, Skyhawk, Mirage, MB-339, Huey, Chinook, Gazelle oder Hercules.'), of: historic('falklands', () => 1, ['Südatlantik']),
    art: { ribbon: mirror(['#3f6fb0', 12], ['#8fb0d6', 6], [C.white, 12], ['#3f9a83', 28]), shape: 'round', scene: 'queen', metal: 'silver' } },

  // ------------------------------------------------------------ Kampf- und Leistungsabzeichen
  { id: 'wings', group: 'skill', name: tr('Flugstunden-Abzeichen'), origin: tr('Inspiriert von Pilot Wings'), pts: 15, kind: 'sum', every: 25, unit: tr('Flugstunden'),
    text: tr('Je 25 Flugstunden.'), of: hours, art: { badge: 'pilot', metal: 'silver' } },
  { id: 'ace', group: 'skill', name: tr('Fliegerass'), origin: tr('Internationale Tradition'), pts: 40, kind: 'sum', every: 5, unit: tr('Luftsiege'), device: 'num',
    text: tr('Je 5 Luftsiege.'), of: combat(airKills), art: { ribbon: mirror([C.black, 14], [C.gold, 3], ['#9c1f2b', 26], [C.gold, 3], [C.black, 8]), shape: 'ace', metal: 'gold' } },
  { id: 'helihunter', group: 'skill', name: tr('Hubschrauberjäger'), origin: tr('Eigener Entwurf'), pts: 20, kind: 'sum', every: 5, unit: tr('Hubschrauber'), device: 'num',
    text: tr('Je 5 abgeschossene Hubschrauber.'), of: combat(s => kill(s, 'heli')), art: { ribbon: mirror(['#7a4a20', 12], ['#e08a2e', 10], ['#7a4a20', 6], [C.silver, 10]), shape: 'helihunter', metal: 'bronze' } },
  { id: 'weasel', group: 'skill', name: 'Wild Weasel', origin: tr('Inspiriert von USAF-SEAD-Staffeln'), pts: 30, kind: 'sum', every: 10, unit: tr('Luftabwehrziele'), device: 'num',
    text: tr('Je 10 zerstörte SAM- oder AAA-Stellungen.'), of: combat(s => kill(s, 'airdef')), art: { ribbon: mirror([C.black, 12], [C.yellow, 6], [C.black, 6], [C.yellow, 6], ['#1f5a38', 14]), shape: 'weasel', metal: 'gold' } },
  { id: 'tankkiller', group: 'skill', name: 'Tank Killer', origin: tr('Eigener Entwurf'), pts: 25, kind: 'sum', every: 20, unit: tr('Panzer'), device: 'num',
    text: tr('Je 20 zerstörte Panzer.'), of: combat(s => kill(s, 'tank')), art: { ribbon: mirror(['#33502f', 16], [C.chamois, 6], [C.black, 8], [C.chamois, 6], ['#33502f', 14]), shape: 'tankkiller', metal: 'steel' } },
  { id: 'cas', group: 'skill', name: 'Close Air Support', origin: tr('Eigener Entwurf'), pts: 25, kind: 'sum', every: 50, unit: tr('Bodenziele'), device: 'num',
    text: tr('Je 50 Bodenziele: Panzer, Fahrzeuge, Luftabwehr und Infanterie.'), of: combat(groundKills), art: { ribbon: mirror(['#6b4a2c', 10], ['#4f5f38', 14], [C.chamois, 5], ['#9c1f2b', 12]), shape: 'cas', metal: 'bronze' } },
  { id: 'maritime', group: 'skill', name: 'Maritime Strike', origin: tr('Eigener Entwurf'), pts: 25, kind: 'sum', every: 5, unit: tr('Schiffe'), device: 'num',
    text: tr('Je 5 versenkte Schiffe.'), of: combat(s => kill(s, 'ship')), art: { ribbon: mirror(['#16294f', 20], [C.white, 4], ['#4f8fc0', 8], [C.white, 4], ['#16294f', 10]), shape: 'maritime', metal: 'gold' } },
  { id: 'strike', group: 'skill', name: 'Precision Strike', origin: tr('Eigener Entwurf'), pts: 20, kind: 'sum', every: 10, unit: tr('Gebäude'), device: 'num',
    text: tr('Je 10 zerstörte Gebäude.'), of: combat(s => kill(s, 'building')), art: { ribbon: mirror(['#8c959c', 14], [C.white, 4], ['#9c1f2b', 8], [C.white, 4], ['#3b4349', 18]), shape: 'strike', metal: 'silver' } },
  { id: 'night', group: 'skill', name: 'Night Owl', origin: tr('Eigener Entwurf'), pts: 20, kind: 'sum', every: 10, unit: tr('Nachtflüge'), device: 'num',
    text: tr('Je 10 Nachtflüge.'), of: s => (s.night ? 1 : 0), art: { ribbon: mirror(['#171a3c', 22], [C.silver, 3], ['#3b3f7c', 10], ['#e6d9a0', 6]), shape: 'night', metal: 'silver' } },
  { id: 'tailhook', group: 'skill', name: 'Carrier Qualification', origin: tr('Inspiriert von der US Navy'), pts: 20, kind: 'sum', every: 10, unit: tr('Trägerlandungen'),
    text: tr('Je 10 Trägerlandungen.'), of: s => s.traps || 0, art: { badge: 'tailhook', metal: 'gold' } },
  { id: 'centurion', group: 'skill', name: 'Centurion', origin: tr('US Navy (100 Trägerlandungen)'), pts: 60, kind: 'sum', every: 100, unit: tr('Trägerlandungen'), device: 'num',
    text: tr('Je 100 Trägerlandungen.'), of: s => s.traps || 0, art: { ribbon: mirror([C.gold, 10], ['#5a1420', 22], [C.gold, 4], ['#5a1420', 10]), shape: 'centurion', metal: 'gold' } },
  { id: 'typerating', group: 'skill', name: tr('Musterberechtigung'), origin: tr('Inspiriert von Type Ratings'), pts: 15, kind: 'group', every: 10, unit: tr('Flugstunden'), by: (s, a) => a?.type || '',
    text: tr('Für jedes Muster mit 10 Flugstunden.'), of: hours, art: { badge: 'typerating', metal: 'silver' } },
  { id: 'veteran', group: 'skill', name: tr('Kampfveteran'), origin: tr('Eigener Entwurf'), pts: 50, kind: 'sum', every: 100, unit: tr('Kampfeinsätze'), device: 'num',
    text: tr('Je 100 Kampfeinsätze.'), of: combat(() => 1), art: { ribbon: mirror(['#2f5d3a', 12], [C.silver, 4], [C.black, 14], [C.silver, 4], ['#9c1f2b', 16]), shape: 'veteran', metal: 'gold' } },
  { id: 'escort', group: 'skill', name: tr('Schutzengel'), origin: tr('Eigener Entwurf'), pts: 20, kind: 'sum', every: 5, unit: tr('Begleitschutzeinsätze'), device: 'num',
    text: tr('Je 5 Einsätze als Begleitschutz mit Rückkehr.'), of: combat(s => (s.type === 'escort' && returned(s) ? 1 : 0)), art: { ribbon: mirror([C.silver, 14], ['#16294f', 12], [C.gold, 4], ['#16294f', 20]), shape: 'escort', metal: 'silver' } },
  { id: 'intercept', group: 'skill', name: tr('Abfangjäger'), origin: tr('Eigener Entwurf'), pts: 20, kind: 'sum', every: 5, unit: tr('erfolgreiche Abfangeinsätze'), device: 'num',
    text: tr('Je 5 Abfangeinsätze mit mindestens einem Luftsieg.'), of: combat(s => (s.type === 'intercept' && airKills(s) ? 1 : 0)), art: { ribbon: mirror(['#9c1f2b', 14], [C.silver, 8], ['#9c1f2b', 6], [C.yellow, 12]), shape: 'intercept', metal: 'silver' } },
  { id: 'airbridge', group: 'skill', name: tr('Luftbrücke'), origin: tr('Eigener Entwurf'), pts: 20, kind: 'sum', every: 10, unit: tr('Transportflüge im Flugzeug'), device: 'num',
    text: tr('Je 10 Transportflüge im Flugzeug mit Rückkehr.'), of: (s, a) => (s.type === 'transport' && returned(s) && !isHeli(a) ? 1 : 0), art: { ribbon: mirror(['#3a7fb5', 16], [C.white, 8], ['#8c959c', 10], [C.white, 12]), shape: 'airbridge', metal: 'silver' } },
  { id: 'recon', group: 'skill', name: tr('Adlerauge'), origin: tr('Eigener Entwurf'), pts: 20, kind: 'sum', every: 5, unit: tr('Aufklärungsflüge'),
    text: tr('Je 5 Aufklärungsflüge mit Rückkehr.'), of: s => (s.type === 'recon' && returned(s) ? 1 : 0), art: { badge: 'recon', metal: 'gold' } },
  { id: 'landing', group: 'skill', name: tr('Landemeister'), origin: tr('Eigener Entwurf'), pts: 15, kind: 'sum', every: 50, unit: tr('Landungen'),
    text: tr('Je 50 Landungen, Training zählt mit.'), of: s => s.landings || 0, art: { badge: 'landing', metal: 'bronze' } },
  { id: 'longrange', group: 'skill', name: tr('Langstreckenflug'), origin: tr('Eigener Entwurf'), pts: 10, kind: 'each', device: 'num',
    text: tr('Ein Flug von mindestens 3 Stunden mit sicherer Landung.'), when: s => s.minutes >= 180 && s.result === 'safe', art: { ribbon: mirror(['#7db6db', 16], [C.white, 6], ['#1f5c92', 12], [C.gold, 8]), shape: 'longrange', metal: 'silver' } },
  { id: 'caterpillar', group: 'skill', name: 'Caterpillar Club', origin: tr('Seit 1922, für Rettung per Fallschirm'), pts: 5, kind: 'each',
    text: tr('Abgeschossen und per Schleudersitz oder Fallschirm überlebt. Nicht im Hubschrauber, außer in der Ka-50.'),
    when: (s, a) => s.result === 'shot' && (!isHeli(a) || hasEjectionSeat(a)), art: { badge: 'caterpillar', metal: 'gold' } },

  // ------------------------------------------------------------ Hubschrauber
  { id: 'aviator', group: 'rotary', name: 'Army Aviator Badge', origin: tr('Inspiriert von der US Army'), pts: 15, kind: 'sum', every: 25, unit: tr('Hubschrauberstunden'),
    text: tr('Je 25 Flugstunden im Hubschrauber.'), of: (s, a) => (isHeli(a) ? hours(s) : 0), art: { badge: 'aviator', metal: 'bronze' } },
  { id: 'stmichael', group: 'rotary', name: 'Order of Saint Michael', origin: tr('Inspiriert von der US Army Aviation'), pts: 35, kind: 'sum', every: 50, unit: tr('Bodenziele im Hubschrauber'), device: 'num',
    text: tr('Je 50 Bodenziele im Hubschrauber.'), of: combat((s, a) => (isHeli(a) ? groundKills(s) : 0)),
    art: { ribbon: mirror(['#2b4f91', 34], [C.gold, 20]), shape: 'round', scene: 'michael', metal: 'gold' } },
  { id: 'rotaryace', group: 'rotary', name: tr('Luftsieg im Hubschrauber'), origin: tr('Eigener Entwurf'), pts: 20, kind: 'sum', every: 1, unit: tr('Luftsieg im Hubschrauber'), device: 'num',
    text: tr('Je 1 Luftsieg im Hubschrauber.'), of: combat((s, a) => (isHeli(a) ? airKills(s) : 0)), art: { ribbon: mirror(['#9c1f2b', 18], [C.black, 5], [C.silver, 5], [C.black, 12]), shape: 'rotaryace', metal: 'gold' } },
  { id: 'helitank', group: 'rotary', name: tr('Panzerjäger im Hubschrauber'), origin: tr('Eigener Entwurf'), pts: 25, kind: 'sum', every: 15, unit: tr('Panzer im Hubschrauber'), device: 'num',
    text: tr('Je 15 zerstörte Panzer im Hubschrauber.'), of: combat((s, a) => (isHeli(a) ? kill(s, 'tank') : 0)), art: { ribbon: mirror(['#5b4320', 16], [C.gold, 5], ['#33502f', 14], [C.silver, 10]), shape: 'helitank', metal: 'bronze' } },
  { id: 'nightrotor', group: 'rotary', name: tr('Nachtjäger im Drehflügler'), origin: tr('Eigener Entwurf'), pts: 20, kind: 'sum', every: 5, unit: tr('Nachteinsätze im Hubschrauber'), device: 'num',
    text: tr('Je 5 Kampfeinsätze bei Nacht im Hubschrauber mit Rückkehr.'), of: combat((s, a) => (isHeli(a) && s.night && returned(s) ? 1 : 0)), art: { ribbon: mirror(['#171a3c', 16], ['#8c959c', 5], [C.black, 12], ['#dfe3ea', 6]), shape: 'nightrotor', metal: 'steel' } },
  { id: 'wingeds', group: 'rotary', name: tr('Rettungsflieger'), origin: tr('Inspiriert vom Winged-S Rescue Award'), pts: 20, kind: 'sum', every: 5, unit: tr('CSAR-/Transportflüge'), device: 'num',
    text: tr('Je 5 CSAR-, MEDEVAC- oder Transportflüge im Hubschrauber mit Rückkehr.'), of: (s, a) => (isHeli(a) && returned(s) && (s.type === 'csar' || s.type === 'transport') ? 1 : 0),
    art: { ribbon: mirror([C.white, 10], ['#c65f1d', 18], [C.white, 4], ['#1f5c92', 14]), shape: 'rescue', metal: 'gold' } },
  { id: 'brokenwing', group: 'rotary', name: 'Broken Wing Award', origin: 'US Army', pts: 20, kind: 'each',
    text: tr('Eine gemeisterte Notlandung im Hubschrauber.'), when: (s, a) => s.result === 'emergency' && isHeli(a), art: { badge: 'brokenwing', metal: 'silver' } },

  // ------------------------------------------------------------ Staffel
  { id: 'staffelkreuz', group: 'squad', name: tr('Großes Staffelkreuz'), origin: tr('Eigener Entwurf'), pts: 100, kind: 'sum', every: 50, unit: tr('gemeinsame Einsätze mit Heimkehr'), device: 'num',
    text: tr('Je 50 gemeinsame Kampfeinsätze, aus denen alle zurückkehren.'), of: joint(allBack), art: { ribbon: mirror([C.gold, 6], ['#6b1a20', 26], [C.gold, 4], [C.white, 8], [C.black, 10]), shape: 'staffelkreuz', metal: 'gold' } },
  { id: 'treue', group: 'squad', name: tr('Treue zur Staffel'), origin: tr('Eigener Entwurf'), pts: 35, kind: 'sum', every: 25, unit: tr('gemeinsame Flugstunden'), device: 'num',
    text: tr('Je 25 Flugstunden in gemeinsamen Kampfeinsätzen.'), of: joint(hours), art: { ribbon: mirror(['#16294f', 20], [C.gold, 5], ['#16294f', 7], [C.white, 12]), shape: 'treue', metal: 'gold' } },
  { id: 'waffenbrueder', group: 'squad', name: tr('Waffenbrüder'), origin: tr('Eigener Entwurf'), pts: 20, kind: 'sum', every: 3, unit: tr('Einsätze mit Luftsiegen von allen'), device: 'num',
    text: tr('Je 3 gemeinsame Einsätze, in denen jeder mindestens einen Luftsieg erringt.'), of: joint((s, m) => airKills(s) > 0 && m.every(x => x.air > 0)), art: { ribbon: mirror(['#9c1f2b', 18], [C.black, 8], [C.silver, 6], [C.black, 10]), shape: 'waffenbrueder', metal: 'silver' } },
  { id: 'schirm', group: 'squad', name: tr('Schutzschirm'), origin: tr('Eigener Entwurf'), pts: 20, kind: 'sum', every: 3, unit: tr('Einsätze mit geteilter Arbeit'), device: 'num',
    text: tr('Je 3 gemeinsame Einsätze, in denen einer die Luftabwehr ausschaltet und ein anderer die übrigen Bodenziele trifft.'), of: joint((s, m) => (kill(s, 'airdef') && m.some(x => softTargets(x) > 0)) || (softTargets(s) > 0 && m.some(x => x.airdef > 0))),
    art: { ribbon: mirror(['#2c4a2f', 16], ['#69a37a', 5], ['#10271c', 12], [C.gold, 10]), shape: 'schirm', metal: 'gold' } },
  { id: 'hammer', group: 'squad', name: tr('Hammer und Amboss'), origin: tr('Eigener Entwurf'), pts: 20, kind: 'sum', every: 3, unit: tr('Einsätze mit 5 Bodenzielen von allen'), device: 'num',
    text: tr('Je 3 gemeinsame Einsätze, in denen jeder mindestens 5 Bodenziele zerstört.'), of: joint((s, m) => groundKills(s) >= 5 && m.every(x => x.ground >= 5)), art: { ribbon: mirror(['#4a4f55', 14], ['#b9782c', 10], ['#1b1d20', 12], ['#b9782c', 6]), shape: 'hammer', metal: 'bronze' } },
  { id: 'verbund', group: 'squad', name: tr('Verbundene Waffen'), origin: tr('Eigener Entwurf'), pts: 20, kind: 'sum', every: 3, unit: tr('Einsätze von Flugzeug und Hubschrauber'), device: 'num',
    text: tr('Je 3 gemeinsame Einsätze, in denen einer ein Flugzeug und ein anderer einen Hubschrauber fliegt.'), of: joint((s, m, a) => m.some(x => x.heli !== isHeli(a))), art: { ribbon: mirror(['#3a7fb5', 17], [C.white, 4], ['#5a6040', 17], [C.gold, 5]), shape: 'verbund', metal: 'silver' } },
  { id: 'heimkehr', group: 'squad', name: tr('Keiner bleibt zurück'), origin: tr('Eigener Entwurf'), pts: 20, kind: 'streak', every: 5, unit: tr('gemeinsame Einsätze in Folge mit Heimkehr'), device: 'num', only: joint(() => true), ok: s => allBack(s, s.mates),
    text: tr('Je 5 gemeinsame Einsätze in Folge, aus denen alle zurückkehren.'), art: { ribbon: mirror(['#3a2b52', 14], ['#b9693f', 8], ['#ecc277', 10], ['#1a1e2c', 10]), shape: 'heimkehr', metal: 'gold' } },
  { id: 'rotte', group: 'squad', name: tr('Rottenflieger'), origin: tr('Eigener Entwurf'), pts: 20, kind: 'sum', every: 10, unit: tr('gemeinsame Kampfeinsätze'), device: 'num',
    text: tr('Je 10 gemeinsame Kampfeinsätze.'), of: joint(() => true), art: { ribbon: mirror(['#1f5c92', 22], [C.white, 5], [C.silver, 8], ['#16294f', 12]), shape: 'rotte', metal: 'silver' } },
  { id: 'nachtwache', group: 'squad', name: tr('Nachtwache'), origin: tr('Eigener Entwurf'), pts: 20, kind: 'sum', every: 5, unit: tr('gemeinsame Nachteinsätze'), device: 'num',
    text: tr('Je 5 gemeinsame Einsätze bei Nacht, aus denen alle zurückkehren.'), of: joint((s, m) => s.night && allBack(s, m)), art: { ribbon: mirror(['#171a3c', 24], ['#dfe3ea', 3], ['#171a3c', 6], [C.gold, 10]), shape: 'nachtwache', metal: 'silver' } },
  { id: 'schauplatz', group: 'squad', name: tr('Kriegsschauplatz'), origin: tr('Eigener Entwurf'), pts: 15, kind: 'group', every: 5, unit: tr('gemeinsame Einsätze'), by: s => s.map,
    text: tr('Für jede Karte mit 5 gemeinsamen Kampfeinsätzen.'), of: joint(() => true), art: { badge: 'schauplatz', metal: 'gold' } },

  // ------------------------------------------------------------ Wochenaufträge
  { id: 'staffelauftrag', group: 'weekly', name: tr('Staffelauftrag'), origin: tr('Eigener Entwurf'), pts: 25, kind: 'squadweek', device: 'num',
    text: tr('Das Wochenziel der Staffel ist erreicht, und du hast dazu beigetragen.'), art: { ribbon: mirror(['#5d6244', 16], [C.gold, 6], ['#262b1c', 12], ['#a43a31', 10]), shape: 'staffelauftrag', metal: 'bronze' } },
  { id: 'vollewoche', group: 'weekly', name: tr('Alle Befehle ausgeführt'), origin: tr('Eigener Entwurf'), pts: 20, kind: 'fullweek',
    text: tr('Alle drei Befehle einer Woche erfüllt.'), art: { badge: 'vollewoche', metal: 'gold' } },
  { id: 'befehl', group: 'weekly', name: tr('Einsatzbefehl'), origin: tr('Eigener Entwurf'), pts: 10, kind: 'order',
    text: tr('Für jeden erfüllten Wochenbefehl.'), art: { badge: 'befehl', metal: 'bronze' } },

  // ------------------------------------------------------------ Challenge Coins
  // Jede Münze gibt es nur einmal. when(flug, muster, lage): lage = { day: Flüge dieses Tages bis hierher, cat: Kategorie eines Flugs, run: Kampfeinsätze in Folge ohne Verlust }
  { id: 'c-assday', text: tr('Erringe 5 Luftsiege in einem einzigen Flug und komm heil zurück.'), name: tr('Ass an einem Tag'), when: s => airKills(s) >= 5 && returned(s) },
  { id: 'c-nacht', text: tr('Erringe nachts 2 Luftsiege und lande im selben Flug auf dem Träger.'), name: tr('Schwarze Nacht'), when: s => s.night && airKills(s) >= 2 && s.traps > 0 && returned(s) },
  { id: 'c-flanke', text: tr('Zerstöre 8 Luftabwehrziele in einem einzigen Flug und komm heil zurück.'), name: tr('Offene Flanke'), when: s => kill(s, 'airdef') >= 8 && returned(s) },
  { id: 'c-beute', text: tr('Schieß mit dem Hubschrauber ein Flugzeug ab.'), name: tr('Falsche Beute'), when: (s, a) => isHeli(a) && kill(s, 'plane') >= 1 },
  { id: 'c-phoenix', text: tr('Werde abgeschossen, steig am selben Tag wieder ein und kehre mit 3 Luftsiegen aus einem Flug zurück.'), name: tr('Phönix'), when: (s, a, { day }) => airKills(s) >= 3 && returned(s) && day.some(x => x !== s && x.result === 'shot') },
  { id: 'c-unantastbar', text: tr('Flieg 50 Kampfeinsätze in Folge ohne Verlust.'), name: tr('Unantastbar'), run: 50, unit: tr('Kampfeinsätze in Folge ohne Verlust'), when: (s, a, { run }) => run >= 50 },
  { id: 'c-zuzweit', text: tr('Erringe zusammen mit deinen Mitfliegern 10 Luftsiege in einem Einsatz, und alle kommen heil zurück.'), name: tr('Zu zweit gegen alle'), when: s => s.mates?.length > 0 && allBack(s, s.mates) && airKills(s) + s.mates.reduce((n, m) => n + (m.air || 0), 0) >= 10 },
  { id: 'c-panzer', text: tr('Zerstöre 15 Panzer in einem einzigen Flug und komm heil zurück.'), name: tr('Eiserner Regen'), when: s => kill(s, 'tank') >= 15 && returned(s) },
  { id: 'c-seewolf', text: tr('Versenke 4 Schiffe in einem einzigen Flug und komm heil zurück.'), name: tr('Seewolf'), when: s => kill(s, 'ship') >= 4 && returned(s) },
  { id: 'c-dreikampf', secret: true, hint: tr('Wer alles fliegen kann, sollte es auch einmal tun, und zwar bald.'), text: tr('Flieg an einem Tag je einen Kampfeinsatz im Jet, im Propellerflugzeug und im Hubschrauber und komm jedes Mal heil zurück.'), name: tr('Dreikampf'),
    when: (s, a, { day, cat }) => returned(s) && ['jet', 'prop', 'heli'].every(c => day.some(x => cat(x) === c && returned(x))) },
  { id: 'c-alteschule', secret: true, hint: tr('Früher ging es auch ohne Radar.'), text: tr('Erringe in einem Weltkriegsflugzeug 3 Luftsiege in einem einzigen Flug und komm heil zurück.'), name: tr('Alte Schule'), when: (s, a) => inEra(a, 'ww2') && airKills(s) >= 3 && returned(s) },
  { id: 'c-letztekraft', secret: true, hint: tr('Erst die Arbeit, dann irgendwie nach Hause.'), text: tr('Erringe 3 Luftsiege oder zerstöre 10 Bodenziele und rette dich danach mit einer Notlandung.'), name: tr('Mit letzter Kraft'), when: s => s.result === 'emergency' && (airKills(s) >= 3 || groundKills(s) >= 10) },
].map(a => (a.id.startsWith('c-') ? { group: 'coin', kind: 'coin', origin: tr('Eigener Entwurf'), pts: 15, art: { badge: 'coin', image: `coin-${a.id.slice(2)}` }, ...a } : a));

export const AWARD_BY_ID = Object.fromEntries(AWARDS.map(a => [a.id, a]));
/** Zahl der verdienten Challenge Coins */
export const COINS = AWARDS.filter(a => a.kind === 'coin');
export const coinCount = awards => COINS.filter(a => awards[a.id].count).length;
export const hasThreshold = a => ['sum', 'group', 'streak'].includes(a.kind);
export const thresholdOf = (a, config) => Math.max(1, Number(config?.[a.id]?.every) || a.every || 1);

/**
 * Berechnet alle Auszeichnungen eines Piloten.
 * Ergebnis: { [id]: { count, grants: [{date, sortieId, reason}], progress: {cur, every, label} | null } }
 */
export function computeAwards(pilot, config = {}) {
  const frames = new Map(pilot.airframes.map(a => [a.id, a]));
  const flights = chronological(pilot.sorties);
  const valor = AWARDS.filter(a => a.kind === 'valor');
  const own = awardsOf(pilot), out = {};   // Fassung der eigenen Nation: gleiche Schwellen, teils andere Muster
  for (const a of AWARDS) out[a.id] = { count: 0, grants: [], progress: null };

  const grant = (a, s, reason) => out[a.id].grants.push({ date: s.date, sortieId: s.id, reason });
  const mission = s => s.title || MAP.show(s.map) || tr('Flug');

  for (const s of flights) {
    if (!isCombat(s)) continue;
    const best = valor.find(a => a.when(s));
    if (best) grant(best, s, mission(s));
  }

  for (const a of own) {
    if (a.kind === 'valor') continue;
    const every = thresholdOf(a, config);

    if (a.kind === 'each') {
      for (const s of flights) if (a.when(s, frames.get(s.airframeId))) grant(a, s, mission(s));
    }

    if (a.kind === 'sum') {
      let total = 0, given = 0;
      for (const s of flights) {
        total += a.of(s, frames.get(s.airframeId));
        // 1e-9: Drittelstunden (z. B. 20 min) dürfen nicht an der Fließkomma-Rundung scheitern
        while (total + 1e-9 >= every * (given + 1)) { given++; grant(a, s, `${every * given} ${low(a.unit)}`); }
      }
      out[a.id].progress = { cur: Math.max(0, total - given * every), every, label: low(a.unit) };
    }

    if (a.kind === 'streak') {
      let run = 0;
      for (const s of flights) {
        if (a.only && !a.only(s)) continue;
        run = a.ok(s) ? run + 1 : 0;
        if (run && run % every === 0) grant(a, s, `${run} ${low(a.unit)}`);
      }
      out[a.id].progress = { cur: run % every, every, label: low(a.unit) };
    }

    if (a.kind === 'group') {
      const totals = new Map(), done = new Set();
      for (const s of flights) {
        const key = a.by(s, frames.get(s.airframeId));
        if (!key) continue;
        const n = (totals.get(key) || 0) + a.of(s);
        if (!n) continue;
        totals.set(key, n);
        if (n + 1e-9 >= every && !done.has(key)) { done.add(key); grant(a, s, MAP.show(key)); }
      }
      const open = [...totals].filter(([k]) => !done.has(k)).sort((x, y) => y[1] - x[1])[0];
      out[a.id].progress = { cur: open ? open[1] : 0, every, label: open ? `${low(a.unit)} · ${MAP.show(open[0])}` : low(a.unit) };
    }
  }
  const isLoss = s => ['crash', 'shot', 'kia'].includes(s.result), cat = s => frames.get(s.airframeId)?.category;
  let run = 0, day = [];
  for (const s of flights) {
    if (!isCombat(s)) continue;
    day = day[0]?.date === s.date ? [...day, s] : [s];
    run = isLoss(s) ? 0 : run + (returned(s) ? 1 : 0);
    for (const a of COINS) if (!out[a.id].grants.length && a.when(s, frames.get(s.airframeId), { day, run, cat })) grant(a, s, mission(s));
  }
  for (const a of COINS) if (a.run && !out[a.id].grants.length) out[a.id].progress = { cur: run, every: a.run, label: low(a.unit) };
  const orders = ordersDone(pilot), WEEKLY = { order: orders.each, fullweek: orders.full, squadweek: goalsDone(pilot) };
  for (const a of AWARDS) for (const x of WEEKLY[a.kind] || []) grant(a, x.s, x.reason);
  for (const a of AWARDS) out[a.id].count = out[a.id].grants.length;
  return out;
}
