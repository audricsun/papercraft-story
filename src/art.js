// src/art.js — WUYIN FOREST paper prints.
// Every silhouette and layered print here is drawn for this world: misty damp woodland, charcoal branches,
// muted moss greens, parchment mist, small gold/red accents. Built with the papercraft kit's procedural-art method
// (layered collage prints, chunky cuts, 3-5 inks a piece), never from the countryside example.
import * as P2 from '../lib/paperkit-2d.js';

export const C = {
  ground: '#b7c2aa', wash: '#9fb092', washWarm: '#c6cdb6', mossDeep: '#7f927a',
  path: '#d8d0b4', pathEdge: '#7c8c6b', ink: '#241f1a', shadow: '#2d3f30', haze: '#a8b5a2', mist: '#e6eadb',
  water: '#5e9fa4', waterDeep: '#2f6f78', waterRim: '#e3e8d2', foam: '#eef0dc',
  leafA: '#3f6148', leafB: '#567a50', leafC: '#7c9866', leafD: '#2f4a3c', olive: '#8e9c5e', pine: '#3a5a4a',
  trunk: '#4a3b30', trunkDark: '#2e2823', branch: '#322d28',
  stone: '#8c948c', stoneLight: '#b2b7aa', stoneDark: '#59635c', moss: '#6d8a55',
  wood: '#6d5440', woodDark: '#47362a', parchment: '#e6dfc9', cream: '#eee6cf',
  gold: '#c9a24a', goldLight: '#e8cf88', goldDark: '#7c5d28',
  red: '#b8463a', redDark: '#7e2a24', orange: '#d9893d', yellow: '#e7c14a',
  cyan: '#63d7e2', cyanHot: '#b8f2f4', white: '#f5f3e8', whiteShade: '#ccd3cc', graphite: '#4b555c', visor: '#1d2a33',
  bone: '#ded7bd', boneShade: '#a79e82', rust: '#9c5a32', blood: '#a33b30',
  fur: '#6b4a36', leather: '#7a5a3a', sash: '#a84536', steel: '#8f9a95', steelDark: '#59625f',
  hood: '#2f322e', cape: '#2b302b', bow: '#8a5b39',
  carpBody: '#e9c99f', carpScale: '#cf7a55', carpFin: '#f0ead8', carpFinShade: '#b9c7c0', carpRed: '#c44234',
  bossBark: '#3f3a32', bossBarkLight: '#5f5546', bossMoss: '#4f6b44', bossRoot: '#2c2824', bossClaw: '#1f1c1a', bossCannon: '#6e726b',
  dark: '#1d1a16',
};
const D = P2.draw2;
const sh = P2.shade;
const PI = Math.PI;

// ---------------------------------------------------------------- environment silhouettes + prints ---------------

function leafLobe(P, cx, cy, x, y, len, ang, col, vein) {
  const g = P.g; g.fillStyle = col;
  P2.fillLeaf(g, x, y, len, ang, 0.34);
  if (vein) {
    const s = P.px * 1.2; g.strokeStyle = vein; g.lineWidth = s; g.lineCap = 'round';
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(ang) * len * 0.78, y + Math.sin(ang) * len * 0.78); g.stroke();
  }
}

/** A mist-forest tree: broad lobed crown, thick charcoal branches, fat leaves in muted greens and cream/gold accents. */
function paintMistTree(variant) {
  return (P) => {
    const { box, r, pts } = P, cx = (box.x0 + box.x1) / 2, topF = 0.3;
    const cy0 = box.y0 + box.h * topF, rx = box.w / 2, ry = (box.y1 - cy0) / 2, cy = cy0 + ry;
    const leaf = [C.leafA, C.leafB, C.leafD, C.leafA][variant % 4];
    const accents = [
      { a: '#e4dcc0', b: C.goldLight },
      { a: C.red, b: '#e4dcc0' },
      { a: C.leafC, b: '#e4dcc0' },
      { a: C.goldLight, b: C.olive },
    ][variant % 4];
    const sparse = variant % 4 === 2;
    P.gradient(sh(P2.mix(leaf, C.leafC, 0.15), 0.12), sh(leaf, -0.13), 0.6); P.felt(1);
    // a darker outer canopy sheet lobe patch, so the silhouette reads as printed card, not a flat vector
    P.layer(P2.shape.mound(r, { w: box.w * 0.72, h: box.h * 0.45, lobes: 5, depth: 0.2 }).map(([x, y]) => [x + cx, y + box.y1 - box.h * 0.43]), sh(leaf, -0.1), { rim: 0.7, lip: 0.6 });
    const T = Math.max(box.w * 0.12, 0.52);
    const sx = cx + (r() - 0.5) * T * 0.25, sy = cy0 + ry * 0.26, tips = [];
    P.layer((g) => {
      P2.fillLimb(g, cx, box.y0 - 0.1, cx, (box.y0 + sy) / 2, sx, sy, T, T * 0.52);
      const n = sparse ? 7 : 5;
      for (let i = 0; i < n; i++) {
        const t = i / (n - 1) - 0.5, a = t * 2.35 + (r() - 0.5) * 0.2;
        const len = (sparse ? 0.86 : 0.73) + r() * 0.08;
        const ex = sx + Math.sin(a) * rx * len, ey = sy + Math.cos(a) * (cy + ry * 0.72 - sy) * len;
        const mx = sx + (ex - sx) * 0.34, my = sy + (ey - sy) * 0.7;
        P2.fillLimb(g, sx, sy, mx, my, ex, ey, T * (sparse ? 0.4 : 0.34), T * 0.1);
        tips.push([ex, ey, Math.atan2(ey - my, ex - mx)]);
        for (const f of [0.45 + r() * 0.12, 0.72 + r() * 0.08]) {
          const [bx, by] = P2.limbPoint(sx, sy, mx, my, ex, ey, f), sd = (f < 0.6 ? 1 : -1) * (a >= 0 ? 1 : -1);
          const ta = Math.atan2(ey - my, ex - mx) + sd * (0.7 + r() * 0.25), tl = Math.min(rx, ry) * (0.25 + r() * 0.1);
          const kx = bx + Math.cos(ta) * tl, ky = by + Math.sin(ta) * tl;
          P2.fillLimb(g, bx, by, (bx + kx) / 2 + Math.cos(ta) * tl * 0.18, (by + ky) / 2 + Math.sin(ta) * tl * 0.18, kx, ky, T * 0.14, T * 0.05);
          tips.push([kx, ky, ta]);
        }
      }
    }, C.branch, { lip: 0.75, shade: 0.5 });
    const Lb = box.w * 0.155, placed = [], nLeaves = sparse ? 11 : 18;
    for (const [x, y, a] of tips) placed.push({ x, y, a: a + (r() - 0.5) * 0.35, L: Lb * (0.86 + r() * 0.26) });
    for (let guard = 0; placed.length < nLeaves && guard < 800; guard++) {
      const ang = r() * PI * 2, rr = Math.sqrt(r()) * 0.84, x = cx + Math.cos(ang) * rx * rr, y = cy + Math.sin(ang) * ry * rr;
      if (placed.some((q) => Math.hypot(q.x - x, q.y - y) < Lb * 0.72)) continue;
      placed.push({ x, y, a: Math.atan2(y - sy, x - sx) + (r() - 0.5) * 1.1 + PI * 0.5, L: Lb * (0.82 + r() * 0.28) });
    }
    const tones = [sh(leaf, 0.18), sh(leaf, -0.2), accents.a];
    placed.forEach((q, i) => {
      const col = tones[i % 10 < 5 ? 0 : i % 10 < 8 ? 1 : 2];
      leafLobe(P, cx, cy, q.x, q.y, q.L, q.a, col, P2.rgba(sh(col, -0.3), 0.55));
    });
    // accents: berries / blossoms / golden fruit in contrasting inks, kept countable (4-7)
    const nb = sparse ? 3 : 6;
    P.layer((g) => {
      g.fillStyle = accents.b;
      for (let i = 0; i < nb; i++) {
        const q = placed[Math.floor(r() * placed.length)], rr = box.w * 0.022;
        g.beginPath(); g.arc(q.x + (r() - 0.5) * Lb * 0.5, q.y + (r() - 0.5) * Lb * 0.5, rr, 0, PI * 2); g.fill();
      }
    }, accents.b, { lip: 0.8, depth: 0.62 });
    P.innerShade(sh(leaf, -0.62), { alpha: 0.32, blurPx: 11 });
  };
}

export function treeArt(r, variant = 0) {
  const bare = variant % 4 === 2;
  const h = (bare ? 7.6 : 7.2) + r() * 1.8, w = h * (bare ? 0.72 : 0.8) * (0.94 + r() * 0.12);
  const rx = w / 2, ry = (h * (bare ? 0.5 : 0.56)) / 2, cy = h - ry;
  let pts = P2.shape.radial(r, { cx: 0, cy, rx, ry, lobes: bare ? 5 : 7 + Math.floor(r() * 2), depth: bare ? 0.25 : 0.17, wobble: 0.055, n: 150, stalk: { w: w * 0.14, base: 0 } });
  pts = P2.roughen(pts, r).map(([x, y]) => [x, y < 0.05 ? 0 : y]);
  return { pts, paint: paintMistTree(variant), height: h, solid: 0.55 };
}

/** Tiered mist pine: dark teal tiers, scalloped lower edges, pale cut lips, needle dashes, gold-tipped cones. */
function pineOutline(r, w, h, tiers = 5) {
  const trunkW = w * 0.15, trunkH = h * 0.1, tierH = (h - trunkH) / tiers, tip = [];
  for (let i = 0; i < tiers; i++) tip.push([(w / 2) * (1 - (i / tiers) * 0.68) * (0.94 + r() * 0.12), trunkH + i * tierH * 0.9]);
  const right = [], ns = Math.max(2, Math.round((tip[0][0] - trunkW / 2) / (w * 0.15))), dep = tierH * 0.12;
  for (let k = 1; k <= ns; k++) {
    const x = trunkW / 2 + (tip[0][0] - trunkW / 2) * k / ns, xm = x - (tip[0][0] - trunkW / 2) / ns / 2;
    right.push([xm, trunkH - dep], [x, trunkH]);
  }
  for (let i = 0; i < tiers; i++) {
    if (i > 0) right.push(tip[i]);
    if (i < tiers - 1) right.push([tip[i + 1][0] * 0.68, tip[i + 1][1] + tierH * 0.06]);
  }
  const R = [[trunkW / 2, 0], [trunkW / 2, trunkH], ...right, [0, h]];
  const L = R.slice(0, -1).reverse().map(([x, y]) => [-x, y]);
  return [...R, ...L];
}
function paintMistPine(variant) {
  return (P) => {
    const { box, r, pts } = P, cx = (box.x0 + box.x1) / 2;
    const c = [C.pine, P2.mix(C.pine, C.leafA, 0.55), P2.mix(C.pine, C.leafD, 0.45)][variant % 3];
    const pale = P2.mix(c, '#e7e8cf', 0.55), dark = sh(c, -0.42);
    P.fill(sh(c, -0.18)); P.felt(1);
    const st = P2.spanAt(pts, box.y0 + box.h * 0.02) || [cx - box.w * 0.07, cx + box.w * 0.07];
    let tips = P2.tierTips(pts, box);
    if (tips.length < 2) tips = Array.from({ length: 5 }, (_, i) => [box.w * 0.5 * (1 - i / 5 * 0.68), box.y0 + box.h * (0.1 + 0.8 * i / 5)]);
    P.layer((g) => g.fillRect(st[0] - box.w * 0.03, box.y0 - 1, st[1] - st[0] + box.w * 0.06, tips[0][1] - box.y0 + box.h * 0.05), C.trunk, { lip: 0.6 });
    tips.forEach(([hw, yb], k) => {
      const top = k + 1 < tips.length ? Math.min(box.y1 + 1, tips[k + 1][1] + (box.y1 - tips[k + 1][1]) * 0.58) : box.y1 + 1;
      const n = Math.max(3, Math.round(hw * 2 / (box.w * 0.21))), sw = hw * 2.14 / n, dep = Math.min(sw * 0.32, box.h * 0.036);
      P.layer((g) => {
        g.beginPath(); g.moveTo(cx - hw * 1.06, yb + dep);
        for (let i = 0; i < n; i++) { const x0 = cx - hw * 1.06 + i * sw; g.quadraticCurveTo(x0 + sw / 2, yb - dep, x0 + sw, yb + dep); }
        g.lineTo(cx, top); g.closePath(); g.fill();
      }, k % 2 ? P2.mix(c, C.leafB, 0.12) : c, { rim: 1, lip: 0.75, depth: 1 });
      const nh = (Math.min(top, box.y1) - yb) * 0.55;
      P.draw((g) => {
        for (const [col, m] of [[pale, 5 + Math.round(hw / box.w * 6)], [dark, 3 + Math.round(hw / box.w * 4)]]) {
          g.fillStyle = col;
          for (let i = 0; i < m; i++) {
            const u = (r() - 0.5) * 1.5, x = cx + u * hw * 0.78, y = yb + dep * 1.5 + r() * nh * 0.7;
            P2.fillLeaf(g, x, y, nh * (0.32 + r() * 0.14), -PI / 2 + u * 0.55 + (r() - 0.5) * 0.25, 0.16);
          }
        }
      });
    });
    P.layer((g) => { for (let i = 0; i < 3; i++) { g.beginPath(); g.arc(box.x1 - box.w * (0.08 + i * 0.06), box.y1 - box.h * (0.07 + i * 0.04), box.w * 0.03, 0, 7); g.fill(); } }, C.goldLight, { lip: 0.7, depth: 0.7 });
    P.innerShade(sh(c, -0.62), { alpha: 0.34, blurPx: 11 });
  };
}
export function pineArt(r, variant = 0) {
  const h = 8 + r() * 2.2, w = h * (0.55 + r() * 0.08);
  let pts = P2.roughen(pineOutline(r, w, h, 5), r).map(([x, y]) => [x, y < 0.05 ? 0 : y]);
  return { pts, paint: paintMistPine(variant), height: h, solid: 0.5 };
}

