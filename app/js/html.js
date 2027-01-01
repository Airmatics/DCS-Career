// Kleine Helfer für die Oberfläche
import { EN, template } from './sprache.js';

export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

// html`...` maskiert alle eingesetzten Werte, nur raw(...) und verschachteltes html`...` nicht.
class Raw { constructor(s) { this.s = s; } toString() { return this.s; } }
export const raw = s => new Raw(s);
const esc = v => String(v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const put = v => (v === null || v === undefined || v === false ? '' : v instanceof Raw ? v.s : Array.isArray(v) ? v.map(put).join('') : esc(v));
export const html = EN ? (parts, ...vals) => raw(template(parts).map((x, i) => (i % 2 ? put(vals[x]) : x)).join('')) : (parts, ...vals) => raw(parts.reduce((out, p, i) => out + put(vals[i - 1]) + p));

/** Datei in den Downloads-Ordner legen */
export function download(blob, name) {
  const url = URL.createObjectURL(blob);
  Object.assign(document.createElement('a'), { href: url, download: name }).click();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}
