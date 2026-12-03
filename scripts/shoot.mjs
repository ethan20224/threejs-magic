#!/usr/bin/env node
// threejs-magic screenshot harness: the model's eyes. One file; the only dependency is `playwright`,
// resolved from the project you run it in. See `node scripts/shoot.mjs --help`.
import fs from 'node:fs/promises';
import path from 'node:path';
import { createRequire } from 'node:module';

const VERSION = '1.0.0';
const HELPER_ORIGIN = 'http://harness.invalid'; // never resolved: every request to it is answered by page.route()
const SOFTWARE_GL = /swiftshader|llvmpipe|softpipe|lavapipe|software|basic render|microsoft basic|mesa offscreen/i;
const CELLS = ['top-left', 'top-center', 'top-right', 'middle-left', 'center', 'middle-right', 'bottom-left', 'bottom-center', 'bottom-right'];

const HELP = `shoot.mjs ${VERSION}: reproducible real-GPU screenshots, crops, grayscale/squint views, image stats and a contact sheet.

Usage:
  node scripts/shoot.mjs --url <base url> [options]

Run it from the project folder that has playwright installed (current Playwright needs Node 20+):
  npm i -D playwright && npx playwright install chromium

Options:
  --url <url>            Page to open (required). May already contain a query string.
  --presets a,b,c        Camera presets. Each is opened as <url>?<param>=<preset>&<extra>.
                         Omit to shoot the URL as given (one shot called "default").
  --param cam            Query parameter that selects the preset (default: cam).
  --extra "debug=1&t=12" Extra query parameters added to every URL (e.g. freeze time).
  --size 1440x900        Viewport in CSS pixels (default 1440x900).
  --dpr 1                Device scale factor. At --dpr 2 the PNGs are twice as many pixels wide and tall.
  --out shots/<name>     Output folder (default shots/<yyyymmdd-hhmmss>, so rounds never overwrite each other).
  --wait-flag __shot.ready
                         Global path that must become truthy before shooting. "none" skips the wait.
  --timeout 60000        Milliseconds for page load and for the wait flag. On timeout it still shoots
                         and marks the preset NOT READY.
  --settle 30            Animation frames to wait after the flag, before the screenshot.
  --crop name:x,y,w,h    Crop at native resolution -> <preset>__<name>.png. Repeatable.
                         x,y,w,h are CSS pixels in the --size viewport; with --dpr 2 the crop PNG is
                         2x that many pixels, so it is a true 100% view. Crops are sliced from the very
                         same <preset>.png, so they always show the frame you are reviewing, even when
                         the scene animates or uses temporal effects.
  --crop-grid 3x3        Also slice the whole frame into COLSxROWS tiles: <preset>__grid-r<row>c<col>.png
                         (row 1 = top, col 1 = left), from the same PNG.
  --gray                 <preset>__gray.png: luminance-correct grayscale (does light alone carry form?).
  --squint               <preset>__squint.png: ~1/8 size, blurred (does the focal point still read?).
  --stats                <preset>.stats.json + one-line summary: mean luminance, % clipped (>=0.98),
                         % crushed (<=0.02), contrast, saturation, 3x3 luminance grid, plain-language warnings.
  --sheet                contact-sheet.png: labelled grid of every captured preset.
  --headed               Show the browser window (try this when headless GPU fails).
  --gpu-args "<flags>"   Replace the default GPU flags (space separated).
  --allow-errors         Exit 0 even if the page logged errors or the ready flag timed out.
  --help                 This text.

Output folder: <preset>.png, optional __crop/__gray/__squint files, <preset>.stats.json,
contact-sheet.png and manifest.json (urls, renderer string, errors, timings).

Exit codes: 0 ok. 1 shots taken but the page logged console/page errors or never became ready.
2 the harness itself could not run (bad arguments, playwright or browser missing, page unreachable).

Default GPU flags:
  macOS    --use-angle=metal --enable-gpu --ignore-gpu-blocklist      (tested)
  Windows  --use-angle=d3d11 --enable-gpu --ignore-gpu-blocklist      (untested)
  Linux    --use-angle=vulkan --enable-gpu --ignore-gpu-blocklist     (untested; Linux headless GPU is the
           least reliable. If the log says SwiftShader/llvmpipe, try --headed, or
           --gpu-args "--use-angle=gl --enable-gpu --ignore-gpu-blocklist")
The WebGL renderer string is printed once at the start. If it names SwiftShader, llvmpipe or "software",
the screenshots and any fps are not representative of a real GPU.

Notes:
  fps reported by the page (window.__shot.stats) is NOT a performance measurement: headless fps is unreliable.
  Measure performance in a normal headed browser (resources/performance.md).
  Freeze time (e.g. --extra "freeze=1") when you want the SAME frame across rounds; crops, gray, squint and
  stats always come from the one screenshot of the round, frozen or not.

Examples:
  node scripts/shoot.mjs --url http://localhost:5173 --presets hero,wide --extra freeze=1 --stats --gray --squint --sheet
  node scripts/shoot.mjs --url http://localhost:5173 --presets hero --dpr 2 --crop face:600,300,400,300 --out shots/r12`;

