// Sound: procedural arena audio (no audio files needed) + announcer + haptics.
// Signal chain: every sound -> dry bus + gym reverb send -> compressor -> speakers.
// Announcer: plays ./voice/<id>.mp3 if it exists (drop recorded lines into public/voice/),
// otherwise speaks the line with text-to-speech (native plugin in the app, Web Speech in the browser).
import { Capacitor } from '@capacitor/core';

export const settings = { sound: true, haptics: true, voice: true };
let AC = null, OUT = null, REV = null, NOISE = null;

function ctx() {
  if (AC) return AC;
  AC = new (window.AudioContext || window.webkitAudioContext)();
  const comp = AC.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 4; comp.connect(AC.destination);
  OUT = AC.createGain(); OUT.gain.value = .9; OUT.connect(comp);
  // gym reverb: generated stereo impulse, ~1.8 s, slightly darker tail
  const len = AC.sampleRate * 1.8, ir = AC.createBuffer(2, len, AC.sampleRate);
  for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); let lp = 0; for (let i = 0; i < len; i++) { lp = lp * .6 + (Math.random() * 2 - 1) * .4; d[i] = lp * Math.pow(1 - i / len, 2.6) } }
  const conv = AC.createConvolver(); conv.buffer = ir; REV = AC.createGain(); REV.gain.value = .2; REV.connect(conv).connect(comp);
  NOISE = AC.createBuffer(1, AC.sampleRate * 2, AC.sampleRate); const n = NOISE.getChannelData(0); for (let i = 0; i < n.length; i++) n[i] = Math.random() * 2 - 1;
  return AC;
}
const ok = () => settings.sound && (() => { try { ctx(); return AC.state !== 'closed' } catch (e) { return false } })();
const route = (node, wet = .5) => { node.connect(OUT); if (wet) { const s = AC.createGain(); s.gain.value = wet; node.connect(s).connect(REV) } };
// envelope helper: attack, peak, decay
function env(g, t, a, v, d) { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d) }
function osc(f, type, t, a, v, d, wet = .4, slideTo = 0) {
  const o = AC.createOscillator(), g = AC.createGain(); o.type = type; o.frequency.setValueAtTime(f, t);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + a + d);
  env(g, t, a, v, d); o.connect(g); route(g, wet); o.start(t); o.stop(t + a + d + .05); return o;
}
function nz(t, a, v, d, filt, wet = .4, rate = 1) {
  const s = AC.createBufferSource(), g = AC.createGain(); s.buffer = NOISE; s.loop = true; s.playbackRate.value = rate;
  let node = s; for (const [type, f, q = 1, f2] of filt) { const b = AC.createBiquadFilter(); b.type = type; b.frequency.setValueAtTime(f, t); if (f2) b.frequency.exponentialRampToValueAtTime(f2, t + a + d); b.Q.value = q; node.connect(b); node = b }
  env(g, t, a, v, d); node.connect(g); route(g, wet); s.start(t, Math.random()); s.stop(t + a + d + .05);
}

// ---------- legacy helpers (menus) ----------
export function tone(f, d, type = 'sine', v = .15, slide = 0) { if (!ok()) return; osc(f, type, AC.currentTime, .005, v, d, .15, slide) }
export function noise(d, v = .2, freq = 3000) { if (!ok()) return; nz(AC.currentTime, .005, v, d, [['bandpass', freq]], .2) }
export const sfx = {
  tap: () => { if (!ok()) return; const t = AC.currentTime; osc(1400, 'sine', t, .002, .08, .04, 0, 700); nz(t, .001, .05, .02, [['highpass', 3000]], 0) },
  coin: () => { if (!ok()) return; const t = AC.currentTime; for (const [f, dt] of [[1568, 0], [2093, .07]]) { osc(f, 'triangle', t + dt, .002, .12, .25, .2); osc(f * 2.01, 'sine', t + dt, .002, .04, .15, .2) } },
  error: () => { if (!ok()) return; const t = AC.currentTime; osc(196, 'square', t, .005, .05, .12, 0); osc(147, 'square', t + .1, .005, .05, .18, 0) },
  win: () => { if (!ok()) return; const t = AC.currentTime; [523, 659, 784, 1047, 1319].forEach((f, i) => { osc(f, 'triangle', t + i * .09, .005, .12, .35, .35); osc(f / 2, 'sine', t + i * .09, .005, .06, .3, .2) }) },
};

