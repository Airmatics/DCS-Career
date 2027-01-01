// Eigene Patches: Auswahl, Prüfung, Bilder und Dateien. Gespeichert und verschickt wird nur der Entwurf, gestickt wird er auf jedem PC neu.
//
// Entwurf: { id, name, at, form, muster, feld, saum, grund, zweit, feldfarbe, rand, teile }, Farben als #rrggbb
//   Motiv: { motiv, x, y, s, r, vorn, flip, paar, farbe }                farbe '' = Originalfarben, paar = gespiegelt auch auf der anderen Seite
//   Text:  { text, x, y, s, r, vorn, bogen, hinter, farbe, band, kante }  bogen > 0 wölbt nach oben, < 0 nach unten
// Das Feld reicht in beiden Richtungen von -256 bis 256. s = Größe, r = Winkel in Grad im Uhrzeigersinn, vorn = liegt über dem Rand.
import { tr } from './sprache.js';
import { werkbank } from './stickerei.js';
import { GLYPH } from './stick/engine.js';
import './stick/buchstaben.js';
import { MASS } from './stick/mass.js';

export const FORM = {
  rund: tr('Rund'), oval: 'Oval', schild: tr('Schild'), wappen: tr('Wappenschild'), spitz: tr('Spitzschild'), delta: tr('Dreieck nach unten'), dreieck: tr('Dreieck'), stern: tr('Stern'), hoch: tr('Hochformat'), quadrat: tr('Quadrat'), rechteck: tr('Rechteck'),
  tafel: tr('Tafel'), tonne: tr('Tonne'), kuppel: tr('Kuppel'), fahne: tr('Schwalbenschwanz'), achteck: tr('Achteck'), sechseck: tr('Sechseck'), wabe: tr('Wabe'), raute: tr('Raute'), streifen: tr('Namensstreifen'), bogen: tr('Bogen|Form'),
};
export const MUSTER = {
  gestickt: tr('Einfarbig gestickt'), stoff: tr('Köperstoff'), balken: tr('Schrägbalken'), schraeg: tr('Schräg geteilt'), geteilt: tr('Längs geteilt'), halb: tr('Quer geteilt'), sparren: tr('Sparren'), kreuz: tr('Kreuz'), andreas: tr('Andreaskreuz'), strahlen: tr('Strahlen'),
  sonne: tr('Sonnenstrahlen'), ringe: tr('Ringe'), bahnen: tr('Streifen'), schach: tr('Schachbrett'), tarn: tr('Tarnmuster'), tiger: tr('Tigerstreifen'), horizont: tr('Horizont'), berge: tr('Berge'), wellen: tr('Wellen'), sterne: tr('Sternenhimmel'),
};
export const FELD = { ohne: tr('Ohne'), linie: tr('Innenlinie'), oben: tr('Oben'), unten: tr('Unten'), beide: tr('Oben und unten'), ring: tr('Rundum') };
export const SAUM = { kettel: tr('Kettelrand'), satin: tr('Satinrand'), schnitt: tr('Schmale Naht') };
export const HINTER = { ohne: tr('Ohne'), kontur: tr('Umrandung'), streifen: tr('Streifen|Text'), band: tr('Banner|Text') };
export const MAX = { teile: 24, text: 24, name: 40, patches: 60 };

// ---------------------------------------------------------------- Prüfen

/** Nur Zeichen, die es als Stickbuchstaben gibt */
export const cleanText = (v, max = MAX.text) => [...(typeof v === 'string' ? v : '').normalize('NFC').replace(/ẞ/g, 'SS').replace(/[„“”«»]/g, '"').replace(/[‘‚]/g, "'").replace(/—/g, '–').replace(/\s+/g, ' ').toUpperCase()]
  .filter(z => z === ' ' || Object.hasOwn(GLYPH, z)).join('').trimStart().slice(0, max);
export const cleanName = v => (typeof v === 'string' ? v : '').replace(/[\u0000-\u001f\u202a-\u202e\u2066-\u2069]/g, '').trim().slice(0, MAX.name);
const zahl = (v, min, max, sonst) => (Number.isFinite(v) ? Math.round(Math.min(max, Math.max(min, v)) * 100) / 100 : sonst);
const farbe = (v, sonst) => (typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v) ? v.toLowerCase() : sonst);
const wahl = (liste, v, sonst) => (typeof v === 'string' && Object.hasOwn(liste, v) ? v : sonst);

