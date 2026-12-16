/*
 * WUYIN FOREST (雾隐森林) — a small three.js pop-up book game from CR-2026-001.
 *
 * PAPER SPEC
 * BRIEF      A brighter, quieter, damp misty forest than the dungeon: charcoal-black branches, muted moss greens,
 *            sparse gold (Zeus guards) and red (eyes / warning lines) accents, intermittent paper mist; floating
 *            Creation Stone with a grassy top; one stream with a Cloud Carp mount; a giant Tree King arena beyond.
 * SUBJECT    A pop-up book diorama of Wuyin Forest: a winding parchment path leads through an ambushed glade, a
 *            minotaur clearing, temple ruins, a carp crossing, the Creation Stone, and finally the Tree King's ring.
 *            The reader looks down into the model from above, following SR-7, a small white/cyan paper robot.
 * STOCK      neutral warm-cool cardstock (#eef0e2 sheet under every print); one quiet fibre; dead matte.
 * PALETTE    ground light #b7c2aa / dark #93a389 / washes #9fb092 #c6cdb6; path #d8d0b4; water #5e9fa4 → #2f6f78;
 *            lead family muted moss #3f6148 #567a50 #7c9866 #2f4a3c, olive #8e9c5e; bark #3f3a32 #2e2823;
 *            stone #8c948c #b2b7aa #59635c; gold #c9a24a #e8cf88; red #b8463a; cream #eee6cf; cyan #63d7e2;
 *            ink #241f1a; shadow/leak #2d3f30; haze #a8b5a2; mist #e6eadb.
 * LIGHT      misty morning key #fff0d2 2.9 from (-0.78, 0.86, 0.52) ≈58 deg off camera, 51 deg up; cool sage fill
 *            #cfdad2 0.85; sky #e8efe1 / ground #7f8a6e 0.5; leak #2d3f30 (deep olive-teal); haze #a8b5a2 36-98, 0.32.
 * LENS       fov 26, pitch 47, dist 66, 16:9 authored; sharp band ~40%, max blur 18 px @1080; big blurred foreground
 *            trees and bushes overlap the bottom edge; ground runs past every edge.
 * FORMAT     1920x1080 web game (60 fps); the same world reframes for 9:16 / 1:1 through ?size or ?aspect.
 * GROUND     printed mossy forest floor: torn moss patches, a winding torn parchment path with a darker fringe,
 *            a torn-bank stream with ripples, reeds and lily pads, packed-earth boss ring with root runes.
 * LAYOUT     a long serpentine route (south entrance → ruins → jetty & stream → four sweeping forest bends → far
 *            north boss ring): slow path start, scattered encounters ~14+ units apart along the road, optional
 *            Creation Stone side glade, Tree King ring with two low platforms, giant landmark tree and portal
 *            behind at the far end. Hero starts bottom-right in the authored overview; on first movement the follow
 *            camera glides smoothly to keep him centred.
 * MOTION     every piece rises on its hinge (default FlapSpring), hero walks/turns with paper stride, enemies slide
 *            and wobble, projectiles rotate/slide, spikes/portal fold up on hinges, mist/leaves drift on the fixed clock.
 * LIFE       falling moss/olive leaves, glowing pollen/spores, drifting paper mist banks, cloud shadows, a few fireflies.
 * TYPES      cards (props, mushrooms, enemies, projectiles); layered cards (bushes, Creation Stone grass);
 *            full crosses (broadleaf trees, pines, treant-card, boss); half cross / layered mound (boulders);
 *            prism folds (ruin columns); quarter cross (ruin wall with a cut arch); built platforms on posts
 *            (jetty, arena platforms); printed water; drawn hero T-model.
 * SOUND      harness paper flaps on rises/deaths/portal + quiet footsteps; no separate music file.
 * BANNED     gloss, pure white/black, neon greens, flat vector fills, sticker rims, horizon/book edge, HUD chrome,
 *            grey shadows, borrowed countryside shapes/hexes.
 * QA         ?test card, overview, midrise, key, boss arena, stream/carp, walk; measure.py day gates + palette.
 */
import * as P2 from './lib/paperkit-2d.js';
import { makeCard, layeredCard, platform, prismFold, crossCard, clusterLayout } from './lib/paperkit-3d.js';
import { createLife } from './lib/paper-life.js';
import { createHarness } from './harness.js';
import * as ART from './src/art.js';
import { buildHero } from './src/hero.js';
import { createGameAudio } from './src/audio.js?v=20261216-book1';

const { C } = ART;
const D = P2.draw2;
const sh = P2.shade;
const PI = Math.PI;

// ---------------------------------------------------------------- map geometry ------------------------------------
const HERO_AT = [13.2, 6.2];
// An extended serpentine forest route: south glades/ruins, the stream crossing, four north bends, then a second
// stretch across the Whisper Pond, waystone ruins and ruins Shrine before the Tree King's ring at the far end.
const ARENA = { x: 4.2, z: -126.4, r: 8.6, bossX: 4.2, bossZ: -128.9 };
const PORTAL_AT = [4.2, -131.3];
const STONE_AT = [-8.2, -16.6];
const POND = { x: -15.6, z: -91.4, rx: 3.2, rz: 2.6 };
const pondIn = (x, z, pad = 0) => ((x - POND.x) / (POND.rx + pad)) ** 2 + ((z - POND.z) / (POND.rz + pad)) ** 2 < 1;
const CARP_HOME = [4.2, -8.3];
const JETTY = { x: 4.0, z: -4.25, w: 2.7, d: 3.5, h: 0.55 };
const STREAM_HALF = 2.9;
const streamZ = (x) => -9.8 + Math.sin(x * 0.18 + 0.4) * 1.6 + Math.sin(x * 0.3) * 0.9;
const inWater = (x, z) => Math.abs(z - streamZ(x)) < STREAM_HALF;
const circlePts = (cx, cz, r, n = 30, wob = 0.05, ph = 0) => Array.from({ length: n }, (_, i) => {
  const a = i / n * PI * 2, w = 1 + wob * Math.sin(a * 3 + ph) + wob * 0.5 * Math.sin(a * 5 + ph * 2);
  return [cx + Math.cos(a) * r * w, cz + Math.sin(a) * r * w];
});
const southPath = P2.pathLine([[17.4, 10.4], [13.4, 6.4], [9, 3.6], [4, 1.6], [-2, -0.4], [-8, -1.8], [-12, -4.1], [-15.4, -6.1], [-12.2, -5.0], [-6, -4.7], [0, -5.0], [3.2, -4.5]], { step: 0.6 });
const northPath = P2.pathLine([[4.0, -10.9], [9.6, -13.4], [11.6, -17.2], [10.2, -21.4], [5.6, -24.2], [-0.8, -24.8], [-7.0, -24.4], [-12.4, -26.4], [-15.0, -30.4], [-13.2, -34.6], [-8.4, -37.4], [-2.0, -38.0], [4.4, -38.8], [9.6, -41.0], [10.8, -45.2], [7.6, -49.4], [2.2, -51.2], [-4.0, -50.8], [-9.8, -52.0], [-13.2, -55.8], [-10.4, -59.6], [-5.2, -60.6], [0.0, -60.6], [4.0, -59.8], [8.4, -61.4], [11.8, -64.8], [11.6, -69.2], [8.4, -72.4], [3.2, -73.6], [-2.4, -73.0], [-7.8, -74.2], [-12.6, -77.2], [-14.4, -81.6], [-11.8, -85.8], [-7.0, -87.6], [-1.6, -87.8], [3.8, -89.4], [8.4, -92.4], [10.4, -96.6], [8.6, -100.8], [4.2, -103.0], [-1.2, -103.2], [-6.6, -104.8], [-10.8, -108.2], [-11.4, -112.8], [-8.0, -116.0], [-2.8, -117.2], [2.8, -116.8], [4.2, -118.6]], { step: 0.6 });
const pathDist = (x, z) => Math.min(southPath.dist(x, z), northPath.dist(x, z));
const streamDist = (x, z) => Math.abs(z - streamZ(x)) - STREAM_HALF;
const arenaDist = (x, z) => Math.hypot(x - ARENA.x, z - ARENA.z) - ARENA.r;

let riding = false;

// ---------------------------------------------------------------- harness ----------------------------------------
const QP = new URLSearchParams(location.search);
const SKIP_MENU = QP.has('capture') || QP.has('test') || QP.has('start');
if (SKIP_MENU) document.documentElement.classList.add('skip-fade');
const AUDIO_ENABLED = !QP.has('capture') && !QP.has('test');
const Sound = createGameAudio({ enabled: AUDIO_ENABLED });
const H = createHarness({
  bounds: { x0: -48, x1: 50, z0: -150, z1: 26 }, ground: C.ground, stock: '#eef0e2',
  view: { pitch: 42, dist: 68, target: [0, 1.5, -8], follow: [0, 0] }, testView: { dist: 34, target: [2, 1.5, -3] },
  play: true, walk: { step: 0.9, radius: 0.6 }, autoOpen: SKIP_MENU,
  walkArea: { x0: -20, x1: 21, z0: -133.5, z1: 20 },
  subject: HERO_AT,
  light: { key: '#fff0d2', keyIntensity: 2.9, keyDir: [-0.78, 0.86, 0.52], fill: '#cfdad2', fillIntensity: 0.85, fillDir: [0.45, 0.5, 1.0],
    sky: '#e8efe1', ground: '#7f8a6e', skyIntensity: 0.5, leak: '#2d3f30', softness: 0.26, maxPenumbra: 1.4 },
  lens: { haze: C.haze, hazeStart: 36, hazeEnd: 98, hazeAmount: 0.32, focusBand: 0.3, ramp: 0.3, maxBlur: 18,
    tint: [1.02, 0.99, 0.97], saturation: 0.95, greenDesat: 0.18, exposure: 0.84, contrast: 1.16, vignette: 0.145 },
});
const { walk, flags } = H;
const THREE = H.THREE;
const popup = (pts, paint, o = {}) => H.popup(pts, paint, { res: 0.95, edge: 0.062, ...o });

