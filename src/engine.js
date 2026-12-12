// Game engine: pseudo-3D half court on a 2D canvas, ball physics, modes and rendering.
// Rendering section is generated from the original prototype (see build-engine.py).
import confettiLib from 'canvas-confetti';
// no worker: the worker's OffscreenCanvas leaks shared images on MediaTek WebView until the whole page blanks white
export const confetti = confettiLib.create(null, { useWorker: false, resize: true, disableForReducedMotion: true });
import { haptic, snd, say, crowdLevel } from './audio.js';
import { SKIN, MONEY_BALL, HOOPS } from './content.js';
import { t as tr } from './i18n.js';

const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const G = 9.81, RIM_R = 0.23, BALL_R = 0.12, TUBE = 0.02, REL_Y = 1.15, BOARD_Z = -0.38;
const RACK_ANGLES = [-1.15, -0.6, 0, 0.6, 1.15];

let cv, cx, W = 0, H = 0, DPR = 1, F = 600, HZ = 300;
const cam = { x: 0, y: 1.75, z: 7, a: 0 }, camT = { x: 0, z: 7, a: 0 };
function proj(x, y, z) { const rx = x - cam.x, rz = z - cam.z, s = Math.sin(cam.a), c = Math.cos(cam.a); const d = rx * s - rz * c; if (d < .15) return null; const l = rx * c + rz * s, k = F / d; return { x: W / 2 + l * k, y: HZ + (cam.y - y) * k, k, d } }

const hoop = { x: 0, y: 3.05, z: 0, net: 0 };
const ball = { x: 0, y: REL_Y, z: 4.5, vx: 0, vy: 0, vz: 0, rot: 0, spin: 0, state: 'ready', t: 0, rim: false, made: false, pts: 2, money: false };
export const S = { active: false, playing: false, paused: false, time: 60, score: 0, streak: 0, bestStreak: 0, made: 0, shots: 0, threes: 0, swishes: 0, zone: 2, clock: 0, ending: false, rack: 0, rackBall: 0, waitRevive: false, revived: false };
let cfg = { mode: 'menu', time: 60, zone: 'choice', ax: 0, w: 0, vary: 0, assist: .9, pre: 1 };
let skin = { scene: null, ball: null, trail: 'none', hoop: HOOPS[0] };
let banners = [];
export function setBanners(b) { banners = b }
let spot = { x: 0, z: 4.5 }, pops = [], flakes = [], drag = null, trailPts = [], hype = .15;
const L = {};
export const on = (ev, fn) => ((L[ev] = L[ev] || []).push(fn));
const emit = (ev, d) => (L[ev] || []).forEach(f => f(d));

export function setSkins(s) { Object.assign(skin, s); flakes = [] }
export function setIdle(c) { cfg = Object.assign({ mode: 'menu', time: 60, zone: 'choice', ax: 0, w: 0, vary: 0, assist: .9, pre: 1 }, c); S.active = false; S.playing = false; S.zone = 2; newSpot() }
export function startSession(c) {
  cfg = Object.assign({ time: 60, zone: 'choice', ax: 0, w: 0, vary: 0, assist: .9, pre: 1 }, c);
  Object.assign(S, { active: true, playing: false, paused: false, time: cfg.time || 0, score: 0, streak: 0, bestStreak: 0, made: 0, shots: 0, threes: 0, swishes: 0, clock: 0, ending: false, rack: 0, rackBall: 0, waitRevive: false, revived: false });
  if (cfg.zone !== 'choice') S.zone = cfg.zone === 3 ? 3 : 2;
  pops = []; trailPts = []; fx = []; newSpot();
}
export const go = () => { S.playing = true };
export const pause = () => { if (S.active) { S.paused = true; drag = null } };
export const resume = () => { S.paused = false };
export const stop = () => { S.active = false; S.playing = false; S.paused = false };
export function setZone(z) { S.zone = z; if (ball.state === 'ready') newSpot() }
export function revive() { S.waitRevive = false; S.revived = true; S.streak = 0; newSpot() }
export function finish() { if (!S.active) return; S.active = false; S.playing = false; S.waitRevive = false; emit('end', { ...S, mode: cfg.mode }) }
export const getCfg = () => cfg;

function newSpot() {
  let d, phi;
  if (cfg.mode === 'money') { d = 7.1; phi = RACK_ANGLES[S.rack] || 0 }
  else { d = S.zone === 2 ? 3.6 + Math.random() * 1.4 : 7.0 + Math.random() * .6; phi = (Math.random() * 2 - 1) * (S.zone === 2 ? .5 : .55) }
  spot = { x: d * Math.sin(phi), z: d * Math.cos(phi) };
  const a = Math.atan2(-spot.x, spot.z); camT.a = a; camT.x = spot.x - Math.sin(a) * 2.3; camT.z = spot.z + Math.cos(a) * 2.3;
  const money = cfg.mode === 'money' && S.rackBall === 4;
  Object.assign(ball, { x: spot.x, y: REL_Y, z: spot.z, vx: 0, vy: 0, vz: 0, state: 'ready', t: 0, rim: false, made: false, thru: false, pts: cfg.mode === 'money' ? 3 : S.zone, money, spin: 0, stuck: 0 });
  trailPts = [];
}
function hoopX(t) {
  let { ax, w, vary } = cfg;
  if (cfg.mode === 'sudden' || cfg.mode === 'overtime') { const lv = Math.floor(S.made / 5); ax = Math.min(1.1, (ax || 0) + lv * .2); w = Math.min(1, (w || .4) + lv * .1) }
  return ax ? ax * Math.sin(w * t + (vary ? vary * Math.sin(.8 * t) : 0)) : 0;
}
function moveHoop(t) { hoop.y = 3.05; hoop.x = hoopX(t) }

function calcShot(dx, dy) {
  const p = Math.min(dy / (H * .6), 1.2);
  const vRaw = 4.5 + p * 8, bRaw = cam.a + Math.max(-.6, Math.min(.6, Math.atan2(dx, dy) * .6));
  // ideal arc drops through the rim centre at 45°: launch angle from tanθ = 2h/D + tan45°. A flatter arc hit the back rim every time, so swishes never counted.
  // assist aims where a moving hoop will be when the ball gets there (two passes settle the flight time)
  const h = hoop.y - REL_Y; let hx = hoop.x, D, th, vI;
  for (let i = 0; i < 3; i++) { D = Math.hypot(hx - ball.x, hoop.z - ball.z); th = Math.atan(2 * h / D + 1); vI = Math.sqrt(G * D * D / (2 * Math.cos(th) ** 2 * (D + h))); if (i < 2) hx = hoopX(S.clock + D / (vI * Math.cos(th))) }
  const bI = Math.atan2(hx - ball.x, ball.z - hoop.z);
  const miss = (1 - cfg.assist) * Math.min(1, 4.5 / D); // long shots get more help, so threes are not twice as hard as twos
  const v = vI + (vRaw - vI) * miss, b = bI + (bRaw - bI) * miss, vh = v * Math.cos(th);
  return { vx: vh * Math.sin(b), vz: -vh * Math.cos(b), vy: v * Math.sin(th) }
}
function shoot(dx, dy) {
  ball.y = REL_Y; Object.assign(ball, calcShot(dx, dy));
  ball.state = 'fly'; ball.t = 0; ball.spin = -9; S.shots++; fxBurst(ball.x, ball.y, ball.z, 22, .9, ball); snd.release(); haptic('light'); emit('shot');
}

