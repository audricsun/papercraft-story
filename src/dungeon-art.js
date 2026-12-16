// src/dungeon-art.js — ABYSS DUNGEON paper prints (Book I).
// Deep indigo stone, wet slate, old copper, cold rune-cyan, ember orange and bone cream on matte cardstock.
import * as P2 from '../lib/paperkit-2d.js';

const D = P2.draw2, sh = P2.shade, PI = Math.PI;
export const K = {
  ground: '#30384c', wash: '#364057', washWarm: '#474f66', mossDeep: '#232c3f',
  path: '#83807b', pathEdge: '#1a1f2e', water: '#2f6c74', waterDeep: '#173b4a', waterRim: '#778795', foam: '#c9d6d8',
  slate: '#4d566c', slateLight: '#737c92', slateDark: '#2a3042', stone: '#596174', stoneLight: '#8b93a0', stoneDark: '#343b4d',
  ink: '#171822', shadow: '#141826', haze: '#5b6b7c', mist: '#aebcc5',
  iron: '#3b4250', ironLight: '#697386', ironDark: '#20242f', rust: '#8d5a3b', copper: '#b07845',
  ember: '#e08a3e', emberHot: '#ffd18a', flame: '#f2b25c', rune: '#6fd0d8', runeHot: '#c6f7f8', abyss: '#141326', void: '#0c0c18',
  bone: '#e6ddc5', boneShade: '#a89f86', moss: '#4f6b5a', leafA: '#314a44', leafB: '#456256', leafC: '#718e7a',
  red: '#a23c34', redDark: '#6f2520', gold: '#c9a24a', goldLight: '#e8cf88', white: '#f4f0e4', cyan: '#63d7e2',
};

function paintBlock(P, c, rows = 5, cols = 5) {
  const { box, r } = P;
  P.gradient(sh(c, 0.12), sh(c, -0.14), 0.55); P.felt(1);
  P.layer((g) => {
    const bw = box.w / cols, bh = box.h / rows;
    for (let row = 0; row < rows; row++) for (let col = 0; col < cols; col++) {
      if (r() < 0.12) continue;
      const x = box.x0 + (col + (row % 2 ? 0.5 : 0)) * bw * 0.95 + bw * 0.06;
      const y = box.y0 + row * bh + bh * 0.08;
      g.fillStyle = row % 3 === 0 ? sh(c, 0.14) : row % 3 === 1 ? sh(c, -0.12) : P2.mix(c, K.moss, 0.14);
      g.beginPath(); if (g.roundRect) g.roundRect(x, y, bw * 0.86, bh * 0.8, bh * 0.14); else g.rect(x, y, bw * 0.86, bh * 0.8); g.fill();
    }
  }, c, { lip: 0.75, depth: 0.8 });
  P.marks('dot', { color: sh(c, -0.5), alpha: 0.42, size: 0.028, density: 0.45 });
  P.marks('crack', { color: sh(c, -0.55), alpha: 0.35, size: 0.045, density: 0.22 });
  P.innerShade(sh(c, -0.68), { alpha: 0.34, blurPx: 9 });
}

/** Tall cave spire / broken prison column (used as the main "tree" cross piece). */
export function spireArt(r, variant = 0) {
  const w = 2.7 + r() * 0.8, h = 4.8 + r() * 1.4;
  const c = [K.slate, K.slateDark, P2.mix(K.slate, K.iron, 0.4), K.stoneDark][variant % 4];
  const [pts, paint] = P2.drawnPiece((g, ink) => {
    const top = h * 0.92;
    // blocky broken column with stepped shoulders
    g.fillStyle = ink(c);
    D.poly(g, [[-w * 0.5, 0], [-w * 0.46, 0.55], [-w * 0.36, 0.62], [-w * 0.34, top * 0.7], [-w * 0.22, top * 0.79], [-w * 0.18, top * 0.62], [-w * 0.02, top * 0.74], [0.04, top], [w * 0.2, top * 0.88], [w * 0.24, top * 0.58], [w * 0.36, top * 0.52], [w * 0.42, top * 0.28], [w * 0.5, 0]]);
    // lit left face
    g.fillStyle = ink(sh(c, 0.2), 'print');
    D.poly(g, [[-w * 0.38, 0.08], [-w * 0.35, 0.58], [-w * 0.28, top * 0.66], [-w * 0.2, top * 0.73], [-w * 0.14, top * 0.56], [-w * 0.02, top * 0.68], [0.0, 0.08]]);
    // shadow right face
    g.fillStyle = ink(sh(c, -0.26), 'print');
    D.poly(g, [[w * 0.12, 0.08], [w * 0.1, top * 0.62], [w * 0.2, top * 0.8], [w * 0.16, top * 0.88], [w * 0.26, top * 0.5], [w * 0.34, 0.08]]);
    // cut stone courses
    g.strokeStyle = ink(sh(c, -0.48), 'print'); g.lineWidth = 0.07;
    for (let i = 0; i < 5; i++) { const y = 0.45 + i * h * 0.14; g.beginPath(); g.moveTo(-w * 0.4, y); g.lineTo(w * 0.4, y + (r() - 0.5) * 0.1); g.stroke(); }
    // cracks & moss
    g.strokeStyle = ink(sh(c, -0.55), 'print'); g.lineWidth = 0.05; g.beginPath(); g.moveTo(w * 0.04, h * 0.2); g.lineTo(w * 0.12, h * 0.36); g.lineTo(w * 0.02, h * 0.52); g.stroke();
    g.fillStyle = ink(K.moss, 'print'); D.ell(g, -w * 0.2, h * 0.22, w * 0.2, h * 0.07, 0.3); D.ell(g, w * 0.24, h * 0.42, w * 0.16, h * 0.05, -0.2);
    if (variant % 3 === 2) { g.fillStyle = ink(K.rune, 'print'); D.rect(g, -0.11, h * 0.46, 0.22, 0.7, 0.05); g.fillStyle = ink(K.runeHot, 'print'); D.rect(g, -0.055, h * 0.49, 0.11, 0.34, 0.03); }
  }, { w: w + 0.5, h: h + 0.3, name: 'dungeon spire' });
  const paint2 = (P) => { paint(P); if (variant % 3 === 2) P.glow((g) => { g.fillStyle = '#bff7ff'; g.fillRect(-0.05, h * 0.49, 0.1, 0.34); }); };
  return { pts, paint: paint2, height: h, solid: 0.55 };
}