function readTeil(t) {
  if (!t || typeof t !== 'object') return null;
  const lage = { x: zahl(t.x, -300, 300, 0), y: zahl(t.y, -300, 300, 0), s: zahl(t.s, .08, 6, 1), r: zahl(t.r, -180, 180, 0), vorn: t.vorn === true };
  if (typeof t.motiv === 'string') return Object.hasOwn(MASS, t.motiv) ? { motiv: t.motiv, ...lage, flip: t.flip === true, paar: t.paar === true, farbe: farbe(t.farbe, '') } : null;
  const text = cleanText(t.text).trimEnd();
  return text ? { text, ...lage, bogen: zahl(t.bogen, -100, 100, 0), hinter: wahl(HINTER, t.hinter, 'ohne'), farbe: farbe(t.farbe, '#dfc673'), band: farbe(t.band, '#17191b'), kante: farbe(t.kante, '#b08a3a') } : null;
}
/** Prüft einen Entwurf, auch aus einer fremden Datei, und baut ihn neu auf. Unbekanntes fällt weg. null, wenn es keiner ist. */
export function readPatch(x) {
  if (!x || typeof x !== 'object' || !wahl(FORM, x.form)) return null;
  return {
    id: typeof x.id === 'string' && /^[\w-]{1,80}$/.test(x.id) ? x.id : crypto.randomUUID(), name: cleanName(x.name) || 'Patch', at: zahl(x.at, 0, 1e14, 0),
    form: x.form, muster: wahl(MUSTER, x.muster, 'gestickt'), feld: wahl(FELD, x.feld, 'ohne'), saum: wahl(SAUM, x.saum, 'kettel'),
    grund: farbe(x.grund, '#22344f'), zweit: farbe(x.zweit, '#852d25'), feldfarbe: farbe(x.feldfarbe, '#141d2b'), rand: farbe(x.rand, '#b08a3a'),
    teile: (Array.isArray(x.teile) ? x.teile.slice(0, 200) : []).map(readTeil).filter(Boolean).slice(0, MAX.teile),
  };
}

// ---------------------------------------------------------------- Bilder

const VERSION = 1, KEEP = 80;   // VERSION erhöhen, wenn sich die Stickerei ändert. KEEP: so viele Bilder merkt sich das Fenster für den nächsten Start
/** Alles, was man sieht, als Text. Gleiche Entwürfe ergeben denselben. */
export const looks = d => JSON.stringify([VERSION, d.form, d.muster, d.feld, d.saum, d.grund, d.zweit, d.feldfarbe, d.rand, d.teile]);
const hash = s => { let a = 0xdeadbeef, b = 0x41c6ce57; for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); } a = Math.imul(a ^ a >>> 16, 2246822507) ^ Math.imul(b ^ b >>> 13, 3266489909); b = Math.imul(b ^ b >>> 16, 2246822507) ^ Math.imul(a ^ a >>> 13, 3266489909); return (a >>> 0).toString(36) + (b >>> 0).toString(36); };
const pictures = new Map(), coming = new Map(), sticke = werkbank(tr('Der Patch konnte nicht gestickt werden.'));
const store = async f => { try { return globalThis.caches ? await f(await caches.open('patches')) : null; } catch { return null; } };   // ohne Speicher wird beim nächsten Start neu gestickt

/** Bild (Adresse) besorgen, notfalls sticken */
export function picture(d) {
  const key = hash(looks(d));
  if (pictures.has(key)) return Promise.resolve(pictures.get(key));
  if (!coming.has(key)) coming.set(key, (async () => {
    const at = `/patch/${key}`, known = await store(c => c.match(at)); let blob = known && await known.blob();
    if (!blob) {
      ({ blob } = await sticke({ patch: d, art: 'webp' }));
      store(async c => { await c.put(at, new Response(blob)); const all = await c.keys(); for (const old of all.slice(0, Math.max(0, all.length - KEEP))) await c.delete(old); });
    }
    pictures.set(key, URL.createObjectURL(blob)); return pictures.get(key);
  })().finally(() => coming.delete(key)));
  return coming.get(key);
}
/** Bild für die Seite. Ist der Patch noch nicht gestickt, bleibt der Platz frei und füllt sich von selbst. */
export function patchImage(d, cls = 'patch') {
  const key = hash(looks(d)), url = pictures.get(key);
  if (!url) picture(d).then(src => document.querySelectorAll(`img[data-patch="${key}"]`).forEach(i => { i.src = src; delete i.dataset.patch; }), e => console.warn(e.message));
  return `<img class="${cls}" ${url ? `src="${url}"` : `data-patch="${key}"`} alt="" draggable="false">`;
}
/** Großes Bild mit durchsichtigem Hintergrund zum Verschicken */
export const png = async d => (await sticke({ patch: d, art: 'png' })).blob;

// ---------------------------------------------------------------- Datei zum Verschicken

export const PATCHFILE = '.dcspatch';
const FORMAT = 'dcs-career-patch', FILE_VERSION = 1;
export const patchFile = d => JSON.stringify({ format: FORMAT, version: FILE_VERSION, patch: d }, null, 1);
export function readPatchFile(content) {
  let f;
  try { f = JSON.parse(content); } catch { throw new Error(tr('Diese Datei ist keine vollständige Patch-Datei.')); }
  if (!f || f.format !== FORMAT) throw new Error(tr('Diese Datei ist keine Patch-Datei aus DCS Career.'));
  if (!(f.version <= FILE_VERSION)) throw new Error(tr('Diese Datei stammt aus einer neueren Version. Bitte aktualisiere DCS Career.'));
  const d = readPatch(f.patch);
  if (!d) throw new Error(tr('In dieser Datei steckt kein lesbarer Patch.'));
  return d;
}