function physics(dt) {
  const b = ball, py = b.y; b.vy -= G * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; b.rot += b.spin * dt;
  const qx = b.x - hoop.x, qz = b.z - hoop.z, Lq = Math.hypot(qx, qz) || 1e-4;
  const rx = hoop.x + qx / Lq * RIM_R, rz = hoop.z + qz / Lq * RIM_R, ddx = b.x - rx, ddy = b.y - hoop.y, ddz = b.z - rz, dist = Math.hypot(ddx, ddy, ddz);
  if (dist < BALL_R + TUBE) {
    const nx = ddx / dist, ny = ddy / dist, nz = ddz / dist, pen = BALL_R + TUBE - dist; b.x += nx * pen; b.y += ny * pen; b.z += nz * pen;
    const vn = b.vx * nx + b.vy * ny + b.vz * nz;
    if (vn < 0) { b.vx -= 1.25 * vn * nx; b.vy -= 1.25 * vn * ny; b.vz -= 1.25 * vn * nz; b.vx *= .7; b.vz *= .7; if (-vn > .6) snd.rim(-vn); if (-vn > 1.5) b.rim = true } // a soft graze still counts as a swish
  }
  if (b.z - BALL_R < BOARD_Z && b.z > BOARD_Z - .3 && Math.abs(b.x - hoop.x) < .9 + BALL_R && b.y > hoop.y - .15 - BALL_R && b.y < hoop.y + .9 + BALL_R) {
    b.z = BOARD_Z + BALL_R; // always push out of the glass, even when wedged against the back rim
    if (b.vz < 0) { if (b.vz < -.6) snd.board(-b.vz); b.vz = -b.vz * .55; b.vx *= .8; b.rim = true }
  }
  // anti-stuck: a ball resting on the rim (or wedged rim/board) for 0.3 s gets nudged in toward the hoop
  const sp = Math.hypot(b.vx, b.vy, b.vz), hd = Math.hypot(b.x - hoop.x, b.z - hoop.z);
  if (!b.made && sp < 1.6 && Math.abs(b.y - hoop.y) < .22 && hd < RIM_R + .2) {
    b.stuck = (b.stuck || 0) + dt;
    if (b.stuck > .3) { const dir = hd < RIM_R - .04 ? -1 : 1, k = .9 / (hd || 1); b.vx = dir * (b.x - hoop.x) * k; b.vz = dir * (b.z - hoop.z) * k; if (dir > 0 && b.z < BOARD_Z + .3) b.vz = Math.abs(b.vz) + .4; b.vy = Math.max(b.vy, .4); b.stuck = 0 }
  } else b.stuck = 0;
  const hd2 = Math.hypot(b.x - hoop.x, b.z - hoop.z);
  if (!b.made && py >= hoop.y && b.y < hoop.y && b.vy < 0 && hd2 < RIM_R - BALL_R * .55) b.thru = true;
  if (b.thru && b.y > hoop.y + .02) b.thru = false;                       // bounced back up out of the rim
  if (b.thru && !b.made) { b.vx = b.vx * .94 - (b.x - hoop.x) * 30 * dt; b.vz = b.vz * .94 - (b.z - hoop.z) * 30 * dt; // the net catches and centres it
    if (hd2 > RIM_R + .03) b.thru = false;                               // squeezed out sideways: no basket
    else if (b.y < hoop.y - .3 && hd2 < RIM_R - .03) scored(); }
  if (b.y < BALL_R) { b.y = BALL_R; if (b.vy < -.8) snd.floor(-b.vy); b.vy = -b.vy * .62; b.vx *= .8; b.vz *= .8; b.spin *= .7 }
}
function scored() {
  const b = ball; b.made = true; hoop.net = 1;
  if (!S.active) { snd.swish(!b.rim); return }
  S.made++; S.streak++; S.bestStreak = Math.max(S.bestStreak, S.streak);
  const swish = !b.rim, three = b.pts === 3;
  if (swish) S.swishes++; if (three) S.threes++;
  let pts;
  if (cfg.mode === 'money') pts = b.money ? 2 : 1;
  else pts = b.pts + (swish ? 1 : 0) + (S.streak >= 3 ? 1 : 0);
  if (S.playing || S.ending) S.score += pts;
  hype = Math.min(1.3, hype + (swish ? 1.05 : .75) + (three ? .2 : 0));
  if (three) threeT = 2.4; ledFlash = 1.4; ledGold = three || b.money; fxBurst(hoop.x, hoop.y - .25, hoop.z, 26, .6);
  pops.push({ x: hoop.x, y: hoop.y + .5, z: hoop.z, t: 0, txt: '+' + pts });
  let bonus = 0; if (cfg.bonusTime && S.playing && !S.ending) { bonus = b.pts; S.time += bonus; pops.push({ x: hoop.x + .55, y: hoop.y + .15, z: hoop.z, t: 0, txt: tr('secs', bonus) }) }
  snd.make({ swish, three, streak: S.streak, money: b.money }); haptic(swish ? 'medium' : 'light');
  if (!RM && (S.streak >= 3 || swish)) { const p = proj(hoop.x, hoop.y, hoop.z); if (p) confetti({ particleCount: S.streak >= 3 ? 60 : 28, spread: 60, startVelocity: 28, origin: { x: p.x / W, y: p.y / H }, colors: ['#ff6a1a', '#ffb03a', '#ffffff'], disableForReducedMotion: true }) }
  emit('make', { pts, swish, three, streak: S.streak, money: b.money, bonus });
}
// called when the current ball has come to rest
function ballDone() {
  if (!ball.made) { const lost = S.streak; S.streak = 0; missT = 1.2; if (S.active) { snd.miss(lost); emit('miss') } }
  if (!S.active) { setTimeout(newSpot, 200); return }
  if (cfg.mode === 'money') { S.rackBall++; if (S.rackBall > 4) { S.rackBall = 0; S.rack++ } if (S.rack > 4) S.ending = true }
  if (cfg.mode === 'sudden' && !ball.made) {
    if (!S.revived) { S.waitRevive = true; emit('reviveOffer'); return }
    S.ending = true;
  }
  setTimeout(() => { if (S.ending) finish(); else newSpot() }, ball.made ? 350 : 200);
}

// ---------- ball trail effects ----------
// One look per effect, used by the trail behind the ball and by the particles (release burst, flight sparks, rim burst).
let fx = [];
const CONF = ['#ff6a1a', '#ffd23a', '#2a7de1', '#e04a6a', '#1fa35c', '#ffffff'];
function mkFx(x, y, z, spd, carry, life = 1) {
  const a = Math.random() * 6.283, e = Math.random() * 2 - 1, s = spd * (.4 + Math.random() * .8), h = Math.sqrt(1 - e * e);
  const k = carry ? .18 : 0;
  return { x, y, z, vx: Math.cos(a) * h * s + (carry ? carry.vx * k : 0), vy: e * s + (carry ? carry.vy * k : 0), vz: Math.sin(a) * h * s + (carry ? carry.vz * k : 0), t: 0, life: life * (.6 + Math.random() * .6), j: Math.random(), c: CONF[Math.random() * CONF.length | 0] };
}
function fxBurst(x, y, z, n, spd, carry) { if (skin.trail === 'none' || RM) return; for (let i = 0; i < n; i++) fx.push(mkFx(x, y, z, spd * 2.2, carry)) }
// draw one blob of the current effect at screen point (x,y), size r, opacity a; i/j vary the shape
function blob(kind, x, y, r, a, i, j, t) {
  if (a <= 0 || r <= 0) return;
  switch (kind) {
    case 'fire': cx.fillStyle = `hsla(${12 + j * 35},100%,${48 + a * 18}%,${a * .8})`; cx.beginPath(); cx.arc(x, y, r, 0, 7); cx.fill(); break;
    case 'smoke': cx.fillStyle = `rgba(225,225,225,${a * .3})`; cx.beginPath(); cx.arc(x, y, r * 1.3, 0, 7); cx.fill(); break;
    case 'rainbow': cx.fillStyle = `hsla(${(i * 25 + t * 240) % 360},95%,60%,${a * .8})`; cx.beginPath(); cx.arc(x, y, r * .85, 0, 7); cx.fill(); break;
    case 'stars': { cx.fillStyle = j > .5 ? `rgba(255,230,120,${a})` : `rgba(255,255,255,${a})`; const s = Math.max(1.5, r * .45); cx.beginPath(); cx.moveTo(x, y - s * 2); cx.lineTo(x + s * .5, y - s * .5); cx.lineTo(x + s * 2, y); cx.lineTo(x + s * .5, y + s * .5); cx.lineTo(x, y + s * 2); cx.lineTo(x - s * .5, y + s * .5); cx.lineTo(x - s * 2, y); cx.lineTo(x - s * .5, y - s * .5); cx.fill(); break }
    case 'frost': { cx.strokeStyle = `rgba(200,240,255,${a})`; cx.lineWidth = Math.max(1, r * .14); const s = Math.max(2, r * .8); cx.beginPath(); for (let k = 0; k < 3; k++) { const an = k * 1.047 + j; cx.moveTo(x - Math.cos(an) * s, y - Math.sin(an) * s); cx.lineTo(x + Math.cos(an) * s, y + Math.sin(an) * s) } cx.stroke(); break }
    case 'hearts': { const s = Math.max(2, r * .55); cx.fillStyle = j > .5 ? `rgba(255,90,140,${a})` : `rgba(255,170,200,${a})`; cx.beginPath(); cx.moveTo(x, y + s * 1.2); cx.bezierCurveTo(x - s * 2, y - s * .2, x - s * .9, y - s * 1.6, x, y - s * .5); cx.bezierCurveTo(x + s * .9, y - s * 1.6, x + s * 2, y - s * .2, x, y + s * 1.2); cx.fill(); break }
    case 'toxic': cx.strokeStyle = `rgba(150,255,80,${a})`; cx.fillStyle = `rgba(90,220,40,${a * .25})`; cx.lineWidth = Math.max(1, r * .12); cx.beginPath(); cx.arc(x, y, Math.max(2, r * (.4 + j * .5)), 0, 7); cx.fill(); cx.stroke(); break;
    case 'confetti': { const CL = CONF[(i + Math.floor(j * 6)) % CONF.length]; cx.save(); cx.translate(x, y); cx.rotate(t * 6 + j * 6); cx.globalAlpha = a; cx.fillStyle = CL; const s = Math.max(2, r * .5); cx.fillRect(-s, -s * .45, s * 2, s * .9); cx.restore(); break }
    case 'lightning': { cx.strokeStyle = `rgba(160,230,255,${a})`; cx.lineWidth = Math.max(1, r * .12); cx.shadowColor = '#7fd8ff'; cx.shadowBlur = 8; const s = Math.max(3, r); cx.beginPath(); cx.moveTo(x - s * .3, y - s); cx.lineTo(x + s * .2, y - s * .1); cx.lineTo(x - s * .2, y + s * .1); cx.lineTo(x + s * .3, y + s); cx.stroke(); cx.shadowBlur = 0; break }
    case 'comet': { const g = cx.createRadialGradient(x, y, 0, x, y, r * 1.6); g.addColorStop(0, `rgba(255,255,255,${a})`); g.addColorStop(.4, `rgba(140,200,255,${a * .6})`); g.addColorStop(1, 'rgba(80,120,255,0)'); cx.fillStyle = g; cx.beginPath(); cx.arc(x, y, r * 1.6, 0, 7); cx.fill(); break }
  }
}
function drawTrail(t) {
  if (skin.trail === 'none' || !trailPts.length) return;
  const n = trailPts.length, kind = skin.trail;
  if (kind === 'lightning' && n > 2) { // jagged bolt along the path
    cx.strokeStyle = 'rgba(190,240,255,.9)'; cx.shadowColor = '#7fd8ff'; cx.shadowBlur = 12; cx.lineWidth = 3; cx.beginPath(); let on = false;
    trailPts.forEach((q, i) => { const p = proj(q.x, q.y, q.z); if (!p) return; const jx = (Math.random() - .5) * BALL_R * p.k * 1.2; on ? cx.lineTo(p.x + jx, p.y + jx * .5) : cx.moveTo(p.x, p.y); on = true }); cx.stroke(); cx.shadowBlur = 0;
  }
  trailPts.forEach((q, i) => {
    const p = proj(q.x, q.y, q.z); if (!p) return; const a = (i + 1) / n, r = BALL_R * p.k * (.35 + .65 * a) * (kind === 'comet' ? 1.3 : 1);
    blob(kind, p.x, p.y, r, a * (kind === 'comet' ? .8 : 1), i, q.j + .5, t);
  });
}
// particles: release burst, sparks shed during the flight, burst at the rim on a make
function drawFx(dt, t) {
  if (!fx.length) return;
  const kind = skin.trail; if (kind === 'none') { fx = []; return }
  for (const f of fx) {
    f.t += dt; const drag = kind === 'smoke' ? .9 : .96; f.vx *= drag; f.vz *= drag; f.vy = f.vy * drag + (kind === 'fire' || kind === 'smoke' ? .6 : kind === 'confetti' ? -1.2 : -.4) * dt;
    f.x += f.vx * dt; f.y += f.vy * dt; f.z += f.vz * dt;
    const p = proj(f.x, f.y, f.z); if (!p) continue; const a = 1 - f.t / f.life;
    blob(kind, p.x, p.y, Math.min(14, BALL_R * p.k * (kind === 'smoke' ? .5 + f.t : .45)), a, (f.j * 20) | 0, f.j, t);
  }
  fx = fx.filter(f => f.t < f.life);
}
// glow around the ball while you hold it, so the effect is visible before and during the shot
function drawAura(bp, t) {
  if (skin.trail === 'none' || RM) return;
  const r = BALL_R * bp.k, c = cock();
  for (let i = 0; i < 5; i++) { const an = t * 2.4 + i * 1.2566, rr = r * (1.35 + .15 * Math.sin(t * 5 + i)); blob(skin.trail, bp.x + Math.cos(an) * rr, bp.y + Math.sin(an) * rr * .9, r * (.3 + c * .25), .55 + c * .45, i, (i / 5 + t * .1) % 1, t) }
}

