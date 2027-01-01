// Staffelkneipe: Maße des Raums und die Regeln, was darin steht. Alles kommt aus dem Logbuch, gespeichert werden nur eigene Fotos (pilot.pub.photos).
// kneipe.webp ist der leere Raum, kneipe-voll.webp derselbe Raum mit allen Einrichtungsstücken. Freigeschaltete Stücke werden daraus ausgeschnitten.
import { lookUrl as url, tr } from './sprache.js';
import { hasPhoto, photoUrl } from './dcsbilder.js';
import { COINS, coinCount } from './awards.js';
import { awardsOf } from './nations.js';
import { ITEMS, isOpen } from './unlocks.js';
import { inEra } from './catalog.js';

export const ROOM = { w: 2400, h: 1350 };
export const roomImage = url('kneipe'), fullImage = url('kneipe-voll');

// Plätze an der Wand in Bildpunkten des Raums: x, y, Breite, Höhe
export const PLACES = {
  beam: [0, 8, 2400, 134], sign: [800, 168, 800, 122], case: [120, 235, 540, 645], portrait: [1083, 315, 234, 285], crest: [1107, 614, 186, 186], board: [1727, 212, 571, 466],
  photos: [[799, 329, 252, 162], [1349, 329, 252, 162], [799, 539, 252, 162], [1349, 539, 252, 162]],
};
export const MEDALS = 12;

const flights = (p, test) => { const by = new Map(p.airframes.map(a => [a.id, a])); return p.sorties.filter(s => test(by.get(s.airframeId))).length; };

const PROPS = [
  { id: 'jetmodell', name: tr('Jetmodell'), rect: [770, 935, 360, 340], need: 5, unit: tr('Flügen im Jet'), of: p => flights(p, a => a?.category === 'jet') },
  { id: 'helm', name: tr('Alter Pilotenhelm'), rect: [110, 905, 330, 370], need: 25, unit: tr('Flugstunden'), of: (p, d) => Math.floor(d.stats.minutes / 60) },
  { id: 'glocke', name: tr('Schiffsglocke'), rect: [1590, 935, 210, 340], need: 1, unit: tr('Trägerlandung'), of: (p, d) => d.stats.traps },
  { id: 'huelse', name: tr('Granathülsen'), rect: [1380, 935, 180, 340], need: 50, unit: tr('Bodenzielen'), of: (p, d) => d.stats.ground },
  { id: 'pokale', name: tr('Pokale der Staffel'), rect: [450, 905, 270, 370], need: 10, unit: tr('Luftsiegen'), of: (p, d) => d.stats.air },
  { id: 'hubschrauber', name: tr('Hubschraubermodell'), rect: [1830, 935, 460, 340], need: 5, unit: tr('Flügen im Hubschrauber'), of: p => flights(p, a => a?.category === 'heli') },
  { id: 'propeller', name: tr('Alter Propeller'), rect: [1715, 722, 595, 178], need: 5, unit: tr('Flügen im Weltkriegsflugzeug'), of: p => flights(p, a => inEra(a, 'ww2')) },
  { id: 'karaffe', name: tr('Karaffe des Kommandeurs'), rect: [1400, 735, 200, 190], rank: true, of: (p, d) => d.career.level },
  { id: 'saebel', name: tr('Offizierssäbel'), rect: [701, 322, 83, 406], more: [[1616, 322, 83, 406]], need: COINS.length, unit: tr('Challenge Coins'), of: (p, d) => coinCount(d.awards) },
  { id: 'muenzleiste', name: tr('Münzleiste'), rect: [600, 1140, 1200, 190], image: url('muenzleiste'), need: 1, unit: tr('Challenge Coin'), of: (p, d) => coinCount(d.awards) },
];
/** Platz der i-ten Münze in der Leiste. Jede hat ihren festen Platz, fehlende bleiben als Lücke sichtbar. */
export const coinPlace = i => [1200 + (i - (COINS.length - 1) / 2) * 91.7 - 43, 1175, 86, 86];

/** Einrichtungsstücke mit Stand: { ..., cur, need, open } */
export const furniture = (p, d) => PROPS.map(x => {
  const need = x.rank ? Math.ceil(d.career.top / 2) : x.need, cur = Math.min(need, x.of(p, d));
  return { ...x, need, cur, open: cur >= need };
});
export const newFurniture = (before, after) => after.filter((x, i) => x.open && !before[i].open);

/** Die wertvollsten verliehenen Orden für die Vitrine */
export const caseMedals = (d, p) => awardsOf(p).filter(a => a.kind !== 'coin' && d.awards[a.id].count).sort((a, b) => b.pts - a.pts).slice(0, MEDALS);
export const wallPatches = d => ITEMS.filter(x => x.kind === 'patch' && isOpen(x, d));

/** Vier Bilder an der Wand: eigene Fotos, sonst Bilder aus dem Hangar, sonst freigeschaltete Hintergründe */
export function wallPhotos(p, d, imgUrl) {
  const spare = [...p.airframes.filter(a => a.image || hasPhoto(a.type)).map(a => ({ src: a.image ? imgUrl(a.image) : photoUrl(a.type), text: a.type })),
    ...ITEMS.filter(x => x.kind === 'back' && isOpen(x, d)).reverse().map(x => ({ src: url(`back-${x.id}`), text: x.name }))];
  return PLACES.photos.map((_, i) => { const own = p.pub?.photos?.[i]; return own?.image ? { src: imgUrl(own.image), text: own.text, own: true } : spare.shift() || null; });
}

const pc = v => `${+v.toFixed(3)}%`;
/** Lage eines Platzes als CSS, in Prozent des Raums */
export const place = ([x, y, w, h]) => `left:${pc(x / ROOM.w * 100)};top:${pc(y / ROOM.h * 100)};width:${pc(w / ROOM.w * 100)};height:${pc(h / ROOM.h * 100)}`;
/** Aussehen eines Stücks: eigenes Bild oder Ausschnitt aus dem vollen Raum */
export const propLook = (x, rect = x.rect) => x.image ? `background:url(${x.image}) 0 0 / 100% 100% no-repeat` : cutout(rect);
/** Vorschaubild eines Stücks mit höchstens dieser Höhe */
export const propArt = (x, height) => `aspect-ratio:${x.rect[2]}/${x.rect[3]};width:min(100%,${Math.round(height * x.rect[2] / x.rect[3])}px);${propLook(x)}`;
/** Ausschnitt aus dem voll eingerichteten Raum als Hintergrundbild */
export const cutout = ([x, y, w, h]) => `background:url(${fullImage}) ${pc(x / (ROOM.w - w) * 100)} ${pc(y / (ROOM.h - h) * 100)} / ${pc(ROOM.w / w * 100)} ${pc(ROOM.h / h * 100)} no-repeat`;
