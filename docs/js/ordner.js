// Ordner, die man selbst freigegeben hat: DCS, Staffel, Sicherung und die DCS-Installation (nur für Bilder).
// Der Browser zeigt dafür sein eigenes Auswahlfenster und fragt um Erlaubnis. Andere Ordner kann die Seite nicht sehen.
import { get, put, remove } from './lager.js';
import { tr } from './sprache.js';

export const CAN_PICK = typeof globalThis.showDirectoryPicker === 'function';   // Edge und Chrome, nicht Firefox
const MODE = { dcs: 'readwrite', staffel: 'readwrite', sicherung: 'readwrite', spiel: 'read' };

const known = new Map();   // Art -> Ordner
export async function loadFolders() {
  for (const kind of Object.keys(MODE)) { const h = await get('kv', `ordner-${kind}`); if (h) known.set(kind, h); }
}
export const folder = kind => known.get(kind) || null;

/** none: nicht gewählt, ask: der Browser will erst wieder gefragt werden, ok: bereit */
export async function access(kind) {
  const h = folder(kind);
  if (!h) return 'none';
  try { return (await h.queryPermission({ mode: MODE[kind] })) === 'granted' ? 'ok' : 'ask'; } catch { return 'ask'; }
}
export const waiting = async () => { const out = []; for (const k of known.keys()) if (await access(k) === 'ask') out.push(k); return out; };
/** Nach einem Klick: alle Ordner wieder freigeben lassen. Wahr, wenn danach keiner mehr wartet. */
export async function askAgain() {
  for (const kind of await waiting()) try { await folder(kind).requestPermission({ mode: MODE[kind] }); } catch { /* abgelehnt oder zu spät */ }
  return !(await waiting()).length;
}

/** Zeigt das Auswahlfenster. null = abgebrochen. Gemerkt wird der Ordner erst mit keep(). */
export async function pick(id, mode = 'read') {
  if (!CAN_PICK) throw new Error(tr('Dieser Browser kann keine Ordner öffnen. Bitte DCS Career in Microsoft Edge oder Google Chrome öffnen.'));
  try { return await showDirectoryPicker({ id: `career-${id}`, mode }); }
  catch (e) { if (e.name === 'AbortError') return null; throw e; }
}
export const pickFor = kind => pick(kind, MODE[kind]);
export async function keep(kind, handle) { known.set(kind, handle); await put('kv', `ordner-${kind}`, handle); }
export async function forget(kind) { known.delete(kind); await remove('kv', `ordner-${kind}`); }

// ---------------------------------------------------------------- Dateien

const gone = e => e.name === 'NotFoundError' || e.name === 'TypeMismatchError';

/** Unterordner "a/b", null wenn es ihn nicht gibt */
export async function dir(root, path, create = false) {
  let at = root;
  try { for (const part of path.split('/').filter(Boolean)) at = await at.getDirectoryHandle(part, { create }); return at; }
  catch (e) { if (gone(e)) return null; throw e; }
}
/** Datei "a/b.txt" zum Lesen, null wenn es sie nicht gibt */
export async function file(root, path) {
  const cut = path.lastIndexOf('/'), d = await dir(root, path.slice(0, Math.max(0, cut)));
  try { return d && await (await d.getFileHandle(path.slice(cut + 1))).getFile(); }
  catch (e) { if (gone(e)) return null; throw e; }
}
/** Schreibt vollständig oder gar nicht: der Browser tauscht die Datei erst am Ende aus. */
export async function write(root, path, content) {
  const cut = path.lastIndexOf('/'), d = await dir(root, path.slice(0, Math.max(0, cut)), true);
  const out = await (await d.getFileHandle(path.slice(cut + 1), { create: true })).createWritable();
  try { await out.write(content); } catch (e) { await out.abort().catch(() => {}); throw e; }
  await out.close();
}
export async function erase(root, path) {
  const cut = path.lastIndexOf('/'), d = await dir(root, path.slice(0, Math.max(0, cut)));
  try { await d?.removeEntry(path.slice(cut + 1)); } catch (e) { if (!gone(e)) throw e; }
}
/** Namen und Zugriffe aller Dateien eines Ordners */
export async function list(d, test = () => true) {
  const out = [];
  for await (const [name, h] of d.entries()) if (h.kind === 'file' && test(name)) out.push([name, h]);
  return out;
}