class UsageError extends Error {}
class SetupError extends Error {}

// ---------- arguments ----------

const VALUE_FLAGS = new Set(['url', 'presets', 'param', 'extra', 'size', 'dpr', 'out', 'wait-flag', 'timeout', 'settle', 'crop', 'crop-grid', 'gpu-args']);
const BOOL_FLAGS = new Set(['gray', 'squint', 'stats', 'sheet', 'headed', 'allow-errors']);
const camel = (s) => s.replace(/-([a-z])/g, (_, c) => c.toUpperCase());

function parseArgs(argv) {
  const raw = { crop: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (!a.startsWith('--')) throw new UsageError(`unexpected argument "${a}"`);
    const eq = a.indexOf('=');
    const name = eq === -1 ? a.slice(2) : a.slice(2, eq);
    let value = eq === -1 ? undefined : a.slice(eq + 1);
    if (BOOL_FLAGS.has(name)) {
      if (value !== undefined) throw new UsageError(`--${name} does not take a value`);
      raw[camel(name)] = true;
      continue;
    }
    if (!VALUE_FLAGS.has(name)) throw new UsageError(`unknown option --${name}`);
    if (value === undefined) {
      if (i + 1 >= argv.length) throw new UsageError(`--${name} needs a value`);
      value = argv[++i]; // may start with "--" (e.g. --gpu-args "--use-angle=gl")
    }
    if (name === 'crop') {
      raw.crop.push(value);
      while (i + 1 < argv.length && !argv[i + 1].startsWith('--')) raw.crop.push(argv[++i]); // --crop a:.. b:..
    } else raw[camel(name)] = value;
  }
  return raw;
}

function parseInteger(name, value, fallback, min, max) {
  if (value === undefined) return fallback;
  const n = Number(value);
  if (!Number.isInteger(n) || n < min || n > max) throw new UsageError(`--${name} must be a whole number from ${min} to ${max} (got "${value}")`);
  return n;
}

function parseGrid(spec) {
  const m = /^(\d+)x(\d+)$/i.exec(spec);
  if (!m || +m[1] < 1 || +m[2] < 1 || +m[1] > 8 || +m[2] > 8) throw new UsageError(`bad grid "${spec}": use COLSxROWS from 1x1 to 8x8, e.g. 3x3`);
  return { cols: +m[1], rows: +m[2] };
}

function parseCrop(spec) {
  const num = '(-?\\d+(?:\\.\\d+)?)';
  const m = new RegExp(`^([A-Za-z0-9_-]+):${num},${num},${num},${num}$`).exec(spec);
  if (!m) throw new UsageError(`bad crop "${spec}": use name:x,y,w,h in CSS pixels, e.g. hero:600,300,400,300`);
  const [name, x, y, w, h] = [m[1], +m[2], +m[3], +m[4], +m[5]];
  if (w <= 0 || h <= 0) throw new UsageError(`crop "${name}" needs a positive width and height`);
  if (name === 'gray' || name === 'squint') throw new UsageError(`crop name "${name}" is reserved`);
  return { name, x, y, w, h };
}

const stamp = () => {
  const d = new Date(), p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}`;
};

function normalize(raw) {
  if (!raw.url) throw new UsageError('--url is required (e.g. --url http://localhost:5173)');
  let base;
  try { base = new URL(raw.url); } catch { throw new UsageError(`--url "${raw.url}" is not a valid URL (include http://)`); }
  if (!/^(https?|file):$/.test(base.protocol)) throw new UsageError(`--url must be http(s) or file, got "${base.protocol}"`);
  const size = /^(\d+)x(\d+)$/i.exec(raw.size ?? '1440x900');
  if (!size || +size[1] < 16 || +size[2] < 16 || +size[1] > 16384 || +size[2] > 16384) throw new UsageError(`bad --size "${raw.size}": use WIDTHxHEIGHT, e.g. 1440x900`);
  const dpr = raw.dpr === undefined ? 1 : Number(raw.dpr);
  if (!(dpr > 0 && dpr <= 4)) throw new UsageError(`--dpr must be a number above 0 and at most 4 (got "${raw.dpr}")`);
  const names = new Set();
  const presets = (raw.presets ?? '').split(',').map((s) => s.trim()).filter(Boolean).map((name) => {
    let file = name.replace(/[^A-Za-z0-9._-]+/g, '_'), n = 2;
    while (names.has(file)) file = `${name.replace(/[^A-Za-z0-9._-]+/g, '_')}-${n++}`;
    names.add(file);
    return { name, file };
  });
  if (presets.length === 0) presets.push({ name: null, file: 'default' });
  const waitFlag = (raw.waitFlag ?? '__shot.ready').replace(/^window\./, '');
  return {
    base, presets,
    param: raw.param ?? 'cam',
    extra: (raw.extra ?? '').replace(/^[?&]+/, ''),
    width: +size[1], height: +size[2], dpr,
    out: path.resolve(raw.out ?? path.join('shots', stamp())),
    waitFlag: waitFlag === 'none' || waitFlag === '' ? null : waitFlag,
    timeout: parseInteger('timeout', raw.timeout, 60000, 1000, 3600000),
    settle: parseInteger('settle', raw.settle, 30, 0, 100000),
    crops: raw.crop.map(parseCrop),
    cropGrid: raw.cropGrid ? parseGrid(raw.cropGrid) : null,
    gray: !!raw.gray, squint: !!raw.squint, stats: !!raw.stats, sheet: !!raw.sheet,
    headed: !!raw.headed, allowErrors: !!raw.allowErrors,
    gpuArgs: raw.gpuArgs === undefined ? null : raw.gpuArgs.split(/\s+/).filter(Boolean),
  };
}

