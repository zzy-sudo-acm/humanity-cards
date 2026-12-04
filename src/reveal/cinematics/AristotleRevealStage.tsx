import React, { useCallback, useEffect, useRef, useState } from 'react';
import { soundEngine } from '../../engine/soundEngine';
import { CameraRig } from '../cameraRig';
import { drawFourPointStar } from '../particleEngine';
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

type AristotleBeat = 'extract' | 'breach' | 'act1' | 'act2' | 'act3' | 'act4' | 'triumph';

// Wall-clock synced timeline (~7.75s, aligned tightly to Aristotle kithara/lyre audio cues)
const T_BREACH = 0.78;
const T_ACT1 = 1.45; // 吕克昂的晨雾：多立克柱廊 + 斜射晨光 + 青铜中道天平归于平衡
const T_ACT2 = 2.95; // 万学归宗与三段论：三段论光环嵌套演绎 + 六大学科星盘依次点亮
const T_ACT3 = 4.65; // 理性之冠：多立克山花拱门与几何雅典娜猫头鹰徽章凝结收束为卡框
const T_ACT4 = 6.05; // 理性的黎明：雅典暖赭破晓展开 + 铭文先现
const T_CARD_EMERGE = 6.25; // 卡牌自暖阳大理石晨光中重感浮现
const T_TRIUMPH = 7.75; // 静谧博物馆鉴赏态，月桂金尘落定后彻底停止 rAF

interface DawnDust {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  phase: number;
}

interface LaurelMote {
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
  kind: 'olive-leaf' | 'star';
}

const ARISTOTLE_DISCIPLINES = [
  { key: 'logic', label: 'LOGIC', greek: 'ΛΟΓΙΚΗ' },
  { key: 'physics', label: 'PHYSICS', greek: 'ΦΥΣΙΚΗ' },
  { key: 'biology', label: 'BIOLOGY', greek: 'ΒΙΟΛΟΓΙΑ' },
  { key: 'ethics', label: 'ETHICS', greek: 'ΗΘΙΚΗ' },
  { key: 'politics', label: 'POLITICS', greek: 'ΠΟΛΙΤΙΚΗ' },
  { key: 'poetics', label: 'POETICS', greek: 'ΠΟΙΗΤΙΚΗ' },
] as const;

function seedDawnDust(w: number, h: number, count = 52): DawnDust[] {
  const list: DawnDust[] = [];
  for (let i = 0; i < count; i++) {
    list.push({
      x: Math.random() * w,
      y: Math.random() * h,
      vx: 7 + Math.random() * 14,
      vy: -6 - Math.random() * 11,
      size: 0.9 + Math.random() * 2.1,
      alpha: 0.16 + Math.random() * 0.44,
      phase: Math.random() * Math.PI * 2,
    });
  }
  return list;
}

function spawnLaurelMotes(cx: number, cy: number): LaurelMote[] {
  const palette = ['#fff6d8', '#f0cb7a', '#d49a45', '#c9b06e', '#ffecc0'];
  const motes: LaurelMote[] = [];
  for (let i = 0; i < 62; i++) {
    const ang = (Math.PI * 2 * i) / 62 + (Math.random() - 0.5) * 0.18;
    const speed = 110 + Math.random() * 310;
    motes.push({
      x: cx + (Math.random() - 0.5) * 26,
      y: cy + (Math.random() - 0.5) * 26,
      vx: Math.cos(ang) * speed,
      vy: Math.sin(ang) * speed - 28,
      size: i % 3 === 0 ? 4.2 + Math.random() * 3.2 : 2.5 + Math.random() * 3.0,
      color: palette[i % palette.length],
      age: 0,
      maxAge: 1.5 + Math.random() * 1.1,
      rot: Math.random() * Math.PI * 2,
      rotVel: (Math.random() - 0.5) * 4.2,
      kind: i % 3 === 0 ? 'olive-leaf' : 'star',
    });
  }
  return motes;
}

/**
 * Draw a single sculpted fluted Doric marble column catching grazing warm morning sunbeams.
 */
function drawFlutedDoricColumn(
  ctx: CanvasRenderingContext2D,
  colX: number,
  topY: number,
  botY: number,
  colW: number,
  sunlitLeft: boolean,
  alpha: number
): void {
  if (alpha <= 0.01) return;
  const halfW = colW * 0.5;
  const shaftH = botY - topY;
  const capH = colW * 0.34;
  const shaftTop = topY + capH;

  ctx.save();
  ctx.globalAlpha = alpha;

  // Cylindrical marble shading (grazing Attic golden morning rim from upper-left)
  const bodyGrad = ctx.createLinearGradient(colX - halfW, 0, colX + halfW, 0);
  if (sunlitLeft) {
    bodyGrad.addColorStop(0.0, 'rgba(255, 232, 178, 0.52)');
    bodyGrad.addColorStop(0.18, 'rgba(218, 174, 108, 0.34)');
    bodyGrad.addColorStop(0.55, 'rgba(92, 62, 34, 0.36)');
    bodyGrad.addColorStop(1.0, 'rgba(24, 14, 7, 0.58)');
  } else {
    bodyGrad.addColorStop(0.0, 'rgba(255, 224, 162, 0.38)');
    bodyGrad.addColorStop(0.28, 'rgba(170, 128, 76, 0.28)');
    bodyGrad.addColorStop(0.72, 'rgba(66, 44, 24, 0.38)');
    bodyGrad.addColorStop(1.0, 'rgba(18, 11, 5, 0.56)');
  }

  // Gently tapered Doric shaft (entasis)
  const topHalf = halfW * 0.88;
  ctx.beginPath();
  ctx.moveTo(colX - topHalf, shaftTop);
  ctx.lineTo(colX + topHalf, shaftTop);
  ctx.lineTo(colX + halfW, botY);
  ctx.lineTo(colX - halfW, botY);
  ctx.closePath();
  ctx.fillStyle = bodyGrad;
  ctx.fill();

  // Vertical concave flutes catching light & shadow
  const fluteCount = 5;
  for (let i = 1; i < fluteCount; i++) {
    const frac = i / fluteCount - 0.5;
    const xTop = colX + frac * topHalf * 1.85;
    const xBot = colX + frac * halfW * 1.85;
    ctx.strokeStyle =
      i <= 2 ? 'rgba(255, 236, 192, 0.26)' : 'rgba(28, 16, 8, 0.34)';
    ctx.lineWidth = Math.max(1, colW * 0.032);
    ctx.beginPath();
    ctx.moveTo(xTop, shaftTop + 4);
    ctx.lineTo(xBot, botY - 8);
    ctx.stroke();
  }

  // Crisp left golden rim highlight catching dawn shaft
  ctx.strokeStyle = 'rgba(255, 238, 194, 0.44)';
  ctx.lineWidth = 1.25;
  ctx.beginPath();
  ctx.moveTo(colX - topHalf, shaftTop);
  ctx.lineTo(colX - halfW, botY);
  ctx.stroke();

  // Doric Echinus & Abacus Capital
  const abacusW = colW * 1.28;
  const abacusH = capH * 0.46;
  const capGrad = ctx.createLinearGradient(colX - abacusW * 0.5, topY, colX + abacusW * 0.5, topY + capH);
  capGrad.addColorStop(0, 'rgba(255, 232, 178, 0.54)');
  capGrad.addColorStop(0.5, 'rgba(168, 126, 72, 0.38)');
  capGrad.addColorStop(1, 'rgba(38, 24, 12, 0.52)');
  ctx.fillStyle = capGrad;
  ctx.fillRect(colX - abacusW * 0.5, topY, abacusW, abacusH);

  // Curved echinus cushion below abacus
  ctx.beginPath();
  ctx.moveTo(colX - abacusW * 0.46, topY + abacusH);
  ctx.quadraticCurveTo(colX - abacusW * 0.4, shaftTop - 2, colX - topHalf, shaftTop);
  ctx.lineTo(colX + topHalf, shaftTop);
  ctx.quadraticCurveTo(colX + abacusW * 0.4, shaftTop - 2, colX + abacusW * 0.46, topY + abacusH);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = 'rgba(255, 236, 188, 0.34)';
  ctx.lineWidth = 0.9;
  ctx.strokeRect(colX - abacusW * 0.5, topY, abacusW, abacusH);

  // Soft lower mist dissolving the column base gracefully
  const mistFade = ctx.createLinearGradient(0, botY - shaftH * 0.28, 0, botY + 12);
  mistFade.addColorStop(0, 'rgba(21, 14, 8, 0)');
  mistFade.addColorStop(1, 'rgba(21, 14, 8, 0.85)');
  ctx.fillStyle = mistFade;
  ctx.fillRect(colX - abacusW * 0.6, botY - shaftH * 0.28, abacusW * 1.2, shaftH * 0.28 + 14);

  ctx.restore();
}

