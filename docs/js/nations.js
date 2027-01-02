// Orden je Nation. Jeder Orden aus awards.js behält Regel, Schwelle, Punkte und Freischaltungen, bekommt aber je nach
// Laufbahn des Piloten (pilot.rankSystem) sein nationales Gegenstück: Eine Deutsche erhält das Ehrenkreuz für Tapferkeit
// statt der Medal of Honor. So steigt niemand schneller auf, und beim Wechsel der Laufbahn geht nichts verloren.
//
// Wo ein Land kein passendes Vorbild hat, steht ein eigener Entwurf in seinem Stil (im Feld `origin` vermerkt).
import { tr } from './sprache.js';
import { AWARDS, AWARD_BY_ID } from './awards.js';
import { airKills, isCombat } from './stats.js';
import { C, mirror } from './ribbons.js';

const DE = tr('Deutschland'), UK = tr('Großbritannien'), FR = tr('Frankreich'), RU = tr('Russland'), SU = tr('Sowjetunion'), US = 'USA';
const own = who => tr`Eigener Entwurf im Stil ${who}`;
const OWN_DE = own(tr('der Bundeswehr')), OWN_FR = own(tr('der französischen Medaillen')), OWN_RU = own(tr('der russischen Medaillen'));
const WW2 = tr(', Zweiter Weltkrieg');

/** name, Herkunft, Zeichnung und bei Bedarf eigene Regelteile. take übernimmt die Zeichnung eines Ordens aus awards.js */
const v = (name, origin, art, more) => ({ name, origin, art, device: 'num', ...more });
const badge = (name, origin, badge, metal = 'silver', more) => ({ name, origin, art: { badge, metal }, ...more });
const take = (id, name, origin, more) => ({ name, origin, take: id, ...more });

const flying = types => (s, a) => isCombat(s) && types.test(a?.type || '');
/** Schwelle bleibt wie im Original, nur das Muster passt zur Nation */
const aces = (types, label) => { const ok = flying(types); return { unit: tr`Luftsiege ${label}`, text: tr`Je 5 Luftsiege ${label}.`, of: (s, a) => (ok(s, a) ? airKills(s) : 0) }; };
const missions = (types, label) => { const ok = flying(types); return { unit: tr`Einsätze ${label}`, text: tr`Je 10 Kampfeinsätze ${label}.`, of: (s, a) => (ok(s, a) ? 1 : 0) }; };

// ------------------------------------------------------------ Farben
const rot = '#a3202b', gelb = '#d7a72c', himmel = '#7fb2d9', pflaume = '#6b1f45', nacht = '#1f2b57', violett = '#5d3a8c', bordeaux = '#7a1f35', hell = '#a9b1b6', bronze = '#a9692f';
const bw = mid => mirror([gelb, 11], [rot, 10], [C.black, 19.5], [mid, 6]);
const einsatz = mirror([C.black, 5], ['#d3222a', 5], [C.gold, 5], ['#a3202b', 45]);
const outremer = mirror([himmel, 2], [C.white, 4.8], [himmel, 28], [C.white, 17]);
const cdg = '#7ba9cf', trikolore = [[C.white, 1], ['#2b4fa0', 1], ['#c4202c', 1]], georg = [C.orange, C.black];
const georgsband = [[C.orange, 1.8], [C.black, 16.7], [C.orange, 16.7], [C.black, 16.7], [C.orange, 16.7], [C.black, 16.7], [C.orange, 1.8]];
const alternate = (a, b, n, w, edge, ew) => [[edge, ew], ...Array.from({ length: n }, (_, i) => [i % 2 ? b : a, w]), [edge, ew]];

