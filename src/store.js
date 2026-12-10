// Player profile, economy and progression: coins, shop, daily login, missions, achievements, career, weekly league.
import { BALLS, SCENES, TRAILS, HOOPS, CAREER, MISSION_POOL, ACHIEVEMENTS, LOGIN_REWARDS, LEAGUES, WEEKLY_RULES, AD_LIMITS, TEST_MODE, TEST_COINS } from './content.js';
import { t, L } from './i18n.js';

const KEY = 'swish60.v2';
const listeners = [];
export const onChange = fn => listeners.push(fn);
const changed = () => { save(); listeners.forEach(f => f(P)) };

const fresh = () => ({
  v: 2, name: '', avatar: '', country: null, coins: 0, xp: 0, diff: 'easy',
  owned: { balls: ['classic'], scenes: ['gym'], trails: ['none'], hoops: ['classic'] },
  eq: { ball: 'classic', scene: 'gym', trail: 'none', hoop: 'classic' },
  best: { easy: 0, medium: 0, hard: 0, sudden: 0, money: 0, overtime: 0 },
  weekly: { week: '', best: 0, claimed: '' , lastWeek: '', lastBest: 0 },
  career: {},
  stats: { makes: 0, swish: 0, threes: 0, games: 0, bestStreak: 0, bestScore: 0, stars: 0, careerDone: 0, loginStreak: 0 },
  ach: {},
  daily: { date: '', missions: [], v: 2, prev: [] },
  allstar: '', // date of today's All Star try
  login: { last: '', day: -1, claimed: '' },
  ads: { date: '', free: 0 },
  settings: { sound: true, haptics: true, voice: true, notif: true, news: true },
  lastPlay: '', // date of the last finished game (no reminder that evening)
});

export let P = fresh();
try {
  const raw = JSON.parse(localStorage.getItem(KEY) || 'null');
  if (raw) P = deepMerge(fresh(), raw);
  else {
    // migrate the first prototype's save (name, xp, records, equipped items)
    const old = JSON.parse(localStorage.getItem('swish60') || 'null');
    if (old) { P.name = old.name || ''; P.xp = old.xp || 0; P.diff = old.diff || 'easy'; Object.assign(P.best, old.best || {}); P.coins += Math.round((old.xp || 0) / 2) }
  }
} catch (e) { /* storage unavailable: play with a fresh profile */ }
if (TEST_MODE && P.coins < TEST_COINS) P.coins = TEST_COINS;
function deepMerge(a, b) { for (const k in b) { if (b[k] && typeof b[k] === 'object' && !Array.isArray(b[k]) && a[k] && typeof a[k] === 'object') deepMerge(a[k], b[k]); else a[k] = b[k] } return a }
export function save() { try { localStorage.setItem(KEY, JSON.stringify(P)) } catch (e) { /* ignore */ } }

// ---------- dates ----------
const pad = n => String(n).padStart(2, '0');
export const today = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const yesterday = () => { const d = new Date(); d.setDate(d.getDate() - 1); return today(d) };
export function isoWeek(d = new Date()) {
  const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())); const day = t.getUTCDay() || 7;
  t.setUTCDate(t.getUTCDate() + 4 - day); const y0 = new Date(Date.UTC(t.getUTCFullYear(), 0, 1));
  return { key: `${t.getUTCFullYear()}-W${pad(Math.ceil(((t - y0) / 864e5 + 1) / 7))}`, n: Math.ceil(((t - y0) / 864e5 + 1) / 7) };
}
export function weekEndsIn() { const d = new Date(), e = new Date(d); e.setDate(d.getDate() + ((8 - (d.getDay() || 7)) % 7 || 7)); e.setHours(0, 0, 0, 0); return e - d }
export const weeklyRules = () => WEEKLY_RULES[isoWeek().n % WEEKLY_RULES.length];

// ---------- levels ----------
export const lvlOf = xp => Math.floor(Math.sqrt(xp / 30)) + 1;
export const xpFor = l => 30 * (l - 1) * (l - 1);