// ---------- crowd ----------
let crowd = null, crowdLvl = 0, babbleT = 0;
const VOWELS = [[700, 1200], [400, 2000], [300, 900], [550, 1700], [650, 1050]];
function crowdStart() {
  if (crowd || !ok()) return;
  const s = AC.createBufferSource(); s.buffer = NOISE; s.loop = true;
  const g = AC.createGain(); g.gain.value = 0;
  const f = [0, 1, 2].map(i => { const b = AC.createBiquadFilter(); b.type = 'bandpass'; b.Q.value = 2.2; b.frequency.value = 500 + i * 600; s.connect(b); b.connect(g); return b });
  const lp = AC.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2600; g.connect(lp); route(lp, .6); s.start();
  crowd = { s, g, f, lp };
}
// called every frame with the crowd's excitement (0..1.3); negative = silence
export function crowdLevel(h) {
  return; // continuous bed removed: users heard it as wind
  if (!settings.sound || h < 0) { if (crowd) crowd.g.gain.setTargetAtTime(0, AC.currentTime, .2); return }
  crowdStart(); if (!crowd) return;
  const t = AC.currentTime, target = .025 + Math.min(1.3, h) * .09;
  if (Math.abs(target - crowdLvl) > .005) { crowdLvl = target; crowd.g.gain.setTargetAtTime(target, t, .4); crowd.lp.frequency.setTargetAtTime(1300 + h * 1500, t, .4) }
  if (t > babbleT) { babbleT = t + .25 + Math.random() * .35; for (const b of crowd.f) { const v = VOWELS[Math.random() * VOWELS.length | 0]; b.frequency.setTargetAtTime(v[Math.random() < .5 ? 0 : 1] * (.85 + Math.random() * .3), t, .25) } }
}
// a burst of cheering: vowel-shaped roar + claps + whistles
function cheer(size, delay = 0) {
  const t = AC.currentTime + delay, d = .45 + size * .5;
  nz(t, .06, .09 * size, d, [['bandpass', 750, 2.5], ['peaking', 1250, 1]], .35);
  
  const claps = 14 + size * 34 | 0;
  for (let i = 0; i < claps; i++) nz(t + Math.random() * (d + .6), .001, .06 + Math.random() * .06, .035, [['bandpass', 1100 + Math.random() * 1500, 1.4]], .3);
  if (size > .7) for (let i = 0; i < (size > 1 ? 3 : 1); i++) { const w = t + .1 + Math.random() * .6, o = osc(2300 + Math.random() * 700, 'sine', w, .03, .035, .5 + Math.random() * .4, .6); const lfo = AC.createOscillator(), lg = AC.createGain(); lfo.frequency.value = 6; lg.gain.value = 40; lfo.connect(lg).connect(o.frequency); lfo.start(w); lfo.stop(w + 1) }
}
// short musical stinger instead of crowd noise; pitch climbs with the streak so a hot run feels rewarding
const PENTA = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24];
function chime(semi, t, v, d = .32) {
  const f = 523.25 * Math.pow(2, semi / 12);
  osc(f, 'triangle', t, .004, v, d, .25); osc(f * 2, 'sine', t, .004, v * .35, d * .7, .25); osc(f * 3.01, 'sine', t, .002, v * .12, d * .35, .2);
}
function stinger({ swish, three, streak }) {
  const t = AC.currentTime + .08, lift = PENTA[Math.min(5, Math.max(0, streak - 1))];
  const seq = three ? [0, 4, 7, 12] : swish ? [0, 7, 12] : [0, 7];
  seq.forEach((n, i) => chime(n + lift, t + i * .075, i === seq.length - 1 ? .13 : .09, i === seq.length - 1 ? .5 : .25));
  if (three) osc(130.8 * Math.pow(2, lift / 12), 'sine', t, .005, .14, .45, .2);
  if (swish) for (let i = 0; i < 4; i++) osc(2637 + i * 520, 'sine', t + .18 + i * .035, .002, .025, .18, .4);
}
function aww() { const t = AC.currentTime + .05; osc(392, 'triangle', t, .005, .07, .16, .2); osc(311, 'triangle', t + .13, .005, .07, .3, .2, 290) }