// ------------------------------------------------------------ USA
const US_ALL = {
  pourlemerite: badge('Fighter Aces Congressional Gold Medal', tr('USA, 2014 für die Jagdfliegerasse gestiftet'), 'acesgold', 'gold'),
  southatlantic: { name: 'Armed Forces Expeditionary Medal', origin: US, device: 'star', art: { ribbon: [[C.green, 6], [C.yellow, 6], [C.brown, 6], [C.black, 6], [C.bluebird, 13.7], [C.flag, 4], [C.white, 4], [C.scarlet, 4], [C.bluebird, 13.7], [C.black, 6], [C.brown, 6], [C.yellow, 6], [C.green, 6]], shape: 'afem', metal: 'bronze' } },
};
const usart = (name, art) => ({ name, origin: US, art });
const MARITIME = {
  ...US_ALL,
  moh: usart('Medal of Honor', { ribbon: [['#6fa9d8', 1]], stars: 13, shape: 'mohnavy', metal: 'gold' }),
  dsc: { ...usart('Navy Cross', { ribbon: mirror([C.flag, 36], [C.white, 16]), shape: 'navycross', metal: 'bronze' }), device: 'gold' },
  silverstar: { device: 'gold' }, lom: { device: 'gold' }, dfc: { device: 'gold' }, bronzestar: { device: 'gold' }, purpleheart: { device: 'gold' }, msm: { device: 'gold' }, airmedal: { device: 'num' },
  afcm: { ...usart('Navy and Marine Corps Commendation', { ribbon: mirror([C.green, 8], [C.white, 12], [C.green, 47.5]), shape: 'acm', metal: 'bronze' }), device: 'gold' },
  aam: { ...usart('Navy and Marine Corps Achievement', { ribbon: mirror([C.green, 12], [C.orange, 12], [C.green, 40]), shape: 'nam', metal: 'bronze' }), device: 'gold' },
  wings: badge('Naval Aviator Wings', tr('Inspiriert von den Schwingen der US Navy'), 'navalwings', 'gold'),
};
const ARMY = {
  ...US_ALL,
  moh: usart('Medal of Honor', { ribbon: [['#6fa9d8', 1]], stars: 13, shape: 'moharmy', metal: 'gold' }),
  dsc: usart('Distinguished Service Cross', { ribbon: mirror([C.red, 8], [C.white, 4], [C.ultra, 64]), shape: 'dscus', metal: 'bronze' }),
  afcm: usart('Army Commendation Medal', { ribbon: mirror([C.white, 6], [C.green, 24.6], [C.white, 2], [C.green, 4], [C.white, 2], [C.green, 4], [C.white, 2]), shape: 'acm', metal: 'bronze' }),
  aam: usart('Army Achievement Medal', { ribbon: mirror([C.green, 8], [C.white, 4], [C.green, 8], [C.white, 4], [C.ultra, 17.6], [C.white, 4]), shape: 'armyach', metal: 'bronze' }),
};

