// Stammdaten: Muster, Karten, Auswahllisten. Hier kannst du gefahrlos Einträge ergänzen.

import { names, tr } from './sprache.js';

export const CATEGORIES = { jet: 'Jet', heli: tr('Hubschrauber|einer'), prop: 'Propeller', transport: 'Transport' };

// [Name, Kategorie, Silhouette, Schleudersitz (nur bei Hubschraubern relevant)]
export const AIRFRAMES = [
  ['A-4E-C Skyhawk', 'jet', 'delta'],
  ['A-7E Corsair II', 'jet', 'swept'],
  ['A-10A Thunderbolt II', 'jet', 'attack'],
  ['A-10C II Tank Killer', 'jet', 'attack'],
  ['AJS 37 Viggen', 'jet', 'canard'],
  ['AV-8B N/A Harrier', 'jet', 'swept'],
  ['C-101 Aviojet', 'jet', 'attack'],
  ['F-4E Phantom II', 'jet', 'swept'],
  ['F-5E Tiger II', 'jet', 'fighter'],
  ['F-8E Crusader', 'jet', 'swept'],
  ['F-14A/B Tomcat', 'jet', 'twin'],
  ['F-15C Eagle', 'jet', 'twin'],
  ['F-15E Strike Eagle', 'jet', 'twin'],
  ['F-16C Viper', 'jet', 'fighter'],
  ['F/A-18C Hornet', 'jet', 'twin'],
  ['F-86F Sabre', 'jet', 'swept'],
  ['JF-17 Thunder', 'jet', 'fighter'],
  ['L-39 Albatros', 'jet', 'attack'],
  ['M-2000C Mirage', 'jet', 'delta'],
  ['MB-339', 'jet', 'attack'],
  ['MiG-15bis', 'jet', 'swept'],
  ['MiG-19P Farmer', 'jet', 'swept'],
  ['MiG-21bis Fishbed', 'jet', 'delta'],
  ['MiG-29 Fulcrum', 'jet', 'twin'],
  ['Mirage F1', 'jet', 'fighter'],
  ['Su-25 Frogfoot', 'jet', 'attack'],
  ['Su-25T Frogfoot', 'jet', 'attack'],
  ['Su-27 Flanker', 'jet', 'twin'],
  ['Su-33 Flanker-D', 'jet', 'twin'],
  ['AH-6 Little Bird', 'heli', 'heli'],
  ['AH-64D Apache', 'heli', 'heli'],
  ['CH-47F Chinook', 'heli', 'tandem'],
  ['Ka-50 Black Shark III', 'heli', 'heli', true],
  ['Mi-8MTV2 Hip', 'heli', 'heli'],
  ['Mi-24P Hind', 'heli', 'heli'],
  ['OH-58D Kiowa Warrior', 'heli', 'heli'],
  ['SA 342 Gazelle', 'heli', 'heli'],
  ['UH-1H Huey', 'heli', 'heli'],
  ['UH-60L Black Hawk', 'heli', 'heli'],
  ['Bf 109 K-4', 'prop', 'prop'],
  ['F4U-1D Corsair', 'prop', 'prop'],
  ['Fw 190 A-8', 'prop', 'prop'],
  ['Fw 190 D-9', 'prop', 'prop'],
  ['I-16', 'prop', 'prop'],
  ['Mosquito FB VI', 'prop', 'prop'],
  ['OV-10A Bronco', 'prop', 'prop'],
  ['P-47D Thunderbolt', 'prop', 'prop'],
  ['P-51D Mustang', 'prop', 'prop'],
  ['Spitfire LF Mk IX', 'prop', 'prop'],
  ['TF-51D Mustang', 'prop', 'prop'],
  ['Yak-52', 'prop', 'prop'],
  ['C-130J Super Hercules', 'transport', 'transport'],
].map(([name, category, shape, seat]) => ({ name, category, shape, seat: !!seat }));

const byName = new Map(AIRFRAMES.map(a => [a.name, a]));
export const shapeOf = a => byName.get(a?.type)?.shape
  || { heli: 'heli', prop: 'prop', transport: 'transport' }[a?.category] || 'fighter';
export const hasEjectionSeat = a => a?.category === 'jet' || !!byName.get(a?.type)?.seat;

// Historische Muster. Erkannt am Namensanfang, damit auch selbst eingetragene Muster (z. B. „Ju 88“) zählen.
export const ERAS = {
  ww2: /^(Bf[- ]?1[01]\d|Fw[- ]?190|Ju[- ]?8[78]|He[- ]?111|Me[- ]?262|P-(38|39|40|47|51)|TF-51|F4U|F6F|SBD|A-20|B-17|B-24|B-25|Spitfire|Hurricane|Typhoon|Tempest|Lancaster|Mosquito|I-16|Yak-[139]\b|La-[57]|Il-2|Pe-2|A6M|C-47)/i,
  korea: /^(F-86|MiG-15)/i,
  vietnam: /^(F-4|A-4|A-6|A-7|F-5E|F-8|F-100|F-105|UH-1|OV-10|AH-1|A-1)\b|^(F-4E|A-4E|A-7E|F-8E|UH-1H|OV-10A)/i,
  falklands: /^(AV-8|Sea Harrier|A-4|MB-339|Mirage|UH-1|CH-47|SA ?342|C-130)/i,
};
export const inEra = (a, era) => ERAS[era].test(a?.type || '');

