// Bilder für die Piloten-Akte: Patches, Rahmen und Hintergründe liegen fertig gerendert in app\look.
// Eigene Bilder: einfach die Datei mit gleichem Namen ersetzen (Rahmen mit durchsichtiger Mitte).
import { lookUrl as url } from './sprache.js';

// Farbe des schmalen Rands um das kleine Bild in der Seitenleiste
const FRAME_COLOR = {
  steel: '#9aa6ae', bronze: '#c98a4b', silver: '#d3dade', gold: '#e8b545', laurel: '#f0c65c', general: '#e8b545', hazard: '#e9b52d',
  invasion: '#eeece2', night: '#6d78c9', camo: '#8a8f5e', rope: '#d9bd84', ice: '#a9dcf0', ace: '#c43a45', honor: '#7fb2dd', coins: '#d2a15f',
};
export const frameColor = id => FRAME_COLOR[id];
export const patch = id => `<img class="patch" src="${url(`patch-${id}`)}" alt="" draggable="false">`;
export const frame = id => `<img class="frame" src="${url(`frame-${id}`)}" alt="" draggable="false">`;
export const back = id => `<img class="scene" src="${url(`back-${id}`)}" alt="" draggable="false">`;
