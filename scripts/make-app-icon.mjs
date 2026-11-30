// Draws the iOS app icon from code, like the rest of Fort Flurry's art: Colonel Carrot, saluting
// under his star bucket, on the title screen's evening sky. Google Chrome renders the drawing
// (playwright-core, already a dev dependency), and the PNG is rewritten without an alpha channel,
// because App Store icons must be fully opaque.
//
//   node scripts/make-app-icon.mjs            writes the icon into the iOS asset catalog
//   node scripts/make-app-icon.mjs <folder>   writes icon.png and preview.png there instead
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { deflateSync, inflateSync } from 'node:zlib';
import { chromium } from 'playwright-core';

const SIZE = 1024;
const root = fileURLToPath(new URL('..', import.meta.url));
const catalog = join(root, 'ios/App/App/Assets.xcassets/AppIcon.appiconset/AppIcon-512@2x.png');

// The same star and snowball shading as the title scene (public/js/ui/art.js).
const star = (x, y, r) => {
  const pts = [];
  for (let i = 0; i < 10; i += 1) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const rad = i % 2 ? r * 0.46 : r;
    pts.push(`${(x + Math.cos(a) * rad).toFixed(1)} ${(y + Math.sin(a) * rad).toFixed(1)}`);
  }
  return `<path d="M${pts.join('L')}Z" fill="#f6c64a" stroke="#f6c64a" stroke-width="2" stroke-linejoin="round"/>`;
};

// Fixed flakes, so every run draws the same icon.
const FLAKES = [
  [118, 150, 9, 0.75], [262, 86, 6, 0.6], [884, 118, 10, 0.8], [956, 300, 6, 0.55], [72, 392, 7, 0.6],
  [180, 300, 5, 0.5], [790, 230, 5, 0.45], [930, 470, 8, 0.65], [60, 600, 5, 0.45], [380, 200, 4, 0.4],
];

const COLONEL = `
  <g transform="translate(-8 0)">
    <path d="M52-198C86-214 118-250 92-300" stroke="#7a5a48" stroke-width="10" fill="none" stroke-linecap="round"/>
    <path d="M100-286l18-14M92-300l-4-22" stroke="#7a5a48" stroke-width="7" stroke-linecap="round"/>
  </g>
  <circle cx="0" cy="-196" r="68" fill="url(#ball)"/>
  <circle cx="0" cy="-200" r="7" fill="#3a3a70"/>
  <circle cx="0" cy="-288" r="52" fill="url(#ball)"/>
  <path d="M14-244 24-190 42-196 36-246Z" fill="#b92f40"/>
  <path d="M19-218 37-224M22-204 40-210" stroke="#fff6e8" stroke-width="4" stroke-linecap="round"/>
  <path d="M-50-252Q0-230 50-252L52-236Q0-212-52-236Z" fill="#d6404e"/>
  <path d="M-49-245Q0-223 51-245" stroke="#fff6e8" stroke-width="3.5" stroke-dasharray="7 7" fill="none"/>
  <ellipse cx="-20" cy="-300" rx="8" ry="9.5" fill="#34356e"/><ellipse cx="20" cy="-300" rx="8" ry="9.5" fill="#34356e"/>
  <circle cx="-17" cy="-303" r="2.4" fill="#fff" opacity=".9"/><circle cx="23" cy="-303" r="2.4" fill="#fff" opacity=".9"/>
  <path d="M-4-288Q-86-268-92-262-40-262 2-272Z" fill="#f08a24"/>
  <path d="M-4-288Q-50-276-70-268" stroke="#ffb45e" stroke-width="3.5" fill="none" stroke-linecap="round"/>
  <path d="M-24-262q24 16 48 0" stroke="#34356e" stroke-width="5" stroke-dasharray="0.1 11" stroke-linecap="round" fill="none"/>
  <g transform="rotate(-7 0 -334)">
    <path d="M-60-322C-62-332-58-334-50-334L50-334C58-334 62-332 60-322 40-308-40-308-60-322Z" fill="#6f79bd"/>
    <path d="M-46-330-38-398C-20-408 20-408 38-398L46-330C20-322-20-322-46-330Z" fill="#9aa4d8"/>
    <path d="M-38-398C-20-408 20-408 38-398 20-388-20-388-38-398Z" fill="#c3cbef"/>
    <path d="M-30-392-36-336" stroke="#fff" stroke-opacity=".4" stroke-width="7" stroke-linecap="round"/>
    ${star(-18, -362, 12)}${star(18, -362, 12)}${star(0, -340, 9)}
  </g>`;

