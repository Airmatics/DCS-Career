// Bilder der Muster aus der DCS-Installation dieses PCs. Sie werden nur angezeigt, nicht kopiert und nicht mitgeliefert.
// Dafür muss man einmal den Ordner von DCS World freigeben. Liegt er unter „C:\Programme“, erlaubt der Browser das nicht.
// Reihenfolge im Hangar: eigenes Bild, Spielbild, Zeichnung der Beladungsseite, eigene Silhouette (ohne DCS).
import { tr } from './sprache.js';
import { access, file, folder } from './ordner.js';

const CA = 'CoreMods/aircraft/', MA = 'Mods/aircraft/', WW = 'CoreMods/WWII Units/ImagesGUI/', LU = 'MissionEditor/data/images/Loadout/Units/', ST = 'Scripts/UI/StartHereMissions/ui/images/';

// Muster: [Spielbilder, Zeichnungen]. Nach @ steht der Ausschnitt als Anteil: links, oben, Breite, Höhe.
const BILDER = {
  'A-10A Thunderbolt II': [[], [`${CA}A-10/ImagesGUI/A-10A.png`]],
  'A-10C II Tank Killer': [[], [`${CA}A-10/ImagesGUI/A-10A.png`]],
  'AJS 37 Viggen': [[`${CA}AJS37/Encyclopedia/Plane/viggen.png`], [`${CA}AJS37/ImagesGUI/AJS37.png`]],
  'AV-8B N/A Harrier': [[`${CA}AV8BNA/Encyclopedia/Plane/AV8BNA.png`], [`${CA}AV8BNA/ImagesGUI/AV8BNA.png`, `${LU}BAE_Harrier.png`]],
  'C-101 Aviojet': [[], [`${CA}C-101/ImagesGUI/C-101CC.png`]],
  'F-4E Phantom II': [[`${CA}F-4E/Encyclopedia/Plane/F-4E-45MC.png`], [`${LU}F-4E.png`]],
  'F-5E Tiger II': [[`${MA}F-5E 2024/Skins/1/ME/base-menu-window.png@.12,.2,.75,.527`], [`${CA}F-5E/ImagesGUI/F-5E.png`]],
  'F-14A/B Tomcat': [[`${MA}F14/Skins/ME/base-menu-window.png`, `${CA}F14/Encyclopedia/Plane/f-14b.png@0,.12,1,.76`], [`${CA}F14/ImagesGUI/F-14B.png`, `${LU}F-14A.png`]],
  'F-15C Eagle': [[], [`${LU}F-15C.png`]],
  'F-15E Strike Eagle': [[`${MA}F-15E/Theme/1/ME/base-menu-window.png`, `${CA}F-15E/Encyclopedia/Plane/F-15E.png`], [`${LU}F-15E.png`]],
  'F-16C Viper': [[`MissionEditor/images/server-image-default.png`], [`${CA}F-16C/ImagesGUI/F-16C.png`, `${LU}F-16C.png`]],
  'F/A-18C Hornet': [[`${ST}fa18c-mis-3.png@0,.2,1,.8`], [`${CA}FA-18C/ImagesGUI/FA-18A.png`]],
  'F-86F Sabre': [[`${CA}F-86/Encyclopedia/Plane/F-86F.png`], [`${CA}F-86/ImagesGUI/F-86F Sabre.png`]],
  'JF-17 Thunder': [[], [`${CA}ChinaAssetPack/ImagesGUI/JF-17.png`]],
  'L-39 Albatros': [[], [`${CA}L-39/ImagesGUI/L-39C.png`, `${LU}L-39ZA.png`]],
  'M-2000C Mirage': [[`${CA}M-2000C/Encyclopedia/Plane/M-2000C.png`], [`${CA}M-2000C/ImagesGUI/M-2000C.png`]],
  'MB-339': [[], [`${CA}MB-339/ImagesGUI/MB-339A.png`]],
  'MiG-15bis': [[`${CA}MiG-15bis/Encyclopedia/Plane/MiG-15bis.png`], [`${CA}MiG-15bis/ImagesGUI/MiG-15bis.png`]],
  'MiG-19P Farmer': [[`${CA}MiG-19P/Encyclopedia/Plane/MiG-19P.png`], [`${CA}MiG-19P/ImagesGUI/MiG-19P_FarmerB.png`]],
  'MiG-21bis Fishbed': [[], [`${CA}MiG-21bis/ImagesGUI/MiG-21.png`]],
  'MiG-29 Fulcrum': [[], [`${CA}MiG-29-Fulcrum/ImagesGUI/MiG-29-Fulcrum.png`, `${LU}MIG-29.png`]],
  'Mirage F1': [[], [`${CA}Mirage-F1/ImagesGUI/Mirage-F1.png`]],
  'Su-25 Frogfoot': [[], [`${LU}Su-25.png`]],
  'Su-25T Frogfoot': [[`${MA}Su-25T/Theme/ME/base-menu-window.png@.1,.2,.85,.598`, `CoreMods/WWII Units/Theme/ME/base-menu-window.png@.1,.2,.85,.598`], [`${LU}Su-25T.png`]],
  'Su-27 Flanker': [[`${CA}ChinaAssetPack/Skins/1/ME/BackGround-J-11A.png@.18,.315,.64,.45`], [`${LU}Su-27.png`]],
  'Su-33 Flanker-D': [[], [`${LU}Su-33.png`]],
  'AH-64D Apache': [[`${MA}AH-64D/Skins/1/ME/base-menu-window.png`, `${ST}ah64d-mis-1.png@0,.2,1,.8`], [`${LU}AH-64D.png`]],
  'CH-47F Chinook': [[`${MA}CH-47F/Skins/ME/base-menu-window.png`], [`${LU}CH-47D.png`]],
  'Ka-50 Black Shark III': [[], [`${CA}Ka-50/ImagesGUI/Ka-50_3.png`, `${CA}Ka-50/ImagesGUI/Ka-50.png`]],
  'Mi-8MTV2 Hip': [[], [`${LU}Mi-8MT.png`]],
  'Mi-24P Hind': [[], [`${LU}Mi-24P.png`]],
  'OH-58D Kiowa Warrior': [[`${MA}OH-58D/Skins/ME/base-menu-window.png`, `DemoMods/aircraft/OH-58D/Skins/ME/base-menu-window.png`, `${CA}OH-58D/ImagesGUI/BackGround-OH58D.png@.1,.375,.39,.215`], [`${CA}OH-58D/ImagesGUI/OH58D.png`, `${LU}OH-58.png`]],
  'SA 342 Gazelle': [[`${CA}SA342/ImagesGUI/BackGround-SA342M.png@.17,.335,.44,.3094`], [`${CA}SA342/ImagesGUI/SA342M.png`]],
  'UH-1H Huey': [[`${MA}Uh-1H/Skins/1/ME/base-menu-window.png`], []],
  'UH-60L Black Hawk': [[], [`${LU}UH-60A.png`]],
  'Bf 109 K-4': [[], [`${WW}Bf-109K-4.png`]],
  'F4U-1D Corsair': [[], [`${CA}F4U-1D/ImagesGUI/F4U-1D.png`]],
  'Fw 190 A-8': [[`${MA}FW-190A8/Skins/1/ME/base-menu-window.png`], [`${WW}FW-190A8.png`]],
  'Fw 190 D-9': [[], [`${WW}FW-190D9.png`]],
  'I-16': [[], [`${CA}I-16/ImagesGUI/I-16-24.png`]],
  'Mosquito FB VI': [[], [`${WW}MosquitoFBMkVI.png`]],
  'P-47D Thunderbolt': [[], [`${WW}P-47D-30.png`]],
  'P-51D Mustang': [[`${MA}TF-51D/Skins/1/ME/base-menu-window.png@.06,.22,.76,.534`], [`${CA}TF-51D/ImagesGUI/TF-51D.png`, `${LU}P-51D.png`]],
  'Spitfire LF Mk IX': [[], [`${WW}SpitfireLFMkIX.png`]],
  'TF-51D Mustang': [[`${MA}TF-51D/Skins/1/ME/base-menu-window.png@0,.07,1,.703`], [`${CA}TF-51D/ImagesGUI/TF-51D.png`]],
  'Yak-52': [[], [`${CA}Yak-52/ImagesGUI/Yak-52.png`]],
  'C-130J Super Hercules': [[`${MA}C130J/theme/ME/loading-window.jpg@.02,.125,.75,.75`], [`${CA}C130J/ImagesGui/C-130J-30.png`, `${LU}C-130.png`]],
};
// Bilder, deren Motiv über einen schmalen Streifen auf Schwarz hinausragt: Lage des Streifens im Ausschnitt (oben, unten), dazu die Ecke, ab der rechts unten nichts vom Flugzeug mehr kommt
const STREIFEN = { 'Su-27 Flanker': [(.4112 - .315) / .45, (.588 - .315) / .45], 'SA 342 Gazelle': [(.419 - .335) / .3094, (.5925 - .335) / .3094, [.55, .84]] };
// Seitenansichten und Kästen, die auf der Zeichnung stören: als leere Fläche behandelt (Anteile links, oben, rechts, unten)
const LEER = { 'F4U-1D.png': [0, 0, .36, .44], 'MiG-21.png': [0, .2, .42, .79], 'F-4E.png': [0, 0, .3, .5] };

