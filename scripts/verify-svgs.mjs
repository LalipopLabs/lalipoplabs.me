#!/usr/bin/env node
/**
 * verify-svgs.mjs — structural + symmetry + framing checks for the
 * lalipoplabs.me 2-tier SVG asset system.
 * Run: npm run verify:svg
 */
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => readFileSync(join(root, p), 'utf8');
const failures = [];
const passed = [];
const ok = (cond, msg) => (cond ? passed.push(msg) : failures.push(msg));
const near = (a, b, tol = 0.011) => Math.abs(a - b) <= tol;
const round = (n) => Math.round(n * 1000) / 1000;

function parseD(d) {
  const toks = d.match(/[MLHVZmlhvz]|-?\d*\.?\d+/g) || [];
  let i = 0;
  let cmd = null;
  let cx = 0;
  let cy = 0;
  const pts = [];
  const num = () => parseFloat(toks[i++]);
  while (i < toks.length) {
    if (/^[MLHVZmlhvz]$/.test(toks[i])) {
      cmd = toks[i++];
      if (cmd === 'Z' || cmd === 'z') continue;
    }
    if (cmd === 'M' || cmd === 'L') {
      cx = num();
      cy = num();
      pts.push([cx, cy]);
      if (cmd === 'M') cmd = 'L';
    } else if (cmd === 'H') {
      cx = num();
      pts.push([cx, cy]);
    } else if (cmd === 'V') {
      cy = num();
      pts.push([cx, cy]);
    } else {
      throw new Error('Unsupported path command "' + cmd + '" in: ' + d);
    }
  }
  return pts;
}

function parsePaths(svg) {
  const out = [];
  const re = /<path\b([^>]*?)\/?>/g;
  let m;
  while ((m = re.exec(svg))) {
    const attrs = m[1];
    const d = (attrs.match(/\bd="([^"]+)"/) || [])[1] || '';
    const id = (attrs.match(/\bid="([^"]+)"/) || [])[1] || null;
    const swMatch = attrs.match(/stroke-width="([\d.]+)"/);
    const sw = swMatch ? parseFloat(swMatch[1]) : 0;
    const filled = /fill="#FFFFFF"/.test(attrs) || /fill="currentColor"/.test(attrs);
    const pts = parseD(d);
    if (pts.length) out.push({ id, d, sw, pts, filled });
  }
  return out;
}

const groupTranslateY = (svg) => {
  const m = svg.match(/transform="translate\(0 (-?[\d.]+)\)"/);
  return m ? parseFloat(m[1]) : 0;
};

function assertSymmetry(pts, axis, label) {
  const key = (x, y) => round(x) + ',' + round(y);
  const set = new Set(pts.map(([x, y]) => key(x, y)));
  const missing = [];
  for (const [x, y] of pts) {
    const mx = 2 * axis - x;
    if (!set.has(key(mx, y)) && !pts.some(([px, py]) => near(px, mx) && near(py, y))) {
      missing.push([x, y]);
    }
  }
  ok(missing.length === 0, label + ': symmetric about x=' + axis + (missing.length ? ' (missing mirrors: ' + JSON.stringify(missing.slice(0, 4)) + ')' : ''));
}

// ---------------------------------------------------------------------------
// 1. logo.svg + logo-wireframe.svg
// ---------------------------------------------------------------------------
const logo = read('public/logo.svg');
const wire = read('public/logo-wireframe.svg');
const wireAsset = read('src/assets/logo-wireframe.svg');