function buildUrl(cfg, preset) {
  const u = new URL(cfg.base);
  if (preset !== null) u.searchParams.set(cfg.param, preset);
  for (const [k, v] of new URLSearchParams(cfg.extra)) u.searchParams.set(k, v);
  return u.toString();
}

// ---------- playwright and the browser ----------

const INSTALL_HELP = `Install it in your project (no global install needed), then run this script again from that folder:
    npm i -D playwright && npx playwright install chromium`;

function loadPlaywright() {
  // Resolve from where the user runs the command, not from this script's folder, so the script can live in a skill folder.
  const req = createRequire(path.join(process.cwd(), 'package.json'));
  for (const name of ['playwright', 'playwright-core']) {
    try {
      return req(name);
    } catch (e) {
      const missingItself = e?.code === 'MODULE_NOT_FOUND' && String(e.message).split('\n')[0].includes(`'${name}'`);
      if (!missingItself) throw new SetupError(`found "${name}" from ${process.cwd()} but loading it failed: ${e.message}`);
    }
  }
  throw new SetupError(`the "playwright" package was not found from ${process.cwd()}.\n  ${INSTALL_HELP}`);
}

function defaultGpuArgs() {
  const common = ['--enable-gpu', '--ignore-gpu-blocklist'];
  if (process.platform === 'darwin') return ['--use-angle=metal', ...common];
  if (process.platform === 'win32') return ['--use-angle=d3d11', ...common];
  return ['--use-angle=vulkan', ...common];
}

async function launchBrowser(chromium, cfg) {
  // Throttling flags keep requestAnimationFrame running at full rate in a headless or backgrounded window.
  const args = ['--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows', ...(cfg.gpuArgs ?? defaultGpuArgs())];
  // channel "chromium" is the full Chromium in new headless mode, which uses the real GPU. The default headless
  // shell renders WebGL in software and can hang on macOS, so it is only a last resort elsewhere.
  const attempts = [{ channel: 'chromium', label: 'Playwright Chromium' }, { channel: 'chrome', label: 'system Google Chrome' }];
  if (!cfg.headed && process.platform !== 'darwin') attempts.push({ channel: undefined, label: 'Playwright headless shell' });
  const failures = [];
  for (const a of attempts) {
    try {
      const browser = await chromium.launch({ headless: !cfg.headed, args, ...(a.channel ? { channel: a.channel } : {}) });
      return { browser, args, label: `${a.label} ${browser.version()}, ${cfg.headed ? 'headed' : 'headless'}` };
    } catch (e) {
      failures.push(`  ${a.label}: ${String(e.message).split('\n')[0]}`);
    }
  }
  throw new SetupError(`could not launch a browser:\n${failures.join('\n')}\n  If the browsers are not installed: npx playwright install chromium`);
}

// ---------- in-browser image analysis (runs inside the helper page; must stay self-contained) ----------

