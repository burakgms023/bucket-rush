// Draws the app icon, splash and Play Store graphics as SVG and renders them to PNG with sharp.
// Run: node design/make-icons.mjs   then: npx capacitor-assets generate --android --ios
import sharp from 'sharp';
import fs from 'fs';

// The mark: ball dropping through an orange rim and white net, glass backboard behind.
// Everything sits inside the central 66% so Android's adaptive-icon masks never cut it.
const mark = `
  <rect x="282" y="150" width="460" height="290" rx="26" fill="#dfeefa" fill-opacity=".22" stroke="#f4f6f8" stroke-width="18"/>
  <rect x="432" y="258" width="160" height="120" rx="6" fill="none" stroke="#f4f6f8" stroke-width="14"/>
  <rect x="300" y="440" width="424" height="26" rx="10" fill="#2457c5"/>
  <path d="M372 470 Q512 446 652 470" fill="none" stroke="#8a2a08" stroke-width="26" stroke-linecap="round"/>
  <g>
    <circle cx="512" cy="520" r="128" fill="#e46a22"/>
    <path d="M384 520h256M512 392v256M420 430c44 46 44 134 0 180M604 430c-44 46-44 134 0 180" fill="none" stroke="#24110a" stroke-width="11"/>
    <circle cx="512" cy="520" r="128" fill="url(#shine)"/>
  </g>
  <g fill="none" stroke="#ffffff" stroke-width="10" stroke-linecap="round" opacity=".96">
    <path d="M372 478 L410 640 L452 700 M652 478 L614 640 L572 700"/>
    <path d="M420 482 L452 620 L486 706 M604 482 L572 620 L538 706 M512 486 V712"/>
    <path d="M392 560 Q512 600 632 560 M410 640 Q512 676 614 640"/>
  </g>
  <path d="M372 478 Q512 520 652 478" fill="none" stroke="#ff5a1f" stroke-width="26" stroke-linecap="round"/>
  <path d="M372 470 Q512 508 652 470" fill="none" stroke="#ffb08a" stroke-width="7" stroke-linecap="round" opacity=".8"/>
  <g stroke="#ffb03a" stroke-width="16" stroke-linecap="round" opacity=".9"><path d="M440 300 L460 352"/><path d="M512 280 V340"/><path d="M584 300 L564 352"/></g>`;
const defs = `<defs>
  <radialGradient id="glow" cx="50%" cy="46%" r="60%"><stop offset="0" stop-color="#ff7a1f" stop-opacity=".85"/><stop offset=".55" stop-color="#8a2a08" stop-opacity=".45"/><stop offset="1" stop-color="#1c0f08" stop-opacity="0"/></radialGradient>
  <radialGradient id="shine" cx="35%" cy="30%" r="75%"><stop offset="0" stop-color="#fff" stop-opacity=".45"/><stop offset=".4" stop-color="#fff" stop-opacity="0"/><stop offset=".85" stop-color="#000" stop-opacity=".15"/><stop offset="1" stop-color="#000" stop-opacity=".45"/></radialGradient>
</defs>`;
const bg = `<rect width="1024" height="1024" fill="#1c0f08"/><rect width="1024" height="1024" fill="url(#glow)"/>`;
const svg = (w, h, body) => Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${defs}${body}</svg>`);

fs.mkdirSync('assets', { recursive: true }); fs.mkdirSync('store', { recursive: true });
const icon = svg(1024, 1024, bg + mark);
await sharp(icon).png().toFile('assets/icon-only.png');
// adaptive layer: scaled to sit inside the round mask's safe circle (r ~313 px)
const fitted = `<g transform="translate(512 512) scale(.84) translate(-512 -431)">${mark}</g>`;
await sharp(svg(1024, 1024, fitted)).png().toFile('assets/icon-foreground.png');
await sharp(svg(1024, 1024, bg)).png().toFile('assets/icon-background.png');
await sharp(icon).resize(512, 512).png().toFile('store/icon-512.png');
// splash: the mark centred on the dark court colour
const splash = svg(2732, 2732, `<rect width="2732" height="2732" fill="#1c0f08"/><g transform="translate(854 854)">${bg.replace(/<rect width="1024" height="1024" fill="#1c0f08"\/>/, '')}${mark}</g>`);
await sharp(splash).png().toFile('assets/splash.png');
await sharp(splash).png().toFile('assets/splash-dark.png');
console.log('icons ok');
