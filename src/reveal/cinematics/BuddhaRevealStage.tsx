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

type BuddhaBeat = 'extract' | 'breach' | 'act1' | 'act2' | 'act3' | 'act4' | 'triumph';

// Seamless single-shot meditative narrative timeline (wall-clock seconds, ~8.20s)
const T_BREACH = 0.78;
const T_ACT1 = 1.45; // 菩提夜静：尼连禅河静夜 + 菩提枝叶垂影 + 三片金脉菩提叶飘落惊起微澜
const T_ACT2 = 3.05; // 莲华初绽 · 法轮常转：三层千瓣圣莲徐徐盛放 + 八辐金法轮静转 + 澄心定境
const T_ACT3 = 4.95; // 澄明觉境：莲瓣与金叶光丝归拢为敦煌泥金典藏卡框
const T_ACT4 = 6.40; // 觉悟破晓：敦煌藏红与珍珠晨雾径向铺开 + 铭文先现
const T_CARD_EMERGE = 6.62; // 释迦牟尼 UR 闪卡自宁静金雾中庄严浮现
const T_TRIUMPH = 8.20; // 背景收束为静谧博物馆台面，微尘散尽后停止 rAF

const BUDDHA_EPIGRAPH = '“夜睹明星，豁然大悟；心如止水，慈悲无量。”';

interface StarPoint {
  nx: number;
  ny: number;
  r: number;
  phase: number;
  alpha: number;
}

interface ConvergingFilament {
  startAngle: number;
  startDistNorm: number;
  perimAngle: number;
  speed: number;
  t: number;
  scale: number;
  kind: 'leaf' | 'petal';
  phase: number;
}

interface LotusPearlMote {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  age: number;
  maxAge: number;
  rot: number;
  rotVel: number;
  swayPhase: number;
  kind: 'pearl' | 'petal' | 'leaf';
  color: string;
}

/** Draw an authentic heart-shaped Bodhi leaf (Ficus religiosa) with long acuminate tip & golden venation */
function drawBodhiLeaf(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number,
  rot: number,
  alpha: number,
  goldGlow = 0.85,
  silhouetteOnly = false
): void {
  if (alpha <= 0.008 || scale <= 0.05) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.scale(scale, scale);
  ctx.globalAlpha = clamp01(alpha);

  if (!silhouetteOnly && goldGlow > 0.05) {
    const aura = ctx.createRadialGradient(0, 2, 1, 0, 2, 34);
    aura.addColorStop(0, `rgba(255, 232, 166, ${(0.34 * goldGlow).toFixed(3)})`);
    aura.addColorStop(0.55, `rgba(218, 152, 54, ${(0.12 * goldGlow).toFixed(3)})`);
    aura.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(0, 2, 34, 0, Math.PI * 2);
    ctx.fill();
  }

  // Heart-shaped Bodhi blade with signature slender drip-tip
  ctx.beginPath();
  ctx.moveTo(0, -15);
  ctx.bezierCurveTo(10, -20, 18, -8, 12.5, 4);
  ctx.bezierCurveTo(8, 13, 2.4, 18, 0, 28);
  ctx.bezierCurveTo(-2.4, 18, -8, 13, -12.5, 4);
  ctx.bezierCurveTo(-18, -8, -10, -20, 0, -15);
  ctx.closePath();

  if (silhouetteOnly) {
    ctx.fillStyle = 'rgba(7, 16, 24, 0.92)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(214, 182, 118, 0.22)';
    ctx.lineWidth = 0.7;
    ctx.stroke();
    ctx.restore();
    return;
  }

  const bladeGrad = ctx.createLinearGradient(0, -17, 0, 28);
  bladeGrad.addColorStop(0, 'rgba(255, 246, 212, 0.76)');
  bladeGrad.addColorStop(0.45, 'rgba(232, 174, 72, 0.58)');
  bladeGrad.addColorStop(0.85, 'rgba(158, 96, 28, 0.42)');
  bladeGrad.addColorStop(1, 'rgba(255, 234, 174, 0.75)');
  ctx.fillStyle = bladeGrad;
  ctx.fill();

  ctx.strokeStyle = 'rgba(255, 238, 184, 0.9)';
  ctx.lineWidth = 1.05;
  ctx.stroke();

  // Delicate stem + golden midrib + branching veins
  ctx.strokeStyle = 'rgba(255, 248, 224, 0.85)';
  ctx.lineCap = 'round';
  ctx.lineWidth = 0.9;
  ctx.beginPath();
  ctx.moveTo(0, -21);
  ctx.quadraticCurveTo(0.8, -17, 0, -14);
  ctx.lineTo(0, 25);
  ctx.stroke();

  ctx.lineWidth = 0.55;
  ctx.strokeStyle = 'rgba(255, 240, 198, 0.68)';
  const veins: [number, number, number, number][] = [
    [-8, 6, -4, -10],
    [-2, 9, 2, -3],
    [4, 8, 7, 3],
    [10, 5, 13, 8],
  ];
  for (const [y0, dx, dyCtrl, yEnd] of veins) {
    ctx.beginPath();
    ctx.moveTo(0, y0);
    ctx.quadraticCurveTo(dx * 0.55, dyCtrl, dx, yEnd);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(0, y0);
    ctx.quadraticCurveTo(-dx * 0.55, dyCtrl, -dx, yEnd);
    ctx.stroke();
  }

  ctx.restore();
}

/** Overhanging Bodhi tree branch silhouettes framing the upper corners of the midnight river scene */
function drawBodhiCanopy(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  time: number,
  alpha: number
): void {
  if (alpha <= 0.01) return;
  const sway = Math.sin(time * 0.75) * 0.035;
  const scaleBase = Math.min(1.05, Math.max(0.68, w / 920));

  ctx.save();
  ctx.globalAlpha = alpha;

  const drawSideBranch = (isRight: boolean) => {
    ctx.save();
    if (isRight) {
      ctx.translate(w, 0);
      ctx.scale(-1, 1);
    }

    // Sweeping dark Bodhi bough from top corner
    ctx.strokeStyle = 'rgba(10, 20, 28, 0.94)';
    ctx.lineCap = 'round';
    ctx.lineWidth = 6.5 * scaleBase;
    ctx.beginPath();
    ctx.moveTo(-16, h * 0.04);
    ctx.bezierCurveTo(w * 0.11, h * 0.07, w * 0.21, h * 0.13, w * 0.31, h * 0.16);
    ctx.stroke();

    // Faint moonlight silver-gold rim highlight along upper bough edge
    ctx.strokeStyle = 'rgba(232, 204, 144, 0.22)';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(-10, h * 0.036);
    ctx.bezierCurveTo(w * 0.11, h * 0.066, w * 0.21, h * 0.125, w * 0.3, h * 0.155);
    ctx.stroke();

    // Secondary drooping twig
    ctx.strokeStyle = 'rgba(10, 20, 28, 0.9)';
    ctx.lineWidth = 3 * scaleBase;
    ctx.beginPath();
    ctx.moveTo(w * 0.14, h * 0.095);
    ctx.quadraticCurveTo(w * 0.18, h * 0.17, w * 0.23, h * 0.22);
    ctx.stroke();

    // Silhouetted hanging Bodhi leaf clusters
    const leaves: [number, number, number, number][] = [
      [w * 0.07, h * 0.11, 1.12 * scaleBase, 0.28 + sway],
      [w * 0.13, h * 0.14, 0.96 * scaleBase, -0.18 + sway * 1.2],
      [w * 0.21, h * 0.17, 1.05 * scaleBase, 0.22 - sway],
      [w * 0.28, h * 0.19, 0.86 * scaleBase, -0.26 + sway * 1.1],
      [w * 0.19, h * 0.24, 0.78 * scaleBase, 0.14 + sway * 1.4],
      [w * 0.25, h * 0.24, 0.7 * scaleBase, -0.12 - sway * 1.1],
    ];
    for (const [lx, ly, ls, lr] of leaves) {
      drawBodhiLeaf(ctx, lx, ly, ls, lr, alpha * 0.92, 0, true);
    }
    ctx.restore();
  };

  drawSideBranch(false);
  drawSideBranch(true);
  ctx.restore();
}

