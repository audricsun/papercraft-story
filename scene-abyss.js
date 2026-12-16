/*
 * ABYSS DUNGEON (深渊地牢) — Book I pop-up papercraft dungeon, built with the same harness/papercraft kit as Book II.
 * Route: Tideworn Gate → Chain Gallery (loop shortcut) → Forge Yard (mini-boss) → Black Aqueduct (blind eel mount)
 * → Ossuary → Runed Cells + Rune Spring side vault → Lightless Shaft → Abyss Descent → Abyss Gate (Warden Morok).
 */
import * as P2 from './lib/paperkit-2d.js';
import { makeCard, layeredCard, platform, prismFold, crossCard, clusterLayout } from './lib/paperkit-3d.js';
import { createLife } from './lib/paper-life.js';
import { createHarness } from './harness.js';
import * as ART from './src/art.js';
import * as DART from './src/dungeon-art.js';
import { buildHero } from './src/hero.js';
import { createGameAudio } from './src/audio.js';

const { C } = ART;
const K = DART.K;
const D = P2.draw2;
const sh = P2.shade;
const PI = Math.PI;

// ---------------------------------------------------------------- map geometry ------------------------------------
const HERO_AT = [14, 14];
const ARENA = { x: 6, z: -160.5, r: 8.6, bossX: 6, bossZ: -163.0 };
const PORTAL_AT = [6, -165.5];
const STONE_AT = [-19, -79];
const STREAM_HALF = 2.6;
const streamZ = (x) => -40.0 + Math.sin(x * 0.18 + 0.4) * 1.0 + Math.sin(x * 0.3) * 0.5;
const inWater = (x, z) => Math.abs(z - streamZ(x)) < STREAM_HALF;
const JETTY = { x: -2.0, z: streamZ(-2.0) + STREAM_HALF, w: 2.7, d: 3.5, h: 0.55 };
const CARP_HOME = [-1.7, streamZ(-1.7) + 0.35];
const circlePts = (cx, cz, r, n = 30, wob = 0.05, ph = 0) => Array.from({ length: n }, (_, i) => {
  const a = i / n * PI * 2, w = 1 + wob * Math.sin(a * 3 + ph) + wob * 0.5 * Math.sin(a * 5 + ph * 2);
  return [cx + Math.cos(a) * r * w, cz + Math.sin(a) * r * w];
});
const southPath = P2.pathLine([[16, 15], [11, 11], [4, 10], [-4, 8], [-11, 4], [-15, -2], [-12, -9], [-4, -11], [4, -9], [9, -13], [12, -18], [7, -23], [-1, -23], [-8, -25], [-13, -29], [-12, -34], [-7, -36.5], [-2, -37.0]], { step: 0.6 });
const northPath = P2.pathLine([[-2, -43.4], [4, -44], [10, -46], [13, -51], [11, -58], [4, -61], [-3, -60], [-11, -63], [-15, -70], [-10, -77], [-1, -78], [7, -82], [11, -90], [6, -96], [-2, -96], [-10, -100], [-14, -108], [-11, -116], [-4, -120], [4, -122], [-2, -126], [-8, -131], [-9, -138], [-4, -144], [4, -146], [6, -152]], { step: 0.6 });
const sidePath = P2.pathLine([[-10, -77], [-17, -74], [-19, -79]], { step: 0.6 });
const pathDist = (x, z) => Math.min(southPath.dist(x, z), northPath.dist(x, z), sidePath.dist(x, z));
const streamDist = (x, z) => Math.abs(z - streamZ(x)) - STREAM_HALF;
const arenaDist = (x, z) => Math.hypot(x - ARENA.x, z - ARENA.z) - ARENA.r;

let riding = false;

// ---------------------------------------------------------------- harness ----------------------------------------
const QP = new URLSearchParams(location.search);
const SKIP_MENU = true;                       // Book I page always starts directly in the dungeon
const CAPTURE_MODE = QP.has('capture') || QP.has('test');
if (SKIP_MENU) document.documentElement.classList.add('skip-fade');
const AUDIO_ENABLED = !QP.has('capture') && !QP.has('test');
const Sound = createGameAudio({ enabled: AUDIO_ENABLED });
const VIEW_TARGET = [0, 1.5, 2];
const H = createHarness({
  bounds: { x0: -48, x1: 50, z0: -186, z1: 28 }, ground: K.ground, stock: '#e3e0d6',
  view: { pitch: 42, dist: 68, target: VIEW_TARGET, follow: [0, 0] }, testView: { dist: 34, target: [2, 1.5, -3] },
  play: true, walk: { step: 0.9, radius: 0.6 }, autoOpen: true,
  walkArea: { x0: -21, x1: 21, z0: -169, z1: 22 },
  subject: HERO_AT,
  light: { key: '#ffe6c4', keyIntensity: 3.35, keyDir: [-0.78, 0.86, 0.52], fill: '#a9bdd8', fillIntensity: 1.05, fillDir: [0.45, 0.5, 1.0],
    sky: '#d3e0ea', ground: '#30384c', skyIntensity: 0.65, leak: '#1b2434', softness: 0.26, maxPenumbra: 1.4 },
  lens: { haze: K.haze, hazeStart: 34, hazeEnd: 96, hazeAmount: 0.38, focusBand: 0.3, ramp: 0.3, maxBlur: 18,
    tint: [0.97, 0.995, 1.04], saturation: 1.02, greenDesat: 0.04, exposure: 1.08, contrast: 1.12, vignette: 0.15 },
});
const { walk, flags } = H;
const THREE = H.THREE;
const popup = (pts, paint, o = {}) => H.popup(pts, paint, { res: 0.95, edge: 0.062, ...o });

// ---------------------------------------------------------------- zone culling for the long map ----------------
const propZones = new Map();
const ZONE_SIZE = 16, ZONE_MARGIN = 42;
let zoneCullKey = '', zoneCullT = 0, zoneCullZ = NaN;
function zoneAdd(handle) {
  if (!handle || !handle.group) return handle;
  const z = handle.z ?? handle.group.position.z ?? 0;
  const zi = Math.floor(z / ZONE_SIZE);
  let b = propZones.get(zi);
  if (!b) { b = { items: [], vis: true }; propZones.set(zi, b); }
  b.items.push(handle);
  return handle;
}
function updatePropZoneCull(cz) {
  const lo = cz - ZONE_MARGIN, hi = cz + ZONE_MARGIN;
  const zi0 = Math.floor((lo - ZONE_SIZE) / ZONE_SIZE), zi1 = Math.floor((hi + ZONE_SIZE) / ZONE_SIZE);
  const key = zi0 + ':' + zi1;
  if (key === zoneCullKey) return;
  zoneCullKey = key;
  for (const [zi, b] of propZones) {
    const z0 = zi * ZONE_SIZE, z1 = z0 + ZONE_SIZE;
    const vis = z1 >= lo && z0 <= hi;
    if (vis === b.vis) continue;
    b.vis = vis;
    for (const h of b.items) if (h?.group) h.group.visible = vis;
  }
}

// ---------------------------------------------------------------- printed ground ----------------------------------
H.printGround(({ g, ppu, X, Z, rnd, washes, torn, bandOf, ribbon, line, drifts, water }) => {
  washes([K.wash, K.wash, K.washWarm, K.washWarm, K.mossDeep]);
  const blob = (cx, cz, rx, rz, ph, col, fringe = 'rgba(174,188,197,0.34)') => {
    const pts = Array.from({ length: 26 }, (_, i) => { const a = i / 26 * PI * 2, w = 1 + 0.13 * Math.sin(a * 3 + ph) + 0.07 * Math.sin(a * 5 + ph * 2); return [cx + Math.cos(a) * rx * w, cz + Math.sin(a) * rz * w]; });
    torn(pts, col, fringe);
  };
  // damp slate patches and pale worn clearings
  for (const [x, z, rx, rz, ph, col] of [[12, 10, 7, 4, 1, '#30384c'], [-12, 4, 7, 4, 2, '#323b50'], [10, -18, 6, 4, 3, '#2c3448'], [-12, -29, 6, 4, 4, '#343c52'], [10, -52, 6, 4, 5, '#2f384e'], [-12, -70, 6, 4, 6, '#343d53'], [8, -88, 6, 4, 7, '#2d354a'], [-12, -108, 6, 4, 8, '#333c52'], [-18, -79, 5, 4, 9, '#2d4e58'], [6, -158, 12, 10, 10, '#242938']]) blob(x, z, rx, rz, ph, col);
  // boss ring: obsidian packed stone + crimson rune ring + chain cracks
  torn(circlePts(ARENA.x, ARENA.z, ARENA.r + 0.5, 34, 0.045, 0.7), '#1d2232', 'rgba(160,82,74,0.55)');
  torn(circlePts(ARENA.x, ARENA.z, ARENA.r - 0.9, 34, 0.03, 2.1), '#232a3b', 'rgba(111,208,216,0.32)');
  g.save();
  g.strokeStyle = P2.rgba(K.copper, 0.55); g.lineWidth = 0.16 * ppu; g.beginPath(); g.arc(X(ARENA.x), Z(ARENA.z), (ARENA.r - 1.5) * ppu, 0, PI * 2); g.stroke();
  g.strokeStyle = P2.rgba(K.red, 0.55); g.lineWidth = 0.1 * ppu;
  for (let k = 0; k < 14; k++) { const a = k / 14 * PI * 2 + 0.2; g.beginPath(); g.arc(X(ARENA.x + Math.cos(a) * (ARENA.r - 2.35)), Z(ARENA.z + Math.sin(a) * (ARENA.r - 2.35)), 0.3 * ppu, 0, PI * 2); g.stroke(); }
  for (let k = 0; k < 10; k++) { const a = k * 0.7 + 0.1; g.beginPath(); g.moveTo(X(ARENA.x + Math.cos(a) * (ARENA.r - 1.8)), Z(ARENA.z + Math.sin(a) * (ARENA.r - 1.8))); g.quadraticCurveTo(X(ARENA.x + Math.cos(a + 0.15) * (ARENA.r - 2.6)), Z(ARENA.z + Math.sin(a + 0.15) * (ARENA.r - 2.6)), X(ARENA.x + Math.cos(a - 0.22) * (ARENA.r - 3.2)), Z(ARENA.z + Math.sin(a - 0.22) * (ARENA.r - 3.2))); g.stroke(); }
  g.restore();
  // side vault rune circle
  torn(circlePts(STONE_AT[0], STONE_AT[1], 3.7, 20, 0.07, 1.2), '#2a3d4a', 'rgba(111,208,216,0.5)');
  g.save(); g.strokeStyle = P2.rgba(K.rune, 0.55); g.lineWidth = 0.12 * ppu; g.beginPath(); g.arc(X(STONE_AT[0]), Z(STONE_AT[1]), 2.5 * ppu, 0, PI * 2); g.stroke(); g.setLineDash([0.6 * ppu, 0.5 * ppu]); g.beginPath(); g.arc(X(STONE_AT[0]), Z(STONE_AT[1]), 1.5 * ppu, 0, PI * 2); g.stroke(); g.restore();
  // stone slab grid across the whole sheet (sparse, worn)
  g.save(); g.strokeStyle = P2.rgba('#101521', 0.28); g.lineWidth = 0.045 * ppu;
  for (let z = -178; z <= 22; z += 4.2) { g.beginPath(); g.moveTo(X(-46), Z(z)); g.lineTo(X(48), Z(z)); g.stroke(); }
  for (let k = -12; k <= 12; k++) { const x = k * 4.2; g.beginPath(); g.moveTo(X(x), Z(-178)); g.lineTo(X(x + 1.4), Z(22)); g.stroke(); }
  g.restore();
  for (let k = 0; k < 260; k++) {
    const x = -44 + rnd() * 90, z = -178 + rnd() * 200;
    g.strokeStyle = P2.rgba(k % 3 ? '#141926' : '#5d6780', 0.45); g.lineWidth = 0.05 * ppu;
    let px = x, pz = z; g.beginPath(); g.moveTo(X(px), Z(pz));
    for (let s = 0; s < 3; s++) { px += (rnd() - 0.5) * 1.1; pz += (rnd() - 0.4) * 1.2; g.lineTo(X(px), Z(pz)); }
    g.stroke();
  }
  // bone/iron scrap drifts
  drifts((x, y) => {
    const r = rnd();
    if (r < 0.55) { g.fillStyle = P2.rgba(rnd() < 0.5 ? K.bone : K.boneShade, 0.55); g.beginPath(); g.ellipse(x, y, 1.5 + rnd() * 2.2, 0.8 + rnd() * 1.0, rnd() * 3, 0, 7); g.fill(); }
    else if (r < 0.82) { g.fillStyle = P2.rgba(rnd() < 0.5 ? K.copper : K.ironLight, 0.45); g.fillRect(x, y, 1.4 + rnd() * 2, 1.0 + rnd() * 0.8); }
    else { g.fillStyle = P2.rgba(K.moss, 0.55); g.beginPath(); g.arc(x, y, 1.2 + rnd() * 1.6, 0, 7); g.fill(); }
  }, { n: 9000, inside: 0.34, outside: 0.004, threshold: 0.7 });
  // path: dark iron-grate fringe, pale worn slate strip, pale centre line
  for (const p of [southPath, northPath, sidePath]) {
    line(p.pts, 3.0, P2.rgba('#10141f', 0.38));
    torn(bandOf(p.pts, 1.3), K.path, 'rgba(193,204,210,0.45)');
    line(p.pts, 0.22, P2.rgba('#c7ced0', 0.35));
  }
  for (let k = 0; k < 620; k++) {
    const p = k % 3 === 0 ? sidePath : k % 2 ? southPath : northPath, q = p.pts[Math.floor(rnd() * p.pts.length)], x = q[0] + (rnd() - 0.5) * 1.8, z = q[1] + (rnd() - 0.5) * 1.8;
    g.fillStyle = rnd() < 0.55 ? P2.rgba('#151a27', 0.55) : P2.rgba('#d8dedc', 0.45);
    g.beginPath(); g.ellipse(X(x), Z(z), (0.05 + rnd() * 0.07) * ppu, (0.03 + rnd() * 0.04) * ppu, rnd() * 3, 0, PI * 2); g.fill();
  }
  // path tile joints
  g.save(); g.strokeStyle = P2.rgba('#1c2230', 0.4); g.lineWidth = 0.055 * ppu;
  for (const p of [southPath, northPath, sidePath]) for (let i = 3; i < p.pts.length; i += 4) { const [x, z] = p.pts[i], [ax, az] = p.pts[i - 1]; const tx = x - ax, tz = z - az, l = Math.hypot(tx, tz) || 1; g.beginPath(); g.moveTo(X(x - tz / l * 1.1), Z(z + tx / l * 1.1)); g.lineTo(X(x + tz / l * 1.1), Z(z - tx / l * 1.1)); g.stroke(); }
  g.restore();
  // black aqueduct across the middle of the dungeon
  const linePts = Array.from({ length: 97 }, (_, i) => [-48 + i, streamZ(-48 + i)]);
  // masonry banks
  torn(bandOf(linePts, STREAM_HALF * 1.32), '#3b4254', 'rgba(150,162,178,0.4)');
  water(bandOf(linePts, STREAM_HALF), { colors: [K.water, K.waterDeep], rim: K.waterRim, rimPts: bandOf(linePts, STREAM_HALF * 1.1),
    deepPts: bandOf(linePts, STREAM_HALF * 0.54), flow: 0.04, foam: 'rgba(190,214,218,0.5)', markColor: 'rgba(200,225,228,0.72)', density: 1.1 });
  // bridge/stone posts + algae
  for (let k = 0; k < 20; k++) {
    const x = -24 + rnd() * 48, sd = rnd() < 0.5 ? -1 : 1, z = streamZ(x) + sd * (STREAM_HALF + 0.25 + rnd() * 0.55);
    g.fillStyle = rnd() < 0.5 ? K.stoneDark : K.stone; g.beginPath(); g.ellipse(X(x), Z(z), (0.14 + rnd() * 0.18) * ppu, (0.08 + rnd() * 0.1) * ppu, rnd() * 3, 0, 7); g.fill();
  }
  // faint abyss rune circles / floor sigils at key zone entrances
  for (const [sx, sz, rr] of [[-13.5, -2, 2.4], [-4, -77, 1.8], [-14, -108, 2.2], [4, -60, 1.8]]) {
    g.save(); g.strokeStyle = P2.rgba(K.rune, 0.28); g.lineWidth = 0.1 * ppu; g.beginPath(); g.arc(X(sx), Z(sz), rr * ppu, 0, PI * 2); g.stroke();
    for (let i = 0; i < 6; i++) { const a = i / 6 * PI * 2; g.beginPath(); g.moveTo(X(sx + Math.cos(a) * rr * 0.55), Z(sz + Math.sin(a) * rr * 0.55)); g.lineTo(X(sx + Math.cos(a) * rr * 0.9), Z(sz + Math.sin(a) * rr * 0.9)); g.stroke(); }
    g.restore();
  }
});

// ---------------------------------------------------------------- shared prints & props ----------------------------
let rnd = P2.rng(712);
const SETS = (() => {
  const mk = (n, seedBase, artFn, { cross = false, res = 0.85 } = {}) => Array.from({ length: n }, (_, i) => {
    const rr = P2.rng(seedBase + i * 137), a = artFn(rr, i);
    return { ...a, mats: H.printed(a.pts, a.paint, { cross, res }) };
  });
  const bush = Array.from({ length: 4 }, (_, i) => { const rr = P2.rng(900 + i * 31), a = DART.rubbleArt(rr, i); return { ...a, mats: a.layers.map((L) => H.printed(L.pts, L.paint, { res: 0.78 })) }; });
  return {
    spires: mk(5, 500, (rr, i) => DART.spireArt(rr, i), { cross: true, res: 0.9 }),
    obelisks: mk(3, 620, (rr, i) => DART.obeliskArt(rr, i), { cross: true, res: 0.88 }),
    rocks: mk(4, 710, (rr, i) => DART.rockArt(rr, i), { res: 0.82 }),
    ferns: mk(3, 760, (rr) => DART.fungusArt(rr), { res: 0.75 }),
    tufts: mk(3, 790, (rr) => DART.tuftArt(rr, false), { res: 0.72 }),
    reeds: mk(2, 815, (rr) => DART.reedsArt(rr), { res: 0.75 }),
    mushrooms: mk(4, 840, (rr, i) => DART.glowMushroomArt(rr, i), { res: 0.72 }),
    stumps: mk(2, 870, (rr) => DART.rubbleStumpArt(rr), { res: 0.75 }),
    bush,
  };
})();
const keepOut = [];
const mark = (x, z, r) => keepOut.push([x, z, r]);
const freeSpot = (x, z, r = 0, pathM = 0) => streamDist(x, z) > 0.55 + r * 0.35 && pathDist(x, z) > 1.55 + r * 0.45 + pathM && keepOut.every(([kx, kz, kr]) => Math.hypot(x - kx, z - kz) > kr + r);

