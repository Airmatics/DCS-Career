// Bandfarben. Die Zahlen in `ribbon` sind Streifenbreiten; bei den US-Orden in 1/64 Zoll nach den
// offiziellen Maßen, soweit sie veröffentlicht sind (88 = volle Bandbreite von 1 3/8 Zoll).
export const C = {
  white: '#f3f0e6', ultra: '#27408f', red: '#b3202e', scarlet: '#c4202c', crimson: '#9d1c33', brittany: '#6ea6d4', orange: '#e79a26',
  purple: '#5b2784', green: '#2c7a47', bluebird: '#5b97cb', yellow: '#e8b931', black: '#1a1b1d', gold: '#d7a72c', brown: '#6b4a2c',
  chamois: '#c9a873', flag: '#1f2f63', silver: '#cfd2d3', nato: '#22509c',
};
/** Spiegelt die linke Hälfte; der letzte Streifen liegt in der Mitte */
export const mirror = (...half) => [...half, ...half.slice(0, -1).reverse()];
