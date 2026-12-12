// App shell: menus, modes, rewards and leaderboards wired to the engine and the player profile.
// fonts ship inside the app (work offline); latin + latin-ext covers Turkish letters
import '@fontsource/bungee/latin-400.css';
import '@fontsource/bungee/latin-ext-400.css';
import '@fontsource/barlow-condensed/latin-700-italic.css';
import '@fontsource/barlow-condensed/latin-ext-700-italic.css';
import '@fontsource/barlow-condensed/latin-800-italic.css';
import '@fontsource/barlow-condensed/latin-ext-800-italic.css';
import '@fontsource/rubik/latin-400.css';
import '@fontsource/rubik/latin-ext-400.css';
import '@fontsource/rubik/latin-600.css';
import '@fontsource/rubik/latin-ext-600.css';
import '@fontsource/rubik/latin-800.css';
import '@fontsource/rubik/latin-ext-800.css';
import gsap from 'gsap';
import * as E from './engine.js';
import * as St from './store.js';
import { P } from './store.js';
import { BALLS, SCENES, TRAILS, HOOPS, CAREER, TOURS_LIST, DIFF, GOAL_TEXT, LOGIN_REWARDS, MISSION_POOL, ACHIEVEMENTS, LEAGUES, AD_LIMITS, ALLSTAR_TIME } from './content.js';
import { initBackend, submitScore, topScores, backendKind, account, accountName, deleteServerData } from './backend/index.js';
import { initAds, showRewarded as rewarded, toggleTestAds, adPrivacyNeeded, showPrivacyOptions } from './ads.js';
import { scheduleDaily, wireNotifications } from './notify.js';
import { forceUpdate } from './update.js';
import { settings, sfx, haptic, snd, say, preloadVoice, preloadSfx } from './audio.js';
import { t, L, up, num, lang, langPref, setLang, applyStatic } from './i18n.js';
import { AVATARS, avatarSVG, flag, COUNTRIES, countryName, guessCountry } from './avatars.js';

const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const COIN = '<svg viewBox="0 0 24 24" class="ic"><circle cx="12" cy="12" r="10" fill="#ffc531"/><circle cx="12" cy="12" r="6.5" fill="none" stroke="#c98a00" stroke-width="2"/></svg>';
const STAR = on => `<svg viewBox="0 0 24 24"><path d="M12 2l3 6.5 7 .8-5.2 4.8 1.5 7L12 17.6 5.7 21l1.5-7L2 9.3l7-.8z" fill="${on ? '#ffc531' : '#00000033'}" stroke="${on ? '#c98a00' : 'none'}" stroke-width="1.2"/></svg>`;
const BOARDS = [
  { id: 'classic_easy', short: () => t('easy'), name: () => `${t('classic')} · ${t('easy')}`, best: () => P.best.easy },
  { id: 'classic_medium', short: () => t('medium'), name: () => `${t('classic')} · ${t('medium')}`, best: () => P.best.medium },
  { id: 'classic_hard', short: () => t('hard'), name: () => `${t('classic')} · ${t('hard')}`, best: () => P.best.hard },
  { id: 'sudden', name: () => t('sudden'), best: () => P.best.sudden },
  { id: 'money', short: () => 'All Star', name: () => t('money'), best: () => P.best.money },
  { id: 'overtime', name: () => t('overtime'), best: () => P.best.overtime || 0 },
  { id: 'week', name: () => t('thisWeekShort'), best: () => P.weekly.best },
];
const boardId = b => b === 'week' ? 'week_' + St.isoWeek().key : b;
const goalText = (type, n) => L(GOAL_TEXT[type])(n);
const myName = () => P.name || t('player');
const hm = ms => t('hm', Math.floor(ms / 36e5), Math.floor(ms / 6e4) % 60);

// ---------- small UI helpers ----------
function toast(msg) {
  const el = document.createElement('div'); el.className = 'toast'; el.textContent = msg; $('#toasts').append(el);
  if (!RM) gsap.fromTo(el, { y: -16, opacity: 0 }, { y: 0, opacity: 1, duration: .25 });
  setTimeout(() => { el.style.transition = 'opacity .3s'; el.style.opacity = 0; setTimeout(() => el.remove(), 300) }, 2600);
}
const toasts = list => list.forEach((m, i) => setTimeout(() => toast(m), i * 500));
function sheet(id, on = true) { const el = $('#s-' + id); el.classList.toggle('on', on); if (on && !RM) gsap.fromTo(el.firstElementChild, { y: 40, opacity: 0 }, { y: 0, opacity: 1, duration: .28, ease: 'power2.out' }) }
const closeSheets = () => $$('.sheet').forEach(s => s.classList.remove('on'));
function bump(el) { if (!RM) gsap.fromTo(el, { scale: 1.3 }, { scale: 1, duration: .35, ease: 'back.out(3)' }) }
async function showRewarded() { const ok = await rewarded(); if (!ok) toast(t('noAd')); return ok }
function coinFx(n) { if (n > 0) { sfx.coin(); haptic('success'); toast(t('plusCoins', n)); bump($('#coinBtn')) } }