function paintBushLayer(color, inner, variant) {
  return (P) => {
    const { box, r, U } = P, cx = (box.x0 + box.x1) / 2;
    P.gradient(sh(color, 0.13), sh(color, -0.14), 0.45); P.felt(1);
    if (inner) {
      P.layer(P2.shape.mound(r, { w: box.w * 0.68, h: box.h * 0.66, lobes: 5, depth: 0.15 }).map(([x, y]) => [x + cx, y + box.y0]), P2.mix(color, variant % 2 ? C.olive : C.leafC, 0.42), { rim: 0.85, lip: 0.8 });
      const n = Math.max(3, Math.min(5, Math.round(box.w / U)));
      P.layer((g) => {
        for (let i = 0; i < n; i++) {
          const t = (i + 0.5) / n - 0.5, len = box.h * 0.5 * (0.85 + r() * 0.2), ang = -t * 0.95 + (r() - 0.5) * 0.15, x = cx + t * box.w * 0.15;
          g.strokeStyle = sh(color, -0.35); g.lineWidth = U * 0.05; g.lineCap = 'round';
          g.beginPath(); g.moveTo(x, box.y0 + box.h * 0.05); g.lineTo(x - Math.sin(ang) * len, box.y0 + box.h * 0.05 + Math.cos(ang) * len); g.stroke();
          const tx = x - Math.sin(ang) * len, ty = box.y0 + box.h * 0.05 + Math.cos(ang) * len;
          g.fillStyle = variant % 2 ? C.red : C.goldLight;
          for (let k = 0; k < 3; k++) { g.beginPath(); g.arc(tx + (r() - 0.5) * U * 0.16, ty + (r() - 0.5) * U * 0.16, U * 0.055, 0, 7); g.fill(); }
        }
      }, sh(color, -0.32), { lip: 0.5, depth: 0.65 });
    } else {
      // outer card: big dappled leaf blades around the rim, not tone-on-tone
      P.layer((g) => {
        for (let i = 0; i < 7; i++) {
          const a = PI * (0.12 + 0.76 * i / 6), x = cx + Math.cos(a) * box.w * 0.3, y = box.y0 + box.h * 0.28 + Math.sin(a) * box.h * 0.34;
          g.fillStyle = sh(color, i % 3 ? 0.16 : -0.16); P2.fillLeaf(g, x, y, Math.min(box.w, box.h) * 0.34, a + (r() - 0.5) * 0.3, 0.36);
        }
      }, color, { lip: 0.55, depth: 0.7 });
    }
    P.innerShade(sh(color, -0.62), { alpha: 0.32, blurPx: 9 });
  };
}
export function bushArt(r, variant = 0) {
  const w = 4.4 + r() * 1.8, h = w * (0.46 + r() * 0.08);
  const col = [C.leafB, C.leafA, C.leafC, C.leafD][variant % 4];
  const layers = [
    { pts: P2.roughen(P2.shape.mound(r, { w, h, lobes: 7, depth: 0.18 }), r).map(([x, y]) => [x, y < 0.05 ? 0 : y]), paint: paintBushLayer(sh(col, -0.05), false, variant), z: 0 },
    { pts: P2.roughen(P2.shape.mound(r, { w: w * 0.76, h: h * 0.68, lobes: 5, depth: 0.14 }), r).map(([x, y]) => [x, y < 0.05 ? 0 : y]), paint: paintBushLayer(P2.mix(col, variant % 2 ? C.olive : C.leafC, 0.45), true, variant), z: 0.42 },
  ];
  return { layers, height: h, solid: w * 0.3 };
}

export function rockArt(r, variant = 0) {
  const w = 3.1 + r() * 1.6, h = w * (0.52 + r() * 0.1);
  const pts = P2.roughen(P2.shape.mound(r, { w, h, lobes: 4 + (variant % 3), depth: 0.11 }), r).map(([x, y]) => [x, y < 0.05 ? 0 : y]);
  const c = variant % 2 ? C.stone : P2.mix(C.stone, C.leafA, 0.18);
  const paint = (P) => {
    const { box, r } = P;
    P.gradient(sh(c, 0.15), sh(c, -0.05), 0.6); P.felt(1.2);
    const line = (x) => [[x, box.y1 + 1], [x + box.w * 0.12, box.y0 + box.h * 0.62], [x + box.w * 0.2, box.y0 + box.h * 0.34], [x + box.w * 0.32, box.y0 - 1]];
    const a0 = box.x0 + box.w * (0.32 + r() * 0.1), b0 = a0 + box.w * (0.15 + r() * 0.05);
    P.layer([...line(b0), [box.x1 + 1, box.y0 - 1], [box.x1 + 1, box.y1 + 1]], sh(c, -0.08), { lip: 0, shadow: 0, shade: 0.3, felt: 1.2 });
    P.layer([...line(a0), ...line(b0).reverse()], sh(c, -0.3), { lip: 0, shadow: 0.5, shade: 0.3, felt: 1.2 });
    P.marks('dot', { color: sh(c, -0.5), alpha: 0.5, size: 0.03, density: 0.5 });
    P.marks('dot', { color: sh(c, 0.45), alpha: 0.45, size: 0.025, density: 0.3 });
    // moss cap + tiny cream lichen
    P.layer(P2.shape.mound(r, { w: box.w * 0.64, h: box.h * 0.25, lobes: 6, depth: 0.25 }).map(([x, y]) => [x + box.x0 + box.w * 0.38, box.y1 - box.h * 0.22 + y]), C.moss, { rim: 0.75, lip: 0.7 });
    P.layer((g) => { for (let i = 0; i < 4; i++) { g.beginPath(); g.arc(box.x0 + box.w * (0.2 + r() * 0.55), box.y0 + box.h * (0.2 + r() * 0.35), box.w * 0.025, 0, 7); g.fill(); } }, C.cream, { lip: 0.6, depth: 0.65 });
    P.innerShade(sh(c, -0.66), { alpha: 0.34, blurPx: 10 });
  };
  return { pts, paint, height: h, solid: w * 0.38 };
}

export function fernArt(r) {
  const [pts, paint] = P2.drawnPiece((g, ink) => {
    const s = 1;
    g.fillStyle = ink(sh(C.leafA, -0.15));
    D.ell(g, 0, 1.1 * s, 0.22 * s, 1.02 * s, 0);
    for (const [x, y, rx, ry, rot] of [[-0.42, 1.0, 0.26, 0.82, 0.5], [0.42, 1.0, 0.26, 0.82, -0.5], [-0.72, 0.7, 0.22, 0.62, 1.0], [0.72, 0.7, 0.22, 0.62, -1.0]]) {
      g.fillStyle = ink(C.leafB); D.ell(g, x * s, y * s, rx * s, ry * s, rot);
    }
    g.strokeStyle = ink(C.leafC, 'print'); g.lineWidth = 0.045 * s; g.lineCap = 'round';
    for (const [x, y, a] of [[0, 1.15, 0], [-0.5, 0.78, 0.5], [0.5, 0.78, -0.5], [-0.86, 0.52, 0.95], [0.86, 0.52, -0.95]]) {
      g.beginPath(); g.moveTo(x * s, y * s * 0.35); g.lineTo(x * s + Math.sin(a) * 0.48 * s, y * s + Math.cos(a) * 0.55 * s); g.stroke();
    }
  }, { w: 2.9, h: 2.6, name: 'fern' });
  return { pts, paint, height: 2.5 };
}

export function tuftArt(r, reed = false) {
  const w = reed ? 2.2 : 3.0, h = reed ? 3.2 : 1.7;
  const pts = P2.roughen(P2.shape.mound(r, { w, h, lobes: reed ? 7 : 9, depth: reed ? 0.48 : 0.3 }), r).map(([x, y]) => [x, y < 0.04 ? 0 : y]);
  const paint = (P) => {
    const { box, r, g } = P, cc = reed ? P2.mix(C.leafA, C.olive, 0.35) : C.leafB;
    P.gradient(sh(cc, 0.12), sh(cc, -0.16), 0.5); P.felt(0.8);
    P.draw((gg) => { for (let i = 0; i < (reed ? 6 : 5); i++) { const x = box.x0 + box.w * (0.18 + 0.64 * (i + 0.5) / (reed ? 6 : 5)); gg.strokeStyle = P2.rgba(sh(cc, i % 2 ? -0.35 : 0.35), 0.8); gg.lineWidth = P.px * 1.5; gg.beginPath(); gg.moveTo(x, box.y0); gg.lineTo(x + (r() - 0.5) * box.w * 0.1, box.y0 + box.h * (0.55 + r() * 0.3)); gg.stroke(); } });
    if (reed) P.layer((gg) => { for (let i = 0; i < 4; i++) { const x = box.x0 + box.w * (0.2 + i * 0.19), y = box.y0 + box.h * (0.66 + (i % 2) * 0.12); gg.beginPath(); gg.ellipse(x, y, box.w * 0.075, box.h * 0.13, 0.08, 0, PI * 2); gg.fill(); } }, C.wood, { lip: 0.7, depth: 0.65 });
    P.innerShade(sh(cc, -0.6), { alpha: 0.28, blurPx: 6 });
  };
  return { pts, paint, height: h };
}

export function mushroomArt(r, variant = 0) {
  const capCol = [C.gold, C.red, C.cream, C.gold][variant % 4];
  const h = 1.5 + r() * 0.6;
  const [pts, base] = P2.drawnPiece((g, ink) => {
    const s = h / 2;
    g.fillStyle = ink(C.cream); D.rect(g, -0.14 * s, 0, 0.28 * s, 0.95 * s, 0.08 * s);
    g.fillStyle = ink(sh(capCol, -0.12)); D.ell(g, 0, 1.02 * s, 0.85 * s, 0.36 * s);
    g.fillStyle = ink(sh(capCol, 0.1)); D.ell(g, -0.18 * s, 1.18 * s, 0.56 * s, 0.36 * s);
    g.fillStyle = ink(C.cream, 'print');
    for (const [x, y, rr] of [[-0.38, 1.22, 0.09], [0.08, 1.38, 0.08], [0.36, 1.12, 0.075], [-0.08, 1.02, 0.06], [0.54, 1.02, 0.055]]) { g.beginPath(); g.arc(x * s, y * s, rr * s, 0, 7); g.fill(); }
    g.strokeStyle = ink(sh(C.wood, -0.2), 'print'); g.lineWidth = 0.035 * s; g.beginPath(); g.moveTo(-0.28 * s, 0.9 * s); g.lineTo(0, 0.98 * s); g.lineTo(0.28 * s, 0.9 * s); g.stroke();
  }, { w: 2.2, h: 2.2, name: 'mushroom' });
  const paint = (P) => { base(P); if (variant % 4 === 1) P.glow((g) => { g.globalAlpha = 0.55; g.beginPath(); g.arc(0, (h / 2) * 1.05, 0.35 * (h / 2), 0, 7); g.fill(); }); };
  return { pts, paint, height: h * 1.05 };
}

