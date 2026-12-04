import React, { useCallback, useEffect, useRef, useState } from 'react';
import { soundEngine } from '../../engine/soundEngine';
import { CameraRig } from '../cameraRig';
import type { RevealStageProps } from '../types';
import {
  clamp01,
  drawConvergingCardFrame,
  easeOutCubic,
  lerp,
  smoothstep,
  syncHighDpiCanvas,
  UrExtractionOverlay,
  UrSkipButton,
  UrTriumphView,
} from './shared/UrCinematicShell';

type ConfuciusBeat = 'extract' | 'breach' | 'act1' | 'act2' | 'act3' | 'act4' | 'triumph';

// Seamless 4-Act wall-clock timeline (~7.95s total, synchronized with urSoundThemes['confucius'])
const T_BREACH = 0.76;
const T_ACT1 = 1.42; // 韦编三绝：水墨晕染 + 竹简舒展与韦编金芒
const T_ACT2 = 2.95; // 礼乐鸣钟：双层战国青铜编钟五音连击 + 声波云纹涟漪
const T_ACT3 = 4.70; // 杏坛春风：杏花瓣飘舞 + 回纹朱印汇聚为典藏卡框
const T_ACT4 = 6.20; // 斯文在兹：暖宣纸与朱砂破晓展开 + 铭文先现
const T_CARD_EMERGE = 6.40; // 3D 孔子 UR 卡牌庄严浮现
const T_HEADER_REVEAL = 7.12; // 博物馆标题栏柔和浮现
const T_TRIUMPH = 7.95; // 归于静谧博物馆鉴赏，停止 rAF

// Exact pentatonic bell strike offsets in Act 2 (locked to urSoundThemes['confucius'].act2: i * 0.20s)
const BIANZHONG_STRIKE_SCHEDULE: ReadonlyArray<{
  offset: number;
  tier: 'lower' | 'upper';
  index: number;
  noteLabel: string;
}> = [
  { offset: 0.0, tier: 'lower', index: 0, noteLabel: '宫' },
  { offset: 0.2, tier: 'lower', index: 1, noteLabel: '商' },
  { offset: 0.4, tier: 'lower', index: 2, noteLabel: '角' },
  { offset: 0.6, tier: 'lower', index: 3, noteLabel: '徵' },
  { offset: 0.8, tier: 'lower', index: 4, noteLabel: '羽' },
  { offset: 1.0, tier: 'upper', index: 1, noteLabel: '清宫' },
  { offset: 1.2, tier: 'upper', index: 3, noteLabel: '清角' },
  { offset: 1.4, tier: 'upper', index: 5, noteLabel: '清徵' },
];

interface InkPlume {
  nx: number;
  ny: number;
  baseR: number;
  driftX: number;
  driftY: number;
  phase: number;
  tint: 'ink' | 'celadon' | 'gold';
}

interface LanternMote {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  phase: number;
  alpha: number;
}

interface ApricotPetal {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  rot: number;
  vRot: number;
  flutterPhase: number;
  flutterSpeed: number;
  isBlossom: boolean;
  tone: 'blush' | 'ivory' | 'gold';
  life: number;
  maxLife: number;
}

function seedInkPlumes(): InkPlume[] {
  return [
    { nx: 0.5, ny: 0.48, baseR: 0.34, driftX: -8, driftY: -4, phase: 0.2, tint: 'ink' },
    { nx: 0.32, ny: 0.42, baseR: 0.28, driftX: -18, driftY: 6, phase: 1.4, tint: 'celadon' },
    { nx: 0.68, ny: 0.54, baseR: 0.3, driftX: 16, driftY: -8, phase: 2.6, tint: 'celadon' },
    { nx: 0.42, ny: 0.62, baseR: 0.25, driftX: -12, driftY: 10, phase: 3.9, tint: 'ink' },
    { nx: 0.6, ny: 0.36, baseR: 0.24, driftX: 14, driftY: -10, phase: 5.1, tint: 'gold' },
    { nx: 0.22, ny: 0.58, baseR: 0.22, driftX: -20, driftY: 4, phase: 0.9, tint: 'ink' },
    { nx: 0.78, ny: 0.44, baseR: 0.22, driftX: 20, driftY: -5, phase: 4.3, tint: 'ink' },
  ];
}

function seedLanternMotes(w: number, h: number, count: number): LanternMote[] {
  const out: LanternMote[] = [];
  for (let i = 0; i < count; i++) {
    out.push({
      x: Math.random() * w,
      y: Math.random() * h,
      vx: (Math.random() - 0.5) * 10,
      vy: -6 - Math.random() * 14,
      r: 0.9 + Math.random() * 1.9,
      phase: Math.random() * Math.PI * 2,
      alpha: 0.25 + Math.random() * 0.55,
    });
  }
  return out;
}

function seedSpringPetals(w: number, h: number, count: number): ApricotPetal[] {
  const tones: ApricotPetal['tone'][] = ['blush', 'ivory', 'blush', 'gold'];
  const out: ApricotPetal[] = [];
  for (let i = 0; i < count; i++) {
    out.push({
      x: Math.random() * w * 1.15 - w * 0.15,
      y: Math.random() * h * 1.1 - h * 0.15,
      vx: 42 + Math.random() * 58,
      vy: 14 + Math.random() * 28,
      size: 4.5 + Math.random() * 5.8,
      rot: Math.random() * Math.PI * 2,
      vRot: (Math.random() - 0.5) * 2.4,
      flutterPhase: Math.random() * Math.PI * 2,
      flutterSpeed: 2.2 + Math.random() * 2.2,
      isBlossom: i % 6 === 0,
      tone: tones[i % tones.length],
      life: 0,
      maxLife: 10,
    });
  }
  return out;
}

function spawnTriumphPetals(cx: number, cy: number, w: number, h: number): ApricotPetal[] {
  const tones: ApricotPetal['tone'][] = ['blush', 'gold', 'ivory', 'blush'];
  const out: ApricotPetal[] = [];
  const spread = Math.min(w, h) * 0.42;
  for (let i = 0; i < 30; i++) {
    const ang = (i / 30) * Math.PI * 2 + (Math.random() - 0.5) * 0.35;
    const dist = 48 + Math.random() * spread * 0.72;
    out.push({
      x: cx + Math.cos(ang) * dist,
      y: cy + Math.sin(ang) * dist * 0.8 - 22,
      vx: Math.cos(ang) * (24 + Math.random() * 34) + 14,
      vy: Math.sin(ang) * (16 + Math.random() * 22) + 18,
      size: 4 + Math.random() * 4.6,
      rot: Math.random() * Math.PI * 2,
      vRot: (Math.random() - 0.5) * 2.1,
      flutterPhase: Math.random() * Math.PI * 2,
      flutterSpeed: 2.0 + Math.random() * 2.0,
      isBlossom: i % 7 === 0,
      tone: tones[i % tones.length],
      life: 0,
      maxLife: 1.7 + Math.random() * 1.15,
    });
  }
  return out;
}