function addTree(x, z, { variant = null, scale = 1, kind = null, solid = true } = {}) {
  const set = kind === 'pine' ? SETS.obelisks : SETS.spires;
  const v = set[variant != null ? variant % set.length : Math.floor(rnd() * set.length)];
  return zoneAdd(popup(v.pts, null, { materials: v.mats, height: v.height, x, z, scale, cross: true, sway: 0.08, solid: solid ? (v.solid || 0.45) : 0 }));
}
function addPine(x, z, o = {}) { return addTree(x, z, { ...o, kind: 'obelisk' }); }
function addBush(x, z, { variant = null, scale = 1, yaw = (rnd() - 0.5) * 0.45, sway = 0 } = {}) {
  const v = SETS.bush[variant != null ? variant % 4 : Math.floor(rnd() * 4)], node = new THREE.Group();
  v.layers.forEach((L, i) => { const m = makeCard(L.pts, { materials: v.mats[i], thickness: 0.08, edgeWidth: 0.08 }); m.position.z = L.z; node.add(m); });
  return zoneAdd(popup(null, null, { node, height: v.height, x, z, scale, yaw, sway, solid: v.height * 0.5 }));
}
const NO_SHADOW_SETS = new Set();
function addCard(set, x, z, { variant = null, scale = 1, yaw = (rnd() - 0.5) * 0.6, sway = 0, solid = 0 } = {}) {
  const v = set[variant != null ? variant % set.length : Math.floor(rnd() * set.length)];
  const h = popup(v.pts, null, { materials: v.mats, height: v.height, x, z, scale, yaw, sway, solid });
  if (NO_SHADOW_SETS.has(set)) h.group.traverse((o) => { if (o.isMesh) o.castShadow = false; });
  return zoneAdd(h);
}
NO_SHADOW_SETS.add(SETS.ferns); NO_SHADOW_SETS.add(SETS.tufts); NO_SHADOW_SETS.add(SETS.reeds); NO_SHADOW_SETS.add(SETS.mushrooms); NO_SHADOW_SETS.add(SETS.stumps);

// ---------------------------------------------------------------- built landmarks ----------------------------------
function addLandmark(art, x, z, { scale = 1, yaw = null, sway = 0.04, markR = 2.2, solid = 0 } = {}) {
  const h = popup(art.pts, art.paint, { x, z, scale, yaw, height: art.height, sway, solid });
  mark(x, z, markR);
  zoneAdd(h);
  return h;
}
function paintPlankWood(color, planks = 4, vertical = false) {
  return (P) => {
    const { box, g, r, U } = P;
    P.gradient(sh(color, 0.12), sh(color, -0.14), 0.45); P.felt(0.9);
    P.layer((gg) => { for (let i = 0; i < planks; i++) { const f0 = i / planks, f1 = (i + 1) / planks; gg.fillStyle = i % 2 ? sh(color, -0.08) : sh(color, 0.06); if (vertical) gg.fillRect(box.x0 + box.w * f0 + box.w * 0.008, box.y0 - 1, box.w * (f1 - f0) - box.w * 0.016, box.h + 2); else gg.fillRect(box.x0 - 1, box.y0 + box.h * f0 + box.h * 0.008, box.w + 2, box.h * (f1 - f0) - box.h * 0.016); } }, color, { lip: 0.7, depth: 0.75 });
    P.draw(() => { g.strokeStyle = P2.rgba(sh(color, -0.45), 0.5); g.lineWidth = U * 0.013; g.lineCap = 'round'; for (let k = 0; k < 8; k++) { const y = box.y0 + r() * box.h, x = box.x0 + r() * box.w * 0.6; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + box.w * 0.15, y + U * 0.02, x + box.w * 0.34, y); g.stroke(); } g.fillStyle = P2.rgba('#12141c', 0.6); for (let i = 0; i < planks; i++) for (const e of [0.08, 0.92]) { const t = (i + 0.5) / planks, x = vertical ? box.x0 + box.w * t : box.x0 + box.w * e, y = vertical ? box.y0 + box.h * e : box.y0 + box.h * t; g.beginPath(); g.arc(x, y, U * 0.018, 0, PI * 2); g.fill(); } });
    P.innerShade(sh(color, -0.64), { alpha: 0.32, blurPx: 6 });
  };
}
function paintStoneBlock(color) {
  return (P) => {
    const { box, r } = P;
    P.gradient(sh(color, 0.12), sh(color, -0.16), 0.5); P.felt(1);
    P.layer((g) => { for (let row = 0; row < 3; row++) for (let col = 0; col < 3; col++) { const bw = box.w / 2.8, bh = box.h / 3.2, x = box.x0 + (col + (row % 2 ? 0.4 : 0)) * bw * 0.92, y = box.y0 + row * bh + bh * 0.12; g.fillStyle = row % 2 ? sh(color, 0.13) : sh(color, -0.12); g.beginPath(); if (g.roundRect) g.roundRect(x, y, bw * 0.82, bh * 0.76, bh * 0.16); else g.rect(x, y, bw * 0.82, bh * 0.76); g.fill(); } }, color, { lip: 0.7, depth: 0.8 });
    P.layer(P2.shape.mound(r, { w: box.w * 0.65, h: box.h * 0.2, lobes: 6, depth: 0.3 }).map(([x, y]) => [x + box.x0 + box.w * 0.5, box.y1 - box.h * 0.22 + y]), K.moss, { rim: 0.7, lip: 0.6 });
    P.marks('dot', { color: sh(color, -0.5), alpha: 0.45, size: 0.03, density: 0.45 });
    P.innerShade(sh(color, -0.68), { alpha: 0.34, blurPx: 8 });
  };
}
function paintStoneDeck() {
  return (P) => {
    const { box, r, U } = P;
    P.gradient(sh(K.stone, 0.14), sh(K.stone, -0.14), 0.5); P.felt(1.1);
    P.layer((g) => { for (let i = 0; i < 3; i++) { const x = box.x0 + box.w * (0.06 + i * 0.31), y = box.y0 + box.h * (0.15 + (i % 2) * 0.22); g.beginPath(); if (g.roundRect) g.roundRect(x, y, box.w * 0.28, box.h * 0.42, box.h * 0.1); else g.rect(x, y, box.w * 0.28, box.h * 0.42); g.fill(); } }, sh(K.stone, 0.16), { lip: 0.75 });
    P.draw((g) => { g.strokeStyle = P2.rgba(K.copper, 0.6); g.lineWidth = U * 0.018; g.beginPath(); g.arc(box.x0 + box.w * 0.5, box.y0 + box.h * 0.5, Math.min(box.w, box.h) * 0.28, 0, PI * 2); g.stroke(); g.fillStyle = P2.rgba(K.moss, 0.7); for (let k = 0; k < 9; k++) { g.beginPath(); g.arc(box.x0 + box.w * (0.08 + r() * 0.84), box.y0 + box.h * (0.08 + r() * 0.84), U * 0.03, 0, 7); g.fill(); } });
    P.innerShade(sh(K.stone, -0.66), { alpha: 0.3, blurPx: 6 });
  };
}
const postsPts = (w, h) => P2.fromDrawing((gg) => {
  D.rect(gg, -w / 2, h - 0.17, w, 0.17, 0.04);
  const n = Math.max(2, Math.round(w / 0.62));
  for (let i = 0; i <= n; i++) D.rect(gg, -w / 2 + (n ? i * (w - 0.17) / n : 0), 0, 0.17, h, 0.03);
}, { w: w + 0.14, h: h + 0.07, name: 'posts' });

// aqueduct plank bridge (reuses jetty platform)
const jetty = platform({
  w: JETTY.w, d: JETTY.d, h: JETTY.h, paper: H.paper, seed: 91, facePts: postsPts(JETTY.w, JETTY.h),
  supportPts: postsPts(JETTY.w * 0.92, JETTY.h).map(([x, y]) => [x, y - JETTY.h]),
  paints: { face: paintPlankWood(K.ironDark, 1, true), deck: paintPlankWood(K.rust, Math.round(JETTY.w / 0.36), true), support: paintPlankWood(K.ironDark, 1, true) },
  print: H.cardOpts(JETTY.x, JETTY.z, 1, null, 0.95),
});
jetty.name = 'aqueduct bridge';
const jettyH = popup(null, null, { node: jetty, height: JETTY.h, x: JETTY.x, z: JETTY.z, level: true });
walk.add(jetty);
H.spots.jetty = [JETTY.x, JETTY.z, JETTY.w, JETTY.d, JETTY.h];
// brazier at bridge end (zone 4 landmark)
for (const [bx, bz, sc] of [[-4.6, -36.0, 1.1], [0.8, -43.8, 1.1]]) {
  if (pathDist(bx, bz) > 1.1) addLandmark(DART.brazierArt(), bx, bz, { scale: sc, yaw: 0.1, markR: 1.1 });
}

// two low stone platforms in the boss ring (h 0.70 <= walk step 0.75)
const arenaPlatforms = [];
for (const [ox, oz] of [[-5.6, 1.25], [5.6, 1.25]]) {
  const px = ARENA.x + ox, pz = ARENA.z + oz;
  const p = platform({
    w: 4.2, d: 2.5, h: 0.7, paper: H.paper, seed: Math.round(px * 13 + pz * 7 + 900), facePts: postsPts(4.2, 0.7),
    supportPts: postsPts(3.8, 0.7).map(([x, y]) => [x, y - 0.7]),
    paints: { face: paintStoneBlock(K.stoneDark), deck: paintStoneDeck(), support: paintStoneBlock(sh(K.stoneDark, -0.08)) },
    print: H.cardOpts(px, pz, 1, null, 0.9),
  });
  p.name = 'abyss platform';
  const ph = popup(null, null, { node: p, height: 0.7, x: px, z: pz, level: true });
  walk.add(p); arenaPlatforms.push(ph); mark(px, pz, 2.6);
  addLandmark(DART.brazierArt(), px - 1.6, pz + 0.2, { scale: 0.85, yaw: -0.15, markR: 0.8 });
}

// Rune Spring (healing side vault, replaces Creation Stone)
let stoneHandle = null, stoneTopY = 5.0;
{
  const art = DART.runeFountainArt();
  stoneHandle = popup(art.pts, art.paint, { x: STONE_AT[0], z: STONE_AT[1], height: art.height, scale: 1.15, sway: 0.04, solid: 2.4 });
  stoneHandle.group.traverse((o) => { if (o.userData.setGlow) o.userData.setGlow(1.05); });
  mark(STONE_AT[0], STONE_AT[1], 5.6);
  addLandmark(DART.runeCrystalArt(), STONE_AT[0] + 3.4, STONE_AT[1] + 2.6, { scale: 1.25, yaw: 0.2, markR: 1.2 });
  addLandmark(DART.runeCrystalArt(), STONE_AT[0] - 2.9, STONE_AT[1] + 2.2, { scale: 1.0, yaw: -0.3, markR: 1.0 });
}

// Portal behind the boss (hidden until the Warden falls)
let portalHandle = null;
{
  const art = ART.portalArt();
  portalHandle = popup(art.pts, art.paint, { x: PORTAL_AT[0], z: PORTAL_AT[1], scale: 0.95, sway: 0.2, height: art.height });
  portalHandle.group.visible = false;
  portalHandle.group.traverse((o) => { if (o.userData.setGlow) o.userData.setGlow(1.2); });
  addLandmark(DART.abyssGateArt(), ARENA.bossX, ARENA.bossZ - 4.6, { scale: 1.15, yaw: 0, markR: 4.6 });
}

// boss chain-spike cards
const spikeHandles = [];
for (let i = 0; i < 4; i++) {
  const art = DART.chainSpikeArt();
  const h = popup(art.pts, art.paint, { x: 0, z: 30, scale: 1.08, height: art.height, sway: 0 });
  h.group.visible = false; spikeHandles.push(h);
}

// zone landmarks: gates, cells, braziers, chains, cages, anvils, wheel, bell, crystals
// Zone 1 Tideworn Gate
addLandmark(DART.prisonGateArt(), 9.8, 11.6, { scale: 0.9, yaw: -0.35, markR: 3.2 });
addLandmark(DART.brazierArt(), 11.6, 12.4, { scale: 1.1, yaw: 0.1, markR: 1.1 });
addLandmark(DART.brazierArt(), 5.6, 9.0, { scale: 1.0, yaw: -0.1, markR: 1.0 });
// Zone 2 Chain Gallery
for (const [cx, cz, rot] of [[-13.8, -6.2, 0.15], [-16.2, -10.4, -0.2], [-11.4, -12.0, 0.3], [-18.2, -3.6, -0.1]]) addLandmark(DART.barredCellArt(), cx, cz, { scale: 0.9, yaw: rot, markR: 2.0 });
addLandmark(DART.hangingBellArt(), -17.4, -8.8, { scale: 0.95, yaw: -0.15, markR: 2.6 });
addLandmark(DART.cageArt(), -9.4, -7.0, { scale: 0.9, yaw: 0.2, markR: 1.1 });
addLandmark(DART.brazierArt(), -14.2, -3.8, { scale: 1.0, yaw: 0.2, markR: 1.0 });
// Zone 3 Forge Yard
addLandmark(DART.anvilArt(), 13.4, -19.6, { scale: 1.2, yaw: -0.2, markR: 1.4 });
addLandmark(DART.anvilArt(), 8.8, -22.0, { scale: 0.9, yaw: 0.25, markR: 1.2 });
for (const [bx, bz, sc] of [[14.8, -15.8, 1.15], [6.0, -20.4, 1.05], [11.2, -23.2, 1.0]]) addLandmark(DART.brazierArt(), bx, bz, { scale: sc, yaw: 0.1, markR: 1.0 });
addLandmark(DART.cageArt(), 15.2, -21.0, { scale: 1.0, yaw: -0.1, markR: 1.2 });
// Zone 4 Black Aqueduct (water wheel)
addLandmark(DART.waterWheelArt(), -8.8, streamZ(-8.8) + 1.4, { scale: 1.15, yaw: 0.12, markR: 2.8 });
addLandmark(DART.brazierArt(), 5.3, -37.4, { scale: 1.0, yaw: 0.2, markR: 1.0 });
// Zone 5 Ossuary
for (const [cx, cz, rot] of [[14.6, -53.4, -0.2], [9.2, -56.0, 0.15], [6.4, -62.4, 0.3]]) addLandmark(DART.barredCellArt(), cx, cz, { scale: 0.88, yaw: rot, markR: 2.0 });
addLandmark(DART.cageArt(), 3.2, -57.6, { scale: 0.95, yaw: 0.1, markR: 1.1 });
addLandmark(DART.brazierArt(), 8.4, -59.4, { scale: 1.05, yaw: 0.1, markR: 1.0 });
// Zone 6 Runed Cells
for (const [cx, cz, rot] of [[-13.8, -78.4, 0.1], [-8.2, -73.4, -0.2], [-5.2, -79.0, 0.25]]) addLandmark(DART.barredCellArt(), cx, cz, { scale: 0.88, yaw: rot, markR: 2.0 });
addLandmark(DART.runeCrystalArt(), -12.8, -73.6, { scale: 1.2, yaw: 0.2, markR: 1.2 });
addLandmark(DART.runeCrystalArt(), -4.8, -75.4, { scale: 1.0, yaw: -0.2, markR: 1.0 });
addLandmark(DART.runeCrystalArt(), -16.6, -80.8, { scale: 1.1, yaw: 0.1, markR: 1.0 });
addLandmark(DART.brazierArt(), -9.4, -78.4, { scale: 1.0, yaw: 0.1, markR: 1.0 });
// Zone 7 Lightless Shaft
addLandmark(DART.hangingBellArt(), 4.4, -87.0, { scale: 1.1, yaw: 0.1, markR: 2.8 });
addLandmark(DART.cageArt(), 12.2, -86.6, { scale: 1.0, yaw: -0.15, markR: 1.2 });
addLandmark(DART.runeCrystalArt(), 3.0, -94.2, { scale: 1.15, yaw: 0.2, markR: 1.2 });
addLandmark(DART.brazierArt(), 9.0, -91.6, { scale: 1.0, yaw: 0.1, markR: 1.0 });
// Zone 8 Abyss Descent
for (const [cx, cz, rot] of [[-12.2, -103.6, 0.1], [-8.2, -111.4, -0.2], [-2.0, -117.0, 0.2]]) addLandmark(DART.barredCellArt(), cx, cz, { scale: 0.86, yaw: rot, markR: 2.0 });
addLandmark(DART.brazierArt(), -13.2, -105.6, { scale: 1.05, yaw: 0.1, markR: 1.0 });
addLandmark(DART.brazierArt(), -9.2, -114.8, { scale: 1.05, yaw: -0.1, markR: 1.0 });
addLandmark(DART.cageArt(), 4.8, -124.4, { scale: 1.0, yaw: 0.15, markR: 1.2 });
addLandmark(DART.runeCrystalArt(), -12.8, -121.4, { scale: 1.05, yaw: 0.1, markR: 1.0 });
// Zone 9 Abyss Gate flanking braziers & crystals
for (const [bx, bz, sc] of [[ARENA.x - 9.2, ARENA.z - 1.0, 1.25], [ARENA.x + 9.2, ARENA.z - 1.0, 1.25], [-2.6, -153.6, 1.05], [14.2, -153.6, 1.05]]) addLandmark(DART.brazierArt(), bx, bz, { scale: sc, yaw: 0.1, markR: 1.2 });
addLandmark(DART.runeCrystalArt(), ARENA.x - 8.8, ARENA.z + 4.6, { scale: 1.25, yaw: 0.2, markR: 1.3 });
addLandmark(DART.runeCrystalArt(), ARENA.x + 8.8, ARENA.z + 4.6, { scale: 1.25, yaw: -0.2, markR: 1.3 });

// ---------------------------------------------------------------- hand-dressed unit positions (kept clear) ----------
const UNIT_POS = {
  skelA: [7.4, 10.5], guardB1: [-14.4, 0.0], minoA: [11.8, -17.6], treantA: [-4.8, -10.8],
  skelB: [-1.0, -24.2], treantB: [-12.5, -31.5],
  skelC: [11.9, -49.1], treantC: [5.0, -60.6], guardB2: [-8.5, -62.1], archerA: [-12.6, -74.0],
  guardS1: [0.4, -78.7], treantD: [10.0, -87.9], skelD: [0.1, -96.0], minoB: [-11.3, -102.6],
  archerB: [-11.2, -115.5], skelE: [1.2, -121.3],
  carp: [CARP_HOME[0], CARP_HOME[1]], stone: [STONE_AT[0], STONE_AT[1]], boss: [ARENA.bossX, ARENA.bossZ],
};
for (const [k, [x, z]] of Object.entries(UNIT_POS)) {
  if (k === 'carp') continue;
  const rad = k === 'boss' ? 2.8 : k === 'stone' ? 2.4 : 2.1;
  mark(x, z, rad);
}
mark(PORTAL_AT[0], PORTAL_AT[1], 2.2);
mark(HERO_AT[0], HERO_AT[1], 2.2);