// ---------------------------------------------------------------- zone culling for the long map ----------------
// Decor is bucketed by world z and only shown within ~40 units of the camera target; the far parts of the expanded
// forest are neither drawn nor rendered into the shadow map until SR-7 walks near them.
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
  washes([C.wash, C.wash, C.washWarm, C.washWarm, C.mossDeep]);
  const blob = (cx, cz, rx, rz, ph, col, fringe = 'rgba(238,239,220,0.5)') => {
    const pts = Array.from({ length: 26 }, (_, i) => { const a = i / 26 * PI * 2, w = 1 + 0.13 * Math.sin(a * 3 + ph) + 0.07 * Math.sin(a * 5 + ph * 2); return [cx + Math.cos(a) * rx * w, cz + Math.sin(a) * rz * w]; });
    torn(pts, col, fringe);
  };
  // dark mossy patches and paler clearings
  for (const [x, z, rx, rz, ph, col] of [[-19, 2, 7, 4, 1, '#8da083'], [16, -14, 8, 5, 2, '#8aa080'], [-20, -18, 7, 4.5, 3, '#889c7c'], [14, 6, 5, 3, 4, '#c2cab3'], [-2, -22, 6, 3.5, 5, '#c6ccb7'], [-8, -1, 5, 3, 6, '#90a284'], [10, -28, 6, 3, 7, '#84977a'], [-22, 8, 4.5, 2.5, 8, '#c4ccb3'], [10, -16, 5, 3.5, 1.7, '#c6ccb7'], [-14, -30, 6, 4, 2.4, '#c4ccb3'], [9, -42, 6, 4, 3.6, '#c2cab3'], [-12, -53, 6, 4, 4.8, '#c6ccb7'], [2, -66, 10, 8, 5.9, '#bcc4ae'], [10, -68, 6, 4.5, 1.2, '#8da083'], [-8, -82, 6, 4, 2.2, '#c4ccb3'], [8, -94, 6, 4, 3.4, '#c2cab3'], [-6, -109, 6, 4.5, 4.6, '#84977a'], [4, -126, 11, 9, 5.8, '#bcc4ae'], [-16, -121, 5, 3.5, 6.7, '#c6ccb7'], [16, -112, 5, 3.5, 7.6, '#c4ccb3']]) blob(x, z, rx, rz, ph, col);
  // boss ring packed earth + rune rings + root cracks
  torn(circlePts(ARENA.x, ARENA.z, ARENA.r + 0.5, 34, 0.045, 0.7), '#b0a88d', 'rgba(240,236,214,0.7)');
  torn(circlePts(ARENA.x, ARENA.z, ARENA.r - 0.9, 34, 0.03, 2.1), '#a79f85', 'rgba(240,236,214,0.35)');
  g.save();
  g.strokeStyle = P2.rgba('#6c6350', 0.42); g.lineWidth = 0.16 * ppu; g.beginPath(); g.arc(X(ARENA.x), Z(ARENA.z), (ARENA.r - 1.5) * ppu, 0, PI * 2); g.stroke();
  g.strokeStyle = P2.rgba('#7e6f4e', 0.5); g.lineWidth = 0.1 * ppu;
  for (let k = 0; k < 14; k++) { const a = k / 14 * PI * 2 + 0.2; g.beginPath(); g.arc(X(ARENA.x + Math.cos(a) * (ARENA.r - 2.35)), Z(ARENA.z + Math.sin(a) * (ARENA.r - 2.35)), 0.3 * ppu, 0, PI * 2); g.stroke(); }
  for (let k = 0; k < 10; k++) { const a = k * 0.7 + 0.1; g.beginPath(); g.moveTo(X(ARENA.x + Math.cos(a) * (ARENA.r - 1.8)), Z(ARENA.z + Math.sin(a) * (ARENA.r - 1.8))); g.quadraticCurveTo(X(ARENA.x + Math.cos(a + 0.15) * (ARENA.r - 2.6)), Z(ARENA.z + Math.sin(a + 0.15) * (ARENA.r - 2.6)), X(ARENA.x + Math.cos(a - 0.22) * (ARENA.r - 3.2)), Z(ARENA.z + Math.sin(a - 0.22) * (ARENA.r - 3.2))); g.stroke(); }
  g.restore();
  // temple flagstones
  torn(circlePts(-15.2, -6.4, 4.4, 16, 0.08, 1.3), '#a6ab9b', 'rgba(236,236,220,0.6)');
  g.strokeStyle = P2.rgba('#6f7568', 0.4); g.lineWidth = 0.07 * ppu;
  for (let k = 0; k < 7; k++) { g.beginPath(); const y = Z(-9.4 + k * 0.9); g.moveTo(X(-18.8), y); g.lineTo(X(-11.8), y); g.stroke(); }
  for (let k = 0; k < 8; k++) { g.beginPath(); const x = X(-18.8 + k * 1.0); g.moveTo(x, Z(-9.4)); g.lineTo(x + (k % 2 ? 0.3 : -0.2) * ppu, Z(-4.2)); g.stroke(); }
  // waystone ruins & northern shrine flagstones
  for (const [fx, fz, fr] of [[15.6, -67.4, 4.0], [-16.0, -109.4, 4.2]]) {
    torn(circlePts(fx, fz, fr, 16, 0.08, 1.9), '#a6ab9b', 'rgba(236,236,220,0.55)');
    g.strokeStyle = P2.rgba('#6f7568', 0.36); g.lineWidth = 0.07 * ppu;
    for (let k = 0; k < 5; k++) { g.beginPath(); g.moveTo(X(fx - fr * 0.72), Z(fz - fr * 0.6 + k * fr * 0.3)); g.lineTo(X(fx + fr * 0.72), Z(fz - fr * 0.6 + k * fr * 0.3)); g.stroke(); }
    for (let k = 0; k < 5; k++) { const x = X(fx - fr * 0.72 + k * fr * 0.36); g.beginPath(); g.moveTo(x, Z(fz - fr * 0.6)); g.lineTo(x + (k % 2 ? 0.25 : -0.18) * ppu, Z(fz + fr * 0.6)); g.stroke(); }
  }
  // paths: darker fringe, torn pale strip, worn pale centre
  for (const p of [southPath, northPath]) {
    line(p.pts, 3.15, P2.rgba(C.pathEdge, 0.2));
    torn(bandOf(p.pts, 1.35), C.path, 'rgba(247,243,224,0.65)');
    line(p.pts, 0.28, P2.rgba('#f6f1dc', 0.45));
  }
  for (let k = 0; k < 760; k++) {
    const p = k % 2 ? southPath : northPath, q = p.pts[Math.floor(rnd() * p.pts.length)], x = q[0] + (rnd() - 0.5) * 1.9, z = q[1] + (rnd() - 0.5) * 1.9;
    g.fillStyle = rnd() < 0.55 ? P2.rgba('#8b7e63', 0.5) : P2.rgba('#fbf6e4', 0.6);
    g.beginPath(); g.ellipse(X(x), Z(z), (0.05 + rnd() * 0.06) * ppu, (0.03 + rnd() * 0.04) * ppu, rnd() * 3, 0, PI * 2); g.fill();
  }
  // the stream: torn pale bank, teal water, deeper channel, ripples, foam line
  const linePts = Array.from({ length: 97 }, (_, i) => [-48 + i, streamZ(-48 + i)]);
  water(bandOf(linePts, STREAM_HALF), { colors: [C.water, C.waterDeep], rim: C.waterRim, rimPts: bandOf(linePts, STREAM_HALF * 1.26),
    deepPts: bandOf(linePts, STREAM_HALF * 0.54), flow: 0.04, foam: 'rgba(238,240,220,0.62)', markColor: 'rgba(240,244,226,0.78)', density: 1.35 });
  // lily pads & water stones printed on the stream (sparse, clustered)
  for (let k = 0; k < 26; k++) {
    const x = -23 + rnd() * 46, z = streamZ(x) + (rnd() - 0.5) * STREAM_HALF * 1.3;
    if (Math.abs(x - 4) < 2.2) continue;
    const rr = (0.18 + rnd() * 0.16) * ppu, a = rnd() * PI * 2;
    g.fillStyle = k % 3 ? P2.mix(C.leafB, C.leafC, 0.3) : sh(C.leafA, 0.1); g.beginPath(); g.moveTo(X(x), Z(z)); g.arc(X(x), Z(z), rr, a, a + 5.6); g.closePath(); g.fill();
    if (k % 5 === 0) { g.fillStyle = C.cream; g.beginPath(); g.arc(X(x) + rr * 0.3, Z(z) - rr * 0.2, rr * 0.24, 0, 7); g.fill(); }
  }
  for (let k = 0; k < 18; k++) {
    const x = -24 + rnd() * 48, sd = rnd() < 0.5 ? -1 : 1, z = streamZ(x) + sd * (STREAM_HALF + 0.3 + rnd() * 0.8);
    g.fillStyle = rnd() < 0.5 ? C.stoneDark : C.stone; g.beginPath(); g.ellipse(X(x), Z(z), (0.14 + rnd() * 0.2) * ppu, (0.08 + rnd() * 0.1) * ppu, rnd() * 3, 0, 7); g.fill();
  }
  // Whisper Pond: a torn-bank forest pond west of the second stretch, with printed lily pads and bank stones
  {
    const pondPts = Array.from({ length: 34 }, (_, i) => {
      const a = i / 34 * PI * 2, w = 1 + 0.08 * Math.sin(a * 3 + 0.7) + 0.05 * Math.sin(a * 5 + 0.2);
      return [POND.x + Math.cos(a) * POND.rx * w, POND.z + Math.sin(a) * POND.rz * w];
    });
    const about = (k) => pondPts.map(([x, z]) => [POND.x + (x - POND.x) * k, POND.z + (z - POND.z) * k]);
    water(pondPts, { colors: [C.water, C.waterDeep], rim: C.waterRim, rimPts: about(1.14), deepPts: about(0.55), edge: 'torn',
      flow: 0.9, foam: 'rgba(238,240,220,0.62)', markColor: 'rgba(240,244,226,0.8)', density: 1.0 });
    for (let k = 0; k < 9; k++) {
      const a = k * 2.39 + rnd() * 0.7, rr = 0.72 + rnd() * 0.22;
      const x = POND.x + Math.cos(a) * POND.rx * rr, z = POND.z + Math.sin(a) * POND.rz * rr;
      const rp = (0.16 + rnd() * 0.13) * ppu, aa = rnd() * PI * 2;
      g.fillStyle = k % 3 ? P2.mix(C.leafB, C.leafC, 0.3) : sh(C.leafA, 0.1); g.beginPath(); g.moveTo(X(x), Z(z)); g.arc(X(x), Z(z), rp, aa, aa + 5.6); g.closePath(); g.fill();
      if (k % 4 === 0) { g.fillStyle = C.cream; g.beginPath(); g.arc(X(x) + rp * 0.3, Z(z) - rp * 0.2, rp * 0.24, 0, 7); g.fill(); }
    }
    for (let k = 0; k < 12; k++) {
      const a = k * 0.53 + 0.2, x = POND.x + Math.cos(a) * (POND.rx + 0.35), z = POND.z + Math.sin(a) * (POND.rz + 0.3);
      g.fillStyle = k % 2 ? C.stoneDark : C.stone; g.beginPath(); g.ellipse(X(x), Z(z), (0.12 + rnd() * 0.15) * ppu, (0.07 + rnd() * 0.08) * ppu, rnd() * 3, 0, 7); g.fill();
    }
  }
  // grass ticks, tiny flowers, mushrooms and moss dots in drifts
  drifts((x, y) => {
    const r = rnd();
    if (r < 0.62) { g.strokeStyle = P2.rgba(rnd() < 0.5 ? '#5f7350' : '#8c9c68', 0.8); g.lineWidth = 1.5; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (rnd() - 0.5) * 3.4, y - 5 - rnd() * 5); g.stroke(); }
    else if (r < 0.84) { g.fillStyle = rnd() < 0.5 ? '#e9dfbe' : '#d9b450'; for (let q = 0; q < 4; q++) { const t = q / 4 * PI * 2; g.beginPath(); g.arc(x + Math.cos(t) * 2.1, y + Math.sin(t) * 2.1, 1.5, 0, 7); g.fill(); } }
    else { g.fillStyle = rnd() < 0.5 ? '#3e5240' : '#b28a43'; g.beginPath(); g.arc(x, y, 1.4 + rnd() * 1.5, 0, 7); g.fill(); }
  }, { n: 15000, inside: 0.55, outside: 0.015, threshold: 0.67 });
});

// ---------------------------------------------------------------- shared prints & props ----------------------------
let rnd = P2.rng(212);
const SETS = (() => {
  const mk = (n, seedBase, artFn, { cross = false, res = 0.85 } = {}) => Array.from({ length: n }, (_, i) => {
    const rr = P2.rng(seedBase + i * 137), a = artFn(rr, i);
    return { ...a, mats: H.printed(a.pts, a.paint, { cross, res }) };
  });
  const bush = Array.from({ length: 4 }, (_, i) => { const rr = P2.rng(800 + i * 31), a = ART.bushArt(rr, i); return { ...a, mats: a.layers.map((L) => H.printed(L.pts, L.paint, { res: 0.78 })) }; });
  return {
    trees: mk(5, 500, (rr, i) => ART.treeArt(rr, i), { cross: true, res: 0.9 }),
    pines: mk(3, 620, (rr, i) => ART.pineArt(rr, i), { cross: true, res: 0.88 }),
    rocks: mk(4, 710, (rr, i) => ART.rockArt(rr, i), { res: 0.82 }),
    ferns: mk(3, 760, (rr) => ART.fernArt(rr), { res: 0.75 }),
    tufts: mk(3, 790, (rr) => ART.tuftArt(rr, false), { res: 0.72 }),
    reeds: mk(2, 815, (rr) => ART.reedsArt(rr), { res: 0.75 }),
    mushrooms: mk(4, 840, (rr, i) => ART.mushroomArt(rr, i), { res: 0.72 }),
    stumps: mk(2, 870, (rr) => ART.stumpArt(rr), { res: 0.75 }),
    clouds: mk(3, 900, (rr) => ART.cloudPuffArt(rr), { res: 0.75 }),
    bush,
  };
})();
const keepOut = [];
const mark = (x, z, r) => keepOut.push([x, z, r]);
const freeSpot = (x, z, r = 0, pathM = 0) => !pondIn(x, z, r * 0.4 + 0.35) && streamDist(x, z) > 0.55 + r * 0.35 && pathDist(x, z) > 1.55 + r * 0.45 + pathM && keepOut.every(([kx, kz, kr]) => Math.hypot(x - kx, z - kz) > kr + r);

function addTree(x, z, { variant = null, scale = 1, kind = null, solid = true } = {}) {
  const set = kind === 'pine' ? SETS.pines : SETS.trees;
  const v = set[variant != null ? variant % set.length : Math.floor(rnd() * set.length)];
  return zoneAdd(popup(v.pts, null, { materials: v.mats, height: v.height, x, z, scale, cross: true, sway: kind === 'pine' ? 0.5 : 0.75, solid: solid ? (v.solid || 0.5) : 0 }));
}
function addPine(x, z, o = {}) { return addTree(x, z, { ...o, kind: 'pine' }); }
function addBush(x, z, { variant = null, scale = 1, yaw = (rnd() - 0.5) * 0.45, sway = 0.55 } = {}) {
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
function paintPlankWood(color, planks = 4, vertical = false) {
  return (P) => {
    const { box, g, r, U } = P;
    P.gradient(sh(color, 0.12), sh(color, -0.12), 0.45); P.felt(0.9);
    P.layer((gg) => {
      for (let i = 0; i < planks; i++) {
        const f0 = i / planks, f1 = (i + 1) / planks; gg.fillStyle = i % 2 ? sh(color, -0.07) : sh(color, 0.06);
        if (vertical) gg.fillRect(box.x0 + box.w * f0 + box.w * 0.008, box.y0 - 1, box.w * (f1 - f0) - box.w * 0.016, box.h + 2);
        else gg.fillRect(box.x0 - 1, box.y0 + box.h * f0 + box.h * 0.008, box.w + 2, box.h * (f1 - f0) - box.h * 0.016);
      }
    }, color, { lip: 0.7, depth: 0.75 });
    P.draw(() => {
      g.strokeStyle = P2.rgba(sh(color, -0.4), 0.5); g.lineWidth = U * 0.013; g.lineCap = 'round';
      for (let k = 0; k < 8; k++) { const y = box.y0 + r() * box.h, x = box.x0 + r() * box.w * 0.6; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + box.w * 0.15, y + U * 0.02, x + box.w * 0.34, y); g.stroke(); }
      g.fillStyle = P2.rgba('#2c1a0e', 0.55);
      for (let i = 0; i < planks; i++) for (const e of [0.08, 0.92]) {
        const t = (i + 0.5) / planks, x = vertical ? box.x0 + box.w * t : box.x0 + box.w * e, y = vertical ? box.y0 + box.h * e : box.y0 + box.h * t;
        g.beginPath(); g.arc(x, y, U * 0.018, 0, PI * 2); g.fill();
      }
    });
    P.innerShade(sh(color, -0.62), { alpha: 0.3, blurPx: 6 });
  };
}
function paintStoneBlock(color) {
  return (P) => {
    const { box, r, U } = P;
    P.gradient(sh(color, 0.12), sh(color, -0.12), 0.5); P.felt(1);
    P.layer((g) => {
      for (let row = 0; row < 3; row++) for (let col = 0; col < 3; col++) {
        const bw = box.w / 2.8, bh = box.h / 3.2, x = box.x0 + (col + (row % 2 ? 0.4 : 0)) * bw * 0.92, y = box.y0 + row * bh + bh * 0.12;
        g.fillStyle = row % 2 ? sh(color, 0.14) : sh(color, -0.08);
        g.beginPath(); if (g.roundRect) g.roundRect(x, y, bw * 0.82, bh * 0.76, bh * 0.16); else g.rect(x, y, bw * 0.82, bh * 0.76); g.fill();
      }
    }, color, { lip: 0.7, depth: 0.8 });
    P.layer(P2.shape.mound(r, { w: box.w * 0.7, h: box.h * 0.22, lobes: 6, depth: 0.3 }).map(([x, y]) => [x + box.x0 + box.w * 0.5, box.y1 - box.h * 0.22 + y]), C.moss, { rim: 0.7, lip: 0.6 });
    P.marks('dot', { color: sh(color, -0.45), alpha: 0.45, size: 0.03, density: 0.45 });
    P.innerShade(sh(color, -0.65), { alpha: 0.34, blurPx: 8 });
  };
}
function paintStoneDeck() {
  return (P) => {
    const { box, r, U } = P;
    P.gradient(sh(C.stone, 0.16), sh(C.stone, -0.08), 0.5); P.felt(1.1);
    P.layer((g) => { for (let i = 0; i < 3; i++) { const x = box.x0 + box.w * (0.06 + i * 0.31), y = box.y0 + box.h * (0.15 + (i % 2) * 0.22); g.beginPath(); if (g.roundRect) g.roundRect(x, y, box.w * 0.28, box.h * 0.42, box.h * 0.1); else g.rect(x, y, box.w * 0.28, box.h * 0.42); g.fill(); } }, sh(C.stone, 0.18), { lip: 0.75 });
    P.draw((g) => { g.strokeStyle = P2.rgba(C.goldDark, 0.6); g.lineWidth = U * 0.018; g.beginPath(); g.arc(box.x0 + box.w * 0.5, box.y0 + box.h * 0.5, Math.min(box.w, box.h) * 0.28, 0, PI * 2); g.stroke(); g.fillStyle = P2.rgba(C.moss, 0.7); for (let k = 0; k < 9; k++) { g.beginPath(); g.arc(box.x0 + box.w * (0.08 + r() * 0.84), box.y0 + box.h * (0.08 + r() * 0.84), U * 0.03, 0, 7); g.fill(); } });
    P.innerShade(sh(C.stone, -0.6), { alpha: 0.28, blurPx: 6 });
  };
}
const postsPts = (w, h) => P2.fromDrawing((gg) => {
  D.rect(gg, -w / 2, h - 0.17, w, 0.17, 0.04);
  const n = Math.max(2, Math.round(w / 0.62));
  for (let i = 0; i <= n; i++) D.rect(gg, -w / 2 + (n ? i * (w - 0.17) / n : 0), 0, 0.17, h, 0.03);
}, { w: w + 0.14, h: h + 0.07, name: 'posts' });