export function stumpArt(r) {
  const [pts, paint] = P2.drawnPiece((g, ink) => {
    g.fillStyle = ink(C.trunk); D.rect(g, -0.75, 0, 1.5, 0.85, 0.12);
    g.fillStyle = ink(sh(C.trunk, 0.14)); D.ell(g, 0, 0.85, 0.75, 0.24);
    g.fillStyle = ink(sh(C.trunk, 0.35), 'print'); D.ell(g, 0, 0.85, 0.5, 0.15); D.ell(g, 0, 0.85, 0.25, 0.075);
    g.fillStyle = ink(C.trunk); D.poly(g, [[0.5, 0.15], [1.18, 0.02], [1.08, 0.28], [0.52, 0.45]]);
    g.fillStyle = ink(C.moss, 'print'); D.ell(g, -0.5, 0.5, 0.24, 0.15, 0.3);
  }, { w: 2.6, h: 2.0, name: 'stump' });
  return { pts, paint: (P) => { paint(P); P.innerShade(C.ink, { alpha: 0.28, blurPx: 6 }); }, height: 1.4 };
}

export function cloudPuffArt(r) {
  const w = 4.4 + r() * 1.6, h = 1.5 + r() * 0.5;
  const pts = P2.shape.cloud(r, { w, h, puffs: 5 });
  const paint = (P) => {
    const { box, r } = P, c = C.mist;
    P.gradient(sh(c, 0.06), sh(c, -0.12), 0.4); P.felt(0.8);
    P.layer(P2.shape.cloud(r, { w: box.w * 0.68, h: box.h * 0.6, puffs: 4 }).map(([x, y]) => [x + box.x0 + box.w * 0.5, y + box.y0 + 0.02]), sh(c, 0.12), { rim: 0.5, lip: 0.7 });
    P.innerShade('#6f8074', { alpha: 0.28, blurPx: 9 });
  };
  return { pts, paint, height: h };
}

// ruin wall with an arched doorway cut through
export function ruinWallArt() {
  const w = 4.8, h = 4.2;
  const pts = P2.roughen([[-w / 2, 0], [w / 2, 0], [w / 2, 2.5], [w * 0.36, 2.9], [w * 0.3, 3.5], [w * 0.12, 3.35], [w * 0.04, 4.1], [-w * 0.12, 3.75], [-w * 0.28, 3.95], [-w * 0.4, 3.25], [-w / 2, 3.45]], P2.rng(17), { keepBase: true });
  const hole = [[-0.65, 0], [-0.65, 1.55], [-0.5, 2.0], [0, 2.2], [0.5, 2.0], [0.65, 1.55], [0.65, 0]];
  const paint = (P) => {
    const { box, r, g } = P, c = C.stone;
    P.gradient(sh(c, 0.1), sh(c, -0.12), 0.5); P.felt(1);
    // block courses: rounded bricks, 3 tones
    P.layer((gg) => {
      for (let row = 0; row < 7; row++) for (let col = 0; col < 7; col++) {
        if (row < 4 && col >= 2 && col <= 4) continue; // doorway area left to the hole
        const bw = box.w / 6.2, bh = box.h / 7.4, x = box.x0 + (col + (row % 2 ? 0.5 : 0)) * bw * 0.94 + bw * 0.12, y = box.y0 + row * bh + bh * 0.1;
        if (x + bw > box.x1 + 0.4) continue;
        gg.fillStyle = row % 3 === 0 ? sh(c, 0.18) : row % 3 === 1 ? sh(c, -0.14) : P2.mix(c, C.moss, 0.12);
        gg.beginPath(); if (gg.roundRect) gg.roundRect(x, y, bw * 0.84, bh * 0.78, bh * 0.16); else gg.rect(x, y, bw * 0.84, bh * 0.78); gg.fill();
      }
    }, c, { lip: 0.75, depth: 0.82 });
    // carved rune band + moss + a warm old lamp niche
    P.layer((gg) => { for (let i = 0; i < 5; i++) { const x = box.x0 + box.w * (0.14 + i * 0.18); gg.beginPath(); gg.moveTo(x, box.y0 + box.h * 0.74); gg.lineTo(x + box.w * 0.035, box.y0 + box.h * 0.81); gg.lineTo(x, box.y0 + box.h * 0.87); gg.lineTo(x - box.w * 0.03, box.y0 + box.h * 0.81); gg.closePath(); gg.fill(); } }, C.goldDark, { lip: 0.5, depth: 0.62 });
    P.layer(P2.shape.mound(r, { w: box.w * 0.52, h: box.h * 0.15, lobes: 7, depth: 0.3 }).map(([x, y]) => [x + box.x0 + box.w * 0.34, box.y1 - box.h * 0.18 + y]), C.moss, { rim: 0.7, lip: 0.6 });
    P.draw((gg) => { gg.strokeStyle = P2.rgba(sh(c, -0.45), 0.65); gg.lineWidth = P.units ? 0.03 : 0.04; gg.beginPath(); gg.moveTo(box.x1 - box.w * 0.3, box.y1 - box.h * 0.25); gg.lineTo(box.x1 - box.w * 0.22, box.y1 - box.h * 0.55); gg.lineTo(box.x1 - box.w * 0.28, box.y1 - box.h * 0.75); gg.stroke(); });
    P.innerShade(sh(c, -0.65), { alpha: 0.34, blurPx: 10 });
  };
  return { pts, paint, hole, height: h, width: w };
}

export function paintColumn(stone = C.stone) {
  return (P) => {
    const { box, r } = P;
    P.gradient(sh(stone, 0.14), sh(stone, -0.14), 0.2); P.felt(1);
    for (let i = 0; i < 4; i++) {
      const x = box.x0 + box.w * (0.12 + i * 0.24);
      P.layer((g) => g.fillRect(x, box.y0 + box.h * 0.08, box.w * 0.11, box.h * 0.8), i % 2 ? sh(stone, 0.13) : sh(stone, -0.1), { lip: 0.7, depth: 0.8 });
    }
    P.layer((g) => g.fillRect(box.x0 - 0.1, box.y0 - 0.05, box.w + 0.2, box.h * 0.1), sh(stone, 0.06), { lip: 0.8 });
    P.layer((g) => g.fillRect(box.x0 - 0.1, box.y1 - box.h * 0.12, box.w + 0.2, box.h * 0.12), sh(stone, 0.18), { lip: 0.8 });
    P.layer(P2.shape.mound(r, { w: box.w * 0.8, h: box.h * 0.12, lobes: 5, depth: 0.3 }).map(([x, y]) => [x + box.x0 + box.w * 0.5, box.y0 + y]), C.moss, { rim: 0.5, lip: 0.5 });
    P.innerShade(sh(stone, -0.65), { alpha: 0.3, blurPx: 8 });
  };
}

export function lanternArt() {
  const [pts, paint] = P2.drawnPiece((g, ink) => {
    g.fillStyle = ink(C.woodDark); D.rect(g, -0.12, 0, 0.24, 3.4, 0.08);
    g.fillStyle = ink(C.wood); D.rect(g, 0.0, 3.15, 1.25, 0.18, 0.08);
    g.fillStyle = ink(C.woodDark); D.ell(g, 0.98, 3.24, 0.22, 0.12);
    g.fillStyle = ink(C.graphite); D.rect(g, 0.95, 2.78, 0.09, 0.4, 0.03);
    g.fillStyle = ink(C.graphite); D.rect(g, 0.76, 2.62, 0.46, 0.18, 0.04); D.rect(g, 0.76, 1.96, 0.46, 0.12, 0.04);
    g.fillStyle = ink(C.gold); D.rect(g, 0.82, 2.02, 0.34, 0.62, 0.06);
    g.fillStyle = ink(C.goldLight, 'print'); D.rect(g, 0.88, 2.14, 0.22, 0.38, 0.05);
  }, { w: 3.0, h: 3.8, name: 'lantern post' });
  const paint2 = (P) => {
    paint(P);
    P.glow((g) => { g.fillStyle = '#fff7d0'; g.fillRect(0.88, 2.14, 0.22, 0.38); });
  };
  return { pts, paint: paint2, height: 3.5 };
}

export function reedsArt(r) { return tuftArt(r, true); }

// ---------------------------------------------------------------- unit prints ---------------------------------------------------------

/** SR-7 isn't a single card: see src/hero.js. Unit prints below are chunky facing cards with layered collage art. */

export function skeletonArt() {
  const [pts, paint] = P2.drawnPiece((g, ink) => {
    const bone = C.bone, bd = C.boneShade, dark = C.dark;
    // feet + legs
    g.fillStyle = ink(bone); D.rect(g, -0.44, 0, 0.26, 1.05, 0.12); D.rect(g, 0.16, 0, 0.26, 1.05, 0.12);
    g.fillStyle = ink(bd); D.ell(g, -0.34, 0.16, 0.34, 0.14, 0); D.ell(g, 0.34, 0.16, 0.34, 0.14, 0);
    g.fillStyle = ink(bd, 'print'); D.ell(g, -0.31, 0.6, 0.16, 0.07, 0); D.ell(g, 0.29, 0.6, 0.16, 0.07, 0);
    // pelvis + torn cloth + spine
    g.fillStyle = ink(bd); D.poly(g, [[-0.44, 1.0], [0.44, 1.0], [0.34, 1.38], [-0.34, 1.38]]);
    g.fillStyle = ink('#5a5142'); D.poly(g, [[-0.4, 1.03], [0.02, 0.86], [0.36, 1.06], [0.29, 1.3], [-0.3, 1.26]]);
    g.fillStyle = ink(bone); D.rect(g, -0.11, 1.32, 0.22, 1.25, 0.08);
    // ribcage: bone ribs with dark gaps
    g.fillStyle = ink(bone); D.ell(g, 0, 2.12, 0.68, 0.62);
    g.fillStyle = ink(sh(bone, -0.08)); D.ell(g, -0.06, 2.16, 0.48, 0.5);
    g.fillStyle = ink(dark, 'print');
    for (let k = 0; k < 4; k++) { D.rect(g, -0.36, 1.78 + k * 0.2, 0.72, 0.055, 0.02); }
    D.rect(g, -0.035, 1.72, 0.07, 0.8, 0.03);
    // arms: one holds a rusty knife raised, the other hangs
    g.fillStyle = ink(bone); D.rect(g, -0.86, 1.38, 0.22, 0.95, 0.1); D.ell(g, -0.76, 1.36, 0.16, 0.15);
    g.fillStyle = ink(bd); D.rect(g, -0.86, 1.85, 0.22, 0.09, 0.04);
    g.fillStyle = ink(bone); D.poly(g, [[0.66, 1.95], [0.98, 2.28], [1.16, 2.76], [0.96, 2.82], [0.76, 2.38], [0.52, 2.1]]);
    g.fillStyle = ink(C.rust); D.poly(g, [[0.98, 2.76], [1.16, 2.86], [1.42, 3.66], [1.3, 3.76], [0.92, 2.9]]);
    g.fillStyle = ink(sh(C.rust, -0.3), 'print'); D.poly(g, [[1.04, 2.92], [1.34, 3.62], [1.26, 3.66], [0.96, 2.98]]);
    g.fillStyle = ink(sh(C.rust, 0.25), 'print'); D.ell(g, 1.24, 3.42, 0.06, 0.14, 0.3); D.ell(g, 1.14, 3.0, 0.04, 0.09, 0.3);
    // skull
    g.fillStyle = ink(bone); D.ell(g, 0, 3.14, 0.52, 0.55);
    g.fillStyle = ink(sh(bone, -0.1)); D.ell(g, 0.05, 3.06, 0.4, 0.43);
    g.fillStyle = ink(dark, 'print'); D.ell(g, -0.2, 3.18, 0.13, 0.16); D.ell(g, 0.2, 3.18, 0.13, 0.16);
    D.poly(g, [[0, 3.05], [-0.07, 2.9], [0.07, 2.9]]);
    D.rect(g, -0.25, 2.72, 0.5, 0.08, 0.03);
    for (let k = 0; k < 4; k++) D.rect(g, -0.2 + k * 0.11, 2.72, 0.035, 0.18, 0.01);
    g.fillStyle = ink(C.cream, 'print'); D.rect(g, -0.42, 3.34, 0.84, 0.06, 0.02);
  }, { w: 3.2, h: 4.0, name: 'skeleton' });
  return { pts, paint, height: 3.9 };
}

