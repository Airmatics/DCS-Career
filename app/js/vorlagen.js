// Fertige Entwürfe zum Weiterbauen. Die Bilder dazu liegen fertig gestickt in look\teil\vorlage-*.webp.
// Wer hier etwas ändert, muss auch das Bild neu sticken.
import { tr } from './sprache.js';

const m = (motiv, x, y, s, o = {}) => ({ motiv, x, y, s, r: 0, vorn: false, flip: false, paar: false, farbe: '', ...o });
const t = (text, x, y, s, bogen = 0, o = {}) => ({ text, x, y, s, r: 0, vorn: false, bogen, hinter: 'ohne', farbe: '#dfc673', band: '#17191b', kante: '#b08a3a', ...o });

export const VORLAGEN = {
  jaeger: [tr('Jagdstaffel'), { form: 'rund', muster: 'strahlen', feld: 'ring', saum: 'kettel', grund: '#274f7c', zweit: '#5f8fb3', feldfarbe: '#141d2b', rand: '#b08a3a', teile: [
    m('oben-zweistrahler', 0, -4, 1.06), t('FIGHTER SQUADRON', 0, -197, 1, 46), t('FIRST TO FIGHT', 0, 197, 1, -46), m('stern', -197, 0, .13, { paar: true }),
  ] }],
  nacht: [tr('Nachtjäger'), { form: 'schild', muster: 'sterne', feld: 'oben', saum: 'kettel', grund: '#1b2740', zweit: '#e3d39a', feldfarbe: '#0f1622', rand: '#8e989c', teile: [
    m('vollmond', 0, 2, 1.02), m('eule', 0, 26, 1.42), t('NIGHT HUNTERS', 0, -192, 1.16, 0, { farbe: '#d5dadc' }),
  ] }],
  marine: [tr('Marineflieger'), { form: 'wappen', muster: 'wellen', feld: 'oben', saum: 'kettel', grund: '#7fa3b8', zweit: '#1f4a6e', feldfarbe: '#16283d', rand: '#c0983f', teile: [
    m('traeger', 0, 62, 1.45), m('oben-jaeger', -96, -58, .42, { r: 34 }), m('oben-jaeger', -20, -84, .42, { r: 34 }), t('STRIKE FIGHTERS', 0, -174, 1.08),
  ] }],
  heli: [tr('Hubschrauber|Vorlage'), { form: 'sechseck', muster: 'horizont', feld: 'unten', saum: 'kettel', grund: '#c08550', zweit: '#2f3a2c', feldfarbe: '#1d221b', rand: '#17191b', teile: [
    m('sonne', 78, -92, .5), m('heli', -4, -10, 1.62), t('GUNSHIPS', 0, 181, 1.16, 0, { farbe: '#e0a24a' }),
  ] }],
  kobra: [tr('Kobra'), { form: 'delta', muster: 'sonne', feld: 'oben', saum: 'kettel', grund: '#1b1c1f', zweit: '#8e1f1c', feldfarbe: '#121315', rand: '#c0983f', teile: [
    m('kobra', 0, 22, 1.02), t('STRIKE FIRST', 0, -162, 1.24),
  ] }],
  propeller: [tr('Propellerzeit'), { form: 'rund', muster: 'gestickt', feld: 'beide', saum: 'kettel', grund: '#7fb0d0', zweit: '#4f708c', feldfarbe: '#3a2c22', rand: '#8a6a3a', teile: [
    m('wolke', -112, 62, .62), m('wolke', 118, -84, .5, { flip: true }), m('propeller', 6, 0, 1.22), t('WARBIRDS', 0, -194, 1.16, 46, { farbe: '#e9dcb4' }), t('1944', 0, 194, 1.16, -46, { farbe: '#e9dcb4' }),
  ] }],
  gedaempft: [tr('Schädel, gedämpft'), { form: 'tafel', muster: 'tarn', feld: 'beide', saum: 'kettel', grund: '#5d6244', zweit: '#4a3322', feldfarbe: '#6b6f4c', rand: '#23271a', teile: [
    m('schwerter', 0, 4, 1.06, { farbe: '#23271a' }), m('totenkopf', 0, 0, .84, { farbe: '#8b8a68' }), t('NO MERCY', 0, -175, 1.4, 0, { farbe: '#171a11' }), t('DEATH FROM ABOVE', 0, 175, .9, 0, { farbe: '#171a11' }),
  ] }],
  name: [tr('Namensschild'), { form: 'rechteck', muster: 'stoff', feld: 'linie', saum: 'kettel', grund: '#22344f', zweit: '#852d25', feldfarbe: '#141d2b', rand: '#b08a3a', teile: [
    m('pilotenschwinge', 0, -66, 1.62), { ...t('MAVERICK', 0, 38, 1.9), ruf: true }, t('FIGHTER PILOT', 0, 104, .8, 0, { farbe: '#c9ccc6' }),
  ] }],
};