/** Slim obelisk / hanging stalagmite variant. */
export function obeliskArt(r, variant = 0) {
  const w = 1.6 + r() * 0.5, h = 5.2 + r() * 1.6;
  const [pts, paint] = P2.drawnPiece((g, ink) => {
    const c = variant % 2 ? K.iron : K.slateDark;
    g.fillStyle = ink(c); D.poly(g, [[-w * 0.5, 0], [-w * 0.3, h * 0.78], [0, h], [w * 0.3, h * 0.78], [w * 0.5, 0]]);
    g.fillStyle = ink(sh(c, 0.22), 'print'); D.poly(g, [[-w * 0.38, 0.12], [-w * 0.2, h * 0.76], [0, h * 0.94], [0.02, 0.12]]);
    g.strokeStyle = ink(K.copper, 'print'); g.lineWidth = 0.07; for (let i = 0; i < 3; i++) { const y = h * (0.28 + i * 0.18); g.beginPath(); g.moveTo(-w * 0.25, y); g.lineTo(w * 0.25, y); g.stroke(); }
    g.fillStyle = ink(K.rune, 'print'); D.ell(g, 0, h * 0.58, 0.14, 0.2);
  }, { w: w + 0.4, h: h + 0.3, name: 'obelisk' });
  const paint2 = (P) => { paint(P); P.glow((g) => { g.fillStyle = '#bff7ff'; g.beginPath(); g.ellipse(0, h * 0.58, 0.11, 0.16, 0, 0, 7); g.fill(); }); };
  return { pts, paint: paint2, height: h, solid: 0.45 };
}

/** Layered rubble / bone pile replacing leafy bushes. */
export function rubbleArt(r, variant = 0) {
  const w = 3.8 + r() * 1.5, h = w * (0.4 + r() * 0.08);
  const rockCol = variant % 2 ? K.slate : K.stoneDark;
  const paintLayer = (col, bone) => (P) => {
    const { box, r: rr } = P;
    P.gradient(sh(col, 0.12), sh(col, -0.14), 0.55); P.felt(1);
    P.layer((g) => {
      for (let i = 0; i < 4; i++) {
        const x = box.x0 + box.w * (0.16 + i * 0.19 + rr() * 0.05), y = box.y1 - box.h * (0.25 + rr() * 0.3), rw = box.w * (0.16 + rr() * 0.08), rh = box.h * (0.2 + rr() * 0.1);
        g.fillStyle = i % 2 ? sh(col, 0.16) : sh(col, -0.1);
        g.beginPath(); g.ellipse(x, y, rw, rh, rr() * 0.8, 0, PI * 2); g.fill();
      }
    }, col, { lip: 0.7, depth: 0.7 });
    if (bone) {
      P.draw((g) => {
        g.fillStyle = P2.rgba(K.bone, 0.95); D.ell(g, box.x0 + box.w * 0.38, box.y1 - box.h * 0.32, box.w * 0.09, box.h * 0.08); D.rect(g, box.x0 + box.w * 0.55, box.y1 - box.h * 0.38, box.w * 0.22, box.h * 0.075, 0.03);
        g.fillStyle = P2.rgba(K.red, 0.8); D.ell(g, box.x0 + box.w * 0.34, box.y1 - box.h * 0.34, 0.035, 0.035); D.ell(g, box.x0 + box.w * 0.42, box.y1 - box.h * 0.34, 0.035, 0.035);
      });
    }
    P.innerShade(sh(col, -0.6), { alpha: 0.3, blurPx: 7 });
  };
  const layers = [
    { pts: P2.roughen(P2.shape.mound(r, { w, h, lobes: 6, depth: 0.18 }), r).map(([x, y]) => [x, y < 0.05 ? 0 : y]), paint: paintLayer(sh(rockCol, -0.06), variant % 3 === 0), z: 0 },
    { pts: P2.roughen(P2.shape.mound(r, { w: w * 0.72, h: h * 0.66, lobes: 5, depth: 0.15 }), r).map(([x, y]) => [x, y < 0.05 ? 0 : y]), paint: paintLayer(P2.mix(rockCol, K.slateLight, 0.3), variant === 1), z: 0.4 },
  ];
  return { layers, height: h, solid: w * 0.3 };
}

export function rockArt(r, variant = 0) {
  const w = 2.8 + r() * 1.4, h = w * (0.5 + r() * 0.1);
  const pts = P2.roughen(P2.shape.mound(r, { w, h, lobes: 4 + (variant % 3), depth: 0.11 }), r).map(([x, y]) => [x, y < 0.05 ? 0 : y]);
  const c = variant % 2 ? K.slate : K.stoneDark;
  const paint = (P) => {
    const { box, r: rr } = P;
    P.gradient(sh(c, 0.16), sh(c, -0.12), 0.55); P.felt(1);
    P.layer((g) => { for (let i = 0; i < 3; i++) { const x = box.x0 + box.w * (0.15 + i * 0.27), y = box.y0 + box.h * (0.2 + rr() * 0.3); g.fillStyle = sh(c, i % 2 ? 0.16 : -0.18); g.beginPath(); g.ellipse(x, y, box.w * 0.16, box.h * 0.2, rr() * 0.6, 0, 7); g.fill(); } }, c, { lip: 0.7, depth: 0.7 });
    P.layer(P2.shape.mound(rr, { w: box.w * 0.52, h: box.h * 0.2, lobes: 5, depth: 0.22 }).map(([x, y]) => [x + box.x0 + box.w * 0.42, box.y1 - box.h * 0.18 + y]), K.moss, { rim: 0.6, lip: 0.6 });
    P.marks('dot', { color: sh(c, 0.45), alpha: 0.45, size: 0.025, density: 0.3 });
    P.innerShade(sh(c, -0.65), { alpha: 0.32, blurPx: 8 });
  };
  return { pts, paint, height: h, solid: w * 0.35 };
}