const jetty = platform({
  w: JETTY.w, d: JETTY.d, h: JETTY.h, paper: H.paper, seed: 91, facePts: postsPts(JETTY.w, JETTY.h),
  supportPts: postsPts(JETTY.w * 0.92, JETTY.h).map(([x, y]) => [x, y - JETTY.h]),
  paints: { face: paintPlankWood(C.woodDark, 1, true), deck: paintPlankWood(C.wood, Math.round(JETTY.w / 0.36), true), support: paintPlankWood(C.woodDark, 1, true) },
  print: H.cardOpts(JETTY.x, JETTY.z, 1, null, 0.95),
});
jetty.name = 'jetty';
const jettyH = popup(null, null, { node: jetty, height: JETTY.h, x: JETTY.x, z: JETTY.z, level: true });
walk.add(jetty);
H.spots.jetty = [JETTY.x, JETTY.z, JETTY.w, JETTY.d, JETTY.h];
// mooring post with a little hanging lantern on the jetty deck
{
  const deck = jetty.userData.deck;
  const post = [P2.fromDrawing((gg) => { D.rect(gg, -0.14, 0, 0.28, 1.45, 0.07); D.rect(gg, -0.26, 1.28, 0.52, 0.18, 0.06); }, { w: 0.6, h: 1.7 }), (P) => { P.gradient(sh(C.wood, 0.1), sh(C.woodDark, 0.05), 0.5); P.felt(1); P.marks('hatch', { color: sh(C.woodDark, -0.2), alpha: 0.45, size: 0.06 }); P.innerShade(C.ink, { alpha: 0.3, blurPx: 5 }); }];
  popup(post[0], post[1], { parent: deck, x: -JETTY.w / 2 + 0.28, z: 0.35, yaw: 0, order: jettyH.order + 0.6, scale: 1.1 });
}

// two low floating stone decks in the boss ring; h 0.70 <= walk step 0.75 so the hero can hop up
const arenaPlatforms = [];
for (const [ox, oz] of [[-5.6, 1.25], [5.6, 1.25]]) {
  const px = ARENA.x + ox, pz = ARENA.z + oz;
  const p = platform({
    w: 4.2, d: 2.5, h: 0.7, paper: H.paper, seed: Math.round(px * 13 + pz * 7 + 900), facePts: postsPts(4.2, 0.7),
    supportPts: postsPts(3.8, 0.7).map(([x, y]) => [x, y - 0.7]),
    paints: { face: paintStoneBlock(C.stoneDark), deck: paintStoneDeck(), support: paintStoneBlock(sh(C.stoneDark, -0.08)) },
    print: H.cardOpts(px, pz, 1, null, 0.9),
  });
  p.name = 'arena platform';
  const ph = popup(null, null, { node: p, height: 0.7, x: px, z: pz, level: true });
  walk.add(p);
  arenaPlatforms.push(ph);
  mark(px, pz, 2.6);
}

// temple ruins: quarter-cross wall with cut arch, octagonal columns, rubble
function addRuin() {
  const wall = ART.ruinWallArt();
  popup(wall.pts, wall.paint, { x: -15.8, z: -8.7, yaw: -0.12, cross: 'quarter', holes: [wall.hole], scale: 0.92 });
  walk.wall(-18.8, -8.9, -12.8, -8.5, { r: 0.7 });
  const addCol = (x, z, h, rad, yaw) => {
    const pf = prismFold(P2.shape.ngon(8, rad), { h, roof: 'flat', paper: H.paper, seed: Math.round(Math.abs(x) * 137 + Math.abs(z) * 53 + h * 17) & 1023,
      paints: { wall: [ART.paintColumn(C.stone), ART.paintColumn(sh(C.stone, -0.05))], roof: ART.paintColumn(sh(C.stone, 0.08)) }, print: H.cardOpts(x, z, 1, null, 0.82) });
    popup(null, null, { node: pf, height: h, x, z, yaw, solid: rad });
    mark(x, z, rad + 0.9);
  };
  addCol(-17.2, -7.3, 3.9, 0.78, -0.2);
  addCol(-14.2, -8.3, 2.8, 0.72, 0.18);
  addCol(-12.4, -6.8, 3.3, 0.75, -0.12);
  addCol(-15.4, -8.0, 1.1, 0.69, 0.35);
  mark(-15.2, -6.4, 5.4);
}
addRuin();

// extra ruined waystations along the northern stretch (waystone ruins + shrine)
function addColumnAt(x, z, h, rad, yaw, stone = C.stone) {
  const pf = prismFold(P2.shape.ngon(8, rad), { h, roof: 'flat', paper: H.paper, seed: Math.round(Math.abs(x) * 137 + Math.abs(z) * 53 + h * 17) & 1023,
    paints: { wall: [ART.paintColumn(stone), ART.paintColumn(sh(stone, -0.05))], roof: ART.paintColumn(sh(stone, 0.08)) }, print: H.cardOpts(x, z, 1, null, 0.82) });
  const hnd = popup(null, null, { node: pf, height: h, x, z, yaw, solid: rad });
  mark(x, z, rad + 0.9);
  zoneAdd(hnd);
  return hnd;
}
function addRuinCluster(wx, wz, wyaw, cols, stone = C.stone) {
  const wall = ART.ruinWallArt();
  const wh = popup(wall.pts, wall.paint, { x: wx, z: wz, yaw: wyaw, cross: 'quarter', holes: [wall.hole], scale: 0.88 });
  mark(wx, wz, 2.4);
  zoneAdd(wh);
  for (const [x, z, h, rad, yaw] of cols) addColumnAt(x, z, h, rad, yaw, stone);
}
addRuinCluster(16.4, -67.0, -0.42, [[14.8, -64.2, 3.5, 0.72, -0.2], [17.9, -69.4, 2.7, 0.68, 0.15], [15.2, -71.6, 3.1, 0.7, -0.1], [17.4, -64.6, 1.2, 0.64, 0.3]], C.stone);
addRuinCluster(-16.4, -109.6, 0.24, [[-14.6, -106.8, 3.4, 0.72, -0.1], [-18.0, -108.4, 2.6, 0.68, 0.2], [-15.8, -112.8, 3.0, 0.7, -0.15]], sh(C.stone, -0.04));

// Creation Stone: floating boulder with a grassy crown, cloud skirt, stories fruit
let stoneHandle = null, stoneTopY = 6.0;
{
  const rr = P2.rng(609);
  const rock = ART.rockArt(rr, 0);
  const rockMat = H.printed(rock.pts, rock.paint, { cross: true, res: 0.92 });
  const rockNode = crossCard(rock.pts, { materials: rockMat, paper: H.paper, thickness: 0.08, edgeWidth: 0.06, back: 'mirror', seed: 61 });
  const SC = 2.9;
  rockNode.scale.set(SC, SC, SC); rockNode.position.y = 2.7;
  const grassR = P2.rng(611), grassArt = ART.tuftArt(grassR, false);
  const grassMat = H.printed(grassArt.pts, grassArt.paint, { cross: true, res: 0.85 });
  const grassNode = crossCard(grassArt.pts, { materials: grassMat, paper: H.paper, thickness: 0.08, edgeWidth: 0.06, back: 'mirror', seed: 62 });
  stoneTopY = 2.7 + rock.height * SC - 0.4;
  grassNode.position.y = stoneTopY; grassNode.scale.set(2.0, 2.0, 2.0);
  const node = new THREE.Group();
  node.add(rockNode, grassNode);
  // small golden mushrooms and a pale blossom card in the crown
  const capR = P2.rng(612);
  const [capPts, capPaint] = P2.drawnPiece((g, ink) => {
    g.fillStyle = ink(C.gold); D.ell(g, 0, 1.28, 0.56, 0.3);
    g.fillStyle = ink(C.cream); D.rect(g, -0.1, 0, 0.2, 1.1, 0.06);
    g.fillStyle = ink(C.goldLight, 'print'); D.ell(g, -0.2, 1.32, 0.12, 0.08); D.ell(g, 0.18, 1.22, 0.12, 0.09); D.ell(g, 0.34, 1.36, 0.08, 0.06);
  }, { w: 1.4, h: 1.65, name: 'stone mushroom' });
  const capMat = H.printed(capPts, capPaint, { res: 0.8 });
  for (const [mx, mz, ms] of [[-1.15, 0.05, 1.35], [1.2, -0.05, 1.15], [0.02, 0.3, 1.0]]) {
    const m = makeCard(capPts, { materials: capMat, thickness: 0.08, edgeWidth: 0.06 }); m.position.set(mx, stoneTopY + 0.08, mz); m.scale.setScalar(ms); node.add(m);
  }
  stoneHandle = popup(null, null, { node, height: 8.4, x: STONE_AT[0], z: STONE_AT[1], solid: 2.6 });
  stoneHandle.group.traverse((o) => { if (o.userData.setGlow) o.userData.setGlow(0.85); });
  for (const [dx, dz, sc] of [[-3.9, 1.5, 1.9], [3.9, 1.1, 1.8], [0.2, 3.0, 1.85], [-1.8, -1.7, 1.45], [2.7, 2.3, 1.55], [-4.6, -1.5, 1.3], [4.7, -1.4, 1.25]]) {
    addCard(SETS.clouds, STONE_AT[0] + dx, STONE_AT[1] + dz, { scale: sc, yaw: (rnd() - 0.5) * 0.5, solid: 0 });
  }
  mark(STONE_AT[0], STONE_AT[1], 6.4);
}

// portal behind the boss (hidden until the Tree King falls)
let portalHandle = null;
{
  const art = ART.portalArt();
  portalHandle = popup(art.pts, art.paint, { x: PORTAL_AT[0], z: PORTAL_AT[1], scale: 0.95, sway: 0.2, height: art.height });
  portalHandle.group.visible = false;
  portalHandle.group.traverse((o) => { if (o.userData.setGlow) o.userData.setGlow(1.2); });
}

// root spike cards, reused for the boss's four 3-second warnings
const spikeHandles = [];
for (let i = 0; i < 4; i++) {
  const art = ART.spikeArt();
  const h = popup(art.pts, art.paint, { x: 0, z: 30, scale: 1.08, height: art.height, sway: 0 });
  h.group.visible = false;
  spikeHandles.push(h);
}

// giant arena landmark tree & a ring of dark trees around the arena rim
addTree(ARENA.x + 9.8, ARENA.z - 3.8, { variant: 0, scale: 1.35 });
mark(ARENA.x + 9.8, ARENA.z - 3.8, 3.0);
for (const [ox, oz, v, sc] of [[-9.8, -3.8, 2, 1.05], [-10.4, 3.2, 2, 0.95], [10.4, 4.0, 1, 0.98], [11.0, -0.2, 0, 0.98], [-8.6, -5.0, 1, 0.9]]) {
  const x = ARENA.x + ox, z = ARENA.z + oz;
  if (!inWater(x, z) && pathDist(x, z) > 1.5 && Math.hypot(x - PORTAL_AT[0], z - PORTAL_AT[1]) > 2.5) { addTree(x, z, { variant: v, scale: sc, solid: false }); mark(x, z, 1.6); }
}

// lantern posts at the path, jetty, ruins and arena entrance
for (const [lx, lz, sc] of [[10.4, 4.4, 1.15], [2.1, -3.6, 1.0], [-13.6, -4.2, 1.1], [8.8, -12.6, 1.05], [8.0, -22.0, 1.05], [-14.4, -27.8, 1.1], [-11.4, -35.4, 1.05], [2.6, -36.6, 1.05], [12.8, -43.4, 1.05], [-6.4, -47.8, 1.05], [-11.8, -58.8, 1.1], [10.2, -62.4, 1.05], [13.6, -71.4, 1.05], [1.0, -71.8, 1.05], [-10.4, -75.4, 1.05], [-15.0, -83.4, 1.05], [-3.2, -86.6, 1.05], [11.4, -93.4, 1.05], [4.8, -100.8, 1.05], [-11.8, -110.4, 1.05], [-4.6, -113.8, 1.05], [7.6, -116.4, 1.05]]) {
  if (!inWater(lx, lz) && pathDist(lx, lz) > 1.1) {
    const art = ART.lanternArt();
    const h = popup(art.pts, art.paint, { x: lx, z: lz, scale: sc, sway: 0.1, height: art.height });
    h.group.traverse((o) => { if (o.userData.setGlow) o.userData.setGlow(0.95); });
    H.lamp(lx + 0.4, 2.7 * sc, lz + 0.2, 0.55, 7);
    mark(lx, lz, 1.0);
    zoneAdd(h);
  }
}

// keep the stream banks lively with reeds (no reeds on the jetty crossing)
for (let x = -23; x <= 23; x += 2.1) {
  for (const sd of [-1, 1]) {
    if (Math.abs(x - 4) < 2.9) continue;
    const r = P2.rng(Math.round((x + 40) * 97 + sd * 131));
    if (r() < 0.32) continue;
    const z = streamZ(x) + sd * (STREAM_HALF + 0.35 + r() * 0.75);
    if (pathDist(x, z) < 1.6) continue;
    addCard(SETS.reeds, x + (r() - 0.5) * 0.8, z, { scale: 0.85 + r() * 0.3, yaw: (r() - 0.5) * 0.7, sway: 0.7 });
  }
}
// reeds & stones around Whisper Pond
for (let k = 0; k < 14; k++) {
  const r = P2.rng(4900 + k * 53), a = k / 14 * PI * 2 + (r() - 0.5) * 0.24;
  const x = POND.x + Math.cos(a) * (POND.rx + 0.45 + r() * 0.35), z = POND.z + Math.sin(a) * (POND.rz + 0.4 + r() * 0.3);
  if (pathDist(x, z) < 1.5) continue;
  if (k % 4 === 3) addCard(SETS.rocks, x, z, { scale: 0.55 + r() * 0.2, yaw: (r() - 0.5) * 0.6 });
  else addCard(SETS.reeds, x, z, { scale: 0.8 + r() * 0.28, yaw: (r() - 0.5) * 0.7, sway: 0.7 });
}