// ---------- drawing helpers ----------
function rnd(seed){return()=>(seed=(seed*16807)%2147483647)/2147483647}
const DECO=(()=>{const r=rnd(7),bld=[],crowd=[];for(let i=0;i<26;i++)bld.push({w:.03+r()*.06,h:.12+r()*.24,win:r()});for(let i=0;i<220;i++)crowd.push({x:r(),y:r(),c:['#ff6a1a','#ffd23a','#ffffff','#3aa0e8','#e04a6a'][i%5]});return{bld,crowd}})();
// spectators: side stands (6 tiers each) + back stand (3 tiers); grouped per tier, far to near
const CROWD=(()=>{const r=rnd(11),mk=(x,y,z)=>({x,y,z,ph:r()*6.28,sh:Math.floor(r()*5),sk:Math.floor(r()*5),hs:Math.floor(r()*5),hc:Math.floor(r()*5),ty:Math.floor(r()*3),st:r()<.3,acc:r()<.12,arm:.6+r()*.8,sz:.92+r()*.16});
 const g={back:[],L:[],R:[]};
 for(let row=2;row>=0;row--){const a=[];for(let x=-8;x<=8;x+=.62)if(r()>.08)a.push(mk(x+(r()-.5)*.15,.45*(row+1),-4.28-row*.55));g.back.push({row,a})}
 for(const[s,k]of[[-1,'L'],[1,'R']])for(let row=5;row>=0;row--){const a=[];for(let z=-3.7;z<11;z+=.56)if(r()>.1)a.push(mk(s*(8.3+row*.55+.27),.45*(row+1),z+(r()-.5)*.12));g[k].push({row,a})}
 return g})();
const SCC={},sh2=(c,a)=>SCC[c+a]||(SCC[c+a]=shade(c,a)),HAIR=['#1d120b','#3b2414','#6b4423','#c9a25a','#0e0e10'];
let missT=0,threeT=0,ledFlash=0,ledGold=false;
const PEB=(()=>{const c=document.createElement('canvas');c.width=c.height=48;const g=c.getContext('2d'),r=rnd(5);for(let i=0;i<300;i++){g.fillStyle=r()<.55?'rgba(0,0,0,.4)':'rgba(255,255,255,.3)';g.fillRect(r()*48,r()*48,1.3,1.3)}return c})();
function poly(pts,close){cx.beginPath();let on=false;for(const p of pts){if(!p){on=false;continue}on?cx.lineTo(p.x,p.y):cx.moveTo(p.x,p.y);on=true}if(close)cx.closePath()}
function floorLine(fn,n){const a=[];for(let i=0;i<=n;i++){const[x,z]=fn(i/n);a.push(proj(x,.005,z))}return a}
// polygon clipped against the camera's near plane, then filled
function fillQ(pts,col){const s=Math.sin(cam.a),c=Math.cos(cam.a),N=.2;
 const cs=pts.map(([x,y,z])=>{const rx=x-cam.x,rz=z-cam.z;return{l:rx*c+rz*s,y,d:rx*s-rz*c}}),o=[];
 for(let i=0;i<cs.length;i++){const A=cs[i],B=cs[(i+1)%cs.length];if(A.d>=N)o.push(A);if((A.d>=N)!==(B.d>=N)){const t=(N-A.d)/(B.d-A.d);o.push({l:A.l+(B.l-A.l)*t,y:A.y+(B.y-A.y)*t,d:N})}}
 if(o.length<3)return null;cx.beginPath();o.forEach((p,i)=>{const X=W/2+p.l*F/p.d,Y=HZ+(cam.y-p.y)*F/p.d;i?cx.lineTo(X,Y):cx.moveTo(X,Y)});cx.closePath();if(col){cx.fillStyle=col;cx.fill()}return true}