/** Small cave fungus / crystal fern. */
export function fungusArt(r) {
  const [pts, paint] = P2.drawnPiece((g, ink) => {
    g.fillStyle = ink(K.leafA); D.ell(g, 0, 1.25, 0.22, 1.1);
    for (const [x, y, rx, ry, rot] of [[-0.48, 1.0, 0.25, 0.75, 0.55], [0.48, 1.0, 0.25, 0.75, -0.55], [-0.76, 0.68, 0.2, 0.56, 1.0], [0.76, 0.68, 0.2, 0.56, -1.0]]) { g.fillStyle = ink(K.leafB); D.ell(g, x, y, rx, ry, rot); }
    g.strokeStyle = ink(K.leafC, 'print'); g.lineWidth = 0.045; for (const [x, y] of [[0, 1.1], [-0.45, 0.76], [0.45, 0.76]]) { g.beginPath(); g.moveTo(x * 0.4, 0.3); g.lineTo(x, y); g.stroke(); }
    g.fillStyle = ink(K.rune, 'print'); for (const [x, y] of [[-0.55, 1.25], [0.35, 1.45], [0.72, 0.72]]) D.ell(g, x, y, 0.1, 0.1);
  }, { w: 2.7, h: 2.6, name: 'cave fungus' });
  const paint2 = (P) => { paint(P); P.glow((g) => { g.fillStyle = '#7fe4ea'; g.globalAlpha = 0.5; for (const [x, y] of [[-0.55, 1.25], [0.35, 1.45], [0.72, 0.72]]) { g.beginPath(); g.arc(x, y, 0.11, 0, 7); g.fill(); } }); };
  return { pts, paint: paint2, height: 2.4 };
}

export function tuftArt(r, reed = false) {
  const w = reed ? 2.0 : 2.4, h = reed ? 2.8 : 1.35;
  const pts = P2.roughen(P2.shape.mound(r, { w, h, lobes: reed ? 6 : 7, depth: reed ? 0.46 : 0.28 }), r).map(([x, y]) => [x, y < 0.04 ? 0 : y]);
  const paint = (P) => {
    const { box, r: rr } = P, c = reed ? K.leafB : K.slateLight;
    P.gradient(sh(c, 0.12), sh(c, -0.2), 0.5); P.felt(0.8);
    P.draw((g) => { for (let i = 0; i < (reed ? 5 : 4); i++) { const x = box.x0 + box.w * (0.2 + 0.6 * (i + 0.5) / (reed ? 5 : 4)); g.strokeStyle = P2.rgba(sh(c, i % 2 ? -0.4 : 0.35), 0.8); g.lineWidth = P.px * 1.4; g.beginPath(); g.moveTo(x, box.y1); g.lineTo(x + (rr() - 0.5) * box.w * 0.1, box.y0 + box.h * (0.15 + rr() * 0.3)); g.stroke(); } });
    P.innerShade(sh(c, -0.62), { alpha: 0.28, blurPx: 5 });
  };
  return { pts, paint, height: h };
}
export function reedsArt(r) { return tuftArt(r, true); }

export function glowMushroomArt(r, variant = 0) {
  const capCol = [K.rune, K.ember, K.bone, K.rune][variant % 4];
  const h = 1.4 + r() * 0.5;
  const [pts, base] = P2.drawnPiece((g, ink) => {
    const s = h / 2;
    g.fillStyle = ink(sh(K.bone, -0.12)); D.rect(g, -0.13 * s, 0, 0.26 * s, 0.95 * s, 0.07 * s);
    g.fillStyle = ink(sh(capCol, -0.22)); D.ell(g, 0, 1.02 * s, 0.82 * s, 0.34 * s);
    g.fillStyle = ink(sh(capCol, 0.08)); D.ell(g, -0.16 * s, 1.18 * s, 0.52 * s, 0.32 * s);
    g.fillStyle = ink(K.bone, 'print'); for (const [x, y, rr] of [[-0.34, 1.2, 0.085], [0.08, 1.36, 0.075], [0.34, 1.1, 0.07]]) { g.beginPath(); g.arc(x * s, y * s, rr * s, 0, 7); g.fill(); }
  }, { w: 2.1, h: 2.1, name: 'glow mushroom' });
  const paint = (P) => { base(P); if (variant % 4 === 0) P.glow((g) => { g.globalAlpha = 0.38; g.beginPath(); g.arc(0, (h / 2) * 1.08, 0.3 * (h / 2), 0, 7); g.fill(); }); };
  return { pts, paint, height: h * 1.05 };
}

export function rubbleStumpArt(r) {
  const [pts, paint] = P2.drawnPiece((g, ink) => {
    g.fillStyle = ink(K.slateDark); D.poly(g, [[-0.85, 0], [-0.62, 0.7], [0, 0.95], [0.66, 0.72], [0.9, 0]]);
    g.fillStyle = ink(K.slate, 'print'); D.poly(g, [[-0.55, 0.1], [-0.36, 0.62], [0.06, 0.8], [0.1, 0.1]]);
    g.fillStyle = ink(K.copper, 'print'); D.rect(g, -0.55, 0.26, 1.1, 0.12, 0.04);
    g.fillStyle = ink(K.moss, 'print'); D.ell(g, 0.4, 0.22, 0.25, 0.13, -0.2);
  }, { w: 2.4, h: 1.9, name: 'broken pillar' });
  return { pts, paint: (P) => { paint(P); P.innerShade(K.ink, { alpha: 0.28, blurPx: 6 }); }, height: 1.35 };
}