// ------------------------------------------------------------ Deutschland
const BF = /^(Bf 109|Fw 190)/i;
const GERMANY = {
  moh: v(tr('Ehrenkreuz der Bundeswehr für Tapferkeit'), tr('Deutschland, seit 2008'), { ribbon: mirror([gelb, 11], [rot, 10], [C.black, 46]), shape: 'bwtapfer', metal: 'gold' }),
  dsc: v(tr('Ehrenkreuz der Bundeswehr in Gold'), tr('Deutschland, rot gerandet für Einsatz unter Gefahr'), { ribbon: bw(rot), shape: 'bwkreuz', metal: 'gold' }),
  silverstar: v(tr('Ehrenkreuz der Bundeswehr in Silber'), tr('Deutschland, rot gerandet für Einsatz unter Gefahr'), { ribbon: bw(rot), shape: 'bwkreuz', metal: 'silver' }),
  dfc: v(tr('Fliegerkreuz'), OWN_DE, { ribbon: mirror([C.black, 6], [rot, 6], [gelb, 6], ['#24406e', 20], [C.silver, 12]), shape: 'fliegerkreuz', metal: 'silver' }),
  bronzestar: v(tr('Einsatzmedaille Gefecht'), tr('Deutschland, seit 2010'), { ribbon: einsatz, shape: 'gefecht', metal: 'gold', clasp: 'GEFECHT' }),
  lom: v(tr('Verdienstkreuz am Bande'), tr('Verdienstorden der Bundesrepublik Deutschland'), { ribbon: mirror([gelb, 1.7], [C.black, 1.2], [gelb, 1.7], [C.black, 1.2], [gelb, 1.7], [C.black, 7.6], [gelb, 7.5], ['#b81f2c', 42.6]), shape: 'bvk', metal: 'gold' }),
  purpleheart: v(tr('Ehrenzeichen für Verwundete'), OWN_DE, { ribbon: mirror([C.black, 10], [C.silver, 5], ['#8c1c28', 40], [C.silver, 5]), shape: 'verwundet', metal: 'silver' }),
  msm: v(tr('Ehrenkreuz der Bundeswehr in Bronze'), DE, { ribbon: bw(bronze), shape: 'bwkreuz', metal: 'bronze' }),
  airmedal: v(tr('Fliegermedaille'), OWN_DE, { ribbon: mirror(['#24406e', 14], [himmel, 14], [gelb, 4], ['#24406e', 24]), shape: 'fliegermed', metal: 'bronze' }),
  aam: v(tr('Ehrenmedaille der Bundeswehr'), DE, { ribbon: mirror([gelb, 11], [rot, 10], [C.black, 21], [bronze, 3.6]), shape: 'bwehren', metal: 'bronze' }),
  jointcom: v(tr('Ehrenzeichen Luft und Boden'), OWN_DE, { ribbon: [[himmel, 32], [C.white, 5], [C.black, 5], [rot, 5], [gelb, 5], [C.white, 5], ['#3d5a35', 32]], shape: 'luftboden', metal: 'silver' }),
  afcm: v(tr('Leistungsmedaille der Luftwaffe'), OWN_DE, { ribbon: mirror([gelb, 5], ['#24406e', 26], [gelb, 4], ['#24406e', 6], [C.silver, 8]), shape: 'leistung', metal: 'silver' }),
  humanitarian: v(tr('Einsatzmedaille Fluthilfe'), tr('Deutschland, 2002 und 2013'), { ribbon: mirror([C.black, 7], [rot, 7], [gelb, 7], ['#2b56a0', 18.5], ['#b9cfe0', 7]), shape: 'flut', metal: 'gold' }),
  gulf: v(tr('Einsatzmedaille „Enduring Freedom“'), tr('Einsatzmedaille der Bundeswehr'), { ribbon: einsatz, shape: 'round', scene: 'adler', metal: 'gold', clasp: 'ENDURING FREEDOM' }),
  afghanistan: v(tr('Einsatzmedaille „ISAF“'), tr('Einsatzmedaille der Bundeswehr'), { ribbon: einsatz, shape: 'round', scene: 'adler', metal: 'gold', clasp: 'ISAF' }),
  iraq: v(tr('Einsatzmedaille „Counter Daesh“'), tr('Einsatzmedaille der Bundeswehr'), { ribbon: einsatz, shape: 'round', scene: 'adler', metal: 'gold', clasp: 'COUNTER DAESH' }),
  ehrenkreuz: take('lom', 'Legion of Merit', tr('USA, an Verbündete verliehen')),
  bweinsatz: v('Médaille de la Défense nationale', tr('Frankreich, an Verbündete verliehen'), { ribbon: mirror([bordeaux, 29], ['#2b4fa0', 29]), shape: 'defnat', metal: 'bronze', hang: 'fr' }),
  dfcuk: v('Croix de la Valeur militaire', tr('Frankreich, an Verbündete verliehen'), { ribbon: mirror([C.red, 2], [C.white, 4.8], [C.red, 28], [C.white, 17]), shape: 'valeur', metal: 'bronze', hang: 'fr' }),
  croix: v(tr('Eisernes Kreuz'), tr('Deutschland, historisch, Fassung von 1957'), { ribbon: mirror([C.black, 9], [C.white, 9], ['#a51d2a', 52]), shape: 'ek57', metal: 'silver' }),
  patriotic: badge(tr('Frontflugspange für Jäger'), tr('Deutschland, historisch, Fassung von 1957'), 'frontspange', 'gold', aces(BF, tr('mit Bf 109 oder Fw 190'))),
  aircrew: badge(tr('Flugzeugführerabzeichen'), tr('Deutschland, historisch, Fassung von 1957'), 'flugzeugfuehrer', 'silver', missions(BF, tr('mit Bf 109 oder Fw 190'))),
  europe: v(tr('Medaille Kanalfront'), OWN_DE, { ribbon: mirror(['#3b4a57', 16], [C.white, 4], ['#5e8fb3', 14], [C.black, 8]), shape: 'kanal', metal: 'bronze' }),
  pacific: v(tr('Medaille Pazifik'), OWN_DE, { ribbon: mirror(['#1f5c92', 18], [C.white, 5], ['#c4622b', 7], [gelb, 14]), shape: 'pazifik', metal: 'silver' }),
  victory: v(tr('Frontfliegermedaille'), OWN_DE, { ribbon: mirror(['#6d7378', 20], [C.black, 5], ['#6d7378', 5], [C.white, 5], ['#8c1c28', 10]), shape: 'frontflug', metal: 'bronze' }),
  korea: v(tr('Sabre-Medaille'), OWN_DE, { ribbon: mirror([C.silver, 14], ['#24406e', 8], [gelb, 5], ['#24406e', 22]), shape: 'sabre', metal: 'silver' }),
  vietnam: v(tr('Phantom-Medaille'), OWN_DE, { ribbon: mirror(['#4d5a3c', 14], ['#8c959c', 10], [C.black, 5], [gelb, 14]), shape: 'phantom', metal: 'steel' }),
  southatlantic: v(tr('Medaille Südatlantik'), OWN_DE, { ribbon: mirror(['#1d4a6e', 16], [C.white, 8], ['#6fa9c4', 24]), shape: 'suedatlantik', metal: 'silver' }),
  wings: badge(tr('Tätigkeitsabzeichen Flugzeugführer'), tr('Inspiriert von der Bundeswehr'), 'pilotde'),
  aviator: badge(tr('Tätigkeitsabzeichen Hubschrauberführer'), tr('Inspiriert von der Bundeswehr'), 'aviatorde', 'bronze'),
  stmichael: v(tr('Ehrenkreuz der Heeresflieger'), OWN_DE, { ribbon: mirror(['#7b2136', 24], [C.silver, 5], ['#5a5f63', 14]), shape: 'heeresflieger', metal: 'silver' }),
  brokenwing: { name: tr('Gebrochene Schwinge'), origin: tr('Flugsicherheit, nach dem Broken Wing Award') },
};

