// src/hero.js — SR-7 as a folded paper model: white enamel shell, dark visor, cyan core, floating cube hands, back-swept
// antenna, hover jet. Every part is a T of two cards (frontal + profile wholly behind it), limbs sit beside the body so
// nothing ever cuts through anything; the whole model yaws to face the way he walks.
import * as P2 from '../lib/paperkit-2d.js';
import { makeCard } from '../lib/paperkit-3d.js';
import { C, paintHeroBody, paintHeroBodySide, paintHeroHead, paintHeroHand, paintHeroHandSide, paintHeroThruster } from './art.js';

const D = P2.draw2;
const sh = P2.shade;

export function buildHero(H) {
  const THREE = H.THREE;
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body);
  const PROFILE = -Math.PI / 2;
  const T = 0.05, GAP = 0.032, SIDE = 0.035;
  const card = ([pts, paint], seed, { x = 0, y = 0, z = 0, ry = 0, parent = body, back = 'mirror', name = '', cut = null } = {}) => {
    const m = makeCard(pts, { paint, paper: H.paper, thickness: T, edgeWidth: 0.045, pxPerUnit: 64, seed, back, folds: [], geomPts: cut });
    m.position.set(x, y, z); m.rotation.y = ry; m.name = name; parent.add(m); return m;
  };
  const ext = ([pts]) => pts.reduce((e, [x, y]) => ({ x0: Math.min(e.x0, x), x1: Math.max(e.x1, x), y0: Math.min(e.y0, y), y1: Math.max(e.y1, y) }), { x0: Infinity, x1: -Infinity, y0: Infinity, y1: -Infinity });
  const behind = (piece, z0) => z0 - T / 2 - GAP - ext(piece).x1;

  const Z = { head: 0.10, chest: 0.17, body: 0, hand: 0.03, flame: -0.18 };
  // --- torso
  const bodyFront = P2.drawnPiece((gg, ink) => {
    gg.fillStyle = ink(C.white); D.rect(gg, -0.56, 0, 1.12, 1.4, 0.25);
    gg.fillStyle = ink(C.graphite); D.rect(gg, -0.58, 0, 1.16, 0.23, 0.1);
    gg.fillStyle = ink(C.graphite, 'print'); D.rect(gg, -0.42, 0.28, 0.84, 0.055, 0.02); D.rect(gg, -0.42, 0.38, 0.84, 0.055, 0.02);
    gg.fillStyle = ink(C.gold, 'print'); D.ell(gg, -0.38, 1.1, 0.055, 0.055); D.ell(gg, 0.38, 1.1, 0.055, 0.055);
    gg.fillStyle = ink(C.whiteShade, 'print'); D.rect(gg, -0.48, 0.82, 0.96, 0.06, 0.03);
  }, { w: 1.18, h: 1.42, name: 'body front' });
  card(bodyFront, 301, { y: 0.88, z: Z.body, name: 'body front' });
  const bodySide = P2.drawnPiece((gg, ink) => {
    gg.fillStyle = ink(C.whiteShade); D.rect(gg, -0.29, 0, 0.58, 1.34, 0.17);
    gg.fillStyle = ink(C.graphite); D.rect(gg, -0.3, 0, 0.6, 0.23, 0.1);
    gg.fillStyle = ink(C.graphite, 'print'); D.rect(gg, -0.15, 0.46, 0.3, 0.22, 0.07);
    gg.fillStyle = ink(C.cyan, 'print'); D.rect(gg, -0.07, 0.51, 0.14, 0.12, 0.03);
    gg.fillStyle = ink(C.white, 'print'); D.rect(gg, -0.23, 0.94, 0.46, 0.07, 0.03);
  }, { w: 0.68, h: 1.38, name: 'body side' });
  const bodySideZ = behind(bodySide, Z.body);
  card(bodySide, 302, { y: 0.91, z: bodySideZ, ry: PROFILE, name: 'body side' });
  const bodyDepthBack = bodySideZ + ext(bodySide).x0;   // backmost z of the torso profile

  // chest core: its own card floating a layer in front of the torso
  const corePts = P2.shape.roundedRect(0.42, 0.42, 0.14);
  const corePaint = (P) => {
    const { box, g: gg } = P;
    P.gradient(sh(C.cyan, 0.15), sh(C.cyan, -0.18), 0.45); P.felt(0.5);
    P.layer(P2.shape.roundedRect(0.26, 0.26, 0.09).map(([x, y]) => [x, y + 0.08]), C.cyanHot, { lip: 0.8, rim: 0.6 });
    P.draw((g2) => { const gr = g2.createRadialGradient(0, 0.21, 0, 0, 0.21, 0.15); gr.addColorStop(0, 'rgba(255,255,255,0.95)'); gr.addColorStop(1, 'rgba(184,242,244,0)'); g2.fillStyle = gr; g2.beginPath(); g2.arc(0, 0.21, 0.15, 0, Math.PI * 2); g2.fill(); });
    P.glow((g2) => { g2.fillStyle = '#eaffff'; g2.beginPath(); g2.arc(0, 0.21, 0.12, 0, 7); g2.fill(); });
    P.innerShade(C.graphite, { alpha: 0.25, blurPx: 5 });
  };
  card([corePts, corePaint], 303, { y: 1.43, z: Z.chest, name: 'chest core' });

  // back thruster pack, wholly behind the torso profile
  const thrPts = P2.shape.roundedRect(0.66, 0.7, 0.16);
  const thrPaint = (P) => {
    const { box, g: gg } = P;
    P.gradient(sh(C.graphite, 0.12), sh(C.graphite, -0.18), 0.5); P.felt(0.8);
    P.layer(P2.shape.roundedRect(0.46, 0.44, 0.12).map(([x, y]) => [x, y + 0.14]), sh(C.graphite, 0.18), { lip: 0.7, rim: 0.5 });
    P.layer((g2) => { g2.beginPath(); g2.ellipse(-0.16, 0.23, 0.085, 0.065, 0, 0, 7); g2.ellipse(0.16, 0.23, 0.085, 0.065, 0, 0, 7); g2.fill(); }, C.cyan, { lip: 0.8 });
    P.draw((g2) => { g2.fillStyle = P2.rgba(C.gold, 0.8); g2.beginPath(); g2.arc(-0.25, 0.56, 0.04, 0, 7); g2.arc(0.25, 0.56, 0.04, 0, 7); g2.fill(); });
    P.glow((g2) => { g2.fillStyle = '#d9fbff'; g2.beginPath(); g2.ellipse(-0.16, 0.23, 0.06, 0.045, 0, 0, 7); g2.ellipse(0.16, 0.23, 0.06, 0.045, 0, 0, 7); g2.fill(); });
  };
  const thrZ = bodyDepthBack - GAP - T / 2;
  card([thrPts, thrPaint], 304, { y: 1.26, z: thrZ, name: 'thruster pack' });

  // hover flame, a folded card under the body (a separate layer, never cutting the torso)
  const [flamePts, flameBase] = P2.drawnPiece((gg, ink) => {
    gg.fillStyle = ink(C.cyan); D.poly(gg, [[-0.28, 0.06], [-0.2, 0.44], [-0.02, 0.92], [0.14, 0.44], [0.26, 0.06]]);
    gg.fillStyle = ink(C.cyanHot); D.poly(gg, [[-0.12, 0.08], [-0.04, 0.42], [0.04, 0.7], [0.12, 0.38], [0.16, 0.08]]);
    gg.fillStyle = ink(C.white); D.ell(gg, 0, 0.14, 0.2, 0.12);
  }, { w: 0.7, h: 1.0, name: 'hover flame' });
  const flamePaint = (P) => {
    flameBase(P);
    P.glow((g2) => { g2.fillStyle = '#dffdff'; g2.fillRect(-0.16, 0.12, 0.32, 0.36); });
    P.marks('dot', { color: '#ffffff', alpha: 0.35, size: 0.04, density: 0.4 });
  };
  card([flamePts, flamePaint], 305, { y: -0.10, z: Z.flame, name: 'hover flame' });

  // --- head: frontal card (visor eyes), profile card with the back-swept antenna wholly behind
  const headFront = P2.drawnPiece((gg, ink) => {
    gg.fillStyle = ink(C.white); D.ell(gg, 0, 0.47, 0.49, 0.47);
    gg.fillStyle = ink(C.whiteShade); D.ell(gg, -0.06, 0.62, 0.34, 0.26);
    gg.fillStyle = ink(C.graphite); D.ell(gg, -0.47, 0.47, 0.075, 0.2); D.ell(gg, 0.47, 0.47, 0.075, 0.2);
    gg.fillStyle = ink(C.visor); D.rect(gg, -0.41, 0.42, 0.82, 0.31, 0.14);
    gg.fillStyle = ink(C.cyan, 'print'); D.ell(gg, -0.21, 0.58, 0.075, 0.052, 0); D.ell(gg, 0.21, 0.58, 0.075, 0.052, 0);
    gg.fillStyle = ink(C.gold, 'print'); D.ell(gg, 0.3, 0.82, 0.045, 0.045);
    gg.fillStyle = ink(C.graphite, 'print'); D.rect(gg, -0.2, 0.18, 0.4, 0.05, 0.02);
  }, { w: 1.16, h: 1.0, name: 'head front' });
  const headPaint = (P) => {
    headFront[1](P);
    P.glow((g2) => { g2.fillStyle = '#eaffff'; g2.beginPath(); g2.ellipse(-0.21, 0.58, 0.062, 0.04, 0, 0, 7); g2.ellipse(0.21, 0.58, 0.062, 0.04, 0, 0, 7); g2.fill(); });
  };
  card([headFront[0], headPaint], 306, { y: 2.48, z: Z.head, name: 'head front' });
  const headSide = P2.drawnPiece((gg, ink) => {
    gg.fillStyle = ink(C.graphite); D.poly(gg, [[-0.18, 0.82], [-0.5, 1.2], [-0.38, 1.24], [-0.08, 0.9]]);
    gg.fillStyle = ink(C.cyan, 'print'); D.ell(gg, -0.52, 1.25, 0.07, 0.07);
    gg.fillStyle = ink(C.whiteShade); D.ell(gg, 0, 0.54, 0.36, 0.44);
    gg.fillStyle = ink(C.white, 'print'); D.ell(gg, -0.08, 0.7, 0.22, 0.18);
    gg.fillStyle = ink(C.visor); D.rect(gg, 0.1, 0.48, 0.25, 0.2, 0.07);
    gg.fillStyle = ink(C.cyan, 'print'); D.ell(gg, 0.32, 0.58, 0.04, 0.04);
    gg.fillStyle = ink(C.graphite); D.ell(gg, -0.04, 0.54, 0.06, 0.19);
  }, { w: 1.28, h: 1.36, name: 'head side' });
  const headPaint2 = (P) => {
    headSide[1](P);
    P.glow((g2) => { g2.fillStyle = '#b8f2f4'; g2.beginPath(); g2.arc(-0.52, 1.25, 0.055, 0, 7); g2.arc(0.32, 0.58, 0.032, 0, 7); g2.fill(); });
  };
  const headSideZ = behind(headSide, Z.head);
  card([headSide[0], headPaint2], 307, { y: 2.48, z: headSideZ, ry: PROFILE, name: 'head side' });

  // --- floating cube hands, pivots out beside the torso so their swing never crosses it
  const handFront = P2.drawnPiece((gg, ink) => {
    gg.fillStyle = ink(C.white); D.rect(gg, -0.31, 0, 0.62, 0.62, 0.17);
    gg.fillStyle = ink(C.whiteShade); D.rect(gg, -0.27, 0.42, 0.54, 0.12, 0.06);
    gg.fillStyle = ink(C.graphite); D.rect(gg, -0.24, 0.12, 0.48, 0.18, 0.07);
    gg.fillStyle = ink(C.cyan, 'print'); D.rect(gg, -0.17, 0.16, 0.34, 0.055, 0.02);
    gg.fillStyle = ink(C.gold, 'print'); D.ell(gg, 0, 0.4, 0.045, 0.045);
  }, { w: 0.68, h: 0.68, name: 'hand front' });
  const handSide = P2.drawnPiece((gg, ink) => {
    gg.fillStyle = ink(C.whiteShade); D.rect(gg, -0.23, 0, 0.46, 0.58, 0.15);
    gg.fillStyle = ink(C.graphite); D.rect(gg, -0.18, 0.1, 0.36, 0.16, 0.06);
    gg.fillStyle = ink(C.cyan, 'print'); D.rect(gg, -0.12, 0.14, 0.24, 0.05, 0.02);
  }, { w: 0.55, h: 0.64, name: 'hand side' });
  const handX = 0.59 + 0.32 + SIDE + 0.055;
  const hands = [-handX, handX].map((x, i) => {
    const sh2 = new THREE.Group(); sh2.position.set(x, 1.93, Z.hand); body.add(sh2);
    card(handFront, 320 + i, { y: -0.32, parent: sh2, name: `hand ${i}` });
    card(handSide, 330 + i, { y: -0.31, z: behind(handSide, 0), ry: PROFILE, parent: sh2, name: `hand ${i} side` });
    return sh2;
  });

  // hard-light paper saber: an emitter hilt + crossed glowing blade cards, hidden until SR-7 swings
  const saber = new THREE.Group(); saber.position.set(0, -0.02, 0.17); saber.visible = false; hands[1].add(saber);
  const hiltPts = P2.shape.roundedRect(0.2, 0.44, 0.06);
  const hiltPaint = (P) => {
    const { box, g: gg } = P;
    P.gradient(sh(C.graphite, 0.18), sh(C.graphite, -0.2), 0.5); P.felt(0.7);
    P.layer((g2) => g2.fillRect(box.x0 - 0.01, box.y0 + box.h * 0.34, box.w + 0.02, box.h * 0.16), C.gold, { lip: 0.7 });
    P.draw((g2) => { g2.fillStyle = C.cyan; g2.fillRect(box.x0 + box.w * 0.26, box.y0 + box.h * 0.78, box.w * 0.48, box.h * 0.14); });
    P.glow((g2) => { g2.fillStyle = '#d9fbff'; g2.fillRect(box.x0 + box.w * 0.3, box.y0 + box.h * 0.8, box.w * 0.4, box.h * 0.09); });
  };
  const hiltMesh = card([hiltPts, hiltPaint], 360, { y: -0.14, z: 0.0, parent: saber, name: 'saber hilt' }); hiltMesh.visible = false;
  const saberMeshes = [hiltMesh];
  const bladePts = [[-0.115, 0], [0.115, 0], [0.115, 2.36], [0.095, 2.56], [0.05, 2.7], [0, 2.76], [-0.05, 2.7], [-0.095, 2.56], [-0.115, 2.36]];
  const bladePaint = (P) => {
    const { box } = P;
    P.gradient(C.cyan, C.cyanHot, 0.35); P.felt(0.5);
    P.layer([[-0.06, 0.1], [0.06, 0.1], [0.06, 2.3], [0.035, 2.5], [0, 2.58], [-0.035, 2.5], [-0.06, 2.3]], '#f4ffff', { lip: 0.8, rim: 0.5, shadow: 0.4 });
    P.glow((g2) => {
      g2.fillStyle = '#ffffff';
      g2.beginPath(); g2.moveTo(-0.085, 0.06); g2.lineTo(0.085, 0.06); g2.lineTo(0.085, 2.34); g2.lineTo(0.06, 2.54); g2.lineTo(0, 2.68); g2.lineTo(-0.06, 2.54); g2.lineTo(-0.085, 2.34); g2.closePath(); g2.fill();
    });
  };
  for (let k = 0; k < 2; k++) {
    const b = makeCard(bladePts, { paint: bladePaint, paper: H.paper, thickness: 0.03, edgeWidth: 0.028, pxPerUnit: 64, seed: 370 + k, back: 'mirror', folds: [], glowColor: '#8ff4ff', glow: 2.2 });
    b.position.y = 0.2; b.rotation.y = k * Math.PI / 2; b.userData.setGlow?.(1.75); b.name = `saber blade ${k}`; b.visible = false; saber.add(b); saberMeshes.push(b);
  }
  // soft cyan glow sleeve around the blade (paper-cut light, not a real light): a slightly larger translucent card
  const auraPts = [[-0.19, 0], [0.19, 0], [0.19, 2.36], [0.15, 2.6], [0, 2.86], [-0.15, 2.6], [-0.19, 2.36]];
  const auraPaint = (P) => {
    P.gradient('#bdf8ff', C.cyan, 0.4); P.felt(0.3);
    P.glow((g2) => { const gr = g2.createLinearGradient(0, 0, 0, 2.86); gr.addColorStop(0, 'rgba(160,245,255,0.9)'); gr.addColorStop(0.8, 'rgba(120,235,255,0.7)'); gr.addColorStop(1, 'rgba(160,245,255,0)'); g2.fillStyle = gr; g2.fillRect(-0.2, 0, 0.4, 2.86); });
  };
  const aura = makeCard(auraPts, { paint: auraPaint, paper: H.paper, thickness: 0.02, edgeWidth: 0.02, pxPerUnit: 48, seed: 373, back: 'mirror', folds: [], glowColor: '#9ff7ff', glow: 1.5 });
  aura.position.y = 0.2; aura.scale.set(1.55, 1.1, 1); aura.userData.setGlow?.(1.25); aura.name = 'saber aura'; aura.visible = false; saber.add(aura); saberMeshes.push(aura);
  const setSaberVisible = (on) => { saber.visible = on; for (const m of saberMeshes) m.visible = on; };

  // stride: the hands lag and swing a little with distance walked, the body barely bobs (toy hover, calm)
  const stepLen = 1.1;
  g.userData.stride = (walked, gait) => {
    const ph = walked / stepLen * Math.PI;
    hands[0].rotation.x = Math.sin(ph) * 0.17 * gait;
    hands[1].rotation.x = -Math.sin(ph) * 0.17 * gait;
    body.position.y = Math.abs(Math.sin(ph)) * 0.035 * gait;
  };
  // lightsaber swing pose: p 0..1 over the swing; p < 0 resets to the neutral stance
  const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  g.userData.swing = (p) => {
    if (p < 0) {
      body.rotation.y = 0; hands[0].rotation.z = 0; hands[1].rotation.z = 0; hands[1].rotation.y = 0; setSaberVisible(false); return;
    }
    const e = sm(0.04, 0.58, p), back = sm(0.64, 0.98, p);
    body.rotation.y = (0.58 - 1.4 * e) * (1 - back);
    hands[1].rotation.x = (-0.22 - 0.35 * Math.sin(e * Math.PI)) * (1 - back * 0.65);
    hands[1].rotation.z = (-0.35 + 0.85 * e) * (1 - back);
    hands[1].rotation.y = (0.7 - 1.5 * e) * (1 - back);
    hands[0].rotation.x = (0.25 * e) * (1 - back);
    hands[0].rotation.z = (0.28 * e) * (1 - back);
    body.position.y = 0.03 * Math.sin(e * Math.PI);
    setSaberVisible(p < 0.97);
    saber.rotation.x = 0.72 + 0.25 * Math.sin(e * Math.PI);
    saber.rotation.z = -0.42 + 0.95 * e;
  };
  return g;
}
