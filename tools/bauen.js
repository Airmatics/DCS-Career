// Nach jeder Änderung an der Seite ausführen:  node bauen.js
// Schreibt sw.js neu: die Liste aller Dateien mit ihrer Prüfsumme. Daran erkennt der Browser eine neue Version.
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const root = ['seite', '../docs'].map(x => path.join(__dirname, x)).find(x => fs.existsSync(x)), files = {};
(function walk(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true }).sort((a, b) => (a.name < b.name ? -1 : 1))) {
    const full = path.join(dir, e.name), rel = path.relative(root, full).replace(/\\/g, '/');
    if (rel === 'images' || e.name[0] === '.') continue;   // nur für die Beschreibung auf GitHub
    if (e.isDirectory()) walk(full);
    else if (rel !== 'sw.js') files[rel] = crypto.createHash('sha256').update(fs.readFileSync(full)).digest('hex').slice(0, 12);
  }
})(root);
const version = crypto.createHash('sha256').update(JSON.stringify(files)).digest('hex').slice(0, 10);

fs.writeFileSync(path.join(root, 'sw.js'), `// Von bauen.js erzeugt. Hält die Seite für den Betrieb ohne Internet bereit. Das Logbuch selbst liegt woanders (js/lager.js).
const VERSION = '${version}', FILES = ${JSON.stringify(files)};
const CACHE = 'dcs-career-' + VERSION, LIST = '__liste';

// Neue Version: Unverändertes aus dem alten Speicher übernehmen, nur den Rest laden. Erst wenn alles da ist, gilt sie.
self.addEventListener('install', e => e.waitUntil((async () => {
  const now = await caches.open(CACHE), olds = [];
  for (const k of (await caches.keys()).filter(k => k.startsWith('dcs-career-') && k !== CACHE)) { const c = await caches.open(k), l = await c.match(LIST); if (l) olds.push([c, await l.json()]); }
  const todo = Object.entries(FILES);
  await Promise.all(Array.from({ length: 8 }, async () => {
    for (let x; (x = todo.pop());) {
      const [name, hash] = x, from = olds.find(([, l]) => l[name] === hash), kept = from && await from[0].match(name);
      const r = kept || await fetch(name, { cache: 'no-cache' });
      if (!r.ok) throw new Error(name + ': ' + r.status);
      await now.put(name, r);
    }
  }));
  await now.put(LIST, new Response(JSON.stringify(FILES)));
})()));
self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith('dcs-career-') && k !== CACHE) await caches.delete(k);
  await self.clients.claim();
})()));
self.addEventListener('message', e => { if (e.data === 'los') self.skipWaiting(); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url), base = new URL('./', self.location).pathname;
  if (e.request.method !== 'GET' || u.origin !== self.location.origin || !u.pathname.startsWith(base)) return;
  const name = decodeURIComponent(u.pathname.slice(base.length)) || 'index.html';
  if (name in FILES) e.respondWith(caches.open(CACHE).then(c => c.match(name)).then(r => r || fetch(e.request)));
});
`);
console.log(`Version ${version}, ${Object.keys(files).length} Dateien`);
