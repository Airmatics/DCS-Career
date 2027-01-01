// Editor der Patch-Werkstatt. Links die Bühne zum Anfassen, rechts Grundform, Motive, Text und Ebenen, darunter die Farben.
// Beim Ziehen, Drehen und Vergrößern werden fertige Lagen (Stoff, Rand, jedes Teil) nur neu zusammengelegt. Nach jeder Änderung stickt ein zweiter Thread den ganzen Patch frisch.
import { $, $$, html, raw } from './html.js';
import { tr } from './sprache.js';
import { werkbank } from './stickerei.js';
import { FELD, FORM, HINTER, MAX, MUSTER, SAUM, cleanText, looks, readPatch } from './patch.js';
import { GRUPPEN, NAME } from './motivliste.js';
import { FORMEN } from './stick/formen.js';
import { MASS } from './stick/mass.js';
import { BOGEN, SCHRIFT, abstand, breite, passend } from './stick/buchstaben.js';
import { mix } from './stick/engine.js';

/** Garnfarben der Palette */
const GARN = [
  ['#17191b', tr('Schwarz')], ['#33383d', tr('Anthrazit')], ['#59636a', tr('Stahlgrau')], ['#98a0a3', tr('Silbergrau')], ['#c9ccc6', tr('Hellgrau')], ['#ebe7da', tr('Weiß')], ['#d9cfae', tr('Elfenbein')], ['#b99f6b', tr('Wüstensand')],
  ['#85693f', tr('Wüstenbraun')], ['#4a3322', tr('Dunkelbraun')], ['#5d6244', tr('Oliv')], ['#3a4029', tr('Dunkeloliv')], ['#7f8768', tr('Salbeigrün')], ['#1f4a35', tr('Tannengrün')], ['#3f7a3d', tr('Grün')], ['#8bb04a', tr('Hellgrün')],
  ['#1d5560', tr('Petrol')], ['#3d9aa0', tr('Türkis')], ['#7fb0d0', tr('Himmelblau')], ['#4f708c', tr('Luftwaffenblau')], ['#274f9c', tr('Königsblau')], ['#22344f', tr('Nachtblau')], ['#5c3f7d', tr('Violett')], ['#c98592', tr('Altrosa')],
  ['#6a1c26', tr('Bordeaux')], ['#a8281f', tr('Rot')], ['#d23a26', tr('Signalrot')], ['#d9782a', tr('Orange|Farbe')], ['#e8bf3a', tr('Gelb')], ['#b8923f', 'Gold'], ['#dfc673', tr('Hellgold')], ['#a8622a', tr('Kupfer')],
];
/** Farben auf einen Klick: Stoff, Muster, Schriftfeld, Rand, Schrift und einheitliche Farbe der Motive ('' = bunt) */
const STIMMUNG = [
  [tr('Klassisch'), '#22344f', '#852d25', '#141d2b', '#b08a3a', '#dfc673', ''], [tr('Oliv, gedämpft'), '#5d6244', '#4b5136', '#3f452d', '#2b2f1f', '#1d2016', '#2b2f1f'], [tr('Wüste'), '#b99f6b', '#9a7f50', '#a58b5a', '#5f4a2c', '#4a3822', '#4a3822'],
  [tr('Grau, unauffällig'), '#6b747a', '#59636a', '#4a5359', '#33383d', '#1f2326', '#2a2f33'], [tr('Nacht'), '#17191b', '#2f353b', '#0f1113', '#8e989c', '#c9ccc6', ''], [tr('Rot und Schwarz'), '#1b1c1f', '#8e1f1c', '#121315', '#a8281f', '#ebe7da', ''],
  [tr('Himmel'), '#5f8fb3', '#ebe7da', '#274f9c', '#ebe7da', '#f2eedf', ''], [tr('Dschungel'), '#2f4a2c', '#6b7a36', '#1f2f1d', '#c9a54a', '#e0c878', ''],
];
/** Passende Farben zu einem Muster. Gelten nur, solange die Farben noch nicht selbst gewählt wurden. */
export const TON = { tarn: ['#5d6244', '#4a3322'], tiger: ['#b5722a', '#17191b'], wellen: ['#7fa3b8', '#1f4a6e'], berge: ['#7d98a8', '#2c3a46'], horizont: ['#c08550', '#2f4030'], sterne: ['#1b2740', '#e3d39a'], schach: ['#17191b', '#d8d3c4'], sonne: ['#274f9c', '#e0b23a'], bahnen: ['#22344f', '#d8d3c4'] };
export const GRUNDTON = ['#22344f', '#852d25'];

const TABS = { form: tr('Grundform'), motive: tr('Motive'), text: tr('Text'), ebenen: tr('Ebenen') };
const RASTER = [0, 5, 15, 45], ZWEITFARBE = k => k !== 'stoff' && k !== 'gestickt';
const RAD = Math.PI / 180, klemme = (v, a, b) => Math.min(b, Math.max(a, v)), rund = (v, n = 1) => Math.round(v * n) / n;
const winkel = r => { const w = ((r + 180) % 360 + 360) % 360 - 180; return w === -180 ? 180 : w; };
const GRENZE = t => (t.motiv ? [.08, 2.4] : [.3, 5]);
const regler = t => { const [a, b] = GRENZE(t); return Math.log(t.s / a) / Math.log(b / a) * 100; }, vomRegler = (t, v) => { const [a, b] = GRENZE(t); return rund(a * (b / a) ** (v / 100), 100); };
/** Beim nächsten Bild ausführen, spätestens nach 60 ms, falls das Fenster gerade verdeckt ist */
const bald = f => { const los = () => { cancelAnimationFrame(bildnr); clearTimeout(uhr); f(); }, bildnr = requestAnimationFrame(los), uhr = setTimeout(los, 60); };