// ---------------------------------------------------------------- hand-set landmark groups ------------------------
function tightGroup(x, z, kinds, size = 1, spread = 0.48) {
  clusterLayout(x, z, { n: kinds.length, size: size * 4.4, seed: Math.round((x + 30) * 71 + (z + 30) * 113) & 0xffff, spread }).forEach((c, i) => {
    if (!freeSpot(c.x, c.z, 0.35)) return;
    const k = kinds[i], sc = c.scale * size;
    if (k === 'bush') addBush(c.x, c.z, { scale: sc, yaw: c.yaw });
    else if (k === 'rock') addCard(SETS.rocks, c.x, c.z, { scale: sc, yaw: c.yaw, solid: 0 });
    else if (k === 'fern') addCard(SETS.ferns, c.x, c.z, { yaw: c.yaw, scale: sc, sway: 0.2 });
    else if (k === 'tuft') addCard(SETS.tufts, c.x, c.z, { yaw: c.yaw, scale: sc * 0.85, sway: 0.12 });
    else if (k === 'mushroom') addCard(SETS.mushrooms, c.x, c.z, { yaw: c.yaw, scale: sc * 0.85 });
    else if (k === 'stump') addCard(SETS.stumps, c.x, c.z, { yaw: c.yaw, scale: sc });
    mark(c.x, c.z, 0.9 * sc);
  });
}
// cave spires & columns along the route
for (const [x, z, v, sc] of [[17.6, 10.0, 0, 1.05], [17.2, 4.0, 2, 1.1], [12.0, 17.0, 1, 1.0], [4.0, 16.2, 3, 1.05], [-4.0, 14.0, 0, 1.1], [-17.6, 6.8, 2, 1.05], [-19.4, -1.0, 1, 1.05], [-18.0, -11.4, 0, 1.05], [-7.0, -16.4, 2, 1.05], [3.0, -17.0, 3, 1.0], [16.8, -9.6, 1, 1.05], [17.8, -24.8, 2, 1.05], [14.2, -30.6, 0, 1.05], [3.4, -30.0, 1, 1.0], [-7.0, -29.6, 3, 1.05], [-18.8, -27.4, 2, 1.05], [-17.4, -35.0, 0, 1.05], [14.6, -37.4, 1, 1.05], [14.8, -46.6, 2, 1.05], [17.4, -56.4, 0, 1.05], [16.8, -65.4, 1, 1.0], [3.0, -65.8, 2, 1.05], [-7.0, -68.4, 0, 1.05], [-18.2, -66.4, 1, 1.05], [-17.8, -74.8, 2, 1.0], [-2.6, -70.4, 3, 1.05], [14.2, -78.4, 0, 1.05], [15.0, -85.0, 2, 1.0], [14.6, -93.6, 1, 1.05], [-2.6, -92.8, 0, 1.05], [-8.6, -92.2, 2, 1.0], [-18.2, -96.0, 1, 1.05], [-18.8, -105.2, 0, 1.05], [3.2, -103.8, 2, 1.05], [14.4, -111.6, 1, 1.05], [-16.8, -112.8, 3, 1.0], [9.4, -114.0, 0, 1.05], [-4.4, -130.8, 1, 1.05], [14.8, -129.0, 2, 1.05], [-16.6, -128.6, 0, 1.05], [-15.2, -139.6, 1, 1.05], [12.8, -139.0, 2, 1.0], [-12.8, -148.8, 0, 1.05], [15.8, -148.0, 1, 1.05], [-18.4, -155.4, 2, 1.0], [17.6, -157.2, 0, 1.05], [-1.2, -170.6, 1, 1.05], [13.0, -171.2, 2, 1.05]]) {
  if (pathDist(x, z) > 2.2 && streamDist(x, z) > 1.0 && Math.hypot(x - ARENA.x, z - ARENA.z) > ARENA.r + 1.4 && freeSpot(x, z, 1.2)) { addTree(x, z, { variant: v, scale: sc, solid: false }); mark(x, z, 1.7); }
}
for (const [x, z, kinds, sz] of [
  [11.2, 5.6, ['rock', 'bush', 'fern', 'mushroom'], 0.95], [1.0, 12.0, ['bush', 'tuft', 'rock', 'fern'], 0.95], [-8.8, 7.6, ['rock', 'fern', 'mushroom', 'tuft'], 0.95],
  [-14.8, -5.6, ['bush', 'rock', 'fern', 'stump'], 0.95], [-5.4, -14.4, ['bush', 'fern', 'mushroom', 'tuft'], 0.95], [7.6, -15.2, ['rock', 'bush', 'tuft', 'fern'], 0.95],
  [14.8, -25.2, ['mushroom', 'rock', 'fern', 'tuft'], 0.9], [-2.4, -28.6, ['fern', 'bush', 'rock', 'mushroom'], 0.9], [-15.4, -31.6, ['rock', 'bush', 'tuft', 'fern'], 0.9],
  [11.6, -40.6, ['reeds', 'bush', 'rock', 'fern'], 0.85], [-14.8, -42.8, ['reeds', 'fern', 'bush', 'tuft'], 0.85],
  [13.4, -44.6, ['mushroom', 'rock', 'bush', 'tuft'], 0.9], [13.8, -60.4, ['ferns', 'rock', 'mushroom', 'bush'], 0.9],
  [-14.8, -64.8, ['rock', 'bush', 'fern', 'mushroom'], 0.9], [2.6, -67.0, ['mushroom', 'fern', 'rock', 'tuft'], 0.9],
  [-16.4, -73.4, ['mushroom', 'mushroom', 'fern', 'bush'], 0.9], [4.6, -75.4, ['rock', 'bush', 'fern', 'tuft'], 0.9],
  [13.6, -79.6, ['fern', 'mushroom', 'rock', 'bush'], 0.9], [-17.4, -82.4, ['reeds', 'rock', 'fern', 'tuft'], 0.9], [15.2, -92.8, ['bush', 'fern', 'tuft', 'mushroom'], 0.9],
  [-5.8, -93.4, ['mushroom', 'fern', 'rock', 'bush'], 0.9], [-16.2, -101.2, ['rock', 'bush', 'fern', 'tuft'], 0.9], [11.2, -103.6, ['fern', 'mushroom', 'rock', 'tuft'], 0.9],
  [-16.2, -118.6, ['bush', 'rock', 'fern', 'mushroom'], 0.9], [12.2, -124.6, ['mushroom', 'tuft', 'fern', 'rock'], 0.9], [-13.2, -135.2, ['rock', 'bush', 'fern', 'tuft'], 0.9],
  [11.4, -135.6, ['fern', 'mushroom', 'bush', 'rock'], 0.9], [-16.2, -146.8, ['bush', 'rock', 'tuft', 'fern'], 0.9], [12.2, -152.8, ['mushroom', 'fern', 'rock', 'tuft'], 0.9],
]) { if (kinds.includes('ferns')) kinds[kinds.indexOf('ferns')] = 'fern'; tightGroup(x, z, kinds, sz); }
// reeds along the aqueduct banks (outside bridge)
for (let x = -22; x <= 22; x += 2.2) {
  for (const sd of [-1, 1]) {
    if (Math.abs(x - JETTY.x) < 2.8) continue;
    const r = P2.rng(Math.round((x + 40) * 97 + sd * 131));
    if (r() < 0.4) continue;
    const z = streamZ(x) + sd * (STREAM_HALF + 0.35 + r() * 0.6);
    if (pathDist(x, z) < 1.5) continue;
    addCard(SETS.reeds, x + (r() - 0.5) * 0.8, z, { scale: 0.8 + r() * 0.28, yaw: (r() - 0.5) * 0.7, sway: 0.3 });
  }
}

// ---------------------------------------------------------------- fill -------------------------------------------
rnd = P2.rng(202);
const cellSeed = (gx, gz, salt) => (Math.imul(Math.round(gx * 10), 73856093) ^ Math.imul(Math.round(gz * 10), 19349663) ^ Math.imul(salt, 83492791)) >>> 0;
const placedFill = keepOut.slice();
const canFill = (x, z, r, pathM = 0) => {
  if (inWater(x, z) || streamDist(x, z) < 0.7 + r * 0.4) return false;
  if (pathDist(x, z) < 1.55 + r * 0.55 + pathM) return false;
  if (arenaDist(x, z) < 1.9 + r) return false;
  if (Math.abs(x) > 27 || z < -180 || z > 25) return false;
  if (!H.inReach(x, z, 0.04, 2.5)) return false;
  return placedFill.every(([kx, kz, kr]) => Math.hypot(x - kx, z - kz) > kr + r);
};
const take = (x, z, r) => placedFill.push([x, z, r]);
const ph = [rnd() * 6.28, rnd() * 6.28, rnd() * 6.28, rnd() * 6.28];
const lush = (x, z) => 0.5 + 0.22 * Math.sin(x * 0.13 + ph[0]) * Math.sin(z * 0.16 + ph[1]) + 0.16 * Math.sin(x * 0.23 + z * 0.17 + ph[2]) + 0.1 * Math.sin(x * 0.06 - z * 0.29 + ph[3]);
const FILL_KINDS = ['bush', 'bush', 'rock', 'fern', 'fern', 'mushroom', 'mushroom', 'tuft', 'stump', 'rock', 'mushroom'];
const usedVariants = {};
function pickKind(r) {
  for (let tries = 0; tries < 12; tries++) { const k = FILL_KINDS[Math.floor(r() * FILL_KINDS.length)]; if ((usedVariants[k] = (usedVariants[k] || 0)) < 400) { usedVariants[k]++; return k; } }
  return 'tuft';
}
function fillCluster(cx, cz, rr) {
  const n = 2 + Math.floor(rr() * 3);
  const layout = clusterLayout(cx, cz, { n, size: 4.0, seed: Math.floor(rr() * 60000), spread: 0.55 });
  const kinds = []; while (kinds.length < n) { const k = pickKind(rr); if (!kinds.includes(k)) kinds.push(k); }
  layout.forEach((c, i) => {
    const k = kinds[i]; if (!canFill(c.x, c.z, k === 'bush' ? 1.1 : 0.55)) return;
    const sc = c.scale * (0.9 + rr() * 0.18);
    if (k === 'bush') addBush(c.x, c.z, { scale: sc, yaw: c.yaw });
    else if (k === 'rock') addCard(SETS.rocks, c.x, c.z, { scale: sc, yaw: c.yaw });
    else if (k === 'fern') addCard(SETS.ferns, c.x, c.z, { scale: sc, yaw: c.yaw, sway: 0.2 });
    else if (k === 'mushroom') addCard(SETS.mushrooms, c.x, c.z, { scale: sc * 0.95, yaw: c.yaw });
    else if (k === 'tuft') addCard(SETS.tufts, c.x, c.z, { scale: sc * 0.9, yaw: c.yaw, sway: 0.1 });
    else if (k === 'stump') addCard(SETS.stumps, c.x, c.z, { scale: sc, yaw: c.yaw });
    take(c.x, c.z, k === 'bush' ? 1.5 * sc : 1.05 * sc);
  });
  take(cx, cz, 0.1);
}
for (let gz = -176; gz <= 19; gz += 4.8) for (let gx = -24; gx <= 24; gx += 4.8) {
  const rr = P2.rng(cellSeed(gx, gz, 19));
  if (rr() < 0.12) continue;
  const x = gx + (rr() - 0.5) * 2.5, z = gz + (rr() - 0.5) * 2.5, l = lush(x, z);
  if (rr() > l * 0.9) continue;
  if (!H.inReach(x, z, 0.04, 2.5)) continue;
  if (l > 0.55 && rr() < 0.48) {
    if (!canFill(x, z, 2.0, 0.2)) continue;
    if (Math.hypot(x - HERO_AT[0], z - HERO_AT[1]) < 5.5) continue;
    if (rr() < 0.34) addPine(x, z, { scale: 0.86 + rr() * 0.18 }); else addTree(x, z, { scale: 0.84 + rr() * 0.2 });
    take(x, z, 2.6);
  } else {
    if (!canFill(x, z, 1.4, 0.15)) continue;
    fillCluster(x, z, rr);
  }
}
for (let gz = -177; gz <= 20; gz += 2.8) for (let gx = -24; gx <= 24; gx += 2.8) {
  const rr = P2.rng(cellSeed(gx, gz, 69));
  if (rr() < 0.14) continue;
  const x = gx + (rr() - 0.5) * 2.1, z = gz + (rr() - 0.5) * 2.1;
  if (!H.inReach(x, z, 0.02, 1.5) || lush(x, z) < 0.36) continue;
  if (!canFill(x, z, 0.42)) continue;
  const k = rr();
  if (k < 0.38) addCard(SETS.tufts, x, z, { scale: 0.55 + rr() * 0.25, yaw: (rr() - 0.5) * 0.7, sway: 0.1 });
  else if (k < 0.7) addCard(SETS.mushrooms, x, z, { scale: 0.62 + rr() * 0.28, yaw: (rr() - 0.5) * 0.6 });
  else if (k < 0.87) addCard(SETS.ferns, x, z, { scale: 0.55 + rr() * 0.25, yaw: (rr() - 0.5) * 0.6, sway: 0.2 });
  else addCard(SETS.rocks, x, z, { scale: 0.42 + rr() * 0.18, yaw: (rr() - 0.5) * 0.6 });
  take(x, z, 0.62);
}
// cavern backdrop: dark stalagmite walls along the far north edge and sides
function paintFarHill(col) {
  return (P) => {
    const { box, U, pts, r } = P;
    P.gradient(sh(col, 0.12), sh(col, -0.18), 0); P.felt(0.9);
    P.layer((gg) => { gg.beginPath(); let first = true; for (const [x, y] of pts) { if (y < box.y0 + 1e-6) { first = true; continue; } if (first) { gg.moveTo(x, y); first = false; } else gg.lineTo(x, y); } gg.lineWidth = U * 0.15; gg.stroke(); }, sh(col, 0.22), { rim: 0, lip: 0.8, shadow: 0.7, shade: 0 });
    P.draw((gg) => { for (let i = 0; i < 14; i++) { const x = box.x0 + r() * box.w, y = box.y0 + r() * box.h * 0.55; gg.fillStyle = P2.rgba(sh(col, -0.35), 0.45); gg.beginPath(); gg.ellipse(x, y, U * 0.2, U * 0.06, r() * 2, 0, 7); gg.fill(); } });
    P.innerShade(sh(col, -0.55), { alpha: 0.36, blurPx: 14 });
  };
}
for (const [hx, hz, col, w, h] of [[-31, -181.5, '#39455c', 24, 6.8], [-7, -182.4, '#303b50', 26, 7.4], [19, -181.8, '#37445a', 24, 6.6], [38, -181.0, '#3d4960', 18, 5.8]]) {
  const rr = P2.rng(Math.round(Math.abs(hx) * 37 + 11));
  const layers = Array.from({ length: 4 }, (_, k) => ({ pts: P2.roughen(P2.shape.hill(rr, { w: w * (1 - k * 0.1), h: h * (1 - k * 0.16), bumps: 3 }), rr), paint: paintFarHill(sh(col, -0.18 + k * 0.11)), d: k * 1.0 }));
  H.stack(hx, hz, layers, { yaw: 0, sway: 0, solid: 0 });
}
for (const [x, z, sc] of [[-34, -178.5, 1.25], [-26, -179.2, 1.3], [-18, -178.4, 1.15], [-10, -179.0, 1.25], [-1, -178.6, 1.2], [8, -179.2, 1.28], [17, -178.4, 1.15], [25, -179.0, 1.25], [33, -178.5, 1.2], [-24, -172.4, 1.15], [-8, -172.0, 1.2], [10, -172.6, 1.15], [28, -172.2, 1.2], [-34, -158.0, 1.15], [34, -157.0, 1.15], [-34, -140.0, 1.1], [35, -140.8, 1.1], [38, -122.0, 1.1], [-36, -120.2, 1.1], [-38, -100.0, 1.1], [39, -99.5, 1.1], [-38, -80.0, 1.05], [39, -79.5, 1.1], [-38, -60.0, 1.05], [39, -59.5, 1.1], [-38, -40.0, 1.05], [39, -39.5, 1.1], [-38, -20.0, 1.05], [39, -19.5, 1.1], [-36, 12.0, 1.05], [38, 10.0, 1.1], [20, 24.0, 1.2], [-14, 25.0, 1.2], [6, 25.5, 1.15]]) {
  if (!inWater(x, z) && pathDist(x, z) > 2) addTree(x, z, { scale: sc, solid: false, kind: x % 2 ? 'pine' : null });
}
// big blurred cards overlapping the bottom edge
for (const [sx, dz, sc, kind] of [[-0.94, 5.6, 1.6, 'spire'], [-0.42, 7.0, 1.45, 'bush'], [0.38, 6.2, 1.5, 'spire'], [0.94, 7.4, 1.4, 'bush']]) {
  const p = H.groundAt(sx, -1); if (!p) continue;
  const x = p.x, z = p.z + dz;
  if (Math.hypot(x - HERO_AT[0], z - HERO_AT[1]) < 4.5 || pathDist(x, z) < 2.2 || inWater(x, z)) continue;
  if (kind === 'bush') addBush(x, z, { scale: sc, yaw: (rnd() - 0.5) * 0.4 });
  else addTree(x, z, { scale: sc, solid: false, variant: 2 });
}

// dungeon frogs are decorative only (kept as empty list; main loop checks frogs.length)
const frogs = [];
const croakFx = [];
function triggerFrogCroak() {}
function updateFrogs() {}

// ---------------------------------------------------------------- the hero ----------------------------------------
const heroDoll = buildHero(H);
const heroHandle = popup(null, null, { node: heroDoll, height: 3.6, x: HERO_AT[0], z: HERO_AT[1], sway: 0.2 });
H.setHero(heroHandle, { stride: heroDoll.userData.stride, steps: false });
H.spots.hero = HERO_AT;
H.spots.stone = STONE_AT;
H.spots.boss = [ARENA.x, ARENA.z];
H.spots.carp = CARP_HOME;

