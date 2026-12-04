import React, { useCallback, useEffect, useRef, useState } from 'react';
import { soundEngine } from '../../engine/soundEngine';
import { CameraRig } from '../cameraRig';
import { drawFourPointStar } from '../particleEngine';
import type { RevealStageProps } from '../types';
import {
  clamp01,
  drawConvergingCardFrame,
  easeInOutSine,
  easeOutCubic,
  lerp,
  smoothstep,
  syncHighDpiCanvas,
  UrExtractionOverlay,
  UrSkipButton,
  UrTriumphView,
} from './shared/UrCinematicShell';

type PlatoBeat = 'extract' | 'breach' | 'act1' | 'act2' | 'act3' | 'act4' | 'triumph';

// Wall-clock synced timeline (~8.20s, aligned tightly to Plato cave-to-Lydian-sun audio cues)
const T_BREACH = 0.78;
const T_ACT1 = 1.45; // 洞穴火影：地下暗穴摇曳火光 + 洞壁诡谲拉长的器物与万物虚影 + 火星缓升
const T_ACT2 = 3.05; // 走出洞穴：真实多层岩壁视差后退，镜头向上冲出洞口沐浴爱琴海晴空 + 五大正多面体 3D 浮现
const T_ACT3 = 4.90; // 理念苍穹：五大柏拉图立体围绕至善太阳呈神圣五芒对称，金蓝光丝织就卡框
const T_ACT4 = 6.40; // 永恒太阳：纯净天蓝金辉理念破晓展开 + 铭文先现
const T_CARD_EMERGE = 6.60; // 卡牌自纯白金辉中庄严浮现
const T_TRIUMPH = 8.20; // 进入静谧博物馆鉴赏态，光尘落定后彻底停止 rAF

interface Vec3 {
  x: number;
  y: number;
  z: number;
}

interface Vec2 {
  x: number;
  y: number;
}

interface PlatonicSolidMesh {
  id: 'dodecahedron' | 'tetrahedron' | 'octahedron' | 'cube' | 'icosahedron';
  vertices: Vec3[];
  edges: [number, number][];
}

interface CaveEmber {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  phase: number;
}

interface IdealMote {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  age: number;
  maxAge: number;
  rot: number;
  rotVel: number;
  kind: 'diamond' | 'star';
}

function normalizeVec3(v: Vec3): Vec3 {
  const len = Math.hypot(v.x, v.y, v.z) || 1;
  return { x: v.x / len, y: v.y / len, z: v.z / len };
}

function buildEdgesByMinDist(rawVerts: Vec3[], tolerance = 0.06): [number, number][] {
  let minD = Infinity;
  for (let i = 0; i < rawVerts.length; i++) {
    for (let j = i + 1; j < rawVerts.length; j++) {
      const d = Math.hypot(
        rawVerts[i].x - rawVerts[j].x,
        rawVerts[i].y - rawVerts[j].y,
        rawVerts[i].z - rawVerts[j].z
      );
      if (d > 1e-4 && d < minD) minD = d;
    }
  }
  const edges: [number, number][] = [];
  const limit = minD + tolerance;
  for (let i = 0; i < rawVerts.length; i++) {
    for (let j = i + 1; j < rawVerts.length; j++) {
      const d = Math.hypot(
        rawVerts[i].x - rawVerts[j].x,
        rawVerts[i].y - rawVerts[j].y,
        rawVerts[i].z - rawVerts[j].z
      );
      if (d <= limit) edges.push([i, j]);
    }
  }
  return edges;
}

/**
 * Compute exact mathematical unit-sphere vertices & edges for ALL FIVE Platonic Solids once at load:
 * Tetrahedron (4v/6e), Cube (8v/12e), Octahedron (6v/12e), Icosahedron (12v/30e), Dodecahedron (20v/30e).
 */
function createFivePlatonicSolids(): PlatonicSolidMesh[] {
  const phi = (1 + Math.sqrt(5)) / 2;
  const invPhi = 1 / phi;

  // 1. Dodecahedron (20 vertices, 30 edges) — Crown / Aether
  const dodecaRaw: Vec3[] = [];
  for (const sx of [-1, 1]) {
    for (const sy of [-1, 1]) {
      for (const sz of [-1, 1]) {
        dodecaRaw.push({ x: sx, y: sy, z: sz });
      }
    }
  }
  for (const s1 of [-1, 1]) {
    for (const s2 of [-1, 1]) {
      dodecaRaw.push({ x: 0, y: s1 * invPhi, z: s2 * phi });
      dodecaRaw.push({ x: s1 * invPhi, y: s2 * phi, z: 0 });
      dodecaRaw.push({ x: s1 * phi, y: 0, z: s2 * invPhi });
    }
  }

  // 2. Tetrahedron (4 vertices, 6 edges) — Fire
  const tetraRaw: Vec3[] = [
    { x: 1, y: 1, z: 1 },
    { x: 1, y: -1, z: -1 },
    { x: -1, y: 1, z: -1 },
    { x: -1, y: -1, z: 1 },
  ];

  // 3. Octahedron (6 vertices, 12 edges) — Air
  const octaRaw: Vec3[] = [
    { x: 1, y: 0, z: 0 },
    { x: -1, y: 0, z: 0 },
    { x: 0, y: 1, z: 0 },
    { x: 0, y: -1, z: 0 },
    { x: 0, y: 0, z: 1 },
    { x: 0, y: 0, z: -1 },
  ];

  // 4. Cube / Hexahedron (8 vertices, 12 edges) — Earth
  const cubeRaw: Vec3[] = [];
  for (const sx of [-1, 1]) {
    for (const sy of [-1, 1]) {
      for (const sz of [-1, 1]) {
        cubeRaw.push({ x: sx, y: sy, z: sz });
      }
    }
  }

  // 5. Icosahedron (12 vertices, 30 edges) — Water
  const icosaRaw: Vec3[] = [];
  for (const s1 of [-1, 1]) {
    for (const s2 of [-1, 1]) {
      icosaRaw.push({ x: 0, y: s1, z: s2 * phi });
      icosaRaw.push({ x: s1, y: s2 * phi, z: 0 });
      icosaRaw.push({ x: s1 * phi, y: 0, z: s2 });
    }
  }

  return [
    { id: 'dodecahedron', vertices: dodecaRaw.map(normalizeVec3), edges: buildEdgesByMinDist(dodecaRaw) },
    { id: 'tetrahedron', vertices: tetraRaw.map(normalizeVec3), edges: buildEdgesByMinDist(tetraRaw) },
    { id: 'octahedron', vertices: octaRaw.map(normalizeVec3), edges: buildEdgesByMinDist(octaRaw) },
    { id: 'cube', vertices: cubeRaw.map(normalizeVec3), edges: buildEdgesByMinDist(cubeRaw) },
    { id: 'icosahedron', vertices: icosaRaw.map(normalizeVec3), edges: buildEdgesByMinDist(icosaRaw) },
  ];
}

const PLATONIC_SOLIDS: PlatonicSolidMesh[] = createFivePlatonicSolids();

/** Andrew's monotone chain 2D convex hull for crystalline backlit polyhedron silhouette */
function convexHull2D(points: Vec2[]): Vec2[] {
  if (points.length <= 3) return points;
  const sorted = [...points].sort((a, b) => (a.x === b.x ? a.y - b.y : a.x - b.x));
  const cross = (o: Vec2, a: Vec2, b: Vec2) => (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x);
  const lower: Vec2[] = [];
  for (const p of sorted) {
    while (lower.length >= 2 && cross(lower[lower.length - 2], lower[lower.length - 1], p) <= 0) {
      lower.pop();
    }
    lower.push(p);
  }
  const upper: Vec2[] = [];
  for (let i = sorted.length - 1; i >= 0; i--) {
    const p = sorted[i];
    while (upper.length >= 2 && cross(upper[upper.length - 2], upper[upper.length - 1], p) <= 0) {
      upper.pop();
    }
    upper.push(p);
  }
  upper.pop();
  lower.pop();
  return lower.concat(upper);
}

/**
 * Render a single mathematically projected 3D Platonic Solid with translucent crystalline body,
 * depth-sorted back/front wireframe edges, and sunlit vertex stars.
 * Returns projected 2D vertices so Act 3 can cast luminous convergence rays straight from vertices!
 */