/** Draw a soft, gallery-painted Xingtan apricot petal or 5-petal blossom */
function drawApricotPetalShape(
  ctx: CanvasRenderingContext2D,
  p: ApricotPetal,
  alpha: number
): void {
  if (alpha <= 0.01) return;
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(p.rot);
  const scaleY = 0.65 + 0.35 * Math.abs(Math.cos(p.flutterPhase));
  ctx.scale(1, scaleY);
  ctx.globalAlpha = alpha;

  const fillCol =
    p.tone === 'blush'
      ? '#f8cec2'
      : p.tone === 'gold'
        ? '#f5df9c'
        : '#fff7ee';
  const edgeCol =
    p.tone === 'blush'
      ? '#e29886'
      : p.tone === 'gold'
        ? '#d8b460'
        : '#ecd9be';

  if (p.isBlossom) {
    const s = p.size * 0.72;
    for (let k = 0; k < 5; k++) {
      ctx.save();
      ctx.rotate((k * Math.PI * 2) / 5);
      ctx.beginPath();
      ctx.ellipse(0, -s * 0.78, s * 0.44, s * 0.66, 0, 0, Math.PI * 2);
      ctx.fillStyle = fillCol;
      ctx.fill();
      ctx.strokeStyle = edgeCol;
      ctx.lineWidth = 0.55;
      ctx.stroke();
      ctx.restore();
    }
    ctx.beginPath();
    ctx.arc(0, 0, s * 0.28, 0, Math.PI * 2);
    ctx.fillStyle = '#f2c968';
    ctx.fill();
  } else {
    const s = p.size;
    ctx.beginPath();
    ctx.moveTo(0, -s * 0.85);
    ctx.bezierCurveTo(s * 0.72, -s * 0.4, s * 0.66, s * 0.55, 0, s * 0.88);
    ctx.bezierCurveTo(-s * 0.66, s * 0.55, -s * 0.72, -s * 0.4, 0, -s * 0.85);
    ctx.closePath();
    ctx.fillStyle = fillCol;
    ctx.fill();
    ctx.strokeStyle = edgeCol;
    ctx.lineWidth = 0.6;
    ctx.stroke();
  }

  ctx.restore();
}

/**
 * ACT 1 — 韦编三绝:
 * Candlelit ink-wash (水墨) mist blooms across Song-charcoal void while antique bamboo slips (竹简)
 * unroll gracefully horizontally with woven silk cords (编绳) catching warm lantern-gold rim light.
 */