// ---------- daily rollover: missions, login streak, ad cap, weekly league ----------
function hash(s) { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0 }
// mulberry32: small seeded random generator (the plain FNV hash repeated the same missions on nearby dates)
function prng(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 } }
export function rollDaily() {
  const d = today();
  if (P.daily.date !== d || P.daily.v !== 2) {
    // different missions every day: seeded shuffle, yesterday's three are skipped, targets vary ±25 %
    const tier = lvlOf(P.xp) < 5 ? 0 : lvlOf(P.xp) < 12 ? 1 : 2, rnd = prng(hash(d + '|' + (P.name || '')));
    const prev = P.daily.date ? P.daily.missions.map(m => m.id) : [];
    const pool = MISSION_POOL.filter(m => !prev.includes(m.id)).map(m => [rnd(), m]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
    const picks = [], evs = new Set();
    for (const m of pool) { if (picks.length === 3) break; const g = m.grp || m.ev; if (evs.has(g)) continue; picks.push(m); evs.add(g) }
    P.daily = { date: d, v: 2, missions: picks.map(m => { const k = .75 + rnd() * .5, n = Math.max(2, Math.round(m.n[tier] * k)); return { id: m.id, n, p: 0, claimed: false, coins: Math.round(m.coins * (.8 + k * .3) / 5) * 5 } }) };
  }
  if (P.login.last !== d) {
    P.stats.loginStreak = P.login.last === yesterday() ? P.stats.loginStreak + 1 : 1;
    P.login.day = P.login.last === yesterday() ? (P.login.day + 1) % 7 : 0;
    P.login.last = d;
  }
  if (P.ads.date !== d) P.ads = { date: d, free: 0 };
  const wk = isoWeek().key;
  if (P.weekly.week !== wk) { P.weekly.lastWeek = P.weekly.week; P.weekly.lastBest = P.weekly.best; P.weekly.week = wk; P.weekly.best = 0 }
  checkAch(); changed();
}
export const loginPending = () => P.login.claimed !== today();
export function claimLogin(mult = 1) {
  if (!loginPending()) return 0;
  const c = LOGIN_REWARDS[P.login.day] * mult; P.coins += c; P.login.claimed = today(); changed(); return c;
}

// ---------- events -> missions + stats + achievements ----------
export function track(ev, val = 1) {
  const s = P.stats, done = [];
  if (ev === 'game') P.lastPlay = today();
  if (ev === 'make') s.makes++;
  if (ev === 'swish') s.swish++;
  if (ev === 'three') s.threes++;
  if (ev === 'game') s.games++;
  if (ev === 'streak') s.bestStreak = Math.max(s.bestStreak, val);
  if (ev === 'score') s.bestScore = Math.max(s.bestScore, val);
  for (const m of P.daily.missions) {
    const def = MISSION_POOL.find(x => x.id === m.id); if (!def || def.ev !== ev || m.p >= m.n) continue;
    m.p = def.max ? Math.max(m.p, val) : m.p + val; if (m.p >= m.n) { m.p = m.n; done.push(L(def.text)(m.n)) }
  }
  done.push(...checkAch());
  save(); return done;
}
function checkAch() {
  const out = [];
  for (const a of ACHIEVEMENTS) if (!P.ach[a.id] && (P.stats[a.stat] || 0) >= a.n) { P.ach[a.id] = 'done'; out.push(t('ach', L(a.name))) }
  return out;
}
export function claimMission(i) { const m = P.daily.missions[i]; if (!m || m.claimed || m.p < m.n) return 0; const c = m.coins || MISSION_POOL.find(x => x.id === m.id).coins; m.claimed = true; P.coins += c; changed(); return c }
export function claimAch(id) { if (P.ach[id] !== 'done') return 0; const c = ACHIEVEMENTS.find(a => a.id === id).coins; P.ach[id] = 'claimed'; P.coins += c; changed(); return c }
export const pendingCount = () => (loginPending() ? 1 : 0) + P.daily.missions.filter(m => !m.claimed && m.p >= m.n).length + Object.values(P.ach).filter(v => v === 'done').length + (leagueRewardPending() ? 1 : 0);

// ---------- shop ----------
const CAT = { balls: BALLS, scenes: SCENES, trails: TRAILS, hoops: HOOPS };
const EQ = { balls: 'ball', scenes: 'scene', trails: 'trail', hoops: 'hoop' };
export const careerUnlocked = item => !!item.career && (TEST_MODE || P.stats.careerDone >= item.career);
export const owns = (kind, id) => (P.owned[kind] || (P.owned[kind] = [CAT[kind][0].id])).includes(id) || careerUnlocked(CAT[kind].find(x => x.id === id) || {});
export function buy(kind, id) {
  const it = CAT[kind].find(x => x.id === id); if (!it || owns(kind, id) || it.career || P.coins < it.price) return false;
  P.coins -= it.price; P.owned[kind].push(id); P.eq[EQ[kind]] = id; changed(); return true;
}
export function equip(kind, id) { if (!owns(kind, id)) return false; P.eq[EQ[kind]] = id; changed(); return true }
export const eqBall = () => BALLS.find(b => b.id === P.eq.ball) || BALLS[0];
export const eqScene = () => SCENES.find(s => s.id === P.eq.scene) || SCENES[0];
export const eqHoop = () => HOOPS.find(h => h.id === P.eq.hoop) || HOOPS[0];
export const sceneById = id => SCENES.find(s => s.id === id) || SCENES[0];

// ---------- career ----------
export const careerStars = n => P.career[n] || 0;
export const careerOpen = n => n === 0 || careerStars(n - 1) > 0;
export function careerValue(lv, r) { return { score: r.score, makes: r.made, threes: r.threes, swish: r.swishes, streak: r.bestStreak }[lv.goal.type] }
export function careerResult(lv, r) {
  const v = careerValue(lv, r), stars = lv.goal.stars.filter(t => v >= t).length, prev = careerStars(lv.n);
  const gained = Math.max(0, stars - prev);
  if (stars > prev) P.career[lv.n] = stars;
  P.stats.stars = Object.values(P.career).reduce((a, b) => a + b, 0);
  P.stats.careerDone = CAREER.filter(l => careerStars(l.n) > 0).length;
  const coins = gained * 25 + (prev === 0 && stars > 0 && lv.boss ? 150 : 0);
  P.coins += coins;
  const done = gained ? track('star', gained) : checkAch();
  changed(); return { stars, prev, gained, coins, value: v, done };
}

// ---------- rewards after a game ----------
const MULT = { easy: .5, medium: .7, hard: .9, sudden: .8, money: 2, overtime: .7, weekly: .8, career: .6 };
export function gameReward(key, r) { return Math.round(r.score * (MULT[key] || .6)) + 5 }
export function addCoins(c) { P.coins += c; changed() }
export function addXp(x) { const l0 = lvlOf(P.xp); P.xp += x; changed(); return lvlOf(P.xp) > l0 }
export function setBest(key, score) { if (score > (P.best[key] || 0)) { P.best[key] = score; changed(); return true } return false }

// ---------- weekly league ----------
export const leagueOf = score => [...LEAGUES].reverse().find(l => score >= l.min);
export function setWeekly(score) { if (score > P.weekly.best) { P.weekly.best = score; changed(); return true } return false }
export const leagueRewardPending = () => P.weekly.lastWeek && P.weekly.lastBest > 0 && P.weekly.claimed !== P.weekly.lastWeek;
export function claimLeague() { if (!leagueRewardPending()) return 0; const c = leagueOf(P.weekly.lastBest).reward; P.coins += c; P.weekly.claimed = P.weekly.lastWeek; changed(); return c }

// ---------- rewarded ads cap ----------
export const freeCoinsLeft = () => AD_LIMITS.freeCoinsPerDay - P.ads.free;
export function useFreeCoins() { if (freeCoinsLeft() <= 0) return 0; P.ads.free++; P.coins += AD_LIMITS.freeCoins; changed(); return AD_LIMITS.freeCoins }
export function setName(n) { P.name = String(n).trim().slice(0, 16); save() }
export function setAvatar(id) { P.avatar = id; save() }
export function setCountry(cc) { P.country = cc || ''; save() }
// All Star: one try per calendar day, reset at local midnight
export const allstarDone = () => P.allstar === today();
export function markAllstar() { P.allstar = today(); save() }
export function msToMidnight() { const m = new Date(); m.setHours(24, 0, 0, 0); return m - new Date() }
export { changed };