for (const [name, svg] of [['logo.svg', logo], ['logo-wireframe.svg', wire]]) {
  ok(!/<rect\b/i.test(svg), name + ': no <rect> (no background rect)');
  ok(!/<metadata/i.test(svg) && !/base64/i.test(svg) && !/c2pa/i.test(svg), name + ': no embedded metadata / C2PA');
  ok(!/#0{3,6}\b/i.test(svg) && !/#FEFEFE/i.test(svg), name + ': no black fill or raw-trace #FEFEFE');
  ok(/viewBox="0 0 1024 1024"/.test(svg), name + ': viewBox is 0 0 1024 1024');
  ok(/<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg"/.test(svg), name + ': valid SVG namespace');
  ok(/stroke="#FFFFFF"/.test(svg), name + ': white stroke defined');

  const dy = groupTranslateY(svg);
  ok(dy === -9.75, name + ': vertical recenter translate(0 -9.75) present');

  const paths = parsePaths(svg);
  const allPts = paths.flatMap((p) => p.pts);

  // symmetry about x = 512
  assertSymmetry(allPts, 512, name);

  // visual extents including stroke half-width (round join margin = sw / 2)
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  for (const p of paths) {
    const half = p.filled && p.sw === 0 ? 0 : p.sw / 2;
    for (const [x, y] of p.pts) {
      minX = Math.min(minX, x - half);
      maxX = Math.max(maxX, x + half);
      minY = Math.min(minY, y + dy - half);
      maxY = Math.max(maxY, y + dy + half);
    }
  }
  ok(near((minX + maxX) / 2, 512, 0.6), name + ': horizontally centered (mid=' + round((minX + maxX) / 2) + ')');
  ok(near(1024 - maxX, minX, 0.6), name + ': left/right padding equal (' + round(minX) + ' / ' + round(1024 - maxX) + ')');
  const padTop = minY;
  const padBottom = 1024 - maxY;
  ok(near(padTop, padBottom, 0.6), name + ': vertically centered — top/bottom padding ' + round(padTop) + ' / ' + round(padBottom));
  ok(minX > 16 && maxX < 1008 && minY > 16 && maxY < 1008, name + ': all artwork inside viewBox with padding');
  ok(near(maxX - minX, 361, 1.0), name + ': width ≈ 361 (' + round(maxX - minX) + ')');
  ok(near(maxY - minY, 788.5, 1.0), name + ': height ≈ 788.5 (' + round(maxY - minY) + ')');

  // aspect ratio ≈ raw 2.18:1
  const ratio = (maxY - minY) / (maxX - minX);
  ok(near(ratio, 2.184, 0.03), name + ': aspect ratio ≈ 2.18:1 (' + ratio.toFixed(3) + ')');
}

// wireframe group ids + draw structure
for (const id of ['outer', 'inner', 'ribs', 'stem']) {
  ok(new RegExp('<path id="' + id + '"').test(wire), 'logo-wireframe.svg: group #' + id + ' exists');
}
ok(wire === wireAsset, 'logo-wireframe.svg: public/ and src/assets/ copies are byte-identical');
ok(/fill="none"/.test(wire), 'logo-wireframe.svg: stroke-only root (fill="none")');

// ---------------------------------------------------------------------------
// 2. favicon.svg (Tier-2 micro, 64 viewBox)
// ---------------------------------------------------------------------------
const fav = read('public/favicon.svg');
ok(/viewBox="0 0 64 64"/.test(fav), 'favicon.svg: viewBox is 0 0 64 64');
ok(/@media \(prefers-color-scheme: light\)/.test(fav), 'favicon.svg: dark/light adaptive media query present');
ok(/class="tile"/.test(fav) && /class="tile-edge"/.test(fav), 'favicon.svg: obsidian tile + hairline edge');
{
  const paths = parsePaths(fav);
  ok(paths.length === 2, 'favicon.svg: only 2 paths (outline octagon + needle — no inner facet lines)');
  const pts = paths.flatMap((p) => p.pts);
  assertSymmetry(pts, 32, 'favicon.svg');
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  for (const p of paths) {
    const half = p.sw / 2;
    for (const [x, y] of p.pts) {
      minX = Math.min(minX, x - half);
      maxX = Math.max(maxX, x + half);
      minY = Math.min(minY, y - half);
      maxY = Math.max(maxY, y + half);
    }
  }
  ok(minX > 4 && maxX < 60 && minY > 4 && maxY < 60, 'favicon.svg: mark inside tile with padding — bounds ' + [minX, minY, maxX, maxY].map(round).join(', '));
  ok(near((minX + maxX) / 2, 32, 0.05), 'favicon.svg: horizontally centered');
  ok(near(minY, 64 - maxY, 0.6), 'favicon.svg: optically centered vertically (' + round(minY) + ' / ' + round(64 - maxY) + ')');
  const octSw = parseFloat((fav.match(/<path d="M32 6\.84[^>]*stroke-width="([\d.]+)"/) || [])[1] || '0');
  ok(octSw >= 4.5, 'favicon.svg: bold micro stroke (' + octSw + ' on 64 grid)');
}

// ---------------------------------------------------------------------------
// 3. favicon-full.svg (A/B candidate, 64 viewBox, full detail, no clipped stem)
// ---------------------------------------------------------------------------
const full = read('public/favicon-full.svg');
ok(/viewBox="0 0 64 64"/.test(full), 'favicon-full.svg: viewBox is 0 0 64 64');
ok(/@media \(prefers-color-scheme: light\)/.test(full), 'favicon-full.svg: dark/light adaptive media query present');
{
  const paths = parsePaths(full);
  ok(paths.length === 5, 'favicon-full.svg: full detail (outer + inner + ribs + needle shape + needle guide)');
  const pts = paths.flatMap((p) => p.pts);
  assertSymmetry(pts, 512, 'favicon-full.svg');
  const tm = full.match(/transform="translate\(([\d.]+) ([\d.]+)\) scale\(([\d.]+)\) translate\((-?[\d.]+) (-?[\d.]+)\)"/);
  ok(!!tm, 'favicon-full.svg: fit transform present');
  if (tm) {
    const [tx, ty, s, ox, oy] = tm.slice(1).map(parseFloat);
    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    for (const p of paths) {
      const half = (p.sw / 2) * s;
      for (const [x, y] of p.pts) {
        const X = tx + (x + ox) * s;
        const Y = ty + (y + oy) * s;
        minX = Math.min(minX, X - half);
        maxX = Math.max(maxX, X + half);
        minY = Math.min(minY, Y - half);
        maxY = Math.max(maxY, Y + half);
      }
    }
    ok(minX > 3 && maxX < 61 && minY > 3 && maxY < 61, 'favicon-full.svg: full mark fits inside 64 tile — bounds ' + [minX, minY, maxX, maxY].map(round).join(', '));
    ok(near((minX + maxX) / 2, 32, 0.1), 'favicon-full.svg: horizontally centered');
    ok(near(minY, 64 - maxY, 1.0), 'favicon-full.svg: vertically centered (' + round(minY) + ' / ' + round(64 - maxY) + ')');
  }
}

// ---------------------------------------------------------------------------
// Summary
// ---------------------------------------------------------------------------
console.log('verify-svgs — ' + passed.length + ' passed, ' + failures.length + ' failed\n');
if (failures.length) {
  for (const f of failures) console.log('  ✗ ' + f);
  console.log('');
  for (const p of passed) console.log('  ✓ ' + p);
  process.exit(1);
}
for (const p of passed) console.log('  ✓ ' + p);
console.log('\nAll SVG asset checks passed.');
