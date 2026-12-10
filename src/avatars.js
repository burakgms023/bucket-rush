// 10 player avatars (inline SVG, no image files) + country flags for the profile and the leaderboards.
import { lang } from './i18n.js';

// hair: short | afro | bun | mohawk | cap | band | long | bald | braids | ball (mascot)
export const AVATARS = [
  { id: 'a1', bg: '#ff6a1a', skin: '#f1c7a3', hair: '#3b2414', style: 'short', shirt: '#1f4e9c', num: 7 },
  { id: 'a2', bg: '#2a7de1', skin: '#7a4a2c', hair: '#1d120b', style: 'afro', shirt: '#ffb03a', num: 23 },
  { id: 'a3', bg: '#e04a6a', skin: '#d9a47a', hair: '#6b4423', style: 'bun', shirt: '#ffffff', num: 11 },
  { id: 'a4', bg: '#1f9e5a', skin: '#a8704a', hair: '#0e0e10', style: 'mohawk', shirt: '#d33a2a', num: 3 },
  { id: 'a5', bg: '#8a3fd1', skin: '#f1c7a3', hair: '#c9a25a', style: 'cap', cap: '#ff6a1a', shirt: '#2b2e35', num: 30 },
  { id: 'a6', bg: '#ffc531', skin: '#5a3522', hair: '#1d120b', style: 'band', band: '#ffffff', shirt: '#7a1f3d', num: 0 },
  { id: 'a7', bg: '#0f7a6c', skin: '#f1c7a3', hair: '#c9a25a', style: 'long', shirt: '#e8b923', num: 14 },
  { id: 'a8', bg: '#b3261e', skin: '#d9a47a', hair: '#3b2414', style: 'bald', beard: true, shirt: '#ffffff', num: 33 },
  { id: 'a9', bg: '#24527a', skin: '#7a4a2c', hair: '#1d120b', style: 'braids', shirt: '#ff2e88', num: 8 },
  { id: 'a10', bg: '#1c0f08', style: 'ball' },
];
export const avatarById = id => AVATARS.find(a => a.id === id) || AVATARS[0];

