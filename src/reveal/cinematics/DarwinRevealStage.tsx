import React, { useCallback, useEffect, useRef, useState } from 'react';
import { soundEngine } from '../../engine/soundEngine';
import { CameraRig } from '../cameraRig';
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

type DarwinBeat = 'extract' | 'breach' | 'act1' | 'act2' | 'act3' | 'act4' | 'triumph';

// Seamless ~8.05s single-shot narrative timeline (locked to Darwin's procedural audio score)
const T_BREACH = 0.78;
const T_ACT1 = 1.45; // 生命之初：远古深海微光 + 菊石螺线 + 细胞有丝分裂 (1->2->4->8)
const T_ACT2 = 3.00; // 自然选择与生命之树：有机递归生命之树生长 + 灭绝枝剪除 + 博物剪影绽放
const T_ACT3 = 4.85; // 演化之冠：树冠金脉与光粉孢子汇聚织就 UR 典藏卡框
const T_ACT4 = 6.35; // 邱园晨光破晓：径向金绿晨光展开 + 达尔文结语先现
const T_CARD_EMERGE = 6.55; // 卡牌晚 0.20s 自光芒中庄严浮现，历时 1.85s 慢速重感定格
const T_TRIUMPH = 8.05; // 背景彻底收束，按钮轻柔浮现，进入安静博物馆鉴赏环境

const DARWIN_EPIGRAPH = '“生命从如此简单的开端，演化出无穷无尽最美丽奇妙的形态。”';

type CanopyTipKind =
  | 'none'
  | 'fern'
  | 'butterfly'
  | 'finch0'
  | 'finch1'
  | 'finch2'
  | 'finch3'
  | 'wings';

interface Vec2 {
  x: number;
  y: number;
}

interface MarinePlankton {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  alpha: number;
  phase: number;
  kind: 'orb' | 'diatom' | 'flagellate';
}

interface TreeBranch {
  /** Normalized coordinates relative to tree root (nx in [-0.5, 0.5], ny in [0, -1]) */
  p0: Vec2;
  c1: Vec2;
  c2: Vec2;
  p1: Vec2;
  depth: number;
  widthStart: number;
  widthEnd: number;
  growStart: number;
  growEnd: number;
  extinct: boolean;
  pruneStart: number;
  tipKind: CanopyTipKind;
  tipAngle: number;
  tipScale: number;
}

interface SapPulse {
  branchIdx: number;
  speed: number;
  phase: number;
  size: number;
}

interface CanopySpore {
  sourceBranchIdx: number;
  perimAngle: number;
  t: number;
  speed: number;
  size: number;
  wobblePhase: number;
  color: string;
  alpha: number;
}

interface SettlingSpore {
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
  swayPhase: number;
  kind: 'pollen' | 'seed';
}

/** Deterministic PRNG so the Tree of Life & naturalist specimens remain rock-solid frame to frame */
function createSeededRng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function evalCubicBezier(p0: Vec2, c1: Vec2, c2: Vec2, p1: Vec2, t: number): Vec2 {
  const u = 1 - t;
  const tt = t * t;
  const uu = u * u;
  const uuu = uu * u;
  const ttt = tt * t;
  return {
    x: uuu * p0.x + 3 * uu * t * c1.x + 3 * u * tt * c2.x + ttt * p1.x,
    y: uuu * p0.y + 3 * uu * t * c1.y + 3 * u * tt * c2.y + ttt * p1.y,
  };
}

/** Subdivide a cubic Bézier at parameter t in [0, 1] using de Casteljau's algorithm */
function splitCubicBezier(
  p0: Vec2,
  c1: Vec2,
  c2: Vec2,
  p1: Vec2,
  t: number
): { p0: Vec2; c1: Vec2; c2: Vec2; p1: Vec2 } {
  const lerpPt = (a: Vec2, b: Vec2): Vec2 => ({ x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t) });
  const q0 = lerpPt(p0, c1);
  const q1 = lerpPt(c1, c2);
  const q2 = lerpPt(c2, p1);
  const r0 = lerpPt(q0, q1);
  const r1 = lerpPt(q1, q2);
  const s = lerpPt(r0, r1);
  return { p0, c1: q0, c2: r0, p1: s };
}

/**
 * Procedurally construct Darwin's organic recursive Tree of Life in normalized coordinates.
 * Combines curated museum-balanced primary clades with natural Bézier bifurcations,
 * extinct pruned dead-end lineages (visualizing Natural Selection), and iconic tip silhouettes.
 */
function buildEvolutionTree(): { branches: TreeBranch[]; sapPulses: SapPulse[] } {
  const rng = createSeededRng(18591124); // Origin of Species publication date: 24 Nov 1859
  const branches: TreeBranch[] = [];

  const addBranch = (
    p0: Vec2,
    c1: Vec2,
    c2: Vec2,
    p1: Vec2,
    depth: number,
    widthStart: number,
    widthEnd: number,
    growStart: number,
    growEnd: number,
    extinct = false,
    tipKind: CanopyTipKind = 'none',
    tipAngle = 0,
    tipScale = 1
  ): number => {
    const idx = branches.length;
    branches.push({
      p0,
      c1,
      c2,
      p1,
      depth,
      widthStart,
      widthEnd,
      growStart,
      growEnd,
      extinct,
      pruneStart: extinct ? Math.min(0.84, growEnd + 0.08 + rng() * 0.08) : 2,
      tipKind,
      tipAngle,
      tipScale,
    });
    return idx;
  };

  // Subtle living taproot tendrils anchoring lower-center
  addBranch({ x: 0, y: 0 }, { x: -0.02, y: 0.04 }, { x: -0.07, y: 0.07 }, { x: -0.11, y: 0.09 }, 2, 3.2, 0.7, 0.0, 0.16);
  addBranch({ x: 0, y: 0 }, { x: 0.02, y: 0.04 }, { x: 0.07, y: 0.07 }, { x: 0.11, y: 0.09 }, 2, 3.2, 0.7, 0.0, 0.16);
  addBranch({ x: 0, y: 0 }, { x: -0.01, y: 0.05 }, { x: 0.01, y: 0.09 }, { x: 0.0, y: 0.12 }, 2, 2.6, 0.6, 0.0, 0.15);

  // Depth 0: Primary ancestral trunk rising organically from single primordial root
  const trunkTop: Vec2 = { x: 0.0, y: -0.25 };
  addBranch(
    { x: 0, y: 0 },
    { x: -0.02, y: -0.09 },
    { x: 0.018, y: -0.17 },
    trunkTop,
    0,
    6.8,
    4.6,
    0.0,
    0.20
  );

  // Early extinct Precambrian side-shoots (natural selection pruning near base)
  addBranch(
    { x: -0.005, y: -0.14 },
    { x: -0.07, y: -0.16 },
    { x: -0.12, y: -0.20 },
    { x: -0.16, y: -0.23 },
    2,
    1.8,
    0.6,
    0.11,
    0.26,
    true
  );
  addBranch(
    { x: 0.006, y: -0.16 },
    { x: 0.065, y: -0.18 },
    { x: 0.11, y: -0.22 },
    { x: 0.155, y: -0.25 },
    2,
    1.8,
    0.6,
    0.12,
    0.27,
    true
  );

  // ===== LEFT MAJOR CLADE (Botanical Ferns -> Butterflies -> Finch I) =====
  const leftMid: Vec2 = { x: -0.19, y: -0.45 };
  addBranch(
    trunkTop,
    { x: -0.07, y: -0.30 },
    { x: -0.14, y: -0.37 },
    leftMid,
    1,
    4.2,
    2.6,
    0.17,
    0.40
  );

  // Left outer botanical fern bough
  const leftFernTip: Vec2 = { x: -0.42, y: -0.55 };
  addBranch(
    leftMid,
    { x: -0.27, y: -0.48 },
    { x: -0.35, y: -0.50 },
    leftFernTip,
    2,
    2.4,
    1.1,
    0.36,
    0.62,
    false,
    'fern',
    -2.65,
    1.05
  );
  // Extinct twig off left mid bough
  addBranch(
    { x: -0.14, y: -0.39 },
    { x: -0.23, y: -0.40 },
    { x: -0.28, y: -0.42 },
    { x: -0.33, y: -0.43 },
    3,
    1.4,
    0.5,
    0.31,
    0.48,
    true
  );
  // Left butterfly bough
  const leftButterflyTip: Vec2 = { x: -0.34, y: -0.74 };
  addBranch(
    leftMid,
    { x: -0.24, y: -0.55 },
    { x: -0.30, y: -0.64 },
    leftButterflyTip,
    2,
    2.2,
    1.0,
    0.38,
    0.66,
    false,
    'butterfly',
    -0.42,
    1.05
  );
  // Left-inner clade -> Galápagos Finch I (Heavy nutcracker beak)
  const leftInnerSplit: Vec2 = { x: -0.15, y: -0.64 };
  addBranch(
    leftMid,
    { x: -0.17, y: -0.52 },
    { x: -0.16, y: -0.58 },
    leftInnerSplit,
    2,
    2.4,
    1.5,
    0.36,
    0.58
  );
  addBranch(
    leftInnerSplit,
    { x: -0.19, y: -0.72 },
    { x: -0.21, y: -0.78 },
    { x: -0.22, y: -0.84 },
    3,
    1.4,
    0.85,
    0.54,
    0.76,
    false,
    'finch0',
    0,
    1.0
  );
  // Extinct inner twig
  addBranch(
    leftInnerSplit,
    { x: -0.11, y: -0.69 },
    { x: -0.09, y: -0.73 },
    { x: -0.08, y: -0.76 },
    3,
    1.1,
    0.45,
    0.52,
    0.66,
    true
  );

  // ===== CENTRAL AXIAL CLADE (Finch II, Finch III & Soaring Apex Avian Wings) =====
  const centerMid: Vec2 = { x: 0.0, y: -0.53 };
  addBranch(
    trunkTop,
    { x: 0.02, y: -0.34 },
    { x: -0.015, y: -0.44 },
    centerMid,
    1,
    4.3,
    2.8,
    0.16,
    0.39
  );
  // Extinct lateral twig on central axis
  addBranch(
    { x: 0.005, y: -0.38 },
    { x: -0.055, y: -0.42 },
    { x: -0.085, y: -0.47 },
    { x: -0.105, y: -0.52 },
    3,
    1.35,
    0.5,
    0.29,
    0.45,
    true
  );
  addBranch(
    { x: 0.006, y: -0.41 },
    { x: 0.06, y: -0.45 },
    { x: 0.09, y: -0.49 },
    { x: 0.11, y: -0.54 },
    3,
    1.35,
    0.5,
    0.31,
    0.47,
    true
  );

  // Central-left branch -> Galápagos Finch II (Medium conical beak)
  addBranch(
    centerMid,
    { x: -0.05, y: -0.62 },
    { x: -0.09, y: -0.72 },
    { x: -0.10, y: -0.86 },
    2,
    2.1,
    0.9,
    0.37,
    0.72,
    false,
    'finch1',
    0,
    1.0
  );
  // Central-right branch -> Galápagos Finch III (Curved insect beak)
  addBranch(
    centerMid,
    { x: 0.05, y: -0.62 },
    { x: 0.09, y: -0.72 },
    { x: 0.10, y: -0.86 },
    2,
    2.1,
    0.9,
    0.38,
    0.73,
    false,
    'finch2',
    0,
    1.0
  );
  // Crown apex stem -> Soaring Avian Wings
  addBranch(
    centerMid,
    { x: -0.01, y: -0.68 },
    { x: 0.01, y: -0.82 },
    { x: 0.0, y: -0.96 },
    2,
    2.4,
    1.1,
    0.38,
    0.78,
    false,
    'wings',
    0,
    1.12
  );

  // ===== RIGHT MAJOR CLADE (Finch IV -> Butterfly -> Botanical Fern) =====
  const rightMid: Vec2 = { x: 0.19, y: -0.45 };
  addBranch(
    trunkTop,
    { x: 0.07, y: -0.30 },
    { x: 0.14, y: -0.37 },
    rightMid,
    1,
    4.2,
    2.6,
    0.18,
    0.41
  );

  // Right-inner clade -> Galápagos Finch IV (Slender warbler beak)
  const rightInnerSplit: Vec2 = { x: 0.15, y: -0.64 };
  addBranch(
    rightMid,
    { x: 0.17, y: -0.52 },
    { x: 0.16, y: -0.58 },
    rightInnerSplit,
    2,
    2.4,
    1.5,
    0.37,
    0.59
  );
  addBranch(
    rightInnerSplit,
    { x: 0.19, y: -0.72 },
    { x: 0.21, y: -0.78 },
    { x: 0.22, y: -0.84 },
    3,
    1.4,
    0.85,
    0.55,
    0.77,
    false,
    'finch3',
    0,
    1.0
  );
  // Extinct inner right twig
  addBranch(
    rightInnerSplit,
    { x: 0.11, y: -0.69 },
    { x: 0.09, y: -0.73 },
    { x: 0.075, y: -0.77 },
    3,
    1.1,
    0.45,
    0.53,
    0.67,
    true
  );

  // Right butterfly bough
  const rightButterflyTip: Vec2 = { x: 0.34, y: -0.74 };
  addBranch(
    rightMid,
    { x: 0.24, y: -0.55 },
    { x: 0.30, y: -0.64 },
    rightButterflyTip,
    2,
    2.2,
    1.0,
    0.39,
    0.67,
    false,
    'butterfly',
    0.42,
    1.05
  );

  // Right outer botanical fern bough
  const rightFernTip: Vec2 = { x: 0.42, y: -0.55 };
  addBranch(
    rightMid,
    { x: 0.27, y: -0.48 },
    { x: 0.35, y: -0.50 },
    rightFernTip,
    2,
    2.4,
    1.1,
    0.37,
    0.63,
    false,
    'fern',
    -0.48,
    1.05
  );
  // Extinct outer right twig
  addBranch(
    { x: 0.14, y: -0.39 },
    { x: 0.23, y: -0.40 },
    { x: 0.28, y: -0.42 },
    { x: 0.33, y: -0.43 },
    3,
    1.4,
    0.5,
    0.32,
    0.49,
    true
  );

  // Recursive organic secondary botanical twigs sprouting gently off surviving boughs
  const baseCount = branches.length;
  for (let i = 3; i < baseCount; i++) {
    const parent = branches[i];
    if (parent.extinct || parent.depth === 0) continue;
    const subCount = parent.depth === 1 ? 2 : 1;
    for (let s = 0; s < subCount; s++) {
      const attachT = 0.42 + s * 0.26 + rng() * 0.12;
      const origin = evalCubicBezier(parent.p0, parent.c1, parent.c2, parent.p1, attachT);
      const side = (i + s) % 2 === 0 ? -1 : 1;
      const dx = side * (0.045 + rng() * 0.045);
      const dy = -(0.065 + rng() * 0.065);
      const isExtinctTwig = rng() < 0.34;
      const gStart = lerp(parent.growStart, parent.growEnd, attachT);
      const gEnd = Math.min(0.84, gStart + 0.16 + rng() * 0.08);
      addBranch(
        origin,
        { x: origin.x + dx * 0.45, y: origin.y + dy * 0.28 },
        { x: origin.x + dx * 0.85, y: origin.y + dy * 0.72 },
        { x: origin.x + dx, y: origin.y + dy },
        parent.depth + 1,
        Math.max(0.85, parent.widthEnd * 0.62),
        0.38,
        gStart,
        gEnd,
        isExtinctTwig
      );
    }
  }

  // Living glowing sap pulses flowing up surviving branches
  const sapPulses: SapPulse[] = [];
  for (let i = 3; i < branches.length; i++) {
    if (branches[i].extinct) continue;
    const count = branches[i].depth <= 1 ? 3 : 2;
    for (let k = 0; k < count; k++) {
      sapPulses.push({
        branchIdx: i,
        speed: 0.46 + rng() * 0.42,
        phase: rng(),
        size: branches[i].depth <= 1 ? 2.6 : 1.8,
      });
    }
  }

  return { branches, sapPulses };
}