// Karten mit häufig genutzten Plätzen (nur Vorschläge, freie Eingabe ist immer möglich)
export const MAPS = {
  'Kaukasus': ['Batumi', 'Kobuleti', 'Kutaisi', 'Senaki-Kolkhi', 'Sukhumi-Babushara', 'Gudauta', 'Tbilisi-Lochini', 'Vaziani', 'Anapa-Vityazevo', 'Krymsk', 'Mozdok', 'Nalchik'],
  'Persischer Golf': ['Al Dhafra AB', 'Al Minhad AB', 'Dubai Intl', 'Abu Dhabi Intl', 'Bandar Abbas Intl', 'Khasab', 'Kish Intl', 'Qeshm Island', 'Sirri Island'],
  'Syrien': ['Incirlik', 'Akrotiri', 'Paphos', 'Ramat David', 'Bassel Al-Assad', 'Damascus', 'Aleppo', 'Palmyra', 'King Hussein Air College', 'Beirut-Rafic Hariri'],
  'Nevada (NTTR)': ['Nellis AFB', 'Creech AFB', 'Groom Lake AFB', 'Tonopah Test Range', 'McCarran Intl'],
  'Marianen': ['Andersen AFB', 'Antonio B. Won Pat Intl', 'Saipan Intl', 'Tinian Intl', 'Rota Intl'],
  'Südatlantik': ['Mount Pleasant', 'Port Stanley', 'Punta Arenas', 'Rio Grande', 'Ushuaia'],
  'Sinai': ['Cairo West', 'Hatzerim', 'Nevatim', 'Ramon Airbase', 'Al Mansurah', 'Abu Suwayr', 'Fayed'],
  'Kola': ['Bodo', 'Rovaniemi', 'Kemi Tornio', 'Banak', 'Murmansk Intl', 'Severomorsk-1', 'Monchegorsk', 'Olenya'],
  'Afghanistan': ['Kandahar', 'Camp Bastion', 'Bagram', 'Kabul', 'Herat', 'Shindand', 'Jalalabad'],
  'Irak': ['Baghdad Intl', 'Balad', 'Al-Asad', 'Erbil Intl', 'Kirkuk Intl', 'Mosul Intl'],
  'Deutschland (Kalter Krieg)': ['Ramstein', 'Bitburg', 'Spangdahlem', 'Hahn', 'Fulda', 'Gütersloh', 'Wittstock', 'Laage', 'Wunstorf'],
  'Normandie 2.0': ['Carpiquet', 'Maupertus', 'Sainte-Croix-sur-Mer', 'Ford', 'Tangmere', 'Manston'],
  'Ärmelkanal': ['Manston', 'Hawkinge', 'Lympne', 'Detling', 'Saint-Omer Longuenesse', 'Merville Calonne'],
  'Marianen (WWII)': ['Agana', 'Orote', 'Isley', 'Kagman', 'Ushi'],
};
/** Kartennamen für Anzeige und Eingabe */
export const MAP = names([...Object.keys(MAPS), 'Unbekannt']);

