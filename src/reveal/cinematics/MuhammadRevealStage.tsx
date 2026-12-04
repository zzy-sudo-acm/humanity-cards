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

type MuhammadBeat = 'extract' | 'breach' | 'act1' | 'act2' | 'act3' | 'act4' | 'triumph';

// Wall-clock synced 4-act cinematic timeline (~8.15s, matched to Newton flagship museum pacing)
const T_BREACH = 0.78;
const T_ACT1 = 1.45; // 星夜与新月：阿拉伯星海 + 悬空新月 + 纯净星点落心绘制八芒几何双正方（Rub el Hizb）
const T_ACT2 = 3.00; // 繁星织锦 · 智慧之光：十六瓣星芒 Shamsa 与阿尔罕布拉几何镶嵌展开 + 米哈拉布尖拱 + 悬灯燃起光明
const T_ACT3 = 4.75; // 泥金华盖：奥斯曼泥金四角缠枝与星尘汇聚为青金翡翠鎏金卡框
const T_ACT4 = 6.35; // 光明破晓：青金暖金羊皮纸破晓径向舒展 + 箴言先现
const T_CARD_EMERGE = 6.55; // 卡牌自光芒中庄严浮现，历时 1.85s 重感定格
const T_TRIUMPH = 8.15; // 尘埃落定，rAF 彻底休眠，进入静谧博物馆鉴赏态

const MUHAMMAD_EPIGRAPH = '“以星辰与几何铭刻信仰，以智慧与光明照耀文明长河。”';

interface DesertStar {
  nx: number;
  ny: number;
  size: number;
  baseAlpha: number;
  twinkleSpeed: number;
  phase: number;
  isFourPoint: boolean;
  tint: string;
}

interface WeaveStar {
  angle: number;
  radiusNorm: number;
  perimeterU: number;
  speed: number;
  phase: number;
  size: number;
  color: string;
}

interface SanctuaryMote {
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
  kind: 'star8' | 'star4' | 'leaf';
}

function seedDesertStars(count = 96): DesertStar[] {
  const stars: DesertStar[] = [];
  const palette = ['#fff7dd', '#dceaff', '#ffebc0', '#b7d6ff', '#e4fff6'];
  for (let i = 0; i < count; i++) {
    // Deterministic-feel stratified scatter with natural Arabian zenith density
    const nx = ((i * 0.6180339887 + Math.random() * 0.14) % 1 + 1) % 1;
    const ny = Math.pow(Math.random(), 0.85) * 0.92;
    const isFourPoint = i < 12;
    stars.push({
      nx,
      ny,
      size: isFourPoint ? 2.4 + Math.random() * 2.2 : 0.7 + Math.random() * 1.45,
      baseAlpha: isFourPoint ? 0.55 + Math.random() * 0.35 : 0.22 + Math.random() * 0.52,
      twinkleSpeed: 1.1 + Math.random() * 2.1,
      phase: Math.random() * Math.PI * 2,
      isFourPoint,
      tint: palette[i % palette.length],
    });
  }
  return stars;
}

