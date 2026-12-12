// Renders Play Store graphics with headless Chrome:
//   store/graphics/feature-1024x500.png, raw game captures store/graphics/<lang>/raw/<n>.png (1080x1920),
//   and the store screenshots store/graphics/<lang>/<n>.png: caption + phone frame around each raw capture.
// Needs `npm run build` + `npx vite preview --port 4173` running.  Run: node design/shots.mjs
// `node design/shots.mjs frame` only redoes the framing from the existing raw captures (no server needed).
import { spawn } from 'child_process';
import fs from 'fs';
import path from 'path';
const CHROME = process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const sleep = ms => new Promise(r => setTimeout(r, ms));
const root = path.resolve('.').replace(/\\/g, '/');

async function browser(port, lang) {
  const p = spawn(CHROME, ['--headless=new', '--mute-audio', `--remote-debugging-port=${port}`, `--user-data-dir=${process.env.TEMP}/br-shots-${lang}-${Date.now()}`, `--lang=${lang}`, '--allow-file-access-from-files', 'about:blank']);
  let ws;
  for (let i = 0; i < 50 && !ws; i++) { await sleep(300); try { const l = await (await fetch(`http://127.0.0.1:${port}/json`)).json(); const pg = l.find(x => x.type === 'page'); if (pg) ws = new WebSocket(pg.webSocketDebuggerUrl) } catch (e) { } }
  await new Promise(r => ws.onopen = r);
  let id = 0; const pend = {};
  ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && pend[d.id]) { pend[d.id](d.result || d); delete pend[d.id] } };
  const send = (method, params = {}) => new Promise(r => { const i = ++id; pend[i] = r; ws.send(JSON.stringify({ id: i, method, params })) });
  const ev = async e => (await send('Runtime.evaluate', { expression: e, awaitPromise: true, returnByValue: true })).result?.value;
  const shot = async file => { const r = await send('Page.captureScreenshot', { format: 'png' }); fs.writeFileSync(file, Buffer.from(r.data, 'base64')) };
  return { send, ev, shot, close: () => p.kill() };
}

