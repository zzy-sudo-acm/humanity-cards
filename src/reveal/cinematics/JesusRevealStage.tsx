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

type JesusBeat = 'extract' | 'breach' | 'act1' | 'act2' | 'act3' | 'act4' | 'triumph';

// Seamless single-shot reverent narrative timeline (wall-clock seconds, ~8.15s)
const T_BREACH = 0.78;
const T_ACT1 = 1.45; // 暗夜微光：烛影石殿深暮 + 单束柔羽晨光斜穿穹顶 + 浮动香尘
const T_ACT2 = 3.00; // 玫瑰花窗与永恒之光：哥特彩色玫瑰花窗径向筑成 + 纯净圣辉十字光轴与橄榄枝舒展
const T_ACT3 = 4.90; // 圣辉归匣：泥金哥特尖拱与澄光丝缕归拢为典藏卡框
const T_ACT4 = 6.35; // 永恒破晓：文艺复兴泥金晨光径向舒展 + 铭文先现
const T_CARD_EMERGE = 6.57; // 耶稣 UR 闪卡自温暖圣辉中庄严浮现
const T_TRIUMPH = 8.15; // 背景收束为静谧博物馆台面，香尘微光渐散后停止 rAF

const JESUS_EPIGRAPH = '“光照在黑暗里，黑暗却不曾胜过它。”';

interface IncenseDust {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  phase: number;
}

interface SanctuaryRayParticle {
  startAngle: number;
  perimAngle: number;
  startDistNorm: number;
  speed: number;
  t: number;
  size: number;
  color: string;
}

interface SanctuaryMote {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  age: number;
  maxAge: number;
  swayPhase: number;
  color: string;
  isStar: boolean;
}

/** Subtle Rembrandt chiaroscuro cathedral stone vault silhouettes framing the dusk sanctuary */
function drawCathedralVaultShadow(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  cx: number,
  alpha: number
): void {
  if (alpha <= 0.01) return;
  ctx.save();
  ctx.globalAlpha = clamp01(alpha);

  const archHalfW = Math.min(w * 0.44, 380);
  const springY = h * 0.42;
  const apexY = h * 0.06;

  // Faint shadowed stone pointed-arch vault moldings
  for (let i = 0; i < 2; i++) {
    const inset = i * 24;
    const hw = archHalfW - inset;
    ctx.strokeStyle = i === 0 ? 'rgba(218, 186, 124, 0.11)' : 'rgba(176, 152, 118, 0.065)';
    ctx.lineWidth = i === 0 ? 1.4 : 0.9;
    ctx.beginPath();
    ctx.moveTo(cx - hw, h * 0.94);
    ctx.lineTo(cx - hw, springY);
    ctx.quadraticCurveTo(cx - hw, apexY + inset * 0.9, cx, apexY + inset * 0.65);
    ctx.quadraticCurveTo(cx + hw, apexY + inset * 0.9, cx + hw, springY);
    ctx.lineTo(cx + hw, h * 0.94);
    ctx.stroke();
  }

  // Quiet candlelit altar warmth breathing near lower center threshold
  const candleGrad = ctx.createRadialGradient(cx, h * 0.84, 4, cx, h * 0.84, Math.min(w * 0.36, 260));
  candleGrad.addColorStop(0, 'rgba(244, 192, 102, 0.14)');
  candleGrad.addColorStop(0.45, 'rgba(168, 108, 42, 0.06)');
  candleGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = candleGrad;
  ctx.fillRect(0, h * 0.48, w, h * 0.52);

  ctx.restore();
}

/**
 * Single softly feathered diagonal shaft of warm dawn light piercing from upper-left
 * across the shadowed stone sanctuary (photographic Gaussian falloff, zero sharp seams).
 */