// ---------------------------------------------------------------- units -------------------------------------------
const units = [];
let bossUnit = null, stoneUnit = null, carpUnit = null;
// Overhead HP bars: a small paper-stock bar sprite above each enemy, visible only after it has been hit.
function roundRectPath(ctx, x, y, w, h, r) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y); ctx.lineTo(x + w - rr, y); ctx.quadraticCurveTo(x + w, y, x + w, y + rr);
  ctx.lineTo(x + w, y + h - rr); ctx.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
  ctx.lineTo(x + rr, y + h); ctx.quadraticCurveTo(x, y + h, x, y + h - rr);
  ctx.lineTo(x, y + rr); ctx.quadraticCurveTo(x, y, x + rr, y); ctx.closePath();
}
function makeHealthBarSprite() {
  const canvas = document.createElement('canvas'); canvas.width = 256; canvas.height = 56;
  const ctx = canvas.getContext('2d');
  const tex = new THREE.CanvasTexture(canvas); tex.colorSpace = THREE.SRGBColorSpace; tex.minFilter = THREE.LinearFilter; tex.magFilter = THREE.LinearFilter;
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false, depthWrite: false, toneMapped: false });
  const sprite = new THREE.Sprite(mat); sprite.center.set(0.5, 0.5); sprite.renderOrder = 120; sprite.visible = false; H.scene.add(sprite);
  return { canvas, ctx, tex, sprite, pct: -1, defPct: -1 };
}
function drawUnitBar(u, force = false) {
  const bar = u.bar; if (!bar) return;
  const hpPct = Math.max(0, Math.min(1, u.hp / u.maxHp));
  const defPct = u.defMax > 0 ? Math.max(0, Math.min(1, u.def / u.defMax)) : 0;
  if (!force && Math.abs(hpPct - bar.pct) < 0.002 && Math.abs(defPct - bar.defPct) < 0.002) return;
  bar.pct = hpPct; bar.defPct = defPct;
  const { ctx, canvas, tex } = bar, W = canvas.width, H = canvas.height;
  ctx.clearRect(0, 0, W, H);
  const x = 12, y = 12, w = W - 24, h = H - 24;
  ctx.save();
  ctx.shadowColor = 'rgba(10,14,10,0.5)'; ctx.shadowBlur = 8; ctx.shadowOffsetY = 3;
  ctx.fillStyle = 'rgba(239,231,210,0.96)'; ctx.strokeStyle = 'rgba(46,36,25,0.92)'; ctx.lineWidth = 4;
  roundRectPath(ctx, x, y, w, h, 10); ctx.fill(); ctx.stroke();
  ctx.restore();
  const ix = x + 5, iy = y + 5, iw = w - 10, ih = h - 10;
  ctx.fillStyle = 'rgba(58,42,28,0.34)'; roundRectPath(ctx, ix, iy, iw, ih, 6); ctx.fill();
  if (hpPct > 0) {
    const col = hpPct > 0.5 ? '#a94337' : hpPct > 0.25 ? '#b45c35' : '#8b2f28';
    ctx.save(); roundRectPath(ctx, ix, iy, iw, ih, 6); ctx.clip();
    ctx.fillStyle = col; ctx.fillRect(ix, iy, iw * hpPct, ih);
    ctx.fillStyle = 'rgba(255,238,210,0.36)'; ctx.fillRect(ix, iy, iw * hpPct, Math.max(2, ih * 0.35));
    ctx.restore();
  }
  if (defPct > 0) { ctx.fillStyle = 'rgba(74,139,150,0.95)'; ctx.fillRect(ix, iy + ih - 4, iw * defPct, 3); }
  ctx.strokeStyle = 'rgba(46,36,25,0.35)'; ctx.lineWidth = 2;
  for (let i = 1; i < 4; i++) { const tx = ix + iw * i / 4; ctx.beginPath(); ctx.moveTo(tx, iy + 2); ctx.lineTo(tx, iy + ih - 2); ctx.stroke(); }
  tex.needsUpdate = true;
}
function attachUnitBar(u) {
  const bar = makeHealthBarSprite();
  const boss = u.kind === 'boss';
  bar.boss = boss;
  bar.width = boss ? 4.0 : 2.0;
  bar.baseHeight = boss ? 0.95 : 0.45;
  bar.sprite.scale.set(bar.width, bar.width * (56 / 256), 1);
  u.bar = bar;
  drawUnitBar(u, true);
  return bar;
}
function updateUnitBars() {
  for (const u of units) {
    if (!u.bar || !u.handle) continue;
    const show = !!u.barOn && !u.dead && u.alive && !u.invulnerable;
    u.bar.sprite.visible = show;
    if (!show) continue;
    const p = u.handle.group.position;
    u.bar.sprite.position.set(p.x, p.y + u.height + u.bar.baseHeight, p.z);
    drawUnitBar(u);
  }
}
function makeEnemy(kind, name, x, z, art, stats, extra = {}) {
  const handle = popup(art.pts, art.paint, { x, z, scale: extra.scale || 1, sway: extra.sway ?? 0.14, height: art.height, res: extra.res || 1 });
  const u = {
    kind, name, handle, baseY: handle.group.position.y, home: { x, z }, height: art.height * (extra.scale || 1),
    radius: extra.radius || 0.9, ...stats, hp: stats.maxHp, def: stats.defStart || 0, defMax: stats.defStart || 0,
    dead: false, hitT: 0, cast: null, wind: null, cd: { melee: 0, ranged: 0, spear: 0, wave: 0, aim: 0.6, claw: 0 }, seed: Math.floor(Math.abs(x * 31 + z * 17)) % 97,
    homeRadius: extra.homeRadius || 0, alive: true, invulnerable: !!extra.invulnerable, zone: extra.zone || null,
    speed: stats.speedRating * 0.255, ...extra.state,
    bar: null, barOn: false,
  };
  u.def = u.defStart || 0;
  if (kind !== 'carp' && kind !== 'stone') attachUnitBar(u);
  units.push(u);
  return u;
}
function attachCard(handle, [pts, paint], { x = 0, y = 0, z = 0.14, scale = 1, visible = true, seed = 777 } = {}) {
  const m = makeCard(pts, { paint, paper: H.paper, thickness: 0.08, edgeWidth: 0.06, pxPerUnit: 40, back: 'mirror', seed });
  m.position.set(x, y, z); m.scale.setScalar(scale); m.visible = visible; m.name = 'extra';
  handle.pivot.add(m); return m;
}

// regular units: 16 encounters spread across the 9 zones
const skelStats = { maxHp: 20, defStart: 160, melee: 20, speedRating: 20 };
const treantStats = { maxHp: 100, defStart: 0, melee: 20, ranged: 10, speedRating: 20 };
const minoStats = { maxHp: 200, defStart: 100, melee: 50, ranged: 10, speedRating: 20 };
const guardBStats = { maxHp: 200, defStart: 0, melee: 60, ranged: 30, speedRating: 20, dr: 0.2 };
const archStats = { maxHp: 100, defStart: 0, melee: 10, ranged: 30, speedRating: 30 };
const uSkelA = makeEnemy('skeleton', '骸骨狱卒', ...UNIT_POS.skelA, ART.skeletonArt(), skelStats, { homeRadius: 5.5 });
const uGuardB1 = makeEnemy('guardBlade', '符文刀卫', ...UNIT_POS.guardB1, ART.zeusBladeArt(), guardBStats, { homeRadius: 5.5, radius: 1.05 });
const uMinoA = makeEnemy('minotaur', '牛头狱卒', ...UNIT_POS.minoA, ART.minotaurArt(), minoStats, { homeRadius: 6.8, radius: 1.05 });
const uTreantA = makeEnemy('treant', '苔藓骨树', ...UNIT_POS.treantA, ART.treantArt(), treantStats, { homeRadius: 5.5, state: { revealed: false } });
const uSkelB = makeEnemy('skeleton', '骸骨狱卒', ...UNIT_POS.skelB, ART.skeletonArt(), skelStats, { homeRadius: 5.5 });
const uTreantB = makeEnemy('treant', '苔藓骨树', ...UNIT_POS.treantB, ART.treantArt(), treantStats, { homeRadius: 5.5, state: { revealed: false } });
const uSkelC = makeEnemy('skeleton', '骸骨狱卒', ...UNIT_POS.skelC, ART.skeletonArt(), skelStats, { homeRadius: 5.5 });
const uTreantC = makeEnemy('treant', '苔藓骨树', ...UNIT_POS.treantC, ART.treantArt(), treantStats, { homeRadius: 5.5, state: { revealed: false } });
const uGuardB2 = makeEnemy('guardBlade', '符文刀卫', ...UNIT_POS.guardB2, ART.zeusBladeArt(), guardBStats, { homeRadius: 5.5, radius: 1.05 });
const uArcherA = makeEnemy('archer', '骨牢弓手', ...UNIT_POS.archerA, ART.archerArt(), archStats, { homeRadius: 6.5, state: { aimT: 0, aimTarget: null } });
const uGuardS = makeEnemy('guardSpear', '符文枪卫', ...UNIT_POS.guardS1, ART.zeusSpearArt(), { maxHp: 260, defStart: 0, melee: 30, ranged: 20, speedRating: 20, dr: 0 }, { homeRadius: 5.5, radius: 1.0, state: { shieldUp: true, shieldT: 2.3, downT: 0 } });
const uTreantD = makeEnemy('treant', '苔藓骨树', ...UNIT_POS.treantD, ART.treantArt(), treantStats, { homeRadius: 5.5, state: { revealed: false } });
const uSkelD = makeEnemy('skeleton', '骸骨狱卒', ...UNIT_POS.skelD, ART.skeletonArt(), skelStats, { homeRadius: 5.5 });
const uMinoB = makeEnemy('minotaur', '牛头狱卒', ...UNIT_POS.minoB, ART.minotaurArt(), minoStats, { homeRadius: 6.8, radius: 1.05 });
const uArcherB = makeEnemy('archer', '骨牢弓手', ...UNIT_POS.archerB, ART.archerArt(), archStats, { homeRadius: 6.5, state: { aimT: 0, aimTarget: null } });
const uSkelE = makeEnemy('skeleton', '骸骨狱卒', ...UNIT_POS.skelE, ART.skeletonArt(), skelStats, { homeRadius: 5.5 });
for (const u of [uTreantA, uTreantB, uTreantC, uTreantD]) { u.handle.pivot.traverse((o) => { if (o.userData.setGlow) o.userData.setGlow(0.55); }); }

// rune-spear guard shield card
const shieldArt = ART.shieldCardArt();
const shieldMesh = attachCard(uGuardS.handle, [shieldArt.pts, shieldArt.paint], { x: -1.18, y: 1.25, z: 0.16, scale: 0.95, seed: 909 });
shieldMesh.visible = true;

// Blind Eel mount in the black aqueduct + flat paper skiff board while riding
const uCarp = makeEnemy('carp', '暗渠盲鳗', ...UNIT_POS.carp, ART.carpArt(), { maxHp: 50, defStart: 0, melee: 1, speedRating: 20 }, { scale: 1.18, radius: 1.15, sway: 0.3 });
carpUnit = uCarp; uCarp.revealed = true; uCarp.friendly = true;
uCarp.lastWater = { x: CARP_HOME[0], z: CARP_HOME[1] };
const boardR = P2.rng(951), boardPts = P2.shape.cloud(boardR, { w: 4.0, h: 2.0, puffs: 5 });
const boardPaint = (P) => {
  const { box, r } = P;
  P.gradient(K.slate, K.ironDark, 0.45); P.felt(0.9);
  P.layer(P2.shape.cloud(r, { w: box.w * 0.66, h: box.h * 0.6, puffs: 4 }).map(([x, y]) => [x + box.x0 + box.w * 0.5, y + box.y0 + 0.03]), K.ironLight, { rim: 0.5, lip: 0.7 });
  P.marks('scallop', { color: K.rune, alpha: 0.55, size: 0.14, region: { x0: box.x0 + box.w * 0.18, x1: box.x1 - box.w * 0.18, y0: box.y0 + box.h * 0.16, y1: box.y1 - box.h * 0.15 } });
  P.draw((g) => { g.fillStyle = P2.rgba(K.copper, 0.85); g.beginPath(); g.arc(box.x1 - box.w * 0.14, box.y0 + box.h * 0.5, box.w * 0.038, 0, 7); g.fill(); });
};
const boardMesh = makeCard(boardPts, { paint: boardPaint, paper: H.paper, thickness: 0.08, edgeWidth: 0.06, pxPerUnit: 40, back: 'mirror', seed: 951 });
boardMesh.geometry.translate(0, -P2.bbox(boardPts).h / 2, 0);
const boardGroup = new THREE.Group(); boardGroup.add(boardMesh); boardGroup.visible = false; H.scene.add(boardGroup);

// Rune Spring (invulnerable healing side-vault unit)
const stoneArt = { pts: P2.shape.mound(P2.rng(3), { w: 3, h: 2, lobes: 5 }), paint: () => {}, height: 5.5 };
stoneUnit = {
  kind: 'stone', name: '符文泉', handle: stoneHandle, baseY: stoneHandle.group.position.y, home: { x: STONE_AT[0], z: STONE_AT[1] },
  pos: stoneHandle.group.position, height: 6.2, radius: 2.8, maxHp: 9999, hp: 9999, defStart: 0, def: 0, dead: false, alive: true, invulnerable: true, hitT: 0, seed: 11,
};
units.push(stoneUnit);
units.push(carpUnit);

// Boss: Abyss Warden · Morok
const bossArt = DART.abyssWardenArt();
const uBoss = makeEnemy('boss', '深渊狱守 · 墨洛刻', ...UNIT_POS.boss, bossArt, { maxHp: 6000, defStart: 30, melee: 10, ranged: 130, speedRating: 25 }, { scale: 1.0, radius: 2.5, sway: 0.06, res: 0.9, homeRadius: 0, state: { phase: 1 } });
bossUnit = uBoss;
uBoss.speed = 0; uBoss.phase = 1;
uBoss.handle.pivot.traverse((o) => { if (o.userData.setGlow) o.userData.setGlow(1.0); });
// phase-2 furnace core overlay
const vortexPts = P2.roughen(circlePts(0, 5.9, 1.95, 24, 0.08, 0.5), P2.rng(88), { keepBase: false });
const vortexPaint = (P) => {
  P.gradient(K.abyss, K.ink, 0.5); P.felt(0.9);
  P.draw((g) => {
    for (let i = 0; i < 3; i++) { g.strokeStyle = P2.rgba(K.ember, 0.8); g.lineWidth = 0.12; g.beginPath(); for (let a = 0; a <= 5; a += 0.18) { const rr = 0.14 + a * 0.27, x = Math.cos(a + i * 2.1) * rr, y = 5.9 + Math.sin(a + i * 2.1) * rr; if (a === 0) g.moveTo(x, y); else g.lineTo(x, y); } g.stroke(); }
    g.fillStyle = K.red; g.beginPath(); g.arc(0, 5.9, 0.34, 0, 7); g.fill();
    g.fillStyle = K.emberHot; g.beginPath(); g.arc(0, 5.9, 0.16, 0, 7); g.fill();
  });
  P.glow((g) => { g.fillStyle = '#ffb060'; g.beginPath(); g.arc(0, 5.9, 0.25, 0, 7); g.fill(); });
};
const phase2Mesh = attachCard(uBoss.handle, [vortexPts, vortexPaint], { x: 0, y: 0, z: 0.16, scale: 1, visible: false, seed: 812 });
phase2Mesh.traverse((o) => { if (o.userData.setGlow) o.userData.setGlow(1.3); });
const bossSolid = { x: ARENA.bossX, z: ARENA.bossZ, r: 2.2, base: -Infinity, top: Infinity };
walk.solids.push(bossSolid);

// ---------------------------------------------------------------- game state & VFX pools -----------------------------
const DOM = {
  hpFill: document.getElementById('hp-fill'), hpNum: document.getElementById('hp-num'),
  defFill: document.getElementById('def-fill'), defNum: document.getElementById('def-num'),
  obj: document.getElementById('objective-txt'), prompt: document.getElementById('prompt'),
  boss: document.getElementById('boss'), bossFill: document.getElementById('boss-fill'), bossPhase: document.getElementById('boss-phase'),
  log: document.getElementById('log'), overlay: document.getElementById('overlay'),
  overTitle: document.getElementById('over-title'), overText: document.getElementById('over-text'), overBtn: document.getElementById('over-btn'),
  hint: document.getElementById('hint'), skills: document.getElementById('skills'),
  cd: { jump: document.getElementById('cd-jump'), melee: document.getElementById('cd-melee'), shot: document.getElementById('cd-shot'), missile: document.getElementById('cd-missile'), mount: document.getElementById('cd-mount') },
  skillBox: Object.fromEntries([...document.querySelectorAll('.skill')].map((e) => [e.dataset.act, e])),
};
if (flags.TEST) { for (const id of ['vitals', 'objective', 'boss', 'prompt', 'log', 'skills', 'hint']) document.getElementById(id)?.classList.add('hidden'); }

const G = {
  inGame: false, started: false, ended: null, t: 0, logLines: [], promptText: '', promptT: 0,
  player: { hp: 100, maxHp: 100, def: 200, maxDef: 200, invuln: 0, cdMelee: 0, cdShot: 0, cdMissile: 0, dead: false, hitFlash: 0 },
  jump: { y: 0, vy: 0, active: false, doubleUsed: false },
  swing: null, healSfxT: 0, frogCroakT: 1.45,
  bossFight: false, bossPhase: 1, portalActive: false, portalDone: false,
  projectiles: [], hazards: [], markers: [], vfx: [], claws: [], wave: null,
  rootHoles: [], fruitTimer: 1.4, stoneHealFlash: 0,
  lastHero: new THREE.Vector3(HERO_AT[0], 0, HERO_AT[1]), heading: 0,
  rng: P2.rng(4242), // deterministic gameplay rng, reset on restart
  hintShown: false,
};
const tmpV = new THREE.Vector3();
function log(msg) {
  if (flags.TEST) return;
  const t = G.t.toFixed(1);
  G.logLines.push(`<div>· ${msg}</div>`);
  if (G.logLines.length > 3) G.logLines.shift();
  DOM.log.innerHTML = G.logLines.join('');
}
function setPrompt(text, dur = 0.2) { G.promptText = text; G.promptT = dur; }

// VFX helpers ------------------------------------------------------
const GLINE = new THREE.PlaneGeometry(1, 1);
const GLINE_MAT = new THREE.MeshBasicMaterial({ color: C.red, transparent: true, opacity: 0.78, side: THREE.DoubleSide, depthWrite: false, toneMapped: false });
const GLINE_DARK = new THREE.MeshBasicMaterial({ color: '#3a1714', transparent: true, opacity: 0.7, side: THREE.DoubleSide, depthWrite: false, toneMapped: false });
const GCIRCLE_GEO = new THREE.CircleGeometry(1, 40);
function makeGroundMarker(color = C.red, opacity = 0.32) {
  const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity, side: THREE.DoubleSide, depthWrite: false, toneMapped: false });
  const m = new THREE.Mesh(GCIRCLE_GEO, mat); m.rotation.x = -PI / 2; m.visible = false; H.scene.add(m);
  return m;
}
function makeGroundStrip(mat = GLINE_MAT) { const m = new THREE.Mesh(GLINE, mat); m.visible = false; H.scene.add(m); return m; }
function setStrip(mesh, x1, z1, x2, z2, width = 0.22) {
  const dx = x2 - x1, dz = z2 - z1, len = Math.hypot(dx, dz) || 0.001;
  mesh.position.set((x1 + x2) / 2, 0.075, (z1 + z2) / 2);
  mesh.rotation.set(-PI / 2, 0, Math.atan2(-dx, -dz));
  mesh.scale.set(width, len, 1);
}
function makeCardTemplate(art, { center = true, scale = 1 } = {}) {
  const mesh = makeCard(art.pts, { paint: art.paint, paper: H.paper, thickness: 0.08, edgeWidth: 0.06, pxPerUnit: 40, back: 'mirror', seed: Math.floor(art.height * 100) + 3 });
  if (center) mesh.geometry.translate(0, -P2.bbox(art.pts).h / 2, 0);
  mesh.scale.setScalar(scale); return mesh;
}
function makePool(art, count, opts) {
  const tpl = makeCardTemplate(art, opts), arr = [];
  for (let i = 0; i < count; i++) { const m = i === 0 ? tpl : tpl.clone(); m.visible = false; m.traverse?.((o) => { o.castShadow = false; }); H.scene.add(m); arr.push({ mesh: m, busy: false }); }
  return arr;
}
function takePool(pool) { const p = pool.find((q) => !q.busy); if (!p) return null; p.busy = true; p.mesh.visible = true; return p; }
function freePool(p, mesh) { mesh.visible = false; p.busy = false; }

