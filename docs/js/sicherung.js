// Sicherung in einen eigenen Ordner und Laden von dort.
// Aufbau wie der Ordner „Daten“ des Windows-Programms: data.json, bilder\, freunde\, sicherungen\. Deshalb lassen sich auch dessen Daten laden.
//
// Geschrieben wird nur in den Unterordner „DCS-Career-Sicherung“ des gewählten Ordners, nie in den Ordner selbst.
// Wer versehentlich den Datenordner des Windows-Programms wählt, verliert dort also nichts.
import { atomic, entries, get, put } from './lager.js';
import { access, dir, erase, file, folder, keep, list, pick, pickFor, write } from './ordner.js';
import { tr } from './sprache.js';

export const SUB = 'DCS-Career-Sicherung';
const KEEP = 40, IMAGE = /^[0-9a-f]{32}\.(png|jpg|gif|webp)$/;

/** null = abgebrochen. Liegt im Ordner schon eine andere Sicherung, kommt sie als { found } zurück, und start() oder take() entscheidet, wie es weitergeht. */
export async function choose() {
  const root = await pickFor('sicherung');
  if (!root) return null;
  const d = await dir(root, SUB), old = d && await file(d, 'data.json'), text = old && await old.text();
  target = root;
  if (!text || !valid(text) || text === await get('kv', 'logbuch')) { await start(); return {}; }
  picked = { d, text };
  return { found: { ...count(text), at: old.lastModified } };
}
let target = null;
/** Sichert ab jetzt in den gewählten Ordner. Was dort schon liegt, bleibt unter „sicherungen“ erhalten. */
export async function start() {
  const old = await file(target, `${SUB}/data.json`);
  if (old) await write(target, `${SUB}/sicherungen/data-${stampKey(new Date(old.lastModified))}.json`, old);
  await keep('sicherung', target); await put('kv', 'gesichert', null); target = picked = null;
  await save();
}

// ---------------------------------------------------------------- Schreiben

const state = { busy: null, again: false, timer: 0, error: null };
/** Nach einer Änderung: kurz warten, falls gleich noch eine kommt */
export const soon = () => { clearTimeout(state.timer); state.timer = setTimeout(() => save().catch(e => console.warn('Sicherung', e.message)), 800); };

/** Schreibt den aktuellen Stand, falls er noch nicht gesichert ist. Läuft nie doppelt. */
export function save() {
  if (state.busy) { state.again = true; return state.busy; }
  return state.busy = (async () => {
    try { do { state.again = false; await saveNow(); } while (state.again); state.error = null; }
    catch (e) { state.error = e.message; throw e; }
    finally { state.busy = null; }
  })();
}

async function saveNow() {
  if (await access('sicherung') !== 'ok') return;
  const rev = await get('kv', 'stand'), text = await get('kv', 'logbuch');
  if (!text || (await get('kv', 'gesichert'))?.rev === rev) return;
  const root = await dir(folder('sicherung'), SUB, true), day = new Date().toLocaleDateString('sv-SE');
  // Den bisherigen Stand einmal am Tag aufheben, dann erst überschreiben
  const old = await file(root, 'data.json'), daily = `sicherungen/data-${day}.json`;
  if (old && !(await file(root, daily))) await write(root, daily, old);
  const images = await dir(root, 'bilder', true), there = new Set((await list(images)).map(([n]) => n));
  for (const [name, x] of await entries('bilder')) if (!there.has(name)) await write(images, name, x.blob);
  const pals = await dir(root, 'freunde', true), now = new Map((await entries('freunde')).map(([n, x]) => [`${n}.dcspilot`, x.text]));
  for (const [name] of await list(pals)) if (!now.has(name)) await erase(pals, name);
  for (const [name, t] of now) await write(pals, name, t);
  await write(root, 'data.json', text);
  const kept = await dir(root, 'sicherungen', true);
  for (const [name] of (await list(kept, n => /^data-.*\.json$/.test(n))).sort((a, b) => (a[0] < b[0] ? 1 : -1)).slice(KEEP)) await erase(kept, name);
  await put('kv', 'gesichert', { rev, at: Date.now() });
}