const G = 'store/graphics';
if (process.argv[2] !== 'frame') {
// feature graphic
{
  const b = await browser(9341, 'en');
  await b.send('Emulation.setDeviceMetricsOverride', { width: 1024, height: 500, deviceScaleFactor: 1, mobile: false });
  await b.send('Page.navigate', { url: `file:///${root}/design/feature.html` }); await sleep(1500);
  await b.shot(`${G}/feature-1024x500.png`); b.close();
}
// phone screenshots, 360x640 css px at 3x = 1080x1920
const swipe = `(()=>{const c=document.querySelector('#cv'),o={bubbles:true,pointerId:1,clientX:182,clientY:520};c.dispatchEvent(new PointerEvent('pointerdown',o));c.dispatchEvent(new PointerEvent('pointermove',{...o,clientX:180,clientY:250}));c.dispatchEvent(new PointerEvent('pointerup',{...o,clientX:180,clientY:250}));return 1})()`;
for (const [lang, port] of [['tr', 9342], ['en', 9343]]) {
  const b = await browser(port, lang);
  await b.send('Emulation.setDeviceMetricsOverride', { width: 360, height: 640, deviceScaleFactor: 3, mobile: true });
  await b.send('Emulation.setLocaleOverride', { locale: lang === 'tr' ? 'tr-TR' : 'en-US' });
  await b.send('Page.navigate', { url: 'http://localhost:4173/' }); await sleep(3000);
  // a believable mid-career profile for the screenshots (local only)
  await b.ev(`(()=>{const P=JSON.parse(localStorage.getItem('swish60.v2')||'{}');Object.assign(P,{name:'${lang === 'tr' ? 'Smaçör23' : 'DunkKing23'}',avatar:'a2',country:'${lang === 'tr' ? 'TR' : 'US'}',coins:4250,xp:2600,career:{0:3,1:3,2:2,3:3,4:2,5:1},best:{easy:58,medium:47,hard:36,sudden:14,money:21,overtime:64},eq:{ball:'classic',scene:'neon',trail:'fire',hoop:'neon'},owned:{balls:['classic'],scenes:['gym','neon'],trails:['none','fire'],hoops:['classic','neon']},stats:{makes:640,swish:120,threes:150,games:48,bestStreak:12,bestScore:64,stars:14,careerDone:6,loginStreak:5}});localStorage.setItem('swish60.v2',JSON.stringify(P));location.reload();return 1})()`);
  await sleep(3000);
  await b.shot(`${G}/${lang}/raw/1-menu.png`);
  await b.ev(`document.querySelector('.go[data-mode=classic]').click()`); await sleep(3600);
  await b.ev(swipe); await sleep(420); await b.shot(`${G}/${lang}/raw/2-shot.png`);
  await sleep(2600); await b.ev(swipe); await sleep(900); await b.shot(`${G}/${lang}/raw/3-score.png`);
  await b.ev(`document.querySelector('#pauseBtn').click();document.querySelector('#psQuit').click();document.querySelector('[data-v=shop]').click();document.querySelector('[data-k=balls]').click();1`); await sleep(800);
  await b.shot(`${G}/${lang}/raw/4-shop.png`);
  await b.ev(`document.querySelector('[data-v=missions]').click();1`); await sleep(700); await b.shot(`${G}/${lang}/raw/5-missions.png`);
  await b.ev(`document.querySelector('[data-v=play]').click();document.querySelector('#mWeekly').click();1`); await sleep(800); await b.shot(`${G}/${lang}/raw/6-league.png`);
  b.close();
}
}
// store screenshots: caption (eyebrow + headline) above or below the raw capture in a phone frame,
// App Store style (Purrville's look) in the game's own dark broadcast palette and Barlow Condensed
const CAPTIONS = {
  tr: [
    ['1-menu', '6 oyun modu', 'Tek parmakla<br>basket at.'],
    ['2-shot', 'Klasik 60', 'Kaydır, nişan al,<br>fırlat.', 'low'],
    ['3-score', "2'lik veya 3'lük", 'Üçlüğü sok,<br>rekoru kır.'],
    ['4-shop', 'Mağaza', 'Topunu ve sahanı<br>kendin seç.'],
    ['5-missions', 'Her gün yeni', 'Görevler ve<br>günlük ödüller.', 'low'],
    ['6-league', 'Haftalık lig', "Bronz'dan<br>Efsane'ye çık."],
  ],
  en: [
    ['1-menu', '6 game modes', 'One-thumb<br>basketball.'],
    ['2-shot', 'Classic 60', 'Swipe, aim<br>and shoot.', 'low'],
    ['3-score', 'Twos or threes', 'Sink threes,<br>beat your best.'],
    ['4-shop', 'Shop', 'Your ball,<br>your court.'],
    ['5-missions', 'Every day', 'Daily missions<br>and rewards.', 'low'],
    ['6-league', 'Weekly league', 'Climb from<br>Bronze to Legend.'],
  ],
};
const fontUrl = f => `file:///${root}/node_modules/@fontsource/barlow-condensed/files/barlow-condensed-${f}.woff2`;
const framePage = (lang, img, eyebrow, title, low) => `<!DOCTYPE html><html lang="${lang}"><head><meta charset="utf-8"><style>
@font-face{font-family:B;font-weight:800;font-style:italic;src:url(${fontUrl('latin-ext-800-italic')});unicode-range:U+0100-02AF}
@font-face{font-family:B;font-weight:800;font-style:italic;src:url(${fontUrl('latin-800-italic')})}
@font-face{font-family:B;font-weight:700;src:url(${fontUrl('latin-ext-700-normal')});unicode-range:U+0100-02AF}
@font-face{font-family:B;font-weight:700;src:url(${fontUrl('latin-700-normal')})}
*{margin:0;box-sizing:border-box}
body{width:1080px;height:1920px;overflow:hidden;position:relative;font-family:B,sans-serif;
  background:radial-gradient(900px 700px at 50% ${low ? '100%' : '0%'},#ff6a1a40 0%,transparent 70%),linear-gradient(180deg,#141922,#0b0e13)}
.text{position:absolute;left:0;right:0;text-align:center;${low ? 'bottom:160px' : 'top:140px'}}
.eyebrow{font-weight:700;font-size:40px;letter-spacing:.12em;text-transform:uppercase;color:#ff6a1a;margin-bottom:14px}
h1{font-weight:800;font-style:italic;font-size:124px;line-height:.98;color:#f3f5f8;text-transform:uppercase}
.phone{position:absolute;left:50%;width:720px;transform:translateX(-50%);${low ? 'top:-150px' : 'top:560px'};
  padding:20px;border-radius:104px;background:#05070a;box-shadow:0 0 0 3px #2a303b,0 50px 120px #000a}
.screen{border-radius:86px;overflow:hidden;position:relative;background:var(--top)}
.bar{height:62px;display:flex;align-items:center;justify-content:space-between;padding:0 58px;font:700 30px B;color:var(--ink)}
.cam{position:absolute;top:18px;left:50%;width:30px;height:30px;margin-left:-15px;border-radius:50%;background:#000}
.icons{display:flex;gap:10px;align-items:center}
.icons i{display:block;background:var(--ink);border-radius:3px}
.screen img{display:block;width:100%}
</style></head><body>
<div class="text"><div class="eyebrow">${eyebrow}</div><h1>${title}</h1></div>
<div class="phone"><div class="screen"><div class="cam"></div>
  <div class="bar"><span>9:41</span><span class="icons"><i style="width:8px;height:14px"></i><i style="width:8px;height:20px"></i><i style="width:8px;height:26px"></i><i style="width:40px;height:22px;border-radius:6px;margin-left:8px"></i></span></div>
  <img src="${img}"></div></div>
<script>
// status bar takes the colour of the game screen's top-left corner (the centre can be the ball), with dark or light icons to match
const im=document.querySelector('img');
im.decode().then(()=>{const c=document.createElement('canvas');c.width=c.height=1;const x=c.getContext('2d');
  x.drawImage(im,40,4,1,1,0,0,1,1);const [r,g,b]=x.getImageData(0,0,1,1).data;
  document.body.style.setProperty('--top','rgb('+r+','+g+','+b+')');
  document.body.style.setProperty('--ink',(r*299+g*587+b*114)/1000>150?'#0b0e13':'#ffffff');
  return document.fonts.ready}).then(()=>document.title='ready');
</script></body></html>`;
{
  const b = await browser(9344, 'en');
  await b.send('Emulation.setDeviceMetricsOverride', { width: 1080, height: 1920, deviceScaleFactor: 1, mobile: false });
  for (const [lang, list] of Object.entries(CAPTIONS)) for (const [name, eyebrow, title, low] of list) {
    const raw = `${G}/${lang}/raw/${name}.png`;
    if (!fs.existsSync(raw)) throw new Error(`missing ${raw}`);
    const html = `${G}/${lang}/raw/${name}.html`;
    fs.writeFileSync(html, framePage(lang, `file:///${root}/${raw}`, eyebrow, title, low));
    await b.send('Page.navigate', { url: `file:///${root}/${html}` });
    for (let i = 0; i < 50 && await b.ev('document.title') !== 'ready'; i++) await sleep(100);
    await b.shot(`${G}/${lang}/${name}.png`); fs.rmSync(html);
  }
  b.close();
}
console.log('shots ok'); process.exit(0);