const projectilesArt = {
  axe: ART.axeProjectileArt(), spear: ART.spearProjectileArt(), wave: ART.swordWaveArt(), arrow: ART.arrowProjectileArt(),
  fruit: ART.fruitArt(), bomb: DART.cageBombArt(), claw: ART.blackClawArt(), spike: DART.chainSpikeArt(),
};
const POOLS = {
  axe: makePool(projectilesArt.axe, 4, { scale: 1 }), spear: makePool(projectilesArt.spear, 3),
  wave: makePool(projectilesArt.wave, 4), arrow: makePool(projectilesArt.arrow, 4),
  fruit: makePool(projectilesArt.fruit, 8, { scale: 1.25 }), bomb: makePool(projectilesArt.bomb, 6, { scale: 1.2 }),
  claw: makePool(projectilesArt.claw, 3, { scale: 2.4 }), missile: null,
};
const missileArtArr = P2.drawnPiece((g, ink) => {
  g.fillStyle = ink(C.cyan); D.poly(g, [[-0.24, 0.1], [-0.24, 1.5], [0, 2.3], [0.24, 1.5], [0.24, 0.1]]);
  g.fillStyle = ink(C.white); D.poly(g, [[-0.14, 0.25], [-0.14, 1.5], [0, 2.02], [0.14, 1.5], [0.14, 0.25]]);
  g.fillStyle = ink(C.graphite); D.poly(g, [[-0.42, 0.15], [-0.2, 0.25], [-0.2, 0.7], [-0.46, 0.62]]); D.poly(g, [[0.42, 0.15], [0.2, 0.25], [0.2, 0.7], [0.46, 0.62]]);
  g.fillStyle = ink(C.goldLight, 'print'); D.rect(g, -0.1, 1.0, 0.2, 0.14, 0.03);
}, { w: 1.0, h: 2.4, name: 'homing missile' });
const missileTpl = makeCardTemplate({ pts: missileArtArr[0], paint: missileArtArr[1], height: 2.4 }, { scale: 0.85 });
POOLS.missile = Array.from({ length: 3 }, (_, i) => { const m = i === 0 ? missileTpl : missileTpl.clone(); m.visible = false; H.scene.add(m); return { mesh: m, busy: false }; });

// melee: a cut-paper cyan crescent that sweeps in FRONT of SR-7 in the world, turning with his facing
// (ring lies in the ground plane, centred on +Z = the model's forward; the group is yawed by his heading)
const slashMat = new THREE.MeshBasicMaterial({ color: C.cyan, transparent: true, opacity: 0.72, side: THREE.DoubleSide, depthWrite: false, toneMapped: false });
const slashCoreMat = new THREE.MeshBasicMaterial({ color: '#f2ffff', transparent: true, opacity: 0.92, side: THREE.DoubleSide, depthWrite: false, toneMapped: false });
const slashGeo = new THREE.RingGeometry(0.82, 2.65, 28, 1, PI / 2 - 1.08, 2.16);
const slashCoreGeo = new THREE.RingGeometry(1.28, 2.22, 28, 1, PI / 2 - 0.9, 1.8);
const slashMesh = new THREE.Mesh(slashGeo, slashMat); slashMesh.rotation.x = PI / 2;
const slashCore = new THREE.Mesh(slashCoreGeo, slashCoreMat); slashCore.rotation.x = PI / 2; slashCore.position.y = 0.025;
const slashSweep = new THREE.Group(); slashSweep.add(slashMesh, slashCore);
const slashGroup = new THREE.Group(); slashGroup.add(slashSweep); slashGroup.visible = false; H.scene.add(slashGroup);
// shotgun pellets
const pelletMat = new THREE.MeshBasicMaterial({ color: '#dff9f7', transparent: true, opacity: 0.92, side: THREE.DoubleSide, depthWrite: false, toneMapped: false });
const pelletGeo = new THREE.PlaneGeometry(0.85, 0.13);
const pellets = Array.from({ length: 6 }, () => { const m = new THREE.Mesh(pelletGeo, pelletMat); m.visible = false; H.scene.add(m); return { mesh: m, active: false, t: 0, life: 0.16, vx: 0, vz: 0, ox: 0, oz: 0 }; });
// red aim line / telegraphs
const aimLine = makeGroundStrip(GLINE_MAT);
const hazardMarkers = Array.from({ length: 16 }, () => makeGroundMarker(C.red, 0.32));
const hazardRings = Array.from({ length: 8 }, () => makeGroundMarker('#6a1f18', 0.42));

// burst particles via paper-life
const life = createLife({ scene: H.scene, camera: H.camera, heroHeight: H.heroHeight, seed: 73, wind: [0.9, 0.35], box: { w: 44, d: 40, h: 8.2 } });
const paperBursts = life.bursts({ capacity: 180, cut: 'confetti', colors: [C.cyan, C.cream, K.ember, K.rune, C.white], size: [0.09, 0.17], gravity: 1.8, drag: 1.8 });
function burst(x, y, z, colors, count = 10, scale = 1) {
  paperBursts.spawn([x, y, z], { count, colors, speed: [1.0, 2.0], scale, life: [0.6, 1.1], upBoost: 0.9 });
}
life.fallers({ count: 28, cut: 'confetti', colors: [K.ironLight, K.slateLight, K.bone, K.rust], size: [0.12, 0.2], land: 8 });
life.motes({ count: 30, colors: ['#f2c078', K.emberHot, K.rune], cut: 'disc', size: [0.03, 0.055], speed: [0.15, 0.36], height: [0.35, 2.3], rise: 0.04 });
life.flyers({ count: 7, colors: ['#bff7ff', K.rune], size: 0.1, roam: 1.8, height: [0.45, 1.3], glow: 0.9, anchors: [[STONE_AT[0], STONE_AT[1] + 0.8], [-13, -8], [10, -18], [0, -44], [8, -60], [-12, -75], [4, -90], [-12, -108], [6, -158]] });
// two layers of paper mist: broad drifting banks and smaller low wisps over the stream and glades
life.mist({ count: 14, size: [5.4, 8.0], y: 0.85, alpha: 0.17, drift: 0.24, color: '#9db1c2' });
life.mist({ count: 8, size: [3.0, 4.8], y: 0.7, alpha: 0.12, drift: 0.38, color: '#c0d2dc' });
life.cloudShadows({ count: 3, size: [12, 20], alpha: 0.14, speed: 0.4, color: '#0e1420' });
life.setNight(0);

// ---------------------------------------------------------------- combat helpers ----------------------------------
const heroPos = () => H.hero.group.position;
function playerAlive() { return !G.player.dead; }
function healPlayer(amount) { const p = G.player; if (p.dead) return; p.hp = Math.min(p.maxHp, p.hp + amount); }
function damagePlayer(amount, source = '', { direct = false, ignoreInvuln = false } = {}) {
  const p = G.player; if (p.dead || G.ended) return;
  if (!ignoreInvuln && p.invuln > 0) return;
  if (direct) { p.hp -= amount; }
  else {
    let dmg = amount;
    if (p.def > 0) { const ab = Math.min(p.def, dmg); p.def -= ab; dmg -= ab; if (p.def <= 0) { p.def = 0; log('防御破裂'); Sound.sfx('defenseBreak'); } }
    p.hp -= dmg;
  }
  p.invuln = ignoreInvuln ? 0 : 0.72; p.hitFlash = 0.25;
  Sound.sfx('hurt');
  const hp = heroPos();
  burst(hp.x, 2.2, hp.z, [C.cyan, C.cream, C.white], 8, 0.85);
  if (p.hp <= 0) { p.hp = 0; p.dead = true; endGame(false, source); }
  else if (source) log(`${source} 命中 -${Math.round(amount)}`);
}
function revealTreant(u) {
  if (u.revealed) return;
  u.revealed = true; u.handle.pivot.traverse((o) => { if (o.userData.setGlow) o.userData.setGlow(1.5); });
  u.hitT = 0.25; burst(u.home.x, 2.5, u.home.z, [C.yellow, C.goldLight, C.leafB], 7, 0.8);
  Sound.sfx('treantReveal');
  log('苔藓骨树现形！');
}
function killUnit(u, by = '') {
  if (u.dead) return;
  u.dead = true; u.alive = false;
  if (u.bar) u.bar.sprite.visible = false;
  if (u.invulnerable) return;
  H.fold(u.handle, false);
  if (u.kind === 'guardSpear') shieldMesh.visible = false;
  if (u.kind === 'boss') phase2Mesh.visible = false;
  Sound.sfx(u === bossUnit ? 'bossDown' : 'enemyDown');
  const p = u.handle.group.position;
  burst(p.x, Math.min(4, u.height * 0.55), p.z, u.kind === 'treant' ? [C.leafA, C.leafB, C.yellow, C.cream] : u.kind === 'boss' ? [K.ironLight, K.goldLight, K.ember, K.rune] : [C.bone, C.cream, C.red, C.leafB], u.kind === 'boss' ? 26 : 11, u.kind === 'boss' ? 1.5 : 0.9);
  if (by) log(`${u.name} 倒下了`);
  if (u === bossUnit) onBossDefeated();
}
function applyDamageToUnit(u, amount, source = '') {
  if (!u || u.dead) return 0;
  if (u.invulnerable) { if (source === 'hero') { log('符文泉毫发无伤'); Sound.sfx('stoneClank'); } return 0; }
  if (u.kind === 'treant' && !u.revealed) revealTreant(u);
  let dmg = amount;
  if (u.kind === 'guardSpear' && u.shieldUp) { dmg *= 0.2; Sound.sfx('shieldClank'); }
  else if (u.kind === 'guardBlade') dmg *= 0.8;
  u.barOn = true;
  let rem = dmg;
  if (u.def > 0) {
    const ab = Math.min(u.def, rem); u.def -= ab; rem -= ab;
    if (u.def <= 0) { u.def = 0; log(`${u.name} 破防！`); }
  }
  if (rem > 0) u.hp -= rem;
  u.hitT = 0.22;
  const p = u.handle.group.position;
  burst(p.x, Math.min(5.5, u.height * 0.5), p.z, u.kind === 'boss' ? [C.goldLight, C.moss, C.bark || C.bossBark] : [C.cream, C.cyan, C.goldLight], u.kind === 'boss' ? 5 : 4, 0.7);
  if (u.hp <= 0) killUnit(u, source === 'hero' ? 'hero' : source);
  return dmg;
}
function damageNearestInArc(origin, heading, range, arcDot, dmg, source = 'hero') {
  const fx = Math.sin(heading), fz = Math.cos(heading);
  let hits = 0;
  for (const u of units.slice()) {
    if (u.dead || u === stoneUnit) continue;
    const p = u.handle.group.position, dx = p.x - origin.x, dz = p.z - origin.z, d = Math.hypot(dx, dz);
    if (d > range + u.radius) continue;
    if (d > 0.3 && (dx * fx + dz * fz) / d < arcDot) continue;
    applyDamageToUnit(u, dmg, source);
    hits++;
  }
  return hits;
}

// projectiles & timing update ------------------------------------------------
function spawnLinearProjectile(kind, { x, y = 1.6, z, tx, tz, dmg, owner = 'enemy', speed = 12, maxDist = 16, radius = 1.05, spin = 0, onHit = null }) {
  const pool = POOLS[kind], slot = pool && takePool(pool);
  if (!slot) return null;
  const dx = tx - x, dz = tz - z, l = Math.hypot(dx, dz) || 1;
  const proj = {
    kind, slot, mesh: slot.mesh, x, y, z, ox: x, oz: z, vx: dx / l * speed, vz: dz / l * speed, dmg, owner, traveled: 0, maxDist, radius, spin, hit: false, onHit, life: maxDist / speed + 0.2,
  };
  slot.mesh.position.set(x, y, z);
  slot.mesh.rotation.z = Math.atan2(-proj.vx, -proj.vz);
  if (kind === 'spear') { proj.phase = 'out'; proj.targetX = tx; proj.targetZ = tz; proj.returnTo = owner === 'enemy' ? null : null; }
  G.projectiles.push(proj);
  return proj;
}
function spawnLob(kind, { x, y, z, tx, tz, dmg, owner = 'enemy', duration = 1.1, radius = 1.8, markerColor = C.red, markerOpacity = 0.3, onLand = null }) {
  const pool = POOLS[kind], slot = pool && takePool(pool);
  if (!slot) return null;
  const marker = makeGroundMarker(markerColor, markerOpacity);
  marker.position.set(tx, 0.07, tz); marker.scale.set(radius, radius, 1); marker.visible = true;
  const proj = { kind, slot, mesh: slot.mesh, sx: x, sy: y, sz: z, tx, tz, t: 0, dur: duration, dmg, owner, marker, radius, onLand, dead: false, arc: 3.4 };
  G.projectiles.push(proj); return proj;
}
function updateProjectiles(dt) {
  for (const p of G.projectiles.slice()) {
    if (p.kind === 'lob' || p.sx != null) {
      p.t += dt; const u = Math.min(1, p.t / p.dur);
      const x = p.sx + (p.tx - p.sx) * u, z = p.sz + (p.tz - p.sz) * u;
      const y = p.sy + (0.75 - p.sy) * u + Math.sin(u * PI) * p.arc;
      p.mesh.position.set(x, y, z); p.mesh.rotation.z += dt * 6;
      if (u >= 1) {
        if (p.marker) p.marker.visible = false;
        burst(p.tx, 0.9, p.tz, p.kind === 'bomb' ? [C.orange, C.red, C.dark, C.goldLight] : [C.orange, C.red, C.leafB, C.cream], p.kind === 'bomb' ? 14 : 7, p.kind === 'bomb' ? 1.0 : 0.75);
        if (p.kind === 'bomb') {
          hazardFlash(p.tx, p.tz, p.radius, C.orange);
          Sound.sfx('explosion', { throttle: 0.09 });
          const hp = heroPos(); if (Math.hypot(hp.x - p.tx, hp.z - p.tz) < p.radius && hp.y < 1.5) damagePlayer(p.dmg, '炸弹');
        }
        p.onLand?.(p);
        freePool(p.slot, p.mesh); p.dead = true; G.projectiles.splice(G.projectiles.indexOf(p), 1); continue;
      }
      continue;
    }
    if (p.kind === 'spear') {
      if (p.phase === 'out') {
        p.x += p.vx * dt; p.z += p.vz * dt; p.traveled += Math.hypot(p.vx, p.vz) * dt;
        if (!p.hit) { const hp = heroPos(); if (Math.hypot(hp.x - p.x, hp.z - p.z) < p.radius) { p.hit = true; damagePlayer(p.dmg, '回旋长枪'); } }
        if (p.traveled >= p.maxDist) { p.phase = 'return'; p.hitReturn = false; }
      } else {
        const owner = p.ownerUnit;
        const tx = owner && !owner.dead ? owner.handle.group.position.x : p.ox, tz = owner && !owner.dead ? owner.handle.group.position.z : p.oz;
        const dx = tx - p.x, dz = tz - p.z, l = Math.hypot(dx, dz);
        if (l < 0.6) { freePool(p.slot, p.mesh); p.dead = true; G.projectiles.splice(G.projectiles.indexOf(p), 1); continue; }
        p.x += dx / l * 16 * dt; p.z += dz / l * 16 * dt;
        if (!p.hitReturn) { const hp = heroPos(); if (Math.hypot(hp.x - p.x, hp.z - p.z) < p.radius) { p.hitReturn = true; damagePlayer(p.dmg, '回旋长枪'); } }
      }
      p.mesh.position.set(p.x, p.y, p.z); p.mesh.rotation.z = Math.atan2(-p.vx, -p.vz) + (p.phase === 'return' ? PI : 0);
      continue;
    }
    if (p.kind === 'missile') {
      const tgt = p.target;
      if (!tgt || tgt.dead) { freePool(p.slot, p.mesh); G.projectiles.splice(G.projectiles.indexOf(p), 1); continue; }
      const tp = tgt.handle.group.position, dx = tp.x - p.x, dy = Math.min(5, tgt.height * 0.55) - p.y, dz = tp.z - p.z, l = Math.hypot(dx, dz) || 1;
      const turn = Math.min(1, dt * 8);
      p.vx += ((dx / l * p.speed) - p.vx) * turn; p.vz += ((dz / l * p.speed) - p.vz) * turn; p.vy += (dy / Math.max(1, l) * p.speed - p.vy) * turn;
      p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.traveled += Math.hypot(p.vx, p.vz) * dt;
      p.mesh.position.set(p.x, p.y, p.z); p.mesh.rotation.z = Math.atan2(-p.vx, -p.vz);
      const directHit = Math.hypot(tp.x - p.x, tp.z - p.z) < (tgt.radius + 0.8) && Math.abs(Math.min(5, tgt.height * 0.55) - p.y) < 3.5;
      if (directHit || p.traveled > 26) {
        if (directHit) {
          burst(p.x, p.y, p.z, [C.cyan, C.cyanHot, C.cream, C.goldLight], 14, 1.05);
          Sound.sfx('explosion');
          if (tgt && !tgt.dead) applyDamageToUnit(tgt, 40, 'hero');
          const splash = p.splash || 20;
          for (const u of units.slice()) {
            if (u.dead || u === stoneUnit || u === carpUnit || u === tgt) continue;
            const up = u.handle.group.position; if (Math.hypot(up.x - p.x, up.z - p.z) < 3.1) applyDamageToUnit(u, splash, 'hero');
          }
        }
        freePool(p.slot, p.mesh); G.projectiles.splice(G.projectiles.indexOf(p), 1);
        continue;
      }
      continue;
    }
    // generic linear projectile (axe, sword wave, arrow, claw handled separately)
    p.x += p.vx * dt; p.z += p.vz * dt; p.traveled += Math.hypot(p.vx, p.vz) * dt;
    const ang = Math.atan2(-p.vx, -p.vz);
    p.mesh.position.set(p.x, p.y, p.z); p.mesh.rotation.z = ang + (p.spin ? p.traveled * p.spin : 0);
    if (!p.hit) {
      const hp = heroPos();
      if (Math.hypot(hp.x - p.x, hp.z - p.z) < p.radius && hp.y < 2.4) {
        p.hit = true; damagePlayer(p.dmg, p.kind === 'axe' ? '投斧' : p.kind === 'wave' ? '剑气波' : p.kind === 'arrow' ? '箭矢' : '');
        if (p.onHit) p.onHit(p);
        if (p.kind === 'arrow' || p.kind === 'axe') { freePool(p.slot, p.mesh); p.dead = true; G.projectiles.splice(G.projectiles.indexOf(p), 1); continue; }
      }
    }
    if (p.traveled >= p.maxDist || p.traveled > 40) { freePool(p.slot, p.mesh); p.dead = true; G.projectiles.splice(G.projectiles.indexOf(p), 1); }
  }
}
function hazardFlash(x, z, r, color) {
  const m = makeGroundMarker(color, 0.55); m.position.set(x, 0.09, z); m.scale.set(r, r, 1); m.visible = true; G.markers.push({ mesh: m, t: 0.26, life: 0.26, kind: 'shrink', r });
}

// markers & transient rings (reused simple objects; markers are created on demand and removed)
function updateMarkers(dt) {
  for (const m of G.markers.slice()) {
    m.t -= dt; const u = Math.max(0, m.t / m.life);
    if (m.kind === 'shrink') { m.mesh.scale.set(m.r * (0.35 + 0.65 * u), m.r * (0.35 + 0.65 * u), 1); }
    if (m.t <= 0) { m.mesh.visible = false; G.markers.splice(G.markers.indexOf(m), 1); }
  }
}
function markerAt(i, x, z, r, color = C.red, opacity = 0.32) {
  const m = hazardMarkers[i]; if (!m) return;
  m.material.color.set(color); m.material.opacity = opacity; m.position.set(x, 0.07, z); m.scale.set(r, r, 1); m.visible = true;
}

