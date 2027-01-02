// Dienstgradabzeichen als Bilder: Schulterklappen, Ärmelstreifen und Kragenabzeichen nach den Vorbildern der Streitkräfte.
export const insigniaUrl = code => new URL(`../look/rank-${code}.webp`, import.meta.url).pathname;
export const insignia = code => `<img class="insignia" src="${insigniaUrl(code)}" alt="" draggable="false">`;
