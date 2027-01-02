// Ersetzt DCS-Career.exe: beantwortet dieselben Anfragen wie das Windows-Programm, aber direkt im Browser.
// Alles bleibt auf diesem PC. Die Seite lädt nur ihre eigenen Dateien und schickt nichts ins Internet.
import { atomic, entries, get, put, remove } from './lager.js';
import { askAgain, keep, loadFolders, pickFor, dir, waiting } from './ordner.js';
import * as aufnahmen from './aufnahmen.js';
import * as austausch from './austausch.js';
import * as sicherung from './sicherung.js';
import { tr } from './sprache.js';

export const VERSION = '2.1';
const EMPTY = '{"version":1,"activePilotId":null,"pilots":[],"awards":{}}', HISTORY = 20, MAX_IMAGE = 25 * 1024 * 1024;

// ---------------------------------------------------------------- Bilder

const urls = new Map();   // eigene Bilder: Name -> Adresse im Speicher des Fensters
export const ownImage = name => urls.get(name) || '';
const hang = (name, blob) => urls.set(name, URL.createObjectURL(blob));

async function addImage(blob) {
  if (blob.size > MAX_IMAGE) return fail(413, tr('Das Bild ist zu groß (höchstens 25 MB).'));
  const b = new Uint8Array(await blob.slice(0, 12).arrayBuffer()), has = (at, ...x) => x.every((v, i) => b[at + i] === v);
  const ext = has(0, 0x89, 0x50, 0x4e, 0x47) ? 'png' : has(0, 0xff, 0xd8, 0xff) ? 'jpg' : has(0, 0x47, 0x49, 0x46) ? 'gif' : has(0, 0x52, 0x49, 0x46, 0x46) && has(8, 0x57, 0x45, 0x42, 0x50) ? 'webp' : null;
  if (!ext) return fail(415, tr('Nur PNG, JPG, WebP oder GIF.'));
  const name = `${crypto.randomUUID().replace(/-/g, '')}.${ext}`;
  await put('bilder', name, { blob, at: Date.now() }); hang(name, blob);
  return answer({ name });
}
/** Löscht Bilder, die weder im aktuellen Stand noch in einem älteren vorkommen. Ganz neue bleiben: ein anderes Fenster speichert sie vielleicht gerade. */
async function sweep() {
  const texts = [await get('kv', 'logbuch') || '', ...(await entries('staende')).map(x => x[1])], used = new Set(texts.flatMap(t => t.match(/[0-9a-f]{32}\.(png|jpg|gif|webp)/g) || []));
  for (const [name, x] of await entries('bilder')) if (!used.has(name) && Date.now() - x.at > 864e5) { await remove('bilder', name); urls.delete(name); }
}

// ---------------------------------------------------------------- Logbuch

const answer = (o, status = 200, headers = {}) => new Response(typeof o === 'string' ? o : JSON.stringify(o), { status, headers });
const fail = (status, error) => answer({ error }, status);

async function read() {
  const [text, rev] = await atomic(['kv'], 'readonly', (s, done) => { const a = s.kv.get('logbuch'), b = s.kv.get('stand'); b.onsuccess = () => done([a.result || EMPTY, b.result || 0]); });
  if (!sicherung.valid(text)) return fail(500, tr('Das gespeicherte Logbuch ist beschädigt. Lade unter „Daten und Sicherung“ deine letzte Sicherung.'));
  return answer(text, 200, { 'X-Rev': String(rev), 'X-Version': VERSION });
}