// ---------------------------------------------------------------- hand-dressed unit positions (kept clear) ----------
const UNIT_POS = {
  // south approach (2 encounters), then the stream, then 6 encounters spread far apart along the four north bends
  skeletonA: [7.2, 3.1],
  guardBlade: [-15.8, -4.2],
  treantA: [-2.8, -2.6],
  minotaur: [10.5, -15.1],
  guardSpear: [-0.1, -24.7],
  skeletonB: [-14.2, -29.2],
  treantB: [1.6, -36.6],
  archer: [8.6, -48.2],
  skeletonC: [-5.8, -52.8],
  // second stretch: 6 more encounters spread across the waystone ruins, Whisper Pond, the spore hollow and shrine
  skeletonD: [9.0, -66.4],
  minotaurB: [0.6, -75.8],
  treantC: [-14.6, -82.0],
  guardBladeB: [4.4, -91.8],
  archerB: [-9.6, -107.0],
  skeletonE: [2.0, -114.6],
  carp: [CARP_HOME[0], CARP_HOME[1]],
  stone: [STONE_AT[0], STONE_AT[1]], boss: [ARENA.bossX, ARENA.bossZ],
};
for (const [k, [x, z]] of Object.entries(UNIT_POS)) {
  if (k === 'carp') continue;
  const rad = k === 'boss' ? 2.8 : k === 'stone' ? 2.4 : 2.1;
  mark(x, z, rad);
}
mark(PORTAL_AT[0], PORTAL_AT[1], 2.2);
mark(HERO_AT[0], HERO_AT[1], 2.2);
mark(POND.x, POND.z, 4.4);

// ---------------------------------------------------------------- hand-set landmark groups ------------------------
// entrance glade and minotaur clearing
for (const [x, z, v, sc] of [[17.2, 3.0, 0, 1.08], [17.6, -1.8, 1, 1.1], [8.2, 8.0, 2, 1.05], [3.4, 6.7, 3, 1.0], [0.4, 2.7, 1, 1.05], [13.4, -1.9, 4, 1.05], [-5.4, 3.0, 1, 1.1], [-13.2, 1.8, 0, 1.05], [-18.7, -0.6, 2, 1.1], [-20.4, -5.1, 1, 1.0], [-11.2, -10.9, 1, 1.05], [-20.6, -10.8, 0, 1.0]]) {
  if (pathDist(x, z) > 2 && streamDist(x, z) > 1.2 && !pondIn(x, z, 1.5)) { addTree(x, z, { variant: v, scale: sc, solid: false }); mark(x, z, 1.6); }
}
// Creation Stone glade trees & pond-side silhouettes
for (const [x, z, v, sc] of [[-14.6, -12.5, 1, 1.05], [-14.4, -20.6, 0, 1.05], [1.9, -13.8, 2, 0.95], [2.4, -18.0, 3, 0.95], [-9.8, -22.6, 1, 1.05], [9.6, -12.5, 0, 1.05], [-7.6, -2.1, 4, 1.0], [8.8, -1.8, 1, 1.05], [-13.6, -13.6, 3, 0.95]]) {
  if (pathDist(x, z) > 2 && streamDist(x, z) > 1.2 && freeSpot(x, z, 1.2)) { addTree(x, z, { variant: v, scale: sc, solid: false }); mark(x, z, 1.7); }
}
// little hand-set groups at landmarks (bush, rock, fern, mushrooms, tuft, stump)
function tightGroup(x, z, kinds, size = 1, spread = 0.48) {
  clusterLayout(x, z, { n: kinds.length, size: size * 4.4, seed: Math.round((x + 30) * 71 + (z + 30) * 113) & 0xffff, spread }).forEach((c, i) => {
    if (!freeSpot(c.x, c.z, 0.35)) return;
    const k = kinds[i], sc = c.scale * size;
    if (k === 'bush') addBush(c.x, c.z, { scale: sc, yaw: c.yaw });
    else if (k === 'rock') addCard(SETS.rocks, c.x, c.z, { scale: sc, yaw: c.yaw, solid: 0 });
    else if (k === 'fern') addCard(SETS.ferns, c.x, c.z, { yaw: c.yaw, scale: sc, sway: 0.5 });
    else if (k === 'tuft') addCard(SETS.tufts, c.x, c.z, { yaw: c.yaw, scale: sc * 0.85, sway: 0.6 });
    else if (k === 'mushroom') addCard(SETS.mushrooms, c.x, c.z, { yaw: c.yaw, scale: sc * 0.8 });
    else if (k === 'stump') addCard(SETS.stumps, c.x, c.z, { yaw: c.yaw, scale: sc });
    mark(c.x, c.z, 0.9 * sc);
  });
}
tightGroup(11.2, -0.6, ['rock', 'bush', 'fern', 'mushroom']);
tightGroup(1.4, 4.0, ['bush', 'tuft', 'fern', 'mushroom']);
tightGroup(-5.2, 0.6, ['rock', 'fern', 'mushroom', 'tuft']);
tightGroup(-11.3, -3.1, ['bush', 'rock', 'fern', 'stump']);
tightGroup(-13.2, 0.1, ['rock', 'tuft', 'mushroom', 'bush']);
tightGroup(-10.3, -7.9, ['fern', 'bush', 'rock', 'mushroom']);
tightGroup(-19.3, -7.6, ['rock', 'bush', 'fern', 'tuft']);
tightGroup(8.2, -3.4, ['bush', 'reeds', 'fern', 'rock'], 0.9);
tightGroup(-1.8, -3.5, ['reeds', 'bush', 'fern', 'tuft'], 0.9);
tightGroup(-11.8, -12.6, ['fern', 'mushroom', 'rock', 'tuft']);
tightGroup(-12.2, -19.8, ['bush', 'fern', 'mushroom', 'tuft']);
tightGroup(-2.2, -15.4, ['fern', 'rock', 'mushroom', 'bush']);
tightGroup(0.6, -21.0, ['bush', 'fern', 'rock', 'tuft']);
// northern bends: hand-set trees and little landmark clusters spread along the winding route
for (const [x, z, v, sc] of [[14.6, -15.0, 0, 1.08], [14.4, -22.0, 1, 1.05], [6.8, -28.0, 2, 1.05], [-10.0, -18.4, 3, 1.0], [-17.0, -24.0, 0, 1.05], [-16.8, -36.4, 1, 1.05], [-6.8, -41.4, 4, 1.0], [14.0, -39.4, 2, 1.05], [14.6, -46.2, 0, 1.05], [0.6, -47.6, 1, 1.0], [-16.4, -53.0, 2, 1.05], [-6.6, -58.6, 3, 1.0], [11.2, -53.8, 0, 1.05], [-14.0, -64.4, 1, 1.0], [14.0, -58.2, 2, 1.05]]) {
  if (pathDist(x, z) > 2.4 && streamDist(x, z) > 1.4 && Math.hypot(x - ARENA.x, z - ARENA.z) > ARENA.r + 1.8 && freeSpot(x, z, 1.2)) { addTree(x, z, { variant: v, scale: sc, solid: false }); mark(x, z, 1.7); }
}
// second stretch landmark trees around waystone ruins, Whisper Pond, the spore hollow, shrine and arena approach
for (const [x, z, v, sc] of [[17.4, -60.4, 1, 1.05], [13.4, -75.4, 2, 1.0], [-2.8, -69.4, 0, 1.05], [-9.2, -71.0, 1, 1.0], [-17.8, -74.4, 3, 1.05], [-12.4, -92.6, 0, 1.05], [-18.0, -94.8, 2, 1.0], [-1.4, -81.4, 1, 1.05], [13.6, -87.4, 0, 1.05], [15.8, -98.8, 1, 1.05], [3.6, -98.2, 2, 1.05], [-1.6, -109.8, 3, 1.0], [-17.2, -102.0, 0, 1.05], [-15.2, -118.8, 1, 1.0], [15.0, -109.0, 2, 1.05], [12.8, -120.2, 0, 1.0], [-8.4, -123.6, 4, 1.0], [14.6, -130.0, 1, 0.98], [-8.0, -133.2, 2, 1.0], [14.4, -78.8, 0, 1.05], [-10.0, -61.0, 2, 1.0], [-18.2, -88.8, 1, 1.05], [0.2, -64.2, 3, 1.0], [14.2, -104.4, 1, 1.05], [-18.0, -124.0, 0, 1.05], [11.6, -114.0, 3, 1.0], [-17.4, -132.0, 1, 1.0], [9.4, -134.0, 2, 1.0]]) {
  if (pathDist(x, z) > 2.4 && streamDist(x, z) > 1.4 && Math.hypot(x - ARENA.x, z - ARENA.z) > ARENA.r + 1.5 && freeSpot(x, z, 1.2)) { addTree(x, z, { variant: v, scale: sc, solid: false }); mark(x, z, 1.7); }
}
tightGroup(6.6, -14.2, ['bush', 'fern', 'mushroom', 'tuft']);
tightGroup(-16.0, -21.6, ['bush', 'rock', 'fern', 'tuft']);
tightGroup(12.8, -26.8, ['fern', 'mushroom', 'rock', 'bush']);
tightGroup(-16.4, -34.2, ['rock', 'bush', 'fern', 'mushroom']);
tightGroup(-4.6, -40.6, ['bush', 'fern', 'rock', 'tuft']);
tightGroup(12.8, -45.4, ['fern', 'mushroom', 'bush', 'rock']);
tightGroup(-11.4, -48.6, ['mushroom', 'fern', 'rock', 'tuft']);
tightGroup(-15.2, -57.6, ['bush', 'rock', 'fern', 'mushroom']);
tightGroup(-1.2, -63.8, ['tuft', 'fern', 'mushroom', 'bush']);
// second-stretch landmark clusters
tightGroup(13.8, -61.6, ['bush', 'fern', 'mushroom', 'tuft']);
tightGroup(4.4, -68.8, ['fern', 'mushroom', 'rock', 'bush']);
tightGroup(-5.4, -70.4, ['mushroom', 'mushroom', 'tuft', 'fern']);
tightGroup(-16.2, -71.8, ['bush', 'rock', 'fern', 'tuft']);
tightGroup(-11.0, -90.2, ['reeds', 'bush', 'fern', 'tuft'], 0.9);
tightGroup(2.6, -82.8, ['mushroom', 'fern', 'mushroom', 'bush']);
tightGroup(11.8, -86.6, ['bush', 'tuft', 'fern', 'rock']);
tightGroup(13.2, -94.6, ['mushroom', 'fern', 'rock', 'mushroom']);
tightGroup(-1.4, -95.8, ['fern', 'tuft', 'bush', 'mushroom']);
tightGroup(-8.2, -99.4, ['mushroom', 'mushroom', 'rock', 'fern']);
tightGroup(5.4, -106.6, ['bush', 'fern', 'tuft', 'rock']);
tightGroup(-15.8, -116.2, ['fern', 'mushroom', 'rock', 'tuft']);
tightGroup(8.4, -121.4, ['bush', 'rock', 'fern', 'tuft']);
tightGroup(-11.8, -70.8, ['bush', 'fern', 'mushroom', 'tuft']);
tightGroup(-18.2, -86.4, ['reeds', 'rock', 'fern', 'bush'], 0.9);
tightGroup(0.8, -86.8, ['bush', 'fern', 'rock', 'tuft']);
tightGroup(14.0, -90.0, ['mushroom', 'mushroom', 'fern', 'tuft']);
tightGroup(-16.8, -98.8, ['rock', 'bush', 'fern', 'mushroom']);
tightGroup(-10.4, -116.4, ['fern', 'mushroom', 'tuft', 'bush']);
tightGroup(12.4, -113.4, ['bush', 'rock', 'fern', 'mushroom']);
tightGroup(-17.2, -126.8, ['fern', 'rock', 'bush', 'tuft']);
tightGroup(14.8, -126.6, ['bush', 'mushroom', 'rock', 'fern']);
tightGroup(-11.6, -133.0, ['fern', 'tuft', 'mushroom', 'bush']);

// frog nooks along the stream banks and on two lily pads (kept clear of the fill scatter)
const frogBank = (x, side, off = 0.95) => ({ x, z: streamZ(x) + side * (STREAM_HALF + off), kind: 'bank', side, off });
const FROG_DEFS = [
  { x: 15.2, z: 4.8, kind: 'land', alt: { x: 16.6, z: 3.6 } },        // open ground just right of SR-7's start
  frogBank(5.25, 1, 0.65),                                           // beside the jetty foot
  frogBank(6.8, 1, 1.0), frogBank(-8.4, 1, 0.9), frogBank(8.4, 1, 0.82),
  frogBank(7.4, -1, 1.0), frogBank(-10.2, -1, 0.9),
  { x: 6.0, z: streamZ(6.0) + 0.35, kind: 'water' },
  { x: -6.4, z: streamZ(-6.4) - 0.45, kind: 'water' },
  { x: POND.x + 0.8, z: POND.z + 0.3, kind: 'water', alt: { x: POND.x - 1.2, z: POND.z - 0.8 } },
  { x: POND.x - 1.1, z: POND.z + 1.0, kind: 'bank', alt: { x: POND.x + 1.6, z: POND.z + 1.3 } },
];
for (const f of FROG_DEFS) { mark(f.x, f.z, 1.45); if (f.alt) mark(f.alt.x, f.alt.z, 1.2); }