// Ein Bild wird über seine Kennung "Breite|Pfad@Ausschnitt|Pfad" angefordert und einmal geladen.
const kennung = (liste, breite) => `${breite}|${liste.join('|')}`;
const photoKey = type => BILDER[type]?.[0].length ? kennung(BILDER[type][0], 960) : null;
const drawingKey = type => BILDER[type]?.[1].length ? kennung(BILDER[type][1], 1024) : null;

const loaded = new Map(), ready = new Map();   // Kennung -> Versprechen, Kennung -> fertige Adresse
let line = Promise.resolve();                    // nacheinander, damit große Bilder die Oberfläche nicht bremsen
const load = key => { if (!loaded.has(key)) loaded.set(key, line = line.then(() => fetchImage(key)).catch(() => null).then(u => { if (u) ready.set(key, u); return u; })); return loaded.get(key); };
export const photoUrl = type => ready.get(photoKey(type)) || null;
/** Nach dem Wählen des DCS-Ordners alles neu suchen */
export function forgetImages() { loaded.clear(); ready.clear(); found.clear(); }

/** Erstes vorhandenes Bild der Liste, zugeschnitten und verkleinert */
async function fetchImage(key) {
  if (await access('spiel') !== 'ok') return null;
  const [width, ...list] = key.split('|');
  for (const item of list) {
    const [name, crop] = item.split('@'), f = await file(folder('spiel'), name); if (!f) continue;
    let img; try { img = await createImageBitmap(f); } catch { continue; }   // unlesbar: nächstes versuchen
    const [x, y, w, h] = crop ? crop.split(',').map(Number) : [0, 0, 1, 1], sw = Math.min(w, 1 - x) * img.width, sh = Math.min(h, 1 - y) * img.height;
    const c = document.createElement('canvas'); c.width = Math.min(+width, sw | 0); c.height = Math.max(1, Math.round(c.width * sh / sw));
    const g = c.getContext('2d'), sky = g.createLinearGradient(0, 0, 0, c.height); sky.addColorStop(0, 'rgb(74,100,124)'); sky.addColorStop(1, 'rgb(170,186,194)');
    g.fillStyle = sky; g.fillRect(0, 0, c.width, c.height);   // Himmel hinter freigestellten Flugzeugen
    g.imageSmoothingQuality = 'high'; g.drawImage(img, x * img.width, y * img.height, sw, sh, 0, 0, c.width, c.height); img.close();
    return URL.createObjectURL(await new Promise(r => c.toBlob(r, 'image/jpeg', .9)));
  }
  return null;
}

