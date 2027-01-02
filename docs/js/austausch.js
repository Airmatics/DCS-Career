// Staffel: tauscht Pilotendateien (*.dcspilot) mit Freunden aus.
//   folder: gemeinsamer Ordner (z. B. Dropbox). Jeder legt dort nur seine eigenen Dateien ab und liest die der anderen.
//   own:    Dateien, die von Hand geöffnet wurden. Sie liegen im Speicher des Browsers.
// Inhalte werden hier nicht gedeutet; die Prüfung fremder Daten macht squad.js.
import { access, erase, folder, forget, keep, list, pickFor, write } from './ordner.js';
import { entries, put, remove } from './lager.js';
import { tr } from './sprache.js';

const EXT = '.dcspilot', MAX_FILES = 60, MAX_BYTES = 12 * 1024 * 1024;

/** Alle Pilotendateien. Hat sich seit dem letzten Mal (known) nichts geändert, nur { same: true }. */
export async function listFiles(known) {
  const root = folder('staffel'), how = await access('staffel'), found = [];
  let ok = how === 'ok';
  if (ok) try {
    const all = await Promise.all((await list(root, n => n.toLowerCase().endsWith(EXT))).map(([, h]) => h.getFile()));
    all.sort((a, b) => b.lastModified - a.lastModified || (a.name < b.name ? -1 : 1));
    for (const f of all.slice(0, MAX_FILES)) found.push({ where: 'folder', name: f.name, size: f.size, at: f.lastModified, read: () => (f.size > MAX_BYTES ? null : f.text()) });
  } catch { ok = false; }
  for (const [name, x] of (await entries('freunde')).sort((a, b) => b[1].at - a[1].at).slice(0, MAX_FILES)) found.push({ where: 'own', name: name + EXT, size: x.text.length, at: x.at, read: () => x.text });

  const sig = `${root?.name || ''}|${how}|${ok}|${found.map(f => `${f.where}${f.name}${f.size}.${f.at}`).join('|')}`;
  let hash = 14695981039346656037n; for (const c of sig) hash = BigInt.asUintN(64, (hash ^ BigInt(c.codePointAt(0))) * 1099511628211n);
  const now = hash.toString(16);
  if (now === known) return { same: true };
  let complete = true;
  const files = [];
  for (const f of found) {
    let text = null;
    try { text = await f.read(); } catch { complete = false; }   // wird gerade abgeglichen
    files.push({ name: f.name.slice(0, -EXT.length), where: f.where, text });
  }
  return { folder: root?.name || null, access: how, ok, sig: complete ? now : '', files };   // unvollständig: beim nächsten Mal noch einmal lesen
}

const checked = name => { if (!/^[A-Za-z0-9_-]{1,80}$/.test(name || '')) throw new Error(tr('Ungültiger Dateiname.')); return name; };
const isPilotFile = text => { try { const o = JSON.parse(text); return o?.format === 'dcs-logbuch-pilot' && 'pilot' in o; } catch { return false; } };
async function shared() { if (await access('staffel') !== 'ok') throw new Error(tr('Der gemeinsame Ordner ist gerade nicht erreichbar.')); return folder('staffel'); }

export async function save(name, where, text) {
  checked(name);
  if (text.length > MAX_BYTES) throw new Error(tr('Diese Datei ist zu groß für eine Pilotendatei.'));
  if (!isPilotFile(text)) throw new Error(tr('Das ist keine Pilotendatei.'));
  if (where === 'own') await put('freunde', name, { text, at: Date.now() }); else await write(await shared(), name + EXT, text);
}
export async function drop(name, where) {
  checked(name);
  if (where === 'own') await remove('freunde', name); else await erase(await shared(), name + EXT);
}

export async function choose() {
  const picked = await pickFor('staffel');
  if (!picked) return null;
  try { await write(picked, 'dcs-career-test.tmp', ''); await erase(picked, 'dcs-career-test.tmp'); }
  catch { throw new Error(tr('In diesem Ordner darf das Logbuch nicht schreiben. Bitte einen anderen wählen oder die Freigabe auf „Kann bearbeiten“ stellen.')); }
  await keep('staffel', picked);
  return picked.name;
}
export const leave = () => forget('staffel');