/**
 * Baut den Editor in root auf. start = Entwurf, neu = leerer Anfang (Muster bringen dann passende Farben mit), texte = Vorschläge { oben, mitte, unten } für neue Schriften.
 * changed(entwurf) meldet jeden abgeschlossenen Schritt. Ergebnis: { patch, close() }
 */
export function studio(root, start, { neu = false, texte = {}, changed = () => {} } = {}) {
  let d = structuredClone(start), sel = -1, tab = 'form', ziel = 'grund', gruppe = 'schwingen', suche = '', zug = null, voll = null, zu = false, hilfe = [];
  let raster = Number(localStorage.getItem('patchRaster') ?? 15); if (!RASTER.includes(raster)) raster = 15;
  const selbst = { grund: !neu, zweit: !neu }, hist = [JSON.stringify(d)]; let stand = 0;
  const bild = werkbank(tr('Der Patch konnte nicht gestickt werden.')), lagen = werkbank(tr('Der Patch konnte nicht gestickt werden.'));
  const fertig = () => readPatch(d), teil = () => d.teile[sel];

  root.innerHTML = html`<div class="st-left"><div class="st-stage" tabindex="0" role="application" aria-label="Arbeitsfläche. Teile anklicken und ziehen."><canvas width="768" height="768"></canvas><svg viewBox="-256 -256 512 512"></svg><p class="st-busy">Wird gestickt …</p></div>
      <div class="st-tools" role="toolbar" aria-label="Werkzeuge"><span><button type="button" data-st="zurueck" data-tip="Rückgängig (Strg+Z)" aria-label="Rückgängig">${raw(PFEIL(false))}</button><button type="button" data-st="vor" data-tip="Wiederholen (Strg+Y)" aria-label="Wiederholen">${raw(PFEIL(true))}</button></span>
        <span class="am-teil"><button type="button" data-st="spiegeln" data-tip="Links und rechts vertauschen">Spiegeln</button><button type="button" data-st="paar" data-tip="Gespiegelt auch auf die andere Seite setzen">Doppelt</button><button type="button" data-st="mittig" data-tip="Auf die Mittellinie setzen">Mittig</button></span>
        <span class="am-teil"><button type="button" data-st="hoch">Nach vorn</button><button type="button" data-st="runter">Nach hinten</button><button type="button" data-st="vorn" data-tip="Darf über den Rand hinausragen">Über den Rand</button></span>
        <span class="am-teil"><button type="button" data-st="kopie" data-tip="Strg+D">Kopie</button><button type="button" data-st="weg" data-tip="Entf">Löschen</button></span></div>
      <div class="st-size am-teil"><label for="st-s">Größe</label><input id="st-s" type="range" min="0" max="100" step="0.5"><output for="st-s" class="num"></output><span></span>
        <label for="st-r">Drehung</label><input id="st-r" type="range" min="-180" max="180" step="1"><span class="grad"><input id="st-w" class="num" type="number" min="-180" max="180" step="any" aria-label="Winkel in Grad"><i>°</i></span>
        <select id="st-g" aria-label="Einrasten beim Drehen" data-tip="In welchen Schritten das Drehen einrastet">${RASTER.map(n => html`<option value="${n}" ${n === raster ? raw('selected') : ''}>${n ? tr`Rastet alle ${n}°` : tr('Dreht frei')}</option>`)}</select></div></div>
    <div class="st-right"><div class="tabs st-tabs" role="tablist">${Object.entries(TABS).map(([k, t]) => html`<button type="button" role="tab" data-st="tab" data-id="${k}">${t}</button>`)}</div><div class="st-panel"></div><div class="st-colors"></div><p class="form-error" role="alert"></p></div>`;
  const buehne = $('.st-stage', root), flaeche = $('canvas', buehne), svg = $('svg', buehne), g = flaeche.getContext('2d'), feld = $('.st-panel', root), farbfeld = $('.st-colors', root), groesse = $('#st-s', root), dreh = $('#st-r', root), grad = $('#st-w', root), dialog = root.closest('dialog');
  const fehler = text => { $('.form-error', root).textContent = text; };

  // ---------------------------------------------------------------- Lagen: Stoff, Rand und Teile einzeln gestickt
  const lager = new Map(), unterwegs = new Set(), zuletzt = new WeakMap(), LEER = { bild: null, x: 0, y: 0, w: 0, h: 0, k: 1, s: 1 };
  /** Fertige Lage oder null, dann ist sie bestellt. k, s: Maßstab und Größe, mit der sie gestickt wird */
  function hole(key, lage, k = 1, s = 1) {
    const l = lager.get(key);
    if (l) { lager.delete(key); lager.set(key, l); return l; }
    if (unterwegs.has(key) || (zug && unterwegs.size)) return null;
    unterwegs.add(key);
    const da = r => { unterwegs.delete(key); if (zu) return; lager.set(key, { ...LEER, ...r, k, s }); while (lager.size > 70) lager.delete(lager.keys().next().value); plan(); };
    lagen({ lage }).then(da, e => { if (!zu) { fehler(e.message); da({}); } });
    return null;
  }
  const stoff = () => hole(['g', d.form, d.muster, d.feld, d.grund, d.zweit, d.feldfarbe, d.rand].join('|'), { grund: { form: d.form, muster: d.muster, feld: d.feld, grund: d.grund, zweit: d.zweit, feldfarbe: d.feldfarbe, rand: d.rand } });
  const rand = () => hole(['r', d.form, d.saum, d.rand].join('|'), { rand: { form: d.form, saum: d.saum, rand: d.rand } });
  const roh = { x: 0, y: 0, r: 0, vorn: false };
  function lageVon(t) {
    if (t.text === '') return LEER;
    let l;
    if (t.motiv) l = hole(`m|${t.motiv}|${t.farbe}`, { teil: { ...roh, motiv: t.motiv, farbe: t.farbe, s: 1, flip: false, paar: false } });
    else {   // Lange oder stark gebogene Schrift wird kleiner gestickt, damit sie ganz ins Feld passt
      const size = SCHRIFT * t.s, h = size * 1.3, hw = breite(t.text, size, abstand(t.hinter)) / 2 + size, R = t.bogen ? BOGEN / Math.abs(t.bogen) : 0, a = R ? Math.min(Math.PI, hw / R) : 0;
      const k = Math.min(1, 246 / (R ? Math.max((a > 1.57 ? R : R * Math.sin(a)) + h, R * (1 - Math.cos(a)) + h) : Math.max(hw, h)));
      l = hole(['t', t.text, t.hinter, t.farbe, t.band, t.kante, rund(t.bogen * t.s, 10), Math.round(Math.log(t.s) * 5)].join('|'), { teil: { ...roh, text: t.text, hinter: t.hinter, farbe: t.farbe, band: t.band, kante: t.kante, s: t.s * k, bogen: t.bogen / k } }, 1 / k, t.s);
    }
    if (l) zuletzt.set(t, l);
    return l || zuletzt.get(t) || klein(t.motiv);
  }
  /** Vorschaubild aus der Motivliste, bis die Stickerei fertig ist */
  const bilder = {};
  function klein(id) {
    if (!id) return null;
    if (!bilder[id]) { bilder[id] = new Image(); bilder[id].onload = () => plan(); bilder[id].src = `/look/teil/${id}.webp`; }
    return bilder[id].complete && bilder[id].naturalWidth ? { bild: bilder[id], x: -121, y: -121, w: 242, h: 242, k: 1, s: 1 } : null;
  }
  const reihe = () => d.teile.map((_, i) => i).sort((a, b) => d.teile[a].vorn - d.teile[b].vorn || a - b);   // von unten nach oben
  function lege(t, l) {
    if (!l?.bild) return;
    const f = l.k * t.s / l.s, eins = () => { g.save(); g.translate(t.x, t.y); g.rotate(t.r * RAD); g.scale(t.flip ? -f : f, f); g.drawImage(l.bild, l.x, l.y, l.w, l.h); g.restore(); };
    eins(); if (t.paar) { g.save(); g.scale(-1, 1); eins(); g.restore(); }
  }
  function zeichne() {
    if (voll?.look === looks(fertig())) { g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, 768, 768); g.drawImage(voll.bild, 0, 0); return; }
    const u = stoff(), r = rand(), l = d.teile.map(lageVon);
    if (!u || !r || (!zug && l.some(x => !x))) return;   // noch nicht alles da: das alte Bild bleibt stehen
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, 768, 768); g.setTransform(1.5, 0, 0, 1.5, 384, 384); g.imageSmoothingQuality = 'high';
    const ganz = x => { if (x.bild) g.drawImage(x.bild, x.x, x.y, x.w, x.h); }, folge = reihe();
    ganz(u); g.save(); g.clip(new Path2D(FORMEN[d.form].d)); for (const i of folge) if (!d.teile[i].vorn) lege(d.teile[i], l[i]); g.restore();
    ganz(r); for (const i of folge) if (d.teile[i].vorn) lege(d.teile[i], l[i]);
  }

  let uhr = 0;
  function sticke() {
    clearTimeout(uhr); if (voll?.look !== looks(fertig())) root.classList.add('busy');
    uhr = setTimeout(async () => {
      const e = fertig(), look = looks(e);
      if (voll?.look !== look) try { const r = await bild({ patch: e, art: 'bild', neu: true }); if (zu || r.stopp) return; voll = { look, bild: r.bild }; } catch (x) { if (zu) return; fehler(x.message); }
      if (looks(fertig()) === look) root.classList.remove('busy'); plan();
    }, 120);
  }

  // ---------------------------------------------------------------- Auswahlrahmen
  /** Kasten um ein Teil vor dem Drehen: [x, y, Breite, Höhe] */
  function kasten(t) {
    const l = zuletzt.get(t);
    if (l?.w) { const k = l.k * t.s / l.s, w = l.w * k, x = l.x * k; return [t.flip ? -x - w : x, l.y * k, w, l.h * k]; }
    if (t.motiv) { const [, , , hw, hh] = MASS[t.motiv]; return [-hw * t.s, -hh * t.s, 2 * hw * t.s, 2 * hh * t.s]; }
    const size = SCHRIFT * t.s, w = breite(t.text, size, abstand(t.hinter)) + size * .5; return [-w / 2, -size * .7, w, size * 1.4];
  }
  function rahmen() {
    const t = teil(), u = 512 / (flaeche.clientWidth || 512), linien = hilfe.map(x => (x === 'x' ? '<path class="hilfe" d="M0-272V272"/>' : '<path class="hilfe" d="M-272 0H272"/>')).join('');
    if (!t || t.text === '') { svg.innerHTML = linien; return; }
    const [x, y, w, h] = kasten(t).map((v, i) => v + [-5, -5, 10, 10][i] * u), m = x + w / 2, a = t.r * RAD, ausserhalb = v => { const gx = t.x + m * Math.cos(a) - v * Math.sin(a), gy = t.y + m * Math.sin(a) + v * Math.cos(a); return Math.max(Math.abs(gx), Math.abs(gy)) > 256 + 26 * u; };
    let k = y - 24 * u, von = y; if (ausserhalb(k) && !ausserhalb(y + h + 24 * u)) [k, von] = [y + h + 24 * u, y + h];
    const kiste = `<rect class="wahl" x="${x}" y="${y}" width="${w}" height="${h}"/>`, lage = `translate(${t.x} ${t.y}) rotate(${t.r})`, e = 5.5 * u;
    svg.innerHTML = `${linien}${t.paar ? `<g class="zwilling" transform="scale(-1 1) ${lage}">${kiste}</g>` : ''}<g transform="${lage}">${kiste}<path class="stiel" d="M${m} ${von}V${k}"/><circle class="griff dreh" data-h="r" cx="${m}" cy="${k}" r="${7 * u}"/>${[[x, y], [x + w, y], [x + w, y + h], [x, y + h]].map(([a, b], i) => `<rect class="griff ${(i & 1) !== (Math.round(t.r / 90) & 1) ? 'nesw' : ''}" data-h="s" x="${a - e}" y="${b - e}" width="${2 * e}" height="${2 * e}"/>`).join('')}</g>`;
  }
  let geplant = false;
  const plan = () => { if (!geplant && !zu) { geplant = true; bald(() => { geplant = false; if (!zu) { zeichne(); rahmen(); } }); } };

  // ---------------------------------------------------------------- Anfassen
  const ort = e => { const r = flaeche.getBoundingClientRect(); return { x: (e.clientX - r.left) / r.width * 512 - 256, y: (e.clientY - r.top) / r.height * 512 - 256 }; };
  const probe = new OffscreenCanvas(5, 5).getContext('2d', { willReadFrequently: true });
  /** Liegt der Punkt auf dem Teil? 1 = ja, -1 = auf dem gespiegelten Zwilling, 0 = nein. genau = nur wo wirklich Garn ist */
  function trifft(t, p, genau = true) {
    if (t.text === '') return 0;
    for (const m of t.paar ? [1, -1] : [1]) {
      const X = p.x * m - t.x, Y = p.y - t.y, c = Math.cos(t.r * RAD), s = Math.sin(t.r * RAD), u = X * c + Y * s, v = Y * c - X * s, [x, y, w, h] = kasten(t), l = zuletzt.get(t);
      if (u < x - 4 || v < y - 4 || u > x + w + 4 || v > y + h + 4) continue;
      if (!genau || !l?.bild) return m;
      const f = l.k * t.s / l.s, q = (l.bild.width || l.bild.naturalWidth) / l.w, r = 5 / f; probe.clearRect(0, 0, 5, 5); probe.drawImage(l.bild, (u / f * (t.flip ? -1 : 1) - l.x - r) * q, (v / f - l.y - r) * q, 2 * r * q, 2 * r * q, 0, 0, 5, 5);
      if (probe.getImageData(0, 0, 5, 5).data.some((a, i) => i % 4 === 3 && a > 60)) return m;
    }
    return 0;
  }
  const rasten = r => { const w = raster && Math.round(r / raster) * raster; return winkel(raster && Math.abs(r - w) <= Math.min(raster / 2, 5) ? w : r); };
  buehne.addEventListener('pointerdown', e => {
    if (zug?.regler) { zug = null; fest(); }   // Farbwähler ohne Bestätigung geschlossen
    if (e.button || zug) return;
    const p = ort(e), t = teil(), h = e.target.dataset?.h; e.preventDefault(); buehne.focus({ preventScroll: true }); buehne.setPointerCapture(e.pointerId);
    if (h && t) { zug = { art: h, t, s: t.s, r: t.r, a: Math.atan2(p.y - t.y, p.x - t.x), l: Math.hypot(p.x - t.x, p.y - t.y) || 1 }; return; }
    // Das gewählte Teil hat Vorrang, auch wenn etwas darüberliegt. Ein Klick ohne Ziehen wählt dann das obere.
    const oben = reihe().reverse().map(i => [i, trifft(d.teile[i], p)]).find(x => x[1]), eigen = t && trifft(t, p); let i = -1, m = 1;
    if (eigen) [i, m] = [sel, eigen]; else if (oben) [i, m] = oben; else if (t && trifft(t, p, false)) [i, m] = [sel, trifft(t, p, false)];
    const vorher = sel; if (i !== sel) waehle(i);
    if (i >= 0) zug = { art: 'x', t: d.teile[i], m, p, x: d.teile[i].x, y: d.teile[i].y, danach: vorher === i && oben && oben[0] !== i ? oben[0] : null };
  });
  buehne.addEventListener('pointermove', e => {
    if (!zug?.art) return;
    const p = ort(e), t = zug.t, dx = p.x - t.x, dy = p.y - t.y; hilfe = [];
    if (zug.art === 'x') {
      if (!zug.los && Math.hypot(p.x - zug.p.x, p.y - zug.p.y) < 3) return;
      zug.los = true; t.x = rund(klemme(zug.x + (p.x - zug.p.x) * zug.m, -290, 290)); t.y = rund(klemme(zug.y + p.y - zug.p.y, -290, 290));
      if (!e.altKey) { if (!t.paar && Math.abs(t.x) < 6) { t.x = 0; hilfe.push('x'); } if (Math.abs(t.y) < 6) { t.y = 0; hilfe.push('y'); } }
    } else if (zug.art === 's') { const [a, b] = GRENZE(t); zug.los = true; t.s = rund(klemme(zug.s * Math.hypot(dx, dy) / zug.l, a, b), 100); delete t.an; }
    else { zug.los = true; t.r = rund(rasten(zug.r + (Math.atan2(dy, dx) - zug.a) / RAD), 10); }
    masse(); plan();
  });
  const lass = () => { if (!zug?.art) return; const z = zug; zug = null; hilfe = []; if (z.los) fest(); else { if (z.danach !== null && z.danach !== undefined) waehle(z.danach); plan(); } };
  buehne.addEventListener('pointerup', lass); buehne.addEventListener('pointercancel', lass);
  // Motive aus der Liste auf den Patch ziehen
  root.addEventListener('dragstart', e => { const b = e.target.closest?.('[data-st=motiv]'); if (!b) return; e.dataTransfer.clearData(); e.dataTransfer.setData('text/motiv', b.dataset.id); e.dataTransfer.effectAllowed = 'copy'; const i = $('img', b); e.dataTransfer.setDragImage(i, i.width / 2, i.height / 2); });
  const motivDabei = e => [...(e.dataTransfer?.types || [])].includes('text/motiv');
  buehne.addEventListener('dragover', e => { if (motivDabei(e)) e.preventDefault(); });
  buehne.addEventListener('drop', e => { if (!motivDabei(e)) return; e.preventDefault(); const p = ort(e); motivDazu(e.dataTransfer.getData('text/motiv'), rund(p.x), rund(p.y)); });

  // ---------------------------------------------------------------- Ändern
  /** Nach jedem abgeschlossenen Schritt: merken, neu sticken, Anzeige nachziehen */
  function fest() {
    const s = JSON.stringify(d);
    if (s !== hist[stand]) { hist.splice(stand + 1); hist.push(s); if (hist.length > 150) hist.shift(); stand = hist.length - 1; changed(fertig()); }
    fehler(''); sticke(); zeige();
  }
  function geh(n) { if (!hist[stand + n]) return; stand += n; d = JSON.parse(hist[stand]); if (!d.teile[sel]) sel = -1; changed(fertig()); sticke(); seite(); zeige(); }
  function waehle(i) {
    sel = i; const t = teil(); if (t) { ziel = 'farbe'; if (tab !== 'ebenen') tab = t.motiv ? 'motive' : 'text'; } else ziel = 'grund';
    seite(); zeige();
  }
  const dazu = t => { if (d.teile.length >= MAX.teile) { fehler(tr`Mehr als ${MAX.teile} Teile passen nicht auf einen Patch.`); return false; } d.teile.push(t); waehle(d.teile.length - 1); fest(); return true; };
  function motivDazu(id, x = 0, y = null) {
    if (!Object.hasOwn(MASS, id)) return;
    const F = FORMEN[d.form], hoch = F.yu > F.yo ? { ohne: 400, linie: 360, oben: 236 - F.yo, unten: F.yu + 236, beide: F.yu - F.yo, ring: 280 }[d.feld] : 110, mitte = y ?? (F.yu > F.yo ? { oben: (236 + F.yo) / 2, unten: (F.yu - 236) / 2, beide: (F.yu + F.yo) / 2 }[d.feld] ?? F.mitte[1] : F.mitte[1]), [, , , hw, hh] = MASS[id];
    dazu({ motiv: id, x, y: rund(mitte), s: rund(klemme(Math.min(F.mitte[2] * .8 / (2 * hw), hoch * .74 / (2 * hh)), .2, 1.5), 100), r: 0, vorn: false, flip: false, paar: false, farbe: '' });
  }
  function textDazu(wo) {
    const [x, y, w, bogen] = FORMEN[d.form][wo], da = d.teile.findIndex(t => t.text !== undefined && (t.an === wo || (Math.abs(t.x - x) < 12 && Math.abs(t.y - y) < 24))), text = cleanText(texte[wo]) || 'TEXT', vorbild = d.teile.findLast(t => t.motiv === undefined);
    if (da >= 0) waehle(da);
    else if (!dazu({ text, an: wo, x, y, s: rund(passend(text, w), 100), r: 0, vorn: false, bogen, hinter: 'ohne', farbe: vorbild?.farbe || mix(d.rand, '#f6ecd2', .45), band: d.feldfarbe, kante: d.rand })) return;
    const i = $('#st-text', root); i?.focus(); i?.select();
  }
  const tausche = n => { const t = teil(), gleich = d.teile.map((x, i) => i).filter(i => d.teile[i].vorn === t.vorn), j = gleich[gleich.indexOf(sel) + n]; if (j === undefined) { t.vorn = n > 0; return; } [d.teile[sel], d.teile[j]] = [d.teile[j], d.teile[sel]]; sel = j; };
  const taten = {
    tab: el => { tab = el.dataset.id; if (tab === 'form') { sel = -1; ziel = 'grund'; } seite(); zeige(); },
    form: el => { const alt = FORMEN[d.form]; d.form = el.dataset.id; for (const t of d.teile) if (t.an && t.y === alt[t.an][1]) { const [x, y, w, bogen] = FORMEN[d.form][t.an]; Object.assign(t, { x, y, bogen, s: rund(passend(t.text, w, 1.25, t.hinter), 100) }); } fest(); },
    muster: el => { d.muster = el.dataset.id; const ton = TON[d.muster] || GRUNDTON; if (!selbst.grund) d.grund = ton[0]; if (!selbst.zweit) d.zweit = ton[1]; fest(); },
    feld: el => { d.feld = el.dataset.id; fest(); },
    saum: el => { d.saum = el.dataset.id; fest(); },
    stimmung: el => { const [, grund, zweit, feldfarbe, r, schrift, motiv] = STIMMUNG[el.dataset.id]; Object.assign(d, { grund, zweit, feldfarbe, rand: r }); selbst.grund = selbst.zweit = true; for (const t of d.teile) if (t.motiv) t.farbe = motiv; else Object.assign(t, { farbe: schrift, band: feldfarbe, kante: r }); fest(); },
    gruppe: el => { gruppe = el.dataset.id; suche = ''; seite(); feld.scrollTop = 0; },
    motiv: el => motivDazu(el.dataset.id),
    text: el => textDazu(el.dataset.id),
    hinter: el => { const t = teil(); t.hinter = el.dataset.id; if (t.hinter !== 'ohne' && t.band === t.farbe) t.band = '#17191b'; if (t.an) t.s = rund(passend(t.text, FORMEN[d.form][t.an][2], 1.25, t.hinter), 100); fest(); },
    ebene: el => waehle(+el.dataset.id === sel ? -1 : +el.dataset.id),
    ziel: el => { ziel = el.dataset.id; farben(); },
    farbe: el => { faerbe(el.dataset.id); fest(); },
    zurueck: () => geh(-1), vor: () => geh(1),
    spiegeln: () => { const t = teil(); t.flip = !t.flip; t.r = winkel(-t.r); fest(); },
    paar: () => { const t = teil(), hw = MASS[t.motiv][3] * t.s; t.paar = !t.paar; if (t.paar && Math.abs(t.x) < hw * .6) t.x = -Math.round(Math.min(170, hw + 6)); fest(); },
    mittig: () => { const t = teil(); if (t.x) t.x = 0; else t.y = 0; fest(); },
    hoch: () => { tausche(1); fest(); }, runter: () => { tausche(-1); fest(); },
    vorn: () => { teil().vorn = !teil().vorn; fest(); },
    kopie: () => { const { an, ...t } = structuredClone(teil()); dazu({ ...t, x: klemme(t.x + 18, -290, 290), y: klemme(t.y + 18, -290, 290) }); },
    weg: () => { d.teile.splice(sel, 1); waehle(-1); fest(); },
  };
  const AM_TEIL = new Set(['spiegeln', 'paar', 'mittig', 'hoch', 'runter', 'vorn', 'kopie', 'weg', 'hinter']);
  function faerbe(c) { (teil() || d)[ziel] = c; if (sel < 0 && ziel in selbst) selbst[ziel] = true; }

  root.addEventListener('click', e => { const el = e.target.closest('[data-st]'); if (!el || el.disabled || (AM_TEIL.has(el.dataset.st) && !teil())) return; taten[el.dataset.st](el); });
  root.addEventListener('input', e => {
    const t = teil(), v = e.target;
    if (v.id === 'st-suche') { suche = v.value; motivliste(); return; }
    if (v.type === 'color') { faerbe(v.value); zug = { regler: true }; $('.st-targets [aria-pressed=true] i', root)?.setAttribute('style', `background-color:${v.value}`); zeigeFarben(); plan(); return; }
    if (!t) return;
    if (v.id === 'st-text') { const at = v.selectionStart, c = cleanText(v.value); if (c !== v.value) { v.value = c; v.setSelectionRange(at, at); } t.text = c; if (t.an) t.s = rund(passend(c, FORMEN[d.form][t.an][2], 1.25, t.hinter), 100); clearTimeout(tippt); tippt = setTimeout(fest, 350); masse(); plan(); return; }
    if (v.id === 'st-s') { t.s = vomRegler(t, +v.value); delete t.an; } else if (v.id === 'st-r') t.r = rund(rasten(+v.value), 10); else if (v.id === 'st-w') { if (v.value === '' || !Number.isFinite(+v.value)) return; t.r = rund(winkel(+v.value), 100); } else if (v.id === 'st-b') t.bogen = Math.abs(+v.value) < 4 ? 0 : +v.value; else return;
    zug = { regler: true }; masse(v); plan();
  });
  let tippt = 0;
  root.addEventListener('change', e => { const v = e.target; if (v.id === 'st-g') { raster = +v.value; localStorage.setItem('patchRaster', raster); return; } if (v.id === 'st-suche') return; clearTimeout(tippt); if (zug?.regler) zug = null; fest(); });
  function tasten(e) {
    const schreibt = e.target.matches?.('input:not([type=range], [type=color]), select, textarea'), strg = e.ctrlKey || e.metaKey, k = e.key.toLowerCase(), t = teil();
    if (e.key === 'Enter' && e.target.matches?.('input') && root.contains(e.target)) { e.preventDefault(); e.target.blur(); buehne.focus({ preventScroll: true }); return; }
    if (schreibt) return;
    if (strg && k === 'z') { e.preventDefault(); geh(e.shiftKey ? 1 : -1); } else if (strg && k === 'y') { e.preventDefault(); geh(1); }
    else if (!t) return;
    else if (strg && k === 'd') { e.preventDefault(); taten.kopie(); }
    else if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); taten.weg(); }
    else if (/^Arrow/.test(e.key) && !e.target.matches?.('input, [role=tab]')) { e.preventDefault(); const n = e.shiftKey ? 10 : 1; t.x = klemme(t.x + ({ ArrowLeft: -n, ArrowRight: n }[e.key] || 0), -290, 290); t.y = klemme(t.y + ({ ArrowUp: -n, ArrowDown: n }[e.key] || 0), -290, 290); fest(); }
  }
  const abbruch = e => { if (sel >= 0) { e.preventDefault(); waehle(-1); } };   // Esc hebt zuerst die Auswahl auf
  dialog?.addEventListener('keydown', tasten); dialog?.addEventListener('cancel', abbruch);

  // ---------------------------------------------------------------- Anzeige
  /** Größe und Winkel in den Reglern, außer in dem, der gerade bewegt wird */
  function masse(aktiv = null) {
    const t = teil(); $('output', root).textContent = t ? `${Math.round(t.s * 100)} %` : ''; if (!t) { grad.value = ''; return; }
    if (aktiv !== groesse) groesse.value = regler(t); if (aktiv !== dreh || dreh.value !== String(t.r)) dreh.value = t.r; if (aktiv !== grad) grad.value = t.r;
  }
  function zeige() {
    const t = teil(), an = { form: d.form, muster: d.muster, feld: d.feld, saum: d.saum, hinter: t?.hinter, tab, gruppe };
    root.style.setProperty('--grund', d.grund); root.style.setProperty('--rand', d.rand);
    $$('.am-teil :is(button, input, select)', root).forEach(b => { b.disabled = !t || (b.dataset.st === 'paar' && !t.motiv) || (b.dataset.st === 'spiegeln' && !t.motiv); });
    $('[data-st=zurueck]', root).disabled = !stand; $('[data-st=vor]', root).disabled = stand === hist.length - 1;
    for (const [k, v] of Object.entries(an)) $$(`[data-st=${k}]`, root).forEach(b => b.setAttribute(k === 'tab' ? 'aria-selected' : 'aria-pressed', b.dataset.id === v));
    for (const [k, v] of Object.entries({ paar: t?.paar, vorn: t?.vorn })) $(`[data-st=${k}]`, root).setAttribute('aria-pressed', !!v);
    if (tab === 'ebenen') seite();
    masse(); farben(); plan();
  }
  const knoepfe = (st, liste) => html`<div class="st-chips" role="group">${Object.entries(liste).map(([k, v]) => html`<button type="button" data-st="${st}" data-id="${k}">${v}</button>`)}</div>`;
  const SEITEN = {
    form: () => html`<fieldset><legend>Form</legend><div class="st-forms">${Object.entries(FORM).map(([k, v]) => html`<button type="button" data-st="form" data-id="${k}" data-tip="${v}" aria-label="${v}"><svg viewBox="-268 -268 536 536" aria-hidden="true"><path d="${FORMEN[k].d}"/></svg></button>`)}</div></fieldset>
      <fieldset><legend>${tr('Muster|Wappen')}</legend><div class="st-forms muster">${Object.entries(MUSTER).map(([k, v]) => html`<button type="button" data-st="muster" data-id="${k}" data-tip="${v}" aria-label="${v}"><img src="/look/teil/muster-${k}.webp" alt="" draggable="false"></button>`)}</div></fieldset>
      <div class="st-two"><fieldset><legend>Schriftfeld</legend>${knoepfe('feld', FELD)}</fieldset><fieldset><legend>Rand</legend>${knoepfe('saum', SAUM)}</fieldset></div>
      <fieldset><legend>Farbstimmung</legend><div class="st-moods">${STIMMUNG.map(([name, a, b, c, r, s], i) => html`<button type="button" data-st="stimmung" data-id="${i}"><i style="background:linear-gradient(135deg,${a} 50%,${b} 50%);border-color:${r}"></i>${name}</button>`)}</div></fieldset>`,
    motive: () => html`<div class="st-groups"><input id="st-suche" type="search" placeholder="Motiv suchen" aria-label="Motiv suchen" value="${suche}" autocomplete="off">${Object.entries(GRUPPEN).map(([k, [name]]) => html`<button type="button" data-st="gruppe" data-id="${k}">${name}</button>`)}</div><div class="st-motifs"></div>`,
    text: () => { const t = teil(); return html`<div class="st-add">${[['oben', tr('Text oben')], ['mitte', tr('Text in der Mitte')], ['unten', tr('Text unten')]].map(([k, v]) => html`<button type="button" class="btn" data-st="text" data-id="${k}">${v}</button>`)}</div>
      ${t?.text === undefined ? html`<p class="muted">Setze einen Text auf den Patch. Danach kannst du ihn hier ändern und auf dem Patch verschieben, drehen und vergrößern.</p>` : html`<div class="f"><label for="st-text">Text</label><input id="st-text" value="${t.text}" maxlength="${MAX.text}" autocomplete="off" spellcheck="false"></div>
      <fieldset><legend>Unterlage</legend>${knoepfe('hinter', HINTER)}</fieldset>
      <fieldset><legend>Bogen</legend><div class="st-bend"><span>nach unten</span><input id="st-b" type="range" min="-100" max="100" step="1" value="${t.bogen}" aria-label="Bogen"><span>nach oben</span></div></fieldset>`}`; },
    ebenen: () => { const zeile = i => { const t = d.teile[i]; return html`<button type="button" data-st="ebene" data-id="${i}" aria-pressed="${i === sel}">${t.motiv ? html`<img src="/look/teil/${t.motiv}.webp" alt="">` : html`<b>T</b>`}<span>${t.motiv ? NAME[t.motiv] : t.text || '…'}</span></button>`; }, folge = reihe().reverse(), oben = folge.filter(i => d.teile[i].vorn), unten = folge.filter(i => !d.teile[i].vorn);
      return html`<p class="muted">Was oben steht, liegt auf dem Patch vorn.</p><div class="st-layers">${oben.map(zeile)}<p>Rand</p>${unten.map(zeile)}<p>Stoff</p></div>`; },
  };
  function seite() { const y = feld.scrollTop; feld.innerHTML = SEITEN[tab](); feld.dataset.tab = tab; if (tab === 'motive') motivliste(); feld.scrollTop = y; }
  function motivliste() {
    const q = suche.trim().toLowerCase(), liste = q ? Object.entries(NAME).filter(([, n]) => n.toLowerCase().includes(q)) : Object.entries(GRUPPEN[gruppe][1]);
    $('.st-motifs', root).innerHTML = liste.length ? html`${liste.map(([k, n]) => html`<button type="button" draggable="true" data-st="motiv" data-id="${k}" data-tip="${n}" aria-label="${n}"><img src="/look/teil/${k}.webp" alt="" draggable="false"></button>`)}` : html`<p class="muted">Dazu gibt es kein Motiv.</p>`;
    $$('[data-st=gruppe]', root).forEach(b => b.setAttribute('aria-pressed', !q && b.dataset.id === gruppe));
  }

  /** Was sich färben lässt: am Teil t oder, ohne Teil, am Patch selbst */
  function ziele(t = teil()) {
    if (!t) return [['grund', tr('Stoff')], ZWEITFARBE(d.muster) && ['zweit', tr('Muster|Wappen')], !['ohne', 'linie'].includes(d.feld) && ['feldfarbe', tr('Schriftfeld')], ['rand', tr('Rand')]].filter(Boolean);
    return t.motiv ? [['farbe', tr('Motiv|Patch')]] : [['farbe', tr('Schrift')], t.hinter !== 'ohne' && ['band', HINTER[t.hinter]], t.hinter === 'streifen' && ['kante', tr('Kante')]].filter(Boolean);
  }
  function farben() {
    const z = ziele(), o = teil() || d; if (!z.some(x => x[0] === ziel)) ziel = z[0][0];
    const benutzt = [...new Set([null, ...d.teile].flatMap(t => ziele(t).map(([k]) => (t || d)[k])))].filter(c => c && !GARN.some(x => x[0] === c)).slice(0, 12);
    const tupfer = (c, name) => html`<button type="button" class="tupfer" data-st="farbe" data-id="${c}" data-tip="${name}" aria-label="${name}" style="background-color:${c}"></button>`;
    farbfeld.innerHTML = html`<div class="st-targets" role="group" aria-label="Was wird gefärbt?"><strong>Farbe</strong>${z.map(([k, n]) => html`<button type="button" data-st="ziel" data-id="${k}" aria-pressed="${k === ziel}"><i class="${o[k] ? '' : 'bunt'}" style="background-color:${o[k] || 'transparent'}"></i>${n}</button>`)}
        ${teil()?.motiv ? html`<button type="button" class="echt" data-st="farbe" data-id=""><i class="bunt"></i>Originalfarben</button>` : ''}</div>
      <div class="st-yarn"><div class="st-palette">${GARN.map(([c, n]) => tupfer(c, n))}</div><label class="eigen"><input type="color" value="${o[ziel] || '#b8923f'}" aria-label="Eigene Farbe wählen">Eigene Farbe</label></div>${benutzt.length ? html`<div class="st-used"><span class="small muted">Eigene Farben auf diesem Patch</span>${benutzt.map(c => tupfer(c, c))}</div>` : ''}`;
    zeigeFarben();
  }
  function zeigeFarben() { const c = (teil() || d)[ziel]; $$('[data-st=farbe]', farbfeld).forEach(b => b.setAttribute('aria-pressed', b.dataset.id === c)); }

  seite(); zeige(); sticke();
  return {
    /** Der geprüfte Entwurf, wie er gespeichert wird */
    get patch() { return fertig(); },
    close() { zu = true; clearTimeout(uhr); clearTimeout(tippt); bild.ende(); lagen.ende(); dialog?.removeEventListener('keydown', tasten); dialog?.removeEventListener('cancel', abbruch); },
  };
}
const PFEIL = vor => `<svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true"><path d="M4 8.500h8a4 4 0 0 1 0 8H8M7.500 5 4 8.500 7.500 12" fill="none" stroke="currentColor" stroke-width="1.800"${vor ? ' transform="matrix(-1 0 0 1 20 0)"' : ''}/></svg>`;
