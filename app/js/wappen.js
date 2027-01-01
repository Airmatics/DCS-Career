// Gemeinsames Staffelwappen: Auswahl, Prüfung und Bild. Gespeichert und geteilt wird nur die Auswahl, jedes Logbuch stickt das Bild selbst.

import { tr } from './sprache.js';
import { werkbank } from './stickerei.js';

export const FORM = { schild: tr('Schild'), rund: tr('Rund'), spitz: tr('Spitzschild'), tafel: tr('Tafel'), sechseck: tr('Sechseck') };
export const MUSTER = { schlicht: tr('Einfarbig'), balken: tr('Schrägbalken'), strahlen: tr('Strahlen'), geteilt: tr('Geteilt'), sparren: tr('Sparren'), kreuz: tr('Kreuz') };
export const MOTIV = { falke: tr('Falke'), wolf: 'Wolf', eule: tr('Eule'), legion: tr('Legionär'), jet: tr('Jagdflugzeug'), rotte: tr('Rotte'), delta: tr('Deltaflügler'), propeller: tr('Propellerjäger'), heli: tr('Kampfhubschrauber'), panzer: tr('Kampfpanzer'), schwingen: tr('Schwert und Schwingen'), schwerter: tr('Gekreuzte Schwerter'), blitz: tr('Blitz'), pik: tr('Pik-Ass'), anker: tr('Anker') };
// Kennung: [Name, Garnfarbe], beim Rand dazu die hellere Farbe für Schrift und Kanten
export const GRUND = { nacht: [tr('Nachtblau'), '#22344f'], schwarz: [tr('Schwarz'), '#202327'], stahl: [tr('Stahlgrau'), '#4a565e'], koenig: [tr('Königsblau'), '#233f7c'], petrol: [tr('Petrol'), '#1d4450'], tanne: [tr('Tannengrün'), '#1f3f33'], oliv: [tr('Oliv'), '#454b30'], bordeaux: [tr('Bordeaux'), '#5a1c1e'], sand: [tr('Wüstensand'), '#a8925f'] };
export const AKZENT = { rot: [tr('Rot'), '#852d25'], orange: ['Orange', '#b9601f'], gold: ['Gold', '#b8923f'], weiss: [tr('Weiß'), '#cfc9b4'], silber: [tr('Silber'), '#8d979b'], himmel: [tr('Himmelblau'), '#5f8199'], blau: [tr('Blau'), '#2b4a86'], gruen: [tr('Grün'), '#4b6a3c'], schwarz: [tr('Schwarz'), '#1a1c1f'] };
export const RAND = { gold: ['Gold', '#b08a3a', '#d8b75c'], silber: [tr('Silber'), '#98a0a3', '#d3d6d2'], kupfer: [tr('Kupfer'), '#a8622a', '#d6955a'], oliv: [tr('Oliv'), '#5d6244', '#b6b189'], schwarz: [tr('Schwarz'), '#17191b', '#c9c4b2'] };
export const TEXT = { name: 16, motto: 20 };

const TEILE = { form: FORM, motiv: MOTIV, muster: MUSTER, grund: GRUND, akzent: AKZENT, rand: RAND };
export const VORLAGE = { form: 'schild', motiv: 'falke', muster: 'balken', grund: 'nacht', akzent: 'rot', rand: 'gold', name: tr('STAFFEL'), motto: tr('NIEMALS ALLEIN') };

/** Nur Zeichen, die es als Stickbuchstaben gibt */
export const clean = (v, max) => (typeof v === 'string' ? v : '').toUpperCase().replace(/ẞ|ß/g, 'SS').replace(/[^A-Z0-9ÄÖÜ .'/-]/g, '').replace(/\s+/g, ' ').trimStart().slice(0, max);

/** Prüft ein Wappen aus einer fremden Datei und baut es neu auf. null, wenn es keines ist. at = Zeitpunkt der letzten Änderung, off = abgenommen. */
export function readWappen(w) {
  if (!w || typeof w !== 'object' || !Number.isFinite(w.at) || w.at < 0 || w.at > 1e14) return null;
  if (w.off === true) return { at: w.at, off: true };
  const out = { at: w.at };
  for (const [k, list] of Object.entries(TEILE)) { if (typeof w[k] !== 'string' || !Object.hasOwn(list, w[k])) return null; out[k] = w[k]; }
  for (const k of Object.keys(TEXT)) out[k] = clean(w[k], TEXT[k]).trim();
  return out.name ? out : null;
}
/** Das neueste von mehreren Wappen. Bei gleichem Zeitpunkt entscheidet der Inhalt, damit alle dasselbe wählen. */
export const newest = list => list.filter(Boolean).sort((a, b) => b.at - a.at || (JSON.stringify(a) < JSON.stringify(b) ? -1 : 1))[0] || null;

// ---------------------------------------------------------------- Bild

const VERSION = 1, STORE = 'wappen';   // VERSION erhöhen, wenn sich die Stickerei ändert
const keyOf = w => [VERSION, ...Object.keys(TEILE).map(k => w[k]), w.name, w.motto].join('|');
const pictures = new Map();
const sticke = werkbank(tr('Das Wappen konnte nicht gestickt werden.'));
try { const s = JSON.parse(localStorage.getItem(STORE)); if (s?.key && s.url?.startsWith('data:image/')) pictures.set(s.key, s.url); } catch { /* erster Start */ }

const dataUrl = blob => new Promise((yes, no) => { const r = new FileReader(); r.onload = () => yes(r.result); r.onerror = no; r.readAsDataURL(blob); });

/** Fertiges Bild (data:-Adresse), falls es schon gestickt ist */
export const ready = w => (w && !w.off && pictures.get(keyOf(w))) || null;
/** Bild besorgen, notfalls sticken. keep merkt es sich für den nächsten Start. */
export async function picture(w, { keep = false } = {}) {
  const key = keyOf(w);
  if (!pictures.has(key)) pictures.set(key, await dataUrl((await sticke({ wappen: w })).blob));
  if (keep) try { localStorage.setItem(STORE, JSON.stringify({ key, url: pictures.get(key) })); } catch { /* Speicher voll: beim nächsten Start neu sticken */ }
  return pictures.get(key);
}