// ---------------------------------------------------------------- landmarks ---------------------------------------------------------

/** Tall iron prison gate / dungeon facade. */
export function prisonGateArt() {
  const w = 6.0, h = 5.6;
  const pts = P2.roughen([[-w / 2, 0], [w / 2, 0], [w / 2, h * 0.72], [w * 0.34, h * 0.86], [w * 0.18, h * 0.82], [0, h], [-w * 0.18, h * 0.86], [-w * 0.36, h * 0.9], [-w / 2, h * 0.75]], P2.rng(41), { keepBase: true });
  const paint = (P) => {
    paintBlock(P, K.slateDark, 6, 6);
    const { box, g } = P;
    // arch frame + iron bars
    P.draw((gg) => {
      const cx = (box.x0 + box.x1) / 2, bw = box.w * 0.44, top = box.y0 + box.h * 0.24, bot = box.y1;
      gg.fillStyle = P2.rgba(K.ink, 0.92); gg.beginPath(); gg.moveTo(cx - bw / 2, bot); gg.lineTo(cx - bw / 2, top + box.h * 0.12); gg.quadraticCurveTo(cx, top - box.h * 0.08, cx + bw / 2, top + box.h * 0.12); gg.lineTo(cx + bw / 2, bot); gg.closePath(); gg.fill();
      gg.strokeStyle = K.copper; gg.lineWidth = Math.max(2, box.w * 0.018); for (let i = 1; i < 5; i++) { const x = cx - bw / 2 + bw * i / 5; gg.beginPath(); gg.moveTo(x, top + box.h * 0.08); gg.lineTo(x, bot); gg.stroke(); }
      gg.strokeStyle = K.ironLight; gg.lineWidth = Math.max(2, box.w * 0.012); for (const yy of [top + box.h * 0.25, top + box.h * 0.48]) { gg.beginPath(); gg.moveTo(cx - bw / 2, yy); gg.lineTo(cx + bw / 2, yy); gg.stroke(); }
      gg.fillStyle = K.gold; gg.beginPath(); gg.arc(cx, top + box.h * 0.12, box.w * 0.045, 0, 7); gg.fill();
      // ember torch dots
      gg.fillStyle = K.ember; for (const x of [box.x0 + box.w * 0.2, box.x1 - box.w * 0.2]) { gg.beginPath(); gg.arc(x, box.y0 + box.h * 0.42, box.w * 0.028, 0, 7); gg.fill(); }
    });
    P.innerShade(K.ink, { alpha: 0.36, blurPx: 12 });
  };
  const paint2 = (P) => { paint(P); P.glow((g) => { const { box } = P; g.fillStyle = '#ffd18a'; for (const x of [box.x0 + box.w * 0.2, box.x1 - box.w * 0.2]) { g.beginPath(); g.arc(x, box.y0 + box.h * 0.42, box.w * 0.02, 0, 7); g.fill(); } }); };
  return { pts, paint: paint2, height: h };
}

/** A cut-away cell wall with bars. */
export function barredCellArt() {
  const w = 4.4, h = 4.8;
  const pts = P2.roughen([[-w / 2, 0], [w / 2, 0], [w / 2, h * 0.86], [w * 0.2, h], [-w * 0.25, h * 0.92], [-w / 2, h * 0.82]], P2.rng(43), { keepBase: true });
  const paint = (P) => {
    paintBlock(P, K.stoneDark, 5, 4);
    const { box, g } = P;
    P.draw((gg) => {
      gg.fillStyle = P2.rgba(K.ink, 0.88); gg.fillRect(box.x0 + box.w * 0.16, box.y0 + box.h * 0.16, box.w * 0.68, box.h * 0.68);
      gg.strokeStyle = K.ironLight; gg.lineWidth = Math.max(2, box.w * 0.028); for (let i = 1; i < 5; i++) { const x = box.x0 + box.w * (0.16 + 0.68 * i / 5); gg.beginPath(); gg.moveTo(x, box.y0 + box.h * 0.16); gg.lineTo(x, box.y0 + box.h * 0.84); gg.stroke(); }
      gg.strokeStyle = K.iron; gg.lineWidth = Math.max(2, box.w * 0.03); gg.beginPath(); gg.moveTo(box.x0 + box.w * 0.16, box.y0 + box.h * 0.5); gg.lineTo(box.x0 + box.w * 0.84, box.y0 + box.h * 0.5); gg.stroke();
      gg.fillStyle = K.ember; gg.beginPath(); gg.arc(box.x0 + box.w * 0.5, box.y0 + box.h * 0.28, box.w * 0.035, 0, 7); gg.fill();
    });
    P.innerShade(K.ink, { alpha: 0.32, blurPx: 9 });
  };
  return { pts, paint, height: h };
}

/** Standing iron brazier with warm paper flame. */
export function brazierArt() {
  const [pts, paint] = P2.drawnPiece((g, ink) => {
    g.fillStyle = ink(K.ironDark); D.poly(g, [[-0.72, 0], [-0.44, 0.34], [-0.16, 0.38], [-0.16, 1.5], [0.16, 1.5], [0.16, 0.38], [0.44, 0.34], [0.72, 0]]);
    g.fillStyle = ink(K.iron); D.poly(g, [[-0.62, 1.5], [0.62, 1.5], [0.48, 1.92], [-0.48, 1.92]]);
    g.fillStyle = ink(K.copper, 'print'); D.rect(g, -0.56, 1.55, 1.12, 0.14, 0.04);
    g.fillStyle = ink(K.ember); D.ell(g, 0, 1.92, 0.4, 0.18);
    g.fillStyle = ink(K.flame); D.poly(g, [[-0.3, 1.92], [-0.34, 2.42], [-0.1, 2.26], [0.02, 2.85], [0.2, 2.34], [0.4, 2.5], [0.28, 1.92]]);
    g.fillStyle = ink(K.emberHot, 'print'); D.poly(g, [[-0.12, 1.94], [0.0, 2.62], [0.14, 1.94]]);
  }, { w: 2.0, h: 3.2, name: 'brazier' });
  const paint2 = (P) => { paint(P); P.glow((g) => { g.fillStyle = '#ffd9a0'; g.beginPath(); g.ellipse(0, 2.12, 0.3, 0.46, 0, 0, 7); g.fill(); }); };
  return { pts, paint: paint2, height: 2.7 };
}

