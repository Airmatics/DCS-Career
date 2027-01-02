import { EN, LANG, LANGUAGES, LOCALE, lookUrl, low, names, setLanguage, tr } from './sprache.js';
import { $, $$, download, html, raw } from './html.js';
import { killMark } from './ziele.js';
import { AIRFRAMES, CATEGORIES, MAP, MAPS, MISSION_TYPES, RESULTS, PILOT_STATUS, KILLS, KILL_GROUPS, shapeOf } from './catalog.js';
import { calcStats, statsByAirframe, minutesByMonth, chronological, airKills, groundKills, kill, hhmm } from './stats.js';
import { AWARD_BY_ID, COINS, GROUPS, coinCount, computeAwards, thresholdOf, hasThreshold } from './awards.js';
import { RANK_SYSTEMS, DEFAULT_SYSTEM, thresholdFor, POINTS, computeCareer, rankSystem } from './ranks.js';
import { sharedDefs, medal, ribbonBar, isRibbon, silhouette, pilotPlaceholder } from './art.js';
import { insignia } from './insignia.js';
import { awardsOf, awardOf } from './nations.js';
import { KINDS, ITEMS, isOpen, conditionOf, newlyOpen, lookOf, ownItem, rewardsForAward, rewardsForLevel } from './unlocks.js';
import { patch, frame, frameColor, back } from './look.js';
import { PORTRAITS, isPortrait, portraitId, portraitUrl } from './portraits.js';
import { computeRecords, brokenRecords } from './records.js';
import { PLACES, MEDALS, furniture, newFurniture, caseMedals, wallPatches, wallPhotos, coinPlace, place, propLook, propArt, roomImage } from './pub.js';
import { craftImage, findPhotos, forgetImages, isPictured } from './dcsbilder.js';
import { ownImage, programm } from './programm.js';
import { CAN_PICK, folder } from './ordner.js';
import { demoPilot } from './demo.js';
import { airframeFor, flightsFromSession } from './dcs.js';
import { EXTENSION, PERIODS, exportPilot, readPilot, sameFile, fileNameFor, newestOnly, standings, jointFlights, matesOf, news } from './squad.js';
import { TASKS, assignOrders, orderState, orderText, squadGoal, goalState, goalText, weekOf, weekDays, weekBefore, weekNumber, daysLeft } from './weekly.js';
import { FORM, MUSTER, MOTIV, GRUND, AKZENT, RAND, TEXT, VORLAGE, clean, newest, picture, readWappen, ready } from './wappen.js';
import { PATCHFILE, patchImage, picture as patchPicture } from './patch.js';
import { pin, werkstatt } from './werkstatt.js';
import { yearsOf, currentYear, inSeason, yearOf, yearImage } from './jahr.js';

// ============================================================ Hilfen

const newId = () => crypto.randomUUID();

// Bilder von Freunden stecken als geprüfte data:-Adresse in ihrer Datei (squad.js).
const imgUrl = name => (name ? portraitUrl(name) || (name.startsWith('data:image/') ? name : ownImage(name)) : null);
const fmtDate = d => (d ? new Date(d + 'T12:00').toLocaleDateString(LOCALE, { day: '2-digit', month: EN ? 'short' : '2-digit', year: 'numeric' }) : '');
const fmtNum = n => (Math.round(n * 10) / 10).toLocaleString(LOCALE);
const plural = (n, one, many) => `${n.toLocaleString(LOCALE)} ${low(tr(n === 1 ? one : many))}`;
const PERCENT = EN ? '%' : ' %';
const today = () => new Date().toLocaleDateString('sv-SE');
const options = (obj, sel) => Object.entries(obj).map(([k, v]) => html`<option value="${k}" ${k === sel ? raw('selected') : ''}>${v.label || v}</option>`);

// ============================================================ Daten

const state = { db: null, rev: null, version: '', pilotId: localStorage.getItem('pilot'), tab: 'overview', scope: 'all', awardFilter: 'all', compare: { by: 'minutes', desc: true },
  page: null, friendId: null, period: 'all', rankBy: 'points',
  log: { q: '', airframe: '', map: '', result: '', limit: 200 },
  hangar: { of: null, q: '', cat: '', sort: localStorage.getItem('hangarSort') || 'photo' } };

async function api(method, path, { body, headers = {} } = {}) {
  const res = await programm(path, { method, body, headers });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw Object.assign(new Error(json.error || tr`Fehler ${res.status}`), { status: res.status });
  return { json, res };
}

async function load() {
  const { json, res } = await api('GET', '/api/data');
  json.awards ||= {};
  json.dcs ||= {};
  json.dcs.seen ||= [];
  state.db = json;
  state.rev = res.headers.get('X-Rev');
  state.version = res.headers.get('X-Version') || '';
}

// Änderung an einer Kopie ausführen und erst nach erfolgreichem Speichern übernehmen.
let queue = Promise.resolve();
function commit(change, { backup = false } = {}) {
  const run = async () => {
    const next = structuredClone(state.db);
    change(next);
    try {
      const { res } = await api('PUT', '/api/data', { body: JSON.stringify(next), headers: { 'X-Rev': state.rev, ...(backup && { 'X-Backup': '1' }) } });
      state.rev = res.headers.get('X-Rev');
      state.db = next;
      navigator.storage?.persist?.().catch(() => {}); hint();
    } catch (e) {
      if (e.status === 409) { await load(); render(); throw new Error(tr('Die Daten wurden in einem anderen Fenster geändert und sind jetzt neu geladen. Bitte noch einmal speichern.')); }
      throw e;
    }
  };
  const p = queue.then(run);
  queue = p.catch(() => {});
  return p;
}

async function uploadImage(file, max) {
  let bmp;
  try { bmp = await createImageBitmap(file); } catch { throw new Error(tr('Dieses Bild kann nicht gelesen werden. Bitte PNG, JPG oder WebP verwenden.')); }
  const k = Math.min(1, max / Math.max(bmp.width, bmp.height));
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(bmp.width * k)); c.height = Math.max(1, Math.round(bmp.height * k));
  c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
  const blob = await new Promise(r => c.toBlob(r, 'image/webp', .9));
  return (await api('POST', '/api/image', { body: blob })).json.name;
}

// Angezeigter Pilot: ein Freund (nur ansehen, p.friend ist gesetzt) oder der ausgewählte eigene
const ownPilot = () => state.db.pilots.find(p => p.id === state.pilotId) || state.db.pilots[0] || null;
const pilot = () => (state.friendId && friends().find(f => f.id === state.friendId)) || ownPilot();
const findIn = (db, id) => db.pilots.find(p => p.id === id);

const derived = new WeakMap();   // gilt, solange Pilot und Ordenseinstellungen dieselben Objekte sind (commit legt neue an)
function derive(p) {
  const known = derived.get(p);
  if (known?.rules === state.db.awards) return known.d;
  const awards = computeAwards(p, state.db.awards);
  const d = { awards, career: computeCareer(p, awards), stats: calcStats(p.sorties), records: computeRecords(p.sorties) };
  const full = { ...d, pub: furniture(p, d) };
  derived.set(p, { rules: state.db.awards, d: full });
  return full;
}
const awardImage = id => imgUrl(state.db.awards[id]?.image);
const awardArt = (a, count) => raw(medal(a, count, awardImage(a.id)));
const criteria = a => a.text.replace(String(a.every), fmtNum(thresholdOf(a, state.db.awards)));
// Geheime Challenge Coins: verdeckt, bis der gezeigte oder ein eigener Pilot sie hat. Beispielpiloten verraten nichts.
const SEALED = { name: tr('Verschlusssache'), art: { badge: 'coin', image: 'coin-geheim' } };
const knows = a => state.db.pilots.some(p => !isDemo(p) && derive(p).awards[a.id].count);
const veiled = (a, d) => !!a.secret && !d.awards[a.id].count && !knows(a);
const coinText = (a, p, d) => veiled(a, d) ? tr`Geheime Münze. Hinweis: ${a.hint}` : p.friend && a.secret && !knows(a) ? tr`Geheime Münze. Wofür es sie gibt, weiß nur ${nameOf(p)}. Hinweis: ${a.hint}` : criteria(a);
// Pilotenbild mit gewähltem Rahmen und Patch
const patchArt = x => raw(x.own ? patchImage(x.own) : patch(x.id));
const portrait = (p, look) => html`<span class="portrait">${face(p)}${look.frame ? raw(frame(look.frame.id)) : ''}${look.patch ? patchArt(look.patch) : ''}</span>`;
const scene = item => (item ? html`<span class="backdrop">${raw(back(item.id))}</span>` : '');
const face = (p, border = null) => html`<span class="face" ${border ? raw(`style="box-shadow:inset 0 0 0 2px ${border}, 0 0 0 1px ${border}"`) : ''}>${p.photo ? html`<img src="${imgUrl(p.photo)}" alt="">` : raw(pilotPlaceholder())}</span>`;

// ============================================================ Ansichten

const TABS = { overview: tr('Übersicht'), log: tr('Logbuch'), hangar: 'Hangar', stats: tr('Statistik'), awards: tr('Orden'), pub: tr('Staffelkneipe') };
const VIEWS = { overview: (p, d) => overview(p, d), log: (p, d) => log(p, d), hangar: p => hangar(p), stats: (p, d) => stats(p, d), awards: (p, d) => awards(p, d), pub: (p, d) => pub(p, d) };

function render() {
  hideTip();
  const p = pilot();
  const top = window.scrollY, list = $('.pilots')?.scrollTop || 0;
  if (!p) { $('#app').innerHTML = welcome(); return; }
  if (!p.friend) { state.pilotId = p.id; localStorage.setItem('pilot', p.id); }
  if (state.page) {
    $('#app').innerHTML = html`<div class="shell">${sidebar(null)}<main>${state.page === 'squad' ? squadPage() : workshop.page()}</main></div>`;
    $('.pilots').scrollTop = list;
    window.scrollTo(0, top);
    return;
  }
  const d = derive(p);
  $('#app').innerHTML = html`<div class="shell">${sidebar(p)}<main>${dossier(p, d)}
    <div class="tabs" role="tablist">${Object.entries(TABS).map(([k, t]) => html`<button role="tab" data-act="tab" data-id="${k}" aria-selected="${k === state.tab}">${t}</button>`)}</div>
    <div id="view" role="tabpanel">${VIEWS[state.tab](p, d)}</div></main></div>`;
  $('.pilots').scrollTop = list; $('.pilot-btn[aria-current="true"]')?.scrollIntoView({ block: 'nearest' });
  window.scrollTo(0, top);
}
const renderView = () => { const p = pilot(); if ($('#view')) $('#view').innerHTML = VIEWS[state.tab](p, derive(p)); };

const NO_PICK = () => tr('Dieser Browser kann keine Ordner öffnen. Die Sicherung und die Übernahme aus DCS gibt es in Microsoft Edge und Google Chrome.');
const welcome = () => html`<div class="welcome cover"><img class="title" src="${lookUrl('einband')}" alt="DCS Career" draggable="false"><div class="sheet">
  <div class="medals">${['dfc', 'airmedal', 'ace'].map(id => awardArt(AWARD_BY_ID[id], 1))}</div>
  <h1>Dein Logbuch für DCS World</h1>
  <p class="muted">Lege einen Piloten an und trage deine Flüge ein. Orden, Statistiken und Beförderungen berechnet das Logbuch selbst. Alle Daten bleiben auf diesem PC.</p>
  <div class="duo"><button class="btn primary" data-act="pilot-new">Ersten Piloten anlegen</button><button class="btn" data-act="demo">Beispielpilot ansehen</button></div>
  ${CAN_PICK ? html`<p class="small"><button class="link" data-act="load">Vorhandenes Logbuch laden</button></p>` : html`<p class="small muted">${NO_PICK()}</p>`}</div>${languageSwitch()}</div>`;

function sideFace(p) { const item = p.look?.frame && lookOf(p, derive(p)).frame; return face(p, item ? frameColor(item.id) : null); }
const sidebar = cur => html`<nav class="side" aria-label="Piloten">
  <div class="brand"><img src="${lookUrl('einband')}" alt="DCS Career" draggable="false"></div>
  <div class="pilots">${state.db.pilots.map(p => html`<button class="pilot-btn" data-act="pilot" data-id="${p.id}" aria-current="${p.id === cur?.id}">
    ${sideFace(p)}<span><strong>${p.callsign || p.name}</strong><span>${[p.squadron, PILOT_STATUS[p.status]?.label].filter(Boolean).join(' · ')}</span></span></button>`)}
    ${friends().length ? html`<p class="side-h">Freunde</p>${friends().map(p => html`<button class="pilot-btn" data-act="friend" data-id="${p.id}" aria-current="${p.id === cur?.id}">
    ${sideFace(p)}<span><strong>${nameOf(p)}</strong><span>${derive(p).career.title}</span></span></button>`)}` : ''}</div>
  <button class="btn" data-act="pilot-new">Pilot anlegen</button>
  <button class="btn squad-btn" data-act="squad" aria-current="${state.page === 'squad'}">Staffel${friends().length ? html`<span class="num">${friends().length}</span>` : ''}</button>
  <button class="btn squad-btn" data-act="patches" aria-current="${state.page === 'patches'}">Patch-Werkstatt</button>
  <button class="btn quiet" data-act="dcs"><span class="pill ${dcsState().tone}">DCS-Übernahme</span></button>
  <button class="btn quiet" data-act="settings">Daten und Sicherung</button>${languageSwitch()}</nav>`;
/** Umschalter für die Sprache. Die Namen der Sprachen stehen immer in ihrer eigenen Sprache da. */
const languageSwitch = () => (Object.keys(LANGUAGES).length ? html`<div class="lang" role="group" aria-label="Sprache">${Object.entries(LANGUAGES).map(([k, name]) => html`<button data-act="language" data-id="${k}" lang="${k}" aria-pressed="${k === LANG}">${name}</button>`)}</div>` : '');

/** Angaben wie auf einem Vordruck: Bezeichnung klein, darunter der Eintrag auf einer Linie */
const fields = list => html`<dl class="fields">${list.filter(([, v]) => v).map(([k, v]) => html`<div><dt>${k}</dt><dd>${v}</dd></div>`)}</dl>`;
/** Stempel mit Datum */
const seal = (text, date = '') => html`<span class="stamp">${text}${date ? html`<b>${date}</b>` : ''}</span>`;

function dossier(p, d) {
  const { career, awards } = d, look = lookOf(p, d);
  const st = PILOT_STATUS[p.status] || PILOT_STATUS.active;
  const earned = awardsOf(p).filter(a => isRibbon(a) && awards[a.id].count);
  return html`<header class="dossier ${look.back ? 'on-scene' : ''}">${scene(look.back)}${p.friend ? html`<span class="look-btn">${portrait(p, look)}</span>` : html`<button class="look-btn" data-act="look" data-tip="Akte gestalten" aria-label="Akte gestalten">${portrait(p, look)}</button>`}
    <div>${crestArt()}
      <h1 class="callsign">${p.callsign || p.name}</h1>
      ${look.title ? html`<p class="epithet">${look.title.name}</p>` : ''}
      ${fields([['Name', p.callsign && p.name], [tr('Staffel'), p.squadron], [tr('Teilstreitkraft'), BRANCH.show(p.branch)], ['Nation', NATION.show(p.nation)]])}
      <button class="rank" data-act="career" data-tip="Laufbahn und Punkte ansehen">${raw(insignia(career.insignia))}
        <span class="body"><span class="row"><strong>${career.title}</strong><span class="small muted num">${career.points.toLocaleString(LOCALE)} Punkte</span></span>
        <span class="meter" style="display:block"><i style="width:${(career.progress * 100).toFixed(1)}%"></i></span>
        <span class="small muted">${career.to === null ? tr('Höchster Dienstgrad erreicht') : tr`Noch ${(career.to - career.points).toLocaleString(LOCALE)} Punkte bis ${career.nextTitle}`}</span></span></button>
    </div>
    <aside>${p.friend ? html`<div class="actions"><button class="btn" data-act="squad">Zur Staffel</button></div>
      <div class="meta">${p.friend.demo ? html`<span class="small muted">Beispielpilot</span>` : html`<button class="link" data-act="friend-hide">${p.friend.where === 'own' ? tr('Entfernen') : tr('Ausblenden')}</button><span class="small muted">Stand ${stamp(p.friend.saved)}</span>`}<span class="pill ${st.tone}">${st.label}</span></div>` : html`<div class="actions"><button class="btn" data-act="pilot-edit">Profil bearbeiten</button><button class="btn primary" data-act="sortie-new">Flug eintragen</button></div>
      <div class="meta"><button class="link" data-act="look">Akte gestalten</button><span class="pill ${st.tone}">${st.label}</span></div>`}
      ${earned.length ? html`<div class="rack" style="--n:${rackCols(earned)}" role="group" aria-label="Ordensspange">${rackOrder(earned).map(a => html`<button data-act="award" data-id="${a.id}" data-tip="${a.name} ×${awards[a.id].count}" aria-label="${a.name}, ${awards[a.id].count} Mal verliehen">${raw(ribbonBar(a, awards[a.id].count))}</button>`)}</div>` : ''}
    </aside></header>`;
}
// Höchster Orden oben links: Reihen werden per CSS von unten gestapelt, die unvollständige Reihe liegt oben.
const rackCols = list => (list.length > 30 ? 6 : list.length > 20 ? 5 : list.length > 12 ? 4 : 3);
function rackOrder(list) {
  const n = rackCols(list), first = list.length % n || n, rows = [list.slice(0, first)];
  for (let i = first; i < list.length; i += n) rows.push(list.slice(i, i + n));
  return rows.reverse().flat();
}

const cell = (k, v, sub = '') => html`<div><div class="k">${k}</div><div class="v">${typeof v === 'number' ? fmtNum(v) : v}</div><div class="sub">${sub}</div></div>`;

const percent = (v, sum) => { const n = sum ? v / sum * 100 : 0; return `${n && n < .5 ? '< 1' : Math.round(n)}${PERCENT}`; };
/** Flugzeit je Muster als linierte Tabelle, was nicht mehr hineinpasst, steht in der letzten Zeile zusammen */
function hoursTable(rows, max) {
  const sum = list => list.reduce((t, x) => ({ minutes: t.minutes + x.stats.minutes, sorties: t.sorties + x.stats.sorties }), { minutes: 0, sorties: 0 });
  const all = sum(rows).minutes, rest = rows.slice(max), cells = t => html`<td class="n">${hhmm(t.minutes)}</td><td class="n">${fmtNum(t.sorties)}</td><td class="n">${percent(t.minutes, all)}</td>`;
  return html`<div class="scroll"><table class="hours"><thead><tr><th>Muster</th><th class="n">Stunden</th><th class="n">Flüge</th><th class="n">Anteil</th></tr></thead>
    <tbody>${rows.slice(0, max).map(x => html`<tr data-tip="${frameTip(x)}"><td>${x.airframe.type}</td>${cells(x.stats)}</tr>`)}</tbody>
    ${rest.length ? html`<tfoot><tr><td>${plural(rest.length, 'weiteres Muster', 'weitere Muster')}</td>${cells(sum(rest))}</tr></tfoot>` : ''}</table></div>`;
}

function overview(p, d) {
  const s = d.stats;
  if (!s.sorties && p.friend) return html`<div class="empty"><h2>Noch keine Flüge</h2><p>${nameOf(p)} hat noch keinen Flug eingetragen.</p></div>`;
  if (!s.sorties) return html`<div class="empty"><h2>Noch keine Flüge im Logbuch</h2><p>Trage deinen ersten Flug ein. Das Muster kannst du dabei direkt auswählen, es landet dann automatisch im Hangar.</p><button class="btn primary" data-act="sortie-new">Flug eintragen</button></div>`;
  const frames = statsByAirframe(p).filter(x => x.stats.sorties);
  const recent = awardsOf(p).flatMap(a => d.awards[a.id].grants.map((g, i) => ({ a, g, n: i + 1 })).reverse()).sort((x, y) => y.g.date.localeCompare(x.g.date)).slice(0, 4);
  const near = awardsOf(p).filter(a => d.awards[a.id].progress?.cur > 0).map(a => ({ a, pr: d.awards[a.id].progress })).sort((x, y) => y.pr.cur / y.pr.every - x.pr.cur / x.pr.every).slice(0, 4);
  const last = chronological(p.sorties).reverse().slice(0, 5);
  return html`${yearBanner(p)}<div class="strip">
      ${cell(tr('Flugzeit'), hhmm(s.minutes), tr('Stunden'))}
      ${cell('Sorties', s.sorties, tr`Ø ${hhmm(s.minutes / s.sorties)} Stunden`)}
      ${cell(tr('Landungen'), s.landings, s.traps ? tr`davon ${fmtNum(s.traps)} auf Träger` : '')}
      ${cell(tr('Luftsiege'), s.air, s.kills.heli ? tr`${fmtNum(s.kills.heli)} Hubschrauber` : '')}
      ${cell(tr('Bodenziele'), s.ground, s.other ? tr`dazu ${fmtNum(s.other)} Großziele` : '')}
      ${cell(tr('Verluste'), s.losses, [s.shot && tr`${s.shot} abgeschossen`, s.crash && tr`${s.crash} abgestürzt`, s.kia && `${s.kia} KIA`].filter(Boolean).join(', '))}</div>
    ${weekSection(p)}
    <div class="cols"><div class="stack">
      <section><div class="head"><h2>Flugzeit nach Muster</h2><button class="link" data-act="tab" data-id="stats">Zur Statistik</button></div>
        ${hoursTable(frames, 10)}</section>
      <section><div class="head"><h2>Letzte Flüge</h2><button class="link" data-act="tab" data-id="log">Zum Logbuch</button></div>${logTable(p, last, d, false)}</section>
    </div><div class="stack">
      <section><div class="head"><h2>Zuletzt verliehen</h2><button class="link" data-act="tab" data-id="awards">Alle Orden</button></div>
        ${recent.length ? html`<div class="next">${recent.map(({ a, g, n }) => html`<button data-act="award" data-id="${a.id}">${awardArt(a, n)}<span><strong>${a.name}${n > 1 ? ` ×${n}` : ''}</strong><br><span class="small muted">${fmtDate(g.date)} · ${g.reason}</span></span></button>`)}</div>` : html`<p class="muted">${p.friend ? tr('Noch keine Orden.') : tr('Dein erster Orden wartet noch. Unten siehst du, was am nächsten ist.')}</p>`}</section>
      <section><div class="head"><h2>Als Nächstes erreichbar</h2></div>
        <div class="next">${near.map(({ a, pr }) => html`<button data-act="award" data-id="${a.id}">${awardArt(a, 1)}<span><span class="row"><strong>${a.name}</strong><span class="small muted num">${fmtNum(pr.cur)} / ${fmtNum(pr.every)}</span></span>${meter(pr)}<span class="small muted">${pr.label}</span></span></button>`)}</div></section>
    </div></div>`;
}
const meter = pr => html`<span class="meter" style="display:block"><i style="width:${Math.min(100, pr.cur / pr.every * 100).toFixed(1)}%"></i></span>`;
const frameTip = ({ airframe: a, stats: s }) => tr`${a.type}\n${hhmm(s.minutes)} Stunden in ${plural(s.sorties, 'Flug', 'Flügen')}\n${s.air} Luftsiege, ${s.ground} Bodenziele\n${plural(s.losses, 'Verlust', 'Verluste')}`;