async function analyseInPage({ src, crops, doStats, doGray, doSquint, squintFactor }) {
  const img = new Image();
  img.src = src;
  await img.decode();
  const W = img.naturalWidth, H = img.naturalHeight;
  const canvas = document.createElement('canvas');
  canvas.width = W; canvas.height = H;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(img, 0, 0);
  const out = {};

  if (crops.length) {
    // Slices of the one full-frame image, in image pixels, copied 1:1 (no resampling), so a crop is exactly that region of the PNG.
    out.crops = crops.map((r) => {
      const c = document.createElement('canvas');
      c.width = r.w; c.height = r.h;
      const cx = c.getContext('2d');
      cx.imageSmoothingEnabled = false;
      cx.drawImage(img, r.x, r.y, r.w, r.h, 0, 0, r.w, r.h);
      return c.toDataURL('image/png').split(',')[1];
    });
  }

  if (doStats || doGray) {
    const image = ctx.getImageData(0, 0, W, H);
    const d = image.data;
    const dec = new Float32Array(256); // sRGB byte -> linear
    for (let i = 0; i < 256; i++) { const s = i / 255; dec[i] = s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; }
    const N = 4096;
    const enc = new Float32Array(N + 1); // linear -> sRGB
    for (let i = 0; i <= N; i++) { const y = i / N; enc[i] = y <= 0.0031308 ? y * 12.92 : 1.055 * y ** (1 / 2.4) - 0.055; }
    let sumY = 0, sumL = 0, sumL2 = 0, clipped = 0, crushed = 0, satSum = 0, satN = 0;
    const hist = new Array(16).fill(0);
    const cSum = new Float64Array(9), cN = new Float64Array(9), cClip = new Float64Array(9), cCrush = new Float64Array(9);
    for (let y = 0; y < H; y++) {
      const row = Math.min(2, Math.floor((y * 3) / H)) * 3;
      for (let x = 0; x < W; x++) {
        const p = (y * W + x) * 4;
        const r = d[p], g = d[p + 1], b = d[p + 2];
        const Y = 0.2126 * dec[r] + 0.7152 * dec[g] + 0.0722 * dec[b]; // Rec.709 relative luminance
        const L = enc[(Y * N + 0.5) | 0];                               // the same luminance as a grey pixel value, 0..1
        const ci = row + Math.min(2, Math.floor((x * 3) / W));
        sumY += Y; sumL += L; sumL2 += L * L;
        cSum[ci] += L; cN[ci]++;
        if (L >= 0.98) { clipped++; cClip[ci]++; }
        if (L <= 0.02) { crushed++; cCrush[ci]++; }
        hist[Math.min(15, (L * 16) | 0)]++;
        const mx = Math.max(r, g, b), mn = Math.min(r, g, b);
        if (mx >= 13) { satSum += (mx - mn) / mx; satN++; } // ignore near-black, where saturation is noise
        if (doGray) { const v = (L * 255 + 0.5) | 0; d[p] = d[p + 1] = d[p + 2] = v; }
      }
    }
    const n = W * H;
    const meanL = sumL / n;
    const grid = (f) => [0, 1, 2].map((r) => [0, 1, 2].map((c) => f(r * 3 + c)));
    if (doStats) {
      out.stats = {
        width: W, height: H,
        meanLuminance: sumY / n,                                   // linear light, 0..1
        meanGray: meanL,                                           // perceptual: what the grayscale image averages to
        luminanceStd: Math.sqrt(Math.max(0, sumL2 / n - meanL * meanL)),
        clippedPct: (100 * clipped) / n,
        crushedPct: (100 * crushed) / n,
        meanSaturation: satN ? satSum / satN : 0,
        histogram16: hist.map((h) => h / n),
        grid: {
          meanGray: grid((i) => cSum[i] / cN[i]),
          clippedPct: grid((i) => (100 * cClip[i]) / cN[i]),
          crushedPct: grid((i) => (100 * cCrush[i]) / cN[i]),
        },
      };
    }
    if (doGray) {
      ctx.putImageData(image, 0, 0);
      out.gray = canvas.toDataURL('image/png').split(',')[1];
    }
  }

  if (doSquint) {
    // Halve repeatedly (each step averages 2x2) before the final resize, so the shrink is a clean box filter, not aliased.
    const tw = Math.max(1, Math.round(W / squintFactor)), th = Math.max(1, Math.round(H / squintFactor));
    let src2 = img, cw = W, ch = H;
    while (cw / 2 >= tw && ch / 2 >= th) {
      const c = document.createElement('canvas');
      c.width = Math.floor(cw / 2); c.height = Math.floor(ch / 2);
      const cx = c.getContext('2d');
      cx.imageSmoothingQuality = 'high';
      cx.drawImage(src2, 0, 0, c.width, c.height);
      src2 = c; cw = c.width; ch = c.height;
    }
    const small = document.createElement('canvas');
    small.width = tw; small.height = th;
    const sctx = small.getContext('2d');
    sctx.imageSmoothingQuality = 'high';
    sctx.drawImage(src2, 0, 0, tw, th);
    const big = document.createElement('canvas');
    big.width = W; big.height = H;
    const bctx = big.getContext('2d');
    const blur = squintFactor * 0.6, pad = blur * 3; // overscan so the blur never fades to transparent at the frame edge
    bctx.filter = `blur(${blur}px)`;
    bctx.imageSmoothingQuality = 'high';
    bctx.drawImage(small, -pad, -pad, W + 2 * pad, H + 2 * pad);
    out.squint = big.toDataURL('image/png').split(',')[1];
  }
  return out;
}

// ---------- interpretation ----------

const f1 = (n) => n.toFixed(1), f2 = (n) => n.toFixed(2);
const fInt = (n) => Math.round(n).toLocaleString('en-US');
const round4 = (n) => Math.round(n * 1e4) / 1e4;
// Pretty JSON, but arrays of plain numbers stay on one line (the histogram and 3x3 grids read as rows).
const toJson = (v) => JSON.stringify(v, null, 2).replace(/\[\s*(-?[\d.e+-]+(?:,\s*-?[\d.e+-]+)*)\s*\]/g, (_, nums) => `[${nums.replace(/\s+/g, ' ')}]`);
const roundDeep = (v) => (typeof v === 'number' ? round4(v) : Array.isArray(v) ? v.map(roundDeep) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, roundDeep(x)])) : v);