function drawPlatonicSolid3D(
  ctx: CanvasRenderingContext2D,
  mesh: PlatonicSolidMesh,
  cx: number,
  cy: number,
  radius: number,
  rx: number,
  ry: number,
  rz: number,
  alpha: number
): Vec2[] {
  if (alpha <= 0.01 || radius <= 2) return [];

  const cosX = Math.cos(rx);
  const sinX = Math.sin(rx);
  const cosY = Math.cos(ry);
  const sinY = Math.sin(ry);
  const cosZ = Math.cos(rz);
  const sinZ = Math.sin(rz);

  const projected: { x: number; y: number; z: number }[] = mesh.vertices.map((v) => {
    // Rotate X -> Y -> Z
    const y1 = v.y * cosX - v.z * sinX;
    const z1 = v.y * sinX + v.z * cosX;
    const x2 = v.x * cosY + z1 * sinY;
    const z2 = -v.x * sinY + z1 * cosY;
    const x3 = x2 * cosZ - y1 * sinZ;
    const y3 = x2 * sinZ + y1 * cosZ;

    const persp = 4.2 / (4.2 - z2);
    return {
      x: cx + x3 * radius * persp,
      y: cy + y3 * radius * persp,
      z: z2,
    };
  });

  ctx.save();
  ctx.globalAlpha = alpha;

  // 1. Soft sunlit cerulean-alabaster aura behind crystalline solid
  const halo = ctx.createRadialGradient(cx, cy, radius * 0.12, cx, cy, radius * 1.85);
  halo.addColorStop(0, 'rgba(255, 250, 224, 0.34)');
  halo.addColorStop(0.48, 'rgba(154, 214, 252, 0.16)');
  halo.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(cx, cy, radius * 1.85, 0, Math.PI * 2);
  ctx.fill();

  // 2. Translucent crystalline volume fill via 2D convex hull of projected vertices
  const hull = convexHull2D(projected);
  if (hull.length >= 3) {
    const bodyGrad = ctx.createLinearGradient(cx - radius, cy - radius, cx + radius, cy + radius);
    bodyGrad.addColorStop(0, 'rgba(255, 252, 234, 0.3)');
    bodyGrad.addColorStop(0.48, 'rgba(168, 220, 255, 0.14)');
    bodyGrad.addColorStop(1, 'rgba(246, 208, 122, 0.24)');
    ctx.fillStyle = bodyGrad;
    ctx.beginPath();
    ctx.moveTo(hull[0].x, hull[0].y);
    for (let i = 1; i < hull.length; i++) {
      ctx.lineTo(hull[i].x, hull[i].y);
    }
    ctx.closePath();
    ctx.fill();
  }

  // 3. Depth-sorted edges (back edges faint dashed cerulean-white; front edges bright sunlit gold!)
  const sortedEdges = mesh.edges
    .map(([a, b]) => ({
      a: projected[a],
      b: projected[b],
      midZ: (projected[a].z + projected[b].z) * 0.5,
    }))
    .sort((e1, e2) => e1.midZ - e2.midZ);

  ctx.lineCap = 'round';
  for (const edge of sortedEdges) {
    const depthNorm = clamp01((edge.midZ + 1) * 0.5);
    const isBack = edge.midZ < -0.04;
    ctx.beginPath();
    ctx.moveTo(edge.a.x, edge.a.y);
    ctx.lineTo(edge.b.x, edge.b.y);
    if (isBack) {
      ctx.setLineDash([3, 4]);
      ctx.strokeStyle = `rgba(184, 224, 255, ${(0.22 + depthNorm * 0.24).toFixed(3)})`;
      ctx.lineWidth = 0.85;
    } else {
      ctx.setLineDash([]);
      ctx.strokeStyle =
        depthNorm > 0.72
          ? `rgba(255, 252, 232, ${(0.72 + depthNorm * 0.26).toFixed(3)})`
          : `rgba(248, 224, 152, ${(0.56 + depthNorm * 0.34).toFixed(3)})`;
      ctx.lineWidth = 1.15 + depthNorm * 0.75;
    }
    ctx.stroke();
  }
  ctx.setLineDash([]);

  // 4. Specular alabaster-gold jewels at front vertices
  for (const p of projected) {
    if (p.z < 0.08) continue;
    const vAlpha = clamp01((p.z + 0.1) * 0.9);
    ctx.fillStyle = `rgba(255, 252, 236, ${(vAlpha * 0.92).toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 1.5 + p.z * 1.2, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
  return projected;
}

function seedCaveEmbers(w: number, h: number, count = 46): CaveEmber[] {
  const list: CaveEmber[] = [];
  for (let i = 0; i < count; i++) {
    list.push({
      x: w * (0.14 + Math.random() * 0.72),
      y: h * (0.38 + Math.random() * 0.64),
      vx: (Math.random() - 0.5) * 18,
      vy: -24 - Math.random() * 44,
      size: 1.0 + Math.random() * 2.3,
      alpha: 0.32 + Math.random() * 0.56,
      phase: Math.random() * Math.PI * 2,
    });
  }
  return list;
}

function spawnIdealMotes(cx: number, cy: number): IdealMote[] {
  const palette = ['#fffbe8', '#f6dc90', '#b8e0fc', '#e8c46a', '#ffffff'];
  const motes: IdealMote[] = [];
  for (let i = 0; i < 64; i++) {
    const ang = (Math.PI * 2 * i) / 64 + (Math.random() - 0.5) * 0.16;
    const speed = 105 + Math.random() * 320;
    motes.push({
      x: cx + (Math.random() - 0.5) * 28,
      y: cy + (Math.random() - 0.5) * 28,
      vx: Math.cos(ang) * speed,
      vy: Math.sin(ang) * speed - 22,
      size: i % 3 === 0 ? 3.4 + Math.random() * 2.8 : 2.6 + Math.random() * 3.0,
      color: palette[i % palette.length],
      age: 0,
      maxAge: 1.55 + Math.random() * 1.15,
      rot: Math.random() * Math.PI * 2,
      rotVel: (Math.random() - 0.5) * 3.8,
      kind: i % 3 === 0 ? 'diamond' : 'star',
    });
  }
  return motes;
}

/**
 * Act 1 (洞穴火影):
 * Inside Plato's subterranean cavern — flickering warm firelight from behind casts
 * distorted, elongated silhouetted shadows of vessels, olive trees, figures & geometric
 * forms swaying eerily across rough textured cavern stone while ember sparks drift upward.
 */
function drawCaveFireShadowsScene(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  cx: number,
  cy: number,
  alpha: number,
  embers: CaveEmber[],
  dt: number,
  elapsed: number
): void {
  if (alpha <= 0.01) return;
  const flicker =
    0.9 +
    0.055 * Math.sin(elapsed * 6.8) +
    0.032 * Math.sin(elapsed * 11.7 + 1.1) +
    0.02 * Math.cos(elapsed * 17.3);
  const fireOffsetX = Math.sin(elapsed * 3.1) * 18 + Math.cos(elapsed * 5.7) * 9;
  const fireY = h * 0.96;

  ctx.save();
  ctx.globalAlpha = alpha;

  // 1. Flickering Warm Firelight Glow washing upward across the cavern rock wall
  const wallGlow = ctx.createRadialGradient(
    cx + fireOffsetX * 0.6,
    fireY,
    20,
    cx + fireOffsetX * 0.2,
    cy + h * 0.08,
    Math.max(w * 0.72, h * 0.85)
  );
  wallGlow.addColorStop(0, `rgba(255, 168, 72, ${(0.42 * flicker).toFixed(3)})`);
  wallGlow.addColorStop(0.28, `rgba(212, 96, 32, ${(0.28 * flicker).toFixed(3)})`);
  wallGlow.addColorStop(0.62, `rgba(98, 38, 16, ${(0.18 * flicker).toFixed(3)})`);
  wallGlow.addColorStop(1, 'rgba(18, 9, 6, 0)');
  ctx.fillStyle = wallGlow;
  ctx.fillRect(0, 0, w, h);

  // 2. Rough Stratified Subterranean Cavern Rock Wall Texture
  ctx.save();
  for (let band = 0; band < 9; band++) {
    const by = h * (0.08 + band * 0.1);
    ctx.beginPath();
    ctx.moveTo(0, by);
    for (let x = 0; x <= w; x += Math.max(48, w / 10)) {
      const ridge =
        Math.sin(x * 0.013 + band * 1.9) * 12 + Math.cos(x * 0.029 - band * 1.3) * 6;
      ctx.lineTo(x, by + ridge);
    }
    ctx.strokeStyle =
      band % 2 === 0
        ? `rgba(232, 134, 66, ${(0.075 * flicker).toFixed(3)})`
        : 'rgba(8, 4, 2, 0.24)';
    ctx.lineWidth = 10 + (band % 3) * 8;
    ctx.stroke();
  }
  ctx.restore();

  // 3. Distorted, Elongated Dark Silhouetted Shadows swaying eerily across the rock wall!
  ctx.save();
  ctx.filter = 'blur(3.2px)';
  ctx.fillStyle = 'rgba(10, 4, 3, 0.84)';

  const sway = Math.sin(elapsed * 2.1) * 14 + fireOffsetX * 0.9;
  const stretch = 1.0 + Math.sin(elapsed * 3.4) * 0.055;
  const baseLine = h * 0.86;
  const unit = Math.min(w, h);

  // Shadow A (Left): Elongated Greek Amphora / Ritual Vessel swaying on the cavern wall
  ctx.save();
  ctx.translate(cx - Math.min(w * 0.27, 230) + sway * 0.65, baseLine);
  ctx.transform(1, 0, -0.18 + Math.sin(elapsed * 1.9) * 0.06, stretch * 1.18, 0, 0);
  const vH = unit * 0.44;
  ctx.beginPath();
  ctx.moveTo(-24, 0);
  ctx.bezierCurveTo(-52, -vH * 0.35, -48, -vH * 0.68, -16, -vH * 0.82);
  ctx.lineTo(-22, -vH);
  ctx.lineTo(22, -vH);
  ctx.lineTo(16, -vH * 0.82);
  ctx.bezierCurveTo(48, -vH * 0.68, 52, -vH * 0.35, 24, 0);
  ctx.closePath();
  ctx.fill();
  // Amphora handles
  ctx.strokeStyle = 'rgba(10, 4, 3, 0.84)';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.arc(-28, -vH * 0.72, 18, Math.PI * 0.55, Math.PI * 1.55);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(28, -vH * 0.72, 18, -Math.PI * 0.55, Math.PI * 0.45);
  ctx.stroke();
  ctx.restore();

  // Shadow B (Center-Left): Tall Stretched Human Bearer / Philosopher Puppet Silhouette
  ctx.save();
  ctx.translate(cx - Math.min(w * 0.05, 42) + sway * 1.05, baseLine);
  ctx.transform(1, 0, -0.12 + Math.cos(elapsed * 1.6) * 0.07, stretch * 1.24, 0, 0);
  const fH = unit * 0.52;
  ctx.beginPath();
  ctx.moveTo(-30, 0);
  ctx.lineTo(-22, -fH * 0.64);
  ctx.lineTo(-56, -fH * 0.84); // raised reaching arm
  ctx.lineTo(-46, -fH * 0.9);
  ctx.lineTo(-14, -fH * 0.74);
  ctx.lineTo(14, -fH * 0.74);
  ctx.lineTo(44, -fH * 0.56);
  ctx.lineTo(26, -fH * 0.5);
  ctx.lineTo(24, 0);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(0, -fH * 0.86, 17, 24, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Shadow C (Center-Right): Twisting Stylized Olive Tree & Branch Shadow
  ctx.save();
  ctx.translate(cx + Math.min(w * 0.2, 175) + sway * 0.85, baseLine);
  ctx.transform(1, 0, 0.16 + Math.sin(elapsed * 2.4 + 0.8) * 0.06, stretch * 1.12, 0, 0);
  const tH = unit * 0.56;
  ctx.beginPath();
  ctx.moveTo(-18, 0);
  ctx.quadraticCurveTo(-8, -tH * 0.4, -22, -tH * 0.72);
  ctx.quadraticCurveTo(-68, -tH * 0.76, -54, -tH * 0.94);
  ctx.quadraticCurveTo(-12, -tH * 1.08, 22, -tH * 0.98);
  ctx.quadraticCurveTo(68, -tH * 0.86, 46, -tH * 0.66);
  ctx.quadraticCurveTo(14, -tH * 0.42, 18, 0);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Shadow D (Upper-Right): Distorted Geometric Shadow Polyhedron / Soaring Bird Illusion
  ctx.save();
  ctx.translate(cx + Math.min(w * 0.34, 300) + sway * 1.15, cy - unit * 0.08);
  ctx.rotate(-0.18 + Math.sin(elapsed * 2.2) * 0.12);
  ctx.beginPath();
  ctx.moveTo(0, -48 * stretch);
  ctx.lineTo(54, -8);
  ctx.lineTo(28, 42 * stretch);
  ctx.lineTo(-42, 24);
  ctx.lineTo(-52, -22);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  ctx.restore();

  // 4. Low Parapet / Firelight Ridge at bottom foreground
  const ridgeGrad = ctx.createLinearGradient(0, h * 0.8, 0, h);
  ridgeGrad.addColorStop(0, 'rgba(20, 9, 5, 0)');
  ridgeGrad.addColorStop(0.45, 'rgba(16, 7, 4, 0.76)');
  ridgeGrad.addColorStop(1, 'rgba(10, 4, 2, 0.96)');
  ctx.fillStyle = ridgeGrad;
  ctx.fillRect(0, h * 0.8, w, h * 0.2);

  // Flickering fire hearth crest behind foreground ledge
  const hearth = ctx.createRadialGradient(
    cx + fireOffsetX * 0.4,
    h * 0.97,
    8,
    cx + fireOffsetX * 0.4,
    h * 0.97,
    Math.min(w * 0.32, 240)
  );
  hearth.addColorStop(0, `rgba(255, 224, 138, ${(0.62 * flicker).toFixed(3)})`);
  hearth.addColorStop(0.32, `rgba(242, 122, 42, ${(0.34 * flicker).toFixed(3)})`);
  hearth.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = hearth;
  ctx.fillRect(0, h * 0.65, w, h * 0.35);

  // 5. Rising Subterranean Ember Sparks (clamped dt physics)
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (const e of embers) {
    e.x += (e.vx + Math.sin(elapsed * 2.6 + e.phase) * 14) * dt;
    e.y += e.vy * dt;
    if (e.y < h * 0.06) {
      e.y = h * (0.86 + Math.random() * 0.14);
      e.x = w * (0.2 + Math.random() * 0.6);
    }
    const heightFade = smoothstep(h * 0.08, h * 0.42, e.y);
    const twinkle = 0.6 + 0.4 * Math.sin(elapsed * 5.2 + e.phase);
    const a = e.alpha * heightFade * twinkle * alpha;
    if (a <= 0.01) continue;
    ctx.fillStyle = `rgba(255, 192, 98, ${a.toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(e.x, e.y, e.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  ctx.restore();
}

/**
 * Draw one jagged rocky cave-mouth silhouette layer using even-odd cutout so the viewer
 * literally flies UP and THROUGH the rocky cavern tunnel into blinding Aegean daylight!
 */
function drawRockyCaveTunnelLayer(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  exitX: number,
  exitY: number,
  archRx: number,
  archRy: number,
  seed: number,
  fillColor: string,
  rimAlpha: number,
  layerAlpha: number
): void {
  if (layerAlpha <= 0.01) return;
  ctx.save();
  ctx.globalAlpha = layerAlpha;

  const segments = 26;
  const pts: Vec2[] = [];
  for (let i = 0; i < segments; i++) {
    const ang = (i / segments) * Math.PI * 2;
    // Arched cave opening (flatter rocky floor, tall arched ceiling) with natural jagged crags
    const jag =
      1 +
      Math.sin(ang * 5 + seed * 2.1) * 0.085 +
      Math.cos(ang * 9 - seed * 1.4) * 0.048 +
      Math.sin(ang * 13 + seed * 3.7) * 0.025;
    const floorFlatten = Math.sin(ang) > 0.35 ? 0.78 : 1.0;
    pts.push({
      x: exitX + Math.cos(ang) * archRx * jag,
      y: exitY + Math.sin(ang) * archRy * jag * floorFlatten,
    });
  }

  // Outer full viewport rectangle + inner arched cave cutout (evenodd fill)
  ctx.beginPath();
  ctx.rect(-40, -40, w + 80, h + 80);
  ctx.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length; i++) {
    ctx.lineTo(pts[i].x, pts[i].y);
  }
  ctx.closePath();
  ctx.fillStyle = fillColor;
  ctx.fill('evenodd');

  // Blazing golden-sky bounce highlight kissing the jagged inner cave rim!
  if (rimAlpha > 0.01) {
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length; i++) {
      ctx.lineTo(pts[i].x, pts[i].y);
    }
    ctx.closePath();
    ctx.strokeStyle = `rgba(255, 244, 204, ${(0.55 * rimAlpha).toFixed(3)})`;
    ctx.lineWidth = 3.2;
    ctx.stroke();
  }

  ctx.restore();
}

/**
 * Draw the radiant Sun of the Good (ΤÒ ἈΓΑΘΌΝ) with silky volumetric Aegean sun-rays.
 */
function drawSunOfTheGood(
  ctx: CanvasRenderingContext2D,
  sx: number,
  sy: number,
  sunRadius: number,
  alpha: number,
  elapsed: number
): void {
  if (alpha <= 0.01) return;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha = alpha;

  // Vast warm-alabaster & sky-gold solar corona
  const corona = ctx.createRadialGradient(sx, sy, sunRadius * 0.15, sx, sy, sunRadius * 7.2);
  corona.addColorStop(0, 'rgba(255, 254, 244, 0.98)');
  corona.addColorStop(0.16, 'rgba(255, 240, 182, 0.72)');
  corona.addColorStop(0.42, 'rgba(180, 224, 255, 0.3)');
  corona.addColorStop(0.75, 'rgba(116, 178, 236, 0.1)');
  corona.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = corona;
  ctx.beginPath();
  ctx.arc(sx, sy, sunRadius * 7.2, 0, Math.PI * 2);
  ctx.fill();

  // Gently rotating pure crystalline sunbeams
  ctx.save();
  ctx.translate(sx, sy);
  ctx.rotate(elapsed * 0.08);
  const rayCount = 16;
  for (let i = 0; i < rayCount; i++) {
    const ang = (i * Math.PI * 2) / rayCount;
    const rayLen = sunRadius * (i % 2 === 0 ? 5.6 : 3.6);
    const rGrad = ctx.createLinearGradient(0, 0, Math.cos(ang) * rayLen, Math.sin(ang) * rayLen);
    rGrad.addColorStop(0, 'rgba(255, 252, 234, 0.52)');
    rGrad.addColorStop(0.55, 'rgba(246, 224, 152, 0.16)');
    rGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.strokeStyle = rGrad;
    ctx.lineWidth = i % 2 === 0 ? 2.2 : 1.1;
    ctx.beginPath();
    ctx.moveTo(Math.cos(ang) * sunRadius * 0.9, Math.sin(ang) * sunRadius * 0.9);
    ctx.lineTo(Math.cos(ang) * rayLen, Math.sin(ang) * rayLen);
    ctx.stroke();
  }
  ctx.restore();

  // Incandescent pure solar disc
  ctx.fillStyle = '#fffdf4';
  ctx.beginPath();
  ctx.arc(sx, sy, sunRadius, 0, Math.PI * 2);
  ctx.fill();

  // Sacred golden geometric concentric rings around the Form of the Good
  ctx.strokeStyle = 'rgba(255, 246, 206, 0.56)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.arc(sx, sy, sunRadius * 1.75, 0, Math.PI * 2);
  ctx.stroke();

  ctx.restore();
}

/**
 * Acts 2 & 3 Seamless Continuous Sequence:
 * - Act 2A (走出洞穴): Genuine 3D camera ascent OUT of layered jagged cave-mouth silhouettes
 *   as blazing pure Aegean daylight floods inward and dissolves the cave shadows.
 * - Act 2B (理念世界): Stepping outside into luminous cerulean-gold sky where all FIVE 3D
 *   Platonic Solids float serenely around the Sun of the Good.
 * - Act 3 (理念苍穹): The Five Platonic Solids align in sacred pentagonal celestial symmetry
 *   around the Form of the Good, weaving crystalline gold-and-sky rays into the UR card frame.
 */
function drawCaveAscentAndIdealRealm(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  cx: number,
  cy: number,
  elapsed: number,
  act2Alpha: number,
  act3Alpha: number,
  convergeProgress: number
): void {
  const combinedAlpha = Math.max(act2Alpha, act3Alpha);
  if (combinedAlpha <= 0.01) return;

  const ascentT = clamp01((elapsed - T_ACT2) / 1.12); // 3.05s -> 4.17s physical push OUT of cave!
  const idealReveal = smoothstep(T_ACT2 + 0.34, T_ACT2 + 1.32, elapsed);
  const act3Lock = smoothstep(T_ACT3 - 0.1, T_ACT3 + 0.85, elapsed);
  const unit = Math.min(w, h);

  // Sun of the Good descends gracefully from upper sky zenith (Act 2) into card center (Act 3)
  const sunX = cx;
  const sunY = lerp(cy - unit * 0.16, cy, easeInOutSine(act3Lock));
  const sunR = lerp(Math.min(34, unit * 0.056), Math.min(26, unit * 0.044), act3Lock);

  // 1. Volumetric Daylight Shafts pouring outward from cave exit -> Ideal Sky
  const floodAlpha = smoothstep(T_ACT2 - 0.08, T_ACT2 + 0.55, elapsed) * combinedAlpha;
  if (floodAlpha > 0.01) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.filter = 'blur(26px)';
    const raySpread = lerp(w * 0.22, w * 0.72, easeOutCubic(ascentT));
    const floodGrad = ctx.createRadialGradient(sunX, sunY, 16, sunX, sunY, Math.max(raySpread, h * 0.72));
    floodGrad.addColorStop(0, `rgba(255, 252, 232, ${(0.55 * floodAlpha * (1 - convergeProgress * 0.45)).toFixed(3)})`);
    floodGrad.addColorStop(0.35, `rgba(176, 224, 255, ${(0.32 * floodAlpha * (1 - convergeProgress * 0.45)).toFixed(3)})`);
    floodGrad.addColorStop(0.7, `rgba(92, 162, 228, ${(0.14 * floodAlpha * (1 - convergeProgress * 0.45)).toFixed(3)})`);
    floodGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = floodGrad;
    ctx.fillRect(0, 0, w, h);
    ctx.restore();
  }

  // 2. Radiant Sun of the Good (blazes behind tunnel exit, then presides over Ideal Sky!)
  const sunFade = smoothstep(T_ACT2 - 0.06, T_ACT2 + 0.42, elapsed) * combinedAlpha * (1 - convergeProgress * 0.52);
  drawSunOfTheGood(ctx, sunX, sunY, sunR, sunFade, elapsed);

  // 3. ALL FIVE TRUE 3D PLATONIC SOLIDS floating in Ideal Sky -> Sacred Pentagonal Symmetry!
  if (idealReveal > 0.01) {
    const solidsFade = idealReveal * combinedAlpha * (1 - convergeProgress * 0.58);
    const orbitR = Math.min(242, unit * 0.34) * lerp(1.06, 0.88, act3Lock) * (1 - convergeProgress * 0.24);
    const baseSolidR = Math.min(34, Math.max(22, unit * 0.052));
    const driftRot = (elapsed - T_ACT2) * 0.22 * (1 - act3Lock * 0.65);

    // Subtle sacred celestial pentagon halo connecting the Five Platonic Solids in Act 3
    if (act3Lock > 0.05 && solidsFade > 0.02) {
      ctx.save();
      ctx.globalAlpha = solidsFade * act3Lock * 0.58;
      ctx.strokeStyle = 'rgba(255, 246, 206, 0.72)';
      ctx.lineWidth = 1.1;
      ctx.setLineDash([4, 6]);
      ctx.beginPath();
      ctx.arc(sunX, sunY, orbitR, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }

    const solidPositions: { x: number; y: number; verts: Vec2[] }[] = [];

    for (let i = 0; i < PLATONIC_SOLIDS.length; i++) {
      const mesh = PLATONIC_SOLIDS[i];
      const stagger = smoothstep(i * 0.1, 0.48 + i * 0.1, idealReveal);
      if (stagger <= 0.01) continue;

      // Act 2 floating elevated arc -> Act 3 exact sacred pentagonal symmetry (Dodecahedron at top apex!)
      const symAngle = -Math.PI / 2 + (i * Math.PI * 2) / 5;
      const floatAngle = symAngle + driftRot + (i - 2) * 0.08 * (1 - act3Lock);
      const bobY = Math.sin(elapsed * 1.8 + i * 1.3) * 8 * (1 - act3Lock);
      const dist = orbitR * lerp(0.55, 1.0, easeOutCubic(stagger));

      const px = sunX + Math.cos(floatAngle) * dist * lerp(1.16, 1.0, act3Lock);
      const py = sunY + Math.sin(floatAngle) * dist * lerp(0.84, 1.0, act3Lock) + bobY;
      const sRad = baseSolidR * (i === 0 ? 1.16 : 0.96) * lerp(0.65, 1.0, easeOutCubic(stagger));

      // Distinct serene 3D Euler rotations per solid
      const rx = elapsed * (0.48 + i * 0.09) + i * 0.7;
      const ry = elapsed * (0.64 - i * 0.06) + i * 1.1;
      const rz = elapsed * 0.24 * (i % 2 === 0 ? 1 : -1);

      const verts = drawPlatonicSolid3D(ctx, mesh, px, py, sRad, rx, ry, rz, solidsFade * stagger);
      solidPositions.push({ x: px, y: py, verts });

      // Luminous crystalline ray linking each Platonic Solid to the Sun of the Good
      if (act3Lock > 0.08) {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        const rayGrad = ctx.createLinearGradient(sunX, sunY, px, py);
        rayGrad.addColorStop(0, `rgba(255, 250, 224, ${(0.42 * solidsFade * act3Lock).toFixed(3)})`);
        rayGrad.addColorStop(0.5, `rgba(154, 214, 252, ${(0.34 * solidsFade * act3Lock).toFixed(3)})`);
        rayGrad.addColorStop(1, `rgba(255, 244, 200, ${(0.55 * solidsFade * act3Lock).toFixed(3)})`);
        ctx.strokeStyle = rayGrad;
        ctx.lineWidth = 1.15;
        ctx.beginPath();
        ctx.moveTo(sunX, sunY);
        ctx.lineTo(px, py);
        ctx.stroke();
        ctx.restore();
      }
    }

    // Sacred pentagram / pentagonal crystalline edges linking the 5 solids in Act 3 + weaving into card frame!
    if (act3Lock > 0.12 && solidPositions.length === 5) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle = `rgba(218, 238, 255, ${(0.36 * solidsFade * act3Lock).toFixed(3)})`;
      ctx.lineWidth = 0.95;
      ctx.beginPath();
      for (let i = 0; i < 5; i++) {
        const cur = solidPositions[i];
        const nxt = solidPositions[(i + 1) % 5];
        ctx.moveTo(cur.x, cur.y);
        ctx.lineTo(nxt.x, nxt.y);
      }
      ctx.stroke();

      // Project crystalline gold-and-sky filaments from Platonic vertices onto the converging card corners!
      if (convergeProgress > 0.06) {
        const cardW = Math.min(340, w * 0.62);
        const cardH = cardW * 1.45;
        const corners: Vec2[] = [
          { x: cx, y: cy - cardH * 0.5 },
          { x: cx + cardW * 0.5, y: cy - cardH * 0.5 },
          { x: cx + cardW * 0.5, y: cy + cardH * 0.5 },
          { x: cx - cardW * 0.5, y: cy + cardH * 0.5 },
          { x: cx - cardW * 0.5, y: cy - cardH * 0.5 },
        ];
        const beamFade = Math.sin(clamp01(convergeProgress) * Math.PI) * combinedAlpha;
        for (let i = 0; i < solidPositions.length; i++) {
          const sp = solidPositions[i];
          const target = corners[i];
          const fGrad = ctx.createLinearGradient(sp.x, sp.y, target.x, target.y);
          fGrad.addColorStop(0, `rgba(255, 250, 224, ${(0.65 * beamFade).toFixed(3)})`);
          fGrad.addColorStop(0.55, `rgba(154, 214, 252, ${(0.48 * beamFade).toFixed(3)})`);
          fGrad.addColorStop(1, `rgba(242, 212, 126, ${(0.75 * beamFade).toFixed(3)})`);
          ctx.strokeStyle = fGrad;
          ctx.lineWidth = 1.45;
          ctx.beginPath();
          ctx.moveTo(sp.x, sp.y);
          ctx.lineTo(target.x, target.y);
          ctx.stroke();
        }
      }
      ctx.restore();
    }
  }

  // 4. FOREGROUND LAYERED ROCKY CAVE-MOUTH SILHOUETTES PHYSICALLY PARTING OUTWARD (3D TUNNEL EXIT!)
  if (ascentT < 0.99 && act2Alpha > 0.01) {
    const exitBaseY = cy - h * 0.05;
    const layers = [
      { seed: 1.1, baseRx: unit * 0.16, baseRy: unit * 0.19, depthSpeed: 4.8, color: '#1b110c', fadeEnd: 0.72 },
      { seed: 2.7, baseRx: unit * 0.25, baseRy: unit * 0.28, depthSpeed: 6.4, color: '#150c09', fadeEnd: 0.84 },
      { seed: 4.3, baseRx: unit * 0.36, baseRy: unit * 0.39, depthSpeed: 8.6, color: '#0f0806', fadeEnd: 0.94 },
    ];
    for (const layer of layers) {
      const layerOut = 1 - smoothstep(layer.fadeEnd - 0.24, layer.fadeEnd, ascentT);
      if (layerOut <= 0.01) continue;
      const expand = 1 + Math.pow(ascentT, 1.75) * layer.depthSpeed;
      const rx = layer.baseRx * expand;
      const ry = layer.baseRy * expand;
      // Camera physically ascends upward through cave opening -> rock silhouettes sweep downward & outward!
      const shiftY = exitBaseY + Math.pow(ascentT, 1.55) * h * 0.22;
      drawRockyCaveTunnelLayer(
        ctx,
        w,
        h,
        cx,
        shiftY,
        rx,
        ry,
        layer.seed,
        layer.color,
        smoothstep(0.0, 0.32, ascentT) * layerOut,
        layerOut * act2Alpha
      );
    }
  }

  // 5. Converging Crystalline Alabaster-Gold & Aegean-Sky UR Card Frame
  if (convergeProgress > 0.02) {
    drawConvergingCardFrame(
      ctx,
      w,
      cx,
      cy,
      convergeProgress,
      'rgba(255, 250, 224, 0.96)',
      'rgba(158, 214, 248, 0.94)',
      'rgba(235, 198, 108, 0.9)'
    );
  }
}

/** Update & draw serene luminous alabaster-gold & cerulean settling motes after Act 4 dawn */
function updateAndDrawIdealMotes(
  ctx: CanvasRenderingContext2D,
  motes: IdealMote[],
  dt: number
): boolean {
  if (motes.length === 0) return false;
  const drag = Math.exp(-dt * 2.55);
  let writeIdx = 0;

  for (let i = 0; i < motes.length; i++) {
    const m = motes[i];
    m.age += dt;
    if (m.age >= m.maxAge) continue;

    m.vx *= drag;
    m.vy = m.vy * drag + 34 * dt;
    m.x += m.vx * dt;
    m.y += m.vy * dt;
    m.rot += m.rotVel * dt;

    const lifeRatio = 1 - m.age / m.maxAge;
    const alpha = Math.pow(lifeRatio, 1.35) * 0.9;

    if (m.kind === 'diamond') {
      ctx.save();
      ctx.translate(m.x, m.y);
      ctx.rotate(m.rot);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = m.color;
      ctx.beginPath();
      ctx.moveTo(0, -m.size);
      ctx.lineTo(m.size * 0.62, 0);
      ctx.lineTo(0, m.size);
      ctx.lineTo(-m.size * 0.62, 0);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    } else {
      drawFourPointStar(ctx, m.x, m.y, m.size, m.rot, m.color, alpha);
    }

    motes[writeIdx++] = m;
  }

  motes.length = writeIdx;
  return motes.length > 0;
}

/**
 * Exclusive 4-Act Flagship Cinematic for Plato (UR · 柏拉图 · 洞穴之外)
 *
 * Wall-clock synced timeline (~8.20s) + clamped dt physics:
 * - Act 1 (洞穴火影): Subterranean firelit cavern with elongated wavering shadows & rising embers.
 * - Act 2 (走出洞穴): Genuine 3D depth-parallax ascent OUT of the rocky cave tunnel into blinding
 *   Aegean cerulean-gold sunlight where all Five true 3D Platonic Solids float around the Sun of the Good.
 * - Act 3 (理念苍穹): The Five Platonic Solids align in sacred pentagonal symmetry around the Form
 *   of the Good, projecting crystalline gold-and-sky rays into the converging UR card frame.
 * - Act 4 -> Triumph: Pure sunlit Ideal Realm dawn unveils Plato UR card; luminous motes settle & rAF stops.
 */
export const PlatoRevealStage: React.FC<RevealStageProps> = ({
  character,
  isNew,
  pack,
  totalCards,
  runId,
  reducedMotion,
  onReachedTriumph,
  onViewAllResults,
  onDrawAgain,
}) => {
  const [beat, setBeat] = useState<PlatoBeat>(reducedMotion ? 'act1' : 'extract');
  const [heroFlipped, setHeroFlipped] = useState(false);
  const [cardVisible, setCardVisible] = useState(false);
  const [headerVisible, setHeaderVisible] = useState(false);
  const [controlsReady, setControlsReady] = useState(false);
  const [epigraphMode, setEpigraphMode] = useState<'none' | 'darkness' | 'light'>('none');
  const [darknessLevel, setDarknessLevel] = useState(0);
  const [idealSkyBlend, setIdealSkyBlend] = useState(0); // 0 = firelit cave #120906, 1 = sunlit Aegean cerulean sky!
  const [dawnRadius, setDawnRadius] = useState(0);
  const [climaxBloom, setClimaxBloom] = useState(0);
  const [act2MarginaliaAlpha, setAct2MarginaliaAlpha] = useState(0);
  const [cinematicRafActive, setCinematicRafActive] = useState(true);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const cameraContainerRef = useRef<HTMLDivElement>(null);
  const cameraRef = useRef(new CameraRig());
  const embersRef = useRef<CaveEmber[]>([]);
  const motesRef = useRef<IdealMote[]>([]);
  const skippedRef = useRef(false);
  const triumphNotifiedRef = useRef(false);
  const onReachedTriumphRef = useRef(onReachedTriumph);
  onReachedTriumphRef.current = onReachedTriumph;

  const jumpToQuietTriumph = useCallback(() => {
    skippedRef.current = true;
    soundEngine.stopCinematicAudio();
    embersRef.current = [];
    motesRef.current = [];
    cameraRef.current.reset();
    setBeat('triumph');
    setDarknessLevel(0);
    setIdealSkyBlend(1);
    setDawnRadius(1);
    setClimaxBloom(0);
    setAct2MarginaliaAlpha(0);
    setEpigraphMode('light');
    setCardVisible(true);
    setHeaderVisible(true);
    setControlsReady(true);
    setCinematicRafActive(false);
    if (!triumphNotifiedRef.current) {
      triumphNotifiedRef.current = true;
      onReachedTriumphRef.current();
    }
  }, []);

  // Reduced-motion poetic cross-dissolve mode (~2.2s, zero fast motion or flashing)
  useEffect(() => {
    if (!reducedMotion) return;
    skippedRef.current = false;
    triumphNotifiedRef.current = false;
    setHeroFlipped(false);
    setCinematicRafActive(false);
    setBeat('act1');
    setDarknessLevel(0.95);
    setIdealSkyBlend(0);
    setDawnRadius(0);
    setClimaxBloom(0);
    setAct2MarginaliaAlpha(0);
    setEpigraphMode('darkness');
    setCardVisible(false);
    setHeaderVisible(false);
    setControlsReady(false);
    soundEngine.playUrThemeCue('plato', 'act1');

    const t1 = window.setTimeout(() => {
      if (skippedRef.current) return;
      setBeat('act2');
      setIdealSkyBlend(1);
      setAct2MarginaliaAlpha(0.88);
      soundEngine.playUrThemeCue('plato', 'act2');
    }, 760);

    const t2 = window.setTimeout(() => {
      if (skippedRef.current) return;
      setBeat('act4');
      setAct2MarginaliaAlpha(0);
      setDarknessLevel(0);
      setDawnRadius(1);
      setEpigraphMode('light');
      setCardVisible(true);
      setHeaderVisible(true);
      soundEngine.playUrThemeCue('plato', 'act4');
    }, 1540);

    const t3 = window.setTimeout(() => {
      if (skippedRef.current) return;
      setBeat('triumph');
      setControlsReady(true);
      if (!triumphNotifiedRef.current) {
        triumphNotifiedRef.current = true;
        onReachedTriumphRef.current();
      }
    }, 2200);

    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.clearTimeout(t3);
      soundEngine.stopCinematicAudio();
    };
  }, [reducedMotion, runId]);

  // Full continuous wall-clock synced timeline + clamped dt physics 4-Act Cinematic Engine
  useEffect(() => {
    if (reducedMotion) return;

    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;

    skippedRef.current = false;
    triumphNotifiedRef.current = false;
    setHeroFlipped(false);
    setBeat('extract');
    setCardVisible(false);
    setHeaderVisible(false);
    setControlsReady(false);
    setEpigraphMode('none');
    setDarknessLevel(0);
    setIdealSkyBlend(0);
    setDawnRadius(0);
    setClimaxBloom(0);
    setAct2MarginaliaAlpha(0);
    setCinematicRafActive(true);

    const camera = cameraRef.current;
    camera.reset();

    const initSize = syncHighDpiCanvas(canvas, ctx);
    embersRef.current = seedCaveEmbers(initSize.w, initSize.h, 46);
    motesRef.current = [];

    const fired = {
      extract: false,
      breach: false,
      act1: false,
      act2: false,
      act3: false,
      act4: false,
      cardEmerge: false,
      headerReveal: false,
      triumph: false,
    };

    const startTs = performance.now();
    let lastTs = startTs;
    let rafId = 0;

    let lastDarkness = -1;
    let lastSkyBlend = -1;
    let lastDawn = -1;
    let lastBloom = -1;
    let lastMarginalia = -1;

    const tick = (now: number) => {
      if (skippedRef.current) {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        return;
      }

      const dt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
      lastTs = now;
      const elapsed = Math.max(0, (now - startTs) / 1000);

      const { w, h } = syncHighDpiCanvas(canvas, ctx);
      const cx = w * 0.5;
      const cy = h * 0.48;

      // ===== 1. KEYFRAME AUDIO & STATE TRIGGERS =====
      if (!fired.extract) {
        fired.extract = true;
        soundEngine.playCardExtractSlide();
        camera.setTarget(1.0, 0, 0);
      }
      if (!fired.breach && elapsed >= T_BREACH) {
        fired.breach = true;
        setBeat('breach');
        soundEngine.playUrThemeCue('plato', 'breach');
        camera.triggerImpulse(3.0);
        camera.setTarget(1.03, 0, 0);
      }
      if (!fired.act1 && elapsed >= T_ACT1) {
        fired.act1 = true;
        setBeat('act1');
        setEpigraphMode('darkness');
        soundEngine.playUrThemeCue('plato', 'act1');
        // Intimate subterranean cave framing
        camera.setTarget(1.055, 0, 12);
      }
      if (!fired.act2 && elapsed >= T_ACT2) {
        fired.act2 = true;
        setBeat('act2');
        soundEngine.playUrThemeCue('plato', 'act2');
        camera.triggerImpulse(2.4);
        // Upward physical camera ascent out of the cave into open Aegean sky!
        camera.setTarget(1.01, 0, -14);
      }
      if (!fired.act3 && elapsed >= T_ACT3) {
        fired.act3 = true;
        setBeat('act3');
        setEpigraphMode('none');
        soundEngine.playUrThemeCue('plato', 'act3');
        camera.setTarget(1.035, 0, 0);
      }
      if (!fired.act4 && elapsed >= T_ACT4) {
        fired.act4 = true;
        setBeat('act4');
        setEpigraphMode('light');
        soundEngine.playUrThemeCue('plato', 'act4');
        camera.triggerImpulse(3.1);
        camera.setTarget(1.025, 0, 0);
        motesRef.current = spawnIdealMotes(cx, cy);
      }
      if (!fired.cardEmerge && elapsed >= T_CARD_EMERGE) {
        fired.cardEmerge = true;
        setCardVisible(true);
        camera.setTarget(1.0, 0, 0);
      }
      if (!fired.headerReveal && elapsed >= T_CARD_EMERGE + 0.72) {
        fired.headerReveal = true;
        setHeaderVisible(true);
      }
      if (!fired.triumph && elapsed >= T_TRIUMPH) {
        fired.triumph = true;
        setBeat('triumph');
        setHeaderVisible(true);
        setControlsReady(true);
        if (!triumphNotifiedRef.current) {
          triumphNotifiedRef.current = true;
          onReachedTriumphRef.current();
        }
      }

      // ===== 2. CAMERA RIG UPDATE =====
      const cam = camera.update(dt, false);
      if (cameraContainerRef.current) {
        cameraContainerRef.current.style.transform = `translate3d(${(cam.tx + cam.impulseX).toFixed(2)}px, ${(cam.ty + cam.impulseY).toFixed(2)}px, 0) scale(${cam.scale.toFixed(4)})`;
      }

      // ===== 3. BACKDROP: FIRE-LIT CAVE (#120906) -> AEGEAN CERULEAN IDEAL SKY -> PURE SUNLIT DAWN =====
      const darkIn = smoothstep(T_BREACH + 0.08, T_ACT1 + 0.14, elapsed);
      const darkOut = 1 - smoothstep(T_ACT4 + 0.08, T_ACT4 + 1.18, elapsed);
      const nextDark = Number((darkIn * darkOut).toFixed(2));
      if (Math.abs(nextDark - lastDarkness) >= 0.02) {
        lastDarkness = nextDark;
        setDarknessLevel(nextDark);
      }

      const nextSky = Number(smoothstep(T_ACT2 + 0.18, T_ACT2 + 1.05, elapsed).toFixed(2));
      if (Math.abs(nextSky - lastSkyBlend) >= 0.02) {
        lastSkyBlend = nextSky;
        setIdealSkyBlend(nextSky);
      }

      const nextDawn = Number(smoothstep(T_ACT4, T_ACT4 + 1.15, elapsed).toFixed(2));
      if (Math.abs(nextDawn - lastDawn) >= 0.02) {
        lastDawn = nextDawn;
        setDawnRadius(nextDawn);
      }

      let nextBloom = 0;
      if (elapsed >= T_ACT4 - 0.12 && elapsed <= T_ACT4 + 1.46) {
        const rise = smoothstep(T_ACT4 - 0.12, T_ACT4 + 0.22, elapsed);
        const fall = 1 - smoothstep(T_ACT4 + 0.34, T_ACT4 + 1.46, elapsed);
        nextBloom = Number((rise * fall * 0.9).toFixed(2));
      }
      if (Math.abs(nextBloom - lastBloom) >= 0.02) {
        lastBloom = nextBloom;
        setClimaxBloom(nextBloom);
      }

      const mgIn = smoothstep(T_ACT2 + 0.52, T_ACT2 + 1.0, elapsed);
      const mgOut = 1 - smoothstep(T_ACT3 - 0.18, T_ACT3 + 0.26, elapsed);
      const nextMg = Number((mgIn * mgOut).toFixed(2));
      if (Math.abs(nextMg - lastMarginalia) >= 0.02) {
        lastMarginalia = nextMg;
        setAct2MarginaliaAlpha(nextMg);
      }

      // ===== 4. CONTINUOUS HIGH-DPI CANVAS COMPOSITION =====
      ctx.clearRect(0, 0, w, h);

      // --- ACT 1: SUBTERRANEAN FIRE-LIT CAVERN SHADOWS & RISING EMBERS ---
      if (elapsed >= T_ACT1 - 0.18 && elapsed <= T_ACT2 + 0.65) {
        const a1In = smoothstep(T_ACT1 - 0.12, T_ACT1 + 0.24, elapsed);
        const a1Out = 1 - smoothstep(T_ACT2 + 0.05, T_ACT2 + 0.58, elapsed);
        drawCaveFireShadowsScene(ctx, w, h, cx, cy, a1In * a1Out, embersRef.current, dt, elapsed);
      }

      // --- ACTS 2 & 3: 3D TUNNEL ASCENT OUT OF CAVE -> FIVE 3D PLATONIC SOLIDS -> CONVERGING FRAME ---
      if (elapsed >= T_ACT2 - 0.12 && elapsed <= T_CARD_EMERGE + 0.25) {
        const a2In = smoothstep(T_ACT2 - 0.08, T_ACT2 + 0.22, elapsed);
        const a2Out = 1 - smoothstep(T_ACT3 + 0.1, T_ACT4, elapsed);
        const a3In = smoothstep(T_ACT3 - 0.15, T_ACT3 + 0.24, elapsed);
        const a3Out = 1 - smoothstep(T_ACT4 - 0.04, T_CARD_EMERGE + 0.18, elapsed);
        const convergeProgress = smoothstep(T_ACT4 - 0.68, T_ACT4, elapsed);

        drawCaveAscentAndIdealRealm(
          ctx,
          w,
          h,
          cx,
          cy,
          elapsed,
          a2In * a2Out,
          a3In * a3Out,
          convergeProgress
        );
      }

      // --- ACT 4: SERENE LUMINOUS ALABASTER-GOLD & CERULEAN SETTLING MOTES ---
      let motesStillAlive = false;
      if (elapsed >= T_ACT4) {
        motesStillAlive = updateAndDrawIdealMotes(ctx, motesRef.current, dt);
      }

      // Stop rAF completely once triumph is settled
      if (fired.triumph && (!motesStillAlive || elapsed >= T_TRIUMPH + 1.8)) {
        ctx.clearRect(0, 0, w, h);
        setCinematicRafActive(false);
        return;
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      soundEngine.stopCinematicAudio();
    };
  }, [reducedMotion, runId]);

  const showSkip = beat !== 'triumph';
  const isBreached = beat !== 'extract';
  const showExtractionCard = beat === 'extract' || beat === 'breach';
  const isFullCinemaDark = (darknessLevel > 0.06 || beat === 'act4') && beat !== 'triumph';

  return (
    <div
      data-testid="plato-reveal-stage"
      data-reveal-beat={beat}
      data-cinematic-raf={cinematicRafActive ? 'true' : 'false'}
      className={
        isFullCinemaDark
          ? 'fixed inset-0 z-50 pt-16 light-museum-table overflow-hidden flex flex-col items-center justify-center'
          : 'relative flex-1 w-full min-h-[calc(100vh-4rem)] overflow-hidden flex flex-col items-center justify-center'
      }
    >
      {/* ================= LAYER A: SUBTERRANEAN FIRELIT CAVERN BACKDROP (#120906) ================= */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          opacity: darknessLevel * (1 - idealSkyBlend * 0.94),
          background:
            'radial-gradient(ellipse 76% 66% at 50% 62%, #29140b 0%, #190c07 48%, #120906 100%)',
        }}
      />

      {/* ================= LAYER B: LUMINOUS CERULEAN-GOLD AEGEAN IDEAL SKY -> SUNLIT DAWN ================= */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          opacity: darknessLevel * idealSkyBlend,
          background:
            dawnRadius > 0.01
              ? `radial-gradient(circle at 50% 48%, rgba(255, 250, 232, 0) ${(dawnRadius * 48).toFixed(1)}%, rgba(36, 78, 132, 0.86) ${(dawnRadius * 76 + 18).toFixed(1)}%, #142a4a 100%)`
              : 'radial-gradient(ellipse 84% 72% at 50% 34%, #6ea8dc 0%, #2c5f98 38%, #183660 72%, #0e1e38 100%)',
        }}
      />

      {/* Quiet Sunlit Alabaster Gallery Illumination Halo behind settled Plato UR card */}
      <div
        className="absolute inset-0 pointer-events-none transition-opacity duration-700"
        style={{
          opacity: cardVisible ? (beat === 'triumph' ? 0.58 : 0.86) : 0,
          background:
            'radial-gradient(circle 460px at 50% 48%, rgba(255, 249, 224, 0.78) 0%, rgba(182, 214, 244, 0.22) 44%, transparent 78%)',
        }}
      />

      {/* BACK-STAGE PURE AEGEAN SUNLIGHT BLOOM (sits BEHIND card so portrait & dual-tone frame stay crisp) */}
      {climaxBloom > 0.01 && (
        <div
          className="absolute inset-0 pointer-events-none z-10"
          style={{
            opacity: climaxBloom,
            background:
              'radial-gradient(circle 560px at 50% 48%, rgba(255, 254, 244, 0.98) 0%, rgba(246, 226, 152, 0.56) 40%, rgba(188, 224, 252, 0.28) 72%, transparent 100%)',
          }}
        />
      )}

      {/* ================= CAMERA-CONTROLLED CINEMATIC STAGE ================= */}
      <div
        ref={cameraContainerRef}
        className="relative z-20 flex-1 w-full flex flex-col items-center justify-center will-change-transform"
      >
        <canvas
          ref={canvasRef}
          className="absolute inset-0 w-full h-full pointer-events-none z-10"
        />

        {/* ===== PHASE 0: SEAMLESS EXTRACTION & TWILIGHT-ALABASTER UR BREACH ===== */}
        {showExtractionCard && !reducedMotion && (
          <UrExtractionOverlay
            pack={pack}
            totalCards={totalCards}
            runId={runId}
            isBreached={isBreached}
            breachAccentHex="#f0d58c"
            breachGlowRgba="rgba(168, 210, 248, 0.58)"
            breachLabel="✦ 阿卡德米学园共鸣 · 洞穴之外的理念之光苏醒"
          />
        )}

        {/* ===== ACT 2 IDEAL WORLD MARGINALIA OVERLAY ===== */}
        {act2MarginaliaAlpha > 0.01 && (
          <div
            className="absolute inset-0 pointer-events-none z-20 flex items-center justify-center"
            style={{ opacity: act2MarginaliaAlpha }}
            aria-hidden="true"
          >
            <div className="relative w-full max-w-4xl h-[440px] px-6">
              {/* Top-Left Plato's Divided Line Mini Diagram */}
              <svg
                viewBox="0 0 180 140"
                className="hidden sm:block absolute top-8 left-8 w-[166px] h-[128px] opacity-86"
                fill="none"
              >
                <line x1="32" y1="16" x2="32" y2="116" stroke="#fff5d2" strokeWidth="1.2" />
                <line x1="22" y1="74" x2="42" y2="74" stroke="#fff8de" strokeWidth="1.4" />
                <line x1="26" y1="42" x2="38" y2="42" stroke="#c8e6ff" strokeWidth="0.9" />
                <line x1="26" y1="98" x2="38" y2="98" stroke="#c8e6ff" strokeWidth="0.9" />
                <circle cx="32" cy="16" r="2.6" fill="#fffbe6" />
                <circle cx="32" cy="74" r="2.2" fill="#f5d47a" />
                <g fill="#fff6d8" fontFamily="Cormorant Garamond, Georgia, serif" fontSize="9.5" fontWeight="600">
                  <text x="48" y="33">ΝΟΗΣΙΣ · Ideal Forms</text>
                  <text x="48" y="61">ΔΙΑΝΟΙΑ · Geometry</text>
                  <text x="48" y="90" fill="#d4ebff">ΠΙΣΤΙΣ · Sensibles</text>
                  <text x="48" y="112" fill="#bad8f5">ΕΙΚΑΣΙΑ · Shadows</text>
                </g>
              </svg>

              {/* Top-Right Republic Book VII & Academy Lintel Inscription */}
              <div className="absolute top-12 right-8 sm:right-12 text-right">
                <div className="font-mono-archival text-xs sm:text-base tracking-[0.16em] text-[#fff8dc]/95 drop-shadow-[0_2px_10px_rgba(14,32,62,0.55)]">
                  ΑΓΕΩΜΕΤΡΗΤΟΣ ΜΗΔΕΙΣ ΕΙΣΙΤΩ
                </div>
                <div className="font-editorial italic text-xs sm:text-sm tracking-[0.16em] text-[#d6ecff]/88 mt-1">
                  ΠΟΛΙΤΕΙΑ · LIB. VII · Allegoria Specus
                </div>
              </div>

              {/* Bottom-Left Academy Date Stamp */}
              <div className="hidden sm:block absolute bottom-20 left-12">
                <div className="font-mono-archival text-xs tracking-[0.22em] text-[#f5e5b8]/85">
                  ACADEMY OF ATHENS · 387 BCE
                </div>
              </div>

              {/* Bottom-Right Ideal Form Tag */}
              <div className="hidden sm:block absolute bottom-20 right-12 text-right">
                <div className="font-editorial italic text-xs tracking-[0.18em] text-[#e6f3ff]/84">
                  ΤÒ ἈΓΑΘΌΝ · FIVE PLATONIC SOLIDS
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ===== ACT 4 & QUIET MUSEUM APPRECIATION: WEIGHTED HERO PLATO UR CARD ===== */}
        {cardVisible && (
          <UrTriumphView
            character={character}
            isNew={isNew}
            totalCards={totalCards}
            runId={runId}
            reducedMotion={reducedMotion}
            headerVisible={headerVisible}
            controlsReady={controlsReady}
            heroFlipped={heroFlipped}
            onFlipChange={setHeroFlipped}
            epigraph="“离开洞穴中的阴影，抬头直视理念世界的永恒太阳。”"
            inspectionHint="拖动倾斜细赏阴影至天光双色浮雕与倾角显现的洞穴寓言、线段比喻隐藏烫金 · 点击或横滑翻看背面档案"
            themeAccentColor="#495484"
            onViewAllResults={onViewAllResults}
            onDrawAgain={onDrawAgain}
          />
        )}
      </div>

      {/* ================= EDITORIAL SUBTITLE LAYER ================= */}
      {epigraphMode === 'darkness' && !cardVisible && (
        <div
          data-testid="plato-act-subtitle"
          className="absolute bottom-12 sm:bottom-16 inset-x-4 z-30 flex flex-col items-center text-center pointer-events-none"
        >
          <p
            className={`font-editorial italic text-base sm:text-xl tracking-[0.22em] transition-colors duration-700 ${
              idealSkyBlend > 0.45
                ? 'text-[#fffbe8]/95 drop-shadow-[0_2px_16px_rgba(14,34,68,0.68)]'
                : 'text-[#f8dec0]/92 drop-shadow-[0_2px_16px_rgba(0,0,0,0.9)]'
            }`}
          >
            {idealSkyBlend > 0.45
              ? '“冲破幽暗洞口，万物在永恒理念的晴空中显露真形……”'
              : '“洞壁摇曳的火影，不过是真实世界的微弱投射……”'}
          </p>
        </div>
      )}

      {epigraphMode === 'light' && !headerVisible && (
        <div
          data-testid="plato-dawn-epigraph"
          className="absolute bottom-12 sm:bottom-16 inset-x-4 z-30 flex flex-col items-center text-center pointer-events-none"
        >
          <p className="ur-banner-reveal font-editorial italic text-base sm:text-xl tracking-[0.2em] text-[#3a4678] drop-shadow-[0_2px_18px_rgba(255,252,238,0.96)]">
            “离开洞穴中的阴影，抬头直视理念世界的永恒太阳。”
          </p>
        </div>
      )}

      {/* ================= SKIP CINEMATIC BUTTON ================= */}
      {showSkip && <UrSkipButton darknessLevel={darknessLevel} onSkip={jumpToQuietTriumph} />}
    </div>
  );
};