function logTable(p, list, d, full = true) {
  const frames = new Map(p.airframes.map(a => [a.id, a]));
  const won = new Map();
  for (const a of awardsOf(p)) for (const g of d.awards[a.id].grants) { const got = won.get(g.sortieId) || new Map(); got.set(a, (got.get(a) || 0) + 1); won.set(g.sortieId, got); }
  const rose = new Map();
  for (const x of d.career.promotions) rose.set(x.sortieId, rankSystem(p).ranks[x.level]);
  const wonRow = id => {
    const got = [...(won.get(id) || [])], named = got.length < 3;
    if (!got.length && !rose.has(id)) return '';
    return html`<div class="won">${rose.has(id) ? html`<span class="up">Befördert: ${rose.get(id)}</span>` : ''}${got.map(([a, n]) => html`<span class="${isRibbon(a) ? '' : 'badge'}" role="img" aria-label="${a.name}${n > 1 ? tr`, ${n} Mal` : ''}" data-tip="${a.name}${n > 1 ? ` ×${n}` : ''}">${isRibbon(a) ? raw(ribbonBar(a, 1)) : awardArt(a, 1)}${named ? html`<em>${a.name}</em>` : ''}${n > 1 ? html`<b>×${n}</b>` : ''}</span>`)}</div>`;
  };
  const t = calcStats(list), n = v => html`<td class="n ${v ? '' : 'zero'}">${fmtNum(v)}</td>`;
  return html`<div class="scroll"><table class="log ${full ? '' : 'short'}"><thead><tr><th>Datum</th><th>Mission</th><th>Muster</th>${full ? html`<th>Strecke</th>` : ''}<th class="n">Zeit</th>${full ? html`<th class="n">Ldg.</th>` : ''}<th class="n">Luft</th><th class="n">Boden</th>${full ? html`<th class="n" title="Schiffe und Gebäude">Sonst.</th>` : ''}<th>Ergebnis</th></tr></thead>
    <tbody>${list.map(s => html`<tr data-act="sortie-edit" data-id="${s.id}">
      <td class="num">${fmtDate(s.date)}${full && s.time ? html`<br><span class="small muted">${s.time}</span>` : ''}</td>
      <td><button class="title" data-act="sortie-edit" data-id="${s.id}">${s.title || tr('Ohne Titel')}</button><br><span class="small muted">${[MAP.show(s.map), full && MISSION_TYPES[s.type], s.night && tr('Nacht'), full && s.mates?.length && tr`mit ${s.mates.map(m => m.name).join(', ')}`].filter(Boolean).join(' · ')}</span>${full ? wonRow(s.id) : ''}</td>
      <td class="craft-name">${frames.get(s.airframeId)?.type || '?'}</td>
      ${full ? html`<td class="small">${s.dep || '–'}${s.arr || s.dep ? html`<br><span class="muted">nach ${s.arr || '–'}</span>` : ''}</td>` : ''}
      <td class="n">${hhmm(s.minutes)}</td>${full ? n(s.landings) : ''}${n(airKills(s))}${n(groundKills(s))}${full ? n(kill(s, 'ship') + kill(s, 'building')) : ''}
      <td><span class="pill ${RESULTS[s.result]?.tone}">${RESULTS[s.result]?.short || RESULTS[s.result]?.label}</span></td></tr>`)}</tbody>
    ${full ? html`<tfoot><tr><td colspan="4">Summe, ${plural(list.length, 'Flug', 'Flüge')}</td><td class="n">${hhmm(t.minutes)}</td><td class="n">${fmtNum(t.landings)}</td><td class="n">${fmtNum(t.air)}</td><td class="n">${fmtNum(t.ground)}</td><td class="n">${fmtNum(t.other)}</td><td></td></tr></tfoot>` : ''}</table></div>`;
}

function filteredLog(p) {
  const { q, airframe, map, result } = state.log, needle = q.trim().toLowerCase();
  const frames = new Map(p.airframes.map(a => [a.id, a.type]));
  return chronological(p.sorties).reverse().filter(s => (!airframe || s.airframeId === airframe) && (!map || s.map === map) && (!result || s.result === result) &&
    (!needle || [s.title, MAP.show(s.map), s.dep, s.arr, s.notes, frames.get(s.airframeId), MISSION_TYPES[s.type]].join(' ').toLowerCase().includes(needle)));
}
function logRows(p, d) {
  const list = filteredLog(p);
  if (!list.length) return html`<div class="empty">Kein Flug passt zu diesen Filtern.</div>`;
  // Die Summenzeile gilt für die angezeigten Zeilen, daher erst ab sehr langen Logbüchern begrenzen.
  return html`${logTable(p, list.slice(0, state.log.limit), d)}${list.length > state.log.limit ? html`<p style="margin-top:12px"><button class="btn" data-act="log-more">Weitere Flüge anzeigen (${fmtNum(list.length - state.log.limit)})</button></p>` : ''}`;
}
function log(p, d) {
  if (!p.sorties.length) return overview(p, d);
  const f = state.log, maps = [...new Set(p.sorties.map(s => s.map).filter(Boolean))].sort((a, b) => MAP.show(a).localeCompare(MAP.show(b), LANG));
  const sel = (name, all, list) => html`<select data-filter="${name}" aria-label="${all}"><option value="">${all}</option>${list.map(([v, t]) => html`<option value="${v}" ${f[name] === v ? raw('selected') : ''}>${t}</option>`)}</select>`;
  return html`<div class="filters"><input type="search" data-filter="q" value="${f.q}" placeholder="Mission, Ort oder Notiz suchen" aria-label="Suchen">
    ${sel('airframe', tr('Alle Muster'), p.airframes.map(a => [a.id, a.type]))}${sel('map', tr('Alle Karten'), maps.map(m => [m, MAP.show(m)]))}${sel('result', tr('Alle Ergebnisse'), Object.entries(RESULTS).map(([k, v]) => [k, v.label]))}</div>
    <div id="rows">${logRows(p, d)}</div>`;
}

/** Bild eines Musters: eigenes Foto, Spielbild oder Zeichnung im Rahmen eines Zeichenblatts */
const craftPic = a => (a.image ? html`<div class="pic has-photo"><img src="${imgUrl(a.image)}" alt="${a.type}"></div>`
  : html`<div class="pic">${raw(silhouette(shapeOf(a)) + craftImage(a.type))}<span class="view" aria-hidden="true"><i>Draufsicht</i></span></div>`);
const HANGAR_SORT = { photo: tr('Mit Foto zuerst'), minutes: tr('Meiste Stunden'), sorties: tr('Meiste Flüge'), kills: tr('Meiste Kills'), recent: tr('Zuletzt geflogen'), name: 'Name' };
/** Muster in der gewählten Reihenfolge; show sagt, ob Suche und Kategorie passen */
function hangarList(p) {
  const f = state.hangar, needle = f.q.trim().toLowerCase(), last = {};
  for (const s of p.sorties) { const t = `${s.date} ${s.time || ''}`; if (t > (last[s.airframeId] || '')) last[s.airframeId] = t; }
  const value = { photo: x => +(!!x.airframe.image || isPictured(x.airframe.type)), sorties: x => x.stats.sorties, kills: x => x.stats.totalKills }[f.sort];
  const rows = statsByAirframe(p);   // schon nach Stunden sortiert, das bleibt die zweite Ordnung
  if (value) rows.sort((a, b) => value(b) - value(a));
  if (f.sort === 'recent') rows.sort((a, b) => (last[b.airframe.id] || '').localeCompare(last[a.airframe.id] || ''));
  if (f.sort === 'name') rows.sort((a, b) => a.airframe.type.localeCompare(b.airframe.type, LANG, { numeric: true }));
  return rows.map(x => ({ ...x, show: (!f.cat || x.airframe.category === f.cat) && [x.airframe.type, x.airframe.tail, x.airframe.notes].some(t => (t || '').toLowerCase().includes(needle)) }));
}
const hangarCount = list => { const n = list.filter(x => x.show).length; return n === list.length ? tr`${n} Muster im Hangar` : tr`${n} von ${list.length} Mustern im Hangar`; };
/** Ordnet die vorhandenen Karten neu, ohne die Bilder noch einmal zu laden */
function arrangeHangar() {
  const box = $('.hangar'), list = hangarList(pilot()), cards = new Map($$('.craft', box).map(c => [c.dataset.id, c]));
  for (const x of list) { const c = cards.get(x.airframe.id); c.hidden = !x.show; box.append(c); }
  $('#hangar-count').textContent = hangarCount(list); $('#hangar-none').hidden = list.some(x => x.show);
  $$('[data-act=hangar-cat]').forEach(b => b.setAttribute('aria-pressed', b.dataset.id === state.hangar.cat));
}
function hangarBar(p) {
  const f = state.hangar, all = p.airframes, cats = Object.keys(CATEGORIES).filter(k => all.some(a => a.category === k));
  if (all.length < 2) return '';
  return html`<div class="filters hangar-bar">${cats.length > 1 ? html`<div class="seg" role="group" aria-label="Muster filtern">${[['', tr('Alle'), all.length], ...cats.map(k => [k, CATEGORIES[k], all.filter(a => a.category === k).length])].map(([k, t, n]) => html`<button data-act="hangar-cat" data-id="${k}" aria-pressed="${k === f.cat}">${t}<span class="num">${n}</span></button>`)}</div>` : ''}
      ${all.length > 6 ? html`<input type="search" data-hangar="q" value="${f.q}" placeholder="Muster suchen" aria-label="Muster suchen">` : ''}
      <label class="sort">Sortieren <select data-hangar="sort">${options(HANGAR_SORT, f.sort)}</select></label></div>`;
}
function hangar(p) {
  const f = state.hangar;
  if (f.of !== p.id) Object.assign(f, { of: p.id, q: '', cat: '' });
  if (!p.airframes.some(a => a.category === f.cat)) f.cat = '';
  if (!(f.sort in HANGAR_SORT)) f.sort = 'photo';
  const add = p.friend ? '' : html`<button class="btn primary" data-act="airframe-new">Muster hinzufügen</button>`;
  if (!p.airframes.length && p.friend) return html`<div class="empty"><h2>Der Hangar ist leer</h2></div>`;
  if (!p.airframes.length) return html`<div class="empty"><h2>Der Hangar ist leer</h2><p>Füge die Flugzeuge und Hubschrauber hinzu, die dieser Pilot fliegt.</p>${add}</div>`;
  findPhotos(p.airframes.map(a => a.type)).then(more => { if (more && state.tab === 'hangar' && pilot()?.id === p.id && $('.hangar')) arrangeHangar(); });
  const list = hangarList(p);
  return html`<div class="head"><h2 id="hangar-count" aria-live="polite">${hangarCount(list)}</h2>${add}</div>${hangarBar(p)}
    <div class="empty" id="hangar-none" ${list.some(x => x.show) ? raw('hidden') : ''}><h2>Kein Muster gefunden</h2><p>Prüfe die Suche oder wähle „Alle“.</p></div>
    <div class="hangar">${list.map(({ airframe: a, stats: s, show }) => html`<article class="craft" data-id="${a.id}" ${show ? '' : raw('hidden')}>
      ${craftPic(a)}
      <div class="info"><div><h3>${a.type}</h3><p class="small muted">${[CATEGORIES[a.category], a.tail].filter(Boolean).join(' · ')}</p></div>
        <div class="facts"><span><b>${hhmm(s.minutes)}</b>Stunden</span><span><b>${fmtNum(s.sorties)}</b>Sorties</span><span><b>${fmtNum(s.totalKills)}</b>Kills</span><span><b>${fmtNum(s.losses)}</b>Verluste</span></div>
        ${a.notes ? html`<p class="small muted">${a.notes}</p>` : ''}
        <div class="foot">${p.friend ? '' : html`<button class="btn" data-act="airframe-edit" data-id="${a.id}">Bearbeiten</button>`}<button class="btn quiet" data-act="airframe-stats" data-id="${a.id}">Statistik</button></div></div></article>`)}</div>`;
}

function stats(p, d) {
  if (!p.sorties.length) return overview(p, d);
  if (state.scope !== 'all' && !p.airframes.some(a => a.id === state.scope)) state.scope = 'all';
  const list = state.scope === 'all' ? p.sorties : p.sorties.filter(s => s.airframeId === state.scope);
  const s = calcStats(list), rows = statsByAirframe(p), months = minutesByMonth(list), maxM = Math.max(1, ...months.map(m => m.minutes));
  return html`<div class="filters"><select data-act="scope" aria-label="Muster auswählen"><option value="all">Alle Muster zusammen</option>${p.airframes.map(a => html`<option value="${a.id}" ${a.id === state.scope ? raw('selected') : ''}>${a.type}</option>`)}</select><button class="btn" data-act="year" style="margin-left:auto">Fliegerjahr ${currentYear(p, today())} ansehen</button></div>
    <div class="strip">${cell(tr('Flugzeit'), hhmm(s.minutes), s.nightMinutes ? tr`${hhmm(s.nightMinutes)} bei Nacht` : tr('Stunden'))}${cell('Sorties', s.sorties)}${cell(tr('Landungen'), s.landings, s.traps ? tr`davon ${fmtNum(s.traps)} auf Träger` : '')}${cell(tr('Notlandungen'), s.emergency)}${cell(tr('Abstürze'), s.crash)}${cell(tr('Abgeschossen'), s.shot)}${cell('KIA', s.kia)}</div>
    ${recordSection(p, list)}
    <div class="cols"><section><div class="head"><h2>Abschüsse nach Zielart</h2><span class="num">${fmtNum(s.totalKills)} gesamt</span></div>
      <div class="kill-groups">${Object.entries(KILL_GROUPS).map(([g, label]) => html`<div><div class="total"><h3>${label}</h3><span class="num">${fmtNum(s[g])}</span></div><div class="marks">
      ${Object.keys(KILLS).filter(k => KILLS[k].group === g).map(k => html`<div class="mark ${s.kills[k] ? '' : 'zero'}">${raw(killMark(k))}<span>${KILLS[k].label}</span><b class="num">${fmtNum(s.kills[k])}</b></div>`)}</div></div>`)}</div></section>
      <section class="grow"><div class="head"><h2>Flugzeit pro Monat</h2><span class="small muted">Stunden, 12 Monate</span></div>
      ${months.length ? html`<div class="months">${months.map(m => html`<div data-tip="${m.date.toLocaleDateString(LOCALE, { month: 'long', year: 'numeric' })}\n${hhmm(m.minutes)} Stunden\n${plural(m.sorties, 'Flug', 'Flüge')}" tabindex="0"><span class="col">${m.minutes === maxM ? html`<span>${hhmm(m.minutes)}</span>` : ''}<i style="height:${(m.minutes / maxM * 84).toFixed(1)}%"></i></span><span class="m">${m.date.toLocaleDateString(LOCALE, { month: 'short' }).slice(0, 3)}</span></div>`)}</div>` : html`<p class="muted">Mit diesem Muster gibt es noch keine Flüge.</p>`}</section></div>
    ${compareTable(rows, d.stats)}`;
}

// Vergleich aller Muster: Gruppen in der ersten Kopfzeile, sortierbar nach jeder Spalte und nach den Summen der Gruppen
const COMPARE = [
  ['', '', '', [['minutes', tr('Flugzeit'), tr('Flugzeit in Stunden')], ['sorties', 'Sorties', tr('Anzahl der Flüge')], ['landings', tr('Landungen'), tr('Landungen')]]],
  ['losses', tr('Verluste'), tr('allen Verlusten'), [['crash', tr('Absturz'), tr('Abstürze')], ['shot', tr('Abschuss'), tr('Selbst abgeschossen worden')], ['kia', 'KIA', tr('Gefallen')]]],
  ['air', tr('Luftsiege'), tr('allen Luftsiegen'), [['plane', tr('Flugzeug')], ['heli', 'Heli']]],
  ['ground', tr('Bodenziele'), tr('allen Bodenzielen'), [['tank', tr('Panzer')], ['vehicle', tr('Fahrzeug')], ['airdef', 'SAM/AAA'], ['infantry', tr('Infanterie')]]],
  ['other', tr('Großziele'), tr('Schiffen und Gebäuden'), [['ship', tr('Schiff')], ['building', tr('Gebäude')]]],
];
const compareValue = (s, k) => (k === 'losses' ? s.crash + s.shot + s.kia : k in KILLS ? s.kills[k] : s[k]);
function compareTable(rows, sum) {
  const { by, desc } = state.compare, dir = desc ? -1 : 1, cols = COMPARE.flatMap(g => g[3].map(([k], i) => [k, i === 0]));
  const list = [...rows].sort((a, b) => (by === 'type' ? dir * a.airframe.type.localeCompare(b.airframe.type, LANG, { numeric: true }) : dir * (compareValue(a.stats, by) - compareValue(b.stats, by))) || b.stats.minutes - a.stats.minutes);
  const sort = k => raw(`aria-sort="${k === by ? (desc ? 'descending' : 'ascending') : 'none'}"`), knob = (k, label, tip) => html`<button data-act="compare-sort" data-id="${k}" data-tip="${tip}">${label}</button>`;
  const cells = s => cols.map(([k, first]) => { const v = compareValue(s, k); return html`<td class="n ${first ? 'first' : ''} ${v ? '' : 'zero'} ${k === by ? 'by' : ''}">${k === 'minutes' ? hhmm(v) : fmtNum(v)}</td>`; });
  return html`<section class="compare-wrap"><div class="head"><h2>Alle Muster im Vergleich</h2><span class="small muted">Spalte anklicken zum Sortieren</span></div><div class="scroll compare-box"><table class="compare"><thead>
      <tr><th rowspan="2" ${sort('type')}>${knob('type', tr('Muster'), tr('Nach Namen sortieren'))}</th>${COMPARE.map(([k, label, tip, list]) => html`<th class="group" colspan="${list.length}" ${k ? sort(k) : ''}>${k ? knob(k, label, tr`Nach ${tip} sortieren`) : ''}</th>`)}</tr>
      <tr>${COMPARE.map(g => g[3].map(([k, label, tip], i) => html`<th class="n ${i ? '' : 'first'}" ${sort(k)}>${knob(k, label, tip || KILLS[k].label)}</th>`))}</tr></thead>
    <tbody>${list.map(r => html`<tr><td class="craft-name">${r.airframe.type}</td>${cells(r.stats)}</tr>`)}</tbody><tfoot><tr><td class="craft-name">Gesamt</td>${cells(sum)}</tr></tfoot></table></div></section>`;
}

const dayText = (a, b) => (a === b ? fmtDate(a) : tr`${fmtDate(a)} bis ${fmtDate(b)}`);
function recordNote(p, { by, best }) {
  const s = best.sorties[0], type = p.airframes.find(a => a.id === s.airframeId)?.type;
  if (by === 'flight') return html`${fmtDate(s.date)} · ${s.title || tr('Ohne Titel')}<br>${type}`;
  if (by === 'day') return fmtDate(s.date);
  if (by === 'month') return new Date(s.date + 'T12:00').toLocaleDateString(LOCALE, { month: 'long', year: 'numeric' });
  return html`${dayText(s.date, best.sorties.at(-1).date)}${best.open ? html`<br><span class="gain">Läuft noch</span>` : ''}`;
}
function recordSection(p, list) {
  const all = computeRecords(list), set = all.filter(r => r.best), open = all.filter(r => !r.best);
  if (!set.length) return '';
  const value = t => { const m = /^([\d.,:]+)\s+(.+)$/.exec(t); return m ? html`${m[1]} <i>${m[2]}</i>` : t; };
  const inner = r => html`<span class="k">${r.label}</span><span class="v">${value(r.best.text)}</span><span class="small muted">${recordNote(p, r)}</span>${r.before ? html`<span class="small was">Vorher ${r.before}</span>` : ''}`;
  return html`<section id="records" class="records"><div class="head"><h2>Rekorde</h2>${state.scope === 'all' ? html`<button class="link" data-act="tab" data-id="pub">Zur Tafel in der Kneipe</button>` : ''}</div>
    <div class="record-grid">${set.map(r => (r.by === 'flight' ? html`<button class="record" data-act="sortie-edit" data-id="${r.best.key}" data-tip="Flug öffnen">${inner(r)}</button>` : html`<div class="record">${inner(r)}</div>`))}</div>
    ${open.length ? html`<p class="small muted">Noch ohne Rekord: ${open.map(r => r.chalk).join(', ')}.</p>` : ''}</section>`;
}

// ---------- Staffelkneipe

