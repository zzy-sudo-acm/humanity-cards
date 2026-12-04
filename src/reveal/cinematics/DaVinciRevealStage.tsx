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

type DaVinciBeat = 'extract' | 'breach' | 'act1' | 'act2' | 'act3' | 'act4' | 'triumph';

// Seamless single-shot wall-clock timeline (~8.10s, synced tightly with urSoundThemes 'davinci')
const T_BREACH = 0.76;
const T_ACT1 = 1.44; // 镜像手稿：烛光深褐手稿纸 + 自右向左红垩反书与维特鲁威几何
const T_ACT2 = 3.04; // 二维跃入三维：手稿立体倾仰 + 木铜伞齿轮啮合 + 扑翼机双翼舒展振翅 + 黄金螺旋晕涂光
const T_ACT3 = 4.86; // 全才穹顶：擒纵轮环、黄金螺线与翼肋弧线汇聚为托斯卡纳鎏金卡框
const T_ACT4 = 6.40; // 无限可能：托斯卡纳暖金晨曦径向破晓 + 诗句先现
const T_CARD_EMERGE = 6.60; // 达·芬奇 UR 卡牌庄严浮现
const T_TRIUMPH = 8.10; // 静谧博物馆鉴赏态，红垩金尘落定并彻底停止 rAF

const PHI = (1 + Math.sqrt(5)) / 2;

interface ChalkMote {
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
  kind: 'dust' | 'star' | 'leaf';
}

interface AmbientEmber {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  phase: number;
}

/**
 * Perspective projection tilting a 2D parchment blueprint (x, y, z) backward by `pitchRad`
 * around the studio origin (cx, cy), letting a flat drawing elevate into 3D workshop space.
 */
function projectBlueprint3D(
  lx: number,
  ly: number,
  lz: number,
  pitchRad: number,
  cx: number,
  cy: number,
  focal: number
): { x: number; y: number; scale: number } {
  const cosP = Math.cos(pitchRad);
  const sinP = Math.sin(pitchRad);
  const yRot = ly * cosP - lz * sinP;
  const zRot = ly * sinP + lz * cosP;
  const denom = Math.max(120, focal - zRot);
  const scale = focal / denom;
  return {
    x: cx + lx * scale,
    y: cy + yRot * scale,
    scale,
  };
}

/**
 * Draw warm flickering Florentine beeswax candle chiaroscuro lighting & subtle laid-paper texture.
 */
function drawCandlelightAtmosphere(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  elapsed: number,
  alpha: number
): void {
  if (alpha <= 0.01) return;
  const flicker =
    1 +
    0.055 * Math.sin(elapsed * 9.4) +
    0.032 * Math.sin(elapsed * 17.8 + 1.1) +
    0.02 * Math.cos(elapsed * 26.3);
  const candleX = w * 0.16;
  const candleY = h * 0.16;
  const glowR = Math.max(w, h) * 0.72 * flicker;

  ctx.save();
  // Soft atmospheric candle warm bloom from upper-left Florentine workshop desk
  ctx.globalCompositeOperation = 'lighter';
  const flameGlow = ctx.createRadialGradient(candleX, candleY, 10, candleX, candleY, glowR);
  flameGlow.addColorStop(0, `rgba(255, 218, 138, ${(0.24 * alpha * flicker).toFixed(3)})`);
  flameGlow.addColorStop(0.25, `rgba(222, 128, 62, ${(0.13 * alpha).toFixed(3)})`);
  flameGlow.addColorStop(0.62, `rgba(138, 62, 28, ${(0.05 * alpha).toFixed(3)})`);
  flameGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = flameGlow;
  ctx.fillRect(0, 0, w, h);

  // Delicate laid-parchment horizontal texture lines catching grazing candlelight
  ctx.globalCompositeOperation = 'source-over';
  ctx.strokeStyle = `rgba(232, 194, 136, ${(0.045 * alpha).toFixed(3)})`;
  ctx.lineWidth = 0.75;
  const lineGap = Math.max(24, Math.round(h / 24));
  ctx.beginPath();
  for (let y = lineGap; y < h; y += lineGap) {
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
  }
  ctx.stroke();

  ctx.restore();
}

/**
 * Draw authentic right-to-left mirror-reversed Renaissance cursive script ribbons in sanguine chalk
 * & iron-gall ink, complete with a subtle glowing chalk-tip ember at the live writing frontier.
 */
