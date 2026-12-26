// Draws every image that is made from the chrome logo: the still pictures that stand in
// for the live one, the link preview and the icons. Run `npm run render` after a change to
// src/scripts/chrome.js or to a picture in src/assets/reflect. Needs Google Chrome.
import { createServer } from 'node:http';
import { readFile, readdir, writeFile } from 'node:fs/promises';
import { extname, join } from 'node:path';
import puppeteer from 'puppeteer-core';
import sharp from 'sharp';

const ROOT = new URL('..', import.meta.url).pathname;
const CHROME = process.env.CHROME ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const FIRST = 'gearhead-garage';
const TYPES = { '.js': 'text/javascript', '.webp': 'image/webp', '.woff2': 'font/woff2' };

const server = createServer(async (req, res) => {
  const path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (path === '/') return res.writeHead(200, { 'content-type': 'text/html' }).end('<!doctype html><title>render</title>');
  try {
    if (path.includes('..')) throw new Error(path);
    const body = await readFile(join(ROOT, 'src', path));
    res.writeHead(200, { 'content-type': TYPES[extname(path)] ?? 'application/octet-stream' }).end(body);
  } catch {
    res.writeHead(404).end();
  }
});
await new Promise((done) => server.listen(0, '127.0.0.1', done));
const origin = `http://127.0.0.1:${server.address().port}/`;

const browser = await puppeteer.launch({ executablePath: CHROME, headless: true, args: ['--enable-gpu', '--ignore-gpu-blocklist'] });
const page = await browser.newPage();
page.on('pageerror', (e) => { throw e; });
await page.goto(origin);

/** Draws one frame in the browser and returns it as a PNG with a transparent background. */
const draw = async (width, height, from, options = {}) => {
  const url = await page.evaluate(async (width, height, from, options) => {
    const { createChrome } = await import('/scripts/chrome.js');
    const canvas = Object.assign(document.createElement('canvas'), { width, height });
    const chrome = await createChrome(canvas.getContext('webgl2', { premultipliedAlpha: true, preserveDrawingBuffer: true }));
    if (!chrome) throw new Error('The shader does not compile');
    const load = async (i, name) => chrome.setPicture(i, await createImageBitmap(await (await fetch(`/assets/reflect/${name}.webp`)).blob()));
    await load(0, from);
    if (options.over) await load(1, options.over);
    chrome.draw({ ...options, from: 0, to: options.over ? 1 : 0, samples: 4 });
    return canvas.toDataURL('image/png');
  }, width, height, from, options);
  return Buffer.from(url.slice(url.indexOf(',') + 1), 'base64');
};

for (const file of await readdir(join(ROOT, 'src/assets/reflect'))) {
  const name = file.replace('.webp', '');
  await writeFile(join(ROOT, `src/assets/still/${name}.webp`), await sharp(await draw(1818, 960, name)).resize(1440).webp({ quality: 94, alphaQuality: 100 }).toBuffer());
  console.log('still', name);
}

// Link preview: the logo half-way through a sweep, over the page's own words.
await page.setViewport({ width: 1200, height: 630 });
const logo = await draw(2400, 1080, FIRST, { over: 'oel-pumpers', mix: 0.5 });
await page.evaluate(async (src) => {
  document.documentElement.innerHTML = `<head><style>
    @font-face{font-family:Saira;src:url(/assets/fonts/saira-latin.woff2);font-weight:400 700;font-stretch:100% 125%}
    body{margin:0;background:#141619;color:#f4f6f8;font:500 42px/1.2 Saira;font-stretch:108%;text-align:center}
    img{display:block;width:1200px;height:540px;margin:-4px 0 -18px}</style></head><body><img src="${src}">Games, tools and other odd things</body>`;
  await document.fonts.load('500 42px Saira');
  await document.querySelector('img').decode();
}, `data:image/png;base64,${logo.toString('base64')}`);
await sharp(await page.screenshot()).png({ palette: true, quality: 90 }).toFile(join(ROOT, 'public/og.png'));
console.log('og.png');
await page.goto(origin);

// Icons: the 9 on its own.
const word = await sharp(await draw(2400, 1268, FIRST, { rx: 0, ry: -0.18 })).extract({ left: 1540, top: 0, width: 760, height: 1100 }).toBuffer();
const nine = await sharp(word).trim().toBuffer();
for (const [file, size, share] of [['icon-32.png', 32, 1], ['icon-180.png', 180, 0.74], ['icon-192.png', 192, 0.74], ['icon-512.png', 512, 0.74]]) {
  const inner = await sharp(nine).resize({ height: Math.round(size * share), width: Math.round(size * share), fit: 'inside' }).toBuffer();
  const plate = size === 32 ? { r: 0, g: 0, b: 0, alpha: 0 } : '#141619';
  await sharp({ create: { width: size, height: size, channels: 4, background: plate } }).composite([{ input: inner, gravity: 'centre' }]).png().toFile(join(ROOT, 'public', file));
}
console.log('icons');
await browser.close();
server.close();