// ---------- header + tabs ----------
function renderHeader() {
  const l = St.lvlOf(P.xp), a = St.xpFor(l), b = St.xpFor(l + 1);
  $('#lvBadge').textContent = l; $('#pName').textContent = myName(); $('#pFlag').textContent = flag(P.country);
  $('#pAv').innerHTML = avatarSVG(P.avatar);
  $('#xpFill').style.width = ((P.xp - a) / (b - a) * 100) + '%'; $('#coins').textContent = num(P.coins);
  const pend = St.pendingCount(); $('#missDot').hidden = !pend; $('#dailyBanner').hidden = !St.loginPending();
}
let view = 'play';
function showView(v) {
  view = v; $$('.tabbar button').forEach(b => b.classList.toggle('on', b.dataset.v === v)); $$('.view').forEach(s => s.classList.toggle('on', s.id === 'v-' + v));
  // full-screen tabs cover the whole menu (header included), so the bright court never shows through at the top
  $('#menu').classList.toggle('dim', v !== 'play');
  ({ play: renderPlay, missions: renderMissions, shop: renderShop, ranks: renderRanks })[v]();
}
$$('.tabbar button').forEach(b => b.onclick = () => { sfx.tap(); showView(b.dataset.v) });

// ---------- play tab ----------
function nextCareer() { const i = CAREER.findIndex(l => St.careerStars(l.n) === 0); return i < 0 ? CAREER.length - 1 : i }
function renderPlay() {
  const nx = CAREER[nextCareer()];
  $('#careerSub').textContent = t('careerSub', L(nx.tourName), nx.n + 1);
  $('#careerStars').textContent = t('starsOf', P.stats.stars); $('#careerFill').style.width = (P.stats.careerDone / 30 * 100) + '%';
  $$('#diffs button').forEach(b => b.classList.toggle('on', b.dataset.d === P.diff));
  $('#bestClassic').textContent = t('best', P.best[P.diff] || 0);
  $('#bestSudden').textContent = t('best', P.best.sudden); $('#bestMoney').textContent = t('best', P.best.money); $('#bestOver').textContent = t('best', P.best.overtime || 0);
  // All Star: once a day; after the try the card goes grey until midnight
  const used = St.allstarDone(); $('#mMoney').classList.toggle('used', used); $('#mMoney').setAttribute('aria-disabled', used); $('#moneyLock').hidden = !used;
  if (used) $('#moneyLock').textContent = t('moneyLocked', hm(St.msToMidnight()));
  const r = St.weeklyRules(), lg = St.leagueOf(P.weekly.best), nxt = LEAGUES[LEAGUES.indexOf(lg) + 1], ms = St.weekEndsIn();
  $('#weekRule').textContent = t('weekRule', L(r.name), P.weekly.best);
  $('#leagueTag').textContent = L(lg.name); $('#leagueTag').style.setProperty('--lc', lg.color);
  $('#leagueNext').textContent = nxt ? t('nextLeague', L(nxt.name), nxt.min) : t('topLeague');
  $('#weekEnds').textContent = t('weekEnds', Math.floor(ms / 864e5), Math.floor(ms / 36e5) % 24);
  idle();
}
function skins(scene) { return { scene: scene || St.eqScene(), ball: St.eqBall(), trail: P.eq.trail, hoop: St.eqHoop() } }
function idle() { E.setBanners(trophies()); E.setSkins(skins()); E.setIdle(DIFF[P.diff]) }
// The gym's pennants are the player's trophy wall: tours won, records, stars and this week's league.
function trophies() {
  const tr = [], dark = '#1c0f08';
  TOURS_LIST.forEach(x => { if (CAREER.filter(l => l.tour === x.id).every(l => St.careerStars(l.n) > 0)) tr.push({ v: String(x.id), l: up(t('tTour')), c: '#1f9e5a' }) });
  if (P.stats.stars) tr.push({ v: String(P.stats.stars), l: up(t('tStars')), c: '#e8b923', t: dark });
  [['easy', t('easy'), '#2f5fa0'], ['medium', t('medium'), '#e05a2b'], ['hard', t('hard'), '#b3261e'], ['sudden', t('tStreak'), '#8a3fd1'], ['money', 'ALL STAR', '#0f7a6c'], ['overtime', t('overtime'), '#1fa35c']]
    .forEach(([k, l, c]) => { if (P.best[k] > 0) tr.push({ v: String(P.best[k]), l: up(l), c }) });
  if (P.weekly.best > 0) { const lg = St.leagueOf(P.weekly.best); tr.push({ v: String(P.weekly.best), l: up(L(lg.name)), c: lg.color, t: dark }) }
  return tr;
}
$$('#diffs button').forEach(b => b.onclick = e => { e.stopPropagation(); P.diff = b.dataset.d; St.save(); sfx.tap(); renderPlay() });
$$('[data-mode]').forEach(el => el.onclick = e => { e.stopPropagation(); sfx.tap(); startMode(el.dataset.mode) });
$('#mCareer').onclick = () => { sfx.tap(); openCareer() };
// mode cards are tappable <article>s: make them reachable for keyboards and screen readers too
$$('[data-mode]:not(button), #mCareer, #mWeekly').forEach(el => { el.setAttribute('role', 'button'); el.tabIndex = 0; el.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); el.click() } }) });
$('#mWeekly').onclick = () => { sfx.tap(); openLeague() };
$('#dailyBanner').onclick = () => showView('missions');

// ---------- weekly league explainer ----------
function openLeague() {
  const r = St.weeklyRules(), cur = St.leagueOf(P.weekly.best), ms = St.weekEndsIn();
  $('#lgRule').textContent = t('leagueThis', L(r.name));
  $('#lgTable').innerHTML = [...LEAGUES].reverse().map(lg => `<li class="${lg === cur ? 'me' : ''}" style="--lc:${lg.color}"><span class="league">${esc(L(lg.name))}</span><span>${esc(t('leagueRow', lg.min, lg.reward))}</span>${lg === cur ? `<b>${esc(t('yourLeague'))}</b>` : ''}</li>`).join('');
  $('#lgHow').innerHTML = t('leagueHow').map(s => `<li>${esc(s)}</li>`).join('');
  $('#lgEnds').textContent = t('weekEnds', Math.floor(ms / 864e5), Math.floor(ms / 36e5) % 24);
  sheet('league');
}
$('#lgPlay').onclick = () => { sfx.tap(); startMode('weekly') };