const tilt = i => ((i * 37 % 11) - 5) * .9;   // kleine, feste Schräglage, damit nichts wie am Lineal hängt
function pub(p, d) {
  findPhotos(p.airframes.map(a => a.type)).then(more => { if (more && state.tab === 'pub' && !document.fullscreenElement) renderView(); });
  const medals = caseMedals(d, p), look = lookOf(p, d), patches = [...(look.patch?.own ? [look.patch] : []), ...wallPatches(d)], photos = wallPhotos(p, d, imgUrl), name = p.squadron || tr('Staffelkneipe');
  const lines = d.records.filter(r => r.best).slice(0, 7), have = d.pub.filter(x => x.open).length;
  const kinds = awardsOf(p).filter(a => a.kind !== 'coin' && d.awards[a.id].count).length, ranks = rankSystem(p).ranks;
  return html`<div class="head"><h2>Staffelkneipe</h2><button class="link" data-act="pub-full">Vollbild</button></div>
    <div class="pub"><div class="room"><img class="walls" src="${roomImage}" alt="" draggable="false">
      ${d.pub.filter(x => x.open).flatMap(x => [x.rect, ...(x.more || [])].map(r => html`<span class="prop" style="${place(r)};${propLook(x, r)}" data-tip="${x.name}"></span>`))}
      ${COINS.map((a, i) => { const r = d.awards[a.id]; return r.count ? html`<button class="coin-spot" style="${place(coinPlace(i))}" data-act="award" data-id="${a.id}" data-tip="${a.name}, ${fmtDate(r.grants[0].date)}" aria-label="${a.name}">${awardArt(a, 1)}</button>` : ''; })}
      <div class="beam" style="${place(PLACES.beam)}">${patches.map((x, i) => html`<span data-tip="${x.name}" style="transform:rotate(${tilt(i)}deg)">${patchArt(x)}</span>`)}</div>
      <div class="sign" style="${place(PLACES.sign)}"><span style="font-size:${Math.min(2.7, 52 / name.length).toFixed(2)}cqw">${name}</span></div>
      <div class="cabinet" style="${place(PLACES.case)}">${medals.map(a => html`<button data-act="award" data-id="${a.id}" data-tip="${a.name} ×${d.awards[a.id].count}" aria-label="${a.name}">${awardArt(a, d.awards[a.id].count)}</button>`)}</div>
      <button class="hero" style="${place(PLACES.portrait)}" ${p.friend ? '' : raw(tr('data-act="look" aria-label="Akte gestalten"'))} data-tip="${p.callsign}">${portrait(p, { frame: look.frame })}</button>
      ${crestArt(place(PLACES.crest))}
      ${photos.map((f, i) => html`<button class="photo ${f ? '' : 'none'}" style="${place(PLACES.photos[i])}" ${p.friend ? html`data-tip="${f?.text || ''}" tabindex="-1"` : html`data-act="pub-photo" data-id="${i}" data-tip="${f?.own ? f.text || tr('Foto ändern') : tr('Eigenes Foto aufhängen')}" aria-label="Foto ${i + 1} ändern"`}>${f ? html`<img src="${f.src}" alt="">` : p.friend ? '' : html`<span>Foto aufhängen</span>`}</button>`)}
      <button class="chalk" style="${place(PLACES.board)}" data-act="records" data-tip="Alle Rekorde ansehen" aria-label="Alle Rekorde ansehen"><strong>Rekorde</strong>${lines.length ? lines.map(r => html`<span><i>${r.chalk}</i><b>${r.best.short}</b></span>`) : html`<em>Noch leer. Der erste Flug schreibt hier Geschichte.</em>`}</button>
    </div></div>
    <p class="muted small pub-note">${p.friend ? tr`Zu Gast bei ${nameOf(p)}. ${kinds > MEDALS ? tr`In der Vitrine hängen die ${MEDALS} wertvollsten von ${kinds} Orden.` : ''}` : html`${kinds > MEDALS ? tr`In der Vitrine hängen deine ${MEDALS} wertvollsten von ${kinds} Orden. ` : kinds ? '' : tr('Dein erster Orden kommt in die Vitrine. ')}Ein Klick auf einen Bilderrahmen hängt dein eigenes Foto auf.`}</p>
    <section><div class="head"><h2>Einrichtung</h2><span class="num">${have} von ${d.pub.length}</span></div>
      <div class="furniture">${d.pub.map(x => html`<div class="${x.open ? '' : 'locked'}"><span class="thumb"><i style="${propArt(x, 150)}"></i></span><strong>${x.name}</strong>
        <span class="small muted">${x.open ? tr('Steht in der Kneipe') : x.rank ? tr`Ab ${ranks[x.need]}` : tr`${fmtNum(x.cur)} von ${x.need} ${low(x.unit)}`}</span></div>`)}</div></section>`;
}
function photoDialog(i) {
  const p = pilot(), now = p.pub?.photos?.[i] || {};
  openDialog(html`<form>${dHead(tr('Foto in der Kneipe'))}<div class="d-body">${uploadBox(now.image, tr('Dein Foto oder Screenshot'))}
    <div class="f s12"><label for="ph1">Beschriftung</label><input id="ph1" name="text" value="${now.text || ''}" maxlength="80"></div>
    <p class="form-error" role="alert"></p></div>${dFoot(tr('Aufhängen'))}</form>`,
  { submit: async form => {
    const image = await resolveImage(form, 1400), text = form.elements.text.value.trim();
    await commit(db => {
      const me = findIn(db, p.id), photos = PLACES.photos.map((_, k) => me.pub?.photos?.[k] || null);
      photos[i] = image ? { image, text } : null;
      me.pub = { ...me.pub, photos };
    });
    dialog.close(); render();
  } });
  $('.upload', dialog).style.height = '260px';
}

// Filter der Orden-Seite. „Fast geschafft“ heißt: mindestens die Hälfte bis zur nächsten Verleihung.
const share = r => (r.progress ? r.progress.cur / r.progress.every : 0);
const AWARD_FILTERS = {
  all: [tr('Alle'), () => true],
  earned: [tr('Verliehen'), (a, r) => r.count > 0, tr('Noch nichts verliehen'), tr('Der erste Orden kommt meist schon nach wenigen Flügen.')],
  near: [tr('Fast geschafft'), (a, r, d) => share(r) >= .5 && !veiled(a, d), tr('Gerade ist nichts in Reichweite'), tr('Hier steht alles, wofür schon mindestens die Hälfte geschafft ist.')],
  open: [tr('Noch offen'), (a, r) => !r.count, tr('Alles verliehen'), tr('Es gibt keine Auszeichnung mehr, die noch fehlt.')],
};
/** Steht die Anzahl schon in der Ecke der Karte, bleibt das Band frei von Ziffern. Sterne und Eichenlaub bleiben dran. */
const onBand = (a, n) => { const k = n - 1; return a.device === 'num' || Math.floor(k / 5) + k % 5 > 5 ? 1 : n; };
const progLine = r => html`${meter(r.progress)}<span class="num">${fmtNum(r.progress.cur)} / ${fmtNum(r.progress.every)}</span>`;
const awardCard = (a, d) => { const r = d.awards[a.id];
  return html`<button class="award ${r.count ? '' : 'locked'}" data-act="award" data-id="${a.id}" data-tip="${criteria(a)}">${r.count ? html`<span class="count" aria-label="${r.count} Mal verliehen">×${r.count}</span>` : ''}${awardArt(a, onBand(a, r.count))}<span class="name">${a.name}</span>
          <span class="prog">${r.progress ? progLine(r) : r.count ? tr`Zuletzt ${fmtDate(r.grants.at(-1).date)}` : tr('Noch nicht verliehen')}</span></button>`; };
const coinCard = (a, p, d) => { const r = d.awards[a.id], hide = veiled(a, d);
  return html`<button class="award coin ${r.count ? '' : hide ? 'sealed' : 'locked'}" data-act="award" data-id="${a.id}" data-tip="${coinText(a, p, d)}">${hide ? raw(medal(SEALED)) : awardArt(a, 1)}<span class="name">${hide ? SEALED.name : a.name}</span>
        <span class="prog">${r.count ? tr`Verdient am ${fmtDate(r.grants[0].date)}` : r.progress ? progLine(r) : hide ? tr('Geheim') : tr('Noch nicht verdient')}</span></button>`; };

function awards(p, d) {
  const all = awardsOf(p), total = all.reduce((n, a) => n + d.awards[a.id].count, 0), kinds = all.filter(a => d.awards[a.id].count).length;
  const now = AWARD_FILTERS[state.awardFilter] ? state.awardFilter : 'all', [, , none, hint] = AWARD_FILTERS[now];
  const pick = k => a => AWARD_FILTERS[k][1](a, d.awards[a.id], d), found = all.filter(pick(now));
  return html`<div class="head award-head"><h2>${total ? tr`${plural(total, 'Verleihung', 'Verleihungen')}, ${kinds} von ${all.length} Auszeichnungen` : tr('Noch keine Auszeichnungen')}</h2>
      <div class="seg" role="group" aria-label="Auszeichnungen filtern">${Object.entries(AWARD_FILTERS).map(([k, [t]]) => html`<button data-act="award-filter" data-id="${k}" aria-pressed="${k === now}">${t}<span class="num">${all.filter(pick(k)).length}</span></button>`)}</div></div>
    <p class="muted nation">Orden nach dem Vorbild der Laufbahn „${rankSystem(p).label}“.${p.friend ? '' : tr(' Du änderst sie im Profil, die Punkte sind bei allen Nationen gleich.')}</p>
    ${!found.length ? html`<div class="empty"><h2>${none}</h2><p>${hint}</p></div>`
      : now === 'near' ? html`<section class="award-group"><h2>Fast geschafft</h2><p>Mindestens die Hälfte ist erreicht. Was als Nächstes fällig ist, steht vorn.</p><div class="case">${found.sort((x, y) => share(d.awards[y.id]) - share(d.awards[x.id])).map(a => (a.group === 'coin' ? coinCard(a, p, d) : awardCard(a, d)))}</div></section>`
      : Object.entries(GROUPS).map(([g, [title, text]]) => { const list = found.filter(a => a.group === g);
        if (g === 'coin') return coinGroup(p, d, list);
        return list.length ? html`<section class="award-group"><h2>${title}</h2><p>${text}</p><div class="case">${list.map(a => awardCard(a, d))}</div></section>` : ''; })}`;
}

function coinGroup(p, d, list) {
  const [title, text] = GROUPS.coin, n = coinCount(d.awards);
  if (!list.length) return '';
  return html`<section class="award-group coins"><h2>${title} <span class="num">${n} von ${COINS.length}</span></h2><p>${text}</p>
    <ul class="coin-goals small">${[[5, tr('Kommandeursrahmen für die Akte')], [COINS.length, tr('Hintergrund „Die Sammlung“ und zwei Offizierssäbel für die Kneipe')]].map(([k, t]) => html`<li class="${n >= k ? 'got' : ''}"><b class="num">${k} Münzen</b> ${t}</li>`)}</ul>
    <div class="case">${list.map(a => coinCard(a, p, d))}</div></section>`;
}

// ============================================================ Dialoge

const dialog = $('#dialog');
let onClose = null;
let previewUrls = [];

function openDialog(content, { wide = false, cls = '', submit = null, closed = null } = {}) {
  const replaced = onClose;
  if (dialog.open) { hideTip(); dialog.close(); }
  previewUrls.forEach(URL.revokeObjectURL); previewUrls = [];
  dialog.className = `${wide ? 'wide' : ''} ${cls}`;
  document.body.append($('#toasts')); dialog.innerHTML = content; dialog.append($('#toasts'));   // Hinweise gehören ins Fenster, sonst sind sie verdunkelt und gesperrt
  onClose = closed;
  const form = $('form', dialog);
  if (form && submit) form.addEventListener('submit', async e => {
    e.preventDefault();
    const btn = $('[type=submit]', form), err = $('.form-error', form);
    if (btn.disabled) return;
    btn.disabled = true; err.textContent = '';
    try { await submit(form); } catch (x) { err.textContent = x.message; } finally { btn.disabled = false; }
  });
  dialog.showModal();
  $('[data-focus]', dialog)?.focus();
  replaced?.();
}
dialog.addEventListener('close', () => {
  if (dialog.open) return;
  hideTip(); document.body.append($('#toasts'));
  previewUrls.forEach(URL.revokeObjectURL); previewUrls = [];
  const f = onClose; onClose = null; f?.();
});
const dHead = title => html`<div class="d-head"><h2>${title}</h2><button type="button" class="x" data-act="close" aria-label="Schließen">×</button></div>`;
const dFoot = (label, left = '') => html`<div class="d-foot"><span class="left">${left}</span><button type="button" class="btn quiet" data-act="close">Abbrechen</button><button type="submit" class="btn primary">${label}</button></div>`;

function confirmDialog(title, text, label, action) {
  openDialog(html`<form>${dHead(title)}<div class="d-body"><p>${text}</p><p class="form-error" role="alert"></p></div>
    <div class="d-foot"><button type="button" class="btn quiet" data-act="close" data-focus>Abbrechen</button><button type="submit" class="btn danger">${label}</button></div></form>`,
    { submit: async () => { await action(); dialog.close(); render(); } });
}

// Bildfeld: Klick oder Ziehen-und-Ablegen; hochgeladen wird erst beim Speichern
const uploadBox = (current, hint) => html`<div class="picbox"><div class="upload" data-image="${current || ''}" style="width:100%">${uploadInner(imgUrl(current), hint)}<input type="file" accept="image/*" aria-label="${hint}"></div>
  <button type="button" class="link small" data-act="image-clear" ${current ? '' : raw('hidden')}>Bild entfernen</button></div>`;
const uploadInner = (url, hint) => (url ? html`<img src="${url}" alt="">` : html`<span class="msg">${hint}<br><span class="hint">Klicken oder Datei hierher ziehen</span></span>`);
function setPreview(box, url) {
  $('img, .msg', box)?.remove();
  box.insertAdjacentHTML('afterbegin', uploadInner(url, $('input', box).getAttribute('aria-label')));
  $('[data-act=image-clear]', box.parentElement).hidden = !url;
  const chosen = $('input', box).files[0] ? null : box.dataset.image;   // welches der fertigen Bilder gerade gilt
  $$('.faces button', box.closest('form')).forEach(b => b.setAttribute('aria-pressed', b.dataset.id === chosen));
}
/** Fertige Pilotenbilder zur Auswahl. Das erste ist die Zeichnung, die ohne Bild erscheint. */
const facePicker = current => html`<fieldset class="faces"><legend>Oder eines der fertigen Bilder</legend><div>${[['', tr('Gezeichneter Pilot')], ...Object.entries(PORTRAITS).map(([id, name]) => [portraitId(id), name])].map(([id, name]) => html`<button type="button" data-act="face" data-id="${id}" aria-pressed="${id === (current || '')}" aria-label="${name}" data-tip="${name}"><img src="${portraitUrl(id) || lookUrl('pilot')}" alt="" draggable="false"></button>`)}</div></fieldset>`;
async function resolveImage(form, max) {
  const box = $('.upload', form), file = $('input', box).files[0];
  if (file) { box.dataset.image = await uploadImage(file, max); $('input', box).value = ''; }
  return box.dataset.image || null;
}

// ---------- Pilot

const BRANCHES = ['Luftwaffe', 'Heer', 'Marine', 'US Air Force', 'US Navy', 'US Marine Corps', 'US Army', 'Royal Air Force', 'Armée de l’Air', 'Luftstreitkräfte'];
const NATIONS = { Deutschland: 'luftwaffe', USA: 'usaf', Großbritannien: 'raf', Frankreich: 'france', Russland: 'russia', Sowjetunion: 'russia', Österreich: 'luftwaffe', Schweiz: 'luftwaffe', Italien: 'usaf', Spanien: 'usaf', Türkei: 'usaf', Israel: 'usaf', Kanada: 'usaf', Australien: 'raf', Ukraine: 'russia', Polen: 'usaf', Schweden: 'usaf', Niederlande: 'usaf' };
const NATION = names(Object.keys(NATIONS)), BRANCH = names(BRANCHES);
function guessSystem(nation, branch) {
  const b = branch.toLowerCase();
  if (nation === 'USA') return /navy|marine(?! corps)|naval/.test(b) ? 'usnavy' : /corps|usmc/.test(b) ? 'usmc' : /army|heer/.test(b) ? 'usarmy' : 'usaf';
  return NATIONS[NATION.store(nation)];
}
const rankOptions = (sys, sel) => RANK_SYSTEMS[sys].ranks.map((r, i) => html`<option value="${i}" ${i === sel ? raw('selected') : ''}>${r}</option>`);

function pilotForm(p) {
  const isNew = !p;
  p ||= { callsign: '', name: '', squadron: '', nation: '', branch: '', status: 'active', rankSystem: DEFAULT_SYSTEM, startRank: 0, photo: null, notes: '' };
  const id = p.id;
  openDialog(html`<form data-guess="${isNew ? 1 : ''}">${dHead(isNew ? tr('Pilot anlegen') : tr('Profil bearbeiten'))}<div class="d-body"><div class="with-pic">${uploadBox(p.photo, tr('Pilotenbild'))}
    <div class="grid">
      <div class="f"><label for="p1">Callsign</label><input id="p1" name="callsign" value="${p.callsign}" maxlength="40" required data-focus></div>
      <div class="f"><label for="p2">Name</label><input id="p2" name="name" value="${p.name}" maxlength="80"></div>
      <div class="f"><label for="p3">Staffel / Squadron</label><input id="p3" name="squadron" value="${p.squadron}" maxlength="80"></div>
      <div class="f"><label for="p4">Status</label><select id="p4" name="status">${options(PILOT_STATUS, p.status)}</select></div>
      <div class="f"><label for="p5">Nation</label><input id="p5" name="nation" value="${NATION.show(p.nation)}" list="nations" maxlength="60"><datalist id="nations">${Object.keys(NATIONS).map(n => html`<option value="${NATION.show(n)}">`)}</datalist></div>
      <div class="f"><label for="p6">Teilstreitkraft</label><input id="p6" name="branch" value="${BRANCH.show(p.branch)}" list="branches" maxlength="60"><datalist id="branches">${BRANCHES.map(n => html`<option value="${BRANCH.show(n)}">`)}</datalist></div>
      <div class="f"><label for="p7">Dienstgrade und Orden nach</label><select id="p7" name="rankSystem">${options(RANK_SYSTEMS, p.rankSystem)}</select></div>
      <div class="f"><label for="p8">Startet als</label><select id="p8" name="startRank">${rankOptions(p.rankSystem, p.startRank)}</select></div>
      <div class="f s12"><label for="p9">Notizen</label><textarea id="p9" name="notes" rows="2">${p.notes}</textarea></div>
    </div></div>${facePicker(p.photo)}<p class="form-error" role="alert"></p></div>
    ${dFoot(isNew ? tr('Pilot anlegen') : tr('Änderungen speichern'), isNew ? '' : html`<button type="button" class="btn danger" data-act="pilot-delete">Pilot löschen</button>`)}</form>`,
  { wide: true, submit: async form => {
    const v = Object.fromEntries(new FormData(form));
    const fields = { callsign: v.callsign.trim(), name: v.name.trim(), squadron: v.squadron.trim(), nation: NATION.store(v.nation.trim()), branch: BRANCH.store(v.branch.trim()), status: v.status, rankSystem: v.rankSystem, startRank: +v.startRank, notes: v.notes.trim(), photo: await resolveImage(form, 1000) };
    if (!fields.callsign) throw new Error(tr('Bitte gib ein Callsign ein.'));
    const target = id || newId();
    await commit(db => { if (id) Object.assign(findIn(db, id), fields); else db.pilots.push({ id: target, created: Date.now(), airframes: [], sorties: [], ...fields }); });
    Object.assign(state, { pilotId: target, page: null, friendId: null });
    if (!id) state.tab = 'overview';
    dialog.close(); render();
  } });
}

// ---------- Muster

function airframeForm(a) {
  const p = pilot(), id = a?.id, used = id ? p.sorties.filter(s => s.airframeId === id).length : 0;
  a ||= { type: '', category: 'jet', tail: '', notes: '', image: null };
  openDialog(html`<form>${dHead(id ? tr('Muster bearbeiten') : tr('Muster hinzufügen'))}<div class="d-body">
    <div class="picbox"><div style="width:100%">${uploadBox(a.image, tr('Eigenes Bild, sonst zeigt der Hangar das aus deinem DCS'))}</div></div>
    <div class="grid">
      <div class="f s8"><label for="a1">Muster</label><input id="a1" name="type" value="${a.type}" list="types" maxlength="60" required data-focus placeholder="Auswählen oder eigenes eintippen"><datalist id="types">${AIRFRAMES.map(x => html`<option value="${x.name}">`)}</datalist></div>
      <div class="f s4"><label for="a2">Art</label><select id="a2" name="category">${options(CATEGORIES, a.category)}</select></div>
      <div class="f s12"><label for="a3">Kennung oder Taufname</label><input id="a3" name="tail" value="${a.tail}" maxlength="60"></div>
      <div class="f s12"><label for="a4">Notizen</label><textarea id="a4" name="notes" rows="2">${a.notes}</textarea></div></div>
    <p class="form-error" role="alert"></p></div>
    ${dFoot(id ? tr('Änderungen speichern') : tr('Muster hinzufügen'), id ? html`<button type="button" class="btn danger" data-act="airframe-delete" data-id="${id}" ${used ? raw('disabled') : ''} title="${used ? tr`Mit diesem Muster sind ${plural(used, 'Flug', 'Flüge')} eingetragen` : ''}">Muster entfernen</button>` : '')}</form>`,
  { submit: async form => {
    const v = Object.fromEntries(new FormData(form)), type = v.type.trim();
    if (!type) throw new Error(tr('Bitte gib ein Muster an.'));
    if (p.airframes.some(x => x.id !== id && x.type.toLowerCase() === type.toLowerCase())) throw new Error(tr`${type} steht schon im Hangar.`);
    const fields = { type, category: v.category, tail: v.tail.trim(), notes: v.notes.trim(), image: await resolveImage(form, 1600) };
    await commit(db => { const list = findIn(db, p.id).airframes; if (id) Object.assign(list.find(x => x.id === id), fields); else list.push({ id: newId(), ...fields }); });
    if (!id) Object.assign(state.hangar, { q: '', cat: '' });   // ein neues Muster soll sofort zu sehen sein
    dialog.close(); render();
  } });
  $('.upload', dialog).style.height = '190px';
}

// ---------- Flug

