// Speicher im Browser (IndexedDB). Alles bleibt auf diesem PC, nichts davon geht ins Internet.
//   kv           Logbuch, Stand, Sprache, gewählte Ordner
//   bilder       hochgeladene Bilder: Name -> { blob, at }
//   freunde      von Hand geöffnete Pilotendateien: Name -> { text, at }
//   staende      ältere Stände des Logbuchs: "2027-01-02" oder "2027-01-02_153000" -> Text
// Läuft auch im Worker, der die Wappen stickt (Sprache).

const STORES = ['kv', 'bilder', 'freunde', 'staende'];
let opened = null;
const open = () => opened ||= new Promise((yes, no) => {
  const r = indexedDB.open('dcs-career', 1);
  r.onupgradeneeded = () => STORES.forEach(s => r.result.createObjectStore(s));
  r.onsuccess = () => { r.result.onversionchange = () => r.result.close(); yes(r.result); };
  r.onerror = () => { opened = null; no(r.error); };
});

/** Führt work(stores) in einem Zug aus: ganz oder gar nicht. work darf ein Ergebnis über done(wert) melden. */
export async function atomic(names, mode, work) {
  const db = await open();
  return new Promise((yes, no) => {
    const t = db.transaction(names, mode), s = Object.fromEntries(names.map(n => [n, t.objectStore(n)]));
    let result;
    t.oncomplete = () => yes(result);
    t.onerror = t.onabort = () => no(t.error || new Error('IndexedDB'));
    work(s, v => { result = v; }, t);
  });
}
const one = (store, mode, f) => atomic([store], mode, (s, done) => { const r = f(s[store]); if (r) r.onsuccess = () => done(r.result); });

export const get = (store, key) => one(store, 'readonly', s => s.get(key));
export const put = (store, key, value) => one(store, 'readwrite', s => { s.put(value, key); });
export const remove = (store, key) => one(store, 'readwrite', s => { s.delete(key); });
export const keys = store => one(store, 'readonly', s => s.getAllKeys());
/** Alle Einträge als [Schlüssel, Wert] */
export const entries = store => atomic([store], 'readonly', (s, done) => {
  const k = s[store].getAllKeys(), v = s[store].getAll();
  v.onsuccess = () => done(k.result.map((x, i) => [x, v.result[i]]));
});