// ---------- career map ----------
let tourSel = 1;
function openCareer() { tourSel = CAREER[nextCareer()].tour; renderCareer(); sheet('career') }
function renderCareer() {
  $('#tourTabs').innerHTML = TOURS_LIST.map(x => `<button data-t="${x.id}" class="${x.id === tourSel ? 'on' : ''}">${esc(L(x.short))}</button>`).join('');
  $$('#tourTabs button').forEach(b => b.onclick = () => { tourSel = +b.dataset.t; renderCareer() });
  const cur = nextCareer();
  $('#levels').innerHTML = CAREER.filter(l => l.tour === tourSel).map(l => {
    const s = St.careerStars(l.n), open = St.careerOpen(l.n);
    return `<button class="lv${l.boss ? ' boss' : ''}${open ? '' : ' lock'}${l.n === cur ? ' cur' : ''}" data-n="${l.n}" ${open ? '' : 'aria-disabled="true"'} aria-label="${esc(t('level', l.n + 1))}">${l.n + 1}<span class="st">${'★'.repeat(s)}${'☆'.repeat(3 - s)}</span></button>`;
  }).join('');
  $$('#levels .lv').forEach(b => b.onclick = () => { const n = +b.dataset.n; if (!St.careerOpen(n)) { sfx.error(); toast(t('beatPrev')); return } sfx.tap(); openLevel(n) });
}
let lvSel = 0;
function openLevel(n) {
  lvSel = n; const l = CAREER[n], g = l.goal;
  $('#lvTitle').textContent = (l.boss ? t('final') : '') + t('level', n + 1); $('#lvTour').textContent = L(l.tourName);
  $('#lvGoal').innerHTML = `${esc(goalText(g.type, g.stars[0]))}<div class="th"><span>★ ${g.stars[0]}</span><span>★★ ${g.stars[1]}</span><span>★★★ ${g.stars[2]}</span></div>`;
  const facts = [t('fSeconds', l.time), l.ax ? (l.vary ? t('fFastVary') : t('fMoves')) : t('fStill'), l.zone === 3 ? t('fOnlyThree') : t('fChoice'), t('fScene', L(St.sceneById(l.scene).name))];
  const rw = [...BALLS, ...SCENES].find(x => x.career === n + 1); if (rw) facts.push(t('fReward', L(rw.name)));
  $('#lvFacts').innerHTML = facts.map(f => `<li>${esc(f)}</li>`).join('');
  sheet('career', false); sheet('level');
}
$('#lvPlay').onclick = () => { closeSheets(); startMode('career', CAREER[lvSel]) };

// ---------- missions tab ----------
function renderMissions() {
  const d = P.login.day, pend = St.loginPending();
  $('#loginStreak').textContent = t('streakDays', P.stats.loginStreak);
  $('#cal').innerHTML = LOGIN_REWARDS.map((c, i) => `<div class="${i < d || (i === d && !pend) ? 'done' : ''}${i === d ? ' today' : ''}">${esc(t('day', i + 1))}<b>${c}</b></div>`).join('');
  $('#claimLogin').disabled = $('#claimLogin2').disabled = !pend;
  $('#claimLogin').textContent = pend ? t('claimCoins', LOGIN_REWARDS[d]) : t('comeTomorrow');
  const lp = St.leagueRewardPending(); $('#leagueCard').hidden = !lp;
  if (lp) { const lg = St.leagueOf(P.weekly.lastBest); $('#leagueText').textContent = t('leagueText', L(lg.name), P.weekly.lastBest, lg.reward) }
  $('#missReset').textContent = t('resetsIn', Math.ceil(St.msToMidnight() / 36e5));
  $('#missions').innerHTML = P.daily.missions.map((m, i) => {
    const def = MISSION_POOL.find(x => x.id === m.id); if (!def) return '';
    const done = m.p >= m.n, coins = m.coins || def.coins;
    return `<li class="${m.claimed ? 'claimed' : ''}"><div><div class="t">${esc(L(def.text)(m.n))}</div><div class="s">${m.p} / ${m.n} · ${esc(t('coinsN', coins))}</div></div>
      <button class="btn" data-m="${i}" ${done && !m.claimed ? '' : 'disabled'}>${esc(m.claimed ? t('claimed') : t('take'))}</button><div class="pb"><i style="width:${m.p / m.n * 100}%"></i></div></li>`;
  }).join('');
  $$('#missions [data-m]').forEach(b => b.onclick = () => { coinFx(St.claimMission(+b.dataset.m)); renderMissions() });
  const doneN = ACHIEVEMENTS.filter(a => P.ach[a.id]).length; $('#achCount').textContent = `${doneN}/${ACHIEVEMENTS.length}`;
  const order = a => P.ach[a.id] === 'done' ? 0 : !P.ach[a.id] ? 1 : 2;
  $('#achs').innerHTML = [...ACHIEVEMENTS].sort((a, b) => order(a) - order(b)).map(a => {
    const st = P.ach[a.id], v = Math.min(a.n, P.stats[a.stat] || 0);
    return `<li class="${st === 'claimed' ? 'claimed' : ''}"><div><div class="t">${esc(L(a.name))}</div><div class="s">${esc(L(a.text))} · ${esc(t('coinsN', a.coins))}</div></div>
      <button class="btn" data-a="${a.id}" ${st === 'done' ? '' : 'disabled'}>${esc(st === 'claimed' ? t('claimed') : t('take'))}</button><div class="pb"><i style="width:${v / a.n * 100}%"></i></div></li>`;
  }).join('');
  $$('#achs [data-a]').forEach(b => b.onclick = () => { coinFx(St.claimAch(b.dataset.a)); renderMissions() });
}
$('#claimLogin').onclick = () => { coinFx(St.claimLogin(1)); renderMissions() };
$('#claimLogin2').onclick = async () => { if (!St.loginPending()) return; if (await showRewarded()) { coinFx(St.claimLogin(2)); renderMissions() } };
$('#claimLeague').onclick = () => { coinFx(St.claimLeague()); renderMissions() };