/** Speichert nur, wenn seit dem Laden niemand anders gespeichert hat. Vor der ersten Änderung des Tages und vor dem Löschen eines Piloten bleibt der alte Stand erhalten. */
async function store(text, rev, backup) {
  if (!sicherung.valid(text)) return fail(400, tr('Ungültige Daten.'));
  const now = await atomic(['kv', 'staende'], 'readwrite', (s, done) => {
    const at = s.kv.get('stand'), old = s.kv.get('logbuch'), days = s.staende.getAllKeys();
    days.onsuccess = () => {
      if (String(at.result || 0) !== rev) return done(null);
      const day = new Date().toLocaleDateString('sv-SE');
      if (old.result) { if (!days.result.includes(day)) s.staende.put(old.result, day); else if (backup) s.staende.put(old.result, sicherung.stampKey()); }
      days.result.sort().slice(0, Math.max(0, days.result.length - HISTORY)).forEach(k => s.staende.delete(k));
      s.kv.put(text, 'logbuch'); s.kv.put(+rev + 1, 'stand'); done(+rev + 1);
    };
  });
  if (now === null) return fail(409, tr('Die Daten wurden in einem anderen Fenster geändert.'));
  sicherung.soon();
  return answer({ ok: true }, 200, { 'X-Rev': String(now) });
}

// ---------------------------------------------------------------- Anfragen

const ok = async p => { await p; return answer({ ok: true }); };
const ROUTES = {
  'GET /api/data': read,
  'PUT /api/data': (q, body, h) => store(body, h['X-Rev'], h['X-Backup'] === '1'),
  'POST /api/image': (q, body) => addImage(body),
  'GET /api/dcs': async () => answer(await aufnahmen.status()),
  'GET /api/dcs/session': async q => { const s = await aufnahmen.session(q.get('id')); return s ? answer(s) : fail(404, tr('Diese Aufzeichnung gibt es nicht mehr.')); },
  'POST /api/dcs/choose': async () => answer({ ok: await aufnahmen.choose() }),
  'POST /api/dcs/install': () => ok(aufnahmen.install()),
  'POST /api/dcs/uninstall': () => ok(aufnahmen.uninstall()),
  'GET /api/squad': async q => answer(await austausch.listFiles(q.get('known'))),
  'POST /api/squad/choose': async () => answer({ folder: await austausch.choose() }),
  'POST /api/squad/leave': () => ok(austausch.leave()),
  'PUT /api/squad/file': async (q, body) => { await austausch.save(q.get('name'), q.get('where'), body); await changedFriends(q.get('where')); return answer({ ok: true }); },
  'DELETE /api/squad/file': async q => { await austausch.drop(q.get('name'), q.get('where')); await changedFriends(q.get('where')); return answer({ ok: true }); },
  'GET /api/backup': async () => answer(await sicherung.info()),
  'POST /api/backup/choose': async () => answer(await sicherung.choose() || { off: true }),
  'POST /api/backup/start': () => ok(sicherung.start()),
  'POST /api/backup/look': async () => answer(await sicherung.look() || {}),
  'POST /api/backup/take': () => ok(sicherung.take()),
  'POST /api/backup/back': q => ok(sicherung.goBack(q.get('key'))),
  'GET /api/folders': async () => answer({ waiting: await waiting() }),
  'POST /api/folders/ask': async () => { const all = await askAgain(); aufnahmen.refreshHook(); sicherung.soon(); return answer({ ok: all }); },
  'POST /api/game/choose': async () => { const h = await pickFor('spiel'); if (h && !(await dir(h, 'CoreMods'))) return fail(400, tr`In „${h.name}“ liegt kein DCS. Gebraucht wird der Ordner, in dem DCS World installiert ist.`); if (h) await keep('spiel', h); return answer({ ok: !!h }); },
};
const changedFriends = async where => { if (where === 'own') { await put('kv', 'gesichert', null); sicherung.soon(); } };

/** Wie fetch(), nur ohne Netz */
export async function programm(path, { method = 'GET', body, headers = {} } = {}) {
  const u = new URL(path, 'http://programm'), route = ROUTES[`${method} ${u.pathname}`];
  if (!route) return fail(404, 'Unbekannte Anfrage.');
  try { return await route(u.searchParams, body, headers); } catch (e) { console.warn(method, path, e); return fail(500, e.message); }
}

// ---------------------------------------------------------------- Start

await loadFolders();
for (const [name, x] of await entries('bilder')) hang(name, x.blob);
sweep().catch(e => console.warn('Aufräumen', e.message));
aufnahmen.refreshHook();
sicherung.soon();   // falls beim letzten Mal etwas ungesichert blieb
