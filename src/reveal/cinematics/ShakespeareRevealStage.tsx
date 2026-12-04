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

type ShakespeareBeat = 'extract' | 'breach' | 'act1' | 'act2' | 'act3' | 'act4' | 'triumph';

// Seamless single-shot wall-clock timeline (~8.05s)
const T_BREACH = 0.76;
const T_ACT1 = 1.42; // 大幕将启：绯红天鹅绒幕布缓缓拉开 + 烛火脚灯 + 交叉舞台聚光灯与尘埃
const T_ACT2 = 3.02; // 羽毛笔与人间剧场：木质O形环球剧场 + 发光羽毛笔墨带勾勒三大戏剧意象剪影
const T_ACT3 = 4.92; // 谢幕聚光：双聚光灯汇聚正中 + 鎏金拱门卷草与天鹅绒垂帷锁入绯红金卡框
const T_ACT4 = 6.40; // 幕落生辉：暖金谢幕晨曦径向照亮博物馆展桌 + 诗句先现
const T_CARD_EMERGE = 6.60; // 莎士比亚 UR 卡牌自光芒中庄严浮现
const T_TRIUMPH = 8.05; // 静谧博物馆鉴赏态，舞台金尘落定，rAF 彻底停止

interface TheatreDust {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  phase: number;
}

interface StageMote {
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
  kind: 'star' | 'petal';
}

/**
 * Draw heavy fluted crimson velvet Globe Theatre curtains with shaded vertical folds,
 * gilded hem brocade, braided tie-back cords & swaying gold tassels parting outward left & right.
 */
