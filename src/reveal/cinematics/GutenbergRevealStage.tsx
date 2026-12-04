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

type GutenbergBeat = 'extract' | 'breach' | 'act1' | 'act2' | 'act3' | 'act4' | 'triumph';

// Seamless single-shot wall-clock timeline (~8.00s), tightly synced to urSoundThemes.ts ('gutenberg')
const T_BREACH = 0.76;
const T_ACT1 = 1.42; // 铅字排阵：美因茨工坊微光 + 3D 铅锡活字逐枚落入铜排字托盘 + 油墨滚筒压泽
const T_ACT2 = 3.00; // 压印与书页飞扬：橡木螺旋印刷机重压降落 -> 42行红黑彩饰书页腾起 -> 化作万千发光书页飞向世界经纬
const T_ACT3 = 4.86; // 万卷归流：印刷机套准十字线、42行双栏金线与飞舞书页汇聚为铅锡朱红金卡框
const T_ACT4 = 6.36; // 知识破晓：美因茨手工棉纸晨曦径向展开 + 诗句先现
const T_CARD_EMERGE = 6.56; // 古登堡 UR 卡牌庄严浮现
const T_TRIUMPH = 8.00; // 静谧博物馆鉴赏态，金墨星火落定，rAF 彻底停止

const ROW1_GLYPHS = ['L', 'U', 'X', '·', 'D', 'E', 'I', '✦'];
const ROW2_GLYPHS = ['M', 'A', 'I', 'N', 'Z', '1', '4', '5'];

interface WorkshopDust {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  phase: number;
}

interface FlyingBookPage {
  delay: number;
  meridianAngle: number;
  curveBend: number;
  speed: number;
  size: number;
  flapFreq: number;
  flapPhase: number;
  rubricSeed: boolean;
  startAngle: number;
}

interface InkSparkMote {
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
  kind: 'star' | 'folio';
}

/**
 * Draw warm 15th-century Mainz tallow-lamp ambient glow illuminating the dark printer's bench.
 */
function drawTallowWorkshopGlow(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  cx: number,
  cy: number,
  elapsed: number,
  alpha: number
): void {
  if (alpha <= 0.01) return;
  const flicker = 0.94 + 0.06 * Math.sin(elapsed * 5.8) + 0.03 * Math.sin(elapsed * 11.3);
  const glowR = Math.min(w, h) * 0.54 * flicker;

  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const lampGrad = ctx.createRadialGradient(cx, cy - h * 0.16, 12, cx, cy, glowR);
  lampGrad.addColorStop(0, `rgba(255, 224, 152, ${(0.28 * alpha).toFixed(3)})`);
  lampGrad.addColorStop(0.42, `rgba(196, 124, 58, ${(0.12 * alpha).toFixed(3)})`);
  lampGrad.addColorStop(0.75, `rgba(118, 42, 32, ${(0.05 * alpha).toFixed(3)})`);
  lampGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = lampGrad;
  ctx.fillRect(0, 0, w, h);
  ctx.restore();
}

/**
 * Act 1 — Cast lead-tin movable type blocks dropping smoothly and locking crisply one-by-one
 * into a horizontal brass composing stick in two neat rows, followed by a wet ink brayer roller pass.
 */