// ---------- shop tab ----------
let shopKind = 'balls';
const CAT = { balls: BALLS, scenes: SCENES, trails: TRAILS, hoops: HOOPS }, EQK = { balls: 'ball', scenes: 'scene', trails: 'trail', hoops: 'hoop' };
const TRAIL_SW = {
  none: '#1a1f27', smoke: 'radial-gradient(circle,#eee,#888 60%,#3a2216)', fire: 'radial-gradient(circle,#ffe08a,#ff6a1a 45%,#a01d00)', stars: 'radial-gradient(circle,#fff 10%,#ffd23a 30%,#1b2a6b 60%)',
  rainbow: 'conic-gradient(red,orange,yellow,lime,cyan,blue,violet,red)', frost: 'radial-gradient(circle,#fff 10%,#bfefff 35%,#2a6fa8 75%)', hearts: 'radial-gradient(circle,#ffc0d6 15%,#ff5a8c 45%,#7a1f3d 80%)',
  toxic: 'radial-gradient(circle at 35% 35%,#e6ff9a 10%,#7ae02a 35%,#1d4a0a 75%)', confetti: 'conic-gradient(#ff6a1a 0 60deg,#ffd23a 0 120deg,#2a7de1 0 180deg,#e04a6a 0 240deg,#1fa35c 0 300deg,#fff 0)',
  lightning: 'linear-gradient(135deg,#0b1a3a 30%,#bff4ff 45%,#3fa0ff 55%,#0b1a3a 70%)', comet: 'radial-gradient(circle at 70% 30%,#fff 8%,#8cc8ff 25%,#2a3a8a 60%,#0b0620 85%)',
};
function hoopSwatch(h) {
  const glow = h.glow ? `filter="drop-shadow(0 0 3px ${h.glow})"` : '';
  return `<svg class="sw" viewBox="0 0 64 64" style="background:#1a1f27"><rect x="29" y="34" width="6" height="22" fill="${h.pole}"/><path d="M20 62l5-10h14l5 10z" fill="${h.base}"/>
    <rect x="12" y="6" width="40" height="26" rx="2" fill="#cfe6f7" fill-opacity=".55" stroke="${h.frame}" stroke-width="3"/><rect x="25" y="15" width="14" height="10" fill="none" stroke="${h.frame}" stroke-width="2"/>
    <path d="M22 33l3 13h14l3-13M26 33l2 13M32 33v13M38 33l-2 13" fill="none" stroke="${h.net}" stroke-width="1.4" ${h.chain ? 'stroke-dasharray="2 1"' : ''}/>
    <ellipse cx="32" cy="33" rx="11" ry="3" fill="none" stroke="${h.rim}" stroke-width="2.6" ${glow}/></svg>`;
}
function renderShop() {
  $$('#shopTabs button').forEach(b => b.classList.toggle('on', b.dataset.k === shopKind));
  const left = St.freeCoinsLeft(); $('#freeLeft').textContent = t('freeLeft', AD_LIMITS.freeCoins, left); $('#freeCoins').disabled = left <= 0;
  $('#shopGrid').innerHTML = CAT[shopKind].map(it => {
    const own = St.owns(shopKind, it.id), eq = P.eq[EQK[shopKind]] === it.id;
    const pic = shopKind === 'balls' ? '<canvas width="128" height="128"></canvas>'
      : shopKind === 'scenes' ? `<div class="sw" style="background:linear-gradient(${it.wall[0]},${it.wall[1]} 34%,${it.seats[0]} 34%,${it.seats[1]} 50%,${it.out3} 50%,${it.in3} 78%,${it.paint} 78%)"></div>`
      : shopKind === 'hoops' ? hoopSwatch(it) : `<div class="sw" style="background:${TRAIL_SW[it.id] || '#1a1f27'}"></div>`;
    const price = own ? `<div class="p own">${esc(eq ? t('equipped') : t('owned'))}</div>` : it.career ? `<div class="p own" style="color:var(--mut)">${esc(t('levelN', it.career))}</div>` : `<div class="p">${COIN}${num(it.price)}</div>`;
    return `<button class="item${eq ? ' eq' : ''}" data-id="${it.id}">${pic}<div class="n">${esc(L(it.name))}</div>${price}</button>`;
  }).join('');
  $$('#shopGrid .item').forEach(el => {
    const it = CAT[shopKind].find(x => x.id === el.dataset.id), c = el.querySelector('canvas');
    if (c) E.drawBall(c.getContext('2d'), 64, 64, it.glow ? 44 : 54, it, .5);
    el.onclick = () => {
      if (St.owns(shopKind, it.id)) { St.equip(shopKind, it.id); sfx.tap() }
      else if (it.career) { sfx.error(); toast(t('unlockAt', it.career)); return }
      else if (P.coins < it.price) { sfx.error(); toast(t('needCoins', num(it.price - P.coins))); return }
      else { St.buy(shopKind, it.id); sfx.win(); haptic('success'); toast(t('yours', L(it.name))) }
      idle(); renderShop();
    };
  });
}
$$('#shopTabs button').forEach(b => b.onclick = () => { shopKind = b.dataset.k; sfx.tap(); renderShop() });
$('#freeCoins').onclick = async () => { if (St.freeCoinsLeft() <= 0) return; if (await showRewarded()) { coinFx(St.useFreeCoins()); renderShop() } };
$('#coinBtn').onclick = () => showView('shop');

