// Sprache der Oberfläche. Überall im Programm steht der deutsche Text, en.js enthält zu jedem die englische Fassung.
// Fehlt dort ein Eintrag, erscheint der deutsche Text. Steht hinter einem Text "|…", ist das nur ein Hinweis, welche Bedeutung gemeint ist.
//
// Gespeicherte Werte (Karten, Nationen) bleiben immer deutsch, nur ihre Anzeige wechselt. So gelten alle Regeln in beiden
// Sprachen, und Freunde mit verschiedenen Sprachen fliegen trotzdem auf derselben Karte.

async function chosen() {
  try { const r = await fetch('/api/lang'), { lang } = r.ok ? await r.json() : {}; return lang === 'de' || lang === 'en' ? lang : null; } catch { return null; }
}
const saved = await chosen();
export const LANG = saved || (/^de/i.test(navigator.language) ? 'de' : 'en');
export const EN = LANG === 'en', LOCALE = EN ? 'en-GB' : 'de-DE';
export const LANGUAGES = saved ? { de: 'Deutsch', en: 'English' } : {};   // leer: das Programm kann die Wahl nicht speichern

const words = EN ? (await import('./en.js')).default : {};
const missing = globalThis.untranslated = new Set();   // zum Prüfen: was in en.js fehlt
function lookup(key) {
  if (EN && words[key] === undefined && /\p{L}{2}/u.test(key.replace(/\{\d+\}/g, ''))) missing.add(key);
  return (EN && words[key]) || key.split('|')[0];
}

/** tr('Text') oder tr`Text mit ${wert}`. Eingesetzte Werte werden nicht übersetzt. */
export function tr(text, ...values) {
  const key = Array.isArray(text) ? text.reduce((a, part, i) => `${a}{${i - 1}}${part}`) : text;
  const forms = lookup(key).split(' || ');   // "1 coin || {0} coins": Einzahl und Mehrzahl nach dem ersten Wert
  return forms[forms.length > 1 && +values[0] !== 1 ? 1 : 0].replace(/\{(\d+)\}/g, (_, i) => values[i] ?? '');
}
/** Wort im Satz: im Englischen klein, außer Abkürzungen wie SAM. Im Deutschen unverändert. */
export const low = word => (EN && !/^.?[A-Z0-9/-]/.test(word.slice(1)) ? word[0].toLowerCase() + word.slice(1) : word);

/** Feste Texte einer html-Vorlage übersetzen: [Text, Nummer des Werts, Text, …]. Jede Vorlage wird nur einmal zerlegt. */
const templates = new WeakMap();
export function template(parts) {
  if (!templates.has(parts)) {
    const say = text => { const ids = [], key = text.replace(/\u0001(\d+)\u0002/g, (_, i) => `{${ids.includes(i) ? ids.indexOf(i) : ids.push(i) - 1}}`); return lookup(key).replace(/\{(\d+)\}/g, (_, i) => `\u0001${ids[i]}\u0002`); };
    const whole = parts.reduce((a, part, i) => `${a}\u0001${i - 1}\u0002${part}`);
    const out = whole.replace(/<(?:[^>"']|"[^"]*"|'[^']*')*>|[^<]+/g, x => (/^(<|[\w-]+=")/.test(x)
      ? x.replace(/([\w-]+)="([^"]*)"/g, (all, name, v) => (/^(aria-label|data-tip|placeholder|title|alt|label)$/.test(name) ? `${name}="${say(v)}"` : all))
      : x.replace(/^(\s*)([\s\S]*?)(\s*)$/, (_, a, text, z) => (text ? a + say(text.replace(/\s+/g, ' ')) + z : a + z))));
    templates.set(parts, out.split(/\u0001(\d+)\u0002/));
  }
  return templates.get(parts);
}

/** Bezeichnungen, die gespeichert werden: show zeigt sie in der gewählten Sprache, store macht aus einer Eingabe wieder den gespeicherten Namen */
export function names(list) {
  const known = new Set(list), back = new Map(EN ? list.map(x => [tr(x).toLowerCase(), x]) : []);
  return { show: v => (known.has(v) ? tr(v) : v), store: v => back.get(v.toLowerCase()) ?? v };
}

// Bilder mit Aufschrift liegen zusätzlich auf Englisch in look\en
const LETTERED = new Set(['coin-alteschule', 'coin-assday', 'coin-beute', 'coin-dreikampf', 'coin-flanke', 'coin-geheim', 'coin-letztekraft', 'coin-nacht', 'coin-panzer', 'coin-phoenix', 'coin-seewolf', 'coin-unantastbar', 'coin-zuzweit', 'einband', 'frame-hazard',
  'patch-ace', 'patch-anchor', 'patch-auftrag', 'patch-bomb', 'patch-c-alteschule', 'patch-c-nacht', 'patch-c-phoenix', 'patch-c-zuzweit', 'patch-h100', 'patch-h500', 'patch-heimkehr', 'patch-heli', 'patch-kreuz', 'patch-owl', 'patch-rescue',
  'patch-rotte', 'patch-school', 'patch-shark', 'patch-squadron', 'patch-staff', 'patch-tank', 'patch-verbund', 'patch-wing', 'patch-wingman']);
export const lookUrl = name => new URL(`../look/${EN && LETTERED.has(name) ? 'en/' : ''}${name}.webp`, import.meta.url).pathname;

/** Sprache umstellen: speichern und die Seite neu laden */
export async function setLanguage(lang) {
  const r = await fetch('/api/lang', { method: 'PUT', body: lang, headers: { 'X-Logbuch': '1' } });
  if (!r.ok) throw new Error((await r.json().catch(() => ({}))).error || `Fehler ${r.status}`);
  location.reload();
}

if (globalThis.document) {   // der Worker, der die Wappen stickt, hat keine Seite
  document.documentElement.lang = LANG;
  for (const el of document.querySelectorAll('[data-tr]')) el.textContent = tr(el.textContent);
}