function drawBg(sc,t){
 const L=proj(hoop.x-12,0,-7),R=proj(hoop.x+12,0,-7),yw=L&&R?(L.y+R.y)/2:HZ,par=-cam.a*F*.5;
 let g=cx.createLinearGradient(0,0,0,yw);g.addColorStop(0,sc.wall[0]);g.addColorStop(1,sc.wall[1]);cx.fillStyle=g;cx.fillRect(0,0,W,yw+1);
 if(sc.deco==='city'){cx.fillStyle='#fff8';for(let i=0;i<60;i++)cx.fillRect((i*137.5%W),(i*61.7%(yw*.4)),1.5,1.5);
  // skyline tiles seamlessly; each window's light is fixed by (building, column, row), so it no longer
  // flickers when the camera pans to a new shooting spot
  const tot=DECO.bld.reduce((a,b)=>a+b.w*W*1.4,0),wc=sc.win||['#ffd26a'];let x=((par%tot)+tot)%tot-tot;
  for(let rep=0;x<W&&rep<4;rep++)DECO.bld.forEach((b,bi)=>{const bw=b.w*W*1.4,bh=b.h*H;if(x+bw>0&&x<W){cx.fillStyle='#0d1226';cx.fillRect(x,yw-bh,bw-2,bh);
   const cols=Math.max(1,Math.floor((bw-10)/9)),rows=Math.max(0,Math.floor((bh-16)/12));
   for(let r=0;r<rows;r++)for(let c=0;c<cols;c++){const hsh=Math.abs(Math.sin(bi*127.1+c*311.7+r*74.7)*43758.5)%1;if(hsh>.3)continue;
    const blink=sc.win&&hsh<.03?(Math.sin(t*2+bi+c)>.2?1:.25):1;cx.globalAlpha=blink;cx.fillStyle=wc[Math.floor(hsh*1000)%wc.length];cx.fillRect(x+5+c*9,yw-bh+8+r*12,4,6)}cx.globalAlpha=1}
   x+=bw})}
 if(sc.deco==='trees'){cx.fillStyle='#8fb3c9';cx.beginPath();cx.moveTo(0,yw);for(let i=0;i<=8;i++){const px=i*W/8+par*.15;cx.lineTo(px,yw-H*(.1+.07*Math.abs(Math.sin(i*1.7))))}cx.lineTo(W,yw);cx.fill();
  cx.fillStyle='#ffffffcc';for(let i=0;i<3;i++){const px=((i*W*.45+t*8+par*.2)%(W*1.4)+W*1.4)%(W*1.4)-W*.2,py=yw*.18+i*yw*.1;cx.beginPath();cx.ellipse(px,py,W*.08,H*.018,0,0,7);cx.ellipse(px+W*.05,py-H*.012,W*.05,H*.016,0,0,7);cx.fill()}
  for(let i=0;i<16;i++){const px=((i*W/7+par*.6)%(W*2.3)+W*2.3)%(W*2.3)-W*.5,h=H*(.1+(i%4)*.03);cx.fillStyle=i%2?'#2e6b3a':'#245a30';cx.beginPath();cx.moveTo(px,yw-h);cx.lineTo(px-h*.3,yw);cx.lineTo(px+h*.3,yw);cx.fill();cx.fillStyle='#5a3d24';cx.fillRect(px-2,yw-4,4,4)}}
 if(sc.deco==='dunes'){cx.fillStyle='#fff3c4';cx.beginPath();cx.arc(W*.25+par*.3,yw-H*.22,H*.06,0,7);cx.fill();
  for(const[k,col,amp]of[[.25,'#e7a35f',.09],[.6,'#d98d4a',.06]]){cx.fillStyle=col;cx.beginPath();cx.moveTo(0,yw);for(let i=0;i<=24;i++){const px=i*W/24;cx.lineTo(px,yw-H*amp*(.6+.4*Math.sin(i*.7+k*9+par*.004)))}cx.lineTo(W,yw);cx.fill()}
  cx.fillStyle='#2f5d3a';for(let i=0;i<5;i++){const px=((i*W*.31+par*.5)%(W*1.6)+W*1.6)%(W*1.6)-W*.3,h=H*.07;cx.fillRect(px-3,yw-h,6,h);cx.fillRect(px-11,yw-h*.7,4,h*.35);cx.fillRect(px-11,yw-h*.7,9,4);cx.fillRect(px+7,yw-h*.85,4,h*.4);cx.fillRect(px+2,yw-h*.55,9,4)}}
 if(sc.deco==='synth'){const sx=W/2+par*.2,sy=yw-H*.02,sr=H*.16,gr=cx.createLinearGradient(0,sy-sr,0,sy);gr.addColorStop(0,'#ffe66b');gr.addColorStop(1,'#ff3d8b');cx.fillStyle=gr;cx.beginPath();cx.arc(sx,sy,sr,Math.PI,0);cx.fill();
  cx.fillStyle=sc.wall[1];for(let i=0;i<6;i++){const yy=sy-sr*.08-i*sr*.15;cx.fillRect(sx-sr,yy,sr*2,2+i*.6)}
  cx.strokeStyle='#38f2ff';cx.lineWidth=1.5;cx.fillStyle='#1a0533';cx.beginPath();cx.moveTo(0,yw);for(let i=0;i<=10;i++){const px=i*W/10+par*.4;cx.lineTo(px,yw-H*(.03+.06*Math.abs(Math.sin(i*2.3))))}cx.lineTo(W,yw);cx.fill();cx.stroke();
  cx.fillStyle='#fff9';for(let i=0;i<40;i++)cx.fillRect((i*97.3%W),(i*41.9%(yw*.5)),1.5,1.5)}
 if(sc.deco==='space'){for(let i=0;i<120;i++){const tw=.5+.5*Math.sin(t*(1+i%5)+i);cx.fillStyle=`rgba(255,255,255,${.35+.6*tw})`;const s=i%9?1.2:2.2;cx.fillRect(((i*137.5+par*.1)%W+W)%W,(i*61.7%(yw*.95)),s,s)}
  const px=W*.78+par*.25,py=yw*.32,pr=H*.07,pg=cx.createRadialGradient(px-pr*.4,py-pr*.4,pr*.1,px,py,pr);pg.addColorStop(0,'#ffb27a');pg.addColorStop(1,'#8a3f1a');
  cx.strokeStyle='#ffd9b0aa';cx.lineWidth=3;cx.beginPath();cx.ellipse(px,py,pr*1.7,pr*.35,-.3,Math.PI,0);cx.stroke();cx.fillStyle=pg;cx.beginPath();cx.arc(px,py,pr,0,7);cx.fill();cx.beginPath();cx.ellipse(px,py,pr*1.7,pr*.35,-.3,0,Math.PI);cx.stroke();
  const ex=W*.18+par*.12,ey=yw*.6,er=H*.035,eg=cx.createRadialGradient(ex-er*.3,ey-er*.3,1,ex,ey,er);eg.addColorStop(0,'#9fe3ff');eg.addColorStop(1,'#1b5fa8');cx.fillStyle=eg;cx.beginPath();cx.arc(ex,ey,er,0,7);cx.fill()}
 if(sc.deco==='sea'){cx.fillStyle='#fff3b0';cx.beginPath();cx.arc(W*.72+par*.3,yw-H*.2,H*.07,0,7);cx.fill();cx.fillStyle='#2b8fb0';cx.fillRect(0,yw-H*.16,W,H*.16);cx.fillStyle='#ffffff55';for(let i=0;i<10;i++)cx.fillRect((i*W/8+t*12)%W,yw-H*.15+(i%4)*6,W*.06,2)}
 if(sc.deco==='banner'&&banners.length){const bw=Math.min(44,W*.1),gap=bw*1.6;
  banners.forEach((b,i)=>{const x=W/2+(i%2?1:-1)*(Math.max(W*.36,bw*3)+Math.floor(i/2)*gap)+par*.12,top=yw*.1,bot=yw*.5;cx.fillStyle=b.c;cx.beginPath();cx.moveTo(x-bw/2,top);cx.lineTo(x+bw/2,top);cx.lineTo(x+bw/2,bot);cx.lineTo(x,bot+bw*.35);cx.lineTo(x-bw/2,bot);cx.closePath();cx.fill();
   cx.fillStyle='rgba(0,0,0,.18)';cx.fillRect(x-bw/2,top,bw,bw*.14);cx.fillStyle=b.t||'#fff';cx.textAlign='center';
   cx.font=Math.round(bw*.42)+'px Bungee,sans-serif';cx.fillText(b.v,x,top+(bot-top)*.5);cx.font='600 '+Math.round(bw*.24)+'px Rubik,sans-serif';cx.fillText(b.l,x,top+(bot-top)*.5+bw*.38)})}
 if(sc.deco==='crowd'){for(const c of DECO.crowd){cx.fillStyle=c.c+'aa';const px=((c.x*W*1.6+par)%(W*1.6)+W*1.6)%(W*1.6)-W*.3;cx.beginPath();cx.arc(px,yw*.35+c.y*yw*.45+Math.sin(t*6+c.x*40)*hype*3,2.4,0,7);cx.fill()}
  for(const s of[-1,1]){const gg=cx.createLinearGradient(0,0,0,H);gg.addColorStop(0,'#ffffff55');gg.addColorStop(1,'#ffffff00');cx.fillStyle=gg;const sw=Math.sin(t*.7)*W*.08*s;cx.beginPath();cx.moveTo(W/2+s*W*.35,0);cx.lineTo(W/2+s*W*.08-W*.12+sw,H);cx.lineTo(W/2+s*W*.08+W*.12+sw,H);cx.fill()}}
 if(sc.deco==='snow'){cx.fillStyle='#2f5d48';for(let i=0;i<12;i++){const x=((i*W/6+par)%(W*2)+W*2)%(W*2)-W*.4,h=H*(.12+(i%3)*.04);cx.beginPath();cx.moveTo(x,yw-h);cx.lineTo(x-h*.35,yw);cx.lineTo(x+h*.35,yw);cx.fill()}}
 // floor: apron, court, two-tone 3pt area, paint
 g=cx.createLinearGradient(0,yw,0,H);g.addColorStop(0,sc.apron);g.addColorStop(1,shade(sc.apron,-.25));cx.fillStyle=g;cx.fillRect(0,yw,W,H-yw);
 fillQ([[-7.5,0,-1.575],[7.5,0,-1.575],[7.5,0,40],[-7.5,0,40]],sc.out3);
 const A=Math.asin(6.6/6.75),zc=6.75*Math.cos(A),arc=[[-6.6,0,-1.575],[-6.6,0,zc]];for(let i=0;i<=30;i++){const a=-A+2*A*i/30;arc.push([6.75*Math.sin(a),0,6.75*Math.cos(a)])}arc.push([6.6,0,zc],[6.6,0,-1.575]);fillQ(arc,sc.in3);
 if(sc.planks){cx.strokeStyle=sc.planks+'55';cx.lineWidth=1;for(let x=-7.5;x<=7.5;x+=.42){poly(floorLine(u=>[x,-1.575+u*24],6));cx.stroke()}}
 fillQ([[-2.45,.003,-1.575],[2.45,.003,-1.575],[2.45,.003,4.225],[-2.45,.003,4.225]],sc.paint);
 cx.strokeStyle=sc.line;cx.lineWidth=Math.max(1.5,F/240);cx.lineJoin='round';
 const ln=a=>{poly(a);cx.stroke()};
 ln(floorLine(u=>[-7.5+15*u,-1.575],8));ln(floorLine(u=>[-7.5,-1.575+30*u],12));ln(floorLine(u=>[7.5,-1.575+30*u],12));
 ln(floorLine(u=>[-2.45,-1.575+5.8*u],4));ln(floorLine(u=>[2.45,-1.575+5.8*u],4));ln(floorLine(u=>[-2.45+4.9*u,4.225],4));
 ln(floorLine(u=>{const a=Math.PI*u;return[-1.8*Math.cos(a),4.225+1.8*Math.sin(a)]},24));
 ln(floorLine(u=>{const a=-A+2*A*u;return[6.75*Math.sin(a),6.75*Math.cos(a)]},40));
 ln(floorLine(u=>[-6.6,-1.575+u*(zc+1.575)],3));ln(floorLine(u=>[6.6,-1.575+u*(zc+1.575)],3));
 ln(floorLine(u=>{const a=-Math.PI/2+Math.PI*u;return[1.25*Math.sin(a),1.25*Math.cos(a)]},16));
 cx.globalAlpha=.35;ln(floorLine(u=>{const a=Math.PI*2*u;return[.85*Math.sin(a),2.1+.85*Math.cos(a)]},28));cx.globalAlpha=1;
 // court spotlight
 const sp=proj(hoop.x*.5,0,1.8);if(sp){const rg=cx.createRadialGradient(sp.x,sp.y,0,sp.x,sp.y,sp.k*6);rg.addColorStop(0,'rgba(255,255,255,.16)');rg.addColorStop(1,'rgba(255,255,255,0)');cx.fillStyle=rg;cx.fillRect(0,yw,W,H-yw)}
}
function shade(hex,a){const n=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16));return'rgb('+n.map(v=>Math.round(a<0?v*(1+a):v+(255-v)*a)).join(',')+')'}