// ---------- ranks tab ----------
let boardSel = 'classic_easy';
const meRow = () => ({ avatar: P.avatar, country: P.country });
async function renderRanks() {
  $('#boardTabs').innerHTML = BOARDS.map(b => `<button data-b="${b.id}" class="${b.id === boardSel ? 'on' : ''}">${esc((b.short || b.name)())}</button>`).join('');
  $$('#boardTabs button').forEach(b => b.onclick = () => { boardSel = b.dataset.b; sfx.tap(); renderRanks() });
  const bd = BOARDS.find(b => b.id === boardSel);
  $('#boardTitle').textContent = boardSel === 'week' ? t('thisWeek', L(St.weeklyRules().name)) : bd.name();
  $('#myBest').textContent = t('yourBest', bd.best());
  $('#lb').innerHTML = `<li class="empty" style="display:block">${esc(t('loading'))}</li>`;
  const rows = await topScores(boardId(boardSel)); if (boardSel !== bd.id) return;
  const list = rows || (bd.best() > 0 ? [{ name: myName(), score: bd.best(), me: true, ...meRow() }] : []);
  $('#lb').innerHTML = list.length ? list.map((r, i) => {
    const av = r.me ? P.avatar : r.avatar, cc = r.me ? P.country : r.country;
    return `<li class="${r.me ? 'me' : ''}"><span class="r">${i + 1}</span><span class="av sm">${avatarSVG(av)}</span><span class="n"><span class="fl" title="${esc(cc ? countryName(cc) : '')}">${flag(cc)}</span>${esc(r.me ? myName() : r.name)}</span><span class="s">${r.score}</span></li>`;
  }).join('') : `<li class="empty" style="display:block">${esc(t('noScores'))}</li>`;
  $('#lbNote').textContent = rows ? t('lbNote') : t('lbOffline');
}