function drawVelvetTheatreCurtains(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  openProgress: number,
  elapsed: number,
  alpha: number
): void {
  if (alpha <= 0.01) return;
  const easedOpen = easeInOutSine(openProgress);
  const foldCount = 7;

  ctx.save();
  ctx.globalAlpha = alpha;

  const drawCurtainHalf = (side: -1 | 1) => {
    const outerX = side === -1 ? -10 : w + 10;
    const closedInnerX = w * 0.5 + side * -2;
    const minEdgeRemain = Math.min(w * 0.085, 68);
    const openTopInnerX = side === -1 ? minEdgeRemain * 0.72 : w - minEdgeRemain * 0.72;
    const openWaistInnerX = side === -1 ? minEdgeRemain * 0.42 : w - minEdgeRemain * 0.42;
    const openBotInnerX = side === -1 ? minEdgeRemain * 1.18 : w - minEdgeRemain * 1.18;

    const topInnerX = lerp(closedInnerX, openTopInnerX, easedOpen);
    const waistInnerX = lerp(closedInnerX, openWaistInnerX, Math.min(1, easedOpen * 1.12));
    const botInnerX = lerp(closedInnerX, openBotInnerX, easedOpen * 0.94);

    // Subtle fabric breathing ripple
    const sway = Math.sin(elapsed * 2.1 + side * 0.7) * (4 + (1 - easedOpen) * 3);
    const waistY = h * 0.6;

    // 1. Clip to organic draped curtain silhouette
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(outerX, -10);
    ctx.lineTo(topInnerX, -10);
    ctx.bezierCurveTo(
      topInnerX + side * (easedOpen * 18) + sway * 0.4,
      h * 0.28,
      waistInnerX + sway,
      waistY - h * 0.08,
      waistInnerX + sway * 0.7,
      waistY
    );
    ctx.bezierCurveTo(
      waistInnerX - side * (easedOpen * 26) + sway * 0.5,
      h * 0.78,
      botInnerX + sway * 0.3,
      h * 0.92,
      botInnerX,
      h + 12
    );
    ctx.lineTo(outerX, h + 12);
    ctx.closePath();

    // Base rich crimson velvet body fill
    const baseGrad = ctx.createLinearGradient(
      outerX,
      0,
      topInnerX + side * -12,
      0
    );
    baseGrad.addColorStop(0, '#1e0409');
    baseGrad.addColorStop(0.55, '#590d1c');
    baseGrad.addColorStop(0.86, '#87182d');
    baseGrad.addColorStop(1, '#420813');
    ctx.fillStyle = baseGrad;
    ctx.fill();
    ctx.clip();

    // 2. Fluted vertical velvet folds with deep burgundy troughs & warm footlight-lit ridges
    const spanTop = topInnerX - outerX;
    const spanWaist = waistInnerX - outerX;
    const spanBot = botInnerX - outerX;

    for (let i = 0; i < foldCount; i++) {
      const f0 = i / foldCount;
      const f1 = (i + 1) / foldCount;
      const x0Top = outerX + spanTop * f0;
      const x1Top = outerX + spanTop * f1;
      const x0Waist = outerX + spanWaist * f0 + sway * f0 * 0.65;
      const x1Waist = outerX + spanWaist * f1 + sway * f1 * 0.65;
      const x0Bot = outerX + spanBot * f0;
      const x1Bot = outerX + spanBot * f1;

      const foldGrad = ctx.createLinearGradient(x0Top, 0, x1Top, 0);
      foldGrad.addColorStop(0, 'rgba(18, 2, 6, 0.78)');
      foldGrad.addColorStop(0.32, 'rgba(128, 24, 44, 0.55)');
      foldGrad.addColorStop(0.54, 'rgba(196, 52, 74, 0.42)');
      foldGrad.addColorStop(0.78, 'rgba(92, 14, 28, 0.52)');
      foldGrad.addColorStop(1, 'rgba(16, 2, 6, 0.82)');

      ctx.fillStyle = foldGrad;
      ctx.beginPath();
      ctx.moveTo(x0Top, -10);
      ctx.lineTo(x1Top, -10);
      ctx.quadraticCurveTo(x1Waist, waistY, x1Bot, h + 12);
      ctx.lineTo(x0Bot, h + 12);
      ctx.quadraticCurveTo(x0Waist, waistY, x0Top, -10);
      ctx.closePath();
      ctx.fill();
    }

    // Warm golden footlight upward bounce kissing the lower velvet folds
    const footBounce = ctx.createLinearGradient(0, h, 0, h * 0.52);
    footBounce.addColorStop(0, `rgba(255, 206, 114, ${(0.24 + easedOpen * 0.22).toFixed(3)})`);
    footBounce.addColorStop(0.45, `rgba(204, 72, 62, ${(0.14 + easedOpen * 0.1).toFixed(3)})`);
    footBounce.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = footBounce;
    ctx.fillRect(0, h * 0.48, w, h * 0.54);

    // Subtle gilded Elizabethan embroidery hem border along inner edge
    ctx.strokeStyle = 'rgba(248, 214, 128, 0.62)';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(topInnerX - side * 4, -10);
    ctx.bezierCurveTo(
      topInnerX + side * (easedOpen * 14) + sway * 0.4,
      h * 0.28,
      waistInnerX - side * 4 + sway,
      waistY - h * 0.08,
      waistInnerX - side * 4 + sway * 0.7,
      waistY
    );
    ctx.bezierCurveTo(
      waistInnerX - side * (easedOpen * 26 + 4) + sway * 0.5,
      h * 0.78,
      botInnerX - side * 4 + sway * 0.3,
      h * 0.92,
      botInnerX - side * 4,
      h + 12
    );
    ctx.stroke();

    ctx.restore();

    // 3. Braided golden curtain tie-back cord & swaying silk tassel at waist
    if (easedOpen > 0.06) {
      const cordAlpha = smoothstep(0.06, 0.35, easedOpen);
      const anchorX = side === -1 ? 0 : w;
      const knotX = waistInnerX + sway * 0.68;
      const knotY = waistY;
      const tasselSwing = Math.sin(elapsed * 3.1 + side) * (5 + (1 - easedOpen) * 4);

      ctx.save();
      ctx.globalAlpha = alpha * cordAlpha;
      // Braided cord wrapping around curtain waist
      ctx.strokeStyle = '#f5d684';
      ctx.lineWidth = 3.2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(anchorX, waistY - 12);
      ctx.quadraticCurveTo(lerp(anchorX, knotX, 0.5), waistY + 14, knotX, knotY);
      ctx.stroke();

      // Secondary highlight cord strand
      ctx.strokeStyle = '#fff5d1';
      ctx.lineWidth = 1.1;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(anchorX, waistY - 12);
      ctx.quadraticCurveTo(lerp(anchorX, knotX, 0.5), waistY + 14, knotX, knotY);
      ctx.stroke();
      ctx.setLineDash([]);

      // Hanging braided tassel cord + gilded bell + silk fringe
      const tasselTopX = knotX + tasselSwing * 0.35;
      const tasselTopY = knotY + 24;
      ctx.strokeStyle = '#e5be62';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(knotX, knotY);
      ctx.quadraticCurveTo(knotX + tasselSwing * 0.2, knotY + 12, tasselTopX, tasselTopY);
      ctx.stroke();

      ctx.fillStyle = '#fae09b';
      ctx.strokeStyle = '#99671c';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(tasselTopX, tasselTopY + 3, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Tassel fringe threads
      ctx.strokeStyle = '#f2cb72';
      ctx.lineWidth = 1.15;
      for (let t = -3; t <= 3; t++) {
        ctx.beginPath();
        ctx.moveTo(tasselTopX + t * 1.1, tasselTopY + 7);
        ctx.lineTo(tasselTopX + t * 2.1 + tasselSwing * 0.45, tasselTopY + 26);
        ctx.stroke();
      }
      ctx.restore();
    }
  };

  drawCurtainHalf(-1);
  drawCurtainHalf(1);

  // Subtle upper crimson proscenium valance pelmet across top of stage
  const pelmetH = Math.min(44, h * 0.068);
  const pelmetGrad = ctx.createLinearGradient(0, 0, 0, pelmetH);
  pelmetGrad.addColorStop(0, '#1c0308');
  pelmetGrad.addColorStop(0.65, '#5c0e1e');
  pelmetGrad.addColorStop(1, '#360711');
  ctx.fillStyle = pelmetGrad;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(w, 0);
  ctx.lineTo(w, pelmetH * 0.65);
  const swags = 5;
  for (let i = swags; i >= 1; i--) {
    const xRight = (w * i) / swags;
    const xLeft = (w * (i - 1)) / swags;
    const xMid = (xLeft + xRight) * 0.5;
    ctx.quadraticCurveTo(xMid, pelmetH * 1.18, xLeft, pelmetH * 0.65);
  }
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = 'rgba(248, 214, 128, 0.56)';
  ctx.lineWidth = 1.4;
  ctx.stroke();

  ctx.restore();
}

/**
 * Draw warm golden candlelit Elizabethan footlights glowing along the bottom stage apron.
 */
function drawCandlelitFootlights(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  intensity: number,
  elapsed: number,
  alpha: number
): void {
  if (alpha <= 0.01 || intensity <= 0.01) return;
  const lampCount = w < 520 ? 5 : 7;
  const spanW = Math.min(w * 0.76, 680);
  const startX = (w - spanW) * 0.5;
  const baseY = h - 14;

  ctx.save();
  ctx.globalAlpha = alpha * intensity;

  // Soft stage-apron warm golden wash
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const apronGrad = ctx.createLinearGradient(0, h, 0, h * 0.72);
  apronGrad.addColorStop(0, 'rgba(255, 208, 118, 0.34)');
  apronGrad.addColorStop(0.45, 'rgba(228, 134, 62, 0.12)');
  apronGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = apronGrad;
  ctx.fillRect(0, h * 0.7, w, h * 0.32);

  for (let i = 0; i < lampCount; i++) {
    const lx = startX + (spanW * i) / (lampCount - 1);
    const flicker = 0.88 + 0.12 * Math.sin(elapsed * 7.5 + i * 2.1) + 0.06 * Math.sin(elapsed * 13.4 + i);
    const poolR = (w < 520 ? 78 : 112) * flicker;

    // Upward soft golden candle pool
    const pool = ctx.createRadialGradient(lx, baseY - 6, 2, lx, baseY - 22, poolR);
    pool.addColorStop(0, 'rgba(255, 250, 224, 0.78)');
    pool.addColorStop(0.22, 'rgba(255, 212, 118, 0.36)');
    pool.addColorStop(0.58, 'rgba(208, 108, 46, 0.1)');
    pool.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = pool;
    ctx.beginPath();
    ctx.arc(lx, baseY - 22, poolR, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Sculpted brass shell footlight hoods & warm candle flames along apron rail
  ctx.strokeStyle = 'rgba(232, 192, 108, 0.35)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(startX - 24, baseY + 4);
  ctx.lineTo(startX + spanW + 24, baseY + 4);
  ctx.stroke();

  for (let i = 0; i < lampCount; i++) {
    const lx = startX + (spanW * i) / (lampCount - 1);
    const flicker = Math.sin(elapsed * 8.2 + i * 1.9);

    // Tiny golden flame teardrop
    ctx.fillStyle = '#fff4c9';
    ctx.beginPath();
    ctx.ellipse(lx, baseY - 8, 2.3, 4.4 + flicker * 0.5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Brass shell reflector hood facing stage
    ctx.fillStyle = '#2b120e';
    ctx.strokeStyle = '#e5be68';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.arc(lx, baseY + 2, 8.5, Math.PI, Math.PI * 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  ctx.restore();
}

/**
 * Draw twin softly feathered volumetric theatrical spotlights descending from upper fly galleries.
 * `convergeT`: 0 = crossed dramatic stage angles; 1 = both locked squarely onto center stage!
 */
function drawCrossedStageSpotlights(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  cx: number,
  cy: number,
  convergeT: number,
  alpha: number
): void {
  if (alpha <= 0.01) return;
  const c = easeInOutSine(convergeT);
  const spread = Math.min(w * 0.22, 185) * (1 - c);

  const beams = [
    { srcX: w * 0.14, targetX: cx + spread, tint: '255, 232, 174' },
    { srcX: w * 0.86, targetX: cx - spread, tint: '255, 224, 158' },
  ];

  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.filter = 'blur(24px)';

  for (const b of beams) {
    const dx = b.targetX - b.srcX;
    const dy = h * 0.94;
    const len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len;
    const ny = dx / len;
    const topHalf = Math.min(w * 0.032, 24);
    const botHalf = Math.min(w * 0.17, 146) * lerp(1.0, 0.82, c);

    const grad = ctx.createLinearGradient(b.srcX, -20, b.targetX, h * 0.95);
    grad.addColorStop(0, `rgba(255, 248, 226, ${(0.34 * alpha).toFixed(3)})`);
    grad.addColorStop(0.38, `rgba(${b.tint}, ${(0.18 * alpha).toFixed(3)})`);
    grad.addColorStop(0.76, `rgba(218, 146, 86, ${(0.07 * alpha).toFixed(3)})`);
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)');

    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(b.srcX - nx * topHalf, -20 - ny * topHalf);
    ctx.lineTo(b.srcX + nx * topHalf, -20 + ny * topHalf);
    ctx.lineTo(b.targetX + nx * botHalf, h * 0.96 + ny * botHalf);
    ctx.lineTo(b.targetX - nx * botHalf, h * 0.96 - ny * botHalf);
    ctx.closePath();
    ctx.fill();
  }

  ctx.filter = 'none';

  // Convergent center-stage warm spotlight bloom when beams lock together in Act 3
  if (c > 0.08) {
    const centerR = Math.min(w, h) * 0.36;
    const bloom = ctx.createRadialGradient(cx, cy, 8, cx, cy, centerR);
    bloom.addColorStop(0, `rgba(255, 246, 214, ${(0.32 * c * alpha).toFixed(3)})`);
    bloom.addColorStop(0.45, `rgba(236, 176, 88, ${(0.14 * c * alpha).toFixed(3)})`);
    bloom.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = bloom;
    ctx.beginPath();
    ctx.arc(cx, cy, centerR, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

/**
 * Draw the slowly rotating octagonal Globe Theatre "Wooden O" amphitheatre ring framing Act 2.
 */
function drawGlobeWoodenORing(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  rotation: number,
  revealT: number,
  alpha: number
): void {
  if (alpha <= 0.01 || revealT <= 0.01) return;
  const rOut = radius * lerp(0.86, 1.0, easeOutCubic(revealT));
  const rMid = rOut * 0.88;
  const rIn = rOut * 0.76;

  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(rotation);
  ctx.globalAlpha = alpha * revealT;

  // Warm theatre chiaroscuro glow radiating inside the Wooden O
  const bgHalo = ctx.createRadialGradient(0, 0, rIn * 0.12, 0, 0, rOut * 1.15);
  bgHalo.addColorStop(0, 'rgba(138, 28, 48, 0.22)');
  bgHalo.addColorStop(0.58, 'rgba(232, 184, 92, 0.09)');
  bgHalo.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = bgHalo;
  ctx.beginPath();
  ctx.arc(0, 0, rOut * 1.15, 0, Math.PI * 2);
  ctx.fill();

  const traceOctagon = (r: number) => {
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = Math.PI / 8 + (i * Math.PI) / 4;
      const x = Math.cos(a) * r;
      const y = Math.sin(a) * r;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
  };

  // Outer gilded timber octagon
  traceOctagon(rOut);
  ctx.strokeStyle = 'rgba(250, 224, 152, 0.62)';
  ctx.lineWidth = 1.6;
  ctx.stroke();

  // Middle dashed gallery tier
  traceOctagon(rMid);
  ctx.strokeStyle = 'rgba(232, 186, 98, 0.36)';
  ctx.lineWidth = 0.9;
  ctx.setLineDash([5, 5]);
  ctx.stroke();
  ctx.setLineDash([]);

  // Inner yard octagon
  traceOctagon(rIn);
  ctx.strokeStyle = 'rgba(248, 214, 134, 0.44)';
  ctx.lineWidth = 1.15;
  ctx.stroke();

  // 8 radial oak gallery trusses + gilded corner rivets
  for (let i = 0; i < 8; i++) {
    const a = Math.PI / 8 + (i * Math.PI) / 4;
    const cosA = Math.cos(a);
    const sinA = Math.sin(a);
    ctx.strokeStyle = 'rgba(240, 202, 118, 0.42)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(cosA * rIn, sinA * rIn);
    ctx.lineTo(cosA * rOut, sinA * rOut);
    ctx.stroke();

    ctx.fillStyle = '#fff2c9';
    ctx.beginPath();
    ctx.arc(cosA * rOut, sinA * rOut, 2.3, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

/**
 * Act 2 Left Vignette — Crowned Hamlet Skull & Elizabethan Rapier silhouetted against candlelit chiaroscuro.
 */
function drawHamletSkullAndRapier(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number,
  revealT: number,
  alpha: number
): void {
  if (alpha <= 0.01 || revealT <= 0.01) return;
  const t = easeOutCubic(revealT);
  const s = scale * lerp(0.84, 1.0, t);

  ctx.save();
  ctx.translate(x, y);
  ctx.globalAlpha = alpha * t;

  // Warm crimson-amber chiaroscuro cameo backdrop
  const halo = ctx.createRadialGradient(0, 0, s * 0.1, 0, 0, s * 1.18);
  halo.addColorStop(0, 'rgba(255, 224, 152, 0.28)');
  halo.addColorStop(0.5, 'rgba(148, 28, 48, 0.22)');
  halo.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(0, 0, s * 1.18, 0, Math.PI * 2);
  ctx.fill();

  // Diagonal Elizabethan Rapier passing cleanly behind skull
  ctx.save();
  ctx.rotate(-0.62);
  // Tapered golden-silver blade
  const bladeGrad = ctx.createLinearGradient(-s * 1.05, 0, s * 1.05, 0);
  bladeGrad.addColorStop(0, 'rgba(255, 232, 168, 0.3)');
  bladeGrad.addColorStop(0.5, '#fff5d6');
  bladeGrad.addColorStop(1, '#f0c468');
  ctx.strokeStyle = bladeGrad;
  ctx.lineWidth = Math.max(1.6, s * 0.045);
  ctx.beginPath();
  ctx.moveTo(-s * 0.96, 0);
  ctx.lineTo(s * 1.04, 0);
  ctx.stroke();

  // Swept Elizabethan rapier crossguard & basket knuckle-bow
  ctx.strokeStyle = '#fae1a0';
  ctx.lineWidth = Math.max(1.5, s * 0.042);
  ctx.beginPath();
  ctx.moveTo(-s * 0.56, -s * 0.24);
  ctx.quadraticCurveTo(-s * 0.64, 0, -s * 0.56, s * 0.24);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(-s * 0.72, 0, s * 0.16, -Math.PI * 0.45, Math.PI * 0.45);
  ctx.stroke();
  // Pommel orb
  ctx.fillStyle = '#ffebb5';
  ctx.beginPath();
  ctx.arc(-s * 0.98, 0, s * 0.075, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Sculpted Tragic Skull Silhouette (Rembrandt engraving clarity)
  ctx.save();
  ctx.translate(0, s * 0.08);
  const skullGrad = ctx.createRadialGradient(-s * 0.14, -s * 0.24, s * 0.06, 0, 0, s * 0.72);
  skullGrad.addColorStop(0, '#fff7df');
  skullGrad.addColorStop(0.55, '#e8ca8a');
  skullGrad.addColorStop(1, '#855830');

  ctx.fillStyle = skullGrad;
  ctx.strokeStyle = '#fff2cb';
  ctx.lineWidth = Math.max(1.2, s * 0.03);
  ctx.beginPath();
  // Cranium dome & tapered cheekbones down to upper jaw
  ctx.moveTo(-s * 0.4, s * 0.06);
  ctx.bezierCurveTo(-s * 0.54, -s * 0.46, -s * 0.28, -s * 0.62, 0, -s * 0.62);
  ctx.bezierCurveTo(s * 0.28, -s * 0.62, s * 0.54, -s * 0.46, s * 0.4, s * 0.06);
  ctx.quadraticCurveTo(s * 0.42, s * 0.22, s * 0.24, s * 0.28);
  ctx.lineTo(s * 0.22, s * 0.48);
  ctx.quadraticCurveTo(0, s * 0.54, -s * 0.22, s * 0.48);
  ctx.lineTo(-s * 0.24, s * 0.28);
  ctx.quadraticCurveTo(-s * 0.42, s * 0.22, -s * 0.4, s * 0.06);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Hollow tragic eye sockets (deep crimson-obsidian velvet shadow)
  ctx.fillStyle = '#1b0509';
  ctx.beginPath();
  ctx.ellipse(-s * 0.17, -s * 0.04, s * 0.125, s * 0.1, -0.14, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(s * 0.17, -s * 0.04, s * 0.125, s * 0.1, 0.14, 0, Math.PI * 2);
  ctx.fill();

  // Inverted-heart nasal cavity
  ctx.beginPath();
  ctx.moveTo(0, s * 0.06);
  ctx.lineTo(s * 0.065, s * 0.2);
  ctx.lineTo(0, s * 0.17);
  ctx.lineTo(-s * 0.065, s * 0.2);
  ctx.closePath();
  ctx.fill();

  // Refined engraved upper teeth notches
  ctx.strokeStyle = '#2b0b12';
  ctx.lineWidth = Math.max(1, s * 0.024);
  for (let ti = -1.5; ti <= 1.5; ti += 1) {
    const tx = ti * s * 0.095;
    ctx.beginPath();
    ctx.moveTo(tx, s * 0.34);
    ctx.lineTo(tx, s * 0.48);
    ctx.stroke();
  }

  // Ornate Tilted Elizabethan Royal Crown perched on cranium brow
  ctx.save();
  ctx.translate(s * 0.06, -s * 0.54);
  ctx.rotate(0.16);
  ctx.fillStyle = 'rgba(246, 206, 112, 0.92)';
  ctx.strokeStyle = '#fff7da';
  ctx.lineWidth = Math.max(1.2, s * 0.032);
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(-s * 0.3, s * 0.08);
  ctx.lineTo(-s * 0.36, -s * 0.22);
  ctx.lineTo(-s * 0.14, -s * 0.05);
  ctx.lineTo(0, -s * 0.3);
  ctx.lineTo(s * 0.14, -s * 0.05);
  ctx.lineTo(s * 0.36, -s * 0.22);
  ctx.lineTo(s * 0.3, s * 0.08);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // Crown pearls
  for (const [px, py] of [
    [-s * 0.36, -s * 0.25],
    [0, -s * 0.34],
    [s * 0.36, -s * 0.25],
  ]) {
    ctx.fillStyle = '#fffdf0';
    ctx.beginPath();
    ctx.arc(px, py, s * 0.04, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  ctx.restore();
  ctx.restore();
}

/**
 * Act 2 Center Vignette — Star-Crossed Juliet Gothic Balcony Arch under Luminous Crescent Moon.
 */
function drawJulietBalconyArch(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number,
  revealT: number,
  alpha: number
): void {
  if (alpha <= 0.01 || revealT <= 0.01) return;
  const t = easeOutCubic(revealT);
  const s = scale * lerp(0.86, 1.0, t);

  ctx.save();
  ctx.translate(x, y);
  ctx.globalAlpha = alpha * t;

  // Moonlit Veronese indigo-gold chiaroscuro glow behind arch
  const archW = s * 0.96;
  const archH = s * 1.44;
  const archTop = -archH * 0.56;
  const archBot = archH * 0.48;

  const moonGlow = ctx.createRadialGradient(0, archTop + s * 0.42, s * 0.06, 0, 0, s * 1.32);
  moonGlow.addColorStop(0, 'rgba(255, 244, 206, 0.36)');
  moonGlow.addColorStop(0.45, 'rgba(196, 152, 88, 0.16)');
  moonGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = moonGlow;
  ctx.beginPath();
  ctx.arc(0, 0, s * 1.32, 0, Math.PI * 2);
  ctx.fill();

  // Pointed Gothic Veronese arch interior fill (deep velvet night sky)
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(-archW * 0.5, archBot);
  ctx.lineTo(-archW * 0.5, -s * 0.08);
  ctx.quadraticCurveTo(-archW * 0.5, archTop + s * 0.24, 0, archTop);
  ctx.quadraticCurveTo(archW * 0.5, archTop + s * 0.24, archW * 0.5, -s * 0.08);
  ctx.lineTo(archW * 0.5, archBot);
  ctx.closePath();

  const nightGrad = ctx.createLinearGradient(0, archTop, 0, archBot);
  nightGrad.addColorStop(0, 'rgba(28, 16, 36, 0.84)');
  nightGrad.addColorStop(0.55, 'rgba(66, 22, 34, 0.62)');
  nightGrad.addColorStop(1, 'rgba(24, 8, 14, 0.88)');
  ctx.fillStyle = nightGrad;
  ctx.fill();

  // Outer gilded gothic stonework molding
  ctx.strokeStyle = '#fae3a4';
  ctx.lineWidth = Math.max(1.8, s * 0.042);
  ctx.stroke();

  // Inner gothic trefoil arch tracery
  ctx.strokeStyle = 'rgba(246, 212, 132, 0.58)';
  ctx.lineWidth = Math.max(1, s * 0.022);
  ctx.beginPath();
  ctx.moveTo(-archW * 0.42, archBot);
  ctx.lineTo(-archW * 0.42, -s * 0.06);
  ctx.quadraticCurveTo(-archW * 0.42, archTop + s * 0.28, 0, archTop + s * 0.09);
  ctx.quadraticCurveTo(archW * 0.42, archTop + s * 0.28, archW * 0.42, -s * 0.06);
  ctx.lineTo(archW * 0.42, archBot);
  ctx.stroke();

  // Luminous waxing crescent moon nestled inside upper gothic arch
  ctx.save();
  ctx.translate(s * 0.04, archTop + s * 0.42);
  const moonR = s * 0.22;
  ctx.fillStyle = '#fff6d4';
  ctx.shadowColor = 'rgba(255, 232, 162, 0.85)';
  ctx.shadowBlur = 12;
  ctx.beginPath();
  ctx.arc(0, 0, moonR, 0.32 * Math.PI, 1.68 * Math.PI, false);
  ctx.arc(moonR * 0.44, -moonR * 0.06, moonR * 0.8, 1.56 * Math.PI, 0.44 * Math.PI, true);
  ctx.closePath();
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.restore();

  // Twin "star-crossed" 4-point stars glowing beside the crescent moon
  drawFourPointStar(ctx, -s * 0.21, archTop + s * 0.34, s * 0.075, 0.2, '#fff8de', 0.94);
  drawFourPointStar(ctx, s * 0.24, archTop + s * 0.52, s * 0.06, -0.18, '#fae09e', 0.86);

  // Carved Veronese Stone Balcony Rail & Classical Balusters across lower arch
  const railTopY = s * 0.2;
  const railBotY = archBot;
  const balW = archW * 1.18;

  ctx.fillStyle = 'rgba(250, 224, 152, 0.2)';
  ctx.strokeStyle = '#ffebc0';
  ctx.lineWidth = Math.max(1.5, s * 0.034);
  // Top handrail ledge
  ctx.fillRect(-balW * 0.5, railTopY, balW, s * 0.07);
  ctx.strokeRect(-balW * 0.5, railTopY, balW, s * 0.07);
  // Base cornice slab
  ctx.fillRect(-balW * 0.54, railBotY - s * 0.07, balW * 1.08, s * 0.08);
  ctx.strokeRect(-balW * 0.54, railBotY - s * 0.07, balW * 1.08, s * 0.08);

  // 5 slender sculpted balusters
  const balCount = 5;
  for (let i = 0; i < balCount; i++) {
    const bx = lerp(-balW * 0.38, balW * 0.38, i / (balCount - 1));
    ctx.beginPath();
    ctx.moveTo(bx - s * 0.028, railTopY + s * 0.07);
    ctx.quadraticCurveTo(bx - s * 0.055, (railTopY + railBotY) * 0.52, bx - s * 0.032, railBotY - s * 0.07);
    ctx.lineTo(bx + s * 0.032, railBotY - s * 0.07);
    ctx.quadraticCurveTo(bx + s * 0.055, (railTopY + railBotY) * 0.52, bx + s * 0.028, railTopY + s * 0.07);
    ctx.closePath();
    ctx.fillStyle = 'rgba(248, 218, 144, 0.32)';
    ctx.fill();
    ctx.stroke();
  }

  // Delicate climbing ivy vine & rosebud curling up right arch pillar
  ctx.strokeStyle = 'rgba(242, 204, 126, 0.72)';
  ctx.lineWidth = Math.max(1, s * 0.022);
  ctx.beginPath();
  ctx.moveTo(archW * 0.48, railTopY);
  ctx.bezierCurveTo(archW * 0.62, s * 0.02, archW * 0.36, -s * 0.14, archW * 0.46, -s * 0.32);
  ctx.stroke();

  ctx.restore();
  ctx.restore();
}

/**
 * Act 2 Right Vignette — Swirling Tempest Ocean Waves & Floating Sea-Crown.
 */
function drawTempestWavesAndCrown(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number,
  revealT: number,
  elapsed: number,
  alpha: number
): void {
  if (alpha <= 0.01 || revealT <= 0.01) return;
  const t = easeOutCubic(revealT);
  const s = scale * lerp(0.84, 1.0, t);
  const swell = Math.sin(elapsed * 3.1) * s * 0.035;

  ctx.save();
  ctx.translate(x, y);
  ctx.globalAlpha = alpha * t;

  // Dramatic chiaroscuro storm-gold & midnight teal aura
  const stormHalo = ctx.createRadialGradient(0, 0, s * 0.1, 0, 0, s * 1.18);
  stormHalo.addColorStop(0, 'rgba(255, 224, 144, 0.26)');
  stormHalo.addColorStop(0.5, 'rgba(54, 88, 118, 0.24)');
  stormHalo.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = stormHalo;
  ctx.beginPath();
  ctx.arc(0, 0, s * 1.18, 0, Math.PI * 2);
  ctx.fill();

  // Floating golden Royal Crown buoyed atop the tempest crest
  ctx.save();
  ctx.translate(s * 0.02, -s * 0.36 + swell * 0.8);
  ctx.rotate(-0.14 + Math.sin(elapsed * 2.4) * 0.05);
  ctx.fillStyle = 'rgba(248, 212, 122, 0.9)';
  ctx.strokeStyle = '#fff7da';
  ctx.lineWidth = Math.max(1.2, s * 0.03);
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(-s * 0.28, s * 0.12);
  ctx.lineTo(-s * 0.34, -s * 0.18);
  ctx.lineTo(-s * 0.13, -s * 0.02);
  ctx.lineTo(0, -s * 0.26);
  ctx.lineTo(s * 0.13, -s * 0.02);
  ctx.lineTo(s * 0.34, -s * 0.18);
  ctx.lineTo(s * 0.28, s * 0.12);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // Three layered engraving-style swirling Tempest ocean waves with gilded foam spirals
  const drawWaveLayer = (
    yOff: number,
    amp: number,
    phase: number,
    fillStyle: string,
    strokeStyle: string,
    lineW: number
  ) => {
    ctx.beginPath();
    ctx.moveTo(-s * 0.88, yOff + s * 0.22);
    ctx.bezierCurveTo(
      -s * 0.56,
      yOff - amp + phase,
      -s * 0.14,
      yOff - amp * 1.15 - phase,
      s * 0.18,
      yOff - amp * 0.38
    );
    // Curling breaking wave crest
    ctx.bezierCurveTo(
      s * 0.56,
      yOff - amp * 0.95 + phase,
      s * 0.82,
      yOff - amp * 0.22,
      s * 0.56,
      yOff + amp * 0.16
    );
    ctx.bezierCurveTo(
      s * 0.42,
      yOff + amp * 0.26,
      s * 0.34,
      yOff + amp * 0.04,
      s * 0.44,
      yOff - amp * 0.08
    );
    // Return along lower wave trough
    ctx.bezierCurveTo(
      s * 0.72,
      yOff + s * 0.34,
      -s * 0.24,
      yOff + s * 0.48,
      -s * 0.88,
      yOff + s * 0.22
    );
    ctx.closePath();
    ctx.fillStyle = fillStyle;
    ctx.fill();
    ctx.strokeStyle = strokeStyle;
    ctx.lineWidth = lineW;
    ctx.stroke();
  };

  drawWaveLayer(
    s * 0.02,
    s * 0.42,
    swell,
    'rgba(32, 54, 78, 0.58)',
    'rgba(246, 214, 138, 0.72)',
    Math.max(1.2, s * 0.026)
  );
  drawWaveLayer(
    s * 0.18,
    s * 0.34,
    -swell * 0.8,
    'rgba(108, 22, 38, 0.52)',
    'rgba(255, 232, 168, 0.88)',
    Math.max(1.4, s * 0.03)
  );

  // Foreground curling sea-scroll calligraphy lines & wind-blown golden sea spray
  ctx.strokeStyle = '#fff2cb';
  ctx.lineWidth = Math.max(1.3, s * 0.028);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-s * 0.76, s * 0.44);
  ctx.bezierCurveTo(-s * 0.26, s * 0.12 + swell, s * 0.22, s * 0.58 - swell, s * 0.78, s * 0.28);
  ctx.stroke();

  // Delicate storm wind spiral ribbons above waves
  ctx.strokeStyle = 'rgba(250, 226, 158, 0.65)';
  ctx.lineWidth = Math.max(0.9, s * 0.02);
  ctx.beginPath();
  ctx.moveTo(-s * 0.68, -s * 0.16);
  ctx.bezierCurveTo(-s * 0.35, -s * 0.54, s * 0.25, -s * 0.68, s * 0.64, -s * 0.34);
  ctx.stroke();

  // Gilded spray droplets
  for (let i = 0; i < 6; i++) {
    const px = lerp(-s * 0.55, s * 0.65, i / 5);
    const py = -s * 0.18 - Math.sin(i * 1.7 + elapsed * 2.5) * s * 0.22;
    ctx.fillStyle = 'rgba(255, 244, 206, 0.85)';
    ctx.beginPath();
    ctx.arc(px, py, Math.max(1.2, s * 0.028), 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

/**
 * Compute choreographed stage-air spline position for Shakespeare's calligraphic quill in Act 2:
 * Sweeps left (Hamlet) -> center (Juliet balcony) -> right (Tempest) -> gracefully arcs upward!
 */
function sampleQuillPath(
  t: number,
  cx: number,
  cy: number,
  spreadX: number,
  ampY: number
): { x: number; y: number } {
  const u = clamp01(t);
  // Smooth continuous sweeping calligraphic figure across all 3 dramatic vignettes
  const x = lerp(cx - spreadX * 1.18, cx + spreadX * 1.16, easeInOutSine(u));
  const y =
    cy +
    Math.sin(u * Math.PI * 3 - Math.PI * 0.35) * ampY * 0.54 -
    Math.sin(u * Math.PI) * ampY * 0.26;
  return { x, y };
}

/**
 * Draw luminous calligraphic golden ink ribbon + sculpted Elizabethan swan-feather quill.
 */
function drawCalligraphicQuillAndRibbon(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  spreadX: number,
  ampY: number,
  progress: number,
  alpha: number
): void {
  if (alpha <= 0.01 || progress <= 0.01) return;

  const samples = 72;
  const maxIdx = Math.max(2, Math.floor(samples * clamp01(progress)));
  const pts: { x: number; y: number }[] = [];
  for (let i = 0; i <= maxIdx; i++) {
    pts.push(sampleQuillPath((i / samples), cx, cy, spreadX, ampY));
  }

  ctx.save();
  ctx.globalAlpha = alpha;

  // 1. Glowing golden calligraphic ink ribbon trail
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Soft outer golden-ink bloom
  ctx.strokeStyle = 'rgba(246, 198, 102, 0.28)';
  ctx.lineWidth = 10;
  ctx.beginPath();
  pts.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
  ctx.stroke();

  // Crisp calligraphic champagne-gold ink stroke
  const startPt = pts[0];
  const tipPt = pts[pts.length - 1];
  const ribbonGrad = ctx.createLinearGradient(startPt.x, startPt.y, tipPt.x, tipPt.y);
  ribbonGrad.addColorStop(0, 'rgba(232, 182, 86, 0.14)');
  ribbonGrad.addColorStop(0.45, 'rgba(250, 224, 152, 0.84)');
  ribbonGrad.addColorStop(1, 'rgba(255, 252, 238, 0.98)');
  ctx.strokeStyle = ribbonGrad;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  pts.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
  ctx.stroke();

  // Nib ink contact spark
  const nibGlow = ctx.createRadialGradient(tipPt.x, tipPt.y, 0.5, tipPt.x, tipPt.y, 18);
  nibGlow.addColorStop(0, 'rgba(255, 255, 245, 0.96)');
  nibGlow.addColorStop(0.4, 'rgba(250, 214, 126, 0.52)');
  nibGlow.addColorStop(1, 'rgba(250, 214, 126, 0)');
  ctx.fillStyle = nibGlow;
  ctx.beginPath();
  ctx.arc(tipPt.x, tipPt.y, 18, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // 2. Sculpted Elizabethan Feather Quill hovering cleanly at nib point
  const prevPt = pts[Math.max(0, pts.length - 2)];
  const dx = tipPt.x - prevPt.x;
  const dy = tipPt.y - prevPt.y;
  const swayAngle = clamp01((dx + 12) / 24) * 0.24 - 0.12 + dy * 0.004;

  ctx.save();
  ctx.translate(tipPt.x, tipPt.y);
  ctx.rotate(-0.68 + swayAngle);

  // Golden calligraphy nib point touching (0, 0)
  ctx.fillStyle = '#fff5d1';
  ctx.strokeStyle = '#c99332';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(5, -13);
  ctx.lineTo(0, -16);
  ctx.lineTo(-4, -12);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Graceful curved feather rachis (quill shaft)
  ctx.strokeStyle = '#fff8e2';
  ctx.lineWidth = 2.1;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, -12);
  ctx.quadraticCurveTo(8, -54, 24, -104);
  ctx.stroke();

  // Lush white-gold swan feather plume with classic Elizabethan calligraphic barb notches
  const plumeGrad = ctx.createLinearGradient(0, -18, 26, -106);
  plumeGrad.addColorStop(0, 'rgba(250, 232, 178, 0.92)');
  plumeGrad.addColorStop(0.48, 'rgba(255, 250, 236, 0.96)');
  plumeGrad.addColorStop(1, 'rgba(244, 210, 126, 0.85)');

  ctx.fillStyle = plumeGrad;
  ctx.strokeStyle = 'rgba(255, 245, 214, 0.9)';
  ctx.lineWidth = 0.95;
  ctx.beginPath();
  ctx.moveTo(2, -20);
  // Left vane with expressive feather notch
  ctx.bezierCurveTo(-14, -40, -16, -64, -2, -76);
  ctx.lineTo(5, -72);
  ctx.bezierCurveTo(-4, -84, 8, -98, 25, -106);
  // Right vane returning cleanly with subtle barb split
  ctx.bezierCurveTo(32, -88, 30, -68, 20, -56);
  ctx.lineTo(13, -58);
  ctx.bezierCurveTo(22, -44, 14, -28, 2, -20);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Fine feather barb striation lines inside vane
  ctx.strokeStyle = 'rgba(186, 134, 48, 0.42)';
  ctx.lineWidth = 0.7;
  for (let b = 0; b < 6; b++) {
    const f = 0.25 + b * 0.12;
    const rx = lerp(2, 22, f);
    const ry = lerp(-24, -96, f);
    ctx.beginPath();
    ctx.moveTo(rx, ry);
    ctx.lineTo(rx - 9, ry - 6);
    ctx.moveTo(rx, ry);
    ctx.lineTo(rx + 8, ry - 7);
    ctx.stroke();
  }

  ctx.restore();
  ctx.restore();
}

/**
 * Act 3 Ornate Gilded Proscenium Scrollwork & Velvet Drapery Arcs framing the converging UR card frame.
 */
function drawAct3ProsceniumConvergence(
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

  const scrollT = easeOutCubic(smoothstep(0.04, 0.65, act3Progress));
  const spreadScale = lerp(1.18, 1.0, easeInOutSine(convergeProgress));

  ctx.save();
  ctx.globalAlpha = alpha;

  // 1. Ornate Elizabethan Proscenium Arch Canopy curving over card top
  const archW = cardW * 1.24 * spreadScale;
  const archTopY = cy - (cardH * 0.56) * spreadScale;

  ctx.strokeStyle = `rgba(250, 224, 152, ${(0.76 * scrollT).toFixed(3)})`;
  ctx.lineWidth = 1.65;
  ctx.beginPath();
  ctx.moveTo(cx - archW * 0.5, archTopY + 42);
  ctx.quadraticCurveTo(cx, archTopY - 34, cx + archW * 0.5, archTopY + 42);
  ctx.stroke();

  // Inner velvet-crimson drapery swag arcs beneath proscenium arch
  ctx.strokeStyle = `rgba(206, 46, 76, ${(0.72 * scrollT).toFixed(3)})`;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(cx - archW * 0.52, archTopY + 34);
  ctx.quadraticCurveTo(cx - archW * 0.24, archTopY + 58, cx, archTopY + 12);
  ctx.quadraticCurveTo(cx + archW * 0.24, archTopY + 58, cx + archW * 0.52, archTopY + 34);
  ctx.stroke();

  // 2. Symmetrical 4-Corner Gilded Elizabethan Scrollwork Volutes locking onto card corners
  const corners: { x: number; y: number; sx: number; sy: number }[] = [
    { x: rx, y: ry, sx: 1, sy: 1 },
    { x: rx + cardW, y: ry, sx: -1, sy: 1 },
    { x: rx + cardW, y: ry + cardH, sx: -1, sy: -1 },
    { x: rx, y: ry + cardH, sx: 1, sy: -1 },
  ];

  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (const c of corners) {
    const px = cx + (c.x - cx) * spreadScale;
    const py = cy + (c.y - cy) * spreadScale;
    ctx.save();
    ctx.translate(px, py);
    ctx.scale(c.sx, c.sy);
    ctx.strokeStyle = `rgba(252, 228, 162, ${(0.88 * scrollT).toFixed(3)})`;
    ctx.lineWidth = 1.6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-6, 36 * scrollT);
    ctx.lineTo(-6, -6);
    ctx.lineTo(36 * scrollT, -6);
    ctx.stroke();

    // Inner Baroque scroll volute
    ctx.strokeStyle = `rgba(232, 86, 108, ${(0.74 * scrollT).toFixed(3)})`;
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.moveTo(0, 26 * scrollT);
    ctx.bezierCurveTo(0, 8, 8, 0, 26 * scrollT, 0);
    ctx.stroke();

    // Corner star spark
    drawFourPointStar(ctx, -4, -4, 6.5 * scrollT, 0.2, '#fff5d4', 0.9 * scrollT);
    ctx.restore();
  }
  ctx.restore();

  // 3. Converging Elizabethan Gold & Royal Crimson UR Card Frame Silhouette
  drawConvergingCardFrame(
    ctx,
    w,
    cx,
    cy,
    convergeProgress,
    '#fae6b0',
    '#c92e4a',
    '#e8b954'
  );

  ctx.restore();
}

/**
 * Exclusive 4-Act Flagship Cinematic for William Shakespeare (UR · 威廉·莎士比亚 · 世界即舞台)
 *
 * Wall-clock synced timeline (~8.05s) + clamped deltaTime physics:
 * - Act 1: Heavy fluted crimson velvet curtains part -> candlelit golden footlights & twin crossed spotlights
 * - Act 2: Luminous calligraphic feather quill draws golden ink ribbons conjuring Hamlet skull & rapier,
 *          Juliet moonlit gothic balcony arch, and Tempest ocean waves & crown inside the rotating "Wooden O"
 * - Act 3: Twin spotlights converge cleanly at center with gilded Elizabethan proscenium scrollwork & velvet drapery
 * - Act 4 -> Triumph: Warm footlight-gold dawn -> weighted 3D Shakespeare UR card -> settling stage dust & rAF stop
 */
export const ShakespeareRevealStage: React.FC<RevealStageProps> = ({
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
  const [beat, setBeat] = useState<ShakespeareBeat>(reducedMotion ? 'act1' : 'extract');
  const [heroFlipped, setHeroFlipped] = useState(false);
  const [cardVisible, setCardVisible] = useState(false);
  const [headerVisible, setHeaderVisible] = useState(false);
  const [controlsReady, setControlsReady] = useState(false);
  const [epigraphMode, setEpigraphMode] = useState<'none' | 'curtain' | 'stage'>('none');
  const [darknessLevel, setDarknessLevel] = useState(0);
  const [dawnRadius, setDawnRadius] = useState(0);
  const [climaxBloom, setClimaxBloom] = useState(0);
  const [act2MarginaliaAlpha, setAct2MarginaliaAlpha] = useState(0);
  const [cinematicRafActive, setCinematicRafActive] = useState(true);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const cameraContainerRef = useRef<HTMLDivElement>(null);
  const cameraRef = useRef(new CameraRig());
  const dustRef = useRef<TheatreDust[]>([]);
  const motesRef = useRef<StageMote[]>([]);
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
    setEpigraphMode('stage');
    setCardVisible(true);
    setHeaderVisible(true);
    setControlsReady(true);
    setCinematicRafActive(false);
    if (!triumphNotifiedRef.current) {
      triumphNotifiedRef.current = true;
      onReachedTriumphRef.current();
    }
  }, []);

  // Reduced-motion poetic cross-dissolve mode (~2.2s, zero rapid motion or flashing)
  useEffect(() => {
    if (!reducedMotion) return;
    skippedRef.current = false;
    triumphNotifiedRef.current = false;
    setHeroFlipped(false);
    setCinematicRafActive(false);
    setBeat('act1');
    setDarknessLevel(0.95);
    setDawnRadius(0);
    setEpigraphMode('curtain');
    setCardVisible(false);
    setHeaderVisible(false);
    setControlsReady(false);
    soundEngine.playUrThemeCue('shakespeare', 'act1');

    const t1 = window.setTimeout(() => {
      if (skippedRef.current) return;
      setBeat('act2');
      setAct2MarginaliaAlpha(0.86);
      soundEngine.playUrThemeCue('shakespeare', 'act2');
    }, 750);

    const t2 = window.setTimeout(() => {
      if (skippedRef.current) return;
      setBeat('act4');
      setAct2MarginaliaAlpha(0);
      setDarknessLevel(0);
      setDawnRadius(1);
      setEpigraphMode('stage');
      setCardVisible(true);
      setHeaderVisible(true);
      soundEngine.playUrThemeCue('shakespeare', 'act4');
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

  // Full continuous 4-Act wall-clock synced timeline + clamped dt physics engine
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
    // Seed floating velvet-gold theatre dust dancing inside stage spotlights
    const dust: TheatreDust[] = [];
    for (let i = 0; i < 48; i++) {
      dust.push({
        x: Math.random() * initSize.w,
        y: Math.random() * initSize.h,
        vx: (Math.random() - 0.5) * 11,
        vy: -5 - Math.random() * 9,
        size: 0.9 + Math.random() * 1.9,
        alpha: 0.16 + Math.random() * 0.4,
        phase: Math.random() * Math.PI * 2,
      });
    }
    dustRef.current = dust;

    const spawnCurtainCallMotes = (cx: number, cy: number) => {
      const palette = ['#fff5d6', '#fae09b', '#e5b54c', '#d94862', '#ffebc2'];
      const motes: StageMote[] = [];
      for (let i = 0; i < 58; i++) {
        const ang = (Math.PI * 2 * i) / 58 + (Math.random() - 0.5) * 0.16;
        const speed = 105 + Math.random() * 300;
        motes.push({
          x: cx + (Math.random() - 0.5) * 24,
          y: cy + (Math.random() - 0.5) * 24,
          vx: Math.cos(ang) * speed,
          vy: Math.sin(ang) * speed - 26,
          size: 2.6 + Math.random() * 3.8,
          color: palette[i % palette.length],
          age: 0,
          maxAge: 1.5 + Math.random() * 1.05,
          rot: Math.random() * Math.PI * 2,
          rotVel: (Math.random() - 0.5) * 4.2,
          kind: i % 3 === 0 ? 'petal' : 'star',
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

      // ===== 1. KEYFRAME AUDIO & STATE TRIGGERS =====
      if (!fired.extract) {
        fired.extract = true;
        soundEngine.playCardExtractSlide();
        camera.setTarget(1.0, 0, 0);
      }
      if (!fired.breach && elapsed >= T_BREACH) {
        fired.breach = true;
        setBeat('breach');
        soundEngine.playUrThemeCue('shakespeare', 'breach');
        camera.triggerImpulse(2.6);
        camera.setTarget(1.03, 0, 0);
      }
      if (!fired.act1 && elapsed >= T_ACT1) {
        fired.act1 = true;
        setBeat('act1');
        setEpigraphMode('curtain');
        soundEngine.playUrThemeCue('shakespeare', 'act1');
        camera.setTarget(1.055, 0, 6);
      }
      if (!fired.act2 && elapsed >= T_ACT2) {
        fired.act2 = true;
        setBeat('act2');
        soundEngine.playUrThemeCue('shakespeare', 'act2');
        camera.triggerImpulse(2.0);
        camera.setTarget(1.01, 0, 0);
      }
      if (!fired.act3 && elapsed >= T_ACT3) {
        fired.act3 = true;
        setBeat('act3');
        setEpigraphMode('none');
        soundEngine.playUrThemeCue('shakespeare', 'act3');
        camera.setTarget(1.042, 0, 0);
      }
      if (!fired.act4 && elapsed >= T_ACT4) {
        fired.act4 = true;
        setBeat('act4');
        setEpigraphMode('stage');
        soundEngine.playUrThemeCue('shakespeare', 'act4');
        camera.triggerImpulse(3.0);
        camera.setTarget(1.024, 0, 0);
        spawnCurtainCallMotes(cx, cy);
      }
      if (!fired.cardEmerge && elapsed >= T_CARD_EMERGE) {
        fired.cardEmerge = true;
        setCardVisible(true);
        camera.setTarget(1.0, 0, 0);
      }
      if (!fired.headerReveal && elapsed >= T_CARD_EMERGE + 0.7) {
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

      // ===== 3. DEEP VELVET CRIMSON DARKNESS -> WARM FOOTLIGHT GOLD DAWN =====
      const darkIn = smoothstep(T_BREACH + 0.08, T_ACT1 + 0.14, elapsed);
      const darkOut = 1 - smoothstep(T_ACT4 + 0.08, T_ACT4 + 1.18, elapsed);
      const nextDark = Number((darkIn * darkOut).toFixed(2));
      if (Math.abs(nextDark - lastDarkness) >= 0.02) {
        lastDarkness = nextDark;
        setDarknessLevel(nextDark);
      }

      const nextDawn = Number(smoothstep(T_ACT4, T_ACT4 + 1.14, elapsed).toFixed(2));
      if (Math.abs(nextDawn - lastDawn) >= 0.02) {
        lastDawn = nextDawn;
        setDawnRadius(nextDawn);
      }

      let nextBloom = 0;
      if (elapsed >= T_ACT4 - 0.12 && elapsed <= T_ACT4 + 1.4) {
        const rise = smoothstep(T_ACT4 - 0.12, T_ACT4 + 0.22, elapsed);
        const fall = 1 - smoothstep(T_ACT4 + 0.34, T_ACT4 + 1.4, elapsed);
        nextBloom = Number((rise * fall * 0.88).toFixed(2));
      }
      if (Math.abs(nextBloom - lastBloom) >= 0.02) {
        lastBloom = nextBloom;
        setClimaxBloom(nextBloom);
      }

      const mIn = smoothstep(T_ACT2 + 0.2, T_ACT2 + 0.7, elapsed);
      const mOut = 1 - smoothstep(T_ACT3 - 0.24, T_ACT3 + 0.2, elapsed);
      const nextMarg = Number((mIn * mOut).toFixed(2));
      if (Math.abs(nextMarg - lastMarginalia) >= 0.02) {
        lastMarginalia = nextMarg;
        setAct2MarginaliaAlpha(nextMarg);
      }

      // ===== 4. CONTINUOUS HIGH-DPI STAGE COMPOSITION =====
      ctx.clearRect(0, 0, w, h);

      // Persistent velvet theatre spotlights & warm candle footlights across Acts 1–3
      const stageAlpha =
        smoothstep(T_ACT1 - 0.12, T_ACT1 + 0.2, elapsed) *
        (1 - smoothstep(T_ACT4 - 0.06, T_CARD_EMERGE + 0.18, elapsed));

      const curtainOpen = smoothstep(T_ACT1 + 0.14, T_ACT2 - 0.12, elapsed);
      const act3Converge = smoothstep(T_ACT3, T_ACT4 - 0.06, elapsed);

      // Twin crossed volumetric stage spotlights (sweep together to center in Act 3)
      if (stageAlpha > 0.01) {
        const spotAlpha = smoothstep(0.18, 0.72, curtainOpen) * stageAlpha;
        drawCrossedStageSpotlights(ctx, w, h, cx, cy, act3Converge, spotAlpha);

        // Floating golden velvet stage dust dancing in the spotlights
        ctx.save();
        for (const d of dustRef.current) {
          d.x += (d.vx + Math.sin(elapsed * 0.85 + d.phase) * 4.5) * dt;
          d.y += d.vy * dt;
          if (d.y < 10) {
            d.y = h - 14;
            d.x = Math.random() * w;
          }
          if (d.x < 0) d.x = w;
          if (d.x > w) d.x = 0;
          const tw = 0.6 + 0.4 * Math.sin(elapsed * 2.4 + d.phase);
          const a = d.alpha * tw * spotAlpha;
          if (a <= 0.01) continue;
          ctx.fillStyle = `rgba(255, 236, 178, ${a.toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(d.x, d.y, d.size, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      // --- ACT 2: WOODEN O RING, CALLIGRAPHIC FEATHER QUILL & 3 ICONIC DRAMATIC SILHOUETTES ---
      if (elapsed >= T_ACT2 - 0.18 && elapsed <= T_ACT3 + 0.42) {
        const a2In = smoothstep(T_ACT2 - 0.16, T_ACT2 + 0.22, elapsed);
        const a2Out = 1 - smoothstep(T_ACT3 - 0.08, T_ACT3 + 0.36, elapsed);
        const act2Alpha = a2In * a2Out;
        const tAct2 = clamp01((elapsed - T_ACT2) / (T_ACT3 - T_ACT2));

        // 2A. Rotating Globe "Wooden O" octagonal theatre amphitheatre ring
        const woodenORadius = Math.min(248, Math.max(124, unit * 0.34));
        const ringReveal = smoothstep(0.0, 0.32, tAct2);
        drawGlobeWoodenORing(
          ctx,
          cx,
          cy,
          woodenORadius,
          (elapsed - T_ACT2) * 0.16,
          ringReveal,
          act2Alpha * 0.92
        );

        // Responsive positioning for the three dramatic silhouettes inside the Wooden O
        const isCompact = w < 600;
        const spreadX = isCompact ? Math.min(w * 0.29, 126) : Math.min(w * 0.26, 224);
        const vignetteScale = isCompact
          ? Math.max(38, Math.min(54, unit * 0.11))
          : Math.max(54, Math.min(76, unit * 0.118));

        // Each iconic silhouette materializes cleanly as the golden quill sweeps across its position!
        const hamletReveal = smoothstep(0.08, 0.36, tAct2);
        const julietReveal = smoothstep(0.32, 0.62, tAct2);
        const tempestReveal = smoothstep(0.56, 0.86, tAct2);

        drawHamletSkullAndRapier(
          ctx,
          cx - spreadX,
          cy + (isCompact ? 18 : 6),
          vignetteScale,
          hamletReveal,
          act2Alpha
        );

        drawJulietBalconyArch(
          ctx,
          cx,
          cy - (isCompact ? 16 : 6),
          vignetteScale * 1.06,
          julietReveal,
          act2Alpha
        );

        drawTempestWavesAndCrown(
          ctx,
          cx + spreadX,
          cy + (isCompact ? 18 : 6),
          vignetteScale,
          tempestReveal,
          elapsed,
          act2Alpha
        );

        // Luminous Elizabethan feather quill gliding across stage air with golden calligraphic ink trail
        const quillProgress = smoothstep(0.02, 0.92, tAct2);
        const quillOut = 1 - smoothstep(0.86, 1.0, tAct2);
        drawCalligraphicQuillAndRibbon(
          ctx,
          cx,
          cy,
          spreadX,
          Math.min(110, h * 0.15),
          quillProgress,
          act2Alpha * quillOut
        );
      }

      // --- ACT 3: GILDED PROSCENIUM SCROLLWORK, DRAPERY ARCS & CONVERGING UR CARD FRAME ---
      if (elapsed >= T_ACT3 - 0.14 && elapsed <= T_CARD_EMERGE + 0.24) {
        const a3In = smoothstep(T_ACT3 - 0.12, T_ACT3 + 0.22, elapsed);
        const a3Out = 1 - smoothstep(T_ACT4 - 0.04, T_CARD_EMERGE + 0.18, elapsed);
        const act3Alpha = a3In * a3Out;
        const act3Progress = clamp01((elapsed - T_ACT3) / (T_ACT4 - T_ACT3));
        const frameConverge = smoothstep(T_ACT4 - 0.74, T_ACT4, elapsed);

        drawAct3ProsceniumConvergence(
          ctx,
          w,
          cx,
          cy,
          act3Progress,
          frameConverge,
          act3Alpha
        );
      }

      // --- ACT 1–3 PERSISTENT CRIMSON VELVET CURTAINS (PART IN ACT 1, FRAME OUTER EDGES IN ACTS 2–3) ---
      if (stageAlpha > 0.01) {
        const curtainAlpha =
          smoothstep(T_ACT1 - 0.12, T_ACT1 + 0.14, elapsed) *
          (1 - smoothstep(T_ACT4 - 0.08, T_ACT4 + 0.34, elapsed));
        drawVelvetTheatreCurtains(ctx, w, h, curtainOpen, elapsed, curtainAlpha);

        // Warm golden candlelit footlights glowing along bottom stage apron
        const footlightIntensity = smoothstep(0.08, 0.62, curtainOpen);
        drawCandlelitFootlights(ctx, w, h, footlightIntensity, elapsed, stageAlpha);
      }

      // --- ACT 4 & TRIUMPH: GOLDEN STAGE-DUST & VELVET PETAL MOTES SETTLING ---
      let motesStillAlive = false;
      if (elapsed >= T_ACT4 && motesRef.current.length > 0) {
        const alive: StageMote[] = [];
        const drag = Math.exp(-dt * 2.55);
        for (const m of motesRef.current) {
          m.age += dt;
          if (m.age >= m.maxAge) continue;
          m.vx *= drag;
          m.vy = m.vy * drag + 38 * dt;
          m.x += m.vx * dt;
          m.y += m.vy * dt;
          m.rot += m.rotVel * dt;

          const life = 1 - m.age / m.maxAge;
          const alpha = Math.pow(life, 1.35) * 0.88;
          if (m.kind === 'petal') {
            ctx.save();
            ctx.translate(m.x, m.y);
            ctx.rotate(m.rot);
            ctx.scale(1, Math.cos(m.age * 4.8));
            ctx.globalAlpha = alpha;
            ctx.fillStyle = m.color;
            ctx.beginPath();
            ctx.ellipse(0, 0, m.size * 0.72, m.size * 0.36, 0, 0, Math.PI * 2);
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

      // Stop rAF completely after Triumph settles for 0% idle canvas CPU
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
      data-testid="shakespeare-reveal-stage"
      data-reveal-beat={beat}
      data-cinematic-raf={cinematicRafActive ? 'true' : 'false'}
      className={
        isFullCinemaDark
          ? 'fixed inset-0 z-50 pt-16 light-museum-table overflow-hidden flex flex-col items-center justify-center'
          : 'relative flex-1 w-full min-h-[calc(100vh-4rem)] overflow-hidden flex flex-col items-center justify-center'
      }
    >
      {/* ================= DEEP VELVET CRIMSON -> WARM ELIZABETHAN FOOTLIGHT GOLD DAWN ================= */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          opacity: darknessLevel,
          background:
            dawnRadius > 0.01
              ? `radial-gradient(circle at 50% 48%, rgba(255, 245, 214, 0) ${(dawnRadius * 48).toFixed(1)}%, rgba(36, 8, 15, 0.92) ${(dawnRadius * 74 + 18).toFixed(1)}%, #140609 100%)`
              : 'radial-gradient(ellipse 74% 64% at 50% 48%, #280a11 0%, #140609 52%, #080204 100%)',
        }}
      />

      {/* Quiet Warm Curtain-Call Footlight Gold Halo behind settled card */}
      <div
        className="absolute inset-0 pointer-events-none transition-opacity duration-700"
        style={{
          opacity: cardVisible ? (beat === 'triumph' ? 0.58 : 0.86) : 0,
          background:
            'radial-gradient(circle 460px at 50% 48%, rgba(255, 244, 212, 0.76) 0%, rgba(232, 186, 98, 0.22) 42%, rgba(154, 34, 56, 0.08) 66%, transparent 80%)',
        }}
      />

      {/* Back-Stage Golden Curtain-Call Climax Bloom (behind card so portrait stays razor-crisp) */}
      {climaxBloom > 0.01 && (
        <div
          className="absolute inset-0 pointer-events-none z-10"
          style={{
            opacity: climaxBloom,
            background:
              'radial-gradient(circle 540px at 50% 48%, rgba(255, 251, 232, 0.96) 0%, rgba(248, 208, 118, 0.54) 42%, rgba(196, 54, 78, 0.18) 72%, transparent 100%)',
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

        {/* PHASE 0: PHYSICAL CARD EXTRACTION & ROYAL VELVET CRIMSON-GOLD UR BREACH */}
        {showExtractionCard && !reducedMotion && (
          <UrExtractionOverlay
            pack={pack}
            totalCards={totalCards}
            runId={runId}
            isBreached={isBreached}
            breachAccentHex="#fae09b"
            breachGlowRgba="rgba(186, 40, 68, 0.62)"
            breachLabel="✦ 检测到环球剧场共鸣 · UR 档案苏醒"
          />
        )}

        {/* ACT 2 ARCHIVAL MARGINALIA OVERLAY (SUBTLE ELIZABETHAN GOLD INK) */}
        {act2MarginaliaAlpha > 0.01 && (
          <div
            className="absolute inset-0 pointer-events-none z-20 flex items-center justify-center"
            style={{ opacity: act2MarginaliaAlpha }}
            aria-hidden="true"
          >
            <div className="relative w-full max-w-4xl h-[440px] px-6">
              <div className="hidden sm:block absolute top-10 left-6 sm:left-12">
                <div className="font-mono-archival text-[11px] sm:text-xs tracking-[0.22em] text-[#fae3a4]/88">
                  FIRST FOLIO · 1623
                </div>
                <div className="font-editorial italic text-xs sm:text-sm tracking-[0.14em] text-[#f2c2cc]/78 mt-1">
                  To be, or not to be · Act III, Sc. I
                </div>
              </div>

              <div className="absolute top-10 right-6 sm:right-12 text-right">
                <div className="font-editorial italic text-sm sm:text-lg tracking-[0.14em] text-[#fff2cb]/94">
                  ALL THE WORLD&apos;S A STAGE
                </div>
                <div className="font-mono-archival text-[10.5px] sm:text-xs tracking-[0.18em] text-[#ebd088]/82 mt-1">
                  THE GLOBE · LONDON
                </div>
              </div>

              <div className="hidden sm:block absolute bottom-16 left-12">
                <div className="font-mono-archival text-xs tracking-[0.2em] text-[#f2d68d]/76">
                  ABAB · CDCD · EFEF · GG · SONNETS
                </div>
              </div>

              <div className="hidden sm:block absolute bottom-16 right-12 text-right">
                <div className="font-editorial italic text-xs tracking-[0.18em] text-[#f5d892]/78">
                  HAMLET · ROMEO &amp; JULIET · THE TEMPEST
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ACT 4 & QUIET MUSEUM APPRECIATION: WEIGHTED 3D SHAKESPEARE UR CARD */}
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
            epigraph="“世界是一个舞台，所有男男女女皆在其中演绎永恒。”"
            inspectionHint="拖动倾斜细赏天鹅绒绯红鎏金倒角与倾角显现的环球剧场「木质O形」及十四行诗隐藏烫金 · 点击或横滑翻看背面档案"
            themeAccentColor="#8c1d31"
            onViewAllResults={onViewAllResults}
            onDrawAgain={onDrawAgain}
          />
        )}
      </div>

      {/* ================= EDITORIAL SUBTITLE LAYER ================= */}
      {epigraphMode === 'curtain' && !cardVisible && (
        <div
          data-testid="shakespeare-act-subtitle"
          className="absolute bottom-12 sm:bottom-16 inset-x-4 z-30 flex flex-col items-center text-center pointer-events-none"
        >
          <p className="font-editorial italic text-base sm:text-xl tracking-[0.22em] text-[#fae8bc]/94 drop-shadow-[0_2px_16px_rgba(20,6,9,0.92)] transition-opacity duration-700">
            “大幕将启，烛火微明，人间悲欢尽在一方木质剧场……”
          </p>
        </div>
      )}

      {epigraphMode === 'stage' && !headerVisible && (
        <div
          data-testid="shakespeare-dawn-epigraph"
          className="absolute bottom-12 sm:bottom-16 inset-x-4 z-30 flex flex-col items-center text-center pointer-events-none"
        >
          <p className="ur-banner-reveal font-editorial italic text-base sm:text-xl tracking-[0.2em] text-[#7c1b2d] drop-shadow-[0_2px_18px_rgba(255,248,224,0.96)]">
            “世界是一个舞台，所有男男女女皆在其中演绎永恒。”
          </p>
        </div>
      )}

      {/* ================= SKIP CINEMATIC BUTTON ================= */}
      {showSkip && <UrSkipButton darknessLevel={darknessLevel} onSkip={jumpToQuietTriumph} />}
    </div>
  );
};