/** Anvil + hammer rack. */
export function anvilArt() {
  const [pts, paint] = P2.drawnPiece((g, ink) => {
    g.fillStyle = ink(K.rust); D.rect(g, -0.55, 0, 1.1, 0.55, 0.08);
    g.fillStyle = ink(K.iron); D.rect(g, -0.3, 0.5, 0.6, 0.6, 0.05);
    g.fillStyle = ink(K.ironLight); D.poly(g, [[-1.1, 1.1], [0.8, 1.1], [1.25, 1.35], [0.65, 1.62], [-0.75, 1.62], [-0.95, 1.35]]);
    g.fillStyle = ink(sh(K.ironLight, 0.22), 'print'); D.rect(g, -0.72, 1.2, 1.38, 0.14, 0.04);
    g.strokeStyle = ink(K.copper); g.lineWidth = 0.09; g.beginPath(); g.moveTo(0.55, 1.35); g.lineTo(1.35, 2.3); g.stroke();
    g.fillStyle = ink(K.ironDark); D.rect(g, 1.12, 2.18, 0.55, 0.3, 0.04);
  }, { w: 3.4, h: 3.0, name: 'anvil' });
  return { pts, paint, height: 2.3 };
}

/** Hanging iron cage (decor / boss cage). */
export function cageArt() {
  const [pts, paint] = P2.drawnPiece((g, ink) => {
    g.strokeStyle = ink(K.iron); g.lineWidth = 0.09; g.beginPath(); g.moveTo(0, 3.7); g.lineTo(0, 2.5); g.stroke();
    g.fillStyle = ink(K.ironDark); D.ell(g, 0, 2.45, 0.92, 0.24); D.rect(g, -0.82, 2.35, 1.64, 0.16, 0.05);
    g.fillStyle = ink(P2.rgba(K.ink, 0.65)); D.rect(g, -0.75, 0.65, 1.5, 1.75, 0.06);
    g.strokeStyle = ink(K.iron); g.lineWidth = 0.08; for (let i = -3; i <= 3; i++) { const x = i * 0.22; g.beginPath(); g.moveTo(x, 0.65); g.lineTo(x, 2.4); g.stroke(); }
    g.strokeStyle = ink(K.ironLight, 'print'); g.lineWidth = 0.06; g.beginPath(); g.moveTo(-0.8, 1.15); g.lineTo(0.8, 1.15); g.moveTo(-0.8, 1.85); g.lineTo(0.8, 1.85); g.stroke();
    g.fillStyle = ink(K.ironDark); D.ell(g, 0, 0.52, 0.88, 0.2); D.rect(g, -0.85, 0.52, 1.7, 0.16, 0.05);
    g.fillStyle = ink(K.bone, 'print'); D.ell(g, -0.15, 0.58, 0.14, 0.12); D.ell(g, 0.18, 0.56, 0.12, 0.1);
  }, { w: 2.2, h: 4.0, name: 'iron cage' });
  return { pts, paint, height: 3.6 };
}

/** Glowing rune crystal cluster. */
export function runeCrystalArt() {
  const [pts, paint] = P2.drawnPiece((g, ink) => {
    g.fillStyle = ink(K.slateDark); D.poly(g, [[-0.9, 0], [-0.6, 0.34], [0.62, 0.34], [0.95, 0]]);
    g.fillStyle = ink(K.rune); D.poly(g, [[-0.55, 0.32], [-0.42, 1.7], [-0.08, 2.5], [0.18, 1.55], [0.32, 0.32]]);
    g.fillStyle = ink(K.runeHot, 'print'); D.poly(g, [[-0.4, 0.4], [-0.3, 1.58], [-0.06, 2.24], [0.02, 0.42]]);
    g.fillStyle = ink(K.rune); D.poly(g, [[0.24, 0.32], [0.5, 1.3], [0.7, 1.72], [0.8, 0.32]]);
    g.fillStyle = ink(K.water, 'print'); D.poly(g, [[-0.82, 0.32], [-0.86, 1.0], [-0.62, 1.42], [-0.5, 0.4]]);
  }, { w: 2.6, h: 3.0, name: 'rune crystal' });
  const paint2 = (P) => { paint(P); P.glow((g) => { g.fillStyle = '#c9fbff'; g.globalAlpha = 0.62; g.beginPath(); g.moveTo(-0.36, 0.42); g.lineTo(-0.28, 1.56); g.lineTo(0.0, 2.2); g.lineTo(0.04, 0.42); g.closePath(); g.fill(); }); };
  return { pts, paint: paint2, height: 2.7 };
}