function drawAct1InkAndBambooScroll(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  cx: number,
  cy: number,
  act1Progress: number,
  elapsed: number,
  alpha: number,
  plumes: InkPlume[]
): void {
  if (alpha <= 0.01) return;
  const unit = Math.min(w, h);

  ctx.save();
  ctx.globalAlpha = alpha;

  // 1. Soft candlelit lantern ambiance at center
  const lantern = ctx.createRadialGradient(cx, cy - unit * 0.06, 12, cx, cy, unit * 0.62);
  lantern.addColorStop(0, 'rgba(246, 214, 142, 0.22)');
  lantern.addColorStop(0.36, 'rgba(112, 146, 122, 0.13)');
  lantern.addColorStop(0.74, 'rgba(28, 42, 34, 0.08)');
  lantern.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = lantern;
  ctx.fillRect(0, 0, w, h);

  // 2. Organic Song-style ink-wash (水墨) mist blooms
  const bloomGrow = easeOutCubic(clamp01(act1Progress * 1.15));
  for (let i = 0; i < plumes.length; i++) {
    const pl = plumes[i];
    const px = pl.nx * w + pl.driftX * bloomGrow + Math.sin(elapsed * 0.7 + pl.phase) * 8;
    const py = pl.ny * h + pl.driftY * bloomGrow + Math.cos(elapsed * 0.55 + pl.phase) * 6;
    const r = unit * pl.baseR * (0.45 + 0.72 * bloomGrow);

    const g = ctx.createRadialGradient(px, py, r * 0.08, px, py, r);
    if (pl.tint === 'celadon') {
      g.addColorStop(0, 'rgba(62, 92, 76, 0.34)');
      g.addColorStop(0.55, 'rgba(34, 54, 44, 0.18)');
      g.addColorStop(1, 'rgba(11, 14, 13, 0)');
    } else if (pl.tint === 'gold') {
      g.addColorStop(0, 'rgba(218, 184, 108, 0.18)');
      g.addColorStop(0.5, 'rgba(128, 106, 62, 0.09)');
      g.addColorStop(1, 'rgba(11, 14, 13, 0)');
    } else {
      g.addColorStop(0, 'rgba(24, 34, 30, 0.5)');
      g.addColorStop(0.6, 'rgba(15, 22, 19, 0.24)');
      g.addColorStop(1, 'rgba(11, 14, 13, 0)');
    }
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(px, py, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Delicate ink-wash distant mountain horizon curve (subtle Song landscape silhouette)
  const ridgeAlpha = smoothstep(0.1, 0.55, act1Progress) * 0.32;
  if (ridgeAlpha > 0.01) {
    ctx.save();
    ctx.globalAlpha = alpha * ridgeAlpha;
    ctx.beginPath();
    ctx.moveTo(0, h * 0.78);
    ctx.bezierCurveTo(w * 0.2, h * 0.68, w * 0.36, h * 0.76, w * 0.52, h * 0.67);
    ctx.bezierCurveTo(w * 0.7, h * 0.59, w * 0.84, h * 0.72, w, h * 0.66);
    ctx.lineTo(w, h);
    ctx.lineTo(0, h);
    ctx.closePath();
    const mGrad = ctx.createLinearGradient(0, h * 0.6, 0, h);
    mGrad.addColorStop(0, 'rgba(72, 96, 82, 0.24)');
    mGrad.addColorStop(1, 'rgba(9, 12, 11, 0.05)');
    ctx.fillStyle = mGrad;
    ctx.fill();
    ctx.restore();
  }

  // 3. Unrolling Antique Bamboo Slips (竹简与韦编)
  const unroll = easeOutCubic(clamp01((act1Progress - 0.05) / 0.82));
  const slipCount = w < 520 ? 11 : 17;
  const halfCount = Math.floor(slipCount / 2);
  const slipW = Math.min(24, Math.max(15, w * 0.024));
  const slipGap = Math.max(3, slipW * 0.22);
  const slipH = Math.min(248, Math.max(158, h * 0.35));
  const fullPitch = slipW + slipGap;

  // Guqin glint wave sweeping left-to-right across the bamboo slips
  const glintCenter = -halfCount + smoothstep(0.18, 0.92, act1Progress) * (slipCount + 2);

  // Draw woven horizontal binding cords (三道韦编) first behind/through slats
  const visibleHalfSpan = Math.max(0.4, halfCount * unroll);
  const cordSpanX = visibleHalfSpan * fullPitch + slipW * 0.5;
  const cordOffsetsY = [-slipH * 0.33, 0, slipH * 0.33];

  ctx.save();
  for (let c = 0; c < cordOffsetsY.length; c++) {
    const cyCord = cy + cordOffsetsY[c];
    const cordGrad = ctx.createLinearGradient(cx - cordSpanX, cyCord, cx + cordSpanX, cyCord);
    cordGrad.addColorStop(0, 'rgba(218, 178, 102, 0.15)');
    cordGrad.addColorStop(0.5, 'rgba(246, 214, 140, 0.72)');
    cordGrad.addColorStop(1, 'rgba(218, 178, 102, 0.15)');
    ctx.strokeStyle = cordGrad;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(cx - cordSpanX, cyCord - 1.5);
    ctx.lineTo(cx + cordSpanX, cyCord - 1.5);
    ctx.moveTo(cx - cordSpanX, cyCord + 1.5);
    ctx.lineTo(cx + cordSpanX, cyCord + 1.5);
    ctx.stroke();
  }
  ctx.restore();

  // Draw individual bamboo slats unfurling symmetrically from center
  for (let i = -halfCount; i <= halfCount; i++) {
    const distNorm = Math.abs(i) / Math.max(1, halfCount);
    const slatReveal = smoothstep(distNorm * 0.72, distNorm * 0.72 + 0.26, unroll);
    if (slatReveal <= 0.01) continue;

    // Gentle perspective arc as outer slips uncurl from the scroll
    const sx = cx + i * fullPitch * unroll;
    const perspScale = 0.86 + 0.14 * (1 - distNorm * 0.45) * slatReveal;
    const curW = slipW * (0.42 + 0.58 * slatReveal);
    const curH = slipH * perspScale;
    const x0 = sx - curW * 0.5;
    const y0 = cy - curH * 0.5 + distNorm * distNorm * 10;

    // Warm lantern-gold sweep intensity on this slip
    const glint = Math.exp(-Math.pow((i - glintCenter) * 0.55, 2));

    ctx.save();
    ctx.globalAlpha = alpha * slatReveal;

    // Antique smoked-bamboo wood grain gradient
    const bGrad = ctx.createLinearGradient(x0, y0, x0 + curW, y0 + curH);
    bGrad.addColorStop(0, '#493c26');
    bGrad.addColorStop(0.28, '#6e5834');
    bGrad.addColorStop(0.62, '#544328');
    bGrad.addColorStop(1, '#2b2316');
    ctx.fillStyle = bGrad;
    ctx.beginPath();
    ctx.roundRect(x0, y0, curW, curH, 2.2);
    ctx.fill();

    // Warm lantern-gold specular bevel along top & left edge
    ctx.strokeStyle = `rgba(248, 224, 158, ${(0.28 + glint * 0.62).toFixed(3)})`;
    ctx.lineWidth = 0.9 + glint * 0.7;
    ctx.stroke();

    // Subtle vertical ink-calligraphy brush strokes engraved along each slip
    const glyphRows = 7;
    ctx.strokeStyle = `rgba(242, 218, 156, ${(0.18 + glint * 0.42).toFixed(3)})`;
    ctx.lineWidth = 1.1;
    ctx.lineCap = 'round';
    for (let gIdx = 0; gIdx < glyphRows; gIdx++) {
      const gy = y0 + curH * 0.14 + (gIdx / (glyphRows - 1)) * curH * 0.72;
      // Skip directly over binding cords
      if (Math.abs(gy - cy) < 10 || Math.abs(gy - (cy - slipH * 0.33)) < 10 || Math.abs(gy - (cy + slipH * 0.33)) < 10) {
        continue;
      }
      const seed = Math.sin((i + 13) * 19.3 + gIdx * 7.7);
      const gw = curW * (0.24 + Math.abs(seed) * 0.2);
      ctx.beginPath();
      ctx.moveTo(sx - gw, gy - 2);
      ctx.lineTo(sx + gw, gy - 1 + seed * 1.5);
      ctx.moveTo(sx, gy - 4);
      ctx.lineTo(sx + seed * 1.6, gy + 4);
      ctx.stroke();
    }

    // Silk-cord crossover knot loops on each slat
    for (let c = 0; c < cordOffsetsY.length; c++) {
      const ky = cy + cordOffsetsY[c] + distNorm * distNorm * 10;
      ctx.strokeStyle = `rgba(255, 232, 168, ${(0.55 + glint * 0.38).toFixed(3)})`;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(x0 - 1, ky - 2.5);
      ctx.lineTo(x0 + curW + 1, ky + 2.5);
      ctx.moveTo(x0 - 1, ky + 2.5);
      ctx.lineTo(x0 + curW + 1, ky - 2.5);
      ctx.stroke();
    }

    ctx.restore();
  }

  ctx.restore();
}

/**
 * Draw a single Warring-States Bronze Bianzhong (甬钟) bell with authentic He-wa almond silhouette,
 * raised Mei nipple bosses, verdigris-bronze sheen, harmonic swing vibration & golden strike bloom.
 */
function drawSingleBronzeBell(
  ctx: CanvasRenderingContext2D,
  anchorX: number,
  anchorY: number,
  bellW: number,
  bellH: number,
  swayRad: number,
  strikeGlow: number,
  alpha: number
): void {
  if (alpha <= 0.01) return;

  ctx.save();
  ctx.translate(anchorX, anchorY);
  ctx.rotate(swayRad);
  ctx.globalAlpha = alpha;

  const stemH = bellH * 0.24;
  const topHalfW = bellW * 0.35;
  const botHalfW = bellW * 0.5;
  const bodyTopY = stemH;
  const bodyBotY = stemH + bellH;
  const archDepth = bellH * 0.14;

  // Golden acoustic aura when struck
  if (strikeGlow > 0.02) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const g = ctx.createRadialGradient(0, bodyTopY + bellH * 0.62, 2, 0, bodyTopY + bellH * 0.62, bellH * 1.25);
    g.addColorStop(0, `rgba(255, 240, 184, ${(0.75 * strikeGlow).toFixed(3)})`);
    g.addColorStop(0.45, `rgba(232, 188, 92, ${(0.32 * strikeGlow).toFixed(3)})`);
    g.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, bodyTopY + bellH * 0.62, bellH * 1.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Hanging hook & Yong (甬) cylindrical stem
  ctx.strokeStyle = '#ebd394';
  ctx.lineWidth = Math.max(1.1, bellW * 0.045);
  ctx.beginPath();
  ctx.arc(0, 2.5, Math.max(2.5, bellW * 0.09), 0, Math.PI * 2);
  ctx.stroke();

  const stemGrad = ctx.createLinearGradient(-bellW * 0.1, 0, bellW * 0.1, 0);
  stemGrad.addColorStop(0, '#2a3d31');
  stemGrad.addColorStop(0.5, '#c7b072');
  stemGrad.addColorStop(1, '#1e2c24');
  ctx.fillStyle = stemGrad;
  ctx.fillRect(-bellW * 0.09, 3, bellW * 0.18, stemH - 2);

  // Bell body (He-wa bronze silhouette with crescent Yu mouth)
  ctx.beginPath();
  ctx.moveTo(-topHalfW, bodyTopY);
  ctx.lineTo(topHalfW, bodyTopY);
  ctx.lineTo(botHalfW, bodyBotY);
  ctx.quadraticCurveTo(0, bodyBotY - archDepth, -botHalfW, bodyBotY);
  ctx.closePath();

  const bodyGrad = ctx.createLinearGradient(-botHalfW, bodyTopY, botHalfW, bodyBotY);
  if (strikeGlow > 0.1) {
    bodyGrad.addColorStop(0, '#364d3e');
    bodyGrad.addColorStop(0.32, '#d8be74');
    bodyGrad.addColorStop(0.55, '#fff0be');
    bodyGrad.addColorStop(0.82, '#5c7a64');
    bodyGrad.addColorStop(1, '#1c2b22');
  } else {
    bodyGrad.addColorStop(0, '#24362c');
    bodyGrad.addColorStop(0.35, '#5a7863');
    bodyGrad.addColorStop(0.58, '#b89f5c');
    bodyGrad.addColorStop(0.84, '#395242');
    bodyGrad.addColorStop(1, '#152019');
  }
  ctx.fillStyle = bodyGrad;
  ctx.fill();

  // Crisp antique gold rim bevel
  ctx.strokeStyle = `rgba(246, 224, 158, ${(0.58 + strikeGlow * 0.42).toFixed(3)})`;
  ctx.lineWidth = Math.max(1.0, bellW * 0.036);
  ctx.stroke();

  // Central Zheng (钲) vertical plaque + Mei (枚) raised bronze nipple studs
  ctx.strokeStyle = 'rgba(242, 218, 152, 0.45)';
  ctx.lineWidth = 0.75;
  ctx.strokeRect(-topHalfW * 0.28, bodyTopY + bellH * 0.08, topHalfW * 0.56, bellH * 0.48);

  const studR = Math.max(1.0, bellW * 0.034);
  ctx.fillStyle = `rgba(252, 232, 174, ${(0.62 + strikeGlow * 0.36).toFixed(3)})`;
  for (let row = 0; row < 3; row++) {
    const sy = bodyTopY + bellH * (0.18 + row * 0.14);
    for (const side of [-1, 1]) {
      for (let col = 0; col < 3; col++) {
        const sx = side * (topHalfW * 0.42 + col * topHalfW * 0.2);
        ctx.beginPath();
        ctx.arc(sx, sy, studR, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  // Gu (鼓) striking target ornament at lower center
  ctx.beginPath();
  ctx.arc(0, bodyBotY - archDepth * 1.15, Math.max(1.6, bellW * 0.065), 0, Math.PI * 2);
  ctx.fillStyle = `rgba(255, 244, 204, ${(0.48 + strikeGlow * 0.52).toFixed(3)})`;
  ctx.fill();

  ctx.restore();
}

/**
 * ACT 2 — 礼乐鸣钟:
 * Two-tier Warring-States Bronze Bianzhong chime rack materializing in crisp architectural perspective,
 * with synchronized pentatonic mallet strikes emitting luminous golden acoustic standing-wave ripples
 * that harmonize into cloud-scroll Liyu patterns.
 */
function drawAct2BianzhongScene(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  cx: number,
  cy: number,
  act2Time: number,
  alpha: number
): void {
  if (alpha <= 0.01) return;
  const unit = Math.min(w, h);
  const rackW = Math.min(w * 0.72, Math.max(270, unit * 0.78));
  const rackH = Math.min(h * 0.48, Math.max(210, unit * 0.48));
  const leftX = cx - rackW * 0.5;
  const rightX = cx + rackW * 0.5;
  const upperBeamY = cy - rackH * 0.42;
  const lowerBeamY = cy - rackH * 0.05;
  const baseY = cy + rackH * 0.54;

  const rackReveal = easeOutCubic(clamp01((act2Time + 0.12) / 0.48));

  ctx.save();
  ctx.globalAlpha = alpha;

  // 1. Concentric Golden Acoustic Standing-Wave Ripples + Cloud-Scroll Liyu Harmonics (drawn behind rack)
  for (let s = 0; s < BIANZHONG_STRIKE_SCHEDULE.length; s++) {
    const strike = BIANZHONG_STRIKE_SCHEDULE[s];
    const age = act2Time - strike.offset;
    if (age < 0 || age > 1.85) continue;

    // Locate struck bell's Gu strike center
    let bx: number;
    let by: number;
    if (strike.tier === 'lower') {
      const t = (strike.index + 0.5) / 5;
      bx = lerp(leftX + rackW * 0.13, rightX - rackW * 0.13, t);
      const bellH = lerp(rackH * 0.42, rackH * 0.28, strike.index / 4);
      by = lowerBeamY + bellH * 0.85;
    } else {
      const t = (strike.index + 0.5) / 7;
      bx = lerp(leftX + rackW * 0.12, rightX - rackW * 0.12, t);
      by = upperBeamY + rackH * 0.2;
    }

    const waveFade = Math.exp(-age * 1.45) * smoothstep(0, 0.05, age);

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    // 3 concentric modulated standing-wave rings per strike
    for (let ring = 0; ring < 3; ring++) {
      const rAge = age - ring * 0.075;
      if (rAge <= 0) continue;
      const baseR = 14 + rAge * unit * 0.36;
      const ringAlpha = waveFade * (0.68 - ring * 0.18);
      if (ringAlpha <= 0.01) continue;

      const lobes = 6 + (s % 3) * 2; // harmonious pentatonic interference symmetry
      const amp = Math.min(10, baseR * 0.055) * (1 - ring * 0.22);

      ctx.strokeStyle =
        ring === 0
          ? `rgba(255, 236, 174, ${(ringAlpha * 0.92).toFixed(3)})`
          : ring === 1
            ? `rgba(182, 218, 192, ${(ringAlpha * 0.62).toFixed(3)})`
            : `rgba(236, 198, 114, ${(ringAlpha * 0.42).toFixed(3)})`;
      ctx.lineWidth = ring === 0 ? 1.8 : 1.05;

      ctx.beginPath();
      const segs = 72;
      for (let k = 0; k <= segs; k++) {
        const theta = (k / segs) * Math.PI * 2;
        const rMod = baseR + Math.sin(theta * lobes + rAge * 2.4 + s) * amp;
        const px = bx + Math.cos(theta) * rMod;
        const py = by + Math.sin(theta) * rMod * 0.86;
        if (k === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.stroke();
    }

    // Harmonizing cloud-scroll standing wave arc bridging left-to-right across the void
    if (age < 1.1) {
      const arcAlpha = waveFade * 0.36;
      ctx.strokeStyle = `rgba(246, 220, 148, ${arcAlpha.toFixed(3)})`;
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      const span = rackW * (0.45 + age * 0.45);
      for (let x = -span * 0.5; x <= span * 0.5; x += 8) {
        const nx = x / (span * 0.5);
        const env = Math.cos(nx * Math.PI * 0.5);
        const wy = by + Math.sin(nx * Math.PI * 4 + age * 7 + s) * 14 * env;
        if (x === -span * 0.5) ctx.moveTo(cx + x, wy);
        else ctx.lineTo(cx + x, wy);
      }
      ctx.stroke();
    }

    ctx.restore();
  }

  // 2. Two-Tier Carved Bronze & Lacquer Chime Rack Architecture (簨虡)
  ctx.save();
  ctx.globalAlpha = alpha * rackReveal;

  // Subtle floor reflection line beneath pedestals
  const floorGrad = ctx.createLinearGradient(leftX - 30, baseY, rightX + 30, baseY);
  floorGrad.addColorStop(0, 'rgba(226, 198, 128, 0)');
  floorGrad.addColorStop(0.5, 'rgba(226, 198, 128, 0.32)');
  floorGrad.addColorStop(1, 'rgba(226, 198, 128, 0)');
  ctx.strokeStyle = floorGrad;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(leftX - 36, baseY);
  ctx.lineTo(rightX + 36, baseY);
  ctx.stroke();

  // Left & Right carved pillars (虡) + bronze pedestal feet
  const pillarXs = [leftX + rackW * 0.06, rightX - rackW * 0.06];
  const pillarW = Math.max(6, rackW * 0.017);
  for (const px of pillarXs) {
    const pGrad = ctx.createLinearGradient(px - pillarW, upperBeamY, px + pillarW, baseY);
    pGrad.addColorStop(0, '#465e4e');
    pGrad.addColorStop(0.5, '#b69754');
    pGrad.addColorStop(1, '#26342b');
    ctx.fillStyle = pGrad;
    ctx.fillRect(px - pillarW * 0.5, upperBeamY - 12, pillarW, baseY - upperBeamY + 12);

    // Sculpted pedestal base
    ctx.beginPath();
    ctx.moveTo(px - pillarW * 2.4, baseY);
    ctx.lineTo(px - pillarW * 1.4, baseY - 12);
    ctx.lineTo(px + pillarW * 1.4, baseY - 12);
    ctx.lineTo(px + pillarW * 2.4, baseY);
    ctx.closePath();
    ctx.fillStyle = '#3a4f41';
    ctx.fill();
    ctx.strokeStyle = 'rgba(244, 218, 148, 0.68)';
    ctx.lineWidth = 1;
    ctx.stroke();
  }

  // Upper & Lower ornate crossbeams (簨) with dragon-cloud scroll terminals
  const beamH = Math.max(6, rackH * 0.032);
  for (const by of [upperBeamY, lowerBeamY]) {
    const bGrad = ctx.createLinearGradient(leftX, by, rightX, by);
    bGrad.addColorStop(0, '#304437');
    bGrad.addColorStop(0.25, '#c7a95f');
    bGrad.addColorStop(0.5, '#f2dfa8');
    bGrad.addColorStop(0.75, '#c7a95f');
    bGrad.addColorStop(1, '#304437');
    ctx.fillStyle = bGrad;
    ctx.beginPath();
    ctx.roundRect(leftX, by - beamH * 0.5, rackW, beamH, 3);
    ctx.fill();

    // Upturned cloud-dragon finials at both beam ends
    ctx.strokeStyle = 'rgba(248, 228, 168, 0.84)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(leftX + 2, by);
    ctx.bezierCurveTo(leftX - 16, by - 2, leftX - 20, by - 14, leftX - 8, by - 14);
    ctx.moveTo(rightX - 2, by);
    ctx.bezierCurveTo(rightX + 16, by - 2, rightX + 20, by - 14, rightX + 8, by - 14);
    ctx.stroke();
  }
  ctx.restore();

  // Helper to compute vibration sway & strike glow for a specific bell
  const getBellStrikeState = (tier: 'lower' | 'upper', index: number) => {
    let glow = 0;
    let sway = 0;
    for (let s = 0; s < BIANZHONG_STRIKE_SCHEDULE.length; s++) {
      const st = BIANZHONG_STRIKE_SCHEDULE[s];
      if (st.tier !== tier || st.index !== index) continue;
      const age = act2Time - st.offset;
      if (age >= 0 && age < 1.5) {
        glow = Math.max(glow, Math.exp(-age * 2.4));
        sway += Math.sin(age * 22) * Math.exp(-age * 4.2) * 0.11;
      }
    }
    return { glow, sway };
  };

  // 3. Upper Tier: 7 Smaller High-Pitched Bronze Chime Bells
  const upperCount = 7;
  for (let i = 0; i < upperCount; i++) {
    const t = (i + 0.5) / upperCount;
    const bx = lerp(leftX + rackW * 0.12, rightX - rackW * 0.12, t);
    const bellH = lerp(rackH * 0.21, rackH * 0.15, i / (upperCount - 1));
    const bellW = bellH * 0.64;
    const { glow, sway } = getBellStrikeState('upper', i);
    const dropReveal = smoothstep(i * 0.04, 0.25 + i * 0.04, rackReveal);
    drawSingleBronzeBell(
      ctx,
      bx,
      upperBeamY + beamH * 0.4,
      bellW,
      bellH,
      sway,
      glow,
      alpha * dropReveal * 0.92
    );
  }

  // 4. Lower Tier: 5 Hero Pentatonic Ceremonial Bells (宫 · 商 · 角 · 徵 · 羽)
  const lowerCount = 5;
  for (let i = 0; i < lowerCount; i++) {
    const t = (i + 0.5) / lowerCount;
    const bx = lerp(leftX + rackW * 0.13, rightX - rackW * 0.13, t);
    const bellH = lerp(rackH * 0.42, rackH * 0.28, i / (lowerCount - 1));
    const bellW = bellH * 0.66;
    const { glow, sway } = getBellStrikeState('lower', i);
    const dropReveal = smoothstep(0.06 + i * 0.05, 0.34 + i * 0.05, rackReveal);
    // Slight ceremonial resting angle (-0.055 rad) + harmonic strike sway
    drawSingleBronzeBell(
      ctx,
      bx,
      lowerBeamY + beamH * 0.4,
      bellW,
      bellH,
      -0.055 + sway,
      glow,
      alpha * dropReveal
    );
  }

  // 5. Golden Lacquer Mallet Glint sweeping into each struck bell right on beat!
  for (let s = 0; s < BIANZHONG_STRIKE_SCHEDULE.length; s++) {
    const st = BIANZHONG_STRIKE_SCHEDULE[s];
    const age = act2Time - st.offset;
    if (age < -0.14 || age > 0.22) continue;

    let bx: number;
    let by: number;
    if (st.tier === 'lower') {
      const t = (st.index + 0.5) / 5;
      bx = lerp(leftX + rackW * 0.13, rightX - rackW * 0.13, t);
      const bellH = lerp(rackH * 0.42, rackH * 0.28, st.index / 4);
      by = lowerBeamY + bellH * 0.88;
    } else {
      const t = (st.index + 0.5) / 7;
      bx = lerp(leftX + rackW * 0.12, rightX - rackW * 0.12, t);
      by = upperBeamY + rackH * 0.2;
    }

    const swingDist = age < 0 ? Math.abs(age / 0.14) * 38 : (age / 0.22) * 26;
    const malletAlpha = age < 0 ? 1 - Math.abs(age / 0.14) * 0.6 : 1 - age / 0.22;

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = alpha * clamp01(malletAlpha);

    // Sweeping golden lacquer mallet rod approaching the Gu strike point
    const tipX = bx + swingDist * 0.55;
    const tipY = by + swingDist * 0.72;
    const tailX = tipX + 34;
    const tailY = tipY + 26;
    const mGrad = ctx.createLinearGradient(tipX, tipY, tailX, tailY);
    mGrad.addColorStop(0, 'rgba(255, 246, 206, 0.95)');
    mGrad.addColorStop(0.55, 'rgba(226, 178, 86, 0.65)');
    mGrad.addColorStop(1, 'rgba(186, 118, 48, 0)');
    ctx.strokeStyle = mGrad;
    ctx.lineWidth = 3.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(tipX, tipY);
    ctx.lineTo(tailX, tailY);
    ctx.stroke();

    // Crisp impact glint star right at strike instant (age in -0.02..0.14)
    if (age >= -0.02 && age <= 0.14) {
      const flash = 1 - Math.abs(age - 0.02) / 0.12;
      const starR = 16 * clamp01(flash);
      const sg = ctx.createRadialGradient(bx, by, 0.5, bx, by, starR * 1.4);
      sg.addColorStop(0, 'rgba(255, 253, 236, 0.98)');
      sg.addColorStop(0.4, 'rgba(248, 214, 122, 0.62)');
      sg.addColorStop(1, 'rgba(248, 214, 122, 0)');
      ctx.fillStyle = sg;
      ctx.beginPath();
      ctx.arc(bx, by, starR * 1.4, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  ctx.restore();
}

/**
 * ACT 3 — 杏坛春风:
 * Glowing jade-bronze acoustic rings weave with Huiwen corner brackets, drifting Xingtan apricot
 * blossoms, and a ceremonial vermilion seal pulse into the converging UR card silhouette.
 */
function drawAct3XingtanConvergence(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  cx: number,
  cy: number,
  act3Progress: number,
  convergeProgress: number,
  elapsed: number,
  alpha: number
): void {
  if (alpha <= 0.01) return;
  const unit = Math.min(w, h);
  const cardW = Math.min(340, w * 0.62);
  const cardH = cardW * 1.45;
  const rx = cx - cardW / 2;
  const ry = cy - cardH / 2;

  ctx.save();
  ctx.globalAlpha = alpha;

  // 1. Resonant Jade Bi & Cloud-Scroll Acoustic Rings rotating serenely around center
  const ringScale = 1 - convergeProgress * 0.24;
  const outerR = unit * 0.36 * ringScale;
  const innerR = unit * 0.24 * ringScale;

  ctx.save();
  ctx.translate(cx, cy);
  ctx.globalCompositeOperation = 'lighter';

  // Soft celadon-gold ambient halo
  const halo = ctx.createRadialGradient(0, 0, innerR * 0.2, 0, 0, outerR * 1.35);
  halo.addColorStop(0, 'rgba(246, 224, 158, 0.14)');
  halo.addColorStop(0.5, 'rgba(130, 174, 146, 0.12)');
  halo.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(0, 0, outerR * 1.35, 0, Math.PI * 2);
  ctx.fill();

  // Concentric Jade Bi harmonic circles
  const ringAlpha = (1 - convergeProgress * 0.55) * smoothstep(0, 0.28, act3Progress);
  ctx.strokeStyle = `rgba(245, 222, 152, ${(0.56 * ringAlpha).toFixed(3)})`;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(0, 0, outerR, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = `rgba(164, 206, 178, ${(0.48 * ringAlpha).toFixed(3)})`;
  ctx.lineWidth = 1;
  ctx.setLineDash([5, 7]);
  ctx.beginPath();
  ctx.arc(0, 0, innerR, elapsed * 0.4, elapsed * 0.4 + Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  // 8 rotating Ruyi cloud-scroll radial petals along the Jade Bi ring
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + elapsed * 0.28;
    const gx = Math.cos(a) * ((outerR + innerR) * 0.5);
    const gy = Math.sin(a) * ((outerR + innerR) * 0.5);
    ctx.save();
    ctx.translate(gx, gy);
    ctx.rotate(a + Math.PI * 0.5);
    ctx.strokeStyle = `rgba(248, 228, 170, ${(0.45 * ringAlpha).toFixed(3)})`;
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.arc(-5, 0, 5, Math.PI * 0.2, Math.PI * 1.5);
    ctx.arc(5, 0, 5, Math.PI * 1.5, Math.PI * 0.8);
    ctx.stroke();
    ctx.restore();
  }
  ctx.restore();

  // 2. Traditional Huiwen (回纹) Corner Brackets gliding inward to lock onto the card frame
  if (convergeProgress > 0.04) {
    const lockT = easeOutCubic(convergeProgress);
    const spread = (1 - lockT) * 44;
    const cornerLen = 34;

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = `rgba(246, 226, 164, ${(0.92 * lockT).toFixed(3)})`;
    ctx.lineWidth = 2.0;

    const corners: Array<{ x: number; y: number; sx: number; sy: number }> = [
      { x: rx - spread, y: ry - spread, sx: 1, sy: 1 },
      { x: rx + cardW + spread, y: ry - spread, sx: -1, sy: 1 },
      { x: rx - spread, y: ry + cardH + spread, sx: 1, sy: -1 },
      { x: rx + cardW + spread, y: ry + cardH + spread, sx: -1, sy: -1 },
    ];

    for (const c of corners) {
      ctx.save();
      ctx.translate(c.x, c.y);
      ctx.scale(c.sx, c.sy);
      ctx.beginPath();
      ctx.moveTo(0, cornerLen);
      ctx.lineTo(0, 0);
      ctx.lineTo(cornerLen, 0);
      ctx.moveTo(7, cornerLen - 8);
      ctx.lineTo(7, 7);
      ctx.lineTo(cornerLen - 8, 7);
      ctx.lineTo(cornerLen - 8, 14);
      ctx.lineTo(14, 14);
      ctx.lineTo(14, cornerLen - 14);
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
  }

  // 3. Ceremonial Vermilion Cinnabar Seal Flash (`至圣先师` red glow pulse at lower-right card margin)
  if (convergeProgress > 0.32) {
    const sealRise = smoothstep(0.32, 0.56, convergeProgress);
    const sealSettle = 1 - smoothstep(0.76, 1.0, convergeProgress) * 0.45;
    const sealAlpha = sealRise * sealSettle;
    const sealX = rx + cardW - 36;
    const sealY = ry + cardH * 0.62;
    const sealSize = 26 * (1.25 - 0.25 * sealRise);

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const sg = ctx.createRadialGradient(sealX, sealY, 2, sealX, sealY, 64);
    sg.addColorStop(0, `rgba(236, 78, 56, ${(0.72 * sealAlpha).toFixed(3)})`);
    sg.addColorStop(0.45, `rgba(214, 62, 44, ${(0.28 * sealAlpha).toFixed(3)})`);
    sg.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = sg;
    ctx.beginPath();
    ctx.arc(sealX, sealY, 64, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = `rgba(255, 134, 110, ${(0.95 * sealAlpha).toFixed(3)})`;
    ctx.lineWidth = 1.8;
    ctx.strokeRect(sealX - sealSize * 0.5, sealY - sealSize * 0.5, sealSize, sealSize);
    ctx.strokeStyle = `rgba(255, 232, 206, ${(0.82 * sealAlpha).toFixed(3)})`;
    ctx.lineWidth = 0.85;
    ctx.strokeRect(
      sealX - sealSize * 0.36,
      sealY - sealSize * 0.36,
      sealSize * 0.72,
      sealSize * 0.72
    );
    ctx.restore();
  }

  // 4. Shared converging UR card frame silhouette in celadon-jade, antique gold & warm cinnabar
  drawConvergingCardFrame(
    ctx,
    w,
    cx,
    cy,
    convergeProgress,
    'rgba(162, 208, 178, 0.92)',
    'rgba(248, 224, 148, 0.94)',
    'rgba(224, 96, 72, 0.86)'
  );

  ctx.restore();
}

/**
 * Exclusive 4-Act Flagship Cinematic for Confucius (UR · 孔子 · 礼乐千秋)
 *
 * Wall-clock synced timeline (~7.95s) + deltaTime physics integration:
 * - Song-Ink Charcoal (#0b0e0d) Acts 1–3 -> Warm Antique Xuan Silk & Cinnabar Dawn Act 4
 * - Full-bleed viewport takeover during dark cinema acts; settles quietly with rAF stopped at triumph
 */
export const ConfuciusRevealStage: React.FC<RevealStageProps> = ({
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
  const [beat, setBeat] = useState<ConfuciusBeat>(reducedMotion ? 'act1' : 'extract');
  const [heroFlipped, setHeroFlipped] = useState(false);
  const [cardVisible, setCardVisible] = useState(false);
  const [headerVisible, setHeaderVisible] = useState(false);
  const [controlsReady, setControlsReady] = useState(false);
  const [epigraphMode, setEpigraphMode] = useState<'none' | 'darkness' | 'light'>('none');
  const [darknessLevel, setDarknessLevel] = useState(0);
  const [dawnRadius, setDawnRadius] = useState(0);
  const [climaxBloom, setClimaxBloom] = useState(0);
  const [act2CalligraphyAlpha, setAct2CalligraphyAlpha] = useState(0);
  const [cinematicRafActive, setCinematicRafActive] = useState(!reducedMotion);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const cameraContainerRef = useRef<HTMLDivElement>(null);
  const cameraRef = useRef(new CameraRig());
  const rafIdRef = useRef<number>(0);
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
      cameraContainerRef.current.style.transform = '';
    }
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (canvas && ctx) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
    setBeat('triumph');
    setDarknessLevel(0);
    setDawnRadius(1);
    setClimaxBloom(0);
    setAct2CalligraphyAlpha(0);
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
    setAct2CalligraphyAlpha(0);
    setEpigraphMode('darkness');
    setCardVisible(false);
    setHeaderVisible(false);
    setControlsReady(false);
    soundEngine.playUrThemeCue('confucius', 'act1');

    const t1 = window.setTimeout(() => {
      if (skippedRef.current) return;
      setBeat('act2');
      setAct2CalligraphyAlpha(0.86);
      soundEngine.playUrThemeCue('confucius', 'act2');
    }, 750);

    const t2 = window.setTimeout(() => {
      if (skippedRef.current) return;
      setBeat('act4');
      setAct2CalligraphyAlpha(0);
      setDarknessLevel(0);
      setDawnRadius(1);
      setEpigraphMode('light');
      setCardVisible(true);
      setHeaderVisible(true);
      soundEngine.playUrThemeCue('confucius', 'act4');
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
    setAct2CalligraphyAlpha(0);
    setCinematicRafActive(true);

    const camera = cameraRef.current;
    camera.reset();

    const initSize = syncHighDpiCanvas(canvas, ctx);
    const inkPlumes = seedInkPlumes();
    const lanternMotes = seedLanternMotes(initSize.w, initSize.h, 38);
    const springPetals = seedSpringPetals(initSize.w, initSize.h, 42);
    let triumphPetals: ApricotPetal[] = [];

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
    let lastCalligraphy = -1;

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
        soundEngine.playUrThemeCue('confucius', 'breach');
        camera.triggerImpulse(2.4);
        camera.setTarget(1.03, 0, 0);
      }
      if (!fired.act1 && elapsed >= T_ACT1) {
        fired.act1 = true;
        setBeat('act1');
        setEpigraphMode('darkness');
        soundEngine.playUrThemeCue('confucius', 'act1');
        camera.setTarget(1.06, 0, 8);
      }
      if (!fired.act2 && elapsed >= T_ACT2) {
        fired.act2 = true;
        setBeat('act2');
        soundEngine.playUrThemeCue('confucius', 'act2');
        camera.triggerImpulse(2.2);
        camera.setTarget(1.01, 0, -4);
      }
      if (!fired.act3 && elapsed >= T_ACT3) {
        fired.act3 = true;
        setBeat('act3');
        setEpigraphMode('none');
        soundEngine.playUrThemeCue('confucius', 'act3');
        camera.setTarget(1.045, 0, 0);
      }
      if (!fired.act4 && elapsed >= T_ACT4) {
        fired.act4 = true;
        setBeat('act4');
        setEpigraphMode('light');
        soundEngine.playUrThemeCue('confucius', 'act4');
        camera.triggerImpulse(2.8);
        camera.setTarget(1.025, 0, 0);
        triumphPetals = spawnTriumphPetals(cx, cy, w, h);
      }
      if (!fired.cardEmerge && elapsed >= T_CARD_EMERGE) {
        fired.cardEmerge = true;
        setCardVisible(true);
        camera.setTarget(1.0, 0, 0);
      }
      if (!fired.headerReveal && elapsed >= T_HEADER_REVEAL) {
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

      // ===== 3. BACKDROP DARKNESS, XUAN-SILK DAWN & BACK-STAGE CLIMAX BLOOM =====
      const darkIn = smoothstep(T_BREACH + 0.08, T_ACT1 + 0.14, elapsed);
      const darkOut = 1 - smoothstep(T_ACT4 + 0.08, T_ACT4 + 1.18, elapsed);
      const nextDark = Number((darkIn * darkOut).toFixed(2));
      if (Math.abs(nextDark - lastDarkness) >= 0.02) {
        lastDarkness = nextDark;
        setDarknessLevel(nextDark);
      }

      const nextDawn = Number(smoothstep(T_ACT4, T_ACT4 + 1.16, elapsed).toFixed(2));
      if (Math.abs(nextDawn - lastDawn) >= 0.02) {
        lastDawn = nextDawn;
        setDawnRadius(nextDawn);
      }

      let nextBloom = 0;
      if (elapsed >= T_ACT4 - 0.12 && elapsed <= T_ACT4 + 1.45) {
        const rise = smoothstep(T_ACT4 - 0.12, T_ACT4 + 0.22, elapsed);
        const fall = 1 - smoothstep(T_ACT4 + 0.34, T_ACT4 + 1.45, elapsed);
        nextBloom = Number((rise * fall * 0.86).toFixed(2));
      }
      if (Math.abs(nextBloom - lastBloom) >= 0.02) {
        lastBloom = nextBloom;
        setClimaxBloom(nextBloom);
      }

      const calIn = smoothstep(T_ACT2 + 0.2, T_ACT2 + 0.68, elapsed);
      const calOut = 1 - smoothstep(T_ACT3 - 0.24, T_ACT3 + 0.22, elapsed);
      const nextCal = Number((calIn * calOut).toFixed(2));
      if (Math.abs(nextCal - lastCalligraphy) >= 0.02) {
        lastCalligraphy = nextCal;
        setAct2CalligraphyAlpha(nextCal);
      }

      // ===== 4. CONTINUOUS HIGH-DPI CANVAS COMPOSITION =====
      ctx.clearRect(0, 0, w, h);

      // --- ACT 1: INK-WASH MIST & UNROLLING BAMBOO SLIPS (1.24s – 3.20s) ---
      if (elapsed >= T_ACT1 - 0.18 && elapsed <= T_ACT2 + 0.32) {
        const a1In = smoothstep(T_ACT1 - 0.14, T_ACT1 + 0.24, elapsed);
        const a1Out = 1 - smoothstep(T_ACT2 - 0.12, T_ACT2 + 0.26, elapsed);
        const act1Alpha = a1In * a1Out;
        const act1Progress = clamp01((elapsed - T_ACT1) / (T_ACT2 - T_ACT1));

        drawAct1InkAndBambooScroll(
          ctx,
          w,
          h,
          cx,
          cy,
          act1Progress,
          elapsed,
          act1Alpha,
          inkPlumes
        );

        // Warm lantern dust floating gently above the scrolls
        ctx.save();
        for (let i = 0; i < lanternMotes.length; i++) {
          const m = lanternMotes[i];
          m.x += (m.vx + Math.sin(elapsed * 0.9 + m.phase) * 8) * dt;
          m.y += m.vy * dt;
          if (m.y < -12) {
            m.y = h + 12;
            m.x = Math.random() * w;
          }
          const twinkle = 0.65 + 0.35 * Math.sin(elapsed * 2.4 + m.phase);
          ctx.fillStyle = `rgba(248, 224, 158, ${(m.alpha * twinkle * act1Alpha).toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      // --- ACT 2: WARRING STATES BRONZE BIANZHONG CHIME SUITE (2.78s – 5.05s) ---
      if (elapsed >= T_ACT2 - 0.18 && elapsed <= T_ACT3 + 0.38) {
        const a2In = smoothstep(T_ACT2 - 0.16, T_ACT2 + 0.24, elapsed);
        const a2Out = 1 - smoothstep(T_ACT3 - 0.12, T_ACT3 + 0.34, elapsed);
        const act2Alpha = a2In * a2Out;
        const act2Time = elapsed - T_ACT2;
        drawAct2BianzhongScene(ctx, w, h, cx, cy, act2Time, act2Alpha);
      }

      // --- ACT 3: XINGTAN APRICOT BLOSSOMS, HUIWEN CORNERS & SEAL CONVERGENCE (4.55s – 6.60s) ---
      if (elapsed >= T_ACT3 - 0.16 && elapsed <= T_CARD_EMERGE + 0.22) {
        const a3In = smoothstep(T_ACT3 - 0.14, T_ACT3 + 0.22, elapsed);
        const a3Out = 1 - smoothstep(T_ACT4 - 0.04, T_CARD_EMERGE + 0.18, elapsed);
        const act3Alpha = a3In * a3Out;
        const act3Progress = clamp01((elapsed - T_ACT3) / (T_ACT4 - T_ACT3));
        const convergeProgress = smoothstep(T_ACT4 - 0.72, T_ACT4, elapsed);

        drawAct3XingtanConvergence(
          ctx,
          w,
          h,
          cx,
          cy,
          act3Progress,
          convergeProgress,
          elapsed,
          act3Alpha
        );

        // Drifting Xingtan apricot blossom petals swept across the luminous bronze rings
        for (let i = 0; i < springPetals.length; i++) {
          const p = springPetals[i];
          p.flutterPhase += p.flutterSpeed * dt;
          p.x += (p.vx + Math.sin(p.flutterPhase) * 18) * dt;
          p.y += (p.vy + Math.cos(p.flutterPhase * 0.85) * 12) * dt;
          p.rot += p.vRot * dt;
          if (p.x > w + 26) p.x = -24;
          if (p.y > h + 26) p.y = -24;
          drawApricotPetalShape(ctx, p, act3Alpha * 0.88);
        }
      }

      // --- ACT 4: DRIFTING APRICOT-GOLD PETALS SETTLING QUIETLY AFTER DAWN (6.20s+) ---
      let petalsStillAlive = false;
      if (elapsed >= T_ACT4) {
        for (let i = 0; i < triumphPetals.length; i++) {
          const p = triumphPetals[i];
          p.life += dt;
          if (p.life >= p.maxLife) continue;
          petalsStillAlive = true;

          // Smooth air-drag deceleration so petals come to a poetic quiet rest
          const drag = Math.exp(-dt * 1.35);
          p.vx *= drag;
          p.vy = p.vy * drag + 6 * dt;
          p.flutterPhase += p.flutterSpeed * dt;
          p.x += (p.vx + Math.sin(p.flutterPhase) * 12) * dt;
          p.y += p.vy * dt;
          p.rot += p.vRot * dt * drag;

          const lifeNorm = p.life / p.maxLife;
          const pAlpha = smoothstep(0, 0.14, lifeNorm) * (1 - smoothstep(0.58, 1.0, lifeNorm)) * 0.82;
          drawApricotPetalShape(ctx, p, pAlpha);
        }
      }

      // Once Triumph is reached and apricot petals settle (or safety cap), STOP rAF completely!
      if (fired.triumph && (!petalsStillAlive || elapsed >= T_TRIUMPH + 1.8)) {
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
      data-testid="confucius-reveal-stage"
      data-reveal-beat={beat}
      data-cinematic-raf={cinematicRafActive ? 'true' : 'false'}
      className={
        isFullCinemaDark
          ? 'fixed inset-0 z-50 pt-16 light-museum-table overflow-hidden flex flex-col items-center justify-center'
          : 'relative flex-1 w-full min-h-[calc(100vh-4rem)] overflow-hidden flex flex-col items-center justify-center'
      }
    >
      {/* ================= SONG-INK CHARCOAL (#0b0e0d) -> WARM XUAN SILK & CINNABAR DAWN ================= */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          opacity: darknessLevel,
          background:
            dawnRadius > 0.01
              ? `radial-gradient(circle at 50% 48%, rgba(247, 240, 220, 0) ${(dawnRadius * 48).toFixed(1)}%, rgba(164, 68, 48, 0.24) ${(dawnRadius * 58 + 8).toFixed(1)}%, rgba(18, 26, 22, 0.9) ${(dawnRadius * 76 + 18).toFixed(1)}%, #0b0e0d 100%)`
              : 'radial-gradient(ellipse 74% 64% at 50% 46%, #16201c 0%, #0e1311 48%, #0b0e0d 100%)',
        }}
      />

      {/* Quiet Warm Xuan-Silk & Celadon Gallery Illumination behind settled card */}
      <div
        className="absolute inset-0 pointer-events-none transition-opacity duration-700"
        style={{
          opacity: cardVisible ? (beat === 'triumph' ? 0.56 : 0.86) : 0,
          background:
            'radial-gradient(circle 470px at 50% 48%, rgba(252, 244, 220, 0.78) 0%, rgba(196, 214, 192, 0.18) 42%, rgba(214, 136, 108, 0.08) 64%, transparent 80%)',
        }}
      />

      {/* BACK-STAGE ANTIQUE SILK & VERMILION CLIMAX BLOOM (strictly behind card!) */}
      {climaxBloom > 0.01 && (
        <div
          className="absolute inset-0 pointer-events-none z-10"
          style={{
            opacity: climaxBloom,
            background:
              'radial-gradient(circle 540px at 50% 48%, rgba(255, 249, 232, 0.96) 0%, rgba(240, 212, 142, 0.48) 38%, rgba(218, 108, 82, 0.22) 66%, transparent 100%)',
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

        {/* ===== PHASE 0: SEAMLESS PHYSICAL EXTRACTION & CELADON-GOLD UR BREACH ===== */}
        {showExtractionCard && !reducedMotion && (
          <UrExtractionOverlay
            pack={pack}
            totalCards={totalCards}
            runId={runId}
            isBreached={isBreached}
            breachAccentHex="#ebd392"
            breachGlowRgba="rgba(146, 188, 158, 0.58)"
            breachLabel="✦ 礼乐雅声共鸣 · 至圣档案苏醒"
          />
        )}

        {/* ===== ACT 2 FLANK VERTICAL BAMBOO-SLIP CALLIGRAPHY OVERLAY ===== */}
        {act2CalligraphyAlpha > 0.01 && (
          <div
            className="absolute inset-0 pointer-events-none z-20 flex items-center justify-center"
            style={{ opacity: act2CalligraphyAlpha }}
            aria-hidden="true"
          >
            <div className="relative w-full max-w-5xl h-[440px] px-4 sm:px-8">
              {/* Left Flank Vertical Bamboo-Slip Calligraphy */}
              <div className="absolute top-8 sm:top-10 left-4 sm:left-10 flex items-start gap-3 sm:gap-5">
                <div
                  className="px-2 py-3 rounded-sm border border-[#e6cf92]/35 bg-[#121a16]/55 text-[#f6e6b8]/92 text-xs sm:text-sm tracking-[0.34em] leading-relaxed"
                  style={{ writingMode: 'vertical-rl' }}
                >
                  仁 · 义 · 礼 · 智 · 信
                </div>
                <div
                  className="hidden sm:block px-2 py-3 rounded-sm border border-[#b9d4be]/28 bg-[#121a16]/42 text-[#d7e8da]/80 text-xs tracking-[0.36em]"
                  style={{ writingMode: 'vertical-rl' }}
                >
                  有教无类
                </div>
              </div>

              {/* Right Flank Vertical Bamboo-Slip Calligraphy */}
              <div className="absolute top-8 sm:top-10 right-4 sm:right-10 flex items-start gap-3 sm:gap-5">
                <div
                  className="hidden sm:block px-2 py-3 rounded-sm border border-[#b9d4be]/28 bg-[#121a16]/42 text-[#d7e8da]/80 text-xs tracking-[0.32em]"
                  style={{ writingMode: 'vertical-rl' }}
                >
                  论语 · 学而第一
                </div>
                <div
                  className="px-2 py-3 rounded-sm border border-[#e6cf92]/35 bg-[#121a16]/55 text-[#f6e6b8]/92 text-xs sm:text-sm tracking-[0.28em] leading-relaxed"
                  style={{ writingMode: 'vertical-rl' }}
                >
                  兴于诗 · 立于礼 · 成于乐
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ===== ACT 4 & QUIET MUSEUM APPRECIATION: WEIGHTED HERO CONFUCIUS UR CARD ===== */}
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
            epigraph="“天不生仲尼，万古如长夜；礼乐千秋，斯文在兹。”"
            inspectionHint="拖动倾斜细赏青玉青铜倒角与倾角显现的竹简《论语》隐藏烫金 · 点击或横滑翻看背面档案"
            themeAccentColor="#4c6b56"
            onViewAllResults={onViewAllResults}
            onDrawAgain={onDrawAgain}
          />
        )}
      </div>

      {/* ================= EDITORIAL SUBTITLE LAYER ================= */}
      {epigraphMode === 'darkness' && !cardVisible && (
        <div
          data-testid="confucius-act-subtitle"
          className="absolute bottom-12 sm:bottom-16 inset-x-4 z-30 flex flex-col items-center text-center pointer-events-none"
        >
          <p className="font-editorial italic text-base sm:text-xl tracking-[0.22em] text-[#f3e5be]/92 drop-shadow-[0_2px_16px_rgba(0,0,0,0.85)] transition-opacity duration-700">
            “韦编三绝，删诗书、定礼乐，以启万世斯文……”
          </p>
        </div>
      )}

      {epigraphMode === 'light' && !headerVisible && (
        <div
          data-testid="confucius-dawn-epigraph"
          className="absolute bottom-12 sm:bottom-16 inset-x-4 z-30 flex flex-col items-center text-center pointer-events-none"
        >
          <p className="ur-banner-reveal font-editorial italic text-base sm:text-xl tracking-[0.18em] text-[#4d5d4e] drop-shadow-[0_2px_18px_rgba(255,248,228,0.96)]">
            “天不生仲尼，万古如长夜；礼乐千秋，斯文在兹。”
          </p>
        </div>
      )}

      {/* ================= SKIP CINEMATIC BUTTON ================= */}
      {showSkip && <UrSkipButton darknessLevel={darknessLevel} onSkip={jumpToQuietTriumph} />}
    </div>
  );
};