// ---------------------------------------------------------------- fill -------------------------------------------
rnd = P2.rng(202);
const cellSeed = (gx, gz, salt) => (Math.imul(Math.round(gx * 10), 73856093) ^ Math.imul(Math.round(gz * 10), 19349663) ^ Math.imul(salt, 83492791)) >>> 0;
const placedFill = keepOut.slice();
const canFill = (x, z, r, pathM = 0) => {
  if (inWater(x, z) || pondIn(x, z, r * 0.5 + 0.45) || streamDist(x, z) < 0.7 + r * 0.4) return false;
  if (pathDist(x, z) < 1.55 + r * 0.55 + pathM) return false;
  if (arenaDist(x, z) < 1.9 + r) return false;
  if (Math.abs(x) > 28 || z < -142 || z > 25) return false;
  if (!H.inReach(x, z, 0.04, 2.5)) return false;
  return placedFill.every(([kx, kz, kr]) => Math.hypot(x - kx, z - kz) > kr + r);
};
const take = (x, z, r) => placedFill.push([x, z, r]);
const ph = [rnd() * 6.28, rnd() * 6.28, rnd() * 6.28, rnd() * 6.28];
const lush = (x, z) => 0.5 + 0.22 * Math.sin(x * 0.13 + ph[0]) * Math.sin(z * 0.16 + ph[1]) + 0.16 * Math.sin(x * 0.23 + z * 0.17 + ph[2]) + 0.1 * Math.sin(x * 0.06 - z * 0.29 + ph[3]);
const FILL_KINDS = ['bush', 'bush', 'rock', 'fern', 'fern', 'mushroom', 'mushroom', 'tuft', 'stump', 'bush', 'rock'];
const usedVariants = {};
function pickKind(r) {
  for (let tries = 0; tries < 12; tries++) { const k = FILL_KINDS[Math.floor(r() * FILL_KINDS.length)]; if ((usedVariants[k] = (usedVariants[k] || 0)) < 400) { usedVariants[k]++; return k; } }
  return 'tuft';
}
function fillCluster(cx, cz, rr) {
  const n = 3 + Math.floor(rr() * 3);
  const layout = clusterLayout(cx, cz, { n, size: 4.1, seed: Math.floor(rr() * 60000), spread: 0.55 });
  const kinds = []; while (kinds.length < n) { const k = pickKind(rr); if (!kinds.includes(k)) kinds.push(k); }
  layout.forEach((c, i) => {
    const k = kinds[i]; if (!canFill(c.x, c.z, k === 'bush' ? 1.1 : 0.55)) return;
    const sc = c.scale * (0.92 + rr() * 0.18);
    if (k === 'bush') addBush(c.x, c.z, { scale: sc, yaw: c.yaw, sway: 0.5 });
    else if (k === 'rock') addCard(SETS.rocks, c.x, c.z, { scale: sc, yaw: c.yaw });
    else if (k === 'fern') addCard(SETS.ferns, c.x, c.z, { scale: sc, yaw: c.yaw, sway: 0.45 });
    else if (k === 'mushroom') addCard(SETS.mushrooms, c.x, c.z, { scale: sc * 0.85, yaw: c.yaw });
    else if (k === 'tuft') addCard(SETS.tufts, c.x, c.z, { scale: sc * 0.9, yaw: c.yaw, sway: 0.6 });
    else if (k === 'stump') addCard(SETS.stumps, c.x, c.z, { scale: sc, yaw: c.yaw });
    take(c.x, c.z, k === 'bush' ? 1.5 * sc : 1.05 * sc);
  });
  take(cx, cz, 0.1);
}
// tree/groups scatter
for (let gz = -137; gz <= 21; gz += 4.55) for (let gx = -25; gx <= 24; gx += 4.55) {
  const rr = P2.rng(cellSeed(gx, gz, 19));
  if (gz < -62 && rr() < 0.26) continue;   // second stretch relies on hand-set landmarks; keep scatter lighter there
  const x = gx + (rr() - 0.5) * 2.5, z = gz + (rr() - 0.5) * 2.5, l = lush(x, z);
  if (rr() > l) continue;
  if (!H.inReach(x, z, 0.04, 2.5)) continue;
  if (l > 0.55 && rr() < 0.52) {
    if (!canFill(x, z, 2.2, 0.2)) continue;
    if (Math.hypot(x - HERO_AT[0], z - HERO_AT[1]) < 6.2) continue;
    const pine = rr() < 0.3;
    if (pine) addPine(x, z, { scale: 0.9 + rr() * 0.18 }); else addTree(x, z, { scale: 0.86 + rr() * 0.22 });
    take(x, z, 2.8);
  } else {
    if (!canFill(x, z, 1.5, 0.15)) continue;
    fillCluster(x, z, rr);
  }
}
// small fillers between groups
for (let gz = -138; gz <= 22; gz += 2.55) for (let gx = -25; gx <= 24; gx += 2.55) {
  const rr = P2.rng(cellSeed(gx, gz, 69));
  if (gz < -62 && rr() < 0.24) continue;
  const x = gx + (rr() - 0.5) * 2.1, z = gz + (rr() - 0.5) * 2.1;
  if (!H.inReach(x, z, 0.02, 1.5) || lush(x, z) < 0.33) continue;
  if (!canFill(x, z, 0.42)) continue;
  const k = rr();
  if (k < 0.42) addCard(SETS.tufts, x, z, { scale: 0.55 + rr() * 0.25, yaw: (rr() - 0.5) * 0.7, sway: 0.55 });
  else if (k < 0.72) addCard(SETS.mushrooms, x, z, { scale: 0.6 + rr() * 0.25, yaw: (rr() - 0.5) * 0.6 });
  else if (k < 0.9) addCard(SETS.ferns, x, z, { scale: 0.52 + rr() * 0.25, yaw: (rr() - 0.5) * 0.6, sway: 0.4 });
  else addCard(SETS.rocks, x, z, { scale: 0.42 + rr() * 0.18, yaw: (rr() - 0.5) * 0.6 });
  take(x, z, 0.62);
}
// far backdrop hills & a dark tree line along the top edge (outside the sharp band, big flat-topped silhouettes)
function paintFarHill(col) {
  return (P) => {
    const { box, U, pts, r } = P;
    P.gradient(sh(col, 0.14), sh(col, -0.16), 0); P.felt(0.9);
    P.layer((gg) => { gg.beginPath(); let first = true; for (const [x, y] of pts) { if (y < box.y0 + 1e-6) { first = true; continue; } if (first) { gg.moveTo(x, y); first = false; } else gg.lineTo(x, y); } gg.lineWidth = U * 0.15; gg.stroke(); }, sh(col, 0.28), { rim: 0, lip: 0.8, shadow: 0.7, shade: 0 });
    let hx = box.x0 + box.w * 0.2, hy = box.y0 + 2;
    P.draw((gg) => { for (let i = 0; i < 16; i++) { const x = box.x0 + r() * box.w, y = box.y0 + r() * box.h * 0.55; gg.fillStyle = P2.rgba(sh(col, -0.35), 0.45); gg.beginPath(); gg.ellipse(x, y, U * 0.2, U * 0.06, r() * 2, 0, 7); gg.fill(); } });
    P.innerShade(sh(col, -0.55), { alpha: 0.34, blurPx: 14 });
  };
}
for (const [hx, hz, col, w, h] of [[-31, -146.5, '#879f88', 24, 6.4], [-7, -147.4, '#7c9382', 26, 7.0], [19, -146.8, '#839a85', 24, 6.2], [38, -146.0, '#8ba089', 18, 5.4]]) {
  const rr = P2.rng(Math.round(Math.abs(hx) * 37 + 11));
  const layers = Array.from({ length: 4 }, (_, k) => ({
    pts: P2.roughen(P2.shape.hill(rr, { w: w * (1 - k * 0.1), h: h * (1 - k * 0.16), bumps: 3 }), rr),
    paint: paintFarHill(sh(col, -0.18 + k * 0.11)), d: k * 1.0,
  }));
  H.stack(hx, hz, layers, { yaw: 0, sway: 0, solid: 0 });
}
for (const [x, z, sc] of [[-34, -142.5, 1.25], [-26, -143.2, 1.3], [-18, -142.4, 1.15], [-10, -143.0, 1.25], [-1, -142.6, 1.2], [8, -143.2, 1.28], [17, -142.4, 1.15], [25, -143.0, 1.25], [33, -142.5, 1.2], [-24, -136.4, 1.15], [-8, -136.0, 1.2], [10, -136.6, 1.15], [28, -136.2, 1.2], [-34, -122.4, 1.15], [34, -121.0, 1.15], [-36, -104.0, 1.1], [35, -104.8, 1.1], [40, -86.0, 1.1], [-38, -82.2, 1.1], [-38, -62.0, 1.05], [40, -60.5, 1.1], [-38, -40.0, 1.05], [40, -39.5, 1.1], [-38, -20.0, 1.05], [40, -19.5, 1.1], [22, 19.0, 1.25], [8, 20.5, 1.2], [-4, 20.0, 1.15], [36, 10.0, 1.1], [-34, 14.0, 1.05]]) {
  if (!inWater(x, z) && !pondIn(x, z, 2) && pathDist(x, z) > 2) { addTree(x, z, { scale: sc, solid: false, kind: x % 2 ? 'pine' : null }); }
}
// big blurred cards overlapping the bottom edge sell the miniature scale
for (const [sx, dz, sc, kind] of [[-0.92, 5.8, 1.7, 'tree'], [-0.4, 7.2, 1.5, 'bush'], [0.38, 6.4, 1.55, 'tree'], [0.94, 7.6, 1.45, 'bush']]) {
  const p = H.groundAt(sx, -1); if (!p) continue;
  const x = p.x, z = p.z + dz;
  if (Math.hypot(x - HERO_AT[0], z - HERO_AT[1]) < 4.5 || pathDist(x, z) < 2.2 || inWater(x, z)) continue;
  if (kind === 'bush') addBush(x, z, { scale: sc, yaw: (rnd() - 0.5) * 0.4 });
  else addTree(x, z, { scale: sc, solid: false, variant: 2 });
}

// ---------------------------------------------------------------- paper frogs by the stream --------------------
const frogs = [];
{
  // reusable flat lily pad for the two water frogs
  const padPts = Array.from({ length: 28 }, (_, i) => { const a = i / 28 * PI * 2, r = 1 + 0.06 * Math.sin(a * 3 + 0.5); return [Math.cos(a) * 1.55 * r, Math.sin(a) * 0.98 * r]; });
  const padPaint = (P) => {
    const { box, r, U, g } = P;
    P.gradient(P2.mix(C.leafB, C.leafC, 0.25), sh(C.leafA, -0.12), 0.5); P.felt(1);
    P.layer((gg) => { for (let i = 0; i < 3; i++) { gg.beginPath(); gg.arc(-box.w * 0.32, box.h * (0.28 + i * 0.2), box.w * 0.2, 0.1, 1.8); gg.lineWidth = U * 0.035; gg.strokeStyle = sh(C.leafB, 0.28); gg.stroke(); } }, sh(C.leafB, 0.22), { lip: 0.6, depth: 0.65 });
    P.draw((gg) => {
      gg.strokeStyle = P2.rgba(sh(C.leafA, -0.4), 0.55); gg.lineWidth = U * 0.02;
      for (let k = 0; k < 7; k++) { const a = k / 7 * PI * 2 + 0.2; gg.beginPath(); gg.moveTo(0, 0); gg.lineTo(Math.cos(a) * box.w * 0.44, Math.sin(a) * box.h * 0.42); gg.stroke(); }
      gg.fillStyle = P2.rgba(sh(C.leafA, -0.28), 0.9); gg.beginPath(); gg.moveTo(0, 0); gg.lineTo(box.w * 0.46, box.h * 0.08); gg.lineTo(box.w * 0.42, -box.h * 0.13); gg.closePath(); gg.fill();
      gg.fillStyle = P2.rgba(C.cream, 0.85); for (let k = 0; k < 3; k++) { const a = k * 2.1 + 0.4; gg.beginPath(); gg.ellipse(Math.cos(a) * box.w * 0.2, Math.sin(a) * box.h * 0.2, U * 0.07, U * 0.045, a, 0, 7); gg.fill(); }
    });
    P.innerShade(sh(C.leafA, -0.6), { alpha: 0.28, blurPx: 8 });
  };
  const padTpl = makeCard(padPts, { paint: padPaint, paper: H.paper, thickness: 0.05, edgeWidth: 0.05, pxPerUnit: 40, back: 'mirror', seed: 733 });
  FROG_DEFS.forEach((def, i) => {
    const art = ART.frogArt(P2.rng(8100 + i * 37), i);
    const scale = 1.08 + (i % 3) * 0.08;
    const handle = popup(art.pts, art.paint, { x: def.x, z: def.z, scale, yaw: (rnd() - 0.5) * 0.55, sway: 0, height: art.height });
    let baseY = handle.group.position.y;
    if (def.kind === 'water') {
      const pad = padTpl.clone(); pad.rotation.x = -PI / 2; pad.position.set(def.x, 0.035, def.z); pad.scale.set(scale, scale, 1); H.scene.add(pad);
      baseY += 0.055;
    }
    let ax, az;
    if (def.alt) { ax = def.alt.x; az = def.alt.z; }
    else {
      const sign = (i % 2 ? 1 : -1) * (def.kind === 'water' ? 1.2 : 1.65);
      ax = def.x + sign;
      az = def.kind === 'water' ? streamZ(ax) + (def.z - streamZ(def.x)) : streamZ(ax) + def.side * (STREAM_HALF + def.off);
    }
    handle.group.position.y = baseY;
    frogs.push({ handle, home: { x: def.x, z: def.z }, alt: { x: ax, z: az }, kind: def.kind, atAlt: false, baseY, hop: null, hopCd: 0.35 + (i * 1.73 + 0.4) % 0.9, croakT: 0, seed: i * 1.73 + 0.4 });
  });
}
// small cut-paper croak arcs that pop beside a croaking frog (3 reusable slots)
const croakFx = Array.from({ length: 3 }, () => {
  const g = new THREE.Group();
  const m1 = new THREE.Mesh(new THREE.RingGeometry(0.46, 0.62, 12, 1, -0.65, 1.3), new THREE.MeshBasicMaterial({ color: C.cream, transparent: true, opacity: 0.95, side: THREE.DoubleSide, depthWrite: false, toneMapped: false }));
  const m2 = new THREE.Mesh(new THREE.RingGeometry(0.86, 1.0, 14, 1, -0.5, 1.0), new THREE.MeshBasicMaterial({ color: C.goldLight, transparent: true, opacity: 0.9, side: THREE.DoubleSide, depthWrite: false, toneMapped: false }));
  m2.position.set(0.05, 0.08, -0.01); g.add(m1, m2); g.visible = false; H.scene.add(g);
  return { group: g, busy: false, t: 0, dur: 0.58 };
});
function triggerFrogCroak(f) {
  f.croakT = 0.68;
  Sound.sfx('frogCroak', { throttle: 0.75 });
  const slot = croakFx.find((c) => !c.busy) || croakFx[0];
  const p = f.handle.group.position;
  slot.busy = true; slot.t = 0;
  slot.group.position.set(p.x + 0.45, f.baseY + 1.75, p.z + 0.3);
  slot.group.quaternion.copy(H.camera.quaternion);
  slot.group.scale.setScalar(0.7); slot.group.visible = true;
}

function updateFrogs(dt, t, hp) {
  for (const f of frogs) {
    const g = f.handle.group, p = g.position;
    if (f.hop) {
      f.hop.t += dt;
      const u = Math.min(1, f.hop.t / f.hop.dur), k = u * u * (3 - 2 * u);
      p.x = f.hop.x0 + (f.hop.x1 - f.hop.x0) * k;
      p.z = f.hop.z0 + (f.hop.z1 - f.hop.z0) * k;
      p.y = f.baseY + f.hop.h * 4 * u * (1 - u);
      g.rotation.x = -Math.sin(u * PI) * 0.3;
      if (u >= 1) {
        p.x = f.hop.x1; p.z = f.hop.z1; p.y = f.baseY; g.rotation.x = 0;
        f.atAlt = Math.hypot(p.x - f.alt.x, p.z - f.alt.z) < 0.05;
        f.hop = null; f.hopCd = 1.25;
        burst(p.x, 0.35, p.z, [C.cream, C.leafC, C.mist], 5, 0.55);
      }
      continue;
    }
    f.hopCd = Math.max(0, f.hopCd - dt);
    const breathe = Math.sin(t * 1.5 + f.seed);
    p.y = f.baseY + breathe * 0.025;
    if (f.croakT > 0) {
      f.croakT -= dt;
      const k = Math.max(0, f.croakT / 0.68);
      p.y += Math.abs(Math.sin(t * 21 + f.seed)) * 0.12 * k;
      g.rotation.x = -Math.sin(t * 23 + f.seed) * 0.13 * k;
    } else g.rotation.x = breathe * 0.014;
    const d = Math.hypot(p.x - hp.x, p.z - hp.z);
    if (f.hopCd <= 0 && d < 2.95) {
      const dHome = Math.hypot(f.home.x - hp.x, f.home.z - hp.z), dAlt = Math.hypot(f.alt.x - hp.x, f.alt.z - hp.z);
      const tgt = dHome > dAlt ? f.home : f.alt;
      const same = Math.hypot(tgt.x - p.x, tgt.z - p.z) < 0.2;
      f.hop = { t: 0, dur: same ? 0.36 : 0.48, h: same ? 0.85 : (f.kind === 'water' ? 1.25 : 1.55), x0: p.x, z0: p.z, x1: same ? p.x : tgt.x, z1: same ? p.z : tgt.z };
      f.hopCd = 2.0;
    }
  }
  for (const c of croakFx) {
    if (!c.busy) continue;
    c.t += dt; const u = Math.min(1, c.t / c.dur);
    c.group.quaternion.copy(H.camera.quaternion);
    c.group.scale.setScalar(0.72 + 0.95 * (u * u * (3 - 2 * u)));
    if (u >= 1) { c.busy = false; c.group.visible = false; }
  }
}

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