/** Still Nairanjana mirror-water horizon, Morning Star, & dissolving dark wavelets */
function drawNairanjanaStillness(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  cx: number,
  waterY: number,
  time: number,
  stars: StarPoint[],
  calmProgress: number,
  alpha: number
): void {
  if (alpha <= 0.01) return;
  ctx.save();
  ctx.globalAlpha = alpha;

  // Quiet starfield above the river horizon
  for (const s of stars) {
    const sx = s.nx * w;
    const sy = s.ny * (waterY - 22);
    const twinkle = 0.62 + 0.38 * Math.sin(time * 1.4 + s.phase);
    ctx.fillStyle = `rgba(244, 236, 212, ${(s.alpha * twinkle * (1 - calmProgress * 0.45)).toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(sx, sy, s.r, 0, Math.PI * 2);
    ctx.fill();
  }

  // The Morning Star (夜睹明星) shining quietly high above center
  const starY = h * 0.14;
  const starGlow = ctx.createRadialGradient(cx, starY, 0.5, cx, starY, 44);
  starGlow.addColorStop(0, 'rgba(255, 252, 236, 0.95)');
  starGlow.addColorStop(0.24, 'rgba(250, 224, 152, 0.42)');
  starGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = starGlow;
  ctx.beginPath();
  ctx.arc(cx, starY, 44, 0, Math.PI * 2);
  ctx.fill();

  // Four-point soft starlight flare
  ctx.strokeStyle = 'rgba(255, 248, 222, 0.62)';
  ctx.lineWidth = 0.85;
  ctx.beginPath();
  ctx.moveTo(cx - 14, starY);
  ctx.lineTo(cx + 14, starY);
  ctx.moveTo(cx, starY - 14);
  ctx.lineTo(cx, starY + 14);
  ctx.stroke();

  // Dark mirror-water plane below horizon
  const waterGrad = ctx.createLinearGradient(0, waterY - 12, 0, h);
  waterGrad.addColorStop(0, 'rgba(11, 28, 38, 0.55)');
  waterGrad.addColorStop(0.22, 'rgba(6, 15, 22, 0.84)');
  waterGrad.addColorStop(1, 'rgba(3, 8, 13, 0.95)');
  ctx.fillStyle = waterGrad;
  ctx.fillRect(0, waterY - 10, w, h - waterY + 14);

  // Silky horizontal moonlit water horizon line
  const horizonGrad = ctx.createLinearGradient(cx - w * 0.42, waterY, cx + w * 0.42, waterY);
  horizonGrad.addColorStop(0, 'rgba(196, 214, 214, 0)');
  horizonGrad.addColorStop(0.5, `rgba(248, 228, 178, ${(0.32 + calmProgress * 0.24).toFixed(3)})`);
  horizonGrad.addColorStop(1, 'rgba(196, 214, 214, 0)');
  ctx.strokeStyle = horizonGrad;
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.moveTo(cx - w * 0.42, waterY);
  ctx.lineTo(cx + w * 0.42, waterY);
  ctx.stroke();

  // Agitated dark background wavelets that gently calm & dissolve during Act 2
  const agitation = 1 - calmProgress;
  if (agitation > 0.02) {
    ctx.strokeStyle = `rgba(116, 158, 172, ${(0.18 * agitation).toFixed(3)})`;
    ctx.lineWidth = 0.9;
    const rows = 9;
    for (let r = 0; r < rows; r++) {
      const y = waterY + 14 + r * ((h - waterY - 18) / rows);
      const amp = (4.5 - r * 0.3) * agitation;
      const freq = 0.016 + r * 0.002;
      ctx.beginPath();
      for (let x = 0; x <= w; x += 22) {
        const wy = y + Math.sin(x * freq + time * (1.2 + r * 0.14) + r) * amp;
        if (x === 0) ctx.moveTo(x, wy);
        else ctx.lineTo(x, wy);
      }
      ctx.stroke();
    }
  }

  ctx.restore();
}

/** Slow expanding concentric mirror-water ripples when the Bodhi leaf touches water */
function drawWaterRipples(
  ctx: CanvasRenderingContext2D,
  cx: number,
  waterY: number,
  rippleElapsed: number,
  maxRx: number,
  alpha: number
): void {
  if (rippleElapsed <= 0 || alpha <= 0.01) return;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';

  const ringCount = 5;
  for (let i = 0; i < ringCount; i++) {
    const localT = rippleElapsed - i * 0.34;
    if (localT <= 0) continue;
    const norm = clamp01(localT / 2.6);
    const radiusX = maxRx * (0.06 + easeOutCubic(norm) * 0.94);
    const radiusY = radiusX * 0.25;
    const fade = (1 - smoothstep(0.42, 1, norm)) * smoothstep(0, 0.08, norm) * alpha;
    if (fade <= 0.01) continue;

    ctx.strokeStyle =
      i % 2 === 0
        ? `rgba(252, 232, 176, ${(0.58 * fade).toFixed(3)})`
        : `rgba(186, 224, 228, ${(0.34 * fade).toFixed(3)})`;
    ctx.lineWidth = Math.max(0.75, (1.8 - i * 0.2) * (1 - norm * 0.45));
    ctx.beginPath();
    ctx.ellipse(cx, waterY, radiusX, radiusY, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Soft golden water-contact core glow
  const coreFade = smoothstep(0, 0.25, rippleElapsed) * (1 - smoothstep(1.8, 3.0, rippleElapsed)) * alpha;
  if (coreFade > 0.01) {
    const glow = ctx.createRadialGradient(cx, waterY, 2, cx, waterY, maxRx * 0.36);
    glow.addColorStop(0, `rgba(255, 246, 214, ${(0.45 * coreFade).toFixed(3)})`);
    glow.addColorStop(0.5, `rgba(232, 172, 74, ${(0.18 * coreFade).toFixed(3)})`);
    glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.ellipse(cx, waterY, maxRx * 0.36, maxRx * 0.14, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

/** Intricately drawn Eight-Spoked Dharmachakra (八辐法轮) rotating serenely behind the Lotus */
function drawDharmachakra(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  rotation: number,
  reveal: number,
  alpha: number
): void {
  if (alpha <= 0.01 || reveal <= 0.01 || radius <= 8) return;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.globalAlpha = clamp01(alpha);

  // Soft Dunhuang temple-gold volumetric radiance behind the Dharma Wheel
  const halo = ctx.createRadialGradient(0, 0, radius * 0.12, 0, 0, radius * 1.48);
  halo.addColorStop(0, `rgba(255, 242, 196, ${(0.28 * reveal).toFixed(3)})`);
  halo.addColorStop(0.48, `rgba(222, 152, 56, ${(0.14 * reveal).toFixed(3)})`);
  halo.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(0, 0, radius * 1.48, 0, Math.PI * 2);
  ctx.fill();

  // Peaceful luminous concentric meditation rings dissolving outer darkness
  const ringReveal = smoothstep(0.18, 0.9, reveal);
  if (ringReveal > 0.01) {
    const outerRadii = [radius * 1.18, radius * 1.38, radius * 1.62];
    outerRadii.forEach((rr, idx) => {
      ctx.strokeStyle = `rgba(248, 218, 146, ${((0.2 - idx * 0.05) * ringReveal).toFixed(3)})`;
      ctx.lineWidth = idx === 0 ? 0.95 : 0.65;
      if (idx === 1) ctx.setLineDash([4, 7]);
      ctx.beginPath();
      ctx.arc(0, 0, rr, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    });
  }

  ctx.rotate(rotation);

  const rimGrad = ctx.createLinearGradient(-radius, -radius, radius, radius);
  rimGrad.addColorStop(0, '#fff7dc');
  rimGrad.addColorStop(0.35, '#f2c462');
  rimGrad.addColorStop(0.7, '#d48d2c');
  rimGrad.addColorStop(1, '#fae3a2');

  const innerRim = radius * 0.82;
  const hubR = radius * 0.21;
  const spokeReveal = smoothstep(0.05, 0.65, reveal);
  const rimReveal = smoothstep(0.2, 0.85, reveal);
  const finialReveal = smoothstep(0.5, 1.0, reveal);

  // Outer & inner milled Dharma Wheel rims
  if (rimReveal > 0.01) {
    ctx.strokeStyle = rimGrad;
    ctx.lineWidth = Math.max(1.8, radius * 0.024);
    ctx.beginPath();
    ctx.arc(0, 0, radius, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * rimReveal);
    ctx.stroke();

    ctx.lineWidth = Math.max(1.1, radius * 0.013);
    ctx.globalAlpha = clamp01(alpha * 0.78);
    ctx.beginPath();
    ctx.arc(0, 0, innerRim, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * rimReveal);
    ctx.stroke();
    ctx.globalAlpha = clamp01(alpha);
  }

  // Eight sculpted pillar spokes + outer lotus-bud finials
  for (let i = 0; i < 8; i++) {
    const ang = (i * Math.PI) / 4;
    ctx.save();
    ctx.rotate(ang);

    const tipY = -lerp(hubR, innerRim, easeOutCubic(spokeReveal));
    ctx.fillStyle = 'rgba(255, 236, 178, 0.22)';
    ctx.strokeStyle = rimGrad;
    ctx.lineWidth = 1.15;
    ctx.beginPath();
    ctx.moveTo(-radius * 0.026, -hubR);
    ctx.lineTo(-radius * 0.012, tipY);
    ctx.lineTo(radius * 0.012, tipY);
    ctx.lineTo(radius * 0.026, -hubR);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Small decorative spoke collar midway
    if (spokeReveal > 0.6) {
      const midY = -(hubR + innerRim) * 0.5;
      ctx.beginPath();
      ctx.arc(0, midY, radius * 0.026, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255, 246, 214, 0.72)';
      ctx.fill();
    }

    // Outer lotus-bud finial stud on rim
    if (finialReveal > 0.02) {
      ctx.globalAlpha = clamp01(alpha * finialReveal);
      const fy = -radius;
      ctx.strokeStyle = '#fae3a2';
      ctx.lineWidth = 1.05;
      ctx.beginPath();
      ctx.moveTo(0, fy);
      ctx.lineTo(0, fy - radius * 0.06);
      ctx.stroke();

      ctx.fillStyle = '#fff5d4';
      ctx.beginPath();
      ctx.moveTo(0, fy - radius * 0.13);
      ctx.quadraticCurveTo(radius * 0.036, fy - radius * 0.075, 0, fy - radius * 0.045);
      ctx.quadraticCurveTo(-radius * 0.036, fy - radius * 0.075, 0, fy - radius * 0.13);
      ctx.fill();
      ctx.globalAlpha = clamp01(alpha);
    }

    ctx.restore();
  }

  // Central luminous hub with three-part spiral motif
  ctx.fillStyle = 'rgba(14, 18, 24, 0.72)';
  ctx.strokeStyle = rimGrad;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(0, 0, hubR, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.strokeStyle = 'rgba(255, 244, 206, 0.75)';
  ctx.lineWidth = 0.9;
  for (let k = 0; k < 3; k++) {
    const a0 = (k * Math.PI * 2) / 3;
    ctx.beginPath();
    ctx.arc(Math.cos(a0) * hubR * 0.28, Math.sin(a0) * hubR * 0.28, hubR * 0.36, a0, a0 + Math.PI * 1.1);
    ctx.stroke();
  }

  ctx.restore();
}

/**
 * Multi-layered Sacred Lotus Blossom unfolding petal by luminous petal:
 * 3 staggered rings of 16 outer, 12 middle, and 8 inner translucent pearl-and-saffron petals!
 */
function drawSacredLotus(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  baseRadius: number,
  bloomProgress: number,
  time: number,
  alpha: number
): void {
  if (alpha <= 0.01 || bloomProgress <= 0.01) return;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.globalAlpha = clamp01(alpha);

  const rings: {
    count: number;
    length: number;
    halfWidth: number;
    startOffset: number;
    t0: number;
    t1: number;
    angleOffset: number;
    baseColor: string;
    midColor: string;
    tipColor: string;
    rimColor: string;
  }[] = [
    // Outer ring: 16 pearl-and-saffron translucent petals
    {
      count: 16,
      length: baseRadius * 0.94,
      halfWidth: baseRadius * 0.22,
      startOffset: baseRadius * 0.14,
      t0: 0.0,
      t1: 0.56,
      angleOffset: 0,
      baseColor: 'rgba(202, 122, 42, 0.34)',
      midColor: 'rgba(250, 224, 168, 0.44)',
      tipColor: 'rgba(255, 250, 236, 0.74)',
      rimColor: 'rgba(255, 238, 192, 0.72)',
    },
    // Middle ring: 12 luminous ivory-gold petals
    {
      count: 12,
      length: baseRadius * 0.72,
      halfWidth: baseRadius * 0.21,
      startOffset: baseRadius * 0.1,
      t0: 0.2,
      t1: 0.78,
      angleOffset: Math.PI / 12,
      baseColor: 'rgba(222, 146, 48, 0.42)',
      midColor: 'rgba(255, 238, 192, 0.56)',
      tipColor: 'rgba(255, 253, 244, 0.84)',
      rimColor: 'rgba(255, 244, 210, 0.84)',
    },
    // Inner ring: 8 cupped saffron-pearl heart petals
    {
      count: 8,
      length: baseRadius * 0.48,
      halfWidth: baseRadius * 0.18,
      startOffset: baseRadius * 0.06,
      t0: 0.4,
      t1: 0.96,
      angleOffset: Math.PI / 8,
      baseColor: 'rgba(235, 164, 58, 0.54)',
      midColor: 'rgba(255, 244, 212, 0.7)',
      tipColor: 'rgba(255, 255, 248, 0.92)',
      rimColor: 'rgba(255, 248, 226, 0.92)',
    },
  ];

  for (let rIdx = 0; rIdx < rings.length; rIdx++) {
    const ring = rings[rIdx];
    const ringOpen = easeOutCubic(clamp01((bloomProgress - ring.t0) / (ring.t1 - ring.t0)));
    if (ringOpen <= 0.01) continue;

    for (let i = 0; i < ring.count; i++) {
      // Gentle petal-by-petal stagger around the circle
      const stagger = ((i % 4) / 4) * 0.14;
      const pOpen = easeOutCubic(clamp01((ringOpen - stagger) / (1 - stagger)));
      if (pOpen <= 0.01) continue;

      const ang = (i * Math.PI * 2) / ring.count + ring.angleOffset + Math.sin(time * 0.7 + rIdx) * 0.018;
      const len = ring.length * (0.28 + pOpen * 0.72);
      const hw = ring.halfWidth * (0.42 + pOpen * 0.58);
      const offset = ring.startOffset * pOpen;

      ctx.save();
      ctx.rotate(ang);
      ctx.translate(0, -offset);
      ctx.globalAlpha = clamp01(alpha * (0.25 + pOpen * 0.75));

      const grad = ctx.createLinearGradient(0, 0, 0, -len);
      grad.addColorStop(0, ring.baseColor);
      grad.addColorStop(0.55, ring.midColor);
      grad.addColorStop(1, ring.tipColor);

      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.bezierCurveTo(hw * 0.95, -len * 0.28, hw * 0.78, -len * 0.74, 0, -len);
      ctx.bezierCurveTo(-hw * 0.78, -len * 0.74, -hw * 0.95, -len * 0.28, 0, 0);
      ctx.closePath();

      ctx.fillStyle = grad;
      ctx.fill();

      ctx.strokeStyle = ring.rimColor;
      ctx.lineWidth = rIdx === 2 ? 1.05 : 0.8;
      ctx.stroke();

      // Fine luminous center vein
      ctx.strokeStyle = 'rgba(255, 250, 232, 0.45)';
      ctx.lineWidth = 0.55;
      ctx.beginPath();
      ctx.moveTo(0, -len * 0.12);
      ctx.lineTo(0, -len * 0.84);
      ctx.stroke();

      ctx.restore();
    }
  }

  // Serene golden lotus heart / stamen aura
  const heartOpen = smoothstep(0.28, 0.85, bloomProgress);
  if (heartOpen > 0.01) {
    const coreR = baseRadius * 0.24 * heartOpen;
    const coreGlow = ctx.createRadialGradient(0, 0, 1, 0, 0, coreR * 2.2);
    coreGlow.addColorStop(0, 'rgba(255, 254, 244, 0.95)');
    coreGlow.addColorStop(0.36, 'rgba(252, 224, 144, 0.64)');
    coreGlow.addColorStop(0.75, 'rgba(218, 148, 48, 0.18)');
    coreGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = coreGlow;
    ctx.beginPath();
    ctx.arc(0, 0, coreR * 2.2, 0, Math.PI * 2);
    ctx.fill();

    // Subtle ring of golden stamen pearls
    ctx.fillStyle = 'rgba(255, 248, 220, 0.9)';
    for (let s = 0; s < 12; s++) {
      const sa = (s * Math.PI * 2) / 12 + time * 0.12;
      ctx.beginPath();
      ctx.arc(Math.cos(sa) * coreR * 0.65, Math.sin(sa) * coreR * 0.65, 1.35, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.restore();
}

/**
 * Exclusive 4-Act Flagship Cinematic for Gautama Buddha (UR · 释迦牟尼 · 菩提觉悟)
 *
 * Wall-clock synced timeline (~8.20s) + clamped dt physics:
 * - Act 1 (菩提夜静): Deep indigo-teal midnight by the Nairanjana river; overhanging Bodhi tree
 *   branches; three golden-veined heart-shaped Bodhi leaves drift downward, waking calm concentric ripples.
 * - Act 2 (莲华初绽 · 法轮常转): 3-ring Sacred Lotus (16/12/8 petals) blooms petal-by-petal from the
 *   ripples while an 8-spoked golden Dharmachakra turns serenely behind it, quieting the dark waves.
 * - Act 3 (澄明觉境): Mandala petals & golden Bodhi leaf outlines converge seamlessly into the UR card frame.
 * - Act 4 -> Triumph: Unhurried Dunhuang saffron-pearl mist dawn reveals the 3D Buddha UR card;
 *   tranquil lotus-pearl motes float & dissolve, stopping rAF cleanly.
 */
export const BuddhaRevealStage: React.FC<RevealStageProps> = ({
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
  const [beat, setBeat] = useState<BuddhaBeat>(reducedMotion ? 'act1' : 'extract');
  const [heroFlipped, setHeroFlipped] = useState(false);
  const [cardVisible, setCardVisible] = useState(false);
  const [headerVisible, setHeaderVisible] = useState(false);
  const [controlsReady, setControlsReady] = useState(false);
  const [epigraphMode, setEpigraphMode] = useState<'none' | 'stillness' | 'awakening'>('none');
  const [darknessLevel, setDarknessLevel] = useState(0);
  const [dawnRadius, setDawnRadius] = useState(0);
  const [climaxBloom, setClimaxBloom] = useState(0);
  const [act2MarginaliaAlpha, setAct2MarginaliaAlpha] = useState(0);
  const [cinematicRafActive, setCinematicRafActive] = useState(!reducedMotion);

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
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (canvas && ctx) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
    soundEngine.stopCinematicAudio();
    cameraRef.current.reset();
    setBeat('triumph');
    setDarknessLevel(0);
    setDawnRadius(1);
    setClimaxBloom(0);
    setAct2MarginaliaAlpha(0);
    setEpigraphMode('awakening');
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
    setDarknessLevel(0.94);
    setDawnRadius(0);
    setClimaxBloom(0);
    setAct2MarginaliaAlpha(0);
    setEpigraphMode('stillness');
    setCardVisible(false);
    setHeaderVisible(false);
    setControlsReady(false);
    soundEngine.playUrThemeCue('buddha', 'act1');

    const t1 = window.setTimeout(() => {
      if (skippedRef.current) return;
      setBeat('act2');
      setAct2MarginaliaAlpha(0.86);
      soundEngine.playUrThemeCue('buddha', 'act2');
    }, 750);

    const t2 = window.setTimeout(() => {
      if (skippedRef.current) return;
      setBeat('act4');
      setAct2MarginaliaAlpha(0);
      setDarknessLevel(0);
      setDawnRadius(1);
      setEpigraphMode('awakening');
      setCardVisible(true);
      setHeaderVisible(true);
      soundEngine.playUrThemeCue('buddha', 'act4');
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
    setDawnRadius(0);
    setClimaxBloom(0);
    setAct2MarginaliaAlpha(0);
    setCinematicRafActive(true);

    const camera = cameraRef.current;
    camera.reset();

    // Deterministic quiet midnight stars
    const stars: StarPoint[] = Array.from({ length: 42 }, (_, i) => ({
      nx: ((i * 73.17) % 100) / 100,
      ny: ((i * 39.61) % 86) / 100 + 0.04,
      r: 0.65 + (i % 4) * 0.35,
      phase: i * 0.85,
      alpha: 0.22 + (i % 5) * 0.11,
    }));

    // Act 3 converging golden Bodhi leaf outlines & lotus petals
    const filaments: ConvergingFilament[] = Array.from({ length: 24 }, (_, i) => ({
      startAngle: (i / 24) * Math.PI * 2,
      startDistNorm: 0.62 + (i % 3) * 0.16,
      perimAngle: (i / 24) * Math.PI * 2 + 0.22,
      speed: 0.36 + (i % 4) * 0.07,
      t: (i % 6) * 0.14,
      scale: 0.36 + (i % 3) * 0.12,
      kind: i % 2 === 0 ? 'leaf' : 'petal',
      phase: i * 0.9,
    }));

    // Act 4 -> Triumph serene lotus-pearl motes
    const motes: LotusPearlMote[] = [];
    const spawnSereneMotes = (cx: number, cy: number, unit: number) => {
      motes.length = 0;
      const palette = ['#fff9e8', '#fae3a2', '#f2c872', '#fff4d6'];
      for (let i = 0; i < 44; i++) {
        const ang = (Math.PI * 2 * i) / 44 + (Math.random() - 0.5) * 0.24;
        const speed = 36 + Math.random() * 115;
        const spreadR = unit * (0.04 + Math.random() * 0.14);
        motes.push({
          x: cx + Math.cos(ang) * spreadR,
          y: cy + Math.sin(ang) * spreadR,
          vx: Math.cos(ang) * speed * 0.85,
          vy: Math.sin(ang) * speed * 0.65 - (24 + Math.random() * 34),
          size: i % 3 === 0 ? 4.2 + Math.random() * 3.4 : 2.1 + Math.random() * 2.4,
          age: 0,
          maxAge: 1.5 + Math.random() * 1.15,
          rot: Math.random() * Math.PI * 2,
          rotVel: (Math.random() - 0.5) * 1.35,
          swayPhase: Math.random() * Math.PI * 2,
          kind: i % 5 === 0 ? 'leaf' : i % 3 === 0 ? 'petal' : 'pearl',
          color: palette[i % palette.length],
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
    let wheelRotation = 0;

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
      const waterY = cy + h * 0.145;

      // ===== 1. KEYFRAME AUDIO & STATE TRIGGERS =====
      if (!fired.extract) {
        fired.extract = true;
        soundEngine.playCardExtractSlide();
        camera.setTarget(1.0, 0, 0);
      }
      if (!fired.breach && elapsed >= T_BREACH) {
        fired.breach = true;
        setBeat('breach');
        soundEngine.playUrThemeCue('buddha', 'breach');
        camera.triggerImpulse(2.0);
        camera.setTarget(1.02, 0, 0);
      }
      if (!fired.act1 && elapsed >= T_ACT1) {
        fired.act1 = true;
        setBeat('act1');
        setEpigraphMode('stillness');
        soundEngine.playUrThemeCue('buddha', 'act1');
        camera.setTarget(1.045, 0, 6);
      }
      if (!fired.act2 && elapsed >= T_ACT2) {
        fired.act2 = true;
        setBeat('act2');
        soundEngine.playUrThemeCue('buddha', 'act2');
        camera.triggerImpulse(1.4);
        camera.setTarget(1.015, 0, 0);
      }
      if (!fired.act3 && elapsed >= T_ACT3) {
        fired.act3 = true;
        setBeat('act3');
        setEpigraphMode('none');
        soundEngine.playUrThemeCue('buddha', 'act3');
        camera.setTarget(1.03, 0, 0);
      }
      if (!fired.act4 && elapsed >= T_ACT4) {
        fired.act4 = true;
        setBeat('act4');
        setEpigraphMode('awakening');
        soundEngine.playUrThemeCue('buddha', 'act4');
        camera.triggerImpulse(1.8);
        camera.setTarget(1.015, 0, 0);
        spawnSereneMotes(cx, cy, unit);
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

      // ===== 3. CONTINUOUS BACKDROP DARKNESS, SAFFRON-PEARL DAWN & MARGINALIA =====
      const darkIn = smoothstep(T_BREACH + 0.08, T_ACT1 + 0.16, elapsed);
      const darkOut = 1 - smoothstep(T_ACT4 + 0.06, T_ACT4 + 1.24, elapsed);
      const nextDark = Number((darkIn * darkOut).toFixed(2));
      if (Math.abs(nextDark - lastDarkness) >= 0.02) {
        lastDarkness = nextDark;
        setDarknessLevel(nextDark);
      }

      const nextDawn = Number(smoothstep(T_ACT4, T_ACT4 + 1.22, elapsed).toFixed(2));
      if (Math.abs(nextDawn - lastDawn) >= 0.02) {
        lastDawn = nextDawn;
        setDawnRadius(nextDawn);
      }

      let nextBloom = 0;
      if (elapsed >= T_ACT4 - 0.12 && elapsed <= T_ACT4 + 1.52) {
        const rise = smoothstep(T_ACT4 - 0.12, T_ACT4 + 0.28, elapsed);
        const fall = 1 - smoothstep(T_ACT4 + 0.42, T_ACT4 + 1.52, elapsed);
        nextBloom = Number((rise * fall * 0.82).toFixed(2));
      }
      if (Math.abs(nextBloom - lastBloom) >= 0.02) {
        lastBloom = nextBloom;
        setClimaxBloom(nextBloom);
      }

      const mgIn = smoothstep(T_ACT2 + 0.28, T_ACT2 + 0.82, elapsed);
      const mgOut = 1 - smoothstep(T_ACT3 - 0.28, T_ACT3 + 0.24, elapsed);
      const nextMg = Number((mgIn * mgOut).toFixed(2));
      if (Math.abs(nextMg - lastMarginalia) >= 0.02) {
        lastMarginalia = nextMg;
        setAct2MarginaliaAlpha(nextMg);
      }

      // ===== 4. HIGH-DPI CANVAS 4-ACT COMPOSITION =====
      ctx.clearRect(0, 0, w, h);

      // Persistent Nairanjana river stillness across Acts 1–2 (dissolves calmly into Act 3)
      if (elapsed >= T_ACT1 - 0.18 && elapsed <= T_ACT3 + 0.6) {
        const envIn = smoothstep(T_ACT1 - 0.15, T_ACT1 + 0.28, elapsed);
        const envOut = 1 - smoothstep(T_ACT3 - 0.12, T_ACT3 + 0.55, elapsed);
        const calmProgress = smoothstep(T_ACT2 - 0.05, T_ACT2 + 1.35, elapsed);
        drawNairanjanaStillness(ctx, w, h, cx, waterY, elapsed, stars, calmProgress, envIn * envOut);
      }

      // --- ACT 1: BODHI TREE BRANCHES, 3 FALLING BODHI LEAVES & MIRROR-WATER RIPPLES (1.30s – 3.45s) ---
      if (elapsed >= T_ACT1 - 0.16 && elapsed <= T_ACT2 + 0.55) {
        const canopyIn = smoothstep(T_ACT1 - 0.12, T_ACT1 + 0.34, elapsed);
        const canopyOut = 1 - smoothstep(T_ACT2 - 0.15, T_ACT2 + 0.45, elapsed);
        drawBodhiCanopy(ctx, w, h, elapsed, canopyIn * canopyOut);

        const leafTouchTime = T_ACT1 + 0.94;
        const leafScaleBase = Math.min(1.12, Math.max(0.74, unit / 620));

        // 3 golden-veined heart-shaped Bodhi leaves drifting gently down in pendulum sway
        const leafConfigs = [
          // Primary central Bodhi leaf touching center mirror water
          {
            delay: 0.04,
            duration: leafTouchTime - (T_ACT1 + 0.04),
            xStart: cx - w * 0.06,
            xEnd: cx,
            yStart: h * 0.14,
            yEnd: waterY - 4,
            swayAmp: Math.min(34, w * 0.05),
            scale: 1.02 * leafScaleBase,
            fadeOutStart: leafTouchTime + 0.18,
            fadeOutEnd: T_ACT2 + 0.32,
          },
          // Left companion Bodhi leaf drifting gracefully
          {
            delay: 0.24,
            duration: 1.52,
            xStart: cx - w * 0.22,
            xEnd: cx - w * 0.14,
            yStart: h * 0.16,
            yEnd: waterY - h * 0.06,
            swayAmp: Math.min(26, w * 0.04),
            scale: 0.72 * leafScaleBase,
            fadeOutStart: T_ACT2 - 0.08,
            fadeOutEnd: T_ACT2 + 0.38,
          },
          // Right companion Bodhi leaf drifting gracefully
          {
            delay: 0.38,
            duration: 1.56,
            xStart: cx + w * 0.21,
            xEnd: cx + w * 0.13,
            yStart: h * 0.15,
            yEnd: waterY - h * 0.05,
            swayAmp: Math.min(28, w * 0.042),
            scale: 0.76 * leafScaleBase,
            fadeOutStart: T_ACT2 - 0.04,
            fadeOutEnd: T_ACT2 + 0.42,
          },
        ];

        leafConfigs.forEach((cfg, idx) => {
          const lt = clamp01((elapsed - (T_ACT1 + cfg.delay)) / Math.max(0.2, cfg.duration));
          if (lt <= 0.001) return;
          const eased = easeInOutSine(lt);
          const swayDecay = idx === 0 ? 1 - smoothstep(0.72, 1, lt) : 1;
          const lx =
            lerp(cfg.xStart, cfg.xEnd, eased) +
            Math.sin(lt * Math.PI * 2.15 + idx * 1.4) * cfg.swayAmp * swayDecay;
          const ly = lerp(cfg.yStart, cfg.yEnd, eased);
          const rot = Math.cos(lt * Math.PI * 2.15 + idx * 1.4) * 0.38 * swayDecay;
          const fadeIn = smoothstep(0, 0.16, lt);
          const fadeOut = 1 - smoothstep(cfg.fadeOutStart, cfg.fadeOutEnd, elapsed);
          drawBodhiLeaf(ctx, lx, ly, cfg.scale, rot, fadeIn * fadeOut, 0.92);
        });

        // Expanding mirror-water ripples once central leaf touches water
        if (elapsed >= leafTouchTime) {
          const rippleOut = 1 - smoothstep(T_ACT2 + 0.12, T_ACT2 + 0.52, elapsed);
          drawWaterRipples(
            ctx,
            cx,
            waterY,
            elapsed - leafTouchTime,
            Math.min(w * 0.42, 340),
            rippleOut
          );
        }
      }

      // --- ACT 2: BLOOMING 3-RING SACRED LOTUS & SERENE TURNING 8-SPOKED DHARMACHAKRA (2.92s – 5.45s) ---
      if (elapsed >= T_ACT2 - 0.16 && elapsed <= T_ACT3 + 0.58) {
        const act2In = smoothstep(T_ACT2 - 0.12, T_ACT2 + 0.34, elapsed);
        const act2Out = 1 - smoothstep(T_ACT3 + 0.05, T_ACT3 + 0.56, elapsed);
        const act2Alpha = act2In * act2Out;

        // Smooth vertical rise from the calm mirror-water ripples to center canvas
        const liftT = easeInOutSine(clamp01((elapsed - (T_ACT2 - 0.08)) / 0.85));
        const sacredY = lerp(waterY - unit * 0.04, cy, liftT);

        // Slow, dignified Dharma Wheel rotation (~0.17 rad/s)
        wheelRotation += dt * 0.17;

        const wheelReveal = smoothstep(T_ACT2 + 0.05, T_ACT2 + 1.08, elapsed);
        const lotusBloom = smoothstep(T_ACT2 - 0.04, T_ACT2 + 1.48, elapsed);
        const settleScale = 1 - smoothstep(T_ACT3 - 0.1, T_ACT3 + 0.5, elapsed) * 0.12;

        const wheelRadius = Math.min(182, Math.max(106, unit * 0.275)) * settleScale;
        const lotusRadius = Math.min(138, Math.max(82, unit * 0.205)) * settleScale;

        drawDharmachakra(ctx, cx, sacredY, wheelRadius, wheelRotation, wheelReveal, act2Alpha);
        drawSacredLotus(ctx, cx, sacredY, lotusRadius, lotusBloom, elapsed, act2Alpha);

        // Residual serene golden water ripples echoing softly beneath the blooming lotus
        const echoAlpha = (1 - smoothstep(T_ACT2 + 0.85, T_ACT3 + 0.1, elapsed)) * act2Alpha * 0.65;
        if (echoAlpha > 0.01) {
          drawWaterRipples(
            ctx,
            cx,
            waterY,
            elapsed - (T_ACT1 + 0.94),
            Math.min(w * 0.46, 370),
            echoAlpha
          );
        }
      }

      // --- ACT 3: MANDALA PETALS & GOLDEN BODHI LEAVES CONVERGING INTO UR CARD FRAME (4.82s – 6.66s) ---
      if (elapsed >= T_ACT3 - 0.14 && elapsed <= T_CARD_EMERGE + 0.22) {
        const cIn = smoothstep(T_ACT3 - 0.1, T_ACT3 + 0.26, elapsed);
        const cOut = 1 - smoothstep(T_ACT4 - 0.04, T_CARD_EMERGE + 0.18, elapsed);
        const act3Alpha = cIn * cOut;
        const convergeProgress = smoothstep(T_ACT3 + 0.08, T_ACT4 - 0.02, elapsed);

        const cardW = Math.min(340, w * 0.62);
        const cardH = cardW * 1.45;
        const halfW = cardW * 0.5;
        const halfH = cardH * 0.5;
        const outerR = Math.min(w, h) * 0.44;

        // Soft mandala aura cradling the emerging frame
        const auraR = Math.max(halfW, halfH) * 1.42;
        const aura = ctx.createRadialGradient(cx, cy, 12, cx, cy, auraR);
        aura.addColorStop(0, `rgba(255, 245, 212, ${(0.22 * act3Alpha).toFixed(3)})`);
        aura.addColorStop(0.55, `rgba(224, 158, 58, ${(0.11 * act3Alpha).toFixed(3)})`);
        aura.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = aura;
        ctx.fillRect(0, 0, w, h);

        // Drifting golden Bodhi leaf outlines & lotus petals gliding onto card perimeter
        const easeConv = easeInOutSine(convergeProgress);
        for (const f of filaments) {
          f.t = (f.t + f.speed * dt) % 1;
          const swirlAng = f.startAngle + elapsed * 0.28 + easeConv * 0.72;
          const sx = cx + Math.cos(swirlAng) * outerR * f.startDistNorm;
          const sy = cy + Math.sin(swirlAng) * outerR * f.startDistNorm * 0.84;

          const pAng = f.perimAngle + elapsed * 0.22;
          const cosA = Math.cos(pAng);
          const sinA = Math.sin(pAng);
          const rectScale = 1 / Math.max(Math.abs(cosA) / halfW, Math.abs(sinA) / halfH);
          const tx = cx + cosA * rectScale;
          const ty = cy + sinA * rectScale;

          const px = lerp(sx, tx, easeConv);
          const py = lerp(sy, ty, easeConv);
          const rot = Math.atan2(ty - sy, tx - sx) + Math.PI * 0.5;
          const fAlpha = act3Alpha * (0.45 + 0.5 * Math.sin(f.t * Math.PI));

          if (f.kind === 'leaf') {
            drawBodhiLeaf(ctx, px, py, f.scale, rot, fAlpha * 0.88, 0.72);
          } else {
            ctx.save();
            ctx.translate(px, py);
            ctx.rotate(rot);
            ctx.globalAlpha = clamp01(fAlpha * 0.85);
            ctx.fillStyle = 'rgba(255, 244, 212, 0.34)';
            ctx.strokeStyle = 'rgba(250, 224, 156, 0.88)';
            ctx.lineWidth = 0.9;
            ctx.beginPath();
            ctx.moveTo(0, 10 * f.scale);
            ctx.bezierCurveTo(9 * f.scale, 2 * f.scale, 8 * f.scale, -12 * f.scale, 0, -22 * f.scale);
            ctx.bezierCurveTo(-8 * f.scale, -12 * f.scale, -9 * f.scale, 2 * f.scale, 0, 10 * f.scale);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
            ctx.restore();
          }
        }

        // Converging UR Card Frame in Dunhuang saffron, pearl ivory & antique gold
        drawConvergingCardFrame(
          ctx,
          w,
          cx,
          cy,
          convergeProgress * act3Alpha,
          'rgba(255, 248, 224, 0.94)',
          'rgba(235, 174, 68, 0.9)',
          'rgba(250, 227, 162, 0.92)'
        );
      }

      // --- ACT 4 -> TRIUMPH: TRANQUIL LOTUS-PEARL MOTES FLOATING & FADING CLEANLY (6.40s+) ---
      let motesAlive = false;
      if (elapsed >= T_ACT4 && motes.length > 0) {
        const drag = Math.exp(-dt * 1.9);
        const remaining: LotusPearlMote[] = [];

        for (const m of motes) {
          m.age += dt;
          if (m.age >= m.maxAge) continue;

          m.vx *= drag;
          m.vy = m.vy * drag - 10 * dt; // serene gentle buoyant float
          m.x += (m.vx + Math.sin(elapsed * 1.6 + m.swayPhase) * 14) * dt;
          m.y += m.vy * dt;
          m.rot += m.rotVel * dt;

          const life = 1 - m.age / m.maxAge;
          const fadeIn = smoothstep(0, 0.18, m.age);
          const alpha = fadeIn * Math.pow(life, 1.45) * 0.78;

          if (m.kind === 'pearl') {
            const g = ctx.createRadialGradient(m.x, m.y, 0.2, m.x, m.y, m.size * 2.2);
            g.addColorStop(0, `rgba(255, 252, 240, ${alpha.toFixed(3)})`);
            g.addColorStop(0.5, `rgba(246, 206, 122, ${(alpha * 0.45).toFixed(3)})`);
            g.addColorStop(1, 'rgba(0, 0, 0, 0)');
            ctx.fillStyle = g;
            ctx.beginPath();
            ctx.arc(m.x, m.y, m.size * 2.2, 0, Math.PI * 2);
            ctx.fill();
          } else if (m.kind === 'leaf') {
            drawBodhiLeaf(ctx, m.x, m.y, m.size * 0.055, m.rot, alpha * 0.85, 0.45);
          } else {
            ctx.save();
            ctx.translate(m.x, m.y);
            ctx.rotate(m.rot);
            ctx.globalAlpha = clamp01(alpha * 0.86);
            ctx.fillStyle = m.color;
            ctx.beginPath();
            ctx.moveTo(0, -m.size);
            ctx.quadraticCurveTo(m.size * 0.55, 0, 0, m.size);
            ctx.quadraticCurveTo(-m.size * 0.55, 0, 0, -m.size);
            ctx.closePath();
            ctx.fill();
            ctx.restore();
          }

          remaining.push(m);
        }

        motes.length = 0;
        for (const r of remaining) motes.push(r);
        motesAlive = motes.length > 0;
      }

      // Stop rAF completely once Triumph is reached and tranquil motes dissolve (or by safety cap)
      if (fired.triumph && (!motesAlive || elapsed >= T_TRIUMPH + 1.8)) {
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
      data-testid="buddha-reveal-stage"
      data-reveal-beat={beat}
      data-cinematic-raf={cinematicRafActive ? 'true' : 'false'}
      className={
        isFullCinemaDark
          ? 'fixed inset-0 z-50 pt-16 light-museum-table overflow-hidden flex flex-col items-center justify-center'
          : 'relative flex-1 w-full min-h-[calc(100vh-4rem)] overflow-hidden flex flex-col items-center justify-center'
      }
    >
      {/* ================= DEEP INDIGO-TEAL NIGHT -> SERENE DUNHUANG SAFFRON-PEARL DAWN ================= */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          opacity: darknessLevel,
          background:
            dawnRadius > 0.01
              ? `radial-gradient(circle at 50% 48%, rgba(255, 246, 224, 0) ${(dawnRadius * 48).toFixed(1)}%, rgba(28, 34, 42, 0.86) ${(dawnRadius * 74 + 18).toFixed(1)}%, #060d14 100%)`
              : 'radial-gradient(ellipse 74% 64% at 50% 44%, #0c1d28 0%, #060d14 52%, #03070b 100%)',
        }}
      />

      {/* Quiet Dunhuang Saffron-Pearl Illumination Halo behind settled card */}
      <div
        className="absolute inset-0 pointer-events-none transition-opacity duration-700"
        style={{
          opacity: cardVisible ? (beat === 'triumph' ? 0.56 : 0.84) : 0,
          background:
            'radial-gradient(circle 470px at 50% 48%, rgba(255, 246, 222, 0.74) 0%, rgba(232, 182, 92, 0.18) 44%, transparent 78%)',
        }}
      />

      {/* BACK-STAGE SERENE SAFFRON-GOLD MIST DAWN BLOOM (behind card so portrait stays crystal clear) */}
      {climaxBloom > 0.01 && (
        <div
          className="absolute inset-0 pointer-events-none z-10"
          style={{
            opacity: climaxBloom,
            background:
              'radial-gradient(circle 540px at 50% 48%, rgba(255, 251, 238, 0.94) 0%, rgba(246, 206, 122, 0.5) 44%, rgba(247, 240, 223, 0.24) 76%, transparent 100%)',
          }}
        />
      )}

      {/* ================= CAMERA-CONTROLLED CINEMATIC STAGE ================= */}
      <div
        ref={cameraContainerRef}
        className="relative z-20 flex-1 w-full flex flex-col items-center justify-center will-change-transform"
      >
        {/* High-DPI Continuous Canvas (Bodhi Night -> Lotus & Dharmachakra -> Frame Convergence -> Pearl Motes) */}
        <canvas
          ref={canvasRef}
          className="absolute inset-0 w-full h-full pointer-events-none z-10"
        />

        {/* ===== PHASE 0: SEAMLESS PHYSICAL EXTRACTION & BODHI UR RESONANCE BREACH ===== */}
        {showExtractionCard && !reducedMotion && (
          <UrExtractionOverlay
            pack={pack}
            totalCards={totalCards}
            runId={runId}
            isBreached={isBreached}
            breachAccentHex="#f4cb74"
            breachGlowRgba="rgba(235, 176, 72, 0.62)"
            breachLabel="✦ 菩提澄明共鸣 · UR 觉悟档案苏醒"
          />
        )}

        {/* ===== ACT 2 SUBTLE CLASSICAL MARGINALIA (QUIET INK-GOLD, ZERO CLUTTER) ===== */}
        {act2MarginaliaAlpha > 0.01 && (
          <div
            className="absolute inset-0 pointer-events-none z-20 flex items-center justify-center"
            style={{ opacity: act2MarginaliaAlpha }}
            aria-hidden="true"
          >
            <div className="relative w-full max-w-4xl h-[440px] px-6">
              <div className="hidden sm:block absolute top-10 left-6 sm:left-12 text-left">
                <div className="font-mono-archival text-xs sm:text-sm tracking-[0.26em] text-[#fae6b4]/88">
                  BODH GAYA
                </div>
                <div className="font-editorial italic text-xs tracking-[0.16em] text-[#d8ba7c]/76 mt-1">
                  尼连禅河 · 菩提伽耶
                </div>
              </div>

              <div className="absolute top-10 right-6 sm:right-12 text-right">
                <div className="text-sm sm:text-base tracking-[0.24em] text-[#fff1cb]/90">
                  缘起 · 中道 · 八正道
                </div>
                <div className="font-editorial italic text-xs tracking-[0.16em] text-[#d8ba7c]/76 mt-1">
                  PRATĪTYASAMUTPĀDA
                </div>
              </div>

              <div className="hidden sm:block absolute bottom-20 left-12">
                <div className="font-mono-archival text-[11px] tracking-[0.24em] text-[#e5c57e]/72">
                  DHARMACHAKRA · 初转法轮
                </div>
              </div>

              <div className="hidden sm:block absolute bottom-20 right-12 text-right">
                <div className="font-editorial italic text-xs tracking-[0.2em] text-[#e5c57e]/72">
                  夜睹明星 · 豁然大悟
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ===== ACT 4 & QUIET MUSEUM APPRECIATION: WEIGHTED HERO BUDDHA UR CARD ===== */}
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
            epigraph={BUDDHA_EPIGRAPH}
            inspectionHint="拖动倾斜细赏犍陀罗砂岩泥金倒角与倾角显现的莲华曼荼罗隐藏烫金 · 点击或横滑翻看背面档案"
            themeAccentColor="#945618"
            onViewAllResults={onViewAllResults}
            onDrawAgain={onDrawAgain}
          />
        )}
      </div>

      {/* ================= EDITORIAL SUBTITLE LAYER ================= */}
      {epigraphMode === 'stillness' && !cardVisible && (
        <div
          data-testid="buddha-act-subtitle"
          className="absolute bottom-12 sm:bottom-16 inset-x-4 z-30 flex flex-col items-center text-center pointer-events-none"
        >
          <p className="font-editorial italic text-base sm:text-xl tracking-[0.22em] text-[#f5e6c0]/90 drop-shadow-[0_2px_16px_rgba(0,0,0,0.85)] transition-opacity duration-700">
            “尼连禅河夜静，菩提叶落澄潭……”
          </p>
        </div>
      )}

      {epigraphMode === 'awakening' && !headerVisible && (
        <div
          data-testid="buddha-dawn-epigraph"
          className="absolute bottom-12 sm:bottom-16 inset-x-4 z-30 flex flex-col items-center text-center pointer-events-none"
        >
          <p className="ur-banner-reveal font-editorial italic text-base sm:text-xl tracking-[0.18em] text-[#7c4d14] drop-shadow-[0_2px_18px_rgba(255,248,224,0.95)]">
            {BUDDHA_EPIGRAPH}
          </p>
        </div>
      )}

      {/* ================= SKIP CINEMATIC BUTTON ================= */}
      {showSkip && <UrSkipButton darknessLevel={darknessLevel} onSkip={jumpToQuietTriumph} />}
    </div>
  );
};
