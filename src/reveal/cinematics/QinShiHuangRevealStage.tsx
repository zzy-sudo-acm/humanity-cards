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

type QinBeat = 'extract' | 'breach' | 'act1' | 'act2' | 'act3' | 'act4' | 'triumph';

// Seamless single-shot wall-clock timeline (~8.25s, Imperial Xuan-Black -> Bronze-Vermilion Dawn)
const T_BREACH = 0.78;
const T_ACT1 = 1.45; // 六国分立 · 金石初鸣：玄黑雾海 + 六国青铜裂片漂离 + 熔金小篆刻画
const T_ACT2 = 3.05; // 扫平六合 · 天下归一：六国磁吸熔铸半两与传国玉玺 + 车同轨度量衡 + 长城山脊与兵马俑军阵
const T_ACT3 = 4.88; // 玄黑金鼎：蟠龙青铜回纹、朱砂印火与山河经纬铸入典藏卡框
const T_ACT4 = 6.42; // 帝国破晓：青铜朱红朝阳径向展开 + 诗句先现
const T_CARD_EMERGE = 6.62; // 秦始皇 UR 卡牌自青铜晨光中庄严浮现
const T_TRIUMPH = 8.25; // 静谧博物馆鉴赏态，按钮轻柔浮现，金箔余烬收束并彻底停止 rAF

interface BronzeDust {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  phase: number;
  isEmber: boolean;
}

interface QinMote {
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
  shape: 'leaf' | 'ember' | 'star';
}

interface KingdomShardSpec {
  id: string;
  /** Direction angle around center in Act 1 fragmentation */
  angle: number;
  /** Radial drift factor relative to min(w,h) */
  distRatio: number;
  /** Subtle rotation in Act 1 */
  baseRot: number;
  /** Irregular fractured territory bronze polygon (normalized ~[-1, 1]) */
  poly: [number, number][];
  /** Distinct archaic Warring-States regional token motif (knife coin, spade coin, bi-jade, etc.) */
  token: 'qi-knife' | 'chu-ant' | 'yan-blade' | 'han-spade' | 'zhao-spade' | 'wei-spade';
}

const SIX_KINGDOM_SHARDS: KingdomShardSpec[] = [
  {
    id: 'qi',
    angle: -0.35,
    distRatio: 0.3,
    baseRot: 0.22,
    poly: [
      [-0.9, -0.5],
      [0.3, -0.95],
      [1.0, -0.2],
      [0.65, 0.78],
      [-0.45, 0.85],
      [-0.95, 0.2],
    ],
    token: 'qi-knife',
  },
  {
    id: 'chu',
    angle: 1.05,
    distRatio: 0.29,
    baseRot: -0.18,
    poly: [
      [-0.85, -0.62],
      [0.42, -0.88],
      [0.95, 0.1],
      [0.35, 0.92],
      [-0.72, 0.72],
    ],
    token: 'chu-ant',
  },
  {
    id: 'yan',
    angle: -1.35,
    distRatio: 0.28,
    baseRot: 0.15,
    poly: [
      [-0.75, -0.78],
      [0.58, -0.82],
      [0.92, -0.05],
      [0.45, 0.85],
      [-0.82, 0.45],
    ],
    token: 'yan-blade',
  },
  {
    id: 'han',
    angle: 2.15,
    distRatio: 0.28,
    baseRot: -0.25,
    poly: [
      [-0.88, -0.45],
      [0.2, -0.92],
      [0.88, -0.35],
      [0.72, 0.68],
      [-0.3, 0.9],
      [-0.92, 0.32],
    ],
    token: 'han-spade',
  },
  {
    id: 'zhao',
    angle: -2.42,
    distRatio: 0.31,
    baseRot: 0.28,
    poly: [
      [-0.82, -0.68],
      [0.48, -0.84],
      [0.98, 0.16],
      [0.28, 0.88],
      [-0.78, 0.62],
    ],
    token: 'zhao-spade',
  },
  {
    id: 'wei',
    angle: 3.02,
    distRatio: 0.29,
    baseRot: -0.14,
    poly: [
      [-0.78, -0.74],
      [0.38, -0.86],
      [0.94, -0.12],
      [0.58, 0.82],
      [-0.58, 0.78],
    ],
    token: 'wei-spade',
  },
];

/**
 * Stylized Archaic Small Seal (小篆) calligraphic stroke paths normalized around center [-1, 1].
 * Drawn progressively in glowing molten gold across the obsidian void in Act 1.
 */
const SEAL_STROKES: { pts: [number, number][]; start: number; end: number }[] = [
  // Top horizontal imperial lintel stroke
  {
    pts: [
      [-0.58, -0.58],
      [0, -0.62],
      [0.58, -0.58],
    ],
    start: 0.04,
    end: 0.26,
  },
  // Secondary balance stroke (一统对称横)
  {
    pts: [
      [-0.72, -0.24],
      [0, -0.28],
      [0.72, -0.24],
    ],
    start: 0.16,
    end: 0.42,
  },
  // Central sovereign vertical axis spine
  {
    pts: [
      [0, -0.78],
      [0, -0.1],
      [0, 0.72],
    ],
    start: 0.24,
    end: 0.56,
  },
  // Symmetrical sweeping left & right Qin Small Seal shoulders (篆书垂足)
  {
    pts: [
      [0, -0.28],
      [-0.36, -0.02],
      [-0.54, 0.48],
      [-0.64, 0.74],
    ],
    start: 0.38,
    end: 0.72,
  },
  {
    pts: [
      [0, -0.28],
      [0.36, -0.02],
      [0.54, 0.48],
      [0.64, 0.74],
    ],
    start: 0.42,
    end: 0.76,
  },
  // Inner balanced seal-box enclosing brackets
  {
    pts: [
      [-0.32, 0.12],
      [-0.32, 0.58],
      [0.32, 0.58],
      [0.32, 0.12],
    ],
    start: 0.58,
    end: 0.9,
  },
];