export function minotaurArt() {
  const [pts, paint] = P2.drawnPiece((g, ink) => {
    const fur = C.fur, leather = C.leather, dark = C.dark;
    // legs + hooves
    g.fillStyle = ink(sh(fur, -0.18)); D.rect(g, -0.62, 0, 0.5, 1.2, 0.16); D.rect(g, 0.14, 0, 0.5, 1.2, 0.16);
    g.fillStyle = ink(C.graphite); D.rect(g, -0.7, 0, 0.62, 0.32, 0.12); D.rect(g, 0.08, 0, 0.62, 0.32, 0.12);
    g.fillStyle = ink(dark, 'print'); D.rect(g, -0.56, 0.5, 0.38, 0.55, 0.1); D.rect(g, 0.2, 0.5, 0.38, 0.55, 0.1);
    // torso and rough leather armour, red sash
    g.fillStyle = ink(fur); D.ell(g, 0, 2.05, 1.05, 1.05);
    g.fillStyle = ink(sh(leather, -0.08)); D.poly(g, [[-0.88, 1.65], [0.88, 1.65], [0.98, 2.62], [0.5, 2.92], [-0.5, 2.92], [-0.98, 2.62]]);
    g.fillStyle = ink(sh(leather, 0.1)); D.ell(g, -0.34, 2.34, 0.38, 0.34); D.ell(g, 0.34, 2.34, 0.38, 0.34);
    g.fillStyle = ink(sh(leather, -0.28), 'print'); D.rect(g, -0.8, 1.86, 1.6, 0.09, 0.04); D.ell(g, -0.36, 2.34, 0.18, 0.14); D.ell(g, 0.36, 2.34, 0.18, 0.14);
    g.fillStyle = ink(C.sash); D.rect(g, -0.92, 1.5, 1.84, 0.3, 0.1);
    g.fillStyle = ink(sh(C.sash, -0.25)); D.poly(g, [[0.35, 1.56], [0.68, 1.56], [0.8, 0.95], [0.6, 0.88], [0.46, 1.1]]);
    g.fillStyle = ink(C.goldLight, 'print'); D.ell(g, 0, 1.66, 0.16, 0.16);
    // arms: one holds the bloodied great axe, the other hangs forward
    g.fillStyle = ink(fur); D.rect(g, -1.34, 1.58, 0.42, 1.06, 0.18); D.ell(g, -1.18, 1.48, 0.28, 0.25);
    g.fillStyle = ink(sh(fur, -0.12)); D.rect(g, -1.36, 2.16, 0.46, 0.18, 0.08);
    g.fillStyle = ink(fur); D.poly(g, [[0.88, 2.42], [1.26, 2.64], [1.5, 2.12], [1.16, 1.96]]);
    // axe shaft + big blade with blood stain
    g.fillStyle = ink(C.wood); D.poly(g, [[1.08, 1.28], [1.3, 1.2], [1.82, 3.55], [1.58, 3.64]]);
    g.fillStyle = ink(sh(C.steel, 0.12));
    D.poly(g, [[1.66, 3.3], [2.42, 3.78], [2.58, 3.1], [2.08, 2.42], [1.86, 2.92], [1.7, 2.86]]);
    g.fillStyle = ink(sh(C.steel, -0.25), 'print'); D.poly(g, [[1.86, 3.28], [2.34, 3.58], [2.42, 3.12], [2.04, 2.64]]);
    g.fillStyle = ink(C.blood, 'print'); D.poly(g, [[2.18, 3.42], [2.5, 3.56], [2.56, 3.02], [2.28, 2.66], [2.38, 3.18]]);
    g.fillStyle = ink(C.goldDark, 'print'); D.rect(g, 1.57, 3.22, 0.28, 0.12, 0.04, 0);
    // bull head: broad, horns, snout ring
    g.fillStyle = ink(fur); D.ell(g, 0, 3.35, 0.82, 0.7);
    g.fillStyle = ink(sh(fur, -0.2)); D.ell(g, 0, 3.08, 0.55, 0.34);
    g.fillStyle = ink(C.cream); D.ell(g, -0.18, 2.96, 0.075, 0.07); D.ell(g, 0.18, 2.96, 0.075, 0.07);
    g.fillStyle = ink(C.gold); D.ell(g, 0, 2.83, 0.17, 0.035); D.ell(g, 0, 2.83, 0.035, 0.17);
    g.fillStyle = ink(C.cream);
    D.poly(g, [[-0.64, 3.62], [-1.18, 3.7], [-1.38, 4.16], [-1.02, 3.98], [-0.62, 3.95]]);
    D.poly(g, [[0.64, 3.62], [1.18, 3.7], [1.38, 4.16], [1.02, 3.98], [0.62, 3.95]]);
    g.fillStyle = ink(C.dark, 'print'); D.ell(g, -0.3, 3.44, 0.11, 0.08); D.ell(g, 0.3, 3.44, 0.11, 0.08);
    g.fillStyle = ink(C.cream, 'print'); D.ell(g, -0.3, 3.46, 0.035, 0.03); D.ell(g, 0.3, 3.46, 0.035, 0.03);
    // shoulder plate
    g.fillStyle = ink(sh(leather, 0.2)); D.ell(g, -0.82, 2.78, 0.38, 0.26, -0.35);
    g.fillStyle = ink(C.goldLight, 'print'); D.ell(g, -0.88, 2.76, 0.07, 0.07); D.ell(g, -0.7, 2.85, 0.06, 0.06);
  }, { w: 5.6, h: 4.6, name: 'minotaur' });
  return { pts, paint, height: 4.5 };
}

function zeusBody(g, ink, { blade = false } = {}) {
  const gold = C.gold, gl = C.goldLight, gd = C.goldDark, cream = C.cream;
  // cape behind: broad cream sheet with a gold cross
  g.fillStyle = ink(sh(cream, -0.08)); D.poly(g, [[-1.0, 1.08], [1.0, 1.08], [1.46, 3.64], [0.82, 3.94], [0, 3.72], [-0.82, 3.94], [-1.46, 3.64]]);
  g.fillStyle = ink(gl, 'print'); D.rect(g, -0.13, 1.45, 0.26, 2.16, 0.04); D.rect(g, -0.6, 2.34, 1.2, 0.26, 0.04);
  g.fillStyle = ink(gd, 'print'); D.rect(g, -0.7, 1.18, 1.4, 0.1, 0.03);
  // legs: gold greaves and sabatons
  g.fillStyle = ink(sh(gold, -0.08)); D.rect(g, -0.62, 0, 0.48, 1.4, 0.15); D.rect(g, 0.14, 0, 0.48, 1.4, 0.15);
  g.fillStyle = ink(gl, 'print'); D.rect(g, -0.54, 0.72, 0.32, 0.44, 0.08); D.rect(g, 0.22, 0.72, 0.32, 0.44, 0.08);
  g.fillStyle = ink(gd); D.rect(g, -0.7, 0.02, 0.62, 0.28, 0.1); D.rect(g, 0.08, 0.02, 0.62, 0.28, 0.1);
  g.fillStyle = ink(gl); D.ell(g, -0.46, 1.22, 0.22, 0.15); D.ell(g, 0.46, 1.22, 0.22, 0.15);
  // torso: muscular breastplate
  g.fillStyle = ink(gold); D.ell(g, 0, 2.12, 0.94, 0.94);
  g.fillStyle = ink(sh(gold, 0.1)); D.ell(g, -0.32, 2.3, 0.4, 0.32); D.ell(g, 0.32, 2.3, 0.4, 0.32);
  g.fillStyle = ink(gd, 'print'); D.rect(g, -0.08, 1.42, 0.16, 1.18, 0.04); D.rect(g, -0.78, 1.72, 1.56, 0.11, 0.04); D.rect(g, -0.66, 1.38, 1.32, 0.18, 0.06);
  g.fillStyle = ink(gl, 'print'); for (const x of [-0.55, 0, 0.55]) D.ell(g, x, 1.46, 0.07, 0.07);
  g.fillStyle = ink(gl); D.ell(g, 0, 2.68, 0.18, 0.13);
  g.fillStyle = ink(C.cyanHot, 'print'); D.ell(g, 0, 2.68, 0.07, 0.05);
}
function zeusHelmHead(g, ink, variant = 0) {
  const gold = C.gold, gl = C.goldLight, gd = C.goldDark;
  g.fillStyle = ink(gold); D.ell(g, 0, 3.2, 0.56, 0.58);
  g.fillStyle = ink(gl); D.ell(g, -0.12, 3.42, 0.36, 0.28);
  g.fillStyle = ink(gd, 'print'); D.rect(g, -0.34, 3.16, 0.68, 0.13, 0.05); D.rect(g, -0.4, 2.94, 0.8, 0.08, 0.03);
  if (variant === 0) { // crusader greathelm with cross visor slit
    g.fillStyle = ink(gold); D.rect(g, -0.48, 2.7, 0.96, 0.68, 0.2);
    g.fillStyle = ink(gd, 'print'); D.rect(g, -0.32, 3.02, 0.64, 0.06, 0.02); D.rect(g, -0.035, 2.88, 0.07, 0.3, 0.02);
    g.fillStyle = ink(gl, 'print'); D.rect(g, -0.32, 3.3, 0.64, 0.06, 0.02);
  } else { // armet with a crest
    g.fillStyle = ink(gold); D.ell(g, 0, 2.98, 0.48, 0.42);
    g.fillStyle = ink(gd, 'print'); D.rect(g, -0.3, 3.0, 0.6, 0.07, 0.03); D.rect(g, -0.05, 2.76, 0.1, 0.48, 0.03);
    g.fillStyle = ink(gl); D.poly(g, [[0, 3.72], [0.16, 4.1], [0.36, 3.78], [0.16, 3.62]]);
  }
}

export function zeusSpearArt() {
  const [pts, paint] = P2.drawnPiece((g, ink) => {
    zeusBody(g, ink);
    // spear held on the right, long shaft with a leaf-shaped gold head
    g.fillStyle = ink(C.woodDark); D.poly(g, [[1.02, 0.35], [1.24, 0.36], [1.34, 4.18], [1.16, 4.18]]);
    g.fillStyle = ink(C.goldLight); D.poly(g, [[1.24, 4.16], [1.44, 1.0 + 3.72], [1.66, 4.74], [1.34, 4.44]]);
    g.fillStyle = ink(C.goldDark, 'print'); D.poly(g, [[1.3, 4.36], [1.5, 4.62], [1.26, 4.2]]);
    g.fillStyle = ink(C.gold); D.rect(g, 1.12, 3.94, 0.32, 0.16, 0.05);
    // arm gripping spear
    g.fillStyle = ink(C.gold); D.poly(g, [[0.72, 2.56], [1.14, 2.46], [1.26, 2.7], [0.88, 2.9]]);
    g.fillStyle = ink(C.goldLight); D.ell(g, 1.18, 2.58, 0.18, 0.16);
    // shield arm left
    g.fillStyle = ink(C.gold); D.rect(g, -1.22, 2.06, 0.38, 0.84, 0.14);
    // great shield with gold cross
    g.fillStyle = ink(C.cream); D.poly(g, [[-1.62, 1.5], [-0.68, 1.5], [-0.62, 3.24], [-1.14, 3.62], [-1.68, 3.24]]);
    g.fillStyle = ink(sh(C.cream, -0.14), 'print'); D.poly(g, [[-1.6, 1.56], [-0.74, 1.56], [-0.7, 3.2], [-1.14, 3.5], [-1.6, 3.2]]);
    g.fillStyle = ink(C.gold); D.rect(g, -1.24, 1.68, 0.2, 1.62, 0.04); D.rect(g, -1.56, 2.32, 0.84, 0.2, 0.04);
    g.fillStyle = ink(C.goldLight, 'print'); D.rect(g, -1.2, 1.74, 0.08, 1.46, 0.02); D.rect(g, -1.52, 2.36, 0.72, 0.08, 0.02);
    g.fillStyle = ink(C.gold); D.ell(g, -1.14, 3.5, 0.16, 0.14);
    g.fillStyle = ink(C.goldDark, 'print'); D.rect(g, -0.72, 1.58, 0.1, 1.62, 0.02);
    zeusHelmHead(g, ink, 0);
  }, { w: 4.0, h: 4.9, name: 'zeus guard spear' });
  return { pts, paint, height: 4.9 };
}