function interpret(s) {
  const w = [], notes = [];
  if (s.clippedPct > 1) w.push(`${f1(s.clippedPct)}% clipped (>=0.98), check for blown planes${s.clippedPct > 10 ? ' (a large part of the frame is white: exposure or albedo too high)' : ''}`);
  if (s.crushedPct > 8) w.push(`${f1(s.crushedPct)}% crushed (<=0.02), check for black pockets and lost shadow detail`);
  if (s.luminanceStd < 0.08) w.push(`low contrast (std ${f2(s.luminanceStd)}), the frame may read flat or foggy`);
  if (s.meanGray < 0.1) w.push(`very dark frame (mean grey ${f2(s.meanGray)})`);
  if (s.meanGray > 0.7) w.push(`very bright frame (mean grey ${f2(s.meanGray)})`);
  if (s.meanSaturation > 0.65) notes.push('high mean saturation: check colour is rationed (intended for stylised looks?)');
  if (s.meanSaturation < 0.03) w.push(`almost no colour (saturation ${f2(s.meanSaturation)}), grey frame or unlit materials?`);
  const dark = [], bright = [];
  CELLS.forEach((name, i) => {
    const r = Math.floor(i / 3), c = i % 3;
    if (s.grid.meanGray[r][c] < 0.05 || s.grid.crushedPct[r][c] > 60) dark.push(name);
    if (s.grid.meanGray[r][c] > 0.92 || s.grid.clippedPct[r][c] > 60) bright.push(name);
  });
  if (dark.length && dark.length <= 4) w.push(`large dark region in ${dark.join(', ')} cell${dark.length > 1 ? 's' : ''}`);
  else if (dark.length > 4) w.push(`${dark.length} of 9 cells are near-black`);
  if (bright.length && bright.length <= 4) w.push(`large blown region in ${bright.join(', ')} cell${bright.length > 1 ? 's' : ''}`);
  else if (bright.length > 4) w.push(`${bright.length} of 9 cells are near-white`);
  return { warnings: w, notes };
}

function describePageStats(p) {
  if (!p || p.error) return p?.error ? `window.__shot.stats() threw: ${p.error}` : null;
  const known = new Set(['fps', 'frameMs', 'calls', 'triangles', 'pixelRatio']);
  const parts = [];
  if (typeof p.fps === 'number') parts.push(`fps ${f1(p.fps)} (not a performance measurement)`);
  if (typeof p.frameMs === 'number') parts.push(`${f1(p.frameMs)} ms/frame`);
  if (typeof p.calls === 'number') parts.push(`${fInt(p.calls)} calls`);
  if (typeof p.triangles === 'number') parts.push(`${fInt(p.triangles)} triangles`);
  if (typeof p.pixelRatio === 'number') parts.push(`pixelRatio ${p.pixelRatio}`);
  for (const [k, v] of Object.entries(p)) if (!known.has(k) && ['number', 'string', 'boolean'].includes(typeof v)) parts.push(`${k} ${v}`);
  return parts.join(' | ');
}

// ---------- helper page: image analysis, renderer probe, contact sheet ----------