/**
 * Draw softly feathered underwater bioluminescent light shafts descending into the primordial abyss.
 */
function drawAbyssalLightShafts(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  cx: number,
  time: number,
  alpha: number
): void {
  if (alpha <= 0.01) return;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.filter = 'blur(24px)';

  const shafts = [
    { offsetX: -w * 0.14, topW: 24, botW: 118, tilt: -0.09, speed: 0.52, strength: 0.22 },
    { offsetX: 0, topW: 38, botW: 168, tilt: 0.02, speed: 0.41, strength: 0.32 },
    { offsetX: w * 0.15, topW: 26, botW: 122, tilt: 0.11, speed: 0.47, strength: 0.2 },
  ];

  for (const s of shafts) {
    const sway = Math.sin(time * s.speed + s.offsetX * 0.01) * 18;
    const tx = cx + s.offsetX + sway * 0.35;
    const bx = tx + h * s.tilt + sway;
    const grad = ctx.createLinearGradient(tx, -30, bx, h * 0.88);
    grad.addColorStop(0, `rgba(176, 245, 224, ${(s.strength * alpha).toFixed(3)})`);
    grad.addColorStop(0.35, `rgba(92, 212, 186, ${(s.strength * 0.58 * alpha).toFixed(3)})`);
    grad.addColorStop(0.75, `rgba(196, 218, 152, ${(s.strength * 0.22 * alpha).toFixed(3)})`);
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(tx - s.topW, -40);
    ctx.lineTo(tx + s.topW, -40);
    ctx.lineTo(bx + s.botW, h * 0.92);
    ctx.lineTo(bx - s.botW, h * 0.92);
    ctx.closePath();
    ctx.fill();
  }

  ctx.restore();
}

/**
 * Draw a golden logarithmic Ammonite Nautilus spiral unfurling smoothly from the abyssal deep.
 */
