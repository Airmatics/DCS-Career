// Fertige Pilotenbilder zur Auswahl im Profil: look\portrait-….webp. Gespeichert wird nur "portrait:Kennung".
import { lookUrl, tr } from './sprache.js';

export const PORTRAITS = {
  wk1: tr('Flieger im Ersten Weltkrieg'), dreissiger: tr('Fliegerin der 1930er-Jahre'), wk2: tr('Jagdflieger im Zweiten Weltkrieg'), sabre: tr('Pilot mit F-86 Sabre'),
  sechziger: tr('Jetpilot der 1960er-Jahre'), phantom: tr('Pilot mit F-4 Phantom II'), tomcat: tr('Pilotin mit F-14 Tomcat'), heute: tr('Jetpilotin von heute'),
};
const PREFIX = 'portrait:';
export const portraitId = id => PREFIX + id;
/** Ist das gespeicherte Bild eines der fertigen? */
export const isPortrait = photo => typeof photo === 'string' && photo.startsWith(PREFIX) && Object.hasOwn(PORTRAITS, photo.slice(PREFIX.length));
export const portraitUrl = photo => (isPortrait(photo) ? lookUrl(`portrait-${photo.slice(PREFIX.length)}`) : null);
