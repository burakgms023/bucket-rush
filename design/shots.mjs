// Renders Play Store graphics with headless Chrome:
//   store/feature-graphic.png (1024x500) and phone screenshots store/<lang>-<n>.png (1080x1920).
// Needs `npm run build` + `npx vite preview --port 4173` running.  Run: node design/shots.mjs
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

// feature graphic
{
  const b = await browser(9341, 'en');
  await b.send('Emulation.setDeviceMetricsOverride', { width: 1024, height: 500, deviceScaleFactor: 1, mobile: false });
  await b.send('Page.navigate', { url: `file:///${root}/design/feature.html` }); await sleep(1500);
  await b.shot('store/feature-graphic.png'); b.close();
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
  await b.shot(`store/${lang}-1-menu.png`);
  await b.ev(`document.querySelector('.go[data-mode=classic]').click()`); await sleep(3600);
  await b.ev(swipe); await sleep(420); await b.shot(`store/${lang}-2-shot.png`);
  await sleep(2600); await b.ev(swipe); await sleep(900); await b.shot(`store/${lang}-3-score.png`);
  await b.ev(`document.querySelector('#pauseBtn').click();document.querySelector('#psQuit').click();document.querySelector('[data-v=shop]').click();document.querySelector('[data-k=balls]').click();1`); await sleep(800);
  await b.shot(`store/${lang}-4-shop.png`);
  await b.ev(`document.querySelector('[data-v=missions]').click();1`); await sleep(700); await b.shot(`store/${lang}-5-missions.png`);
  await b.ev(`document.querySelector('[data-v=play]').click();document.querySelector('#mWeekly').click();1`); await sleep(800); await b.shot(`store/${lang}-6-league.png`);
  b.close();
}
console.log('shots ok'); process.exit(0);