/** Rune spring side-vault centrepiece (replaces Creation Stone). */
export function runeFountainArt() {
  const [pts, paint] = P2.drawnPiece((g, ink) => {
    g.fillStyle = ink(K.stoneDark); D.ell(g, 0, 0.52, 2.5, 0.55);
    g.fillStyle = ink(K.slate); D.ell(g, 0, 0.7, 2.3, 0.46);
    g.fillStyle = ink(K.waterDeep); D.ell(g, 0, 0.72, 1.85, 0.34);
    g.fillStyle = ink(K.rune, 'print'); D.ell(g, 0, 0.74, 1.38, 0.24);
    g.fillStyle = ink(K.runeHot, 'print'); D.ell(g, -0.3, 0.74, 0.6, 0.12);
    // stone rim pillars
    g.fillStyle = ink(K.slate); for (const x of [-2.0, 2.0]) { D.rect(g, x - 0.24, 0.35, 0.48, 2.0, 0.08); g.fillStyle = ink(K.slateLight, 'print'); D.rect(g, x - 0.12, 0.45, 0.16, 1.78, 0.04); g.fillStyle = ink(K.slate); }
    // central crystal
    g.fillStyle = ink(K.rune); D.poly(g, [[-0.52, 0.7], [-0.42, 2.8], [0, 3.9], [0.38, 2.7], [0.52, 0.7]]);
    g.fillStyle = ink(K.runeHot, 'print'); D.poly(g, [[-0.3, 0.8], [-0.24, 2.68], [0, 3.52], [0.05, 0.82]]);
    g.fillStyle = ink(K.water, 'print'); D.poly(g, [[0.24, 0.8], [0.34, 2.52], [0.36, 0.8]]);
    g.fillStyle = ink(K.copper, 'print'); D.rect(g, -1.5, 0.24, 3.0, 0.22, 0.06);
  }, { w: 8.0, h: 6.4, name: 'rune fountain' });
  const paint2 = (P) => { paint(P); P.glow((g) => { g.fillStyle = '#c7fbff'; g.globalAlpha = 0.72; g.beginPath(); g.moveTo(-0.26, 0.86); g.lineTo(-0.22, 2.6); g.lineTo(0, 3.35); g.lineTo(0.08, 0.86); g.closePath(); g.fill(); g.fillStyle = '#8df0f4'; g.beginPath(); g.ellipse(0, 0.74, 1.4, 0.22, 0, 0, 7); g.fill(); }); };
  return { pts, paint: paint2, height: 5.4 };
}

/** Large wooden aqueduct water wheel. */
export function waterWheelArt() {
  const [pts, paint] = P2.drawnPiece((g, ink) => {
    const cx = 0, cy = 3.0;
    g.strokeStyle = ink(K.woodDark); g.lineWidth = 0.34; g.beginPath(); g.arc(cx, cy, 2.55, 0, PI * 2); g.stroke();
    g.strokeStyle = ink(K.wood); g.lineWidth = 0.2; g.beginPath(); g.arc(cx, cy, 2.55, 0, PI * 2); g.stroke();
    g.strokeStyle = ink(K.woodDark); g.lineWidth = 0.14; for (let i = 0; i < 8; i++) { const a = i / 8 * PI * 2; g.beginPath(); g.moveTo(cx + Math.cos(a) * 0.35, cy + Math.sin(a) * 0.35); g.lineTo(cx + Math.cos(a) * 2.45, cy + Math.sin(a) * 2.45); g.stroke(); }
    g.fillStyle = ink(K.wood); for (let i = 0; i < 12; i++) { const a = i / 12 * PI * 2; const x = cx + Math.cos(a) * 2.75, y = cy + Math.sin(a) * 2.75; g.save(); g.translate(x, y); g.rotate(a + 0.2); D.rect(g, -0.2, -0.34, 0.4, 0.68, 0.04); g.fill(); g.restore(); }
    g.fillStyle = ink(K.ironDark); D.ell(g, cx, cy, 0.5, 0.5); g.fillStyle = ink(K.copper, 'print'); D.ell(g, cx, cy, 0.26, 0.26);
    // support posts
    g.fillStyle = ink(K.woodDark); D.rect(g, -3.1, 0, 0.4, 3.0, 0.06); D.rect(g, 2.7, 0, 0.4, 3.0, 0.06);
  }, { w: 7.2, h: 6.6, name: 'water wheel' });
  return { pts, paint, height: 5.6 };
}

/** Hanging bronze bell and timber gantry. */
export function hangingBellArt() {
  const [pts, paint] = P2.drawnPiece((g, ink) => {
    g.fillStyle = ink(K.woodDark); D.rect(g, -2.7, 0, 0.42, 5.2, 0.06); D.rect(g, 2.28, 0, 0.42, 5.2, 0.06); D.rect(g, -2.9, 4.9, 5.8, 0.5, 0.08);
    g.fillStyle = ink(K.copper, 'print'); D.rect(g, -2.4, 4.98, 4.8, 0.12, 0.04);
    g.strokeStyle = ink(K.iron); g.lineWidth = 0.14; g.beginPath(); g.moveTo(0, 4.9); g.lineTo(0, 4.0); g.stroke();
    g.fillStyle = ink(K.iron); D.poly(g, [[-0.42, 4.02], [-0.98, 3.95], [-1.16, 2.5], [-1.45, 1.72], [1.45, 1.72], [1.16, 2.5], [0.98, 3.95], [0.42, 4.02]]);
    g.fillStyle = ink(K.ironLight, 'print'); D.poly(g, [[-0.76, 3.82], [-0.94, 2.5], [-1.18, 1.86], [-0.52, 1.86], [-0.4, 3.7]]);
    g.fillStyle = ink(K.copper, 'print'); D.rect(g, -1.24, 2.55, 2.48, 0.16, 0.04);
    g.fillStyle = ink(K.ironDark); D.ell(g, 0, 1.55, 0.34, 0.34);
  }, { w: 6.2, h: 5.6, name: 'hanging bell' });
  return { pts, paint, height: 5.3 };
}