const PANTS=['#2b3a55','#1f1f24','#4a3b2a','#3b4f6b','#5a5f66'];
function person(q,sc,t,dim){const p=proj(q.x,q.y,q.z);if(!p||p.x<-40||p.x>W+40||p.y<-60)return;const k=p.k*q.sz;
 const cheer=hype>.35,three=threeT>0&&q.ph%1<.85,aww=missT>.2&&!cheer&&!three,bob=Math.sin(t*2.2+q.ph)*.012;
 const stand=(cheer&&q.ty===0)||three;
 const jump=(q.ty===0&&cheer?Math.max(0,Math.sin(t*8+q.ph))*hype*.3:q.ty===2&&cheer?Math.max(0,Math.sin(t*6+q.ph))*hype*.15:0)+bob;
 const shirt=sh2(sc.shirts[q.sh],-dim),skin=sh2(SKIN[q.sk],-dim),hair=HAIR[q.hc],pants=sh2(PANTS[q.sk],-dim),feet=p.y-jump*k;
 const bx=p.x,by=feet-(stand?.62:.34)*k;
 if(k<7){cx.fillStyle=pants;cx.fillRect(bx-.12*k,by,.24*k,feet-by);cx.fillStyle=shirt;cx.fillRect(bx-.17*k,by-.44*k,.34*k,.44*k);cx.fillStyle=skin;cx.fillRect(bx-.09*k,by-.64*k,.18*k,.18*k);return}
 // legs: seated = short thighs toward us + shins down; standing = straight legs
 cx.fillStyle=pants;
 if(stand){cx.fillRect(bx-.14*k,by-.02*k,.13*k,feet-by);cx.fillRect(bx+.01*k,by-.02*k,.13*k,feet-by)}
 else{cx.beginPath();cx.roundRect?cx.roundRect(bx-.16*k,by-.04*k,.32*k,.14*k,.05*k):cx.rect(bx-.16*k,by-.04*k,.32*k,.14*k);cx.fill();cx.fillRect(bx-.14*k,by+.06*k,.11*k,feet-by-.06*k);cx.fillRect(bx+.03*k,by+.06*k,.11*k,feet-by-.06*k)}
 cx.fillStyle=q.hc%2?'#f2f2f2':'#1d1d22';cx.beginPath();cx.ellipse(bx-.085*k,feet,.08*k,.04*k,0,0,7);cx.ellipse(bx+.085*k,feet,.08*k,.04*k,0,0,7);cx.fill();
 const hy=by-.56*k,hr=.1*k;
 if(q.hs===3){cx.fillStyle=hair;cx.beginPath();cx.arc(bx,hy-.02*k,hr*1.4,0,7);cx.fill()}
 if(q.hs===1){cx.fillStyle=hair;cx.fillRect(bx-hr*1.05,hy-.02*k,hr*2.1,.2*k)}
 cx.fillStyle=shirt;cx.beginPath();cx.moveTo(bx-.15*k,by);cx.lineTo(bx-.19*k,by-.34*k);cx.quadraticCurveTo(bx-.19*k,by-.44*k,bx-.08*k,by-.44*k);cx.lineTo(bx+.08*k,by-.44*k);cx.quadraticCurveTo(bx+.19*k,by-.44*k,bx+.19*k,by-.34*k);cx.lineTo(bx+.15*k,by);cx.closePath();cx.fill();
 if(q.st){cx.fillStyle='rgba(255,255,255,.75)';cx.fillRect(bx-.17*k,by-.3*k,.34*k,.05*k)}
 cx.fillStyle=skin;cx.fillRect(bx-.035*k,by-.49*k,.07*k,.06*k);
 const S1=[bx-.17*k,by-.38*k],S2=[bx+.17*k,by-.38*k];let L,R,threeHands=[];
 if(three){R=[[bx+.24*k,by-.6*k],[bx+.25*k,by-.8*k]];threeHands.push(R[1]);
  if(q.arm>1){L=[[bx-.24*k,by-.6*k],[bx-.25*k,by-.8*k]];threeHands.push(L[1])}else L=[[bx-.2*k,by-.14*k],[bx-.08*k,by-.06*k]]}
 else if(cheer&&q.ty!==1){const w=Math.sin(t*11+q.ph)*.35;L=[[bx-.27*k,by-.55*k],[bx-(.25+w*.1)*k,by-(.72+q.arm*.05)*k]];R=[[bx+.27*k,by-.55*k],[bx+(.25-w*.1)*k,by-(.72+q.arm*.05)*k]]}
 else if(cheer){const c=Math.abs(Math.sin(t*14+q.ph));L=[[bx-.22*k,by-.2*k],[bx-(.03+.06*c)*k,by-.32*k]];R=[[bx+.22*k,by-.2*k],[bx+(.03+.06*c)*k,by-.32*k]]}
 else if(aww){L=[[bx-.26*k,by-.5*k],[bx-.1*k,by-.64*k]];R=[[bx+.26*k,by-.5*k],[bx+.1*k,by-.64*k]]}
 else{L=[[bx-.2*k,by-.14*k],[bx-.08*k,by-.06*k]];R=[[bx+.2*k,by-.14*k],[bx+.08*k,by-.06*k]]}
 cx.lineCap='round';cx.lineJoin='round';
 for(const[s,a]of[[S1,L],[S2,R]]){cx.strokeStyle=shirt;cx.lineWidth=.08*k;cx.beginPath();cx.moveTo(s[0],s[1]);cx.lineTo(a[0][0],a[0][1]);cx.stroke();
  cx.strokeStyle=skin;cx.lineWidth=.065*k;cx.beginPath();cx.moveTo(a[0][0],a[0][1]);cx.lineTo(a[1][0],a[1][1]);cx.stroke();cx.fillStyle=skin;cx.beginPath();cx.arc(a[1][0],a[1][1],.045*k,0,7);cx.fill()}
 // three-point salute: three raised fingers on each raised hand
 if(threeHands.length){cx.strokeStyle=skin;cx.lineWidth=Math.max(1,.028*k);cx.beginPath();for(const[hx2,hy2]of threeHands)for(let f=-1;f<=1;f++){cx.moveTo(hx2+f*.025*k,hy2-.02*k);cx.lineTo(hx2+f*.04*k,hy2-.11*k)}cx.stroke()}
 if(q.acc&&cheer&&!three&&q.ty!==1){const[hx2,hy2]=R[1];cx.fillStyle=sc.paint;cx.beginPath();cx.roundRect?cx.roundRect(hx2-.06*k,hy2-.3*k,.12*k,.32*k,.03*k):cx.rect(hx2-.06*k,hy2-.3*k,.12*k,.32*k);cx.fill();cx.fillRect(hx2-.02*k,hy2-.42*k,.04*k,.14*k)}
 cx.fillStyle=skin;cx.beginPath();cx.arc(bx,hy,hr,0,7);cx.fill();
 cx.fillStyle=hair;
 if(q.hs===0||q.hs===1||q.hs===3){cx.beginPath();cx.arc(bx,hy-.015*k,hr*1.04,Math.PI*1.05,Math.PI*1.95);cx.fill()}
 if(q.hs===2){cx.fillStyle=sh2(sc.shirts[(q.sh+2)%5],-dim);cx.beginPath();cx.arc(bx,hy-.02*k,hr*1.05,Math.PI,0);cx.fill();cx.fillRect(bx-hr*.2,hy-.035*k,hr*1.4,.03*k)}
 if(k>15){cx.fillStyle='#1a1210';cx.beginPath();cx.arc(bx-.035*k,hy+.005*k,.012*k,0,7);cx.arc(bx+.035*k,hy+.005*k,.012*k,0,7);cx.fill();
  if(cheer||aww||three){cx.fillStyle='#5a1a1a';cx.beginPath();cx.ellipse(bx,hy+.05*k,.025*k,(aww?.018:.025)*k,0,0,7);cx.fill()}
  else{cx.strokeStyle='#5a2a1a';cx.lineWidth=Math.max(1,.01*k);cx.beginPath();cx.arc(bx,hy+.035*k,.03*k,.2,Math.PI-.2);cx.stroke()}}}

function drawStands(sc,t){
 for(const{row,a}of CROWD.back){const zf=-4-row*.55,X=8.3+row*.55,yb=.45*row,yt=yb+.45;
  fillQ([[-X,yt,zf],[X,yt,zf],[X,yt,zf-.55],[-X,yt,zf-.55]],sc.seats[0]);fillQ([[-X,yb,zf],[X,yb,zf],[X,yt,zf],[-X,yt,zf]],sc.seats[1]);for(const q of a)person(q,sc,t,.12+row*.06)}
 // LED board along the baseline: animated light segments, no text
 const z=-3.3;fillQ([[-8,0,z],[8,0,z],[8,.85,z],[-8,.85,z]],'#0c0b10');
 const c1=sc.paint==='#2f5fa0'?'#6fa8ff':shade(sc.paint,.35);
 // LEDs blink: a running chase that switches pattern every few seconds; after a basket the whole board flashes
 const pat=Math.floor(t/4)%3,step=Math.floor(t*(pat===2?3:7)),fl=ledFlash>0;
 for(let i=0;i<32;i++){const x=-8+i*.5;let lit,col=i%2?c1:'#ffb03a';
  if(fl){lit=(Math.floor(ledFlash*10)+i)%2===0;col=ledGold?'#ffd23a':i%2?'#ffffff':c1}
  else if(pat===0)lit=(i+step)%6<3;else if(pat===1)lit=Math.abs(((step%32)-i))<3||Math.abs((31-(step%32))-i)<3;else lit=step%2===i%2;
  cx.globalAlpha=lit?1:.18;fillQ([[x+.04,.12,z+.01],[x+.46,.12,z+.01],[x+.46,.73,z+.01],[x+.04,.73,z+.01]],col)}cx.globalAlpha=1;
 for(const k of['L','R'])for(const{row,a}of CROWD[k]){const s=k==='L'?-1:1,xf=s*(8.3+row*.55),yb=.45*row,yt=yb+.45;
  fillQ([[xf,yt,-4],[xf,yt,40],[xf+s*.55,yt,40],[xf+s*.55,yt,-4]],sc.seats[0]);fillQ([[xf,yb,-4],[xf,yb,40],[xf,yt,40],[xf,yt,-4]],sc.seats[1]);for(const q of a)person(q,sc,t,row*.05)}}
// solid box: draws only the faces turned toward the camera
function box(x0,x1,y0,y1,z0,z1,col,noFront){
 if(cam.y>y1)fillQ([[x0,y1,z0],[x1,y1,z0],[x1,y1,z1],[x0,y1,z1]],sh2(col,.18));
 if(cam.y<y0)fillQ([[x0,y0,z0],[x1,y0,z0],[x1,y0,z1],[x0,y0,z1]],sh2(col,-.4));
 if(cam.x<x0)fillQ([[x0,y0,z0],[x0,y0,z1],[x0,y1,z1],[x0,y1,z0]],sh2(col,-.25));
 if(cam.x>x1)fillQ([[x1,y0,z0],[x1,y0,z1],[x1,y1,z1],[x1,y1,z0]],sh2(col,-.25));
 if(!noFront&&cam.z>z1)fillQ([[x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1]],col)}

// 3D-looking ball: seams are great circles on a sphere, rotated by the ball's spin
const SEAMS=[t=>[0,Math.cos(t),Math.sin(t)],t=>[Math.cos(t),Math.sin(t),0],t=>[.62,.785*Math.cos(t),.785*Math.sin(t)],t=>[-.62,.785*Math.cos(t),.785*Math.sin(t)]];
function drawBall(c,x,y,r,sk,rot){c.save();
 if(sk.glow){c.shadowColor=sk.glow;c.shadowBlur=r*.9;c.fillStyle=sk.base;c.beginPath();c.arc(x,y,r,0,7);c.fill();c.shadowBlur=0}
 c.beginPath();c.arc(x,y,r,0,7);c.clip();
 if(sk.metal){const g=c.createLinearGradient(x-r,y-r,x+r,y+r);g.addColorStop(0,sk.metal[0]);g.addColorStop(.5,sk.metal[1]);g.addColorStop(1,sk.metal[2]);c.fillStyle=g}else c.fillStyle=sk.base;
 c.fillRect(x-r,y-r,2*r,2*r);
 if(sk.alt){c.save();c.translate(x,y);c.rotate(.35+rot*.0);c.fillStyle=sk.alt;c.fillRect(0,-r,r,2*r);c.restore()}
 if(sk.dots){c.fillStyle='#fff';for(const[dx,dy]of DOTS){const a=rot*.3,X=dx*Math.cos(a)-dy*Math.sin(a),Y=dx*Math.sin(a)+dy*Math.cos(a);c.beginPath();c.arc(x+X*r,y+Y*r,Math.max(.8,r*.05),0,7);c.fill()}}
 c.globalAlpha=.45;c.fillStyle=c.createPattern(PEB,'repeat');c.fillRect(x-r,y-r,2*r,2*r);c.globalAlpha=1;
 const cp=Math.cos(rot),spn=Math.sin(rot),cb=Math.cos(.7),sb=Math.sin(.7),ct=Math.cos(.35),st=Math.sin(.35);
 c.strokeStyle=sk.seam;c.lineWidth=Math.max(1,r*.075);c.lineCap='round';c.beginPath();
 for(const f of SEAMS){let on=false;for(let i=0;i<=48;i++){let[X,Y,Z]=f(i/48*Math.PI*2);const X1=X*cb+Z*sb,Z1=-X*sb+Z*cb,Y2=Y*cp-Z1*spn,Z2=Y*spn+Z1*cp;
  if(Z2<0){on=false;continue}const px=x+(X1*ct-Y2*st)*r,py=y+(X1*st+Y2*ct)*r;on?c.lineTo(px,py):c.moveTo(px,py);on=true}}c.stroke();
 const g=c.createRadialGradient(x-r*.35,y-r*.4,r*.05,x,y,r*1.05);g.addColorStop(0,'rgba(255,255,255,.5)');g.addColorStop(.35,'rgba(255,255,255,0)');g.addColorStop(.8,'rgba(0,0,0,.12)');g.addColorStop(1,'rgba(0,0,0,.55)');c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r);
 c.restore();c.strokeStyle='rgba(0,0,0,.35)';c.lineWidth=1;c.beginPath();c.arc(x,y,r,0,7);c.stroke()}