// regular units, placed in their zones
const uSkelA = makeEnemy('skeleton', '骨头人', ...UNIT_POS.skeletonA, ART.skeletonArt(), { maxHp: 20, defStart: 160, melee: 20, speedRating: 20 }, { homeRadius: 6.5 });
const uTreantA = makeEnemy('treant', '雾影树人', ...UNIT_POS.treantA, ART.treantArt(), { maxHp: 100, defStart: 0, melee: 20, ranged: 10, speedRating: 20 }, { homeRadius: 6.5, state: { revealed: false } });
const uMino = makeEnemy('minotaur', '牛头人', ...UNIT_POS.minotaur, ART.minotaurArt(), { maxHp: 200, defStart: 100, melee: 50, ranged: 10, speedRating: 20 }, { homeRadius: 6.8, radius: 1.05 });
const uSkelB = makeEnemy('skeleton', '骨头人', ...UNIT_POS.skeletonB, ART.skeletonArt(), { maxHp: 20, defStart: 160, melee: 20, speedRating: 20 }, { homeRadius: 5.5 });
const uGuardS = makeEnemy('guardSpear', '宙斯护卫·枪', ...UNIT_POS.guardSpear, ART.zeusSpearArt(), { maxHp: 260, defStart: 0, melee: 30, ranged: 20, speedRating: 20, dr: 0 }, { homeRadius: 5.5, radius: 1.0, state: { shieldUp: true, shieldT: 2.3, downT: 0 } });
const uGuardB = makeEnemy('guardBlade', '宙斯护卫·刀', ...UNIT_POS.guardBlade, ART.zeusBladeArt(), { maxHp: 200, defStart: 0, melee: 60, ranged: 30, speedRating: 20, dr: 0.2 }, { homeRadius: 5.5, radius: 1.05 });
const uArcher = makeEnemy('archer', '变异弓手', ...UNIT_POS.archer, ART.archerArt(), { maxHp: 100, defStart: 0, melee: 10, ranged: 30, speedRating: 30 }, { homeRadius: 6.5, state: { aimT: 0, aimTarget: null } });
const uTreantB = makeEnemy('treant', '雾影树人', ...UNIT_POS.treantB, ART.treantArt(), { maxHp: 100, defStart: 0, melee: 20, ranged: 10, speedRating: 20 }, { homeRadius: 5.5, state: { revealed: false } });
const uSkelC = makeEnemy('skeleton', '骨头人', ...UNIT_POS.skeletonC, ART.skeletonArt(), { maxHp: 20, defStart: 160, melee: 20, speedRating: 20 }, { homeRadius: 5.5 });
// second-stretch encounters (waystone ruins → minotaur hollow → Whisper Pond → spore hollow → shrine → arena approach)
const uSkelD = makeEnemy('skeleton', '骨头人', ...UNIT_POS.skeletonD, ART.skeletonArt(), { maxHp: 20, defStart: 160, melee: 20, speedRating: 20 }, { homeRadius: 5.5 });
const uMinoB = makeEnemy('minotaur', '牛头人', ...UNIT_POS.minotaurB, ART.minotaurArt(), { maxHp: 200, defStart: 100, melee: 50, ranged: 10, speedRating: 20 }, { homeRadius: 6.8, radius: 1.05 });
const uTreantC = makeEnemy('treant', '雾影树人', ...UNIT_POS.treantC, ART.treantArt(), { maxHp: 100, defStart: 0, melee: 20, ranged: 10, speedRating: 20 }, { homeRadius: 5.5, state: { revealed: false } });
const uGuardB2 = makeEnemy('guardBlade', '宙斯护卫·刀', ...UNIT_POS.guardBladeB, ART.zeusBladeArt(), { maxHp: 200, defStart: 0, melee: 60, ranged: 30, speedRating: 20, dr: 0.2 }, { homeRadius: 5.5, radius: 1.05 });
const uArcherB = makeEnemy('archer', '变异弓手', ...UNIT_POS.archerB, ART.archerArt(), { maxHp: 100, defStart: 0, melee: 10, ranged: 30, speedRating: 30 }, { homeRadius: 6.5, state: { aimT: 0, aimTarget: null } });
const uSkelE = makeEnemy('skeleton', '骨头人', ...UNIT_POS.skeletonE, ART.skeletonArt(), { maxHp: 20, defStart: 160, melee: 20, speedRating: 20 }, { homeRadius: 5.5 });
for (const u of [uTreantA, uTreantB, uTreantC]) { u.handle.pivot.traverse((o) => { if (o.userData.setGlow) o.userData.setGlow(0.55); }); }

// Zeus spear guard: shield card layered in front while guarding
const shieldArt = ART.shieldCardArt();
const shieldMesh = attachCard(uGuardS.handle, [shieldArt.pts, shieldArt.paint], { x: -1.18, y: 1.25, z: 0.16, scale: 0.95, seed: 909 });
shieldMesh.visible = true;

// Cloud Carp mount (in water) + a flat cloud-carp board shown under the hero when riding
const uCarp = makeEnemy('carp', '穿云鲤', ...UNIT_POS.carp, ART.carpArt(), { maxHp: 50, defStart: 0, melee: 1, speedRating: 20 }, { scale: 1.18, radius: 1.15, sway: 0.35 });
carpUnit = uCarp; uCarp.revealed = true; uCarp.friendly = true;
uCarp.lastWater = { x: CARP_HOME[0], z: CARP_HOME[1] };
const boardR = P2.rng(951), boardPts = P2.shape.cloud(boardR, { w: 4.0, h: 2.0, puffs: 5 });
const boardPaint = (P) => {
  const { box, r } = P;
  P.gradient(sh(C.carpBody, 0.08), sh(C.carpFin, -0.08), 0.45); P.felt(0.9);
  P.layer(P2.shape.cloud(r, { w: box.w * 0.66, h: box.h * 0.6, puffs: 4 }).map(([x, y]) => [x + box.x0 + box.w * 0.5, y + box.y0 + 0.03]), C.carpFin, { rim: 0.5, lip: 0.7 });
  P.marks('scallop', { color: C.carpScale, alpha: 0.7, size: 0.14, region: { x0: box.x0 + box.w * 0.18, x1: box.x1 - box.w * 0.18, y0: box.y0 + box.h * 0.16, y1: box.y1 - box.h * 0.15 } });
  P.draw((g) => { g.fillStyle = P2.rgba(C.carpRed, 0.85); g.beginPath(); g.arc(box.x1 - box.w * 0.14, box.y0 + box.h * 0.5, box.w * 0.038, 0, 7); g.fill(); g.fillStyle = P2.rgba(C.dark, 0.72); g.beginPath(); g.arc(box.x1 - box.w * 0.135, box.y0 + box.h * 0.5, box.w * 0.018, 0, 7); g.fill(); });
  P.innerShade(sh(C.carpFinShade, -0.2), { alpha: 0.3, blurPx: 8 });
};
const boardMesh = makeCard(boardPts, { paint: boardPaint, paper: H.paper, thickness: 0.08, edgeWidth: 0.06, pxPerUnit: 40, back: 'mirror', seed: 951 });
boardMesh.geometry.translate(0, -P2.bbox(boardPts).h / 2, 0);
const boardGroup = new THREE.Group(); boardGroup.add(boardMesh); boardGroup.visible = false; H.scene.add(boardGroup);

// Creation Stone unit (invulnerable scene unit)
const stoneArt = { pts: P2.shape.mound(P2.rng(3), { w: 3, h: 2, lobes: 5 }), paint: () => {}, height: 5.5 };
stoneUnit = {
  kind: 'stone', name: '创世石', handle: stoneHandle, baseY: stoneHandle.group.position.y, home: { x: STONE_AT[0], z: STONE_AT[1] },
  pos: stoneHandle.group.position, height: 8.0, radius: 2.8, maxHp: 9999, hp: 9999, defStart: 0, def: 0, dead: false, alive: true, invulnerable: true, hitT: 0, seed: 11,
};
units.push(stoneUnit);
// carp unit is tracked separately, also in units for attacks (it can be hit, not a combat AI)
units.push(carpUnit);