async function makeHelper(browser) {
  const context = await browser.newContext({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
  const page = await context.newPage();
  const files = new Map(); // url path -> { path } | { body, contentType }
  await page.route(`${HELPER_ORIGIN}/**`, (route) => {
    const entry = files.get(new URL(route.request().url()).pathname);
    return entry ? route.fulfill(entry.path ? { path: entry.path } : entry) : route.fulfill({ status: 404, body: 'not found' });
  });
  files.set('/blank.html', { body: '<!doctype html><meta charset="utf-8"><title>helper</title>', contentType: 'text/html' });
  await page.goto(`${HELPER_ORIGIN}/blank.html`);
  let n = 0;
  return {
    page,
    serve(filePath) { const p = `/f/${n++}${path.extname(filePath)}`; files.set(p, { path: filePath }); return `${HELPER_ORIGIN}${p}`; },
    serveHtml(html) { files.set('/sheet.html', { body: html, contentType: 'text/html' }); return `${HELPER_ORIGIN}/sheet.html`; },
  };
}

async function probeRenderer(page) {
  const probe = page.evaluate(() => {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return null;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    return ext ? `${gl.getParameter(ext.UNMASKED_VENDOR_WEBGL)} | ${gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)}` : String(gl.getParameter(gl.RENDERER));
  });
  const limit = new Promise((resolve) => setTimeout(() => resolve('timeout'), 20000));
  const r = await Promise.race([probe, limit]);
  if (r === 'timeout') throw new SetupError('the browser did not answer a WebGL probe within 20 s: the GPU process is probably hung.\n  Try --headed, or --gpu-args with another ANGLE backend (see --help).');
  if (r === null) return { renderer: 'WebGL is not available in this browser', software: true, available: false };
  return { renderer: r, software: SOFTWARE_GL.test(r), available: true };
}

const pngSize = (buf) => ({ width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) });
const firstLines = (s, n = 3) => String(s).split('\n').slice(0, n).join(' / ').slice(0, 400);

// ---------- one preset ----------

async function shootPreset(browser, helper, cfg, preset) {
  const url = buildUrl(cfg, preset.name);
  const res = { name: preset.name ?? 'default', file: preset.file, url, ready: null, readyTimedOut: false, failed: null, errors: [], consoleWarnings: [], files: [], pageStats: null, image: null, imageWarnings: [], imageNotes: [], settledFrames: null };
  const context = await browser.newContext({ viewport: { width: cfg.width, height: cfg.height }, deviceScaleFactor: cfg.dpr });
  try {
    const page = await context.newPage();
    page.setDefaultTimeout(cfg.timeout);
    page.on('console', (m) => {
      if (m.type() === 'error') {
        if (/\/favicon\.ico$/.test(m.location().url ?? '')) return;
        res.errors.push(`[console.error] ${m.text()}`);
      } else if (m.type() === 'warning') res.consoleWarnings.push(m.text());
    });
    page.on('pageerror', (e) => res.errors.push(`[pageerror] ${firstLines(e.stack || e.message)}`));

    let response;
    try {
      response = await page.goto(url, { waitUntil: 'load', timeout: cfg.timeout });
    } catch (e) {
      const why = firstLines(e.message, 1).replace(/^page\.goto: /, '').replace(/ at https?:\/\/\S+$/, '');
      res.failed = `could not open ${url}: ${why}. Is the dev server running?`;
      return res;
    }
    if (response && response.status() >= 400) {
      res.failed = `${url} answered HTTP ${response.status()}. Check the URL and that the right folder is being served.`;
      return res;
    }

    if (cfg.waitFlag) {
      try {
        await page.waitForFunction((p) => { let o = window; for (const k of p.split('.')) { if (o == null) return false; o = o[k]; } return !!o; }, cfg.waitFlag, { timeout: cfg.timeout, polling: 100 });
        res.ready = true;
      } catch (e) {
        if (e?.name !== 'TimeoutError') throw e;
        res.ready = false;
        res.readyTimedOut = true;
      }
    }

    res.settledFrames = await page.evaluate((n) => new Promise((resolve) => {
      if (n <= 0) return resolve(0);
      let i = 0;
      const bail = setTimeout(() => resolve(i), 10000 + n * 50); // rAF does not fire in a hidden or throttled tab
      const tick = () => { if (++i >= n) { clearTimeout(bail); resolve(i); } else requestAnimationFrame(tick); };
      requestAnimationFrame(tick);
    }), cfg.settle);

    res.pageStats = await page.evaluate(async () => {
      const fn = window.__shot && window.__shot.stats;
      if (typeof fn !== 'function') return null;
      try { return JSON.parse(JSON.stringify(await fn.call(window.__shot))); } catch (e) { return { error: String(e) }; }
    });

    const save = async (suffix, buffer, kind) => {
      const name = `${preset.file}${suffix}.png`;
      await fs.writeFile(path.join(cfg.out, name), buffer);
      res.files.push({ file: name, kind, ...pngSize(buffer) });
      return name;
    };

    const mainPng = await page.screenshot({ type: 'png' });
    await save('', mainPng, 'shot');

    // Crop regions in image pixels, so they can be sliced from mainPng itself (never re-captured).
    const { width: iw, height: ih } = pngSize(mainPng);
    const sx = iw / cfg.width, sy = ih / cfg.height;
    const regions = [];
    for (const c of cfg.crops) {
      const x0 = Math.round(c.x * sx), y0 = Math.round(c.y * sy), x1 = Math.round((c.x + c.w) * sx), y1 = Math.round((c.y + c.h) * sy);
      const x = Math.max(0, x0), y = Math.max(0, y0), w = Math.min(iw, x1) - x, h = Math.min(ih, y1) - y;
      if (w < 1 || h < 1) { res.errors.push(`[harness] crop "${c.name}" lies outside the ${cfg.width}x${cfg.height} viewport`); continue; }
      if (x !== x0 || y !== y0 || x + w !== x1 || y + h !== y1) res.imageWarnings.push(`crop "${c.name}" was clamped to the frame: x=${x} y=${y} w=${w} h=${h} (image pixels)`);
      regions.push({ suffix: `__${c.name}`, kind: 'crop', x, y, w, h });
    }
    if (cfg.cropGrid) {
      const { cols, rows } = cfg.cropGrid;
      for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
        const x = Math.round((c * iw) / cols), y = Math.round((r * ih) / rows);
        regions.push({ suffix: `__grid-r${r + 1}c${c + 1}`, kind: 'grid', x, y, w: Math.round(((c + 1) * iw) / cols) - x, h: Math.round(((r + 1) * ih) / rows) - y });
      }
    }

    if (regions.length || cfg.stats || cfg.gray || cfg.squint) {
      try {
        const a = await helper.page.evaluate(analyseInPage, {
          src: helper.serve(path.join(cfg.out, `${preset.file}.png`)),
          crops: regions.map(({ x, y, w, h }) => ({ x, y, w, h })),
          doStats: cfg.stats, doGray: cfg.gray, doSquint: cfg.squint,
          squintFactor: 8 * cfg.dpr, // 1/8 of the CSS-pixel size, whatever the dpr
        });
        for (const [i, r] of regions.entries()) await save(r.suffix, Buffer.from(a.crops[i], 'base64'), r.kind);
        if (a.gray) await save('__gray', Buffer.from(a.gray, 'base64'), 'gray');
        if (a.squint) await save('__squint', Buffer.from(a.squint, 'base64'), 'squint');
        if (a.stats) {
          res.image = roundDeep(a.stats);
          const read = interpret(a.stats);
          res.imageWarnings.push(...read.warnings);
          res.imageNotes = read.notes;
          const statsFile = `${preset.file}.stats.json`;
          await fs.writeFile(path.join(cfg.out, statsFile), toJson({
            preset: res.name, url, image: res.image, page: res.pageStats, warnings: res.imageWarnings, notes: res.imageNotes,
            cellOrder: 'grid arrays are [row][col], row 0 = top, col 0 = left',
            definitions: ['meanGray, luminanceStd and the clipped/crushed thresholds use the grayscale pixel value (Rec.709 luminance of sRGB-decoded colour, re-encoded)', 'meanLuminance is linear light', 'page.fps is not a performance measurement'],
          }));
          res.files.push({ file: statsFile, kind: 'stats' });
        }
      } catch (e) {
        res.errors.push(`[harness] image processing failed (crops, gray, squint or stats are missing): ${firstLines(e.message, 2)}`);
      }
    }
  } catch (e) {
    res.failed = firstLines(e.message, 2);
  } finally {
    await context.close().catch(() => {});
  }
  return res;
}