// short noise click through a high-Q band-pass = a struck resonant mode (decays like real metal)
function ring(t, f, q, v) {
  const s = AC.createBufferSource(), b = AC.createBiquadFilter(), g = AC.createGain(); s.buffer = NOISE;
  b.type = 'bandpass'; b.frequency.value = f; b.Q.value = q; g.gain.value = v * Math.sqrt(q) * 1.6;
  s.connect(b).connect(g); route(g, .4); s.start(t, Math.random()); s.stop(t + .004);
}
// optional recorded sound effects: drop files into public/sfx/ (rim.mp3) and they replace the synth
const samples = {};
export async function preloadSfx() {
  for (const id of ['rim', 'net']) { try { const r = await fetch(`./sfx/${id}.mp3`); if (!r.ok || !/audio/.test(r.headers.get('content-type') || '')) continue; samples[id] = await ctx().decodeAudioData(await r.arrayBuffer()) } catch (e) { /* none */ } }
}
function playSample(id, vol, rate) { const s = AC.createBufferSource(), g = AC.createGain(); s.buffer = samples[id]; s.playbackRate.value = rate; g.gain.value = vol; s.connect(g); route(g, .35); s.start() }

// ---------- game sounds ----------
export const snd = {
  release() { if (!ok()) return; const t = AC.currentTime; nz(t, .03, .09, .22, [['bandpass', 500, 1.5, 1600]], .2); nz(t, .001, .08, .03, [['bandpass', 1800, 2]], .1) },
  // rim: a recorded clank if the game ships one (public/sfx/rim.mp3), otherwise modal synthesis:
  // the rubber thud of the ball + a noise click that rings tuned resonators (steel ring modes, slightly
  // detuned pairs so they beat like real metal) + the low wobble of the stanchion. No pure beeps.
  rim(v) {
    if (!ok()) return; const t = AC.currentTime, a = Math.min(1, v / 4);
    if (samples.rim) { playSample('rim', .35 + .65 * a, .92 + Math.random() * .16); return }
    osc(120 + Math.random() * 25, 'sine', t, .002, .2 * a + .05, .08, .15, 70);
    nz(t, .001, .22 * a + .04, .018, [['bandpass', 1400 + Math.random() * 600, .9]], .15);
    const f0 = 330 + Math.random() * 40;
    for (const [r, q, g] of [[1, 28, 1], [1.013, 28, .6], [2.76, 34, .75], [2.79, 34, .4], [5.4, 40, .5], [8.93, 46, .3], [13.3, 50, .16]]) ring(t, f0 * r, q, (.9 * a + .12) * g);
    osc(68, 'sine', t + .01, .01, .06 * a, .35, .3);
  },
  // backboard: deep glass thump + frame rattle
  board(v) {
    if (!ok()) return; const t = AC.currentTime, a = Math.min(1, v / 5);
    osc(140, 'sine', t, .002, .3 * a, .18, .4, 70); nz(t, .001, .2 * a, .08, [['lowpass', 900]], .4);
    osc(410, 'triangle', t, .002, .03 * a, .25, .4); osc(633, 'triangle', t + .01, .002, .02 * a, .2, .4);
  },
  // ball on hardwood: short boom with pitch drop + the slap of the leather
  floor(v) {
    if (!ok()) return; const t = AC.currentTime, a = Math.min(1, v / 5);
    osc(170, 'sine', t, .002, .45 * a, .13, .5, 65); nz(t, .001, .18 * a, .04, [['bandpass', 900, 1.2]], .5);
  },
  // net: airy rustle; a clean swish is brighter and longer
  // ball dropping through a cord net: a falling "shhh-wip" whoosh + the cords rattling against each other
  swish(clean) {
    if (!ok()) return;
    if (samples.net) { playSample('net', clean ? 1 : .8, .95 + Math.random() * .1); return }
    const t = AC.currentTime, v = clean ? 1 : .8;
    nz(t, .03, .42 * v, .32, [['highpass', 900], ['bandpass', 6500, .9, 1600]], .12);   // main whoosh, pitch falls as the ball drops
    nz(t + .02, .05, .16 * v, .22, [['bandpass', 1100, .7, 650]], .1);               // body of the net stretching
    const n = clean ? 14 : 10;                                                       // cord rattle grains
    for (let i = 0; i < n; i++) { const tt = t + .02 + Math.pow(i / n, 1.4) * .34 + Math.random() * .015; nz(tt, .001, (.14 + Math.random() * .08) * v * (1 - i / n * .7), .012 + Math.random() * .02, [['highpass', 2500 + Math.random() * 2500]], .08) }
    nz(t + .3, .04, .05 * v, .35, [['highpass', 3000], ['lowpass', 7000]], .2);      // net settling
  },
  make({ swish, three, streak, money }) {
    if (!ok()) return; this.swish(swish);
    setTimeout(() => { if (ok()) stinger({ swish, three, streak }) }, 260);   // let the net be heard first
    if (money) { const t = AC.currentTime + .1; [1319, 1760, 2637].forEach((f, i) => osc(f, 'triangle', t + i * .06, .002, .06, .35, .4)) }
    say(streak === 3 ? 'streak3' : streak === 5 ? 'streak5' : streak >= 8 && streak % 4 === 0 ? 'streak8' : money ? 'money' : three ? 'three' : swish ? 'swish' : null);
  },
  miss(lostStreak) { if (!ok()) return; aww(); if (lostStreak >= 3) say('cold') },
  buzzer() { if (!ok()) return; const t = AC.currentTime; for (const f of [233, 247, 466]) { const o = AC.createOscillator(), g = AC.createGain(), lp = AC.createBiquadFilter(); o.type = 'sawtooth'; o.frequency.value = f; lp.type = 'lowpass'; lp.frequency.value = 1800; g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.07, t + .02); g.gain.setValueAtTime(.07, t + 1.1); g.gain.exponentialRampToValueAtTime(.0001, t + 1.25); o.connect(lp).connect(g); route(g, .5); o.start(t); o.stop(t + 1.3) } },
  tick(last) { if (!ok()) return; const t = AC.currentTime; osc(last ? 1760 : 1320, 'square', t, .002, .05, .08, .2); osc(last ? 880 : 660, 'sine', t, .002, .08, .1, .2) },
  count(n) { if (!ok()) return; const t = AC.currentTime; if (n > 0) { osc(880, 'square', t, .003, .06, .14, .3); osc(440, 'sine', t, .003, .1, .16, .3) } else { const t2 = AC.currentTime; chime(0, t2, .1); chime(7, t2 + .08, .1); chime(12, t2 + .16, .12, .5) } },
};