export function zeusBladeArt() {
  const [pts, paint] = P2.drawnPiece((g, ink) => {
    zeusBody(g, ink, { blade: true });
    // both arms, muscular and slightly wider
    g.fillStyle = ink(C.gold); D.poly(g, [[-0.86, 2.55], [-1.36, 2.32], [-1.48, 2.06], [-1.06, 1.98]]);
    g.fillStyle = ink(C.gold); D.poly(g, [[0.86, 2.55], [1.36, 2.32], [1.48, 2.06], [1.06, 1.98]]);
    g.fillStyle = ink(C.goldLight); D.ell(g, -1.36, 2.04, 0.18, 0.16); D.ell(g, 1.36, 2.04, 0.18, 0.16);
    // twin greatswords: gold guards, wide blades, brightly lit edges
    for (const sd of [-1, 1]) {
      g.fillStyle = ink(C.goldLight); D.poly(g, [[1.28 * sd, 1.42], [1.6 * sd, 1.36], [1.92 * sd, 3.9], [1.64 * sd, 4.5], [1.42 * sd, 3.86]]);
      g.fillStyle = ink(C.goldDark, 'print'); D.poly(g, [[1.43 * sd, 1.48], [1.56 * sd, 1.46], [1.82 * sd, 3.82], [1.64 * sd, 4.2]]);
      g.fillStyle = ink(C.cream, 'print'); D.poly(g, [[1.48 * sd, 1.5], [1.6 * sd, 1.5], [1.88 * sd, 3.8], [1.64 * sd, 4.32]]);
      g.fillStyle = ink(C.gold); D.rect(g, 1.26 * sd - 0.26, 1.42, 0.52, 0.18, 0.06);
      g.fillStyle = ink(C.woodDark); D.rect(g, 1.42 * sd - 0.08, 0.94, 0.16, 0.56, 0.04);
    }
    zeusHelmHead(g, ink, 1);
  }, { w: 4.5, h: 4.9, name: 'zeus guard blade' });
  return { pts, paint, height: 4.9 };
}

export function treantArt() {
  const [pts, paint] = P2.drawnPiece((g, ink) => {
    const bark = '#2f2c27', barkL = '#4a443a', moss = C.leafA;
    // root feet + gnarled trunk body
    g.fillStyle = ink(bark); D.poly(g, [[-0.8, 0], [-0.36, 0.32], [-0.24, 1.6], [0.24, 1.6], [0.38, 0.32], [0.86, 0]]);
    g.fillStyle = ink(barkL, 'print'); D.poly(g, [[-0.36, 0.18], [-0.16, 0.9], [-0.1, 0.32], [-0.42, 0.06]]); D.poly(g, [[0.32, 0.1], [0.22, 0.94], [0.46, 0.22]]);
    g.fillStyle = ink(sh(bark, 0.08)); D.ell(g, 0, 2.1, 0.86, 1.04);
    // mossy chest plates + knot hole
    g.fillStyle = ink(moss); D.ell(g, -0.38, 2.38, 0.36, 0.28, 0.2); D.ell(g, 0.4, 2.24, 0.32, 0.24, -0.3);
    g.fillStyle = ink('#3d5a3a', 'print'); D.ell(g, -0.44, 2.44, 0.18, 0.11, 0.2); D.ell(g, 0.44, 2.3, 0.16, 0.1, -0.3);
    g.fillStyle = ink(C.dark, 'print'); D.ell(g, 0.06, 1.95, 0.2, 0.26); D.ell(g, 0.08, 1.98, 0.1, 0.14);
    // left branch arm reaching out, right arm raised with a gnarled claw
    g.fillStyle = ink(bark); D.poly(g, [[-0.72, 2.52], [-1.5, 2.76], [-1.86, 3.16], [-1.64, 3.24], [-1.34, 2.98], [-0.68, 2.86]]);
    g.fillStyle = ink(barkL, 'print'); D.poly(g, [[-1.42, 2.86], [-1.78, 3.12], [-1.6, 3.18], [-1.3, 2.98]]);
    g.fillStyle = ink(bark); D.poly(g, [[0.68, 2.5], [1.34, 2.96], [1.72, 3.54], [1.52, 3.66], [1.2, 3.16], [0.6, 2.85]]);
    g.fillStyle = ink(bark); D.poly(g, [[1.58, 3.4], [1.94, 3.62], [1.8, 3.28], [1.66, 3.12]]);
    g.fillStyle = ink(bark); D.poly(g, [[1.72, 3.54], [2.06, 3.86], [1.96, 3.5], [1.82, 3.28]]);
    // head: tall black stump with glowing yellow eyes
    g.fillStyle = ink(bark); D.ell(g, 0, 3.34, 0.68, 0.74);
    g.fillStyle = ink(sh(bark, 0.08)); D.ell(g, -0.15, 3.46, 0.46, 0.52);
    g.fillStyle = ink(C.yellow, 'print'); D.ell(g, -0.23, 3.24, 0.11, 0.085); D.ell(g, 0.23, 3.24, 0.11, 0.085);
    g.fillStyle = ink(C.goldLight, 'print'); D.ell(g, -0.23, 3.25, 0.045, 0.035); D.ell(g, 0.23, 3.25, 0.045, 0.035);
    g.fillStyle = ink(C.dark, 'print'); D.rect(g, -0.18, 2.98, 0.36, 0.07, 0.02);
    // crown of black branches + moss clumps
    g.fillStyle = ink(bark);
    D.poly(g, [[-0.3, 3.86], [-0.92, 4.42], [-0.64, 4.52], [-0.14, 4.06]]);
    D.poly(g, [[0.04, 3.94], [0.2, 4.62], [0.46, 4.56], [0.28, 3.92]]);
    D.poly(g, [[0.36, 3.84], [0.94, 4.3], [1.14, 4.1], [0.56, 3.72]]);
    g.fillStyle = ink(P2.mix(moss, C.leafB, 0.4)); D.ell(g, -0.52, 4.38, 0.36, 0.24, 0.5); D.ell(g, 0.64, 4.28, 0.33, 0.22, -0.4); D.ell(g, 0.18, 4.62, 0.3, 0.2);
    g.fillStyle = ink(C.leafC, 'print'); D.ell(g, -0.56, 4.44, 0.18, 0.1, 0.5); D.ell(g, 0.68, 4.34, 0.16, 0.09, -0.4);
    g.fillStyle = ink(C.red, 'print'); for (const [x, y] of [[-0.7, 4.14], [0.42, 4.62], [0.76, 4.08], [-0.2, 4.5]]) D.ell(g, x, y, 0.055, 0.055);
  }, { w: 4.4, h: 4.8, name: 'mist treant' });
  const paint2 = (P) => {
    paint(P);
    P.glow((g) => { g.fillStyle = '#fff3b0'; g.beginPath(); g.arc(-0.23, 3.24, 0.08, 0, 7); g.arc(0.23, 3.24, 0.08, 0, 7); g.fill(); });
  };
  return { pts, paint: paint2, height: 4.8 };
}

export function archerArt() {
  const [pts, paint] = P2.drawnPiece((g, ink) => {
    const hood = C.hood, cape = C.cape, dark = C.dark, bow = C.bow;
    // tattered black cape behind
    g.fillStyle = ink(cape); D.poly(g, [[-0.78, 0.86], [0.78, 0.86], [1.08, 2.9], [0.7, 3.26], [0.36, 2.94], [0.02, 3.16], [-0.36, 2.86], [-0.7, 3.14], [-1.08, 2.82]]);
    g.fillStyle = ink(sh(cape, 0.14), 'print'); D.poly(g, [[-0.3, 1.1], [-0.1, 2.8], [-0.32, 2.6], [-0.5, 1.15]]); D.poly(g, [[0.28, 1.12], [0.42, 2.6], [0.6, 2.75], [0.46, 1.08]]);
    // charcoal legs + boots
    g.fillStyle = ink('#333733'); D.rect(g, -0.44, 0, 0.34, 1.16, 0.1); D.rect(g, 0.1, 0, 0.34, 1.16, 0.1);
    g.fillStyle = ink(dark); D.rect(g, -0.56, 0, 0.46, 0.3, 0.1); D.rect(g, 0.1, 0, 0.46, 0.3, 0.1);
    // ragged tunic, bare-ish arms
    g.fillStyle = ink('#3e423a'); D.ell(g, 0, 1.76, 0.62, 0.78);
    g.fillStyle = ink('#6f6250'); D.poly(g, [[-0.5, 2.0], [-0.86, 2.24], [-0.82, 1.72], [-0.46, 1.78]]);
    g.fillStyle = ink('#7a6b56'); D.poly(g, [[0.5, 1.92], [0.96, 2.3], [1.08, 2.66], [0.88, 2.7], [0.72, 2.36], [0.44, 2.12]]);
    // rust bow, string printed pale, gripped in front
    g.fillStyle = ink(bow); D.poly(g, [[-0.96, 1.12], [-0.72, 1.24], [-0.62, 2.36], [-0.82, 3.08], [-1.0, 2.98], [-0.84, 2.34], [-0.9, 1.36]]);
    g.fillStyle = ink(sh(bow, -0.25), 'print'); D.poly(g, [[-0.92, 1.42], [-0.78, 1.5], [-0.76, 2.3], [-0.94, 2.7]]);
    g.strokeStyle = ink(C.cream, 'print'); g.lineWidth = 0.04; g.beginPath(); g.moveTo(-0.88, 3.0); g.lineTo(-0.55, 2.14); g.lineTo(-0.94, 1.18); g.stroke();
    g.fillStyle = ink(C.steel); D.poly(g, [[-0.56, 2.14], [-1.14, 2.3], [-1.24, 2.1], [-0.58, 2.04]]);
    // hooded head + black mask (no face)
    g.fillStyle = ink(hood); D.ell(g, 0, 2.94, 0.72, 0.78);
    g.fillStyle = ink(sh(hood, 0.12)); D.ell(g, -0.16, 3.16, 0.46, 0.46);
    g.fillStyle = ink(C.dark); D.ell(g, 0, 2.9, 0.44, 0.46);
    g.fillStyle = ink(sh(hood, 0.28), 'print'); D.poly(g, [[-0.34, 2.48], [0.34, 2.48], [0.56, 2.86], [0.32, 2.66], [-0.32, 2.66], [-0.56, 2.86]]);
    g.fillStyle = ink('#6e6252', 'print'); D.rect(g, -0.36, 2.6, 0.72, 0.04, 0.02);
    g.fillStyle = ink(C.red, 'print'); D.ell(g, -0.17, 2.96, 0.035, 0.025); D.ell(g, 0.17, 2.96, 0.035, 0.025);
    // tattered cuffs
    g.fillStyle = ink('#4a4a40', 'print'); D.poly(g, [[0.98, 2.34], [1.2, 3.44], [0.92, 3.42], [0.84, 2.36]]);
  }, { w: 3.1, h: 3.8, name: 'mutant archer' });
  return { pts, paint, height: 3.8 };
}

