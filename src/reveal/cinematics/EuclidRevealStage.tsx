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

type EuclidBeat = 'extract' | 'breach' | 'act1' | 'act2' | 'act3' | 'act4' | 'triumph';

// Seamless single-shot wall-clock timeline (~7.85s)
const T_BREACH = 0.76;
const T_ACT1 = 1.42; // 公理之始：无维奇点 -> 直线公设 I -> 黄铜圆规画圆公设 III
const T_ACT2 = 2.95; // 演绎万物：双圆鱼形与等边三角形 -> 勾股定理面积证法 -> 黄金螺旋 -> 3D柏拉图多面体
const T_ACT3 = 4.72; // 永恒秩序：帕特农黄金比例网格与尺规向量汇聚为白金蓝金卡框
const T_ACT4 = 6.22; // 公理永恒：爱琴海大理石晨曦径向展开 + 诗句先现
const T_CARD_EMERGE = 6.42; // 欧几里得 UR 卡牌庄严浮现
const T_TRIUMPH = 7.85; // 静谧博物馆鉴赏态，按钮轻柔浮现，粒子收束并停止 rAF

const PHI = (1 + Math.sqrt(5)) / 2;

interface Vec3 {
  x: number;
  y: number;
  z: number;
}

interface PolyhedronMesh {
  vertices: Vec3[];
  edges: [number, number][];
}

function buildPolyhedron(rawVerts: Vec3[], edgeDistSqMax: number): PolyhedronMesh {
  const edges: [number, number][] = [];
  for (let i = 0; i < rawVerts.length; i++) {
    for (let j = i + 1; j < rawVerts.length; j++) {
      const dx = rawVerts[i].x - rawVerts[j].x;
      const dy = rawVerts[i].y - rawVerts[j].y;
      const dz = rawVerts[i].z - rawVerts[j].z;
      const d2 = dx * dx + dy * dy + dz * dz;
      if (d2 > 0.01 && d2 < edgeDistSqMax) {
        edges.push([i, j]);
      }
    }
  }
  const vertices = rawVerts.map((v) => {
    const len = Math.hypot(v.x, v.y, v.z) || 1;
    return { x: v.x / len, y: v.y / len, z: v.z / len };
  });
  return { vertices, edges };
}

// Regular Platonic Icosahedron (12 vertices, 30 exact edges)
const ICOSAHEDRON_MESH: PolyhedronMesh = (() => {
  const raw: Vec3[] = [];
  const signs = [-1, 1];
  for (const s1 of signs) {
    for (const s2 of signs) {
      raw.push({ x: 0, y: s1, z: s2 * PHI });
      raw.push({ x: s1, y: s2 * PHI, z: 0 });
      raw.push({ x: s2 * PHI, y: 0, z: s1 });
    }
  }
  // Exact unnormalized edge length squared = 4.0
  return buildPolyhedron(raw, 4.25);
})();

// Regular Platonic Dodecahedron (20 vertices, 30 exact edges)
const DODECAHEDRON_MESH: PolyhedronMesh = (() => {
  const raw: Vec3[] = [];
  const signs = [-1, 1];
  const invPhi = 1 / PHI;
  for (const sx of signs) {
    for (const sy of signs) {
      for (const sz of signs) {
        raw.push({ x: sx, y: sy, z: sz });
      }
    }
  }
  for (const s1 of signs) {
    for (const s2 of signs) {
      raw.push({ x: 0, y: s1 * invPhi, z: s2 * PHI });
      raw.push({ x: s1 * invPhi, y: s2 * PHI, z: 0 });
      raw.push({ x: s2 * PHI, y: 0, z: s1 * invPhi });
    }
  }
  // Exact unnormalized edge length squared = 4 / PHI^2 ≈ 1.5279
  return buildPolyhedron(raw, 1.75);
})();

interface EuclidMote {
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
  kind: 'star' | 'diamond';
}

interface AmbientDust {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  phase: number;
}

function projectPolyhedronVertex(
  v: Vec3,
  rotX: number,
  rotY: number,
  rotZ: number,
  radius: number,
  cx: number,
  cy: number
): { x: number; y: number; z: number } {
  const cosY = Math.cos(rotY);
  const sinY = Math.sin(rotY);
  const x1 = v.x * cosY + v.z * sinY;
  const z1 = -v.x * sinY + v.z * cosY;

  const cosX = Math.cos(rotX);
  const sinX = Math.sin(rotX);
  const y2 = v.y * cosX - z1 * sinX;
  const z2 = v.y * sinX + z1 * cosX;

  const cosZ = Math.cos(rotZ);
  const sinZ = Math.sin(rotZ);
  const x3 = x1 * cosZ - y2 * sinZ;
  const y3 = x1 * sinZ + y2 * cosZ;

  const persp = 3.1 / (3.1 - z2);
  return {
    x: cx + x3 * radius * persp,
    y: cy + y3 * radius * persp,
    z: z2,
  };
}