const DOTS=[[-.5,-.3],[.2,-.6],[.55,.1],[-.2,.45],[.1,.05],[-.65,.25],[.4,.55],[-.35,-.7]];

function rimPts(y,r,n=24){const a=[];for(let i=0;i<=n;i++){const t=i/n*Math.PI*2;a.push({p:proj(hoop.x+Math.cos(t)*r,y,hoop.z+Math.sin(t)*r),z:Math.sin(t)})}return a}
function drawHalf(pts,front,col,w){cx.strokeStyle=col;cx.lineWidth=w;cx.lineCap='round';cx.beginPath();let on=false;for(const q of pts){if(!q.p||(q.z>=0)!==front){on=false;continue}on?cx.lineTo(q.p.x,q.p.y):cx.moveTo(q.p.x,q.p.y);on=true}cx.stroke()}

function draw(dt){
 const sc=skin.scene,sk=ball.money?MONEY_BALL:skin.ball,t=performance.now()/1000;cx.clearRect(0,0,W,H);
 hype+=((S.streak>=3?.5:.13)-hype)*Math.min(1,dt*.7);ledFlash=Math.max(0,ledFlash-dt);missT=Math.max(0,missT-dt);threeT=Math.max(0,threeT-dt);crowdLevel(S.paused?-1:S.active?hype:.03);
 drawBg(sc,t);drawStands(sc,t);
 // ball shadow
 const sh=proj(ball.x,0,ball.z);if(sh){const k=Math.max(.25,1-ball.y/6);cx.fillStyle='rgba(0,0,0,'+(.32*k)+')';cx.beginPath();cx.ellipse(sh.x,sh.y,BALL_R*sh.k*1.1*k,BALL_R*sh.k*.35*k,0,0,7);cx.fill()}
 // stanchion modelled on a portable gym unit: blue ballast box, tapered blue pad, white pole and boom arm
 const HP=skin.hoop||HOOPS[0],BZ=-2.7,hx=hoop.x,BLUE=HP.base,WHITE=HP.pole,RIM=HP.rim,RIMD=sh2(RIM,-.6),RIMM=sh2(RIM,-.25);
 box(hx-.6,hx+.6,0,.4,BZ-.6,BZ+.4,BLUE);
 {const b0=[hx-.45,.4,BZ+.3],b1=[hx+.45,.4,BZ+.3],t0=[hx-.2,1.45,BZ+.0],t1=[hx+.2,1.45,BZ+.0],c0=[hx-.45,.4,BZ-.5],c1=[hx+.45,.4,BZ-.5],u0=[hx-.2,1.45,BZ-.4],u1=[hx+.2,1.45,BZ-.4];
  if(cam.x<hx)fillQ([c0,b0,t0,u0],sh2(BLUE,-.28));else fillQ([b1,c1,u1,t1],sh2(BLUE,-.28));
  fillQ([b0,b1,t1,t0],BLUE);fillQ([t0,t1,u1,u0],sh2(BLUE,.15));
  const m0=proj(hx-.33,.92,BZ+.16),m1=proj(hx+.33,.92,BZ+.16);if(m0&&m1){cx.strokeStyle=sh2(BLUE,-.35);cx.lineWidth=Math.max(1,m0.k*.02);cx.beginPath();cx.moveTo(m0.x,m0.y);cx.lineTo(m1.x,m1.y);cx.stroke()}}
 box(hx-.08,hx+.08,1.45,hoop.y-.05,BZ-.28,BZ-.12,WHITE);
 {const tube=(a,b,w)=>{const p=proj(...a),q=proj(...b);if(!p||!q)return;cx.lineCap='round';cx.strokeStyle='#9aa3ad';cx.lineWidth=Math.max(3,p.k*w*1.25);cx.beginPath();cx.moveTo(p.x,p.y);cx.lineTo(q.x,q.y);cx.stroke();cx.strokeStyle=WHITE;cx.lineWidth=Math.max(2,p.k*w);cx.stroke()};
  tube([hx,hoop.y-.05,BZ-.2],[hx,hoop.y+.12,BOARD_Z-.07],.11);
  tube([hx,hoop.y-.35,BZ-.2],[hx,hoop.y-.12,BOARD_Z-.07],.09);
  tube([hx,1.6,BZ-.15],[hx,hoop.y-.3,BZ+.9],.08);
  for(let i=1;i<4;i++){const u=i/4;tube([hx,hoop.y-.05+.17*u,BZ-.3+(BOARD_Z-.07-BZ+.3)*u],[hx,hoop.y-.35+.23*u,BZ-.3+(BOARD_Z-.07-BZ+.3)*(u+.12>1?1:u+.12)],.035)}}
 // backboard: dark edges with thickness, glass front, reflections, target, pad and shot clock
 box(hx-.9,hx+.9,hoop.y-.15,hoop.y+.9,BOARD_Z-.06,BOARD_Z,'#cfd5db',true);
 const bc=[proj(hx-.9,hoop.y-.15,BOARD_Z),proj(hx+.9,hoop.y-.15,BOARD_Z),proj(hx+.9,hoop.y+.9,BOARD_Z),proj(hx-.9,hoop.y+.9,BOARD_Z)];
 if(bc.every(Boolean)){const k=bc[0].k,g=cx.createLinearGradient(bc[3].x,bc[3].y,bc[1].x,bc[1].y);g.addColorStop(0,'rgba(215,236,255,.75)');g.addColorStop(.6,'rgba(255,255,255,.42)');g.addColorStop(1,'rgba(200,225,250,.58)');
  cx.fillStyle=g;poly(bc,true);cx.fill();cx.lineJoin='round';cx.strokeStyle=sh2(HP.frame,-.35);cx.lineWidth=Math.max(4,k*.1);cx.stroke();cx.strokeStyle=HP.frame;cx.lineWidth=Math.max(3,k*.075);cx.stroke();
  const m=(a,b,u)=>({x:a.x+(b.x-a.x)*u,y:a.y+(b.y-a.y)*u});cx.fillStyle='rgba(255,255,255,.4)';
  poly([m(bc[3],bc[2],.06),m(bc[3],bc[2],.22),m(bc[0],bc[1],.12),m(bc[0],bc[1],-.04)],true);cx.fill();cx.fillStyle='rgba(255,255,255,.22)';poly([m(bc[3],bc[2],.28),m(bc[3],bc[2],.34),m(bc[0],bc[1],.24),m(bc[0],bc[1],.18)],true);cx.fill();
  cx.strokeStyle=HP.frame;cx.lineWidth=Math.max(2,k*.05);poly([proj(hx-.295,hoop.y,BOARD_Z),proj(hx+.295,hoop.y,BOARD_Z),proj(hx+.295,hoop.y+.45,BOARD_Z),proj(hx-.295,hoop.y+.45,BOARD_Z)],true);cx.stroke()}
 box(hx-.93,hx+.93,hoop.y-.3,hoop.y-.15,BOARD_Z-.08,BOARD_Z+.05,BLUE);box(hx-.93,hx-.85,hoop.y-.15,hoop.y+.3,BOARD_Z-.08,BOARD_Z+.05,BLUE);box(hx+.85,hx+.93,hoop.y-.15,hoop.y+.3,BOARD_Z-.08,BOARD_Z+.05,BLUE);
 shotClock(hx,t);
 const bp=proj(ball.x,ball.y,ball.z),inside=Math.hypot(ball.x-hoop.x,ball.z-hoop.z)<RIM_R+BALL_R&&ball.y<hoop.y+.05&&ball.y>hoop.y-.6;
 const rim=rimPts(hoop.y,RIM_R,32),rw=Math.max(2.5,(rim[0].p?rim[0].p.k:40)*.042);
 // rim bracket: solid plate from board to rim
 box(hx-.08,hx+.08,hoop.y-.08,hoop.y-.01,BOARD_Z,hoop.z-RIM_R+.03,RIMM);
 drawHalf(rim,false,RIMD,rw*1.5);drawHalf(rim,false,RIMM,rw);
 if(bp&&inside)drawBall(cx,bp.x,bp.y,BALL_R*bp.k,sk,ball.rot);
 // net: 12 hooks, 4 rows of diamond mesh, cords sag a little; back cords faint so the front mesh reads clearly
 hoop.net=Math.max(0,hoop.net-dt*1.6);const sw=Math.sin(t*25)*hoop.net*.05,nk=rim[0].p?rim[0].p.k:40;
 const NR=[[0,RIM_R],[.13,.198],[.26,.172],[.37,.152],[.46,.138]],NP=24;
 const rings=NR.map(([dy,rr],j)=>{const y=j?hoop.y-dy-hoop.net*dy*.25:hoop.y,R=j?rr+(j%2?sw:-sw)*(j/4):RIM_R,a=[];
  for(let i=0;i<NP;i++){const th=i/NP*Math.PI*2,X=hoop.x+Math.cos(th)*R,Z=hoop.z+Math.sin(th)*R;a.push({X,Y:y,Z,p:proj(X,y,Z),front:Math.sin(th)>=0})}return a});
 {const L=[],Rr=[];for(const ring of rings){let lo=null,hi=null;for(const q of ring)if(q.p){if(!lo||q.p.x<lo.x)lo=q.p;if(!hi||q.p.x>hi.x)hi=q.p}if(lo){L.push(lo);Rr.unshift(hi)}}
  if(L.length>2){cx.fillStyle='rgba(255,255,255,.07)';poly([...L,...Rr],true);cx.fill()}}
 const cord=(a,b)=>{const m=proj((a.X+b.X)/2,(a.Y+b.Y)/2-.018,(a.Z+b.Z)/2);if(!a.p||!b.p||!m)return;cx.moveTo(a.p.x,a.p.y);cx.quadraticCurveTo(2*m.x-(a.p.x+b.p.x)/2,2*m.y-(a.p.y+b.p.y)/2,b.p.x,b.p.y)};
 const mesh=front=>{cx.beginPath();for(let r=0;r<NR.length-1;r++)for(let i=r%2;i<NP;i+=2){const a=rings[r][i];if(a.front!==front)continue;cord(a,rings[r+1][(i+1)%NP]);cord(a,rings[r+1][(i+NP-1)%NP])}cx.stroke()};
 const nw=Math.max(1.2,nk*.018);cx.lineCap='round';
 cx.globalAlpha=.45;cx.strokeStyle=HP.net;cx.lineWidth=nw*(HP.chain?1.1:.75);mesh(false);cx.globalAlpha=1;
 cx.save();cx.translate(0,1);cx.strokeStyle='rgba(0,0,0,.18)';cx.lineWidth=nw;mesh(true);cx.restore();
 if(HP.glow){cx.shadowColor=HP.glow;cx.shadowBlur=8}if(HP.chain)cx.setLineDash([nw*1.4,nw*.7]);cx.strokeStyle=HP.net;cx.lineWidth=nw*(HP.chain?1.4:1);mesh(true);cx.setLineDash([]);cx.shadowBlur=0;
 drawHalf(rim,true,RIMD,rw*1.6);if(HP.glow){cx.shadowColor=HP.glow;cx.shadowBlur=14+6*Math.sin(t*4)}drawHalf(rim,true,RIM,rw);cx.shadowBlur=0;cx.save();cx.translate(0,-rw*.3);drawHalf(rim,true,sh2(RIM,.55),rw*.3);cx.restore();
 drawFx(dt,t);drawTrail(t);if(ball.state==='ready'){armsBack(bp);if(bp)drawAura(bp,t)}if(bp&&!inside)drawBall(cx,bp.x,bp.y,BALL_R*bp.k,sk,ball.rot);armsFront(bp,sc);
 // aim: predicted path (longer on easier modes) + power bar
 if(drag&&ball.state==='ready'&&bp){const dx=drag.x-drag.sx,dy=drag.sy-drag.y,p=Math.min(dy/(H*.6),1.2);if(dy>10){
  const v=calcShot(dx,dy),n=Math.round(cfg.pre*80);let x=ball.x,y=ball.y,z=ball.z,vy=v.vy;
  for(let i=1;i<=n;i++){vy-=G/60;x+=v.vx/60;y+=vy/60;z+=v.vz/60;if(y<0)break;if(i%3)continue;const q=proj(x,y,z);if(!q)continue;cx.globalAlpha=Math.max(.1,1-i/n)*.9;cx.fillStyle='#fff';cx.beginPath();cx.arc(q.x,q.y,Math.max(2,q.k*.035),0,7);cx.fill()}cx.globalAlpha=1;
  cx.fillStyle='#1c0f08aa';cx.fillRect(bp.x-BALL_R*bp.k*1.6-14,bp.y-50,10,100);cx.fillStyle=p>1?'#ff5a3a':'#ffb03a';cx.fillRect(bp.x-BALL_R*bp.k*1.6-14,bp.y+50-Math.min(1,p)*100,10,Math.min(1,p)*100)}}
 // pops
 cx.textAlign='center';for(const p of pops){p.t+=dt;const q=proj(p.x,p.y+p.t*.8,p.z);if(!q)continue;cx.globalAlpha=Math.max(0,1-p.t/1.2);cx.font=Math.round(Math.min(40,H*.045))+'px Bungee,sans-serif';cx.lineWidth=5;cx.strokeStyle='#1c0f08';cx.strokeText(p.txt,q.x,q.y);cx.fillStyle='#ffb03a';cx.fillText(p.txt,q.x,q.y);cx.globalAlpha=1}
 pops=pops.filter(p=>p.t<1.2);
 if(sc.deco==='snow'&&!RM){while(flakes.length<90)flakes.push({x:Math.random()*W,y:Math.random()*H,s:1+Math.random()*2.5});cx.fillStyle='#fff';for(const f of flakes){f.y+=f.s*40*dt;f.x+=Math.sin(f.y/30)*.4;if(f.y>H){f.y=-4;f.x=Math.random()*W}cx.fillRect(f.x,f.y,f.s,f.s)}}
 const vg=cx.createRadialGradient(W/2,H*.45,Math.min(W,H)*.35,W/2,H*.45,Math.max(W,H)*.8);vg.addColorStop(0,'rgba(0,0,0,0)');vg.addColorStop(1,'rgba(0,0,0,.38)');cx.fillStyle=vg;cx.fillRect(0,0,W,H);
}