export function carpArt() {
  const [pts, paint] = P2.drawnPiece((g, ink) => {
    const body = C.carpBody, sc = C.carpScale, fin = C.carpFin, fs = C.carpFinShade;
    // flowing cloud tail
    g.fillStyle = ink(fin); D.ell(g, -1.42, 0.94, 0.48, 0.66, 0.25); D.ell(g, -1.62, 1.38, 0.3, 0.36, 0.4); D.ell(g, -1.34, 1.54, 0.26, 0.32, -0.2);
    g.fillStyle = ink(fs, 'print'); D.ell(g, -1.32, 0.84, 0.26, 0.32, 0.3);
    // body: fat almond
    g.fillStyle = ink(body); D.ell(g, -0.16, 0.92, 1.24, 0.64);
    g.fillStyle = ink(sh(body, 0.16)); D.ell(g, 0.18, 1.16, 0.82, 0.38, 0.05);
    // scales: rows of orange scallops
    g.fillStyle = ink(sc, 'print');
    for (let row = 0; row < 3; row++) for (let k = 0; k < 4; k++) {
      const x = -0.86 + row * 0.12 + k * 0.34, y = 0.68 + row * 0.24;
      g.beginPath(); g.arc(x, y, 0.14, 0.1, PI - 0.1); g.fill();
    }
    g.fillStyle = ink(C.cream, 'print'); D.ell(g, 0.04, 0.78, 0.42, 0.16, -0.08);
    // cloud fins: big dorsal crest and pectoral cloud
    g.fillStyle = ink(fin); D.ell(g, -0.32, 1.62, 0.62, 0.38, 0.25); D.ell(g, -0.56, 1.78, 0.32, 0.3, 0.4); D.ell(g, 0.02, 1.72, 0.34, 0.3, -0.1);
    g.fillStyle = ink(fs, 'print'); D.ell(g, -0.3, 1.5, 0.38, 0.2, 0.25);
    g.fillStyle = ink(fin); D.ell(g, -0.2, 0.46, 0.5, 0.3, -0.4);
    g.fillStyle = ink(fs, 'print'); D.ell(g, -0.14, 0.42, 0.26, 0.15, -0.4);
    // head: rounded with red eye, whiskers
    g.fillStyle = ink(body); D.ell(g, 0.92, 0.98, 0.54, 0.5);
    g.fillStyle = ink(sh(body, 0.12)); D.ell(g, 0.96, 1.14, 0.32, 0.26);
    g.fillStyle = ink(C.carpRed, 'print'); D.ell(g, 1.08, 1.08, 0.12, 0.115);
    g.fillStyle = ink(C.dark, 'print'); D.ell(g, 1.1, 1.08, 0.055, 0.07);
    g.fillStyle = ink(C.cream, 'print'); D.ell(g, 1.06, 1.12, 0.03, 0.025);
    g.fillStyle = ink(sc, 'print'); D.poly(g, [[1.34, 0.9], [1.58, 0.82], [1.34, 1.02]]);
    g.strokeStyle = ink(fin, 'print'); g.lineWidth = 0.05; g.beginPath(); g.moveTo(1.33, 1.0); g.quadraticCurveTo(1.72, 1.28, 1.84, 1.02); g.stroke();
    g.beginPath(); g.moveTo(1.3, 0.88); g.quadraticCurveTo(1.6, 0.64, 1.82, 0.78); g.stroke();
    // little cloud wisps under belly
    g.fillStyle = ink(C.mist); D.ell(g, 0.5, 0.34, 0.34, 0.18); D.ell(g, 0.92, 0.32, 0.26, 0.15);
  }, { w: 4.2, h: 2.4, name: 'cloud carp' });
  return { pts, paint, height: 2.2 };
}

export function frogArt(r, variant = 0) {
  const base = [P2.mix(C.leafB, C.leafA, 0.45), P2.mix(C.leafA, C.leafC, 0.25), P2.mix(C.leafB, C.olive, 0.35)][variant % 3];
  const dark = sh(base, -0.35), light = sh(base, 0.2);
  const [pts, paint] = P2.drawnPiece((g, ink) => {
    // folded back haunch + webbed back foot
    g.fillStyle = ink(sh(base, -0.14)); D.ell(g, -0.52, 0.52, 0.62, 0.5);
    g.fillStyle = ink(sh(base, -0.22)); D.ell(g, -0.08, 0.2, 0.62, 0.22);
    D.ell(g, 0.42, 0.13, 0.24, 0.12); D.ell(g, 0.62, 0.12, 0.2, 0.1);
    // plump body
    g.fillStyle = ink(base); D.ell(g, 0.02, 0.72, 0.96, 0.66);
    // head with two eye bumps
    g.fillStyle = ink(light); D.ell(g, 0.46, 1.02, 0.72, 0.54);
    g.fillStyle = ink(base); D.ell(g, 0.17, 1.47, 0.27, 0.28); D.ell(g, 0.75, 1.47, 0.27, 0.28);
    // golden frog eyes with dark slit pupils
    g.fillStyle = ink(C.goldLight); D.ell(g, 0.15, 1.5, 0.15, 0.16); D.ell(g, 0.76, 1.5, 0.15, 0.16);
    g.fillStyle = ink(C.dark, 'print'); D.ell(g, 0.15, 1.5, 0.065, 0.11); D.ell(g, 0.76, 1.5, 0.065, 0.11);
    g.fillStyle = ink(C.cream, 'print'); D.ell(g, 0.11, 1.55, 0.028, 0.035); D.ell(g, 0.72, 1.55, 0.028, 0.035);
    // pale belly + throat
    g.fillStyle = ink(C.cream); D.ell(g, 0.24, 0.43, 0.56, 0.4);
    g.fillStyle = ink(sh(C.cream, -0.08)); D.ell(g, 0.42, 0.76, 0.36, 0.22);
    // front leg and toes
    g.fillStyle = ink(sh(base, -0.08)); D.poly(g, [[0.58, 0.64], [0.8, 0.62], [0.94, 0.18], [0.7, 0.14]]);
    D.ell(g, 0.96, 0.14, 0.25, 0.12); D.ell(g, 1.16, 0.13, 0.19, 0.095);
    // printed markings: back spots, brow highlights, mouth
    g.fillStyle = ink(dark, 'print');
    for (const [x, y, rx, ry, a] of [[-0.52, 0.78, 0.14, 0.1, -0.3], [-0.24, 0.96, 0.12, 0.08, 0.2], [-0.65, 0.52, 0.1, 0.13, 0.1], [0.02, 1.26, 0.09, 0.06, 0.1]]) D.ell(g, x, y, rx, ry, a);
    g.strokeStyle = ink(dark, 'print'); g.lineWidth = 0.05; g.lineCap = 'round';
    g.beginPath(); g.moveTo(0.42, 0.93); g.quadraticCurveTo(0.76, 0.84, 1.08, 0.96); g.stroke();
    g.fillStyle = ink(light, 'print'); D.ell(g, 0.46, 0.58, 0.22, 0.11, -0.2); D.ell(g, 0.62, 1.28, 0.2, 0.09, 0.2);
  }, { w: 2.9, h: 2.0, name: 'frog' });
  return { pts, paint, height: 1.9 };
}

export function treeKingArt() {
  const [pts, paint] = P2.drawnPiece((g, ink) => {
    const bark = C.bossBark, bl = C.bossBarkLight, moss = C.bossMoss, root = C.bossRoot, claw = C.bossClaw, metal = C.bossCannon;
    // massive root feet and tail-tree behind
    g.fillStyle = ink(root); D.poly(g, [[-4.6, 0], [-2.5, 1.1], [-2.0, 3.0], [2.0, 3.0], [2.6, 1.1], [4.8, 0]]);
    g.fillStyle = ink(bark); D.poly(g, [[3.0, 1.4], [5.6, 2.4], [6.6, 4.6], [5.8, 5.3], [4.8, 3.6], [2.6, 3.0]]);
    g.fillStyle = ink(moss); D.ell(g, 6.0, 5.0, 1.1, 0.7, -0.4); D.ell(g, 5.0, 4.0, 0.7, 0.45, -0.3);
    // back foliage: tall branches and leafy canopy rising behind shoulders
    g.fillStyle = ink(bark);
    for (const poly of [[[-2.4, 8.6], [-4.8, 11.4], [-5.6, 12.3], [-4.2, 11.6], [-1.8, 9.6]], [[0.4, 9.0], [0.4, 13.0], [1.0, 13.6], [1.1, 9.0]], [[2.2, 8.4], [4.8, 11.2], [5.8, 12.0], [4.4, 11.0], [1.8, 9.2]]]) D.poly(g, poly);
    g.fillStyle = ink(moss); D.ell(g, -4.9, 11.9, 1.9, 1.1, 0.25); D.ell(g, 0.8, 13.2, 2.0, 1.15, -0.1); D.ell(g, 5.0, 11.8, 1.9, 1.05, -0.3);
    g.fillStyle = ink(C.leafB); D.ell(g, -5.2, 12.2, 1.0, 0.5, 0.25); D.ell(g, 0.9, 13.5, 1.0, 0.5); D.ell(g, 5.3, 12.1, 1.0, 0.5, -0.3);
    g.fillStyle = ink(C.goldLight, 'print'); for (const [x, y] of [[-5.6, 12.0], [-4.3, 12.4], [0.2, 13.4], [1.5, 13.6], [4.3, 12.2], [5.9, 11.9], [-1.8, 11.4], [2.9, 11.2]]) D.ell(g, x, y, 0.18, 0.18);
    // huge trunk body
    g.fillStyle = ink(bark); D.poly(g, [[-2.2, 2.0], [-2.9, 6.2], [-2.1, 9.8], [2.1, 9.8], [2.9, 6.2], [2.2, 2.0]]);
    g.fillStyle = ink(bl, 'print'); D.poly(g, [[-1.8, 2.4], [-2.2, 6.2], [-1.6, 9.3], [-1.1, 9.3], [-1.5, 6.2], [-1.2, 2.4]]);
    D.poly(g, [[1.1, 2.6], [1.2, 6.1], [1.6, 9.2], [2.0, 9.0], [1.6, 6.1], [1.5, 2.6]]);
    // chest root vortex
    g.fillStyle = ink(root); D.ell(g, 0, 5.9, 1.6, 1.7);
    g.fillStyle = ink(claw, 'print');
    for (let i = 0; i < 3; i++) {
      g.strokeStyle = ink(bark, 'print'); g.lineWidth = 0.22;
      g.beginPath(); for (let a = 0; a <= 4.6; a += 0.2) { const rr = 0.18 + a * 0.27, x = Math.cos(a + i * 2.1) * rr, y = 5.9 + Math.sin(a + i * 2.1) * rr; if (a === 0) g.moveTo(x, y); else g.lineTo(x, y); } g.stroke();
    }
    g.fillStyle = ink(C.red, 'print'); D.ell(g, 0, 5.9, 0.28, 0.28);
    // mossy shoulders
    g.fillStyle = ink(moss); D.ell(g, -2.5, 9.4, 1.2, 0.7, 0.3); D.ell(g, 2.5, 9.4, 1.2, 0.7, -0.3);
    g.fillStyle = ink(C.leafB, 'print'); D.ell(g, -2.7, 9.7, 0.6, 0.3, 0.3); D.ell(g, 2.7, 9.7, 0.6, 0.3, -0.3);
    // left arm: wooden claw arm
    g.fillStyle = ink(bark); D.poly(g, [[-2.7, 8.4], [-4.9, 7.3], [-6.2, 5.4], [-5.6, 4.8], [-4.3, 6.4], [-2.4, 7.2]]);
    g.fillStyle = ink(bl, 'print'); D.poly(g, [[-4.6, 7.0], [-6.0, 5.5], [-5.6, 5.2], [-4.2, 6.6]]);
    g.fillStyle = ink(bark);
    D.poly(g, [[-6.0, 5.2], [-7.6, 5.8], [-7.0, 4.6], [-6.3, 4.0]]);
    D.poly(g, [[-6.0, 4.8], [-7.2, 4.0], [-6.1, 4.0], [-5.5, 4.4]]);
    D.poly(g, [[-5.3, 4.8], [-6.2, 3.3], [-5.1, 4.0]]);
    g.fillStyle = ink(C.leafA, 'print'); D.ell(g, -5.8, 5.2, 0.35, 0.22, 0.4);
    // right arm: brutal steel cannon
    g.fillStyle = ink(bark); D.poly(g, [[2.5, 8.3], [4.6, 7.7], [5.0, 6.2], [2.5, 6.7]]);
    g.fillStyle = ink(metal); D.poly(g, [[4.0, 7.6], [6.8, 7.1], [7.6, 5.9], [5.4, 5.0], [4.1, 5.4], [4.2, 6.4]]);
    g.fillStyle = ink(sh(metal, 0.18), 'print'); D.poly(g, [[4.3, 7.35], [6.6, 6.95], [7.1, 6.15], [6.5, 6.15], [4.4, 6.7]]);
    g.fillStyle = ink(C.goldDark, 'print'); D.rect(g, 4.8, 5.55, 0.26, 1.9, 0.08); D.rect(g, 6.6, 5.15, 0.26, 1.9, 0.08);
    g.fillStyle = ink(C.dark); D.ell(g, 7.3, 6.05, 0.32, 0.8, 0.18);
    g.fillStyle = ink(C.cyan, 'print'); D.ell(g, 7.38, 6.05, 0.16, 0.5, 0.18);
    g.fillStyle = ink(C.goldLight, 'print'); for (const [x, y] of [[4.9, 7.25], [5.6, 7.1], [6.3, 6.95], [4.9, 5.8], [5.6, 5.65], [6.3, 5.5]]) D.ell(g, x, y, 0.075, 0.075);
    // head: gnarled stump with heavy underbite jaw, yellow eyes, twig crown
    g.fillStyle = ink(bark); D.ell(g, 0, 8.8, 2.4, 2.1);
    g.fillStyle = ink(bl, 'print'); D.ell(g, -0.5, 9.2, 1.45, 1.35);
    g.fillStyle = ink(bark); D.poly(g, [[-2.3, 8.0], [-1.6, 6.9], [0, 6.5], [1.6, 6.9], [2.3, 8.0], [1.2, 8.4], [0, 8.2], [-1.2, 8.4]]);
    g.fillStyle = ink(C.cream); D.poly(g, [[-1.7, 7.5], [-1.2, 7.08], [-0.8, 7.5], [-0.4, 7.0], [0, 7.45], [0.4, 7.0], [0.8, 7.45], [1.2, 7.08], [1.7, 7.5], [0, 7.0]]);
    g.fillStyle = ink(C.dark, 'print'); D.rect(g, -1.65, 7.52, 3.3, 0.2, 0.08);
    g.fillStyle = ink(C.yellow); D.ell(g, -0.72, 9.25, 0.4, 0.27, 0.12); D.ell(g, 0.72, 9.25, 0.4, 0.27, -0.12);
    g.fillStyle = ink(C.goldLight, 'print'); D.ell(g, -0.7, 9.28, 0.16, 0.12); D.ell(g, 0.7, 9.28, 0.16, 0.12);
    g.fillStyle = ink(C.dark, 'print'); D.ell(g, -0.7, 9.25, 0.09, 0.17); D.ell(g, 0.7, 9.25, 0.09, 0.17);
    // brow ridges + crown branches
    g.fillStyle = ink(root); D.poly(g, [[-1.35, 9.62], [-0.2, 9.18], [-0.16, 9.38], [-1.28, 9.9]]); D.poly(g, [[1.35, 9.62], [0.2, 9.18], [0.16, 9.38], [1.28, 9.9]]);
    g.fillStyle = ink(bark); D.poly(g, [[-1.3, 10.2], [-2.0, 11.2], [-1.5, 11.5], [-0.9, 10.5]]); D.poly(g, [[-0.2, 10.6], [-0.1, 11.9], [0.4, 11.8], [0.3, 10.6]]); D.poly(g, [[1.1, 10.4], [1.9, 11.5], [2.3, 11.2], [1.5, 10.2]]);
    g.fillStyle = ink(moss); D.ell(g, -1.8, 11.25, 0.7, 0.35, 0.4); D.ell(g, 0.15, 11.85, 0.65, 0.35); D.ell(g, 2.0, 11.4, 0.68, 0.34, -0.35);
    g.fillStyle = ink(C.red, 'print'); for (const [x, y] of [[-1.9, 11.1], [0.4, 11.8], [2.1, 11.25], [-0.4, 10.8], [1.2, 10.8]]) D.ell(g, x, y, 0.12, 0.12);
  }, { w: 16.0, h: 14.4, name: 'tree king' });
  const paint2 = (P) => {
    paint(P);
    P.glow((g) => {
      g.fillStyle = '#ffe680';
      g.beginPath(); g.ellipse(-0.72, 9.25, 0.36, 0.24, 0.12, 0, 7); g.fill();
      g.beginPath(); g.ellipse(0.72, 9.25, 0.36, 0.24, -0.12, 0, 7); g.fill();
      g.fillStyle = '#a8f3f5'; g.beginPath(); g.ellipse(7.38, 6.05, 0.14, 0.44, 0.18, 0, 7); g.fill();
    });
  };
  return { pts, paint: paint2, height: 13.8 };
}

