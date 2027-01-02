// Beispielpilot für den Startbildschirm. Feste Zahlenfolge, damit er immer gleich aussieht.
import { tr } from './sprache.js';
import { MAPS } from './catalog.js';

export function demoPilot(newId) {
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const int = (a, b) => a + Math.floor(rnd() * (b - a + 1));
  const pick = list => list[int(0, list.length - 1)];

  const frames = [
    { type: 'F-16C Viper', category: 'jet', tail: 'AV 89-2024' },
    { type: 'AH-64D Apache', category: 'heli', tail: '04-05438' },
    { type: 'F/A-18C Hornet', category: 'jet', tail: 'NE 204' },
  ].map(a => ({ id: newId(), notes: '', image: null, ...a }));
  const [viper, apache, hornet] = frames;
  const titles = { cap: 'Barrier CAP', sead: 'Iron Hand', cas: 'Troops in Contact', strike: 'Bridge Breaker', training: tr('Platzrunde und ILS'), csar: 'Dustoff', antiship: 'Harpoon Alley' };

  const sorties = [];
  const day = new Date(); day.setDate(day.getDate() - 240);
  for (let i = 0; i < 46; i++) {
    day.setDate(day.getDate() + int(2, 7));
    const a = i < 20 ? viper : pick([viper, apache, apache, hornet]);
    const type = i < 3 ? 'training' : a === apache ? pick(['cas', 'cas', 'cas', 'csar']) : a === hornet ? pick(['cap', 'antiship', 'strike']) : pick(['cap', 'sead', 'strike', 'cas']);
    const map = pick(['Kaukasus', 'Syrien', 'Persischer Golf']);
    const kills = {};
    if (type === 'cap') { kills.plane = pick([0, 1, 1, 2, 3]); kills.heli = pick([0, 0, 1]); }
    if (type === 'sead') { kills.airdef = int(1, 4); kills.vehicle = int(0, 2); }
    if (type === 'cas') { kills.tank = int(1, 5); kills.vehicle = int(1, 5); kills.infantry = int(0, 8); kills.airdef = int(0, 1); }
    if (type === 'strike') { kills.building = int(1, 3); kills.plane = pick([0, 0, 1]); }
    if (type === 'antiship') kills.ship = int(1, 2);
    const result = i === 17 ? 'shot' : i === 29 || i === 38 ? 'emergency' : 'safe';
    const boat = a === hornet, bases = MAPS[map];
    const landings = result === 'shot' ? 0 : type === 'training' ? 4 : type === 'csar' ? 3 : 1;
    sorties.push({
      id: newId(), created: i, date: day.toLocaleDateString('sv-SE'), time: `${String(int(6, 21)).padStart(2, '0')}:${pick(['00', '15', '30', '45'])}`,
      map, title: titles[type], type, airframeId: a.id, minutes: int(38, 118),
      dep: boat ? 'CVN-71' : pick(bases), arr: result === 'shot' ? '' : boat ? 'CVN-71' : pick(bases),
      result, landings, traps: boat ? landings : 0, night: rnd() < .25, kills, notes: i === 17 ? tr('SA-10 aus dem Nichts. Ausstieg über eigenem Gebiet.') : '',
    });
  }
  return {
    id: newId(), created: Date.now(), callsign: tr('Falke'), name: tr('Beispielpilot'), squadron: '510th Fighter Squadron', nation: 'USA', branch: 'US Air Force',
    status: 'active', rankSystem: 'usaf', startRank: 0, photo: 'portrait:sechziger', look: { frame: 'steel', patch: 'ace', title: 'ace', back: 'dawn' }, notes: tr('Beispieldaten zum Ausprobieren. Du kannst dieses Profil jederzeit löschen.'),
    airframes: frames, sorties,
  };
}