// ---------------------------------------------------------------- player actions ----------------------------------
function heroForward(out = {}) {
  const yaw = H.hero ? H.hero.group.rotation.y : 0;
  out.x = Math.sin(yaw); out.z = Math.cos(yaw); return out;
}
function doJump() {
  if (!G.inGame || G.ended || !playerAlive()) return;
  const j = G.jump;
  if (!j.active) {
    j.active = true; j.y = 0.02; j.vy = 10.8; j.doubleUsed = false;
    H.recordFlap({ size: 0.22, up: true, pan: 0, distance: 0.6, key: 'jump' });
    Sound.sfx('jump');
    const hp = heroPos(); burst(hp.x, 0.35, hp.z, [C.cyanHot, C.cream, C.white], 5, 0.55);
  } else if (!j.doubleUsed) {
    j.doubleUsed = true; j.vy = 9.4;
    H.recordFlap({ size: 0.16, up: true, pan: 0, distance: 0.6, key: 'jump2' });
    Sound.sfx('jump2');
    const hp = heroPos(); burst(hp.x, 1.9 + j.y, hp.z, [C.cyanHot, C.white, C.cyan], 8, 0.7);
  }
}
function tryMelee() {
  if (!G.inGame || G.ended || !playerAlive() || G.player.cdMelee > 0 || G.swing) return;
  const p = G.player; p.cdMelee = 0.44;
  G.swing = { t: 0, dur: 0.34, hit: false, heading: H.hero.group.rotation.y };
  H.recordFlap({ size: 0.17, up: true, pan: 0, distance: 0.7, key: 'saber' });
  Sound.sfx('saber');
}
function tryShot() {
  if (G.ended || !playerAlive() || G.player.cdShot > 0) return;
  G.player.cdShot = 0.75;
  const hp = heroPos(), hd = H.hero.group.rotation.y, hf = heroForward();
  const baseDir = Math.atan2(hf.x, hf.z);
  let any = false;
  for (let i = 0; i < pellets.length; i++) {
    const a = baseDir + (i - 2.5) / 5 * 0.262 + (G.rng() - 0.5) * 0.08;
    const dx = Math.sin(a), dz = Math.cos(a);
    pellets[i].active = true; pellets[i].t = 0; pellets[i].life = 0.17; pellets[i].ox = hp.x + dx * 0.7; pellets[i].oz = hp.z + dz * 0.7; pellets[i].vx = dx * 22; pellets[i].vz = dz * 22;
    pellets[i].mesh.position.set(pellets[i].ox, 1.65, pellets[i].oz); pellets[i].mesh.rotation.set(0, 0, Math.atan2(-dx, -dz)); pellets[i].mesh.visible = true;
    // hitscan bucket: each pellet is 13 damage to the first enemy in its ±15° ray, 7.5 units
    let best = null, bestD = 10;
    for (const u of units.slice()) {
      if (u.dead || u === stoneUnit) continue;
      const up = u.handle.group.position, vx = up.x - hp.x, vz = up.z - hp.z, d = Math.hypot(vx, vz);
      if (d > 7.8 + u.radius) continue;
      const dot = (vx * dx + vz * dz) / (d || 1);
      if (dot > 0.94 && d < bestD) { best = u; bestD = d; }
    }
    if (best) { applyDamageToUnit(best, 13, 'hero'); any = true; }
  }
  H.recordFlap({ size: 0.3, up: true, pan: 0, distance: 0.7, key: 'shot' });
  Sound.sfx('shot');
  if (any) { Sound.sfx('shotHit'); log('霰射命中'); }
}
function tryMissile() {
  if (G.ended || !playerAlive() || G.player.cdMissile > 0) return;
  // find nearest living target (skip invulnerable stone and carp)
  const hp = heroPos(); let best = null, bestD = 1e9;
  for (const u of units) {
    if (u.dead || u.invulnerable || u.kind === 'carp') continue;
    const up = u.handle.group.position, d = Math.hypot(up.x - hp.x, up.z - hp.z);
    if (d < bestD) { bestD = d; best = u; }
  }
  if (!best) { log('没有可追踪的目标'); return; }
  const slot = takePool(POOLS.missile); if (!slot) return;
  G.player.cdMissile = 3.0;
  const hf = heroForward();
  const proj = { kind: 'missile', slot, mesh: slot.mesh, x: hp.x + hf.x * 0.8, y: 2.3, z: hp.z + hf.z * 0.8, vx: hf.x * 9, vy: 0.5, vz: hf.z * 9, speed: 15, target: best, hitTarget: true, splash: 20, traveled: 0 };
  slot.mesh.position.set(proj.x, proj.y, proj.z); slot.mesh.rotation.z = Math.PI;
  G.projectiles.push(proj);
  H.recordFlap({ size: 0.25, up: true, pan: 0, distance: 0.7, key: 'missile' });
  Sound.sfx('missile');
  log(`飞弹锁定 ${best.name}`);
}
function toggleMount() {
  if (G.ended || !playerAlive()) return;
  const hp = heroPos();
  if (riding) {
    if (!inWater(hp.x, hp.z)) { dismountCarp(); return; }
    setPrompt('先骑到岸边再下坐骑', 1.4); return;
  }
  if (carpUnit.dead) { setPrompt('暗渠盲鳗已经沉入水底', 1.4); return; }
  const cp = carpUnit.handle.group.position;
  if (Math.hypot(hp.x - cp.x, hp.z - cp.z) > 4.6) { setPrompt('靠近水边的暗渠盲鳗 (I) 才能骑乘', 1.4); return; }
  riding = true; uCarp.ridden = true; uCarp.hasBeenInWater = inWater(hp.x, hp.z);
  carpUnit.handle.group.visible = false; boardGroup.visible = true;
  H.recordFlap({ size: 0.3, up: true, pan: 0, distance: 0.6, key: 'mount' });
  Sound.sfx('mount');
  log('骑上暗渠盲鳗 · 渡过溪水');
}
function dismountCarp() {
  riding = false;
  boardGroup.visible = false; carpUnit.handle.group.visible = true;
  const lw = uCarp.lastWater;
  const cp = carpUnit.handle.group.position; cp.set(lw.x, carpUnit.baseY, lw.z);
  uCarp.home = { x: lw.x, z: lw.z };
  H.recordFlap({ size: 0.22, up: true, pan: 0, distance: 0.6, key: 'dismount' });
  Sound.sfx('dismount');
  log('上岸，暗渠盲鳗留在溪水里');
}

// enemy attacks -----------------------------------------------------
function guardAttackMelee(u, dmg, range, wind, cdName = 'melee') {
  if (u.wind) return false;
  if ((u.cd[cdName] || 0) > 0) return false;
  u.cd[cdName] = 1.2; Sound.sfx('guardSwing');
  u.wind = { t: wind, dur: wind, type: 'melee', dmg, range, resolve: () => {
    const hp = heroPos(), p = u.handle.group.position; if (Math.hypot(hp.x - p.x, hp.z - p.z) < range) damagePlayer(dmg, u.name);
  } };
  return true;
}
function moveToward(u, tx, tz, sp, dt) {
  const p = u.handle.group.position, dx = tx - p.x, dz = tz - p.z, d = Math.hypot(dx, dz);
  if (d < 0.001) return;
  const nx = p.x + dx / d * sp * dt, nz = p.z + dz / d * sp * dt;
  if (inWater(nx, nz)) return;
  if (u.homeRadius && Math.hypot(nx - u.home.x, nz - u.home.z) > u.homeRadius) return;
  // don't walk into the hero's body too closely
  p.x = nx; p.z = nz;
}
function stayNearHome(u) { const p = u.handle.group.position, d = Math.hypot(p.x - u.home.x, p.z - u.home.z); if (d > u.homeRadius && d > 0.01) { const k = u.homeRadius / d; p.x = u.home.x + (p.x - u.home.x) * k; p.z = u.home.z + (p.z - u.home.z) * k; } }

function updateEnemy(u, dt, t) {
  if (u.dead) return;
  const hp = heroPos(), p = u.handle.group.position;
  const dx = hp.x - p.x, dz = hp.z - p.z, d = Math.hypot(dx, dz);
  u.hitT = Math.max(0, u.hitT - dt);
  for (const k in u.cd) u.cd[k] = Math.max(0, (u.cd[k] || 0) - dt);
  if (u.invulnT > 0) u.invulnT -= dt;
  // gentle paper breathing and hit wobble
  let leanZ = 0, leanX = 0;
  if (u.hitT > 0) leanZ = Math.sin(u.hitT * 46) * 0.13 * (u.hitT / 0.22);
  if (u.wind) { leanZ += -Math.sin(Math.min(1, 1 - u.wind.t / u.wind.dur) * PI) * 0.08; }
  if (u.kind !== 'stone' && u.kind !== 'carp') {
    u.handle.group.position.y = u.baseY + Math.sin(t * 1.7 + u.seed) * 0.035;
    u.handle.group.rotation.z = leanZ;
    u.handle.group.rotation.x = leanX;
  }
  if (u.wind) {
    u.wind.t -= dt;
    if (u.wind.t <= 0) { const fn = u.wind.resolve; u.wind = null; fn(); }
    if (u.dead) return;
  }
  if (u.kind === 'stone') {
    // Creation Stone: heals a nearby resting hero, drops story fruit near the hero; fruit kills regular/elite enemies
    if (!G.ended && playerAlive()) {
      const ds = Math.hypot(hp.x - STONE_AT[0], hp.z - STONE_AT[1]);
      if (ds < 7.2 && G.player.hp < G.player.maxHp) {
        healPlayer(dt * 1.0); G.stoneHealFlash += dt;
        G.healSfxT -= dt; if (G.healSfxT <= 0) { G.healSfxT = 1.35; Sound.sfx('heal'); }
      }
      if (ds < 10.2) {
        G.fruitTimer -= dt;
        if (G.fruitTimer <= 0) {
          G.fruitTimer = 2.6;
          Sound.sfx('fruitDrop');
          const a = G.rng() * PI * 2, rad = 0.6 + G.rng() * 2.6;
          const tx = hp.x + Math.cos(a) * rad, tz = hp.z + Math.sin(a) * rad;
          spawnLob('fruit', { x: STONE_AT[0], y: stoneTopY + 0.5, z: STONE_AT[1], tx, tz, dmg: 20, owner: 'stone', duration: 1.15, radius: 1.9, markerColor: C.orange, markerOpacity: 0.28, onLand: () => {
            Sound.sfx('fruitHit');
            const h2 = heroPos();
            if (Math.hypot(h2.x - tx, h2.z - tz) < 1.85) { const p = G.player; if (!p.dead) { p.hp -= 20; p.invuln = Math.max(p.invuln, 0.3); const dz = Math.hypot(tx - h2.x, tz - h2.z); burst(h2.x, 2.1, h2.z, [C.orange, C.red, C.cream], 9, 0.9); if (p.hp <= 0) { p.hp = 0; p.dead = true; endGame(false, '符文泉果实'); } else log('被符文泉果实砸中 -20% 生命'); } }
            for (const e of units.slice()) {
              if (e.dead || e === bossUnit || e === stoneUnit || e === carpUnit || e.invulnerable) continue;
              const ep = e.handle.group.position; if (Math.hypot(ep.x - tx, ep.z - tz) < 2.1) { e.hp = 0; killUnit(e, 'fruit'); log('符文泉果实击倒了' + e.name); }
            }
          } });
        }
      }
    }
    return;
  }
  if (u.kind === 'carp') {
    // carp swims near its patch; while ridden the hero's board replaces it and the fish stays hidden
    if (u.ridden && riding) {
      const h2 = heroPos();
      uCarp.lastWater.x = h2.x; uCarp.lastWater.z = h2.z;
      boardGroup.position.set(h2.x, 0.07, h2.z); boardGroup.rotation.y = Math.sin(t * 1.4) * 0.06;
      return;
    }
    const hx = u.home.x, hz = u.home.z;
    const ang = t * 0.36 + 0.7;
    let cx = hx + Math.cos(ang) * 2.1 + Math.sin(t * 0.21) * 0.7;
    let cz = streamZ(cx) + (hz - streamZ(hx)) * 0.5 + Math.sin(ang * 1.4) * 1.25;
    // keep inside water, clamp to stream band
    const zc = streamZ(cx), off = Math.max(-STREAM_HALF + 0.95, Math.min(STREAM_HALF - 0.95, cz - zc));
    cz = zc + off;
    p.x = cx; p.z = cz;
    p.y = u.baseY + Math.sin(t * 2.2 + 0.5) * 0.13 + Math.max(0, Math.sin(t * 0.9)) ** 4 * 0.35;
    u.handle.group.rotation.z = Math.sin(t * 1.8) * 0.04;
    return;
  }
  if (u.kind === 'boss') { updateBoss(u, dt, t, d, dx, dz); return; }

  if (G.ended) return;
  // shared "reveal" for treants
  if (u.kind === 'treant' && !u.revealed) {
    if (d < 4.2 || u.hitT > 0) { revealTreant(u); }
    else { p.y = u.baseY + Math.sin(t * 0.9 + u.seed) * 0.015; u.handle.group.rotation.z = Math.sin(t * 0.7 + u.seed) * 0.008; return; }
  }
  switch (u.kind) {
    case 'skeleton': {
      if (d < 6.0) {
        if (d > 1.95) moveToward(u, hp.x, hp.z, u.speed, dt);
        else if (u.cd.melee <= 0 && !u.wind) {
          u.cd.melee = 1.25; Sound.sfx('boneSwing');
          u.wind = { t: 0.42, dur: 0.42, type: 'melee', resolve: () => { const h2 = heroPos(), p2 = u.handle.group.position; if (Math.hypot(h2.x - p2.x, h2.z - p2.z) < 2.65) damagePlayer(20, '骨头人'); } };
        }
      }
      stayNearHome(u); break;
    }
    case 'minotaur': {
      if (d < 9.8) {
        if (d < 2.7) {
          if (u.cd.melee <= 0 && !u.wind) { u.cd.melee = 1.8; Sound.sfx('heavySwing'); u.wind = { t: 0.62, dur: 0.62, type: 'melee', resolve: () => { const h2 = heroPos(), p2 = u.handle.group.position; if (Math.hypot(h2.x - p2.x, h2.z - p2.z) < 3.3) damagePlayer(50, '牛头人血斧'); } }; }
        } else if (d < 9.2 && u.cd.ranged <= 0 && !u.wind) {
          u.cd.ranged = 3.2; Sound.sfx('axeThrow');
          const tx = hp.x, tz = hp.z;
          u.wind = { t: 0.5, dur: 0.5, type: 'ranged', resolve: () => {
            const p2 = u.handle.group.position;
            spawnLinearProjectile('axe', { x: p2.x, y: 2.2, z: p2.z, tx, tz, dmg: 10, owner: 'enemy', speed: 13, maxDist: 15, radius: 1.05, spin: 8 });
          } };
        } else if (d > 4.2) moveToward(u, hp.x, hp.z, u.speed * 0.9, dt);
      }
      stayNearHome(u); break;
    }
    case 'treant': {
      if (d < 8.2) {
        if (d > 2.1) moveToward(u, hp.x, hp.z, u.speed, dt);
        else if (u.cd.melee <= 0 && !u.wind) { u.cd.melee = 1.35; Sound.sfx('guardSwing'); u.wind = { t: 0.45, dur: 0.45, type: 'melee', resolve: () => { const h2 = heroPos(), p2 = u.handle.group.position; if (Math.hypot(h2.x - p2.x, h2.z - p2.z) < 2.7) damagePlayer(20, '苔藓骨树'); } }; }
        if (d > 3.0 && d < 8.6 && u.cd.ranged <= 0 && !u.wind) {
          u.cd.ranged = 2.9; Sound.sfx('fruitThrow');
          const tx = hp.x, tz = hp.z;
          u.wind = { t: 0.42, dur: 0.42, type: 'ranged', resolve: () => { const p2 = u.handle.group.position; spawnLob('fruit', { x: p2.x, y: 3.8, z: p2.z, tx, tz, dmg: 10, owner: 'enemy', duration: 0.95, radius: 1.5, markerColor: C.orange, markerOpacity: 0.22, onLand: () => { const h2 = heroPos(); if (Math.hypot(h2.x - tx, h2.z - tz) < 1.55) { Sound.sfx('fruitHit'); damagePlayer(10, '树人果实'); } } }); } };
        }
      }
      stayNearHome(u); break;
    }
    case 'guardSpear': {
      // shield up: cannot attack, -80% damage; lowers for a counter-attack window
      if (u.shieldUp) {
        shieldMesh.visible = true;
        if (d > 2.8) moveToward(u, hp.x, hp.z, u.speed * 0.35, dt);
        u.shieldT -= dt;
        if (u.shieldT <= 0) { u.shieldUp = false; u.downT = 2.6; shieldMesh.visible = false; Sound.sfx('shieldRaise'); }
      } else {
        shieldMesh.visible = false;
        u.downT -= dt;
        if (d < 2.35) { guardAttackMelee(u, 30, 2.9, 0.42); }
        else if (d < 9.5 && u.cd.spear <= 0 && !u.wind) {
          u.cd.spear = 2.4;
          const tx = hp.x, tz = hp.z;
          u.wind = { t: 0.38, dur: 0.38, type: 'ranged', resolve: () => {
            const p2 = u.handle.group.position; Sound.sfx('spearThrow');
            const pr = spawnLinearProjectile('spear', { x: p2.x, y: 2.4, z: p2.z, tx, tz, dmg: 20, owner: 'enemy', speed: 15, maxDist: 12, radius: 1.0 });
            if (pr) pr.ownerUnit = u;
          } };
        }
        if (d > 2.6 && d < 9) moveToward(u, hp.x, hp.z, u.speed * 0.5, dt);
        if (u.downT <= 0) { u.shieldUp = true; u.shieldT = 2.3; shieldMesh.visible = true; Sound.sfx('shieldRaise'); }
      }
      stayNearHome(u); break;
    }
    case 'guardBlade': {
      if (d < 9.5) {
        if (d < 2.55) { guardAttackMelee(u, 60, 3.05, 0.5); if (d > 1.9) moveToward(u, hp.x, hp.z, u.speed * 0.4, dt); }
        else if (d < 9.2 && u.cd.wave <= 0 && !u.wind) {
          u.cd.wave = 2.9;
          const tx = hp.x, tz = hp.z;
          u.wind = { t: 0.46, dur: 0.46, type: 'ranged', resolve: () => {
            const p2 = u.handle.group.position; Sound.sfx('waveCast');
            spawnLinearProjectile('wave', { x: p2.x, y: 1.8, z: p2.z, tx, tz, dmg: 30, owner: 'enemy', speed: 10, maxDist: 13.5, radius: 1.15 });
          } };
        } else if (d > 2.6) moveToward(u, hp.x, hp.z, u.speed * 0.75, dt);
      }
      stayNearHome(u); break;
    }
    case 'archer': {
      if (G.bossFight || Math.hypot(hp.x - ARENA.x, hp.z - ARENA.z) < ARENA.r + 2.2) { u.aimT = 0; u.aimTarget = null; aimLine.visible = false; break; }   // don't snipe into the boss ring
      if (d < 3.0) {
        if (!u.wind && u.cd.melee <= 0) { u.cd.melee = 1.15; Sound.sfx('bowBonk'); u.wind = { t: 0.34, dur: 0.34, type: 'melee', resolve: () => { const h2 = heroPos(), p2 = u.handle.group.position; if (Math.hypot(h2.x - p2.x, h2.z - p2.z) < 3.4) damagePlayer(10, '弓手弓击'); } }; }
        u.aimT = 0; u.aimTarget = null; aimLine.visible = false;
      } else if (d < 10.2) {
        if (u.aimT > 0) {
          u.aimT += dt;
          // lock the line to where the hero was when aiming began; the hero can simply step off the red line
          const p2 = u.handle.group.position, tx = u.aimTarget.x, tz = u.aimTarget.z;
          setStrip(aimLine, p2.x, p2.z, tx, tz, 0.28); aimLine.visible = true;
          if (u.aimT >= 3.0) {
            aimLine.visible = false; u.aimT = 0; const target = u.aimTarget; u.aimTarget = null; u.cd.aim = 1.7;
            Sound.sfx('arrowShot');
            spawnLinearProjectile('arrow', { x: p2.x, y: 2.2, z: p2.z, tx: target.x, tz: target.z, dmg: 30, owner: 'enemy', speed: 21, maxDist: 22, radius: 1.0 });
            log('弓手射出一箭');
          }
        } else if (u.cd.aim <= 0 && !u.wind) { u.aimT = 0.001; u.aimTarget = { x: hp.x, z: hp.z }; Sound.sfx('aimTick'); log('红线瞄准 · 离开红线!'); }
        // keep mid distance
        if (!u.aimT) {
          if (d < 4.8) moveToward(u, p.x + (p.x - hp.x), p.z + (p.z - hp.z), u.speed * 0.8, dt);
          else if (d > 8.0) moveToward(u, hp.x, hp.z, u.speed * 0.7, dt);
        }
      } else { u.aimT = 0; u.aimTarget = null; aimLine.visible = false; }
      stayNearHome(u); break;
    }
  }
}