// ---------------------------------------------------------------- projectile / VFX card prints -------------------------------------

export function fruitArt() {
  const [pts, paint] = P2.drawnPiece((g, ink) => {
    g.fillStyle = ink(C.orange); D.ell(g, 0, 0.52, 0.52, 0.46); D.ell(g, 0.14, 0.62, 0.34, 0.3);
    g.fillStyle = ink(C.red); D.ell(g, -0.22, 0.46, 0.26, 0.28);
    g.fillStyle = ink(C.redDark, 'print'); D.ell(g, -0.3, 0.42, 0.1, 0.16);
    g.fillStyle = ink(C.cream, 'print'); D.ell(g, 0.02, 0.78, 0.16, 0.09, -0.3);
    g.fillStyle = ink(C.woodDark); D.rect(g, -0.04, 0.9, 0.08, 0.26, 0.03);
    g.fillStyle = ink(C.leafB); D.ell(g, 0.26, 1.04, 0.26, 0.13, -0.5);
  }, { w: 1.4, h: 1.45, name: 'story fruit' });
  return { pts, paint, height: 1.4 };
}
export function axeProjectileArt() {
  const [pts, paint] = P2.drawnPiece((g, ink) => {
    g.fillStyle = ink(C.wood); D.poly(g, [[-0.08, 0.1], [0.08, 0.1], [0.1, 1.6], [-0.08, 1.6]]);
    g.fillStyle = ink(C.steel); D.poly(g, [[0.06, 0.9], [0.72, 1.12], [0.9, 1.9], [0.16, 1.7], [0.06, 1.3]]);
    g.fillStyle = ink(C.steelDark, 'print'); D.poly(g, [[0.16, 1.02], [0.68, 1.2], [0.8, 1.8], [0.3, 1.62]]);
    g.fillStyle = ink(C.blood, 'print'); D.poly(g, [[0.7, 1.88], [0.9, 1.84], [0.72, 1.46], [0.56, 1.58]]);
  }, { w: 2.0, h: 2.1, name: 'thrown axe' });
  return { pts, paint, height: 2.0 };
}
export function spearProjectileArt() {
  const [pts, paint] = P2.drawnPiece((g, ink) => {
    g.fillStyle = ink(C.wood); D.rect(g, -0.07, 0.1, 0.14, 2.5, 0.04);
    g.fillStyle = ink(C.goldLight); D.poly(g, [[-0.22, 2.42], [0, 3.2], [0.22, 2.42], [0, 2.58]]);
    g.fillStyle = ink(C.goldDark, 'print'); D.rect(g, -0.16, 2.34, 0.32, 0.12, 0.03);
  }, { w: 0.7, h: 3.3, name: 'thrown spear' });
  return { pts, paint, height: 3.3 };
}
export function swordWaveArt() {
  const [pts, paint] = P2.drawnPiece((g, ink) => {
    g.fillStyle = ink(C.goldLight); g.beginPath(); g.moveTo(-1.6, 0.25); g.quadraticCurveTo(0, 1.9, 1.6, 0.25); g.quadraticCurveTo(0.4, 1.05, -1.6, 0.25); g.fill();
    g.fillStyle = ink(C.cream); g.beginPath(); g.moveTo(-1.1, 0.35); g.quadraticCurveTo(0, 1.4, 1.1, 0.35); g.quadraticCurveTo(0, 0.92, -1.1, 0.35); g.fill();
    g.fillStyle = ink(C.goldDark, 'print'); g.beginPath(); g.moveTo(-1.3, 0.22); g.quadraticCurveTo(0, 0.7, 1.3, 0.22); g.lineTo(1.1, 0.14); g.quadraticCurveTo(0, 0.5, -1.1, 0.14); g.fill();
  }, { w: 3.4, h: 1.4, name: 'sword wave' });
  return { pts, paint, height: 1.4 };
}
export function arrowProjectileArt() {
  const [pts, paint] = P2.drawnPiece((g, ink) => {
    g.fillStyle = ink(C.wood); D.rect(g, -0.05, 0.1, 0.1, 2.1, 0.03);
    g.fillStyle = ink(C.steel); D.poly(g, [[-0.18, 2.08], [0, 2.7], [0.18, 2.08], [0, 2.2]]);
    g.fillStyle = ink(C.cream); D.poly(g, [[-0.05, 0.1], [0.05, 0.1], [-0.22, 0.56], [-0.3, 0.4]]); D.poly(g, [[0.05, 0.1], [-0.05, 0.1], [0.22, 0.56], [0.3, 0.4]]);
  }, { w: 0.7, h: 2.8, name: 'arrow' });
  return { pts, paint, height: 2.8 };
}
export function bombArt() {
  const [pts, paint] = P2.drawnPiece((g, ink) => {
    g.fillStyle = ink(C.graphite); D.ell(g, 0, 0.55, 0.46, 0.45);
    g.fillStyle = ink(sh(C.graphite, 0.18)); D.ell(g, -0.1, 0.68, 0.24, 0.22);
    g.fillStyle = ink(C.gold); D.rect(g, -0.14, 0.94, 0.28, 0.16, 0.05);
    g.strokeStyle = ink(C.rust); g.lineWidth = 0.07; g.beginPath(); g.moveTo(0, 1.08); g.quadraticCurveTo(0.2, 1.32, 0.06, 1.48); g.stroke();
    g.fillStyle = ink(C.orange); D.ell(g, 0.07, 1.52, 0.1, 0.1);
    g.fillStyle = ink(C.orange, 'print'); D.ell(g, 0.07, 1.54, 0.045, 0.045);
  }, { w: 1.2, h: 1.7, name: 'bomb' });
  return { pts, paint, height: 1.7 };
}
export function spikeArt() {
  const [pts, paint] = P2.drawnPiece((g, ink) => {
    g.fillStyle = ink(C.bossRoot);
    D.poly(g, [[-0.72, 0], [-0.28, 1.44], [0, 2.95], [0.22, 1.6], [0.76, 0]]);
    D.poly(g, [[-0.38, 0.2], [-0.86, 0.9], [-0.46, 0.72]]); D.poly(g, [[0.36, 0.2], [0.9, 1.02], [0.5, 0.78]]);
    g.fillStyle = ink(C.bossBarkLight, 'print'); D.poly(g, [[-0.26, 0.2], [-0.08, 1.4], [0, 2.5], [0.04, 1.2], [-0.04, 0.2]]);
    g.fillStyle = ink(C.moss, 'print'); D.ell(g, -0.3, 0.5, 0.18, 0.12, 0.4);
  }, { w: 2.0, h: 3.0, name: 'root spike' });
  return { pts, paint, height: 3.0 };
}
export function lightWaveArt() {
  const [pts, paint] = P2.drawnPiece((g, ink) => {
    // wide low wave banner: a thick undulating wave band
    for (let layer = 0; layer < 3; layer++) {
      const col = [C.waterDeep, C.cyan, C.cyanHot][layer], ph = layer * 0.3;
      g.fillStyle = ink(col); g.beginPath();
      for (let i = 0; i <= 40; i++) { const x = -8.4 + i / 40 * 16.8, y = 0.64 + layer * 0.14 + Math.sin(i * 0.45 + ph) * 0.12 + Math.sin(i * 0.2 + ph) * 0.07; if (i === 0) g.moveTo(x, y); else g.lineTo(x, y); }
      for (let i = 40; i >= 0; i--) { const x = -8.4 + i / 40 * 16.8, y = 0.2 + layer * 0.14 + Math.sin(i * 0.45 + ph) * 0.08; g.lineTo(x, y); }
      g.closePath(); g.fill();
    }
    g.fillStyle = ink(C.cream, 'print');
    for (let i = 0; i < 16; i++) { const x = -7.8 + i * 1.04, y = 0.74 + Math.sin(i * 1.06) * 0.1; D.ell(g, x, y, 0.22, 0.05, 0.1); }
  }, { w: 18.4, h: 1.5, name: 'light wave' });
  const paint2 = (P) => { paint(P); P.glow((g) => { g.fillStyle = '#a8f7ff'; g.fillRect(-8.2, 0.22, 16.4, 0.56); }); };
  return { pts, paint: paint2, height: 1.5 };
}
export function blackClawArt() {
  const [pts, paint] = P2.drawnPiece((g, ink) => {
    g.fillStyle = ink(C.bossClaw);
    D.poly(g, [[-1.0, 0.4], [0, 1.0], [1.0, 0.4], [0.7, 0], [-0.7, 0]]);
    D.poly(g, [[-0.8, 0.5], [-0.34, 2.4], [-0.06, 0.9]]);
    D.poly(g, [[-0.24, 0.9], [0, 2.9], [0.26, 0.9]]);
    D.poly(g, [[0.06, 0.9], [0.38, 2.4], [0.82, 0.5]]);
    g.fillStyle = ink(C.bossBarkLight, 'print'); D.poly(g, [[-0.12, 0.9], [0, 2.55], [0.12, 0.9]]);
    g.fillStyle = ink(C.red, 'print'); D.ell(g, 0, 0.55, 0.22, 0.16); D.ell(g, 0.12, 0.55, 0.08, 0.1);
  }, { w: 2.6, h: 3.1, name: 'black claw' });
  return { pts, paint, height: 3.1 };
}