// ---------- first-person shooting hand (right hand, seen from behind, close to the camera) ----------
// Soft, outline-free shading: every finger is a tapered cylinder with a cross gradient, two phalanges, a nail.
let armRise = 0, shotT = -1;
const cock = () => drag && ball.state === 'ready' ? Math.max(0, Math.min(1, (drag.sy - drag.y) / (H * .6))) : 0;
const ease = x => 1 - (1 - x) ** 3;
const SKB = '#e2ad86', SKD = '#a96f4b', SKL = '#f4cfae';
function cyl(x0, y0, x1, y1, w0, w1) {
  const dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy) || 1e-4, nx = -dy / L, ny = dx / L, a = Math.atan2(dy, dx);
  const g = cx.createLinearGradient(x0 + nx * w0 / 2, y0 + ny * w0 / 2, x0 - nx * w0 / 2, y0 - ny * w0 / 2);
  g.addColorStop(0, SKD); g.addColorStop(.35, SKB); g.addColorStop(.6, SKL); g.addColorStop(1, SKD);
  cx.beginPath(); cx.moveTo(x0 + nx * w0 / 2, y0 + ny * w0 / 2); cx.lineTo(x1 + nx * w1 / 2, y1 + ny * w1 / 2);
  cx.arc(x1, y1, w1 / 2, a + Math.PI / 2, a - Math.PI / 2, true); cx.lineTo(x0 - nx * w0 / 2, y0 - ny * w0 / 2);
  cx.arc(x0, y0, w0 / 2, a - Math.PI / 2, a + Math.PI / 2, true); cx.closePath(); cx.fillStyle = g; cx.fill();
}
// local units ~ hand width; origin at the wrist; fingers point to -y. flick 0..1 folds the fingers forward.
function drawHand(x, y, s, ang, flick) {
  cx.save(); cx.translate(x, y); cx.rotate(ang); cx.scale(s, s);
  cx.shadowColor = 'rgba(0,0,0,.28)'; cx.shadowBlur = 10; cx.shadowOffsetY = 4;
  // forearm
  let g = cx.createLinearGradient(-.75, 0, .75, 0); g.addColorStop(0, SKD); g.addColorStop(.4, SKB); g.addColorStop(.62, SKL); g.addColorStop(1, SKD);
  cx.beginPath(); cx.moveTo(-.44, 0); cx.bezierCurveTo(-.5, 1.5, -.7, 3, -.72, 5.5); cx.lineTo(.74, 5.5); cx.bezierCurveTo(.7, 3, .52, 1.5, .44, 0); cx.closePath(); cx.fillStyle = g; cx.fill();
  cx.shadowColor = 'transparent';
  // sweatband with soft knit shading
  g = cx.createLinearGradient(-.55, 0, .55, 0); g.addColorStop(0, '#c4470c'); g.addColorStop(.45, '#ff7a2e'); g.addColorStop(1, '#c4470c');
  cx.fillStyle = g; cx.beginPath(); cx.roundRect ? cx.roundRect(-.53, .1, 1.06, .46, .08) : cx.rect(-.53, .1, 1.06, .46); cx.fill();
  cx.fillStyle = 'rgba(255,255,255,.85)'; cx.fillRect(-.53, .29, 1.06, .07);
  // thumb: two segments, resting against the ball's side
  cyl(-.36, -.3, -.7, -.72 + flick * .3, .34, .29); cyl(-.7, -.72 + flick * .3, -.86, -1.05 + flick * .45, .28, .23);
  // fingers: [x at knuckle, length, spread]; middle finger longest; each curls slightly toward the middle
  const FI = [[-.32, .78, -.2], [-.1, .9, -.06], [.12, .86, .07], [.32, .66, .2]], kn = -.96;
  for (const [fx, len, sp] of FI) {
    const L = len * (1 - flick * .5), a1 = -Math.PI / 2 + sp * (1 - flick * .6) + flick * Math.PI * .9, a2 = a1 - sp * .55 + flick * .5;
    const mx = fx + Math.cos(a1) * L * .52, my = kn + Math.sin(a1) * L * .52, ex = mx + Math.cos(a2) * L * .48, ey = my + Math.sin(a2) * L * .48;
    cyl(fx, kn, mx, my, .25, .225); cyl(mx, my, ex, ey, .225, .19);
    // joint crease + nail
    cx.strokeStyle = 'rgba(120,70,45,.35)'; cx.lineWidth = .022; cx.beginPath(); cx.moveTo(mx - Math.cos(a1 + 1.57) * .07, my - Math.sin(a1 + 1.57) * .07); cx.lineTo(mx + Math.cos(a1 + 1.57) * .07, my + Math.sin(a1 + 1.57) * .07); cx.stroke();
    const nx = mx + Math.cos(a2) * L * .36, ny = my + Math.sin(a2) * L * .36, ng = cx.createLinearGradient(nx - .06, ny, nx + .06, ny);
    ng.addColorStop(0, '#e9b9a3'); ng.addColorStop(.5, '#fbe3d6'); ng.addColorStop(1, '#e9b9a3');
    cx.fillStyle = ng; cx.beginPath(); cx.ellipse(nx, ny, .062, .085, a2 + Math.PI / 2, 0, 7); cx.fill();
  }
  // back of the hand: rounded, lit from the upper right, with knuckles and faint tendons
  g = cx.createRadialGradient(.15, -.65, .05, 0, -.5, .75); g.addColorStop(0, SKL); g.addColorStop(.55, SKB); g.addColorStop(1, SKD);
  cx.beginPath(); cx.moveTo(-.44, 0); cx.bezierCurveTo(-.58, -.4, -.56, -.8, -.45, -1.02); cx.bezierCurveTo(-.15, -1.1, .2, -1.08, .45, -.98); cx.bezierCurveTo(.56, -.7, .52, -.3, .44, 0); cx.closePath();
  cx.fillStyle = g; cx.fill();
  for (const [fx] of FI) {
    const kg = cx.createRadialGradient(fx, -.95, 0, fx, -.95, .11); kg.addColorStop(0, 'rgba(255,225,200,.7)'); kg.addColorStop(1, 'rgba(255,225,200,0)');
    cx.fillStyle = kg; cx.beginPath(); cx.arc(fx, -.95, .11, 0, 7); cx.fill();
    cx.strokeStyle = 'rgba(150,95,60,.18)'; cx.lineWidth = .035; cx.beginPath(); cx.moveTo(fx * .4, -.12); cx.quadraticCurveTo(fx * .8, -.5, fx * .95, -.86); cx.stroke();
  }
  cx.restore();
}
function anchor(bp) { if (ball.state === 'ready' && bp) return { x: bp.x, y: bp.y, r: BALL_R * bp.k }; const p = proj(spot.x, REL_Y, spot.z); return p && { x: p.x, y: p.y, r: BALL_R * p.k } }
function armsBack() { /* the hand is closer to the camera than the ball: everything is drawn in armsFront */ }
function armsFront(bp) {
  return; // first-person hand removed (looked artificial)
  const a = anchor(bp); if (!a) return; const r = a.r, s = r * 1.1;
  if (ball.state === 'ready') {
    const off = (1 - ease(armRise)) * H * .5;
    if (!off) { const sg = cx.createRadialGradient(a.x + r * .25, a.y + r * .55, 0, a.x + r * .25, a.y + r * .55, r * .9); sg.addColorStop(0, 'rgba(0,0,0,.28)'); sg.addColorStop(1, 'rgba(0,0,0,0)'); cx.fillStyle = sg; cx.beginPath(); cx.arc(a.x, a.y, r, 0, 7); cx.fill() }
    drawHand(a.x + r * .45, a.y + r * 2.0 + off, s, -.22, 0); return;
  }
  if (shotT < 0) return;
  const e = ease(Math.min(1, shotT / .2)), flick = Math.min(1, Math.max(0, (shotT - .1) / .18));
  const back = Math.max(0, Math.min(1, (shotT - .5) / .35)) * H * .7; if (back >= H * .7) return;
  drawHand(a.x + r * (.45 - e * .3), a.y + r * (2.0 - e * 2.6) + back, s, -.22 + e * .2, flick);
}