// ------------------------------------------------------------ Großbritannien
const SPIT = /^(Spitfire|Mosquito|Hurricane|Typhoon|Tempest|Lancaster)/i;
const star = (name, legend, ribbon, more) => v(name, UK + WW2, { ribbon, shape: 'ukstar', legend, metal: 'bronze', hang: 'ukring' }, more);
const BRITAIN = {
  moh: v('Victoria Cross', UK, { ribbon: [[pflaume, 1]], shape: 'vc', metal: 'bronze' }),
  dsc: v('Conspicuous Gallantry Cross', UK, { ribbon: mirror([nacht, 7.6], [C.white, 28], ['#a51d35', 16]), shape: 'cgc', metal: 'silver', hang: 'ukring' }),
  silverstar: v('Distinguished Service Order', UK, { ribbon: mirror([nacht, 13], ['#a51d35', 61]), shape: 'dso', metal: 'gold', hang: 'ukring' }),
  dfc: take('dfcuk', 'Distinguished Flying Cross', UK, { device: 'num', hang: 'ukring' }),
  bronzestar: badge('Mention in Despatches', tr('Großbritannien, silbernes Eichenblatt'), 'despatches'),
  lom: v('Order of the British Empire', tr('Großbritannien, Officer (militärisch)'), { ribbon: mirror(['#d8d8d2', 8], ['#cf5f73', 35], ['#d8d8d2', 1.8]), shape: 'obe', metal: 'gold', hang: 'ukring' }),
  purpleheart: badge('Wound Stripe', tr('Großbritannien, historischer Verwundetenstreifen'), 'woundstripe', 'gold'),
  msm: v('Air Force Cross', UK, { diag: [C.white, '#b3202e'], step: 5, shape: 'afcuk', metal: 'silver', hang: 'ukring' }),
  airmedal: v('Air Efficiency Award', tr('Großbritannien, historisch'), { ribbon: mirror(['#2f6b42', 31], [himmel, 9], ['#2f6b42', 8]), shape: 'aea', metal: 'silver' }),
  aam: v('Long Service and Good Conduct Medal', tr('Großbritannien, Royal Air Force'), { ribbon: [[C.white, 8], [nacht, 35.5], ['#8f1c35', 35.5], [C.white, 8]], shape: 'lsgc', metal: 'silver' }),
  jointcom: v('Accumulated Campaign Service Medal', UK, { ribbon: mirror(['#3c7a4b', 14], ['#6a4a93', 25], [gelb, 9]), shape: 'acsm', metal: 'silver' }),
  afcm: v('Meritorious Service Medal', tr('Großbritannien, Royal Air Force'), { ribbon: [[C.white, 10.6], [nacht, 28], [C.white, 10.6], ['#8f1c35', 28], [C.white, 10.6]], shape: 'msmuk', metal: 'silver' }),
  humanitarian: v('Humanitarian Medal', tr('Großbritannien, seit 2023, Band frei gestaltet'), { ribbon: mirror([C.white, 8], ['#b3202e', 12], [nacht, 12], [himmel, 26]), shape: 'humuk', metal: 'silver' }),
  gulf: v('Gulf Medal', tr('Großbritannien, 1990–1991'), { ribbon: mirror([nacht, 9], [C.red, 8], [himmel, 8], ['#cdb285', 37]), shape: 'gulfuk', metal: 'silver' }),
  afghanistan: v('Operational Service Medal Afghanistan', UK, { ribbon: mirror(['#cdb285', 10], [himmel, 10.7], [nacht, 11], ['#b3202e', 22]), shape: 'osm', metal: 'silver', clasp: 'AFGHANISTAN' }),
  iraq: v('Iraq Medal', tr('Großbritannien, 2003–2011'), { ribbon: mirror(['#cdb285', 30], [C.black, 6], [C.white, 5], [C.red, 6]), shape: 'iraquk', metal: 'silver' }),
  bweinsatz: take('airmedal', 'Air Medal', tr('USA, an Verbündete verliehen'), { device: 'num' }),
  dfcuk: take('dfc', 'Distinguished Flying Cross (USA)', tr('USA, an Verbündete verliehen'), { device: 'num' }),
  pourlemerite: v('Order of the Bath', tr('Großbritannien, Companion (militärisch), Kriterium frei interpretiert'), { ribbon: [['#a3182f', 1]], shape: 'bath', metal: 'gold', hang: 'ukring' }),
  croix: v('Defence Medal', UK + WW2, { ribbon: mirror(['#3c7a4b', 10], [C.black, 3], ['#3c7a4b', 10], ['#d9702b', 42]), shape: 'defence', metal: 'silver' }),
  patriotic: star('1939–1945 Star', 'THE 1939–1945 STAR', [[nacht, 29], ['#b3202e', 30], [himmel, 29]], aces(SPIT, tr('mit Spitfire oder Mosquito'))),
  europe: star('France and Germany Star', 'FRANCE AND GERMANY STAR', mirror(['#2b4fa0', 17.5], [C.white, 17.5], ['#b3202e', 17.5])),
  pacific: star('Pacific Star', 'THE PACIFIC STAR', [['#b3202e', 15], [nacht, 8], ['#3c7a4b', 16], [C.yellow, 8], ['#3c7a4b', 16], [himmel, 8], ['#b3202e', 15]]),
  victory: v('War Medal 1939–1945', UK + WW2, { ribbon: mirror(['#b3202e', 18.7], ['#2b4fa0', 17.4], [C.white, 4.8], ['#b3202e', 5.3]), shape: 'warmedal', metal: 'silver' }),
  korea: v('Korea Medal', tr('Großbritannien, Koreakrieg'), { ribbon: [[C.yellow, 1], ['#2b4fa0', 1], [C.yellow, 1], ['#2b4fa0', 1], [C.yellow, 1]], shape: 'koreauk', metal: 'silver' }),
  vietnam: v('General Service Medal 1962', UK, { ribbon: mirror(['#3c7a4b', 11], ['#5d3f8a', 66]), shape: 'gsm', metal: 'silver' }),
  southatlantic: { hang: 'uk' }, aircrew: { hang: 'ukring' },
  wings: badge('RAF Pilot Wings', tr('Inspiriert von der Royal Air Force'), 'pilotuk'),
  aviator: badge('Army Flying Badge', tr('Inspiriert vom Army Air Corps'), 'aviatoruk', 'bronze'),
  stmichael: v('Order of St Michael and St George', tr('Großbritannien, Kriterium frei interpretiert'), { ribbon: mirror(['#27408f', 30], ['#b3202e', 28]), shape: 'cmg', metal: 'gold', hang: 'ukring' }),
  brokenwing: badge('Green Endorsement', tr('Royal Air Force, grüner Eintrag im Flugbuch'), 'greenend'),
};