/**
 * Act 1 (吕克昂的晨雾):
 * Pre-dawn mist, fluted Doric marble colonnade, softly blurred angled morning sunbeams,
 * drifting golden dust motes, and an inscribed bronze Golden Mean balance scale leveling into equilibrium.
 */
function drawLyceumDawnScene(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  cx: number,
  cy: number,
  act1Progress: number,
  alpha: number,
  dust: DawnDust[],
  dt: number,
  elapsed: number
): void {
  if (alpha <= 0.01) return;
  ctx.save();

  // 1. Fluted Doric Marble Colonnade (4 architectural columns in soft perspective depth)
  const drift = act1Progress * 10;
  const colTopY = Math.max(24, h * 0.08);
  const colBotY = h * 0.96;
  const unit = Math.min(w, h);
  const innerOffset = Math.min(w * 0.27, 238);
  const outerOffset = Math.min(w * 0.44, 410);
  const innerW = clamp01(w / 960) * 28 + 30;
  const outerW = innerW * 1.32;

  const colAlpha = alpha * smoothstep(0.0, 0.36, act1Progress);
  drawFlutedDoricColumn(ctx, cx - innerOffset - drift * 0.4, colTopY + 18, colBotY, innerW, true, colAlpha * 0.72);
  drawFlutedDoricColumn(ctx, cx + innerOffset + drift * 0.4, colTopY + 18, colBotY, innerW, false, colAlpha * 0.68);
  if (w >= 540) {
    drawFlutedDoricColumn(ctx, cx - outerOffset - drift * 0.9, colTopY - 12, colBotY, outerW, true, colAlpha * 0.88);
    drawFlutedDoricColumn(ctx, cx + outerOffset + drift * 0.9, colTopY - 12, colBotY, outerW, false, colAlpha * 0.8);
  }

  // 2. Soft Volumetric Angled Golden Morning Sunbeams (native Gaussian blur — silky dawn rays!)
  const beamAlpha = alpha * smoothstep(0.05, 0.45, act1Progress);
  if (beamAlpha > 0.01) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.filter = 'blur(24px)';

    const shafts = [
      { startX: cx - w * 0.38, widthTop: 64, widthBot: 170, tiltX: w * 0.34, intensity: 0.26 },
      { startX: cx - w * 0.14, widthTop: 52, widthBot: 150, tiltX: w * 0.30, intensity: 0.22 },
      { startX: cx + w * 0.08, widthTop: 42, widthBot: 130, tiltX: w * 0.26, intensity: 0.14 },
    ];
    for (const s of shafts) {
      const grad = ctx.createLinearGradient(s.startX, 0, s.startX + s.tiltX, h * 0.95);
      grad.addColorStop(0, `rgba(255, 236, 184, ${(s.intensity * beamAlpha).toFixed(3)})`);
      grad.addColorStop(0.45, `rgba(238, 188, 108, ${(s.intensity * 0.56 * beamAlpha).toFixed(3)})`);
      grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(s.startX - s.widthTop * 0.5, -40);
      ctx.lineTo(s.startX + s.widthTop * 0.5, -40);
      ctx.lineTo(s.startX + s.tiltX + s.widthBot * 0.5, h * 1.02);
      ctx.lineTo(s.startX + s.tiltX - s.widthBot * 0.5, h * 1.02);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  // 3. Pre-dawn Warm Ochre Ground Mist
  const mistGrad = ctx.createRadialGradient(cx, h * 0.86, 20, cx, h * 0.86, Math.max(w * 0.55, 360));
  mistGrad.addColorStop(0, `rgba(226, 178, 104, ${(0.18 * alpha).toFixed(3)})`);
  mistGrad.addColorStop(0.55, `rgba(148, 98, 44, ${(0.08 * alpha).toFixed(3)})`);
  mistGrad.addColorStop(1, 'rgba(21, 14, 8, 0)');
  ctx.fillStyle = mistGrad;
  ctx.fillRect(0, h * 0.45, w, h * 0.55);

  // 4. Drifting Golden Morning Dust Catching Diagonal Dawn Beams
  ctx.save();
  for (const d of dust) {
    d.x += (d.vx + Math.sin(elapsed * 0.9 + d.phase) * 5) * dt;
    d.y += d.vy * dt;
    if (d.x > w + 12) d.x = -8;
    if (d.y < -12) d.y = h + 8;

    const beamBand = Math.exp(-Math.pow((d.x - (cx - w * 0.1 + (d.y / Math.max(1, h)) * w * 0.26)) / (w * 0.34), 2));
    const twinkle = 0.62 + 0.38 * Math.sin(elapsed * 2.4 + d.phase);
    const a = d.alpha * (0.18 + beamBand * 0.82) * twinkle * alpha;
    if (a <= 0.01) continue;
    ctx.fillStyle = `rgba(255, 238, 192, ${a.toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(d.x, d.y, d.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // 5. Inscribed Bronze Golden Mean (ΜΕΣΟΤΗΣ) Balance Scale Leveling into Equilibrium
  const scaleReveal = smoothstep(0.12, 0.44, act1Progress) * alpha;
  if (scaleReveal > 0.01) {
    const scaleR = Math.min(118, Math.max(76, unit * 0.19));
    const scaleCy = cy + 12;
    // Damped physical harmonic oscillation settling into exact 0.00 equilibrium!
    const oscT = Math.max(0, act1Progress - 0.14);
    const tiltRad = 0.32 * Math.exp(-oscT * 4.2) * Math.cos(oscT * 10.4);
    const equilibriumLock = smoothstep(0.58, 0.88, act1Progress);

    ctx.save();
    ctx.translate(cx, scaleCy);
    ctx.globalAlpha = scaleReveal;

    // Warm sanctuary halo behind fulcrum
    const fulcHalo = ctx.createRadialGradient(0, -scaleR * 0.32, 4, 0, -scaleR * 0.32, scaleR * 1.45);
    fulcHalo.addColorStop(0, `rgba(255, 232, 166, ${(0.28 + equilibriumLock * 0.24).toFixed(3)})`);
    fulcHalo.addColorStop(0.55, `rgba(186, 128, 52, ${(0.1 + equilibriumLock * 0.08).toFixed(3)})`);
    fulcHalo.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = fulcHalo;
    ctx.beginPath();
    ctx.arc(0, -scaleR * 0.32, scaleR * 1.45, 0, Math.PI * 2);
    ctx.fill();

    // Calibrated bronze equilibrium arc behind balance beam
    ctx.strokeStyle = 'rgba(238, 198, 122, 0.36)';
    ctx.lineWidth = 1;
    ctx.setLineDash([3, 5]);
    ctx.beginPath();
    ctx.arc(0, -scaleR * 0.32, scaleR * 0.78, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();
    ctx.setLineDash([]);

    // Upright bronze fluted pillar stand & stepped Attic pedestal
    const pillarGrad = ctx.createLinearGradient(-8, -scaleR * 0.4, 8, scaleR * 0.62);
    pillarGrad.addColorStop(0, '#fff0c4');
    pillarGrad.addColorStop(0.45, '#c99444');
    pillarGrad.addColorStop(1, '#6e471a');
    ctx.strokeStyle = pillarGrad;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(0, -scaleR * 0.44);
    ctx.lineTo(0, scaleR * 0.56);
    ctx.stroke();

    // Pedestal base
    ctx.fillStyle = 'rgba(186, 134, 62, 0.32)';
    ctx.strokeStyle = '#f2d088';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(-scaleR * 0.34, scaleR * 0.64);
    ctx.lineTo(-scaleR * 0.14, scaleR * 0.52);
    ctx.lineTo(scaleR * 0.14, scaleR * 0.52);
    ctx.lineTo(scaleR * 0.34, scaleR * 0.64);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Pivoting Bronze Balance Beam
    const pivotY = -scaleR * 0.32;
    const armLen = scaleR * 0.86;
    const leftX = -Math.cos(tiltRad) * armLen;
    const leftY = pivotY - Math.sin(tiltRad) * armLen;
    const rightX = Math.cos(tiltRad) * armLen;
    const rightY = pivotY + Math.sin(tiltRad) * armLen;

    const beamGrad = ctx.createLinearGradient(leftX, leftY, rightX, rightY);
    beamGrad.addColorStop(0, '#d8a24c');
    beamGrad.addColorStop(0.5, '#fff5d4');
    beamGrad.addColorStop(1, '#d8a24c');
    ctx.strokeStyle = beamGrad;
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(leftX, leftY);
    ctx.lineTo(rightX, rightY);
    ctx.stroke();

    // Suspended chains & bronze saucer pans (hanging vertically downward by gravity)
    const chainLen = scaleR * 0.54;
    const panW = scaleR * 0.3;
    const drawPan = (ax: number, ay: number) => {
      const py = ay + chainLen;
      ctx.strokeStyle = 'rgba(245, 212, 138, 0.62)';
      ctx.lineWidth = 1.05;
      ctx.beginPath();
      ctx.moveTo(ax, ay);
      ctx.lineTo(ax - panW * 0.78, py);
      ctx.moveTo(ax, ay);
      ctx.lineTo(ax + panW * 0.78, py);
      ctx.stroke();

      // Bronze dish curve
      ctx.fillStyle = 'rgba(222, 174, 88, 0.24)';
      ctx.strokeStyle = '#fae1a2';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(ax - panW, py);
      ctx.quadraticCurveTo(ax, py + panW * 0.48, ax + panW, py);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Warm amber weight glow inside pan
      const orb = ctx.createRadialGradient(ax, py - 3, 1, ax, py - 3, panW * 0.55);
      orb.addColorStop(0, 'rgba(255, 248, 220, 0.9)');
      orb.addColorStop(0.5, 'rgba(232, 176, 76, 0.34)');
      orb.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = orb;
      ctx.beginPath();
      ctx.arc(ax, py - 3, panW * 0.55, 0, Math.PI * 2);
      ctx.fill();
    };
    drawPan(leftX, leftY);
    drawPan(rightX, rightY);

    // Fulcrum diamond jewel + Golden Mean Equilibrium Pulse
    ctx.fillStyle = '#fff8de';
    ctx.beginPath();
    ctx.arc(0, pivotY, 4.2, 0, Math.PI * 2);
    ctx.fill();

    if (equilibriumLock > 0.02) {
      const ringR = 10 + equilibriumLock * scaleR * 0.65;
      ctx.strokeStyle = `rgba(255, 238, 182, ${((1 - equilibriumLock * 0.65) * 0.65).toFixed(3)})`;
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.arc(0, pivotY, ringR, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.restore();
  }

  ctx.restore();
}

/**
 * Draw crisp geometric discipline icon inside each medallion of Aristotle's Taxonomy Wheel
 * (unmistakably distinct even with all text hidden).
 */
function drawDisciplineGlyph(
  ctx: CanvasRenderingContext2D,
  key: (typeof ARISTOTLE_DISCIPLINES)[number]['key'],
  r: number
): void {
  ctx.lineWidth = 1.15;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  switch (key) {
    case 'logic':
      ctx.beginPath();
      ctx.arc(-r * 0.26, 0, r * 0.38, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(r * 0.26, 0, r * 0.38, 0, Math.PI * 2);
      ctx.stroke();
      break;
    case 'physics':
      ctx.beginPath();
      ctx.ellipse(0, 0, r * 0.56, r * 0.24, -0.45, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(0, 0, r * 0.56, r * 0.24, 0.45, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.14, 0, Math.PI * 2);
      ctx.fill();
      break;
    case 'biology':
      ctx.beginPath();
      ctx.moveTo(0, r * 0.5);
      ctx.quadraticCurveTo(r * 0.48, 0, 0, -r * 0.54);
      ctx.quadraticCurveTo(-r * 0.48, 0, 0, r * 0.5);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, r * 0.48);
      ctx.lineTo(0, -r * 0.46);
      ctx.stroke();
      break;
    case 'ethics':
      ctx.beginPath();
      ctx.moveTo(-r * 0.5, -r * 0.12);
      ctx.lineTo(r * 0.5, -r * 0.12);
      ctx.moveTo(0, -r * 0.45);
      ctx.lineTo(0, r * 0.46);
      ctx.moveTo(-r * 0.28, r * 0.46);
      ctx.lineTo(r * 0.28, r * 0.46);
      ctx.stroke();
      break;
    case 'politics':
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.52);
      ctx.lineTo(r * 0.52, -r * 0.14);
      ctx.lineTo(-r * 0.52, -r * 0.14);
      ctx.closePath();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-r * 0.34, -r * 0.14);
      ctx.lineTo(-r * 0.34, r * 0.42);
      ctx.moveTo(0, -r * 0.14);
      ctx.lineTo(0, r * 0.42);
      ctx.moveTo(r * 0.34, -r * 0.14);
      ctx.lineTo(r * 0.34, r * 0.42);
      ctx.moveTo(-r * 0.46, r * 0.42);
      ctx.lineTo(r * 0.46, r * 0.42);
      ctx.stroke();
      break;
    case 'poetics':
      ctx.beginPath();
      ctx.moveTo(-r * 0.42, -r * 0.4);
      ctx.quadraticCurveTo(-r * 0.5, r * 0.36, 0, r * 0.46);
      ctx.quadraticCurveTo(r * 0.5, r * 0.36, r * 0.42, -r * 0.4);
      ctx.moveTo(-r * 0.38, -r * 0.34);
      ctx.lineTo(r * 0.38, -r * 0.34);
      ctx.moveTo(-r * 0.14, -r * 0.34);
      ctx.lineTo(-r * 0.14, r * 0.38);
      ctx.moveTo(r * 0.14, -r * 0.34);
      ctx.lineTo(r * 0.14, r * 0.38);
      ctx.stroke();
      break;
  }
}

/**
 * Act 2 (万学归宗与三段论):
 * Three luminous interlocking Syllogism Rings (Major -> Minor -> Necessary Conclusion)
 * radiating outward into a grand rotating Six-Discipline Aristotelian Astrolabe & Taxonomy Wheel
 * with crisp deductive vectors and sequential pulsing classical star-nodes.
 */
function drawSyllogismTaxonomyAstrolabe(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  cx: number,
  cy: number,
  act2Progress: number,
  compressProgress: number,
  alpha: number,
  elapsed: number
): void {
  if (alpha <= 0.01) return;
  const unit = Math.min(w, h);
  const wheelScale = 1 - compressProgress * 0.38;
  const wheelR = Math.min(256, unit * 0.36) * wheelScale;
  const syllogismR = Math.min(62, unit * 0.095) * (1 - compressProgress * 0.25);

  ctx.save();
  ctx.translate(cx, cy);
  ctx.globalAlpha = alpha;

  // Warm ambient bronze-gold radial aura
  const aura = ctx.createRadialGradient(0, 0, 12, 0, 0, wheelR * 1.48);
  aura.addColorStop(0, `rgba(255, 224, 148, ${(0.22 * alpha).toFixed(3)})`);
  aura.addColorStop(0.45, `rgba(188, 126, 48, ${(0.12 * alpha).toFixed(3)})`);
  aura.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = aura;
  ctx.beginPath();
  ctx.arc(0, 0, wheelR * 1.48, 0, Math.PI * 2);
  ctx.fill();

  // ===== 1. GRAND SIX-DISCIPLINE ASTROLABE & TAXONOMY WHEEL =====
  const wheelReveal = smoothstep(0.18, 0.62, act2Progress);
  const wheelRot = (elapsed - T_ACT2) * 0.18;

  if (wheelReveal > 0.01) {
    ctx.save();
    ctx.globalAlpha = alpha * wheelReveal;

    // Outer calibrated Greek-key astrolabe rings
    ctx.save();
    ctx.rotate(wheelRot);
    ctx.strokeStyle = 'rgba(242, 206, 132, 0.45)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(0, 0, wheelR * 1.08, 0, Math.PI * 2 * easeOutCubic(wheelReveal));
    ctx.stroke();

    ctx.strokeStyle = 'rgba(218, 174, 96, 0.28)';
    ctx.lineWidth = 0.9;
    ctx.setLineDash([4, 6]);
    ctx.beginPath();
    ctx.arc(0, 0, wheelR * 0.92, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    // 36 calibrated degree ticks around outer bronze bezel
    for (let t = 0; t < 36; t++) {
      const a = (t * Math.PI * 2) / 36;
      const r0 = wheelR * (t % 6 === 0 ? 1.02 : 1.05);
      const r1 = wheelR * 1.11;
      ctx.strokeStyle = t % 6 === 0 ? 'rgba(255, 238, 188, 0.68)' : 'rgba(222, 182, 112, 0.3)';
      ctx.lineWidth = t % 6 === 0 ? 1.4 : 0.75;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * r0, Math.sin(a) * r0);
      ctx.lineTo(Math.cos(a) * r1, Math.sin(a) * r1);
      ctx.stroke();
    }
    ctx.restore();

    // Compute 6 discipline node positions around astrolabe
    const nodeCoords = ARISTOTLE_DISCIPLINES.map((disc, idx) => {
      const baseAngle = -Math.PI / 2 + (idx * Math.PI * 2) / 6 + wheelRot * 0.55;
      const nodeReveal = smoothstep(0.2 + idx * 0.09, 0.44 + idx * 0.09, act2Progress);
      const dist = wheelR * lerp(0.56, 1.0, easeOutCubic(nodeReveal));
      return {
        ...disc,
        idx,
        angle: baseAngle,
        x: Math.cos(baseAngle) * dist,
        y: Math.sin(baseAngle) * dist,
        reveal: nodeReveal,
        pulse: Math.exp(-Math.pow((act2Progress - (0.32 + idx * 0.1)) / 0.11, 2)),
      };
    });

    // Deductive hexagonal chords & radial vectors connecting center syllogism -> 6 disciplines
    ctx.save();
    for (let i = 0; i < nodeCoords.length; i++) {
      const a = nodeCoords[i];
      const b = nodeCoords[(i + 1) % nodeCoords.length];
      const c = nodeCoords[(i + 2) % nodeCoords.length];
      if (a.reveal <= 0.02) continue;

      // Radial deductive ray from core to discipline node
      const rayGrad = ctx.createLinearGradient(0, 0, a.x, a.y);
      rayGrad.addColorStop(0, 'rgba(255, 236, 178, 0.12)');
      rayGrad.addColorStop(0.65, `rgba(242, 198, 112, ${(0.42 + a.pulse * 0.45).toFixed(3)})`);
      rayGrad.addColorStop(1, `rgba(255, 246, 210, ${(0.72 + a.pulse * 0.25).toFixed(3)})`);
      ctx.strokeStyle = rayGrad;
      ctx.lineWidth = 1.15 + a.pulse * 1.1;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(a.x, a.y);
      ctx.stroke();

      // Traveling deductive spark along radial vector
      const sparkT = (elapsed * 0.95 + i * 0.17) % 1;
      const sx = a.x * sparkT;
      const sy = a.y * sparkT;
      ctx.fillStyle = `rgba(255, 246, 212, ${(0.85 * a.reveal * Math.sin(sparkT * Math.PI)).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(sx, sy, 2.2, 0, Math.PI * 2);
      ctx.fill();

      // Outer hexagon deductive chord
      if (b.reveal > 0.05) {
        ctx.strokeStyle = `rgba(232, 192, 114, ${(0.34 * Math.min(a.reveal, b.reveal)).toFixed(3)})`;
        ctx.lineWidth = 0.95;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
      }
      // Inner Star-of-Reason hexagram chord (subtle)
      if (c.reveal > 0.12) {
        ctx.strokeStyle = `rgba(218, 168, 86, ${(0.18 * Math.min(a.reveal, c.reveal)).toFixed(3)})`;
        ctx.lineWidth = 0.75;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(c.x, c.y);
        ctx.stroke();
      }
    }
    ctx.restore();

    // Draw the 6 Discipline Medallions + Pulsing Geometric Star-Nodes
    const medR = Math.min(24, Math.max(17, unit * 0.036));
    for (const node of nodeCoords) {
      if (node.reveal <= 0.02) continue;
      ctx.save();
      ctx.translate(node.x, node.y);
      ctx.globalAlpha = alpha * node.reveal;

      //Sequential ignition glow halo
      const glowR = medR * (1.7 + node.pulse * 0.95);
      const nGlow = ctx.createRadialGradient(0, 0, 2, 0, 0, glowR);
      nGlow.addColorStop(0, `rgba(255, 242, 192, ${(0.42 + node.pulse * 0.5).toFixed(3)})`);
      nGlow.addColorStop(0.5, `rgba(222, 168, 76, ${(0.18 + node.pulse * 0.25).toFixed(3)})`);
      nGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = nGlow;
      ctx.beginPath();
      ctx.arc(0, 0, glowR, 0, Math.PI * 2);
      ctx.fill();

      // Bronze medallion disc
      ctx.fillStyle = 'rgba(28, 18, 9, 0.86)';
      ctx.strokeStyle = node.pulse > 0.25 ? '#fff3c4' : '#e6bc6c';
      ctx.lineWidth = 1.35 + node.pulse * 0.9;
      ctx.beginPath();
      ctx.arc(0, 0, medR, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Inner geometric icon
      ctx.strokeStyle = '#fff0c4';
      ctx.fillStyle = '#fff0c4';
      drawDisciplineGlyph(ctx, node.key, medR * 0.68);

      // Subtle star spark on ignition peak
      if (node.pulse > 0.15) {
        drawFourPointStar(ctx, 0, -medR * 1.12, 6 + node.pulse * 5, elapsed * 1.2, '#fff7dc', node.pulse * 0.9);
      }

      // Classical label neatly outside node (hide on ultra-narrow viewports if compressed)
      if (w >= 400 && compressProgress < 0.65) {
        const labelAlpha = (1 - compressProgress / 0.65) * 0.84;
        ctx.fillStyle = `rgba(250, 232, 188, ${labelAlpha.toFixed(3)})`;
        ctx.font = '600 8.5px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillText(node.label, 0, medR + 12);
      }
      ctx.restore();
    }

    ctx.restore();
  }

  // ===== 2. THREE LUMINOUS INTERLOCKING SYLLOGISM RINGS (A → B → C) AT CENTER =====
  const ringSep = syllogismR * 0.92 * smoothstep(0.06, 0.36, act2Progress);
  const rings = [
    { x: -ringSep, label: 'A', sub: 'MAJOR', t0: 0.0, t1: 0.26, stroke: '#f7d894' },
    { x: 0, label: 'B', sub: 'MIDDLE', t0: 0.14, t1: 0.40, stroke: '#ffe7ad' },
    { x: ringSep, label: 'C', sub: 'CONCLUSION', t0: 0.28, t1: 0.56, stroke: '#fff7d8' },
  ];

  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < rings.length; i++) {
    const r = rings[i];
    const prog = smoothstep(r.t0, r.t1, act2Progress);
    if (prog <= 0.01) continue;
    const rad = syllogismR * lerp(0.55, 1.0, easeOutCubic(prog));

    // Luminous ring glow
    ctx.strokeStyle = r.stroke;
    ctx.globalAlpha = alpha * prog * 0.24;
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.arc(r.x, 0, rad, 0, Math.PI * 2);
    ctx.stroke();

    // Crisp calibrated syllogism circle
    ctx.globalAlpha = alpha * prog * 0.92;
    ctx.lineWidth = i === 2 ? 2.1 : 1.65;
    ctx.beginPath();
    ctx.arc(r.x, 0, rad, -Math.PI * 0.5, -Math.PI * 0.5 + Math.PI * 2 * Math.min(1, prog * 1.15));
    ctx.stroke();

    // Rotating deductive inner hairline
    ctx.save();
    ctx.translate(r.x, 0);
    ctx.rotate(elapsed * (i % 2 === 0 ? 0.5 : -0.45));
    ctx.globalAlpha = alpha * prog * 0.42;
    ctx.lineWidth = 0.85;
    ctx.setLineDash([3, 6]);
    ctx.beginPath();
    ctx.arc(0, 0, rad * 0.82, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  }

  // Deductive vectors bridging A → B → C and necessary conclusion arc A ⊢ C
  const vecAB = smoothstep(0.24, 0.42, act2Progress);
  const vecBC = smoothstep(0.38, 0.56, act2Progress);
  const vecAC = smoothstep(0.54, 0.78, act2Progress);

  if (vecAB > 0.01) {
    ctx.globalAlpha = alpha * vecAB * 0.9;
    ctx.strokeStyle = '#fff0c4';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-ringSep + 8, 0);
    ctx.lineTo(lerp(-ringSep + 8, -8, vecAB), 0);
    ctx.stroke();
  }
  if (vecBC > 0.01) {
    ctx.globalAlpha = alpha * vecBC * 0.9;
    ctx.strokeStyle = '#fff5d4';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(8, 0);
    ctx.lineTo(lerp(8, ringSep - 8, vecBC), 0);
    ctx.stroke();
  }
  if (vecAC > 0.01) {
    // Necessary conclusion upper golden arc A ⊢ C
    ctx.globalAlpha = alpha * vecAC * 0.88;
    ctx.strokeStyle = '#fff8de';
    ctx.lineWidth = 1.85;
    ctx.beginPath();
    ctx.moveTo(-ringSep, -syllogismR * 0.95);
    ctx.quadraticCurveTo(0, -syllogismR * 1.72, lerp(-ringSep, ringSep, vecAC), -syllogismR * 0.95);
    ctx.stroke();
  }
  ctx.restore();

  // Crisp classical term symbols (A, B, C) inside the interlocked rings
  for (const r of rings) {
    const prog = smoothstep(r.t0, r.t1, act2Progress);
    if (prog <= 0.15) continue;
    ctx.fillStyle = `rgba(255, 246, 218, ${(prog * 0.92).toFixed(3)})`;
    ctx.font = `italic 600 ${Math.round(syllogismR * 0.34)}px "Cormorant Garamond", Georgia, serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(r.label, r.x, 1);
  }
  ctx.textBaseline = 'alphabetic';

  ctx.restore();
}

/**
 * Act 3 (理性之冠):
 * Fluted Doric pediment arch & stylized geometric Owl of Athena crest crystallize
 * above the taxonomy core and lock seamlessly into the converging UR card frame.
 */
function drawCrownOfReasonScene(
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
  const unit = Math.min(w, h);
  const archW = Math.min(316, w * 0.62);
  const archH = Math.min(200, unit * 0.31);
  const pedimentTopY = cy - archH * 0.96;
  const entablatureY = cy - archH * 0.5;
  const drawProg = easeOutCubic(smoothstep(0.0, 0.56, act3Progress));
  const crestFade = 1 - convergeProgress * 0.55;

  ctx.save();
  ctx.globalAlpha = alpha;

  // 1. Warm Athenian Dawn Core Glow behind pediment & owl
  const coreGlow = ctx.createRadialGradient(cx, cy - 12, 8, cx, cy - 12, archW * 0.85);
  coreGlow.addColorStop(0, `rgba(255, 246, 212, ${(0.34 + convergeProgress * 0.32).toFixed(3)})`);
  coreGlow.addColorStop(0.45, `rgba(222, 168, 76, ${(0.18 + convergeProgress * 0.14).toFixed(3)})`);
  coreGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = coreGlow;
  ctx.beginPath();
  ctx.arc(cx, cy - 12, archW * 0.85, 0, Math.PI * 2);
  ctx.fill();

  // 2. Sculpted Fluted Doric Pediment Arch (crystallizing symmetrically outward from apex)
  if (drawProg > 0.01 && crestFade > 0.02) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = alpha * drawProg * crestFade;

    const halfSpan = (archW * 0.54) * drawProg;
    const pedGrad = ctx.createLinearGradient(cx - halfSpan, pedimentTopY, cx + halfSpan, entablatureY + 120);
    pedGrad.addColorStop(0, '#d9a44e');
    pedGrad.addColorStop(0.5, '#fff6d8');
    pedGrad.addColorStop(1, '#c9883a');
    ctx.strokeStyle = pedGrad;
    ctx.lineWidth = 2.0;
    ctx.lineJoin = 'round';

    // Outer classical triangular pediment
    ctx.beginPath();
    ctx.moveTo(cx - halfSpan, entablatureY);
    ctx.lineTo(cx, pedimentTopY);
    ctx.lineTo(cx + halfSpan, entablatureY);
    ctx.closePath();
    ctx.stroke();

    // Inner recessed tympanum triangle
    ctx.lineWidth = 1.0;
    ctx.globalAlpha = alpha * drawProg * crestFade * 0.6;
    ctx.beginPath();
    ctx.moveTo(cx - halfSpan * 0.84, entablatureY - 7);
    ctx.lineTo(cx, pedimentTopY + 12);
    ctx.lineTo(cx + halfSpan * 0.84, entablatureY - 7);
    ctx.closePath();
    ctx.stroke();

    // Architrave cornice double beam + dentil blocks
    ctx.globalAlpha = alpha * drawProg * crestFade * 0.82;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(cx - halfSpan * 1.03, entablatureY + 8);
    ctx.lineTo(cx + halfSpan * 1.03, entablatureY + 8);
    ctx.stroke();

    // Fluted flanking Doric pilasters descending into card side rails
    const colSpan = halfSpan * 0.84;
    const colH = Math.min(250, h * 0.36) * smoothstep(0.16, 0.72, act3Progress);
    for (const side of [-1, 1]) {
      const x = cx + side * colSpan;
      ctx.strokeStyle = 'rgba(248, 220, 154, 0.72)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(x - 7, entablatureY + 8);
      ctx.lineTo(x - 7, entablatureY + 8 + colH);
      ctx.moveTo(x + 7, entablatureY + 8);
      ctx.lineTo(x + 7, entablatureY + 8 + colH);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(255, 238, 190, 0.42)';
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.moveTo(x, entablatureY + 12);
      ctx.lineTo(x, entablatureY + 4 + colH);
      ctx.stroke();
    }

    // 3. Stylized Geometric Owl of Athena Crest crystallizing at center-upper sanctuary!
    const owlProg = easeOutCubic(smoothstep(0.18, 0.74, act3Progress));
    if (owlProg > 0.01) {
      const owlScale = Math.min(1.12, unit / 620) * (0.82 + owlProg * 0.18);
      const owlY = cy - 4;
      ctx.save();
      ctx.translate(cx, owlY);
      ctx.scale(owlScale, owlScale);
      ctx.globalAlpha = alpha * owlProg * crestFade;

      // Outstretched sacred geometric wings curving harmoniously under the pediment
      ctx.strokeStyle = '#ffefc2';
      ctx.lineWidth = 1.85;
      for (const dir of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(dir * 18, -14);
        ctx.quadraticCurveTo(dir * 66, -34, dir * 102 * owlProg, -8);
        ctx.quadraticCurveTo(dir * 68, 8, dir * 24, 18);
        ctx.stroke();

        // Layered geometric feather ribs
        ctx.lineWidth = 1.05;
        ctx.beginPath();
        ctx.moveTo(dir * 26, -6);
        ctx.lineTo(dir * 78 * owlProg, -12);
        ctx.moveTo(dir * 28, 3);
        ctx.lineTo(dir * 66 * owlProg, -1);
        ctx.moveTo(dir * 26, 11);
        ctx.lineTo(dir * 52 * owlProg, 10);
        ctx.stroke();
        ctx.lineWidth = 1.85;
      }

      // Owl brow & ear-tuft crown
      ctx.strokeStyle = '#fff8de';
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.moveTo(-28, -32);
      ctx.lineTo(-14, -18);
      ctx.lineTo(0, -23);
      ctx.lineTo(14, -18);
      ctx.lineTo(28, -32);
      ctx.stroke();

      // Twin Wise Geometric Eyes (luminous Attic gold)
      for (const ex of [-13, 13]) {
        ctx.strokeStyle = '#fff6d4';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(ex, -8, 10, 0, Math.PI * 2);
        ctx.stroke();

        ctx.fillStyle = '#fff9e6';
        ctx.beginPath();
        ctx.arc(ex, -8, 3.6, 0, Math.PI * 2);
        ctx.fill();
      }

      // Sculpted geometric beak & chevron body
      ctx.beginPath();
      ctx.moveTo(0, -3);
      ctx.lineTo(5.5, 6);
      ctx.lineTo(0, 14);
      ctx.lineTo(-5.5, 6);
      ctx.closePath();
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(-26, -18);
      ctx.quadraticCurveTo(-32, 16, -14, 42);
      ctx.lineTo(0, 52);
      ctx.lineTo(14, 42);
      ctx.quadraticCurveTo(32, 16, 26, -18);
      ctx.stroke();

      // Breast feather chevrons
      ctx.lineWidth = 1.15;
      ctx.beginPath();
      ctx.moveTo(-16, 18);
      ctx.lineTo(0, 30);
      ctx.lineTo(16, 18);
      ctx.moveTo(-12, 29);
      ctx.lineTo(0, 40);
      ctx.lineTo(12, 29);
      ctx.stroke();

      // Olive-laurel halo ring behind Owl of Athena
      ctx.strokeStyle = 'rgba(242, 206, 132, 0.56)';
      ctx.lineWidth = 1.1;
      ctx.setLineDash([4, 5]);
      ctx.beginPath();
      ctx.arc(0, 4, 62, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.restore();
    }

    ctx.restore();
  }

  // 4. Converging Warm Ochre-Gold & Bronze UR Card Frame Silhouette
  drawConvergingCardFrame(
    ctx,
    w,
    cx,
    cy,
    convergeProgress,
    'rgba(255, 244, 206, 0.96)',
    'rgba(227, 177, 84, 0.92)',
    'rgba(184, 116, 50, 0.88)'
  );

  ctx.restore();
}

/**
 * Update & draw settling golden olive-laurel leaves & dawn stars after Act 4 climax.
 */
function updateAndDrawLaurelMotes(
  ctx: CanvasRenderingContext2D,
  motes: LaurelMote[],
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

    const lifeRatio = 1 - m.age / m.maxAge;
    const alpha = Math.pow(lifeRatio, 1.35) * 0.88;

    if (m.kind === 'olive-leaf') {
      ctx.save();
      ctx.translate(m.x, m.y);
      ctx.rotate(m.rot);
      ctx.scale(1, Math.cos(m.age * 4.6));
      ctx.globalAlpha = alpha;
      ctx.fillStyle = m.color;
      ctx.beginPath();
      ctx.moveTo(-m.size, 0);
      ctx.quadraticCurveTo(0, -m.size * 0.56, m.size, 0);
      ctx.quadraticCurveTo(0, m.size * 0.56, -m.size, 0);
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
 * Exclusive 4-Act Flagship Cinematic for Aristotle (UR · 亚里士多德 · 理性的黎明)
 *
 * Wall-clock synced timeline (~7.75s) + clamped dt physics:
 * - Act 1 (吕克昂的晨雾): Fluted Doric colonnade, angled golden morning sunbeams, bronze Golden Mean balance scale.
 * - Act 2 (万学归宗与三段论): Interlocking Syllogism Tri-Rings -> Six-Discipline Aristotelian Astrolabe & Taxonomy Wheel.
 * - Act 3 (理性之冠): Doric pediment arch & geometric Owl of Athena crest aligning into ochre-gold UR card frame.
 * - Act 4 -> Triumph: Sunlit Attic marble dawn unveils Aristotle UR card; olive-laurel motes settle & rAF stops cleanly.
 */
export const AristotleRevealStage: React.FC<RevealStageProps> = ({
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
  const [beat, setBeat] = useState<AristotleBeat>(reducedMotion ? 'act1' : 'extract');
  const [heroFlipped, setHeroFlipped] = useState(false);
  const [cardVisible, setCardVisible] = useState(false);
  const [headerVisible, setHeaderVisible] = useState(false);
  const [controlsReady, setControlsReady] = useState(false);
  const [epigraphMode, setEpigraphMode] = useState<'none' | 'darkness' | 'light'>('none');
  const [darknessLevel, setDarknessLevel] = useState(0);
  const [dawnRadius, setDawnRadius] = useState(0);
  const [climaxBloom, setClimaxBloom] = useState(0);
  const [act2MarginaliaAlpha, setAct2MarginaliaAlpha] = useState(0);
  const [cinematicRafActive, setCinematicRafActive] = useState(true);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const cameraContainerRef = useRef<HTMLDivElement>(null);
  const cameraRef = useRef(new CameraRig());
  const dustRef = useRef<DawnDust[]>([]);
  const motesRef = useRef<LaurelMote[]>([]);
  const skippedRef = useRef(false);
  const triumphNotifiedRef = useRef(false);
  const onReachedTriumphRef = useRef(onReachedTriumph);
  onReachedTriumphRef.current = onReachedTriumph;

  const jumpToQuietTriumph = useCallback(() => {
    skippedRef.current = true;
    soundEngine.stopCinematicAudio();
    dustRef.current = [];
    motesRef.current = [];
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
    setDarknessLevel(0.95);
    setDawnRadius(0);
    setClimaxBloom(0);
    setAct2MarginaliaAlpha(0);
    setEpigraphMode('darkness');
    setCardVisible(false);
    setHeaderVisible(false);
    setControlsReady(false);
    soundEngine.playUrThemeCue('aristotle', 'act1');

    const t1 = window.setTimeout(() => {
      if (skippedRef.current) return;
      setBeat('act2');
      setAct2MarginaliaAlpha(0.86);
      soundEngine.playUrThemeCue('aristotle', 'act2');
    }, 740);

    const t2 = window.setTimeout(() => {
      if (skippedRef.current) return;
      setBeat('act4');
      setAct2MarginaliaAlpha(0);
      setDarknessLevel(0);
      setDawnRadius(1);
      setEpigraphMode('light');
      setCardVisible(true);
      setHeaderVisible(true);
      soundEngine.playUrThemeCue('aristotle', 'act4');
    }, 1520);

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

    const initSize = syncHighDpiCanvas(canvas, ctx);
    dustRef.current = seedDawnDust(initSize.w, initSize.h, 52);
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
        soundEngine.playUrThemeCue('aristotle', 'breach');
        camera.triggerImpulse(2.8);
        camera.setTarget(1.028, 0, 0);
      }
      if (!fired.act1 && elapsed >= T_ACT1) {
        fired.act1 = true;
        setBeat('act1');
        setEpigraphMode('darkness');
        soundEngine.playUrThemeCue('aristotle', 'act1');
        camera.setTarget(1.055, 0, 6);
      }
      if (!fired.act2 && elapsed >= T_ACT2) {
        fired.act2 = true;
        setBeat('act2');
        soundEngine.playUrThemeCue('aristotle', 'act2');
        camera.triggerImpulse(2.0);
        camera.setTarget(1.01, 0, 0);
      }
      if (!fired.act3 && elapsed >= T_ACT3) {
        fired.act3 = true;
        setBeat('act3');
        setEpigraphMode('none');
        soundEngine.playUrThemeCue('aristotle', 'act3');
        camera.setTarget(1.045, 0, -4);
      }
      if (!fired.act4 && elapsed >= T_ACT4) {
        fired.act4 = true;
        setBeat('act4');
        setEpigraphMode('light');
        soundEngine.playUrThemeCue('aristotle', 'act4');
        camera.triggerImpulse(3.0);
        camera.setTarget(1.025, 0, 0);
        motesRef.current = spawnLaurelMotes(cx, cy);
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

      // ===== 3. BACKDROP TERRACOTTA UMBER -> SUNLIT ATHENIAN OCHRE DAWN =====
      const darkIn = smoothstep(T_BREACH + 0.08, T_ACT1 + 0.14, elapsed);
      const darkOut = 1 - smoothstep(T_ACT4 + 0.06, T_ACT4 + 1.15, elapsed);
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
      if (elapsed >= T_ACT4 - 0.12 && elapsed <= T_ACT4 + 1.42) {
        const rise = smoothstep(T_ACT4 - 0.12, T_ACT4 + 0.22, elapsed);
        const fall = 1 - smoothstep(T_ACT4 + 0.32, T_ACT4 + 1.42, elapsed);
        nextBloom = Number((rise * fall * 0.88).toFixed(2));
      }
      if (Math.abs(nextBloom - lastBloom) >= 0.02) {
        lastBloom = nextBloom;
        setClimaxBloom(nextBloom);
      }

      const mgIn = smoothstep(T_ACT2 + 0.2, T_ACT2 + 0.68, elapsed);
      const mgOut = 1 - smoothstep(T_ACT3 - 0.24, T_ACT3 + 0.2, elapsed);
      const nextMg = Number((mgIn * mgOut).toFixed(2));
      if (Math.abs(nextMg - lastMarginalia) >= 0.02) {
        lastMarginalia = nextMg;
        setAct2MarginaliaAlpha(nextMg);
      }

      // ===== 4. CONTINUOUS HIGH-DPI CANVAS COMPOSITION =====
      ctx.clearRect(0, 0, w, h);

      // --- ACT 1: LYCEUM DAWN COLONNADE & GOLDEN MEAN BALANCE SCALE ---
      if (elapsed >= T_ACT1 - 0.16 && elapsed <= T_ACT2 + 0.32) {
        const a1In = smoothstep(T_ACT1 - 0.12, T_ACT1 + 0.26, elapsed);
        const a1Out = 1 - smoothstep(T_ACT2 - 0.12, T_ACT2 + 0.28, elapsed);
        const act1Progress = clamp01((elapsed - T_ACT1) / (T_ACT2 - T_ACT1));
        drawLyceumDawnScene(ctx, w, h, cx, cy, act1Progress, a1In * a1Out, dustRef.current, dt, elapsed);
      }

      // --- ACT 2: SYLLOGISM TRI-RINGS & SIX-DISCIPLINE TAXONOMY ASTROLABE ---
      if (elapsed >= T_ACT2 - 0.18 && elapsed <= T_ACT3 + 0.42) {
        const a2In = smoothstep(T_ACT2 - 0.15, T_ACT2 + 0.24, elapsed);
        const a2Out = 1 - smoothstep(T_ACT3 - 0.08, T_ACT3 + 0.38, elapsed);
        const act2Progress = clamp01((elapsed - T_ACT2) / (T_ACT3 - T_ACT2));
        const compressProgress = smoothstep(T_ACT3 - 0.34, T_ACT3 + 0.24, elapsed);
        drawSyllogismTaxonomyAstrolabe(
          ctx,
          w,
          h,
          cx,
          cy,
          act2Progress,
          compressProgress,
          a2In * a2Out,
          elapsed
        );
      }

      // --- ACT 3: DORIC PEDIMENT ARCH & OWL OF ATHENA CROWN CONVERGENCE ---
      if (elapsed >= T_ACT3 - 0.12 && elapsed <= T_CARD_EMERGE + 0.25) {
        const a3In = smoothstep(T_ACT3 - 0.1, T_ACT3 + 0.22, elapsed);
        const a3Out = 1 - smoothstep(T_ACT4 - 0.04, T_CARD_EMERGE + 0.18, elapsed);
        const act3Progress = clamp01((elapsed - T_ACT3) / (T_ACT4 - T_ACT3));
        const convergeProgress = smoothstep(T_ACT4 - 0.65, T_ACT4, elapsed);
        drawCrownOfReasonScene(ctx, w, h, cx, cy, act3Progress, convergeProgress, a3In * a3Out);
      }

      // --- ACT 4: GOLDEN OLIVE-LAUREL & DAWN DUST SETTLING MOTES ---
      let motesStillAlive = false;
      if (elapsed >= T_ACT4) {
        motesStillAlive = updateAndDrawLaurelMotes(ctx, motesRef.current, dt);
      }

      // Stop rAF completely once triumph is settled (zero idle GPU/CPU drain!)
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
      data-testid="aristotle-reveal-stage"
      data-reveal-beat={beat}
      data-cinematic-raf={cinematicRafActive ? 'true' : 'false'}
      className={
        isFullCinemaDark
          ? 'fixed inset-0 z-50 pt-16 light-museum-table overflow-hidden flex flex-col items-center justify-center'
          : 'relative flex-1 w-full min-h-[calc(100vh-4rem)] overflow-hidden flex flex-col items-center justify-center'
      }
    >
      {/* ================= WARM TERRACOTTA UMBER -> SUNLIT ATHENIAN OCHRE DAWN ================= */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          opacity: darknessLevel,
          background:
            dawnRadius > 0.01
              ? `radial-gradient(circle at 50% 48%, rgba(255, 244, 212, 0) ${(dawnRadius * 48).toFixed(1)}%, rgba(36, 23, 12, 0.88) ${(dawnRadius * 74 + 18).toFixed(1)}%, #150e08 100%)`
              : 'radial-gradient(ellipse 74% 64% at 50% 46%, #291b0f 0%, #1c1209 50%, #150e08 100%)',
        }}
      />

      {/* Quiet Warm Attic Marble Illumination Halo behind settled card */}
      <div
        className="absolute inset-0 pointer-events-none transition-opacity duration-700"
        style={{
          opacity: cardVisible ? (beat === 'triumph' ? 0.56 : 0.84) : 0,
          background:
            'radial-gradient(circle 460px at 50% 48%, rgba(255, 242, 204, 0.72) 0%, rgba(218, 174, 96, 0.18) 44%, transparent 78%)',
        }}
      />

      {/* BACK-STAGE WARM OCHRE DAWN BLOOM (sits BEHIND card so portrait & bronze frame stay crisp) */}
      {climaxBloom > 0.01 && (
        <div
          className="absolute inset-0 pointer-events-none z-10"
          style={{
            opacity: climaxBloom,
            background:
              'radial-gradient(circle 540px at 50% 48%, rgba(255, 249, 230, 0.96) 0%, rgba(242, 202, 118, 0.54) 42%, rgba(238, 224, 196, 0.24) 74%, transparent 100%)',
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

        {/* ===== PHASE 0: SEAMLESS EXTRACTION & ATHENIAN BRONZE UR BREACH ===== */}
        {showExtractionCard && !reducedMotion && (
          <UrExtractionOverlay
            pack={pack}
            totalCards={totalCards}
            runId={runId}
            isBreached={isBreached}
            breachAccentHex="#e8bc68"
            breachGlowRgba="rgba(232, 188, 104, 0.56)"
            breachLabel="✦ 吕克昂晨钟回响 · 至高理性档案苏醒"
          />
        )}

        {/* ===== ACT 2 GREEK MARGINALIA & SQUARE OF OPPOSITION OVERLAY ===== */}
        {act2MarginaliaAlpha > 0.01 && (
          <div
            className="absolute inset-0 pointer-events-none z-20 flex items-center justify-center"
            style={{ opacity: act2MarginaliaAlpha }}
            aria-hidden="true"
          >
            <div className="relative w-full max-w-4xl h-[440px] px-6">
              {/* Top-Left Miniature Square of Opposition (A · E · I · O) */}
              <svg
                viewBox="0 0 180 130"
                className="hidden sm:block absolute top-8 left-8 w-[166px] h-[120px] opacity-82"
                fill="none"
              >
                <rect x="40" y="20" width="96" height="76" stroke="#e8c37a" strokeWidth="1" strokeOpacity="0.72" />
                <line x1="40" y1="20" x2="136" y2="96" stroke="#f5d896" strokeWidth="0.85" strokeDasharray="3 3" strokeOpacity="0.58" />
                <line x1="136" y1="20" x2="40" y2="96" stroke="#f5d896" strokeWidth="0.85" strokeDasharray="3 3" strokeOpacity="0.58" />
                <circle cx="40" cy="20" r="2.8" fill="#fff2cc" />
                <circle cx="136" cy="20" r="2.8" fill="#fff2cc" />
                <circle cx="40" cy="96" r="2.8" fill="#e6b65e" />
                <circle cx="136" cy="96" r="2.8" fill="#e6b65e" />
                <text x="27" y="24" fill="#fff1c8" fontSize="11" fontFamily="Cormorant Garamond, Georgia, serif" fontWeight="700">A</text>
                <text x="144" y="24" fill="#fff1c8" fontSize="11" fontFamily="Cormorant Garamond, Georgia, serif" fontWeight="700">E</text>
                <text x="29" y="100" fill="#f3cd7e" fontSize="11" fontFamily="Cormorant Garamond, Georgia, serif" fontWeight="700">I</text>
                <text x="144" y="100" fill="#f3cd7e" fontSize="11" fontFamily="Cormorant Garamond, Georgia, serif" fontWeight="700">O</text>
                <text x="88" y="118" fill="#dfb96d" fontSize="8.5" fontFamily="JetBrains Mono, monospace" textAnchor="middle" letterSpacing="1.6">
                  ΟΡΓΑΝΟΝ · SYLLOGISMUS
                </text>
              </svg>

              {/* Top-Right Syllogism Rule & Organon Reference */}
              <div className="absolute top-12 right-8 sm:right-12 text-right">
                <div className="font-mono-archival text-sm sm:text-lg tracking-[0.16em] text-[#ffefc2]/92">
                  A → B, B → C ⊢ A → C
                </div>
                <div className="font-editorial italic text-xs sm:text-sm tracking-[0.14em] text-[#e0be7c]/80 mt-1">
                  ΟΡΓΑΝΟΝ · Analytica Priora
                </div>
              </div>

              {/* Bottom-Left Lyceum Date Stamp */}
              <div className="hidden sm:block absolute bottom-20 left-12">
                <div className="font-mono-archival text-xs tracking-[0.22em] text-[#e8cb84]/78">
                  LYCEUM · 335 BCE
                </div>
              </div>

              {/* Bottom-Right Golden Mean & Peripatetic Inscription */}
              <div className="hidden sm:block absolute bottom-20 right-12 text-right">
                <div className="font-editorial italic text-xs tracking-[0.18em] text-[#e8cb84]/76">
                  ΜΕΣΟΤΗΣ · ΗΘΙΚΑ ΝΙΚΟΜΑΧΕΙΑ
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ===== ACT 4 & QUIET MUSEUM APPRECIATION: WEIGHTED HERO ARISTOTLE UR CARD ===== */}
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
            epigraph="“求知是人类的本性；吾爱吾师，吾更爱真理。”"
            inspectionHint="拖动倾斜细赏多立克浮雕柱框与倾角显现的对当方阵、中道天平隐藏烫金 · 点击或横滑翻看背面档案"
            themeAccentColor="#8f571d"
            onViewAllResults={onViewAllResults}
            onDrawAgain={onDrawAgain}
          />
        )}
      </div>

      {/* ================= EDITORIAL SUBTITLE LAYER ================= */}
      {epigraphMode === 'darkness' && !cardVisible && (
        <div
          data-testid="aristotle-act-subtitle"
          className="absolute bottom-12 sm:bottom-16 inset-x-4 z-30 flex flex-col items-center text-center pointer-events-none"
        >
          <p className="font-editorial italic text-base sm:text-xl tracking-[0.22em] text-[#f5e3bd]/92 drop-shadow-[0_2px_16px_rgba(0,0,0,0.85)] transition-opacity duration-700">
            “吕克昂晨雾散开，万物在理性与秩序中各归其位……”
          </p>
        </div>
      )}

      {epigraphMode === 'light' && !headerVisible && (
        <div
          data-testid="aristotle-dawn-epigraph"
          className="absolute bottom-12 sm:bottom-16 inset-x-4 z-30 flex flex-col items-center text-center pointer-events-none"
        >
          <p className="ur-banner-reveal font-editorial italic text-base sm:text-xl tracking-[0.2em] text-[#7a4f1b] drop-shadow-[0_2px_18px_rgba(255,248,224,0.95)]">
            “求知是人类的本性；吾爱吾师，吾更爱真理。”
          </p>
        </div>
      )}

      {/* ================= SKIP CINEMATIC BUTTON ================= */}
      {showSkip && <UrSkipButton darknessLevel={darknessLevel} onSkip={jumpToQuietTriumph} />}
    </div>
  );
};