// ---------- reporting ----------

function printPreset(res, i, total, cfg) {
  const head = `[${i + 1}/${total}] ${res.name}`;
  if (res.failed) {
    console.log(`${head}  FAILED: ${res.failed}`);
    for (const e of res.errors) console.log(`      ERROR  ${e}`);
    return;
  }
  const state = res.ready === null ? 'no wait flag' : res.ready ? 'ready' : `NOT READY (timed out after ${cfg.timeout} ms waiting for ${cfg.waitFlag}; the shot may show a half-loaded scene)`;
  const main = res.files.find((f) => f.kind === 'shot');
  console.log(`${head}  ${state}  ${main.width}x${main.height}px (${cfg.width}x${cfg.height} CSS @${cfg.dpr}x)`);
  console.log(`      files  ${res.files.map((f) => f.file).join(', ')}`);
  if (res.image) {
    const s = res.image, g = s.grid.meanGray.map((r) => r.map(f2).join(' ')).join(' / ');
    console.log(`      image  luminance ${f2(s.meanLuminance)} (grey ${f2(s.meanGray)}) | contrast ${f2(s.luminanceStd)} | clipped ${f1(s.clippedPct)}% | crushed ${f1(s.crushedPct)}% | saturation ${f2(s.meanSaturation)} | grid ${g}`);
  }
  for (const w of res.imageWarnings) console.log(`      WARN   ${w}`);
  for (const n of res.imageNotes) console.log(`      NOTE   ${n}`);
  const ps = describePageStats(res.pageStats);
  if (ps) console.log(`      page   ${ps}`);
  if (res.settledFrames !== null && res.settledFrames < cfg.settle) console.log(`      WARN   only ${res.settledFrames} of ${cfg.settle} settle frames elapsed (page not animating, or tab throttled)`);
  for (const e of res.errors) console.log(`      ERROR  ${e}`);
  if (res.consoleWarnings.length) console.log(`      ${res.consoleWarnings.length} console warning(s), first: ${firstLines(res.consoleWarnings[0], 1)} (all in manifest.json)`);
}

async function buildSheet(helper, cfg, results) {
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const items = results.map((r) => {
    const shot = r.files.find((f) => f.kind === 'shot');
    const note = r.readyTimedOut ? ' NOT READY' : '';
    const body = shot ? `<img src="${helper.serve(path.join(cfg.out, shot.file))}">` : `<div class="miss">no image: ${esc(r.failed ?? 'unknown error')}</div>`;
    return `<figure>${body}<figcaption><b>${esc(r.name)}</b><span>${shot ? `${shot.width}x${shot.height}` : ''}${esc(note)}${r.errors.length ? ` ${r.errors.length} error(s)` : ''}</span></figcaption></figure>`;
  });
  const n = results.length, cols = n <= 1 ? 1 : n <= 4 ? 2 : n <= 9 ? 3 : 4;
  const html = `<!doctype html><meta charset="utf-8"><style>
body{margin:0;background:#101114;color:#d8dbe0;font:13px ui-monospace,Menlo,Consolas,monospace}
.grid{display:grid;grid-template-columns:repeat(${cols},1fr);gap:16px;padding:16px}
figure{margin:0}img{display:block;width:100%;height:auto;background:#000}
figcaption{display:flex;justify-content:space-between;padding:6px 2px}
.miss{aspect-ratio:${cfg.width}/${cfg.height};display:flex;align-items:center;justify-content:center;border:1px dashed #a55;color:#e99;padding:12px}
</style><div class="grid">${items.join('')}</div>`;
  await helper.page.setViewportSize({ width: 1920, height: 200 }); // fullPage never shrinks below the viewport
  await helper.page.goto(helper.serveHtml(html));
  await helper.page.evaluate(() => Promise.all([...document.images].map((i) => i.decode().catch(() => {}))));
  await helper.page.screenshot({ path: path.join(cfg.out, 'contact-sheet.png'), fullPage: true });
}