// Boss Tree King
const bossArt = ART.treeKingArt();
const uBoss = makeEnemy('boss', '树人之王', ...UNIT_POS.boss, bossArt, { maxHp: 6000, defStart: 30, melee: 10, ranged: 130, speedRating: 25 }, { scale: 1.0, radius: 2.5, sway: 0.08, res: 0.9, homeRadius: 0, state: { phase: 1 } });
bossUnit = uBoss;
uBoss.speed = 0;
uBoss.phase = 1;
uBoss.handle.pivot.traverse((o) => { if (o.userData.setGlow) o.userData.setGlow(1.0); });
// phase-2 chest vortex overlay: dark, clawed ring opened on the chest
const vortexPts = P2.roughen(circlePts(0, 5.9, 1.95, 24, 0.08, 0.5), P2.rng(88), { keepBase: false });
const vortexPaint = (P) => {
  const { box, r } = P;
  P.gradient(C.bossRoot, C.dark, 0.5); P.felt(0.9);
  P.draw((g) => {
    for (let i = 0; i < 3; i++) { g.strokeStyle = P2.rgba(C.bossBarkLight, 0.8); g.lineWidth = 0.12; g.beginPath(); for (let a = 0; a <= 5; a += 0.18) { const rr = 0.14 + a * 0.27, x = Math.cos(a + i * 2.1) * rr, y = 5.9 + Math.sin(a + i * 2.1) * rr; if (a === 0) g.moveTo(x, y); else g.lineTo(x, y); } g.stroke(); }
    g.fillStyle = C.red; g.beginPath(); g.arc(0, 5.9, 0.34, 0, 7); g.fill();
    g.fillStyle = C.orange; g.beginPath(); g.arc(0, 5.9, 0.16, 0, 7); g.fill();
  });
  P.glow((g) => { g.fillStyle = '#ffb060'; g.beginPath(); g.arc(0, 5.9, 0.25, 0, 7); g.fill(); });
};
const phase2Mesh = attachCard(uBoss.handle, [vortexPts, vortexPaint], { x: 0, y: 0, z: 0.16, scale: 1, visible: false, seed: 812 });
phase2Mesh.traverse((o) => { if (o.userData.setGlow) o.userData.setGlow(1.3); });
// dynamic solid for the boss (removed when he falls so the portal can be reached)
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
  fruit: ART.fruitArt(), bomb: ART.bombArt(), claw: ART.blackClawArt(), spike: ART.spikeArt(),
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
const paperBursts = life.bursts({ capacity: 180, cut: 'confetti', colors: [C.cyan, C.cream, C.goldLight, C.leafC, C.white], size: [0.09, 0.17], gravity: 1.8, drag: 1.8 });
function burst(x, y, z, colors, count = 10, scale = 1) {
  paperBursts.spawn([x, y, z], { count, colors, speed: [1.0, 2.0], scale, life: [0.6, 1.1], upBoost: 0.9 });
}
life.fallers({ count: 46, cut: 'leaf', colors: [C.leafA, C.leafB, C.leafC, C.olive, '#c8b672'], size: [0.18, 0.28], land: 8 });
life.motes({ count: 46, colors: ['#f4e8bc', '#e7d48a', C.leafC], cut: 'disc', size: [0.035, 0.06], speed: [0.18, 0.4], height: [0.35, 2.3], rise: 0.03 });
life.flyers({ count: 9, colors: ['#f5edb4', C.goldLight], size: 0.11, roam: 1.7, height: [0.45, 1.25], glow: 0.85, anchors: [[STONE_AT[0], STONE_AT[1] + 0.8], [-1, -14], [4, -8.5], [8, -38], [-11, -52], [4, -66], [-16, -91], [8, -94], [-8, -110], [4, -124]] });
// two layers of paper mist: broad drifting banks and smaller low wisps over the stream and glades
life.mist({ count: 15, size: [5.8, 8.8], y: 1.0, alpha: 0.21, drift: 0.28, color: C.mist });
life.mist({ count: 9, size: [3.3, 5.4], y: 0.85, alpha: 0.15, drift: 0.44, color: '#eff1e4' });
life.cloudShadows({ count: 3, size: [12, 20], alpha: 0.1, speed: 0.45, color: '#1f2c24' });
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
  log('雾影树人现形！');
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
  burst(p.x, Math.min(4, u.height * 0.55), p.z, u.kind === 'treant' ? [C.leafA, C.leafB, C.yellow, C.cream] : u.kind === 'boss' ? [C.bossBarkLight, C.goldLight, C.moss, C.cyan] : [C.bone, C.cream, C.red, C.leafB], u.kind === 'boss' ? 26 : 11, u.kind === 'boss' ? 1.5 : 0.9);
  if (by) log(`${u.name} 倒下了`);
  if (u === bossUnit) onBossDefeated();
}
function applyDamageToUnit(u, amount, source = '') {
  if (!u || u.dead) return 0;
  if (u.invulnerable) { if (source === 'hero') { log('创世石毫发无伤'); Sound.sfx('stoneClank'); } return 0; }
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
  if (carpUnit.dead) { setPrompt('穿云鲤已经沉入水底', 1.4); return; }
  const cp = carpUnit.handle.group.position;
  if (Math.hypot(hp.x - cp.x, hp.z - cp.z) > 4.6) { setPrompt('靠近水边的穿云鲤 (I) 才能骑乘', 1.4); return; }
  riding = true; uCarp.ridden = true; uCarp.hasBeenInWater = inWater(hp.x, hp.z);
  carpUnit.handle.group.visible = false; boardGroup.visible = true;
  H.recordFlap({ size: 0.3, up: true, pan: 0, distance: 0.6, key: 'mount' });
  Sound.sfx('mount');
  log('骑上穿云鲤 · 渡过溪水');
}
function dismountCarp() {
  riding = false;
  boardGroup.visible = false; carpUnit.handle.group.visible = true;
  const lw = uCarp.lastWater;
  const cp = carpUnit.handle.group.position; cp.set(lw.x, carpUnit.baseY, lw.z);
  uCarp.home = { x: lw.x, z: lw.z };
  H.recordFlap({ size: 0.22, up: true, pan: 0, distance: 0.6, key: 'dismount' });
  Sound.sfx('dismount');
  log('上岸，穿云鲤留在溪水里');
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
            if (Math.hypot(h2.x - tx, h2.z - tz) < 1.85) { const p = G.player; if (!p.dead) { p.hp -= 20; p.invuln = Math.max(p.invuln, 0.3); const dz = Math.hypot(tx - h2.x, tz - h2.z); burst(h2.x, 2.1, h2.z, [C.orange, C.red, C.cream], 9, 0.9); if (p.hp <= 0) { p.hp = 0; p.dead = true; endGame(false, '创世石果实'); } else log('被创世石果实砸中 -20% 生命'); } }
            for (const e of units.slice()) {
              if (e.dead || e === bossUnit || e === stoneUnit || e === carpUnit || e.invulnerable) continue;
              const ep = e.handle.group.position; if (Math.hypot(ep.x - tx, ep.z - tz) < 2.1) { e.hp = 0; killUnit(e, 'fruit'); log('创世石果实击倒了' + e.name); }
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
        else if (u.cd.melee <= 0 && !u.wind) { u.cd.melee = 1.35; Sound.sfx('guardSwing'); u.wind = { t: 0.45, dur: 0.45, type: 'melee', resolve: () => { const h2 = heroPos(), p2 = u.handle.group.position; if (Math.hypot(h2.x - p2.x, h2.z - p2.z) < 2.7) damagePlayer(20, '雾影树人'); } }; }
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
    log('树人之王进入二阶段 · 胸口漩涡张开，黑爪苏醒！');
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
    u.wind = { t: 0.48, dur: 0.48, type: 'melee', resolve: () => { const h2 = heroPos(), p2 = u.handle.group.position; if (Math.hypot(h2.x - p2.x, h2.z - p2.z) < 4.9) damagePlayer(10, '树人之王爪击'); } };
    return;
  }
  if (u.waveCd <= 0) {
    u.waveCd = u.phase === 2 ? 11.5 : 14.0;
    u.cast = { skill: 'wave', t: 0.95, dur: 0.95 };
    Sound.sfx('waveCharge');
    hint('树人之王蹲下蓄力光波！跳上漂浮平台躲避', 1.6);
    H.recordFlap({ size: 0.7, up: true, pan: 0, distance: 0.5, key: 'bossCharge' });
  } else if (u.rootCd <= 0) {
    u.rootCd = u.phase === 2 ? 13.0 : 16.0;
    u.cast = { skill: 'roots', t: 0.55, dur: 0.55 };
    Sound.sfx('rootsRumble');
    hint('树根突刺 · 4 个地洞出现，3 秒内离开', 2.0);
  } else if (u.phase === 2 && u.blackCd <= 0) {
    u.blackCd = 11.0;
    const tx = hp.x, tz = hp.z;
    const marker = makeGroundMarker('#2a1512', 0.48), line = makeGroundStrip(GLINE_DARK);
    u.cast = { skill: 'blackclaw', t: 1.05, dur: 1.05, target: { x: tx, z: tz }, marker, line };
    Sound.sfx('clawCast');
    hint('黑爪盯上了你的位置 · 离开暗色圆圈', 2.0);
    H.recordFlap({ size: 0.6, up: true, pan: 0, distance: 0.5, key: 'bossClaw' });
  } else if (u.bombCd <= 0) {
    u.bombCd = u.phase === 2 ? 7.2 : 9.2;
    u.cast = { skill: 'bombs', t: 0.75, dur: 0.75 };
    Sound.sfx('bombCast');
    hint('炸弹落下 · 离开落点圆圈', 1.8);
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
      w.hit = true; damagePlayer(130, '树人之王光波');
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
  DOM.boss.classList.add('on'); DOM.obj.textContent = '击败树人之王，打开传送门';
  log('树人之王苏醒 · 浮空平台可以躲避光波');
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
  DOM.obj.textContent = '走向树人之王身后的传送门';
  Sound.sfx('portalOpen');
  log('树人之王倒下 · 传送门展开了');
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
    DOM.overTitle.textContent = '第二册 · 雾隐森林 · 通关';
    DOM.overText.innerHTML = '树人之王化作一地纸屑，云雾散开。<br>SR-7 走进传送门，下一页的森林正在等待。';
    log('雾隐森林通关！');
  } else {
    DOM.overTitle.textContent = '书页合上了';
    DOM.overText.innerHTML = `SR-7 在雾中倒下${source ? '（' + source + '）' : ''}。<br>翻开同一页，再试一次。`;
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
  DOM.obj.textContent = '穿过雾隐森林，击败树人之王';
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
let menuMode = 'shelf';        // 'shelf' | 'opening' | 'intro' | 'starting'
let menuTimers = [];
function clearMenuTimers() { for (const id of menuTimers) clearTimeout(id); menuTimers = []; }
function setMenuTimer(fn, ms) { const id = setTimeout(fn, ms); menuTimers.push(id); return id; }
function playIntroToWorld(menu) {
  const bloom = document.getElementById('page-bloom');
  const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  menuMode = 'starting';
  clearMenuTimers();
  if (reduced) {
    menu.classList.add('starting', 'reveal');
    if (!SKIP_MENU) { H.setOpen(true); window.__papercraft?.resume(); }
    bloom?.classList.add('on');
    setMenuTimer(() => menu.classList.add('gone'), 260);
    setMenuTimer(() => bloom?.classList.remove('on'), 900);
    return;
  }
  menu.classList.add('starting');
  // push the open pages toward the lens, wash over with a warm paper bloom, and let the rising diorama take over
  setMenuTimer(() => { if (G.started && !SKIP_MENU) { H.setOpen(true); window.__papercraft?.resume(); } }, 140);
  setMenuTimer(() => {
    menu.classList.add('reveal');
    bloom?.classList.add('on');
    H.recordFlap({ size: 0.42, up: true, pan: 0, distance: 0.3, key: 'pageTurn' });
  }, 260);
  setMenuTimer(() => menu.classList.add('gone'), 1180);
  setMenuTimer(() => bloom?.classList.remove('on'), 1460);
}
function startGame({ instant = false } = {}) {
  if (G.inGame) return;
  if (holoModalOpen) closeHoloCard();
  G.inGame = true; G.started = true;
  document.body.classList.add('playing');
  const menu = document.getElementById('menu');
  if (menu) {
    if (!instant) playIntroToWorld(menu);
    else menu.classList.add('gone');
  }
  if (!SKIP_MENU && (!menu || instant)) H.setOpen(true);
  H.recordFlap({ size: 0.9, up: true, pan: 0, distance: 0.15, key: 'bookOpen' });
  Sound.start();
  if (!flags.TEST) {
    log('WASD 行走 · SPACE 跳跃 · J 光刃 · K 霰射 · U 飞弹 · I 骑乘');
    hint('第二册 · 雾隐森林 — 沿曲折小路前进，穿过溪流，击败尽头的树人之王', 4.0);
    updateHud();
  }
}

// ---------------------------------------------------------------- pop-up library menu ------------------------------
const VOLUMES = {
  1: { vol: '第一册', title: '深渊地牢', en: 'ABYSS DUNGEON', status: '可阅读', playable: true, hasCard: false,
    cardNote: '第一册闪卡制作中',
    blurb: '从潮汐狱门出发，沿沉链回廊与苦役刑场下潜，跨过黑水暗渠，经骨窟与符文囚室（支线符文泉）进入无光深井与深渊回廊，终点是深渊狱守的深渊之门。',
    keys: '路线：潮汐狱门 → 沉链回廊 → 苦役刑场 → 黑水暗渠 → 骨窟 → 符文囚室 → 无光深井 → 深渊回廊 → 深渊之门\nWASD 行走 · SPACE 跳跃 · J 光刃 · K 霰射 · U 飞弹 · I 骑乘 · M 静音',
    button: '进入故事',
    foot: '← → 切换书册 · Esc 返回书阁 · Enter 进入故事' },
  2: { vol: '第二册', title: '雾隐森林', en: 'WUYIN FOREST', status: '可阅读', playable: true, hasCard: true,
    blurb: '从雾林入口出发，沿羊皮纸小径绕过神殿遗迹，在溪流渡口跨水，经过创世石林后踏上四段北境弯道，再穿过荒石废墟、镜月池、菌光谷与古灯神龛，最终抵达树人之王盘踞的环形空地。',
    keys: '路线：入口林径 → 神殿遗迹 → 溪流渡口 → 创世石 → 北境四折 → 荒石废墟 → 镜月池 → 菌光谷 → 古灯神龛 → 树人之王\nWASD 行走 · SPACE 跳跃 · J 光刃 · K 霰射 · U 飞弹 · I 骑乘 · M 静音',
    button: '进入故事',
    foot: '← → 切换书册 · Esc 返回书阁 · Enter 进入故事' },
  3: { vol: '第三册', title: '开发中', en: 'IN DEVELOPMENT', status: '开发中', playable: false, hasCard: false,
    cardNote: '该册正在开发中',
    blurb: '这一册正在开发中，新的地图、怪物与纸页还在制作中，敬请期待。',
    keys: '第三册 · 开发中 · 敬请期待', button: '开发中 · 敬请期待', foot: '← → 切换书册 · Esc 返回书阁' },
  4: { vol: '第四册', title: '开发中', en: 'IN DEVELOPMENT', status: '开发中', playable: false, hasCard: false,
    cardNote: '该册正在开发中',
    blurb: '这一册正在开发中，新的地图、怪物与纸页还在制作中，敬请期待。',
    keys: '第四册 · 开发中 · 敬请期待', button: '开发中 · 敬请期待', foot: '← → 切换书册 · Esc 返回书阁' },
  5: { vol: '第五册', title: '开发中', en: 'IN DEVELOPMENT', status: '开发中', playable: false, hasCard: false,
    cardNote: '该册正在开发中',
    blurb: '这一册正在开发中，新的地图、怪物与纸页还在制作中，敬请期待。',
    keys: '第五册 · 开发中 · 敬请期待', button: '开发中 · 敬请期待', foot: '← → 切换书册 · Esc 返回书阁' },
};
let menuBook = 2;
let holoModalOpen = false;
let menuBound = false;

function updateIntroContent(n) {
  const v = VOLUMES[n];
  if (!v) return;
  const set = (id, text) => { const el = document.getElementById(id); if (el) el.textContent = text; };
  set('detail-vol', v.vol); set('detail-en', v.en); set('detail-title', v.title); set('detail-blurb', v.blurb);
  set('detail-keys', v.keys); set('detail-status', v.status); set('detail-foot', v.foot);
  const startBtn = document.getElementById('intro-start-btn');
  if (startBtn) { startBtn.textContent = v.button; startBtn.disabled = !v.playable; startBtn.setAttribute('aria-disabled', v.playable ? 'false' : 'true'); }
  const book = document.getElementById('intro-book');
  book?.classList.toggle('locked', !v.playable);
  const cardBtn = document.getElementById('intro-holo-btn');
  const img = document.getElementById('intro-holo-img');
  const cap = document.getElementById('intro-card-cap');
  const hasCard = !!v.hasCard;
  if (cardBtn) {
    cardBtn.classList.toggle('no-card', !hasCard);
    cardBtn.disabled = !hasCard;
    cardBtn.setAttribute('aria-disabled', hasCard ? 'false' : 'true');
    cardBtn.setAttribute('aria-label', hasCard ? `打开${v.title} 3D 全息流麻收藏卡` : `该册尚无全息收藏卡`);
  }
  if (img) img.alt = `${v.title} 3D 全息流麻收藏卡`;
  if (cap) cap.textContent = hasCard ? '3D 全息流麻收藏卡 · 点击赏卡' : (v.cardNote || '该册闪卡尚未制作');
  set('intro-left-kicker', hasCard ? `${v.vol}特典 · HOLO CARD` : `${v.vol} · HOLO CARD`);
  set('intro-ph-title', v.title);
  set('intro-ph-note', v.cardNote || '该册闪卡尚未制作');
}
function selectBook(n, { focus = false } = {}) {
  const v = VOLUMES[n];
  if (!v) return;
  menuBook = n;
  const menu = document.getElementById('menu');
  menu?.querySelectorAll('.volume').forEach((el) => {
    const on = Number(el.dataset.book) === n;
    el.classList.toggle('active', on);
    el.setAttribute('aria-pressed', on ? 'true' : 'false');
    if (on && focus) el.focus({ preventScroll: true });
  });
  updateIntroContent(n);
}
function pulseLocked() {
  const d = document.querySelector('.intro-right');
  if (!d) return;
  d.classList.remove('nudge'); void d.offsetWidth; d.classList.add('nudge');
  setTimeout(() => d.classList.remove('nudge'), 420);
}
function ensureSpread(vol, n) {
  if (!vol || vol.querySelector('.vol-spread')) return;
  const v = VOLUMES[n];
  if (!v) return;
  const sp = document.createElement('span'); sp.className = 'vol-spread'; sp.setAttribute('aria-hidden', 'true');
  const ltxt = n === 1 ? '铁门沉入地底，火把亮起' : '纸页展开，雾林醒来';
  const rtxt = n === 1 ? '九区下潜 · 黑水暗渠 · 深渊狱守' : '曲折北径与林间终点';
  sp.innerHTML = `<span class="spread-page spread-left"><span class="spread-kicker">纸境书阁 · ${v.vol}</span><span class="spread-ornament">${n === 1 ? '⌂' : '✦'}</span><span class="spread-title">${v.title}</span><span class="spread-en">${v.en}</span><span class="spread-text">${ltxt}</span></span><span class="spread-page spread-right"><span class="spread-kicker">MAP PREVIEW</span><span class="spread-ornament">❧</span><span class="spread-text">${rtxt}</span><span class="spread-page-num">— —</span></span>`;
  const cover = vol.querySelector('.vol-cover');
  vol.insertBefore(sp, cover);
}
function setIntroBookRect(cx, cy, w, h) {
  const book = document.getElementById('intro-book');
  if (!book) return;
  book.style.left = `${cx.toFixed(1)}px`;
  book.style.top = `${cy.toFixed(1)}px`;
  book.style.width = `${Math.round(w)}px`;
  book.style.height = `${Math.round(h)}px`;
}
function layoutIntroFallback() {
  const mobile = innerWidth <= 760;
  if (mobile) {
    const w = Math.min(innerWidth * 0.92, 460), h = Math.min(innerHeight * 0.82, 680);
    setIntroBookRect(innerWidth / 2, innerHeight * 0.48, w, h);
  } else {
    const w = Math.min(innerWidth * 0.78, 900), h = Math.min(innerHeight * 0.66, w / 1.4142);
    setIntroBookRect(innerWidth / 2, innerHeight * 0.47, w, h);
  }
}
function resetVolumeVars(menu) {
  menu.querySelectorAll('.volume').forEach((el) => {
    for (const k of ['--ax', '--ay', '--mx', '--my', '--ms']) el.style.removeProperty(k);
  });
}
function showIntroNow() {
  const menu = document.getElementById('menu'), intro = document.getElementById('book-intro');
  if (!menu || !intro) return;
  menu.classList.remove('opening', 'flip');
  resetVolumeVars(menu);
  syncHoloImage(menuBook === 2);
  menu.classList.add('intro-open');
  intro.classList.add('open'); intro.setAttribute('aria-hidden', 'false');
  menuMode = 'intro';
  const startBtn = document.getElementById('intro-start-btn');
  if (startBtn && !startBtn.disabled) startBtn.focus({ preventScroll: true });
  else document.getElementById('intro-back-btn')?.focus({ preventScroll: true });
}
function syncHoloImage(want) {
  const img = document.getElementById('intro-holo-img');
  if (!img) return;
  if (want) {
    if (!img.getAttribute('src')) {
      img.classList.remove('ready');
      img.setAttribute('src', img.dataset.src || './cards/wuyin-forest/output/holographic_card.webp');
    }
  } else {
    if (img.getAttribute('src')) img.removeAttribute('src');
    img.classList.remove('ready');
  }
}
function openBookIntro(n) {
  if (menuMode !== 'shelf' || G.inGame) return;
  const menu = document.getElementById('menu');
  if (!menu) return;
  selectBook(n);
  syncHoloImage(n === 2);
  const active = menu.querySelector('.volume.active');
  if (!active) return;
  ensureSpread(active, n);
  clearMenuTimers();
  const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  if (reduced) {
    layoutIntroFallback();
    showIntroNow();
    return;
  }
  const fan = document.getElementById('book-fan')?.getBoundingClientRect();
  const bw = active.offsetWidth, bh = active.offsetHeight;
  const targetX = innerWidth / 2, targetY = innerHeight * 0.47;
  const openScale = Math.max(1.05, Math.min((innerWidth * 0.78) / (bw * 2), (innerHeight * 0.64) / bh, 2.16));
  // fan centre is the untransformed layout centre of every volume (left/top 50% with negative margins)
  const layoutCx = fan ? fan.left + fan.width / 2 : innerWidth / 2;
  const layoutCy = fan ? fan.top + fan.height / 2 : innerHeight / 2;
  // the cover hinges on its left edge, so lift the card right by half the open spread; the opened book then centres on screen
  const cardTargetX = targetX + bw * openScale / 2;
  active.style.setProperty('--ax', `${(cardTargetX - layoutCx).toFixed(1)}px`);
  active.style.setProperty('--ay', `${(targetY - layoutCy).toFixed(1)}px`);
  active.style.setProperty('--mx', '0px');
  active.style.setProperty('--my', '0px');
  active.style.setProperty('--ms', openScale.toFixed(3));
  menuMode = 'opening';
  menu.classList.add('opening');
  // 1) chosen card lifts out of the fan and flies to centre; the other four books fan away
  // 2) cover swings open onto a two-page spread, then the interactive intro book takes its place exactly
  setMenuTimer(() => {
    menu.classList.add('flip');
    H.recordFlap({ size: 0.65, up: true, pan: 0, distance: 0.2, key: 'pageFlip' });
  }, 400);
  setMenuTimer(() => {
    if (menuMode !== 'opening') return;
    const spread = active.querySelector('.vol-spread');
    const sr = spread ? spread.getBoundingClientRect() : null;
    if (innerWidth <= 760 || !sr || sr.width < 220) layoutIntroFallback();
    else setIntroBookRect(sr.left + sr.width / 2, sr.top + sr.height / 2, sr.width, sr.height);
    showIntroNow();
  }, 880);
}
function switchIntro(n) {
  if (menuMode !== 'intro') return;
  if (n === menuBook) return;
  selectBook(n);
  syncHoloImage(n === 2);
  const intro = document.getElementById('book-intro');
  if (intro) { intro.classList.remove('turning'); void intro.offsetWidth; intro.classList.add('turning'); setTimeout(() => intro.classList.remove('turning'), 380); }
  H.recordFlap({ size: 0.2, up: true, pan: 0, distance: 0.4, key: 'pageTurn' });
  const btn = document.getElementById('intro-start-btn');
  if (btn && !btn.disabled) btn.focus({ preventScroll: true });
}
function closeIntro() {
  if (menuMode !== 'intro') return;
  const menu = document.getElementById('menu'), intro = document.getElementById('book-intro');
  menu?.classList.remove('intro-open');
  intro?.classList.remove('open', 'turning'); intro?.setAttribute('aria-hidden', 'true');
  syncHoloImage(false);
  menuMode = 'shelf';
  menu?.querySelector('.volume.active')?.focus({ preventScroll: true });
}
function launchBookOne() {
  const menu = document.getElementById('menu'), bloom = document.getElementById('page-bloom');
  clearMenuTimers();
  menuMode = 'starting';
  if (menu) {
    menu.classList.add('starting');
    setMenuTimer(() => menu.classList.add('reveal'), 60);
  }
  bloom?.classList.add('on');
  H.recordFlap({ size: 0.45, up: true, pan: 0, distance: 0.25, key: 'pageTurn' });
  // let the open book bloom play briefly, then load Book I's own papercraft scene
  setMenuTimer(() => { location.href = './abyss.html'; }, 520);
}
function startSelectedBook() {
  if (menuMode !== 'intro') { openBookIntro(menuBook); return; }
  if (menuBook === 1) { launchBookOne(); return; }
  if (VOLUMES[menuBook]?.playable) startGame();
  else pulseLocked();
}
function openHoloCard() {
  if (menuBook !== 2) return;
  const modal = document.getElementById('holo-modal'), frame = document.getElementById('holo-frame');
  if (!modal || !frame) return;
  if (!frame.getAttribute('src')) frame.setAttribute('src', frame.dataset.src);
  modal.classList.add('on'); modal.setAttribute('aria-hidden', 'false');
  holoModalOpen = true;
  document.getElementById('holo-close')?.focus({ preventScroll: true });
}
function closeHoloCard() {
  const modal = document.getElementById('holo-modal');
  if (!modal) return;
  modal.classList.remove('on'); modal.setAttribute('aria-hidden', 'true');
  holoModalOpen = false;
  // free the WebGL iframe once the lightbox has faded out; it lazily reloads next time it is opened
  const frame = document.getElementById('holo-frame');
  if (frame) setTimeout(() => { if (!holoModalOpen) frame.removeAttribute('src'); }, 260);
  document.getElementById('intro-holo-btn')?.focus({ preventScroll: true });
}
function showMenu() {
  const menu = document.getElementById('menu');
  if (!menu) return;
  clearMenuTimers();
  menuMode = 'shelf';
  menu.classList.remove('opening', 'flip', 'reveal', 'gone', 'intro-open', 'starting');
  resetVolumeVars(menu);
  document.getElementById('page-bloom')?.classList.remove('on');
  const intro = document.getElementById('book-intro');
  intro?.classList.remove('open', 'turning'); intro?.setAttribute('aria-hidden', 'true');
  syncHoloImage(false);
  if (!menuBound) {
    menuBound = true;
    const holoImg = document.getElementById('intro-holo-img');
    holoImg?.addEventListener('load', () => holoImg.classList.add('ready'));
    menu.querySelectorAll('.volume').forEach((el) => {
      el.addEventListener('click', (e) => {
        e.preventDefault(); e.stopPropagation();
        if (G.inGame || menuMode !== 'shelf') return;
        openBookIntro(Number(el.dataset.book));
      });
    });
    document.getElementById('intro-start-btn')?.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); startSelectedBook(); });
    document.getElementById('intro-back-btn')?.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); closeIntro(); });
    document.getElementById('intro-holo-btn')?.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); if (!G.inGame) openHoloCard(); });
    document.getElementById('book-intro')?.addEventListener('click', (e) => { if (e.target === e.currentTarget) closeIntro(); });
    document.getElementById('holo-close')?.addEventListener('click', (e) => { e.preventDefault(); closeHoloCard(); });
    const modal = document.getElementById('holo-modal');
    modal?.addEventListener('click', (e) => { if (e.target === modal) closeHoloCard(); });
  }
  document.getElementById('holo-modal')?.setAttribute('aria-hidden', 'true');
  holoModalOpen = false;
  selectBook(2);
}
function restartPage() {
  DOM.overlay.classList.remove('on');
  if (window.__papercraft) {
    window.__papercraft.restart();
    if (!SKIP_MENU) window.__papercraft.setOpen(true);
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
  if (!G.inGame) {
    if (holoModalOpen) {
      if (e.code === 'Escape') { e.preventDefault(); closeHoloCard(); }
      else if ((e.code === 'Enter' || e.code === 'Space') && document.activeElement?.id === 'holo-close') { e.preventDefault(); closeHoloCard(); }
      return;
    }
    if (menuMode === 'intro') {
      if (e.code === 'Escape') { e.preventDefault(); closeIntro(); return; }
      if (e.code === 'ArrowLeft') { e.preventDefault(); switchIntro(menuBook === 1 ? 5 : menuBook - 1); return; }
      if (e.code === 'ArrowRight') { e.preventDefault(); switchIntro(menuBook === 5 ? 1 : menuBook + 1); return; }
      if (/^Digit[1-5]$/.test(e.code)) { e.preventDefault(); switchIntro(Number(e.code.slice(5))); return; }
      if (e.code === 'Enter' || e.code === 'Space') {
        const a = document.activeElement;
        if (a && (a.id === 'intro-start-btn' || a.id === 'intro-back-btn' || a.id === 'intro-holo-btn')) { e.preventDefault(); a.click(); return; }
        e.preventDefault(); startSelectedBook(); return;
      }
      return;
    }
    if (menuMode !== 'shelf') return;   // opening animation in progress
    if (e.code === 'ArrowLeft') { e.preventDefault(); selectBook(menuBook === 1 ? 5 : menuBook - 1, { focus: true }); return; }
    if (e.code === 'ArrowRight') { e.preventDefault(); selectBook(menuBook === 5 ? 1 : menuBook + 1, { focus: true }); return; }
    if (/^Digit[1-5]$/.test(e.code)) { e.preventDefault(); selectBook(Number(e.code.slice(5)), { focus: true }); return; }
    if (e.code === 'Enter' || e.code === 'Space') {
      const a = document.activeElement;
      if (a && a.classList?.contains('volume')) { e.preventDefault(); a.click(); return; }
      e.preventDefault(); openBookIntro(menuBook); return;
    }
    return;
  }
  if (e.code === 'Space') { e.preventDefault(); doJump(); }
  else if (e.code === 'KeyJ') tryMelee();
  else if (e.code === 'KeyK') tryShot();
  else if (e.code === 'KeyU') tryMissile();
  else if (e.code === 'KeyI') toggleMount();
  else if (e.code === 'KeyM') { const muted = Sound.toggleMute(); log(muted ? '声音已静音 (M)' : '声音已开启 (M)'); }
  else if (e.code === 'KeyR') { if (G.ended || e.shiftKey) restartPage(); }
});
// click on canvas in capture mode still folds world via harness default; okay.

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
    else if (riding) prompt = inWater(hp.x, hp.z) ? '骑乘穿云鲤渡水中 · 到岸自动下坐骑' : '按 I 下坐骑';
    else if (!carpUnit.dead && !inWater(hp.x, hp.z) && Math.hypot(hp.x - carpUnit.handle.group.position.x, hp.z - carpUnit.handle.group.position.z) < 4.6) prompt = '按 I 骑乘穿云鲤';
    else if (G.portalActive && Math.hypot(hp.x - PORTAL_AT[0], hp.z - PORTAL_AT[1]) < 3.6) prompt = '走向传送门 · 离开雾隐森林';
    else if (Math.hypot(hp.x - STONE_AT[0], hp.z - STONE_AT[1]) < 7.2 && p.hp < p.maxHp) prompt = '创世石草丛回血 +1 HP/s · 小心果实';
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
const CAMT = { started: false, p: 0, dur: 2.2, from: new THREE.Vector3(0, 1.5, -8), center: new THREE.Vector3() };
function updateCameraTransition(dt) {
  if (SKIP_MENU || !G.inGame || !H.hero) return;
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
H.onRestart(() => { CAMT.started = false; CAMT.p = 0; CAMT.from.set(0, 1.5, -8); });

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
  if (SKIP_MENU || !G.inGame || G.ended) return;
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
  // ?test: material check near the test camera: hero, skeleton, treant, bush, rock, tree, ruin bit
  // the world above is already built; ?test uses the harness's close camera and hides the HUD.
  // (keeping the full world built means the test lens looks at real nearby pieces; put a few test cards around the test target)
  // create a small skeleton + treant near test target for judging cut edges / prints
  // (they are already in the world at their positions; add a close-up cast near [2, -3])
  const sk = ART.skeletonArt(), tr = ART.treantArt();
  popup(sk.pts, sk.paint, { x: -1.2, z: -2.2, scale: 0.9, sway: 0.1 });
  popup(tr.pts, tr.paint, { x: 5.6, z: -2.8, scale: 0.85, sway: 0.2 });
  addBush(1.6, -1.2, { scale: 0.9, yaw: 0.2 });
  addCard(SETS.rocks, 4.4, -1.4, { scale: 0.85, yaw: 0.1 });
  addTree(-4.4, -5.6, { variant: 2, scale: 0.9 });
  popup(ART.spikeArt().pts, ART.spikeArt().paint, { x: 6.8, z: -5.8, scale: 0.8, sway: 0 });
}