function drawMirrorScriptRibbons(
  ctx: CanvasRenderingContext2D,
  w: number,
  cx: number,
  cy: number,
  unit: number,
  tAct1: number,
  alpha: number
): void {
  if (alpha <= 0.01) return;
  const halfSpan = Math.min(w * 0.39, 310);

  const lines = [
    {
      y: cy - unit * 0.28,
      startT: 0.06,
      endT: 0.34,
      text: 'Saper vedere · La natura è piena d’infinite ragioni',
      color: 'rgba(232, 122, 84, ',
      amp: 5.5,
      freq: 0.16,
    },
    {
      y: cy + unit * 0.27,
      startT: 0.24,
      endT: 0.56,
      text: 'Uccello è strumento operante per legge matematica',
      color: 'rgba(240, 206, 146, ',
      amp: 4.8,
      freq: 0.18,
    },
    {
      y: cy + unit * 0.33,
      startT: 0.44,
      endT: 0.78,
      text: 'Codex Atlanticus · Firenze · MCCCCXC · Leonardo',
      color: 'rgba(222, 114, 78, ',
      amp: 4.2,
      freq: 0.15,
    },
  ];

  ctx.save();
  for (let idx = 0; idx < lines.length; idx++) {
    const ln = lines[idx];
    const p = easeOutCubic(smoothstep(ln.startT, ln.endT, tAct1));
    if (p <= 0.01) continue;

    // Right-to-left reveal: starts at right edge (cx + halfSpan), writes leftward to (cx - halfSpan)
    const rightX = cx + halfSpan;
    const leftX = cx - halfSpan;
    const curX = lerp(rightX, leftX, p);

    // 1. Expressive calligraphic cursive chalk ribbon flowing right-to-left
    ctx.strokeStyle = `${ln.color}${(0.58 * alpha).toFixed(3)})`;
    ctx.lineWidth = 1.35;
    ctx.lineCap = 'round';
    ctx.beginPath();
    const samples = 72;
    let started = false;
    for (let s = 0; s <= samples; s++) {
      const frac = s / samples;
      if (frac > p) break;
      const px = lerp(rightX, leftX, frac);
      // Organic Renaissance hand-lettering ascenders/descenders rhythm
      const wave =
        Math.sin(frac * 46 + idx * 1.9) * ln.amp +
        Math.sin(frac * 112 + idx * 3.1) * (ln.amp * 0.42);
      const py = ln.y + wave;
      if (!started) {
        ctx.moveTo(px, py);
        started = true;
      } else {
        ctx.lineTo(px, py);
      }
    }
    ctx.stroke();

    // 2. Truly horizontally mirrored Renaissance notebook script revealed progressively right-to-left!
    ctx.save();
    ctx.beginPath();
    ctx.rect(curX, ln.y - 18, rightX - curX + 12, 36);
    ctx.clip();
    ctx.translate(cx, ln.y - 11);
    ctx.scale(-1, 1);
    ctx.font = `italic ${w < 540 ? 11 : 13.5}px "Cormorant Garamond", Georgia, serif`;
    ctx.textAlign = 'center';
    ctx.fillStyle = `${ln.color}${(0.76 * alpha).toFixed(3)})`;
    ctx.fillText(ln.text, 0, 0);
    ctx.restore();

    // 3. Glowing sanguine chalk nib spark at the active writing edge
    if (p > 0.02 && p < 0.98) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const nib = ctx.createRadialGradient(curX, ln.y, 0.5, curX, ln.y, 13);
      nib.addColorStop(0, `rgba(255, 240, 206, ${(0.95 * alpha).toFixed(3)})`);
      nib.addColorStop(0.42, `rgba(232, 114, 72, ${(0.55 * alpha).toFixed(3)})`);
      nib.addColorStop(1, 'rgba(232, 114, 72, 0)');
      ctx.fillStyle = nib;
      ctx.beginPath();
      ctx.arc(curX, ln.y, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }
  ctx.restore();
}

/**
 * Draw the Vitruvian Circle & Bottom-Tangent Square parchment blueprint, smoothly morphing
 * from flat 2D (pitch = 0) into receding 3D perspective (pitch > 0) as the invention elevates!
 */
function drawVitruvianBlueprint(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  drawProgress: number,
  tiltPitch: number,
  alpha: number
): void {
  if (alpha <= 0.01 || drawProgress <= 0.01) return;

  const focal = 680;
  const proj = (x: number, y: number, z = 0) =>
    projectBlueprint3D(x, y, z, tiltPitch, cx, cy, focal);

  ctx.save();
  ctx.globalAlpha = alpha;

  // 1. Aged parchment drafting border plate (tilts in 3D!)
  const padW = radius * 1.38;
  const padH = radius * 1.24;
  const pTL = proj(-padW, -padH);
  const pTR = proj(padW, -padH);
  const pBR = proj(padW, padH);
  const pBL = proj(-padW, padH);

  ctx.fillStyle = `rgba(54, 31, 18, ${(0.22 * smoothstep(0, 0.35, drawProgress)).toFixed(3)})`;
  ctx.strokeStyle = `rgba(222, 168, 104, ${(0.32 * drawProgress).toFixed(3)})`;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(pTL.x, pTL.y);
  ctx.lineTo(pTR.x, pTR.y);
  ctx.lineTo(pBR.x, pBR.y);
  ctx.lineTo(pBL.x, pBL.y);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Subtle architectural drafting grid lines on the tilted parchment plane
  const gridStep = radius * 0.4;
  ctx.strokeStyle = `rgba(218, 142, 92, ${(0.14 * drawProgress).toFixed(3)})`;
  ctx.lineWidth = 0.65;
  ctx.beginPath();
  for (let gx = -2; gx <= 2; gx++) {
    const a = proj(gx * gridStep, -padH * 0.92);
    const b = proj(gx * gridStep, padH * 0.92);
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
  }
  for (let gy = -2; gy <= 2; gy++) {
    const a = proj(-padW * 0.92, gy * gridStep);
    const b = proj(padW * 0.92, gy * gridStep);
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
  }
  ctx.stroke();

  // 2. Vitruvian Circle (sweeps counter-clockwise / right-to-left in sanguine chalk & gold)
  const circleSweep = easeInOutSine(smoothstep(0.05, 0.66, drawProgress));
  if (circleSweep > 0.01) {
    const segs = 90;
    const maxSeg = Math.max(2, Math.floor(segs * circleSweep));
    ctx.strokeStyle = 'rgba(242, 198, 128, 0.86)';
    ctx.lineWidth = 1.65;
    ctx.beginPath();
    for (let i = 0; i <= maxSeg; i++) {
      const ang = -Math.PI * 0.25 - (i / segs) * Math.PI * 2;
      const p = proj(Math.cos(ang) * radius, Math.sin(ang) * radius);
      if (i === 0) ctx.moveTo(p.x, p.y);
      else ctx.lineTo(p.x, p.y);
    }
    ctx.stroke();

    // Inner compass measurement arc (sanguine red-chalk)
    ctx.strokeStyle = 'rgba(218, 102, 66, 0.56)';
    ctx.lineWidth = 0.95;
    ctx.setLineDash([4, 5]);
    ctx.beginPath();
    for (let i = 0; i <= maxSeg; i++) {
      const ang = -Math.PI * 0.25 - (i / segs) * Math.PI * 2;
      const p = proj(Math.cos(ang) * radius * 0.91, Math.sin(ang) * radius * 0.91);
      if (i === 0) ctx.moveTo(p.x, p.y);
      else ctx.lineTo(p.x, p.y);
    }
    ctx.stroke();
    ctx.setLineDash([]);
  }

  // 3. Bottom-tangent Vitruvian Square (authentic Leonardo ratio: side ≈ 1.65 * radius, bottom at +radius)
  const sqProgress = easeOutCubic(smoothstep(0.32, 0.88, drawProgress));
  if (sqProgress > 0.01) {
    const sqSide = radius * 1.64;
    const sqHalf = sqSide * 0.5;
    const sqBot = radius;
    const sqTop = sqBot - sqSide;
    const sqPts = [
      proj(sqHalf, sqTop), // top-right (Leonardo draws right-to-left!)
      proj(-sqHalf, sqTop), // top-left
      proj(-sqHalf, sqBot), // bottom-left
      proj(sqHalf, sqBot), // bottom-right
      proj(sqHalf, sqTop),
    ];

    const totalEdges = 4;
    const edgeProg = sqProgress * totalEdges;
    ctx.strokeStyle = 'rgba(228, 114, 72, 0.88)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(sqPts[0].x, sqPts[0].y);
    for (let e = 0; e < totalEdges; e++) {
      const ep = clamp01(edgeProg - e);
      if (ep <= 0) break;
      const sx = lerp(sqPts[e].x, sqPts[e + 1].x, ep);
      const sy = lerp(sqPts[e].y, sqPts[e + 1].y, ep);
      ctx.lineTo(sx, sy);
    }
    ctx.stroke();

    // Vitruvian proportion axes & outstretched spread diagonals
    if (sqProgress > 0.55) {
      const diagA = smoothstep(0.55, 1, sqProgress);
      ctx.strokeStyle = `rgba(244, 212, 152, ${(0.44 * diagA).toFixed(3)})`;
      ctx.lineWidth = 0.85;
      ctx.setLineDash([3, 4]);
      const diagPairs: [[number, number], [number, number]][] = [
        [
          [0, -radius],
          [0, radius],
        ],
        [
          [-sqHalf, (sqTop + sqBot) * 0.5],
          [sqHalf, (sqTop + sqBot) * 0.5],
        ],
        [
          [-sqHalf * 0.88, sqTop + sqSide * 0.14],
          [sqHalf * 0.88, sqBot - sqSide * 0.04],
        ],
        [
          [sqHalf * 0.88, sqTop + sqSide * 0.14],
          [-sqHalf * 0.88, sqBot - sqSide * 0.04],
        ],
      ];
      ctx.beginPath();
      for (const [[x1, y1], [x2, y2]] of diagPairs) {
        const p1 = proj(x1, y1);
        const p2 = proj(x2, y2);
        ctx.moveTo(p1.x, p1.y);
        ctx.lineTo(p2.x, p2.y);
      }
      ctx.stroke();
      ctx.setLineDash([]);
    }
  }

  // Navel origin brass compass pin
  const origin = proj(0, 0);
  ctx.fillStyle = '#fff2cc';
  ctx.beginPath();
  ctx.arc(origin.x, origin.y, 2.8 * origin.scale, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

/**
 * Draw a detailed Florentine wooden-and-brass clockwork bevel gear rotating in place.
 */
function drawClockworkBevelGear(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  outerR: number,
  teeth: number,
  angle: number,
  alpha: number,
  isWalnutWood: boolean
): void {
  if (alpha <= 0.01 || outerR <= 4) return;
  const rootR = outerR * 0.82;
  const innerRimR = outerR * 0.64;
  const hubR = outerR * 0.22;
  const step = (Math.PI * 2) / teeth;
  const halfT = step * 0.22;
  const bevel = step * 0.07;

  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.globalAlpha = alpha;

  // Gear toothed body
  ctx.beginPath();
  for (let i = 0; i < teeth; i++) {
    const a = i * step;
    const p0x = Math.cos(a - halfT - bevel) * rootR;
    const p0y = Math.sin(a - halfT - bevel) * rootR;
    const p1x = Math.cos(a - halfT) * outerR;
    const p1y = Math.sin(a - halfT) * outerR;
    const p2x = Math.cos(a + halfT) * outerR;
    const p2y = Math.sin(a + halfT) * outerR;
    const p3x = Math.cos(a + halfT + bevel) * rootR;
    const p3y = Math.sin(a + halfT + bevel) * rootR;
    if (i === 0) ctx.moveTo(p0x, p0y);
    else ctx.lineTo(p0x, p0y);
    ctx.lineTo(p1x, p1y);
    ctx.lineTo(p2x, p2y);
    ctx.lineTo(p3x, p3y);
  }
  ctx.closePath();

  const gearGrad = ctx.createRadialGradient(-outerR * 0.2, -outerR * 0.25, hubR, 0, 0, outerR);
  if (isWalnutWood) {
    gearGrad.addColorStop(0, 'rgba(182, 118, 62, 0.72)');
    gearGrad.addColorStop(0.55, 'rgba(116, 62, 30, 0.78)');
    gearGrad.addColorStop(1, 'rgba(62, 30, 14, 0.85)');
  } else {
    gearGrad.addColorStop(0, 'rgba(255, 236, 178, 0.78)');
    gearGrad.addColorStop(0.5, 'rgba(206, 152, 72, 0.72)');
    gearGrad.addColorStop(1, 'rgba(118, 68, 28, 0.8)');
  }
  ctx.fillStyle = gearGrad;
  ctx.fill();
  ctx.strokeStyle = isWalnutWood ? 'rgba(244, 206, 138, 0.86)' : 'rgba(255, 240, 194, 0.92)';
  ctx.lineWidth = 1.25;
  ctx.stroke();

  // Hollow inner bevel cutout (carved spokes)
  ctx.fillStyle = 'rgba(18, 11, 7, 0.78)';
  ctx.beginPath();
  ctx.arc(0, 0, innerRimR, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(232, 178, 102, 0.65)';
  ctx.lineWidth = 1;
  ctx.stroke();

  // Cross bevel spokes
  const spokeCount = teeth >= 16 ? 6 : 4;
  ctx.strokeStyle = isWalnutWood ? 'rgba(214, 156, 88, 0.84)' : 'rgba(250, 224, 154, 0.9)';
  ctx.lineWidth = Math.max(2, outerR * 0.085);
  ctx.beginPath();
  for (let s = 0; s < spokeCount; s++) {
    const sa = (s * Math.PI * 2) / spokeCount;
    ctx.moveTo(Math.cos(sa) * hubR, Math.sin(sa) * hubR);
    ctx.lineTo(Math.cos(sa) * innerRimR, Math.sin(sa) * innerRimR);
  }
  ctx.stroke();

  // Central brass axle boss & pin
  ctx.fillStyle = '#361b0d';
  ctx.strokeStyle = '#ffefc4';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(0, 0, hubR, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#fff4d4';
  ctx.beginPath();
  ctx.arc(0, 0, Math.max(2.2, hubR * 0.36), 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

/**
 * Draw Leonardo's full-span symmetrical mechanical Ornithopter flying-machine wings unfolding
 * smoothly on both sides and executing two majestic articulated wingbeats!
 */
function drawOrnithopterWings(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  wingSpan: number,
  unfoldProgress: number,
  wingbeatPhase: number,
  alpha: number
): void {
  if (alpha <= 0.01 || unfoldProgress <= 0.01) return;

  const unfold = easeOutCubic(unfoldProgress);
  // Two articulated sinusoidal wingbeats with delayed wrist-flex lag (true avian biomechanics!)
  const flapAmp = smoothstep(0.18, 0.55, unfoldProgress);
  const shoulderAngle = -0.18 + Math.sin(wingbeatPhase) * 0.34 * flapAmp;
  const outerWristFlex = Math.sin(wingbeatPhase - 0.65) * 0.28 * flapAmp;

  ctx.save();
  ctx.globalAlpha = alpha;

  for (const side of [-1, 1] as const) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(side, 1);

    const innerLen = wingSpan * 0.44 * unfold;
    const outerLen = wingSpan * 0.56 * unfold;

    const elbowX = Math.cos(shoulderAngle) * innerLen;
    const elbowY = Math.sin(shoulderAngle) * innerLen - wingSpan * 0.08 * unfold;

    const tipAngle = shoulderAngle - 0.22 + outerWristFlex;
    const tipX = elbowX + Math.cos(tipAngle) * outerLen;
    const tipY = elbowY + Math.sin(tipAngle) * outerLen;

    // 5 radiating curved pinion ribs fanning downward-outward from elbow & wrist joints
    const ribSpecs = [
      { ax: elbowX * 0.45, ay: elbowY * 0.45, len: wingSpan * 0.32, ang: shoulderAngle + 1.05 },
      { ax: elbowX * 0.82, ay: elbowY * 0.82, len: wingSpan * 0.38, ang: shoulderAngle + 0.88 },
      { ax: elbowX, ay: elbowY, len: wingSpan * 0.45, ang: tipAngle + 0.72 },
      { ax: lerp(elbowX, tipX, 0.35), ay: lerp(elbowY, tipY, 0.35), len: wingSpan * 0.44, ang: tipAngle + 0.5 },
      { ax: lerp(elbowX, tipX, 0.68), ay: lerp(elbowY, tipY, 0.68), len: wingSpan * 0.36, ang: tipAngle + 0.28 },
    ];

    const ribTips = ribSpecs.map((r) => ({
      ax: r.ax,
      ay: r.ay,
      tx: r.ax + Math.cos(r.ang) * r.len * unfold,
      ty: r.ay + Math.sin(r.ang) * r.len * unfold,
    }));

    // 1. Translucent stretched oiled-linen parchment wing membrane illuminated by Tuscan chiaroscuro
    const memGrad = ctx.createLinearGradient(0, -wingSpan * 0.25, tipX, tipY + wingSpan * 0.2);
    memGrad.addColorStop(0, 'rgba(248, 214, 148, 0.24)');
    memGrad.addColorStop(0.55, 'rgba(208, 122, 68, 0.16)');
    memGrad.addColorStop(1, 'rgba(128, 58, 28, 0.05)');
    ctx.fillStyle = memGrad;
    ctx.beginPath();
    ctx.moveTo(0, 6);
    ctx.quadraticCurveTo(elbowX * 0.5, elbowY - 12 * unfold, elbowX, elbowY);
    ctx.quadraticCurveTo(lerp(elbowX, tipX, 0.5), lerp(elbowY, tipY, 0.5) - 10 * unfold, tipX, tipY);
    // Scalloped bat/avian trailing edge between rib tips
    for (let i = ribTips.length - 1; i >= 0; i--) {
      const rt = ribTips[i];
      const prevX = i === ribTips.length - 1 ? tipX : ribTips[i + 1].tx;
      const prevY = i === ribTips.length - 1 ? tipY : ribTips[i + 1].ty;
      const ctrlX = (prevX + rt.tx) * 0.5 - 6 * unfold;
      const ctrlY = (prevY + rt.ty) * 0.5 - 10 * unfold;
      ctx.quadraticCurveTo(ctrlX, ctrlY, rt.tx, rt.ty);
    }
    ctx.quadraticCurveTo(ribTips[0].tx * 0.45, ribTips[0].ty * 0.65, 0, 18);
    ctx.closePath();
    ctx.fill();

    // Scalloped parchment hem edge stroke
    ctx.strokeStyle = 'rgba(246, 208, 142, 0.58)';
    ctx.lineWidth = 1;
    ctx.stroke();

    // 2. Articulated curved wooden pinion ribs
    for (let i = 0; i < ribTips.length; i++) {
      const rt = ribTips[i];
      ctx.strokeStyle = i >= 2 ? 'rgba(244, 206, 138, 0.84)' : 'rgba(218, 152, 86, 0.78)';
      ctx.lineWidth = 1.45 - i * 0.12;
      ctx.beginPath();
      ctx.moveTo(rt.ax, rt.ay);
      ctx.quadraticCurveTo(
        (rt.ax + rt.tx) * 0.5 + 8,
        (rt.ay + rt.ty) * 0.5 - 6,
        rt.tx,
        rt.ty
      );
      ctx.stroke();

      // Pinion tip feather highlight
      ctx.fillStyle = 'rgba(255, 240, 198, 0.85)';
      ctx.beginPath();
      ctx.arc(rt.tx, rt.ty, 1.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // 3. Fine brass pulley rigging tendons connecting fuselage cam to wing spars
    ctx.strokeStyle = 'rgba(226, 128, 76, 0.52)';
    ctx.lineWidth = 0.85;
    ctx.setLineDash([3, 3]);
    ctx.beginPath();
    ctx.moveTo(0, 16);
    ctx.lineTo(elbowX, elbowY);
    ctx.moveTo(0, 16);
    ctx.lineTo(lerp(elbowX, tipX, 0.52), lerp(elbowY, tipY, 0.52));
    ctx.stroke();
    ctx.setLineDash([]);

    // 4. Primary sculpted walnut-and-brass leading-edge wing spar
    const sparGrad = ctx.createLinearGradient(0, 0, tipX, tipY);
    sparGrad.addColorStop(0, '#ffeec2');
    sparGrad.addColorStop(0.45, '#dfa152');
    sparGrad.addColorStop(1, '#f7dfa8');
    ctx.strokeStyle = sparGrad;
    ctx.lineWidth = 3.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(elbowX * 0.5, elbowY - 12 * unfold, elbowX, elbowY);
    ctx.quadraticCurveTo(lerp(elbowX, tipX, 0.5), lerp(elbowY, tipY, 0.5) - 10 * unfold, tipX, tipY);
    ctx.stroke();

    // Brass mechanical knuckle hinges
    ctx.fillStyle = '#33190c';
    ctx.strokeStyle = '#fff0c6';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(elbowX, elbowY, 4.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#fff5d6';
    ctx.beginPath();
    ctx.arc(tipX, tipY, 2.2, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  ctx.restore();
}

/**
 * Draw blooming Golden Ratio Spiral (φ) with warm Tuscan oil sfumato chiaroscuro glow.
 */
function drawSfumatoGoldenSpiral(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  maxR: number,
  progress: number,
  rotOffset: number,
  alpha: number
): void {
  if (alpha <= 0.01 || progress <= 0.01) return;
  const maxTheta = Math.PI * 2.85 * easeOutCubic(progress);
  const steps = 110;
  const rStart = maxR * 0.055;

  ctx.save();
  ctx.globalCompositeOperation = 'lighter';

  // Warm Tuscan sfumato chiaroscuro core halo
  const sfumato = ctx.createRadialGradient(cx, cy, 4, cx, cy, maxR * 1.15);
  sfumato.addColorStop(0, `rgba(255, 232, 174, ${(0.28 * progress * alpha).toFixed(3)})`);
  sfumato.addColorStop(0.38, `rgba(222, 134, 68, ${(0.15 * progress * alpha).toFixed(3)})`);
  sfumato.addColorStop(0.76, `rgba(156, 66, 36, ${(0.05 * progress * alpha).toFixed(3)})`);
  sfumato.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = sfumato;
  ctx.beginPath();
  ctx.arc(cx, cy, maxR * 1.15, 0, Math.PI * 2);
  ctx.fill();

  const grad = ctx.createLinearGradient(cx - maxR, cy - maxR, cx + maxR, cy + maxR);
  grad.addColorStop(0, `rgba(222, 108, 68, ${(0.52 * alpha).toFixed(3)})`);
  grad.addColorStop(0.5, `rgba(248, 206, 126, ${(0.88 * alpha).toFixed(3)})`);
  grad.addColorStop(1, `rgba(255, 248, 224, ${(0.96 * alpha).toFixed(3)})`);

  ctx.strokeStyle = grad;
  ctx.lineWidth = 2.1;
  ctx.lineCap = 'round';
  ctx.beginPath();
  let tipX = cx;
  let tipY = cy;
  for (let i = 0; i <= steps; i++) {
    const theta = (i / steps) * maxTheta;
    const r = rStart * Math.pow(PHI, (2 * theta) / Math.PI);
    if (r > maxR * 1.24) break;
    const x = cx + Math.cos(theta + rotOffset) * r;
    const y = cy + Math.sin(theta + rotOffset) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
    tipX = x;
    tipY = y;
  }
  ctx.stroke();

  // Leading golden ember point
  const ember = ctx.createRadialGradient(tipX, tipY, 0.5, tipX, tipY, 12);
  ember.addColorStop(0, `rgba(255, 252, 236, ${(0.96 * alpha).toFixed(3)})`);
  ember.addColorStop(0.45, `rgba(242, 178, 92, ${(0.48 * alpha).toFixed(3)})`);
  ember.addColorStop(1, 'rgba(242, 178, 92, 0)');
  ctx.fillStyle = ember;
  ctx.beginPath();
  ctx.arc(tipX, tipY, 12, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

/**
 * Draw Act 3 Polymath Dome: rotating mechanical escapement rings, golden spiral curves, and
 * ornithopter wing-rib arcs converging cleanly into Tuscan gold, sanguine & bronze card frame!
 */
function drawPolymathDomeConvergence(
  ctx: CanvasRenderingContext2D,
  w: number,
  cx: number,
  cy: number,
  act3Progress: number,
  convergeProgress: number,
  elapsed: number,
  alpha: number
): void {
  if (alpha <= 0.01) return;
  const cardW = Math.min(340, w * 0.62);
  const cardH = cardW * 1.45;
  const rx = cx - cardW / 2;
  const ry = cy - cardH / 2;

  const reveal = easeOutCubic(smoothstep(0.0, 0.52, act3Progress));
  const outerFade = 1 - smoothstep(0.62, 1.0, convergeProgress) * 0.64;

  ctx.save();
  ctx.globalAlpha = alpha;

  // 1. Coaxial counter-rotating Renaissance mechanical escapement rings
  const ringConfigs = [
    { r: cardW * 0.54, teeth: 28, dir: 1, speed: 0.42, color: 'rgba(247, 223, 168, ' },
    { r: cardW * 0.78, teeth: 36, dir: -1, speed: 0.28, color: 'rgba(224, 118, 76, ' },
    { r: cardW * 1.02, teeth: 48, dir: 1, speed: 0.18, color: 'rgba(196, 146, 84, ' },
  ];

  for (let i = 0; i < ringConfigs.length; i++) {
    const rc = ringConfigs[i];
    const rad = rc.r * lerp(1.24, 0.96, convergeProgress);
    const rot = elapsed * rc.speed * rc.dir;
    const rAlpha = (0.34 + (i === 0 ? 0.22 : 0)) * reveal * outerFade;

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(rot);
    ctx.strokeStyle = `${rc.color}${rAlpha.toFixed(3)})`;
    ctx.lineWidth = i === 0 ? 1.35 : 0.95;
    ctx.beginPath();
    ctx.arc(0, 0, rad, 0, Math.PI * 2);
    ctx.stroke();

    // Escapement ratchet teeth along perimeter
    const toothLen = i === 1 ? 7.5 : 5.5;
    ctx.beginPath();
    for (let t = 0; t < rc.teeth; t++) {
      const a = (t * Math.PI * 2) / rc.teeth;
      ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
      ctx.lineTo(Math.cos(a + 0.04 * rc.dir) * (rad + toothLen), Math.sin(a + 0.04 * rc.dir) * (rad + toothLen));
    }
    ctx.stroke();
    ctx.restore();
  }

  // 2. Folding twin ornithopter wing-rib arcs embracing the left & right card flanks
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (const side of [-1, 1] as const) {
    for (let k = 0; k < 4; k++) {
      const spreadX = lerp(cardW * (0.98 + k * 0.14), cardW * 0.52, easeInOutSine(convergeProgress));
      const arcTopY = ry + cardH * (0.08 + k * 0.06);
      const arcBotY = ry + cardH * (0.92 - k * 0.05);
      const ctrlX = cx + side * spreadX;

      ctx.strokeStyle =
        k % 2 === 0
          ? `rgba(247, 223, 168, ${(0.55 * reveal * outerFade).toFixed(3)})`
          : `rgba(222, 114, 72, ${(0.48 * reveal * outerFade).toFixed(3)})`;
      ctx.lineWidth = 1.45 - k * 0.2;
      ctx.beginPath();
      ctx.moveTo(cx + side * cardW * 0.5, arcTopY);
      ctx.quadraticCurveTo(ctrlX, cy, cx + side * cardW * 0.5, arcBotY);
      ctx.stroke();
    }
  }
  ctx.restore();

  // 3. Dual mirrored Golden Spiral arms swirling gently into the card core
  drawSfumatoGoldenSpiral(
    ctx,
    cx,
    cy,
    cardW * lerp(0.84, 0.56, convergeProgress),
    reveal,
    -Math.PI * 0.7 + elapsed * 0.45,
    alpha * outerFade * 0.85
  );

  // 4. Precision Renaissance proportional-divider corner locks on the 4 card corners
  if (convergeProgress > 0.12) {
    const lockA = smoothstep(0.12, 0.78, convergeProgress);
    const corners = [
      { x: rx, y: ry },
      { x: rx + cardW, y: ry },
      { x: rx + cardW, y: ry + cardH },
      { x: rx, y: ry + cardH },
    ];
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const c of corners) {
      ctx.strokeStyle = `rgba(247, 223, 168, ${(0.88 * lockA).toFixed(3)})`;
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.arc(c.x, c.y, 10 * (1.42 - lockA * 0.42), 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = `rgba(255, 246, 218, ${(0.92 * lockA).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(c.x, c.y, 2.3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // 5. Converging Tuscan gold, sanguine chalk & bronze UR Card Frame
  drawConvergingCardFrame(
    ctx,
    w,
    cx,
    cy,
    convergeProgress,
    '#f7dfa8',
    '#de7046',
    '#a86730'
  );

  ctx.restore();
}

/**
 * Exclusive 4-Act Flagship Cinematic for Leonardo da Vinci (UR · 莱昂纳多·达·芬奇 · 无限的可能)
 *
 * Wall-clock synced timeline (~8.10s) + clamped deltaTime physics:
 * - Act 1 (镜像手稿): Candlelit dark Florentine sepia drafting table; right-to-left sanguine chalk
 *   mirror-script ribbons, compass arcs, and 2D Vitruvian circle & square drawing live!
 * - Act 2 (二维跃入三维): 2D parchment blueprint physically tilts into 3D perspective; interlocking
 *   wooden-and-brass clockwork bevel gears spin; full-span mechanical Ornithopter wings unfold &
 *   execute two articulated wingbeats; Golden Ratio Spiral blooms in Tuscan oil sfumato light!
 * - Act 3 (全才穹顶): Mechanical escapement rings, golden spirals & wing-rib arcs converge into UR frame.
 * - Act 4 -> Triumph: Warm Tuscan sunlit chiaroscuro dawn -> weighted 3D Da Vinci UR card -> settling chalk motes & rAF stop.
 */
export const DaVinciRevealStage: React.FC<RevealStageProps> = ({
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
  const [beat, setBeat] = useState<DaVinciBeat>(reducedMotion ? 'act1' : 'extract');
  const [heroFlipped, setHeroFlipped] = useState(false);
  const [cardVisible, setCardVisible] = useState(false);
  const [headerVisible, setHeaderVisible] = useState(false);
  const [controlsReady, setControlsReady] = useState(false);
  const [epigraphMode, setEpigraphMode] = useState<'none' | 'codex' | 'infinite'>('none');
  const [darknessLevel, setDarknessLevel] = useState(0);
  const [dawnRadius, setDawnRadius] = useState(0);
  const [climaxBloom, setClimaxBloom] = useState(0);
  const [act2MarginaliaAlpha, setAct2MarginaliaAlpha] = useState(0);
  const [cinematicRafActive, setCinematicRafActive] = useState(true);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const cameraContainerRef = useRef<HTMLDivElement>(null);
  const cameraRef = useRef(new CameraRig());
  const embersRef = useRef<AmbientEmber[]>([]);
  const motesRef = useRef<ChalkMote[]>([]);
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
    setEpigraphMode('infinite');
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
    setEpigraphMode('codex');
    setCardVisible(false);
    setHeaderVisible(false);
    setControlsReady(false);
    soundEngine.playUrThemeCue('davinci', 'act1');

    const t1 = window.setTimeout(() => {
      if (skippedRef.current) return;
      setBeat('act2');
      setAct2MarginaliaAlpha(0.88);
      soundEngine.playUrThemeCue('davinci', 'act2');
    }, 750);

    const t2 = window.setTimeout(() => {
      if (skippedRef.current) return;
      setBeat('act4');
      setAct2MarginaliaAlpha(0);
      setDarknessLevel(0);
      setDawnRadius(1);
      setEpigraphMode('infinite');
      setCardVisible(true);
      setHeaderVisible(true);
      soundEngine.playUrThemeCue('davinci', 'act4');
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
    const embers: AmbientEmber[] = [];
    for (let i = 0; i < 44; i++) {
      embers.push({
        x: Math.random() * initSize.w,
        y: Math.random() * initSize.h,
        vx: (Math.random() - 0.35) * 10,
        vy: -5 - Math.random() * 10,
        size: 0.9 + Math.random() * 1.8,
        alpha: 0.16 + Math.random() * 0.38,
        phase: Math.random() * Math.PI * 2,
      });
    }
    embersRef.current = embers;

    const spawnChalkDustBloom = (cx: number, cy: number) => {
      const palette = ['#fff3cf', '#f2c97a', '#de764c', '#fae3b2', '#c88342'];
      const motes: ChalkMote[] = [];
      for (let i = 0; i < 58; i++) {
        const ang = (Math.PI * 2 * i) / 58 + (Math.random() - 0.5) * 0.16;
        const speed = 95 + Math.random() * 290;
        motes.push({
          x: cx + (Math.random() - 0.5) * 24,
          y: cy + (Math.random() - 0.5) * 24,
          vx: Math.cos(ang) * speed,
          vy: Math.sin(ang) * speed - 24,
          size: 2.2 + Math.random() * 3.8,
          color: palette[i % palette.length],
          age: 0,
          maxAge: 1.5 + Math.random() * 1.15,
          rot: Math.random() * Math.PI * 2,
          rotVel: (Math.random() - 0.5) * 3.6,
          kind: i % 3 === 0 ? 'leaf' : i % 2 === 0 ? 'dust' : 'star',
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

    // Clamped dt integrated clockwork gear angle
    let gearPhase = 0;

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
        soundEngine.playUrThemeCue('davinci', 'breach');
        camera.triggerImpulse(2.6);
        camera.setTarget(1.028, 0, 0);
      }
      if (!fired.act1 && elapsed >= T_ACT1) {
        fired.act1 = true;
        setBeat('act1');
        setEpigraphMode('codex');
        soundEngine.playUrThemeCue('davinci', 'act1');
        camera.setTarget(1.052, 0, 6);
      }
      if (!fired.act2 && elapsed >= T_ACT2) {
        fired.act2 = true;
        setBeat('act2');
        soundEngine.playUrThemeCue('davinci', 'act2');
        camera.triggerImpulse(2.0);
        camera.setTarget(1.012, 0, -4);
      }
      if (!fired.act3 && elapsed >= T_ACT3) {
        fired.act3 = true;
        setBeat('act3');
        setEpigraphMode('none');
        soundEngine.playUrThemeCue('davinci', 'act3');
        camera.setTarget(1.042, 0, 0);
      }
      if (!fired.act4 && elapsed >= T_ACT4) {
        fired.act4 = true;
        setBeat('act4');
        setEpigraphMode('infinite');
        soundEngine.playUrThemeCue('davinci', 'act4');
        camera.triggerImpulse(3.0);
        camera.setTarget(1.024, 0, 0);
        spawnChalkDustBloom(cx, cy);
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

      // ===== 3. FLORENTINE CANDLELIT SEPIA -> WARM TUSCAN SFUMATO DAWN =====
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
      if (elapsed >= T_ACT4 - 0.12 && elapsed <= T_ACT4 + 1.42) {
        const rise = smoothstep(T_ACT4 - 0.12, T_ACT4 + 0.22, elapsed);
        const fall = 1 - smoothstep(T_ACT4 + 0.34, T_ACT4 + 1.42, elapsed);
        nextBloom = Number((rise * fall * 0.88).toFixed(2));
      }
      if (Math.abs(nextBloom - lastBloom) >= 0.02) {
        lastBloom = nextBloom;
        setClimaxBloom(nextBloom);
      }

      const mIn = smoothstep(T_ACT2 + 0.22, T_ACT2 + 0.72, elapsed);
      const mOut = 1 - smoothstep(T_ACT3 - 0.22, T_ACT3 + 0.2, elapsed);
      const nextMarg = Number((mIn * mOut).toFixed(2));
      if (Math.abs(nextMarg - lastMarginalia) >= 0.02) {
        lastMarginalia = nextMarg;
        setAct2MarginaliaAlpha(nextMarg);
      }

      // ===== 4. CONTINUOUS HIGH-DPI CANVAS COMPOSITION =====
      ctx.clearRect(0, 0, w, h);

      // Flickering Florentine candle chiaroscuro & warm workshop dust during Acts 1–3
      const workshopAlpha =
        smoothstep(T_ACT1 - 0.14, T_ACT1 + 0.24, elapsed) *
        (1 - smoothstep(T_ACT4 - 0.12, T_ACT4 + 0.32, elapsed));
      if (workshopAlpha > 0.01) {
        drawCandlelightAtmosphere(ctx, w, h, elapsed, workshopAlpha);

        ctx.save();
        for (const e of embersRef.current) {
          e.x += (e.vx + Math.sin(elapsed * 0.9 + e.phase) * 4) * dt;
          e.y += e.vy * dt;
          if (e.y < 10) {
            e.y = h - 10;
            e.x = Math.random() * w;
          }
          if (e.x < 0) e.x = w;
          if (e.x > w) e.x = 0;
          const tw = 0.58 + 0.42 * Math.sin(elapsed * 2.6 + e.phase);
          ctx.fillStyle = `rgba(252, 212, 146, ${(e.alpha * tw * workshopAlpha).toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(e.x, e.y, e.size, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      const vitruvianR = Math.min(144, Math.max(76, unit * 0.22));

      // --- ACT 1 & ACT 2 CONTINUOUS BLUEPRINT: 2D VITRUVIAN PARCHMENT -> TILTS INTO 3D PERSPECTIVE ---
      if (elapsed >= T_ACT1 - 0.12 && elapsed <= T_ACT3 + 0.36) {
        const bpIn = smoothstep(T_ACT1 - 0.1, T_ACT1 + 0.22, elapsed);
        const bpOut = 1 - smoothstep(T_ACT3 - 0.12, T_ACT3 + 0.32, elapsed);
        const bpAlpha = bpIn * bpOut;

        const tAct1 = clamp01((elapsed - T_ACT1) / (T_ACT2 - T_ACT1));
        const tAct2 = clamp01((elapsed - T_ACT2) / (T_ACT3 - T_ACT2));

        // 2D right-to-left mirror script ribbons during Act 1 (fade softly as blueprint elevates into 3D)
        const scriptAlpha =
          bpIn * (1 - smoothstep(T_ACT2 - 0.08, T_ACT2 + 0.38, elapsed));
        if (scriptAlpha > 0.01) {
          drawMirrorScriptRibbons(ctx, w, cx, cy, unit, tAct1, scriptAlpha);
        }

        // Physical 2D -> 3D table tilt elevation at the opening of Act 2!
        const tiltT = easeInOutSine(smoothstep(0.0, 0.42, tAct2));
        const pitchRad = tiltT * 1.04; // tilts backward ~60 deg into receding 3D studio plane!
        const blueprintY = cy + tiltT * Math.min(92, h * 0.155);
        const blueprintR = vitruvianR * lerp(1.0, 1.12, tiltT);

        drawVitruvianBlueprint(
          ctx,
          cx,
          blueprintY,
          blueprintR,
          clamp01(tAct1 * 1.08),
          pitchRad,
          bpAlpha * lerp(1.0, 0.72, tiltT)
        );
      }

      // --- ACT 2: INTERLOCKING CLOCKWORK BEVEL GEARS + FULL-SPAN ORNITHOPTER WINGS + GOLDEN SPIRAL ---
      if (elapsed >= T_ACT2 - 0.14 && elapsed <= T_ACT3 + 0.4) {
        const a2In = smoothstep(T_ACT2 - 0.1, T_ACT2 + 0.26, elapsed);
        const a2Out = 1 - smoothstep(T_ACT3 - 0.1, T_ACT3 + 0.36, elapsed);
        const act2Alpha = a2In * a2Out;
        const tAct2 = clamp01((elapsed - T_ACT2) / (T_ACT3 - T_ACT2));

        // Integrate clockwork escapement velocity via dt (slight rhythmic cadence matching audio clicks)
        const escapementCadence = 1 + 0.35 * Math.pow(Math.max(0, Math.sin(tAct2 * Math.PI * 7)), 4);
        gearPhase += dt * 1.35 * escapementCadence;

        // Rise vertically out of the tilted parchment floor into center stage!
        const riseT = easeOutCubic(smoothstep(0.04, 0.46, tAct2));
        const mechY = lerp(cy + unit * 0.12, cy - unit * 0.03, riseT);

        // 2A. Blooming Golden Ratio Spiral (φ) behind mechanism with Tuscan sfumato chiaroscuro glow
        const spiralProg = smoothstep(0.16, 0.92, tAct2);
        drawSfumatoGoldenSpiral(
          ctx,
          cx,
          mechY,
          Math.min(180, unit * 0.28),
          spiralProg,
          -Math.PI * 0.75 + tAct2 * 0.38,
          act2Alpha * 0.92
        );

        // 2B. Full-span Mechanical Ornithopter Wing Framework unfolding & executing 2 majestic wingbeats!
        const wingUnfold = smoothstep(0.08, 0.44, tAct2);
        const wingbeatPhase = Math.max(0, tAct2 - 0.16) * Math.PI * 4.55; // ~2 complete articulated beats
        const wingSpan = Math.min(w * 0.42, 330);
        drawOrnithopterWings(
          ctx,
          cx,
          mechY - 6,
          wingSpan,
          wingUnfold,
          wingbeatPhase,
          act2Alpha * 0.96
        );

        // 2C. Interlocking Wooden-and-Brass Clockwork Bevel Gears driving the ornithopter fuselage
        const mainGearR = Math.min(54, Math.max(30, unit * 0.085)) * lerp(0.55, 1.0, riseT);
        const sideGearR = mainGearR * 0.56;
        const meshDist = mainGearR * 0.88 + sideGearR * 0.88;

        // Left & right meshing brass bevel pinions (counter-rotating at gear ratio 16:10 = 1.6)
        drawClockworkBevelGear(
          ctx,
          cx - meshDist * 0.88,
          mechY + meshDist * 0.36,
          sideGearR,
          10,
          -gearPhase * 1.6 + 0.32,
          act2Alpha * riseT,
          false
        );
        drawClockworkBevelGear(
          ctx,
          cx + meshDist * 0.88,
          mechY + meshDist * 0.36,
          sideGearR,
          10,
          -gearPhase * 1.6 - 0.32,
          act2Alpha * riseT,
          false
        );
        // Upper brass escapement wheel
        drawClockworkBevelGear(
          ctx,
          cx,
          mechY - meshDist * 0.94,
          sideGearR * 0.78,
          12,
          -gearPhase * 1.33,
          act2Alpha * riseT * 0.9,
          false
        );
        // Central walnut-and-brass main drive gear
        drawClockworkBevelGear(
          ctx,
          cx,
          mechY,
          mainGearR,
          16,
          gearPhase,
          act2Alpha * riseT,
          true
        );
      }

      // --- ACT 3: POLYMATH DOME CONVERGENCE INTO TUSCAN GOLD & SANGUINE CARD FRAME ---
      if (elapsed >= T_ACT3 - 0.14 && elapsed <= T_CARD_EMERGE + 0.24) {
        const a3In = smoothstep(T_ACT3 - 0.12, T_ACT3 + 0.22, elapsed);
        const a3Out = 1 - smoothstep(T_ACT4 - 0.04, T_CARD_EMERGE + 0.18, elapsed);
        const act3Alpha = a3In * a3Out;
        const act3Progress = clamp01((elapsed - T_ACT3) / (T_ACT4 - T_ACT3));
        const convergeProgress = smoothstep(T_ACT4 - 0.72, T_ACT4, elapsed);

        drawPolymathDomeConvergence(
          ctx,
          w,
          cx,
          cy,
          act3Progress,
          convergeProgress,
          elapsed,
          act3Alpha
        );
      }

      // --- ACT 4 & TRIUMPH: GOLDEN CHALK-DUST & SANGUINE MOTES SETTLING ---
      let motesStillAlive = false;
      if (elapsed >= T_ACT4 && motesRef.current.length > 0) {
        const alive: ChalkMote[] = [];
        const drag = Math.exp(-dt * 2.55);
        for (const m of motesRef.current) {
          m.age += dt;
          if (m.age >= m.maxAge) continue;
          m.vx *= drag;
          m.vy = m.vy * drag + 34 * dt;
          m.x += m.vx * dt;
          m.y += m.vy * dt;
          m.rot += m.rotVel * dt;

          const life = 1 - m.age / m.maxAge;
          const alpha = Math.pow(life, 1.35) * 0.86;
          if (m.kind === 'leaf') {
            ctx.save();
            ctx.translate(m.x, m.y);
            ctx.rotate(m.rot);
            ctx.scale(1, Math.cos(m.age * 4.8));
            ctx.globalAlpha = alpha;
            ctx.fillStyle = m.color;
            ctx.fillRect(-m.size * 0.55, -m.size * 0.25, m.size * 1.1, m.size * 0.5);
            ctx.restore();
          } else if (m.kind === 'dust') {
            ctx.save();
            ctx.globalAlpha = alpha * 0.85;
            ctx.fillStyle = m.color;
            ctx.beginPath();
            ctx.arc(m.x, m.y, m.size * 0.55, 0, Math.PI * 2);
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

      // Stop rAF completely after Triumph settles so gallery inspection runs at 0% idle canvas CPU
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
      data-testid="davinci-reveal-stage"
      data-reveal-beat={beat}
      data-cinematic-raf={cinematicRafActive ? 'true' : 'false'}
      className={
        isFullCinemaDark
          ? 'fixed inset-0 z-50 pt-16 light-museum-table overflow-hidden flex flex-col items-center justify-center'
          : 'relative flex-1 w-full min-h-[calc(100vh-4rem)] overflow-hidden flex flex-col items-center justify-center'
      }
    >
      {/* ================= FLORENTINE CANDLELIT SEPIA #120b07 -> WARM TUSCAN SFUMATO DAWN ================= */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          opacity: darknessLevel,
          background:
            dawnRadius > 0.01
              ? `radial-gradient(circle at 50% 48%, rgba(252, 240, 212, 0) ${(dawnRadius * 48).toFixed(1)}%, rgba(36, 20, 12, 0.9) ${(dawnRadius * 74 + 18).toFixed(1)}%, #120b07 100%)`
              : 'radial-gradient(ellipse 76% 64% at 44% 42%, #2a180e 0%, #190f09 48%, #120b07 100%)',
        }}
      />

      {/* Quiet Warm Tuscan Sunlit Chiaroscuro Gallery Halo behind settled card */}
      <div
        className="absolute inset-0 pointer-events-none transition-opacity duration-700"
        style={{
          opacity: cardVisible ? (beat === 'triumph' ? 0.58 : 0.86) : 0,
          background:
            'radial-gradient(circle 470px at 50% 48%, rgba(255, 244, 214, 0.78) 0%, rgba(235, 178, 108, 0.22) 44%, rgba(196, 108, 66, 0.1) 66%, transparent 82%)',
        }}
      />

      {/* Back-Stage Warm Tuscan Sfumato Climax Bloom (behind card so portrait stays crisp) */}
      {climaxBloom > 0.01 && (
        <div
          className="absolute inset-0 pointer-events-none z-10"
          style={{
            opacity: climaxBloom,
            background:
              'radial-gradient(circle 540px at 50% 48%, rgba(255, 249, 230, 0.96) 0%, rgba(244, 198, 120, 0.54) 42%, rgba(218, 126, 76, 0.24) 72%, transparent 100%)',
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

        {/* PHASE 0: PHYSICAL CARD EXTRACTION & FLORENTINE SANGUINE-GOLD UR BREACH */}
        {showExtractionCard && !reducedMotion && (
          <UrExtractionOverlay
            pack={pack}
            totalCards={totalCards}
            runId={runId}
            isBreached={isBreached}
            breachAccentHex="#f2c480"
            breachGlowRgba="rgba(218, 128, 72, 0.58)"
            breachLabel="✦ 检测到文艺复兴全才共鸣 · UR 档案苏醒"
          />
        )}

        {/* ACT 2 CODEX MARGINALIA OVERLAY (SUBTLE SANGUINE & GOLD INK + MIRRORED SIGNATURE) */}
        {act2MarginaliaAlpha > 0.01 && (
          <div
            className="absolute inset-0 pointer-events-none z-20 flex items-center justify-center"
            style={{ opacity: act2MarginaliaAlpha }}
            aria-hidden="true"
          >
            <div className="relative w-full max-w-4xl h-[440px] px-6">
              <div className="hidden sm:block absolute top-10 left-6 sm:left-10">
                <div className="font-mono-archival text-[11px] sm:text-xs tracking-[0.22em] text-[#f5d8a2]/88">
                  CODEX ATLANTICUS
                </div>
                <div className="font-editorial italic text-xs sm:text-sm tracking-[0.14em] text-[#e69870]/80 mt-1">
                  Macchina Volante · Firenze · MCCCCXC
                </div>
              </div>

              <div className="absolute top-10 right-6 sm:right-10 text-right">
                <div className="font-mono-archival text-sm sm:text-lg tracking-[0.18em] text-[#fff0cc]/92">
                  φ = 1.6180339
                </div>
                <div
                  className="font-editorial italic text-sm sm:text-base tracking-[0.14em] text-[#e8a478]/86 mt-1 inline-block"
                  style={{ transform: 'scaleX(-1)' }}
                >
                  Leonardo
                </div>
              </div>

              <div className="hidden sm:block absolute bottom-16 left-10">
                <div className="font-mono-archival text-xs tracking-[0.2em] text-[#e8c68e]/78">
                  odranoeL · CODEX LEICESTER · 1490
                </div>
              </div>

              <div className="hidden sm:block absolute bottom-16 right-10 text-right">
                <div className="font-editorial italic text-xs tracking-[0.18em] text-[#e8b482]/78">
                  SAPER VEDERE · VITRUVIUS PROPORTIO
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ACT 4 & QUIET MUSEUM APPRECIATION: WEIGHTED 3D DA VINCI UR CARD */}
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
            epigraph="“简洁是终极的复杂；好奇心所至，万物皆有可能。”"
            inspectionHint="拖动倾斜细赏佛罗伦萨红垩铜金倒角与倾角显现的镜像反书手稿隐藏烫金 · 点击或横滑翻看背面档案"
            themeAccentColor="#944b28"
            onViewAllResults={onViewAllResults}
            onDrawAgain={onDrawAgain}
          />
        )}
      </div>

      {/* ================= EDITORIAL SUBTITLE LAYER ================= */}
      {epigraphMode === 'codex' && !cardVisible && (
        <div
          data-testid="davinci-act-subtitle"
          className="absolute bottom-12 sm:bottom-16 inset-x-4 z-30 flex flex-col items-center text-center pointer-events-none"
        >
          <p className="font-editorial italic text-base sm:text-xl tracking-[0.22em] text-[#f5dec0]/92 drop-shadow-[0_2px_16px_rgba(18,11,7,0.9)] transition-opacity duration-700">
            “于镜像手稿之间，二维线条化作振翅飞翔的机械与穹顶……”
          </p>
        </div>
      )}

      {epigraphMode === 'infinite' && !headerVisible && (
        <div
          data-testid="davinci-dawn-epigraph"
          className="absolute bottom-12 sm:bottom-16 inset-x-4 z-30 flex flex-col items-center text-center pointer-events-none"
        >
          <p className="ur-banner-reveal font-editorial italic text-base sm:text-xl tracking-[0.2em] text-[#854120] drop-shadow-[0_2px_18px_rgba(255,246,226,0.96)]">
            “简洁是终极的复杂；好奇心所至，万物皆有可能。”
          </p>
        </div>
      )}

      {/* ================= SKIP CINEMATIC BUTTON ================= */}
      {showSkip && <UrSkipButton darknessLevel={darknessLevel} onSkip={jumpToQuietTriumph} />}
    </div>
  );
};