// ---------- profile / settings ----------
function avatarGrid(sel, cur, onPick) {
  const g = $(sel);
  g.innerHTML = AVATARS.map(a => `<button role="radio" aria-checked="${a.id === cur}" class="av pick${a.id === cur ? ' on' : ''}" data-av="${a.id}" aria-label="Avatar ${a.id.slice(1)}">${avatarSVG(a.id)}</button>`).join('');
  g.querySelectorAll('button').forEach(b => b.onclick = () => { sfx.tap(); g.querySelectorAll('button').forEach(x => { x.classList.toggle('on', x === b); x.setAttribute('aria-checked', x === b) }); onPick(b.dataset.av) });
}
function countrySelect(sel, cur) {
  const list = COUNTRIES.map(c => [c, countryName(c)]).sort((a, b) => a[1].localeCompare(b[1], lang));
  $(sel).innerHTML = `<option value="">🌐 ${esc(t('noCountry'))}</option>` + list.map(([c, n]) => `<option value="${c}" ${c === cur ? 'selected' : ''}>${flag(c)} ${esc(n)}</option>`).join('');
  syncDD($(sel));
}
// Game-styled dropdowns: the native <select> stays as the value holder, a button opens a picker sheet.
const CHEV = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M6 9l6 6 6-6" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const lblOf = s => (document.querySelector(`label[for="${s.id}"]`) || {}).textContent || '';
function syncDD(s) { const b = s.nextElementSibling; if (b && b.classList.contains('dd')) b.querySelector('span').textContent = s.selectedOptions[0] ? s.selectedOptions[0].textContent : '' }
function makeDD(s) {
  const b = document.createElement('button'); b.type = 'button'; b.className = 'dd'; b.innerHTML = `<span></span>${CHEV}`;
  s.classList.add('ddsrc'); s.tabIndex = -1; s.setAttribute('aria-hidden', 'true'); s.after(b);
  const lb = document.querySelector(`label[for="${s.id}"]`); if (lb) { lb.htmlFor = s.id + 'Btn'; b.id = s.id + 'Btn'; b.setAttribute('aria-haspopup', 'listbox') }
  b.onclick = () => { sfx.tap(); openPick(s, b) }; syncDD(s);
}
let pkSel = null, pkBtn = null;
function pkRender() {
  const q = $('#pkQ').value.trim().toLocaleLowerCase(lang), opts = [...pkSel.options].filter(o => !q || o.textContent.toLocaleLowerCase(lang).includes(q));
  $('#pkList').innerHTML = opts.length ? opts.map(o => `<button type="button" role="option" aria-selected="${o.value === pkSel.value}" class="${o.value === pkSel.value ? 'on' : ''}" data-v="${esc(o.value)}"><span>${esc(o.textContent)}</span>${o.value === pkSel.value ? '<i aria-hidden="true">✓</i>' : ''}</button>`).join('') : `<p class="note">${esc(t('noMatch'))}</p>`;
  $('#pkList').querySelectorAll('button').forEach(x => x.onclick = () => { sfx.tap(); const ch = pkSel.value !== x.dataset.v; pkSel.value = x.dataset.v; syncDD(pkSel); closePick(); if (ch) pkSel.dispatchEvent(new Event('change')) });
}
function openPick(s, b) {
  pkSel = s; pkBtn = b; $('#pkTitle').textContent = lblOf(b) || lblOf(s); $('#pkQ').value = ''; $('#pkQ').hidden = s.options.length < 8; pkRender(); sheet('pick');
  const on = $('#pkList .on'); if (on) on.scrollIntoView({ block: 'center' }); (on || $('#pkX')).focus({ preventScroll: true });
}
function closePick() { $('#s-pick').classList.remove('on'); if (pkBtn) pkBtn.focus({ preventScroll: true }) }
$('#pkQ').oninput = pkRender; $('#pkX').onclick = () => { sfx.tap(); closePick() };
$('#s-pick').addEventListener('click', e => { if (e.target.id === 's-pick') closePick() });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && $('#s-pick').classList.contains('on')) closePick() });
['#country', '#langSel', '#wCountry'].forEach(q => makeDD($(q)));
function acctText() { const a = account(); return a === 'playgames' ? t('acctPlay') : a === 'gamecenter' ? t('acctGC') : backendKind() === 'local' ? t('acctOffline') : t('acctGuest') }
function renderProfileHead() { $('#sAv').innerHTML = avatarSVG(P.avatar); $('#sName').textContent = `${flag(P.country)} ${myName()}`.trim(); $('#sAcct').textContent = acctText() }
function openSettings() {
  $('#nick').value = P.name; $('#optSound').checked = P.settings.sound; $('#optHaptic').checked = P.settings.haptics; $('#optVoice').checked = P.settings.voice !== false; $('#optNotif').checked = P.settings.notif; $('#optNews').checked = P.settings.news !== false;
  renderProfileHead();
  avatarGrid('#avGrid', P.avatar, id => { St.setAvatar(id); renderProfileHead(); renderHeader() });
  countrySelect('#country', P.country); $('#langSel').value = langPref(); syncDD($('#langSel'));
  $('#profStats').innerHTML = [[P.stats.makes, t('statMakes')], [P.stats.bestStreak, t('statStreak')], [P.stats.games, t('statGames')]].map(([v, l]) => `<div><b>${v}</b><small>${esc(l)}</small></div>`).join('');
  $('#adPriv').hidden = !adPrivacyNeeded();
  sheet('settings');
}
$('#profBtn').onclick = () => { sfx.tap(); openSettings() };
$('#nick').oninput = e => { St.setName(e.target.value); renderHeader(); renderProfileHead() };
$('#country').onchange = e => { St.setCountry(e.target.value); renderHeader(); renderProfileHead() };
$('#langSel').onchange = e => { setLang(e.target.value); applyStatic(); renderHeader(); openSettings(); showView(view) };
$('#optSound').onchange = e => { P.settings.sound = settings.sound = e.target.checked; St.save() };
$('#optVoice').onchange = e => { P.settings.voice = settings.voice = e.target.checked; St.save(); if (settings.voice) say('swish') };
$('#optHaptic').onchange = e => { P.settings.haptics = settings.haptics = e.target.checked; St.save() };
$('#optNotif').onchange = e => { P.settings.notif = e.target.checked; St.save(); scheduleDaily(P.settings.notif) };
// announcements (Firebase Cloud Messaging, per-language topic): the choice is stored now, the subscription is wired with Firebase
$('#optNews').onchange = e => { P.settings.news = e.target.checked; St.save() };
$('#wipe').onclick = () => { sheet('settings', false); sheet('confirm') };
$('#adPriv').onclick = () => showPrivacyOptions();
$('#cfNo').onclick = () => sheet('confirm', false);
$('#cfYes').onclick = async () => {
  const b = $('#cfYes'); b.disabled = true; b.textContent = t('loading');
  if (!(await deleteServerData())) { b.disabled = false; b.textContent = t('yesWipe'); toast(t('wipeFail')); return }
  try { localStorage.removeItem('swish60.v2'); localStorage.removeItem('swish60') } catch (e) { } location.reload();
};
$$('[data-close]').forEach(b => b.onclick = () => { sfx.tap(); closeSheets() });

