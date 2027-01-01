// Gemeinsame Motive und Emailfarben der eigenen Entwürfe (Motivfeld etwa -20..20).
import { planform } from './symbols.js';
import { circle, mirrorX } from './forge.js';

import { at as at_ } from './forge.js';
export const put = (inner, x = 0, y = 0, s = 1, rot = 0) => at_(inner, x, y, s, rot);
export const holes = (pts, r) => `<g fill="var(--cut)" stroke="none">${pts.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="${r}"/>`).join('')}</g>`;
export const cut = (d, w = .8) => `<path d="${d}" fill="none" stroke="var(--cut)" stroke-width="${w}" stroke-linecap="round"/>`;

export const NAVY = '#16294f', RED = '#9c1f2b', BLACK = '#15171b', FOREST = '#2c4a2f', MIDNIGHT = '#171a3c', SKY = '#3a7fb5', TEAL = '#1f5f63', ORANGE = '#c65f1d', WHITE = '#eeece2';

// Kampfpanzer: flacher Keilturm, langes Rohr mit Rauchabsauger, Kettenschürzen
export const TANK = `<path d="M7-5.600h20v2H7z"/><path d="M14.500-6.400h4.500v3.600h-4.500z"/><path d="M25-6.200h2.500v3.200H25z"/><path d="M-9-10.500l1.500-1.500h4l1.500 1.500v2.500h-7z"/><path d="M-18 4h35.500c3 1 3 4 1 6l-3 3h-31c-4 0-6-5-2.500-9z"/>` + holes([[-13.500, 9], [-8.100, 9], [-2.700, 9], [2.700, 9], [8.100, 9], [13.500, 9]], 2) +
  `<path d="M-20-1H13.500l7.500 3.500-2 3.500h-39.500z"/><path d="M-15.500-8.500H3.500l7 4L6.500-.7H-13.500z"/>` + cut('M-12 2.500v3M-3 2.500v3M6 2.500v3M-19.500 2H20M-9.500-7.500v5.500M2.500-8L0-1.500', .8);
// Kampfhubschrauber von der Seite (Nase links): Tandemkanzel, Stummelflügel mit Raketenbehälter, Bugkanone
export const HELI = `<path d="M-22-12.300Q0-14.300 22-12.300v1.700Q0-12-22-10.600z"/><path d="M-1.700-12h3.400l1 4.500h-5.400z"/><path d="M-13 4l-1 2.800h-7v1.700h8.500l3-3z"/><path d="M-5 5l-1.500 4M16.500 0l.5 3" stroke="currentColor" stroke-width="1.600"/><circle cx="-6.500" cy="9.800" r="2.400"/><circle cx="17" cy="3.600" r="1.600"/>` +
  `<path d="M-19.500 2.500L-16-.5-11.500-4.200H-8L-4.500-8H5.500L9-4.800 18-4l2.200-6.500h3L21.500 0 10 1.800 5.500 5.800H-15.500L-19 4.800z"/><path d="M-3 1.200H7.500v3.800H-3L-4.500 3.100z"/><path d="M17.500-12l7 5.500M24.500-12l-7 5.500" stroke="currentColor" stroke-width="1.300"/>` +
  `<path d="M-15-.2L-11-3.200h3V-.2zM-6.800-3.800L-4-6.800H-.3v3.500h-6.500z" fill="var(--cut)" stroke="none"/>` + cut('M2-5.500h4.500M5 1.500v3.200M10-1.500h8', .8);
// Mehrzweckhubschrauber mit Kabine für Rettung und Transport
export const HELI_UTILITY = `<path d="M-22-12.300Q0-14.300 22-12.300v1.700Q0-12-22-10.600z"/><path d="M-1.700-12h3.400l1 4h-5.400z"/><path d="M-13 6v3M4 6v3M17.500 0v3" stroke="currentColor" stroke-width="1.600"/><circle cx="-13" cy="9.500" r="2.100"/><circle cx="4" cy="9.500" r="2.100"/><circle cx="17.500" cy="3.500" r="1.500"/>` +
  `<path d="M-19.500 2.500L-17.500-.8-13-6H-6.500L-5-8.800H5.500L9-5.200 18-4l2.200-6.500h3L21.500 0 10 2.200 6.500 7H-17L-19.500 5z"/><path d="M17.500-12l7 5.500M24.500-12l-7 5.500" stroke="currentColor" stroke-width="1.300"/><path d="M-16-.5L-12.300-4.500h2V-.5zM-7-3.800h4.500v3.300H-7zM-.5-3.800H4v3.300H-.5z" fill="var(--cut)" stroke="none"/>` + cut('M-8.500-4.500V6M5.500-4.500V6', .7);
// Turboprop-Transporter von der Seite (Nase rechts)
export const CARGO = `<path d="M21 1.500C20-1.500 17-4.600 12-5H-7L-14-4.200-20.500-14.500h-3.700L-22.500-1.500-9 5.500H15C19 5.500 22 4.500 21 1.500z"/><path d="M-25-3.800h9.500v1.900h-9.500z"/><path d="M-9-7.200L8-6.600v1.700H-9z"/><path d="M-2.500-5.200H6.500L8-3.500 6.500-1.800H-.5z"/><path d="M8.200-9.500h1.500v12H8.200z"/><path d="M14-3.300h3l2 2.500h-5z" fill="var(--cut)" stroke="none"/>` + cut('M-8 2.500H18M-7-1v2M-11-1v2', .7);
export const OWL = mirrorX(`<path d="M6-8C12-15 21-16 28-21c1 7-1 13-5 16 1 3-2 7-6 8 0 4-5 7-10 7z"/>` + cut('M9-7C15-11 22-13 26-17M9-3c6-2 11-4 14-7M9 1c4-1 7-2 9-4', .7)) +
  `<path d="M0-15c3 0 5-2 8.500-4.500C8-15 9-12 8-9c2.500 8 1 19-8 25-9-6-10.500-17-8-25-1-3 0-6-.5-10.500C-5-17-3-15 0-15z"/>` + `<g fill="var(--cut)" stroke="none"><circle cx="-3.700" cy="-9.500" r="3"/><circle cx="3.700" cy="-9.500" r="3"/><path d="M-1.200-7h2.400L0-3z"/></g><circle cx="-3.700" cy="-9.500" r="1.200" stroke="none"/><circle cx="3.700" cy="-9.500" r="1.200" stroke="none"/>` + cut('M-4-1q1.300 2 2.700 0t2.600 0 2.700 0M-5 3q1.300 2 2.600 0t2.400 0 2.400 0 2.600 0M-3.500 7q1.200 2 2.300 0t2.400 0 2.300 0', .7);
export const BOMB = `<path d="M0 21c-4.500-3.500-6-8-6-13 0-6 2-10 3.200-14h5.600C4 2 6 2 6 8c0 5-1.500 9.500-6 13z"/><path d="M-7-19l3.500 4h7L7-19v10l-3.500 3h-7L-7-9z"/><path d="M-1-20h2v14h-2z"/>` + cut('M-5.200 3q5.200 2 10.400 0M-5.800 11q5.800 2 11.600 0');
export const ANCHOR = `<path d="M-1.900-17h3.800V14h-3.800z"/><path d="M-9-11.500h18v3.300H-9z"/><circle cy="-20" r="3.600" fill="none" stroke="currentColor" stroke-width="2.200"/><path d="M0 21C-10 20-17 13-18 4l-3 2 1-10 8 6-3 1c1 6 5 10.500 11 12h8c6-1.500 10-6 11-12l-3-1 8-6 1 10-3-2c-1 9-8 16-18 17z"/>`;
export const HELMET = `<path d="M-9-11C-3-22 13-20 17-6c1 5 1 9 0 13l-4.500-1.500C14-3 9-12-1-12c-3 0-5 .5-7 2.500z" fill="#a3182f"/>` + cut('M-3-17l1.500 5M3-18.500l0 6.500M9-16.500L6.500-11M13.500-12L10-7.500M16.500-5L12-3M17.500 2l-5-.500', .7) +
  '<path d="M-10 1C-13-8-6-12 0-12 8-12 12-5 11 3l4 6-6-1.500L6 4H0l-2 4 2 9c-4 1-8 0-9.500-4L-11 7z"/>' + cut('M-10.500 1C-5-1 4-1 11 2M-7 5h5', .8);
export const propPlane = put(planform('prop'), 0, 0, .19);
export const oakCross = 'M-4.500-7C-5.500-17-8-27-14-35L0-31 14-35C8-27 5.500-17 4.500-7z';
