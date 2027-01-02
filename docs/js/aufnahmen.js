// Verbindung zu DCS World: richtet das Aufzeichnungsskript ein und stellt die Aufzeichnungen bereit. Ausgewertet werden sie in dcs.js.
// Geschrieben wird im DCS-Ordner nur:  Scripts\Hooks\DCS-Logbuch.lua  und  Logbuch\*.debrief.log
import { CAN_PICK, access, dir, erase, file, folder, keep, list, pickFor, write } from './ordner.js';
import { tr } from './sprache.js';

const HOOK = 'Scripts/Hooks/DCS-Logbuch.lua';
const ready = new Set();   // fertige Aufzeichnungen ändern sich nicht mehr

const isDcs = async d => !!(await file(d, 'Config/options.lua'));
/** Der gewählte Ordner selbst oder, bei "Gespeicherte Spiele", die DCS-Ordner darin (DCS, DCS.openbeta ...) */
async function foldersIn(root) {
  if (await isDcs(root)) return [root];
  const out = [];
  for await (const [name, h] of root.entries()) if (h.kind === 'directory' && /^DCS/i.test(name) && await isDcs(h)) out.push(h);
  return out.sort((a, b) => (a.name < b.name ? -1 : 1));
}
const folders = async () => (await access('dcs') === 'ok' ? foldersIn(folder('dcs')) : []);

export async function choose() {
  const picked = await pickFor('dcs');
  if (!picked) return false;
  if (!(await foldersIn(picked)).length) {
    if (await dir(picked, 'CoreMods')) throw new Error(tr('Das ist der Programmordner von DCS. Gebraucht wird der Ordner „DCS“ unter „Gespeicherte Spiele“.'));
    throw new Error(tr`In „${picked.name}“ liegen keine Einstellungen von DCS. Gebraucht wird der Ordner „DCS“ unter „Gespeicherte Spiele“. Gibt es ihn nicht, starte DCS einmal.`);
  }
  await keep('dcs', picked);
  return true;
}

// ---------------------------------------------------------------- Skript

const source = async () => { const r = await fetch('dcs/DCS-Logbuch.lua'); if (!r.ok) throw new Error(tr('Das Aufzeichnungsskript konnte nicht geladen werden.')); return new Uint8Array(await r.arrayBuffer()); };
const same = (a, b) => a.length === b.length && a.every((x, i) => x === b[i]);

export async function install() {
  const lua = await source(), all = await folders();
  if (!all.length) throw new Error(tr('Der DCS-Ordner ist gerade nicht erreichbar.'));
  for (const f of all) {
    try { await write(f, HOOK, lua); } catch (e) { throw new Error(tr`Der Browser durfte das Skript nicht ablegen (${e.name}). Du kannst es selbst kopieren, der Weg steht unten im Fenster.`); }
    const there = await file(f, HOOK);
    if (!there || !same(new Uint8Array(await there.arrayBuffer()), lua)) throw new Error(tr('Das Skript ist nicht richtig angekommen. Bitte noch einmal versuchen.'));
  }
}
export async function uninstall() { for (const f of await folders()) await erase(f, HOOK); }

/** Nach einem Update das eigene, schon eingerichtete Skript auffrischen */
export async function refreshHook() {
  try {
    const all = await folders(); if (!all.length) return;
    const lua = await source();
    for (const f of all) { const h = await file(f, HOOK); if (h && !same(new Uint8Array(await h.arrayBuffer()), lua)) await write(f, HOOK, lua); }
  } catch (e) { console.warn('Skript', e.message); }   // DCS läuft evtl. gerade; beim nächsten Start erneut
}

// ---------------------------------------------------------------- Aufzeichnungen

export async function status() {
  const how = CAN_PICK ? await access('dcs') : 'never', found = [], sessions = [];
  for (const f of await folders()) {
    found.push({ name: f.name, path: f.name, installed: !!(await file(f, HOOK)) });
    const records = await dir(f, 'Logbuch'); if (!records) continue;
    const all = new Map(await list(records)), names = [...all.keys()].map(n => /^(\d{8}-\d{6})\.jsonl$/.exec(n)?.[1]).filter(Boolean).sort();
    for (const [i, n] of names.entries()) {
      const id = `${f.name}/${n}`;
      if (!ready.has(id)) try { if (await isReady(f, records, all, n, i < names.length - 1)) ready.add(id); } catch (e) { console.warn(id, e.message); }   // wird gerade geschrieben
      sessions.push({ id, ready: ready.has(id) });
    }
  }
  return { access: how, chosen: folder('dcs')?.name || null, folders: found, sessions };
}

async function isReady(f, records, all, n, newer) {
  if (newer && all.has(`${n}.debrief.log`)) return true;
  const rec = await all.get(`${n}.jsonl`).getFile(), age = (Date.now() - rec.lastModified) / 1000;
  // Ohne "stop" wurde DCS hart beendet: fertig, sobald DCS nicht mehr läuft oder die nächste Mission begonnen hat.
  if (!/"e":"stop"/.test(await rec.slice(-200).text()) && !newer && (age < 60 || !(await dcsClosed(f, rec.lastModified)))) return false;
  if (all.has(`${n}.debrief.log`) || await takeDebrief(f, records, n, rec.lastModified)) return true;
  return age > 20;   // DCS schreibt die Auswertung kurz nach dem Missionsende: einen Moment darauf warten
}

/** Ob DCS läuft, sieht der Browser nicht. Das Protokoll von DCS verrät es: Abschlusszeile, neu begonnen oder seit Stunden still. */
async function dcsClosed(f, since) {
  const old = await file(f, 'Logs/dcs.log.old'), log = await file(f, 'Logs/dcs.log');
  if (!log || old && old.lastModified > since) return true;
  if (log.lastModified >= since - 5000 && /=== Log closed|Renderer::shutdown/.test(await log.slice(-4000).text())) return true;
  return Date.now() - Math.max(since, log.lastModified) > 3 * 3600e3;
}

async function takeDebrief(f, records, n, ended) {
  const log = await file(f, 'Logs/debrief.log'); if (!log) return false;
  const after = (log.lastModified - ended) / 1000;
  if (after < -5 || after > 180) return false;
  const text = await log.text(), from = text.indexOf('\nevents');
  if (from < 0 || !text.trimEnd().endsWith('end of events') && Date.now() - log.lastModified < 5000) return false;
  await write(records, `${n}.debrief.log`, text.slice(from + 1));
  return true;
}

export async function session(id) {
  const [name, n] = (id || '').split('/'), f = /^\d{8}-\d{6}$/.test(n) && (await folders()).find(x => x.name === name), records = f && await dir(f, 'Logbuch');
  const rec = records && await file(records, `${n}.jsonl`);
  if (!rec) return null;
  const debrief = await file(records, `${n}.debrief.log`), types = await file(records, 'typen.json');
  return { record: await rec.text(), debrief: debrief ? await debrief.text() : '', types: types ? await types.text() : '{}' };
}