/** Massive abyss gate behind the boss ring. */
export function abyssGateArt() {
  const w = 9.0, h = 9.6;
  const pts = P2.roughen([[-w / 2, 0], [w / 2, 0], [w / 2, h * 0.72], [w * 0.38, h * 0.9], [w * 0.18, h * 0.86], [0, h], [-w * 0.2, h * 0.88], [-w * 0.4, h * 0.92], [-w / 2, h * 0.7]], P2.rng(51), { keepBase: true });
  const paint = (P) => {
    paintBlock(P, K.slateDark, 7, 8);
    const { box, g } = P;
    P.draw((gg) => {
      const cx = box.x0 + box.w * 0.5, bw = box.w * 0.48, top = box.y0 + box.h * 0.2, bot = box.y1;
      gg.fillStyle = K.abyss; gg.beginPath(); gg.moveTo(cx - bw / 2, bot); gg.lineTo(cx - bw / 2, top + box.h * 0.12); gg.quadraticCurveTo(cx, top - box.h * 0.04, cx + bw / 2, top + box.h * 0.12); gg.lineTo(cx + bw / 2, bot); gg.closePath(); gg.fill();
      gg.strokeStyle = K.ironDark; gg.lineWidth = box.w * 0.04; gg.stroke();
      // deep vortex swirls
      gg.strokeStyle = P2.rgba(K.rune, 0.6); gg.lineWidth = box.w * 0.012;
      for (let i = 0; i < 4; i++) { gg.beginPath(); gg.arc(cx, top + box.h * 0.42, box.w * (0.05 + i * 0.032), i * 1.2, i * 1.2 + 3.4); gg.stroke(); }
      gg.fillStyle = P2.rgba(K.red, 0.78); gg.beginPath(); gg.arc(cx, top + box.h * 0.42, box.w * 0.035, 0, 7); gg.fill();
      // chains across arch
      gg.strokeStyle = K.iron; gg.lineWidth = box.w * 0.02;
      for (let i = 0; i < 12; i++) { const x = box.x0 + box.w * (0.08 + i * 0.075); gg.beginPath(); gg.arc(x, box.y0 + box.h * 0.11 + Math.sin(i * 0.6) * box.h * 0.03, box.w * 0.022, 0, 7); gg.stroke(); }
      // pillars runes
      gg.fillStyle = K.rune; for (const x of [box.x0 + box.w * 0.12, box.x1 - box.w * 0.12]) for (let i = 0; i < 4; i++) { gg.beginPath(); gg.arc(x, box.y0 + box.h * (0.3 + i * 0.14), box.w * 0.014, 0, 7); gg.fill(); }
    });
    P.innerShade(K.ink, { alpha: 0.4, blurPx: 14 });
  };
  const paint2 = (P) => { paint(P); P.glow((g) => { const { box } = P; const cx = box.x0 + box.w * 0.5, top = box.y0 + box.h * 0.2; g.fillStyle = '#8ff2f6'; g.globalAlpha = 0.55; g.beginPath(); g.arc(cx, top + box.h * 0.42, box.w * 0.12, 0, 7); g.fill(); }); };
  return { pts, paint: paint2, height: 9.4 };
}

/** Dark chain spike used for the boss's ground-spike attack. */
export function chainSpikeArt() {
  const [pts, paint] = P2.drawnPiece((g, ink) => {
    g.fillStyle = ink(K.ironDark); D.poly(g, [[-0.72, 0], [-0.28, 1.44], [0, 2.95], [0.22, 1.6], [0.76, 0]]);
    D.poly(g, [[-0.38, 0.2], [-0.86, 0.9], [-0.46, 0.72]]); D.poly(g, [[0.36, 0.2], [0.9, 1.02], [0.5, 0.78]]);
    g.fillStyle = ink(K.ironLight, 'print'); D.poly(g, [[-0.26, 0.2], [-0.08, 1.4], [0, 2.5], [0.04, 1.2], [-0.04, 0.2]]);
    g.fillStyle = ink(K.red, 'print'); D.ell(g, 0.08, 0.62, 0.12, 0.18);
  }, { w: 2.0, h: 3.0, name: 'chain spike' });
  return { pts, paint, height: 3.0 };
}

/** Iron cage projectile for boss bomb skill. */
export function cageBombArt() {
  const [pts, paint] = P2.drawnPiece((g, ink) => {
    g.strokeStyle = ink(K.iron); g.lineWidth = 0.08; g.beginPath(); g.moveTo(0, 1.5); g.lineTo(0, 1.0); g.stroke();
    g.fillStyle = ink(P2.rgba(K.ink, 0.7)); D.rect(g, -0.42, 0.1, 0.84, 0.9, 0.06);
    g.strokeStyle = ink(K.ironDark); g.lineWidth = 0.08; for (const x of [-0.42, -0.14, 0.14, 0.42]) { g.beginPath(); g.moveTo(x, 0.1); g.lineTo(x, 1.0); g.stroke(); }
    g.fillStyle = ink(K.ironDark); D.rect(g, -0.5, 0.82, 1.0, 0.16, 0.04); D.rect(g, -0.5, 0.02, 1.0, 0.16, 0.04);
    g.fillStyle = ink(K.ember, 'print'); D.ell(g, 0, 1.52, 0.12, 0.12);
  }, { w: 1.4, h: 1.8, name: 'iron cage' });
  return { pts, paint, height: 1.8 };
}