const defaultLandings = result => (result === 'safe' || result === 'emergency' ? 1 : 0);
function sortieForm(s) {
  const p = pilot(), id = s?.id, prev = chronological(p.sorties).at(-1);
  s ||= { date: today(), time: '', map: prev?.map || '', title: '', type: prev?.type || 'cap', airframeId: prev?.airframeId || p.airframes[0]?.id || '', minutes: 0, dep: prev?.arr || prev?.dep || '', arr: '', result: 'safe', landings: 1, traps: 0, night: false, kills: {}, notes: '' };
  const owned = new Set(p.airframes.map(a => a.type)), rest = AIRFRAMES.filter(a => !owned.has(a.name));
  const step = (name, label, v) => html`<div class="stepper"><label for="k-${name}">${label}</label><div><button type="button" data-act="step" data-by="-1" aria-label="${label} verringern" tabindex="-1">−</button><input id="k-${name}" name="${name}" type="number" min="0" max="999" value="${v}" inputmode="numeric"><button type="button" data-act="step" data-by="1" aria-label="${label} erhöhen" tabindex="-1">+</button></div></div>`;
  const more = id && (s.time || s.night || s.traps || s.landings > 1);
  openDialog(html`<form data-sortie data-landings="${id && s.landings !== defaultLandings(s.result) ? 'set' : 'auto'}">${dHead(id ? tr('Flug bearbeiten') : tr('Flug eintragen'))}<div class="d-body">
    <div class="grid">
      <div class="f s8"><label for="s1">Missionstitel</label><input id="s1" name="title" value="${s.title}" maxlength="120" data-focus></div>
      <div class="f s4"><label for="s2">Datum</label><input id="s2" name="date" type="date" value="${s.date}" required></div>
      <div class="f s4"><label for="s3">Flugzeug oder Hubschrauber</label><select id="s3" name="airframe" required><option value="" ${s.airframeId ? '' : raw('selected')} disabled>Bitte wählen</option>
        ${p.airframes.length ? html`<optgroup label="Im Hangar">${p.airframes.map(a => html`<option value="${a.id}" ${a.id === s.airframeId ? raw('selected') : ''}>${a.type}</option>`)}</optgroup>` : ''}
        <optgroup label="Neu in den Hangar aufnehmen">${rest.map(a => html`<option value="new:${a.name}">${a.name}</option>`)}</optgroup></select></div>
      <div class="f s4"><label for="s4">Einsatzart</label><select id="s4" name="type">${options(MISSION_TYPES, s.type)}</select></div>
      <div class="f s4"><span class="lab">Flugdauer</span><div class="duo"><span><input name="h" type="number" min="0" max="48" value="${Math.floor(s.minutes / 60) || ''}" placeholder="0" aria-label="Stunden">Std.</span><span><input name="m" type="number" min="0" max="59" value="${s.minutes % 60 || ''}" placeholder="0" aria-label="Minuten">Min.</span></div></div>
      <div class="f s4"><label for="s5">Karte</label><input id="s5" name="map" value="${MAP.show(s.map)}" list="maps" maxlength="60" required><datalist id="maps">${Object.keys(MAPS).map(m => html`<option value="${MAP.show(m)}">`)}</datalist></div>
      <div class="f s4"><label for="s6">Startort</label><input id="s6" name="dep" value="${s.dep}" list="fields" maxlength="60"></div>
      <div class="f s4"><label for="s7">Landeort</label><input id="s7" name="arr" value="${s.arr}" list="fields" maxlength="60"></div><datalist id="fields"></datalist>
    </div>
    <fieldset><legend>Ergebnis</legend><div class="choices">${Object.entries(RESULTS).map(([k, r]) => html`<label class="${r.tone}"><input type="radio" name="result" value="${k}" ${k === s.result ? raw('checked') : ''}><span>${r.label}</span></label>`)}</div></fieldset>
    <fieldset><legend>Abschüsse</legend><div class="steppers">${Object.entries(KILLS).map(([k, v]) => step(k, `${v.label}`, s.kills?.[k] || 0))}</div>
      <p class="hint" data-training hidden style="margin-top:8px">Bei Trainingsflügen zählen Abschüsse in der Statistik, aber nicht für Orden und Rang.</p></fieldset>
    <details ${more ? raw('open') : ''}><summary>Uhrzeit, Nachtflug und Landungen</summary><div class="grid">
      <div class="f s3"><label for="s8">Startzeit</label><input id="s8" name="time" type="time" value="${s.time}"></div>
      <div class="f s3"><span class="lab">Tageszeit</span><label class="check"><input type="checkbox" name="night" ${s.night ? raw('checked') : ''}>Nachtflug</label></div>
      <div class="f s3"><label for="s9">Landungen</label><input id="s9" name="landings" type="number" min="0" max="99" value="${s.landings}"></div>
      <div class="f s3"><label for="s10">davon auf Träger</label><input id="s10" name="traps" type="number" min="0" max="99" value="${s.traps}"></div></div></details>
    <div class="f s12"><label for="s11">Notizen</label><textarea id="s11" name="notes" rows="3">${s.notes}</textarea></div>
    <p class="form-error" role="alert"></p></div>
    ${dFoot(id ? tr('Änderungen speichern') : tr('Flug speichern'), id ? html`<button type="button" class="btn danger" data-act="sortie-delete" data-id="${id}">Flug löschen</button>` : '')}</form>`,
  { wide: true, submit: form => saveSortie(form, p, id) });
  syncSortieForm($('form', dialog));
}

function syncSortieForm(form) {
  const e = form.elements, p = pilot();
  const map = MAP.store(e.map.value.trim()), places = new Set([...(MAPS[map] || []), ...p.sorties.filter(s => s.map === map).flatMap(s => [s.dep, s.arr]).filter(Boolean)]);
  $('#fields', form).innerHTML = html`${[...places].map(n => html`<option value="${n}">`)}`;
  $('[data-training]', form).hidden = e.type.value !== 'training';
  if (form.dataset.landings === 'auto') e.landings.value = defaultLandings(e.result.value);
}

async function saveSortie(form, p, id) {
  const v = Object.fromEntries(new FormData(form));
  const int = x => Math.max(0, Math.floor(+x || 0));
  const minutes = int(v.h) * 60 + int(v.m);
  if (!minutes) { form.elements.h.focus(); throw new Error(tr('Bitte trage die Flugdauer ein.')); }
  const traps = int(v.traps);
  const s = { date: v.date, time: v.time, map: MAP.store(v.map.trim()), title: v.title.trim(), type: v.type, minutes, dep: v.dep.trim(), arr: v.arr.trim(), result: v.result,
    landings: Math.max(int(v.landings), traps), traps, night: v.night === 'on', notes: v.notes.trim(),
    kills: Object.fromEntries(Object.keys(KILLS).map(k => [k, int(v[k])]).filter(([, n]) => n)) };
  const before = derive(p), target = id || newId();
  await commit(db => {
    const me = findIn(db, p.id);
    if (v.airframe.startsWith('new:')) {
      const a = AIRFRAMES.find(x => x.name === v.airframe.slice(4));
      s.airframeId = newId();
      me.airframes.push({ id: s.airframeId, type: a.name, category: a.category, tail: '', notes: '', image: null });
    } else s.airframeId = v.airframe;
    if (id) {
      const old = me.sorties.find(x => x.id === id);
      if (['date', 'time', 'map', 'minutes'].some(k => old[k] !== s[k])) delete old.mates;   // wer dabei war, wird neu bestimmt
      Object.assign(old, s);
    } else me.sorties.push({ id: target, created: Date.now(), ...s });
  });
  dialog.close(); render();
  const after = derive(pilot());
  const follow = () => {
    if (s.result === 'kia' && pilot().status !== 'kia') toast(tr`${p.callsign} ist gefallen.`, { label: tr('Status auf KIA setzen'), run: async () => { await commit(db => { findIn(db, p.id).status = 'kia'; }); render(); } });
  };
  if (!ceremony(before, after, follow)) { toast(id ? tr('Änderungen gespeichert.') : tr('Flug gespeichert.')); follow(); }
}

// ---------- Verleihung

function ceremony(before, after, closed, who = ownPilot()) {
  const won = awardsOf(who).map(a => ({ a, n: after.awards[a.id].count, plus: after.awards[a.id].count - before.awards[a.id].count })).filter(x => x.plus > 0);
  const promoted = after.career.level > before.career.level, coins = won.filter(x => x.a.kind === 'coin').length;
  const fresh = newlyOpen(before, after), props = newFurniture(before.pub, after.pub), broken = brokenRecords(before.records, after.records);
  if (!won.length && !promoted && !fresh.length && !props.length) {
    broken.slice(0, 3).forEach(r => toast(tr`Neuer Rekord: ${r.label}, ${r.best.text}. Bisher ${r.old}.`, { label: tr('Ansehen'), run: showRecords }));
    return false;
  }
  openDialog(html`<div class="plain"><div class="d-body">
    <h2>${promoted ? tr('Beförderung') : coins && coins === won.length ? (coins === 1 ? tr('Neuer Challenge Coin') : tr`${coins} neue Challenge Coins`) : won.length === 1 ? tr('Neue Auszeichnung') : won.length ? tr`${won.length} neue Auszeichnungen` : fresh.length ? tr('Freigeschaltet') : tr('Neu in der Staffelkneipe')}</h2>
    ${who && who.id !== pilot()?.id ? html`<p class="muted">für ${nameOf(who)}</p>` : ''}
    ${promoted ? html`<div class="promo">${raw(insignia(after.career.insignia))}<strong>${after.career.title}</strong><span class="muted">bisher ${before.career.title}</span></div>` : ''}
    ${won.length ? html`<div class="given">${won.map(({ a, n, plus }, i) => html`<div style="--i:${i + (promoted ? 2 : 0)}">${awardArt(a, n)}<strong>${a.name}</strong><span class="small muted">${a.kind === 'coin' ? a.secret ? tr('Geheimer Challenge Coin') : tr('Challenge Coin') : n === plus ? (n === 1 ? tr('Zum ersten Mal verliehen') : tr`Gleich ${n} Mal verliehen`) : tr`Jetzt ×${n}`}</span></div>`)}</div>` : ''}
    ${fresh.length ? html`<div class="fresh"><h3>Neu für deine Akte</h3><div>${fresh.map(x => html`<span>${itemArt(x, who)}<strong>${x.name}</strong><span class="small muted">${KINDS[x.kind]}</span></span>`)}</div></div>` : ''}
    ${props.length ? html`<div class="fresh"><h3>Neu in der Staffelkneipe</h3><div>${props.map(x => html`<span><i class="prop-art" style="${propArt(x, 110)}"></i><strong>${x.name}</strong></span>`)}</div></div>` : ''}
    ${broken.length ? html`<div class="fresh"><h3>${broken.length === 1 ? tr('Neuer Rekord') : tr('Neue Rekorde')}</h3><ul class="broken">${broken.map(r => html`<li><span>${r.label}</span><strong>${r.best.text}</strong><span class="small muted">bisher ${r.old}</span></li>`)}</ul></div>` : ''}
    </div><div class="d-foot" style="justify-content:center">${fresh.length && pilot() === who ? html`<button class="btn" data-act="look">Akte gestalten</button>` : ''}<button class="btn primary" data-act="close" data-focus>Weiter</button></div></div>`,
  { cls: 'ceremony', wide: won.length > 3 || fresh.length > 3, closed });
  return true;
}

function showRecords() {
  if (dialog.open) dialog.close();
  if (document.fullscreenElement) document.exitFullscreen();
  state.page = null; state.tab = 'stats'; state.scope = 'all'; render();
  $('#records')?.scrollIntoView({ block: 'start' });
}

// ---------- Akte gestalten

const NO_LOOK = { frame: tr('Ohne Rahmen'), patch: tr('Ohne Patch'), title: tr('Ohne Titel'), back: tr('Ohne Hintergrund') };
const itemArt = (x, p) => x.kind === 'frame' ? portrait(p, { frame: x }) : x.kind === 'patch' ? patchArt(x) : x.kind === 'back' ? raw(back(x.id)) : html`<span class="epithet">${x.name}</span>`;
const lookPreview = (p, look, title) => html`${scene(look.back)}${portrait(p, look)}<span><strong class="callsign">${p.callsign || p.name}</strong>${look.title ? html`<span class="epithet">${look.title.name}</span>` : ''}<span class="ident">${title}</span></span>`;

function lookDialog() {
  const p = pilot(), d = derive(p), look = lookOf(p, d), ranks = rankSystem(p).ranks;
  const pick = (kind, id, name, art, note, { on, locked = false }) => html`<label class="pick ${locked ? 'locked' : ''}"><input type="radio" name="${kind}" value="${id}" ${on ? raw('checked') : ''} ${locked ? raw('disabled') : ''}><span class="box"><span class="art">${art}</span><strong>${name}</strong><span class="small muted">${note}</span></span></label>`;
  openDialog(html`<form data-look>${dHead(tr('Akte gestalten'))}<div class="look-preview ${look.back ? 'on-scene' : ''}">${lookPreview(p, look, d.career.title)}</div><div class="d-body">
    <p class="muted">Beförderungen und Orden schalten neue Teile frei. Gesperrte Teile zeigen, was dafür noch fehlt.</p>
    ${Object.entries(KINDS).map(([kind, label]) => {
      const list = ITEMS.filter(x => x.kind === kind), open = list.filter(x => isOpen(x, d)), locked = list.filter(x => !isOpen(x, d));
      const sealed = x => locked.includes(x) && x.award && veiled(AWARD_BY_ID[x.award], d);
      return html`<fieldset><legend>${label} <span class="num">${open.length} von ${list.length}</span>${kind === 'patch' ? html`<button type="button" class="link" data-act="patches">Eigenen Patch entwerfen</button>` : ''}</legend><div class="picks ${kind}">${pick(kind, '', NO_LOOK[kind], kind === 'frame' ? portrait(p, {}) : '', '', { on: !look[kind] })}${kind === 'patch' ? ownPatches(p).map(x => pick(kind, x.id, x.name, itemArt(x, p), tr('Selbst gestaltet'), { on: look.patch?.id === x.id })) : ''}${[...open, ...locked].map(x => sealed(x) ? pick(kind, x.id, SEALED.name, raw(medal(SEALED)), tr('Geheimer Challenge Coin'), { on: false, locked: true }) : pick(kind, x.id, x.name, itemArt(x, p), conditionOf(x, d.career, ranks, p), { on: look[kind] === x, locked: locked.includes(x) }))}</div></fieldset>`;
    })}<p class="form-error" role="alert"></p></div>${dFoot(tr('Übernehmen'))}</form>`,
  { wide: true, submit: async form => {
    const chosen = chosenLook(form);
    await commit(db => { const me = findIn(db, p.id); me.look = Object.fromEntries(Object.entries(chosen).map(([k, x]) => [k, x?.id || null])); if (!chosen.patch || chosen.patch.own) pin(me, chosen.patch?.own); else delete me.patch; });
    dialog.close(); render();
  } });
}
/** Alle Patches aus der Werkstatt, dazu der getragene, falls er dort fehlt */
function ownPatches(p) { const list = state.db.patches || []; return (p.patch && !list.some(x => x.id === p.patch.id) ? [p.patch, ...list] : list).map(ownItem); }
const chosenLook = form => { const v = new FormData(form); return Object.fromEntries(Object.keys(KINDS).map(k => [k, [...ownPatches(pilot()), ...ITEMS].find(x => x.kind === k && x.id === v.get(k)) || null])); };

// ---------- Ordensdetail

/** Freischaltung mit Art und Name, zum Beispiel: Patch „Rottenflieger“ */
const unlockName = x => tr`${KINDS[x.kind]} „${x.name}“`;
function awardDialog(id) {
  const p = pilot(), a = awardOf(id, p), d = derive(p), r = d.awards[id], cfg = state.db.awards[id] || {}, coin = a.kind === 'coin';
  if (veiled(a, d)) { openDialog(html`<div class="plain">${dHead(SEALED.name)}<div class="d-body"><div class="detail"><div class="show">${raw(medal(SEALED))}</div>
    <div style="display:grid;gap:14px;align-content:start"><p>Dieser Challenge Coin ist geheim. Wofür es ihn gibt und was er freischaltet, siehst du erst, wenn du ihn dir verdient hast.</p><p class="muted">Hinweis: ${a.hint}</p></div></div></div></div>`, { wide: true }); return; }
  openDialog(html`<form>${dHead(a.name)}<div class="d-body"><div class="detail">
      <div class="show">${awardArt(a, r.count)}</div>
      <div style="display:grid;gap:14px;align-content:start"><div><p>${coin ? coinText(a, p, d) : criteria(a)}</p><p class="small muted">${a.origin} · ${coin ? tr`einmalig ${a.pts} Laufbahnpunkte` : tr`${a.pts} Laufbahnpunkte je Verleihung`}</p>
          ${rewardsForAward(id).length ? html`<ul class="rewards small">${rewardsForAward(id).map(x => html`<li class="${r.count >= x.times ? 'got' : ''}">${unlockName(x)} ${r.count >= x.times ? tr('freigeschaltet') : x.times > 1 ? tr`ab ×${x.times}` : coin ? tr('gibt es nur mit dieser Münze') : tr('mit der ersten Verleihung')}</li>`)}</ul>` : ''}</div>
        <h3>${coin ? (r.count ? tr('Verdient') : tr('Noch nicht verdient')) : r.count ? tr`${r.count} Mal verliehen|n` : tr('Noch nicht verliehen')}</h3>
        ${r.progress ? html`<div>${meter(r.progress)}<span class="small muted">${fmtNum(r.progress.cur)} von ${fmtNum(r.progress.every)} ${r.progress.label}${r.count ? tr(' bis zur nächsten Verleihung') : ''}</span></div>` : ''}
        ${r.count ? html`<ol class="grants">${r.grants.map((g, i) => html`<li><span class="muted num">${coin ? '' : `${i + 1}.`}</span><span class="num">${fmtDate(g.date)}</span><span>${g.reason}</span></li>`).reverse()}</ol>` : ''}</div></div>
    ${p.friend ? '' : html`<details><summary>Orden anpassen</summary><div class="grid">
      <div class="f">${uploadBox(cfg.image, tr('Eigenes Ordensbild'))}</div>
      ${hasThreshold(a) ? html`<div class="f"><label for="w1">Verleihung alle … ${low(a.unit)}</label><input id="w1" name="every" type="number" min="1" max="9999" value="${thresholdOf(a, state.db.awards)}"><span class="hint">Standard: ${a.every}. Eine Änderung gilt für alle Piloten und rechnet bisherige Verleihungen neu.</span></div>` : ''}</div>
      <div style="margin-top:14px"><button type="submit" class="btn primary">Anpassung speichern</button></div></details>`}
    <p class="form-error" role="alert"></p></div></form>`,
  { wide: true, submit: p.friend ? null : async form => {
    const image = await resolveImage(form, 700), every = form.elements.every ? Math.floor(+form.elements.every.value) : null;
    await commit(db => {
      const c = {};
      if (image) c.image = image;
      if (every && every !== a.every) c.every = every;
      if (Object.keys(c).length) db.awards[id] = c; else delete db.awards[id];
    });
    dialog.close(); render(); toast(tr`${a.name} angepasst.`);
  } });
  if (!p.friend) $('.upload', dialog).style.height = '150px';
}

// ---------- Laufbahn, Einstellungen

function careerDialog() {
  const p = pilot(), { career: c } = derive(p), sys = rankSystem(p), when = new Map(c.promotions.map(x => [x.level, x.date]));
  const nf = n => n.toLocaleString(LOCALE);
  openDialog(html`<div class="plain">${dHead(tr('Laufbahn'))}<div class="d-body">
    <h3>${nf(c.points)} Punkte</h3><div class="strip four">${cell(tr('Flugzeit'), nf(c.parts.hours), tr`${POINTS.hour} je Stunde`)}${cell(tr('Landungen'), nf(c.parts.landings), tr`${POINTS.safeLanding} je sicherem Flug`)}${cell(tr('Abschüsse'), nf(c.parts.kills), tr('1 bis 12 je Ziel'))}${cell(tr('Orden'), nf(c.parts.awards), tr('5 bis 200 je Orden'))}</div>
    <p class="muted">${c.start ? tr`Darin sind ${nf(thresholdFor(c.start, c.top))} Punkte für den Einstieg als ${sys.ranks[c.start]} enthalten. ` : ''}Beförderungen kommen automatisch, sobald die nächste Stufe erreicht ist. Unter jedem Dienstgrad steht, was er für deine Akte freischaltet.</p>
    <ol class="ladder">${sys.ranks.map((r, i) => html`<li class="${i === c.level ? 'now' : i > c.level ? 'future' : ''}">${raw(insignia(sys.insignia[i]))}<span><strong>${r}</strong>${when.has(i) ? html`<br><span class="small muted">seit ${fmtDate(when.get(i))}</span>` : i === c.start ? html`<br><span class="small muted">Einstieg</span>` : ''}${rewardsForLevel(i, c.top).length ? html`<br><span class="small gain">${rewardsForLevel(i, c.top).map(unlockName).join(', ')}</span>` : ''}</span><span class="num muted">${nf(thresholdFor(i, c.top))}</span></li>`)}</ol></div></div>`);
  $('.ladder .now', dialog)?.scrollIntoView({ block: 'nearest' });
}

/** Hinweis über der Seite: was gerade einen Klick braucht. Das Wichtigste zuerst. */
const later = localStorage;
async function hint() {
  const { json } = await api('GET', '/api/folders'), own = state.db?.pilots.filter(p => !isDemo(p)) || [], flights = own.reduce((n, p) => n + p.sorties.length, 0), box = $('#hint');
  const due = key => Date.now() > +(later.getItem(key) || 0);
  const now = json.waiting.length ? { text: tr('Der Browser braucht deine Erlaubnis, um wieder auf deine Ordner zuzugreifen.'), act: 'allow', label: tr('Zugriff erlauben') }
    : CAN_PICK && own.length && !folder('dcs') && due('dcsSpaeter') ? { text: tr('Verbinde DCS Career einmal mit DCS, dann werden deine Flüge automatisch eingetragen.'), act: 'dcs', label: tr('Verbinden'), skip: 'dcsSpaeter' }
    : CAN_PICK && flights && !folder('sicherung') && due('sicherungSpaeter') ? { text: tr('Dein Logbuch liegt nur im Browser. Lege einen Ordner für die Sicherung fest, damit nichts verloren geht.'), act: 'backup', label: tr('Ordner wählen'), skip: 'sicherungSpaeter' }
    : !CAN_PICK && own.length && due('browserSpaeter') ? { text: NO_PICK(), skip: 'browserSpaeter' }
    : null;
  const look = now ? html`<span>${now.text}</span>${now.act ? html`<button class="btn" data-act="${now.act}">${now.label}</button>` : ''}${now.skip ? html`<button class="link" data-act="hint-later" data-id="${now.skip}">Später</button>` : ''}`.toString() : '';
  if (box.dataset.now !== look) { box.dataset.now = look; box.innerHTML = look; box.hidden = !now; }
}

