// Patch-Werkstatt: eigene Patches entwerfen, tragen, aufheben und verschicken. Den Editor im Fenster baut studio.js auf.
import { $, download, html, raw } from './html.js';
import { tr } from './sprache.js';
import { MAX, PATCHFILE, cleanName, cleanText, looks, patchFile, patchImage, picture, png, readPatch, readPatchFile } from './patch.js';
import { VORLAGEN } from './vorlagen.js';
import { GRUNDTON, studio } from './studio.js';
import { fileName } from './squad.js';
import { ownItem } from './unlocks.js';
import { passend } from './stick/buchstaben.js';

const LEER = { form: 'rund', muster: 'gestickt', feld: 'ohne', saum: 'kettel', grund: GRUNDTON[0], zweit: GRUNDTON[1], feldfarbe: '#141d2b', rand: '#b08a3a', teile: [] };
const ENTWURF = 'patchEntwurf';   // was im Editor noch nicht gespeichert ist, bleibt in diesem Fenster liegen

/** Dem Piloten einen eigenen Patch anstecken (d) oder abnehmen (null) */
export function pin(p, d) { p.look = { ...p.look, patch: d ? ownItem(d).id : null }; if (d) p.patch = d; else delete p.patch; }

/** app: was die Werkstatt von app.js braucht. Ergebnis: { page(), actions, openFile(datei) } */
export function werkstatt({ state, commit, openDialog, dHead, confirmDialog, toast, guard, render, dialog, ownPilot, nameOf }) {
  const list = () => [...(state.db.patches || [])].sort((a, b) => b.at - a.at), find = id => state.db.patches?.find(x => x.id === id);
  const wears = (p, id) => p.look?.patch === ownItem({ id }).id, wearers = id => state.db.pilots.filter(p => wears(p, id));
  const draft = () => { try { const x = JSON.parse(localStorage.getItem(ENTWURF)), d = readPatch(x); return d && { ...d, name: cleanName(x.name) }; } catch { return null; } };
  const open = () => { Object.assign(state, { page: 'patches', friendId: null }); if (dialog.open) dialog.close(); render(); window.scrollTo(0, 0); };
  const room = () => { if (list().length >= MAX.patches) throw new Error(tr`Mehr als ${MAX.patches} Patches passen nicht in die Werkstatt. Lösche zuerst einen alten.`); };

  // ---------------------------------------------------------------- Seite
  const card = d => { const on = wearers(d.id); return html`<button class="patch-card" data-act="patch-open" data-id="${d.id}">${raw(patchImage(d))}<strong>${d.name}</strong>${on.length ? html`<span class="small muted">Getragen von ${on.map(nameOf).join(', ')}</span>` : ''}</button>`; };
  function page() {
    const all = list(), left = draft();
    return html`<header class="squad-head"><h1>Patch-Werkstatt</h1><div class="actions"><label class="btn">Patch-Datei öffnen<input type="file" accept="${PATCHFILE}" data-patchfile hidden></label><button class="btn primary" data-act="patch-new">Neuen Patch entwerfen</button></div></header>
      ${left ? html`<div class="note patch-draft">${raw(patchImage(left))}<div><strong>Dieser Entwurf ist noch nicht gespeichert.</strong><div class="duo"><button class="btn primary" data-act="patch-draft">Weiter daran arbeiten</button><button class="btn" data-act="patch-drop">Verwerfen</button></div></div></div>` : ''}
      ${all.length ? html`<section class="case patch-board">${all.map(card)}</section>` : html`<div class="empty"><p>Hier entwirfst du deine eigenen Patches: erst die Grundform, dann Motive und Text, alles in deinen Farben. Fertige Patches trägst du an der Akte oder schickst sie deinen Freunden.</p></div>`}
      <section class="patch-start"><div class="head"><h2>Mit einer Vorlage anfangen</h2></div><div>${Object.entries(VORLAGEN).map(([k, [name]]) => html`<button data-act="patch-new" data-id="${k}"><img src="/look/teil/vorlage-${k}.webp" alt="" draggable="false"><span>${name}</span></button>`)}</div></section>`;
  }

  // ---------------------------------------------------------------- Ein Patch im Großen
  function show(id) {
    const d = find(id), p = ownPilot(), on = wearers(id), mine = p && wears(p, id); if (!d) return;
    openDialog(html`<div class="plain">${dHead(d.name)}<div class="d-body"><div class="patch-detail"><div class="cloth">${raw(patchImage(d))}</div><div class="patch-acts">
      <div>${p ? html`<button class="btn primary" data-act="patch-wear" data-id="${id}">${mine ? tr('Von der Akte abnehmen') : tr`An der Akte von ${nameOf(p)} tragen`}</button>` : ''}${on.length ? html`<p class="small muted">Getragen von ${on.map(nameOf).join(', ')}</p>` : ''}</div>
      <div><button class="btn" data-act="patch-edit" data-id="${id}">Bearbeiten</button><button class="btn" data-act="patch-copy" data-id="${id}">Kopie weiterbauen</button></div>
      <div><h3>Verschicken</h3><button class="btn" data-act="patch-file" data-id="${id}">Patch-Datei speichern</button><p class="small muted">Für Freunde mit DCS Career. Sie können den Patch damit selbst tragen und umbauen.</p>
        <span class="duo"><button class="btn" data-act="patch-png" data-id="${id}">Bild speichern</button><button class="btn" data-act="patch-clip" data-id="${id}">Bild kopieren</button></span><p class="small muted" role="status">Zum Beispiel für Discord: kopieren und dort mit Strg+V einfügen.</p></div>
      <div><button class="btn danger" data-act="patch-delete" data-id="${id}">Patch löschen</button></div></div></div></div></div>`, { cls: 'patch-window' });
  }
  const say = text => { $('.patch-acts [role=status]', dialog).textContent = text; };
  const attempt = f => async el => { try { say(await f(find(el.dataset.id))); } catch (e) { console.warn(e); say(tr('Das hat nicht geklappt. Bitte versuche es noch einmal.')); } };

  // ---------------------------------------------------------------- Editor
  function edit(start, { neu = false, touched = false } = {}) {
    const id = start.id || crypto.randomUUID(), p = ownPilot(), keep = d => localStorage.setItem(ENTWURF, JSON.stringify({ ...d, id }));
    let tool = null, saved = false;
    openDialog(html`<form>${dHead(tr('Patch-Werkstatt'))}<div class="studio-body"></div>
      <div class="d-foot"><label class="st-name"><span>Name</span><input name="name" value="${start.name || ''}" maxlength="${MAX.name}" autocomplete="off"></label>${p ? html`<label class="check"><input type="checkbox" name="wear" ${!find(id) || wears(p, id) ? raw('checked') : ''}><span>An der Akte von ${nameOf(p)} tragen</span></label>` : ''}<span class="left"></span><button type="button" class="btn quiet" data-act="close">Abbrechen</button><button type="submit" class="btn primary">Patch speichern</button></div></form>`,
    { cls: 'studio', submit: async form => {
      const now = tool.patch, d = readPatch({ ...now, id, at: Date.now(), name: cleanName(form.elements.name.value) || now.teile.find(t => t.text)?.text || tr('Eigener Patch') }), wear = form.elements.wear?.checked;
      if (!find(id)) room();
      await picture(d);   // gleich hier sticken, dann hängt er nach dem Speichern sofort da
      await commit(db => {
        db.patches = [d, ...(db.patches || []).filter(x => x.id !== id)];
        for (const x of db.pilots) if (wears(x, id)) x.patch = d;
        const me = p && db.pilots.find(x => x.id === p.id); if (me && wear) pin(me, d); else if (me && wears(me, id)) pin(me, null);
      });
      saved = true; localStorage.removeItem(ENTWURF); open();
      toast(wear ? tr`„${d.name}“ ist gespeichert und steckt an der Akte von ${nameOf(p)}.` : tr`„${d.name}“ ist gespeichert.`, { label: tr('Ansehen'), run: () => show(id) });
    }, closed: () => {
      const d = tool.patch; tool.close(); if (saved) return;
      if (touched) { keep({ ...d, name: cleanName(name.value) }); toast(tr('Dein Entwurf ist noch nicht gespeichert. Er liegt in der Patch-Werkstatt.'), { label: tr('Weiter daran arbeiten'), run: resume }); }
      render();
    } });
    const name = $('.st-name input', dialog);
    tool = studio($('.studio-body', dialog), start, { neu, texte: { oben: p?.squadron, mitte: p && nameOf(p), unten: state.db.squad?.crest?.motto }, changed: d => { touched = true; keep({ ...d, name: cleanName(name.value) }); } });
  }
  const resume = () => { const d = draft(); if (d) edit(d, { touched: true }); else open(); };   // eine alte Meldung kann noch dastehen, wenn der Entwurf schon weg ist
  /** Vorher fragen, wenn dadurch ein ungespeicherter Entwurf verloren ginge */
  function begin(start, opt) {
    if (!draft()) return edit(start, opt);
    confirmDialog(tr('Es gibt noch einen Entwurf'), tr('Du hast einen Entwurf, der noch nicht gespeichert ist. Wenn du jetzt etwas anderes anfängst, geht er verloren.'), tr('Entwurf verwerfen'), () => { localStorage.removeItem(ENTWURF); setTimeout(() => edit(start, opt)); });
  }
  function fromTemplate(k) {
    const [name, d] = VORLAGEN[k], callsign = cleanText(ownPilot() && nameOf(ownPilot())), next = structuredClone(d);
    for (const t of next.teile) if (t.ruf && callsign) Object.assign(t, { text: callsign, s: passend(callsign, 390, t.s) });
    return { ...next, name };
  }

  // ---------------------------------------------------------------- Dateien
  async function openFile(file) {
    if (file.size > 3e5) throw new Error(tr('Diese Datei ist zu groß für eine Patch-Datei.'));
    const d = readPatchFile(await file.text()), known = list().find(x => x.name === d.name && looks(x) === looks(d)), next = known || { ...d, id: crypto.randomUUID(), at: Date.now() };
    if (!known) { room(); await commit(db => { db.patches = [next, ...(db.patches || [])]; }); }
    open(); show(next.id);
    toast(known ? tr`Den Patch „${d.name}“ hast du schon.` : tr`Der Patch „${d.name}“ liegt jetzt in deiner Werkstatt.`);
  }

  return { page, openFile, actions: {
    patches: open,
    'patch-new': el => (el.dataset.id ? begin(fromTemplate(el.dataset.id)) : begin(LEER, { neu: true })),
    'patch-draft': resume,
    'patch-drop': () => { localStorage.removeItem(ENTWURF); render(); },
    'patch-open': el => show(el.dataset.id),
    'patch-edit': el => begin(find(el.dataset.id)),
    'patch-copy': el => { const { id, at, ...d } = find(el.dataset.id); begin({ ...d, name: tr`${d.name} (Kopie)` }); },
    'patch-wear': el => guard(async () => { const d = find(el.dataset.id), p = ownPilot(), off = wears(p, d.id); await commit(db => pin(db.pilots.find(x => x.id === p.id), off ? null : d)); render(); show(d.id); }),
    'patch-file': attempt(async d => { download(new Blob([patchFile(d)], { type: 'application/octet-stream' }), (fileName(d.name) || 'Patch') + PATCHFILE); return tr('Die Patch-Datei liegt in deinem Downloads-Ordner. Dein Freund öffnet sie in seiner Patch-Werkstatt oder zieht sie ins Fenster.'); }),
    'patch-png': attempt(async d => { download(await png(d), `${fileName(d.name) || 'Patch'}.png`); return tr('Gespeichert. Das Bild liegt in deinem Downloads-Ordner.'); }),
    'patch-clip': attempt(async d => { await navigator.clipboard.write([new ClipboardItem({ 'image/png': png(d) })]); return tr('Kopiert. In Discord mit Strg+V einfügen.'); }),
    'patch-delete': el => { const d = find(el.dataset.id), on = wearers(d.id);
      confirmDialog(tr`„${d.name}“ löschen?`, on.length ? tr`Der Patch wird gelöscht und von der Akte abgenommen (${on.map(nameOf).join(', ')}). Wenn du ihn behalten willst, speichere vorher die Patch-Datei.` : tr('Der Patch wird gelöscht. Wenn du ihn behalten willst, speichere vorher die Patch-Datei.'), tr('Patch löschen'),
        () => commit(db => { db.patches = db.patches.filter(x => x.id !== d.id); for (const p of db.pilots) if (wears(p, d.id)) pin(p, null); })); },
  } };
}
