// Hintergrund-Thread der Stickerei: Auftrag rein, fertiges Bild raus.
//   { wappen }              Staffelwappen, Antwort { blob }
//   { patch, art: 'webp' }  eigener Patch, 512 Pixel, Antwort { blob }.  art: 'png' ist das große Bild zum Verschicken
//   { patch, art: 'bild', neu: true }  für die Bühne im Editor, Antwort { bild }. Kommt währenddessen ein neuer Auftrag, endet der alte mit { stopp: true }
//   { lage }                einzelne Lage zum Verschieben, Antwort { bild, x, y, w, h } mit Maßen in Entwurfseinheiten
// Der erste Auftrag kommt sofort nach dem Start. Darum wird hier oben nichts geladen, die Teile kommen erst bei Bedarf.
let newest = 0;
const STOPP = Symbol();

async function sticke({ id, wappen, patch, art, lage }) {
  if (wappen) { const { stickeWappen } = await import('./wappen.js'); return { blob: await (await (await stickeWappen(wappen)).finish()).convertToBlob({ type: 'image/webp', quality: .9 }) }; }
  const { stickePatch, stickeLage } = await import('./patch.js');
  if (lage) {
    const P = stickeLage(lage), n = 1536; let x0 = n, y0 = n, x1 = 0, y1 = 0; for (let y = 0, i = 0; y < n; y++) for (let x = 0; x < n; x++, i++) if (P.A[i]) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    if (x1 < x0) return { bild: null };
    [x0, y0] = [x0, y0].map(v => Math.max(0, (v >> 1) - 1)); [x1, y1] = [x1, y1].map(v => Math.min(768, (v >> 1) + 2)); const w = x1 - x0, h = y1 - y0, c = new OffscreenCanvas(w, h); c.getContext('2d').drawImage(await P.finish({ q: 2, shadow: false }), -x0, -y0);
    return { bild: c.transferToImageBitmap(), x: x0 / 1.5 - 256, y: y0 / 1.5 - 256, w: w / 1.5, h: h / 1.5 };
  }
  if (art !== 'bild') {
    const P = await stickePatch(patch); if (art !== 'png') return { blob: await (await P.finish()).convertToBlob({ type: 'image/webp', quality: .9 }) };
    const c = new OffscreenCanvas(1024, 1024), g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(await P.finish({ q: 1 }), 0, 0, 1024, 1024); return { blob: await c.convertToBlob({ type: 'image/png' }) };
  }
  const pause = () => new Promise(r => setTimeout(r)).then(() => { if (id !== newest) throw STOPP; }), P = await stickePatch(patch, pause);
  return { bild: (await P.finish({ q: 2 })).transferToImageBitmap() };
}

self.onmessage = async ({ data }) => {
  if (data.neu) newest = data.id;
  try { const r = await sticke(data); self.postMessage({ ...r, id: data.id }, r.bild ? [r.bild] : []); }
  catch (x) { self.postMessage(x === STOPP ? { id: data.id, stopp: true } : { id: data.id, error: String(x?.stack || x) }); }
};
