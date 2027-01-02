// Nur zum Testen: liefert die Seite unter derselben Adresse aus, die er später im Internet hätte (…/DCS-Career/).
// Erreichbar ist er nur von diesem PC.
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.resolve(process.argv[2] || ['seite', '../docs'].map(x => path.join(__dirname, x)).find(x => fs.existsSync(x))), BASE = '/DCS-Career/', PORT = +process.argv[3] || 47900;
const TYPES = { html: 'text/html; charset=utf-8', css: 'text/css; charset=utf-8', js: 'text/javascript; charset=utf-8', webmanifest: 'application/manifest+json', png: 'image/png', jpg: 'image/jpeg', webp: 'image/webp' };

// Im Internet zählt Groß- und Kleinschreibung, in Windows nicht. Hier deshalb auch.
const exact = full => { for (let f = full; f.length > ROOT.length; f = path.dirname(f)) if (!fs.readdirSync(path.dirname(f)).includes(path.basename(f))) return false; return true; };

const server = http.createServer((req, res) => {
  const p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (p === '/' || p === '/DCS-Career') { res.writeHead(302, { Location: BASE }); return res.end(); }
  const full = path.resolve(ROOT, p.slice(BASE.length) || 'index.html');
  if (!p.startsWith(BASE) || !full.startsWith(ROOT + path.sep) || !fs.existsSync(full) || !fs.statSync(full).isFile() || !exact(full)) { res.writeHead(404); return res.end('404'); }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(full).slice(1)] || 'application/octet-stream', 'Cache-Control': 'max-age=600' });
  fs.createReadStream(full).pipe(res);
});
server.on('error', e => { console.log(e.code === 'EADDRINUSE' ? 'Die Testseite laeuft schon.' : e.message); process.exit(e.code === 'EADDRINUSE' ? 0 : 1); });
server.listen(PORT, '127.0.0.1', () => console.log(`Testseite: http://localhost:${PORT}${BASE}   (dieses Fenster offen lassen, zum Beenden schliessen)`));