// Welche Spielbilder es auf diesem PC wirklich gibt (für die Wand der Staffelkneipe)
const found = new Map();
export const isPictured = type => found.get(type) === true;
export const hasPhoto = type => isPictured(type) && !STREIFEN[type];
/** Fragt unbekannte Muster einmal ab. Wahr, wenn dabei neue Bilder dazugekommen sind. */
export async function findPhotos(types) {
  const open = await access('spiel') === 'ok' ? [...new Set(types)].filter(t => !found.has(t) && photoKey(t)) : []; open.forEach(t => found.set(t, false));
  await Promise.all(open.map(async t => found.set(t, !!(await load(photoKey(t))))));
  return open.some(isPictured);
}

/** Bild fürs Muster. Bleibt unsichtbar, bis es geladen ist; darunter liegt die Silhouette. */
export function craftImage(type) {
  const photo = photoKey(type), drawing = drawingKey(type);
  if (!folder('spiel') || !photo && !drawing) return '';
  const attr = s => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;');
  return `<img class="dcs" alt="" data-bild="${attr(photo || drawing)}"${photo && drawing ? ` data-drawing="${attr(drawing)}"` : ''}${photo ? '' : ' data-lines="1"'} data-type="${attr(type)}">`;
}

// Dunkle Zeichnung auf grauem Grund -> helle Linien auf dem Raster der Karte, mittig auf das Flugzeug zugeschnitten
function blueprint(img) {
  const w = img.naturalWidth, h = img.naturalHeight, c = document.createElement('canvas'); c.width = w; c.height = h;
  const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(img, 0, 0);
  const d = x.getImageData(0, 0, w, h), p = d.data, lum = i => .3 * p[i] + .59 * p[i + 1] + .11 * p[i + 2], ground = lum((3 * w + 3) * 4);
  const name = Object.keys(LEER).find(n => img.dataset.bild.endsWith('/' + n)), box = name && LEER[name];
  const cols = new Uint16Array(w), rows = new Uint16Array(h);
  for (let y = 0; y < h; y++) for (let i = 0; i < w; i++) {
    const o = (y * w + i) * 4, l = lum(o), hidden = box && i > box[0] * w && i < box[2] * w && y > box[1] * h && y < box[3] * h;
    const dark = Math.max(0, (ground - l) / ground), a = hidden ? 0 : Math.min(1, Math.max(0, dark - .08) * 2.6) ;
    if (dark > .35 && !hidden) { cols[i]++; rows[y]++; }
    p[o] = 214; p[o + 1] = 232; p[o + 2] = 222; p[o + 3] = a < .1 ? 0 : a * 255;
  }
  x.putImageData(d, 0, 0);
  const first = a => a.findIndex(n => n > 1), last = a => a.length - 1 - [...a].reverse().findIndex(n => n > 1);
  let x0 = first(cols), x1 = last(cols), y0 = first(rows), y1 = last(rows);
  if (x0 < 0 || y0 < 0) return null;
  const bw = x1 - x0 + 1, bh = y1 - y0 + 1, out = document.createElement('canvas'); out.width = 960; out.height = 540; out.className = 'dcs';
  const k = Math.min(960 * .86 / bw, 540 * .74 / bh), o = out.getContext('2d'); o.imageSmoothingQuality = 'high';
  // Große Vorlagen schrittweise halbieren, damit feine Linien nicht zerfallen
  let src = c, sx = x0, sy = y0, sw = bw, sh = bh, rest = k;
  while (rest < .5) { const half = document.createElement('canvas'); half.width = Math.ceil(sw / 2); half.height = Math.ceil(sh / 2); const y = half.getContext('2d'); y.imageSmoothingQuality = 'high'; y.drawImage(src, sx, sy, sw, sh, 0, 0, half.width, half.height); src = half; sx = sy = 0; sw = half.width; sh = half.height; rest *= 2; }
  o.drawImage(src, sx, sy, sw, sh, 480 - bw * k / 2, 270 - bh * k / 2, bw * k, bh * k);
  return evenInk(out);
}