function drawMovableTypeComposingStick(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  unit: number,
  act1Progress: number,
  elapsed: number,
  alpha: number
): void {
  if (alpha <= 0.01) return;

  const stickW = Math.min(430, Math.max(248, unit * 0.62));
  const cols = 8;
  const padX = stickW * 0.075;
  const innerW = stickW - padX * 2;
  const gapX = 5;
  const blockW = (innerW - gapX * (cols - 1)) / cols;
  const blockH = Math.min(34, Math.max(22, blockW * 0.72));
  const rowGap = 7;
  const stickH = blockH * 2 + rowGap + 24;
  const sx = cx - stickW * 0.5;
  const sy = cy - stickH * 0.5 + 16;

  // Ink brayer roller sweeps left -> right across the composed type once both rows lock in
  const rollerT = smoothstep(0.66, 0.96, act1Progress);
  const rollerX = lerp(sx - 44, sx + stickW + 44, easeInOutSine(rollerT));

  ctx.save();
  ctx.globalAlpha = alpha;

  // 1. Horizontal Milled Brass Composing Stick (back lip & recessed bed)
  const brassGrad = ctx.createLinearGradient(sx, sy, sx + stickW, sy + stickH);
  brassGrad.addColorStop(0, '#785a24');
  brassGrad.addColorStop(0.28, '#e8ca7e');
  brassGrad.addColorStop(0.54, '#fff2c4');
  brassGrad.addColorStop(0.78, '#b88d3a');
  brassGrad.addColorStop(1, '#5e4418');

  // Soft cast shadow beneath composing stick
  ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
  ctx.beginPath();
  ctx.roundRect(sx + 4, sy + 10, stickW, stickH + 6, 7);
  ctx.fill();

  // Recessed iron-black composing tray floor
  ctx.fillStyle = '#15161c';
  ctx.strokeStyle = brassGrad;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.roundRect(sx, sy, stickW, stickH, 6);
  ctx.fill();
  ctx.stroke();

  // Left fixed brass headstop & right adjustable brass knee-clamp with thumbscrew
  ctx.fillStyle = brassGrad;
  ctx.fillRect(sx + 2, sy + 2, padX * 0.58, stickH - 4);
  ctx.fillRect(sx + stickW - padX * 0.58 - 2, sy + 2, padX * 0.58, stickH - 4);
  // Brass clamping screw knob on right outer edge
  ctx.strokeStyle = '#f2d996';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(sx + stickW, cy + 16);
  ctx.lineTo(sx + stickW + 16, cy + 16);
  ctx.stroke();
  ctx.fillStyle = '#fae5ac';
  ctx.beginPath();
  ctx.arc(sx + stickW + 18, cy + 16, 4.2, 0, Math.PI * 2);
  ctx.fill();

  // 2. Two Neat Rows of 3D Cast Lead-Tin Movable Type Blocks locking into place
  const rows = [ROW1_GLYPHS, ROW2_GLYPHS];
  for (let r = 0; r < 2; r++) {
    for (let c = 0; c < cols; c++) {
      const idx = r * cols + c;
      // Distributed cleanly across act1Progress 0.04..0.68 to mirror the 8 crisp audio clacks
      const dropStart = 0.03 + idx * 0.038;
      const dropDur = 0.14;
      const dropT = clamp01((act1Progress - dropStart) / dropDur);
      if (dropT <= 0) continue;

      // Crisp mechanical gravity drop with tiny damped seating recoil
      const seated = easeOutCubic(dropT);
      const impactSnap = dropT > 0.78 && dropT < 1 ? Math.sin(((dropT - 0.78) / 0.22) * Math.PI) * 2.2 : 0;
      const bx = sx + padX + c * (blockW + gapX);
      const targetY = sy + 11 + r * (blockH + rowGap);
      const by = lerp(targetY - 96, targetY, seated) - impactSnap;

      const blockAlpha = smoothstep(0, 0.25, dropT);
      const isInked = rollerT > 0.01 && bx + blockW * 0.5 <= rollerX;

      ctx.save();
      ctx.globalAlpha = alpha * blockAlpha;

      // 3D top metallic bevel face (lead-tin-antimony pewter alloy)
      const depth = 4.5;
      ctx.fillStyle = isInked ? '#2b303d' : '#c6ccd8';
      ctx.beginPath();
      ctx.moveTo(bx, by);
      ctx.lineTo(bx + depth, by - depth);
      ctx.lineTo(bx + blockW + depth, by - depth);
      ctx.lineTo(bx + blockW, by);
      ctx.closePath();
      ctx.fill();

      // 3D right metallic flank
      ctx.fillStyle = isInked ? '#181b24' : '#676d7d';
      ctx.beginPath();
      ctx.moveTo(bx + blockW, by);
      ctx.lineTo(bx + blockW + depth, by - depth);
      ctx.lineTo(bx + blockW + depth, by + blockH - depth);
      ctx.lineTo(bx + blockW, by + blockH);
      ctx.closePath();
      ctx.fill();

      // Front cast lead block body
      const bodyGrad = ctx.createLinearGradient(bx, by, bx + blockW, by + blockH);
      if (isInked) {
        bodyGrad.addColorStop(0, '#3e4556');
        bodyGrad.addColorStop(0.35, '#191c24');
        bodyGrad.addColorStop(0.68, '#555d72');
        bodyGrad.addColorStop(1, '#14161d');
      } else {
        bodyGrad.addColorStop(0, '#eef1f7');
        bodyGrad.addColorStop(0.45, '#9299a8');
        bodyGrad.addColorStop(1, '#4c515f');
      }
      ctx.fillStyle = bodyGrad;
      ctx.fillRect(bx, by, blockW, blockH);

      // Crisp specular highlight rim
      ctx.strokeStyle = isInked ? 'rgba(218, 228, 248, 0.55)' : 'rgba(255, 250, 236, 0.65)';
      ctx.lineWidth = 0.85;
      ctx.strokeRect(bx + 0.4, by + 0.4, blockW - 0.8, blockH - 0.8);

      // Authentic horizontal typographer's nick groove near bottom of cast sort
      ctx.strokeStyle = 'rgba(18, 20, 26, 0.72)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(bx + 1, by + blockH - 4.5);
      ctx.lineTo(bx + blockW - 1, by + blockH - 4.5);
      ctx.stroke();

      // Raised horizontally MIRRORED blackletter/serif glyph on cast block face
      ctx.save();
      ctx.translate(bx + blockW * 0.5, by + blockH * 0.56);
      ctx.scale(-1, 1);
      ctx.fillStyle = isInked ? '#f5e4bc' : '#1b1d24';
      ctx.font = `700 ${Math.round(blockH * 0.56)}px "Cormorant Garamond", Georgia, serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(rows[r][c], 0, 0);
      ctx.restore();

      // Wet metallic specular glint flash once roller inks the block
      if (isInked) {
        const wetSheen = 0.35 + 0.25 * Math.sin(elapsed * 5 + idx);
        ctx.fillStyle = `rgba(210, 228, 255, ${(wetSheen * 0.35).toFixed(3)})`;
        ctx.fillRect(bx + 2, by + 1.5, blockW - 4, 2.4);
      }

      // Crisp cool-pewter lock-in spark at the exact moment block snaps onto rail
      if (dropT > 0.82 && dropT < 0.99) {
        const spA = Math.sin(((dropT - 0.82) / 0.17) * Math.PI);
        drawFourPointStar(
          ctx,
          bx + blockW * 0.5,
          by + blockH,
          7.5 * spA,
          0.3,
          '#f2f6ff',
          spA * 0.92
        );
      }

      ctx.restore();
    }
  }

  // 3. Front beveled brass retaining lip & typographic rule ticks
  ctx.fillStyle = brassGrad;
  ctx.fillRect(sx + 4, sy + stickH - 5.5, stickW - 8, 5.5);
  ctx.strokeStyle = 'rgba(66, 46, 14, 0.72)';
  ctx.lineWidth = 0.8;
  for (let t = 1; t < 16; t++) {
    const tx = sx + (stickW * t) / 16;
    ctx.beginPath();
    ctx.moveTo(tx, sy + stickH - 5.5);
    ctx.lineTo(tx, sy + stickH - (t % 4 === 0 ? 1 : 3));
    ctx.stroke();
  }

  // 4. Articulated Printer's Wet Ink Roller (Brayer) gliding smoothly across composed lead type
  if (rollerT > 0.01 && rollerT < 0.99) {
    const rollerAlpha = smoothstep(0.01, 0.12, rollerT) * (1 - smoothstep(0.88, 0.99, rollerT));
    const cylW = 24;
    const cylH = stickH + 18;
    const cylY = sy - 9;

    ctx.save();
    ctx.globalAlpha = alpha * rollerAlpha;

    // Wet ink sheen cylinder
    const cylGrad = ctx.createLinearGradient(rollerX - cylW * 0.5, cylY, rollerX + cylW * 0.5, cylY);
    cylGrad.addColorStop(0, '#0a0b10');
    cylGrad.addColorStop(0.32, '#2d3342');
    cylGrad.addColorStop(0.52, '#7d879e');
    cylGrad.addColorStop(0.72, '#1a1d26');
    cylGrad.addColorStop(1, '#08090d');

    ctx.fillStyle = cylGrad;
    ctx.strokeStyle = 'rgba(235, 224, 194, 0.55)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.roundRect(rollerX - cylW * 0.5, cylY, cylW, cylH, 7);
    ctx.fill();
    ctx.stroke();

    // Brass axle caps & trailing oak brayer handle
    ctx.fillStyle = '#e8ca7e';
    ctx.fillRect(rollerX - 4, cylY - 5, 8, 5);
    ctx.fillRect(rollerX - 4, cylY + cylH, 8, 5);

    ctx.strokeStyle = '#d8b76a';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(rollerX, cylY - 4);
    ctx.lineTo(rollerX - 24, cylY - 22);
    ctx.lineTo(rollerX - 58, cylY - 22);
    ctx.stroke();

    ctx.restore();
  }

  ctx.restore();
}

/**
 * Act 2 — Monumental Gutenberg Oak Screw Press beam, rotating helical wooden spindle,
 * lever bar, and heavy iron-bound platen descending onto bed then lifting cleanly upward.
 */
function drawGutenbergScrewPress(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  unit: number,
  pressDownT: number,
  liftT: number,
  impactFlash: number,
  alpha: number
): void {
  if (alpha <= 0.01) return;

  const pressW = Math.min(340, Math.max(210, unit * 0.46));
  const cheekW = Math.max(16, pressW * 0.075);
  const bedY = cy + Math.min(82, unit * 0.13);
  const topY = cy - Math.min(205, unit * 0.34);

  // Platen plunges forcefully down onto the type bed, then lifts gracefully up
  const plungeY = lerp(topY + 96, bedY - 14, easeOutCubic(pressDownT));
  const platenY = lerp(plungeY, topY + 76, easeInOutSine(liftT));
  const screwPhase = pressDownT * 2.4 - liftT * 2.2;

  ctx.save();
  ctx.globalAlpha = alpha;

  // Oak timber gradient
  const oakGrad = ctx.createLinearGradient(cx - pressW * 0.5, topY, cx + pressW * 0.5, bedY);
  oakGrad.addColorStop(0, '#362314');
  oakGrad.addColorStop(0.32, '#694626');
  oakGrad.addColorStop(0.58, '#875c32');
  oakGrad.addColorStop(1, '#2b1b0e');

  // 1. Twin Heavy Upright Oak Cheeks framing the press
  ctx.fillStyle = oakGrad;
  ctx.strokeStyle = 'rgba(235, 206, 146, 0.44)';
  ctx.lineWidth = 1.25;
  ctx.fillRect(cx - pressW * 0.5, topY, cheekW, bedY - topY + 26);
  ctx.strokeRect(cx - pressW * 0.5, topY, cheekW, bedY - topY + 26);
  ctx.fillRect(cx + pressW * 0.5 - cheekW, topY, cheekW, bedY - topY + 26);
  ctx.strokeRect(cx + pressW * 0.5 - cheekW, topY, cheekW, bedY - topY + 26);

  // 2. Massive Upper Oak Head Crossbeam & Cap
  ctx.fillStyle = oakGrad;
  ctx.fillRect(cx - pressW * 0.56, topY - 10, pressW * 1.12, 26);
  ctx.strokeRect(cx - pressW * 0.56, topY - 10, pressW * 1.12, 26);

  // Forged iron corner bolts on head beam
  ctx.fillStyle = '#c8cedc';
  for (const bx of [cx - pressW * 0.46, cx + pressW * 0.46]) {
    ctx.beginPath();
    ctx.arc(bx, topY + 3, 3.2, 0, Math.PI * 2);
    ctx.fill();
  }

  // 3. Central Helical Threaded Wooden Spindle Screw (rotates visibly as platen drives!)
  const spindleW = Math.max(22, pressW * 0.095);
  const spindleTop = topY + 16;
  const spindleBot = platenY;
  const spindleGrad = ctx.createLinearGradient(cx - spindleW * 0.5, 0, cx + spindleW * 0.5, 0);
  spindleGrad.addColorStop(0, '#382414');
  spindleGrad.addColorStop(0.4, '#b88b52');
  spindleGrad.addColorStop(0.65, '#f0d49c');
  spindleGrad.addColorStop(1, '#2e1d0f');

  ctx.save();
  ctx.beginPath();
  ctx.rect(cx - spindleW * 0.5, spindleTop, spindleW, Math.max(0, spindleBot - spindleTop));
  ctx.fillStyle = spindleGrad;
  ctx.fill();
  ctx.strokeStyle = 'rgba(246, 224, 174, 0.58)';
  ctx.lineWidth = 1.1;
  ctx.stroke();
  ctx.clip();

  // Animated helical screw thread grooves
  const pitch = 14;
  const offset = ((screwPhase * pitch) % pitch + pitch) % pitch;
  ctx.strokeStyle = 'rgba(32, 18, 8, 0.82)';
  ctx.lineWidth = 2.6;
  for (let ty = spindleTop - pitch + offset; ty < spindleBot + pitch; ty += pitch) {
    ctx.beginPath();
    ctx.moveTo(cx - spindleW * 0.6, ty + 4);
    ctx.lineTo(cx + spindleW * 0.6, ty - 4);
    ctx.stroke();
  }
  ctx.restore();

  // 4. Turned Oak Press Lever Bar swinging across spindle collar
  const collarY = lerp(spindleTop + 26, platenY - 22, 0.72);
  const leverAngle = Math.sin(screwPhase * 1.45);
  const leverSpan = pressW * 0.42 * (0.45 + 0.55 * Math.cos(leverAngle));
  const leverDir = leverAngle >= 0 ? 1 : -1;

  ctx.strokeStyle = '#e8c98a';
  ctx.lineWidth = 5.2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx, collarY);
  ctx.lineTo(cx + leverDir * leverSpan, collarY - 8);
  ctx.stroke();
  ctx.fillStyle = '#fff0c8';
  ctx.beginPath();
  ctx.arc(cx + leverDir * leverSpan, collarY - 8, 5, 0, Math.PI * 2);
  ctx.fill();

  // 5. Heavy Iron-Shod Platen Plate
  const platenW = pressW * 0.74;
  const platenGrad = ctx.createLinearGradient(cx - platenW * 0.5, platenY, cx + platenW * 0.5, platenY + 14);
  platenGrad.addColorStop(0, '#3a3e48');
  platenGrad.addColorStop(0.35, '#a8b0c0');
  platenGrad.addColorStop(0.58, '#edf0f7');
  platenGrad.addColorStop(1, '#2f323b');

  ctx.fillStyle = platenGrad;
  ctx.strokeStyle = '#f5e8cc';
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.roundRect(cx - platenW * 0.5, platenY, platenW, 14, 2.5);
  ctx.fill();
  ctx.stroke();

  // 6. Stone Press Bed / Coffin Platform below platen
  ctx.fillStyle = '#252730';
  ctx.strokeStyle = 'rgba(232, 214, 176, 0.6)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.roundRect(cx - pressW * 0.46, bedY, pressW * 0.92, 16, 3);
  ctx.fill();
  ctx.stroke();

  // 7. Decisive Impression Flash along bed seam right at press impact!
  if (impactFlash > 0.01) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const flashW = pressW * (0.9 + (1 - impactFlash) * 0.6);
    const fGrad = ctx.createRadialGradient(cx, bedY, 2, cx, bedY, flashW * 0.55);
    fGrad.addColorStop(0, `rgba(255, 248, 224, ${(0.95 * impactFlash).toFixed(3)})`);
    fGrad.addColorStop(0.35, `rgba(236, 98, 68, ${(0.58 * impactFlash).toFixed(3)})`);
    fGrad.addColorStop(0.7, `rgba(242, 206, 122, ${(0.24 * impactFlash).toFixed(3)})`);
    fGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = fGrad;
    ctx.beginPath();
    ctx.ellipse(cx, bedY, flashW * 0.55, 36 * impactFlash + 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  ctx.restore();
}

/**
 * Draw the newly printed luminous 42-line rubricated illuminated Mainz Bible page
 * peeling cleanly off the press bed and rising into the air.
 */
function drawIlluminatedHeroPage(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  pageW: number,
  pageH: number,
  curlAmt: number,
  alpha: number
): void {
  if (alpha <= 0.01) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.globalAlpha = alpha;

  // Radiant golden illumination aura around the fresh printed folio
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const glow = ctx.createRadialGradient(0, 0, pageW * 0.12, 0, 0, pageH * 0.95);
  glow.addColorStop(0, 'rgba(255, 246, 214, 0.55)');
  glow.addColorStop(0.45, 'rgba(232, 186, 102, 0.22)');
  glow.addColorStop(0.75, 'rgba(206, 68, 48, 0.1)');
  glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, 0, pageH * 0.95, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Gently arched handmade Mainz cotton-rag folio sheet
  const hw = pageW * 0.5;
  const hh = pageH * 0.5;
  const liftCurve = curlAmt * 8;

  const paperGrad = ctx.createLinearGradient(-hw, -hh, hw, hh);
  paperGrad.addColorStop(0, '#fffcf2');
  paperGrad.addColorStop(0.5, '#f6ebd2');
  paperGrad.addColorStop(1, '#e6d3aa');

  ctx.fillStyle = paperGrad;
  ctx.strokeStyle = '#d9b56c';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(-hw, -hh + liftCurve);
  ctx.quadraticCurveTo(0, -hh - liftCurve, hw, -hh + liftCurve);
  ctx.lineTo(hw, hh + liftCurve * 0.4);
  ctx.quadraticCurveTo(0, hh - liftCurve * 0.6, -hw, hh + liftCurve * 0.4);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Inner gilded manuscript frame margin
  const mX = hw * 0.78;
  const mY = hh * 0.8;
  ctx.strokeStyle = 'rgba(182, 134, 54, 0.45)';
  ctx.lineWidth = 0.75;
  ctx.strokeRect(-mX, -mY, mX * 2, mY * 2);

  // Authentic 2-column 42-line blackletter typography blocks (Column 1 & Column 2)
  const gutter = pageW * 0.06;
  const colW = mX - gutter * 0.5 - 4;
  const lines = 14;

  // Rubricated Vermilion Illuminated Gothic Initial ('I') at top-left of Column 1
  const initSize = colW * 0.36;
  ctx.fillStyle = '#c43726';
  ctx.fillRect(-mX + 3, -mY + 4, initSize, initSize);
  ctx.strokeStyle = '#f5d27a';
  ctx.lineWidth = 0.9;
  ctx.strokeRect(-mX + 3, -mY + 4, initSize, initSize);
  ctx.fillStyle = '#fff5d8';
  ctx.fillRect(-mX + 3 + initSize * 0.42, -mY + 6.5, initSize * 0.16, initSize - 5);

  ctx.strokeStyle = 'rgba(32, 28, 24, 0.74)';
  ctx.lineWidth = 1.3;
  for (let i = 0; i < lines; i++) {
    const ly = lerp(-mY + 7, mY - 7, i / (lines - 1));
    // Left column (wraps cleanly around rubric initial on first 3 rows)
    const c1Start = i < 3 ? -mX + 6 + initSize : -mX + 3;
    ctx.beginPath();
    ctx.moveTo(c1Start, ly);
    ctx.lineTo(-gutter * 0.5, ly);
    ctx.stroke();

    // Right column
    ctx.beginPath();
    ctx.moveTo(gutter * 0.5, ly);
    ctx.lineTo(mX - 3, ly);
    ctx.stroke();
  }

  // Subtle vermilion chapter rubric bar at top of Column 2
  ctx.strokeStyle = '#c93c2b';
  ctx.lineWidth = 1.7;
  ctx.beginPath();
  ctx.moveTo(gutter * 0.5, -mY + 7);
  ctx.lineTo(mX - 10, -mY + 7);
  ctx.stroke();

  ctx.restore();
}

/**
 * Draw a single 3D folded open book page flying in perspective with flapping parchment wings.
 */
function drawFlyingFoldedBookPage(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  headingAngle: number,
  flapAngle: number,
  hasRubric: boolean,
  alpha: number
): void {
  if (alpha <= 0.01 || size <= 1) return;

  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(headingAngle);
  ctx.globalAlpha = alpha;

  const wingSpan = size * (0.68 + 0.32 * Math.cos(flapAngle));
  const wingLift = size * 0.36 * Math.sin(flapAngle);
  const pageDepth = size * 0.64;

  // Soft warm illumination trail behind each soaring folio
  const halo = ctx.createRadialGradient(0, 0, 1, 0, 0, size * 1.4);
  halo.addColorStop(0, 'rgba(255, 242, 198, 0.36)');
  halo.addColorStop(1, 'rgba(255, 242, 198, 0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(0, 0, size * 1.4, 0, Math.PI * 2);
  ctx.fill();

  // Left folded page wing
  ctx.fillStyle = '#fbf3df';
  ctx.strokeStyle = 'rgba(214, 178, 108, 0.85)';
  ctx.lineWidth = 0.85;
  ctx.beginPath();
  ctx.moveTo(0, -pageDepth * 0.5);
  ctx.quadraticCurveTo(-wingSpan * 0.55, -pageDepth * 0.55 - wingLift, -wingSpan, -pageDepth * 0.36 - wingLift);
  ctx.lineTo(-wingSpan * 0.92, pageDepth * 0.44 - wingLift);
  ctx.quadraticCurveTo(-wingSpan * 0.45, pageDepth * 0.5 - wingLift * 0.5, 0, pageDepth * 0.5);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Right folded page wing
  ctx.fillStyle = '#f2e3bf';
  ctx.beginPath();
  ctx.moveTo(0, -pageDepth * 0.5);
  ctx.quadraticCurveTo(wingSpan * 0.55, -pageDepth * 0.55 - wingLift, wingSpan, -pageDepth * 0.36 - wingLift);
  ctx.lineTo(wingSpan * 0.92, pageDepth * 0.44 - wingLift);
  ctx.quadraticCurveTo(wingSpan * 0.45, pageDepth * 0.5 - wingLift * 0.5, 0, pageDepth * 0.5);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Miniature 2-column ink text strokes & tiny rubric vermilion illumination dot
  ctx.strokeStyle = 'rgba(42, 36, 30, 0.52)';
  ctx.lineWidth = 0.65;
  for (let l = -1; l <= 1; l++) {
    const ly = l * pageDepth * 0.22 - wingLift * 0.4;
    ctx.beginPath();
    ctx.moveTo(-wingSpan * 0.72, ly);
    ctx.lineTo(-wingSpan * 0.16, ly + wingLift * 0.2);
    ctx.moveTo(wingSpan * 0.16, ly + wingLift * 0.2);
    ctx.lineTo(wingSpan * 0.72, ly);
    ctx.stroke();
  }
  if (hasRubric) {
    ctx.fillStyle = '#cf3f2d';
    ctx.fillRect(-wingSpan * 0.72, -pageDepth * 0.26 - wingLift * 0.45, size * 0.14, size * 0.14);
  }

  ctx.restore();
}

/**
 * Draw Act 2 curving world meridians & multiplying 3D flock of glowing folded book pages
 * soaring outward across the globe, scattering sparks of literacy & illumination!
 */
function drawGlobalMeridiansAndPageFlock(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  cx: number,
  cy: number,
  unit: number,
  flock: FlyingBookPage[],
  flightT: number,
  elapsed: number,
  alpha: number
): void {
  if (alpha <= 0.01 || flightT <= 0.01) return;

  const globeR = Math.min(w * 0.44, h * 0.42, 340);
  const meridianReveal = easeOutCubic(smoothstep(0.0, 0.52, flightT));

  ctx.save();
  ctx.globalAlpha = alpha;

  // 1. Subtle Renaissance World Globe Latitude & Longitude Meridians unfurling behind pages
  ctx.save();
  ctx.translate(cx, cy);
  ctx.strokeStyle = `rgba(235, 206, 138, ${(0.24 * meridianReveal).toFixed(3)})`;
  ctx.lineWidth = 0.9;
  ctx.beginPath();
  ctx.arc(0, 0, globeR * meridianReveal, 0, Math.PI * 2);
  ctx.stroke();

  // Elliptical longitude meridians slowly turning
  const spin = elapsed * 0.22;
  for (let m = 0; m < 4; m++) {
    const rx = Math.abs(Math.cos(spin + (m * Math.PI) / 4)) * globeR * meridianReveal;
    ctx.strokeStyle = `rgba(222, 198, 146, ${(0.18 * meridianReveal).toFixed(3)})`;
    ctx.setLineDash(m % 2 === 0 ? [] : [4, 5]);
    ctx.beginPath();
    ctx.ellipse(0, 0, Math.max(4, rx), globeR * meridianReveal, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.setLineDash([]);

  // Curved latitude parallels
  for (const lat of [-0.52, 0, 0.52]) {
    const py = lat * globeR * meridianReveal;
    const halfSpan = Math.sqrt(Math.max(0, 1 - lat * lat)) * globeR * meridianReveal;
    ctx.strokeStyle = `rgba(218, 202, 168, ${(0.16 * meridianReveal).toFixed(3)})`;
    ctx.beginPath();
    ctx.ellipse(0, py, halfSpan, halfSpan * 0.16, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();

  // 2. Multiplying Sweeping Ribbon / Flock of Glowing 3D Folded Book Pages
  const maxReach = Math.max(w * 0.54, unit * 0.62);
  for (let i = 0; i < flock.length; i++) {
    const p = flock[i];
    const localT = clamp01((flightT - p.delay) * p.speed);
    if (localT <= 0.01) continue;

    const e = easeOutCubic(localT);
    const radius = maxReach * (0.14 + 0.92 * e);
    const theta = p.meridianAngle + p.curveBend * e * 1.15;
    // Slight 3D meridian perspective flattening for sweeping globe ribbon arc
    const px = cx + Math.cos(theta) * radius;
    const py = cy + Math.sin(theta) * radius * 0.66 - Math.sin(e * Math.PI) * 34;

    const prevE = Math.max(0, e - 0.04);
    const prevR = maxReach * (0.14 + 0.92 * prevE);
    const prevTheta = p.meridianAngle + p.curveBend * prevE * 1.15;
    const prevX = cx + Math.cos(prevTheta) * prevR;
    const prevY = cy + Math.sin(prevTheta) * prevR * 0.66 - Math.sin(prevE * Math.PI) * 34;

    const heading = Math.atan2(py - prevY, px - prevX) * 0.35;
    const flap = Math.sin(elapsed * p.flapFreq + p.flapPhase) * 0.95;
    const pageScale = p.size * lerp(0.55, 1.18, Math.sin(localT * Math.PI * 0.82));
    const pageAlpha = smoothstep(0.01, 0.18, localT) * (1 - smoothstep(0.82, 1.0, localT) * 0.35) * alpha;

    // Warm golden literacy ribbon wake behind page
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = `rgba(248, 214, 134, ${(0.24 * pageAlpha).toFixed(3)})`;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(prevX, prevY);
    ctx.lineTo(px, py);
    ctx.stroke();
    ctx.restore();

    drawFlyingFoldedBookPage(ctx, px, py, pageScale, heading, flap, p.rubricSeed, pageAlpha);

    // Subtle warm literacy spark trailing every 3rd page
    if (i % 3 === 0) {
      drawFourPointStar(
        ctx,
        lerp(prevX, px, 0.3),
        lerp(prevY, py, 0.3),
        3.6,
        elapsed * 2 + i,
        i % 6 === 0 ? '#ff8b72' : '#ffefbf',
        pageAlpha * 0.85
      );
    }
  }

  ctx.restore();
}

/**
 * Act 3 — Crisp Letterpress Registration Marks (╋), 42-Line Golden Double-Column Rules &
 * Converging Illuminated Book Pages locking cleanly into the Gutenberg UR card frame.
 */
function drawAct3PressConvergence(
  ctx: CanvasRenderingContext2D,
  w: number,
  cx: number,
  cy: number,
  flock: FlyingBookPage[],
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

  const ruleReveal = easeOutCubic(smoothstep(0.02, 0.58, act3Progress));
  const outerFade = 1 - smoothstep(0.68, 1.0, convergeProgress) * 0.52;

  ctx.save();
  ctx.globalAlpha = alpha;

  // 1. 42-Line Golden Double-Column Typographic Grid Rules emerging inside card silhouette
  const padX = cardW * 0.11;
  const padY = cardH * 0.1;
  const gutter = cardW * 0.06;
  const colW = (cardW - padX * 2 - gutter) * 0.5;
  const col1X = rx + padX;
  const col2X = rx + padX + colW + gutter;

  // Vertical column boundary rails
  ctx.strokeStyle = `rgba(232, 212, 162, ${(0.34 * ruleReveal * outerFade).toFixed(3)})`;
  ctx.lineWidth = 0.9;
  for (const vx of [col1X, col1X + colW, col2X, col2X + colW]) {
    ctx.beginPath();
    ctx.moveTo(vx, ry + padY);
    ctx.lineTo(vx, ry + padY + (cardH - padY * 2) * ruleReveal);
    ctx.stroke();
  }

  // Rhythmic horizontal 42-line golden leading rules (sampled cleanly at 21 visual lines)
  const ruleLines = 21;
  for (let i = 0; i < ruleLines; i++) {
    const f = i / (ruleLines - 1);
    if (f > ruleReveal) break;
    const ly = lerp(ry + padY, ry + cardH - padY, f);
    const isRubric = i === 0 || i === 10 || i === 20;
    ctx.strokeStyle = isRubric
      ? `rgba(218, 74, 54, ${(0.56 * outerFade).toFixed(3)})`
      : `rgba(222, 206, 168, ${(0.24 * outerFade).toFixed(3)})`;
    ctx.lineWidth = isRubric ? 1.15 : 0.7;
    ctx.beginPath();
    ctx.moveTo(col1X, ly);
    ctx.lineTo(col1X + colW, ly);
    ctx.moveTo(col2X, ly);
    ctx.lineTo(col2X + colW, ly);
    ctx.stroke();
  }

  // 2. Crisp Oversized Letterpress Registration Crop Marks (╋) snapping onto the 4 card corners
  const corners = [
    { x: rx, y: ry },
    { x: rx + cardW, y: ry },
    { x: rx + cardW, y: ry + cardH },
    { x: rx, y: ry + cardH },
  ];
  const lockSpread = lerp(1.26, 1.0, easeInOutSine(convergeProgress));

  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (const c of corners) {
    const px = cx + (c.x - cx) * lockSpread;
    const py = cy + (c.y - cy) * lockSpread;
    const arm = 16;

    ctx.strokeStyle = `rgba(242, 236, 220, ${(0.92 * ruleReveal).toFixed(3)})`;
    ctx.lineWidth = 1.45;
    ctx.beginPath();
    ctx.moveTo(px - arm, py);
    ctx.lineTo(px + arm, py);
    ctx.moveTo(px, py - arm);
    ctx.lineTo(px, py + arm);
    ctx.stroke();

    ctx.strokeStyle = `rgba(218, 72, 52, ${(0.84 * ruleReveal).toFixed(3)})`;
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.arc(px, py, 8.5 * lerp(1.35, 1.0, convergeProgress), 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();

  // 3. Returning Illuminated Book Pages spiraling smoothly into the card perimeter
  const returnCount = Math.min(16, flock.length);
  for (let i = 0; i < returnCount; i++) {
    const p = flock[i];
    const startR = Math.max(w * 0.44, cardH * 0.72);
    const angle = p.startAngle + act3Progress * 1.45;
    const sx = cx + Math.cos(angle) * startR;
    const sy = cy + Math.sin(angle) * startR * 0.78;

    // Target point along the emerging UR card perimeter
    const cosA = Math.cos(angle);
    const sinA = Math.sin(angle);
    const rectScale = 1 / Math.max(Math.abs(cosA) / (cardW * 0.5), Math.abs(sinA) / (cardH * 0.5));
    const tx = cx + cosA * rectScale;
    const ty = cy + sinA * rectScale;

    const c = easeInOutSine(convergeProgress);
    const px = lerp(sx, tx, c);
    const py = lerp(sy, ty, c);
    const size = lerp(p.size * 0.95, 5.5, c);
    const flap = Math.sin(elapsed * p.flapFreq + p.flapPhase) * 0.8;

    drawFlyingFoldedBookPage(ctx, px, py, size, angle * 0.25, flap, p.rubricSeed, alpha * (1 - c * 0.45));
  }

  // 4. Converging Cast-Pewter, Rubric Vermilion & Parchment Gold UR Card Frame Silhouette
  drawConvergingCardFrame(
    ctx,
    w,
    cx,
    cy,
    convergeProgress,
    '#d8dde8',
    '#c93e2c',
    '#f2da96'
  );

  ctx.restore();
}

/**
 * Exclusive 4-Act Flagship Cinematic for Johannes Gutenberg (UR · 约翰内斯·古登堡 · 知识的解放)
 *
 * Wall-clock synced timeline (~8.00s) + clamped deltaTime physics:
 * - Act 1: Tallow-lit Mainz workshop -> 3D cast lead-tin movable type blocks snap into brass composing stick
 *          in two neat rows -> ink roller glides across leaving wet pewter sheen
 * - Act 2: Monumental oak screw press & threaded spindle descend with weighted camera impulse -> platen lifts ->
 *          luminous 42-line rubricated illuminated book page rises & multiplies into a 3D flock soaring along world meridians
 * - Act 3: Letterpress registration crop marks (╋), 42-line golden column rules & soaring pages converge into card frame
 * - Act 4 -> Triumph: Sunlit Mainz rag-paper dawn -> weighted 3D Gutenberg UR card -> settling ink-sparks & rAF stop
 */
export const GutenbergRevealStage: React.FC<RevealStageProps> = ({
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
  const [beat, setBeat] = useState<GutenbergBeat>(reducedMotion ? 'act1' : 'extract');
  const [heroFlipped, setHeroFlipped] = useState(false);
  const [cardVisible, setCardVisible] = useState(false);
  const [headerVisible, setHeaderVisible] = useState(false);
  const [controlsReady, setControlsReady] = useState(false);
  const [epigraphMode, setEpigraphMode] = useState<'none' | 'press' | 'dawn'>('none');
  const [darknessLevel, setDarknessLevel] = useState(0);
  const [dawnRadius, setDawnRadius] = useState(0);
  const [climaxBloom, setClimaxBloom] = useState(0);
  const [act2MarginaliaAlpha, setAct2MarginaliaAlpha] = useState(0);
  const [cinematicRafActive, setCinematicRafActive] = useState(true);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const cameraContainerRef = useRef<HTMLDivElement>(null);
  const cameraRef = useRef(new CameraRig());
  const dustRef = useRef<WorkshopDust[]>([]);
  const flockRef = useRef<FlyingBookPage[]>([]);
  const motesRef = useRef<InkSparkMote[]>([]);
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
    setEpigraphMode('press');
    setCardVisible(false);
    setHeaderVisible(false);
    setControlsReady(false);
    soundEngine.playUrThemeCue('gutenberg', 'act1');

    const t1 = window.setTimeout(() => {
      if (skippedRef.current) return;
      setBeat('act2');
      setAct2MarginaliaAlpha(0.86);
      soundEngine.playUrThemeCue('gutenberg', 'act2');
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
      soundEngine.playUrThemeCue('gutenberg', 'act4');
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

    // Seed warm Mainz workshop dust motes floating in tallow light
    const dust: WorkshopDust[] = [];
    for (let i = 0; i < 44; i++) {
      dust.push({
        x: Math.random() * initSize.w,
        y: Math.random() * initSize.h,
        vx: (Math.random() - 0.5) * 9,
        vy: -4 - Math.random() * 8,
        size: 0.9 + Math.random() * 1.7,
        alpha: 0.14 + Math.random() * 0.34,
        phase: Math.random() * Math.PI * 2,
      });
    }
    dustRef.current = dust;

    // Seed deterministic sweeping 3D flock of 32 glowing folded book pages radiating across global meridians
    const flock: FlyingBookPage[] = [];
    const totalPages = 32;
    for (let i = 0; i < totalPages; i++) {
      const f = i / totalPages;
      const band = i % 4;
      const baseAngle =
        band === 0
          ? -Math.PI * 0.18 + (f - 0.5) * 1.35
          : band === 1
            ? Math.PI * 1.18 + (f - 0.5) * 1.35
            : band === 2
              ? -Math.PI * 0.62 + (f - 0.5) * 1.25
              : Math.PI * 0.42 + (f - 0.5) * 1.25;
      flock.push({
        delay: (i % 8) * 0.045 + Math.floor(i / 8) * 0.032,
        meridianAngle: baseAngle,
        curveBend: (i % 2 === 0 ? 1 : -1) * (0.42 + (i % 5) * 0.11),
        speed: 1.05 + (i % 4) * 0.14,
        size: 13 + (i % 5) * 3.2,
        flapFreq: 6.2 + (i % 4) * 1.35,
        flapPhase: i * 0.9,
        rubricSeed: i % 2 === 0,
        startAngle: (Math.PI * 2 * i) / totalPages,
      });
    }
    flockRef.current = flock;

    const spawnInkSparkMotes = (cx: number, cy: number) => {
      const palette = ['#fff8e0', '#f2da96', '#d8dde8', '#d94d38', '#ffebc2'];
      const motes: InkSparkMote[] = [];
      for (let i = 0; i < 56; i++) {
        const ang = (Math.PI * 2 * i) / 56 + (Math.random() - 0.5) * 0.15;
        const speed = 110 + Math.random() * 295;
        motes.push({
          x: cx + (Math.random() - 0.5) * 24,
          y: cy + (Math.random() - 0.5) * 24,
          vx: Math.cos(ang) * speed,
          vy: Math.sin(ang) * speed - 24,
          size: 2.6 + Math.random() * 3.8,
          color: palette[i % palette.length],
          age: 0,
          maxAge: 1.5 + Math.random() * 1.0,
          rot: Math.random() * Math.PI * 2,
          rotVel: (Math.random() - 0.5) * 4.2,
          kind: i % 3 === 0 ? 'folio' : 'star',
        });
      }
      motesRef.current = motes;
    };

    const fired = {
      extract: false,
      breach: false,
      act1: false,
      act2: false,
      pressImpact: false,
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
        soundEngine.playUrThemeCue('gutenberg', 'breach');
        camera.triggerImpulse(2.6);
        camera.setTarget(1.028, 0, 0);
      }
      if (!fired.act1 && elapsed >= T_ACT1) {
        fired.act1 = true;
        setBeat('act1');
        setEpigraphMode('press');
        soundEngine.playUrThemeCue('gutenberg', 'act1');
        camera.setTarget(1.055, 0, 8);
      }
      if (!fired.act2 && elapsed >= T_ACT2) {
        fired.act2 = true;
        setBeat('act2');
        soundEngine.playUrThemeCue('gutenberg', 'act2');
        camera.setTarget(1.035, 0, 4);
      }
      // Sync heavy Gutenberg Screw Press strike camera impulse directly to Act 2 audio thud (+0.10s)!
      if (!fired.pressImpact && elapsed >= T_ACT2 + 0.1) {
        fired.pressImpact = true;
        camera.triggerImpulse(3.2);
        camera.setTarget(1.008, 0, 0);
      }
      if (!fired.act3 && elapsed >= T_ACT3) {
        fired.act3 = true;
        setBeat('act3');
        setEpigraphMode('none');
        soundEngine.playUrThemeCue('gutenberg', 'act3');
        camera.setTarget(1.04, 0, 0);
      }
      if (!fired.act4 && elapsed >= T_ACT4) {
        fired.act4 = true;
        setBeat('act4');
        setEpigraphMode('dawn');
        soundEngine.playUrThemeCue('gutenberg', 'act4');
        camera.triggerImpulse(2.8);
        camera.setTarget(1.024, 0, 0);
        spawnInkSparkMotes(cx, cy);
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

      // ===== 3. IRON-GALL BLACK -> SUNLIT MAINZ PARCHMENT & RUBRIC GOLD DAWN =====
      const darkIn = smoothstep(T_BREACH + 0.08, T_ACT1 + 0.14, elapsed);
      const darkOut = 1 - smoothstep(T_ACT4 + 0.08, T_ACT4 + 1.16, elapsed);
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

      const mIn = smoothstep(T_ACT2 + 0.26, T_ACT2 + 0.72, elapsed);
      const mOut = 1 - smoothstep(T_ACT3 - 0.24, T_ACT3 + 0.2, elapsed);
      const nextMarg = Number((mIn * mOut).toFixed(2));
      if (Math.abs(nextMarg - lastMarginalia) >= 0.02) {
        lastMarginalia = nextMarg;
        setAct2MarginaliaAlpha(nextMarg);
      }

      // ===== 4. CONTINUOUS HIGH-DPI WORKSHOP & PRINTING CANVAS =====
      ctx.clearRect(0, 0, w, h);

      // Ambient tallow-lamp illumination & floating Mainz workshop dust across Acts 1–3
      const workshopAlpha =
        smoothstep(T_ACT1 - 0.12, T_ACT1 + 0.24, elapsed) *
        (1 - smoothstep(T_ACT4 - 0.1, T_ACT4 + 0.32, elapsed));
      if (workshopAlpha > 0.01) {
        drawTallowWorkshopGlow(ctx, w, h, cx, cy, elapsed, workshopAlpha);

        ctx.save();
        for (const d of dustRef.current) {
          d.x += (d.vx + Math.sin(elapsed * 0.75 + d.phase) * 3.5) * dt;
          d.y += d.vy * dt;
          if (d.y < 10) {
            d.y = h - 10;
            d.x = Math.random() * w;
          }
          if (d.x < 0) d.x = w;
          if (d.x > w) d.x = 0;
          const tw = 0.6 + 0.4 * Math.sin(elapsed * 2.2 + d.phase);
          ctx.fillStyle = `rgba(246, 226, 178, ${(d.alpha * tw * workshopAlpha).toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(d.x, d.y, d.size, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      // --- ACT 1: CAST LEAD-TIN MOVABLE TYPE BLOCKS SNAPPING INTO BRASS COMPOSING STICK ---
      if (elapsed >= T_ACT1 - 0.12 && elapsed <= T_ACT2 + 0.36) {
        const a1In = smoothstep(T_ACT1 - 0.1, T_ACT1 + 0.18, elapsed);
        const a1Out = 1 - smoothstep(T_ACT2 + 0.08, T_ACT2 + 0.34, elapsed);
        const act1Alpha = a1In * a1Out;
        const act1Progress = clamp01((elapsed - T_ACT1) / (T_ACT2 - T_ACT1));

        drawMovableTypeComposingStick(ctx, cx, cy, unit, act1Progress, elapsed, act1Alpha);
      }

      // --- ACT 2: MONUMENTAL SCREW PRESS STRIKE -> LUMINOUS 42-LINE PAGE -> GLOBAL PAGE FLOCK ---
      if (elapsed >= T_ACT2 - 0.22 && elapsed <= T_ACT3 + 0.42) {
        const a2In = smoothstep(T_ACT2 - 0.2, T_ACT2 + 0.06, elapsed);
        const a2Out = 1 - smoothstep(T_ACT3 - 0.08, T_ACT3 + 0.38, elapsed);
        const act2Alpha = a2In * a2Out;
        const tAct2 = clamp01((elapsed - T_ACT2) / (T_ACT3 - T_ACT2));

        // 2A. Screw Press enters cleanly from above, plunges forcefully onto bed right at T_ACT2 + 0.10s, then lifts
        const pressDownT = clamp01((elapsed - (T_ACT2 - 0.18)) / 0.28);
        const pressLiftT = smoothstep(0.14, 0.44, tAct2);
        const pressFade = 1 - smoothstep(0.46, 0.72, tAct2);
        const impactFlash =
          elapsed >= T_ACT2 + 0.06 && elapsed <= T_ACT2 + 0.44
            ? Math.sin(clamp01((elapsed - (T_ACT2 + 0.06)) / 0.38) * Math.PI)
            : 0;

        // Global meridians & multiplying 3D book-page flock launch right as platen lifts
        const flightT = smoothstep(0.26, 1.0, tAct2);
        drawGlobalMeridiansAndPageFlock(
          ctx,
          w,
          h,
          cx,
          cy,
          unit,
          flockRef.current,
          flightT,
          elapsed,
          act2Alpha
        );

        // Render Oak Screw Press frame & descending platen
        if (pressFade > 0.01) {
          drawGutenbergScrewPress(
            ctx,
            cx,
            cy,
            unit,
            pressDownT,
            pressLiftT,
            impactFlash,
            act2Alpha * pressFade
          );
        }

        // Single luminous newly-printed 42-line rubricated illuminated page rising out of the press bed!
        const heroLiftT = smoothstep(0.16, 0.56, tAct2);
        const heroFade = smoothstep(0.14, 0.24, tAct2) * (1 - smoothstep(0.62, 0.86, tAct2));
        if (heroFade > 0.01) {
          const bedY = cy + Math.min(82, unit * 0.13);
          const pageY = lerp(bedY - 12, cy - Math.min(34, unit * 0.06), easeOutCubic(heroLiftT));
          const pageW = Math.min(118, Math.max(76, unit * 0.175)) * lerp(0.86, 1.06, heroLiftT);
          const pageH = pageW * 1.38;
          const curlAmt = Math.sin(heroLiftT * Math.PI);
          drawIlluminatedHeroPage(ctx, cx, pageY, pageW, pageH, curlAmt, act2Alpha * heroFade);
        }
      }

      // --- ACT 3: LETTERPRESS REGISTRATION MARKS, 42-LINE GOLDEN RULES & PAGE CONVERGENCE ---
      if (elapsed >= T_ACT3 - 0.14 && elapsed <= T_CARD_EMERGE + 0.24) {
        const a3In = smoothstep(T_ACT3 - 0.12, T_ACT3 + 0.22, elapsed);
        const a3Out = 1 - smoothstep(T_ACT4 - 0.04, T_CARD_EMERGE + 0.18, elapsed);
        const act3Alpha = a3In * a3Out;
        const act3Progress = clamp01((elapsed - T_ACT3) / (T_ACT4 - T_ACT3));
        const convergeProgress = smoothstep(T_ACT4 - 0.74, T_ACT4, elapsed);

        drawAct3PressConvergence(
          ctx,
          w,
          cx,
          cy,
          flockRef.current,
          act3Progress,
          convergeProgress,
          elapsed,
          act3Alpha
        );
      }

      // --- ACT 4 & TRIUMPH: GOLDEN INK-SPARK & PARCHMENT LEAF MOTES SETTLING ---
      let motesStillAlive = false;
      if (elapsed >= T_ACT4 && motesRef.current.length > 0) {
        const alive: InkSparkMote[] = [];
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
          const alpha = Math.pow(life, 1.35) * 0.88;
          if (m.kind === 'folio') {
            ctx.save();
            ctx.translate(m.x, m.y);
            ctx.rotate(m.rot);
            ctx.scale(1, Math.cos(m.age * 5.0));
            ctx.globalAlpha = alpha;
            ctx.fillStyle = m.color;
            ctx.fillRect(-m.size * 0.55, -m.size * 0.35, m.size * 1.1, m.size * 0.7);
            ctx.restore();
          } else {
            drawFourPointStar(ctx, m.x, m.y, m.size, m.rot, m.color, alpha);
          }
          alive.push(m);
        }
        motesRef.current = alive;
        motesStillAlive = alive.length > 0;
      }

      // Stop rAF completely once Triumph settles for 0% idle canvas CPU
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
      data-testid="gutenberg-reveal-stage"
      data-reveal-beat={beat}
      data-cinematic-raf={cinematicRafActive ? 'true' : 'false'}
      className={
        isFullCinemaDark
          ? 'fixed inset-0 z-50 pt-16 light-museum-table overflow-hidden flex flex-col items-center justify-center'
          : 'relative flex-1 w-full min-h-[calc(100vh-4rem)] overflow-hidden flex flex-col items-center justify-center'
      }
    >
      {/* ================= IRON-GALL BLACK -> SUNLIT MAINZ PARCHMENT & RUBRIC GOLD DAWN ================= */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          opacity: darknessLevel,
          background:
            dawnRadius > 0.01
              ? `radial-gradient(circle at 50% 48%, rgba(246, 242, 231, 0) ${(dawnRadius * 48).toFixed(1)}%, rgba(22, 20, 26, 0.92) ${(dawnRadius * 74 + 18).toFixed(1)}%, #0b0a0e 100%)`
              : 'radial-gradient(ellipse 74% 64% at 50% 46%, #18161f 0%, #0b0a0e 52%, #050407 100%)',
        }}
      />

      {/* Quiet Sunlit Mainz Cotton-Rag Parchment & Rubric Gold Halo behind settled card */}
      <div
        className="absolute inset-0 pointer-events-none transition-opacity duration-700"
        style={{
          opacity: cardVisible ? (beat === 'triumph' ? 0.56 : 0.85) : 0,
          background:
            'radial-gradient(circle 460px at 50% 48%, rgba(252, 248, 236, 0.78) 0%, rgba(224, 198, 134, 0.2) 42%, rgba(182, 58, 42, 0.08) 66%, transparent 80%)',
        }}
      />

      {/* Back-Stage Mainz Rag-Paper & Rubric Gold Climax Bloom (behind card so portrait stays crisp) */}
      {climaxBloom > 0.01 && (
        <div
          className="absolute inset-0 pointer-events-none z-10"
          style={{
            opacity: climaxBloom,
            background:
              'radial-gradient(circle 540px at 50% 48%, rgba(255, 252, 242, 0.96) 0%, rgba(240, 214, 146, 0.52) 42%, rgba(196, 62, 44, 0.16) 72%, transparent 100%)',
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

        {/* PHASE 0: PHYSICAL CARD EXTRACTION & CAST-PEWTER RUBRIC UR BREACH */}
        {showExtractionCard && !reducedMotion && (
          <UrExtractionOverlay
            pack={pack}
            totalCards={totalCards}
            runId={runId}
            isBreached={isBreached}
            breachAccentHex="#f0e2c0"
            breachGlowRgba="rgba(196, 62, 44, 0.58)"
            breachLabel="✦ 检测到铅锡活字共鸣 · UR 档案苏醒"
          />
        )}

        {/* ACT 2 ARCHIVAL MARGINALIA OVERLAY (SUBTLE PEWTER-GOLD & RUBRIC INK) */}
        {act2MarginaliaAlpha > 0.01 && (
          <div
            className="absolute inset-0 pointer-events-none z-20 flex items-center justify-center"
            style={{ opacity: act2MarginaliaAlpha }}
            aria-hidden="true"
          >
            <div className="relative w-full max-w-4xl h-[440px] px-6">
              <div className="hidden sm:block absolute top-10 left-6 sm:left-12">
                <div className="font-mono-archival text-[11px] sm:text-xs tracking-[0.22em] text-[#f2e4c4]/88">
                  MAINZ · 1455
                </div>
                <div className="font-mono-archival text-[10.5px] sm:text-xs tracking-[0.18em] text-[#e87c68]/86 mt-1">
                  42-LINE MOVABLE TYPE
                </div>
              </div>

              <div className="absolute top-10 right-6 sm:right-12 text-right">
                <div className="font-editorial italic text-sm sm:text-lg tracking-[0.16em] text-[#fff4d6]/94">
                  LUX LITERARUM
                </div>
                <div className="font-mono-archival text-[10.5px] sm:text-xs tracking-[0.16em] text-[#cfd5e2]/80 mt-1">
                  PB · SN · SB ALLOY PRESS
                </div>
              </div>

              <div className="hidden sm:block absolute bottom-16 left-12">
                <div className="font-mono-archival text-xs tracking-[0.2em] text-[#dfe3ed]/76">
                  BIBLIA LATINA · XLII LINEAE · MCCCCLV
                </div>
              </div>

              <div className="hidden sm:block absolute bottom-16 right-12 text-right">
                <div className="font-editorial italic text-xs tracking-[0.18em] text-[#f2d699]/78">
                  ARS ARTIFICIALITER SCRIBENDI
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ACT 4 & QUIET MUSEUM APPRECIATION: WEIGHTED 3D GUTENBERG UR CARD */}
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
            epigraph="“铅与墨铸成火种，让沉睡千年的知识飞向人间万户。”"
            inspectionHint="拖动倾斜细赏铅锡活字金属倒角与倾角显现的镜像活字矩阵及橡木螺旋印刷机隐藏烫金 · 点击或横滑翻看背面档案"
            themeAccentColor="#9c2f22"
            onViewAllResults={onViewAllResults}
            onDrawAgain={onDrawAgain}
          />
        )}
      </div>

      {/* ================= EDITORIAL SUBTITLE LAYER ================= */}
      {epigraphMode === 'press' && !cardVisible && (
        <div
          data-testid="gutenberg-act-subtitle"
          className="absolute bottom-12 sm:bottom-16 inset-x-4 z-30 flex flex-col items-center text-center pointer-events-none"
        >
          <p className="font-editorial italic text-base sm:text-xl tracking-[0.22em] text-[#f5ebd4]/92 drop-shadow-[0_2px_16px_rgba(11,10,14,0.92)] transition-opacity duration-700">
            “美因茨的灯火之下，铅字列阵，静待撼动人类文明的一印……”
          </p>
        </div>
      )}

      {epigraphMode === 'dawn' && !headerVisible && (
        <div
          data-testid="gutenberg-dawn-epigraph"
          className="absolute bottom-12 sm:bottom-16 inset-x-4 z-30 flex flex-col items-center text-center pointer-events-none"
        >
          <p className="ur-banner-reveal font-editorial italic text-base sm:text-xl tracking-[0.2em] text-[#8c2b1f] drop-shadow-[0_2px_18px_rgba(255,250,238,0.96)]">
            “铅与墨铸成火种，让沉睡千年的知识飞向人间万户。”
          </p>
        </div>
      )}

      {/* ================= SKIP CINEMATIC BUTTON ================= */}
      {showSkip && <UrSkipButton darknessLevel={darknessLevel} onSkip={jumpToQuietTriumph} />}
    </div>
  );
};