// shot clock above the board: two posts, steel-framed housing, recessed LED panel with unlit "88" ghost digits,
// tenths in the last 5 s and a red light bar that pulses in the last 10 s
const SEG7={0:'abcdef',1:'bc',2:'abged',3:'abgcd',4:'fgbc',5:'afgcd',6:'afgedc',7:'abc',8:'abcdefg',9:'abcdfg'};
function seg7(ch,x,y,w,h){const t=w*.25,g=t*.16,sk=w*.14,P=(px,py)=>[x+px+sk*(1-py/h),y+py],hs=(y0,x0,x1)=>[P(x0,y0),P(x0+t/2,y0-t/2),P(x1-t/2,y0-t/2),P(x1,y0),P(x1-t/2,y0+t/2),P(x0+t/2,y0+t/2)],vs=(x0,y0,y1)=>[P(x0,y0),P(x0+t/2,y0+t/2),P(x0+t/2,y1-t/2),P(x0,y1),P(x0-t/2,y1-t/2),P(x0-t/2,y0+t/2)];
 const S7={a:hs(t/2,t/2+g,w-t/2-g),g:hs(h/2,t/2+g,w-t/2-g),d:hs(h-t/2,t/2+g,w-t/2-g),f:vs(t/2,t/2+g,h/2-g),b:vs(w-t/2,t/2+g,h/2-g),e:vs(t/2,h/2+g,h-t/2-g),c:vs(w-t/2,h/2+g,h-t/2-g)};
 cx.beginPath();for(const k of SEG7[ch]||''){const q=S7[k];cx.moveTo(q[0][0],q[0][1]);for(let i=1;i<6;i++)cx.lineTo(q[i][0],q[i][1]);cx.closePath()}}
function shotClock(hx,t){
 box(hx-.2,hx-.15,hoop.y+.88,hoop.y+.97,BOARD_Z-.07,BOARD_Z-.02,'#8d949c');box(hx+.15,hx+.2,hoop.y+.88,hoop.y+.97,BOARD_Z-.07,BOARD_Z-.02,'#8d949c');
 box(hx-.38,hx+.38,hoop.y+.96,hoop.y+1.32,BOARD_Z-.14,BOARD_Z+.02,'#1d2026');
 const tl=proj(hx-.38,hoop.y+1.32,BOARD_Z+.02),br=proj(hx+.38,hoop.y+.96,BOARD_Z+.02);if(!tl||!br)return;
 const X=tl.x,Y=tl.y,Wd=br.x-tl.x,Hd=br.y-tl.y,u=Hd/36;
 cx.lineWidth=Math.max(1.5,u*1.6);cx.strokeStyle='#5d6570';cx.strokeRect(X,Y,Wd,Hd);cx.strokeStyle='rgba(255,255,255,.18)';cx.lineWidth=Math.max(1,u*.8);cx.beginPath();cx.moveTo(X+u,Y+u);cx.lineTo(X+Wd-u,Y+u);cx.stroke();
 const px=X+u*3.5,py=Y+u*3.5,pw=Wd-u*7,ph=Hd-u*12,gr=cx.createLinearGradient(0,py,0,py+ph);gr.addColorStop(0,'#020304');gr.addColorStop(1,'#0c0e12');cx.fillStyle=gr;cx.fillRect(px,py,pw,ph);
 const live=S.active&&cfg.time,tm=live?Math.max(0,S.time):0,tt=clockVal(),hot=live&&tt<=10,col=hot?'#ff3b2f':'#ffb03a';
 const cells=live&&tm<5?[String(Math.floor(tm)),String(Math.floor(tm*10)%10)]:[...String(tt).padStart(2,'0')],n=cells.length;
 const gap0=.28,dh=Math.min(ph*.86,pw/(n+(n-1)*gap0)/.56*.92),dw=dh*.56,gap=dw*gap0,x0=px+(pw-(dw*n+gap*(n-1)))/2,y0=py+(ph-dh)/2;
 cx.fillStyle=hot?'rgba(255,59,47,.08)':'rgba(255,176,58,.07)';for(let i=0;i<n;i++){seg7('8',x0+i*(dw+gap),y0,dw,dh);cx.fill()}
 cx.fillStyle=col;cx.shadowColor=col;cx.shadowBlur=u*5;for(let i=0;i<n;i++){seg7(cells[i],x0+i*(dw+gap),y0,dw,dh);cx.fill()}
 if(live&&tm<5){cx.beginPath();cx.arc(x0+dw+gap*.42,y0+dh-dw*.11,dw*.11,0,7);cx.fill()}
 cx.shadowBlur=0;
 const on=hot&&(tt>3||Math.sin(t*16)>0),ly=Y+Hd-u*6.5;cx.fillStyle=on?'#ff2a1f':'#3a1513';if(on){cx.shadowColor='#ff2a1f';cx.shadowBlur=u*6}
 cx.fillRect(px,ly,pw,u*3.2);cx.shadowBlur=0}
function clockVal(){if(cfg.mode==='money'&&!cfg.time)return 25-(S.rack*5+S.rackBall);if(cfg.mode==='sudden')return S.made;return S.active&&cfg.time?Math.ceil(S.time):(cfg.time||60)}


// ---------- loop & input ----------
let last = performance.now();
function loop(now) {
  const dt = Math.min(.05, (now - last) / 1000); last = now;
  if (!S.paused && !S.waitRevive) {
    S.clock += dt; moveHoop(S.clock);
    if (ball.state === 'ready') { armRise = Math.min(1, armRise + dt / .3); shotT = -1 } else { shotT = shotT < 0 ? 0 : shotT + dt; armRise = 0 }
    for (const k of ['x', 'z', 'a']) cam[k] += (camT[k] - cam[k]) * Math.min(1, dt * 6);
    if (ball.state === 'fly') {
      for (let i = 0; i < 6; i++) physics(dt / 6); ball.t += dt;
      trailPts.push({ x: ball.x, y: ball.y, z: ball.z, j: Math.random() - .5 }); if (trailPts.length > 18) trailPts.shift();
      if (skin.trail !== 'none' && fx.length < 160) for (let i = 0; i < 2; i++) fx.push(mkFx(ball.x, ball.y, ball.z, .35, null, .7));
      if ((ball.t > .6 && ball.y < .4) || ball.t > 2.8) { ball.state = 'done'; ballDone() }
    } else {
      if (trailPts.length) trailPts.shift();
      if (ball.state === 'ready') { ball.y = REL_Y + Math.sin(now / 300) * .015 - cock() * .16; ball.rot += dt * .6 }
    }
    if (S.playing && !S.ending && cfg.time) {
      const sec0 = Math.ceil(S.time); S.time -= dt; const sec1 = Math.ceil(S.time);
      if (sec1 !== sec0 && sec1 > 0) { if (sec1 === 10) say('ten'); if (sec1 <= 5) snd.tick(sec1 === 1) }
      if (S.time <= 0) { S.time = 0; S.ending = true; snd.buzzer(); say('end'); haptic('heavy'); if (ball.state === 'ready') finish() }
    }
  }
  draw(dt); emit('frame');
  requestAnimationFrame(loop);
}
function resize() { DPR = Math.min(devicePixelRatio || 1, 1.5); W = innerWidth; H = innerHeight; cv.width = W * DPR; cv.height = H * DPR; cx.setTransform(DPR, 0, 0, DPR, 0, 0); F = Math.min(H * 1.05, W * 2); HZ = H * .4 }
const canShoot = () => S.active && S.playing && !S.paused && !S.waitRevive && ball.state === 'ready' && !S.ending;
export function init(canvas) {
  cv = canvas; cx = cv.getContext('2d'); resize(); addEventListener('resize', resize);
  cv.addEventListener('pointerdown', e => { if (!canShoot()) return; drag = { sx: e.clientX, sy: e.clientY, x: e.clientX, y: e.clientY }; cv.setPointerCapture(e.pointerId) });
  cv.addEventListener('pointermove', e => { if (drag) { drag.x = e.clientX; drag.y = e.clientY } });
  cv.addEventListener('pointerup', () => { if (!drag) return; const dx = drag.x - drag.sx, dy = drag.sy - drag.y; drag = null; if (dy > 30 && canShoot()) shoot(dx, dy) });
  cv.addEventListener('pointercancel', () => { drag = null });
  newSpot(); requestAnimationFrame(loop);
}
export { drawBall };