// Alle Zeichnungen gleich kräftig, dazu eine zarte Fläche im Umriss wie bei den eigenen Silhouetten
function evenInk(out) {
  const W = out.width, H = out.height, o = out.getContext('2d'), d = o.getImageData(0, 0, W, H), p = d.data, S = 4, gw = W / S, gh = H / S, wall = new Uint8Array(gw * gh);
  let sum = 0, n = 0; for (let i = 3; i < p.length; i += 4) if (p[i] > 24) { sum += p[i]; n++; }
  if (!n) return null;
  const gain = Math.min(2.4, Math.max(.75, 168 / (sum / n)));
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = (y * W + x) * 4 + 3; p[i] = Math.min(235, p[i] * gain); if (p[i] > 60) wall[(y / S | 0) * gw + (x / S | 0)] = 1; }
  const seen = new Uint8Array(gw * gh), todo = [0]; seen[0] = 1;   // von außen fluten: was trocken bleibt, gehört zum Flugzeug
  while (todo.length) { const at = todo.pop(), x = at % gw, y = at / gw | 0;
    for (const [nx, ny] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]) { const q = ny * gw + nx; if (nx >= 0 && ny >= 0 && nx < gw && ny < gh && !seen[q] && !wall[q]) { seen[q] = 1; todo.push(q); } } }
  const body = document.createElement('canvas'); body.width = gw; body.height = gh; const b = body.getContext('2d'), m = b.createImageData(gw, gh);
  for (let i = 0; i < seen.length; i++) if (!seen[i] && !wall[i]) { m.data[i * 4] = 196; m.data[i * 4 + 1] = 218; m.data[i * 4 + 2] = 207; m.data[i * 4 + 3] = 30; }
  b.putImageData(m, 0, 0); o.putImageData(d, 0, 0); o.globalCompositeOperation = 'destination-over'; o.imageSmoothingQuality = 'high'; o.drawImage(body, 0, 0, W, H);
  return out;
}