// ---------- announcer ----------
const LINES = {
  start: 'Game on!', three: 'From downtown!', swish: 'Swish!', streak3: 'Heating up!', streak5: 'On fire!', streak8: 'Unstoppable!',
  money: 'Money ball!', cold: 'Cooled off.', ten: 'Ten seconds left!', end: "That's time!", record: 'New record!', last: 'Last ball!',
};
const recorded = {}; let speakingUntil = 0, ttsMod = null, enVoice, nativeVoice;
// The announcer is always a MAN's voice. Known male voices per platform (Windows/Edge, Chrome, iOS/macOS, Android Google TTS ids);
// female voices are never picked, and if no male voice exists the pitch is lowered.
const MALE = /\b(guy|davis|andrew|brian|christopher|eric|roger|steffan|ryan|thomas|tony|jason|william|liam|david|mark|george|james|daniel|alex|fred|aaron|arthur|evan|nathan|tom|rishi|gordon|ralph|oliver|male)\b|uk english male|en-us-x-(iol|iom|tpd)|en-gb-x-(gbd|rjs|gbb)|en-au-x-(aub|aud)|en-in-x-end/i;
const FEMALE = /aria|jenny|michelle|ana|emma|ava|allison|zira|hazel|libby|sonia|susan|samantha|karen|victoria|moira|tessa|fiona|serena|female|google us english|en-us-x-(sfg|iob|iog|tpc|tpf)|en-gb-x-(gba|gbc|gbg)/i;
const pickMale = vs => { const en = vs.filter(v => /^en[-_]/i.test(v.lang || '') || /^en-/i.test(v.name || '')); const m = en.filter(v => MALE.test(v.name + ' ' + (v.voiceURI || '')) && !FEMALE.test(v.name)); return m.find(v => /natural|neural|online|enhanced|premium|network/i.test(v.name + (v.voiceURI || ''))) || m.find(v => /^en[-_]US/i.test(v.lang)) || m[0] || null };
function loadVoice() {
  if (enVoice !== undefined || !window.speechSynthesis) return;
  const vs = speechSynthesis.getVoices(); if (!vs.length) return;
  enVoice = pickMale(vs);
}
if (window.speechSynthesis) speechSynthesis.onvoiceschanged = loadVoice;
// preload recorded lines if the game ships with them (public/voice/<id>.mp3)
export async function preloadVoice() {
  for (const id of Object.keys(LINES)) {
    try { const r = await fetch(`./voice/${id}.mp3`); if (!r.ok || !/audio/.test(r.headers.get('content-type') || '')) continue; recorded[id] = await ctx().decodeAudioData(await r.arrayBuffer()) } catch (e) { /* no recording: use TTS */ }
  }
}
export function say(id) {
  if (!id || !settings.sound || !settings.voice) return;
  const now = performance.now(); if (now < speakingUntil && id !== 'end') return; speakingUntil = now + 1400;
  if (recorded[id]) { const s = AC.createBufferSource(), g = AC.createGain(); g.gain.value = 1.2; s.buffer = recorded[id]; s.connect(g); route(g, .25); s.start(); return }
  const text = LINES[id]; if (!text) return;
  try {
    if (Capacitor.isNativePlatform()) {
      (ttsMod ? Promise.resolve(ttsMod) : import('@capacitor-community/text-to-speech').then(m => (ttsMod = m)))
        .then(async ({ TextToSpeech }) => {
          if (nativeVoice === undefined) { try { const { voices } = await TextToSpeech.getSupportedVoices(); const m = pickMale(voices); nativeVoice = m ? voices.indexOf(m) : -1 } catch (e) { nativeVoice = -1 } }
          return TextToSpeech.speak({ text, lang: 'en-US', rate: 1.05, pitch: nativeVoice >= 0 ? .9 : .7, volume: 1, ...(nativeVoice >= 0 ? { voice: nativeVoice } : {}) });
        }).catch(() => {});
    } else if (window.speechSynthesis) {
      loadVoice(); speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(text);
      u.lang = enVoice ? enVoice.lang : 'en-US'; if (enVoice) u.voice = enVoice; u.rate = 1.05; u.pitch = enVoice ? .9 : .6; u.volume = 1; speechSynthesis.speak(u);
    }
  } catch (e) { /* speech unavailable */ }
}

// mobile: unlock audio on first touch, pause everything when the app goes to background
addEventListener('pointerdown', () => { try { ctx(); if (AC.state === 'suspended') AC.resume() } catch (e) { } }, { passive: true });
document.addEventListener('visibilitychange', () => { if (!AC) return; if (document.hidden) AC.suspend(); else AC.resume() });

let hapticsMod = null;
export async function haptic(kind = 'light') {
  if (!settings.haptics) return;
  try {
    if (Capacitor.isNativePlatform()) {
      hapticsMod = hapticsMod || (await import('@capacitor/haptics'));
      const { Haptics, ImpactStyle, NotificationType } = hapticsMod;
      if (kind === 'success') await Haptics.notification({ type: NotificationType.Success });
      else await Haptics.impact({ style: kind === 'heavy' ? ImpactStyle.Heavy : kind === 'medium' ? ImpactStyle.Medium : ImpactStyle.Light });
    } else if (navigator.vibrate) {
      navigator.vibrate(kind === 'heavy' ? 40 : kind === 'success' ? [20, 40, 30] : 12);
    }
  } catch (e) { /* haptics unavailable */ }
}