// ---------- main ----------

async function main() {
  const argv = process.argv.slice(2);
  if (argv.includes('--help') || argv.includes('-h')) { console.log(HELP); return 0; }
  const cfg = normalize(parseArgs(argv));
  const pw = loadPlaywright();
  await fs.mkdir(cfg.out, { recursive: true });

  const { browser, args: launchArgs, label } = await launchBrowser(pw.chromium, cfg);
  const stop = () => { browser.close().catch(() => {}).finally(() => process.exit(130)); };
  process.once('SIGINT', stop);
  const startedAt = new Date();
  const results = [];
  let gl = { renderer: 'unknown', software: false, available: false };
  let helper = null;
  let sheetWritten = false;
  try {
    helper = await makeHelper(browser);
    gl = await probeRenderer(helper.page);

    console.log(`shoot.mjs ${VERSION}`);
    console.log(`browser  ${label}`);
    console.log(`flags    ${launchArgs.filter((a) => !/throttling|backgrounding|backgrounded/.test(a)).join(' ')}`);
    console.log(`webgl    ${gl.renderer}`);
    if (gl.software) {
      console.log('');
      console.log('!!! SOFTWARE RENDERING (or no WebGL) DETECTED. Screenshots will differ from a real GPU and any timing is meaningless.');
      console.log('!!! Try --headed, or --gpu-args with another ANGLE backend (see --help). On Linux install GPU drivers first.');
      console.log('');
    }
    console.log(`out      ${cfg.out}`);
    console.log('');

    for (const [i, preset] of cfg.presets.entries()) {
      const r = await shootPreset(browser, helper, cfg, preset);
      results.push(r);
      printPreset(r, i, cfg.presets.length, cfg);
    }

    const captured = results.filter((r) => r.files.some((f) => f.kind === 'shot'));
    if (cfg.sheet) {
      if (captured.length === 0) console.log('contact-sheet.png skipped: nothing was captured');
      else {
        try { await buildSheet(helper, cfg, results); sheetWritten = true; } catch (e) { console.log(`contact sheet failed: ${firstLines(e.message, 2)}`); }
      }
    }
  } finally {
    await browser.close().catch(() => {});
  }

  const failed = results.filter((r) => r.failed);
  const errorCount = results.reduce((n, r) => n + r.errors.length, 0);
  const notReady = results.filter((r) => r.readyTimedOut);
  await fs.writeFile(path.join(cfg.out, 'manifest.json'), toJson({
    tool: `threejs-magic shoot.mjs ${VERSION}`,
    createdAt: startedAt.toISOString(),
    durationMs: Date.now() - startedAt.getTime(),
    command: process.argv.slice(1),
    url: cfg.base.toString(), param: cfg.param, extra: cfg.extra,
    size: `${cfg.width}x${cfg.height}`, dpr: cfg.dpr, settleFrames: cfg.settle, timeoutMs: cfg.timeout, waitFlag: cfg.waitFlag,
    browser: label, gpuArgs: launchArgs, webglRenderer: gl.renderer, softwareRendering: gl.software,
    errorCount, notReady: notReady.map((r) => r.name),
    presets: results.map(({ name, file, url, ready, readyTimedOut, failed: fail, errors, consoleWarnings, files, pageStats, image, imageWarnings, imageNotes, settledFrames }) =>
      ({ name, file, url, ready, readyTimedOut, failed: fail, errors, consoleWarnings, files, pageStats, imageStats: image, imageWarnings, imageNotes, settledFrames })),
  }));

  console.log('');
  const bits = [`${results.length - failed.length}/${results.length} captured`, `${errorCount} console/page error(s)`];
  if (notReady.length) bits.push(`${notReady.length} not ready (${notReady.map((r) => r.name).join(', ')})`);
  if (failed.length) bits.push(`${failed.length} failed`);
  console.log(`done: ${bits.join(', ')}. Folder: ${cfg.out}${sheetWritten ? ' (contact-sheet.png, manifest.json)' : ' (manifest.json)'}`);
  if (failed.length) return 2;
  if ((errorCount > 0 || notReady.length > 0) && !cfg.allowErrors) {
    console.log('exit 1: the page logged errors or never became ready. Fix them, or pass --allow-errors to accept them.');
    return 1;
  }
  return 0;
}

main().then((code) => process.exit(code), (e) => {
  if (e instanceof UsageError) console.error(`shoot.mjs: ${e.message}\nRun "node scripts/shoot.mjs --help" for usage.`);
  else if (e instanceof SetupError) console.error(`shoot.mjs: ${e.message}`);
  else console.error(`shoot.mjs: unexpected failure: ${e?.stack ?? e}`);
  process.exit(2);
});