// Schwarze Flächen über und unter dem Streifen mit dessen Randfarben füllen, das Flugzeug bleibt davor stehen
function fillBars(img, [top, bottom, clear]) {
  const w = img.naturalWidth, h = img.naturalHeight, c = document.createElement('canvas'); c.width = w; c.height = h; c.className = 'dcs';
  const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(img, 0, 0);
  const d = x.getImageData(0, 0, w, h), p = d.data, y0 = Math.ceil(top * h) + 5, y1 = Math.floor(bottom * h) - 6;
  const mean = y => { const s = [0, 0, 0]; let n = 0; for (let i = 0; i < w; i++) if (i < w * .12 || i > w * .88) { for (let k = 0; k < 3; k++) s[k] += p[(y * w + i) * 4 + k]; n++; } return s.map(v => v / n); };
  const up = mean(y0), down = mean(y1);
  for (let y = 0; y < h; y++) { if (y > y0 && y < y1) continue;
    const edge = y <= y0 ? up : down, far = y <= y0 ? (y0 - y) / y0 : (y - y1) / (h - y1), tone = y <= y0 ? 1 - .22 * far : 1 - .30 * far;
    for (let i = 0; i < w; i++) { const o = (y * w + i) * 4, a = clear && i > clear[0] * w && y > clear[1] * h ? 0 : Math.min(1, Math.max(0, (Math.max(p[o], p[o + 1], p[o + 2]) - 7) / 16)); for (let k = 0; k < 3; k++) p[o + k] = p[o + k] * a + edge[k] * tone * (1 - a); } }
  // Der Streifen hat im Spielbild eine dunkle Kante: ihre Zeilen aus den Nachbarzeilen überbrücken
  for (const [a, b] of [[y0 - 12, y0 - 7], [y1 + 6, y1 + 11]]) for (let y = a + 1; y < b; y++) for (let i = 0; i < w * 4; i++) p[y * w * 4 + i] = p[a * w * 4 + i] + (p[b * w * 4 + i] - p[a * w * 4 + i]) * (y - a) / (b - a);
  x.putImageData(d, 0, 0); return c;
}

// Neue Bildplätze füllen, sobald sie in der Seite stehen
async function fill(img) { const key = img.dataset.bild, u = await load(key); if (img.isConnected && img.dataset.bild === key) { if (u) img.src = u; else img.dispatchEvent(new Event('error')); } }
new MutationObserver(list => { for (const m of list) { if (m.type === 'attributes') fill(m.target); else for (const n of m.addedNodes) if (n.nodeType === 1) (n.matches('img.dcs[data-bild]') ? [n] : n.querySelectorAll('img.dcs[data-bild]')).forEach(fill); } })
  .observe(document.documentElement, { subtree: true, childList: true, attributes: true, attributeFilter: ['data-bild'] });

document.addEventListener('load', e => {
  const img = e.target; if (!img.matches?.('img.dcs')) return;
  const pic = img.parentElement;
  if (img.dataset.lines) { const c = blueprint(img); if (!c) return img.remove(); img.replaceWith(c); pic.classList.add('has-drawing'); const v = pic.querySelector('.view i'); if (v) v.textContent = tr('Vorderansicht'); }
  else { const bars = STREIFEN[img.dataset.type]; if (bars) img.replaceWith(fillBars(img, bars)); pic.classList.add('has-photo'); }
}, true);
document.addEventListener('error', e => {
  const img = e.target; if (!img.matches?.('img.dcs')) return;
  if (img.dataset.drawing) { const next = img.dataset.drawing; delete img.dataset.drawing; img.dataset.lines = '1'; img.dataset.bild = next; } else img.remove();
}, true);