const when = ms => new Date(ms).toLocaleString(LOCALE, { day: '2-digit', month: EN ? 'short' : '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
const content = x => `${x.pilots.join(', ') || tr('Keine Piloten')} · ${plural(x.flights, 'Flug', 'Flüge')}`;
async function settingsDialog() {
  const { json: b } = await api('GET', '/api/backup');
  const st = b.access === 'none' ? ['warn', tr('Noch kein Ordner für die Sicherung')] : b.access === 'ask' ? ['warn', tr('Der Browser braucht wieder deine Erlaubnis')] : b.error ? ['dead', tr`Sicherung fehlgeschlagen: ${b.error}`] : b.current ? ['good', tr`Gesichert am ${when(b.at)}`] : ['neutral', tr('Wird gerade gesichert …')];
  const age = k => { const m = /^(\d{4}-\d\d-\d\d)(?:_(\d\d)(\d\d))?/.exec(k); return m[2] ? `${fmtDate(m[1])}, ${m[2]}:${m[3]}` : fmtDate(m[1]); };
  openDialog(html`<div class="plain">${dHead(tr('Daten und Sicherung'))}<div class="d-body">
    <p>Alle Profile, Flüge und Bilder liegen im Speicher dieses Browsers auf deinem PC. Nichts davon wird hochgeladen.</p>
    <fieldset><legend>Sicherung</legend>${CAN_PICK ? html`<p><span class="pill ${st[0]}">${st[1]}</span></p>
      <p class="muted">${b.folder ? tr`Nach jeder Änderung schreibt DCS Career eine Kopie nach „${b.folder}\\DCS-Career-Sicherung“.` : tr('Wenn du die Browserdaten löschst, ist auch das Logbuch weg. Wähle deshalb einen Ordner, zum Beispiel unter „Dokumente“. Dorthin schreibt DCS Career nach jeder Änderung eine Kopie.')}</p>
      <div class="duo left">${b.access === 'ask' ? html`<button class="btn primary" data-act="allow">Zugriff erlauben</button>` : ''}<button class="btn ${b.folder ? '' : 'primary'}" data-act="backup">${b.folder ? tr('Anderen Ordner wählen') : tr('Ordner wählen')}</button></div>` : html`<p class="muted">${NO_PICK()}</p>`}</fieldset>
    ${CAN_PICK ? html`<fieldset><legend>Logbuch laden</legend><p class="muted">Aus einer Sicherung oder aus dem Ordner „Daten“ des Windows-Programms. Die Dateien dort werden nur gelesen.</p>
      <p class="hint">Hast du das Windows-Programm mit dem Setup installiert, darf der Browser dessen Ordner nicht öffnen. Klick dort auf „Daten und Sicherung“ und „Ordner öffnen“, kopiere den Ordner „Daten“ auf den Desktop und wähle hier die Kopie.</p>
      <div class="duo left"><button class="btn" data-act="load">Ordner auswählen und laden</button></div></fieldset>` : ''}
    ${b.history.length ? html`<fieldset><legend>Ältere Stände</legend><ol class="grants missions">${b.history.slice(0, 6).map(x => html`<li><span class="num">${age(x.key)}</span><span>${content(x)} <button class="link" data-act="go-back" data-id="${x.key}">Zurückholen</button></span></li>`)}</ol></fieldset>` : ''}
    ${installer ? html`<fieldset><legend>Eigenes Fenster</legend><p class="muted">Als App installiert, bekommt DCS Career ein eigenes Fenster und ein Symbol. Außerdem merkt sich der Browser die Erlaubnis für deine Ordner.</p><div class="duo left"><button class="btn" data-act="app-install">Als App installieren</button></div></fieldset>` : ''}
    ${state.db.pilots.some(p => isDemo(p)) ? '' : html`<div><button class="btn quiet" data-act="demo" style="margin-left:-14px">Beispielpilot hinzufügen</button></div>`}
    <p class="muted">DCS Career ${state.version}<br>Inoffizielles Fanprojekt, nicht mit Eagle Dynamics verbunden.</p></div></div>`);
}
/** Fragt nach, wenn hier schon eigene Piloten liegen, und lädt danach alles neu */
function loadFound(found, go, extra = '') {
  const own = state.db?.pilots.length || 0, run = async () => { await go(); location.reload(); };
  if (!own && !extra) return run();
  openDialog(html`<form>${dHead(tr('Dieses Logbuch laden?'))}<div class="d-body"><p>${content(found)}<br><span class="muted">Stand ${when(found.at)}</span></p>
    <p>${own ? tr`Es ersetzt das Logbuch hier (${plural(own, 'Pilot', 'Piloten')}). Den jetzigen Stand findest du danach unter „Ältere Stände“.` : ''}</p><p class="form-error" role="alert"></p></div>
    <div class="d-foot">${extra || html`<button type="button" class="btn quiet" data-act="close">Abbrechen</button>`}<button type="submit" class="btn primary">Laden</button></div></form>`, { submit: run });
}
let installer = null;
addEventListener('beforeinstallprompt', e => { e.preventDefault(); installer = e; });
addEventListener('appinstalled', () => { installer = null; });

// ============================================================ Automatische Übernahme aus DCS

const isDemo = p => ['Beispielpilot', 'Sample pilot'].includes(p.name);   // in beiden Sprachen erkennen
const dcs = { status: null, busy: false };

function dcsState() {
  const s = dcs.status;
  if (!s) return { tone: 'neutral', text: tr('Verbindung wird geprüft …') };
  if (s.access === 'never') return { tone: 'neutral', text: tr('Dieser Browser kann keine Ordner öffnen. Bitte DCS Career in Microsoft Edge oder Google Chrome öffnen.') };
  if (s.access === 'none') return { tone: 'warn', text: tr('Noch nicht mit DCS verbunden.') };
  if (s.access === 'ask') return { tone: 'warn', text: tr('Der Browser braucht wieder deine Erlaubnis') };
  if (!s.folders.length) return { tone: 'neutral', text: tr('Der DCS-Ordner ist nicht mehr da. Bitte wähle ihn neu.') };
  if (!s.folders.some(f => f.installed)) return { tone: 'warn', text: tr('Das Aufzeichnungsskript ist noch nicht in DCS eingerichtet.') };
  if (state.db.dcs.off) return { tone: 'neutral', text: tr('Pausiert. DCS zeichnet weiter auf, neue Flüge warten auf dich.') };
  if (s.sessions.some(x => !x.ready)) return { tone: 'good', text: tr('Eine Mission läuft und wird aufgezeichnet.') };
  return { tone: 'good', text: tr('Aktiv. Neue Flüge erscheinen kurz nach dem Missionsende von selbst.') };
}

// Fester Pilot aus den Einstellungen, sonst der gerade ausgewählte. Der Beispielpilot bekommt nie echte Flüge.
function dcsPilot() {
  const real = state.db.pilots.filter(p => !isDemo(p));
  return real.find(p => p.id === state.db.dcs.pilotId) || real.find(p => p.id === state.pilotId) || real[0] || null;
}

async function syncDcs() {
  if (dcs.busy || !state.db) return;
  dcs.busy = true;
  try {
    const before = dcsState().text;
    dcs.status = (await api('GET', '/api/dcs')).json;
    if (dcsState().text !== before) { const b = $('.side [data-act=dcs] .pill'); if (b) b.className = `pill ${dcsState().tone}`; }
    if (state.db.dcs.off || !dcsPilot()) return;
    const waiting = dcs.status.sessions.filter(s => s.ready && !state.db.dcs.seen.some(x => x.id === s.id));
    if (waiting.length) await importSessions(waiting.map(s => s.id));
  } finally { dcs.busy = false; }
}

async function importSessions(ids) {
  const target = dcsPilot().id, before = derive(findIn(state.db, target)), added = [];
  for (const id of ids) {
    const { json } = await api('GET', `/api/dcs/session?id=${encodeURIComponent(id)}`);
    let flights = [], failed = false;
    try { flights = flightsFromSession(json.record, json.debrief, JSON.parse(json.types)); } catch (e) { failed = true; console.error(id, e); }
    await commit(db => {
      if (db.dcs.seen.some(x => x.id === id)) return;
      const me = findIn(db, target);
      flights.forEach(({ frame, sortie }, i) => {
        // Umbenannte Muster werden über den gemerkten DCS-Typ wiedererkannt.
        let a = me.airframes.find(x => x.dcs?.includes(frame.dcs)) || me.airframes.find(x => x.dcs?.some(d => airframeFor(d).type === frame.type)) || me.airframes.find(x => x.type.toLowerCase() === frame.type.toLowerCase());
        if (!a) me.airframes.push(a = { id: newId(), type: frame.type, category: frame.category, tail: '', notes: '', image: null });
        a.dcs = [...new Set([...(a.dcs || []), frame.dcs])];
        me.sorties.push({ id: newId(), created: Date.now() + i, src: id, airframeId: a.id, ...sortie });
      });
      db.dcs.seen.push({ id, n: flights.length, pilot: me.callsign, ...(failed && { failed }) });
    });
    added.push(...flights);
  }
  if (!added.length) return;
  render();
  const p = findIn(state.db, target);
  toast(added.length === 1 ? tr`Flug aus DCS für ${p.callsign} übernommen: ${added[0].frame.type}, ${hhmm(added[0].sortie.minutes)} Stunden.` : tr`${added.length} Flüge aus DCS für ${p.callsign} übernommen.`,
    { label: tr('Ansehen'), run: () => { if (dialog.open) dialog.close(); Object.assign(state, { pilotId: target, friendId: null, page: null, tab: 'log' }); render(); } });
  if (!dialog.open) ceremony(before, derive(p), null, p);
}

function dcsDialog() {
  const s = dcs.status, st = dcsState(), on = s?.folders.some(f => f.installed), c = state.db.dcs;
  const when = id => { const m = /(\d{4})(\d\d)(\d\d)-(\d\d)(\d\d)\d\d$/.exec(id); return m ? tr`${fmtDate(`${m[1]}-${m[2]}-${m[3]}`)}, ${m[4]}:${m[5]} Uhr` : id; };
  const past = c.seen.slice(-8).reverse();
  openDialog(html`<div class="plain">${dHead(tr('DCS-Übernahme'))}<div class="d-body">
    <p><span class="pill ${st.tone}">${st.text}</span></p>
    <p class="muted">Ein kleines Skript in DCS schreibt deine Flüge mit, im Einzelspieler und im Mehrspieler. Das Logbuch trägt sie ein, sobald die Mission beendet ist. War es dabei geschlossen, holt es sie beim nächsten Öffnen nach.</p>
    ${s?.access === 'ask' ? html`<div><button class="btn primary" data-act="allow" data-focus>Zugriff erlauben</button></div>` : ''}
    ${s?.access === 'none' || s?.access === 'ok' && !s.folders.length ? html`<ol class="steps"><li>Klick auf <b>Pfad kopieren</b>.</li><li>Klick auf <b>DCS-Ordner wählen</b>. Im Fenster, das aufgeht, klickst du oben in die Adresszeile, fügst den Pfad mit Strg+V ein und drückst Enter.</li><li>Klick auf <b>Ordner auswählen</b> und erlaube dem Browser den Zugriff.</li></ol>
      <div class="duo left"><button class="btn" data-act="dcs-path">Pfad kopieren</button><button class="btn primary" data-act="dcs-choose" data-focus>DCS-Ordner wählen</button></div>
      <p class="hint">Von Hand: Dieser PC, Laufwerk C, Benutzer, dein Name, Gespeicherte Spiele, DCS.</p>` : ''}
    ${s?.folders.length && !on ? html`<div><button class="btn primary" data-act="dcs-install" data-focus>In DCS einrichten</button></div>` : ''}
    ${on ? html`<div class="grid"><div class="f"><label for="d1">Flüge bekommt</label><select id="d1" data-act="dcs-pilot"><option value="">Der ausgewählte Pilot</option>${state.db.pilots.filter(p => !isDemo(p)).map(p => html`<option value="${p.id}" ${p.id === c.pilotId ? raw('selected') : ''}>${p.callsign}</option>`)}</select></div>
      <div class="f"><span class="lab">Übernahme</span><label class="check"><input type="checkbox" data-act-change="dcs-off" ${c.off ? '' : raw('checked')}>Neue Flüge automatisch eintragen</label></div></div>
      ${dcsPilot() ? '' : html`<p class="muted">Lege zuerst einen eigenen Piloten an. Bis dahin warten die Aufzeichnungen.</p>`}
      <div><h3>Letzte Missionen</h3>${past.length ? html`<ol class="grants missions">${past.map(x => html`<li><span class="num">${when(x.id)}</span><span>${x.failed ? tr('Aufzeichnung nicht lesbar') : x.n ? tr`${plural(x.n, 'Flug', 'Flüge')} für ${x.pilot}` : tr('Kein Flug (nicht gestartet oder unter 1 Minute)')}</span></li>`)}</ol>` : html`<p class="muted">Noch keine Mission aufgezeichnet. Nach dem Einrichten muss DCS einmal neu gestartet werden.</p>`}</div>
      <div><button class="btn quiet" data-act="dcs-uninstall" style="margin-left:-14px">Skript aus DCS entfernen</button></div>` : ''}
    ${s?.folders.length && !on ? html`<p class="hint">Klappt das nicht, geht es auch von Hand: <a class="link" href="dcs/DCS-Logbuch.lua" download>Skript herunterladen</a> und nach „Gespeicherte Spiele\\DCS\\Scripts\\Hooks“ kopieren.</p>` : ''}
    ${CAN_PICK && s?.access === 'ok' ? html`<fieldset><legend>Bilder aus DCS</legend><p class="muted">${folder('spiel') ? tr`Der Hangar zeigt Bilder aus „${folder('spiel').name}“.` : tr('Gibst du den Ordner frei, in dem DCS World installiert ist, zeigt der Hangar die Bilder aus dem Spiel. Liegt er unter „C:\\Programme“, erlaubt der Browser das nicht.')}</p>
      <div class="duo left"><button class="btn" data-act="game-choose">${folder('spiel') ? tr('Anderen Ordner wählen') : tr('DCS-Programmordner wählen')}</button></div></fieldset>` : ''}
    </div></div>`);
}

// ============================================================ Staffel: Piloten von Freunden

// folder: gemeinsamer Ordner (oder null), friends: geprüfte Piloten der anderen, mine: eigene Dateien im Ordner, demo: Beispielpiloten zum Ansehen
const squad = { folder: null, ok: false, sig: '', friends: [], problems: [], mine: new Map(), demo: null, busy: false, ready: false, published: null };
const squadCfg = () => ({ share: [], notes: false, photo: false, hidden: [], me: '', ...state.db.squad });
const friends = () => squad.demo || squad.friends.filter(f => !squadCfg().hidden.includes(f.id));
const sharable = () => state.db.pilots.filter(p => !isDemo(p));
const shared = () => sharable().filter(p => squadCfg().share.includes(p.id));
const stamp = ms => new Date(ms).toLocaleString(LOCALE, { day: '2-digit', month: EN ? 'short' : '2-digit', hour: '2-digit', minute: '2-digit' });
const nameOf = p => p.callsign || p.name;

function squadState() {
  if (squad.demo) return { tone: 'neutral', text: tr('Beispielansicht') };
  if (squad.access === 'ask') return { tone: 'warn', text: tr('Der Browser braucht wieder deine Erlaubnis') };
  if (!squad.folder) return { tone: 'neutral', text: friends().length ? tr('Austausch per Datei') : tr('Noch nicht eingerichtet') };
  return squad.ok ? { tone: 'good', text: tr('Ordner verbunden') } : { tone: 'warn', text: tr('Der gemeinsame Ordner ist gerade nicht erreichbar') };
}

async function syncSquad() {
  if (squad.busy || !state.db) return;
  squad.busy = true;
  try {
    const { json } = await api('GET', `/api/squad?known=${squad.sig}`), first = !squad.ready;
    if (!json.same) {
      const was = new Map(squad.friends.map(f => [f.id, f])), own = new Set(state.db.pilots.map(p => p.id)), list = [];
      Object.assign(squad, { folder: json.folder, ok: json.ok, access: json.access, sig: json.sig, problems: [], mine: new Map(), ready: true });
      for (const f of json.files) {
        const old = squad.friends.find(x => x.friend.name === f.name && x.friend.where === f.where);
        try {
          if (f.text === null) throw new Error(tr('Die Datei ist gerade nicht lesbar.'));
          const p = readPilot(f.text, { name: f.name, where: f.where });
          if (f.where === 'folder' && p.friend.owner && p.friend.owner === squadCfg().me) squad.mine.set(f.name, JSON.parse(f.text));
          else if (!own.has(p.friend.pilotId)) list.push(p);
        } catch (e) { if (old) list.push(old); else squad.problems.push({ name: f.name, text: e.message }); }   // halb übertragen: letzten guten Stand behalten
      }
      squad.friends = newestOnly(list);
      if (state.friendId && !friends().some(f => f.id === state.friendId)) state.friendId = null;
      if (!first) squad.friends.forEach(f => announce(was.get(f.id), f));
      if (!dialog.open && !document.fullscreenElement && !document.activeElement?.matches('#view input') && (!first || list.length || state.page)) render();
    }
    await publish();
  } finally { squad.busy = false; }
}

function announce(before, now) {
  const look = { label: tr('Ansehen'), run: () => { if (dialog.open) dialog.close(); openFriend(now.id); } };
  if (squadCfg().hidden.includes(now.id)) return;
  if (!before) return toast(tr`${now.callsign} ist jetzt in deiner Staffel.`, look);
  const old = new Set(before.sorties.map(s => s.id)), n = now.sorties.filter(s => !old.has(s.id)).length;
  const a = derive(before).career, b = derive(now).career, up = b.level > a.level && before.rankSystem === now.rankSystem;
  if (n || up) toast(tr`Neues von ${now.callsign}: ${[n && plural(n, 'neuer Flug', 'neue Flüge'), up && tr`befördert zum ${b.title}`].filter(Boolean).join(', ')}.`, look);
}

const smallPhotos = new Map();
async function smallPhoto(name) {
  if (!name) return null;
  if (!smallPhotos.has(name)) {
    try {
      const bmp = await createImageBitmap(await (await fetch(imgUrl(name))).blob()), k = Math.min(1, 520 / Math.max(bmp.width, bmp.height)), c = document.createElement('canvas');
      c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k); c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
      smallPhotos.set(name, c.toDataURL('image/webp', .85));
    } catch { return null; }
  }
  return smallPhotos.get(name);
}
const pilotFile = async (p, { me, notes, photo }) => exportPilot(p, { me, notes, photo: isPortrait(p.photo) ? p.photo : photo ? await smallPhoto(p.photo) : null, crest: state.db.squad?.crest });

// Eigene freigegebene Piloten in den Ordner legen, nicht mehr freigegebene dort entfernen
async function publish() {
  const cfg = squadCfg();
  if (!squad.ok || !cfg.me || squad.published === state.db && [...shared()].every(p => squad.mine.has(fileNameFor(p)))) return;
  const db = state.db, keep = new Set();
  for (const p of shared()) {
    const name = fileNameFor(p), file = await pilotFile(p, cfg);
    keep.add(name);
    if (sameFile(file, squad.mine.get(name))) continue;
    await api('PUT', `/api/squad/file?where=folder&name=${name}`, { body: JSON.stringify(file) });
    squad.mine.set(name, file);
  }
  for (const name of [...squad.mine.keys()].filter(n => !keep.has(n))) { await api('DELETE', `/api/squad/file?where=folder&name=${encodeURIComponent(name)}`); squad.mine.delete(name); }
  squad.published = db;
}

function openFriend(id) {
  Object.assign(state, { page: null, friendId: id, scope: 'all', log: { q: '', airframe: '', map: '', result: '', limit: 200 } });
  render(); window.scrollTo(0, 0);
}
function openSquad() { Object.assign(state, { page: 'squad', friendId: null }); render(); window.scrollTo(0, 0); }

// ---------- Woche und Staffelwappen auf Stand halten

// Verteilt die Wochenbefehle, trägt ein, wer bei den eigenen Flügen dabei war, prüft das Staffelziel und übernimmt das neueste Wappen. Gibt zurück, ob sich etwas geändert hat.
function tidy(db) {
  let n = 0, news = null;
  const week = weekOf(today()), others = friends(), own = db.pilots.filter(p => !isDemo(p));
  for (const p of db.pilots) if (!p.orders?.[week]) { p.orders = { ...p.orders, [week]: assignOrders(p, week) }; n++; }
  if (others.length) {
    matesOf([...own.map(p => ({ p, owner: 'ich' })), ...others.map(p => ({ p, owner: ownerOf(p) }))], own).forEach((mates, s) => { if (mates.length) s.mates = mates; else delete s.mates; n++; });
    if (!db.squad?.week0) { db.squad = { ...db.squad, week0: week }; n++; }
    for (let w = week, i = 0; i < 4 && w >= db.squad.week0; i++, w = weekBefore(w)) {
      const g = squadGoal(w), st = goalState(g, crew(db.pilots), w);
      if (st.done) for (const { m, v } of st.parts) if (v > 0 && !m.p.friend && !m.p.weeks?.[w]) { m.p.weeks = { ...m.p.weeks, [w]: g }; n++; }
    }
  }
  const mine = db.squad?.crest || null, best = newest([mine, ...others.map(p => p.friend.crest).filter(c => c && c.at < Date.now() + 864e5)]);
  if (best && JSON.stringify(best) !== JSON.stringify(mine)) { news = others.find(p => p.friend.crest === best); db.squad = { ...db.squad, crest: best }; n++; }
  return n && { crest: news };
}
const upkeepSeen = { db: null, friends: null, day: '' };
async function upkeep() {
  if (!state.db || dialog.open || squad.busy || squad.demo || document.fullscreenElement) return;
  if (upkeepSeen.db === state.db && upkeepSeen.friends === squad.friends && upkeepSeen.day === today()) return;
  let did = tidy(structuredClone(state.db));
  if (did) {
    const before = new Map(state.db.pilots.map(p => [p.id, derive(p)]));
    await commit(db => { did = tidy(db); });
    if (did?.crest) toast(did.crest.friend.crest.off ? tr`${nameOf(did.crest)} hat das Staffelwappen abgenommen.` : tr`${nameOf(did.crest)} hat das Staffelwappen geändert.`, { label: tr('Ansehen'), run: openSquad });
    if (!document.activeElement?.matches('#view input')) render();
    // Nacheinander zeigen, falls gleich mehrere Piloten etwas bekommen
    const show = ([p, ...rest]) => { if (p && !dialog.open && !ceremony(before.get(p.id), derive(p), () => show(rest), p)) show(rest); };
    show(state.db.pilots.filter(p => before.has(p.id)));
  }
  Object.assign(upkeepSeen, { db: state.db, friends: squad.friends, day: today() });
  hangCrest();
}

/** Wer zum Staffelziel beiträgt: die eigenen freigegebenen Piloten (ohne Freigabe alle) und die Freunde */
const ownerOf = p => p.friend.owner || p.id;
function crew(pilots = state.db.pilots) {
  const own = pilots.filter(p => !isDemo(p)), on = own.filter(p => squadCfg().share.includes(p.id));
  return [...(on.length ? on : own).map(p => ({ p, owner: 'ich' })), ...friends().map(p => ({ p, owner: ownerOf(p) }))];
}
const weekNote = week => { const n = daysLeft(week, today()); return tr`Woche ${weekNumber(week)}, ${n === 1 ? tr('endet heute') : tr`noch ${n} Tage`}`; };
const amount = (k, v) => (k === 'long' ? String(v) : fmtNum(v));

function weekSection(p) {
  const week = weekOf(today()), list = p.orders?.[week];
  if (!list) return '';
  const states = list.map(o => ({ o, st: orderState(o, p, week) })), all = states.every(x => x.st.done);
  return html`<section class="week"><div class="head"><h2>${p.friend ? tr`Befehle für ${nameOf(p)}` : tr('Deine Befehle für diese Woche')}</h2><span class="small muted">${weekNote(week)}</span></div>
    <div class="orders">${states.map(({ o, st }) => { const [t, sub] = orderText(o); return html`<article class="${st.done ? 'done' : ''}"><strong>${t}</strong>${sub ? html`<span class="small muted">${sub}</span>` : ''}
      <span class="foot">${st.done ? '' : meter({ cur: st.cur, every: st.need })}<span class="row small"><span class="num">${amount(o.k, Math.min(st.cur, st.need))} / ${amount(o.k, st.need)}</span>${st.done ? '' : html`<span class="muted">${low(TASKS[o.k].unit)}</span>`}</span></span>${st.done ? seal(tr('Erfüllt'), fmtDate(st.done.date)) : ''}</article>`; })}
      ${friends().length ? goalSlip(week) : ''}</div>
    ${p.friend ? '' : html`<p class="small muted">${all ? tr('Alle drei erfüllt. Am Montag kommen neue Befehle.') : tr('Jeder erfüllte Befehl bringt ein Abzeichen und Laufbahnpunkte. Alle drei zusammen bringen noch eines dazu.')}</p>`}</section>`;
}
function goalSlip(week) {
  const g = squadGoal(week), st = goalState(g, crew(), week);
  return html`<button class="squad-order ${st.done ? 'done' : ''}" data-act="squad"><span class="small gain">Ziel der Staffel</span><strong>${goalText(g)}</strong><span class="foot">${st.done ? '' : meter({ cur: st.cur, every: st.need })}<span class="row small"><span class="num">${fmtNum(st.cur)} / ${st.need}</span>${st.done ? '' : html`<span class="muted">${low(TASKS[g.k].unit)}</span>`}</span></span>${st.done ? seal(tr('Erreicht')) : ''}</button>`;
}
const CREW_COLORS = ['#2a4a87', '#a8492f', '#4f7f45', '#b98d26', '#7a6b9c'];
function goalSection() {
  const week = weekOf(today()), g = squadGoal(week), st = goalState(g, crew(), week), left = Math.max(0, st.need - st.cur), sum = Math.max(st.need, st.parts.reduce((n, x) => n + x.v, 0));
  const past = []; for (let w = weekBefore(week), i = 0; i < 3 && w >= (state.db.squad?.week0 || week); i++, w = weekBefore(w)) past.push({ w, g: squadGoal(w), st: goalState(squadGoal(w), crew(), w) });
  const joint = g.k === 'joint', parts = st.parts.filter(x => x.v > 0).sort((a, b) => b.v - a.v), color = x => CREW_COLORS[st.parts.indexOf(x) % CREW_COLORS.length];
  return html`<section class="goal ${st.done ? 'done' : ''}"><div class="head"><h2>Wochenauftrag der Staffel</h2><span class="small muted">${weekNote(week)}</span></div>
    <div class="goal-card"><button class="goal-medal" data-act="award" data-id="staffelauftrag" aria-label="Orden Staffelauftrag">${awardArt(awardOf('staffelauftrag', pilot()), 1)}</button><div>
      <div class="row"><strong>${goalText(g)}</strong><span class="big num">${fmtNum(st.cur)}<span class="muted"> / ${st.need}</span></span></div>
      <div class="goal-bar">${joint ? html`<i style="width:${Math.min(100, st.cur / st.need * 100).toFixed(1)}%;background:var(--fill)"></i>` : parts.map(x => html`<i style="width:${(x.v / sum * 100).toFixed(1)}%;background:${color(x)}" data-tip="${nameOf(x.m.p)}: ${fmtNum(x.v)}"></i>`)}</div>
      <div class="goal-parts">${joint ? '' : parts.map(x => html`<span><i style="background:${color(x)}"></i>${nameOf(x.m.p)} <b class="num">${fmtNum(x.v)}</b></span>`)}
        <span class="muted">${st.done ? tr('Erreicht. Alle, die beigetragen haben, bekommen den Orden.') : !left ? tr('Die Zahl steht. Es fehlt noch ein Beitrag von einem zweiten Piloten.') : left === 1 ? tr`Es fehlt noch 1 ${low(TASKS[g.k].single)}.` : tr`Es fehlen noch ${fmtNum(left)} ${low(TASKS[g.k].unit)}.`}</span></div>
    </div></div>
    ${past.length ? html`<ul class="goal-past">${past.map(x => html`<li><span class="muted num">Woche ${weekNumber(x.w)}</span><span>${goalText(x.g)}</span><span class="pill ${x.st.done ? 'good' : 'dead'}">${x.st.done ? tr('Erreicht') : tr`${fmtNum(x.st.cur)} von ${x.st.need}`}</span></li>`)}</ul>` : ''}</section>`;
}

// ---------- Gemeinsames Staffelwappen

const crest = () => { const c = state.db.squad?.crest; return c && !c.off ? c : null; };
function crestArt(style = '') {
  const c = crest(), src = ready(c);
  return src ? html`<button class="crest ${style ? 'on-wall' : ''}" ${style ? html`style="${style}"` : ''} data-act="crest" data-tip="${[c.name, c.motto].filter(Boolean).join('\n')}" aria-label="Staffelwappen ${c.name}"><img src="${src}" alt="" draggable="false"></button>` : '';
}
/** Wappen sticken, falls es auf diesem PC noch kein Bild davon gibt */
let hanging = false;
async function hangCrest() {
  const c = crest();
  if (!c || ready(c) || hanging) return;
  hanging = true;
  const show = () => (dialog.open ? dialog.addEventListener('close', () => setTimeout(show), { once: true }) : render());
  try { await picture(c, { keep: true }); show(); } catch (e) { console.warn(e.message); } finally { hanging = false; }
}

function crestDialog() {
  const now = crest(), own = clean(ownPilot()?.squadron, TEXT.name).trim(), w = now || { ...VORLAGE, ...(own && { name: own }) };
  const chips = (name, list) => html`<div class="chips" role="radiogroup">${Object.entries(list).map(([k, v]) => html`<label><input type="radio" name="${name}" value="${k}" ${w[name] === k ? raw('checked') : ''}><span>${v}</span></label>`)}</div>`;
  const colors = (name, list) => html`<div class="swatches" role="radiogroup">${Object.entries(list).map(([k, [label, color]]) => html`<label data-tip="${label}"><input type="radio" name="${name}" value="${k}" aria-label="${label}" ${w[name] === k ? raw('checked') : ''}><span style="background-color:${color}"></span></label>`)}</div>`;
  openDialog(html`<form data-crest>${dHead(tr('Staffelwappen'))}<div class="crest-edit"><div class="crest-show"><div class="crest-view" aria-live="polite">Wird gestickt …</div>
      <div class="f"><label for="c1">Name</label><input id="c1" name="name" value="${w.name}" maxlength="${TEXT.name}" required autocomplete="off"></div>
      <div class="f"><label for="c2">Wahlspruch</label><input id="c2" name="motto" value="${w.motto}" maxlength="${TEXT.motto}" autocomplete="off"></div></div>
    <div class="d-body">
      <p class="muted">Das Wappen hängt in eurer Akte und über der Theke. ${friends().length ? tr('Deine Freunde sehen es, sobald ihr euch abgeglichen habt, und können es auch ändern. Es gilt immer die letzte Änderung.') : tr('Sobald Freunde in deiner Staffel sind, bekommen sie es auch.')}</p>
      <fieldset><legend>Motiv</legend><div class="motifs" role="radiogroup">${Object.entries(MOTIV).map(([k, v]) => html`<label data-tip="${v}"><input type="radio" name="motiv" value="${k}" aria-label="${v}" ${w.motiv === k ? raw('checked') : ''}><span><img src="look/motiv-${k}.webp" alt="" draggable="false"></span></label>`)}</div></fieldset>
      <fieldset><legend>Form</legend>${chips('form', FORM)}</fieldset>
      <fieldset><legend>${tr('Muster|Wappen')}</legend>${chips('muster', MUSTER)}</fieldset>
      <div class="swatch-rows"><fieldset><legend>Grundfarbe</legend>${colors('grund', GRUND)}</fieldset><fieldset><legend>Zweite Farbe</legend>${colors('akzent', AKZENT)}</fieldset><fieldset><legend>Rand und Schrift</legend>${colors('rand', RAND)}</fieldset></div>
      <p class="form-error" role="alert"></p></div></div>${dFoot(now ? tr('Änderungen speichern') : tr('Wappen aufhängen'), now ? html`<button type="button" class="btn danger" data-act="crest-off">Abnehmen</button>` : '')}</form>`,
  { wide: true, cls: 'crest-dialog', submit: async form => {
    const next = chosenCrest(form);
    if (!next.name) throw new Error(tr('Bitte gib dem Wappen einen Namen.'));
    await picture(next, { keep: true });
    await saveCrest(next);
    dialog.close(); render(); toast(friends().length ? tr('Das neue Wappen hängt. Deine Freunde bekommen es beim nächsten Abgleich.') : tr('Das neue Wappen hängt.'));
  } });
  showCrest($('form', dialog));
}
const saveCrest = c => commit(db => { db.squad = { ...db.squad, crest: readWappen({ ...c, at: Math.max(Date.now(), (db.squad?.crest?.at || 0) + 1) }) }; });
function chosenCrest(form) { const v = Object.fromEntries(new FormData(form)); return { ...v, name: clean(v.name, TEXT.name).trim(), motto: clean(v.motto, TEXT.motto).trim() }; }
let crestTimer = 0, crestTurn = 0;
async function showCrest(form) {
  const c = chosenCrest(form), box = $('.crest-view', form), turn = ++crestTurn;
  const now = ready(c); if (!now) box.classList.add('busy');
  try { const src = now || await picture(c); if (turn !== crestTurn || !box.isConnected) return; box.innerHTML = html`<img src="${src}" alt="Vorschau: ${c.name}">`; $('.form-error', form).textContent = ''; }
  catch (e) { if (turn === crestTurn) $('.form-error', form).textContent = e.message; }
  if (turn === crestTurn) box.classList.remove('busy');
}

// ---------- Fliegerjahr

const yearBanner = p => (inSeason(today()) && currentYear(p, today()) >= +today().slice(0, 4) - 1 ? html`<button class="year-banner" data-act="year">${raw(back('dawn'))}<span><strong>${p.friend ? tr`Das Fliegerjahr ${currentYear(p, today())} von ${nameOf(p)}` : tr`Dein Fliegerjahr ${currentYear(p, today())}`}</strong><span>Die besten Einsätze, das Lieblingsmuster und alle neuen Orden, am Ende mit einem Bild zum Teilen.</span></span><span class="btn primary">Ansehen</span></button>` : '');
const year = { at: 0, canvas: null };

function yearDialog(want = null) {
  const p = pilot(), d = derive(p), years = yearsOf(p), y = yearOf(p, d, years.includes(want) ? want : currentYear(p, today())), s = y.stats, look = lookOf(p, d), me = !p.friend;
  const month = m => m.date.toLocaleDateString(LOCALE, { month: 'long' }), most = y.bestMonth.minutes, typeOf = x => p.airframes.find(a => a.id === x.airframeId)?.type || '', fav = y.frames[0];
  const more = (now, was) => (y.before ? html`<span class="muted">${y.year - 1}: ${deNum(was)}</span>` : '');
  const fact = (v, k, sub = '') => html`<div><b>${v}</b><span>${k}</span>${sub}</div>`;
  const flight = (t, x, note) => (x ? html`<article><span class="muted">${t}</span><strong>${x.title || tr('Ohne Titel')}</strong><span>${note}</span><span class="muted">${[fmtDate(x.date), typeOf(x), MAP.show(x.map)].filter(Boolean).join(' · ')}</span></article>` : '');
  const mate = y.mates[0], ups = y.rank.up > 0;
  const scenes = [
    ['dawn', html`<p class="over">${nameOf(p)}</p><h2 class="giant">Fliegerjahr<br>${y.year}</h2><p>${plural(s.sorties, 'Flug', 'Flüge')} ${me ? tr('liegen hinter dir') : tr('stehen in diesem Logbuch')}. ${me ? tr('Hier ist, was daraus geworden ist.') : ''}</p>
      ${years.length > 1 ? html`<div class="seg" role="group" aria-label="Jahr">${years.slice(0, 6).reverse().map(n => html`<button data-act="year" data-id="${n}" aria-pressed="${n === y.year}">${n}</button>`)}</div>` : ''}`],
    ['clouds', html`<p class="over">Zeit in der Luft</p><h2 class="giant">${hhmm(s.minutes)}<small>${low(tr('Stunden'))}</small></h2>
      <div class="months tall">${y.months.map(m => html`<div class="${m === y.bestMonth ? 'top' : ''}" data-tip="${month(m)}\n${hhmm(m.minutes)} Stunden\n${plural(m.sorties, 'Flug', 'Flüge')}"><span class="col">${m === y.bestMonth ? html`<span>${hhmm(m.minutes)}</span>` : ''}<i style="height:${(m.minutes / most * 80).toFixed(1)}%"></i></span><span class="m">${month(m).slice(0, 3)}</span></div>`)}</div>
      <p>${me ? tr('Dein') : tr('Der')} stärkster Monat war der ${month(y.bestMonth)}. ${y.maps.length > 1 ? tr`Geflogen wurde auf ${y.maps.length} Karten, am häufigsten auf ${MAP.show(y.maps[0][0])}.` : tr`Geflogen wurde auf der Karte ${MAP.show(y.maps[0]?.[0] || '?')}.`}${s.nightMinutes ? tr` ${hhmm(s.nightMinutes)} Stunden davon bei Nacht.` : ''}</p>`],
    ['runway', html`<div class="split"><div><p class="over">${me ? tr('Dein Lieblingsmuster') : tr('Lieblingsmuster')}</p><h2 class="giant long">${fav.airframe.type}</h2><p>${hhmm(fav.stats.minutes)} Stunden in ${plural(fav.stats.sorties, 'Flug', 'Flügen')}. ${y.frames.length > 1 ? tr`Das sind ${Math.round(fav.stats.minutes / s.minutes * 100)} Prozent der ganzen Flugzeit.` : ''}</p>
      ${y.frames.length > 1 ? hoursTable(y.frames, 5) : ''}</div>
      <div class="craft">${craftPic(fav.airframe)}</div></div>`],
    ['bombers', html`<p class="over">Die großen Einsätze</p><h2 class="giant long">${y.best ? together([y.best]) : tr`${hhmm(y.longest.minutes)} Stunden am Stück`}</h2><div class="flights">${flight(tr('Bester Einsatz'), y.best, y.best && together([y.best]))}${flight(tr('Längster Flug'), y.longest, tr`${hhmm(y.longest.minutes)} Stunden`)}</div>`],
    ['sea', html`<p class="over">Bilanz</p><div class="facts">${fact(deNum(s.air), s.air === 1 ? tr('Luftsieg') : tr('Luftsiege'), more(s.air, y.before?.air))}${fact(deNum(s.ground), s.ground === 1 ? tr('Bodenziel') : tr('Bodenziele'), more(s.ground, y.before?.ground))}${s.other || y.before?.other ? fact(s.other, tr('Schiffe und Gebäude'), more(s.other, y.before?.other)) : ''}${s.traps ? fact(s.traps, tr('Trägerlandungen'), more(s.traps, y.before?.traps)) : ''}${fact(`${y.safe}${PERCENT}`, tr('heil zurück'), html`<span class="muted">${s.losses ? plural(s.losses, 'Verlust', 'Verluste') : tr('Kein einziger Verlust')}</span>`)}</div>`],
    (y.won.length || ups) && ['parade', html`<p class="over">${ups ? tr('Beförderung und Orden') : tr('Orden')}</p>${ups ? html`<div class="year-rank">${raw(insignia(y.rank.code))}<div><h2 class="giant long">${y.rank.title}</h2><p class="muted">Zu Jahresbeginn noch ${y.rank.old}</p></div></div>` : ''}
      ${y.won.length ? html`<h3>${plural(y.medals, 'Verleihung', 'Verleihungen')}${y.fresh ? tr`, ${plural(y.fresh, 'Orden|einer', 'Orden')} davon zum ersten Mal` : ''}</h3><div class="given">${y.won.slice(0, 7).map(x => html`<div>${awardArt(x.a, x.n)}<strong>${x.a.name}</strong><span class="small muted">${x.fresh ? tr('Zum ersten Mal') : tr`${x.n} Mal in diesem Jahr`}</span></div>`)}</div>` : ''}`],
    mate && ['mountains', html`<div class="split"><div><p class="over">Mit der Staffel</p><h2 class="giant">${y.joint.length}<small>${low(y.joint.length === 1 ? tr('gemeinsamer Einsatz') : tr('gemeinsame Einsätze'))}</small></h2><p>Am häufigsten ${me ? tr('an deiner Seite') : tr('dabei')}: <b>${mate.name}</b>, ${plural(mate.n, 'Einsatz', 'Einsätze')} und ${hhmm(mate.minutes)} Stunden.</p>
      ${y.mates.length > 1 ? html`<p class="muted">Außerdem dabei: ${y.mates.slice(1, 6).map(m => `${m.name} (${m.n})`).join(', ')}</p>` : ''}</div>${ready(crest()) ? html`<img class="year-crest" src="${ready(crest())}" alt="">` : ''}</div>`],
    [null, html`<div class="year-share"><div class="sheet"><p class="muted">Das Bild wird gezeichnet …</p></div><div class="duo"><button class="btn primary" data-act="year-save" disabled>Bild speichern</button><button class="btn" data-act="year-copy" disabled>In die Zwischenablage kopieren</button></div><p class="small muted" role="status">Zum Beispiel für Discord: kopieren und dort mit Strg+V einfügen.</p></div>`],
  ].filter(Boolean);
  Object.assign(year, { at: 0, n: scenes.length, canvas: null, y, name: tr`Fliegerjahr-${y.year}-${fileNameFor(p).replace(/-[^-]+$/, '')}.png` });
  openDialog(html`<div class="year-stage">${scenes.map(([bg, body], i) => html`<section class="scene-${i}" ${i ? raw('hidden') : ''}>${bg ? raw(back(bg)) : ''}<div class="in">${body}</div></section>`)}
    <div class="year-nav"><button class="btn quiet" data-act="year-step" data-by="-1">Zurück</button><div class="ticks">${scenes.map((_, i) => html`<button data-act="year-go" data-id="${i}" aria-label="Seite ${i + 1} von ${scenes.length}"></button>`)}</div><button class="btn primary" data-act="year-step" data-by="1" data-focus>Weiter</button></div>
    <button class="x" data-act="close" aria-label="Schließen">×</button></div>`, { cls: 'year', closed: () => { year.y = null; } });
  yearGo(0);
  // Das Bild entsteht im Hintergrund, damit es am Ende schon da ist
  const lines = [fav && [tr('Lieblingsmuster'), fav.airframe.type, tr`${hhmm(fav.stats.minutes)} Stunden`], y.best ? [tr('Bester Einsatz'), y.best.title || typeOf(y.best), together([y.best])] : [tr('Längster Flug'), y.longest.title || typeOf(y.longest), tr`${hhmm(y.longest.minutes)} Stunden`],
    mate ? [tr('Gemeinsame Einsätze'), `${y.joint.length}`, tr`am häufigsten mit ${mate.name}`] : y.maps[0] && [tr('Einsatzgebiet'), MAP.show(y.maps[0][0]), plural(y.maps[0][1], 'Flug', 'Flüge')]].filter(Boolean);
  yearImage(y, { name: nameOf(p), sub: [look.title?.name, p.squadron].filter(Boolean).join(' · '), photo: imgUrl(p.photo), frame: look.frame?.id, patch: look.patch && (look.patch.own ? patchPicture(look.patch.own) : lookUrl(`patch-${look.patch.id}`)), back: look.back?.id, crest: ready(crest()), awardImage, lines }).then(c => {
    if (year.y !== y) return;
    year.canvas = c; const box = $('.year-share .sheet', dialog); box.replaceChildren(c); c.setAttribute('role', 'img'); c.setAttribute('aria-label', tr`Fliegerjahr ${y.year} von ${nameOf(p)}`); $$('.year-share .btn', dialog).forEach(b => { b.disabled = false; });
  }).catch(e => { console.error(e); const box = $('.year-share .sheet', dialog); if (year.y === y && box) box.innerHTML = html`<p>Das Bild konnte nicht gezeichnet werden.</p>`; });
}
function yearGo(i) {
  year.at = Math.max(0, Math.min(year.n - 1, i));
  $$('.year-stage > section', dialog).forEach((x, k) => { x.hidden = k !== year.at; });
  $$('.ticks button', dialog).forEach((x, k) => { x.className = k < year.at ? 'past' : k === year.at ? 'now' : ''; });
  $('[data-by="-1"]', dialog).style.visibility = year.at ? '' : 'hidden'; $('[data-by="1"]', dialog).textContent = year.at === year.n - 1 ? tr('Fertig') : tr('Weiter');
}
const yearBlob = () => new Promise((yes, no) => year.canvas.toBlob(b => (b ? yes(b) : no(new Error(tr('Das Bild konnte nicht erstellt werden.')))), 'image/png'));
const yearSay = t => { $('.year-share [role=status]', dialog).textContent = t; };
const yearTry = f => async () => { try { yearSay(await f()); } catch (e) { console.warn(e); yearSay(tr('Das hat nicht geklappt. Speichere das Bild stattdessen über „Bild speichern“.')); } };

// ---------- Staffelseite

const members = () => [...state.db.pilots.filter(p => !isDemo(p)), ...friends()].map(p => ({ p, d: derive(p), owner: p.friend ? p.friend.owner || p.id : 'ich' }));
const openAct = p => html`data-act="${p.friend ? 'friend' : 'pilot'}" data-id="${p.id}"`;
const deNum = n => n.toLocaleString(LOCALE);
const RANKING = { points: [tr('Punkte'), deNum], minutes: [tr('Flugzeit'), hhmm], sorties: [tr('Flüge'), deNum], air: [tr('Luftsiege'), deNum], ground: [tr('Bodenziele'), deNum], traps: [tr('Träger'), deNum], losses: [tr('Verluste'), String], medals: [tr('Orden'), String], streak: [tr('Serie'), String] };
const RANK_TIPS = { traps: tr('Landungen auf dem Träger'), losses: tr('Hier gewinnt, wer am wenigsten hat'), medals: tr('Verschiedene Auszeichnungen'), streak: tr('Flüge in Folge ohne Verlust') };

function squadPage() {
  const st = squadState(), list = members(), others = friends();
  const c = crest();
  const head = html`<header class="squad-head"><div class="squad-id">${crestArt()}<div><h1>${c ? c.name : tr('Staffel')}</h1>${c?.motto ? html`<p class="epithet">${c.motto}</p>` : ''}<p class="ident"><span class="pill ${st.tone}">${st.text}</span></p></div></div>
    <div class="actions"><button class="btn" data-act="crest">${c ? tr('Staffelwappen ändern') : tr('Staffelwappen gestalten')}</button><button class="btn" data-act="squad-guide">Anleitung</button><label class="btn">Pilotendatei öffnen<input type="file" accept="${EXTENSION}" data-pilotfile hidden></label><button class="btn ${squad.folder ? '' : 'primary'}" data-act="squad-setup">Einrichten</button></div></header>`;
  const notes = html`${squad.demo ? html`<p class="note">Das sind zwei Beispielpiloten, damit du siehst, wie es später aussieht. Sie werden nirgends gespeichert. <button class="link" data-act="squad-demo">Beispiel beenden</button></p>` : ''}
    ${squad.problems.map(x => html`<p class="note bad">${x.name}${EXTENSION}: ${x.text}</p>`)}`;
  if (!others.length) return html`${head}${notes}<div class="ways">
      <article><h2>Gemeinsamer Ordner</h2><p>Ihr richtet einmal einen Ordner ein, zum Beispiel bei Dropbox. Danach siehst du neue Flüge, Orden und Beförderungen deiner Freunde von selbst, und sie sehen deine.</p><button class="btn primary" data-act="squad-setup">Einrichten</button></article>
      <article><h2>Datei schicken</h2><p>Du speicherst deinen Piloten als kleine Datei und schickst sie über Discord oder per Mail. Dein Freund öffnet sie in seinem Logbuch. Nach neuen Flügen schickst du sie noch einmal.</p><button class="btn" data-act="squad-export">Meinen Piloten speichern</button></article></div>
    <p class="muted">${squad.folder ? tr('Im gemeinsamen Ordner liegt noch kein Pilot deiner Freunde. ') : ''}Die <button class="link" data-act="squad-guide">Anleitung</button> führt dich und deinen Freund Schritt für Schritt durch beide Wege. <button class="link" data-act="squad-demo">Mit Beispielpiloten ansehen</button></p>`;
  return html`${head}${notes}
    <div class="members">${list.map(memberCard)}</div>
    ${goalSection()}
    <section class="ranking"><div class="head"><h2>Rangliste</h2><div class="seg" role="group" aria-label="Zeitraum">${Object.entries(PERIODS).map(([k, t]) => html`<button data-act="squad-period" data-id="${k}" aria-pressed="${k === state.period}">${t}</button>`)}</div></div>${rankingTable(list)}
      <p class="small muted">Orden und Ränge aller Piloten berechnet dein Logbuch nach denselben Regeln. Eine Spalte anklicken sortiert danach.</p></section>
    <div class="cols"><section><div class="head"><h2>Gemeinsame Einsätze</h2></div>${jointList(list)}</section><section><div class="head"><h2>Zuletzt in der Staffel</h2></div>${newsList(list)}</section></div>`;
}

function memberCard({ p, d }) {
  const look = lookOf(p, d), best = caseMedals(d, p).slice(0, 4);
  return html`<button class="member ${look.back ? 'on-scene' : ''}" ${openAct(p)}>${scene(look.back)}${portrait(p, look)}<span class="who"><strong class="callsign">${nameOf(p)}</strong>${look.title ? html`<span class="epithet">${look.title.name}</span>` : ''}
    <span class="line">${raw(insignia(d.career.insignia))}<span>${d.career.title}<br><span class="small muted num">${d.career.points.toLocaleString(LOCALE)} Punkte${coinCount(d.awards) ? html`<br>${plural(coinCount(d.awards), 'Münze', 'Münzen')}` : ''}</span></span></span></span>
    <span class="best">${best.map(a => awardArt(a, d.awards[a.id].count))}</span></button>`;
}

function rankingTable(list) {
  const keys = Object.keys(RANKING).filter(k => state.period === 'all' || !['points', 'medals', 'streak'].includes(k)), by = keys.includes(state.rankBy) ? state.rankBy : keys[0];
  const low = k => k === 'losses', rows = standings(list, state.period).sort((a, b) => (low(by) ? 1 : -1) * (a.values[by] - b.values[by]) || b.values.minutes - a.values.minutes);
  const top = Object.fromEntries(keys.map(k => { const v = rows.map(r => r.values[k]), t = low(k) ? Math.min(...v) : Math.max(...v); return [k, v.every(x => x === v[0]) ? null : t]; }));
  const place = r => 1 + rows.filter(x => (low(by) ? x.values[by] < r.values[by] : x.values[by] > r.values[by])).length;
  return html`<div class="scroll"><table class="rank-table"><thead><tr><th class="n">Platz</th><th>Pilot</th>${keys.map(k => html`<th class="n k-${k}" aria-sort="${k === by ? (low(k) ? 'ascending' : 'descending') : 'none'}"><button data-act="squad-sort" data-id="${k}" data-tip="${RANK_TIPS[k] || tr`Nach ${RANKING[k][0]} sortieren`}">${RANKING[k][0]}</button></th>`)}</tr></thead>
    <tbody>${rows.map(r => html`<tr class="${r.p.friend ? '' : 'me'}"><td class="n place p${place(r)}">${place(r)}</td><td><button class="who-btn" ${openAct(r.p)}>${sideFace(r.p)}<span><strong>${nameOf(r.p)}</strong><span class="small muted">${r.d.career.title}</span></span></button></td>
      ${keys.map(k => html`<td class="n k-${k} ${r.values[k] === top[k] ? 'top' : r.values[k] ? '' : 'zero'}">${RANKING[k][1](r.values[k])}</td>`)}</tr>`)}</tbody></table></div>`;
}

const bigKills = s => kill(s, 'ship') + kill(s, 'building');
const tally = s => [airKills(s) && tr`${airKills(s)} Luft`, groundKills(s) && tr`${groundKills(s)} Boden`, bigKills(s) && plural(bigKills(s), 'Großziel', 'Großziele')].filter(Boolean).join(', ');
const together = list => { const sum = f => list.reduce((n, s) => n + f(s), 0), [a, g, b] = [sum(airKills), sum(groundKills), sum(bigKills)];
  return [a && plural(a, 'Luftsieg', 'Luftsiege'), g && plural(g, 'Bodenziel', 'Bodenziele'), b && plural(b, 'Großziel', 'Großziele')].filter(Boolean).join(', '); };
function jointList(list) {
  const found = jointFlights(list);
  if (!found.length) return html`<p class="muted">Noch keine. Fliegt ihr zur selben Zeit auf derselben Karte, erscheint der Einsatz hier von selbst.</p>`;
  return html`<div class="joint">${found.slice(0, 6).map(g => { const first = g.flights[0].s, a = g.flights.map(f => f.s); return html`<article><div class="row"><strong>${a.find(s => s.title)?.title || tr('Gemeinsamer Flug')}</strong><span class="small muted num">${fmtDate(first.date)}, ${first.time}</span></div>
      <p class="small muted">${MAP.show(g.map)}${together(a) ? tr` · zusammen ${together(a)}` : ''}</p>
      <ul>${g.flights.map(({ m, s }) => html`<li><b>${nameOf(m.p)}</b><span>${m.p.airframes.find(x => x.id === s.airframeId)?.type || '?'}</span><span class="small muted">${tally(s) || tr('Keine Abschüsse')}</span><span class="pill ${RESULTS[s.result]?.tone}">${RESULTS[s.result]?.short || RESULTS[s.result]?.label}</span></li>`)}</ul></article>`; })}</div>
    ${found.length > 6 ? html`<p class="small muted" style="margin-top:10px">Dazu ${plural(found.length - 6, 'älterer gemeinsamer Einsatz', 'ältere gemeinsame Einsätze')}.</p>` : ''}`;
}

function newsList(list) {
  const items = news(list);
  if (!items.length) return html`<p class="muted">Noch keine Flüge.</p>`;
  return html`<div class="news">${items.map(({ m, date, flights, awards: won, level }) => { const s = calcStats(flights), names = won.map(id => awardOf(id, m.p).name);
    return html`<button ${openAct(m.p)}>${sideFace(m.p)}<span><span class="row"><strong>${nameOf(m.p)}</strong><span class="small muted num">${fmtDate(date)}</span></span>
      <span class="small">${plural(s.sorties, 'Flug', 'Flüge')}, ${hhmm(s.minutes)} Stunden${s.air ? `, ${plural(s.air, 'Luftsieg', 'Luftsiege')}` : ''}${s.ground ? `, ${plural(s.ground, 'Bodenziel', 'Bodenziele')}` : ''}</span>
      ${level !== null || names.length ? html`<span class="small gain">${[level !== null && tr`Befördert zum ${rankSystem(m.p).ranks[level]}`, names.length && (names.length > 3 ? tr`${names.length} neue Auszeichnungen` : names.join(', '))].filter(Boolean).join(' · ')}</span>` : ''}</span></button>`; })}</div>`;
}

// ---------- Einrichten, Austausch per Datei, Anleitung

function squadSetup() {
  const cfg = squadCfg(), own = sharable(), st = squadState();
  const on = cfg.me ? cfg.share : [(own.find(p => p.id === state.pilotId) || own[0])?.id];
  const hidden = squad.friends.filter(f => cfg.hidden.includes(f.id));
  openDialog(html`<form data-squad>${dHead(tr('Staffel einrichten'))}<div class="d-body">
    <fieldset><legend>Gemeinsamer Ordner</legend>${squad.folder ? html`<p class="num path">${squad.folder}</p><p><span class="pill ${st.tone}">${st.text}</span></p>` : html`<p class="muted">Wähle den Ordner, den du mit deinen Freunden teilst, zum Beispiel in deiner Dropbox. Ohne Ordner geht der Austausch nur per Datei.</p>`}
      <div class="duo left"><button type="button" class="btn ${squad.folder ? '' : 'primary'}" data-act="squad-choose">${squad.folder ? tr('Anderen Ordner wählen') : tr('Ordner wählen')}</button>${squad.folder ? html`<button type="button" class="btn quiet" data-act="squad-leave">Verbindung trennen</button>` : ''}</div></fieldset>
    ${own.length ? html`<fieldset><legend>Diese Piloten zeigst du deinen Freunden</legend>${own.map(p => html`<label class="check"><input type="checkbox" name="share" value="${p.id}" ${on.includes(p.id) ? raw('checked') : ''}>${nameOf(p)}</label>`)}</fieldset>
      <fieldset><legend>Zusätzlich mitschicken</legend><label class="check"><input type="checkbox" name="photo" ${cfg.photo ? raw('checked') : ''}>Eigenes Pilotenbild</label><label class="check"><input type="checkbox" name="notes" ${cfg.notes ? raw('checked') : ''}>Notizen zu Flügen und Mustern</label>
        <p class="hint">Immer dabei sind Profil, Name, Flüge und Muster. Orden und Rang ergeben sich daraus. In den Notizen automatischer Flüge können Namen anderer Spieler stehen.</p></fieldset>
      <fieldset><legend>Als Datei schicken</legend><div class="duo left">${own.length > 1 ? html`<select name="one" aria-label="Pilot">${own.map(p => html`<option value="${p.id}" ${p.id === state.pilotId ? raw('selected') : ''}>${nameOf(p)}</option>`)}</select>` : html`<input type="hidden" name="one" value="${own[0].id}">`}<button type="button" class="btn" data-act="squad-export">Pilotendatei speichern</button></div></fieldset>` : html`<p class="muted">Lege zuerst einen eigenen Piloten an. Der Beispielpilot wird nicht geteilt.</p>`}
    ${hidden.length ? html`<fieldset><legend>Ausgeblendete Freunde</legend>${hidden.map(f => html`<p><button type="button" class="link" data-act="friend-show" data-id="${f.id}">${f.callsign} wieder anzeigen</button></p>`)}</fieldset>` : ''}
    <p class="form-error" role="alert"></p></div>${dFoot(tr('Speichern'), html`<button type="button" class="btn quiet" data-act="squad-guide">Anleitung</button>`)}</form>`,
  { submit: async form => {
    const v = new FormData(form), next = { share: v.getAll('share'), photo: v.has('photo'), notes: v.has('notes') };
    await commit(db => { db.squad = { hidden: [], ...db.squad, ...next, me: db.squad?.me || newId() }; });
    dialog.close(); await syncSquad(); render();
    toast(squad.folder ? (next.share.length ? tr('Gespeichert. Deine Freunde sehen dich, sobald der Ordner abgeglichen ist.') : tr('Gespeichert. Du teilst gerade keinen Piloten.')) : tr('Gespeichert. Für den automatischen Austausch fehlt noch der gemeinsame Ordner.'));
  } });
}

async function saveMyFile() {
  const form = $('form[data-squad]', dialog), own = sharable(), cfg = squadCfg();
  const p = own.find(x => x.id === (form?.elements.one?.value || state.pilotId)) || own[0];
  if (!p) throw new Error(tr('Lege zuerst einen eigenen Piloten an.'));
  if (!cfg.me) { await commit(db => { db.squad = { share: [], photo: false, notes: false, hidden: [], ...db.squad, me: newId() }; }); cfg.me = state.db.squad.me; }
  const file = await pilotFile(p, form ? { me: cfg.me, photo: form.elements.photo.checked, notes: form.elements.notes.checked } : cfg);
  download(new Blob([JSON.stringify(file)], { type: 'application/octet-stream' }), fileNameFor(p).replace(/-[^-]+$/, '') + EXTENSION);
  toast(tr`Die Datei von ${nameOf(p)} liegt in deinem Downloads-Ordner. Schick sie deinem Freund.`);
}

async function openPilotFile(file) {
  if (file.size > 12e6) throw new Error(tr('Diese Datei ist zu groß für eine Pilotendatei.'));
  const content = await file.text(), p = readPilot(content);
  if (state.db.pilots.some(x => x.id === p.friend.pilotId)) throw new Error(tr`${p.callsign} ist dein eigener Pilot. Diese Datei ist für deine Freunde gedacht.`);
  const newer = squad.friends.find(x => x.id === p.id && x.friend.saved > p.friend.saved);
  if (newer) throw new Error(tr`Von ${p.callsign} hast du schon einen neueren Stand vom ${stamp(newer.friend.saved)}.`);
  await api('PUT', `/api/squad/file?where=own&name=${fileNameFor({ ...p, callsign: tr('Freund'), id: p.friend.pilotId })}`, { body: content });
  if (squadCfg().hidden.includes(p.id)) await commit(db => { db.squad.hidden = db.squad.hidden.filter(x => x !== p.id); });
  squad.demo = null;
  await syncSquad();
  if (dialog.open) dialog.close();
  openFriend(p.id);
}

function guideDialog() {
  const steps = (...list) => html`<ol class="steps">${list.map(x => html`<li>${x}</li>`)}</ol>`, b = t => html`<b>${t}</b>`;
  openDialog(html`<div class="plain">${dHead(tr('So siehst du die Piloten deiner Freunde'))}<div class="d-body guide">
    <section><h3>Weg 1: Gemeinsamer Ordner</h3><p class="muted">Einmal einrichten, danach läuft alles von selbst. Ihr müsst nicht gleichzeitig online sein, und es klappt auch mit mehreren Freunden. Am einfachsten geht es mit Dropbox, ein kostenloses Konto reicht.</p>
      <div class="two"><div><h4>Das machst du</h4>${steps(
        html`Installiere ${b('Dropbox')} auf deinem PC (dropbox.com) und melde dich an.`,
        html`Lege im Explorer in deinem Dropbox-Ordner einen neuen Ordner an, zum Beispiel ${b(tr('Staffel'))}.`,
        html`Teile diesen Ordner über Dropbox mit deinem Freund. Er muss Dateien darin ${b(tr('bearbeiten'))} dürfen.`,
        html`Klick hier im Logbuch auf ${b(tr('Staffel'))}, dann ${b(tr('Einrichten'))} und ${b(tr('Ordner wählen'))}. Nimm den Ordner aus Schritt 2.`,
        html`Kreuze deinen Piloten an und klick auf ${b(tr('Speichern'))}.`)}</div>
      <div><h4>Das macht dein Freund</h4>${steps(
        html`DCS Career in ${b('Edge')} oder ${b('Chrome')} öffnen.`,
        html`${b('Dropbox')} installieren, anmelden und deine Einladung annehmen. Der Ordner liegt danach auch bei ihm auf dem PC.`,
        html`In seinem Logbuch auf ${b(tr('Staffel'))}, ${b(tr('Einrichten'))} und ${b(tr('Ordner wählen'))} klicken und denselben Ordner nehmen.`,
        html`Seinen Piloten ankreuzen und ${b(tr('Speichern'))}.`)}</div></div>
      <p>Fertig. Ihr findet euch gegenseitig links unter ${b(tr('Freunde'))}. Nach jedem Flug legt das Logbuch deinen neuen Stand in den Ordner.</p>
      <p class="hint">OneDrive oder Google Drive gehen auch, wenn der geteilte Ordner bei euch beiden als normaler Ordner im Explorer liegt.</p></section>
    <section><h3>Weg 2: Datei schicken</h3><p class="muted">Ohne Konto und ohne Einrichtung. Dafür schickt ihr nach neuen Flügen wieder eine Datei.</p>
      <div class="two"><div><h4>Verschicken</h4>${steps(html`${b(tr('Staffel'))} öffnen, auf ${b(tr('Einrichten'))} und dann auf ${b(tr('Pilotendatei speichern'))} klicken.`, html`Die Datei aus dem Downloads-Ordner über Discord oder per Mail schicken.`)}</div>
      <div><h4>Öffnen</h4>${steps(html`Die Datei deines Freundes speichern.`, html`Unter ${b(tr('Staffel'))} auf ${b(tr('Pilotendatei öffnen'))} klicken oder die Datei einfach ins Logbuch-Fenster ziehen.`)}</div></div></section>
    <section><h3>Fragen</h3><dl class="faq">
      <dt>Kann mein Freund meine Flüge ändern?</dt><dd>Nein. Jeder sieht den anderen nur an. Dein Logbuch liegt weiter nur auf deinem PC, im Ordner liegt eine Kopie.</dd>
      <dt>Was sieht er von mir?</dt><dd>Profil, Name, Flüge, Muster, Orden und Rang. Notizen und dein eigenes Pilotenbild nur, wenn du sie freigibst. Wer Zugriff auf den Ordner hat, kann die Dateien darin lesen und löschen. Teile ihn also nur mit Leuten, denen du vertraust.</dd>
      <dt>Mein Freund taucht nicht auf. Was nun?</dt><dd>Schau in den gemeinsamen Ordner. Dort muss eine Datei mit seinem Callsign und der Endung ${EXTENSION} liegen. Fehlt sie, hat er noch nicht gespeichert, oder Dropbox gleicht noch ab. Prüft auch, ob ihr beide wirklich denselben Ordner gewählt habt.</dd>
      <dt>Wann zählt ein Flug als gemeinsamer Einsatz?</dt><dd>Wenn ihr zur selben Zeit auf derselben Karte fliegt. Flüge, die DCS als Einzelspieler meldet, zählen nicht. Bei von Hand eingetragenen Flügen muss die Startzeit stimmen. Gemeinsame Kampfeinsätze bringen euch eigene Staffel-Orden.</dd>
      <dt>Wie funktioniert der Wochenauftrag?</dt><dd>Jeden Montag gibt es ein neues Ziel für die ganze Staffel, in jedem Logbuch dasselbe. Alle Flüge von Montag bis Sonntag zählen zusammen. Den Orden bekommt, wer beigetragen hat, und es müssen mindestens zwei Leute gewesen sein.</dd>
      <dt>Wer darf das Staffelwappen ändern?</dt><dd>Jeder in der Staffel. Die letzte Änderung gilt für alle. Dafür braucht ihr beide die neueste Version.</dd></dl></section>
    </div><div class="d-foot"><button type="button" class="btn" data-act="squad-setup">Zum Einrichten</button><button type="button" class="btn primary" data-act="close" data-focus>Alles klar</button></div></div>`, { wide: true });
}

// Zwei erfundene Piloten, die denselben Weg durch Export und Prüfung gehen wie echte. Bleiben nur im Speicher.
function demoFriends() {
  const link = list => { const all = list.map(p => ({ p, owner: p.friend.owner })), week = weekOf(today());
    matesOf(all, list).forEach((mates, s) => { s.mates = mates; });
    for (const p of list) p.orders = { [week]: assignOrders(p, week), [weekBefore(week)]: assignOrders(p, weekBefore(week)) };
    return list; };
  const make = (callsign, owner, change) => { const p = demoPilot(newId); Object.assign(p, { callsign, name: '', notes: '' }); change(p); return readPilot(JSON.stringify(exportPilot(p, { me: owner, photo: p.photo })), { demo: true }); };
  return link(newestOnly([
    make(tr('Falke'), 'demo-1', () => {}),
    make(tr('Habicht'), 'demo-2', p => {
      const type = { 'F-16C Viper': ['F-15E Strike Eagle', 'jet'], 'AH-64D Apache': ['Ka-50 Black Shark III', 'heli'], 'F/A-18C Hornet': ['F-14A/B Tomcat', 'jet'] };
      p.airframes.forEach(a => { [a.type, a.category] = type[a.type]; a.tail = ''; });
      p.sorties = p.sorties.filter((_, i) => i % 3).map((s, i) => ({ ...s, minutes: s.minutes + 4 + i % 9, kills: Object.fromEntries(Object.entries(s.kills).map(([k, n]) => [k, i % 2 ? n : Math.ceil(n / 2)])) }));
      Object.assign(p, { squadron: '510th Fighter Squadron', photo: 'portrait:tomcat', look: { frame: 'bronze', patch: 'tank', title: 'cas', back: 'desert' } });
    })]));
}

// Flug eines Freundes: nur ansehen
function sortieView(s) {
  const p = pilot(), d = derive(p), won = awardsOf(p).filter(a => d.awards[a.id].grants.some(g => g.sortieId === s.id)), a = p.airframes.find(x => x.id === s.airframeId);
  const kills = Object.entries(KILLS).filter(([k]) => kill(s, k));
  openDialog(html`<div class="plain">${dHead(s.title || tr('Ohne Titel'))}<div class="d-body">
    <p class="muted">${[nameOf(p), a?.type, fmtDate(s.date), s.time && tr`${s.time} Uhr`].filter(Boolean).join(' · ')}</p>
    <div class="strip">${cell(tr('Flugzeit'), hhmm(s.minutes), s.night ? tr('Nachtflug') : tr('Stunden'))}${cell(tr('Landungen'), s.landings, s.traps ? tr`davon ${fmtNum(s.traps)} auf Träger` : '')}${cell(tr('Luft'), airKills(s))}${cell(tr('Boden'), groundKills(s))}</div>
    <p><span class="pill ${RESULTS[s.result]?.tone}">${RESULTS[s.result]?.label}</span></p>
    ${s.mates?.length ? html`<p>Gemeinsam mit ${s.mates.map(m => m.name).join(', ')}</p>` : ''}
    <p>${MISSION_TYPES[s.type]} · ${MAP.show(s.map)}${s.dep || s.arr ? html`<br><span class="muted">${s.dep || '–'} nach ${s.arr || '–'}</span>` : ''}</p>
    ${kills.length ? html`<div><h3>Abschüsse</h3><p>${kills.map(([k, v]) => tr('{0} {1}|Ziel', kill(s, k), v.label)).join(', ')}</p></div>` : ''}
    ${won.length ? html`<div><h3>Dafür verliehen</h3><div class="given small-medals">${won.map(x => html`<div>${awardArt(x, 1)}<span class="small">${x.name}</span></div>`)}</div></div>` : ''}
    ${s.notes ? html`<div><h3>Notizen</h3><p style="white-space:pre-line">${s.notes}</p></div>` : ''}</div></div>`);
}

// ============================================================ Meldungen und Tooltips

function toast(text, action = null, isError = false) {
  const el = document.createElement('div');
  el.className = `toast${isError ? ' err' : ''}`;
  el.append(Object.assign(document.createElement('span'), { textContent: text }));
  if (action) {
    const b = Object.assign(document.createElement('button'), { className: 'link', textContent: action.label });
    b.onclick = () => { el.remove(); guard(action.run); };
    el.append(b);
  }
  $('#toasts').append(el);
  setTimeout(() => el.remove(), action || isError ? 14000 : 3500);
}
const guard = async f => { try { await f(); } catch (e) { toast(e.message, null, true); } };

const tip = $('#tip');
function showTip(el, x, y) {
  // In einem modalen Dialog muss der Tooltip im Dialog liegen, sonst wäre er verdeckt.
  const host = el.closest('dialog') || document.fullscreenElement || document.body;
  if (tip.parentElement !== host) host.append(tip);
  tip.textContent = el.dataset.tip; tip.hidden = false;
  const r = tip.getBoundingClientRect();
  tip.style.left = `${Math.max(8, Math.min(x + 14, document.documentElement.clientWidth - r.width - 8))}px`;
  tip.style.top = `${y + 18 + r.height > innerHeight ? y - r.height - 12 : y + 18}px`;
}
function hideTip() { tip.hidden = true; if (tip.parentElement !== document.body) document.body.append(tip); }
document.addEventListener('pointermove', e => { const el = e.target.closest?.('[data-tip]'); if (el) showTip(el, e.clientX, e.clientY); else if (!tip.hidden) hideTip(); });
document.addEventListener('focusin', e => { if (e.target.matches?.('[data-tip]:focus-visible')) { const r = e.target.getBoundingClientRect(); showTip(e.target, r.left, r.bottom - 12); } });
document.addEventListener('focusout', hideTip);

// ============================================================ Ereignisse

const workshop = werkstatt({ state, commit, openDialog, dHead, confirmDialog, toast, guard, render, dialog, ownPilot, nameOf });
const actions = {
  ...workshop.actions,
  close: () => dialog.close(),
  tab: el => { state.tab = el.dataset.id; render(); $(`.tabs [data-id="${state.tab}"]`)?.focus({ preventScroll: true }); },
  pilot: el => { state.pilotId = el.dataset.id; state.page = null; state.friendId = null; state.scope = 'all'; state.log = { q: '', airframe: '', map: '', result: '', limit: 200 }; render(); window.scrollTo(0, 0); },
  'pilot-new': () => pilotForm(null),
  'pilot-edit': () => pilotForm(pilot()),
  'pilot-delete': () => {
    const p = pilot();
    confirmDialog(tr`${p.callsign} löschen?`, tr`Das Profil wird mit ${plural(p.airframes.length, 'Muster', 'Mustern')} und ${plural(p.sorties.length, 'Flug', 'Flügen')} gelöscht. Vorher wird eine Sicherung angelegt.`, tr('Pilot löschen'),
      () => commit(db => { db.pilots = db.pilots.filter(x => x.id !== p.id); }, { backup: true }));
  },
  demo: () => guard(async () => { const d = demoPilot(newId); await commit(db => { db.pilots.push(d); }); Object.assign(state, { pilotId: d.id, page: null, friendId: null }); if (dialog.open) dialog.close(); render(); }),
  'sortie-new': () => sortieForm(null),
  'sortie-edit': el => { const p = pilot(), s = p.sorties.find(x => x.id === el.dataset.id); if (p.friend) sortieView(s); else sortieForm(s); },
  'sortie-delete': el => {
    const p = pilot(), s = p.sorties.find(x => x.id === el.dataset.id);
    confirmDialog(tr('Flug löschen?'), tr`„${s.title || tr('Ohne Titel')}“ vom ${fmtDate(s.date)} wird aus dem Logbuch entfernt. Statistik, Orden und Rang werden neu berechnet.`, tr('Flug löschen'),
      () => commit(db => { const me = findIn(db, p.id); me.sorties = me.sorties.filter(x => x.id !== s.id); }));
  },
  'airframe-new': () => airframeForm(null),
  'airframe-edit': el => airframeForm(pilot().airframes.find(a => a.id === el.dataset.id)),
  'airframe-stats': el => { state.scope = el.dataset.id; state.tab = 'stats'; render(); },
  'airframe-delete': el => {
    const p = pilot(), a = p.airframes.find(x => x.id === el.dataset.id);
    confirmDialog(tr`${a.type} entfernen?`, tr('Das Muster wird aus dem Hangar dieses Piloten entfernt.'), tr('Muster entfernen'),
      () => commit(db => { const me = findIn(db, p.id); me.airframes = me.airframes.filter(x => x.id !== a.id); }));
  },
  award: el => awardDialog(el.dataset.id),
  'award-filter': el => { state.awardFilter = el.dataset.id; renderView(); $(`[data-act=award-filter][data-id="${state.awardFilter}"]`)?.focus({ preventScroll: true }); },
  'hangar-cat': el => { state.hangar.cat = el.dataset.id; arrangeHangar(); },
  'compare-sort': el => { const by = el.dataset.id, c = state.compare; state.compare = { by, desc: by === c.by ? !c.desc : by !== 'type' };
    const box = $('.compare-box'), x = box?.scrollLeft; renderView(); const now = $('.compare-box'); if (now) now.scrollLeft = x; $(`[data-act=compare-sort][data-id="${by}"]`)?.focus({ preventScroll: true }); },
  career: careerDialog,
  look: lookDialog,
  records: showRecords,
  'pub-photo': el => photoDialog(+el.dataset.id),
  'pub-full': () => $('.pub').requestFullscreen(),
  settings: settingsDialog,
  language: el => { if (el.dataset.id !== LANG) guard(() => setLanguage(el.dataset.id)); },
  dcs: dcsDialog,
  'dcs-install': () => guard(async () => { await api('POST', '/api/dcs/install'); await syncDcs(); render(); dcsDialog(); toast(tr('Eingerichtet. Läuft DCS gerade, starte es einmal neu.')); }),
  'dcs-uninstall': () => guard(async () => { await api('POST', '/api/dcs/uninstall'); await syncDcs(); render(); dcsDialog(); }),
  'dcs-path': () => guard(async () => { await navigator.clipboard.writeText('%USERPROFILE%\\Saved Games\\DCS'); toast(tr('Pfad kopiert.')); }),
  'dcs-choose': () => guard(async () => { if (!(await api('POST', '/api/dcs/choose')).json.ok) return; await syncDcs(); render(); hint(); dcsDialog(); }),
  'game-choose': () => guard(async () => { if (!(await api('POST', '/api/game/choose')).json.ok) return; forgetImages(); render(); dcsDialog(); }),
  allow: () => guard(async () => { await api('POST', '/api/folders/ask'); squad.sig = ''; await hint(); if (dialog.open) dialog.close(); await syncDcs(); await syncSquad(); render(); }),
  backup: () => guard(async () => {
    const { json } = await api('POST', '/api/backup/choose'); if (json.off) return;
    if (json.found) return loadFound(json.found, () => api('POST', '/api/backup/take'), html`<button type="button" class="btn quiet" data-act="backup-start">Nicht laden, nur sichern</button>`);
    await hint(); await settingsDialog(); toast(tr('Die Sicherung ist eingerichtet.'));
  }),
  'backup-start': () => guard(async () => { await api('POST', '/api/backup/start'); await hint(); await settingsDialog(); toast(tr('Die Sicherung ist eingerichtet.')); }),
  'hint-later': el => { later.setItem(el.dataset.id, Date.now() + 3 * 864e5); hint(); },
  load: () => guard(async () => { const { json } = await api('POST', '/api/backup/look'); if (json.pilots) await loadFound(json, () => api('POST', '/api/backup/take')); }),
  'go-back': el => confirmDialog(tr('Diesen Stand zurückholen?'), tr('Der jetzige Stand bleibt unter „Ältere Stände“ erhalten.'), tr('Zurückholen'), async () => { await api('POST', `/api/backup/back?key=${el.dataset.id}`); location.reload(); }),
  'app-install': () => guard(async () => { const e = installer; installer = null; await e.prompt(); if (dialog.open) dialog.close(); }),
  friend: el => openFriend(el.dataset.id),
  squad: openSquad,
  'squad-setup': squadSetup,
  'squad-guide': guideDialog,
  crest: crestDialog,
  'crest-off': () => confirmDialog(tr('Staffelwappen abnehmen?'), friends().length ? tr('Das Wappen verschwindet auch bei deinen Freunden, sobald ihr euch abgeglichen habt.') : tr('Du kannst jederzeit ein neues gestalten.'), tr('Abnehmen'), () => saveCrest({ off: true })),
  year: el => yearDialog(+el.dataset.id || null),
  'year-step': el => { if (year.at === year.n - 1 && el.dataset.by > 0) dialog.close(); else yearGo(year.at + +el.dataset.by); },
  'year-go': el => yearGo(+el.dataset.id),
  'year-save': yearTry(async () => { download(await yearBlob(), year.name); return tr('Gespeichert. Das Bild liegt in deinem Downloads-Ordner.'); }),
  'year-copy': yearTry(async () => { await navigator.clipboard.write([new ClipboardItem({ 'image/png': yearBlob() })]); return tr('Kopiert. In Discord mit Strg+V einfügen.'); }),
  'squad-period': el => { state.period = el.dataset.id; render(); },
  'squad-sort': el => { state.rankBy = el.dataset.id; render(); $(`[data-act=squad-sort][data-id="${state.rankBy}"]`)?.focus({ preventScroll: true }); },
  'squad-demo': () => { squad.demo = squad.demo ? null : demoFriends(); openSquad(); },
  'squad-export': () => guard(saveMyFile),
  'squad-choose': el => guard(async () => {
    el.disabled = true;
    try { if (!(await api('POST', '/api/squad/choose')).json.folder) return; } finally { el.disabled = false; }
    squad.sig = ''; squad.published = null; await syncSquad();
    if (dialog.open) squadSetup(); else render();
  }),
  'squad-leave': () => confirmDialog(tr('Verbindung trennen?'), tr('Dein Logbuch entfernt deine Pilotendateien aus dem gemeinsamen Ordner und liest ihn nicht mehr. Die Dateien deiner Freunde bleiben dort liegen.'), tr('Verbindung trennen'), async () => {
    for (const name of squad.ok ? [...squad.mine.keys()] : []) await api('DELETE', `/api/squad/file?where=folder&name=${encodeURIComponent(name)}`);
    await api('POST', '/api/squad/leave');
    squad.sig = ''; squad.published = null; await syncSquad();
  }),
  'friend-hide': () => {
    const p = pilot(), file = p.friend.where === 'own';
    confirmDialog(file ? tr`${p.callsign} entfernen?` : tr`${p.callsign} ausblenden?`, file ? tr('Die Pilotendatei wird aus deinem Logbuch entfernt. Dein Freund kann sie dir jederzeit neu schicken.') : tr('Du siehst diesen Piloten dann nicht mehr. Unter „Staffel“, „Einrichten“ holst du ihn zurück.'), file ? tr('Entfernen') : tr('Ausblenden'), async () => {
      if (file) { await api('DELETE', `/api/squad/file?where=own&name=${encodeURIComponent(p.friend.name)}`); squad.sig = ''; await syncSquad(); }
      else await commit(db => { db.squad = { share: [], photo: false, notes: false, me: newId(), ...db.squad }; db.squad.hidden = [...new Set([...(db.squad.hidden || []), p.id])]; });
      Object.assign(state, { friendId: null, page: 'squad' });
    });
  },
  'friend-show': el => guard(async () => { await commit(db => { db.squad.hidden = db.squad.hidden.filter(x => x !== el.dataset.id); }); render(); squadSetup(); }),
  'log-more': () => { state.log.limit += 200; renderView(); },
  step: el => { const i = $('input', el.parentElement); i.value = Math.min(999, Math.max(0, (+i.value || 0) + +el.dataset.by)); },
  face: el => { const box = $('.with-pic .upload', el.closest('form')); box.dataset.image = el.dataset.id; $('input', box).value = ''; setPreview(box, imgUrl(el.dataset.id)); },
  'image-clear': el => { const box = $('.upload', el.parentElement); box.dataset.image = ''; $('input', box).value = ''; setPreview(box, null); },
};

// Was einen Piloten ändert, gibt es bei Freunden nicht, auch wenn doch einmal ein Knopf übrig bleibt.
const OWN_ONLY = new Set(['pilot-edit', 'pilot-delete', 'sortie-new', 'sortie-delete', 'airframe-new', 'airframe-edit', 'airframe-delete', 'look', 'pub-photo']);
document.addEventListener('click', e => {
  const el = e.target.closest('[data-act]');
  if (el && OWN_ONLY.has(el.dataset.act) && pilot()?.friend) return;
  if (el && el.tagName !== 'SELECT' && !el.disabled) actions[el.dataset.act]?.(el);
});

document.addEventListener('input', e => {
  const t = e.target;
  if (t.dataset.filter === 'q') { state.log.q = t.value; const p = pilot(); $('#rows').innerHTML = logRows(p, derive(p)); }
  if (t.dataset.hangar === 'q') { state.hangar.q = t.value; arrangeHangar(); }
  if (t.name === 'landings') t.form.dataset.landings = 'set';
  if (t.form && 'crest' in t.form.dataset) {
    if (t.type === 'text') { const at = t.selectionStart, v = clean(t.value, t.maxLength); if (v !== t.value) { t.value = v; t.setSelectionRange(at, at); } }
    clearTimeout(crestTimer); crestTimer = setTimeout(showCrest, t.type === 'text' ? 350 : 0, t.form);
  }
  if (t.name === 'type' && t.list) { const a = AIRFRAMES.find(x => x.name === t.value); if (a) t.form.elements.category.value = a.category; }
});

document.addEventListener('change', e => {
  const t = e.target, form = t.form;
  if ('pilotfile' in t.dataset) { const file = t.files[0]; t.value = ''; if (file) guard(() => openPilotFile(file)); return; }
  if ('patchfile' in t.dataset) { const file = t.files[0]; t.value = ''; if (file) guard(() => workshop.openFile(file)); return; }
  if (t.dataset.filter && t.dataset.filter !== 'q') { state.log[t.dataset.filter] = t.value; const p = pilot(); $('#rows').innerHTML = logRows(p, derive(p)); }
  if (t.dataset.act === 'dcs-pilot') guard(() => commit(db => { db.dcs.pilotId = t.value || null; }));
  if (t.dataset.actChange === 'dcs-off') guard(async () => { await commit(db => { db.dcs.off = !t.checked; }); render(); await syncDcs(); });
  if (t.dataset.hangar === 'sort') { state.hangar.sort = t.value; localStorage.setItem('hangarSort', t.value); arrangeHangar(); }
  if (t.dataset.act === 'scope') { state.scope = t.value; renderView(); }
  if (t.type === 'file' && t.files[0]) { const url = URL.createObjectURL(t.files[0]); previewUrls.push(url); setPreview(t.closest('.upload'), url); }
  if (form && 'sortie' in form.dataset && ['map', 'type', 'result'].includes(t.name)) syncSortieForm(form);
  if (form && 'look' in form.dataset) { const p = pilot(), look = chosenLook(form), box = $('.look-preview', form); box.classList.toggle('on-scene', !!look.back); box.innerHTML = lookPreview(p, look, derive(p).career.title); }
  if (form && t.name === 'rankSystem') { form.dataset.guess = ''; $('#p8').innerHTML = html`${rankOptions(t.value, +$('#p8').value)}`; }
  if (form?.dataset.guess && (t.name === 'nation' || t.name === 'branch')) {
    const sys = guessSystem(form.elements.nation.value.trim(), form.elements.branch.value);
    if (sys) { form.elements.rankSystem.value = sys; $('#p8').innerHTML = html`${rankOptions(sys, +$('#p8').value)}`; }
  }
});

document.addEventListener('keydown', e => {
  const by = { ArrowRight: 1, ArrowLeft: -1, PageDown: 1, PageUp: -1 }[e.key];
  if (by && dialog.open && dialog.classList.contains('year')) { e.preventDefault(); yearGo(year.at + by); }
});

// Pilotendatei oder Patch-Datei ins Fenster ziehen
const dragsFile = e => [...(e.dataTransfer?.types || [])].includes('Files') && !e.target.closest?.('.upload');
addEventListener('dragover', e => { if (dragsFile(e)) e.preventDefault(); });
addEventListener('drop', e => {
  if (!dragsFile(e)) return;
  e.preventDefault();
  const dropped = end => [...e.dataTransfer.files].find(f => f.name.toLowerCase().endsWith(end)), pilotFile = dropped(EXTENSION), patchFile = dropped(PATCHFILE);
  if (state.db && (pilotFile || patchFile)) guard(() => (pilotFile ? openPilotFile(pilotFile) : workshop.openFile(patchFile)));
});

// ============================================================ Start

$('#defs').innerHTML = sharedDefs();
setInterval(() => hint().catch(() => {}), 10000);
setInterval(() => syncDcs().catch(e => console.warn(e.message)), 10000);
setInterval(() => syncSquad().then(upkeep).catch(e => console.warn(e.message)), 12000);
// Offline-Speicher der Seite. Eine neue Version wartet, bis man sie übernimmt.
navigator.serviceWorker?.register('sw.js').then(reg => {
  const offer = w => { if (w && navigator.serviceWorker.controller) toast(tr('Es gibt eine neue Version von DCS Career.'), { label: tr('Jetzt laden'), run: () => { navigator.serviceWorker.addEventListener('controllerchange', () => location.reload(), { once: true }); w.postMessage('los'); } }); };
  offer(reg.waiting); reg.addEventListener('updatefound', () => { const w = reg.installing; w.addEventListener('statechange', () => { if (w.state === 'installed') offer(w); }); });
}).catch(e => console.warn('Offline-Speicher', e.message));
try { await load(); render(); hint(); hangCrest(); guard(async () => { await syncDcs(); if (!dialog.open) render(); }).then(syncSquad).then(upkeep).catch(e => console.warn(e.message)); }
catch (e) { $('#app').innerHTML = html`<div class="welcome"><h1>Das Logbuch lässt sich nicht öffnen</h1><p>${e.message}</p>${CAN_PICK ? html`<button class="btn primary" data-act="load">Sicherung laden</button>` : ''}</div>`; }