function draw3DPlatonicSolid(
  ctx: CanvasRenderingContext2D,
  mesh: PolyhedronMesh,
  cx: number,
  cy: number,
  radius: number,
  rotX: number,
  rotY: number,
  rotZ: number,
  alpha: number,
  primaryRgb: string,
  accentRgb: string
): void {
  if (alpha <= 0.01 || radius <= 2) return;
  const projected = mesh.vertices.map((v) =>
    projectPolyhedronVertex(v, rotX, rotY, rotZ, radius, cx, cy)
  );

  ctx.save();
  // Subtle geometric aura behind polyhedron
  const aura = ctx.createRadialGradient(cx, cy, radius * 0.1, cx, cy, radius * 1.45);
  aura.addColorStop(0, `rgba(${primaryRgb}, ${(0.16 * alpha).toFixed(3)})`);
  aura.addColorStop(0.6, `rgba(${accentRgb}, ${(0.06 * alpha).toFixed(3)})`);
  aura.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = aura;
  ctx.beginPath();
  ctx.arc(cx, cy, radius * 1.45, 0, Math.PI * 2);
  ctx.fill();

  // Sort edges back-to-front by average z for authentic 3D depth perception
  const sortedEdges = mesh.edges
    .map(([a, b]) => ({
      a,
      b,
      avgZ: (projected[a].z + projected[b].z) * 0.5,
    }))
    .sort((e1, e2) => e1.avgZ - e2.avgZ);

  ctx.lineCap = 'round';
  for (const edge of sortedEdges) {
    const p1 = projected[edge.a];
    const p2 = projected[edge.b];
    const depth = clamp01((edge.avgZ + 1) * 0.5); // 0 = far back, 1 = front
    const lineAlpha = (0.14 + depth * 0.72) * alpha;
    ctx.strokeStyle =
      depth > 0.52
        ? `rgba(${primaryRgb}, ${lineAlpha.toFixed(3)})`
        : `rgba(${accentRgb}, ${(lineAlpha * 0.78).toFixed(3)})`;
    ctx.lineWidth = 0.75 + depth * 0.95;
    if (depth < 0.36) {
      ctx.setLineDash([3, 3.5]);
    } else {
      ctx.setLineDash([]);
    }
    ctx.beginPath();
    ctx.moveTo(p1.x, p1.y);
    ctx.lineTo(p2.x, p2.y);
    ctx.stroke();
  }
  ctx.setLineDash([]);

  // Illuminated front-hemisphere vertices
  for (const p of projected) {
    const depth = clamp01((p.z + 1) * 0.5);
    if (depth < 0.32) continue;
    ctx.fillStyle = `rgba(255, 248, 224, ${((0.25 + depth * 0.68) * alpha).toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 1.1 + depth * 1.1, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

/**
 * Draw an articulated Alexandrian brass drafting compass anchoring at (originX, originY)
 * and sweeping its drafting needle smoothly to (tipX, tipY).
 */
function drawBrassDraftingCompass(
  ctx: CanvasRenderingContext2D,
  originX: number,
  originY: number,
  tipX: number,
  tipY: number,
  alpha: number
): void {
  if (alpha <= 0.01) return;
  const dx = tipX - originX;
  const dy = tipY - originY;
  const dist = Math.hypot(dx, dy);
  const legLen = Math.max(dist * 1.18, 96);

  // Hinge apex sits elevated above the chord midpoint in drafting perspective
  const midX = (originX + tipX) * 0.5;
  const midY = (originY + tipY) * 0.5;
  const lift = Math.sqrt(Math.max(120, legLen * legLen - dist * dist * 0.25));
  // Subtle perspective lean slightly upward-left so compass reads cleanly in 3D space
  const hingeX = midX - dy * 0.14;
  const hingeY = midY - lift * 0.88;

  ctx.save();
  ctx.globalAlpha = alpha;

  const brassGrad = ctx.createLinearGradient(hingeX - 18, hingeY - 12, tipX, tipY);
  brassGrad.addColorStop(0, '#fff5d1');
  brassGrad.addColorStop(0.42, '#dec074');
  brassGrad.addColorStop(0.78, '#a68238');
  brassGrad.addColorStop(1, '#f3e1ab');

  // Top knurled handle stem
  ctx.strokeStyle = brassGrad;
  ctx.lineWidth = 3.2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(hingeX, hingeY - 22);
  ctx.lineTo(hingeX, hingeY - 7);
  ctx.stroke();

  // Helper to draw a sculpted tapered compass leg
  const drawLeg = (tx: number, ty: number, isStylus: boolean) => {
    const vx = tx - hingeX;
    const vy = ty - hingeY;
    const len = Math.hypot(vx, vy) || 1;
    const nx = -vy / len;
    const ny = vx / len;

    ctx.fillStyle = brassGrad;
    ctx.beginPath();
    ctx.moveTo(hingeX + nx * 3.8, hingeY + ny * 3.8);
    ctx.lineTo(tx + nx * 0.65, ty + ny * 0.65);
    ctx.lineTo(tx, ty);
    ctx.lineTo(tx - nx * 0.65, ty - ny * 0.65);
    ctx.lineTo(hingeX - nx * 3.8, hingeY - ny * 3.8);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = 'rgba(255, 249, 226, 0.72)';
    ctx.lineWidth = 0.75;
    ctx.stroke();

    // Precision steel needle tip
    const steelStart = 0.84;
    ctx.strokeStyle = isStylus ? '#edf6ff' : '#cfdced';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(lerp(hingeX, tx, steelStart), lerp(hingeY, ty, steelStart));
    ctx.lineTo(tx, ty);
    ctx.stroke();
  };

  drawLeg(originX, originY, false);
  drawLeg(tipX, tipY, true);

  // Curved brass wing-screw calibration arc spanning between the two legs
  const l1x = lerp(hingeX, originX, 0.48);
  const l1y = lerp(hingeY, originY, 0.48);
  const l2x = lerp(hingeX, tipX, 0.48);
  const l2y = lerp(hingeY, tipY, 0.48);
  ctx.strokeStyle = 'rgba(244, 218, 146, 0.78)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(l1x, l1y);
  ctx.quadraticCurveTo((l1x + l2x) * 0.5, (l1y + l2y) * 0.5 + 12, l2x, l2y);
  ctx.stroke();

  // Ornate circular hinge medallion
  ctx.fillStyle = '#182b4d';
  ctx.strokeStyle = '#ffefc2';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.arc(hingeX, hingeY, 7.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#fff6d8';
  ctx.beginPath();
  ctx.arc(hingeX, hingeY, 2.4, 0, Math.PI * 2);
  ctx.fill();

  // Luminous drafting stylus contact spark
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const spark = ctx.createRadialGradient(tipX, tipY, 0.5, tipX, tipY, 16);
  spark.addColorStop(0, 'rgba(255, 255, 255, 0.96)');
  spark.addColorStop(0.35, 'rgba(176, 218, 255, 0.55)');
  spark.addColorStop(1, 'rgba(120, 176, 240, 0)');
  ctx.fillStyle = spark;
  ctx.beginPath();
  ctx.arc(tipX, tipY, 16, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.restore();
}

/**
 * Draw animated Pythagorean Theorem (Elements Book I Prop. 47) geometric square proof.
 * Squares on legs a, b and hypotenuse c extrude smoothly outward, with Euclid's altitude
 * line bisecting c² into matching sapphire (a²) and brass-gold (b²) proof regions.
 */
function drawPythagoreanProof(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  scale: number,
  progress: number,
  alpha: number
): void {
  if (alpha <= 0.01 || progress <= 0.01) return;

  // Classic 3-4-5 right triangle centered nicely around (cx, cy)
  const legA = scale * 0.58; // vertical leg (3)
  const legB = scale * 0.7733; // horizontal leg (4)
  // Place right angle C at lower-left so hypotenuse faces up-right cleanly
  const C = { x: cx - legB * 0.42, y: cy + legA * 0.42 };
  const A = { x: C.x, y: C.y - legA };
  const B = { x: C.x + legB, y: C.y };

  const triT = easeOutCubic(smoothstep(0.0, 0.28, progress));
  const sqABT = easeOutCubic(smoothstep(0.2, 0.62, progress));
  const sqCT = easeOutCubic(smoothstep(0.36, 0.82, progress));
  const splitT = easeOutCubic(smoothstep(0.68, 1.0, progress));

  ctx.save();
  ctx.globalAlpha = alpha;

  // 1. Square a² extending left from vertical leg AC
  if (sqABT > 0.01) {
    const ext = legA * sqABT;
    ctx.fillStyle = `rgba(92, 152, 224, ${(0.22 * sqABT).toFixed(3)})`;
    ctx.strokeStyle = `rgba(182, 218, 255, ${(0.84 * sqABT).toFixed(3)})`;
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.moveTo(A.x, A.y);
    ctx.lineTo(C.x, C.y);
    ctx.lineTo(C.x - ext, C.y);
    ctx.lineTo(A.x - ext, A.y);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Square b² extending downward from horizontal leg CB
    const extB = legB * sqABT;
    ctx.fillStyle = `rgba(226, 186, 102, ${(0.2 * sqABT).toFixed(3)})`;
    ctx.strokeStyle = `rgba(246, 218, 146, ${(0.84 * sqABT).toFixed(3)})`;
    ctx.beginPath();
    ctx.moveTo(C.x, C.y);
    ctx.lineTo(B.x, B.y);
    ctx.lineTo(B.x, B.y + extB);
    ctx.lineTo(C.x, C.y + extB);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // 2. Square c² extending outward perpendicular to hypotenuse AB
  const hx = B.x - A.x; // +legB
  const hy = B.y - A.y; // +legA
  // Outward normal pointing up-right: (hy, -hx) = (legA, -legB)
  const nx = hy;
  const ny = -hx;

  if (sqCT > 0.01) {
    const P1 = { x: A.x + nx * sqCT, y: A.y + ny * sqCT };
    const P2 = { x: B.x + nx * sqCT, y: B.y + ny * sqCT };

    // Foot of altitude from right angle C onto hypotenuse AB:
    // t = ((C-A)·(B-A)) / |B-A|^2 = (legA^2) / (legA^2 + legB^2) = 9/25 = 0.36
    const footRatio = (legA * legA) / (legA * legA + legB * legB);
    const H = { x: lerp(A.x, B.x, footRatio), y: lerp(A.y, B.y, footRatio) };
    const HOut = { x: H.x + nx * sqCT, y: H.y + ny * sqCT };

    // Left sub-rectangle of c² (= a², sapphire luminous fill)
    ctx.fillStyle = `rgba(104, 168, 240, ${(0.18 + splitT * 0.14).toFixed(3)})`;
    ctx.beginPath();
    ctx.moveTo(A.x, A.y);
    ctx.lineTo(H.x, H.y);
    ctx.lineTo(HOut.x, HOut.y);
    ctx.lineTo(P1.x, P1.y);
    ctx.closePath();
    ctx.fill();

    // Right sub-rectangle of c² (= b², antique gold luminous fill)
    ctx.fillStyle = `rgba(238, 198, 114, ${(0.14 + splitT * 0.14).toFixed(3)})`;
    ctx.beginPath();
    ctx.moveTo(H.x, H.y);
    ctx.lineTo(B.x, B.y);
    ctx.lineTo(P2.x, P2.y);
    ctx.lineTo(HOut.x, HOut.y);
    ctx.closePath();
    ctx.fill();

    // Crisp platinum perimeter of hypotenuse square c²
    ctx.strokeStyle = `rgba(238, 246, 255, ${(0.92 * sqCT).toFixed(3)})`;
    ctx.lineWidth = 1.45;
    ctx.beginPath();
    ctx.moveTo(A.x, A.y);
    ctx.lineTo(B.x, B.y);
    ctx.lineTo(P2.x, P2.y);
    ctx.lineTo(P1.x, P1.y);
    ctx.closePath();
    ctx.stroke();

    // Euclid's altitude proof bisector C -> H -> HOut
    if (splitT > 0.02) {
      const endX = lerp(C.x, HOut.x, splitT);
      const endY = lerp(C.y, HOut.y, splitT);
      ctx.strokeStyle = `rgba(255, 241, 192, ${(0.88 * splitT).toFixed(3)})`;
      ctx.lineWidth = 1.25;
      ctx.setLineDash([4, 3.5]);
      ctx.beginPath();
      ctx.moveTo(C.x, C.y);
      ctx.lineTo(endX, endY);
      ctx.stroke();
      ctx.setLineDash([]);
    }
  }

  // 3. Central 3-4-5 right triangle & crisp right-angle marker
  if (triT > 0.01) {
    ctx.fillStyle = `rgba(237, 244, 252, ${(0.12 * triT).toFixed(3)})`;
    ctx.strokeStyle = `rgba(255, 252, 242, ${(0.95 * triT).toFixed(3)})`;
    ctx.lineWidth = 1.8;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(A.x, A.y);
    ctx.lineTo(C.x, C.y);
    ctx.lineTo(B.x, B.y);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    const rMark = Math.max(7, scale * 0.11);
    ctx.strokeStyle = `rgba(255, 234, 174, ${(0.88 * triT).toFixed(3)})`;
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(C.x, C.y - rMark);
    ctx.lineTo(C.x + rMark, C.y - rMark);
    ctx.lineTo(C.x + rMark, C.y);
    ctx.stroke();
  }

  ctx.restore();
}

/**
 * Draw a mathematically exact Golden Spiral (φ = 1.6180339...) uncurling progressively
 * along nested golden-rectangle quarter arcs.
 */
function drawGoldenSpiral(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  baseR: number,
  progress: number,
  alpha: number
): void {
  if (alpha <= 0.01 || progress <= 0.01) return;
  ctx.save();
  ctx.globalAlpha = alpha;

  // Logarithmic golden spiral centered harmonically at (cx, cy): r(θ) = r0 * φ^(2θ / π)
  const maxTheta = Math.PI * 2.55 * easeOutCubic(progress);
  const steps = 96;
  const rStart = baseR * 0.075;

  // Subtle concentric golden ratio reference rings
  for (let k = 0; k < 3; k++) {
    const rr = baseR * (0.38 + k * 0.28);
    ctx.strokeStyle = `rgba(174, 210, 248, ${(0.16 * alpha * progress).toFixed(3)})`;
    ctx.lineWidth = 0.75;
    ctx.setLineDash([2.5, 5]);
    ctx.beginPath();
    ctx.arc(cx, cy, rr, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.setLineDash([]);

  // Luminous platinum-to-gold spiral curve
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const grad = ctx.createLinearGradient(cx - baseR, cy - baseR, cx + baseR, cy + baseR);
  grad.addColorStop(0, 'rgba(182, 216, 252, 0.45)');
  grad.addColorStop(0.5, 'rgba(242, 218, 148, 0.88)');
  grad.addColorStop(1, 'rgba(255, 250, 232, 0.96)');

  ctx.strokeStyle = grad;
  ctx.lineWidth = 1.75;
  ctx.lineCap = 'round';
  ctx.beginPath();
  let tipX = cx;
  let tipY = cy;
  for (let i = 0; i <= steps; i++) {
    const theta = (i / steps) * maxTheta;
    const r = rStart * Math.pow(PHI, (2 * theta) / Math.PI);
    if (r > baseR * 1.18) break;
    const x = cx + Math.cos(theta - Math.PI * 0.75) * r;
    const y = cy + Math.sin(theta - Math.PI * 0.75) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
    tipX = x;
    tipY = y;
  }
  ctx.stroke();

  // Leading golden point at spiral frontier
  const tipGlow = ctx.createRadialGradient(tipX, tipY, 0.5, tipX, tipY, 10);
  tipGlow.addColorStop(0, 'rgba(255, 252, 236, 0.95)');
  tipGlow.addColorStop(0.45, 'rgba(242, 212, 132, 0.45)');
  tipGlow.addColorStop(1, 'rgba(242, 212, 132, 0)');
  ctx.fillStyle = tipGlow;
  ctx.beginPath();
  ctx.arc(tipX, tipY, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.restore();
}

/**
 * Draw Act 3 Parthenon-proportioned classical Euclidean lattice aligning in harmonic
 * radial symmetry and drawing crisp straightedge vectors inward into the UR card frame.
 */
function drawParthenonEuclideanLattice(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  cx: number,
  cy: number,
  act3Progress: number,
  convergeProgress: number,
  alpha: number
): void {
  if (alpha <= 0.01) return;
  const cardW = Math.min(340, w * 0.62);
  const cardH = cardW * 1.45;
  const rx = cx - cardW / 2;
  const ry = cy - cardH / 2;

  const latticeReveal = easeOutCubic(smoothstep(0.0, 0.55, act3Progress));
  const outerFade = 1 - smoothstep(0.58, 1.0, convergeProgress) * 0.65;

  ctx.save();
  ctx.globalAlpha = alpha;

  // 1. Harmonic radial compass circles centered on card geometry
  const ringRadii = [cardW * 0.52, cardW * 0.76, cardW * 1.02];
  for (let i = 0; i < ringRadii.length; i++) {
    const r = ringRadii[i] * lerp(1.26, 1.0, convergeProgress);
    const sweep = clamp01(latticeReveal * 1.3 - i * 0.14);
    if (sweep <= 0.01) continue;
    ctx.strokeStyle =
      i === 1
        ? `rgba(235, 212, 146, ${(0.42 * outerFade).toFixed(3)})`
        : `rgba(176, 210, 248, ${(0.28 * outerFade).toFixed(3)})`;
    ctx.lineWidth = i === 1 ? 1.25 : 0.85;
    if (i === 2) ctx.setLineDash([4, 6]);
    ctx.beginPath();
    ctx.arc(cx, cy, r, -Math.PI * 0.5, -Math.PI * 0.5 + Math.PI * 2 * sweep);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  // 2. Parthenon golden-ratio pediment & fluted vertical column guides framing the card
  const templeW = cardW * lerp(1.48, 1.04, convergeProgress);
  const templeH = cardH * lerp(1.16, 1.02, convergeProgress);
  const tx = cx - templeW / 2;
  const ty = cy - templeH / 2;
  const pedimentPeakY = ty - Math.min(48, h * 0.075) * (1 - convergeProgress * 0.65);

  ctx.strokeStyle = `rgba(214, 232, 252, ${(0.36 * latticeReveal * outerFade).toFixed(3)})`;
  ctx.lineWidth = 1;
  // Classical triangular pediment gable above card
  ctx.beginPath();
  ctx.moveTo(tx - 16, ty);
  ctx.lineTo(cx, pedimentPeakY);
  ctx.lineTo(tx + templeW + 16, ty);
  ctx.closePath();
  ctx.stroke();

  // Golden-section column flutes (8 Doric vertical proportions)
  const colCount = 6;
  for (let i = 0; i <= colCount; i++) {
    const x = tx + (templeW * i) / colCount;
    const isOuter = i === 0 || i === colCount;
    ctx.strokeStyle = isOuter
      ? `rgba(238, 216, 152, ${(0.44 * latticeReveal * outerFade).toFixed(3)})`
      : `rgba(156, 196, 240, ${(0.18 * latticeReveal * outerFade).toFixed(3)})`;
    ctx.lineWidth = isOuter ? 1.15 : 0.7;
    ctx.beginPath();
    ctx.moveTo(x, ty);
    ctx.lineTo(x, ty + templeH * latticeReveal);
    ctx.stroke();
  }

  // 3. 12-fold straightedge vectors shooting precisely through origin & locking onto the 4 card corners
  const corners = [
    { x: rx, y: ry },
    { x: rx + cardW, y: ry },
    { x: rx + cardW, y: ry + cardH },
    { x: rx, y: ry + cardH },
  ];

  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < corners.length; i++) {
    const c = corners[i];
    const dirX = c.x - cx;
    const dirY = c.y - cy;
    const startScale = lerp(1.9, 1.0, easeInOutSine(convergeProgress));
    const sx = cx + dirX * startScale;
    const sy = cy + dirY * startScale;

    const vecGrad = ctx.createLinearGradient(sx, sy, c.x, c.y);
    vecGrad.addColorStop(0, 'rgba(132, 186, 246, 0)');
    vecGrad.addColorStop(0.5, `rgba(222, 238, 255, ${(0.68 * latticeReveal).toFixed(3)})`);
    vecGrad.addColorStop(1, `rgba(255, 238, 178, ${(0.92 * latticeReveal).toFixed(3)})`);

    ctx.strokeStyle = vecGrad;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(c.x, c.y);
    ctx.stroke();

    // Precision compass corner lock rings on the 4 card corners
    if (convergeProgress > 0.16) {
      const lockA = smoothstep(0.16, 0.78, convergeProgress);
      ctx.strokeStyle = `rgba(244, 224, 162, ${(0.85 * lockA).toFixed(3)})`;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(c.x, c.y, 10 * (1.4 - lockA * 0.4), 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = `rgba(255, 252, 238, ${(0.9 * lockA).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(c.x, c.y, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();

  // 4. Converging Platinum-Sapphire-Gold UR Card Silhouette
  drawConvergingCardFrame(
    ctx,
    w,
    cx,
    cy,
    convergeProgress,
    '#edf4fc',
    '#7aa8dc',
    '#edd28c'
  );

  ctx.restore();
}

/**
 * Exclusive 4-Act Flagship Cinematic for Euclid of Alexandria (UR · 欧几里得 · 公理与永恒)
 *
 * Wall-clock synced timeline (~7.85s) + clamped deltaTime physics:
 * - Act 1: Aegean cobalt void -> dimensionless Point -> straight Line (Postulate I) -> brass Compass Circle (Postulate III)
 * - Act 2: Vesica Piscis & Equilateral Triangle -> animated Pythagorean squares -> Golden Spiral -> 3D Icosahedron & Dodecahedron
 * - Act 3: Parthenon Euclidean harmonic lattice & straightedge vectors converging into UR card silhouette
 * - Act 4 -> Triumph: Sunlit Carrara marble & sapphire-gold dawn -> weighted 3D Euclid UR card -> settling geometric motes & rAF stop
 */
export const EuclidRevealStage: React.FC<RevealStageProps> = ({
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
  const [beat, setBeat] = useState<EuclidBeat>(reducedMotion ? 'act1' : 'extract');
  const [heroFlipped, setHeroFlipped] = useState(false);
  const [cardVisible, setCardVisible] = useState(false);
  const [headerVisible, setHeaderVisible] = useState(false);
  const [controlsReady, setControlsReady] = useState(false);
  const [epigraphMode, setEpigraphMode] = useState<'none' | 'axiom' | 'eternal'>('none');
  const [darknessLevel, setDarknessLevel] = useState(0);
  const [dawnRadius, setDawnRadius] = useState(0);
  const [climaxBloom, setClimaxBloom] = useState(0);
  const [act2MarginaliaAlpha, setAct2MarginaliaAlpha] = useState(0);
  const [cinematicRafActive, setCinematicRafActive] = useState(true);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const cameraContainerRef = useRef<HTMLDivElement>(null);
  const cameraRef = useRef(new CameraRig());
  const dustRef = useRef<AmbientDust[]>([]);
  const motesRef = useRef<EuclidMote[]>([]);
  const skippedRef = useRef(false);
  const triumphNotifiedRef = useRef(false);
  const onReachedTriumphRef = useRef(onReachedTriumph);
  onReachedTriumphRef.current = onReachedTriumph;

  const jumpToQuietTriumph = useCallback(() => {
    skippedRef.current = true;
    soundEngine.stopCinematicAudio();
    cameraRef.current.reset();
    motesRef.current = [];
    setBeat('triumph');
    setDarknessLevel(0);
    setDawnRadius(1);
    setClimaxBloom(0);
    setAct2MarginaliaAlpha(0);
    setEpigraphMode('eternal');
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
    setDawnRadius(0);
    setEpigraphMode('axiom');
    setCardVisible(false);
    setHeaderVisible(false);
    setControlsReady(false);
    soundEngine.playUrThemeCue('euclid', 'act1');

    const t1 = window.setTimeout(() => {
      if (skippedRef.current) return;
      setBeat('act2');
      setAct2MarginaliaAlpha(0.86);
      soundEngine.playUrThemeCue('euclid', 'act2');
    }, 750);

    const t2 = window.setTimeout(() => {
      if (skippedRef.current) return;
      setBeat('act4');
      setAct2MarginaliaAlpha(0);
      setDarknessLevel(0);
      setDawnRadius(1);
      setEpigraphMode('eternal');
      setCardVisible(true);
      setHeaderVisible(true);
      soundEngine.playUrThemeCue('euclid', 'act4');
    }, 1550);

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

  // Full continuous 4-Act wall-clock timeline + clamped dt physics engine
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
    setDawnRadius(0);
    setClimaxBloom(0);
    setAct2MarginaliaAlpha(0);
    setCinematicRafActive(true);

    const camera = cameraRef.current;
    camera.reset();
    motesRef.current = [];

    const initSize = syncHighDpiCanvas(canvas, ctx);
    // Seed quiet floating marble-silver dust motes
    const dust: AmbientDust[] = [];
    for (let i = 0; i < 42; i++) {
      dust.push({
        x: Math.random() * initSize.w,
        y: Math.random() * initSize.h,
        vx: (Math.random() - 0.5) * 9,
        vy: -4 - Math.random() * 8,
        size: 0.8 + Math.random() * 1.6,
        alpha: 0.14 + Math.random() * 0.34,
        phase: Math.random() * Math.PI * 2,
      });
    }
    dustRef.current = dust;

    const spawnGeometricMotes = (cx: number, cy: number) => {
      const palette = ['#edf4fc', '#b7d4f6', '#edd492', '#ffffff', '#8ab4e6'];
      const motes: EuclidMote[] = [];
      for (let i = 0; i < 54; i++) {
        const ang = (Math.PI * 2 * i) / 54 + (Math.random() - 0.5) * 0.14;
        const speed = 110 + Math.random() * 290;
        motes.push({
          x: cx + (Math.random() - 0.5) * 20,
          y: cy + (Math.random() - 0.5) * 20,
          vx: Math.cos(ang) * speed,
          vy: Math.sin(ang) * speed - 22,
          size: 2.5 + Math.random() * 3.6,
          color: palette[i % palette.length],
          age: 0,
          maxAge: 1.45 + Math.random() * 1.05,
          rot: Math.random() * Math.PI * 2,
          rotVel: (Math.random() - 0.5) * 3.8,
          kind: i % 3 === 0 ? 'diamond' : 'star',
        });
      }
      motesRef.current = motes;
    };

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
      const unit = Math.min(w, h);

      // ===== 1. KEYFRAME AUDIO & BEAT TRIGGERS =====
      if (!fired.extract) {
        fired.extract = true;
        soundEngine.playCardExtractSlide();
        camera.setTarget(1.0, 0, 0);
      }
      if (!fired.breach && elapsed >= T_BREACH) {
        fired.breach = true;
        setBeat('breach');
        soundEngine.playUrThemeCue('euclid', 'breach');
        camera.triggerImpulse(2.6);
        camera.setTarget(1.028, 0, 0);
      }
      if (!fired.act1 && elapsed >= T_ACT1) {
        fired.act1 = true;
        setBeat('act1');
        setEpigraphMode('axiom');
        soundEngine.playUrThemeCue('euclid', 'act1');
        camera.setTarget(1.055, 0, 6);
      }
      if (!fired.act2 && elapsed >= T_ACT2) {
        fired.act2 = true;
        setBeat('act2');
        soundEngine.playUrThemeCue('euclid', 'act2');
        camera.triggerImpulse(1.8);
        camera.setTarget(1.01, 0, 0);
      }
      if (!fired.act3 && elapsed >= T_ACT3) {
        fired.act3 = true;
        setBeat('act3');
        setEpigraphMode('none');
        soundEngine.playUrThemeCue('euclid', 'act3');
        camera.setTarget(1.038, 0, 0);
      }
      if (!fired.act4 && elapsed >= T_ACT4) {
        fired.act4 = true;
        setBeat('act4');
        setEpigraphMode('eternal');
        soundEngine.playUrThemeCue('euclid', 'act4');
        camera.triggerImpulse(2.8);
        camera.setTarget(1.024, 0, 0);
        spawnGeometricMotes(cx, cy);
      }
      if (!fired.cardEmerge && elapsed >= T_CARD_EMERGE) {
        fired.cardEmerge = true;
        setCardVisible(true);
        camera.setTarget(1.0, 0, 0);
      }
      if (!fired.headerReveal && elapsed >= T_CARD_EMERGE + 0.68) {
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

      // ===== 3. CONTINUOUS AEGEAN INDIGO DARKNESS -> CARRARA MARBLE DAWN =====
      const darkIn = smoothstep(T_BREACH + 0.08, T_ACT1 + 0.14, elapsed);
      const darkOut = 1 - smoothstep(T_ACT4 + 0.08, T_ACT4 + 1.15, elapsed);
      const nextDark = Number((darkIn * darkOut).toFixed(2));
      if (Math.abs(nextDark - lastDarkness) >= 0.02) {
        lastDarkness = nextDark;
        setDarknessLevel(nextDark);
      }

      const nextDawn = Number(smoothstep(T_ACT4, T_ACT4 + 1.12, elapsed).toFixed(2));
      if (Math.abs(nextDawn - lastDawn) >= 0.02) {
        lastDawn = nextDawn;
        setDawnRadius(nextDawn);
      }

      let nextBloom = 0;
      if (elapsed >= T_ACT4 - 0.12 && elapsed <= T_ACT4 + 1.38) {
        const rise = smoothstep(T_ACT4 - 0.12, T_ACT4 + 0.22, elapsed);
        const fall = 1 - smoothstep(T_ACT4 + 0.34, T_ACT4 + 1.38, elapsed);
        nextBloom = Number((rise * fall * 0.86).toFixed(2));
      }
      if (Math.abs(nextBloom - lastBloom) >= 0.02) {
        lastBloom = nextBloom;
        setClimaxBloom(nextBloom);
      }

      const mIn = smoothstep(T_ACT2 + 0.2, T_ACT2 + 0.68, elapsed);
      const mOut = 1 - smoothstep(T_ACT3 - 0.24, T_ACT3 + 0.2, elapsed);
      const nextMarg = Number((mIn * mOut).toFixed(2));
      if (Math.abs(nextMarg - lastMarginalia) >= 0.02) {
        lastMarginalia = nextMarg;
        setAct2MarginaliaAlpha(nextMarg);
      }

      // ===== 4. CONTINUOUS HIGH-DPI CANVAS COMPOSITION =====
      ctx.clearRect(0, 0, w, h);

      // Quiet ambient Aegean drafting motes during Acts 1–3
      const ambientAlpha =
        smoothstep(T_ACT1 - 0.12, T_ACT1 + 0.25, elapsed) *
        (1 - smoothstep(T_ACT4 - 0.1, T_ACT4 + 0.35, elapsed));
      if (ambientAlpha > 0.01) {
        ctx.save();
        for (const d of dustRef.current) {
          d.x += (d.vx + Math.sin(elapsed * 0.7 + d.phase) * 3) * dt;
          d.y += d.vy * dt;
          if (d.y < 10) {
            d.y = h - 10;
            d.x = Math.random() * w;
          }
          if (d.x < 0) d.x = w;
          if (d.x > w) d.x = 0;
          const tw = 0.6 + 0.4 * Math.sin(elapsed * 2.1 + d.phase);
          ctx.fillStyle = `rgba(218, 234, 255, ${(d.alpha * tw * ambientAlpha).toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(d.x, d.y, d.size, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      const baseCircleR = Math.min(138, Math.max(74, unit * 0.215));

      // --- ACT 1: DIMENSIONLESS POINT -> STRAIGHT LINE (POSTULATE I) -> BRASS COMPASS CIRCLE (POSTULATE III) ---
      if (elapsed >= T_ACT1 - 0.14 && elapsed <= T_ACT2 + 0.55) {
        const a1In = smoothstep(T_ACT1 - 0.12, T_ACT1 + 0.18, elapsed);
        const a1Out = 1 - smoothstep(T_ACT2 + 0.05, T_ACT2 + 0.5, elapsed);
        const act1Alpha = a1In * a1Out;

        const tAct1 = clamp01((elapsed - T_ACT1) / (T_ACT2 - T_ACT1));

        // 1A. Dimensionless luminous Point breathing at center
        const pointPulse = 1 + 0.14 * Math.sin(elapsed * 6.2);
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        const ptHalo = ctx.createRadialGradient(cx, cy, 0.5, cx, cy, 34 * pointPulse);
        ptHalo.addColorStop(0, `rgba(255, 255, 255, ${(0.96 * act1Alpha).toFixed(3)})`);
        ptHalo.addColorStop(0.24, `rgba(184, 218, 255, ${(0.52 * act1Alpha).toFixed(3)})`);
        ptHalo.addColorStop(0.62, `rgba(92, 146, 224, ${(0.14 * act1Alpha).toFixed(3)})`);
        ptHalo.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = ptHalo;
        ctx.beginPath();
        ctx.arc(cx, cy, 34 * pointPulse, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = `rgba(255, 255, 255, ${act1Alpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(cx, cy, 3.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        // 1B. Infinite straight Line (Postulate I) shooting symmetrically left & right from point
        const lineT = easeOutCubic(smoothstep(0.14, 0.44, tAct1));
        if (lineT > 0.01) {
          const halfSpan = Math.max(w * 0.46, baseCircleR * 2.2) * lineT;
          ctx.save();
          const lineGrad = ctx.createLinearGradient(cx - halfSpan, cy, cx + halfSpan, cy);
          lineGrad.addColorStop(0, 'rgba(154, 198, 252, 0)');
          lineGrad.addColorStop(0.18, `rgba(208, 232, 255, ${(0.68 * act1Alpha).toFixed(3)})`);
          lineGrad.addColorStop(0.5, `rgba(255, 248, 224, ${(0.92 * act1Alpha).toFixed(3)})`);
          lineGrad.addColorStop(0.82, `rgba(208, 232, 255, ${(0.68 * act1Alpha).toFixed(3)})`);
          lineGrad.addColorStop(1, 'rgba(154, 198, 252, 0)');
          ctx.strokeStyle = lineGrad;
          ctx.lineWidth = 1.45;
          ctx.beginPath();
          ctx.moveTo(cx - halfSpan, cy);
          ctx.lineTo(cx + halfSpan, cy);
          ctx.stroke();

          // Fine straightedge unit ticks spaced by baseCircleR/2
          const tickStep = baseCircleR * 0.5;
          ctx.strokeStyle = `rgba(235, 214, 154, ${(0.5 * lineT * act1Alpha).toFixed(3)})`;
          ctx.lineWidth = 0.9;
          for (let k = -4; k <= 4; k++) {
            if (k === 0) continue;
            const tx = cx + k * tickStep;
            if (Math.abs(tx - cx) > halfSpan * 0.88) continue;
            const th = k % 2 === 0 ? 7 : 4;
            ctx.beginPath();
            ctx.moveTo(tx, cy - th);
            ctx.lineTo(tx, cy + th);
            ctx.stroke();
          }
          ctx.restore();
        }

        // 1C. Articulated Brass Drafting Compass sweeping perfect Circle (Postulate III)
        const compassIn = smoothstep(0.32, 0.44, tAct1);
        const sweepT = easeInOutSine(smoothstep(0.4, 0.96, tAct1));
        const compassOut = 1 - smoothstep(T_ACT2 - 0.08, T_ACT2 + 0.24, elapsed);

        if (sweepT > 0.005) {
          const endAngle = Math.PI * 2 * sweepT;
          ctx.save();
          // Main gleaming inscribed circle
          ctx.strokeStyle = `rgba(235, 244, 255, ${(0.9 * act1Alpha).toFixed(3)})`;
          ctx.lineWidth = 1.75;
          ctx.beginPath();
          ctx.arc(cx, cy, baseCircleR, 0, endAngle);
          ctx.stroke();

          // Delicate outer luminous compass-needle ink trail behind stylus tip
          const trailArc = Math.min(endAngle, 0.85);
          if (trailArc > 0.02 && sweepT < 0.995) {
            ctx.globalCompositeOperation = 'lighter';
            ctx.strokeStyle = `rgba(244, 216, 142, ${(0.52 * act1Alpha).toFixed(3)})`;
            ctx.lineWidth = 4.2;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.arc(cx, cy, baseCircleR, endAngle - trailArc, endAngle);
            ctx.stroke();
          }

          // Radius vector connecting anchor origin to drafting stylus
          const tipX = cx + Math.cos(endAngle) * baseCircleR;
          const tipY = cy + Math.sin(endAngle) * baseCircleR;
          ctx.strokeStyle = `rgba(242, 214, 140, ${(0.36 * compassOut * act1Alpha).toFixed(3)})`;
          ctx.lineWidth = 1;
          ctx.setLineDash([4, 4]);
          ctx.beginPath();
          ctx.moveTo(cx, cy);
          ctx.lineTo(tipX, tipY);
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.restore();

          // Render articulated 3D-shaded brass drafting compass
          if (compassIn > 0.01 && compassOut > 0.01) {
            drawBrassDraftingCompass(
              ctx,
              cx,
              cy,
              tipX,
              tipY,
              compassIn * compassOut * act1Alpha
            );
          }
        }
      }

      // --- ACT 2: VESICA PISCIS -> PYTHAGOREAN PROOF -> GOLDEN SPIRAL -> 3D PLATONIC SOLIDS ---
      if (elapsed >= T_ACT2 - 0.18 && elapsed <= T_ACT3 + 0.42) {
        const a2In = smoothstep(T_ACT2 - 0.16, T_ACT2 + 0.22, elapsed);
        const a2Out = 1 - smoothstep(T_ACT3 - 0.08, T_ACT3 + 0.38, elapsed);
        const act2Alpha = a2In * a2Out;
        const tAct2 = clamp01((elapsed - T_ACT2) / (T_ACT3 - T_ACT2));

        // 2A. Dual intersecting circles (Vesica Piscis) & Equilateral Triangle (Book I Prop. 1)
        const vesicaT = easeOutCubic(smoothstep(0.0, 0.34, tAct2));
        const vesicaFade = 1 - smoothstep(0.45, 0.82, tAct2) * 0.58;
        const vR = baseCircleR * 0.84;
        const cLeftX = cx - vR * 0.5 * vesicaT;
        const cRightX = cx + vR * 0.5 * vesicaT;

        ctx.save();
        ctx.globalAlpha = act2Alpha * vesicaFade;
        ctx.strokeStyle = 'rgba(182, 216, 252, 0.54)';
        ctx.lineWidth = 1.15;
        ctx.beginPath();
        ctx.arc(cLeftX, cy, vR, 0, Math.PI * 2);
        ctx.stroke();

        ctx.strokeStyle = 'rgba(242, 216, 146, 0.54)';
        ctx.beginPath();
        ctx.arc(cRightX, cy, vR, 0, Math.PI * 2 * vesicaT);
        ctx.stroke();

        // Equilateral triangle apex at (cx, cy - vR * sqrt(3)/2)
        if (vesicaT > 0.35) {
          const triA = smoothstep(0.35, 0.85, vesicaT);
          const apexY = cy - vR * (Math.sqrt(3) * 0.5);
          ctx.strokeStyle = `rgba(255, 248, 224, ${(0.78 * triA).toFixed(3)})`;
          ctx.lineWidth = 1.35;
          ctx.beginPath();
          ctx.moveTo(cLeftX, cy);
          ctx.lineTo(cRightX, cy);
          ctx.lineTo(cx, apexY);
          ctx.closePath();
          ctx.stroke();

          // Apex geometric vertex star
          ctx.fillStyle = `rgba(255, 250, 228, ${(0.92 * triA).toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(cx, apexY, 2.6, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();

        // 2B. Animated Pythagorean Theorem (a² + b² = c²) geometric square proof at center
        const pythProgress = smoothstep(0.16, 0.86, tAct2);
        const pythScale = Math.min(138, Math.max(76, unit * 0.215));
        drawPythagoreanProof(ctx, cx, cy + pythScale * 0.06, pythScale, pythProgress, act2Alpha);

        // 2C. Luminous Golden Spiral (φ) sweeping gracefully on the right harmonic flank
        const spiralProgress = smoothstep(0.24, 0.94, tAct2);
        const spiralOffsetX = w < 540 ? w * 0.22 : Math.min(220, w * 0.24);
        const spiralOffsetY = h * 0.14;
        const spiralR = Math.min(110, Math.max(54, unit * 0.165));
        drawGoldenSpiral(
          ctx,
          cx + spiralOffsetX,
          cy + spiralOffsetY,
          spiralR,
          spiralProgress,
          act2Alpha * 0.88
        );

        // 2D. Slowly Rotating True-3D Wireframe Icosahedron (left flank) & Dodecahedron (upper-right flank)
        const solidReveal = smoothstep(0.18, 0.56, tAct2) * act2Alpha;
        if (solidReveal > 0.01) {
          const solidR = Math.min(68, Math.max(36, unit * 0.105));
          const flankX = w < 560 ? w * 0.3 : Math.min(268, w * 0.29);
          const upperY = cy - Math.min(118, h * 0.17);

          draw3DPlatonicSolid(
            ctx,
            ICOSAHEDRON_MESH,
            cx - flankX,
            upperY,
            solidR,
            elapsed * 0.58 + 0.4,
            elapsed * 0.82,
            0.22,
            solidReveal * 0.94,
            '224, 240, 255',
            '116, 168, 232'
          );

          draw3DPlatonicSolid(
            ctx,
            DODECAHEDRON_MESH,
            cx + flankX,
            upperY,
            solidR * 0.96,
            elapsed * 0.48 - 0.3,
            -elapsed * 0.72,
            -0.18,
            solidReveal * 0.94,
            '248, 224, 156',
            '142, 186, 242'
          );
        }
      }

      // --- ACT 3: PARTHENON EUCLIDEAN LATTICE & STRAIGHTEDGE CONVERGENCE INTO UR CARD FRAME ---
      if (elapsed >= T_ACT3 - 0.14 && elapsed <= T_CARD_EMERGE + 0.24) {
        const a3In = smoothstep(T_ACT3 - 0.12, T_ACT3 + 0.22, elapsed);
        const a3Out = 1 - smoothstep(T_ACT4 - 0.04, T_CARD_EMERGE + 0.18, elapsed);
        const act3Alpha = a3In * a3Out;
        const act3Progress = clamp01((elapsed - T_ACT3) / (T_ACT4 - T_ACT3));
        const convergeProgress = smoothstep(T_ACT4 - 0.72, T_ACT4, elapsed);

        drawParthenonEuclideanLattice(
          ctx,
          w,
          h,
          cx,
          cy,
          act3Progress,
          convergeProgress,
          act3Alpha
        );
      }

      // --- ACT 4 & TRIUMPH: GENTLE GEOMETRIC SILVER-GOLD SETTLING MOTES ---
      let motesStillAlive = false;
      if (elapsed >= T_ACT4 && motesRef.current.length > 0) {
        const alive: EuclidMote[] = [];
        const drag = Math.exp(-dt * 2.55);
        for (const m of motesRef.current) {
          m.age += dt;
          if (m.age >= m.maxAge) continue;
          m.vx *= drag;
          m.vy = m.vy * drag + 36 * dt;
          m.x += m.vx * dt;
          m.y += m.vy * dt;
          m.rot += m.rotVel * dt;

          const life = 1 - m.age / m.maxAge;
          const alpha = Math.pow(life, 1.35) * 0.86;
          if (m.kind === 'diamond') {
            ctx.save();
            ctx.translate(m.x, m.y);
            ctx.rotate(m.rot);
            ctx.globalAlpha = alpha;
            ctx.strokeStyle = m.color;
            ctx.fillStyle = m.color;
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(0, -m.size);
            ctx.lineTo(m.size * 0.7, 0);
            ctx.lineTo(0, m.size);
            ctx.lineTo(-m.size * 0.7, 0);
            ctx.closePath();
            ctx.fill();
            ctx.restore();
          } else {
            drawFourPointStar(ctx, m.x, m.y, m.size, m.rot, m.color, alpha);
          }
          alive.push(m);
        }
        motesRef.current = alive;
        motesStillAlive = alive.length > 0;
      }

      // Stop rAF completely after Triumph settles so museum inspection runs at 0% idle canvas CPU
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
      data-testid="euclid-reveal-stage"
      data-reveal-beat={beat}
      data-cinematic-raf={cinematicRafActive ? 'true' : 'false'}
      className={
        isFullCinemaDark
          ? 'fixed inset-0 z-50 pt-16 light-museum-table overflow-hidden flex flex-col items-center justify-center'
          : 'relative flex-1 w-full min-h-[calc(100vh-4rem)] overflow-hidden flex flex-col items-center justify-center'
      }
    >
      {/* ================= AEGEAN INDIGO VOID -> CARRARA MARBLE & SAPPHIRE-GOLD DAWN ================= */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          opacity: darknessLevel,
          background:
            dawnRadius > 0.01
              ? `radial-gradient(circle at 50% 48%, rgba(244, 246, 250, 0) ${(dawnRadius * 48).toFixed(1)}%, rgba(12, 24, 52, 0.9) ${(dawnRadius * 74 + 18).toFixed(1)}%, #050b18 100%)`
              : 'radial-gradient(ellipse 74% 64% at 50% 46%, #102042 0%, #081124 50%, #040914 100%)',
        }}
      />

      {/* Quiet Sunlit Carrara Marble & Sapphire-Gold Gallery Halo behind settled card */}
      <div
        className="absolute inset-0 pointer-events-none transition-opacity duration-700"
        style={{
          opacity: cardVisible ? (beat === 'triumph' ? 0.56 : 0.84) : 0,
          background:
            'radial-gradient(circle 460px at 50% 48%, rgba(242, 247, 255, 0.78) 0%, rgba(164, 198, 238, 0.22) 42%, rgba(232, 204, 134, 0.12) 64%, transparent 80%)',
        }}
      />

      {/* Back-Stage Marble-Platinum Climax Bloom (behind card so portrait stays crisp) */}
      {climaxBloom > 0.01 && (
        <div
          className="absolute inset-0 pointer-events-none z-10"
          style={{
            opacity: climaxBloom,
            background:
              'radial-gradient(circle 540px at 50% 48%, rgba(252, 254, 255, 0.96) 0%, rgba(186, 218, 252, 0.52) 42%, rgba(240, 224, 174, 0.26) 72%, transparent 100%)',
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

        {/* PHASE 0: PHYSICAL CARD EXTRACTION & SAPPHIRE-PLATINUM UR BREACH */}
        {showExtractionCard && !reducedMotion && (
          <UrExtractionOverlay
            pack={pack}
            totalCards={totalCards}
            runId={runId}
            isBreached={isBreached}
            breachAccentHex="#bcd9fb"
            breachGlowRgba="rgba(128, 178, 240, 0.58)"
            breachLabel="✦ 检测到几何公理共鸣 · UR 档案苏醒"
          />
        )}

        {/* ACT 2 ARCHIVAL MARGINALIA OVERLAY (SUBTLE PLATINUM-GOLD INK) */}
        {act2MarginaliaAlpha > 0.01 && (
          <div
            className="absolute inset-0 pointer-events-none z-20 flex items-center justify-center"
            style={{ opacity: act2MarginaliaAlpha }}
            aria-hidden="true"
          >
            <div className="relative w-full max-w-4xl h-[440px] px-6">
              <div className="hidden sm:block absolute top-10 left-6 sm:left-10">
                <div className="font-mono-archival text-[11px] sm:text-xs tracking-[0.22em] text-[#d6e8ff]/86">
                  POSTULATE I–V · ΣΤΟΙΧΕΙΑ · Q.E.D.
                </div>
                <div className="font-editorial italic text-xs sm:text-sm tracking-[0.14em] text-[#ecd79c]/76 mt-1">
                  Ὅπερ ἔδει δεῖξαι · Lib. I Prop. XLVII
                </div>
              </div>

              <div className="absolute top-10 right-6 sm:right-10 text-right">
                <div className="font-mono-archival text-sm sm:text-lg tracking-[0.18em] text-[#eef6ff]/92">
                  a² + b² = c²
                </div>
                <div className="font-mono-archival text-[11px] sm:text-xs tracking-[0.16em] text-[#edd89e]/82 mt-1">
                  φ = (1 + √5) / 2
                </div>
              </div>

              <div className="hidden sm:block absolute bottom-16 left-10">
                <div className="font-mono-archival text-xs tracking-[0.2em] text-[#c4ddf8]/76">
                  N = p₁ · p₂ ··· pₙ + 1 · LIB. IX
                </div>
              </div>

              <div className="hidden sm:block absolute bottom-16 right-10 text-right">
                <div className="font-editorial italic text-xs tracking-[0.18em] text-[#ecd79c]/78">
                  ALEXANDRIA · ELEMENTS OF GEOMETRY
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ACT 4 & QUIET MUSEUM APPRECIATION: WEIGHTED 3D EUCLID UR CARD */}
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
            epigraph="“万物皆有形，公理立永恒。”"
            inspectionHint="拖动倾斜细赏白金蓝金倒角与倾角显现的《几何原本》第四十七命题隐藏烫金 · 点击或横滑翻看背面档案"
            themeAccentColor="#2e5185"
            onViewAllResults={onViewAllResults}
            onDrawAgain={onDrawAgain}
          />
        )}
      </div>

      {/* ================= EDITORIAL SUBTITLE LAYER ================= */}
      {epigraphMode === 'axiom' && !cardVisible && (
        <div
          data-testid="euclid-act-subtitle"
          className="absolute bottom-12 sm:bottom-16 inset-x-4 z-30 flex flex-col items-center text-center pointer-events-none"
        >
          <p className="font-editorial italic text-base sm:text-xl tracking-[0.22em] text-[#e4effc]/92 drop-shadow-[0_2px_16px_rgba(4,9,20,0.88)] transition-opacity duration-700">
            “由一点、一线、一圆，推演宇宙万象之秩序……”
          </p>
        </div>
      )}

      {epigraphMode === 'eternal' && !headerVisible && (
        <div
          data-testid="euclid-dawn-epigraph"
          className="absolute bottom-12 sm:bottom-16 inset-x-4 z-30 flex flex-col items-center text-center pointer-events-none"
        >
          <p className="ur-banner-reveal font-editorial italic text-base sm:text-xl tracking-[0.2em] text-[#284878] drop-shadow-[0_2px_18px_rgba(246,250,255,0.96)]">
            “万物皆有形，公理立永恒。”
          </p>
        </div>
      )}

      {/* ================= SKIP CINEMATIC BUTTON ================= */}
      {showSkip && <UrSkipButton darknessLevel={darknessLevel} onSkip={jumpToQuietTriumph} />}
    </div>
  );
};