function drawDeepAmmoniteSpiral(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  maxRadius: number,
  reveal: number,
  time: number,
  alpha: number
): void {
  if (alpha <= 0.01 || reveal <= 0.01) return;
  const b = 0.21;
  const fullTurns = 2.85;
  const maxTheta = fullTurns * Math.PI * 2;
  const currentMaxTheta = maxTheta * easeOutCubic(reveal);
  const a = maxRadius / Math.exp(b * maxTheta);
  const rotOffset = -Math.PI * 0.6 + time * 0.08;

  ctx.save();
  ctx.translate(cx, cy);
  ctx.globalAlpha = alpha;

  // Soft golden-teal deep fossil aura
  const aura = ctx.createRadialGradient(0, 0, 4, 0, 0, maxRadius * 1.35);
  aura.addColorStop(0, 'rgba(232, 214, 134, 0.14)');
  aura.addColorStop(0.55, 'rgba(66, 158, 134, 0.08)');
  aura.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = aura;
  ctx.beginPath();
  ctx.arc(0, 0, maxRadius * 1.35, 0, Math.PI * 2);
  ctx.fill();

  // Curved chambered septa ribs along revealed whorls
  const septaStart = Math.PI * 1.4;
  if (currentMaxTheta > septaStart) {
    const septaCount = 30;
    ctx.strokeStyle = 'rgba(226, 206, 134, 0.28)';
    ctx.lineWidth = 0.95;
    for (let i = 0; i < septaCount; i++) {
      const theta = septaStart + ((maxTheta - septaStart) * i) / (septaCount - 1);
      if (theta > currentMaxTheta) break;
      const rOuter = a * Math.exp(b * theta);
      const rInner = a * Math.exp(b * Math.max(0, theta - Math.PI * 2));
      const ang = theta + rotOffset;
      const x1 = Math.cos(ang) * rInner;
      const y1 = Math.sin(ang) * rInner;
      const x2 = Math.cos(ang) * rOuter;
      const y2 = Math.sin(ang) * rOuter;
      const rMid = (rInner + rOuter) * 0.55;
      const xm = Math.cos(ang + 0.14) * rMid;
      const ym = Math.sin(ang + 0.14) * rMid;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.quadraticCurveTo(xm, ym, x2, y2);
      ctx.stroke();
    }
  }

  // Primary luminous Fibonacci spiral stroke
  const steps = Math.max(12, Math.floor(140 * reveal));
  ctx.beginPath();
  for (let i = 0; i <= steps; i++) {
    const theta = (i / steps) * currentMaxTheta;
    const r = a * Math.exp(b * theta);
    const x = Math.cos(theta + rotOffset) * r;
    const y = Math.sin(theta + rotOffset) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.strokeStyle = 'rgba(242, 224, 152, 0.62)';
  ctx.lineWidth = 1.65;
  ctx.lineCap = 'round';
  ctx.stroke();

  ctx.restore();
}

/**
 * Draw a single translucent bioluminescent primordial living cell with organic membrane,
 * subtle cytoplasmic rim highlight, and glowing golden-emerald nucleus.
 */
function drawOrganicCell(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  rx: number,
  ry: number,
  rot: number,
  alpha: number,
  pulse: number
): void {
  if (alpha <= 0.01 || rx <= 1) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.globalAlpha = alpha;

  // Soft outer bioluminescent aura
  const auraR = Math.max(rx, ry) * 2.15;
  const aura = ctx.createRadialGradient(0, 0, rx * 0.2, 0, 0, auraR);
  aura.addColorStop(0, `rgba(148, 242, 206, ${(0.28 + pulse * 0.12).toFixed(3)})`);
  aura.addColorStop(0.48, 'rgba(66, 174, 152, 0.11)');
  aura.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = aura;
  ctx.beginPath();
  ctx.arc(0, 0, auraR, 0, Math.PI * 2);
  ctx.fill();

  // Translucent cytoplasmic body
  const body = ctx.createRadialGradient(-rx * 0.22, -ry * 0.24, rx * 0.08, 0, 0, Math.max(rx, ry) * 1.05);
  body.addColorStop(0, 'rgba(232, 255, 238, 0.44)');
  body.addColorStop(0.5, 'rgba(92, 204, 174, 0.24)');
  body.addColorStop(0.84, 'rgba(34, 122, 108, 0.32)');
  body.addColorStop(1, 'rgba(196, 246, 212, 0.56)');
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();

  // Crisp double-layer lipid membrane rim
  ctx.strokeStyle = 'rgba(218, 252, 224, 0.82)';
  ctx.lineWidth = Math.max(1.1, Math.min(rx, ry) * 0.065);
  ctx.stroke();

  // Inner membrane line
  ctx.strokeStyle = 'rgba(130, 232, 194, 0.36)';
  ctx.lineWidth = 0.8;
  ctx.beginPath();
  ctx.ellipse(0, 0, rx * 0.86, ry * 0.86, 0, 0, Math.PI * 2);
  ctx.stroke();

  // Overhead wet specular crescent
  ctx.strokeStyle = 'rgba(255, 255, 244, 0.64)';
  ctx.lineWidth = Math.max(1, Math.min(rx, ry) * 0.06);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.ellipse(-rx * 0.16, -ry * 0.18, rx * 0.55, ry * 0.5, 0, Math.PI * 1.12, Math.PI * 1.56);
  ctx.stroke();

  // Warm luminous golden-emerald nucleus core
  const nucR = Math.min(rx, ry) * (0.32 + pulse * 0.04);
  const nucGrad = ctx.createRadialGradient(-nucR * 0.2, -nucR * 0.2, 0.5, 0, 0, nucR * 1.6);
  nucGrad.addColorStop(0, 'rgba(255, 252, 222, 0.96)');
  nucGrad.addColorStop(0.45, 'rgba(242, 218, 128, 0.78)');
  nucGrad.addColorStop(1, 'rgba(116, 226, 176, 0)');
  ctx.fillStyle = nucGrad;
  ctx.beginPath();
  ctx.arc(0, 0, nucR * 1.6, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

/**
 * Draw delicate glowing mitotic cleavage furrow & chromatin spindle bridge between two dividing cells.
 */
function drawCleavageSpindle(
  ctx: CanvasRenderingContext2D,
  ax: number,
  ay: number,
  bx: number,
  by: number,
  radius: number,
  splitProgress: number,
  alpha: number
): void {
  const bridgeFade = Math.sin(clamp01(splitProgress) * Math.PI);
  if (bridgeFade <= 0.02 || alpha <= 0.01) return;

  const mx = (ax + bx) * 0.5;
  const my = (ay + by) * 0.5;
  const dx = bx - ax;
  const dy = by - ay;
  const dist = Math.hypot(dx, dy);
  if (dist < 1) return;
  const nx = -dy / dist;
  const ny = dx / dist;
  const waist = radius * (0.48 * (1 - splitProgress * 0.72));

  ctx.save();
  ctx.globalAlpha = alpha * bridgeFade * 0.75;

  // Translucent pinching membrane waist
  ctx.fillStyle = 'rgba(138, 236, 198, 0.24)';
  ctx.beginPath();
  ctx.moveTo(ax + nx * radius * 0.42, ay + ny * radius * 0.42);
  ctx.quadraticCurveTo(mx + nx * waist, my + ny * waist, bx + nx * radius * 0.42, by + ny * radius * 0.42);
  ctx.lineTo(bx - nx * radius * 0.42, by - ny * radius * 0.42);
  ctx.quadraticCurveTo(mx - nx * waist, my - ny * waist, ax - nx * radius * 0.42, ay - ny * radius * 0.42);
  ctx.closePath();
  ctx.fill();

  // Golden mitotic chromatin spindle arcs
  ctx.strokeStyle = 'rgba(255, 240, 178, 0.72)';
  ctx.lineWidth = 0.9;
  for (const s of [-0.45, 0, 0.45]) {
    ctx.beginPath();
    ctx.moveTo(ax, ay);
    ctx.quadraticCurveTo(mx + nx * radius * s, my + ny * radius * s, bx, by);
    ctx.stroke();
  }

  ctx.restore();
}

/**
 * Live animated primordial mitosis (1 -> 2 -> 4 -> 8 living cells) synchronized with Darwin's Act 1 plucks.
 */
function drawPrimordialMitosis(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  baseRadius: number,
  u: number,
  time: number,
  alpha: number
): void {
  if (alpha <= 0.01) return;
  const pulse = 0.5 + 0.5 * Math.sin(time * 4.4);

  // Division progresses cleanly on 3 organic beats matching the 4 musical water-droplet plucks
  const d1 = easeInOutSine(clamp01((u - 0.24) / 0.24)); // 1 -> 2
  const d2 = easeInOutSine(clamp01((u - 0.50) / 0.23)); // 2 -> 4
  const d3 = easeInOutSine(clamp01((u - 0.75) / 0.23)); // 4 -> 8

  if (d1 <= 0.005) {
    // Stage 1: Single pulsing primordial cell
    const r = baseRadius * (1 + 0.055 * Math.sin(time * 5.2));
    drawOrganicCell(ctx, cx, cy, r, r * 0.98, 0, alpha, pulse);
    return;
  }

  const rStage2 = baseRadius * lerp(1.0, 0.76, d1);
  const sep1 = baseRadius * 0.78 * d1;
  const p1A = { x: cx - sep1, y: cy };
  const p1B = { x: cx + sep1, y: cy };

  if (d2 <= 0.005) {
    // Stage 1 -> 2 cleavage
    const stretch = Math.sin(d1 * Math.PI) * 0.2;
    drawCleavageSpindle(ctx, p1A.x, p1A.y, p1B.x, p1B.y, rStage2, d1, alpha);
    drawOrganicCell(ctx, p1A.x, p1A.y, rStage2 * (1 + stretch), rStage2 * (1 - stretch * 0.45), 0, alpha, pulse);
    drawOrganicCell(ctx, p1B.x, p1B.y, rStage2 * (1 + stretch), rStage2 * (1 - stretch * 0.45), 0, alpha, pulse);
    return;
  }

  const rStage4 = rStage2 * lerp(1.0, 0.77, d2);
  const sep2 = baseRadius * 0.56 * d2;
  const rot2 = 0.14 * d2;
  const quadCenters: Vec2[] = [
    { x: p1A.x - Math.sin(rot2) * sep2, y: p1A.y - Math.cos(rot2) * sep2 },
    { x: p1A.x + Math.sin(rot2) * sep2, y: p1A.y + Math.cos(rot2) * sep2 },
    { x: p1B.x + Math.sin(rot2) * sep2, y: p1B.y - Math.cos(rot2) * sep2 },
    { x: p1B.x - Math.sin(rot2) * sep2, y: p1B.y + Math.cos(rot2) * sep2 },
  ];

  if (d3 <= 0.005) {
    // Stage 2 -> 4 cleavage
    const stretch = Math.sin(d2 * Math.PI) * 0.18;
    drawCleavageSpindle(ctx, quadCenters[0].x, quadCenters[0].y, quadCenters[1].x, quadCenters[1].y, rStage4, d2, alpha);
    drawCleavageSpindle(ctx, quadCenters[2].x, quadCenters[2].y, quadCenters[3].x, quadCenters[3].y, rStage4, d2, alpha);
    for (const c of quadCenters) {
      drawOrganicCell(ctx, c.x, c.y, rStage4 * (1 - stretch * 0.35), rStage4 * (1 + stretch), 0, alpha, pulse);
    }
    return;
  }

  // Stage 4 -> 8 organic multicellular morula rosette
  const rStage8 = rStage4 * lerp(1.0, 0.77, d3);
  const sep3 = baseRadius * 0.38 * d3;
  const stretch = Math.sin(d3 * Math.PI) * 0.16;

  quadCenters.forEach((parent, idx) => {
    const baseAng = Math.atan2(parent.y - cy, parent.x - cx) + Math.PI * 0.5;
    const dx = Math.cos(baseAng) * sep3;
    const dy = Math.sin(baseAng) * sep3;
    const cA = { x: parent.x - dx, y: parent.y - dy };
    const cB = { x: parent.x + dx, y: parent.y + dy };
    drawCleavageSpindle(ctx, cA.x, cA.y, cB.x, cB.y, rStage8, d3, alpha);
    const localPulse = 0.5 + 0.5 * Math.sin(time * 4.8 + idx * 1.1);
    drawOrganicCell(ctx, cA.x, cA.y, rStage8 * (1 + stretch * 0.5), rStage8 * (1 - stretch * 0.25), baseAng, alpha, localPulse);
    drawOrganicCell(ctx, cB.x, cB.y, rStage8 * (1 + stretch * 0.5), rStage8 * (1 - stretch * 0.25), baseAng, alpha, localPulse);
  });
}

/** Draw an unfurling Victorian copperplate fern frond silhouette at a Tree of Life canopy tip */
function drawCanvasFernFrond(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number,
  angle: number,
  bloom: number,
  alpha: number
): void {
  if (bloom <= 0.02 || alpha <= 0.01) return;
  const s = scale * easeOutCubic(bloom);
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(s, s);
  ctx.globalAlpha = alpha * bloom;
  ctx.strokeStyle = 'rgba(182, 238, 174, 0.9)';
  ctx.fillStyle = 'rgba(156, 224, 152, 0.26)';
  ctx.lineWidth = 1.4;
  ctx.lineCap = 'round';

  // Arching rachis & curled fiddlehead tip
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.bezierCurveTo(10, -8, 26, -12, 42, -5);
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(44, -2, 3.2, -Math.PI * 0.85, Math.PI * 0.95);
  ctx.stroke();

  // Paired pinnae fronds
  const pairs = [
    { x: 9, y: -5, len: 11 },
    { x: 16, y: -8, len: 12.5 },
    { x: 23, y: -9, len: 11 },
    { x: 30, y: -8.5, len: 8.5 },
    { x: 36, y: -7, len: 6 },
  ];
  for (const p of pairs) {
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
    ctx.quadraticCurveTo(p.x + 2, p.y - p.len * 0.7, p.x + 6, p.y - p.len);
    ctx.quadraticCurveTo(p.x + 6, p.y - p.len * 0.35, p.x, p.y);
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
    ctx.quadraticCurveTo(p.x + 3, p.y + p.len * 0.65, p.x + 8, p.y + p.len * 0.85);
    ctx.quadraticCurveTo(p.x + 6, p.y + p.len * 0.25, p.x, p.y);
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}

/** Draw luminous butterfly wings gently unfolding at a Tree of Life canopy tip */
function drawCanvasButterfly(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number,
  angle: number,
  bloom: number,
  time: number,
  alpha: number
): void {
  if (bloom <= 0.02 || alpha <= 0.01) return;
  const s = scale * easeOutCubic(bloom);
  const flap = 0.78 + 0.22 * Math.sin(time * 5.8 + x * 0.03);
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(s, s);
  ctx.globalAlpha = alpha * bloom;

  for (const side of [-1, 1]) {
    ctx.save();
    ctx.scale(side * flap, 1);

    // Forewing
    const wingGrad = ctx.createLinearGradient(0, -14, 24, 6);
    wingGrad.addColorStop(0, 'rgba(255, 242, 186, 0.52)');
    wingGrad.addColorStop(0.55, 'rgba(154, 232, 182, 0.32)');
    wingGrad.addColorStop(1, 'rgba(232, 198, 98, 0.44)');
    ctx.fillStyle = wingGrad;
    ctx.strokeStyle = 'rgba(255, 242, 188, 0.9)';
    ctx.lineWidth = 1.2;

    ctx.beginPath();
    ctx.moveTo(0, -1);
    ctx.bezierCurveTo(9, -18, 25, -16, 23, -3);
    ctx.bezierCurveTo(21, 4, 10, 4, 0, 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Hindwing
    ctx.beginPath();
    ctx.moveTo(0, 2);
    ctx.bezierCurveTo(10, 4, 18, 12, 13, 18);
    ctx.bezierCurveTo(8, 22, 2, 15, 0, 7);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Delicate golden wing vein
    ctx.strokeStyle = 'rgba(255, 248, 214, 0.55)';
    ctx.lineWidth = 0.7;
    ctx.beginPath();
    ctx.moveTo(1, 0);
    ctx.quadraticCurveTo(11, -7, 19, -8);
    ctx.moveTo(1, 3);
    ctx.quadraticCurveTo(8, 9, 11, 14);
    ctx.stroke();

    ctx.restore();
  }

  // Slender thorax & antennae
  ctx.strokeStyle = 'rgba(255, 244, 198, 0.92)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(0, -5);
  ctx.lineTo(0, 8);
  ctx.stroke();
  ctx.lineWidth = 0.8;
  ctx.beginPath();
  ctx.moveTo(0, -5);
  ctx.quadraticCurveTo(-4, -12, -7, -13);
  ctx.moveTo(0, -5);
  ctx.quadraticCurveTo(4, -12, 7, -13);
  ctx.stroke();

  ctx.restore();
}

/**
 * Draw one of 4 distinct perched Galápagos Finch silhouettes with characteristic adaptive beak morphology.
 */
function drawCanvasGalapagosFinch(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number,
  variant: 0 | 1 | 2 | 3,
  facingLeft: boolean,
  bloom: number,
  alpha: number
): void {
  if (bloom <= 0.02 || alpha <= 0.01) return;
  const s = scale * easeOutCubic(bloom);
  ctx.save();
  ctx.translate(x, y - 4 * s);
  ctx.scale(facingLeft ? -s : s, s);
  ctx.globalAlpha = alpha * bloom;

  // Soft warm gold halo around finch silhouette
  const glow = ctx.createRadialGradient(0, -6, 2, 0, -6, 24);
  glow.addColorStop(0, 'rgba(255, 236, 162, 0.34)');
  glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, -6, 24, 0, Math.PI * 2);
  ctx.fill();

  // Perched songbird body + tail + head
  ctx.fillStyle = 'rgba(246, 228, 162, 0.34)';
  ctx.strokeStyle = 'rgba(255, 244, 196, 0.92)';
  ctx.lineWidth = 1.25;
  ctx.lineJoin = 'round';

  ctx.beginPath();
  // Tail extending back-down
  ctx.moveTo(-16, 4);
  ctx.lineTo(-8, -3);
  // Curved back & crown of head
  ctx.bezierCurveTo(-4, -10, 2, -14, 7, -14);
  ctx.bezierCurveTo(11, -14, 13, -11, 13.5, -8.5);
  // Throat & rounded breast down to perch
  ctx.bezierCurveTo(11, -2, 6, 3, -2, 3);
  ctx.lineTo(-15, 7);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Folded wing line
  ctx.strokeStyle = 'rgba(182, 238, 192, 0.72)';
  ctx.lineWidth = 0.9;
  ctx.beginPath();
  ctx.moveTo(-6, -3);
  ctx.quadraticCurveTo(2, -5, 6, 0);
  ctx.stroke();

  // Adaptive radiation beak silhouette (4 iconic Darwinian variations!)
  ctx.fillStyle = 'rgba(255, 242, 184, 0.78)';
  ctx.strokeStyle = 'rgba(255, 250, 224, 0.96)';
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  if (variant === 0) {
    // Large Ground Finch — heavy deep nut-crushing beak
    ctx.moveTo(12.2, -12.6);
    ctx.bezierCurveTo(18.5, -12.2, 23.0, -8.8, 24.4, -6.2);
    ctx.bezierCurveTo(20.2, -4.0, 15.8, -3.8, 12.2, -5.2);
  } else if (variant === 1) {
    // Medium Ground Finch — classic conical seed beak
    ctx.moveTo(12.4, -11.4);
    ctx.bezierCurveTo(17.4, -10.8, 21.0, -8.4, 22.8, -6.8);
    ctx.bezierCurveTo(19.0, -5.2, 15.2, -5.0, 12.4, -6.2);
  } else if (variant === 2) {
    // Small Tree Finch — compact hooked insect beak
    ctx.moveTo(12.4, -11.0);
    ctx.bezierCurveTo(16.6, -11.5, 19.8, -9.4, 20.8, -6.8);
    ctx.bezierCurveTo(18.0, -6.8, 15.2, -6.6, 12.4, -7.0);
  } else {
    // Warbler Finch — delicate slender needle probing beak
    ctx.moveTo(12.4, -10.2);
    ctx.bezierCurveTo(17.6, -10.0, 22.2, -9.2, 25.0, -8.0);
    ctx.bezierCurveTo(21.6, -7.0, 16.8, -6.8, 12.4, -7.4);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Crisp bright eye pinpoint
  ctx.fillStyle = '#fffdf0';
  ctx.beginPath();
  ctx.arc(8.6, -10.2, 1.15, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

/** Draw majestic soaring avian wings crowning the apex of the Tree of Life */
function drawCanvasSoaringWings(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number,
  bloom: number,
  time: number,
  alpha: number
): void {
  if (bloom <= 0.02 || alpha <= 0.01) return;
  const s = scale * easeOutCubic(bloom);
  const glide = Math.sin(time * 3.1) * 0.07;

  ctx.save();
  ctx.translate(x, y - 6 * s);
  ctx.scale(s, s);
  ctx.globalAlpha = alpha * bloom;

  // Luminous golden-emerald zenith halo
  const halo = ctx.createRadialGradient(0, -6, 2, 0, -6, 48);
  halo.addColorStop(0, 'rgba(255, 248, 206, 0.46)');
  halo.addColorStop(0.5, 'rgba(138, 232, 178, 0.16)');
  halo.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(0, -6, 48, 0, Math.PI * 2);
  ctx.fill();

  for (const side of [-1, 1]) {
    ctx.save();
    ctx.scale(side, 1);
    ctx.rotate(glide);

    const wGrad = ctx.createLinearGradient(0, -4, 48, -22);
    wGrad.addColorStop(0, 'rgba(255, 248, 210, 0.62)');
    wGrad.addColorStop(0.55, 'rgba(224, 214, 134, 0.36)');
    wGrad.addColorStop(1, 'rgba(138, 228, 178, 0.42)');
    ctx.fillStyle = wGrad;
    ctx.strokeStyle = 'rgba(255, 246, 204, 0.92)';
    ctx.lineWidth = 1.3;
    ctx.lineJoin = 'round';

    // Primary soaring wing silhouette with sculpted primary feathers
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(10, -14, 28, -24, 48, -22);
    ctx.bezierCurveTo(42, -14, 38, -10, 44, -11);
    ctx.bezierCurveTo(36, -6, 30, -4, 35, -3);
    ctx.bezierCurveTo(24, 2, 14, 4, 0, 4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Inner covert feather lines
    ctx.strokeStyle = 'rgba(255, 250, 224, 0.56)';
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.moveTo(4, 0);
    ctx.quadraticCurveTo(20, -10, 38, -16);
    ctx.moveTo(5, 2);
    ctx.quadraticCurveTo(18, -4, 31, -8);
    ctx.stroke();

    ctx.restore();
  }

  // Delicate center body crest
  ctx.fillStyle = '#fff9de';
  ctx.beginPath();
  ctx.ellipse(0, 1, 2.4, 6.2, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

/**
 * Exclusive 4-Act Flagship Cinematic for Charles Darwin (UR · 查尔斯·达尔文 · 生命的演化)
 *
 * Wall-clock synced timeline (~8.05s) + clamped deltaTime physics:
 * - Act 1 (生命之初): Primordial abyssal sea, bioluminescent shafts, Ammonite spiral & live mitosis (1->2->4->8)
 * - Act 2 (自然选择与生命之树): Recursive organic Tree of Life, extinct twigs pruned, sap pulses & living silhouettes
 * - Act 3 (演化之冠): Golden botanical veins & luminous spores weave into UR emerald-brass card frame
 * - Act 4 -> Triumph: Sun-dappled Kew Gardens dawn -> Darwin epigraph -> weighted 3D UR card -> quiet spore settle & rAF stop
 */
export const DarwinRevealStage: React.FC<RevealStageProps> = ({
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
  const [beat, setBeat] = useState<DarwinBeat>(reducedMotion ? 'act1' : 'extract');
  const [heroFlipped, setHeroFlipped] = useState(false);
  const [cardVisible, setCardVisible] = useState(false);
  const [headerVisible, setHeaderVisible] = useState(false);
  const [controlsReady, setControlsReady] = useState(false);
  const [epigraphMode, setEpigraphMode] = useState<'none' | 'darkness' | 'light'>('none');
  const [darknessLevel, setDarknessLevel] = useState(0);
  const [sepiaBlend, setSepiaBlend] = useState(0); // 0 = deep abyssal oceanic teal, 1 = Victorian sepia-emerald
  const [dawnRadius, setDawnRadius] = useState(0);
  const [climaxBloom, setClimaxBloom] = useState(0);
  const [act2ManuscriptAlpha, setAct2ManuscriptAlpha] = useState(0);
  const [cinematicRafActive, setCinematicRafActive] = useState(true);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const cameraContainerRef = useRef<HTMLDivElement>(null);
  const cameraRef = useRef(new CameraRig());
  const rafIdRef = useRef(0);
  const skippedRef = useRef(false);
  const triumphNotifiedRef = useRef(false);
  const onReachedTriumphRef = useRef(onReachedTriumph);
  onReachedTriumphRef.current = onReachedTriumph;

  const jumpToQuietTriumph = useCallback(() => {
    skippedRef.current = true;
    if (rafIdRef.current) {
      cancelAnimationFrame(rafIdRef.current);
      rafIdRef.current = 0;
    }
    soundEngine.stopCinematicAudio();
    cameraRef.current.reset();
    if (cameraContainerRef.current) {
      cameraContainerRef.current.style.transform = 'translate3d(0px, 0px, 0) scale(1)';
    }
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (canvas && ctx) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
    setBeat('triumph');
    setDarknessLevel(0);
    setSepiaBlend(1);
    setDawnRadius(1);
    setClimaxBloom(0);
    setAct2ManuscriptAlpha(0);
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
    setSepiaBlend(0);
    setDawnRadius(0);
    setClimaxBloom(0);
    setAct2ManuscriptAlpha(0);
    setEpigraphMode('darkness');
    setCardVisible(false);
    setHeaderVisible(false);
    setControlsReady(false);
    soundEngine.playUrThemeCue('darwin', 'act1');

    const t1 = window.setTimeout(() => {
      if (skippedRef.current) return;
      setBeat('act2');
      setSepiaBlend(1);
      setAct2ManuscriptAlpha(0.88);
      soundEngine.playUrThemeCue('darwin', 'act2');
    }, 750);

    const t2 = window.setTimeout(() => {
      if (skippedRef.current) return;
      setBeat('act4');
      setAct2ManuscriptAlpha(0);
      setDarknessLevel(0);
      setDawnRadius(1);
      setEpigraphMode('light');
      setCardVisible(true);
      setHeaderVisible(true);
      soundEngine.playUrThemeCue('darwin', 'act4');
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

  // Full continuous wall-clock-synced timeline + clamped dt physics 4-Act Cinematic Engine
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
    setSepiaBlend(0);
    setDawnRadius(0);
    setClimaxBloom(0);
    setAct2ManuscriptAlpha(0);
    setCinematicRafActive(true);

    const camera = cameraRef.current;
    camera.reset();

    const initSize = syncHighDpiCanvas(canvas, ctx);
    const rng = createSeededRng(18311227 + runId * 97); // HMS Beagle departure date: 27 Dec 1831

    // Seed primordial marine plankton drifting in Act 1 abyssal sea
    const plankton: MarinePlankton[] = [];
    for (let i = 0; i < 52; i++) {
      const rKind = rng();
      plankton.push({
        x: initSize.w * (0.08 + rng() * 0.84),
        y: initSize.h * (0.08 + rng() * 0.84),
        vx: (rng() - 0.5) * 14,
        vy: -6 - rng() * 14,
        r: 1.0 + rng() * 2.4,
        alpha: 0.22 + rng() * 0.48,
        phase: rng() * Math.PI * 2,
        kind: rKind < 0.58 ? 'orb' : rKind < 0.84 ? 'diatom' : 'flagellate',
      });
    }

    // Build deterministic organic recursive Tree of Life
    const { branches, sapPulses } = buildEvolutionTree();
    const livingBranchIndices: number[] = [];
    branches.forEach((b, idx) => {
      if (!b.extinct && b.depth >= 2) livingBranchIndices.push(idx);
    });

    // Seed canopy pollen/seed spores for Act 3 convergence into card frame
    const sporePalette = ['#f8e8a4', '#9eecc0', '#e3c76e', '#d6f5b8'];
    const canopySpores: CanopySpore[] = [];
    for (let i = 0; i < 76; i++) {
      canopySpores.push({
        sourceBranchIdx: livingBranchIndices[i % livingBranchIndices.length],
        perimAngle: (i / 76) * Math.PI * 2,
        t: rng(),
        speed: 0.48 + rng() * 0.36,
        size: 1.6 + rng() * 2.3,
        wobblePhase: rng() * Math.PI * 2,
        color: sporePalette[i % sporePalette.length],
        alpha: 0.52 + rng() * 0.44,
      });
    }

    // Settling Kew Gardens botanical spores spawned at Act 4
    let settlingSpores: SettlingSpore[] = [];
    const spawnSettlingSpores = (cx: number, cy: number) => {
      const palette = ['#fff7d4', '#e8d284', '#a8e2b2', '#d4b85e'];
      settlingSpores = [];
      for (let i = 0; i < 58; i++) {
        const ang = (Math.PI * 2 * i) / 58 + (rng() - 0.5) * 0.22;
        const speed = 95 + rng() * 265;
        settlingSpores.push({
          x: cx + (rng() - 0.5) * 34,
          y: cy + (rng() - 0.5) * 34,
          vx: Math.cos(ang) * speed,
          vy: Math.sin(ang) * speed - 30,
          size: 2.2 + rng() * 3.6,
          color: palette[i % palette.length],
          age: 0,
          maxAge: 1.45 + rng() * 1.15,
          rot: rng() * Math.PI * 2,
          rotVel: (rng() - 0.5) * 3.4,
          swayPhase: rng() * Math.PI * 2,
          kind: i % 3 === 0 ? 'seed' : 'pollen',
        });
      }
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

    let lastDarkness = -1;
    let lastSepia = -1;
    let lastDawn = -1;
    let lastBloom = -1;
    let lastManuscript = -1;

    const tick = (now: number) => {
      if (skippedRef.current) {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        rafIdRef.current = 0;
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
        soundEngine.playUrThemeCue('darwin', 'breach');
        camera.triggerImpulse(2.6);
        camera.setTarget(1.03, 0, 0);
      }
      if (!fired.act1 && elapsed >= T_ACT1) {
        fired.act1 = true;
        setBeat('act1');
        setEpigraphMode('darkness');
        soundEngine.playUrThemeCue('darwin', 'act1');
        camera.setTarget(1.07, 0, 8);
      }
      if (!fired.act2 && elapsed >= T_ACT2) {
        fired.act2 = true;
        setBeat('act2');
        soundEngine.playUrThemeCue('darwin', 'act2');
        camera.triggerImpulse(1.9);
        camera.setTarget(1.0, 0, -4); // Pull smoothly back to behold full Tree of Life!
      }
      if (!fired.act3 && elapsed >= T_ACT3) {
        fired.act3 = true;
        setBeat('act3');
        setEpigraphMode('none');
        soundEngine.playUrThemeCue('darwin', 'act3');
        camera.setTarget(1.035, 0, 0);
      }
      if (!fired.act4 && elapsed >= T_ACT4) {
        fired.act4 = true;
        setBeat('act4');
        setEpigraphMode('light');
        soundEngine.playUrThemeCue('darwin', 'act4');
        camera.triggerImpulse(2.8);
        camera.setTarget(1.025, 0, 0);
        spawnSettlingSpores(cx, cy);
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

      // ===== 3. CONTINUOUS BACKDROP DARKNESS, PALETTE SHIFT & KEW DAWN =====
      const darkIn = smoothstep(T_BREACH + 0.08, T_ACT1 + 0.14, elapsed);
      const darkOut = 1 - smoothstep(T_ACT4 + 0.08, T_ACT4 + 1.2, elapsed);
      const nextDark = Number((darkIn * darkOut).toFixed(2));
      if (Math.abs(nextDark - lastDarkness) >= 0.02) {
        lastDarkness = nextDark;
        setDarknessLevel(nextDark);
      }

      const nextSepia = Number(smoothstep(T_ACT2 - 0.12, T_ACT2 + 0.58, elapsed).toFixed(2));
      if (Math.abs(nextSepia - lastSepia) >= 0.03) {
        lastSepia = nextSepia;
        setSepiaBlend(nextSepia);
      }

      const nextDawn = Number(smoothstep(T_ACT4, T_ACT4 + 1.18, elapsed).toFixed(2));
      if (Math.abs(nextDawn - lastDawn) >= 0.02) {
        lastDawn = nextDawn;
        setDawnRadius(nextDawn);
      }

      let nextBloom = 0;
      if (elapsed >= T_ACT4 - 0.12 && elapsed <= T_ACT4 + 1.42) {
        const rise = smoothstep(T_ACT4 - 0.12, T_ACT4 + 0.24, elapsed);
        const fall = 1 - smoothstep(T_ACT4 + 0.36, T_ACT4 + 1.42, elapsed);
        nextBloom = Number((rise * fall * 0.86).toFixed(2));
      }
      if (Math.abs(nextBloom - lastBloom) >= 0.02) {
        lastBloom = nextBloom;
        setClimaxBloom(nextBloom);
      }

      const msIn = smoothstep(T_ACT2 + 0.24, T_ACT2 + 0.74, elapsed);
      const msOut = 1 - smoothstep(T_ACT3 - 0.22, T_ACT3 + 0.22, elapsed);
      const nextMs = Number((msIn * msOut).toFixed(2));
      if (Math.abs(nextMs - lastManuscript) >= 0.02) {
        lastManuscript = nextMs;
        setAct2ManuscriptAlpha(nextMs);
      }

      // ===== 4. HIGH-DPI CANVAS COMPOSITION =====
      ctx.clearRect(0, 0, w, h);

      // Shared responsive Tree of Life geometry (used in Act 2 and Act 3 canopy convergence)
      const treeRootX = cx;
      const treeRootY = h * 0.80;
      const treeW = Math.min(w * 0.82, 560);
      const treeH = Math.min(h * 0.64, 470);
      const toTreeScreen = (pt: Vec2): Vec2 => ({
        x: treeRootX + pt.x * treeW,
        y: treeRootY + pt.y * treeH,
      });

      // --- ACT 1: PRIMORDIAL ABYSSAL SEA, AMMONITE SPIRAL & LIVE MITOSIS (1.30s – 3.28s) ---
      if (elapsed >= T_ACT1 - 0.15 && elapsed <= T_ACT2 + 0.32) {
        const act1In = smoothstep(T_ACT1 - 0.12, T_ACT1 + 0.24, elapsed);
        const act1Out = 1 - smoothstep(T_ACT2 - 0.08, T_ACT2 + 0.30, elapsed);
        const act1Alpha = act1In * act1Out;
        const act1U = clamp01((elapsed - T_ACT1) / (T_ACT2 - T_ACT1));

        // 1A. Soft underwater bioluminescent caustic shafts
        drawAbyssalLightShafts(ctx, w, h, cx, elapsed, act1Alpha);

        // 1B. Drifting marine plankton & microscopic diatoms
        ctx.save();
        for (const p of plankton) {
          p.x += (p.vx + Math.sin(elapsed * 1.1 + p.phase) * 6) * dt;
          p.y += p.vy * dt;
          if (p.y < -12) {
            p.y = h + 12;
            p.x = w * (0.08 + ((p.phase * 17) % 1) * 0.84);
          }
          if (p.x < -12) p.x = w + 12;
          if (p.x > w + 12) p.x = -12;

          const twinkle = 0.6 + 0.4 * Math.sin(elapsed * 2.6 + p.phase);
          const a = p.alpha * twinkle * act1Alpha;
          if (a <= 0.01) continue;

          if (p.kind === 'orb') {
            ctx.fillStyle = `rgba(156, 242, 214, ${a.toFixed(3)})`;
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
            ctx.fill();
          } else if (p.kind === 'diatom') {
            ctx.strokeStyle = `rgba(232, 224, 152, ${(a * 0.85).toFixed(3)})`;
            ctx.lineWidth = 0.9;
            ctx.beginPath();
            ctx.ellipse(p.x, p.y, p.r * 1.7, p.r * 0.72, p.phase + elapsed * 0.2, 0, Math.PI * 2);
            ctx.stroke();
          } else {
            ctx.strokeStyle = `rgba(128, 228, 198, ${(a * 0.8).toFixed(3)})`;
            ctx.lineWidth = 0.85;
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.r * 0.85, 0, Math.PI * 2);
            ctx.stroke();
            ctx.beginPath();
            ctx.moveTo(p.x, p.y + p.r);
            ctx.quadraticCurveTo(
              p.x + Math.sin(elapsed * 7 + p.phase) * 3.5,
              p.y + p.r + 4.5,
              p.x - Math.sin(elapsed * 7 + p.phase) * 2.5,
              p.y + p.r + 9
            );
            ctx.stroke();
          }
        }
        ctx.restore();

        // 1C. Golden Ammonite Nautilus spiral unfurling from deep geological time
        const ammoniteR = Math.min(w, h) * 0.24;
        const spiralReveal = smoothstep(0.05, 0.92, act1U);
        drawDeepAmmoniteSpiral(ctx, cx, cy, ammoniteR, spiralReveal, elapsed, act1Alpha * 0.86);

        // 1D. Live animated mitosis (1 -> 2 -> 4 -> 8 cells) gliding smoothly down into the Tree root at transition
        const rootDescend = smoothstep(T_ACT2 - 0.24, T_ACT2 + 0.24, elapsed);
        const cellCenterY = lerp(cy, treeRootY, easeInOutSine(rootDescend));
        const baseCellR = Math.min(w, h) < 520 ? 25 : 33;
        const cellScale = lerp(1, 0.42, rootDescend);
        drawPrimordialMitosis(ctx, cx, cellCenterY, baseCellR * cellScale, act1U, elapsed, act1Alpha);
      }

      // --- ACT 2: PROCEDURAL ORGANIC RECURSIVE TREE OF LIFE & NATURAL SELECTION (2.92s – 6.22s) ---
      if (elapsed >= T_ACT2 - 0.08 && elapsed <= T_ACT4 - 0.08) {
        const act2In = smoothstep(T_ACT2 - 0.06, T_ACT2 + 0.2, elapsed);
        const act2Out = 1 - smoothstep(T_ACT3 + 0.16, T_ACT4 - 0.12, elapsed);
        const treeAlpha = act2In * act2Out;
        const act2Progress = clamp01((elapsed - T_ACT2) / (T_ACT3 - T_ACT2));

        if (treeAlpha > 0.01) {
          ctx.save();
          // Soft verdant root & canopy ambient glow
          const rootGlow = ctx.createRadialGradient(
            treeRootX,
            treeRootY - treeH * 0.12,
            4,
            treeRootX,
            treeRootY - treeH * 0.12,
            treeH * 0.56
          );
          rootGlow.addColorStop(0, `rgba(218, 210, 128, ${(0.22 * treeAlpha).toFixed(3)})`);
          rootGlow.addColorStop(0.45, `rgba(68, 148, 108, ${(0.12 * treeAlpha).toFixed(3)})`);
          rootGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
          ctx.fillStyle = rootGlow;
          ctx.fillRect(0, 0, w, h);

          // Draw each organic Bézier branch with natural selection pruning for extinct lineages
          for (let i = 0; i < branches.length; i++) {
            const br = branches[i];
            const localGrow = clamp01((act2Progress - br.growStart) / Math.max(0.01, br.growEnd - br.growStart));
            if (localGrow <= 0.005) continue;

            const p0 = toTreeScreen(br.p0);
            const c1 = toTreeScreen(br.c1);
            const c2 = toTreeScreen(br.c2);
            const p1 = toTreeScreen(br.p1);

            let effectiveGrow = easeOutCubic(localGrow);
            let branchAlpha = treeAlpha;
            let extinctPrune = 0;

            if (br.extinct) {
              extinctPrune = smoothstep(br.pruneStart, br.pruneStart + 0.24, act2Progress);
              effectiveGrow *= 1 - extinctPrune * 0.22;
              branchAlpha *= lerp(0.68, 0.2, extinctPrune);
            }

            const sub = splitCubicBezier(p0, c1, c2, p1, effectiveGrow);
            const avgWidth = lerp(br.widthStart, br.widthEnd, effectiveGrow * 0.55) * (treeH / 440);

            if (br.extinct) {
              // Extinct clade fades into faint dashed sepia-fossil trace (Natural Selection!)
              ctx.save();
              ctx.strokeStyle = `rgba(182, 168, 134, ${branchAlpha.toFixed(3)})`;
              ctx.lineWidth = Math.max(0.8, avgWidth);
              ctx.lineCap = 'round';
              if (extinctPrune > 0.35) ctx.setLineDash([3, 4]);
              ctx.beginPath();
              ctx.moveTo(sub.p0.x, sub.p0.y);
              ctx.bezierCurveTo(sub.c1.x, sub.c1.y, sub.c2.x, sub.c2.y, sub.p1.x, sub.p1.y);
              ctx.stroke();
              ctx.setLineDash([]);
              ctx.restore();
            } else {
              // Surviving living clade: soft emerald aura + warm antique botanical gold wood/vein core
              ctx.save();
              ctx.lineCap = 'round';
              ctx.strokeStyle = `rgba(92, 198, 144, ${(0.24 * branchAlpha).toFixed(3)})`;
              ctx.lineWidth = avgWidth * 2.5;
              ctx.beginPath();
              ctx.moveTo(sub.p0.x, sub.p0.y);
              ctx.bezierCurveTo(sub.c1.x, sub.c1.y, sub.c2.x, sub.c2.y, sub.p1.x, sub.p1.y);
              ctx.stroke();

              const bGrad = ctx.createLinearGradient(sub.p0.x, sub.p0.y, sub.p1.x, sub.p1.y);
              bGrad.addColorStop(0, `rgba(188, 162, 86, ${(0.92 * branchAlpha).toFixed(3)})`);
              bGrad.addColorStop(0.55, `rgba(232, 214, 138, ${(0.95 * branchAlpha).toFixed(3)})`);
              bGrad.addColorStop(1, `rgba(166, 236, 186, ${(0.94 * branchAlpha).toFixed(3)})`);
              ctx.strokeStyle = bGrad;
              ctx.lineWidth = Math.max(1.0, avgWidth);
              ctx.beginPath();
              ctx.moveTo(sub.p0.x, sub.p0.y);
              ctx.bezierCurveTo(sub.c1.x, sub.c1.y, sub.c2.x, sub.c2.y, sub.p1.x, sub.p1.y);
              ctx.stroke();
              ctx.restore();
            }

            // Luminous node dot & iconic evolutionary silhouette blooming at living canopy tips!
            if (!br.extinct && br.tipKind !== 'none' && localGrow > 0.72) {
              const tipBloom = smoothstep(0.72, 1.0, localGrow) * smoothstep(br.growEnd - 0.05, br.growEnd + 0.16, act2Progress + 0.08);
              const tipScaleBase = (Math.min(w, h) < 540 ? 0.78 : 1.0) * br.tipScale;

              // Small golden bud glint at tip
              ctx.save();
              ctx.fillStyle = `rgba(255, 248, 206, ${(0.85 * tipBloom * treeAlpha).toFixed(3)})`;
              ctx.beginPath();
              ctx.arc(p1.x, p1.y, 2.5, 0, Math.PI * 2);
              ctx.fill();
              ctx.restore();

              if (br.tipKind === 'fern') {
                drawCanvasFernFrond(ctx, p1.x, p1.y, tipScaleBase, br.tipAngle, tipBloom, treeAlpha);
              } else if (br.tipKind === 'butterfly') {
                drawCanvasButterfly(ctx, p1.x, p1.y, tipScaleBase, br.tipAngle, tipBloom, elapsed, treeAlpha);
              } else if (br.tipKind === 'finch0') {
                drawCanvasGalapagosFinch(ctx, p1.x, p1.y, tipScaleBase, 0, false, tipBloom, treeAlpha);
              } else if (br.tipKind === 'finch1') {
                drawCanvasGalapagosFinch(ctx, p1.x, p1.y, tipScaleBase, 1, false, tipBloom, treeAlpha);
              } else if (br.tipKind === 'finch2') {
                drawCanvasGalapagosFinch(ctx, p1.x, p1.y, tipScaleBase, 2, true, tipBloom, treeAlpha);
              } else if (br.tipKind === 'finch3') {
                drawCanvasGalapagosFinch(ctx, p1.x, p1.y, tipScaleBase, 3, true, tipBloom, treeAlpha);
              } else if (br.tipKind === 'wings') {
                drawCanvasSoaringWings(ctx, p1.x, p1.y, tipScaleBase, tipBloom, elapsed, treeAlpha);
              }
            }
          }

          // Living glowing sap pulses streaming smoothly upward through surviving veins
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          for (const sp of sapPulses) {
            const br = branches[sp.branchIdx];
            const localGrow = clamp01((act2Progress - br.growStart) / Math.max(0.01, br.growEnd - br.growStart));
            if (localGrow < 0.25) continue;
            const posT = ((elapsed * sp.speed + sp.phase) % 1) * localGrow;
            const pt = toTreeScreen(evalCubicBezier(br.p0, br.c1, br.c2, br.p1, posT));
            const pulseAlpha = Math.sin(posT * Math.PI) * treeAlpha * 0.82;
            if (pulseAlpha <= 0.02) continue;

            const sapGrad = ctx.createRadialGradient(pt.x, pt.y, 0.2, pt.x, pt.y, sp.size * 3.1);
            sapGrad.addColorStop(0, `rgba(255, 252, 218, ${pulseAlpha.toFixed(3)})`);
            sapGrad.addColorStop(0.45, `rgba(148, 240, 184, ${(pulseAlpha * 0.58).toFixed(3)})`);
            sapGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
            ctx.fillStyle = sapGrad;
            ctx.beginPath();
            ctx.arc(pt.x, pt.y, sp.size * 3.1, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();

          ctx.restore();
        }
      }

      // --- ACT 3: CANOPY VEINS & BOTANICAL SPORES WEAVING INTO EMERALD-BRASS UR FRAME (4.72s – 6.65s) ---
      if (elapsed >= T_ACT3 - 0.12 && elapsed <= T_CARD_EMERGE + 0.22) {
        const act3In = smoothstep(T_ACT3 - 0.1, T_ACT3 + 0.22, elapsed);
        const act3Out = 1 - smoothstep(T_ACT4 - 0.04, T_CARD_EMERGE + 0.18, elapsed);
        const act3Alpha = act3In * act3Out;
        const act3U = clamp01((elapsed - T_ACT3) / (T_ACT4 - T_ACT3));
        const convergeProgress = smoothstep(0.14, 0.96, act3U);

        const cardHalfW = Math.min(170, w * 0.31);
        const cardHalfH = cardHalfW * 1.45;

        // Flowing golden botanical vein arcs curving smoothly around emerging card frame
        if (act3Alpha > 0.01) {
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          const ribbonCount = 6;
          for (let r = 0; r < ribbonCount; r++) {
            const side = r % 2 === 0 ? -1 : 1;
            const tier = Math.floor(r / 2);
            const startX = cx + side * (treeW * (0.36 - tier * 0.08));
            const startY = cy - treeH * (0.28 - tier * 0.14);
            const endX = cx + side * cardHalfW;
            const endY = cy + (tier - 1) * cardHalfH * 0.72;
            const ctrlX = cx + side * lerp(treeW * 0.44, cardHalfW * 1.18, convergeProgress);
            const ctrlY = lerp(startY, endY, 0.5) - 24 * Math.sin(elapsed * 2.2 + r);

            const drawT = smoothstep(0.0, 0.65, act3U);
            const p0 = { x: startX, y: startY };
            const p1 = { x: endX, y: endY };
            const c1 = { x: ctrlX, y: ctrlY };
            const sub = splitCubicBezier(p0, c1, c1, p1, drawT);

            const vGrad = ctx.createLinearGradient(p0.x, p0.y, p1.x, p1.y);
            vGrad.addColorStop(0, 'rgba(130, 224, 168, 0)');
            vGrad.addColorStop(0.5, `rgba(244, 222, 134, ${(0.56 * act3Alpha).toFixed(3)})`);
            vGrad.addColorStop(1, `rgba(154, 236, 184, ${(0.78 * act3Alpha).toFixed(3)})`);
            ctx.strokeStyle = vGrad;
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.moveTo(sub.p0.x, sub.p0.y);
            ctx.bezierCurveTo(sub.c1.x, sub.c1.y, sub.c2.x, sub.c2.y, sub.p1.x, sub.p1.y);
            ctx.stroke();
          }

          // Swirling luminous botanical pollen & seed spores weaving onto UR card perimeter
          const cEase = easeInOutSine(convergeProgress);
          for (const sp of canopySpores) {
            sp.t += sp.speed * dt;
            if (sp.t > 1) sp.t -= 1;

            const srcBranch = branches[sp.sourceBranchIdx];
            const tipScreen = toTreeScreen(srcBranch.p1);
            const swirlAng = sp.perimAngle + elapsed * 0.85 + sp.t * 1.4;
            const swirlR = lerp(treeW * 0.32, 0, cEase);

            const sx = tipScreen.x + Math.cos(swirlAng) * swirlR * 0.35 + Math.sin(elapsed * 3.1 + sp.wobblePhase) * 14;
            const sy = tipScreen.y + Math.sin(swirlAng) * swirlR * 0.25 - sp.t * 28;

            // Target point along rounded rectangular UR card perimeter
            const perimA = sp.perimAngle + sp.t * 1.5;
            const cosA = Math.cos(perimA);
            const sinA = Math.sin(perimA);
            const rectScale = 1 / Math.max(Math.abs(cosA) / cardHalfW, Math.abs(sinA) / cardHalfH);
            const tx = cx + cosA * rectScale * (1 - cEase * 0.04);
            const ty = cy + sinA * rectScale * (1 - cEase * 0.04);

            const x = lerp(sx, tx, cEase);
            const y = lerp(sy, ty, cEase);

            const edgeFade = Math.sin(sp.t * Math.PI);
            const a = sp.alpha * edgeFade * act3Alpha;
            if (a <= 0.01) continue;

            ctx.fillStyle = sp.color;
            ctx.globalAlpha = a;
            ctx.beginPath();
            ctx.arc(x, y, sp.size, 0, Math.PI * 2);
            ctx.fill();

            // Soft pollen bloom halo
            ctx.globalAlpha = a * 0.3;
            ctx.beginPath();
            ctx.arc(x, y, sp.size * 2.5, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();

          // Converging UR Card Frame in botanical emerald-gold & warm antique brass
          ctx.save();
          ctx.globalAlpha = act3Alpha;
          drawConvergingCardFrame(
            ctx,
            w,
            cx,
            cy,
            convergeProgress,
            'rgba(136, 232, 174, 0.9)',
            'rgba(246, 224, 134, 0.96)',
            'rgba(182, 152, 68, 0.88)'
          );
          ctx.restore();
        }
      }

      // --- ACT 4: DRIFTING GOLDEN BOTANICAL SPORES SETTLING GENTLY INTO QUIET TRIUMPH ---
      let sporesStillAlive = false;
      if (elapsed >= T_ACT4 && settlingSpores.length > 0) {
        const alive: SettlingSpore[] = [];
        const drag = Math.exp(-dt * 2.4);

        ctx.save();
        for (const m of settlingSpores) {
          m.age += dt;
          if (m.age >= m.maxAge) continue;

          m.vx *= drag;
          m.vy = m.vy * drag + 34 * dt; // soft botanical drift settle
          m.x += (m.vx + Math.sin(elapsed * 2.4 + m.swayPhase) * 14) * dt;
          m.y += m.vy * dt;
          m.rot += m.rotVel * dt;

          const lifeRatio = 1 - m.age / m.maxAge;
          const a = Math.pow(lifeRatio, 1.35) * 0.84;

          ctx.save();
          ctx.translate(m.x, m.y);
          ctx.rotate(m.rot);
          ctx.globalAlpha = a;
          ctx.fillStyle = m.color;
          if (m.kind === 'seed') {
            // Delicate winged samara / botanical leaf-seed silhouette
            ctx.scale(1, 0.65 + 0.35 * Math.cos(m.age * 4.5));
            ctx.beginPath();
            ctx.moveTo(-m.size * 1.15, 0);
            ctx.quadraticCurveTo(0, -m.size * 0.72, m.size * 1.15, 0);
            ctx.quadraticCurveTo(0, m.size * 0.72, -m.size * 1.15, 0);
            ctx.closePath();
            ctx.fill();
          } else {
            // Luminous golden pollen grain with soft aura
            ctx.beginPath();
            ctx.arc(0, 0, m.size * 0.56, 0, Math.PI * 2);
            ctx.fill();
            ctx.globalAlpha = a * 0.32;
            ctx.beginPath();
            ctx.arc(0, 0, m.size * 1.35, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();
          alive.push(m);
        }
        ctx.restore();

        settlingSpores = alive;
        sporesStillAlive = alive.length > 0;
      }

      // Once Triumph is reached and spores finish settling (or safety cap), STOP rAF completely!
      if (fired.triumph && (!sporesStillAlive || elapsed >= T_TRIUMPH + 1.8)) {
        ctx.clearRect(0, 0, w, h);
        rafIdRef.current = 0;
        setCinematicRafActive(false);
        return;
      }

      rafIdRef.current = requestAnimationFrame(tick);
    };

    rafIdRef.current = requestAnimationFrame(tick);

    return () => {
      if (rafIdRef.current) {
        cancelAnimationFrame(rafIdRef.current);
        rafIdRef.current = 0;
      }
      soundEngine.stopCinematicAudio();
    };
  }, [reducedMotion, runId]);

  const showSkip = beat !== 'triumph';
  const isBreached = beat !== 'extract';
  const showExtractionCard = beat === 'extract' || beat === 'breach';
  const isFullCinemaDark = (darknessLevel > 0.06 || beat === 'act4') && beat !== 'triumph';

  return (
    <div
      data-testid="darwin-reveal-stage"
      data-reveal-beat={beat}
      data-cinematic-raf={cinematicRafActive ? 'true' : 'false'}
      className={
        isFullCinemaDark
          ? 'fixed inset-0 z-50 pt-16 light-museum-table overflow-hidden flex flex-col items-center justify-center'
          : 'relative flex-1 w-full min-h-[calc(100vh-4rem)] overflow-hidden flex flex-col items-center justify-center'
      }
    >
      {/* ================= CONTINUOUS DEEP ABYSSAL TEAL -> SEPIA-EMERALD -> KEW DAWN LAYER ================= */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          opacity: darknessLevel,
          background:
            dawnRadius > 0.01
              ? `radial-gradient(circle at 50% 48%, rgba(248, 245, 222, 0) ${(dawnRadius * 48).toFixed(1)}%, rgba(16, 30, 22, 0.88) ${(dawnRadius * 74 + 18).toFixed(1)}%, #051312 100%)`
              : 'radial-gradient(ellipse 74% 64% at 50% 46%, #0c2927 0%, #051312 52%, #020808 100%)',
        }}
      />

      {/* Smooth Victorian sepia-emerald naturalist wash during Acts 2–3 */}
      {sepiaBlend > 0.01 && darknessLevel > 0.02 && (
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            opacity: darknessLevel * sepiaBlend * (1 - dawnRadius * 0.85),
            background:
              'radial-gradient(ellipse 76% 68% at 50% 52%, #18281c 0%, #0d1a13 54%, #060d09 100%)',
          }}
        />
      )}

      {/* Quiet Sun-Dappled Kew Gardens Botanical Gallery Halo behind settled card */}
      <div
        className="absolute inset-0 pointer-events-none transition-opacity duration-700"
        style={{
          opacity: cardVisible ? (beat === 'triumph' ? 0.56 : 0.84) : 0,
          background:
            'radial-gradient(circle 480px at 50% 48%, rgba(248, 244, 214, 0.74) 0%, rgba(182, 212, 152, 0.2) 45%, transparent 78%)',
        }}
      />

      {/* BACK-STAGE SUN-DAPPLED KEW GARDENS GOLDEN-GREEN CLIMAX BLOOM (strictly behind card!) */}
      {climaxBloom > 0.01 && (
        <div
          className="absolute inset-0 pointer-events-none z-10"
          style={{
            opacity: climaxBloom,
            background:
              'radial-gradient(circle 540px at 50% 48%, rgba(255, 252, 232, 0.94) 0%, rgba(226, 232, 162, 0.52) 40%, rgba(154, 202, 144, 0.24) 72%, transparent 100%)',
          }}
        />
      )}

      {/* ================= CAMERA-CONTROLLED CINEMATIC STAGE ================= */}
      <div
        ref={cameraContainerRef}
        className="relative z-20 flex-1 w-full flex flex-col items-center justify-center will-change-transform"
      >
        {/* High-DPI Continuous Canvas (Abyssal Mitosis -> Tree of Life -> Botanical Frame -> Settling Spores) */}
        <canvas
          ref={canvasRef}
          className="absolute inset-0 w-full h-full pointer-events-none z-10"
        />

        {/* ===== PHASE 0: SEAMLESS PHYSICAL EXTRACTION & VERDIGRIS-GOLD UR BREACH ===== */}
        {showExtractionCard && !reducedMotion && (
          <UrExtractionOverlay
            pack={pack}
            totalCards={totalCards}
            runId={runId}
            isBreached={isBreached}
            breachAccentHex="#cbe69a"
            breachGlowRgba="rgba(116, 206, 148, 0.58)"
            breachLabel="✦ 检测到生命演化共鸣 · UR 博物档案苏醒"
          />
        )}

        {/* ===== ACT 2 NOTEBOOK B MARGINALIA OVERLAY (SUBTLE NATURALIST INK-GOLD) ===== */}
        {act2ManuscriptAlpha > 0.01 && (
          <div
            className="absolute inset-0 pointer-events-none z-20 flex items-center justify-center"
            style={{ opacity: act2ManuscriptAlpha }}
            aria-hidden="true"
          >
            <div className="relative w-full max-w-4xl h-[440px] px-6">
              {/* Top-left: Faithful subtle echo of Darwin's 1837 Notebook B "I think" sketch */}
              <svg
                viewBox="0 0 180 140"
                className="hidden sm:block absolute top-6 left-6 w-[166px] h-[130px] opacity-82"
                fill="none"
              >
                <text
                  x="56"
                  y="20"
                  fill="#f4e6b4"
                  fontSize="16"
                  fontFamily="Cormorant Garamond, Georgia, serif"
                  fontStyle="italic"
                >
                  “I think”
                </text>
                <g stroke="#e4d292" strokeWidth="1.15" strokeLinecap="round">
                  <path d="M 78 112 L 78 88" />
                  <path d="M 78 88 L 56 68 L 42 46" />
                  <path d="M 56 68 L 60 44" />
                  <path d="M 78 88 L 82 60 L 80 38" />
                  <path d="M 82 60 L 96 42" />
                  <path d="M 78 88 L 104 72 L 122 52" />
                  <path d="M 104 72 L 124 82" />
                  {/* Crossbar extant species tips */}
                  <line x1="39" y1="48" x2="45" y2="44" />
                  <line x1="57" y1="44" x2="63" y2="44" />
                  <line x1="77" y1="38" x2="83" y2="38" />
                  <line x1="93" y1="41" x2="99" y2="43" />
                  <line x1="120" y1="50" x2="124" y2="54" />
                  <line x1="123" y1="79" x2="125" y2="85" />
                </g>
                <circle cx="78" cy="112" r="2.6" fill="#fff2be" />
                <text x="78" y="125" fill="#e6d698" fontSize="9.5" fontFamily="Cormorant Garamond, Georgia, serif" textAnchor="middle">
                  1
                </text>
                <text x="34" y="40" fill="#a2e8be" fontSize="10" fontFamily="Cormorant Garamond, Georgia, serif" fontWeight="700">
                  A
                </text>
                <text x="82" y="31" fill="#f5e6b2" fontSize="10" fontFamily="Cormorant Garamond, Georgia, serif" fontWeight="700">
                  B
                </text>
                <text x="128" y="48" fill="#a2e8be" fontSize="10" fontFamily="Cormorant Garamond, Georgia, serif" fontWeight="700">
                  C
                </text>
                <text x="131" y="88" fill="#f5e6b2" fontSize="10" fontFamily="Cormorant Garamond, Georgia, serif" fontWeight="700">
                  D
                </text>
              </svg>

              {/* Top-right: HMS Beagle Voyage coordinates */}
              <div className="absolute top-10 right-6 sm:right-12 text-right">
                <div className="font-mono-archival text-xs sm:text-base tracking-[0.2em] text-[#f5e7b8]/92">
                  HMS BEAGLE · 1831–1836
                </div>
                <div className="font-editorial italic text-xs sm:text-sm tracking-[0.12em] text-[#a8dec0]/82 mt-1">
                  “I think” · Transmutation Notebook B
                </div>
              </div>

              {/* Bottom-left: Natural Selection 1859 */}
              <div className="hidden sm:block absolute bottom-20 left-12">
                <div className="font-mono-archival text-xs tracking-[0.22em] text-[#e5d496]/80">
                  NATURAL SELECTION · 1859
                </div>
              </div>

              {/* Bottom-right: Origin of Species */}
              <div className="hidden sm:block absolute bottom-20 right-12 text-right">
                <div className="font-editorial italic text-xs tracking-[0.18em] text-[#cbe4b8]/78">
                  ON THE ORIGIN OF SPECIES · GALÁPAGOS 0°40&apos;S
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ===== ACT 4 & QUIET MUSEUM APPRECIATION: WEIGHTED HERO DARWIN UR CARD ===== */}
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
            epigraph={DARWIN_EPIGRAPH}
            inspectionHint="拖动倾斜细赏博物铜绿镀金与倾角显现的《笔记B·生命之树》隐藏烫金 · 点击或横滑翻看背面档案"
            themeAccentColor="#3c6b4f"
            onViewAllResults={onViewAllResults}
            onDrawAgain={onDrawAgain}
          />
        )}
      </div>

      {/* ================= EDITORIAL SUBTITLE LAYER (ACTS 1–2 DARKNESS & ACT 4 DAWN LEAD-IN) ================= */}
      {epigraphMode === 'darkness' && !cardVisible && (
        <div
          data-testid="darwin-act-subtitle"
          className="absolute bottom-12 sm:bottom-16 inset-x-4 z-30 flex flex-col items-center text-center pointer-events-none"
        >
          <p className="font-editorial italic text-base sm:text-xl tracking-[0.2em] text-[#e6efd4]/92 drop-shadow-[0_2px_16px_rgba(0,0,0,0.88)] transition-opacity duration-700">
            “在远古深海的微光里，生命悄然分枝，写下第一行演化的诗篇……”
          </p>
        </div>
      )}

      {epigraphMode === 'light' && !headerVisible && (
        <div
          data-testid="darwin-dawn-epigraph"
          className="absolute bottom-12 sm:bottom-16 inset-x-4 z-30 flex flex-col items-center text-center pointer-events-none"
        >
          <p className="ur-banner-reveal font-editorial italic text-base sm:text-xl tracking-[0.18em] text-[#355941] drop-shadow-[0_2px_18px_rgba(252,250,236,0.95)]">
            {DARWIN_EPIGRAPH}
          </p>
        </div>
      )}

      {/* ================= SKIP CINEMATIC BUTTON ================= */}
      {showSkip && <UrSkipButton darknessLevel={darknessLevel} onSkip={jumpToQuietTriumph} />}
    </div>
  );
};