function seedWeaveStars(count = 76): WeaveStar[] {
  const palette = ['#ffefc0', '#f4cb66', '#4c8fe6', '#22b588', '#fff8df'];
  const list: WeaveStar[] = [];
  for (let i = 0; i < count; i++) {
    list.push({
      angle: (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.18,
      radiusNorm: 0.24 + (i % 7) * 0.036 + Math.random() * 0.04,
      perimeterU: i / count,
      speed: 0.24 + Math.random() * 0.28,
      phase: Math.random() * Math.PI * 2,
      size: 1.2 + Math.random() * 2.1,
      color: palette[i % palette.length],
    });
  }
  return list;
}

function spawnSanctuaryMotes(cx: number, cy: number): SanctuaryMote[] {
  const palette = ['#fff7d8', '#f5ce6b', '#d9a134', '#ffefc0', '#3f84dc', '#1eb386'];
  const motes: SanctuaryMote[] = [];
  for (let i = 0; i < 64; i++) {
    const ang = (Math.PI * 2 * i) / 64 + (Math.random() - 0.5) * 0.16;
    const speed = 105 + Math.random() * 310;
    const kind: SanctuaryMote['kind'] = i % 4 === 0 ? 'star8' : i % 3 === 0 ? 'leaf' : 'star4';
    motes.push({
      x: cx + (Math.random() - 0.5) * 26,
      y: cy + (Math.random() - 0.5) * 26,
      vx: Math.cos(ang) * speed,
      vy: Math.sin(ang) * speed - 22,
      size: kind === 'star8' ? 3.8 + Math.random() * 3.2 : 2.6 + Math.random() * 3.6,
      color: palette[i % palette.length],
      age: 0,
      maxAge: 1.55 + Math.random() * 1.15,
      rot: Math.random() * Math.PI * 2,
      rotVel: (Math.random() - 0.5) * 3.2,
      kind,
    });
  }
  return motes;
}

function drawStarGlyph(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  points: number,
  rOuter: number,
  rInner: number,
  rot: number,
  fillStyle: string,
  alpha: number
): void {
  if (alpha <= 0.01 || rOuter <= 0.4) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.globalAlpha = clamp01(alpha);
  ctx.fillStyle = fillStyle;
  ctx.beginPath();
  const total = points * 2;
  for (let i = 0; i < total; i++) {
    const r = i % 2 === 0 ? rOuter : rInner;
    const a = (i * Math.PI) / points;
    const px = Math.cos(a) * r;
    const py = Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

/** Stroke a closed polygon progressively around its perimeter for crisp compass-and-straightedge animation */
function strokeProgressivePolygon(
  ctx: CanvasRenderingContext2D,
  pts: { x: number; y: number }[],
  progress: number
): { tipX: number; tipY: number } {
  const n = pts.length;
  if (n < 2 || progress <= 0.001) {
    return { tipX: pts[0]?.x ?? 0, tipY: pts[0]?.y ?? 0 };
  }
  const totalSegs = n * clamp01(progress);
  const fullSegs = Math.floor(totalSegs);
  const frac = totalSegs - fullSegs;

  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y);
  let tipX = pts[0].x;
  let tipY = pts[0].y;

  for (let i = 0; i < Math.min(fullSegs, n); i++) {
    const next = pts[(i + 1) % n];
    ctx.lineTo(next.x, next.y);
    tipX = next.x;
    tipY = next.y;
  }

  if (fullSegs < n && frac > 0.001) {
    const a = pts[fullSegs % n];
    const b = pts[(fullSegs + 1) % n];
    tipX = lerp(a.x, b.x, frac);
    tipY = lerp(a.y, b.y, frac);
    ctx.lineTo(tipX, tipY);
  }
  ctx.stroke();
  return { tipX, tipY };
}

/** Evaluate a point on a cubic Bézier curve at parameter t in [0, 1] */
function evalCubic(
  p0: { x: number; y: number },
  p1: { x: number; y: number },
  p2: { x: number; y: number },
  p3: { x: number; y: number },
  t: number
): { x: number; y: number } {
  const u = 1 - t;
  const u2 = u * u;
  const t2 = t * t;
  return {
    x: u2 * u * p0.x + 3 * u2 * t * p1.x + 3 * u * t2 * p2.x + t2 * t * p3.x,
    y: u2 * u * p0.y + 3 * u2 * t * p1.y + 3 * u * t2 * p2.y + t2 * t * p3.y,
  };
}

/** Point on a rounded rectangle perimeter parameterized by u in [0, 1) */
function sampleCardPerimeter(
  cx: number,
  cy: number,
  halfW: number,
  halfH: number,
  u: number
): { x: number; y: number } {
  const w = halfW * 2;
  const h = halfH * 2;
  const perim = 2 * (w + h);
  let d = (((u % 1) + 1) % 1) * perim;
  if (d < w) return { x: cx - halfW + d, y: cy - halfH };
  d -= w;
  if (d < h) return { x: cx + halfW, y: cy - halfH + d };
  d -= h;
  if (d < w) return { x: cx + halfW - d, y: cy + halfH };
  d -= w;
  return { x: cx - halfW, y: cy + halfH - d };
}

/**
 * Draw tranquil Arabian desert night sky & gentle scintillating stars.
 */
function drawArabianStarfield(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  stars: DesertStar[],
  elapsed: number,
  alpha: number
): void {
  if (alpha <= 0.01) return;
  ctx.save();

  // Subtle deep-lapis atmospheric horizon glow
  const skyGlow = ctx.createRadialGradient(w * 0.5, h * 0.24, 12, w * 0.5, h * 0.34, Math.max(w, h) * 0.65);
  skyGlow.addColorStop(0, `rgba(30, 74, 146, ${(0.22 * alpha).toFixed(3)})`);
  skyGlow.addColorStop(0.45, `rgba(14, 38, 84, ${(0.12 * alpha).toFixed(3)})`);
  skyGlow.addColorStop(1, 'rgba(6, 14, 31, 0)');
  ctx.fillStyle = skyGlow;
  ctx.fillRect(0, 0, w, h);

  for (const s of stars) {
    const x = s.nx * w;
    const y = s.ny * h;
    const twinkle = 0.58 + 0.42 * Math.sin(elapsed * s.twinkleSpeed + s.phase);
    const a = s.baseAlpha * twinkle * alpha;
    if (a <= 0.015) continue;

    if (s.isFourPoint) {
      drawStarGlyph(ctx, x, y, 4, s.size * 1.45, s.size * 0.24, 0, s.tint, a);
    } else {
      ctx.globalAlpha = a;
      ctx.fillStyle = s.tint;
      ctx.beginPath();
      ctx.arc(x, y, s.size, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.restore();
}

/**
 * Analytical, zero-artifact luminous crescent moon (Hilal) & companion 8-point morning star.
 * Uses exact Law-of-Cosines circle-circle intersection arcs so the dark limb remains 100% transparent.
 */
function drawLuminousCrescent(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  elapsed: number,
  alpha: number
): { starX: number; starY: number } {
  const starX = x + radius * 0.38;
  const starY = y - radius * 0.22;
  if (alpha <= 0.01 || radius <= 2) return { starX, starY };

  ctx.save();
  ctx.translate(x, y);

  // Soft volumetric moonlight aura in champagne gold & lapis mist
  const halo = ctx.createRadialGradient(0, 0, radius * 0.25, 0, 0, radius * 4.2);
  halo.addColorStop(0, `rgba(255, 246, 212, ${(0.34 * alpha).toFixed(3)})`);
  halo.addColorStop(0.32, `rgba(232, 194, 108, ${(0.14 * alpha).toFixed(3)})`);
  halo.addColorStop(0.65, `rgba(54, 112, 204, ${(0.08 * alpha).toFixed(3)})`);
  halo.addColorStop(1, 'rgba(6, 14, 31, 0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(0, 0, radius * 4.2, 0, Math.PI * 2);
  ctx.fill();

  // Exact dual-arc crescent contour tilted toward upper-right
  const R = radius;
  const r = R * 0.86;
  const d = R * 0.36;
  const openAng = -0.52;
  const cosBeta = Math.max(-1, Math.min(1, (R * R + d * d - r * r) / (2 * R * d)));
  const beta = Math.acos(cosBeta);

  const a1 = openAng + beta;
  const a2 = openAng - beta;
  const ix = Math.cos(openAng) * d;
  const iy = Math.sin(openAng) * d;

  const p1x = Math.cos(a1) * R;
  const p1y = Math.sin(a1) * R;
  const p2x = Math.cos(a2) * R;
  const p2y = Math.sin(a2) * R;

  const b1 = Math.atan2(p1y - iy, p1x - ix);
  const b2 = Math.atan2(p2y - iy, p2x - ix);

  ctx.beginPath();
  ctx.arc(0, 0, R, a1, a2 + Math.PI * 2, false);
  ctx.arc(ix, iy, r, b2, b1, true);
  ctx.closePath();

  const moonGrad = ctx.createLinearGradient(-R, R * 0.7, R * 0.6, -R);
  moonGrad.addColorStop(0, `rgba(255, 252, 236, ${(0.96 * alpha).toFixed(3)})`);
  moonGrad.addColorStop(0.5, `rgba(255, 233, 166, ${(0.92 * alpha).toFixed(3)})`);
  moonGrad.addColorStop(1, `rgba(218, 172, 74, ${(0.84 * alpha).toFixed(3)})`);
  ctx.fillStyle = moonGrad;
  ctx.fill();

  ctx.strokeStyle = `rgba(255, 250, 228, ${(0.72 * alpha).toFixed(3)})`;
  ctx.lineWidth = 0.85;
  ctx.stroke();

  // Companion luminous 8-point morning star nestled delicately near crescent opening
  const pulse = 0.82 + 0.18 * Math.sin(elapsed * 3.1);
  drawStarGlyph(
    ctx,
    radius * 0.38,
    -radius * 0.22,
    8,
    radius * 0.24 * pulse,
    radius * 0.08 * pulse,
    elapsed * 0.25,
    '#fff8df',
    0.92 * alpha
  );

  ctx.restore();
  return { starX, starY };
}

/**
 * Act 1: Pure starlight point descending to center & inscribing mathematical compass-arcs +
 * two interlocking rotated golden squares (Rub el Hizb 8-fold star).
 */
function drawAct1RubElHizbConstruction(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  startX: number,
  startY: number,
  unit: number,
  act1Progress: number,
  alpha: number
): void {
  if (alpha <= 0.01) return;

  // Phase A (0.00 -> 0.42): Pure starlight descends from crescent star to stage center
  const descentT = easeInOutSine(clamp01(act1Progress / 0.42));
  const curX = lerp(startX, cx, descentT);
  const curY = lerp(startY, cy, descentT);

  ctx.save();

  // Descending liquid-gold filament trail
  const trailFade = smoothstep(0.02, 0.14, act1Progress) * (1 - smoothstep(0.46, 0.78, act1Progress));
  if (trailFade > 0.01) {
    const lineGrad = ctx.createLinearGradient(startX, startY, curX, curY);
    lineGrad.addColorStop(0, 'rgba(255, 236, 174, 0)');
    lineGrad.addColorStop(0.55, `rgba(246, 208, 114, ${(0.34 * trailFade * alpha).toFixed(3)})`);
    lineGrad.addColorStop(1, `rgba(255, 248, 218, ${(0.88 * trailFade * alpha).toFixed(3)})`);
    ctx.strokeStyle = lineGrad;
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(startX, startY);
    ctx.lineTo(curX, curY);
    ctx.stroke();
  }

  // Descending starlight core
  const starCoreFade = smoothstep(0.0, 0.12, act1Progress) * (1 - smoothstep(0.84, 1.0, act1Progress) * 0.4);
  if (starCoreFade > 0.01) {
    const glowR = 26 + descentT * 14;
    const starGlow = ctx.createRadialGradient(curX, curY, 0.8, curX, curY, glowR);
    starGlow.addColorStop(0, `rgba(255, 253, 240, ${(0.96 * starCoreFade * alpha).toFixed(3)})`);
    starGlow.addColorStop(0.32, `rgba(248, 214, 118, ${(0.48 * starCoreFade * alpha).toFixed(3)})`);
    starGlow.addColorStop(1, 'rgba(25, 69, 130, 0)');
    ctx.fillStyle = starGlow;
    ctx.beginPath();
    ctx.arc(curX, curY, glowR, 0, Math.PI * 2);
    ctx.fill();
    drawStarGlyph(ctx, curX, curY, 8, 9.5, 2.8, act1Progress * 1.4, '#fffaf0', starCoreFade * alpha);
  }

  // Phase B (0.34 -> 1.00): Mathematical compass construction arcs & Rub el Hizb interlocking squares
  const buildT = clamp01((act1Progress - 0.34) / 0.66);
  if (buildT > 0.005) {
    const rubRadius = Math.min(138, Math.max(76, unit * 0.185));
    const compassSweep = easeOutCubic(clamp01(buildT / 0.56));
    const sq1Prog = easeInOutSine(clamp01((buildT - 0.16) / 0.52));
    const sq2Prog = easeInOutSine(clamp01((buildT - 0.34) / 0.56));
    const coreFill = smoothstep(0.68, 1.0, buildT);

    ctx.save();
    ctx.translate(cx, cy);

    // Subtle lapis-and-emerald core jewel warming inside the octagonal intersection
    if (coreFill > 0.01) {
      const octR = rubRadius / Math.SQRT2;
      const coreGrad = ctx.createRadialGradient(0, 0, 2, 0, 0, rubRadius * 1.08);
      coreGrad.addColorStop(0, `rgba(255, 232, 152, ${(0.24 * coreFill * alpha).toFixed(3)})`);
      coreGrad.addColorStop(0.55, `rgba(25, 69, 130, ${(0.34 * coreFill * alpha).toFixed(3)})`);
      coreGrad.addColorStop(1, `rgba(16, 108, 82, ${(0.14 * coreFill * alpha).toFixed(3)})`);
      ctx.fillStyle = coreGrad;
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const a = Math.PI / 8 + (i * Math.PI) / 4;
        const px = Math.cos(a) * octR;
        const py = Math.sin(a) * octR;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
    }

    // Mathematical compass construction circles sweeping cleanly in hairline liquid gold
    const compassRadii = [rubRadius, rubRadius * 0.7071, rubRadius * 1.24];
    compassRadii.forEach((rad, idx) => {
      const arcAngle = Math.PI * 2 * clamp01(compassSweep * 1.15 - idx * 0.08);
      if (arcAngle <= 0.01) return;
      ctx.strokeStyle =
        idx === 0
          ? `rgba(255, 236, 174, ${(0.48 * alpha).toFixed(3)})`
          : `rgba(126, 178, 245, ${(0.26 * alpha).toFixed(3)})`;
      ctx.lineWidth = idx === 0 ? 1.05 : 0.72;
      if (idx === 2) ctx.setLineDash([4, 6]);
      ctx.beginPath();
      ctx.arc(0, 0, rad, -Math.PI * 0.5, -Math.PI * 0.5 + arcAngle);
      ctx.stroke();
      ctx.setLineDash([]);

      // Luminous compass stylus glint on advancing tip
      if (arcAngle < Math.PI * 1.98) {
        const tx = Math.cos(-Math.PI * 0.5 + arcAngle) * rad;
        const ty = Math.sin(-Math.PI * 0.5 + arcAngle) * rad;
        drawStarGlyph(ctx, tx, ty, 4, 4.5, 1.1, 0, '#fff7dc', 0.82 * alpha);
      }
    });

    // Construction cardinal & 45-degree diagonals
    if (compassSweep > 0.25) {
      const axisAlpha = smoothstep(0.25, 0.75, compassSweep) * 0.22 * alpha;
      ctx.strokeStyle = `rgba(246, 214, 128, ${axisAlpha.toFixed(3)})`;
      ctx.lineWidth = 0.65;
      for (let k = 0; k < 4; k++) {
        const ang = (k * Math.PI) / 4;
        const len = rubRadius * 1.32;
        ctx.beginPath();
        ctx.moveTo(-Math.cos(ang) * len, -Math.sin(ang) * len);
        ctx.lineTo(Math.cos(ang) * len, Math.sin(ang) * len);
        ctx.stroke();
      }
    }

    // Square 1 (0° axis-aligned)
    const halfS = rubRadius / Math.SQRT2;
    const sq1 = [
      { x: -halfS, y: -halfS },
      { x: halfS, y: -halfS },
      { x: halfS, y: halfS },
      { x: -halfS, y: halfS },
    ];
    // Square 2 (45° rotated diamond)
    const sq2 = [
      { x: 0, y: -rubRadius },
      { x: rubRadius, y: 0 },
      { x: 0, y: rubRadius },
      { x: -rubRadius, y: 0 },
    ];

    ctx.lineJoin = 'miter';
    ctx.lineCap = 'round';

    if (sq1Prog > 0.005) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle = `rgba(246, 206, 102, ${(0.28 * alpha).toFixed(3)})`;
      ctx.lineWidth = 5.5;
      strokeProgressivePolygon(ctx, sq1, sq1Prog);
      ctx.restore();

      ctx.strokeStyle = `rgba(255, 240, 192, ${(0.92 * alpha).toFixed(3)})`;
      ctx.lineWidth = 1.85;
      const tip1 = strokeProgressivePolygon(ctx, sq1, sq1Prog);
      if (sq1Prog < 0.99) {
        drawStarGlyph(ctx, tip1.tipX, tip1.tipY, 4, 6.2, 1.4, 0, '#fffdf0', 0.95 * alpha);
      }
    }

    if (sq2Prog > 0.005) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle = `rgba(246, 206, 102, ${(0.28 * alpha).toFixed(3)})`;
      ctx.lineWidth = 5.5;
      strokeProgressivePolygon(ctx, sq2, sq2Prog);
      ctx.restore();

      ctx.strokeStyle = `rgba(255, 242, 196, ${(0.94 * alpha).toFixed(3)})`;
      ctx.lineWidth = 1.85;
      const tip2 = strokeProgressivePolygon(ctx, sq2, sq2Prog);
      if (sq2Prog < 0.99) {
        drawStarGlyph(ctx, tip2.tipX, tip2.tipY, 4, 6.2, 1.4, 0, '#fffdf0', 0.95 * alpha);
      }
    }

    ctx.restore();
  }

  ctx.restore();
}

/**
 * Act 2 Core Masterpiece: Procedural 16-Fold Islamic Girih Star Rosette (Shamsa) &
 * Recursive Alhambra-Style Geometric Tessellation in crushed lapis-lazuli, sanctuary emerald & 24K gold.
 */
function drawGirihShamsaTessellation(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  unit: number,
  unfoldProgress: number,
  compressFactor: number,
  elapsed: number,
  lampGlowStrength: number,
  alpha: number
): void {
  if (alpha <= 0.01 || unfoldProgress <= 0.005) return;

  const scale = 1 - compressFactor * 0.44;
  const maxR = Math.min(286, Math.max(152, unit * 0.42)) * scale;
  const rotSlow = (elapsed - T_ACT2) * 0.042;

  ctx.save();
  ctx.translate(cx, cy);
  ctx.globalAlpha = alpha;

  // Ambient sanctuary golden-lapis aura behind the blooming Girih dome
  const domeAura = ctx.createRadialGradient(0, 0, maxR * 0.08, 0, 0, maxR * 1.38);
  domeAura.addColorStop(0, `rgba(255, 224, 134, ${(0.24 + lampGlowStrength * 0.24).toFixed(3)})`);
  domeAura.addColorStop(0.42, `rgba(25, 69, 130, ${(0.28 * unfoldProgress).toFixed(3)})`);
  domeAura.addColorStop(0.75, `rgba(14, 96, 74, ${(0.12 * unfoldProgress).toFixed(3)})`);
  domeAura.addColorStop(1, 'rgba(6, 14, 31, 0)');
  ctx.fillStyle = domeAura;
  ctx.beginPath();
  ctx.arc(0, 0, maxR * 1.38, 0, Math.PI * 2);
  ctx.fill();

  // --- TIER 4: OUTER CELESTIAL STARLIGHT RINGS (Baghdad · Cordoba · Damascus) ---
  const ringT = easeOutCubic(smoothstep(0.32, 0.92, unfoldProgress));
  if (ringT > 0.01) {
    ctx.save();
    ctx.rotate(-rotSlow * 0.55);
    const ringRadii = [maxR * 0.68, maxR * 0.88, maxR * 1.04];
    ringRadii.forEach((r, idx) => {
      const a = ringT * (idx === 1 ? 0.52 : 0.34);
      ctx.strokeStyle =
        idx === 1
          ? `rgba(255, 232, 158, ${a.toFixed(3)})`
          : `rgba(92, 152, 235, ${a.toFixed(3)})`;
      ctx.lineWidth = idx === 1 ? 1.15 : 0.75;
      if (idx === 2) ctx.setLineDash([3, 7]);
      ctx.beginPath();
      ctx.arc(0, 0, r, -Math.PI * 0.5, -Math.PI * 0.5 + Math.PI * 2 * ringT);
      ctx.stroke();
      ctx.setLineDash([]);
    });

    // 16 celestial degree nodes along the grand starlight ring
    const nodeR = maxR * 0.88;
    for (let i = 0; i < 16; i++) {
      const ang = (i * Math.PI * 2) / 16;
      const nx = Math.cos(ang) * nodeR;
      const ny = Math.sin(ang) * nodeR;
      const color = i % 2 === 0 ? '#ffefc0' : '#40d6a8';
      drawStarGlyph(ctx, nx, ny, 4, 3.8 * ringT, 1.1 * ringT, ang, color, 0.78 * ringT);
    }
    ctx.restore();
  }

  // --- TIER 3: ALHAMBRA RECURSIVE OUTER 8-FOLD SATELLITE GIRIH TESSELLATION ---
  const satT = easeOutCubic(smoothstep(0.28, 0.88, unfoldProgress));
  if (satT > 0.01) {
    ctx.save();
    ctx.rotate(rotSlow * 0.65);
    const satOrbitR = maxR * 0.76 * (0.72 + 0.28 * satT);
    const satStarR = maxR * 0.2 * satT;

    for (let i = 0; i < 8; i++) {
      const ang = -Math.PI / 2 + (i * Math.PI) / 4;
      const sx = Math.cos(ang) * satOrbitR;
      const sy = Math.sin(ang) * satOrbitR;
      const nextAng = -Math.PI / 2 + ((i + 1) * Math.PI) / 4;
      const nsx = Math.cos(nextAng) * satOrbitR;
      const nsy = Math.sin(nextAng) * satOrbitR;

      // Girih bow-tie / rhombus bridge facets connecting neighboring satellite stars
      const midX = (sx + nsx) * 0.5;
      const midY = (sy + nsy) * 0.5;
      const midAng = (ang + nextAng) * 0.5;
      const inBridge = { x: Math.cos(midAng) * (satOrbitR * 0.78), y: Math.sin(midAng) * (satOrbitR * 0.78) };
      const outBridge = { x: Math.cos(midAng) * (satOrbitR * 1.12), y: Math.sin(midAng) * (satOrbitR * 1.12) };

      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(inBridge.x, inBridge.y);
      ctx.lineTo(nsx, nsy);
      ctx.lineTo(outBridge.x, outBridge.y);
      ctx.closePath();
      ctx.fillStyle =
        i % 2 === 0
          ? `rgba(25, 69, 130, ${(0.34 * satT).toFixed(3)})`
          : `rgba(15, 110, 82, ${(0.3 * satT).toFixed(3)})`;
      ctx.fill();
      ctx.strokeStyle = `rgba(245, 212, 122, ${(0.56 * satT).toFixed(3)})`;
      ctx.lineWidth = 0.9;
      ctx.stroke();

      // Tiny gold jewel at bridge midpoint
      ctx.fillStyle = `rgba(255, 238, 184, ${(0.72 * satT).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(midX, midY, 1.8 * satT, 0, Math.PI * 2);
      ctx.fill();

      // Satellite 8-fold Rub el Hizb star rosette
      ctx.save();
      ctx.translate(sx, sy);
      ctx.rotate(ang);
      ctx.beginPath();
      for (let p = 0; p < 16; p++) {
        const rr = p % 2 === 0 ? satStarR : satStarR * 0.48;
        const pa = (p * Math.PI) / 8;
        const px = Math.cos(pa) * rr;
        const py = Math.sin(pa) * rr;
        if (p === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fillStyle =
        i % 2 === 0
          ? `rgba(16, 108, 82, ${(0.48 * satT).toFixed(3)})`
          : `rgba(25, 69, 130, ${(0.52 * satT).toFixed(3)})`;
      ctx.fill();
      ctx.strokeStyle = `rgba(255, 234, 168, ${(0.82 * satT).toFixed(3)})`;
      ctx.lineWidth = 1.05;
      ctx.stroke();

      // Inner 24K gold jewel inside each satellite rosette
      ctx.fillStyle = `rgba(255, 240, 188, ${(0.78 * satT).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(0, 0, satStarR * 0.18, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  }

  // --- TIER 2: 16 RADIATING SHAMSA TEZHIP KITE PETALS (Lapis, Emerald & 24K Gold Leaf) ---
  const petalT = easeOutCubic(smoothstep(0.1, 0.74, unfoldProgress));
  if (petalT > 0.01) {
    ctx.save();
    ctx.rotate(rotSlow);
    const rBase = maxR * 0.34 * (0.7 + 0.3 * petalT);
    const rMid = maxR * 0.52 * petalT;
    const rTip = maxR * 0.68 * petalT;
    const halfStep = Math.PI / 16;

    for (let i = 0; i < 16; i++) {
      const a = -Math.PI / 2 + (i * Math.PI * 2) / 16;
      const aL = a - halfStep * 0.66;
      const aR = a + halfStep * 0.66;

      const pBase = { x: Math.cos(a) * rBase, y: Math.sin(a) * rBase };
      const pL = { x: Math.cos(aL) * rMid, y: Math.sin(aL) * rMid };
      const pTip = { x: Math.cos(a) * rTip, y: Math.sin(a) * rTip };
      const pR = { x: Math.cos(aR) * rMid, y: Math.sin(aR) * rMid };

      ctx.beginPath();
      ctx.moveTo(pBase.x, pBase.y);
      ctx.lineTo(pL.x, pL.y);
      ctx.lineTo(pTip.x, pTip.y);
      ctx.lineTo(pR.x, pR.y);
      ctx.closePath();

      // Alternating crushed lapis-lazuli, sanctuary emerald, and gleaming 24K gold facets!
      const facetKind = i % 3;
      const pGrad = ctx.createLinearGradient(pBase.x, pBase.y, pTip.x, pTip.y);
      if (facetKind === 0) {
        pGrad.addColorStop(0, `rgba(22, 58, 118, ${(0.74 * petalT).toFixed(3)})`);
        pGrad.addColorStop(0.65, `rgba(42, 102, 186, ${(0.58 * petalT).toFixed(3)})`);
        pGrad.addColorStop(1, `rgba(116, 178, 255, ${(0.34 * petalT).toFixed(3)})`);
      } else if (facetKind === 1) {
        pGrad.addColorStop(0, `rgba(12, 86, 66, ${(0.72 * petalT).toFixed(3)})`);
        pGrad.addColorStop(0.65, `rgba(24, 146, 112, ${(0.56 * petalT).toFixed(3)})`);
        pGrad.addColorStop(1, `rgba(98, 224, 184, ${(0.32 * petalT).toFixed(3)})`);
      } else {
        pGrad.addColorStop(0, `rgba(176, 124, 28, ${(0.64 * petalT).toFixed(3)})`);
        pGrad.addColorStop(0.65, `rgba(238, 192, 84, ${(0.52 * petalT).toFixed(3)})`);
        pGrad.addColorStop(1, `rgba(255, 244, 196, ${(0.38 * petalT).toFixed(3)})`);
      }
      ctx.fillStyle = pGrad;
      ctx.fill();

      // Crisp 24K gold Tezhip petal outline + delicate inner axial vein
      ctx.strokeStyle = `rgba(255, 238, 182, ${(0.88 * petalT).toFixed(3)})`;
      ctx.lineWidth = 1.15;
      ctx.stroke();

      ctx.strokeStyle = `rgba(255, 248, 218, ${(0.42 * petalT).toFixed(3)})`;
      ctx.lineWidth = 0.55;
      ctx.beginPath();
      ctx.moveTo(pBase.x, pBase.y);
      ctx.lineTo(pTip.x, pTip.y);
      ctx.stroke();

      // Tiny pearl finial at each Shamsa tip
      ctx.fillStyle = `rgba(255, 246, 212, ${(0.9 * petalT).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(Math.cos(a) * (rTip + 4.5), Math.sin(a) * (rTip + 4.5), 1.45 * petalT, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // --- TIER 1: CENTRAL 16-FOLD GIRIH STAR CORE & INTERLACED {16/6} STRAPWORK ---
  const coreT = easeOutCubic(smoothstep(0.0, 0.52, unfoldProgress));
  if (coreT > 0.01) {
    ctx.save();
    ctx.rotate(rotSlow);
    const coreOuter = maxR * 0.44 * (0.68 + 0.32 * coreT);
    const coreInner = coreOuter * 0.62;

    // 16-point star fill in deep royal lapis & warm illuminated gold center
    ctx.beginPath();
    for (let i = 0; i < 32; i++) {
      const rr = i % 2 === 0 ? coreOuter : coreInner;
      const a = -Math.PI / 2 + (i * Math.PI) / 16;
      const px = Math.cos(a) * rr;
      const py = Math.sin(a) * rr;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    const starGrad = ctx.createRadialGradient(0, 0, 4, 0, 0, coreOuter);
    starGrad.addColorStop(0, `rgba(255, 244, 198, ${(0.42 + lampGlowStrength * 0.36).toFixed(3)})`);
    starGrad.addColorStop(0.45, `rgba(24, 62, 126, ${(0.68 * coreT).toFixed(3)})`);
    starGrad.addColorStop(1, `rgba(12, 34, 78, ${(0.76 * coreT).toFixed(3)})`);
    ctx.fillStyle = starGrad;
    ctx.fill();
    ctx.strokeStyle = `rgba(255, 240, 186, ${(0.95 * coreT).toFixed(3)})`;
    ctx.lineWidth = 1.45;
    ctx.stroke();

    // Interlaced {16/6} Girih geometric strapwork chords (two nested rotated octagrams!)
    ctx.strokeStyle = `rgba(255, 228, 146, ${(0.68 * coreT).toFixed(3)})`;
    ctx.lineWidth = 0.95;
    ctx.beginPath();
    for (let i = 0; i < 16; i++) {
      const a0 = -Math.PI / 2 + (i * Math.PI * 2) / 16;
      const a1 = -Math.PI / 2 + (((i + 6) % 16) * Math.PI * 2) / 16;
      ctx.moveTo(Math.cos(a0) * coreOuter, Math.sin(a0) * coreOuter);
      ctx.lineTo(Math.cos(a1) * coreOuter, Math.sin(a1) * coreOuter);
    }
    ctx.stroke();

    // Inner gleaming 16-fold golden ring around lamp cradle
    ctx.strokeStyle = `rgba(255, 246, 212, ${(0.82 * coreT).toFixed(3)})`;
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.arc(0, 0, coreOuter * 0.44, 0, Math.PI * 2);
    ctx.stroke();

    ctx.restore();
  }

  ctx.restore();
}

/**
 * Graceful Pointed Islamic Mihrab Sanctuary Arch rising symmetrically around the 16-fold Shamsa.
 */
function drawMihrabSanctuaryArch(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  w: number,
  h: number,
  riseProgress: number,
  convergeProgress: number,
  alpha: number
): { apexX: number; apexY: number; archHalfW: number; archHalfH: number } {
  const targetCardW = Math.min(340, w * 0.62);
  const targetCardH = targetCardW * 1.45;

  const baseHalfW = Math.min(246, Math.max(132, Math.min(w, h) * 0.34));
  const baseHalfH = Math.min(310, Math.max(188, h * 0.4));

  // Smoothly conforms from cathedral-scale Mihrab into card-scale Mihrab arch during Act 3
  const c = easeInOutSine(convergeProgress);
  const archHalfW = lerp(baseHalfW, targetCardW * 0.43, c);
  const archHalfH = lerp(baseHalfH, targetCardH * 0.41, c);

  const yBase = cy + archHalfH * 0.92;
  const ySpring = cy - archHalfH * 0.08;
  const yApex = cy - archHalfH * 1.02;

  if (alpha <= 0.01 || riseProgress <= 0.005) {
    return { apexX: cx, apexY: yApex, archHalfW, archHalfH };
  }

  const pierT = clamp01(riseProgress / 0.36);
  const curveT = easeOutCubic(clamp01((riseProgress - 0.32) / 0.68));

  const drawArchHalf = (side: -1 | 1, offset: number) => {
    const xPier = cx + side * (archHalfW - offset);
    const pSpring = { x: xPier, y: ySpring + offset * 0.15 };
    const pApex = { x: cx, y: yApex + offset * 1.25 };
    const cp1 = { x: xPier, y: ySpring - (ySpring - yApex) * 0.54 };
    const cp2 = { x: cx + side * (archHalfW - offset) * 0.42, y: pApex.y + (ySpring - yApex) * 0.24 };

    ctx.beginPath();
    ctx.moveTo(xPier, yBase);
    const curPierY = lerp(yBase, pSpring.y, pierT);
    ctx.lineTo(xPier, curPierY);

    if (curveT > 0.005) {
      const steps = 28;
      const maxStep = Math.max(1, Math.ceil(steps * curveT));
      for (let i = 1; i <= maxStep; i++) {
        const t = Math.min(curveT, i / steps);
        const pt = evalCubic(pSpring, cp1, cp2, pApex, t);
        ctx.lineTo(pt.x, pt.y);
      }
    }
    ctx.stroke();
  };

  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Soft volumetric gilded glow halo along Mihrab silhouette
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.strokeStyle = `rgba(246, 206, 102, ${(0.24 * alpha).toFixed(3)})`;
  ctx.lineWidth = 7.5;
  drawArchHalf(-1, 0);
  drawArchHalf(1, 0);
  ctx.restore();

  // Primary 24K liquid-gold Mihrab molding
  const archGrad = ctx.createLinearGradient(cx, yApex, cx, yBase);
  archGrad.addColorStop(0, `rgba(255, 250, 224, ${(0.96 * alpha).toFixed(3)})`);
  archGrad.addColorStop(0.45, `rgba(242, 200, 96, ${(0.88 * alpha).toFixed(3)})`);
  archGrad.addColorStop(0.82, `rgba(34, 174, 134, ${(0.58 * alpha).toFixed(3)})`);
  archGrad.addColorStop(1, `rgba(25, 69, 130, ${(0.26 * alpha).toFixed(3)})`);
  ctx.strokeStyle = archGrad;
  ctx.lineWidth = 2.0;
  drawArchHalf(-1, 0);
  drawArchHalf(1, 0);

  // Inner twin gilded & emerald Tezhip filigree arch line
  ctx.strokeStyle = `rgba(255, 238, 184, ${(0.56 * alpha).toFixed(3)})`;
  ctx.lineWidth = 0.9;
  ctx.setLineDash([4, 4]);
  drawArchHalf(-1, 7.5);
  drawArchHalf(1, 7.5);
  ctx.setLineDash([]);

  // Impost capital jewels at left & right springlines
  if (pierT > 0.92) {
    const impA = smoothstep(0.92, 1.0, pierT) * alpha;
    [-1, 1].forEach((side) => {
      const ix = cx + side * archHalfW;
      ctx.strokeStyle = `rgba(255, 238, 184, ${(0.8 * impA).toFixed(3)})`;
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(ix - 8, ySpring);
      ctx.lineTo(ix + 8, ySpring);
      ctx.stroke();
      ctx.fillStyle = `rgba(28, 168, 128, ${(0.9 * impA).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(ix, ySpring, 2.6, 0, Math.PI * 2);
      ctx.fill();
    });
  }

  // Crown Tezhip diamond finial igniting as twin arches kiss at apex
  if (curveT > 0.88) {
    const finA = smoothstep(0.88, 1.0, curveT) * alpha;
    ctx.fillStyle = `rgba(255, 244, 202, ${(0.95 * finA).toFixed(3)})`;
    ctx.beginPath();
    ctx.moveTo(cx, yApex - 15);
    ctx.lineTo(cx + 5, yApex - 6);
    ctx.lineTo(cx, yApex);
    ctx.lineTo(cx - 5, yApex - 6);
    ctx.closePath();
    ctx.fill();
    drawStarGlyph(ctx, cx, yApex - 18, 4, 5.5, 1.4, 0, '#fffaf0', finA);
  }

  ctx.restore();
  return { apexX: cx, apexY: yApex, archHalfW, archHalfH };
}

/**
 * Finely Drawn Suspended Brass-and-Glass Sanctuary Lamp (Mishkat / Mosque Lamp)
 * igniting at center with soft warm celestial radiance (Noor). Strictly aniconic.
 */
function drawSuspendedSanctuaryLamp(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  chainTopY: number,
  unit: number,
  igniteProgress: number,
  elapsed: number,
  alpha: number
): void {
  if (alpha <= 0.01 || igniteProgress <= 0.005) return;

  const lampScale = Math.min(1.12, Math.max(0.76, unit / 620));
  const lampW = 24 * lampScale;
  const lampH = 38 * lampScale;
  const bodyTopY = cy - lampH * 0.44;
  const bodyBotY = cy + lampH * 0.46;
  const domeTopY = bodyTopY - 14 * lampScale;

  const flicker = 0.94 + 0.06 * Math.sin(elapsed * 6.4) * Math.cos(elapsed * 3.7);
  const glowPower = smoothstep(0.18, 0.95, igniteProgress) * flicker;

  ctx.save();
  ctx.globalAlpha = alpha;

  // 1. Soft Warm Celestial Radiance (Noor) illuminating concentric golden geometric light rings
  if (glowPower > 0.01) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const noorR = (118 + glowPower * 96) * lampScale;
    const noorGrad = ctx.createRadialGradient(cx, cy, 2, cx, cy, noorR);
    noorGrad.addColorStop(0, `rgba(255, 254, 242, ${(0.92 * glowPower).toFixed(3)})`);
    noorGrad.addColorStop(0.16, `rgba(255, 232, 152, ${(0.64 * glowPower).toFixed(3)})`);
    noorGrad.addColorStop(0.45, `rgba(232, 168, 56, ${(0.24 * glowPower).toFixed(3)})`);
    noorGrad.addColorStop(0.76, `rgba(38, 128, 156, ${(0.08 * glowPower).toFixed(3)})`);
    noorGrad.addColorStop(1, 'rgba(6, 14, 31, 0)');
    ctx.fillStyle = noorGrad;
    ctx.beginPath();
    ctx.arc(cx, cy, noorR, 0, Math.PI * 2);
    ctx.fill();

    // Expanding subtle golden light ripples emanating gently from the sanctuary lamp
    for (let rIdx = 0; rIdx < 3; rIdx++) {
      const wave = ((elapsed * 0.42 + rIdx * 0.33) % 1);
      const wr = (36 + wave * 145) * lampScale;
      const wa = (1 - wave) * 0.24 * glowPower;
      ctx.strokeStyle = `rgba(255, 236, 174, ${wa.toFixed(3)})`;
      ctx.lineWidth = 1.0;
      ctx.beginPath();
      ctx.arc(cx, cy, wr, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  // 2. Fine Gilded Suspension Chain from Mihrab Apex to Lamp Crown
  const chainReveal = easeOutCubic(clamp01(igniteProgress / 0.45));
  const curChainBot = lerp(chainTopY, domeTopY - 6 * lampScale, chainReveal);
  ctx.strokeStyle = `rgba(255, 232, 162, ${(0.82 * chainReveal).toFixed(3)})`;
  ctx.lineWidth = 1.15;
  ctx.beginPath();
  ctx.moveTo(cx, chainTopY);
  ctx.lineTo(cx, curChainBot);
  ctx.stroke();

  // Delicate chain beads along vertical suspension wire
  const linkCount = Math.max(4, Math.floor((curChainBot - chainTopY) / 14));
  ctx.fillStyle = `rgba(255, 242, 196, ${(0.76 * chainReveal).toFixed(3)})`;
  for (let i = 1; i < linkCount; i++) {
    const ly = lerp(chainTopY, curChainBot, i / linkCount);
    ctx.beginPath();
    ctx.arc(cx, ly, 1.35, 0, Math.PI * 2);
    ctx.fill();
  }

  // 3. Sculpted Brass-and-Glass Sanctuary Lamp Silhouette
  const bodyFade = smoothstep(0.14, 0.54, igniteProgress);
  if (bodyFade > 0.01) {
    ctx.save();
    ctx.globalAlpha = alpha * bodyFade;

    // Suspension ring & upper pierced brass cupola dome
    ctx.strokeStyle = '#ffefc0';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(cx, domeTopY - 3.5 * lampScale, 3 * lampScale, 0, Math.PI * 2);
    ctx.stroke();

    const brassGrad = ctx.createLinearGradient(cx - lampW, bodyTopY, cx + lampW, bodyBotY);
    brassGrad.addColorStop(0, '#9c6e1b');
    brassGrad.addColorStop(0.32, '#f4cc6c');
    brassGrad.addColorStop(0.55, '#fff4cf');
    brassGrad.addColorStop(0.8, '#c8922c');
    brassGrad.addColorStop(1, '#6e4910');

    // Cupola cap
    ctx.beginPath();
    ctx.moveTo(cx, domeTopY);
    ctx.quadraticCurveTo(cx + lampW * 0.72, domeTopY + 5 * lampScale, cx + lampW * 0.92, bodyTopY);
    ctx.lineTo(cx - lampW * 0.92, bodyTopY);
    ctx.quadraticCurveTo(cx - lampW * 0.72, domeTopY + 5 * lampScale, cx, domeTopY);
    ctx.closePath();
    ctx.fillStyle = brassGrad;
    ctx.fill();
    ctx.strokeStyle = '#fff3c4';
    ctx.lineWidth = 0.85;
    ctx.stroke();

    // Hexagonal lantern glass body (center wide facet + two angled side facets)
    const glassGrad = ctx.createRadialGradient(cx, cy, 1.5, cx, cy, lampH * 0.65);
    glassGrad.addColorStop(0, `rgba(255, 255, 248, ${(0.98 * (0.45 + glowPower * 0.55)).toFixed(3)})`);
    glassGrad.addColorStop(0.38, `rgba(255, 224, 126, ${(0.92 * (0.4 + glowPower * 0.6)).toFixed(3)})`);
    glassGrad.addColorStop(0.82, `rgba(212, 138, 34, ${(0.86 * (0.45 + glowPower * 0.55)).toFixed(3)})`);
    glassGrad.addColorStop(1, '#784812');

    // Outer hexagonal brass cage silhouette
    ctx.beginPath();
    ctx.moveTo(cx - lampW * 0.86, bodyTopY);
    ctx.lineTo(cx + lampW * 0.86, bodyTopY);
    ctx.lineTo(cx + lampW * 0.76, bodyBotY);
    ctx.lineTo(cx - lampW * 0.76, bodyBotY);
    ctx.closePath();
    ctx.fillStyle = glassGrad;
    ctx.fill();
    ctx.strokeStyle = '#ffeeb4';
    ctx.lineWidth = 1.25;
    ctx.stroke();

    // Vertical brass mullions dividing 3 faceted glass panes + pointed arch window tracery
    const mullionL = cx - lampW * 0.36;
    const mullionR = cx + lampW * 0.36;
    ctx.strokeStyle = '#9e6b16';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(mullionL, bodyTopY);
    ctx.lineTo(mullionL + 1.5 * lampScale, bodyBotY);
    ctx.moveTo(mullionR, bodyTopY);
    ctx.lineTo(mullionR - 1.5 * lampScale, bodyBotY);
    ctx.stroke();

    // Delicate miniature pointed arch etched in the central glass pane
    ctx.strokeStyle = 'rgba(255, 248, 224, 0.75)';
    ctx.lineWidth = 0.75;
    ctx.beginPath();
    ctx.moveTo(mullionL + 2 * lampScale, bodyBotY - 3 * lampScale);
    ctx.lineTo(mullionL + 2 * lampScale, bodyTopY + 11 * lampScale);
    ctx.quadraticCurveTo(cx, bodyTopY + 1 * lampScale, mullionR - 2 * lampScale, bodyTopY + 11 * lampScale);
    ctx.lineTo(mullionR - 2 * lampScale, bodyBotY - 3 * lampScale);
    ctx.stroke();

    // Upper & lower brass cornice collars
    ctx.fillStyle = brassGrad;
    ctx.fillRect(cx - lampW * 0.96, bodyTopY - 2 * lampScale, lampW * 1.92, 3.2 * lampScale);
    ctx.fillRect(cx - lampW * 0.86, bodyBotY - 1.5 * lampScale, lampW * 1.72, 3 * lampScale);

    // Tapered lower brass pedestal & teardrop finial
    ctx.beginPath();
    ctx.moveTo(cx - lampW * 0.76, bodyBotY + 1.5 * lampScale);
    ctx.lineTo(cx + lampW * 0.76, bodyBotY + 1.5 * lampScale);
    ctx.quadraticCurveTo(cx + lampW * 0.32, bodyBotY + 12 * lampScale, cx, bodyBotY + 21 * lampScale);
    ctx.quadraticCurveTo(cx - lampW * 0.32, bodyBotY + 12 * lampScale, cx - lampW * 0.76, bodyBotY + 1.5 * lampScale);
    ctx.closePath();
    ctx.fillStyle = brassGrad;
    ctx.fill();
    ctx.strokeStyle = '#ffefc0';
    ctx.lineWidth = 0.8;
    ctx.stroke();

    // Pure incandescent Noor flame core shining cleanly inside central lantern pane
    if (glowPower > 0.05) {
      drawStarGlyph(
        ctx,
        cx,
        cy + 1 * lampScale,
        8,
        10.5 * lampScale * glowPower,
        3.2 * lampScale * glowPower,
        elapsed * 0.35,
        '#ffffff',
        0.95
      );
    }

    ctx.restore();
  }

  ctx.restore();
}

/**
 * Act 3: Intricate Tezhip gilded strapwork corners, emerald-gold border pearls & shimmering
 * starlight dust weaving seamlessly into `drawConvergingCardFrame`.
 */
function drawAct3TezhipConvergence(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  cx: number,
  cy: number,
  weaveStars: WeaveStar[],
  dt: number,
  act3Progress: number,
  convergeProgress: number,
  alpha: number
): void {
  if (alpha <= 0.01) return;

  const cardW = Math.min(340, w * 0.62);
  const cardH = cardW * 1.45;
  const halfW = cardW / 2;
  const halfH = cardH / 2;
  const rx = cx - halfW;
  const ry = cy - halfH;
  const outerR = Math.min(w, h) * 0.44;
  const c = easeInOutSine(convergeProgress);

  // 1. Shimmering Starlight Dust Streams weaving from Girih outer geometry onto card perimeter
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (const p of weaveStars) {
    p.perimeterU = (p.perimeterU + p.speed * dt * (0.55 + c * 1.15)) % 1;
    p.angle += p.speed * 0.45 * dt;

    // Origin on rotating 16-fold Girih field
    const gx = cx + Math.cos(p.angle) * outerR * p.radiusNorm * (1.28 - c * 0.32);
    const gy = cy + Math.sin(p.angle) * outerR * p.radiusNorm * (1.28 - c * 0.32);

    // Destination along converging card border perimeter
    const target = sampleCardPerimeter(cx, cy, halfW, halfH, p.perimeterU);
    const x = lerp(gx, target.x, c);
    const y = lerp(gy, target.y, c);

    // Short silk-gold motion comet tail
    const prevTarget = sampleCardPerimeter(cx, cy, halfW, halfH, p.perimeterU - 0.024);
    const tx = lerp(gx - Math.sin(p.angle) * 14, prevTarget.x, c);
    const ty = lerp(gy + Math.cos(p.angle) * 14, prevTarget.y, c);

    const twinkle = 0.65 + 0.35 * Math.sin(act3Progress * 8 + p.phase);
    ctx.strokeStyle = p.color;
    ctx.globalAlpha = 0.72 * twinkle * alpha;
    ctx.lineWidth = p.size;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(tx, ty);
    ctx.lineTo(x, y);
    ctx.stroke();

    drawStarGlyph(ctx, x, y, 4, p.size * 2.1, p.size * 0.45, p.angle, '#fffaf0', 0.82 * twinkle * alpha);
  }
  ctx.restore();

  // 2. Shared Museum Converging Card Frame in 24K Gold, Lapis Cobalt & Sanctuary Emerald
  drawConvergingCardFrame(
    ctx,
    w,
    cx,
    cy,
    convergeProgress * alpha,
    '#ffefc0',
    '#2565bd',
    '#19a87e'
  );

  // 3. Intricate Tezhip 8-Fold Rub el Hizb Gilded Corner Strapwork Knots locking onto the 4 card corners
  const cornerT = smoothstep(0.18, 0.86, act3Progress) * alpha;
  if (cornerT > 0.01) {
    const cornerOffsets = [
      { x: rx + 22, y: ry + 22 },
      { x: rx + cardW - 22, y: ry + 22 },
      { x: rx + 22, y: ry + cardH - 22 },
      { x: rx + cardW - 22, y: ry + cardH - 22 },
    ];
    const knotR = 11.5 * (0.7 + 0.3 * cornerT);
    const knotHalf = knotR / Math.SQRT2;

    ctx.save();
    ctx.globalAlpha = cornerT;
    for (const pt of cornerOffsets) {
      ctx.save();
      ctx.translate(pt.x, pt.y);

      // Axis-aligned square + 45-degree rotated square (Rub el Hizb corner clasp)
      ctx.fillStyle = 'rgba(18, 52, 108, 0.55)';
      ctx.strokeStyle = '#ffefc0';
      ctx.lineWidth = 1.2;
      ctx.fillRect(-knotHalf, -knotHalf, knotHalf * 2, knotHalf * 2);
      ctx.strokeRect(-knotHalf, -knotHalf, knotHalf * 2, knotHalf * 2);

      ctx.rotate(Math.PI / 4);
      ctx.fillStyle = 'rgba(16, 106, 80, 0.46)';
      ctx.fillRect(-knotHalf, -knotHalf, knotHalf * 2, knotHalf * 2);
      ctx.strokeRect(-knotHalf, -knotHalf, knotHalf * 2, knotHalf * 2);

      // Center 8-point gold-and-emerald jewel
      drawStarGlyph(ctx, 0, 0, 8, knotR * 0.58, knotR * 0.22, 0, '#fff4cf', 0.95);
      ctx.fillStyle = '#22b588';
      ctx.beginPath();
      ctx.arc(0, 0, 2.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Fine emerald-and-gold dotted Tezhip border pearls racing along vertical rails
    const pearlCount = 16;
    for (let i = 1; i < pearlCount; i++) {
      const frac = i / pearlCount;
      if (frac > convergeProgress * 1.15) continue;
      const py = lerp(ry + 36, ry + cardH - 36, frac);
      const isEmerald = i % 2 === 0;
      ctx.fillStyle = isEmerald ? '#24ba8d' : '#ffefc0';
      ctx.beginPath();
      ctx.arc(rx + 8, py, isEmerald ? 1.5 : 1.25, 0, Math.PI * 2);
      ctx.arc(rx + cardW - 8, py, isEmerald ? 1.5 : 1.25, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }
}

/**
 * Update and draw settling gold-leaf, lapis & emerald starlight motes in Act 4 -> Triumph.
 * Returns true while any motes remain alive.
 */
function updateAndDrawSanctuaryMotes(
  ctx: CanvasRenderingContext2D,
  motes: SanctuaryMote[],
  dt: number
): boolean {
  if (motes.length === 0) return false;
  const drag = Math.exp(-dt * 2.5);
  let writeIdx = 0;

  for (let i = 0; i < motes.length; i++) {
    const m = motes[i];
    m.age += dt;
    if (m.age >= m.maxAge) continue;

    m.vx *= drag;
    m.vy = m.vy * drag + 38 * dt;
    m.x += m.vx * dt;
    m.y += m.vy * dt;
    m.rot += m.rotVel * dt;

    const life = 1 - m.age / m.maxAge;
    const alpha = Math.pow(life, 1.35) * 0.88;

    if (m.kind === 'leaf') {
      ctx.save();
      ctx.translate(m.x, m.y);
      ctx.rotate(m.rot);
      ctx.scale(1, Math.cos(m.age * 4.8));
      ctx.globalAlpha = alpha;
      ctx.fillStyle = m.color;
      ctx.fillRect(-m.size * 0.55, -m.size * 0.26, m.size * 1.1, m.size * 0.52);
      ctx.restore();
    } else if (m.kind === 'star8') {
      drawStarGlyph(ctx, m.x, m.y, 8, m.size, m.size * 0.34, m.rot, m.color, alpha);
    } else {
      drawStarGlyph(ctx, m.x, m.y, 4, m.size, m.size * 0.22, m.rot, m.color, alpha);
    }

    motes[writeIdx++] = m;
  }

  motes.length = writeIdx;
  return writeIdx > 0;
}

/**
 * Exclusive 4-Act Flagship Cinematic for Prophet Muhammad (UR · 穆罕默德 · 信仰与文明)
 *
 * STRICTLY ANICONIC Museum Film (~8.15s):
 * - Act 1 (星夜与新月): Tranquil Arabian lapis night, luminous crescent moon & pure starlight
 *   inscribing mathematical compass-arcs and interlocking rotated golden squares (Rub el Hizb).
 * - Act 2 (繁星织锦 · 智慧之光): Procedural 16-fold Islamic Girih Star Rosette (Shamsa) & recursive
 *   Alhambra tessellation in crushed lapis-lazuli, sanctuary emerald & 24K gold leaf, framed by a
 *   soaring pointed Mihrab arch and a suspended brass-and-glass sanctuary lamp igniting with Noor.
 * - Act 3 (泥金华盖): Intricate Tezhip gilded strapwork corners & starlight dust weaving seamlessly
 *   into `drawConvergingCardFrame` in 24K gold, lapis cobalt & sanctuary emerald.
 * - Act 4 -> Triumph: Warm luminous lapis-and-gold parchment dawn expands radially; weighted 3D UR
 *   card arrives; delicate gold-leaf starlight motes settle and rAF terminates cleanly.
 */
export const MuhammadRevealStage: React.FC<RevealStageProps> = ({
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
  const [beat, setBeat] = useState<MuhammadBeat>(reducedMotion ? 'act1' : 'extract');
  const [heroFlipped, setHeroFlipped] = useState(false);
  const [cardVisible, setCardVisible] = useState(false);
  const [headerVisible, setHeaderVisible] = useState(false);
  const [controlsReady, setControlsReady] = useState(false);
  const [epigraphMode, setEpigraphMode] = useState<'none' | 'night' | 'dawn'>('none');
  const [darknessLevel, setDarknessLevel] = useState(0);
  const [dawnRadius, setDawnRadius] = useState(0);
  const [climaxBloom, setClimaxBloom] = useState(0);
  const [act2MarginaliaAlpha, setAct2MarginaliaAlpha] = useState(0);
  const [cinematicRafActive, setCinematicRafActive] = useState(!reducedMotion);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const cameraContainerRef = useRef<HTMLDivElement>(null);
  const cameraRef = useRef(new CameraRig());
  const starsRef = useRef<DesertStar[]>([]);
  const weaveRef = useRef<WeaveStar[]>([]);
  const motesRef = useRef<SanctuaryMote[]>([]);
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
    starsRef.current = [];
    weaveRef.current = [];
    motesRef.current = [];

    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (canvas && ctx) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    }

    setBeat('triumph');
    setDarknessLevel(0);
    setDawnRadius(1);
    setClimaxBloom(0);
    setAct2MarginaliaAlpha(0);
    setEpigraphMode('dawn');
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
    setClimaxBloom(0);
    setAct2MarginaliaAlpha(0);
    setEpigraphMode('night');
    setCardVisible(false);
    setHeaderVisible(false);
    setControlsReady(false);
    soundEngine.playUrThemeCue('muhammad', 'act1');

    const t1 = window.setTimeout(() => {
      if (skippedRef.current) return;
      setBeat('act2');
      setAct2MarginaliaAlpha(0.86);
      soundEngine.playUrThemeCue('muhammad', 'act2');
    }, 750);

    const t2 = window.setTimeout(() => {
      if (skippedRef.current) return;
      setBeat('act4');
      setAct2MarginaliaAlpha(0);
      setDarknessLevel(0);
      setDawnRadius(1);
      setEpigraphMode('dawn');
      setCardVisible(true);
      setHeaderVisible(true);
      soundEngine.playUrThemeCue('muhammad', 'act4');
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
    setDawnRadius(0);
    setClimaxBloom(0);
    setAct2MarginaliaAlpha(0);
    setCinematicRafActive(true);

    const camera = cameraRef.current;
    camera.reset();
    starsRef.current = seedDesertStars(96);
    weaveRef.current = seedWeaveStars(76);
    motesRef.current = [];
    syncHighDpiCanvas(canvas, ctx);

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
        rafIdRef.current = 0;
        return;
      }

      // Clamped dt keeps physics smooth across frame drops; true wall-clock elapsed keeps musical cues locked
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
        soundEngine.playUrThemeCue('muhammad', 'breach');
        camera.triggerImpulse(2.8);
        camera.setTarget(1.03, 0, 0);
      }
      if (!fired.act1 && elapsed >= T_ACT1) {
        fired.act1 = true;
        setBeat('act1');
        setEpigraphMode('night');
        soundEngine.playUrThemeCue('muhammad', 'act1');
        camera.setTarget(1.06, 0, 6);
      }
      if (!fired.act2 && elapsed >= T_ACT2) {
        fired.act2 = true;
        setBeat('act2');
        soundEngine.playUrThemeCue('muhammad', 'act2');
        camera.triggerImpulse(1.8);
        camera.setTarget(1.01, 0, 0);
      }
      if (!fired.act3 && elapsed >= T_ACT3) {
        fired.act3 = true;
        setBeat('act3');
        setEpigraphMode('none');
        soundEngine.playUrThemeCue('muhammad', 'act3');
        camera.setTarget(1.04, 0, 0);
      }
      if (!fired.act4 && elapsed >= T_ACT4) {
        fired.act4 = true;
        setBeat('act4');
        setEpigraphMode('dawn');
        soundEngine.playUrThemeCue('muhammad', 'act4');
        camera.triggerImpulse(3.0);
        camera.setTarget(1.025, 0, 0);
        motesRef.current = spawnSanctuaryMotes(cx, cy);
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

      // ===== 3. CONTINUOUS ARABIAN LAPIS NIGHT -> LUMINOUS LAPIS-GOLD PARCHMENT DAWN =====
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
        nextBloom = Number((rise * fall * 0.9).toFixed(2));
      }
      if (Math.abs(nextBloom - lastBloom) >= 0.02) {
        lastBloom = nextBloom;
        setClimaxBloom(nextBloom);
      }

      const mgIn = smoothstep(T_ACT2 + 0.24, T_ACT2 + 0.72, elapsed);
      const mgOut = 1 - smoothstep(T_ACT3 - 0.24, T_ACT3 + 0.22, elapsed);
      const nextMg = Number((mgIn * mgOut).toFixed(2));
      if (Math.abs(nextMg - lastMarginalia) >= 0.02) {
        lastMarginalia = nextMg;
        setAct2MarginaliaAlpha(nextMg);
      }

      // ===== 4. CONTINUOUS HIGH-DPI CANVAS COMPOSITION =====
      ctx.clearRect(0, 0, w, h);

      // Ambient Arabian starfield persists smoothly from Act 1 through Act 3 dusk
      if (elapsed >= T_ACT1 - 0.2 && elapsed <= T_ACT4 + 0.5) {
        const starIn = smoothstep(T_ACT1 - 0.15, T_ACT1 + 0.3, elapsed);
        const starOut = 1 - smoothstep(T_ACT4 - 0.15, T_ACT4 + 0.45, elapsed);
        drawArabianStarfield(ctx, w, h, starsRef.current, elapsed, starIn * starOut);
      }

      // --- ACT 1: LUMINOUS CRESCENT MOON & RUB EL HIZB COMPASS CONSTRUCTION (1.28s – 3.35s) ---
      const crescentY = h * 0.165;
      const crescentR = Math.min(34, Math.max(20, unit * 0.044));
      let crescentStar = { starX: cx + crescentR * 0.38, starY: crescentY - crescentR * 0.22 };

      if (elapsed >= T_ACT1 - 0.16 && elapsed <= T_ACT3 + 0.35) {
        const moonIn = smoothstep(T_ACT1 - 0.12, T_ACT1 + 0.35, elapsed);
        const moonOut = 1 - smoothstep(T_ACT2 + 0.85, T_ACT3 + 0.25, elapsed);
        crescentStar = drawLuminousCrescent(ctx, cx, crescentY, crescentR, elapsed, moonIn * moonOut);
      }

      if (elapsed >= T_ACT1 - 0.1 && elapsed <= T_ACT2 + 0.42) {
        const act1In = smoothstep(T_ACT1 - 0.08, T_ACT1 + 0.18, elapsed);
        const act1Out = 1 - smoothstep(T_ACT2 + 0.04, T_ACT2 + 0.4, elapsed);
        const act1Progress = clamp01((elapsed - T_ACT1) / (T_ACT2 - T_ACT1));
        drawAct1RubElHizbConstruction(
          ctx,
          cx,
          cy,
          crescentStar.starX,
          crescentStar.starY,
          unit,
          act1Progress,
          act1In * act1Out
        );
      }

      // --- ACT 2: 16-FOLD GIRIH SHAMSA TESSELLATION, MIHRAB ARCH & SANCTUARY LAMP (2.82s – 6.55s) ---
      if (elapsed >= T_ACT2 - 0.18 && elapsed <= T_CARD_EMERGE + 0.18) {
        const act2In = smoothstep(T_ACT2 - 0.14, T_ACT2 + 0.28, elapsed);
        const act2Out = 1 - smoothstep(T_ACT4 - 0.06, T_CARD_EMERGE + 0.14, elapsed);
        const geomAlpha = act2In * act2Out;

        const unfoldProgress = clamp01((elapsed - (T_ACT2 - 0.04)) / (T_ACT3 - T_ACT2 + 0.1));
        const convergeProgress = smoothstep(T_ACT3 + 0.25, T_ACT4, elapsed);
        const mihrabRise = smoothstep(T_ACT2 + 0.12, T_ACT2 + 1.12, elapsed);
        const lampIgnite = smoothstep(T_ACT2 + 0.38, T_ACT2 + 1.38, elapsed);
        const lampFade = geomAlpha * (1 - smoothstep(T_ACT3 + 0.65, T_ACT4 + 0.05, elapsed) * 0.45);

        drawGirihShamsaTessellation(
          ctx,
          cx,
          cy,
          unit,
          unfoldProgress,
          convergeProgress,
          elapsed,
          lampIgnite,
          geomAlpha * (1 - convergeProgress * 0.36)
        );

        const { apexY } = drawMihrabSanctuaryArch(
          ctx,
          cx,
          cy,
          w,
          h,
          mihrabRise,
          convergeProgress,
          geomAlpha
        );

        drawSuspendedSanctuaryLamp(
          ctx,
          cx,
          cy,
          apexY + 4,
          unit,
          lampIgnite,
          elapsed,
          lampFade
        );
      }

      // --- ACT 3: TEZHIP GILDED STRAPWORK & CONVERGING CARD FRAME (4.62s – 6.62s) ---
      if (elapsed >= T_ACT3 - 0.12 && elapsed <= T_CARD_EMERGE + 0.22) {
        const a3In = smoothstep(T_ACT3 - 0.1, T_ACT3 + 0.24, elapsed);
        const a3Out = 1 - smoothstep(T_ACT4 - 0.02, T_CARD_EMERGE + 0.18, elapsed);
        const act3Progress = clamp01((elapsed - T_ACT3) / (T_ACT4 - T_ACT3));
        const convergeProgress = smoothstep(T_ACT3 + 0.18, T_ACT4, elapsed);

        drawAct3TezhipConvergence(
          ctx,
          w,
          h,
          cx,
          cy,
          weaveRef.current,
          dt,
          act3Progress,
          convergeProgress,
          a3In * a3Out
        );
      }

      // --- ACT 4 -> TRIUMPH: DELICATE GOLD-LEAF STARLIGHT MOTES SETTLING ---
      let motesAlive = false;
      if (elapsed >= T_ACT4) {
        motesAlive = updateAndDrawSanctuaryMotes(ctx, motesRef.current, dt);
      }

      // Once Triumph is reached and motes finish fading (or by safety cap), STOP rAF completely!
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
      data-testid="muhammad-reveal-stage"
      data-reveal-beat={beat}
      data-cinematic-raf={cinematicRafActive ? 'true' : 'false'}
      className={
        isFullCinemaDark
          ? 'fixed inset-0 z-50 pt-16 light-museum-table overflow-hidden flex flex-col items-center justify-center'
          : 'relative flex-1 w-full min-h-[calc(100vh-4rem)] overflow-hidden flex flex-col items-center justify-center'
      }
    >
      {/* ================= DEEP ARABIAN LAPIS NIGHT -> LUMINOUS LAPIS & GOLD PARCHMENT DAWN ================= */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          opacity: darknessLevel,
          background:
            dawnRadius > 0.01
              ? `radial-gradient(circle at 50% 48%, rgba(255, 245, 214, 0) ${(dawnRadius * 48).toFixed(1)}%, rgba(25, 69, 130, 0.78) ${(dawnRadius * 66 + 12).toFixed(1)}%, rgba(6, 14, 31, 0.96) ${(dawnRadius * 82 + 20).toFixed(1)}%, #040916 100%)`
              : 'radial-gradient(ellipse 74% 64% at 50% 44%, #0f234c 0%, #071229 48%, #060e1f 78%, #030712 100%)',
        }}
      />

      {/* Quiet Warm Parchment & Lapis-Gold Illumination Halo behind settled card (Triumph appreciation state) */}
      <div
        className="absolute inset-0 pointer-events-none transition-opacity duration-700"
        style={{
          opacity: cardVisible ? (beat === 'triumph' ? 0.62 : 0.88) : 0,
          background:
            'radial-gradient(circle 470px at 50% 48%, rgba(255, 244, 210, 0.76) 0%, rgba(232, 192, 98, 0.22) 40%, rgba(25, 69, 130, 0.08) 64%, transparent 80%)',
        }}
      />

      {/* BACK-STAGE WARM LUMINOUS LAPIS-GOLD CLIMAX BLOOM (sits behind card so Mihrab & lamp stay crisp!) */}
      {climaxBloom > 0.01 && (
        <div
          className="absolute inset-0 pointer-events-none z-10"
          style={{
            opacity: climaxBloom,
            background:
              'radial-gradient(circle 560px at 50% 48%, rgba(255, 250, 232, 0.96) 0%, rgba(246, 210, 118, 0.56) 38%, rgba(36, 98, 178, 0.22) 66%, rgba(24, 152, 116, 0.1) 82%, transparent 100%)',
          }}
        />
      )}

      {/* ================= CAMERA-CONTROLLED CINEMATIC STAGE ================= */}
      <div
        ref={cameraContainerRef}
        className="relative z-20 flex-1 w-full flex flex-col items-center justify-center will-change-transform"
      >
        {/* High-DPI Continuous Canvas (Crescent & Rub el Hizb -> 16-Fold Girih Shamsa, Mihrab & Lamp -> Tezhip Weave -> Motes) */}
        <canvas
          ref={canvasRef}
          className="absolute inset-0 w-full h-full pointer-events-none z-10"
        />

        {/* Reduced-Motion Reverent Static Sacred Geometry Stillness Emblem */}
        {reducedMotion && !cardVisible && (
          <div className="relative z-20 flex flex-col items-center justify-center pointer-events-none px-4">
            <svg viewBox="0 0 260 280" className="w-[210px] sm:w-[250px] h-auto" fill="none" aria-hidden="true">
              {/* Crescent Moon */}
              <path
                d="M 132 16 A 16 16 0 1 0 145 40 A 13 13 0 1 1 132 16 Z"
                fill="#ffefc0"
                fillOpacity="0.92"
              />
              {/* Pointed Mihrab Arch */}
              <path
                d="M 38 258 L 38 148 C 38 104, 78 72, 130 48 C 182 72, 222 104, 222 148 L 222 258"
                stroke="#f4cb66"
                strokeWidth="1.6"
                strokeOpacity="0.88"
              />
              {/* Rub el Hizb (two overlapping rotated squares) */}
              <rect
                x="84"
                y="112"
                width="92"
                height="92"
                stroke="#ffefc0"
                strokeWidth="1.15"
                fill="rgba(25, 69, 130, 0.36)"
              />
              <rect
                x="84"
                y="112"
                width="92"
                height="92"
                transform="rotate(45 130 158)"
                stroke="#24b588"
                strokeWidth="1.15"
                fill="rgba(15, 110, 82, 0.28)"
              />
              {/* Central Noor Radiance & Hanging Lamp */}
              <line x1="130" y1="50" x2="130" y2="128" stroke="#ffefc0" strokeWidth="1" strokeOpacity="0.8" />
              <circle cx="130" cy="158" r="24" fill="rgba(255, 232, 152, 0.35)" />
              <polygon
                points="120,144 140,144 137,172 123,172"
                fill="#ffe598"
                stroke="#fff7dc"
                strokeWidth="1.2"
              />
            </svg>
          </div>
        )}

        {/* ===== PHASE 0: SEAMLESS PHYSICAL EXTRACTION & SURPRISE UR BREACH ===== */}
        {showExtractionCard && !reducedMotion && (
          <UrExtractionOverlay
            pack={pack}
            totalCards={totalCards}
            runId={runId}
            isBreached={isBreached}
            breachAccentHex="#f4cb66"
            breachGlowRgba="rgba(244, 203, 102, 0.56)"
            breachLabel="✦ 检测到至高群星共鸣 · 智慧之光苏醒"
          />
        )}

        {/* ===== ACT 2 BAYT AL-HIKMA & SACRED GEOMETRY MARGINALIA OVERLAY ===== */}
        {act2MarginaliaAlpha > 0.01 && (
          <div
            className="absolute inset-0 pointer-events-none z-20 flex items-center justify-center"
            style={{ opacity: act2MarginaliaAlpha }}
            aria-hidden="true"
          >
            <div className="relative w-full max-w-4xl h-[440px] px-6">
              {/* Upper-Left Miniature Rub el Hizb Compass Construction Diagram (Desktop) */}
              <svg
                viewBox="0 0 180 130"
                className="hidden sm:block absolute top-8 left-8 w-[166px] h-[118px] opacity-85"
                fill="none"
              >
                <circle cx="90" cy="54" r="40" stroke="#76b2ff" strokeWidth="0.8" strokeDasharray="3 4" strokeOpacity="0.6" />
                <rect x="64" y="28" width="52" height="52" stroke="#f5d27a" strokeWidth="0.95" strokeOpacity="0.78" />
                <rect
                  x="64"
                  y="28"
                  width="52"
                  height="52"
                  transform="rotate(45 90 54)"
                  stroke="#36cfa0"
                  strokeWidth="0.95"
                  strokeOpacity="0.74"
                />
                <circle cx="90" cy="54" r="3" fill="#fff4cf" />
                <text
                  x="90"
                  y="116"
                  fill="#e8cb84"
                  fontSize="8.2"
                  fontFamily="JetBrains Mono, monospace"
                  textAnchor="middle"
                  letterSpacing="1.6"
                >
                  BAYT AL-HIKMA · BAGHDAD
                </text>
              </svg>

              {/* Upper-Right Core Sacred Geometry Marginalia */}
              <div className="absolute top-12 right-6 sm:right-12 text-right">
                <div className="font-mono-archival text-xs sm:text-base tracking-[0.18em] text-[#ffefc0]/94">
                  NOOR · 信仰与文明
                </div>
                <div className="font-mono-archival text-[10.5px] sm:text-xs tracking-[0.16em] text-[#9ec8ff]/82 mt-1">
                  SHAMSA · 16-FOLD GEOMETRY
                </div>
              </div>

              {/* Lower-Left Hijra Chronology Stamp */}
              <div className="hidden sm:block absolute bottom-20 left-12">
                <div className="font-mono-archival text-xs tracking-[0.22em] text-[#6ce0ba]/82">
                  HIJRA · 622 CE
                </div>
              </div>

              {/* Lower-Right Golden Age Centers of Learning */}
              <div className="hidden sm:block absolute bottom-20 right-12 text-right">
                <div className="font-editorial italic text-xs tracking-[0.18em] text-[#e8cb84]/78">
                  AL-JABR · CORDOBA · DAMASCUS · ALHAMBRA
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ===== ACT 4 & QUIET MUSEUM APPRECIATION: WEIGHTED HERO MUHAMMAD UR CARD ===== */}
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
            epigraph={MUHAMMAD_EPIGRAPH}
            inspectionHint="拖动倾斜细赏青金泥金边框与倾角显现的十六瓣星芒几何烫金 · 点击或横滑翻看背面档案"
            themeAccentColor="#194582"
            onViewAllResults={onViewAllResults}
            onDrawAgain={onDrawAgain}
          />
        )}
      </div>

      {/* ================= EDITORIAL SUBTITLE LAYER (ACTS 1–2 NIGHT & ACT 4 DAWN LEAD-IN) ================= */}
      {epigraphMode === 'night' && !cardVisible && (
        <div
          data-testid="muhammad-act-subtitle"
          className="absolute bottom-12 sm:bottom-16 inset-x-4 z-30 flex flex-col items-center text-center pointer-events-none"
        >
          <p className="font-editorial italic text-base sm:text-xl tracking-[0.2em] text-[#f7e8c2]/92 drop-shadow-[0_2px_16px_rgba(3,8,22,0.9)] transition-opacity duration-700">
            “星夜静默，新月悬空，智慧之光自几何中初启……”
          </p>
        </div>
      )}

      {epigraphMode === 'dawn' && !headerVisible && (
        <div
          data-testid="muhammad-dawn-epigraph"
          className="absolute bottom-12 sm:bottom-16 inset-x-4 z-30 flex flex-col items-center text-center pointer-events-none"
        >
          <p className="ur-banner-reveal font-editorial italic text-base sm:text-xl tracking-[0.18em] text-[#194582] drop-shadow-[0_2px_18px_rgba(255,248,224,0.96)]">
            {MUHAMMAD_EPIGRAPH}
          </p>
        </div>
      )}

      {/* ================= SKIP CINEMATIC BUTTON ================= */}
      {showSkip && <UrSkipButton darknessLevel={darknessLevel} onSkip={jumpToQuietTriumph} />}
    </div>
  );
};