// ------------------------------------------------------------ Frankreich
const FRANCE = {
  moh: v('Légion d’honneur', tr('Frankreich, Ehrenlegion'), { ribbon: [['#b8182b', 1]], shape: 'legion', metal: 'gold' }),
  dsc: v('Médaille militaire', FR, { ribbon: mirror(['#2f7a4a', 14.3], [C.yellow, 59]), shape: 'militaire', metal: 'gold' }),
  silverstar: v('Croix de guerre TOE', tr('Frankreich, für Einsätze in Übersee'), { ribbon: mirror(['#b3202e', 19], [cdg, 50]), shape: 'croix', metal: 'bronze' }),
  dfc: v('Croix de la Valeur militaire', FR, { ribbon: mirror([C.red, 2], [C.white, 4.8], [C.red, 28], [C.white, 17]), shape: 'valeur', metal: 'bronze' }),
  bronzestar: v('Défense nationale, échelon or', FR, { ribbon: mirror([C.yellow, 7], [bordeaux, 22], ['#2b4fa0', 29]), shape: 'defnat', metal: 'gold', clasp: 'ARMÉE DE L’AIR' }),
  lom: v('Ordre national du Mérite', FR, { ribbon: [['#2557ad', 1]], shape: 'merite', metal: 'gold' }),
  purpleheart: v('Médaille des blessés de guerre', FR, { ribbon: mirror([C.white, 2], ['#2b4fa0', 12], [C.white, 4], ['#2b4fa0', 7], [C.white, 4], [C.yellow, 7], [C.white, 2], [C.red, 7], [C.white, 2]), shape: 'blesses', metal: 'gold' }),
  msm: v('Médaille de l’Aéronautique', FR, { ribbon: [['#1f2b6b', 1]], shape: 'aero', metal: 'silver' }),
  airmedal: v('Médaille du Vol opérationnel', OWN_FR, { ribbon: mirror(['#1f2b6b', 16], [C.white, 6], ['#c4202c', 6], [cdg, 28]), shape: 'volop', metal: 'silver' }),
  aam: v('Défense nationale, échelon bronze', FR, { ribbon: mirror([bordeaux, 29], ['#2b4fa0', 29]), shape: 'defnat', metal: 'bronze' }),
  jointcom: v('Reconnaissance de la Nation', FR, { ribbon: [['#c08a3e', 6.7], ['#2b4fa0', 5.6], ['#c08a3e', 28], ['#2b4fa0', 5.6], ['#c08a3e', 28], ['#2b4fa0', 5.6], ['#c08a3e', 6.5]], shape: 'trn', metal: 'gold' }),
  afcm: v('Protection militaire du territoire', FR, { ribbon: mirror(['#b3202e', 12], [C.white, 15], ['#3f3f8f', 34]), shape: 'territoire', metal: 'bronze' }),
  humanitarian: v('Courage et dévouement', tr('Frankreich, Ehrenmedaille für Mut und Hingabe'), { ribbon: [['#2b4fa0', 1], [C.white, 1], ['#c4202c', 1]], shape: 'courage', metal: 'silver' }),
  gulf: v(tr('Médaille d’Outre-Mer „Moyen-Orient“'), FR, { ribbon: outremer, shape: 'outremer', metal: 'silver', clasp: 'MOYEN-ORIENT' }),
  afghanistan: v(tr('Commémorative française „Afghanistan“'), FR, { ribbon: alternate('#b3202e', '#2b4fa0', 7, 11.4, '#3c7a4b', 3.5), shape: 'commem', metal: 'bronze', clasp: 'AFGHANISTAN' }),
  iraq: v(tr('Médaille d’Outre-Mer „Irak“'), FR, { ribbon: outremer, shape: 'outremer', metal: 'silver', clasp: 'IRAK' }),
  bweinsatz: take('airmedal', 'Air Medal', tr('USA, an Verbündete verliehen'), { device: 'num' }),
  pourlemerite: v('Ordre de la Libération', tr('Frankreich, historisch'), { ribbon: mirror([C.black, 9.5], ['#4a7f4e', 16], [C.black, 3], ['#4a7f4e', 30.6]), shape: 'liberation', metal: 'bronze' }),
  croix: { hang: 'fr' },
  patriotic: v('Médaille de la Résistance', tr('Frankreich, historisch'), { ribbon: mirror(['#b3202e', 9.5], [C.black, 7], ['#b3202e', 2.3], [C.black, 18.5], ['#b3202e', 2.3], [C.black, 7], ['#b3202e', 2.3]), shape: 'resistance', metal: 'bronze' }, aces(/^P-47/i, tr('mit der P-47'))),
  aircrew: v('Médaille de la France libre', tr('Frankreich, historisch'), { diag: ['#27408f', '#c4202c'], step: 9, line: 2.6, shape: 'francelibre', metal: 'silver' }),
  europe: v('Commémorative 1939–1945', FR + WW2, { ribbon: mirror(['#b3202e', 2], ['#3c7a4b', 9.5], ['#b3202e', 2.3], [cdg, 28], ['#b3202e', 2.2]), shape: 'coq', metal: 'bronze' }),
  pacific: v(tr('Médaille coloniale „Extrême-Orient“'), FR + WW2, { ribbon: outremer, shape: 'outremer', metal: 'silver', clasp: 'EXTRÊME-ORIENT' }),
  victory: v('Croix du combattant', FR, { ribbon: Array.from({ length: 15 }, (_, i) => i % 2 ? ['#b3202e', 3.5] : [cdg, 7.9]), shape: 'combattant', metal: 'bronze' }),
  korea: v('Médaille ONU Corée', tr('Frankreich, Koreakrieg'), { ribbon: mirror(['#2b4fa0', 6], [C.white, 6.7], ['#b3202e', 6.3], ['#5b97cb', 16], [C.white, 16]), shape: 'onu', metal: 'bronze' }),
  vietnam: v('Campagne d’Indochine', FR, { ribbon: alternate(C.yellow, '#3c7a4b', 7, 11.4, '#3c7a4b', 3.5), shape: 'indochine', metal: 'bronze' }),
  southatlantic: v('Médaille de l’Atlantique Sud', OWN_FR, { ribbon: mirror(['#1f2b6b', 12], [C.white, 6], [cdg, 20], ['#c4202c', 8]), shape: 'suedatlantik', legend: 'ATLANTIQUE SUD', metal: 'bronze' }),
  wings: badge('Brevet de pilote', tr('Inspiriert von der Armée de l’Air'), 'brevetfr'),
  aviator: badge('Brevet de pilote d’hélicoptère', tr('Inspiriert von den französischen Heeresfliegern'), 'aviatorfr', 'bronze'),
  stmichael: v('Ordre de Saint-Michel', tr('Frankreich, historischer Ritterorden'), { ribbon: [['#16181d', 1]], shape: 'stmichel', metal: 'gold' }),
  brokenwing: { name: 'Aile brisée', origin: tr('Flugsicherheit, nach dem Broken Wing Award') },
};