// DCS-interne Bezeichnungen für die automatische Übernahme. Unbekannte Muster behalten ihren DCS-Namen.
export const DCS_MAPS = {
  Caucasus: 'Kaukasus', PersianGulf: 'Persischer Golf', Syria: 'Syrien', Nevada: 'Nevada (NTTR)', MarianaIslands: 'Marianen', MarianaIslandsWWII: 'Marianen (WWII)',
  Falklands: 'Südatlantik', SinaiMap: 'Sinai', Kola: 'Kola', Afghanistan: 'Afghanistan', Iraq: 'Irak', GermanyCW: 'Deutschland (Kalter Krieg)', Normandy: 'Normandie 2.0', TheChannel: 'Ärmelkanal',
};
export const DCS_TYPES = [
  [/^A-4E/, 'A-4E-C Skyhawk'], [/^A-7E/, 'A-7E Corsair II'], [/^A-10A/, 'A-10A Thunderbolt II'], [/^A-10C/, 'A-10C II Tank Killer'], [/^AJS37/, 'AJS 37 Viggen'], [/^AV8BNA/, 'AV-8B N/A Harrier'],
  [/^C-101/, 'C-101 Aviojet'], [/^F-4E/, 'F-4E Phantom II'], [/^F-5E/, 'F-5E Tiger II'], [/^F-?8E/, 'F-8E Crusader'], [/^F-14/, 'F-14A/B Tomcat'], [/^F-15ESE/, 'F-15E Strike Eagle'], [/^F-15C/, 'F-15C Eagle'],
  [/^F-16C/, 'F-16C Viper'], [/^FA-18C/, 'F/A-18C Hornet'], [/^F-86F/, 'F-86F Sabre'], [/^JF-17/, 'JF-17 Thunder'], [/^L-39/, 'L-39 Albatros'], [/^M-2000C/, 'M-2000C Mirage'], [/^MB-339/, 'MB-339'],
  [/^MiG-15bis/i, 'MiG-15bis'], [/^MiG-19P/, 'MiG-19P Farmer'], [/^MiG-21Bis/i, 'MiG-21bis Fishbed'], [/^MiG-29/, 'MiG-29 Fulcrum'], [/^Mirage-F1/, 'Mirage F1'], [/^Su-25T/, 'Su-25T Frogfoot'], [/^Su-25$/, 'Su-25 Frogfoot'],
  [/^(Su-27|J-11A)/, 'Su-27 Flanker'], [/^Su-33/, 'Su-33 Flanker-D'], [/^AH-6(?!4)/, 'AH-6 Little Bird'], [/^AH-64D/, 'AH-64D Apache'], [/^CH-47F/, 'CH-47F Chinook'], [/^Ka-50/, 'Ka-50 Black Shark III'], [/^Mi-8MT/, 'Mi-8MTV2 Hip'],
  [/^Mi-24P/, 'Mi-24P Hind'], [/^OH-?58D/, 'OH-58D Kiowa Warrior'], [/^SA342/, 'SA 342 Gazelle'], [/^UH-1H/, 'UH-1H Huey'], [/^UH-60L/, 'UH-60L Black Hawk'], [/^Bf-109K-4/, 'Bf 109 K-4'], [/^F4U-1D/, 'F4U-1D Corsair'],
  [/^FW-190A8/, 'Fw 190 A-8'], [/^FW-190D9/, 'Fw 190 D-9'], [/^I-16/, 'I-16'], [/^Mosquito/, 'Mosquito FB VI'], [/^Bronco-OV-10A/, 'OV-10A Bronco'], [/^P-47D/, 'P-47D Thunderbolt'], [/^P-51D/, 'P-51D Mustang'],
  [/^SpitfireLF/, 'Spitfire LF Mk IX'], [/^TF-51D/, 'TF-51D Mustang'], [/^Yak-52/, 'Yak-52'], [/^C-130J/, 'C-130J Super Hercules'],
];

export const MISSION_TYPES = {
  cap: tr('CAP / Jagdeinsatz'), escort: tr('Begleitschutz'), intercept: tr('Abfangjagd'), cas: tr('CAS / Luftnahunterstützung'),
  strike: tr('Strike / Präzisionsangriff'), sead: 'SEAD / DEAD', antiship: tr('Seezielbekämpfung'), recon: tr('Aufklärung'),
  transport: tr('Transport / Logistik'), csar: 'CSAR / MEDEVAC', other: tr('Sonstiger Einsatz'), training: tr('Training / Überführung'),
};

export const RESULTS = {
  safe: { label: tr('Sicher gelandet'), tone: 'good' },
  emergency: { label: tr('Notlandung'), tone: 'warn' },
  open: { label: tr('In der Luft beendet'), short: tr('Nicht gelandet'), tone: 'neutral' },
  crash: { label: tr('Absturz (ohne Beschuss)'), short: tr('Absturz'), tone: 'bad' },
  shot: { label: tr('Abgeschossen / Ejected'), tone: 'bad' },
  kia: { label: 'KIA', tone: 'dead' },
};

export const PILOT_STATUS = {
  active: { label: tr('Aktiv'), tone: 'good' },
  reserve: { label: 'Reserve', tone: 'neutral' },
  wounded: { label: tr('Verwundet'), tone: 'warn' },
  mia: { label: tr('Vermisst (MIA)'), tone: 'warn' },
  pow: { label: tr('Gefangenschaft (POW)'), tone: 'warn' },
  retired: { label: tr('Außer Dienst'), tone: 'neutral' },
  kia: { label: tr('Gefallen (KIA)'), tone: 'dead' },
};

export const KILLS = {
  plane: { label: tr('Flugzeuge'), group: 'air' },
  heli: { label: tr('Hubschrauber'), group: 'air' },
  tank: { label: tr('Panzer'), group: 'ground' },
  vehicle: { label: tr('Fahrzeuge'), group: 'ground' },
  airdef: { label: tr('Luftabwehr (SAM/AAA)'), short: tr('Luftabwehr'), group: 'ground' },
  infantry: { label: tr('Infanterie'), group: 'ground' },
  ship: { label: tr('Schiffe'), group: 'other' },
  building: { label: tr('Gebäude'), group: 'other' },
};
export const KILL_GROUPS = { air: tr('Luftziele'), ground: tr('Bodenziele'), other: tr('Schiffe und Gebäude') };