// ---------- playing ----------
let run = null; // { mode, level, cfg }
function startMode(mode, level) {
  if (mode === 'money' && St.allstarDone()) { sfx.error(); toast(t('moneyUsed')); return }
  const d = DIFF[P.diff];
  let cfg, scene = St.eqScene(), goal = '';
  if (mode === 'classic') cfg = { mode, time: 60, zone: 'choice', ...d };
  if (mode === 'career') { cfg = { mode, time: level.time, zone: level.zone, ax: level.ax, w: level.w, vary: level.vary, assist: level.assist, pre: level.pre }; scene = St.sceneById(level.scene); goal = goalText(level.goal.type, level.goal.stars[0]) }
  if (mode === 'sudden') cfg = { mode, time: 0, zone: 'choice', ax: 0, w: .4, vary: 0, assist: .88, pre: .7 };
  if (mode === 'money') { cfg = { mode, time: ALLSTAR_TIME, zone: 3, ax: 0, w: 0, vary: 0, assist: .88, pre: .8 }; St.markAllstar() }
  if (mode === 'overtime') cfg = { mode, time: 30, zone: 'choice', ax: .9, w: .55, vary: 0, assist: .88, pre: .7, bonusTime: true };
  if (mode === 'weekly') { const r = St.weeklyRules(); cfg = { mode, time: r.time, zone: r.zone, ax: r.ax, w: r.w, vary: r.vary, assist: .88, pre: .6 }; scene = St.sceneById(r.scene); goal = L(r.name) }
  run = { mode, level, cfg }; hudKey = '';
  E.setBanners(trophies()); E.setSkins(skins(scene)); E.startSession(cfg);
  closeSheets(); $('#menu').classList.add('off'); $('#hud').classList.add('on');
  $('#zone').classList.toggle('on', cfg.zone === 'choice'); $$('#zone button').forEach(b => b.classList.toggle('on', +b.dataset.z === E.S.zone));
  $('#goalBar').textContent = goal; $('#goalBar').classList.toggle('on', !!goal);
  $('#tmL').textContent = mode === 'money' ? t('ballsLeft') : mode === 'sudden' ? t('streak') : t('time');
  // the hoop's shot clock already shows the time: the HUD box only carries balls left / streak
  $('#tmp').hidden = mode !== 'money' && mode !== 'sudden';
  let n = 3; const c = $('#count'), me = run; c.classList.add('on');
  const tick = () => {
    if (run !== me || !E.S.active) { c.classList.remove('on'); return }   // quit or restarted during the countdown
    c.textContent = n > 0 ? n : t('go'); snd.count(n); if (n === 0) say('start');
    if (!RM) gsap.fromTo(c, { scale: 1.6, opacity: 0 }, { scale: 1, opacity: 1, duration: .3 });
    if (n-- > 0) setTimeout(tick, 650); else setTimeout(() => { c.classList.remove('on'); if (run !== me || !E.S.active) return; E.go(); $('#hint').classList.add('on') }, 450);
  }; tick();
}
$$('#zone button').forEach(b => b.onclick = () => { E.setZone(+b.dataset.z); $$('#zone button').forEach(x => x.classList.toggle('on', x === b)); sfx.tap() });
let hudKey = '';
E.on('frame', () => {
  if (!E.S.active) return;
  const S = E.S, m = run && run.mode, secs = Math.ceil(S.time);
  const tv = m === 'money' ? 25 - (S.rack * 5 + S.rackBall) : m === 'sudden' ? S.streak : secs;
  const key = S.score + '|' + tv + '|' + S.streak + '|' + secs;
  if (key === hudKey) return; hudKey = key;
  $('#sc').textContent = S.score; $('#tm').textContent = tv;
  $('#tm').classList.toggle('low', m !== 'money' && !!run.cfg.time && S.time <= 10);
  $('#streak').textContent = S.streak >= 3 && m !== 'sudden' ? t('onFire', S.streak) : '';
});
E.on('shot', () => $('#hint').classList.remove('on'));
E.on('make', e => {
  bump($('#sc')); if (run && run.mode === 'overtime' && e.bonus) bump($('#tm'));
  const done = [...St.track('make'), ...(e.swish ? St.track('swish') : []), ...(e.three ? St.track('three') : St.track('two')), ...St.track('streak', e.streak)];
  toasts(done);
});
E.on('reviveOffer', () => { $('#rvText').innerHTML = t('reviveText', E.S.made); sheet('revive') });
$('#rvYes').onclick = async () => { sheet('revive', false); if (await showRewarded()) E.revive(); else E.finish() };
$('#rvNo').onclick = () => { sheet('revive', false); E.finish() };
$('#pauseBtn').onclick = () => { E.pause(); sheet('pause') };
$('#psResume').onclick = () => { sheet('pause', false); E.resume() };
$('#psQuit').onclick = () => { E.stop(); toMenu() };
document.addEventListener('visibilitychange', () => { if (document.hidden && E.S.active && !E.S.paused) { E.pause(); sheet('pause') } });

function toMenu() {
  closeSheets(); $('#hud').classList.remove('on'); $('#zone').classList.remove('on'); $('#hint').classList.remove('on'); $('#goalBar').classList.remove('on');
  $('#menu').classList.remove('off'); renderHeader(); showView(view);
}