export const ICON_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${SIZE} ${SIZE}" width="${SIZE}" height="${SIZE}">
  <defs>
    <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#3b4996"/><stop offset=".45" stop-color="#5b67b9"/>
      <stop offset=".78" stop-color="#9c8dd0"/><stop offset="1" stop-color="#e3aac6"/>
    </linearGradient>
    <radialGradient id="glow" cx=".5" cy=".5" r=".5">
      <stop offset="0" stop-color="#fff2c4" stop-opacity=".55"/><stop offset="1" stop-color="#fff2c4" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="ball" cx=".38" cy=".3" r=".8">
      <stop offset="0" stop-color="#ffffff"/><stop offset=".62" stop-color="#eff3fd"/><stop offset="1" stop-color="#c4cdf0"/>
    </radialGradient>
  </defs>
  <rect width="${SIZE}" height="${SIZE}" fill="url(#sky)"/>
  <circle cx="520" cy="600" r="430" fill="url(#glow)"/>
  ${FLAKES.map(([x, y, r, o]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff" opacity="${o}"/>`).join('')}
  <path d="M0 900C180 850 360 880 520 868S860 840 1024 880V1024H0Z" fill="#eef1fb"/>
  <g transform="translate(512 1829.6) scale(4.2)">${COLONEL}</g>
</svg>`;

// --- PNG without alpha ----------------------------------------------------------------------------

function crc32(buf) {
  let crc = ~0;
  for (let i = 0; i < buf.length; i += 1) {
    crc ^= buf[i];
    for (let k = 0; k < 8; k += 1) crc = (crc >>> 1) ^ (0xedb88320 & -(crc & 1));
  }
  return ~crc >>> 0;
}

function decodePng(buf) {
  let pos = 8;
  let ihdr = null;
  const idat = [];
  while (pos < buf.length) {
    const len = buf.readUInt32BE(pos);
    const type = buf.toString('latin1', pos + 4, pos + 8);
    const data = buf.subarray(pos + 8, pos + 8 + len);
    if (type === 'IHDR') ihdr = { width: data.readUInt32BE(0), height: data.readUInt32BE(4), depth: data[8], color: data[9], interlace: data[12] };
    else if (type === 'IDAT') idat.push(data);
    else if (type === 'IEND') break;
    pos += 12 + len;
  }
  if (!ihdr || ihdr.depth !== 8 || ihdr.interlace !== 0 || (ihdr.color !== 6 && ihdr.color !== 2)) {
    throw new Error(`Unexpected PNG from Chrome: ${JSON.stringify(ihdr)}`);
  }
  const bpp = ihdr.color === 6 ? 4 : 3;
  const stride = ihdr.width * bpp;
  const raw = inflateSync(Buffer.concat(idat));
  const pixels = Buffer.alloc(ihdr.height * stride);
  for (let y = 0; y < ihdr.height; y += 1) {
    const filter = raw[y * (stride + 1)];
    const line = raw.subarray(y * (stride + 1) + 1, (y + 1) * (stride + 1));
    const cur = pixels.subarray(y * stride, (y + 1) * stride);
    const prev = y ? pixels.subarray((y - 1) * stride, y * stride) : Buffer.alloc(stride);
    for (let x = 0; x < stride; x += 1) {
      const a = x >= bpp ? cur[x - bpp] : 0;
      const b = prev[x];
      const c = x >= bpp ? prev[x - bpp] : 0;
      let v = line[x];
      if (filter === 1) v += a;
      else if (filter === 2) v += b;
      else if (filter === 3) v += (a + b) >> 1;
      else if (filter === 4) {
        const p = a + b - c;
        const pa = Math.abs(p - a);
        const pb = Math.abs(p - b);
        const pc = Math.abs(p - c);
        v += pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
      }
      cur[x] = v & 0xff;
    }
  }
  return { width: ihdr.width, height: ihdr.height, bpp, pixels };
}

function encodeOpaquePng({ width, height, bpp, pixels }) {
  const stride = width * 3;
  const raw = Buffer.alloc(height * (stride + 1));
  for (let i = 0; i < width * height; i += 1) {
    if (bpp === 4 && pixels[i * 4 + 3] !== 255) throw new Error('The icon has a see-through pixel; App Store icons must be opaque.');
    const y = Math.floor(i / width);
    const d = y * (stride + 1) + 1 + (i % width) * 3;
    raw[d] = pixels[i * bpp];
    raw[d + 1] = pixels[i * bpp + 1];
    raw[d + 2] = pixels[i * bpp + 2];
  }
  const chunk = (type, data) => {
    const body = Buffer.concat([Buffer.from(type, 'latin1'), data]);
    const out = Buffer.alloc(body.length + 8);
    out.writeUInt32BE(data.length, 0);
    body.copy(out, 4);
    out.writeUInt32BE(crc32(body), body.length + 4);
    return out;
  };
  const head = Buffer.alloc(13);
  head.writeUInt32BE(width, 0);
  head.writeUInt32BE(height, 4);
  head[8] = 8; // bit depth
  head[9] = 2; // colour type: RGB, no alpha
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', head),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

// --- render -------------------------------------------------------------------------------------------

// A render that went wrong (a frame captured before painting finished once repeated the sky across
// the bottom rows) must never reach the asset catalog: the top has to be sky and the bottom snow.
function checkRender({ width, bpp, pixels }) {
  const at = (x, y) => [...pixels.subarray((y * width + x) * bpp, (y * width + x) * bpp + 3)];
  const [tr, tg, tb] = at(SIZE >> 1, 2);
  const [br, bg, bb] = at(150, SIZE - 3); // the snowbank, clear of the Colonel's coal buttons
  if (!(tb > tr + 40 && tr < 120)) throw new Error(`The top of the icon isn't sky blue: ${tr},${tg},${tb}`);
  if (!(br > 200 && bg > 200 && bb > 200)) throw new Error(`The bottom of the icon isn't snow: ${br},${bg},${bb}`);
}

const outDir = process.argv[2];
const browser = await chromium.launch({ channel: 'chrome' });
try {
  const page = await browser.newPage({ viewport: { width: SIZE, height: SIZE }, deviceScaleFactor: 1 });
  await page.setContent(`<!doctype html><html><head><style>html,body{margin:0;padding:0;overflow:hidden}svg{display:block}</style></head><body>${ICON_SVG}</body></html>`);
  // Two frames, so the drawing has painted before the capture.
  await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
  const image = decodePng(await page.locator('svg').screenshot({ type: 'png' }));
  if (image.width !== SIZE || image.height !== SIZE) throw new Error(`Rendered ${image.width}x${image.height}, not ${SIZE}x${SIZE}`);
  checkRender(image);
  const png = encodeOpaquePng(image);
  const target = outDir ? join(outDir, 'icon.png') : catalog;
  if (outDir) mkdirSync(outDir, { recursive: true });
  writeFileSync(target, png);
  console.log(`icon: ${target}`);

  if (outDir) {
    // A home-screen style sheet at real sizes, to judge the icon under iOS's rounded mask.
    const uri = `data:image/png;base64,${png.toString('base64')}`;
    const sizes = [360, 180, 120, 80, 58];
    await page.setViewportSize({ width: 920, height: 420 });
    await page.setContent(`<!doctype html><body style="margin:0;background:#2b2f45;display:flex;gap:40px;align-items:center;justify-content:center;height:100vh">
      ${sizes.map((s) => `<img src="${uri}" width="${s}" height="${s}" style="border-radius:${(s * 0.2237).toFixed(1)}px">`).join('')}
    </body>`);
    await page.screenshot({ path: join(outDir, 'preview.png') });
    console.log(`preview: ${join(outDir, 'preview.png')}`);
  }
} finally {
  await browser.close();
}