export async function info() {
  const rev = await get('kv', 'stand'), last = await get('kv', 'gesichert'), how = await access('sicherung');
  return { access: how, folder: folder('sicherung')?.name || null, at: last?.at || null, current: !!last && last.rev === rev, error: state.error,
    safe: await navigator.storage?.persisted?.().catch(() => false) || false,
    history: (await entries('staende')).sort((a, b) => (a[0] < b[0] ? 1 : -1)).map(([key, text]) => ({ key, ...count(text) })) };
}
const count = text => { try { const d = JSON.parse(text); return { pilots: d.pilots.map(p => p.callsign || p.name), flights: d.pilots.reduce((n, p) => n + p.sorties.length, 0) }; } catch { return { pilots: [], flights: 0 }; } };

// ---------------------------------------------------------------- Laden

let picked = null;
/** Ordner zum Laden wählen und nachsehen, was darin liegt. null = abgebrochen. */
export async function look() {
  const root = await pick('laden'); if (!root) return null;
  target = null;
  for (const where of ['', SUB, 'Daten']) {
    const d = where ? await dir(root, where) : root, f = d && await file(d, 'data.json');
    if (!f) continue;
    const text = await f.text();
    if (!valid(text)) throw new Error(tr('Die Datei data.json in diesem Ordner ist beschädigt. Im Unterordner „sicherungen“ liegen ältere Stände.'));
    picked = { d, text };
    return { ...count(text), at: f.lastModified };
  }
  throw new Error(tr`In „${root.name}“ liegt kein Logbuch. Gesucht wird der Ordner mit der Datei data.json, also „Daten“ oder „${SUB}“.`);
}
export const valid = text => { try { const d = JSON.parse(text); return Array.isArray(d?.pilots) && d.pilots.every(p => p && p.id && Array.isArray(p.sorties) && Array.isArray(p.airframes)); } catch { return false; } };

/** Übernimmt den gewählten Ordner. Der bisherige Stand bleibt unter „Ältere Stände“ erhalten. */
export async function take() {
  if (!picked) throw new Error(tr('Bitte zuerst einen Ordner wählen.'));
  const { d, text } = picked, images = [], pals = [], at = Date.now();
  const box = await dir(d, 'bilder'); if (box) for (const [name, h] of await list(box, n => IMAGE.test(n))) images.push([name, new Blob([await (await h.getFile()).arrayBuffer()], { type: `image/${name.split('.')[1].replace('jpg', 'jpeg')}` })]);
  const own = await dir(d, 'freunde'); if (own) for (const [name, h] of await list(own, n => n.endsWith('.dcspilot'))) pals.push([name.slice(0, -9), await (await h.getFile()).text()]);
  await atomic(['kv', 'bilder', 'freunde', 'staende'], 'readwrite', s => {
    images.forEach(([n, blob]) => s.bilder.put({ blob, at }, n));
    pals.forEach(([n, t]) => s.freunde.put({ text: t, at }, n));
    replace(s, text);
  });
  picked = null;
  if (target) await start();
}
/** Einen älteren Stand zurückholen */
export async function goBack(key) {
  const text = await get('staende', key);
  if (!text || !valid(text)) throw new Error(tr('Dieser Stand ist nicht mehr lesbar.'));
  await atomic(['kv', 'staende'], 'readwrite', s => replace(s, text));
}
function replace(s, text) {
  const old = s.kv.get('logbuch'), rev = s.kv.get('stand');
  rev.onsuccess = () => {
    if (old.result) s.staende.put(old.result, stampKey());
    s.kv.put(text, 'logbuch'); s.kv.put((rev.result || 0) + 1, 'stand');
  };
}
export const stampKey = (d = new Date()) => d.toLocaleString('sv-SE').replace(' ', '_').replace(/:/g, '');