// ------------------------------------------------------------ Russland und Sowjetunion
const RUSSIA = {
  moh: v(tr('Held der Russischen Föderation'), RU, { ribbon: trikolore, shape: 'goldstern', metal: 'gold', hang: 'held' }),
  dsc: v(tr('St.-Georgs-Orden'), tr('Russland, 4. Klasse'), { ribbon: georgsband, shape: 'stgeorg', metal: 'gold' }),
  silverstar: v(tr('Tapferkeitsorden'), tr('Russland, Orden Muschestwa'), { ribbon: mirror([C.white, 6.5], ['#8a1c2b', 73]), shape: 'muschestwo', metal: 'silver' }),
  dfc: v(tr('Medaille Nesterow'), tr('Russland, für Tapferkeit im Flugdienst'), { ribbon: mirror([C.yellow, 10], ['#69b0dc', 66]), shape: 'nesterow', metal: 'silver' }),
  bronzestar: v(tr('Medaille Suworow'), RU, { ribbon: mirror(['#3c7a4b', 11], ['#b3202e', 66]), shape: 'suworow', metal: 'silver' }),
  lom: v(tr('Orden „Für militärische Verdienste“'), RU, { ribbon: mirror(['#2b56a0', 31], [C.white, 3.7], ['#b3202e', 18]), shape: 'verdienste', metal: 'silver' }),
  purpleheart: badge(tr('Verwundetenstreifen'), tr('Sowjetunion, seit 1942'), 'wundstreifen', 'gold'),
  msm: v(tr('Verdienter Militärflieger'), RU, { ribbon: trikolore, shape: 'ehrenflieger', metal: 'silver', hang: 'held' }),
  airmedal: v(tr('Medaille Schukow'), RU, { ribbon: [['#b3202e', 44], [C.orange, 3.5], [C.black, 7], [C.orange, 7], [C.black, 7], [C.orange, 7], [C.black, 7], [C.orange, 3.5]], shape: 'schukow', metal: 'bronze' }),
  aam: v(tr('Auszeichnung im Militärdienst'), tr('Russland, Verteidigungsministerium'), { ribbon: mirror(['#b3202e', 11], ['#3c7a4b', 11], ['#b3202e', 44]), shape: 'auszeichnung', metal: 'silver' }),
  jointcom: v(tr('Für militärische Tapferkeit'), tr('Russland, Verteidigungsministerium, Band frei gestaltet'), { ribbon: mirror(['#b3202e', 30], [C.orange, 5], [C.black, 5], [C.orange, 5]), shape: 'doblest', metal: 'gold' }),
  afcm: v(tr('Für den Dienst in den Luftstreitkräften'), tr('Russland, Verteidigungsministerium'), { ribbon: [[C.black, 7], [C.orange, 36.6], ['#69b0dc', 18], ['#b3202e', 7], [C.yellow, 18]], shape: 'vvs', metal: 'silver' }),
  humanitarian: v(tr('Für die Rettung Verunglückter'), RU, { ribbon: mirror(['#b3202e', 7], [C.white, 73]), shape: 'rettung', metal: 'silver' }),
  afghanistan: badge(tr('Kämpfer-Internationalist'), tr('Sowjetunion, Afghanistan'), 'internationalist', 'gold'),
  levante: v(tr('Militäroperation in Syrien'), tr('Russland, Verteidigungsministerium'), { ribbon: [[C.black, 7], [C.orange, 36.6], ['#b3202e', 14.6], [C.white, 14.4], [C.black, 14.6]], shape: 'syrien', metal: 'gold' }),
  gulf: v('Medaille Persischer Golf', OWN_RU, { ribbon: mirror(['#cdb285', 18], ['#b3202e', 5], [C.white, 5], ['#69b0dc', 30]), shape: 'golfru', metal: 'silver' }),
  iraq: v(tr('Medaille Mesopotamien'), OWN_RU, { ribbon: mirror(['#cdb285', 24], ['#3c7a4b', 6], ['#b3202e', 6], [C.black, 14]), shape: 'zweistrom', metal: 'bronze' }),
  nato: v(tr('Festigung der Waffenbrüderschaft'), SU, { ribbon: [['#3c7a4b', 14.6], [C.white, 3.5], ['#b3202e', 20], [C.orange, 3.5], [C.black, 3.5], [C.orange, 3.5], ['#b3202e', 20], [C.white, 3.5], ['#69b0dc', 14.6]], shape: 'bruederbund', metal: 'silver' }),
  ehrenkreuz: v(tr('Medaille der Waffenbrüderschaft'), tr('DDR'), { ribbon: [['#9aa19c', 32], ...Array.from({ length: 9 }, (_, i) => [i % 2 ? '#9aa19c' : '#c84a2a', 2.7]), ['#9aa19c', 32]], shape: 'ddrwb', metal: 'gold', hang: 'de' }),
  bweinsatz: v(tr('Kampforden'), tr('DDR, für Verdienste um Volk und Vaterland'), { ribbon: [[C.orange, 13.4], [C.black, 12], [C.orange, 12], [C.black, 12], [C.orange, 12], [C.black, 12], [C.orange, 13.4]], shape: 'kampforden', metal: 'gold', hang: 'de' }),
  dfcuk: v(tr('Kreuz der Tapferkeit'), tr('Polen, Krzyż Walecznych'), { ribbon: mirror(['#9a2f45', 5], [C.white, 21.7], ['#9a2f45', 33]), shape: 'walecznych', metal: 'bronze', hang: 'fr' }),
  pourlemerite: v(tr('Held der Sowjetunion'), SU + tr(', historisch'), { ribbon: [['#b8172a', 1]], shape: 'goldstern', metal: 'gold', hang: 'held' }),
  croix: v(tr('Rotbannerorden'), SU + tr(', historisch'), { ribbon: mirror([C.white, 3], ['#b3202e', 25.5], [C.white, 29]), shape: 'rotbanner', metal: 'gold' }),
  patriotic: { hang: 'ru' },
  aircrew: v(tr('Medaille „Für Tapferkeit“'), SU + tr(', historisch'), { ribbon: mirror(['#2b56a0', 7], ['#a3a9ad', 73]), shape: 'otwaga', metal: 'silver' }, missions(/^I-16/i, tr('in der I-16'))),
  europe: v(tr('Einnahme Berlins'), SU + WW2, { ribbon: [['#b3202e', 22], [C.orange, 1.8], [C.black, 8], [C.orange, 8], [C.black, 8], [C.orange, 8], [C.black, 8], [C.orange, 1.8], ['#b3202e', 22]], shape: 'berlin', metal: 'bronze' }),
  pacific: v(tr('Sieg über Japan'), SU + WW2, { ribbon: mirror([C.yellow, 10], [C.white, 1.8], ['#b3202e', 5.5], [C.white, 12.7], ['#b3202e', 25.7]), shape: 'japan', metal: 'bronze' }),
  victory: v(tr('Sieg über Deutschland'), SU + WW2, { ribbon: [[C.orange, 3.6], ...Array.from({ length: 5 }, (_, i) => [georg[1 - i % 2], 16]), [C.orange, 3.6]], shape: 'sieg45', metal: 'bronze' }),
  korea: v(tr('Medaille „Befreiung Koreas“'), tr('Nordkorea, an sowjetische Soldaten verliehen'), { ribbon: mirror(['#2b56a0', 17.6], [C.white, 4.4], ['#b3202e', 44]), shape: 'moran', metal: 'gold' }),
  vietnam: v(tr('Freundschaftsmedaille'), tr('Vietnam, an Verbündete verliehen'), { ribbon: mirror(['#b3202e', 36], [C.yellow, 16]), shape: 'huunghi', metal: 'gold' }),
  southatlantic: v(tr('Medaille Südatlantik'), OWN_RU, { ribbon: mirror(['#16294f', 18], [C.white, 6], ['#69b0dc', 24]), shape: 'suedatlantik', legend: 'ЮЖНАЯ АТЛАНТИКА', metal: 'bronze' }),
  wings: badge(tr('Klassenabzeichen Militärflieger'), tr('Inspiriert von den russischen Luftstreitkräften'), 'klasse'),
  aviator: badge(tr('Klassenabzeichen Hubschrauberführer'), tr('Inspiriert von den russischen Luftstreitkräften'), 'klasseheli', 'bronze'),
  stmichael: v(tr('Medaille „Für Kampfverdienste“'), SU, { ribbon: mirror([C.yellow, 7], ['#8f979b', 74]), shape: 'kampfverdienste', metal: 'silver' }),
  brokenwing: { name: tr('Gebrochene Schwinge'), origin: tr('Flugsicherheit, nach dem Broken Wing Award') },
};