/** Boss: Abyss Warden · Morok — iron-chained jailer golem (replaces Tree King card). */
export function abyssWardenArt() {
  const [pts, paint] = P2.drawnPiece((g, ink) => {
    const iron = K.iron, il = K.ironLight, id = K.ironDark, cu = K.copper, em = K.ember, ru = K.rune;
    // huge chained feet and cloak base
    g.fillStyle = ink(id); D.poly(g, [[-4.6, 0], [-2.5, 1.1], [-2.0, 3.0], [2.0, 3.0], [2.6, 1.1], [4.8, 0]]);
    g.fillStyle = ink(iron); D.poly(g, [[-3.4, 1.2], [-3.8, 4.4], [-2.6, 8.2], [2.6, 8.2], [3.8, 4.4], [3.4, 1.2]]);
    g.fillStyle = ink(il, 'print'); D.poly(g, [[-2.4, 1.6], [-2.8, 4.4], [-2.1, 7.7], [-1.2, 7.7], [-1.9, 4.4], [-1.5, 1.6]]);
    // chest furnace
    g.fillStyle = ink(K.abyss); D.ell(g, 0, 5.9, 1.85, 1.9);
    g.fillStyle = ink(cu); g.beginPath(); g.arc(0, 5.9, 2.05, 0.2, 2.94, false); g.lineTo(0, 5.9); g.closePath(); g.fill();
    g.fillStyle = ink(em); D.ell(g, 0, 5.9, 1.25, 1.25);
    g.fillStyle = ink(K.emberHot, 'print'); D.ell(g, 0, 5.9, 0.65, 0.72);
    g.strokeStyle = ink(id); g.lineWidth = 0.2; for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(-1.3, 5.2 + i * 0.7); g.lineTo(1.3, 5.2 + i * 0.7); g.stroke(); }
    // shoulder pauldrons + chains
    g.fillStyle = ink(id); D.ell(g, -2.7, 8.8, 1.45, 0.9, 0.2); D.ell(g, 2.7, 8.8, 1.45, 0.9, -0.2);
    g.fillStyle = ink(cu, 'print'); D.ell(g, -2.8, 9.15, 0.75, 0.38, 0.2); D.ell(g, 2.8, 9.15, 0.75, 0.38, -0.2);
    g.strokeStyle = ink(il); g.lineWidth = 0.16; for (let i = 0; i < 6; i++) { g.beginPath(); g.arc(-3.2 - i * 0.35, 7.8 - Math.sin(i * 0.7) * 0.3, 0.16, 0, 7); g.stroke(); g.beginPath(); g.arc(3.2 + i * 0.35, 7.8 - Math.sin(i * 0.7) * 0.3, 0.16, 0, 7); g.stroke(); }
    // left arm: massive chain hook
    g.fillStyle = ink(iron); D.poly(g, [[-3.1, 8.1], [-5.4, 7.0], [-6.5, 5.0], [-5.6, 4.9], [-4.7, 6.2], [-2.9, 6.9]]);
    g.fillStyle = ink(cu, 'print'); D.poly(g, [[-5.1, 6.7], [-6.2, 5.2], [-5.7, 5.0], [-4.6, 6.3]]);
    g.strokeStyle = ink(il); g.lineWidth = 0.26; g.beginPath(); g.arc(-6.9, 4.5, 0.72, -0.6, 2.6); g.stroke();
    g.strokeStyle = ink(id); g.lineWidth = 0.12; g.beginPath(); g.arc(-6.9, 4.5, 0.72, -0.6, 2.6); g.stroke();
    // right arm: iron gavel / bell hammer
    g.fillStyle = ink(iron); D.poly(g, [[3.1, 8.1], [5.2, 7.5], [5.6, 6.2], [3.1, 6.7]]);
    g.fillStyle = ink(cu); D.rect(g, 5.0, 4.6, 0.46, 3.4, 0.08);
    g.fillStyle = ink(iron); D.poly(g, [[4.3, 5.2], [7.6, 5.0], [8.0, 6.4], [4.1, 6.8]]);
    g.fillStyle = ink(il, 'print'); D.poly(g, [[4.5, 5.35], [7.3, 5.2], [7.5, 5.8], [4.4, 6.0]]);
    g.fillStyle = ink(ru, 'print'); D.rect(g, 7.1, 5.4, 0.26, 0.7, 0.04);
    // head: horned iron mask
    g.fillStyle = ink(id); D.ell(g, 0, 9.0, 2.2, 1.95);
    g.fillStyle = ink(iron, 'print'); D.poly(g, [[-1.7, 9.6], [-2.5, 11.2], [-1.2, 10.0]]); D.poly(g, [[1.7, 9.6], [2.5, 11.2], [1.2, 10.0]]);
    g.fillStyle = ink(cu); D.poly(g, [[-1.4, 7.8], [0, 7.4], [1.4, 7.8], [1.0, 6.7], [0, 6.4], [-1.0, 6.7]]);
    g.fillStyle = ink(K.abyss); D.poly(g, [[-1.3, 9.3], [-0.25, 8.95], [-0.32, 9.4], [-1.15, 9.65]]); D.poly(g, [[1.3, 9.3], [0.25, 8.95], [0.32, 9.4], [1.15, 9.65]]);
    g.fillStyle = ink(em); D.ell(g, -0.72, 9.28, 0.27, 0.2, 0.12); D.ell(g, 0.72, 9.28, 0.27, 0.2, -0.12);
    g.fillStyle = ink(K.emberHot, 'print'); D.ell(g, 0, 8.75, 0.14, 0.18);
    // crown chains
    g.strokeStyle = ink(il); g.lineWidth = 0.12; for (let i = 0; i < 5; i++) { g.beginPath(); g.arc(-0.8 + i * 0.4, 10.9 + Math.sin(i * 0.8) * 0.2, 0.12, 0, 7); g.stroke(); }
  }, { w: 16.2, h: 14.6, name: 'abyss warden' });
  const paint2 = (P) => {
    paint(P);
    P.glow((g) => {
      g.fillStyle = '#ffd08a';
      g.beginPath(); g.ellipse(-0.72, 9.28, 0.25, 0.18, 0.12, 0, 7); g.fill();
      g.beginPath(); g.ellipse(0.72, 9.28, 0.25, 0.18, -0.12, 0, 7); g.fill();
      g.fillStyle = '#ffb45c'; g.beginPath(); g.arc(0, 5.9, 0.7, 0, 7); g.fill();
      g.fillStyle = '#aef7fa'; g.fillRect(7.12, 5.45, 0.2, 0.6);
    });
  };
  return { pts, paint: paint2, height: 13.8 };
}