export function avatarSVG(id) {
  const a = avatarById(id), parts = [];
  parts.push(`<circle cx="32" cy="32" r="32" fill="${a.bg}"/>`);
  if (a.style === 'ball') {
    parts.push(`<circle cx="32" cy="33" r="21" fill="#e46a22"/><path d="M11 33h42M32 12v42M17 18c8 8 8 22 0 30M47 18c-8 8-8 22 0 30" fill="none" stroke="#24110a" stroke-width="2"/>`,
      `<circle cx="25" cy="30" r="4.5" fill="#fff"/><circle cx="39" cy="30" r="4.5" fill="#fff"/><circle cx="26" cy="31" r="2.2" fill="#1a1210"/><circle cx="40" cy="31" r="2.2" fill="#1a1210"/>`,
      `<path d="M25 40q7 6 14 0" fill="none" stroke="#1a1210" stroke-width="2.4" stroke-linecap="round"/><path d="M13 22l10-6M51 22l-10-6" stroke="#ffffff" stroke-width="3" stroke-linecap="round"/>`);
    return wrap(parts);
  }
  const H = a.hair, S = a.skin;
  // behind the head
  if (a.style === 'afro') parts.push(`<circle cx="32" cy="24" r="17" fill="${H}"/>`);
  if (a.style === 'long') parts.push(`<path d="M17 28c0-12 7-17 15-17s15 5 15 17v16H17z" fill="${H}"/>`);
  if (a.style === 'braids') parts.push(`<path d="M18 30v14M21 32v14M43 32v14M46 30v14" stroke="${H}" stroke-width="3.2" stroke-linecap="round"/>`);
  // jersey + neck
  parts.push(`<path d="M8 64c2-11 11-17 24-17s22 6 24 17z" fill="${a.shirt}"/><path d="M24 48c2 4 14 4 16 0" fill="none" stroke="${shadeHex(a.shirt)}" stroke-width="2.4"/>`,
    `<text x="32" y="62" text-anchor="middle" font-family="Bungee,Rubik,sans-serif" font-size="9" fill="${shadeHex(a.shirt)}">${a.num}</text>`,
    `<rect x="28" y="38" width="8" height="9" rx="3" fill="${S}"/>`);
  // head + ears
  parts.push(`<circle cx="19.5" cy="29" r="3" fill="${S}"/><circle cx="44.5" cy="29" r="3" fill="${S}"/><circle cx="32" cy="28" r="13" fill="${S}"/>`);
  // hair / headwear in front
  const top = `<path d="M19 27a13 13 0 0 1 26 0c-3-5-8-7-13-7s-10 2-13 7z" fill="${H}"/>`;
  if (a.style === 'short' || a.style === 'band' || a.style === 'braids') parts.push(top);
  if (a.style === 'long') parts.push(`<path d="M19 27a13 13 0 0 1 26 0c-6-2-10-6-12-9-2 4-8 7-14 9z" fill="${H}"/>`);
  if (a.style === 'afro') parts.push(`<path d="M19.5 25c1-8 6-12 12.5-12s11.5 4 12.5 12c-4-3-8-4-12.5-4s-8.5 1-12.5 4z" fill="${H}"/>`);
  if (a.style === 'bun') parts.push(top, `<circle cx="32" cy="12" r="5.5" fill="${H}"/>`);
  if (a.style === 'mohawk') parts.push(`<path d="M28.5 10h7l1.5 12h-10z" fill="${H}"/>`);
  if (a.style === 'cap') parts.push(`<path d="M18.5 26a13.5 13.5 0 0 1 27 0z" fill="${a.cap}"/><path d="M30 25h22a3 3 0 0 1-3 4H30z" fill="${shadeHex(a.cap)}"/><circle cx="32" cy="14.5" r="1.6" fill="${shadeHex(a.cap)}"/>`);
  if (a.style === 'band') parts.push(`<rect x="18.6" y="21.5" width="26.8" height="4.5" rx="2" fill="${a.band}"/>`);
  if (a.beard) parts.push(`<path d="M20 30c1 9 6 12 12 12s11-3 12-12c-3 4-7 5-12 5s-9-1-12-5z" fill="${H}"/>`);
  // face
  parts.push(`<circle cx="27" cy="29.5" r="1.7" fill="#1a1210"/><circle cx="37" cy="29.5" r="1.7" fill="#1a1210"/>`,
    `<path d="M24.5 26c1.5-1 3.5-1 5 0M34.5 26c1.5-1 3.5-1 5 0" stroke="#1a1210" stroke-width="1.2" stroke-linecap="round" fill="none" opacity=".55"/>`,
    `<path d="M27.5 34.5q4.5 3.5 9 0" fill="none" stroke="#5a2a1a" stroke-width="1.8" stroke-linecap="round"/>`);
  return wrap(parts);
}
const wrap = p => `<svg viewBox="0 0 64 64" class="avs" aria-hidden="true"><defs><clipPath id="avc"><circle cx="32" cy="32" r="32"/></clipPath></defs><g clip-path="url(#avc)">${p.join('')}</g></svg>`;
function shadeHex(h) { const n = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), lum = n[0] * .3 + n[1] * .59 + n[2] * .11; return lum > 150 ? '#1c0f08' : '#ffffff' }

// ---------- countries ----------
const CODES = 'TR US GB DE FR ES IT NL BE PT GR AZ CY AL BA BG HR RS RO HU PL CZ SK SI AT CH DK SE NO FI IS IE EE LV LT UA BY RU MD GE AM KZ UZ TM KG TJ MN CN JP KR TW HK SG MY TH VN PH ID IN PK BD LK NP AF IR IQ SY LB JO IL PS SA AE QA KW BH OM YE EG LY TN DZ MA SD NG GH CI SN CM KE ET TZ UG RW ZA AO MZ ZW ZM CA MX GT CU DO PR JM PA CR CO VE EC PE BO CL AR UY PY BR AU NZ XK MK ME LU MT MC';
export const COUNTRIES = CODES.split(' ');
export const flag = cc => (cc && /^[A-Z]{2}$/.test(cc) ? String.fromCodePoint(...[...cc].map(c => 0x1F1E6 + c.charCodeAt(0) - 65)) : '');
let DN = null;
export function countryName(cc) {
  try { DN = DN && DN.l === lang ? DN : Object.assign(new Intl.DisplayNames([lang], { type: 'region' }), { l: lang }); return DN.of(cc) || cc } catch (e) { return cc }
}
// best guess from the phone: region of the locale (tr-TR -> TR), else the time zone
export function guessCountry() {
  for (const l of navigator.languages || [navigator.language || '']) { const m = /[-_]([A-Za-z]{2})\b/.exec(l); if (m && COUNTRIES.includes(m[1].toUpperCase())) return m[1].toUpperCase() }
  try { if (/Istanbul/.test(Intl.DateTimeFormat().resolvedOptions().timeZone)) return 'TR' } catch (e) { }
  return (navigator.language || '').toLowerCase().startsWith('tr') ? 'TR' : '';
}