// ---------------------------------------------------------------- boss AI ----------------------------------------
function updateBoss(u, dt, t, d, dx, dz) {
  const hp = heroPos(), p = u.handle.group.position;
  if (u.hitT > 0) u.handle.group.rotation.z = Math.sin(u.hitT * 46) * 0.06 * (u.hitT / 0.22);
  else u.handle.group.rotation.z = Math.sin(t * 0.9) * 0.006;
  u.handle.group.position.y = u.baseY + Math.sin(t * 1.2) * 0.04;
  if (!G.bossFight) {
    if (Math.hypot(hp.x - ARENA.x, hp.z - ARENA.z) < ARENA.r + 1.2 && hp.z < ARENA.z + 7.0) startBossFight();
    return;
  }
  if (G.ended) return;
  const targetPhase = u.hp <= u.maxHp * 0.5 ? 2 : 1;
  if (targetPhase === 2 && u.phase === 1) {
    u.phase = 2; G.bossPhase = 2; phase2Mesh.visible = true; u.cast = null; u.waveCd = Math.min(u.waveCd || 2, 1.4); u.bombCd = 3.4; u.rootCd = 4.0; u.blackCd = 1.8;
    log('深渊狱守进入二阶段 · 胸口漩涡张开，黑爪苏醒！');
    H.recordFlap({ size: 0.9, up: true, pan: 0, distance: 0.4, key: 'bossPhase2' });
    Sound.sfx('bossPhase2');
    damageWaveShake = 0.6;
    hint('二阶段：黑爪会先在地面标出落点，快离开！', 3.2);
  }
  u.waveCd -= dt; u.rootCd -= dt; u.bombCd -= dt; u.blackCd = (u.blackCd || 0) - dt; u.clawCd = (u.clawCd || 0) - dt;
  if (u.cast) {
    u.cast.t -= dt;
    if (u.cast.skill === 'blackclaw' && u.cast.marker) {
      const m = u.cast.marker, mm = u.cast.line;
      const tx = u.cast.target.x, tz = u.cast.target.z;
      m.position.set(tx, 0.07, tz); m.scale.set(2.3, 2.3, 1); m.visible = true;
      setStrip(mm, p.x + 3.2, p.z + 0.4, tx, tz, 0.18); mm.visible = true;
    }
    if (u.cast.t <= 0) {
      const c = u.cast; u.cast = null;
      if (c.skill === 'blackclaw') { if (c.marker) c.marker.visible = false; if (c.line) c.line.visible = false; executeBlackClaw(c.target); }
      else executeBossSkill(u, c.skill, d);
    }
    return;
  }
  if (u.wind) return;
  // melee claw swipe if the hero hugs him
  if (d < 4.3 && u.clawCd <= 0) {
    u.clawCd = 2.1; Sound.sfx('clawSwing');
    u.wind = { t: 0.48, dur: 0.48, type: 'melee', resolve: () => { const h2 = heroPos(), p2 = u.handle.group.position; if (Math.hypot(h2.x - p2.x, h2.z - p2.z) < 4.9) damagePlayer(10, '深渊狱守爪击'); } };
    return;
  }
  if (u.waveCd <= 0) {
    u.waveCd = u.phase === 2 ? 11.5 : 14.0;
    u.cast = { skill: 'wave', t: 0.95, dur: 0.95 };
    Sound.sfx('waveCharge');
    hint('深渊狱守蹲下蓄力光波！跳上漂浮平台躲避', 1.6);
    H.recordFlap({ size: 0.7, up: true, pan: 0, distance: 0.5, key: 'bossCharge' });
  } else if (u.rootCd <= 0) {
    u.rootCd = u.phase === 2 ? 13.0 : 16.0;
    u.cast = { skill: 'roots', t: 0.55, dur: 0.55 };
    Sound.sfx('rootsRumble');
    hint('锁链地刺 · 4 个地洞出现，3 秒内离开', 2.0);
  } else if (u.phase === 2 && u.blackCd <= 0) {
    u.blackCd = 11.0;
    const tx = hp.x, tz = hp.z;
    const marker = makeGroundMarker('#2a1512', 0.48), line = makeGroundStrip(GLINE_DARK);
    u.cast = { skill: 'blackclaw', t: 1.05, dur: 1.05, target: { x: tx, z: tz }, marker, line };
    Sound.sfx('clawCast');
    hint('锁链爪盯上了你的位置 · 离开暗色圆圈', 2.0);
    H.recordFlap({ size: 0.6, up: true, pan: 0, distance: 0.5, key: 'bossClaw' });
  } else if (u.bombCd <= 0) {
    u.bombCd = u.phase === 2 ? 7.2 : 9.2;
    u.cast = { skill: 'bombs', t: 0.75, dur: 0.75 };
    Sound.sfx('bombCast');
    hint('铁笼坠落 · 离开落点圆圈', 1.8);
  }
}
let damageWaveShake = 0;
function executeBossSkill(u, skill, d) {
  const p = u.handle.group.position;
  if (skill === 'roots') {
    // 4 random holes within the ring, 3 s warning, then spikes rise
    const holes = [];
    for (let i = 0; i < 4; i++) {
      const a = G.rng() * PI * 2, r = 2.0 + G.rng() * 4.2;
      const x = ARENA.x + Math.cos(a) * r, z = ARENA.z + Math.sin(a) * r;
      const marker = hazardMarkers[i]; marker.position.set(x, 0.07, z); marker.material.color.set(C.red); marker.material.opacity = 0.36; marker.scale.set(1.75, 1.75, 1); marker.visible = true;
      const spike = spikeHandles[i]; spike.group.position.set(x, spike.group.position.y, z); spike.group.visible = false;
      holes.push({ x, z, marker, spike, t: 3.0, struck: false, retract: 0, hit: false });
    }
    G.rootHoles.push(...holes);
    G.hazardTimer = 3.05;
    H.recordFlap({ size: 0.45, up: true, pan: 0, distance: 0.5, key: 'bossRoots' });
  } else if (skill === 'bombs') {
    for (let i = 0; i < (u.phase === 2 ? 4 : 3); i++) {
      const hp = heroPos();
      const a = G.rng() * PI * 2, rad = i === 0 ? 0.6 : 1.8 + G.rng() * 4.0;
      let tx = hp.x + Math.cos(a) * rad, tz = hp.z + Math.sin(a) * rad;
      // clamp inside ring
      const ax = tx - ARENA.x, az = tz - ARENA.z, al = Math.hypot(ax, az), maxR = ARENA.r - 1.0;
      if (al > maxR) { tx = ARENA.x + ax / al * maxR; tz = ARENA.z + az / al * maxR; }
      spawnLob('bomb', { x: p.x + 0.8, y: 9.2, z: p.z + 0.4, tx, tz, dmg: 40, owner: 'boss', duration: 1.25, radius: 2.35, markerColor: C.orange, markerOpacity: 0.3 });
    }
    H.recordFlap({ size: 0.4, up: true, pan: 0, distance: 0.5, key: 'bossBombs' });
  } else if (skill === 'wave') {
    spawnLightWave(u);
  }
}
function spawnLightWave(u) {
  if (G.wave) return;
  const pool = makePool(ART.lightWaveArt(), 1)[0]; // one-shot visual banner, built on demand and reused in G.wave
  const mesh = pool.mesh; mesh.visible = true;
  G.wave = { mesh, z: ARENA.bossZ + 1.9, hit: false, t: 0, x: ARENA.x, speed: 10.5, active: true };
  mesh.position.set(ARENA.x, 0.54, G.wave.z); mesh.scale.set(1, 0.72, 1);
  Sound.sfx('waveLaunch');
  H.recordFlap({ size: 0.8, up: true, pan: 0, distance: 0.35, key: 'bossWave' });
  log('光波扫过场地 · 平台上方安全！');
}
function updateWave(dt) {
  if (!G.wave) return;
  const w = G.wave; w.t += dt; w.z += w.speed * dt;
  w.mesh.position.z = w.z;
  if (!w.hit) {
    const hp = heroPos();
    if (Math.abs(hp.x - w.x) < 8.9 && Math.abs(hp.z - w.z) < 0.95 && hp.y < 0.56) {
      w.hit = true; damagePlayer(130, '深渊狱守光波');
    }
  }
  if (w.z > ARENA.z + ARENA.r + 2.0 || w.t > 4.5) { w.mesh.visible = false; H.scene.remove(w.mesh); w.mesh.traverse?.((o) => { o.geometry?.dispose?.(); }); G.wave = null; }
}
function executeBlackClaw(target) {
  const p = bossUnit.handle.group.position;
  const slot = takePool(POOLS.claw); if (!slot) return;
  const sx = p.x + 3.2, sz = p.z + 0.4, sy = 6.0;
  const claw = { kind: 'clawStrike', slot, mesh: slot.mesh, sx, sy, sz, tx: target.x, tz: target.z, t: 0, struck: false, hit: false };
  slot.mesh.position.set(sx, sy, sz); slot.mesh.visible = true;
  G.claws.push(claw);
  Sound.sfx('clawSwing');
  H.recordFlap({ size: 0.75, up: true, pan: 0, distance: 0.35, key: 'bossClawStrike' });
}
function updateClaws(dt) {
  for (const c of G.claws.slice()) {
    c.t += dt; const u = c.t / 0.75;
    if (u < 0.34) { // lunge out
      const k = u / 0.34, x = c.sx + (c.tx - c.sx) * k, z = c.sz + (c.tz - c.sz) * k, y = c.sy + (0.4 - c.sy) * k + Math.sin(k * PI) * 1.0;
      c.mesh.position.set(x, y, z); c.mesh.rotation.z = Math.atan2(-(c.tx - c.sx), -(c.tz - c.sz)) + Math.sin(k * PI) * 0.1;
    } else if (!c.struck) {
      c.struck = true; c.mesh.position.set(c.tx, 1.4, c.tz);
      Sound.sfx('clawStrike');
      burst(c.tx, 1.8, c.tz, [C.bossClaw, C.red, C.redDark, C.goldLight], 16, 1.15);
      const hp = heroPos(); if (Math.hypot(hp.x - c.tx, hp.z - c.tz) < 2.35 && hp.y < 1.6) { damagePlayer(100, '黑爪'); }
    } else if (u > 0.55 && u < 0.9) { // retract
      const k = (u - 0.55) / 0.35, x = c.tx + (c.sx - c.tx) * k, z = c.tz + (c.sz - c.tz) * k, y = 1.4 + (c.sy - 1.4) * k;
      c.mesh.position.set(x, y, z);
    }
    if (u >= 0.95 || c.t > 1.6) { freePool(c.slot, c.mesh); G.claws.splice(G.claws.indexOf(c), 1); }
  }
}
function updateRootHoles(dt) {
  for (const h of G.rootHoles.slice()) {
    h.t -= dt;
    if (!h.struck && h.t <= 0) {
      h.struck = true; h.t = 0.0;
      const i = spikeHandles.indexOf(h.spike);
      h.spike.group.visible = true; h.spike.reset(0); h.spike.set(1, Math.max(0, i) * 0.035);
      h.strikeT = 0.2;
      Sound.sfx('spikeStrike', { throttle: 0.05 });
      H.recordFlap({ size: 0.35, up: true, pan: 0, distance: 0.5, key: 'spike' });
    }
    if (h.struck) {
      h.strikeT -= dt;
      if (!h.hit && h.strikeT <= 0.06) {
        h.hit = true; h.t = 0.0;
        const hp = heroPos();
        if (Math.hypot(hp.x - h.x, hp.z - h.z) < 1.85 && hp.y < 1.1 && !(G.jump.active && G.jump.y > 0.85)) damagePlayer(60, '树根突刺');
        burst(h.x, 1.2, h.z, [C.bossRoot, C.bossBarkLight, C.moss, C.cream], 8, 0.8);
      }
      if (h.hit) {
        h.t += dt;
        // retract after 0.35s, hide marker, fold back down
        if (h.t > 0.36 && !h.retract) { h.retract = 1; h.spike.set(0); }
        if (h.retract && h.t > 1.05) { h.spike.group.visible = false; h.marker.visible = false; G.rootHoles.splice(G.rootHoles.indexOf(h), 1); }
      }
    } else {
      // pulse warning ring opacity/scale slightly, like a paper dial ticking down
      const k = 1 + Math.sin(G.t * 6 + h.x) * 0.08; h.marker.scale.set(1.75 * k, 1.75 * k, 1);
      h.marker.material.opacity = 0.26 + 0.16 * (1 - Math.max(0, h.t) / 3) + (h.t < 0.8 ? 0.12 * Math.sin(G.t * 22) : 0);
    }
  }
}

// ---------------------------------------------------------------- game flow --------------------------------------
function startBossFight() {
  G.bossFight = true; G.bossPhase = 1;
  bossUnit.phase = 1; bossUnit.waveCd = 3.2; bossUnit.rootCd = 6.0; bossUnit.bombCd = 4.2; bossUnit.clawCd = 1.2; bossUnit.blackCd = 2.5;
  DOM.boss.classList.add('on'); DOM.obj.textContent = '击败深渊狱守，打开传送门';
  log('深渊狱守苏醒 · 浮空平台可以躲避光波');
  Sound.sfx('bossWake');
  H.recordFlap({ size: 0.9, up: true, pan: 0, distance: 0.5, key: 'bossWake' });
}
function onBossDefeated() {
  bossSolid.r = 0;
  G.bossFight = false;
  for (const h of G.rootHoles) { h.marker.visible = false; h.spike.group.visible = false; }
  G.rootHoles.length = 0;
  if (G.wave) { G.wave.mesh.visible = false; H.scene.remove(G.wave.mesh); G.wave = null; }
  DOM.boss.classList.remove('on');
  G.portalActive = true;
  portalHandle.group.visible = true;
  portalHandle.reset(0); H.fold(portalHandle, true, 0.25);
  DOM.obj.textContent = '走向深渊狱守身后的传送门';
  Sound.sfx('portalOpen');
  log('深渊狱守倒下 · 传送门展开了');
  for (let i = 0; i < 4; i++) burst(ARENA.bossX + (i - 1.5) * 1.5, 4.5, ARENA.bossZ + (i % 2) * 1.5, [C.cyan, C.cyanHot, C.goldLight, C.cream], 12, 1.3);
}
function destroyGameObjectsOnEnd() {
  // stop enemy attacks: clear projectiles, hazards and markers
  for (const p of G.projectiles) { if (p.slot) freePool(p.slot, p.mesh); p.mesh.visible = false; if (p.marker) p.marker.visible = false; }
  G.projectiles.length = 0;
  for (const m of G.markers) m.mesh.visible = false; G.markers.length = 0;
  for (const c of G.claws) freePool(c.slot, c.mesh); G.claws.length = 0;
  for (const h of G.rootHoles) { h.marker.visible = false; h.spike.group.visible = false; }
  G.rootHoles.length = 0;
  if (G.wave) { G.wave.mesh.visible = false; H.scene.remove(G.wave.mesh); G.wave = null; }
  aimLine.visible = false; slashGroup.visible = false;
  if (G.swing) { G.swing = null; heroDoll.userData.swing(-1); }
  for (const p of pellets) { p.active = false; p.mesh.visible = false; }
}
function endGame(victory, source = '') {
  if (G.ended) return;
  G.ended = victory ? 'victory' : 'dead';
  destroyGameObjectsOnEnd();
  Sound.sfx(victory ? 'victory' : 'death');
  if (victory) {
    DOM.overTitle.textContent = '第一册 · 深渊地牢 · 通关';
    DOM.overText.innerHTML = '深渊狱守化作一地纸屑，铁链坠落。<br>SR-7 走进传送门，下一页的雾林正在等待。';
    log('深渊地牢通关！');
  } else {
    DOM.overTitle.textContent = '书页合上了';
    DOM.overText.innerHTML = `SR-7 在地牢中倒下${source ? '（' + source + '）' : ''}。<br>翻开同一页，再试一次。`;
  }
  DOM.overBtn.textContent = victory ? '再走一遍' : '重新展开书页';
  DOM.overlay.classList.add('on');
}
function resetGame() {
  G.ended = null; G.endedT = 0; G.t = 0; G.endedShown = false;
  G.player.hp = 100; G.player.def = 200; G.player.invuln = 0; G.player.cdMelee = 0; G.player.cdShot = 0; G.player.cdMissile = 0; G.player.dead = false; G.player.hitFlash = 0;
  G.jump.y = 0; G.jump.vy = 0; G.jump.active = false; G.jump.doubleUsed = false; G.healSfxT = 0; G.frogCroakT = 1.45;
  for (const f of frogs) {
    f.hop = null; f.atAlt = false; f.hopCd = 0.35 + (f.seed % 0.9); f.croakT = 0;
    const g = f.handle.group; g.position.set(f.home.x, f.baseY, f.home.z); g.rotation.x = 0; g.rotation.z = 0;
  }
  for (const c of croakFx) { c.busy = false; c.t = 0; c.group.visible = false; }
  if (G.swing) { G.swing = null; heroDoll.userData.swing(-1); }
  G.bossFight = false; G.bossPhase = 1; G.portalActive = false; G.portalDone = false; G.fruitTimer = 1.5; G.stoneHealFlash = 0;
  G.logLines = []; DOM.log.innerHTML = ''; DOM.prompt.classList.remove('on'); G.promptText = ''; G.promptT = 0;
  DOM.overlay.classList.remove('on'); DOM.boss.classList.remove('on');
  DOM.obj.textContent = '穿过深渊地牢，击败深渊狱守';
  // clear transient visuals
  for (const p of G.projectiles) { if (p.slot) freePool(p.slot, p.mesh); p.mesh.visible = false; if (p.marker) p.marker.visible = false; }
  G.projectiles.length = 0; G.claws.length = 0;
  for (const m of G.markers) m.mesh.visible = false; G.markers.length = 0;
  for (const h of G.rootHoles) { h.marker.visible = false; h.spike.group.visible = false; }
  G.rootHoles.length = 0;
  if (G.wave) { G.wave.mesh.visible = false; H.scene.remove(G.wave.mesh); G.wave = null; }
  aimLine.visible = false; slashGroup.visible = false;
  for (const p of pellets) { p.active = false; p.mesh.visible = false; }
  // reset units
  riding = false; boardGroup.visible = false;
  for (const u of units) {
    u.dead = false; u.alive = true; u.hp = u.maxHp; u.def = u.defStart || 0; u.hitT = 0; u.wind = null; u.cast = null;
    u.barOn = false; if (u.bar) { u.bar.sprite.visible = false; drawUnitBar(u, true); }
    u.cd = { melee: 0, ranged: 0, spear: 0, wave: 0, aim: 0.6, claw: 0 };
    if (u.handle) {
      u.handle.group.visible = true;
      u.handle.group.rotation.set(0, u.handle.group.rotation.y, 0);
      u.handle.group.position.x = u.home.x; u.handle.group.position.z = u.home.z; u.handle.group.position.y = u.baseY;
      u.hitT = 0;
      u.handle.pivot.traverse((o) => { if (o.userData.setGlow) o.userData.setGlow(u.kind === 'treant' ? 0.55 : u.kind === 'boss' ? 1.0 : 0.8); });
    }
    if (u.kind === 'treant') { u.revealed = false; }
    if (u.kind === 'guardSpear') { u.shieldUp = true; u.shieldT = 2.3; u.downT = 0; shieldMesh.visible = true; }
    if (u.kind === 'boss') { u.phase = 1; phase2Mesh.visible = false; bossSolid.r = 2.2; bossSolid.x = ARENA.bossX; bossSolid.z = ARENA.bossZ; }
    if (u.kind === 'carp') { u.ridden = false; u.home = { x: CARP_HOME[0], z: CARP_HOME[1] }; u.lastWater = { x: CARP_HOME[0], z: CARP_HOME[1] }; }
    if (u.kind === 'archer') { u.aimT = 0; u.aimTarget = null; }
  }
  portalHandle.group.visible = false;
  for (const h of spikeHandles) h.group.visible = false;
  G.rng = P2.rng(4242); G.lastHero.set(HERO_AT[0], 0, HERO_AT[1]); G.heading = 0;
  life.reset(H.target);
}
function hint(text, dur = 2.4) { setPrompt(text, dur); }