let lastCoins = 0, doubled = false;
E.on('end', async r => {
  const m = run.mode, notes = [];
  $('#hud').classList.remove('on'); $('#zone').classList.remove('on'); $('#hint').classList.remove('on'); $('#goalBar').classList.remove('on');
  let done = [...St.track('game')]; scheduleDaily();
  if (m !== 'money') done.push(...St.track('score', r.score));
  if (m === 'classic') done.push(...St.track('classic', r.score));
  if (m === 'career') done.push(...St.track('careerGame'));
  if (m === 'sudden') done.push(...St.track('sudden', r.made));
  if (m === 'money') done.push(...St.track('money', r.score));
  if (m === 'overtime') done.push(...St.track('overtime', r.score));
  if (m === 'weekly') done.push(...St.track('weekly', r.score));
  const key = m === 'classic' ? P.diff : m === 'career' ? 'career' : m;
  const coins = St.gameReward(key, r); St.addCoins(coins); lastCoins = coins; doubled = false;
  const lvUp = St.addXp(Math.round(r.score * (m === 'classic' ? DIFF[P.diff].xp : 1.2)) + 5);
  if (lvUp) notes.push(t('lvUp', St.lvlOf(P.xp)));
  let starsHtml = '', title = t('timeUp'), badge = '';
  if (m === 'career') {
    const cr = St.careerResult(run.level, r); done.push(...cr.done);
    starsHtml = [0, 1, 2].map(i => STAR(i < cr.stars)).join('');
    title = cr.stars ? t('cleared', run.level.n + 1) : t('notReached');
    badge = `${goalText(run.level.goal.type, run.level.goal.stars[0])}: ${cr.value}`;
    if (cr.coins) notes.push(t('starBonus', cr.coins));
    const rw = [...BALLS, ...SCENES].find(x => x.career === run.level.n + 1); if (rw && cr.stars && !cr.prev) notes.push(t('unlocked', L(rw.name)));
  } else {
    title = m === 'sudden' ? t('streakOver') : m === 'money' && r.time > 0 ? t('racksDone') : t('timeUp');
    const bestKey = m === 'classic' ? P.diff : m;
    if (m === 'weekly') { if (St.setWeekly(r.score)) badge = t('weeklyBest'); notes.push(t('leagueNow', L(St.leagueOf(P.weekly.best).name))) }
    else if (St.setBest(bestKey, r.score) && r.score > 0) { badge = t('newRecord'); setTimeout(() => say('record'), 900) }
  }
  $('#rTitle').textContent = title; $('#rStars').innerHTML = starsHtml; $('#rScore').textContent = r.score; $('#rBadge').textContent = badge;
  $('#rMade').textContent = `${r.made}/${r.shots}`; $('#rPct').textContent = (r.shots ? Math.round(r.made / r.shots * 100) : 0) + '%'; $('#rStreak').textContent = r.bestStreak;
  $('#rCoins').textContent = '+' + coins; $('#rDouble').disabled = coins <= 0;
  const nextLv = m === 'career' && P.career[run.level.n] && CAREER[run.level.n + 1];
  // All Star is once a day: no "again" button, it goes back to the menu
  $('#rNext').textContent = nextLv ? t('nextLevel') : m === 'money' ? t('menu') : t('again');
  $('#rNote').textContent = notes.join(' · ');
  sheet('result'); renderHeader(); toasts(done);
  if (badge && !RM) { sfx.win(); E.confetti({ particleCount: 120, spread: 90, origin: { y: .35 }, colors: ['#ff6a1a', '#ffb03a', '#ffffff'] }) }
  // leaderboard
  if (m !== 'career' && r.score > 0) {
    const board = m === 'classic' ? 'classic_' + P.diff : m === 'weekly' ? 'week_' + St.isoWeek().key : m;
    if (backendKind() !== 'local') {
      $('#rNote').textContent = [...notes, t('sending')].join(' · ');
      const res = await submitScore(board, r.score, myName(), P.avatar, P.country);
      const msg = !res ? '' : res.error ? t('sendFail') : t('worldRank', res.rank);
      $('#rNote').textContent = [...notes, msg].filter(Boolean).join(' · ');
    }
  }
});
$('#rDouble').onclick = async () => { if (doubled || lastCoins <= 0) return; if (await showRewarded()) { doubled = true; St.addCoins(lastCoins); coinFx(lastCoins); $('#rCoins').textContent = '+' + lastCoins * 2; $('#rDouble').disabled = true; renderHeader() } };
$('#rNext').onclick = () => { const m = run.mode; if (m === 'money') { E.stop(); toMenu(); return } if (m === 'career') { const nx = P.career[run.level.n] && CAREER[run.level.n + 1]; startMode('career', nx || run.level) } else startMode(m) };
$('#rMenu').onclick = () => { E.stop(); toMenu() };
$('#rRanks').onclick = () => { E.stop(); boardSel = run.mode === 'classic' ? 'classic_' + P.diff : run.mode === 'weekly' ? 'week' : ['sudden', 'money', 'overtime'].includes(run.mode) ? run.mode : boardSel; view = 'ranks'; toMenu() };

// ---------- boot ----------
applyStatic();
settings.sound = P.settings.sound; settings.haptics = P.settings.haptics; settings.voice = P.settings.voice !== false; preloadVoice(); preloadSfx();
if (P.country === null) St.setCountry(guessCountry());
if (!P.avatar) St.setAvatar(AVATARS[Math.floor(Math.random() * 9)].id);
St.onChange(renderHeader);
E.init($('#cv'));
St.rollDaily(); renderHeader(); showView('play');
let wAv = P.avatar;
if (!P.name) {
  avatarGrid('#wAvGrid', wAv, id => { wAv = id }); countrySelect('#wCountry', P.country); sheet('welcome'); $('#wNick').value = '';
  E.drawBall($('#wBall').getContext('2d'), 120, 120, 104, BALLS[0], .6);   // the game's own ball, drawn once for the intro
}
document.body.classList.add('ready');
$('#wGo').onclick = () => {
  St.setName($('#wNick').value || t('player') + Math.floor(100 + Math.random() * 900)); St.setAvatar(wAv); St.setCountry($('#wCountry').value);
  sheet('welcome', false); renderHeader(); sfx.tap(); scheduleDaily(P.settings.notif);
};
// day change while the app is open: new missions, All Star unlocks again at midnight
setInterval(() => { if (St.P.daily.date !== St.today()) { St.rollDaily(); if (!E.S.active) showView(view) } else if (view === 'play' && !E.S.active) renderPlay() }, 30000);
initBackend().then(k => {
  // signed in with Play Games / Game Center: use that name if the player has not typed one
  const acc = account(), dn = acc === 'playgames' || acc === 'gamecenter' ? accountName() : '';
  if (dn && !P.name) { St.setName(dn); $('#wNick').value = dn; renderHeader() }
  if (view === 'ranks') renderRanks(); console.info('backend:', k, acc);
});
initAds();
forceUpdate();
// hidden developer switch: 7 quick taps on the Profile stats toggle Google's test ads on this phone
let devTaps = 0, devTimer;
$('#profStats').addEventListener('click', () => {
  clearTimeout(devTimer); devTimer = setTimeout(() => { devTaps = 0 }, 1500);
  if (++devTaps < 7) return;
  devTaps = 0; toast(toggleTestAds() ? 'Test ads ON / Test reklamı AÇIK' : 'Test ads OFF / Test reklamı KAPALI');
});
if (P.name) scheduleDaily(P.settings.notif);
// tapping a reminder: open its screen (unless a game is running)
wireNotifications(go => { if (E.S.active) return; closeSheets(); if (go === 'league') { showView('play'); openLeague() } else showView(go === 'missions' ? 'missions' : 'play') });