// guardian shield (Zeus spear guard), shown as an extra card in front while guarding
export function shieldCardArt() {
  const [pts, paint] = P2.drawnPiece((g, ink) => {
    g.fillStyle = ink(C.cream); D.poly(g, [[-1.1, 1.05], [1.1, 1.05], [1.0, 2.45], [0, 3.0], [-1.0, 2.45]]);
    g.fillStyle = ink(sh(C.cream, -0.14), 'print'); D.poly(g, [[-0.92, 1.2], [0.92, 1.2], [0.84, 2.38], [0, 2.86], [-0.84, 2.38]]);
    g.fillStyle = ink(C.gold); D.rect(g, -0.18, 1.34, 0.36, 1.46, 0.05); D.rect(g, -0.72, 1.76, 1.44, 0.36, 0.05);
    g.fillStyle = ink(C.goldLight, 'print'); D.rect(g, -0.12, 1.4, 0.14, 1.34, 0.03); D.rect(g, -0.66, 1.82, 1.32, 0.14, 0.03);
    g.fillStyle = ink(C.goldDark, 'print'); D.ell(g, 0, 1.94, 0.12, 0.12);
  }, { w: 2.4, h: 3.1, name: 'zeus shield' });
  return { pts, paint, height: 3.1 };
}

// portal arch card
export function portalArt() {
  const [pts, paint] = P2.drawnPiece((g, ink) => {
    g.fillStyle = ink(C.goldDark); D.rect(g, -1.8, 0, 0.42, 4.2, 0.12); D.rect(g, 1.38, 0, 0.42, 4.2, 0.12);
    g.fillStyle = ink(C.stone); D.poly(g, [[-2.05, 0], [2.05, 0], [2.0, 0.55], [-2.0, 0.55]]); D.poly(g, [[-1.7, 4.05], [1.7, 4.05], [1.9, 4.7], [0, 5.2], [-1.9, 4.7]]);
    g.fillStyle = ink(C.gold); D.ell(g, 0, 4.5, 0.42, 0.36);
    g.fillStyle = ink(C.water); D.ell(g, 0, 0.55, 1.36, 0.4);
    g.fillStyle = ink(C.cyan); D.ell(g, 0, 2.32, 1.34, 1.92);
    g.fillStyle = ink(C.cyanHot); D.ell(g, 0, 2.32, 0.94, 1.56);
    g.fillStyle = ink(C.white, 'print'); D.ell(g, 0, 2.32, 0.48, 0.98);
    g.strokeStyle = ink(C.waterDeep, 'print'); g.lineWidth = 0.08;
    for (let i = 0; i < 4; i++) { g.beginPath(); g.arc(0, 2.32, 0.3 + i * 0.27, i * 1.2, i * 1.2 + 2.3); g.stroke(); }
    g.fillStyle = ink(C.goldLight, 'print'); for (const [x, y] of [[-1.59, 1.1], [-1.59, 2.4], [-1.59, 3.6], [1.59, 1.1], [1.59, 2.4], [1.59, 3.6]]) D.ell(g, x, y, 0.09, 0.09);
    g.fillStyle = ink(C.moss, 'print'); D.ell(g, -1.4, 0.5, 0.3, 0.16, 0.3); D.ell(g, 1.5, 0.45, 0.26, 0.14, -0.2);
  }, { w: 4.4, h: 5.3, name: 'portal' });
  const paint2 = (P) => { paint(P); P.glow((g) => { g.fillStyle = '#d6fbff'; g.beginPath(); g.ellipse(0, 2.32, 1.05, 1.6, 0, 0, 7); g.fill(); }); };
  return { pts, paint: paint2, height: 5.3 };
}

// ---------------------------------------------------------------- hero card painters ----------------------------------------------
export function paintHeroBody(P) {
  const { box, g } = P;
  P.gradient(sh(C.white, 0.08), sh(C.whiteShade, -0.04), 0.5); P.felt(0.9);
  P.layer((gg) => gg.fillRect(box.x0 - 0.1, box.y0 - 0.1, box.w + 0.2, box.h * 0.18), C.graphite, { lip: 0.7 });
  P.layer(P2.shape.roundedRect(0.38, 0.38, 0.12).map(([x, y]) => [x, y + box.h * 0.46]), C.cyan, { lip: 0.8, rim: 0.6 });
  P.draw((gg) => {
    gg.fillStyle = P2.rgba(C.cyanHot, 0.85); gg.beginPath(); gg.arc(0, box.h * 0.46 + 0.24, 0.075, 0, PI * 2); gg.fill();
    gg.fillStyle = P2.rgba(C.graphite, 0.55); gg.fillRect(-box.w * 0.34, box.h * 0.26, box.w * 0.68, 0.045); gg.fillRect(-box.w * 0.34, box.h * 0.19, box.w * 0.68, 0.045);
    gg.fillStyle = P2.rgba(C.gold, 0.8); gg.beginPath(); gg.arc(-box.w * 0.32, box.h * 0.78, 0.055, 0, 7); gg.arc(box.w * 0.32, box.h * 0.78, 0.055, 0, 7); gg.fill();
    gg.fillStyle = P2.rgba(C.graphite, 0.7); gg.fillRect(-box.w * 0.46, box.h * 0.88, box.w * 0.92, 0.07);
  });
  P.glow((gg) => { gg.fillStyle = '#ffffff'; gg.beginPath(); gg.arc(0, box.h * 0.46 + 0.24, 0.05, 0, 7); gg.fill(); });
  P.innerShade(C.graphite, { alpha: 0.22, blurPx: 7 });
}
export function paintHeroBodySide(P) {
  const { box, g } = P;
  P.gradient(sh(C.whiteShade, 0.05), sh(C.graphite, 0.1), 0.5); P.felt(0.8);
  P.draw((gg) => { gg.fillStyle = P2.rgba(C.graphite, 0.75); gg.fillRect(box.x0 + box.w * 0.18, box.y0 + box.h * 0.2, box.w * 0.64, box.h * 0.12); gg.fillStyle = P2.rgba(C.cyan, 0.8); gg.fillRect(box.x0 + box.w * 0.36, box.y0 + box.h * 0.45, box.w * 0.28, box.h * 0.2); });
  P.innerShade(C.ink, { alpha: 0.24, blurPx: 6 });
}
export function paintHeroHead(P) {
  const { box, g } = P;
  P.gradient(sh(C.white, 0.08), sh(C.whiteShade, -0.02), 0.5); P.felt(0.9);
  P.layer(P2.shape.roundedRect(0.86, 0.34, 0.14).map(([x, y]) => [x, y + box.h * 0.46]), C.visor, { lip: 0.7, shadow: 0.6 });
  P.draw((gg) => {
    gg.fillStyle = C.cyan; gg.beginPath(); gg.ellipse(-0.22, box.h * 0.46 + 0.16, 0.075, 0.055, 0, 0, 7); gg.ellipse(0.22, box.h * 0.46 + 0.16, 0.075, 0.055, 0, 0, 7); gg.fill();
    gg.fillStyle = C.graphite; gg.beginPath(); gg.ellipse(-box.w * 0.44, box.h * 0.52, 0.07, 0.18, 0, 0, 7); gg.ellipse(box.w * 0.44, box.h * 0.52, 0.07, 0.18, 0, 0, 7); gg.fill();
    gg.fillStyle = P2.rgba(C.gold, 0.8); gg.beginPath(); gg.arc(box.w * 0.3, box.h * 0.78, 0.045, 0, 7); gg.fill();
  });
  P.glow((gg) => { gg.fillStyle = '#ffffff'; gg.beginPath(); gg.ellipse(-0.22, box.h * 0.46 + 0.16, 0.06, 0.04, 0, 0, 7); gg.ellipse(0.22, box.h * 0.46 + 0.16, 0.06, 0.04, 0, 0, 7); gg.fill(); });
  P.innerShade(C.graphite, { alpha: 0.24, blurPx: 7 });
}
export function paintHeroHeadSide(P) {
  const { box, g } = P;
  P.gradient(sh(C.white, 0.02), sh(C.whiteShade, -0.06), 0.5); P.felt(0.8);
  P.draw((gg) => {
    gg.fillStyle = P2.rgba(C.visor, 0.9); gg.fillRect(box.x0 + box.w * 0.44, box.y0 + box.h * 0.4, box.w * 0.44, 0.18);
    gg.fillStyle = C.cyan; gg.beginPath(); gg.arc(box.x0 + box.w * 0.76, box.y0 + box.h * 0.49, 0.045, 0, 7); gg.fill();
  });
  // back-swept antenna with cyan bead
  P.layer((gg) => { gg.fillStyle = C.graphite; gg.beginPath(); gg.moveTo(-0.04, box.y1 - 0.12); gg.lineTo(-0.3, box.y1 + 0.42); gg.lineTo(-0.18, box.y1 + 0.44); gg.lineTo(0.05, box.y1 - 0.08); gg.closePath(); gg.fill(); }, C.graphite, { lip: 0.6 });
  P.layer((gg) => { gg.beginPath(); gg.arc(-0.25, box.y1 + 0.46, 0.09, 0, PI * 2); gg.fill(); }, C.cyan, { lip: 0.8 });
  P.innerShade(C.ink, { alpha: 0.22, blurPx: 6 });
}
export function paintHeroHand(P) {
  const { box, g } = P;
  P.gradient(sh(C.white, 0.08), sh(C.whiteShade, -0.04), 0.5); P.felt(0.9);
  P.layer(P2.shape.roundedRect(box.w * 0.7, box.h * 0.26, 0.09).map(([x, y]) => [x, y + box.h * 0.16]), C.graphite, { lip: 0.7 });
  P.draw((gg) => { gg.fillStyle = C.cyan; gg.fillRect(box.x0 + box.w * 0.18, box.y0 + box.h * 0.18, box.w * 0.64, 0.06); gg.fillStyle = P2.rgba(C.gold, 0.75); gg.beginPath(); gg.arc(0, box.h * 0.68, 0.055, 0, 7); gg.fill(); });
  P.glow((gg) => { gg.fillStyle = '#d9fdff'; gg.fillRect(box.x0 + box.w * 0.25, box.y0 + box.h * 0.19, box.w * 0.5, 0.035); });
  P.innerShade(C.graphite, { alpha: 0.22, blurPx: 6 });
}
export function paintHeroHandSide(P) {
  const { box, g } = P;
  P.gradient(sh(C.whiteShade, 0.05), sh(C.graphite, 0.12), 0.5); P.felt(0.8);
  P.draw((gg) => { gg.fillStyle = P2.rgba(C.graphite, 0.7); gg.fillRect(box.x0 + box.w * 0.22, box.y0 + box.h * 0.18, box.w * 0.56, 0.09); gg.fillStyle = P2.rgba(C.cyan, 0.8); gg.fillRect(box.x0 + box.w * 0.3, box.y0 + box.h * 0.3, box.w * 0.4, 0.07); });
  P.innerShade(C.ink, { alpha: 0.22, blurPx: 6 });
}
export function paintHeroThruster(P) {
  const { box, g } = P;
  P.gradient(C.graphite, sh(C.graphite, -0.22), 0.5); P.felt(0.8);
  P.layer(P2.shape.roundedRect(0.5, 0.5, 0.12).map(([x, y]) => [x, y + box.h * 0.25]), sh(C.graphite, 0.16), { lip: 0.7 });
  P.draw((gg) => { gg.fillStyle = P2.rgba(C.cyan, 0.9); gg.beginPath(); gg.ellipse(-0.17, box.h * 0.16, 0.09, 0.07, 0, 0, 7); gg.ellipse(0.17, box.h * 0.16, 0.09, 0.07, 0, 0, 7); gg.fill(); });
  P.glow((gg) => { gg.fillStyle = '#d9fbff'; gg.beginPath(); gg.ellipse(-0.17, box.h * 0.16, 0.07, 0.05, 0, 0, 7); gg.ellipse(0.17, box.h * 0.16, 0.07, 0.05, 0, 0, 7); gg.fill(); });
}
export function paintHeroFlame(P) {
  const { box, g } = P;
  P.gradient(C.cyanHot, C.cyan, 0.4); P.felt(0.6);
  P.layer(P2.shape.roundedRect(0.4, 0.52, 0.16).map(([x, y]) => [x, y + box.h * 0.1]), C.cyan, { lip: 0.7 });
  P.draw((gg) => { gg.fillStyle = P2.rgba(C.white, 0.82); gg.beginPath(); gg.ellipse(0, box.h * 0.34, 0.11, 0.22, 0, 0, 7); gg.fill(); });
  P.glow((gg) => { gg.fillStyle = '#ffffff'; gg.fillRect(-0.1, 0.1, 0.2, 0.2); });
}