// ---------------------------------------------------------------- input & HUD ------------------------------------
function startDungeon() {
  if (G.inGame) return;
  G.inGame = true; G.started = true;
  document.body.classList.add('playing');
  H.setOpen(true);
  H.recordFlap({ size: 0.9, up: true, pan: 0, distance: 0.15, key: 'bookOpen' });
  Sound.start();
  if (!flags.TEST) {
    log('WASD 行走 · SPACE 跳跃 · J 光刃 · K 霰射 · U 飞弹 · I 骑乘');
    hint('第一册 · 深渊地牢 — 沿石径穿过暗渠与深井，击败尽头的深渊狱守', 4.0);
    updateHud();
  }
}
function restartPage() {
  DOM.overlay.classList.remove('on');
  if (window.__papercraft) {
    window.__papercraft.restart();
    window.__papercraft.setOpen(true);
    if (!flags.TEST) { hint('书页重新展开 · 再试一次', 2.0); updateHud(); }
  } else location.reload();
}
DOM.overBtn.addEventListener('click', restartPage);
for (const [act, box] of Object.entries(DOM.skillBox)) {
  box.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    if (act === 'jump') doJump();
    else if (act === 'melee') tryMelee();
    else if (act === 'shot') tryShot();
    else if (act === 'missile') tryMissile();
    else if (act === 'mount') toggleMount();
  });
}
addEventListener('keydown', (e) => {
  if (e.repeat) return;
  if (!G.inGame) return;
  if (e.code === 'Space') { e.preventDefault(); doJump(); }
  else if (e.code === 'KeyJ') tryMelee();
  else if (e.code === 'KeyK') tryShot();
  else if (e.code === 'KeyU') tryMissile();
  else if (e.code === 'KeyI') toggleMount();
  else if (e.code === 'KeyM') { const muted = Sound.toggleMute(); log(muted ? '声音已静音 (M)' : '声音已开启 (M)'); }
  else if (e.code === 'KeyR') { if (G.ended || e.shiftKey) restartPage(); }
});
let hudCache = '';
function updateHud() {
  const p = G.player, b = bossUnit;
  const hpPct = Math.max(0, Math.min(100, p.hp / p.maxHp * 100)), defPct = Math.max(0, Math.min(100, p.def / p.maxDef * 100));
  DOM.hpFill.style.width = hpPct + '%'; DOM.defFill.style.width = defPct + '%';
  DOM.hpNum.textContent = `${Math.ceil(p.hp)} / ${p.maxHp}`; DOM.defNum.textContent = `${Math.ceil(p.def)} / ${p.maxDef}`;
  if (G.bossFight && !b.dead) {
    DOM.bossFill.style.width = Math.max(0, Math.min(100, b.hp / b.maxHp * 100)) + '%';
    DOM.bossPhase.textContent = b.phase === 2 ? '二阶段 · 黑爪觉醒' : '一阶段';
  }
  DOM.cd.jump.textContent = !G.jump.active ? '就绪' : (G.jump.doubleUsed ? '下落' : '二段');
  DOM.cd.melee.textContent = p.cdMelee > 0 ? p.cdMelee.toFixed(1) + 's' : '就绪';
  DOM.cd.shot.textContent = p.cdShot > 0 ? p.cdShot.toFixed(1) + 's' : '就绪';
  DOM.cd.missile.textContent = p.cdMissile > 0 ? p.cdMissile.toFixed(1) + 's' : '就绪';
  DOM.cd.mount.textContent = riding ? '骑乘中' : '岸边 I';
  DOM.skillBox.jump.classList.toggle('cooling', G.jump.active && G.jump.doubleUsed);
  DOM.skillBox.melee.classList.toggle('cooling', p.cdMelee > 0);
  DOM.skillBox.shot.classList.toggle('cooling', p.cdShot > 0);
  DOM.skillBox.missile.classList.toggle('cooling', p.cdMissile > 0);
  DOM.skillBox.mount.classList.toggle('cooling', !riding && !carpUnit.dead && Math.hypot(heroPos().x - carpUnit.handle.group.position.x, heroPos().z - carpUnit.handle.group.position.z) > 4.6);
  DOM.prompt.textContent = G.promptText;
  DOM.prompt.classList.toggle('on', G.promptT > 0 && !!G.promptText);
}

// ---------------------------------------------------------------- main step hook ----------------------------------
H.onStep((t, dt) => {
  G.t = t;
  updateCameraTransition(dt);
  const camZ = H.target ? H.target.z : heroPos().z;
  zoneCullT -= dt;
  if (!(Math.abs(camZ - zoneCullZ) < 1.5) || zoneCullT <= 0) { zoneCullZ = camZ; zoneCullT = 0.25; updatePropZoneCull(camZ); }
  if (!G.inGame) return;
  const p = G.player, hp = heroPos();
  // cooldowns & timers
  p.cdMelee = Math.max(0, p.cdMelee - dt); p.cdShot = Math.max(0, p.cdShot - dt); p.cdMissile = Math.max(0, p.cdMissile - dt);
  p.invuln = Math.max(0, p.invuln - dt); p.hitFlash = Math.max(0, p.hitFlash - dt);
  if (G.promptT > 0) G.promptT -= dt;
  if (damageWaveShake > 0) damageWaveShake = Math.max(0, damageWaveShake - dt);
  // vertical jump / double-jump boost (SR-7 hovers, so the second press gives a jet lift)
  const jmp = G.jump;
  if (jmp.active) {
    jmp.vy -= 26 * dt; jmp.y += jmp.vy * dt;
    if (jmp.y <= 0) {
      jmp.y = 0; jmp.vy = 0; jmp.active = false; jmp.doubleUsed = false;
      Sound.sfx('land');
      const h2 = heroPos(); burst(h2.x, 0.3, h2.z, [C.cream, C.leafC, C.cyanHot], 4, 0.5);
    }
  }
  if (jmp.y > 0) H.hero.group.position.y += jmp.y;
  // light-saber swing: hero pose + a cyan crescent that rotates with his heading and sweeps across his FRONT
  if (G.swing) {
    const s = G.swing; s.t += dt;
    const prog = Math.min(1, s.t / s.dur);
    heroDoll.userData.swing(prog);
    const fx = Math.sin(s.heading), fz = Math.cos(s.heading);
    const sweep = Math.min(1, prog / 0.72), e2 = sweep * sweep * (3 - 2 * sweep);
    slashGroup.position.set(hp.x, 0.06 + jmp.y, hp.z);
    slashGroup.rotation.set(0, s.heading, 0);
    slashMesh.position.y = 1.58; slashCore.position.y = 1.6;
    slashSweep.rotation.y = 0.72 - 1.44 * e2;          // right-to-left across the facing direction
    slashGroup.scale.setScalar(0.84 + 0.28 * Math.min(1, prog / 0.55));
    slashGroup.visible = prog > 0.05 && prog < 0.82;
    if (!s.hit && prog >= 0.36) {
      s.hit = true;
      const hits = damageNearestInArc(hp, s.heading, 3.55, 0.05, 40, 'hero');
      if (hits > 0) Sound.sfx('saberHit');
      burst(hp.x + fx * 2.0, 1.7 + jmp.y, hp.z + fz * 2.0, [C.cyanHot, C.cream, C.cyan], 5, 0.65);
    }
    if (prog >= 1) { G.swing = null; heroDoll.userData.swing(-1); slashGroup.visible = false; }
  }
  if (G.started) {
    // riding: when the hero reaches the far bank after crossing water, dismount automatically
    if (riding) {
      if (inWater(hp.x, hp.z)) { uCarp.hasBeenInWater = true; uCarp.lastWater.x = hp.x; uCarp.lastWater.z = hp.z; }
      else if (uCarp.hasBeenInWater) dismountCarp();
    }
    // stone healing prompt / carp prompt / portal prompt
    let prompt = '';
    if (G.ended) prompt = '';
    else if (riding) prompt = inWater(hp.x, hp.z) ? '骑乘暗渠盲鳗渡水中 · 到岸自动下坐骑' : '按 I 下坐骑';
    else if (!carpUnit.dead && !inWater(hp.x, hp.z) && Math.hypot(hp.x - carpUnit.handle.group.position.x, hp.z - carpUnit.handle.group.position.z) < 4.6) prompt = '按 I 骑乘暗渠盲鳗';
    else if (G.portalActive && Math.hypot(hp.x - PORTAL_AT[0], hp.z - PORTAL_AT[1]) < 3.6) prompt = '走向传送门 · 离开深渊地牢';
    else if (Math.hypot(hp.x - STONE_AT[0], hp.z - STONE_AT[1]) < 7.2 && p.hp < p.maxHp) prompt = '符文泉草丛回血 +1 HP/s · 小心果实';
    if (prompt) { if (G.promptText !== prompt || G.promptT <= 0) { G.promptText = prompt; G.promptT = 0.25; } }
    if (G.portalActive && !G.portalDone && Math.hypot(hp.x - PORTAL_AT[0], hp.z - PORTAL_AT[1]) < 2.2 && hp.y < 1.4) { G.portalDone = true; endGame(true); }
  }
  // update enemies, projectiles, hazards, vfx, frogs & ambient croaks
  for (const u of units) updateEnemy(u, dt, t);
  updateUnitBars();
  updateProjectiles(dt); updateMarkers(dt); updateClaws(dt); updateRootHoles(dt); updateWave(dt);
  updateFrogs(dt, t, hp);
  G.frogCroakT -= dt;
  if (G.frogCroakT <= 0 && frogs.length) {
    G.frogCroakT = 4.2 + G.rng() * 4.8;
    const pool = frogs.filter((f) => !f.hop);
    if (pool.length) {
      const near = pool.filter((f) => Math.hypot(f.handle.group.position.x - hp.x, f.handle.group.position.z - hp.z) < 13);
      const pickFrom = near.length ? near : pool;
      let best = pickFrom[0], bd = Math.hypot(best.handle.group.position.x - hp.x, best.handle.group.position.z - hp.z);
      for (const f of pickFrom) { const d = Math.hypot(f.handle.group.position.x - hp.x, f.handle.group.position.z - hp.z); if (d < bd) { bd = d; best = f; } }
      triggerFrogCroak(best);
    }
  }
  // pellets
  for (const pl of pellets) {
    if (!pl.active) continue; pl.t += dt; const u = pl.t / pl.life;
    pl.mesh.position.set(pl.ox + pl.vx * pl.t, 1.65, pl.oz + pl.vz * pl.t);
    if (u >= 1) { pl.active = false; pl.mesh.visible = false; } else pl.mesh.scale.setScalar(Math.max(0.05, 1 - u * 0.65));
  }
  // HUD at ~10 Hz
  if (!flags.TEST) { if ((Math.floor(t * 12) !== Math.floor((t - dt) * 12))) updateHud(); }
  // if ended, ensure timers don't keep dropping hp etc.
});

H.onRestart(() => resetGame());
H.onRestart(() => life.reset(H.target));

// life update hook (after game hook so units/camera are set); registered once
H.onStep((t, dt) => life.update(dt, H.target));

// ---------------------------------------------------------------- initial overview → centered follow transition --------
// The game opens on the authored overview with SR-7 in the lower-right of the diorama. As soon as the player starts
// moving, the camera target eases from the overview target onto SR-7 over ~1.8 s, then keeps him centered.
const CAMT = { started: false, p: 0, dur: 2.2, from: new THREE.Vector3(...VIEW_TARGET), center: new THREE.Vector3() };
function updateCameraTransition(dt) {
  if (CAPTURE_MODE || !G.inGame || !H.hero) return;
  const hp = H.hero.group.position;
  CAMT.center.set(hp.x, 1.5 + (H.heroPos ? H.heroPos.y : 0) * 0.5, hp.z);
  if (!CAMT.started) {
    if (Math.hypot(hp.x - HERO_AT[0], hp.z - HERO_AT[1]) <= 0.18) return;
    CAMT.started = true; CAMT.p = 0; CAMT.from.copy(H.target);
  }
  if (CAMT.p < 1 && dt > 0) CAMT.p = Math.min(1, CAMT.p + dt / CAMT.dur);
  const k = CAMT.p >= 1 ? 1 : CAMT.p * CAMT.p * CAMT.p * (CAMT.p * (CAMT.p * 6 - 15) + 10);
  H.target.set(
    CAMT.from.x + (CAMT.center.x - CAMT.from.x) * k,
    CAMT.from.y + (CAMT.center.y - CAMT.from.y) * k,
    CAMT.from.z + (CAMT.center.z - CAMT.from.z) * k
  );
}
H.onRestart(() => { CAMT.started = false; CAMT.p = 0; CAMT.from.set(...VIEW_TARGET); });

// ---------------------------------------------------------------- adaptive render quality ------------------------------
// Cap high-DPI rendering at 1.5x and step the scale down automatically if frame time drops below ~32 fps.
const PERF = { scale: 1, cap: 1.5, baseDpr: Math.min(2, window.devicePixelRatio || 1), lowT: 0, highT: 0, cool: 0, min: 0.45 };
function applyRenderQuality() {
  const P = window.__papercraft;
  if (!P || !P.post || !P.post.renderer || !P.frame) return;
  const r = P.post.renderer;
  const pr = Math.max(0.5, Math.min(PERF.baseDpr, PERF.cap) * PERF.scale);
  if (Math.abs(r.getPixelRatio() - pr) > 0.012) {
    r.setPixelRatio(pr);
    r.setSize(P.frame.w, P.frame.h, false);
    P.post.setSize(P.frame.w, P.frame.h);
  }
}
window.addEventListener('resize', () => setTimeout(applyRenderQuality, 0));
H.onStep((t, dt) => {
  if (CAPTURE_MODE || !G.inGame || G.ended) return;
  if (!(dt > 0.004 && dt < 0.12)) return;
  if (PERF.cool > 0) { PERF.cool -= dt; return; }
  if (dt > 1 / 33) { PERF.lowT += dt; PERF.highT = 0; }
  else if (dt < 1 / 52) { PERF.highT += dt; PERF.lowT = Math.max(0, PERF.lowT - dt * 0.35); }
  else { PERF.lowT = Math.max(0, PERF.lowT - dt * 0.25); PERF.highT = Math.max(0, PERF.highT - dt * 0.25); }
  if (PERF.lowT > 1.15 && PERF.scale > PERF.min) {
    PERF.scale = Math.max(PERF.min, PERF.scale - 0.14); PERF.lowT = 0; PERF.highT = 0; PERF.cool = 1.4; applyRenderQuality();
  } else if (PERF.highT > 6 && PERF.scale < 1) {
    PERF.scale = Math.min(1, PERF.scale + 0.06); PERF.highT = 0; PERF.cool = 3.0; applyRenderQuality();
  }
});

// ---------------------------------------------------------------- test branch & start -------------------------------
if (flags.TEST) {
  const sk = ART.skeletonArt(), tr = ART.treantArt();
  popup(sk.pts, sk.paint, { x: -1.2, z: -2.2, scale: 0.9, sway: 0.1 });
  popup(tr.pts, tr.paint, { x: 5.6, z: -2.8, scale: 0.85, sway: 0.2 });
  addBush(1.6, -1.2, { scale: 0.9, yaw: 0.2 });
  addCard(SETS.rocks, 4.4, -1.4, { scale: 0.85, yaw: 0.1 });
  addTree(-4.4, -5.6, { variant: 2, scale: 0.9 });
  popup(DART.chainSpikeArt().pts, DART.chainSpikeArt().paint, { x: 6.8, z: -5.8, scale: 0.8, sway: 0 });
}

H.start();
resetGame();
applyRenderQuality();
startDungeon();
// debug / test hooks
window.__papercraft.game = {
  state: G, units, boss: bossUnit, stone: stoneUnit, carp: carpUnit, arena: ARENA, portal: portalHandle, heroHandle,
  damageBoss(n = 3000) { applyDamageToUnit(bossUnit, n, 'hero'); },
  startBoss: () => { window.__papercraft?.place(ARENA.x, ARENA.z + 6.0); startBossFight(); },
  killAll() { for (const u of units) if (u !== bossUnit && u !== stoneUnit && u !== carpUnit) { u.hp = 0; killUnit(u, 'hero'); } },
  reveal() { for (const u of units) if (u.kind === 'treant') revealTreant(u); },
  win() { if (!G.portalActive) { bossUnit.hp = 0; killUnit(bossUnit, 'hero'); } },
  openPortal() { onBossDefeated(); },
  melee: tryMelee, shot: tryShot, missile: tryMissile, mount: toggleMount, jump: doJump, start: startDungeon,
  audio: Sound, frogs, perf: PERF,
};