const VARIANTS = { usaf: US_ALL, usarmy: ARMY, usnavy: MARITIME, usmc: MARITIME, luftwaffe: GERMANY, raf: BRITAIN, france: FRANCE, russia: RUSSIA };
// Art der Bandaufhängung (siehe HANG in art.js)
const HANGS = { luftwaffe: 'de', raf: 'uk', france: 'fr', russia: 'ru' };
const LOOSE = { raf: 'ukring' };   // eigene Entwürfe haben keinen Bandsteg

const build = (a, system) => {
  const x = VARIANTS[system]?.[a.id], hang = HANGS[system];
  if (!x) return hang && a.art.ribbon && !['foreign', 'history'].includes(a.group) ? { ...a, art: { ...a.art, hang: LOOSE[system] || hang } } : a;
  const { take: from, hang: own, ...rest } = x;
  const art = rest.art || { ...(from ? AWARD_BY_ID[from] : a).art };
  return { ...a, ...rest, art: { ...art, hang: own || art.hang || (rest.art ? hang : undefined) } };
};
const lists = new Map();
const listOf = system => {
  const key = VARIANTS[system] ? system : 'usaf';
  if (!lists.has(key)) { const list = AWARDS.map(a => build(a, key)); lists.set(key, { list, byId: Object.fromEntries(list.map(a => [a.id, a])) }); }
  return lists.get(key);
};
/** Alle Auszeichnungen in der Fassung, die der Pilot tragen würde */
export const awardsOf = pilot => listOf(pilot?.rankSystem).list;
export const awardOf = (id, pilot) => listOf(pilot?.rankSystem).byId[id];