H.start();
resetGame();
applyRenderQuality();
if (SKIP_MENU) startGame({ instant: true });
else {
  showMenu();
  // the opaque menu covers the canvas: stop the real-time diorama render loop until 进入故事 resumes it
  window.__papercraft?.step(0);
}
// debug / test hooks
window.__papercraft.game = {
  state: G, units, boss: bossUnit, stone: stoneUnit, carp: carpUnit, arena: ARENA, portal: portalHandle, heroHandle,
  damageBoss(n = 3000) { applyDamageToUnit(bossUnit, n, 'hero'); },
  startBoss: () => { window.__papercraft?.place(ARENA.x, ARENA.z + 6.0); startBossFight(); },
  killAll() { for (const u of units) if (u !== bossUnit && u !== stoneUnit && u !== carpUnit) { u.hp = 0; killUnit(u, 'hero'); } },
  reveal() { for (const u of units) if (u.kind === 'treant') revealTreant(u); },
  win() { if (!G.portalActive) { bossUnit.hp = 0; killUnit(bossUnit, 'hero'); } },
  openPortal() { onBossDefeated(); },
  melee: tryMelee, shot: tryShot, missile: tryMissile, mount: toggleMount, jump: doJump, start: startGame,
  audio: Sound, frogs, perf: PERF,
};