function drawSanctuaryLightShaft(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  cx: number,
  cy: number,
  reach: number,
  alpha: number
): void {
  if (alpha <= 0.01 || reach <= 0.01) return;

  const srcX = w * 0.16;
  const srcY = -44;
  const dirX = cx - srcX;
  const dirY = cy - srcY;
  const baseLen = Math.hypot(dirX, dirY);
  const ux = dirX / Math.max(1, baseLen);
  const uy = dirY / Math.max(1, baseLen);
  const px = -uy;
  const py = ux;

  const totalLen = Math.max(w, h) * 1.18 * easeOutCubic(reach);
  const endX = srcX + ux * totalLen;
  const endY = srcY + uy * totalLen;
  const topHalf = Math.min(w * 0.045, 34);
  const botHalf = Math.min(w * 0.23, 188) * (0.45 + 0.55 * reach);

  ctx.save();
  ctx.globalCompositeOperation = 'lighter';

  // Soft volumetric outer dawn shaft via Gaussian blur
  ctx.save();
  ctx.filter = 'blur(26px)';
  const outerGrad = ctx.createLinearGradient(srcX, srcY, endX, endY);
  outerGrad.addColorStop(0, `rgba(255, 246, 218, ${(0.34 * alpha).toFixed(3)})`);
  outerGrad.addColorStop(0.38, `rgba(248, 216, 146, ${(0.18 * alpha).toFixed(3)})`);
  outerGrad.addColorStop(0.76, `rgba(202, 152, 82, ${(0.065 * alpha).toFixed(3)})`);
  outerGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');

  ctx.fillStyle = outerGrad;
  ctx.beginPath();
  ctx.moveTo(srcX + px * topHalf, srcY + py * topHalf);
  ctx.lineTo(srcX - px * topHalf, srcY - py * topHalf);
  ctx.lineTo(endX - px * botHalf, endY - py * botHalf);
  ctx.lineTo(endX + px * botHalf, endY + py * botHalf);
  ctx.closePath();
  ctx.fill();

  // Silky warm alabaster inner beam core
  const innerGrad = ctx.createLinearGradient(srcX, srcY, endX, endY);
  innerGrad.addColorStop(0, `rgba(255, 252, 236, ${(0.28 * alpha).toFixed(3)})`);
  innerGrad.addColorStop(0.46, `rgba(255, 234, 178, ${(0.12 * alpha).toFixed(3)})`);
  innerGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');

  ctx.fillStyle = innerGrad;
  ctx.beginPath();
  ctx.moveTo(srcX + px * topHalf * 0.46, srcY + py * topHalf * 0.46);
  ctx.lineTo(srcX - px * topHalf * 0.46, srcY - py * topHalf * 0.46);
  ctx.lineTo(endX - px * botHalf * 0.42, endY - py * botHalf * 0.42);
  ctx.lineTo(endX + px * botHalf * 0.42, endY + py * botHalf * 0.42);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Soft upper-left clerestory aperture radiance
  const apertureGlow = ctx.createRadialGradient(srcX + 12, 6, 4, srcX + 18, 18, Math.min(w * 0.24, 180));
  apertureGlow.addColorStop(0, `rgba(255, 250, 232, ${(0.42 * alpha).toFixed(3)})`);
  apertureGlow.addColorStop(0.5, `rgba(244, 210, 138, ${(0.12 * alpha).toFixed(3)})`);
  apertureGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = apertureGlow;
  ctx.beginPath();
  ctx.arc(srcX + 18, 18, Math.min(w * 0.24, 180), 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

/** Update & draw Rembrandt chiaroscuro incense dust motes illuminated inside the diagonal light beam */
function updateAndDrawIncenseDust(
  ctx: CanvasRenderingContext2D,
  dust: IncenseDust[],
  w: number,
  h: number,
  cx: number,
  cy: number,
  dt: number,
  time: number,
  shaftReach: number,
  alpha: number
): void {
  if (alpha <= 0.01) return;

  const srcX = w * 0.16;
  const srcY = -44;
  const dirX = cx - srcX;
  const dirY = cy - srcY;
  const baseLen = Math.hypot(dirX, dirY);
  const ux = dirX / Math.max(1, baseLen);
  const uy = dirY / Math.max(1, baseLen);
  const maxProj = Math.max(w, h) * 1.15 * easeOutCubic(shaftReach);

  ctx.save();
  for (const d of dust) {
    d.x += (d.vx + Math.sin(time * 0.65 + d.phase) * 5.5) * dt;
    d.y += d.vy * dt;
    if (d.y < h * 0.02) {
      d.y = h * 0.94;
      d.x = w * (0.1 + Math.random() * 0.78);
    }

    const relX = d.x - srcX;
    const relY = d.y - srcY;
    const proj = relX * ux + relY * uy;
    const perp = Math.abs(relX * -uy + relY * ux);
    const beamHalfW = 30 + Math.max(0, proj / Math.max(1, h)) * Math.min(w * 0.2, 165);
    const alongFactor = proj > 0 && proj < maxProj ? 1 : 0;
    const inBeam = alongFactor * Math.max(0, 1 - perp / beamHalfW);
    const shimmer = 0.62 + 0.38 * Math.sin(time * 1.9 + d.phase);
    const finalA = d.alpha * (0.06 + inBeam * 0.94) * shimmer * alpha;
    if (finalA <= 0.01) continue;

    ctx.fillStyle = `rgba(255, 244, 212, ${finalA.toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(d.x, d.y, d.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/**
 * Monumental Gothic Stained-Glass Rose Window constructing radially with leaded stone tracery
 * & photographic feathered Chartres sapphire, warm amber-gold, ruby garnet & alabaster glass glow.
 */
function drawCathedralRoseWindow(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  buildProgress: number,
  time: number,
  alpha: number
): void {
  if (alpha <= 0.01 || buildProgress <= 0.01 || radius <= 12) return;

  ctx.save();
  ctx.translate(cx, cy);
  ctx.globalAlpha = clamp01(alpha);

  const glassReveal = smoothstep(0.14, 0.86, buildProgress);
  const outerRingReveal = smoothstep(0.28, 0.92, buildProgress);
  const traceryReveal = smoothstep(0.0, 0.62, buildProgress);
  const breathe = 0.94 + 0.06 * Math.sin(time * 1.4);

  // 1. Soft cathedral backlit atmospheric sanctuary glow behind the Rose Window (zero harsh neon)
  if (glassReveal > 0.01) {
    const backGlow = ctx.createRadialGradient(0, 0, radius * 0.06, 0, 0, radius * 1.52);
    backGlow.addColorStop(0, `rgba(255, 248, 224, ${(0.34 * glassReveal * breathe).toFixed(3)})`);
    backGlow.addColorStop(0.32, `rgba(224, 174, 76, ${(0.2 * glassReveal).toFixed(3)})`);
    backGlow.addColorStop(0.62, `rgba(42, 86, 156, ${(0.15 * glassReveal).toFixed(3)})`);
    backGlow.addColorStop(0.84, `rgba(128, 30, 46, ${(0.07 * glassReveal).toFixed(3)})`);
    backGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = backGlow;
    ctx.beginPath();
    ctx.arc(0, 0, radius * 1.52, 0, Math.PI * 2);
    ctx.fill();
  }

  // Palette of muted museum stained-glass tones (Chartres sapphire, warm amber-gold, ruby garnet)
  const glassColors: [string, string][] = [
    ['rgba(78, 134, 214, 0.62)', 'rgba(22, 54, 114, 0.42)'], // Chartres sapphire
    ['rgba(248, 206, 114, 0.64)', 'rgba(176, 114, 28, 0.42)'], // Warm amber-gold
    ['rgba(202, 68, 86, 0.56)', 'rgba(116, 22, 36, 0.4)'], // Ruby garnet
  ];

  const innerR = radius * 0.2;
  const midR = radius * 0.58;
  const outerPetalR = radius * 0.87;
  const oculusR = radius * 0.94;

  // 2. Translucent Stained-Glass Petals (12 inner lancets + 12 outer Gothic rose petals + 12 outer oculi)
  if (glassReveal > 0.01) {
    for (let i = 0; i < 12; i++) {
      const petalDelay = (i % 3) * 0.1;
      const pOpen = easeOutCubic(clamp01((glassReveal - petalDelay) / (1 - petalDelay)));
      if (pOpen <= 0.01) continue;

      const ang = (i * Math.PI) / 6;
      const [brightCol, deepCol] = glassColors[i % 3];
      const [outerBright, outerDeep] = glassColors[(i + 1) % 3];

      ctx.save();
      ctx.rotate(ang);

      // Inner lancet stained-glass petal
      const curMidR = lerp(innerR, midR, pOpen);
      const halfAngIn = Math.PI / 13;
      const inGrad = ctx.createLinearGradient(0, -innerR, 0, -curMidR);
      inGrad.addColorStop(0, 'rgba(255, 248, 224, 0.64)');
      inGrad.addColorStop(0.45, brightCol);
      inGrad.addColorStop(1, deepCol);

      ctx.globalAlpha = clamp01(alpha * pOpen * 0.88);
      ctx.fillStyle = inGrad;
      ctx.beginPath();
      ctx.moveTo(innerR * Math.sin(halfAngIn) * 0.72, -innerR * Math.cos(halfAngIn));
      ctx.lineTo(curMidR * 0.78 * Math.sin(halfAngIn), -curMidR * 0.78 * Math.cos(halfAngIn));
      ctx.quadraticCurveTo(curMidR * Math.sin(halfAngIn) * 0.44, -curMidR * 0.94, 0, -curMidR);
      ctx.quadraticCurveTo(-curMidR * Math.sin(halfAngIn) * 0.44, -curMidR * 0.94, -curMidR * 0.78 * Math.sin(halfAngIn), -curMidR * 0.78 * Math.cos(halfAngIn));
      ctx.lineTo(-innerR * Math.sin(halfAngIn) * 0.72, -innerR * Math.cos(halfAngIn));
      ctx.closePath();
      ctx.fill();

      // Outer pointed trefoil stained-glass petal
      const outerOpen = easeOutCubic(clamp01((outerRingReveal - petalDelay * 0.7) / (1 - petalDelay * 0.7)));
      if (outerOpen > 0.01) {
        const curOutR = lerp(midR, outerPetalR, outerOpen);
        const halfAngOut = Math.PI / 12.6;
        const outGrad = ctx.createLinearGradient(0, -midR, 0, -curOutR);
        outGrad.addColorStop(0, outerBright);
        outGrad.addColorStop(0.65, outerDeep);
        outGrad.addColorStop(1, 'rgba(255, 242, 206, 0.52)');

        ctx.globalAlpha = clamp01(alpha * outerOpen * 0.85);
        ctx.fillStyle = outGrad;
        ctx.beginPath();
        ctx.moveTo(midR * Math.sin(halfAngOut) * 0.84, -midR * Math.cos(halfAngOut));
        ctx.lineTo(curOutR * 0.86 * Math.sin(halfAngOut), -curOutR * 0.86 * Math.cos(halfAngOut));
        ctx.quadraticCurveTo(curOutR * Math.sin(halfAngOut) * 0.42, -curOutR * 0.95, 0, -curOutR);
        ctx.quadraticCurveTo(-curOutR * Math.sin(halfAngOut) * 0.42, -curOutR * 0.95, -curOutR * 0.86 * Math.sin(halfAngOut), -curOutR * 0.86 * Math.cos(halfAngOut));
        ctx.lineTo(-midR * Math.sin(halfAngOut) * 0.84, -midR * Math.cos(halfAngOut));
        ctx.closePath();
        ctx.fill();

        // Outer circular oculus jewel between petal tips
        ctx.save();
        ctx.rotate(Math.PI / 12);
        const oculusGlow = ctx.createRadialGradient(0, -oculusR, 0.5, 0, -oculusR, radius * 0.055);
        oculusGlow.addColorStop(0, 'rgba(255, 250, 234, 0.92)');
        oculusGlow.addColorStop(0.6, i % 2 === 0 ? 'rgba(116, 174, 246, 0.72)' : 'rgba(246, 204, 108, 0.72)');
        oculusGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = oculusGlow;
        ctx.beginPath();
        ctx.arc(0, -oculusR, radius * 0.055, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      ctx.restore();
    }
  }

  // 3. Crisp Leaded Stone Tracery Ribs & Concentric Cathedral Moldings over the stained glass
  const traceryGrad = ctx.createLinearGradient(-radius, -radius, radius, radius);
  traceryGrad.addColorStop(0, '#fff7de');
  traceryGrad.addColorStop(0.4, '#e5bc62');
  traceryGrad.addColorStop(0.75, '#a88032');
  traceryGrad.addColorStop(1, '#fff3cd');

  ctx.globalAlpha = clamp01(alpha * 0.92);
  ctx.strokeStyle = traceryGrad;

  // Concentric stone rings drawing smoothly in arc sweep
  const sweepAngle = Math.PI * 2 * easeOutCubic(traceryReveal);
  const ringSpecs: [number, number][] = [
    [innerR, 1.5],
    [midR, 1.3],
    [outerPetalR, 1.15],
    [radius, 2.0],
  ];
  for (const [rr, lw] of ringSpecs) {
    ctx.lineWidth = lw;
    ctx.beginPath();
    ctx.arc(0, 0, rr, -Math.PI / 2, -Math.PI / 2 + sweepAngle);
    ctx.stroke();
  }

  // 12 radial leaded stone mullions & pointed Gothic petal arches
  const spokeLen = lerp(innerR, radius, easeOutCubic(traceryReveal));
  for (let i = 0; i < 12; i++) {
    const ang = (i * Math.PI) / 6;
    ctx.save();
    ctx.rotate(ang);

    // Main radial mullion rib
    ctx.strokeStyle = traceryGrad;
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.moveTo(0, -innerR);
    ctx.lineTo(0, -spokeLen);
    ctx.stroke();

    // Pointed arch tracery ribs framing each petal
    if (outerRingReveal > 0.12) {
      const archA = smoothstep(0.12, 0.72, outerRingReveal);
      ctx.globalAlpha = clamp01(alpha * archA * 0.78);
      ctx.lineWidth = 0.85;
      const ha = Math.PI / 12.6;
      ctx.beginPath();
      ctx.moveTo(-midR * Math.sin(ha) * 0.86, -midR * Math.cos(ha));
      ctx.quadraticCurveTo(-outerPetalR * Math.sin(ha) * 0.45, -outerPetalR * 0.92, 0, -outerPetalR);
      ctx.quadraticCurveTo(outerPetalR * Math.sin(ha) * 0.45, -outerPetalR * 0.92, midR * Math.sin(ha) * 0.86, -midR * Math.cos(ha));
      ctx.stroke();

      // Small circular stone oculus ring between arches
      ctx.rotate(Math.PI / 12);
      ctx.beginPath();
      ctx.arc(0, -oculusR, radius * 0.042, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.restore();
  }

  // 4. Illuminated Alabaster-Gold Central Oculus Core
  const coreGlow = ctx.createRadialGradient(0, 0, 1, 0, 0, innerR * 1.45);
  coreGlow.addColorStop(0, 'rgba(255, 254, 246, 0.96)');
  coreGlow.addColorStop(0.4, 'rgba(255, 232, 168, 0.72)');
  coreGlow.addColorStop(0.8, 'rgba(196, 146, 56, 0.22)');
  coreGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = coreGlow;
  ctx.beginPath();
  ctx.arc(0, 0, innerR * 1.45, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

/** Serene, pure cruciform axis of warm golden radiance unfolding gently through sanctuary mist */
function drawCruciformRadiance(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  w: number,
  h: number,
  progress: number,
  alpha: number
): void {
  if (alpha <= 0.01 || progress <= 0.01) return;
  const p = easeOutCubic(progress);
  const vLen = Math.min(h * 0.46, 330) * p;
  const hLen = Math.min(w * 0.36, 260) * p;
  const beamW = Math.min(26, w * 0.032);

  ctx.save();
  ctx.globalCompositeOperation = 'lighter';

  // Soft feathered outer sanctuary cross veil
  ctx.save();
  ctx.filter = 'blur(16px)';

  const vGrad = ctx.createLinearGradient(cx, cy - vLen, cx, cy + vLen * 1.15);
  vGrad.addColorStop(0, 'rgba(255, 244, 206, 0)');
  vGrad.addColorStop(0.42, `rgba(255, 242, 198, ${(0.34 * alpha).toFixed(3)})`);
  vGrad.addColorStop(0.5, `rgba(255, 252, 236, ${(0.48 * alpha).toFixed(3)})`);
  vGrad.addColorStop(0.62, `rgba(248, 214, 136, ${(0.28 * alpha).toFixed(3)})`);
  vGrad.addColorStop(1, 'rgba(248, 214, 136, 0)');
  ctx.fillStyle = vGrad;
  ctx.fillRect(cx - beamW * 0.5, cy - vLen, beamW, vLen * 2.15);

  const hGrad = ctx.createLinearGradient(cx - hLen, cy, cx + hLen, cy);
  hGrad.addColorStop(0, 'rgba(255, 244, 206, 0)');
  hGrad.addColorStop(0.35, `rgba(252, 228, 162, ${(0.26 * alpha).toFixed(3)})`);
  hGrad.addColorStop(0.5, `rgba(255, 252, 236, ${(0.44 * alpha).toFixed(3)})`);
  hGrad.addColorStop(0.65, `rgba(252, 228, 162, ${(0.26 * alpha).toFixed(3)})`);
  hGrad.addColorStop(1, 'rgba(255, 244, 206, 0)');
  ctx.fillStyle = hGrad;
  ctx.fillRect(cx - hLen, cy - beamW * 0.44, hLen * 2, beamW * 0.88);
  ctx.restore();

  // Delicate crisp alabaster-gold core hairline cross-axis
  ctx.strokeStyle = `rgba(255, 252, 238, ${(0.56 * alpha).toFixed(3)})`;
  ctx.lineWidth = 1.4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx, cy - vLen * 0.84);
  ctx.lineTo(cx, cy + vLen * 0.96);
  ctx.moveTo(cx - hLen * 0.86, cy);
  ctx.lineTo(cx + hLen * 0.86, cy);
  ctx.stroke();

  ctx.restore();
}

/** Stylized silver-gold olive branch unfolding calmly beneath the Rose Window */
function drawOliveBranch(
  ctx: CanvasRenderingContext2D,
  originX: number,
  originY: number,
  scale: number,
  mirror: 1 | -1,
  unfold: number,
  alpha: number
): void {
  if (alpha <= 0.01 || unfold <= 0.02) return;
  const p = easeOutCubic(unfold);

  ctx.save();
  ctx.translate(originX, originY);
  ctx.scale(mirror * scale, scale);
  ctx.globalAlpha = clamp01(alpha);

  // Gracefully arched olive stem growing outward
  const stemGrad = ctx.createLinearGradient(0, 0, 118, -54);
  stemGrad.addColorStop(0, 'rgba(255, 248, 224, 0.85)');
  stemGrad.addColorStop(0.6, 'rgba(232, 208, 148, 0.78)');
  stemGrad.addColorStop(1, 'rgba(182, 168, 134, 0.52)');

  ctx.strokeStyle = stemGrad;
  ctx.lineWidth = 1.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  const steps = 22;
  const maxStep = Math.max(1, Math.floor(steps * p));
  for (let s = 0; s <= maxStep; s++) {
    const t = s / steps;
    const bx = t * 116;
    const by = -Math.sin(t * Math.PI * 0.65) * 44 - t * 12;
    if (s === 0) ctx.moveTo(bx, by);
    else ctx.lineTo(bx, by);
  }
  ctx.stroke();

  // Paired lance-shaped silver-gold olive leaves & pearl fruits unfolding sequentially
  const leaves: [number, number, number][] = [
    [0.18, -0.78, 19],
    [0.24, 0.72, 17],
    [0.4, -0.68, 21],
    [0.48, 0.66, 18.5],
    [0.64, -0.58, 20],
    [0.72, 0.6, 17],
    [0.86, -0.42, 18],
    [0.98, -0.1, 16],
  ];

  for (const [lt, rotOffset, len] of leaves) {
    const leafOpen = easeOutCubic(clamp01((p - lt * 0.75) / 0.25));
    if (leafOpen <= 0.02) continue;

    const lx = lt * 116;
    const ly = -Math.sin(lt * Math.PI * 0.65) * 44 - lt * 12;
    const tangentAng = Math.atan2(-Math.cos(lt * Math.PI * 0.65) * 44 * Math.PI * 0.65 - 12, 116);
    const l = len * leafOpen;
    const hw = l * 0.23;

    ctx.save();
    ctx.translate(lx, ly);
    ctx.rotate(tangentAng + rotOffset);
    ctx.fillStyle = 'rgba(255, 247, 222, 0.22)';
    ctx.strokeStyle = 'rgba(248, 228, 174, 0.85)';
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(l * 0.45, -hw, l, 0);
    ctx.quadraticCurveTo(l * 0.45, hw, 0, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    if (lt === 0.4 || lt === 0.64) {
      ctx.fillStyle = 'rgba(255, 248, 224, 0.88)';
      ctx.beginPath();
      ctx.arc(lx + 4, ly + 6, 2.1 * leafOpen, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.restore();
}

/** Illuminated gold-leaf Gothic lancet arches gathering gracefully around the emerging UR card frame */
function drawConvergingGothicArches(
  ctx: CanvasRenderingContext2D,
  w: number,
  cx: number,
  cy: number,
  progress: number,
  alpha: number
): void {
  if (alpha <= 0.01 || progress <= 0.02) return;
  const p = easeInOutSine(progress);
  const cardW = Math.min(340, w * 0.62);
  const cardH = cardW * 1.45;
  const halfW = cardW * 0.5;
  const halfH = cardH * 0.5;

  ctx.save();
  ctx.globalCompositeOperation = 'lighter';

  // Two symmetric Gothic lancet arches gliding inward from cathedral scale to card frame scale
  for (let i = 0; i < 2; i++) {
    const scaleSpread = lerp(1.52 + i * 0.24, 0.96 - i * 0.05, p);
    const archW = halfW * scaleSpread;
    const archTop = cy - halfH * scaleSpread;
    const archBot = cy + halfH * scaleSpread;
    const springY = cy - halfH * 0.24 * scaleSpread;

    const grad = ctx.createLinearGradient(cx - archW, archTop, cx + archW, archBot);
    grad.addColorStop(0, `rgba(255, 248, 224, ${((0.68 - i * 0.22) * alpha).toFixed(3)})`);
    grad.addColorStop(0.5, `rgba(232, 186, 86, ${((0.76 - i * 0.24) * alpha).toFixed(3)})`);
    grad.addColorStop(1, `rgba(128, 174, 236, ${((0.58 - i * 0.18) * alpha).toFixed(3)})`);

    ctx.strokeStyle = grad;
    ctx.lineWidth = i === 0 ? 1.8 : 1.05;
    ctx.beginPath();
    ctx.moveTo(cx - archW, archBot);
    ctx.lineTo(cx - archW, springY);
    ctx.quadraticCurveTo(cx - archW, archTop + archW * 0.16, cx, archTop);
    ctx.quadraticCurveTo(cx + archW, archTop + archW * 0.16, cx + archW, springY);
    ctx.lineTo(cx + archW, archBot);
    ctx.stroke();
  }

  ctx.restore();
}

/**
 * Exclusive 4-Act Flagship Cinematic for Jesus of Nazareth (UR · 耶稣 · 永恒之光)
 *
 * Wall-clock synced timeline (~8.15s) + clamped dt physics:
 * - Act 1 (暗夜微光): Quiet candlelit stone sanctuary in deep dusk; a single softly feathered
 *   diagonal shaft of warm dawn light pierces from upper-left catching floating incense dust motes.
 * - Act 2 (玫瑰花窗与永恒之光): Monumental Gothic Stained-Glass Rose Window constructs radially in
 *   Chartres sapphire, warm amber-gold, ruby garnet & alabaster light while a pure cruciform axis
 *   of golden radiance & delicate olive branches unfold serenely through sanctuary mist.
 * - Act 3 (圣辉归匣): Illuminated Gothic lancet arches & translucent rays gather into the UR card frame.
 * - Act 4 -> Triumph: Unhurried warm Renaissance gold-leaf dawn reveals the 3D Jesus UR card;
 *   soft incense-gold motes settle gently and stop rAF cleanly.
 */
export const JesusRevealStage: React.FC<RevealStageProps> = ({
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
  const [beat, setBeat] = useState<JesusBeat>(reducedMotion ? 'act1' : 'extract');
  const [heroFlipped, setHeroFlipped] = useState(false);
  const [cardVisible, setCardVisible] = useState(false);
  const [headerVisible, setHeaderVisible] = useState(false);
  const [controlsReady, setControlsReady] = useState(false);
  const [epigraphMode, setEpigraphMode] = useState<'none' | 'dusk' | 'light'>('none');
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
    setDarknessLevel(0.94);
    setDawnRadius(0);
    setClimaxBloom(0);
    setAct2MarginaliaAlpha(0);
    setEpigraphMode('dusk');
    setCardVisible(false);
    setHeaderVisible(false);
    setControlsReady(false);
    soundEngine.playUrThemeCue('jesus', 'act1');

    const t1 = window.setTimeout(() => {
      if (skippedRef.current) return;
      setBeat('act2');
      setAct2MarginaliaAlpha(0.86);
      soundEngine.playUrThemeCue('jesus', 'act2');
    }, 750);

    const t2 = window.setTimeout(() => {
      if (skippedRef.current) return;
      setBeat('act4');
      setAct2MarginaliaAlpha(0);
      setDarknessLevel(0);
      setDawnRadius(1);
      setEpigraphMode('light');
      setCardVisible(true);
      setHeaderVisible(true);
      soundEngine.playUrThemeCue('jesus', 'act4');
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

    const initSize = syncHighDpiCanvas(canvas, ctx);

    // Act 1 incense dust motes suspended in cathedral dusk
    const incenseDust: IncenseDust[] = Array.from({ length: 48 }, () => ({
      x: initSize.w * (0.1 + Math.random() * 0.78),
      y: initSize.h * (0.06 + Math.random() * 0.88),
      vx: (Math.random() - 0.5) * 8,
      vy: -6 - Math.random() * 11,
      size: 0.85 + Math.random() * 1.8,
      alpha: 0.18 + Math.random() * 0.44,
      phase: Math.random() * Math.PI * 2,
    }));

    // Act 3 warm translucent rays & stained-glass sparks gathering onto card silhouette
    const rayPalette = [
      'rgba(255, 247, 222, 0.9)',
      'rgba(236, 188, 86, 0.86)',
      'rgba(128, 174, 236, 0.8)',
      'rgba(214, 108, 118, 0.72)',
    ];
    const convergingRays: SanctuaryRayParticle[] = Array.from({ length: 32 }, (_, i) => ({
      startAngle: (i / 32) * Math.PI * 2,
      perimAngle: (i / 32) * Math.PI * 2 + 0.18,
      startDistNorm: 0.54 + (i % 4) * 0.12,
      speed: 0.44 + (i % 5) * 0.08,
      t: (i % 8) * 0.12,
      size: 1.5 + (i % 3) * 0.75,
      color: rayPalette[i % rayPalette.length],
    }));

    // Act 4 -> Triumph serene incense-gold & alabaster-sapphire settling motes
    const motes: SanctuaryMote[] = [];
    const spawnSanctuaryMotes = (cx: number, cy: number, unit: number) => {
      motes.length = 0;
      const palette = ['#fff9e8', '#fae2a2', '#e4bc62', '#d2e4fa'];
      for (let i = 0; i < 44; i++) {
        const ang = (Math.PI * 2 * i) / 44 + (Math.random() - 0.5) * 0.22;
        const speed = 34 + Math.random() * 112;
        const spreadR = unit * (0.04 + Math.random() * 0.14);
        motes.push({
          x: cx + Math.cos(ang) * spreadR,
          y: cy + Math.sin(ang) * spreadR,
          vx: Math.cos(ang) * speed * 0.82,
          vy: Math.sin(ang) * speed * 0.62 - (26 + Math.random() * 34),
          size: i % 4 === 0 ? 3.4 + Math.random() * 2.4 : 1.7 + Math.random() * 2.1,
          age: 0,
          maxAge: 1.5 + Math.random() * 1.15,
          swayPhase: Math.random() * Math.PI * 2,
          color: palette[i % palette.length],
          isStar: i % 4 === 0,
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

      // ===== 1. KEYFRAME AUDIO & STATE TRIGGERS =====
      if (!fired.extract) {
        fired.extract = true;
        soundEngine.playCardExtractSlide();
        camera.setTarget(1.0, 0, 0);
      }
      if (!fired.breach && elapsed >= T_BREACH) {
        fired.breach = true;
        setBeat('breach');
        soundEngine.playUrThemeCue('jesus', 'breach');
        camera.triggerImpulse(2.0);
        camera.setTarget(1.02, 0, 0);
      }
      if (!fired.act1 && elapsed >= T_ACT1) {
        fired.act1 = true;
        setBeat('act1');
        setEpigraphMode('dusk');
        soundEngine.playUrThemeCue('jesus', 'act1');
        camera.setTarget(1.045, 4, 6);
      }
      if (!fired.act2 && elapsed >= T_ACT2) {
        fired.act2 = true;
        setBeat('act2');
        soundEngine.playUrThemeCue('jesus', 'act2');
        camera.triggerImpulse(1.5);
        camera.setTarget(1.015, 0, 0);
      }
      if (!fired.act3 && elapsed >= T_ACT3) {
        fired.act3 = true;
        setBeat('act3');
        setEpigraphMode('none');
        soundEngine.playUrThemeCue('jesus', 'act3');
        camera.setTarget(1.032, 0, 0);
      }
      if (!fired.act4 && elapsed >= T_ACT4) {
        fired.act4 = true;
        setBeat('act4');
        setEpigraphMode('light');
        soundEngine.playUrThemeCue('jesus', 'act4');
        camera.triggerImpulse(2.0);
        camera.setTarget(1.015, 0, 0);
        spawnSanctuaryMotes(cx, cy, unit);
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

      // ===== 3. CONTINUOUS BACKDROP DARKNESS, GOLD-LEAF DAWN & MARGINALIA =====
      const darkIn = smoothstep(T_BREACH + 0.08, T_ACT1 + 0.16, elapsed);
      const darkOut = 1 - smoothstep(T_ACT4 + 0.06, T_ACT4 + 1.22, elapsed);
      const nextDark = Number((darkIn * darkOut).toFixed(2));
      if (Math.abs(nextDark - lastDarkness) >= 0.02) {
        lastDarkness = nextDark;
        setDarknessLevel(nextDark);
      }

      const nextDawn = Number(smoothstep(T_ACT4, T_ACT4 + 1.2, elapsed).toFixed(2));
      if (Math.abs(nextDawn - lastDawn) >= 0.02) {
        lastDawn = nextDawn;
        setDawnRadius(nextDawn);
      }

      let nextBloom = 0;
      if (elapsed >= T_ACT4 - 0.12 && elapsed <= T_ACT4 + 1.5) {
        const rise = smoothstep(T_ACT4 - 0.12, T_ACT4 + 0.26, elapsed);
        const fall = 1 - smoothstep(T_ACT4 + 0.4, T_ACT4 + 1.5, elapsed);
        nextBloom = Number((rise * fall * 0.84).toFixed(2));
      }
      if (Math.abs(nextBloom - lastBloom) >= 0.02) {
        lastBloom = nextBloom;
        setClimaxBloom(nextBloom);
      }

      const mgIn = smoothstep(T_ACT2 + 0.26, T_ACT2 + 0.8, elapsed);
      const mgOut = 1 - smoothstep(T_ACT3 - 0.26, T_ACT3 + 0.22, elapsed);
      const nextMg = Number((mgIn * mgOut).toFixed(2));
      if (Math.abs(nextMg - lastMarginalia) >= 0.02) {
        lastMarginalia = nextMg;
        setAct2MarginaliaAlpha(nextMg);
      }

      // ===== 4. HIGH-DPI CANVAS 4-ACT COMPOSITION =====
      ctx.clearRect(0, 0, w, h);

      // Subtle shadowed stone sanctuary vault framing Acts 1–2
      if (elapsed >= T_ACT1 - 0.18 && elapsed <= T_ACT3 + 0.55) {
        const vaultIn = smoothstep(T_ACT1 - 0.14, T_ACT1 + 0.34, elapsed);
        const vaultOut = 1 - smoothstep(T_ACT3 - 0.1, T_ACT3 + 0.5, elapsed);
        drawCathedralVaultShadow(ctx, w, h, cx, vaultIn * vaultOut);
      }

      // --- ACT 1: REMBRANDT CHIAROSCURO DIAGONAL DAWN SHAFT & FLOATING INCENSE DUST (1.30s – 3.45s) ---
      if (elapsed >= T_ACT1 - 0.16 && elapsed <= T_ACT2 + 0.55) {
        const shaftIn = smoothstep(T_ACT1 - 0.12, T_ACT1 + 0.32, elapsed);
        const shaftOut = 1 - smoothstep(T_ACT2 - 0.08, T_ACT2 + 0.48, elapsed);
        const shaftAlpha = shaftIn * shaftOut;
        const shaftReach = smoothstep(T_ACT1 - 0.06, T_ACT1 + 1.05, elapsed);

        drawSanctuaryLightShaft(ctx, w, h, cx, cy, shaftReach, shaftAlpha);
        updateAndDrawIncenseDust(ctx, incenseDust, w, h, cx, cy, dt, elapsed, shaftReach, shaftAlpha);
      }

      // --- ACT 2: MONUMENTAL GOTHIC STAINED-GLASS ROSE WINDOW, CRUCIFORM RADIANCE & OLIVE BRANCHES (2.88s – 5.45s) ---
      if (elapsed >= T_ACT2 - 0.14 && elapsed <= T_ACT3 + 0.55) {
        const act2In = smoothstep(T_ACT2 - 0.1, T_ACT2 + 0.32, elapsed);
        const act2Out = 1 - smoothstep(T_ACT3 + 0.02, T_ACT3 + 0.52, elapsed);
        const act2Alpha = act2In * act2Out;

        const roseBuild = smoothstep(T_ACT2 - 0.04, T_ACT2 + 1.38, elapsed);
        const crossProgress = smoothstep(T_ACT2 + 0.34, T_ACT2 + 1.48, elapsed);
        const oliveUnfold = smoothstep(T_ACT2 + 0.48, T_ACT2 + 1.55, elapsed);
        const settleScale = 1 - smoothstep(T_ACT3 - 0.08, T_ACT3 + 0.48, elapsed) * 0.1;

        const roseRadius = Math.min(186, Math.max(108, unit * 0.275)) * settleScale;

        // Soft cruciform radiance breathing behind & through the Rose Window
        drawCruciformRadiance(ctx, cx, cy, w, h, crossProgress, act2Alpha * 0.9);
        drawCathedralRoseWindow(ctx, cx, cy, roseRadius, roseBuild, elapsed, act2Alpha);

        // Two stylized silver-gold olive branches unfolding calmly below the Rose Window
        const oliveScale = Math.min(1.08, Math.max(0.68, unit / 650));
        const oliveY = cy + roseRadius * 0.84;
        drawOliveBranch(ctx, cx - 8, oliveY, oliveScale, -1, oliveUnfold, act2Alpha * 0.88);
        drawOliveBranch(ctx, cx + 8, oliveY, oliveScale, 1, oliveUnfold, act2Alpha * 0.88);
      }

      // --- ACT 3: GOTHIC LANCET ARCHES & WARM SANCTUARY RAYS GATHERING INTO UR CARD FRAME (4.76s – 6.62s) ---
      if (elapsed >= T_ACT3 - 0.14 && elapsed <= T_CARD_EMERGE + 0.22) {
        const cIn = smoothstep(T_ACT3 - 0.1, T_ACT3 + 0.24, elapsed);
        const cOut = 1 - smoothstep(T_ACT4 - 0.04, T_CARD_EMERGE + 0.18, elapsed);
        const act3Alpha = cIn * cOut;
        const convergeProgress = smoothstep(T_ACT3 + 0.06, T_ACT4 - 0.02, elapsed);

        const cardW = Math.min(340, w * 0.62);
        const cardH = cardW * 1.45;
        const halfW = cardW * 0.5;
        const halfH = cardH * 0.5;
        const outerR = Math.min(w, h) * 0.45;

        // Warm sanctuary gold-sapphire gathering halo
        const auraR = Math.max(halfW, halfH) * 1.45;
        const aura = ctx.createRadialGradient(cx, cy, 10, cx, cy, auraR);
        aura.addColorStop(0, `rgba(255, 248, 224, ${(0.24 * act3Alpha).toFixed(3)})`);
        aura.addColorStop(0.5, `rgba(222, 178, 78, ${(0.12 * act3Alpha).toFixed(3)})`);
        aura.addColorStop(0.82, `rgba(74, 118, 186, ${(0.07 * act3Alpha).toFixed(3)})`);
        aura.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = aura;
        ctx.fillRect(0, 0, w, h);

        // Illuminated gold-leaf Gothic lancet arches converging into card geometry
        drawConvergingGothicArches(ctx, w, cx, cy, convergeProgress, act3Alpha);

        // Warm translucent sanctuary rays streaming smoothly into card frame perimeter
        const easeConv = easeInOutSine(convergeProgress);
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        for (const r of convergingRays) {
          r.t = (r.t + r.speed * dt) % 1;
          const ang = r.startAngle + elapsed * 0.24;
          const sx = cx + Math.cos(ang) * outerR * r.startDistNorm;
          const sy = cy + Math.sin(ang) * outerR * r.startDistNorm * 0.88;

          const pAng = r.perimAngle + elapsed * 0.2;
          const cosA = Math.cos(pAng);
          const sinA = Math.sin(pAng);
          const rectScale = 1 / Math.max(Math.abs(cosA) / halfW, Math.abs(sinA) / halfH);
          const tx = cx + cosA * rectScale;
          const ty = cy + sinA * rectScale;

          const px = lerp(sx, tx, easeConv);
          const py = lerp(sy, ty, easeConv);
          const tailX = lerp(px, sx, 0.14 * (1 - easeConv * 0.5));
          const tailY = lerp(py, sy, 0.14 * (1 - easeConv * 0.5));

          const pAlpha = act3Alpha * Math.sin(r.t * Math.PI) * 0.82;
          if (pAlpha <= 0.01) continue;

          ctx.strokeStyle = r.color;
          ctx.globalAlpha = clamp01(pAlpha);
          ctx.lineWidth = r.size;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(tailX, tailY);
          ctx.lineTo(px, py);
          ctx.stroke();
        }
        ctx.restore();

        // Converging UR Card Frame in warm gold-leaf, ivory & soft cathedral sapphire
        drawConvergingCardFrame(
          ctx,
          w,
          cx,
          cy,
          convergeProgress * act3Alpha,
          'rgba(255, 249, 228, 0.95)',
          'rgba(222, 180, 78, 0.9)',
          'rgba(134, 178, 236, 0.82)'
        );
      }

      // --- ACT 4 -> TRIUMPH: SOFT INCENSE-GOLD MOTES SETTLING CLEANLY (6.35s+) ---
      let motesAlive = false;
      if (elapsed >= T_ACT4 && motes.length > 0) {
        const drag = Math.exp(-dt * 2.0);
        const remaining: SanctuaryMote[] = [];

        for (const m of motes) {
          m.age += dt;
          if (m.age >= m.maxAge) continue;

          m.vx *= drag;
          m.vy = m.vy * drag - 8 * dt;
          m.x += (m.vx + Math.sin(elapsed * 1.45 + m.swayPhase) * 12) * dt;
          m.y += m.vy * dt;

          const life = 1 - m.age / m.maxAge;
          const fadeIn = smoothstep(0, 0.18, m.age);
          const alpha = fadeIn * Math.pow(life, 1.45) * 0.8;

          if (m.isStar) {
            ctx.save();
            ctx.translate(m.x, m.y);
            ctx.globalAlpha = clamp01(alpha * 0.88);
            ctx.strokeStyle = m.color;
            ctx.lineWidth = 0.9;
            ctx.beginPath();
            ctx.moveTo(-m.size, 0);
            ctx.lineTo(m.size, 0);
            ctx.moveTo(0, -m.size * 1.2);
            ctx.lineTo(0, m.size * 1.2);
            ctx.stroke();

            ctx.fillStyle = '#fffdf4';
            ctx.beginPath();
            ctx.arc(0, 0, m.size * 0.28, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          } else {
            const g = ctx.createRadialGradient(m.x, m.y, 0.2, m.x, m.y, m.size * 2.2);
            g.addColorStop(0, `rgba(255, 252, 240, ${alpha.toFixed(3)})`);
            g.addColorStop(0.52, `rgba(232, 194, 108, ${(alpha * 0.45).toFixed(3)})`);
            g.addColorStop(1, 'rgba(0, 0, 0, 0)');
            ctx.fillStyle = g;
            ctx.beginPath();
            ctx.arc(m.x, m.y, m.size * 2.2, 0, Math.PI * 2);
            ctx.fill();
          }

          remaining.push(m);
        }

        motes.length = 0;
        for (const r of remaining) motes.push(r);
        motesAlive = motes.length > 0;
      }

      // Stop rAF completely once Triumph is reached and soft motes settle (or by safety cap)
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
      data-testid="jesus-reveal-stage"
      data-reveal-beat={beat}
      data-cinematic-raf={cinematicRafActive ? 'true' : 'false'}
      className={
        isFullCinemaDark
          ? 'fixed inset-0 z-50 pt-16 light-museum-table overflow-hidden flex flex-col items-center justify-center'
          : 'relative flex-1 w-full min-h-[calc(100vh-4rem)] overflow-hidden flex flex-col items-center justify-center'
      }
    >
      {/* ================= DEEP CATHEDRAL UMBER-MIDNIGHT -> ILLUMINATED GOLD-LEAF DAWN ================= */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          opacity: darknessLevel,
          background:
            dawnRadius > 0.01
              ? `radial-gradient(circle at 50% 48%, rgba(255, 249, 232, 0) ${(dawnRadius * 48).toFixed(1)}%, rgba(28, 22, 30, 0.88) ${(dawnRadius * 74 + 18).toFixed(1)}%, #0b0910 100%)`
              : 'radial-gradient(ellipse 72% 62% at 50% 46%, #18131d 0%, #0b0910 52%, #050408 100%)',
        }}
      />

      {/* Quiet Warm Renaissance Gold-Leaf Halo behind settled card */}
      <div
        className="absolute inset-0 pointer-events-none transition-opacity duration-700"
        style={{
          opacity: cardVisible ? (beat === 'triumph' ? 0.56 : 0.85) : 0,
          background:
            'radial-gradient(circle 470px at 50% 48%, rgba(255, 249, 230, 0.74) 0%, rgba(226, 192, 114, 0.18) 44%, transparent 78%)',
        }}
      />

      {/* BACK-STAGE WARM ILLUMINATED GOLD-LEAF DAWN BLOOM (sits BEHIND card so portrait stays razor-crisp) */}
      {climaxBloom > 0.01 && (
        <div
          className="absolute inset-0 pointer-events-none z-10"
          style={{
            opacity: climaxBloom,
            background:
              'radial-gradient(circle 540px at 50% 48%, rgba(255, 252, 240, 0.95) 0%, rgba(246, 214, 134, 0.5) 44%, rgba(248, 244, 232, 0.24) 76%, transparent 100%)',
          }}
        />
      )}

      {/* ================= CAMERA-CONTROLLED CINEMATIC STAGE ================= */}
      <div
        ref={cameraContainerRef}
        className="relative z-20 flex-1 w-full flex flex-col items-center justify-center will-change-transform"
      >
        {/* High-DPI Continuous Canvas (Cathedral Dusk Shaft -> Rose Window & Cruciform Light -> Lancet Frame -> Motes) */}
        <canvas
          ref={canvasRef}
          className="absolute inset-0 w-full h-full pointer-events-none z-10"
        />

        {/* ===== PHASE 0: SEAMLESS PHYSICAL EXTRACTION & LUX MUNDI UR BREACH ===== */}
        {showExtractionCard && !reducedMotion && (
          <UrExtractionOverlay
            pack={pack}
            totalCards={totalCards}
            runId={runId}
            isBreached={isBreached}
            breachAccentHex="#f5dc96"
            breachGlowRgba="rgba(232, 194, 102, 0.62)"
            breachLabel="✦ 永恒之光共鸣 · UR 典藏档案苏醒"
          />
        )}

        {/* ===== ACT 2 SUBTLE ILLUMINATED MARGINALIA (ZERO CLUTTER) ===== */}
        {act2MarginaliaAlpha > 0.01 && (
          <div
            className="absolute inset-0 pointer-events-none z-20 flex items-center justify-center"
            style={{ opacity: act2MarginaliaAlpha }}
            aria-hidden="true"
          >
            <div className="relative w-full max-w-4xl h-[440px] px-6">
              <div className="hidden sm:block absolute top-10 left-6 sm:left-12 text-left">
                <div className="font-mono-archival text-xs sm:text-sm tracking-[0.28em] text-[#fff2cc]/90">
                  LUX MUNDI
                </div>
                <div className="font-editorial italic text-xs tracking-[0.18em] text-[#d6be86]/78 mt-1">
                  永恒之光 · ANNO DOMINI
                </div>
              </div>

              <div className="absolute top-10 right-6 sm:right-12 text-right">
                <div className="font-editorial text-lg sm:text-xl tracking-[0.26em] text-[#fff6da]/92">
                  Α · Ω
                </div>
                <div className="font-mono-archival text-[10.5px] tracking-[0.2em] text-[#c7d6ef]/74 mt-1">
                  PRINCIPIUM ET FINIS
                </div>
              </div>

              <div className="hidden sm:block absolute bottom-20 left-12">
                <div className="font-mono-archival text-[11px] tracking-[0.24em] text-[#e8cf8e]/76">
                  SERMON ON THE MOUNT
                </div>
              </div>

              <div className="hidden sm:block absolute bottom-20 right-12 text-right">
                <div className="font-editorial italic text-xs tracking-[0.2em] text-[#e8cf8e]/76">
                  LUX IN TENEBRIS LUCET
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ===== ACT 4 & QUIET MUSEUM APPRECIATION: WEIGHTED HERO JESUS UR CARD ===== */}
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
            epigraph={JESUS_EPIGRAPH}
            inspectionHint="拖动倾斜细赏哥特泥金彩窗倒角与倾角显现的玫瑰花窗隐藏烫金 · 点击或横滑翻看背面档案"
            themeAccentColor="#2f4d7a"
            onViewAllResults={onViewAllResults}
            onDrawAgain={onDrawAgain}
          />
        )}
      </div>

      {/* ================= EDITORIAL SUBTITLE LAYER ================= */}
      {epigraphMode === 'dusk' && !cardVisible && (
        <div
          data-testid="jesus-act-subtitle"
          className="absolute bottom-12 sm:bottom-16 inset-x-4 z-30 flex flex-col items-center text-center pointer-events-none"
        >
          <p className="font-editorial italic text-base sm:text-xl tracking-[0.22em] text-[#f6ead0]/90 drop-shadow-[0_2px_16px_rgba(0,0,0,0.85)] transition-opacity duration-700">
            “石殿夜色沉沉，一缕晨光穿透幽暗……”
          </p>
        </div>
      )}

      {epigraphMode === 'light' && !headerVisible && (
        <div
          data-testid="jesus-dawn-epigraph"
          className="absolute bottom-12 sm:bottom-16 inset-x-4 z-30 flex flex-col items-center text-center pointer-events-none"
        >
          <p className="ur-banner-reveal font-editorial italic text-base sm:text-xl tracking-[0.2em] text-[#725418] drop-shadow-[0_2px_18px_rgba(255,250,234,0.95)]">
            {JESUS_EPIGRAPH}
          </p>
        </div>
      )}

      {/* ================= SKIP CINEMATIC BUTTON ================= */}
      {showSkip && <UrSkipButton darknessLevel={darknessLevel} onSkip={jumpToQuietTriumph} />}
    </div>
  );
};