/** Draw archaic Warring-States regional currency/token silhouette engraved onto a bronze shard */
function drawKingdomTokenGlyph(
  ctx: CanvasRenderingContext2D,
  token: KingdomShardSpec['token'],
  size: number,
  alpha: number
): void {
  ctx.save();
  ctx.strokeStyle = `rgba(255, 232, 168, ${(0.78 * alpha).toFixed(3)})`;
  ctx.fillStyle = `rgba(232, 186, 92, ${(0.18 * alpha).toFixed(3)})`;
  ctx.lineWidth = 1.25;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  if (token === 'qi-knife' || token === 'yan-blade') {
    // Archaic curved bronze Knife-Coin (刀币) with ring pommel
    ctx.beginPath();
    ctx.moveTo(-size * 0.46, size * 0.36);
    ctx.quadraticCurveTo(0, size * 0.18, size * 0.44, -size * 0.38);
    ctx.lineTo(size * 0.24, -size * 0.46);
    ctx.quadraticCurveTo(-size * 0.12, -size * 0.04, -size * 0.34, size * 0.2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(-size * 0.42, size * 0.32, size * 0.13, 0, Math.PI * 2);
    ctx.stroke();
  } else if (token === 'chu-ant') {
    // Chu oval bronze ant-nose / cowrie coin token with archaic central notch
    ctx.beginPath();
    ctx.ellipse(0, 0, size * 0.28, size * 0.44, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, -size * 0.28);
    ctx.lineTo(0, size * 0.24);
    ctx.moveTo(-size * 0.14, -size * 0.04);
    ctx.lineTo(size * 0.14, -size * 0.04);
    ctx.stroke();
  } else {
    // Han / Zhao / Wei two-legged Spade Coin (布币) geometric silhouette
    ctx.beginPath();
    ctx.moveTo(-size * 0.12, -size * 0.46);
    ctx.lineTo(size * 0.12, -size * 0.46);
    ctx.lineTo(size * 0.14, -size * 0.18);
    ctx.lineTo(size * 0.38, -size * 0.1);
    ctx.lineTo(size * 0.34, size * 0.44);
    ctx.lineTo(size * 0.12, size * 0.44);
    ctx.lineTo(0, size * 0.16);
    ctx.lineTo(-size * 0.12, size * 0.44);
    ctx.lineTo(-size * 0.34, size * 0.44);
    ctx.lineTo(-size * 0.38, -size * 0.1);
    ctx.lineTo(-size * 0.14, -size * 0.18);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  ctx.restore();
}

/**
 * Draw atmospheric imperial Xuan-black obsidian mist & warm furnace ember haze.
 */
function drawImperialObsidianMist(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  time: number,
  alpha: number,
  cinnabarWarmth: number
): void {
  if (alpha <= 0.01) return;
  ctx.save();
  ctx.globalAlpha = alpha;

  const clouds = [
    { x: w * 0.26 + Math.sin(time * 0.42) * 34, y: h * 0.36, r: Math.max(w, h) * 0.42, c: 'rgba(42, 24, 22, 0.32)' },
    { x: w * 0.74 + Math.cos(time * 0.36) * 36, y: h * 0.62, r: Math.max(w, h) * 0.46, c: 'rgba(34, 22, 18, 0.3)' },
    {
      x: w * 0.5,
      y: h * 0.88,
      r: Math.max(w, h) * 0.52,
      c: `rgba(176, 52, 32, ${(0.08 + cinnabarWarmth * 0.24).toFixed(3)})`,
    },
  ];

  for (const cl of clouds) {
    const grad = ctx.createRadialGradient(cl.x, cl.y, 12, cl.x, cl.y, cl.r);
    grad.addColorStop(0, cl.c);
    grad.addColorStop(1, 'rgba(9, 7, 8, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
  }
  ctx.restore();
}

/**
 * Draw progressive glowing molten-gold Small Seal strokes carving across the dark void in Act 1.
 */
function drawMoltenSmallSealStrokes(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  scale: number,
  progress: number,
  alpha: number
): void {
  if (alpha <= 0.01 || progress <= 0.01) return;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  for (const stroke of SEAL_STROKES) {
    const localT = smoothstep(stroke.start, stroke.end, progress);
    if (localT <= 0.01) continue;

    // Interpolate polyline up to localT
    const segs = stroke.pts.length - 1;
    const totalPos = localT * segs;
    const fullSegs = Math.floor(totalPos);
    const frac = totalPos - fullSegs;

    const drawnPts: { x: number; y: number }[] = [];
    for (let i = 0; i <= Math.min(fullSegs, segs); i++) {
      drawnPts.push({
        x: cx + stroke.pts[i][0] * scale,
        y: cy + stroke.pts[i][1] * scale,
      });
    }
    if (fullSegs < segs && frac > 0.001) {
      const p0 = stroke.pts[fullSegs];
      const p1 = stroke.pts[fullSegs + 1];
      drawnPts.push({
        x: cx + lerp(p0[0], p1[0], frac) * scale,
        y: cy + lerp(p0[1], p1[1], frac) * scale,
      });
    }
    if (drawnPts.length < 2) continue;

    // Outer warm cinnabar-bronze molten glow
    ctx.strokeStyle = `rgba(218, 78, 42, ${(0.32 * alpha).toFixed(3)})`;
    ctx.lineWidth = 7.5;
    ctx.beginPath();
    ctx.moveTo(drawnPts[0].x, drawnPts[0].y);
    for (let i = 1; i < drawnPts.length; i++) ctx.lineTo(drawnPts[i].x, drawnPts[i].y);
    ctx.stroke();

    // Inner razor-crisp molten antique-gold Small Seal stroke
    ctx.strokeStyle = `rgba(255, 232, 156, ${(0.88 * alpha).toFixed(3)})`;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(drawnPts[0].x, drawnPts[0].y);
    for (let i = 1; i < drawnPts.length; i++) ctx.lineTo(drawnPts[i].x, drawnPts[i].y);
    ctx.stroke();

    // Glowing molten carving stylus tip while stroke is actively engraving
    if (localT < 0.98) {
      const tip = drawnPts[drawnPts.length - 1];
      const glow = ctx.createRadialGradient(tip.x, tip.y, 0.5, tip.x, tip.y, 16);
      glow.addColorStop(0, `rgba(255, 250, 224, ${(0.95 * alpha).toFixed(3)})`);
      glow.addColorStop(0.45, `rgba(238, 128, 56, ${(0.52 * alpha).toFixed(3)})`);
      glow.addColorStop(1, 'rgba(210, 62, 34, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(tip.x, tip.y, 16, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

/**
 * Draw the Six Warring-States fractured bronze shards drifting apart in Act 1
 * and magnetically surging inward to fuse at Act 2 onset!
 */
function drawSixKingdomShards(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  cx: number,
  cy: number,
  act1Progress: number,
  fuseProgress: number,
  alpha: number
): void {
  if (alpha <= 0.01) return;
  const unit = Math.min(w, h);
  const shardRadius = Math.max(26, Math.min(44, unit * 0.072));
  const easeFuse = easeInOutSine(fuseProgress);
  const driftOut = easeOutCubic(act1Progress);

  ctx.save();
  ctx.globalAlpha = alpha;

  for (let i = 0; i < SIX_KINGDOM_SHARDS.length; i++) {
    const s = SIX_KINGDOM_SHARDS[i];
    // Fragmented position drifts outward during Act 1, then surges magnetically to center in Act 2
    const maxDist = unit * s.distRatio * (0.68 + driftOut * 0.42);
    const curDist = maxDist * (1 - easeFuse);
    const rot = s.baseRot * (1 - easeFuse * 0.85) + driftOut * (i % 2 === 0 ? 0.14 : -0.14) * (1 - easeFuse);
    const sx = cx + Math.cos(s.angle) * curDist;
    const sy = cy + Math.sin(s.angle) * curDist * 0.84;

    // Luminous magnetic convergence streak trailing behind shard during Act 2 surge
    if (fuseProgress > 0.03 && fuseProgress < 0.96) {
      const trailDist = curDist + unit * 0.12 * Math.sin(fuseProgress * Math.PI);
      const tx = cx + Math.cos(s.angle) * trailDist;
      const ty = cy + Math.sin(s.angle) * trailDist * 0.84;
      const trailGrad = ctx.createLinearGradient(tx, ty, sx, sy);
      trailGrad.addColorStop(0, 'rgba(208, 56, 36, 0)');
      trailGrad.addColorStop(0.55, `rgba(224, 88, 44, ${(0.45 * alpha).toFixed(3)})`);
      trailGrad.addColorStop(1, `rgba(255, 228, 148, ${(0.88 * alpha).toFixed(3)})`);
      ctx.strokeStyle = trailGrad;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(tx, ty);
      ctx.lineTo(sx, sy);
      ctx.stroke();
    }

    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(rot);
    const scale = lerp(1, 0.56, easeFuse);
    ctx.scale(scale, scale);

    // Sculpted cast-bronze shard slab
    ctx.beginPath();
    s.poly.forEach(([px, py], idx) => {
      const x = px * shardRadius;
      const y = py * shardRadius;
      if (idx === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.closePath();

    const slabGrad = ctx.createLinearGradient(-shardRadius, -shardRadius, shardRadius, shardRadius);
    slabGrad.addColorStop(0, 'rgba(54, 38, 22, 0.92)');
    slabGrad.addColorStop(0.48, 'rgba(26, 18, 16, 0.95)');
    slabGrad.addColorStop(1, 'rgba(92, 42, 26, 0.9)');
    ctx.fillStyle = slabGrad;
    ctx.fill();

    // Glowing molten-cinnabar fractured bronze border
    ctx.strokeStyle = fuseProgress > 0.1 ? 'rgba(255, 224, 138, 0.95)' : 'rgba(218, 152, 68, 0.82)';
    ctx.lineWidth = 1.6;
    ctx.stroke();

    // Hot cinnabar inner fissure highlight
    ctx.strokeStyle = `rgba(226, 72, 44, ${(0.45 + fuseProgress * 0.45).toFixed(3)})`;
    ctx.lineWidth = 0.8;
    ctx.stroke();

    // Archaic regional currency emblem inside shard
    drawKingdomTokenGlyph(ctx, s.token, shardRadius * 0.82, 1 - fuseProgress * 0.5);

    ctx.restore();
  }

  ctx.restore();
}

/**
 * Draw the Monumental Unified Qin Banliang (外圆内方) & Imperial Square Chuan-guo Seal Emblem
 * forged when all six kingdoms fuse into one at Act 2.
 */
function drawImperialBanliangAndSeal(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  revealProgress: number,
  convergeProgress: number,
  alpha: number
): void {
  if (alpha <= 0.01 || revealProgress <= 0.01) return;
  const r = radius * lerp(1.12, 0.88, convergeProgress) * (0.76 + easeOutCubic(revealProgress) * 0.24);
  const sealHalf = r * 1.18;

  ctx.save();
  ctx.translate(cx, cy);
  ctx.globalAlpha = alpha;

  // 1. Expanding cast-bronze shockwave ring on unification impact
  if (revealProgress < 0.85) {
    const waveR = r * (1.05 + easeOutCubic(revealProgress) * 2.2);
    const waveAlpha = (1 - revealProgress / 0.85) * 0.72;
    ctx.strokeStyle = `rgba(255, 214, 118, ${waveAlpha.toFixed(3)})`;
    ctx.lineWidth = 2.4 * (1 - revealProgress * 0.7);
    ctx.beginPath();
    ctx.arc(0, 0, waveR, 0, Math.PI * 2);
    ctx.stroke();
  }

  // 2. Radiant imperial furnace halo (antique bronze-gold + deep cinnabar vermilion)
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const halo = ctx.createRadialGradient(0, 0, r * 0.16, 0, 0, r * 2.35);
  halo.addColorStop(0, `rgba(255, 240, 186, ${(0.56 * revealProgress).toFixed(3)})`);
  halo.addColorStop(0.32, `rgba(224, 96, 46, ${(0.34 * revealProgress).toFixed(3)})`);
  halo.addColorStop(0.68, `rgba(148, 92, 30, ${(0.14 * revealProgress).toFixed(3)})`);
  halo.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(0, 0, r * 2.35, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // 3. Outer Imperial Square Seal Frame (传国玉玺朱印方框) locking around the Banliang coin
  const sealReveal = smoothstep(0.16, 0.78, revealProgress);
  if (sealReveal > 0.01) {
    ctx.save();
    ctx.globalAlpha = alpha * sealReveal;
    ctx.strokeStyle = 'rgba(218, 66, 42, 0.86)';
    ctx.lineWidth = 2.1;
    ctx.strokeRect(-sealHalf, -sealHalf, sealHalf * 2, sealHalf * 2);

    ctx.strokeStyle = 'rgba(247, 223, 153, 0.65)';
    ctx.lineWidth = 0.9;
    ctx.strokeRect(-sealHalf + 6, -sealHalf + 6, (sealHalf - 6) * 2, (sealHalf - 6) * 2);

    // Imperial Panlong corner brackets on the square seal
    const cLen = sealHalf * 0.24;
    ctx.strokeStyle = 'rgba(255, 236, 174, 0.92)';
    ctx.lineWidth = 1.65;
    const dirs: [number, number][] = [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ];
    for (const [dx, dy] of dirs) {
      const bx = dx * (sealHalf + 7);
      const by = dy * (sealHalf + 7);
      ctx.beginPath();
      ctx.moveTo(bx - dx * cLen, by);
      ctx.lineTo(bx, by);
      ctx.lineTo(bx, by - dy * cLen);
      ctx.stroke();
    }
    ctx.restore();
  }

  // 4. Sculpted Antique-Bronze Qin Banliang Coin (外圆内方)
  const coinGrad = ctx.createRadialGradient(-r * 0.28, -r * 0.3, r * 0.1, 0, 0, r * 1.12);
  coinGrad.addColorStop(0, 'rgba(246, 214, 134, 0.42)');
  coinGrad.addColorStop(0.55, 'rgba(138, 96, 36, 0.48)');
  coinGrad.addColorStop(1, 'rgba(34, 22, 14, 0.86)');

  // Outer round body with square center punched out via even-odd rule!
  const holeHalf = r * 0.31;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.rect(-holeHalf, -holeHalf, holeHalf * 2, holeHalf * 2);
  ctx.fillStyle = coinGrad;
  ctx.fill('evenodd');

  // Raised milled bronze rims (outer circle + inner circle + square aperture bevel)
  ctx.strokeStyle = 'rgba(255, 234, 168, 0.96)';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(218, 164, 72, 0.62)';
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.85, 0, Math.PI * 2);
  ctx.stroke();

  // Glowing imperial square aperture (天圆地方核心)
  ctx.strokeStyle = 'rgba(255, 245, 204, 0.98)';
  ctx.lineWidth = 2.2;
  ctx.strokeRect(-holeHalf, -holeHalf, holeHalf * 2, holeHalf * 2);

  ctx.strokeStyle = 'rgba(232, 82, 48, 0.82)';
  ctx.lineWidth = 1.1;
  ctx.strokeRect(-holeHalf - 3.5, -holeHalf - 3.5, (holeHalf + 3.5) * 2, (holeHalf + 3.5) * 2);

  // Stylized Archaic Small-Seal strokes on Left (兩) & Right (半) flanks of the Banliang coin
  ctx.strokeStyle = 'rgba(255, 236, 174, 0.9)';
  ctx.lineWidth = Math.max(1.4, r * 0.032);
  ctx.lineCap = 'round';
  const f = r * 0.57;
  const hs = r * 0.22;
  // Left flank (兩)
  ctx.beginPath();
  ctx.moveTo(-f - hs * 0.7, -hs);
  ctx.lineTo(-f + hs * 0.7, -hs);
  ctx.moveTo(-f, -hs);
  ctx.lineTo(-f, hs);
  ctx.moveTo(-f - hs * 0.72, -hs * 0.35);
  ctx.lineTo(-f - hs * 0.72, hs);
  ctx.moveTo(-f + hs * 0.72, -hs * 0.35);
  ctx.lineTo(-f + hs * 0.72, hs);
  ctx.moveTo(-f - hs * 0.72, hs * 0.2);
  ctx.lineTo(-f + hs * 0.72, hs * 0.2);
  ctx.stroke();

  // Right flank (半)
  ctx.beginPath();
  ctx.moveTo(f - hs * 0.65, -hs);
  ctx.lineTo(f - hs * 0.28, -hs * 0.45);
  ctx.moveTo(f + hs * 0.65, -hs);
  ctx.lineTo(f + hs * 0.28, -hs * 0.45);
  ctx.moveTo(f - hs * 0.68, -hs * 0.18);
  ctx.lineTo(f + hs * 0.68, -hs * 0.18);
  ctx.moveTo(f - hs * 0.75, hs * 0.38);
  ctx.lineTo(f + hs * 0.75, hs * 0.38);
  ctx.moveTo(f, -hs * 1.05);
  ctx.lineTo(f, hs * 1.05);
  ctx.stroke();

  ctx.restore();
}

/**
 * Draw Twin Parallel Glowing Unified Chariot Tracks (车同轨) & Standard Bronze Ruler Graduations (度量衡)
 * locking horizontally across the viewport in Act 2!
 */
function drawUnifiedChariotTracksAndRuler(
  ctx: CanvasRenderingContext2D,
  w: number,
  cx: number,
  cy: number,
  progress: number,
  alpha: number
): void {
  if (alpha <= 0.01 || progress <= 0.01) return;
  const reach = w * 0.48 * easeOutCubic(progress);
  const trackHalfGap = Math.max(26, Math.min(46, w * 0.042));

  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.globalCompositeOperation = 'lighter';

  for (const sign of [-1, 1]) {
    const ty = cy + sign * trackHalfGap;
    const trackGrad = ctx.createLinearGradient(cx - reach, ty, cx + reach, ty);
    trackGrad.addColorStop(0, 'rgba(218, 162, 68, 0)');
    trackGrad.addColorStop(0.18, 'rgba(244, 206, 118, 0.76)');
    trackGrad.addColorStop(0.5, 'rgba(255, 244, 202, 0.92)');
    trackGrad.addColorStop(0.82, 'rgba(244, 206, 118, 0.76)');
    trackGrad.addColorStop(1, 'rgba(218, 162, 68, 0)');

    // Main gleaming axle-track rail
    ctx.strokeStyle = trackGrad;
    ctx.lineWidth = 1.65;
    ctx.beginPath();
    ctx.moveTo(cx - reach, ty);
    ctx.lineTo(cx + reach, ty);
    ctx.stroke();

    // Subtle secondary gauge hairline
    ctx.strokeStyle = `rgba(218, 76, 44, ${(0.35 * progress).toFixed(3)})`;
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.moveTo(cx - reach * 0.92, ty + sign * 5.5);
    ctx.lineTo(cx + reach * 0.92, ty + sign * 5.5);
    ctx.stroke();

    // Calibrated Qin Standard Bronze Ruler Graduations (度量衡刻度) locking symmetrically outward
    const tickSpacing = Math.max(14, Math.min(22, w * 0.018));
    const maxTicks = Math.floor(reach / tickSpacing);
    for (let k = 1; k <= maxTicks; k++) {
      const isMajor = k % 5 === 0;
      const tickLen = isMajor ? 10 : k % 2 === 0 ? 5.5 : 3.2;
      const distRatio = k / Math.max(1, maxTicks);
      const tickAlpha = (1 - distRatio * 0.65) * (isMajor ? 0.9 : 0.55);
      ctx.strokeStyle = isMajor
        ? `rgba(255, 236, 174, ${tickAlpha.toFixed(3)})`
        : `rgba(222, 178, 92, ${tickAlpha.toFixed(3)})`;
      ctx.lineWidth = isMajor ? 1.25 : 0.75;

      for (const side of [-1, 1]) {
        const tx = cx + side * k * tickSpacing;
        ctx.beginPath();
        ctx.moveTo(tx, ty);
        ctx.lineTo(tx, ty + sign * tickLen);
        ctx.stroke();
      }
    }
  }

  ctx.restore();
}

/**
 * Draw Atmospheric Great Wall Mountain Ridges & Solemn Terracotta Army (兵马俑) Phalanx
 * rising along the lower horizon bathed in warm cinnabar-gold torchlight!
 */
function drawGreatWallAndTerracottaHorizon(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  time: number,
  riseProgress: number,
  alpha: number
): void {
  if (alpha <= 0.01 || riseProgress <= 0.01) return;
  const easeRise = easeOutCubic(riseProgress);
  const baseHorizonY = h * 0.78 + (1 - easeRise) * 48;

  ctx.save();
  ctx.globalAlpha = alpha;

  // 1. Warm Cinnabar-Gold Torchlight Horizon Glow rising behind Great Wall & Terracotta ranks
  const torchGlow = ctx.createRadialGradient(
    w * 0.5,
    h * 0.92,
    24,
    w * 0.5,
    h * 0.88,
    Math.max(w * 0.62, 420)
  );
  torchGlow.addColorStop(0, `rgba(232, 92, 42, ${(0.34 * easeRise).toFixed(3)})`);
  torchGlow.addColorStop(0.42, `rgba(186, 118, 42, ${(0.18 * easeRise).toFixed(3)})`);
  torchGlow.addColorStop(1, 'rgba(9, 7, 8, 0)');
  ctx.fillStyle = torchGlow;
  ctx.fillRect(0, h * 0.52, w, h * 0.48);

  // 2. Distant Northern Mountain Ridge Silhouette + Sweeping Great Wall (万里长城)
  const ridgePts: [number, number][] = [];
  const segs = 28;
  for (let i = 0; i <= segs; i++) {
    const u = i / segs;
    const x = u * w;
    // Dramatic undulating Yan/Yinshan mountain crest dipping subtly near center
    const wave =
      Math.sin(u * Math.PI * 2.2 - 0.5) * 26 +
      Math.cos(u * Math.PI * 5.4) * 11 +
      Math.abs(u - 0.5) * -36;
    const y = baseHorizonY - 24 + wave;
    ridgePts.push([x, y]);
  }

  ctx.beginPath();
  ctx.moveTo(0, h);
  for (const [x, y] of ridgePts) ctx.lineTo(x, y);
  ctx.lineTo(w, h);
  ctx.closePath();
  const mtnGrad = ctx.createLinearGradient(0, baseHorizonY - 64, 0, h);
  mtnGrad.addColorStop(0, '#1e1312');
  mtnGrad.addColorStop(0.55, '#120b0b');
  mtnGrad.addColorStop(1, '#080607');
  ctx.fillStyle = mtnGrad;
  ctx.fill();

  // Golden-cinnabar sunlit rim tracing the Great Wall parapet along the mountain ridge
  ctx.strokeStyle = `rgba(238, 178, 86, ${(0.68 * easeRise).toFixed(3)})`;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  for (let i = 0; i < ridgePts.length; i++) {
    const [x, y] = ridgePts[i];
    if (i === 0) ctx.moveTo(x, y - 4);
    else ctx.lineTo(x, y - 4);
  }
  ctx.stroke();

  // Great Wall Beacon Watchtowers (烽火台) placed along left & right mountain crests
  const towerIndices = [4, 10, 18, 24];
  for (const idx of towerIndices) {
    const [tx, ty] = ridgePts[idx];
    const tw = w < 520 ? 14 : 20;
    const th = w < 520 ? 15 : 22;

    // Watchtower fortress silhouette
    ctx.fillStyle = '#18100f';
    ctx.strokeStyle = 'rgba(244, 188, 96, 0.72)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(tx - tw * 0.62, ty + 2);
    ctx.lineTo(tx - tw * 0.5, ty - th);
    ctx.lineTo(tx + tw * 0.5, ty - th);
    ctx.lineTo(tx + tw * 0.62, ty + 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Crenellated merlons atop watchtower
    for (let m = -1; m <= 1; m++) {
      ctx.fillStyle = '#241614';
      ctx.fillRect(tx + m * (tw * 0.34) - 2, ty - th - 3.5, 4, 3.5);
    }

    // Flickering cinnabar-amber signal beacon flame on each tower
    const flicker = 0.78 + 0.22 * Math.sin(time * 9 + idx * 2.1);
    const beaconGrad = ctx.createRadialGradient(tx, ty - th - 5, 0.5, tx, ty - th - 5, 16 * flicker);
    beaconGrad.addColorStop(0, `rgba(255, 232, 152, ${(0.9 * easeRise).toFixed(3)})`);
    beaconGrad.addColorStop(0.42, `rgba(232, 84, 38, ${(0.55 * easeRise).toFixed(3)})`);
    beaconGrad.addColorStop(1, 'rgba(200, 48, 24, 0)');
    ctx.fillStyle = beaconGrad;
    ctx.beginPath();
    ctx.arc(tx, ty - th - 5, 16 * flicker, 0, Math.PI * 2);
    ctx.fill();
  }

  // 3. Solemn Misty Terracotta Army (兵马俑) Silhouetted Phalanx along lower foreground
  // Two depth ranks: distant atmospheric rank + sharp foreground armored Qin infantry & halberds
  const drawTerracottaRank = (
    count: number,
    yBase: number,
    heightScale: number,
    fillHex: string,
    rimRgba: string
  ) => {
    const span = w * 0.92;
    const startX = w * 0.04;
    const step = span / Math.max(1, count - 1);

    for (let i = 0; i < count; i++) {
      const wx = startX + i * step + ((i % 3) - 1) * 3;
      const distFromCenter = Math.abs(wx - w * 0.5) / (w * 0.5);
      // Leave central breathing vista slightly lower so Banliang seal & tracks read cleanly
      const wy = yBase + (1 - distFromCenter) * 14;
      const hh = heightScale * (0.94 + (i % 3) * 0.04);

      ctx.save();
      ctx.translate(wx, wy);

      // Upright Qin Bronze Halberd / Spear (戈 / 矛)
      const spearX = hh * 0.28;
      ctx.strokeStyle = rimRgba;
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.moveTo(spearX, hh * 0.2);
      ctx.lineTo(spearX, -hh * 1.42);
      ctx.stroke();
      // Characteristic horizontal bronze Ge (戈) dagger-axe blade near top of pole
      ctx.beginPath();
      ctx.moveTo(spearX, -hh * 1.24);
      ctx.lineTo(spearX - hh * 0.16, -hh * 1.2);
      ctx.lineTo(spearX, -hh * 1.15);
      ctx.stroke();

      // Terracotta Warrior Silhouette: Topknot coiffure (发髻), head, layered lamellar shoulders & armored tunic
      ctx.fillStyle = fillHex;
      ctx.strokeStyle = rimRgba;
      ctx.lineWidth = 0.85;
      ctx.beginPath();
      // Armored lower flared skirt & torso
      ctx.moveTo(-hh * 0.24, hh * 0.26);
      ctx.lineTo(-hh * 0.28, -hh * 0.34);
      ctx.lineTo(-hh * 0.34, -hh * 0.62); // left armored shoulder pauldron
      ctx.lineTo(-hh * 0.14, -hh * 0.72);
      ctx.lineTo(hh * 0.14, -hh * 0.72);
      ctx.lineTo(hh * 0.34, -hh * 0.62); // right armored shoulder pauldron
      ctx.lineTo(hh * 0.28, -hh * 0.34);
      ctx.lineTo(hh * 0.24, hh * 0.26);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Head & iconic Qin off-center topknot / officer flat cap
      ctx.beginPath();
      ctx.arc(0, -hh * 0.84, hh * 0.125, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(hh * 0.05, -hh * 0.98, hh * 0.055, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    }
  };

  const backCount = w < 520 ? 11 : 17;
  const frontCount = w < 520 ? 9 : 15;
  drawTerracottaRank(
    backCount,
    baseHorizonY + 34,
    w < 520 ? 34 : 46,
    'rgba(22, 14, 13, 0.84)',
    `rgba(218, 132, 68, ${(0.34 * easeRise).toFixed(3)})`
  );
  drawTerracottaRank(
    frontCount,
    baseHorizonY + 62,
    w < 520 ? 44 : 60,
    '#0d0909',
    `rgba(246, 174, 86, ${(0.62 * easeRise).toFixed(3)})`
  );

  // Soft foreground ground mist softening the bottom edge
  const footMist = ctx.createLinearGradient(0, h * 0.84, 0, h);
  footMist.addColorStop(0, 'rgba(18, 10, 10, 0)');
  footMist.addColorStop(1, 'rgba(9, 7, 8, 0.92)');
  ctx.fillStyle = footMist;
  ctx.fillRect(0, h * 0.82, w, h * 0.18);

  ctx.restore();
}

/**
 * Draw Act 3 Imperial Bronze Panlong Fretwork, Cinnabar Seal Fire & Mountain-River Meridians
 * forging directly into the converging Qin Shi Huang UR Card silhouette.
 */
function drawAct3ImperialForge(
  ctx: CanvasRenderingContext2D,
  w: number,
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

  const reveal = easeOutCubic(smoothstep(0.0, 0.56, act3Progress));
  const outerFade = 1 - smoothstep(0.62, 1.0, convergeProgress) * 0.62;

  ctx.save();
  ctx.globalAlpha = alpha;

  // 1. Unified Mountain-River Imperial Meridian Arcs weaving into the card chassis
  const meridianRadii = [cardW * 0.54, cardW * 0.78, cardW * 1.04];
  for (let i = 0; i < meridianRadii.length; i++) {
    const rad = meridianRadii[i] * lerp(1.24, 1.0, convergeProgress);
    const sweep = clamp01(reveal * 1.32 - i * 0.14);
    if (sweep <= 0.01) continue;
    ctx.strokeStyle =
      i === 1
        ? `rgba(218, 70, 44, ${(0.44 * outerFade).toFixed(3)})`
        : `rgba(242, 206, 126, ${(0.32 * outerFade).toFixed(3)})`;
    ctx.lineWidth = i === 1 ? 1.3 : 0.9;
    if (i === 2) ctx.setLineDash([5, 6]);
    ctx.beginPath();
    ctx.arc(cx, cy, rad, -Math.PI * 0.5, -Math.PI * 0.5 + Math.PI * 2 * sweep);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  // 2. Four Forging Bronze Panlong Fretwork Corner Clamps & Cinnabar Seal-Fire Vectors
  const corners = [
    { x: rx, y: ry, dx: 1, dy: 1 },
    { x: rx + cardW, y: ry, dx: -1, dy: 1 },
    { x: rx + cardW, y: ry + cardH, dx: -1, dy: -1 },
    { x: rx, y: ry + cardH, dx: 1, dy: -1 },
  ];

  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (const c of corners) {
    const startScale = lerp(1.82, 1.0, easeInOutSine(convergeProgress));
    const sx = cx + (c.x - cx) * startScale;
    const sy = cy + (c.y - cy) * startScale;

    const fireGrad = ctx.createLinearGradient(sx, sy, c.x, c.y);
    fireGrad.addColorStop(0, 'rgba(186, 42, 28, 0)');
    fireGrad.addColorStop(0.45, `rgba(224, 78, 42, ${(0.68 * reveal).toFixed(3)})`);
    fireGrad.addColorStop(1, `rgba(255, 232, 158, ${(0.95 * reveal).toFixed(3)})`);

    ctx.strokeStyle = fireGrad;
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(c.x, c.y);
    ctx.stroke();

    // Sculpted Panlong Corner Clamp locking onto each corner of the card silhouette
    if (convergeProgress > 0.12) {
      const lockA = smoothstep(0.12, 0.78, convergeProgress);
      const offset = (1 - lockA) * 18;
      const bx = c.x - c.dx * offset;
      const by = c.y - c.dy * offset;
      const arm = 26;

      ctx.strokeStyle = `rgba(247, 223, 153, ${(0.92 * lockA).toFixed(3)})`;
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.moveTo(bx + c.dx * arm, by);
      ctx.lineTo(bx, by);
      ctx.lineTo(bx, by + c.dy * arm);
      ctx.stroke();

      // Inner stepped Panlong fret hook
      ctx.strokeStyle = `rgba(232, 86, 52, ${(0.82 * lockA).toFixed(3)})`;
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(bx + c.dx * 18, by + c.dy * 6);
      ctx.lineTo(bx + c.dx * 6, by + c.dy * 6);
      ctx.lineTo(bx + c.dx * 6, by + c.dy * 18);
      ctx.stroke();
    }
  }
  ctx.restore();

  // 3. Converging Antique Bronze-Gold, Cinnabar Vermilion & Xuan-Black Card Frame
  drawConvergingCardFrame(
    ctx,
    w,
    cx,
    cy,
    convergeProgress,
    '#f7df99',
    '#d94a30',
    '#a6792c'
  );

  ctx.restore();
}

/**
 * Exclusive 4-Act Flagship Cinematic for Qin Shi Huang (UR · 秦始皇 · 天下归一)
 *
 * Wall-clock synced timeline (~8.25s) + clamped deltaTime physics:
 * - Act 1: Imperial Xuan-black obsidian mist, 6 fractured Warring States bronze shards & molten Small Seal strokes
 * - Act 2: Gravitational unification fusing shards into Banliang + Imperial Seal, twin Chariot Tracks & Bronze Ruler,
 *          Great Wall mountain ridges & torchlit Terracotta Army silhouettes
 * - Act 3: Panlong bronze fretwork, cinnabar seal fire & mountain-river meridians forging into card frame
 * - Act 4 -> Triumph: Imperial bronze-and-vermilion sunrise -> weighted 3D Qin Shi Huang UR card -> settling motes & rAF stop
 */
export const QinShiHuangRevealStage: React.FC<RevealStageProps> = ({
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
  const [beat, setBeat] = useState<QinBeat>(reducedMotion ? 'act1' : 'extract');
  const [heroFlipped, setHeroFlipped] = useState(false);
  const [cardVisible, setCardVisible] = useState(false);
  const [headerVisible, setHeaderVisible] = useState(false);
  const [controlsReady, setControlsReady] = useState(false);
  const [epigraphMode, setEpigraphMode] = useState<'none' | 'warring' | 'unified'>('none');
  const [darknessLevel, setDarknessLevel] = useState(0);
  const [dawnRadius, setDawnRadius] = useState(0);
  const [climaxBloom, setClimaxBloom] = useState(0);
  const [act2MarginaliaAlpha, setAct2MarginaliaAlpha] = useState(0);
  const [cinematicRafActive, setCinematicRafActive] = useState(true);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const cameraContainerRef = useRef<HTMLDivElement>(null);
  const cameraRef = useRef(new CameraRig());
  const dustRef = useRef<BronzeDust[]>([]);
  const motesRef = useRef<QinMote[]>([]);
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
    setEpigraphMode('unified');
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
    setEpigraphMode('warring');
    setCardVisible(false);
    setHeaderVisible(false);
    setControlsReady(false);
    soundEngine.playUrThemeCue('qinshihuang', 'act1');

    const t1 = window.setTimeout(() => {
      if (skippedRef.current) return;
      setBeat('act2');
      setAct2MarginaliaAlpha(0.88);
      soundEngine.playUrThemeCue('qinshihuang', 'act2');
    }, 750);

    const t2 = window.setTimeout(() => {
      if (skippedRef.current) return;
      setBeat('act4');
      setAct2MarginaliaAlpha(0);
      setDarknessLevel(0);
      setDawnRadius(1);
      setEpigraphMode('unified');
      setCardVisible(true);
      setHeaderVisible(true);
      soundEngine.playUrThemeCue('qinshihuang', 'act4');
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

  // Full wall-clock-synced timeline + clamped dt physics 4-Act Cinematic Engine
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
    // Seed imperial bronze dust & warm floating furnace embers
    dustRef.current = Array.from({ length: 54 }, (_, i) => ({
      x: initSize.w * (0.06 + Math.random() * 0.88),
      y: initSize.h * (0.06 + Math.random() * 0.88),
      vx: (Math.random() - 0.5) * 14,
      vy: -8 - Math.random() * 16,
      size: 0.9 + Math.random() * 2.0,
      alpha: 0.22 + Math.random() * 0.52,
      phase: Math.random() * Math.PI * 2,
      isEmber: i % 3 === 0,
    }));

    const spawnImperialMotes = (cx: number, cy: number) => {
      const palette = ['#fff3cc', '#f2cf78', '#cf9a3c', '#e65838', '#b83524'];
      const list: QinMote[] = [];
      for (let i = 0; i < 62; i++) {
        const ang = (Math.PI * 2 * i) / 62 + (Math.random() - 0.5) * 0.16;
        const speed = 110 + Math.random() * 310;
        const isEmber = i % 4 === 0;
        list.push({
          x: cx + (Math.random() - 0.5) * 28,
          y: cy + (Math.random() - 0.5) * 28,
          vx: Math.cos(ang) * speed,
          vy: Math.sin(ang) * speed - 30,
          size: isEmber ? 2.2 + Math.random() * 2.6 : 3.2 + Math.random() * 4.2,
          color: palette[i % palette.length],
          age: 0,
          maxAge: 1.45 + Math.random() * 1.15,
          rot: Math.random() * Math.PI * 2,
          rotVel: (Math.random() - 0.5) * 4.2,
          shape: isEmber ? 'ember' : i % 3 === 0 ? 'leaf' : 'star',
        });
      }
      motesRef.current = list;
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
      const cy = h * 0.46;

      // ===== 1. KEYFRAME AUDIO & STATE TRIGGERS =====
      if (!fired.extract) {
        fired.extract = true;
        soundEngine.playCardExtractSlide();
        camera.setTarget(1.0, 0, 0);
      }
      if (!fired.breach && elapsed >= T_BREACH) {
        fired.breach = true;
        setBeat('breach');
        soundEngine.playUrThemeCue('qinshihuang', 'breach');
        camera.triggerImpulse(3.2);
        camera.setTarget(1.03, 0, 0);
      }
      if (!fired.act1 && elapsed >= T_ACT1) {
        fired.act1 = true;
        setBeat('act1');
        setEpigraphMode('warring');
        soundEngine.playUrThemeCue('qinshihuang', 'act1');
        camera.setTarget(1.055, 0, 8);
      }
      if (!fired.act2 && elapsed >= T_ACT2) {
        fired.act2 = true;
        setBeat('act2');
        soundEngine.playUrThemeCue('qinshihuang', 'act2');
        camera.triggerImpulse(3.4);
        camera.setTarget(1.01, 0, -4);
      }
      if (!fired.act3 && elapsed >= T_ACT3) {
        fired.act3 = true;
        setBeat('act3');
        setEpigraphMode('none');
        soundEngine.playUrThemeCue('qinshihuang', 'act3');
        camera.setTarget(1.04, 0, 0);
      }
      if (!fired.act4 && elapsed >= T_ACT4) {
        fired.act4 = true;
        setBeat('act4');
        setEpigraphMode('unified');
        soundEngine.playUrThemeCue('qinshihuang', 'act4');
        camera.triggerImpulse(3.2);
        camera.setTarget(1.03, 0, 0);
        spawnImperialMotes(cx, h * 0.48);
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

      // ===== 3. BACKDROP DARKNESS, RADIAL DAWN, CLIMAX BLOOM & MARGINALIA =====
      const darkIn = smoothstep(T_BREACH + 0.08, T_ACT1 + 0.14, elapsed);
      const darkOut = 1 - smoothstep(T_ACT4 + 0.08, T_ACT4 + 1.22, elapsed);
      const nextDark = Number((darkIn * darkOut).toFixed(2));
      if (Math.abs(nextDark - lastDarkness) >= 0.02) {
        lastDarkness = nextDark;
        setDarknessLevel(nextDark);
      }

      const nextDawn = Number(smoothstep(T_ACT4, T_ACT4 + 1.18, elapsed).toFixed(2));
      if (Math.abs(nextDawn - lastDawn) >= 0.02) {
        lastDawn = nextDawn;
        setDawnRadius(nextDawn);
      }

      let nextBloom = 0;
      if (elapsed >= T_ACT4 - 0.12 && elapsed <= T_ACT4 + 1.45) {
        const rise = smoothstep(T_ACT4 - 0.12, T_ACT4 + 0.22, elapsed);
        const fall = 1 - smoothstep(T_ACT4 + 0.34, T_ACT4 + 1.45, elapsed);
        nextBloom = Number((rise * fall * 0.88).toFixed(2));
      }
      if (Math.abs(nextBloom - lastBloom) >= 0.02) {
        lastBloom = nextBloom;
        setClimaxBloom(nextBloom);
      }

      const msIn = smoothstep(T_ACT2 + 0.28, T_ACT2 + 0.78, elapsed);
      const msOut = 1 - smoothstep(T_ACT3 - 0.22, T_ACT3 + 0.2, elapsed);
      const nextMs = Number((msIn * msOut).toFixed(2));
      if (Math.abs(nextMs - lastMarginalia) >= 0.02) {
        lastMarginalia = nextMs;
        setAct2MarginaliaAlpha(nextMs);
      }

      // ===== 4. CONTINUOUS HIGH-DPI CANVAS COMPOSITION =====
      ctx.clearRect(0, 0, w, h);

      // Ambient Imperial Obsidian Mist & Floating Bronze Dust (Acts 1–3)
      if (elapsed >= T_ACT1 - 0.2 && elapsed <= T_ACT4 + 0.3) {
        const envIn = smoothstep(T_ACT1 - 0.16, T_ACT1 + 0.28, elapsed);
        const envOut = 1 - smoothstep(T_ACT4 - 0.08, T_ACT4 + 0.25, elapsed);
        const envAlpha = envIn * envOut;
        const cinnabarWarmth = smoothstep(T_ACT2 - 0.1, T_ACT2 + 0.65, elapsed);

        drawImperialObsidianMist(ctx, w, h, elapsed, envAlpha, cinnabarWarmth);

        ctx.save();
        for (const d of dustRef.current) {
          d.x += (d.vx + Math.sin(elapsed * 0.9 + d.phase) * 5) * dt;
          d.y += d.vy * dt;
          if (d.y < -10) {
            d.y = h + 8;
            d.x = w * (0.05 + Math.random() * 0.9);
          }
          const twinkle = 0.58 + 0.42 * Math.sin(elapsed * 2.6 + d.phase);
          const a = d.alpha * twinkle * envAlpha;
          if (a <= 0.01) continue;
          ctx.fillStyle = d.isEmber
            ? `rgba(236, 98, 52, ${a.toFixed(3)})`
            : `rgba(247, 223, 153, ${a.toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(d.x, d.y, d.size, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      // --- ACT 1 -> ACT 2 FUSION: SIX WARRING STATES SHARDS & MOLTEN SMALL SEAL ---
      if (elapsed >= T_ACT1 - 0.14 && elapsed <= T_ACT2 + 0.68) {
        const a1In = smoothstep(T_ACT1 - 0.1, T_ACT1 + 0.28, elapsed);
        const sealOut = 1 - smoothstep(T_ACT2 - 0.08, T_ACT2 + 0.34, elapsed);
        const act1Progress = clamp01((elapsed - T_ACT1) / (T_ACT2 - T_ACT1));

        // Glowing molten-gold Small Seal strokes carving across the dark obsidian void
        const sealScale = Math.min(w, h) * 0.24;
        drawMoltenSmallSealStrokes(ctx, cx, cy, sealScale, act1Progress, a1In * sealOut);

        // Six fractured bronze territory shards -> surge inward at T_ACT2 and fuse into Banliang!
        const fuseProgress = smoothstep(T_ACT2 - 0.04, T_ACT2 + 0.44, elapsed);
        const shardOut = 1 - smoothstep(T_ACT2 + 0.32, T_ACT2 + 0.56, elapsed);
        drawSixKingdomShards(ctx, w, h, cx, cy - h * 0.04, act1Progress, fuseProgress, a1In * shardOut);
      }

      // --- ACT 2: UNIFIED BANLIANG & SEAL, CHARIOT TRACKS, GREAT WALL & TERRACOTTA ARMY ---
      if (elapsed >= T_ACT2 + 0.1 && elapsed <= T_ACT3 + 0.6) {
        const a2In = smoothstep(T_ACT2 + 0.14, T_ACT2 + 0.48, elapsed);
        const a2Out = 1 - smoothstep(T_ACT3 + 0.02, T_ACT3 + 0.54, elapsed);
        const act2Alpha = a2In * a2Out;

        const revealProg = clamp01((elapsed - (T_ACT2 + 0.16)) / 1.05);
        const trackProg = smoothstep(T_ACT2 + 0.3, T_ACT2 + 1.15, elapsed);
        const horizonProg = smoothstep(T_ACT2 + 0.26, T_ACT2 + 1.25, elapsed);
        const act3Converge = smoothstep(T_ACT3 - 0.1, T_ACT3 + 0.48, elapsed);

        // Twin glowing unified chariot tracks (车同轨) & calibrated bronze ruler graduations
        drawUnifiedChariotTracksAndRuler(
          ctx,
          w,
          cx,
          cy - h * 0.04,
          trackProg,
          act2Alpha * (1 - act3Converge * 0.85)
        );

        // Great Wall mountain ridges + watchtowers + misty torchlit Terracotta Army silhouettes
        drawGreatWallAndTerracottaHorizon(
          ctx,
          w,
          h,
          elapsed,
          horizonProg,
          act2Alpha * (1 - act3Converge * 0.72)
        );

        // Monumental fused Qin Banliang Coin & Imperial Square Chuan-guo Seal at center
        const emblemR = Math.min(92, Math.max(54, Math.min(w, h) * 0.145));
        drawImperialBanliangAndSeal(
          ctx,
          cx,
          cy - h * 0.04,
          emblemR,
          revealProg,
          act3Converge,
          act2Alpha
        );
      }

      // --- ACT 3: IMPERIAL PANLONG FRETWORK, CINNABAR FIRE & CONVERGING CARD FRAME ---
      if (elapsed >= T_ACT3 - 0.1 && elapsed <= T_CARD_EMERGE + 0.24) {
        const a3In = smoothstep(T_ACT3 - 0.08, T_ACT3 + 0.22, elapsed);
        const a3Out = 1 - smoothstep(T_ACT4 - 0.04, T_CARD_EMERGE + 0.18, elapsed);
        const act3Progress = clamp01((elapsed - T_ACT3) / (T_ACT4 - T_ACT3));
        const convergeProgress = smoothstep(T_ACT4 - 0.74, T_ACT4, elapsed);

        drawAct3ImperialForge(
          ctx,
          w,
          cx,
          h * 0.48,
          act3Progress,
          convergeProgress,
          a3In * a3Out
        );
      }

      // --- ACT 4 -> TRIUMPH: RESTRAINED BRONZE-LEAF & EMBER MOTES SETTLING ---
      let motesStillAlive = false;
      if (elapsed >= T_ACT4 && motesRef.current.length > 0) {
        const alive: QinMote[] = [];
        const drag = Math.exp(-dt * 2.55);
        for (const m of motesRef.current) {
          m.age += dt;
          if (m.age >= m.maxAge) continue;
          m.vx *= drag;
          m.vy = m.vy * drag + (m.shape === 'ember' ? -18 : 38) * dt;
          m.x += m.vx * dt;
          m.y += m.vy * dt;
          m.rot += m.rotVel * dt;

          const life = 1 - m.age / m.maxAge;
          const alpha = Math.pow(life, 1.35) * 0.88;

          if (m.shape === 'leaf') {
            ctx.save();
            ctx.translate(m.x, m.y);
            ctx.rotate(m.rot);
            ctx.scale(1, Math.cos(m.age * 5.0));
            ctx.globalAlpha = alpha;
            ctx.fillStyle = m.color;
            ctx.fillRect(-m.size * 0.58, -m.size * 0.24, m.size * 1.16, m.size * 0.48);
            ctx.restore();
          } else if (m.shape === 'ember') {
            ctx.save();
            ctx.globalAlpha = alpha;
            ctx.fillStyle = m.color;
            ctx.beginPath();
            ctx.arc(m.x, m.y, m.size * 0.65, 0, Math.PI * 2);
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

      // Stop rAF completely after Triumph settles (zero background CPU usage!)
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
      data-testid="qinshihuang-reveal-stage"
      data-reveal-beat={beat}
      data-cinematic-raf={cinematicRafActive ? 'true' : 'false'}
      className={
        isFullCinemaDark
          ? 'fixed inset-0 z-50 pt-16 light-museum-table overflow-hidden flex flex-col items-center justify-center'
          : 'relative flex-1 w-full min-h-[calc(100vh-4rem)] overflow-hidden flex flex-col items-center justify-center'
      }
    >
      {/* ================= IMPERIAL QIN XUAN-BLACK VOID -> BRONZE-VERMILION DAWN ================= */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          opacity: darknessLevel,
          background:
            dawnRadius > 0.01
              ? `radial-gradient(circle at 50% 48%, rgba(252, 238, 210, 0) ${(dawnRadius * 48).toFixed(1)}%, rgba(36, 16, 14, 0.9) ${(dawnRadius * 74 + 18).toFixed(1)}%, #090708 100%)`
              : 'radial-gradient(ellipse 74% 64% at 50% 46%, #1c1211 0%, #0e0a0b 48%, #090708 100%)',
        }}
      />

      {/* Quiet Warm Imperial Bronze & Vermilion Gallery Halo behind settled card */}
      <div
        className="absolute inset-0 pointer-events-none transition-opacity duration-700"
        style={{
          opacity: cardVisible ? (beat === 'triumph' ? 0.58 : 0.85) : 0,
          background:
            'radial-gradient(circle 460px at 50% 48%, rgba(255, 240, 206, 0.78) 0%, rgba(224, 156, 78, 0.22) 42%, rgba(186, 68, 46, 0.12) 66%, transparent 80%)',
        }}
      />

      {/* Back-Stage Antique Bronze-Vermilion Climax Sunrise Bloom (behind card) */}
      {climaxBloom > 0.01 && (
        <div
          className="absolute inset-0 pointer-events-none z-10"
          style={{
            opacity: climaxBloom,
            background:
              'radial-gradient(circle 540px at 50% 48%, rgba(255, 248, 224, 0.96) 0%, rgba(242, 184, 92, 0.56) 40%, rgba(212, 84, 52, 0.28) 70%, transparent 100%)',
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

        {/* PHASE 0: PHYSICAL CARD EXTRACTION & IMPERIAL BRONZE-CINNABAR UR BREACH */}
        {showExtractionCard && !reducedMotion && (
          <UrExtractionOverlay
            pack={pack}
            totalCards={totalCards}
            runId={runId}
            isBreached={isBreached}
            breachAccentHex="#f5d482"
            breachGlowRgba="rgba(218, 76, 48, 0.62)"
            breachLabel="✦ 检测到金石大一统共鸣 · UR 帝国档案苏醒"
          />
        )}

        {/* ACT 2 IMPERIAL MARGINALIA OVERLAY (SUBTLE ANTIQUE BRONZE-GOLD & VERMILION INK) */}
        {act2MarginaliaAlpha > 0.01 && (
          <div
            className="absolute inset-0 pointer-events-none z-20 flex items-center justify-center"
            style={{ opacity: act2MarginaliaAlpha }}
            aria-hidden="true"
          >
            <div className="relative w-full max-w-4xl h-[440px] px-6">
              <div className="hidden sm:block absolute top-10 left-6 sm:left-10">
                <div className="font-serif text-sm sm:text-base font-semibold tracking-[0.22em] text-[#fae2a4]/92">
                  公元前221年 · 咸阳
                </div>
                <div className="font-mono-archival text-[10px] sm:text-xs tracking-[0.18em] text-[#e87b5a]/80 mt-1">
                  XIANYANG · IMPERIAL UNIFICATION
                </div>
              </div>

              <div className="absolute top-10 right-6 sm:right-10 text-right">
                <div className="font-serif text-sm sm:text-base font-semibold tracking-[0.2em] text-[#fff2cc]/92">
                  书同文 · 车同轨 · 统一度量衡
                </div>
                <div className="font-mono-archival text-[10px] sm:text-xs tracking-[0.16em] text-[#e8c67a]/78 mt-1">
                  SMALL SEAL · BANLIANG · STANDARD GAUGE
                </div>
              </div>

              <div className="hidden sm:block absolute bottom-16 left-10">
                <div className="font-serif text-xs tracking-[0.24em] text-[#f2cf84]/78">
                  六合之内 · 皇帝之土
                </div>
              </div>

              <div className="hidden sm:block absolute bottom-16 right-10 text-right">
                <div className="font-serif text-xs tracking-[0.22em] text-[#e6926c]/78">
                  万里长城 · 咸阳兵马俑阵
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ACT 4 & QUIET MUSEUM APPRECIATION: WEIGHTED 3D QIN SHI HUANG UR CARD */}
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
            epigraph="“六合之内，书同文字，车同轨辙，万世一统。”"
            inspectionHint="拖动倾斜细赏玄黑青铜鎏金倒角与倾角显现的小篆玉玺、车同轨及长城隐藏烫金 · 点击或横滑翻看背面档案"
            themeAccentColor="#8e281e"
            onViewAllResults={onViewAllResults}
            onDrawAgain={onDrawAgain}
          />
        )}
      </div>

      {/* ================= EDITORIAL SUBTITLE LAYER ================= */}
      {epigraphMode === 'warring' && !cardVisible && (
        <div
          data-testid="qinshihuang-act-subtitle"
          className="absolute bottom-12 sm:bottom-16 inset-x-4 z-30 flex flex-col items-center text-center pointer-events-none"
        >
          <p className="font-editorial italic text-base sm:text-xl tracking-[0.22em] text-[#f7e2ae]/92 drop-shadow-[0_2px_16px_rgba(9,7,8,0.9)] transition-opacity duration-700">
            “六国烽烟四起，金石未一，天下裂于战火……”
          </p>
        </div>
      )}

      {epigraphMode === 'unified' && !headerVisible && (
        <div
          data-testid="qinshihuang-dawn-epigraph"
          className="absolute bottom-12 sm:bottom-16 inset-x-4 z-30 flex flex-col items-center text-center pointer-events-none"
        >
          <p className="ur-banner-reveal font-editorial italic text-base sm:text-xl tracking-[0.2em] text-[#84281d] drop-shadow-[0_2px_18px_rgba(255,244,216,0.96)]">
            “六合之内，书同文字，车同轨辙，万世一统。”
          </p>
        </div>
      )}

      {/* ================= SKIP CINEMATIC BUTTON ================= */}
      {showSkip && <UrSkipButton darknessLevel={darknessLevel} onSkip={jumpToQuietTriumph} />}
    </div>
  );
};
