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

type TuringBeat = 'extract' | 'breach' | 'act1' | 'act2' | 'act3' | 'act4' | 'triumph';

// Seamless single-shot narrative timeline (wall-clock seconds, ~8.05s synced tightly to urSoundThemes 'turing')
const T_BREACH = 0.78;
const T_ACT1 = 1.42; // 无限纸带与读写头：剑桥午夜书房 + 穿孔纸带步进 + 黄铜光学读写头翻转 0→1
const T_ACT2 = 2.98; // 转子破译与状态跃迁：三层布莱切利 Bombe 密码转子咬合 + 有限状态机点亮 + 3D 逻辑宇宙晶格
const T_ROTOR_LOCK = T_ACT2 + 0.36; // 转子决断对齐时刻，同步触发阻尼镜头微冲击与状态机首节点点亮
const T_ACT3 = 4.78; // 思维的晶体：状态弧、穿孔纸带导轨与清澈脉冲汇聚为铂钢闪卡边框
const T_ACT4 = 6.22; // 破晓：清透荧光象牙白与铂金晨光径向展开 + 题记先现
const T_CARD_EMERGE = 6.42; // 卡牌晚 0.20s 自光芒中庄严浮现，重感 3D 缓停定格
const T_TRIUMPH = 8.05; // 彻底收束，按钮轻柔显现，进入安静博物馆鉴赏状态

// Exact beat schedule mirroring urSoundThemes.ts ('turing' act1: 8 beats at 0.12 + i * 0.165)
const ACT1_AUDIO_BITS = [0, 1, 1, 0, 1, 0, 1, 1] as const;
const ACT1_STEP_START = 0.12;
const ACT1_STEP_INTERVAL = 0.165;

// Base archival tape symbols centered around index 0 (initial head starts at cell 0, stepping right 8 times)
const BASE_TAPE_SYMBOLS = [
  '␣', '0', '1', '0', '␣', '1', '0', '0', '0', '1', '0', '1', '0', '0', '1', '0', '␣', '1', '0', '1', '␣',
];
const TAPE_ORIGIN_IDX = 6; // Cell index under the head at step 0

interface AmbientDustMote {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  phase: number;
}

interface BinaryStarPulse {
  angle: number;
  orbitRadiusNorm: number;
  t: number;
  speed: number;
  size: number;
  color: string;
  alpha: number;
  bit: '0' | '1';
}

interface LogicMote {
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
  shape: 'star' | 'diamond' | 'bit';
}

interface StateNodeSpec {
  id: string;
  label: string;
  nx: number; // normalized horizontal offset -1..1
  ny: number; // normalized vertical offset
  igniteAt: number; // seconds after T_ACT2
  isHalt?: boolean;
}

const AUTOMATON_NODES: readonly StateNodeSpec[] = [
  { id: 'q0', label: 'q₀', nx: -0.96, ny: 0.24, igniteAt: 0.36 },
  { id: 'q1', label: 'q₁', nx: -0.48, ny: -0.28, igniteAt: 0.54 },
  { id: 'q2', label: 'q₂', nx: 0.0, ny: 0.14, igniteAt: 0.72 },
  { id: 'q3', label: 'q₃', nx: 0.48, ny: -0.28, igniteAt: 0.9 },
  { id: 'qH', label: 'q_HALT', nx: 0.96, ny: 0.2, igniteAt: 1.08, isHalt: true },
];

const AUTOMATON_EDGES: ReadonlyArray<{
  from: number;
  to: number;
  rule: string;
  curveY: number;
  color: string;
  startAt: number;
}> = [
  { from: 0, to: 1, rule: '0→1, R', curveY: -44, color: '#72f2d6', startAt: 0.4 },
  { from: 1, to: 2, rule: '1→1, R', curveY: -36, color: '#7cc8ff', startAt: 0.58 },
  { from: 2, to: 3, rule: '0→1, R', curveY: -46, color: '#72f2d6', startAt: 0.76 },
  { from: 3, to: 4, rule: '␣→␣, H', curveY: -36, color: '#f2d68a', startAt: 0.94 },
];

function seedAmbientDust(w: number, h: number, count = 42): AmbientDustMote[] {
  const dust: AmbientDustMote[] = [];
  for (let i = 0; i < count; i++) {
    dust.push({
      x: w * (0.22 + Math.random() * 0.56),
      y: h * (0.06 + Math.random() * 0.86),
      vx: (Math.random() - 0.5) * 8,
      vy: -4 - Math.random() * 7,
      size: 0.85 + Math.random() * 1.65,
      alpha: 0.14 + Math.random() * 0.36,
      phase: Math.random() * Math.PI * 2,
    });
  }
  return dust;
}

function seedBinaryPulses(count = 64): BinaryStarPulse[] {
  const palette = ['#f4fffc', '#74f2d4', '#86d2ff', '#f2d58a'];
  const pulses: BinaryStarPulse[] = [];
  for (let i = 0; i < count; i++) {
    pulses.push({
      angle: (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.14,
      orbitRadiusNorm: 0.45 + Math.random() * 0.55,
      t: Math.random(),
      speed: 0.58 + Math.random() * 0.46,
      size: 1.3 + Math.random() * 1.9,
      color: palette[i % palette.length],
      alpha: 0.52 + Math.random() * 0.44,
      bit: i % 2 === 0 ? '1' : '0',
    });
  }
  return pulses;
}

function spawnCrystallineLogicMotes(cx: number, cy: number): LogicMote[] {
  const palette = ['#f7fffd', '#9ef5e2', '#82d4fa', '#f3dc98', '#c6f8ee'];
  const motes: LogicMote[] = [];
  for (let i = 0; i < 58; i++) {
    const ang = (Math.PI * 2 * i) / 58 + (Math.random() - 0.5) * 0.16;
    const speed = 108 + Math.random() * 310;
    const shape: LogicMote['shape'] =
      i % 4 === 0 ? 'bit' : i % 3 === 0 ? 'diamond' : 'star';
    motes.push({
      x: cx + (Math.random() - 0.5) * 26,
      y: cy + (Math.random() - 0.5) * 26,
      vx: Math.cos(ang) * speed,
      vy: Math.sin(ang) * speed - 22,
      size: shape === 'star' ? 3.0 + Math.random() * 3.8 : 2.3 + Math.random() * 2.8,
      color: palette[i % palette.length],
      age: 0,
      maxAge: 1.48 + Math.random() * 1.15,
      rot: Math.random() * Math.PI * 2,
      rotVel: (Math.random() - 0.5) * 3.8,
      shape,
    });
  }
  return motes;
}

/**
 * Draw a softly feathered Cambridge midnight study overhead lamp cone (zero polygonal seams).
 */
function drawCambridgeStudySpotlight(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  cx: number,
  alpha: number
): void {
  if (alpha <= 0.01) return;
  const topW = Math.min(w * 0.075, 56);
  const botW = Math.min(w * 0.34, 280);

  ctx.save();
  ctx.globalCompositeOperation = 'lighter';

  ctx.save();
  ctx.filter = 'blur(26px)';
  const outerGrad = ctx.createLinearGradient(cx, 0, cx, h * 0.92);
  outerGrad.addColorStop(0, `rgba(218, 248, 242, ${(0.28 * alpha).toFixed(3)})`);
  outerGrad.addColorStop(0.35, `rgba(142, 224, 212, ${(0.14 * alpha).toFixed(3)})`);
  outerGrad.addColorStop(0.72, `rgba(216, 188, 122, ${(0.06 * alpha).toFixed(3)})`);
  outerGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = outerGrad;
  ctx.beginPath();
  ctx.moveTo(cx - topW, -36);
  ctx.lineTo(cx + topW, -36);
  ctx.lineTo(cx + botW, h * 0.94);
  ctx.lineTo(cx - botW, h * 0.94);
  ctx.closePath();
  ctx.fill();

  const coreGrad = ctx.createLinearGradient(cx, 0, cx, h * 0.72);
  coreGrad.addColorStop(0, `rgba(248, 255, 252, ${(0.22 * alpha).toFixed(3)})`);
  coreGrad.addColorStop(0.48, `rgba(242, 226, 174, ${(0.09 * alpha).toFixed(3)})`);
  coreGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = coreGrad;
  ctx.beginPath();
  ctx.moveTo(cx - topW * 0.48, -36);
  ctx.lineTo(cx + topW * 0.48, -36);
  ctx.lineTo(cx + botW * 0.44, h * 0.76);
  ctx.lineTo(cx - botW * 0.44, h * 0.76);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Gentle desk-lamp aperture halo at top
  const lampGlow = ctx.createRadialGradient(cx, -6, 6, cx, 14, Math.min(w * 0.24, 175));
  lampGlow.addColorStop(0, `rgba(240, 255, 250, ${(0.32 * alpha).toFixed(3)})`);
  lampGlow.addColorStop(0.5, `rgba(128, 228, 212, ${(0.09 * alpha).toFixed(3)})`);
  lampGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = lampGlow;
  ctx.fillRect(cx - 190, 0, 380, 190);

  ctx.restore();
}

/**
 * Act 1 Hero Visual: Endless Horizontal Perforated Paper Tape & Brass-and-Glass Turing Read/Write Head.
 * Steps cleanly in exact sync with the 8 rhythmic relay clicks in `urSoundThemes` ('turing' act1),
 * illuminating an optical amber-cyan beam that reads & flips cells from `0` to `1` and sends
 * crisp mathematical light pulses outward along the tape!
 */
function drawAct1TapeAndHead(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  cx: number,
  cy: number,
  tAct1: number,
  alpha: number
): void {
  if (alpha <= 0.01) return;

  const isCompact = w < 520;
  const cellW = isCompact ? 46 : Math.min(64, Math.max(52, w * 0.056));
  const cellH = isCompact ? 64 : 78;
  const tapeH = cellH + 22; // includes top & bottom perforated sprocket tracks
  const tapeY = cy + (isCompact ? 22 : 24);

  // Compute crisp mechanical stepped tape offset (smooth escapement glide -> decisive hold on each beat)
  let tapeStepOffset = 0;
  let activeStepIdx = -1;
  let beamPulse = 0;
  const recentPulses: Array<{ age: number; isOne: boolean }> = [];

  for (let i = 0; i < ACT1_AUDIO_BITS.length; i++) {
    const beatTime = ACT1_STEP_START + i * ACT1_STEP_INTERVAL;
    const glideStart = beatTime - 0.072;
    if (tAct1 >= glideStart) {
      const glideT = clamp01((tAct1 - glideStart) / 0.072);
      tapeStepOffset += easeOutCubic(glideT);
    }
    if (tAct1 >= beatTime) {
      activeStepIdx = i;
      const since = tAct1 - beatTime;
      if (since < 0.16) {
        beamPulse = Math.max(beamPulse, (1 - since / 0.16) * (ACT1_AUDIO_BITS[i] === 1 ? 1.0 : 0.62));
      }
      if (since < 0.62) {
        recentPulses.push({ age: since, isOne: ACT1_AUDIO_BITS[i] === 1 });
      }
    }
  }

  ctx.save();
  ctx.globalAlpha = alpha;

  // --- 1. ENDLESS HORIZONTAL ARCHIVAL PAPER TAPE ---
  const tapeTop = tapeY - tapeH * 0.5;
  const tapeBot = tapeY + tapeH * 0.5;

  // Soft cast shadow behind paper tape
  const shadowGrad = ctx.createLinearGradient(0, tapeTop - 16, 0, tapeBot + 24);
  shadowGrad.addColorStop(0, 'rgba(0, 0, 0, 0)');
  shadowGrad.addColorStop(0.5, 'rgba(2, 6, 10, 0.72)');
  shadowGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = shadowGrad;
  ctx.fillRect(0, tapeTop - 16, w, tapeH + 40);

  // Archival Cambridge ivory-parchment tape strip (subtle edge darkness for infinite depth)
  const paperGrad = ctx.createLinearGradient(0, tapeY, w, tapeY);
  paperGrad.addColorStop(0, 'rgba(22, 36, 44, 0.06)');
  paperGrad.addColorStop(0.16, 'rgba(186, 178, 156, 0.34)');
  paperGrad.addColorStop(0.42, 'rgba(232, 224, 204, 0.88)');
  paperGrad.addColorStop(0.5, 'rgba(244, 238, 222, 0.96)');
  paperGrad.addColorStop(0.58, 'rgba(232, 224, 204, 0.88)');
  paperGrad.addColorStop(0.84, 'rgba(186, 178, 156, 0.34)');
  paperGrad.addColorStop(1, 'rgba(22, 36, 44, 0.06)');
  ctx.fillStyle = paperGrad;
  ctx.fillRect(0, tapeTop, w, tapeH);

  // Crisp top & bottom metallic-ink tape guide rails
  const railGrad = ctx.createLinearGradient(0, tapeY, w, tapeY);
  railGrad.addColorStop(0, 'rgba(130, 224, 206, 0)');
  railGrad.addColorStop(0.22, 'rgba(154, 234, 218, 0.36)');
  railGrad.addColorStop(0.5, 'rgba(246, 226, 168, 0.78)');
  railGrad.addColorStop(0.78, 'rgba(154, 234, 218, 0.36)');
  railGrad.addColorStop(1, 'rgba(130, 224, 206, 0)');
  ctx.strokeStyle = railGrad;
  ctx.lineWidth = 1.25;
  ctx.beginPath();
  ctx.moveTo(0, tapeTop);
  ctx.lineTo(w, tapeTop);
  ctx.moveTo(0, tapeBot);
  ctx.lineTo(w, tapeBot);
  ctx.stroke();

  // Inner cell-track ruling lines separating sprocket bands from data cells
  const cellTop = tapeY - cellH * 0.5;
  const cellBot = tapeY + cellH * 0.5;
  ctx.strokeStyle = 'rgba(24, 52, 62, 0.24)';
  ctx.lineWidth = 0.85;
  ctx.beginPath();
  ctx.moveTo(0, cellTop);
  ctx.lineTo(w, cellTop);
  ctx.moveTo(0, cellBot);
  ctx.lineTo(w, cellBot);
  ctx.stroke();

  // Render visible rectangular tape cells & punched sprocket holes
  const visibleHalfCells = Math.ceil(w / (2 * cellW)) + 2;
  const centerCellFloat = tapeStepOffset;
  const centerCellInt = Math.round(centerCellFloat);

  for (let offset = -visibleHalfCells; offset <= visibleHalfCells; offset++) {
    const logicalIdx = centerCellInt + offset;
    const cellCx = cx + (logicalIdx - centerCellFloat) * cellW;
    const distNorm = Math.abs(cellCx - cx) / Math.max(1, w * 0.52);
    const cellFade = clamp01(1 - Math.pow(distNorm, 1.45));
    if (cellFade <= 0.02) continue;

    const leftX = cellCx - cellW * 0.5;
    const symIdx =
      ((TAPE_ORIGIN_IDX + logicalIdx) % BASE_TAPE_SYMBOLS.length + BASE_TAPE_SYMBOLS.length) %
      BASE_TAPE_SYMBOLS.length;
    const initialSym = BASE_TAPE_SYMBOLS[symIdx];

    // Check if this cell corresponds to one of our 8 stepped cells (logicalIdx 1..8)
    const stepNumber = logicalIdx - 1;
    let displaySym = initialSym;
    let flipFlash = 0;
    let wasWrittenOne = false;

    if (stepNumber >= 0 && stepNumber < ACT1_AUDIO_BITS.length) {
      const beatTime = ACT1_STEP_START + stepNumber * ACT1_STEP_INTERVAL;
      const targetBit = ACT1_AUDIO_BITS[stepNumber];
      if (tAct1 >= beatTime) {
        displaySym = targetBit === 1 ? '1' : '0';
        wasWrittenOne = targetBit === 1;
        const sinceFlip = tAct1 - beatTime;
        flipFlash = clamp01(1 - sinceFlip / 0.28);
      } else {
        // Show pre-flip '0' right before the head writes '1' so the 0 -> 1 transformation is crystal clear!
        displaySym = targetBit === 1 ? '0' : initialSym;
      }
    }

    const isUnderHead = Math.abs(cellCx - cx) < cellW * 0.42;

    // Vertical cell divider ruling
    ctx.strokeStyle = `rgba(22, 46, 56, ${(0.32 * cellFade).toFixed(3)})`;
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(leftX, cellTop);
    ctx.lineTo(leftX, cellBot);
    ctx.stroke();

    // Top & bottom authentic circular punched sprocket holes (3 per cell width)
    for (let sp = -1; sp <= 1; sp++) {
      const sx = cellCx + sp * (cellW / 3);
      for (const sy of [tapeTop + 5.5, tapeBot - 5.5]) {
        ctx.fillStyle = `rgba(6, 16, 22, ${(0.82 * cellFade).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(sx, sy, 2.25, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = `rgba(255, 245, 214, ${(0.35 * cellFade).toFixed(3)})`;
        ctx.lineWidth = 0.55;
        ctx.stroke();
      }
    }

    // Active optical cell illumination under Read/Write Head or right after 0 → 1 flip
    if (isUnderHead || flipFlash > 0.02) {
      const glowStrength = isUnderHead ? Math.max(0.32, beamPulse) : flipFlash * 0.65;
      ctx.fillStyle = wasWrittenOne
        ? `rgba(116, 244, 216, ${(0.28 * glowStrength * cellFade).toFixed(3)})`
        : `rgba(246, 214, 134, ${(0.22 * glowStrength * cellFade).toFixed(3)})`;
      ctx.fillRect(leftX + 1.5, cellTop + 1.5, cellW - 3, cellH - 3);

      ctx.strokeStyle = wasWrittenOne
        ? `rgba(104, 246, 218, ${(0.88 * glowStrength * cellFade).toFixed(3)})`
        : `rgba(244, 210, 122, ${(0.76 * glowStrength * cellFade).toFixed(3)})`;
      ctx.lineWidth = isUnderHead ? 1.8 : 1.2;
      ctx.strokeRect(leftX + 1.5, cellTop + 1.5, cellW - 3, cellH - 3);
    }

    // Crisp archival cell symbol (`0`, `1`, `␣`)
    ctx.save();
    ctx.font = `${isUnderHead || wasWrittenOne ? '700' : '600'} ${isCompact ? 22 : 26}px "JetBrains Mono", ui-monospace, monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    if (wasWrittenOne && flipFlash > 0.15) {
      ctx.shadowColor = 'rgba(102, 245, 216, 0.85)';
      ctx.shadowBlur = 12 * flipFlash;
      ctx.fillStyle = `rgba(10, 54, 52, ${(0.96 * cellFade).toFixed(3)})`;
    } else if (isUnderHead) {
      ctx.fillStyle = `rgba(12, 34, 42, ${(0.96 * cellFade).toFixed(3)})`;
    } else {
      ctx.fillStyle = `rgba(26, 44, 52, ${(0.76 * cellFade).toFixed(3)})`;
    }
    ctx.fillText(displaySym, cellCx, tapeY + 1);
    ctx.restore();

    // Subtle archival tape address index beneath active neighborhood
    if (Math.abs(offset) <= 4) {
      ctx.font = '500 8.5px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = `rgba(136, 186, 178, ${(0.34 * cellFade).toFixed(3)})`;
      ctx.fillText(`c${logicalIdx >= 0 ? `+${logicalIdx}` : logicalIdx}`, cellCx, tapeBot + 14);
    }
  }

  // --- 2. CRISP HORIZONTAL MATHEMATICAL PULSES TRAVELING OUTWARD ALONG TAPE RAILS ---
  if (recentPulses.length > 0) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const p of recentPulses) {
      const progress = clamp01(p.age / 0.62);
      const travel = easeOutCubic(progress) * Math.min(w * 0.46, 440);
      const pAlpha = (1 - progress) * (p.isOne ? 0.88 : 0.54);
      const pulseColor = p.isOne
        ? `rgba(114, 246, 218, ${pAlpha.toFixed(3)})`
        : `rgba(246, 212, 128, ${pAlpha.toFixed(3)})`;

      for (const dir of [-1, 1]) {
        const headX = cx + dir * travel;
        const tailX = cx + dir * Math.max(0, travel - 54);
        const grad = ctx.createLinearGradient(tailX, tapeY, headX, tapeY);
        grad.addColorStop(0, 'rgba(114, 246, 218, 0)');
        grad.addColorStop(1, pulseColor);
        ctx.strokeStyle = grad;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(tailX, tapeTop);
        ctx.lineTo(headX, tapeTop);
        ctx.moveTo(tailX, tapeBot);
        ctx.lineTo(headX, tapeBot);
        ctx.stroke();

        // Tiny leading photon spark on rails
        ctx.fillStyle = `rgba(244, 255, 252, ${(pAlpha * 0.95).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(headX, tapeTop, 2.2, 0, Math.PI * 2);
        ctx.arc(headX, tapeBot, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  // --- 3. FINELY CRAFTED BRASS-AND-GLASS TURING READ/WRITE HEAD AT CENTER ---
  const headTipY = tapeTop - 6;
  const headH = isCompact ? 62 : 74;
  const headW = isCompact ? 54 : 64;
  const headTopY = headTipY - headH;

  // Optical amber-cyan read/write beam projecting from lens tip onto active cell
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const beamIntensity = 0.42 + beamPulse * 0.58;
  const beamGrad = ctx.createLinearGradient(cx, headTipY - 4, cx, cellBot);
  beamGrad.addColorStop(0, `rgba(255, 232, 158, ${(0.86 * beamIntensity).toFixed(3)})`);
  beamGrad.addColorStop(0.35, `rgba(118, 246, 222, ${(0.56 * beamIntensity).toFixed(3)})`);
  beamGrad.addColorStop(0.78, `rgba(112, 228, 245, ${(0.24 * beamIntensity).toFixed(3)})`);
  beamGrad.addColorStop(1, 'rgba(112, 228, 245, 0)');
  ctx.fillStyle = beamGrad;
  ctx.beginPath();
  ctx.moveTo(cx - 5, headTipY - 2);
  ctx.lineTo(cx + 5, headTipY - 2);
  ctx.lineTo(cx + cellW * 0.46, cellBot);
  ctx.lineTo(cx - cellW * 0.46, cellBot);
  ctx.closePath();
  ctx.fill();

  // Sharp optical axis hairline laser inside cone
  ctx.strokeStyle = `rgba(255, 250, 226, ${(0.72 * beamIntensity).toFixed(3)})`;
  ctx.lineWidth = 1.25;
  ctx.beginPath();
  ctx.moveTo(cx, headTipY);
  ctx.lineTo(cx, tapeY - 12);
  ctx.stroke();
  ctx.restore();

  // Brushed platinum vertical suspension guide rods rising cleanly into darkness
  const rodLength = Math.min(118, Math.max(64, h * 0.17));
  const rodGrad = ctx.createLinearGradient(cx, headTopY - rodLength, cx, headTopY);
  rodGrad.addColorStop(0, 'rgba(168, 224, 218, 0)');
  rodGrad.addColorStop(0.65, 'rgba(168, 224, 218, 0.35)');
  rodGrad.addColorStop(1, 'rgba(226, 248, 242, 0.72)');
  ctx.strokeStyle = rodGrad;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(cx - headW * 0.28, headTopY - rodLength);
  ctx.lineTo(cx - headW * 0.28, headTopY + 4);
  ctx.moveTo(cx + headW * 0.28, headTopY - rodLength);
  ctx.lineTo(cx + headW * 0.28, headTopY + 4);
  ctx.stroke();

  // Horizontal mounting collar bar
  const barGrad = ctx.createLinearGradient(cx - headW * 0.8, headTopY, cx + headW * 0.8, headTopY);
  barGrad.addColorStop(0, 'rgba(148, 212, 206, 0)');
  barGrad.addColorStop(0.25, 'rgba(178, 232, 224, 0.48)');
  barGrad.addColorStop(0.5, 'rgba(246, 226, 168, 0.85)');
  barGrad.addColorStop(0.75, 'rgba(178, 232, 224, 0.48)');
  barGrad.addColorStop(1, 'rgba(148, 212, 206, 0)');
  ctx.strokeStyle = barGrad;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(cx - headW * 0.85, headTopY + 5);
  ctx.lineTo(cx + headW * 0.85, headTopY + 5);
  ctx.stroke();

  // Sculpted Brass Optical Housing Body
  ctx.beginPath();
  ctx.moveTo(cx - headW * 0.46, headTopY);
  ctx.lineTo(cx + headW * 0.46, headTopY);
  ctx.lineTo(cx + headW * 0.52, headTopY + headH * 0.54);
  ctx.lineTo(cx + headW * 0.2, headTopY + headH * 0.82);
  ctx.lineTo(cx, headTipY);
  ctx.lineTo(cx - headW * 0.2, headTopY + headH * 0.82);
  ctx.lineTo(cx - headW * 0.52, headTopY + headH * 0.54);
  ctx.closePath();

  const brassBody = ctx.createLinearGradient(cx - headW * 0.5, headTopY, cx + headW * 0.5, headTipY);
  brassBody.addColorStop(0, '#5a4115');
  brassBody.addColorStop(0.24, '#c79c44');
  brassBody.addColorStop(0.45, '#f8e6ad');
  brassBody.addColorStop(0.68, '#9e7426');
  brassBody.addColorStop(1, '#3d2a0d');
  ctx.fillStyle = brassBody;
  ctx.fill();

  ctx.strokeStyle = 'rgba(255, 246, 212, 0.82)';
  ctx.lineWidth = 1.2;
  ctx.stroke();

  // Recessed dark platinum-slate chassis plate inside brass housing
  const innerW = headW * 0.68;
  const innerH = headH * 0.46;
  const innerX = cx - innerW * 0.5;
  const innerY = headTopY + headH * 0.12;
  ctx.fillStyle = 'rgba(8, 22, 30, 0.92)';
  ctx.beginPath();
  ctx.roundRect(innerX, innerY, innerW, innerH, 5);
  ctx.fill();
  ctx.strokeStyle = 'rgba(166, 242, 228, 0.62)';
  ctx.lineWidth = 0.9;
  ctx.stroke();

  // Crown-glass optical lens glow inside window + active state indicator (q₀ / q₁)
  const glassGlow = ctx.createRadialGradient(cx, innerY + innerH * 0.5, 2, cx, innerY + innerH * 0.5, innerW * 0.62);
  glassGlow.addColorStop(0, `rgba(176, 255, 238, ${(0.42 + beamPulse * 0.45).toFixed(3)})`);
  glassGlow.addColorStop(0.55, `rgba(98, 206, 220, ${(0.18 + beamPulse * 0.22).toFixed(3)})`);
  glassGlow.addColorStop(1, 'rgba(8, 22, 30, 0)');
  ctx.fillStyle = glassGlow;
  ctx.fillRect(innerX + 1, innerY + 1, innerW - 2, innerH - 2);

  // Diagonal crown-glass specular reflection streak
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.34)';
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.moveTo(innerX + 5, innerY + innerH - 4);
  ctx.lineTo(innerX + innerW * 0.44, innerY + 4);
  ctx.stroke();

  // Live etched state symbol on the head window
  const headStateText = activeStepIdx >= 0 && ACT1_AUDIO_BITS[activeStepIdx] === 1 ? 'q₁' : 'q₀';
  ctx.font = 'italic 600 13px "Cormorant Garamond", Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#f2fffc';
  ctx.fillText(headStateText, cx, innerY + innerH * 0.52);

  // Miniature brass instrument corner rivets on housing
  for (const rx of [cx - headW * 0.38, cx + headW * 0.38]) {
    ctx.fillStyle = '#fff0be';
    ctx.beginPath();
    ctx.arc(rx, headTopY + 7, 1.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Glowing lens crystal bead at read/write pointer tip
  ctx.fillStyle = beamPulse > 0.2 ? '#ffffff' : '#c6f8ec';
  ctx.beginPath();
  ctx.arc(cx, headTipY - 2.5, 2.6 + beamPulse * 1.1, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

/**
 * Draw a single precision-machined brass/platinum Bletchley Bombe cipher rotor ring.
 */
function drawBombeCipherRotor(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  angleRad: number,
  toothCount: number,
  isBrass: boolean,
  alignedGlow: number,
  alpha: number
): void {
  if (alpha <= 0.01 || radius <= 4) return;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(angleRad);
  ctx.globalAlpha = alpha;

  const rimColor = isBrass
    ? `rgba(232, 194, 110, ${(0.56 + alignedGlow * 0.36).toFixed(3)})`
    : `rgba(154, 236, 220, ${(0.52 + alignedGlow * 0.38).toFixed(3)})`;
  const innerRim = isBrass
    ? `rgba(255, 238, 186, ${(0.34 + alignedGlow * 0.32).toFixed(3)})`
    : `rgba(198, 248, 240, ${(0.34 + alignedGlow * 0.32).toFixed(3)})`;

  // Recessed translucent metallic ring face
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, Math.PI * 2);
  ctx.arc(0, 0, radius * 0.78, 0, Math.PI * 2, true);
  ctx.fillStyle = isBrass
    ? 'rgba(132, 98, 36, 0.12)'
    : 'rgba(42, 108, 118, 0.14)';
  ctx.fill();

  // Outer & inner machined rings
  ctx.strokeStyle = rimColor;
  ctx.lineWidth = isBrass ? 1.7 : 1.35;
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = innerRim;
  ctx.lineWidth = 0.9;
  ctx.beginPath();
  ctx.arc(0, 0, radius * 0.78, 0, Math.PI * 2);
  ctx.stroke();

  // Precision milled gear teeth & commutator pins
  ctx.strokeStyle = rimColor;
  ctx.lineWidth = 1.15;
  for (let i = 0; i < toothCount; i++) {
    const a = (i * Math.PI * 2) / toothCount;
    const cos = Math.cos(a);
    const sin = Math.sin(a);
    ctx.beginPath();
    ctx.moveTo(cos * (radius - 2), sin * (radius - 2));
    ctx.lineTo(cos * (radius + 5.5), sin * (radius + 5.5));
    ctx.stroke();

    // Fine contact rivet dots on inner commutator track
    if (i % 2 === 0) {
      ctx.fillStyle = innerRim;
      ctx.beginPath();
      ctx.arc(cos * (radius * 0.89), sin * (radius * 0.89), 1.35, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Subtle etched cipher letters on outer rotor (26 positions)
  if (toothCount === 26 && radius > 72) {
    ctx.font = '600 8px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = `rgba(246, 224, 166, ${(0.44 + alignedGlow * 0.34).toFixed(3)})`;
    const sampleLetters = ['A', 'E', 'I', 'M', 'Q', 'U', 'Y'];
    for (let k = 0; k < sampleLetters.length; k++) {
      const idx = Math.round((k * 26) / sampleLetters.length);
      const a = -Math.PI * 0.5 + (idx * Math.PI * 2) / 26;
      ctx.save();
      ctx.rotate(a + Math.PI * 0.5);
      ctx.fillText(sampleLetters[k], 0, -radius * 0.885);
      ctx.restore();
    }
  }

  // Cryptographic Keyway Alignment Notch at 12 o'clock (-Math.PI/2)
  ctx.fillStyle = alignedGlow > 0.15 ? '#ffffff' : '#ffe8a8';
  ctx.beginPath();
  ctx.moveTo(0, -radius - 7.5);
  ctx.lineTo(-4.2, -radius + 2);
  ctx.lineTo(4.2, -radius + 2);
  ctx.closePath();
  ctx.fill();

  ctx.restore();
}

/**
 * Act 2 Background Awakening: Serene 3D Perspective Lattice of Luminous Logic Nodes
 * unfolding upward and outward — the serene birth of the digital universe (ZERO Matrix rain!).
 */
function drawDigitalUniverseLattice(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  cx: number,
  cy: number,
  elapsed: number,
  unfoldProgress: number,
  compressProgress: number,
  alpha: number
): void {
  if (alpha <= 0.01 || unfoldProgress <= 0.01) return;

  const vpX = cx;
  const vpY = cy - h * 0.12;
  const focal = Math.min(w, h) * 0.72;
  const cols = w < 520 ? 7 : 11;
  const rows = 7;
  const halfCols = Math.floor(cols / 2);
  const spreadScale = lerp(0.55, 1.0, easeOutCubic(unfoldProgress)) * (1 - compressProgress * 0.56);
  const driftZ = (elapsed * 0.45) % 1;

  ctx.save();
  ctx.globalAlpha = alpha;

  // Draw two symmetrical architectural logic planes (upper celestial vault & subtle lower horizon floor)
  for (const planeSign of [-1, 1]) {
    const planeYBase = planeSign * (h * 0.34) * (1 - compressProgress * 0.42);
    const projected: Array<Array<{ x: number; y: number; depthFade: number; z: number }>> = [];

    for (let r = 0; r < rows; r++) {
      const z = 1.15 + r * 0.78 - driftZ * 0.78;
      const rowPts: Array<{ x: number; y: number; depthFade: number; z: number }> = [];
      const rowReveal = smoothstep(r * 0.07, 0.45 + r * 0.08, unfoldProgress);
      const depthFade = clamp01(1 - (z - 0.8) / 5.4) * smoothstep(0.65, 1.35, z) * rowReveal;

      for (let c = -halfCols; c <= halfCols; c++) {
        const wx = c * 155 * spreadScale;
        // Subtle serene curved dome lift
        const domeCurve = (c * c) * 4.2 * planeSign;
        const wy = planeYBase + domeCurve;
        const scale = focal / Math.max(0.5, z * 120);
        const sx = vpX + wx * scale;
        const sy = vpY + wy * scale;
        rowPts.push({ x: sx, y: sy, depthFade, z });
      }
      projected.push(rowPts);
    }

    // Perspective meridian & latitude filaments
    for (let r = 0; r < rows; r++) {
      const rowPts = projected[r];
      const baseFade = rowPts[halfCols]?.depthFade ?? 0;
      if (baseFade <= 0.01) continue;

      // Latitude line across row
      ctx.strokeStyle =
        planeSign < 0
          ? `rgba(126, 214, 248, ${(0.22 * baseFade).toFixed(3)})`
          : `rgba(116, 238, 212, ${(0.16 * baseFade).toFixed(3)})`;
      ctx.lineWidth = 0.85;
      ctx.beginPath();
      for (let i = 0; i < rowPts.length; i++) {
        if (i === 0) ctx.moveTo(rowPts[i].x, rowPts[i].y);
        else ctx.lineTo(rowPts[i].x, rowPts[i].y);
      }
      ctx.stroke();

      // Meridian lines connecting r to r+1
      if (r < rows - 1) {
        const nextRow = projected[r + 1];
        for (let i = 0; i < rowPts.length; i++) {
          const edgeFade = Math.min(rowPts[i].depthFade, nextRow[i].depthFade);
          if (edgeFade <= 0.01) continue;
          ctx.strokeStyle = `rgba(148, 228, 232, ${(0.18 * edgeFade).toFixed(3)})`;
          ctx.lineWidth = 0.72;
          ctx.beginPath();
          ctx.moveTo(rowPts[i].x, rowPts[i].y);
          ctx.lineTo(nextRow[i].x, nextRow[i].y);
          ctx.stroke();
        }
      }
    }

    // Luminous Logic Intersection Nodes pulsing gently in harmonic ripples
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let r = 0; r < rows; r++) {
      const rowPts = projected[r];
      for (let i = 0; i < rowPts.length; i++) {
        const pt = rowPts[i];
        if (pt.depthFade <= 0.03) continue;
        const harmonic = 0.5 + 0.5 * Math.sin(elapsed * 3.4 - r * 0.75 + i * 0.65);
        const nodeR = (1.3 + harmonic * 1.45) * clamp01(1.8 / pt.z);
        const nodeAlpha = pt.depthFade * (0.38 + harmonic * 0.52);

        ctx.fillStyle =
          (r + i) % 3 === 0
            ? `rgba(248, 230, 174, ${nodeAlpha.toFixed(3)})`
            : (r + i) % 2 === 0
              ? `rgba(128, 248, 224, ${nodeAlpha.toFixed(3)})`
              : `rgba(142, 212, 255, ${nodeAlpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, nodeR, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  ctx.restore();
}

/**
 * Act 2 Hero Visual: Three Concentric Brass Bombe Cipher Rotors snapping into alignment
 * + Radiant Finite State Automaton (`q₀ → q₁ → q₂ → q₃ → q_HALT`) igniting node-by-node!
 */
function drawAct2RotorsAndAutomaton(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  cx: number,
  cy: number,
  tAct2: number,
  compressFactor: number,
  alpha: number
): void {
  if (alpha <= 0.01) return;

  const unit = Math.min(w, h);
  const rotorCy = cy - Math.min(h * 0.04, 24);
  const rotorScale = 1 - compressFactor * 0.52;

  // Staggered rapid spin -> crisp cryptographic alignment locks (Rotor I: 0.14s, II: 0.25s, III: 0.36s)
  const r1Lock = easeOutCubic(clamp01((tAct2 + 0.18) / 0.32));
  const r2Lock = easeOutCubic(clamp01((tAct2 + 0.16) / 0.41));
  const r3Lock = easeOutCubic(clamp01((tAct2 + 0.14) / 0.50));

  // Tiny mechanical detent micro-oscillation right as each rotor locks into keyway
  const detent = (lockAt: number) => {
    const dtLock = tAct2 - lockAt;
    if (dtLock < 0 || dtLock > 0.25) return 0;
    return Math.sin(dtLock * 46) * Math.exp(-dtLock * 18) * 0.035;
  };

  const angle1 = (1 - r1Lock) * Math.PI * 1.45 + detent(0.14);
  const angle2 = -(1 - r2Lock) * Math.PI * 1.95 + detent(0.25);
  const angle3 = (1 - r3Lock) * Math.PI * 2.35 + detent(0.36);

  const alignedGlow = smoothstep(0.32, 0.46, tAct2);
  const rotorAlpha = alpha * (1 - compressFactor * 0.72);

  ctx.save();
  // --- 1. THREE CONCENTRIC BRASS BLETCHLEY BOMBE CIPHER ROTORS ---
  drawBombeCipherRotor(ctx, cx, rotorCy, unit * 0.26 * rotorScale, angle1, 26, true, alignedGlow, rotorAlpha * 0.86);
  drawBombeCipherRotor(ctx, cx, rotorCy, unit * 0.185 * rotorScale, angle2, 18, false, alignedGlow, rotorAlpha * 0.9);
  drawBombeCipherRotor(ctx, cx, rotorCy, unit * 0.115 * rotorScale, angle3, 12, true, alignedGlow, rotorAlpha * 0.94);

  // Cryptographic Alignment Keyway Beam & Unlock Ring right on Rotor III lock (0.36s)
  const sinceLock = tAct2 - 0.36;
  if (sinceLock >= 0 && sinceLock < 1.15) {
    const beamFade = (1 - smoothstep(0.08, 0.92, sinceLock)) * rotorAlpha;
    if (beamFade > 0.01) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const keyGrad = ctx.createLinearGradient(cx, rotorCy - unit * 0.34, cx, rotorCy + unit * 0.08);
      keyGrad.addColorStop(0, 'rgba(255, 240, 184, 0)');
      keyGrad.addColorStop(0.35, `rgba(255, 236, 168, ${(0.88 * beamFade).toFixed(3)})`);
      keyGrad.addColorStop(0.75, `rgba(124, 246, 222, ${(0.76 * beamFade).toFixed(3)})`);
      keyGrad.addColorStop(1, 'rgba(124, 246, 222, 0)');
      ctx.strokeStyle = keyGrad;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(cx, rotorCy - unit * 0.34);
      ctx.lineTo(cx, rotorCy + unit * 0.06);
      ctx.stroke();

      // Expanding crisp cryptographic unlock ring
      const ringProgress = clamp01(sinceLock / 0.72);
      const ringR = unit * (0.12 + easeOutCubic(ringProgress) * 0.34);
      const ringAlpha = (1 - ringProgress) * 0.68 * rotorAlpha;
      ctx.strokeStyle = `rgba(154, 248, 228, ${ringAlpha.toFixed(3)})`;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(cx, rotorCy, ringR, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  // --- 2. RADIANT FINITE STATE AUTOMATON GRAPH (q₀ → q₁ → q₂ → q₃ → q_HALT) ---
  const spanX = Math.min(w * 0.4, 340) * (1 - compressFactor * 0.48);
  const spanY = Math.min(h * 0.14, 92) * (1 - compressFactor * 0.42);
  const nodeR = w < 520 ? 18 : 23;

  const nodeCoords = AUTOMATON_NODES.map((n) => ({
    ...n,
    x: cx + n.nx * spanX,
    y: cy + n.ny * spanY,
  }));

  // Directed state-transition Bezier edges with glowing traveling logic packets
  for (const edge of AUTOMATON_EDGES) {
    const edgeProg = smoothstep(edge.startAt, edge.startAt + 0.24, tAct2);
    if (edgeProg <= 0.01) continue;

    const a = nodeCoords[edge.from];
    const b = nodeCoords[edge.to];
    const ctrlX = (a.x + b.x) * 0.5;
    const ctrlY = (a.y + b.y) * 0.5 + edge.curveY * (1 - compressFactor * 0.5);

    ctx.save();
    ctx.globalAlpha = alpha * edgeProg * (1 - compressFactor * 0.4);
    ctx.strokeStyle = edge.color;
    ctx.lineWidth = 1.85;
    ctx.lineCap = 'round';

    // Trace partial quadratic Bezier smoothly from 0..edgeProg
    const segSteps = 22;
    ctx.beginPath();
    for (let s = 0; s <= segSteps; s++) {
      const u = (s / segSteps) * edgeProg;
      const inv = 1 - u;
      const px = inv * inv * a.x + 2 * inv * u * ctrlX + u * u * b.x;
      const py = inv * inv * a.y + 2 * inv * u * ctrlY + u * u * b.y;
      if (s === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();

    // Glowing optical pulse packet riding along edge
    const packetU = edgeProg < 1 ? edgeProg : ((tAct2 - edge.startAt) * 0.95) % 1;
    const invP = 1 - packetU;
    const pktX = invP * invP * a.x + 2 * invP * packetU * ctrlX + packetU * packetU * b.x;
    const pktY = invP * invP * a.y + 2 * invP * packetU * ctrlY + packetU * packetU * b.y;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const pktGlow = ctx.createRadialGradient(pktX, pktY, 0.5, pktX, pktY, 10);
    pktGlow.addColorStop(0, '#ffffff');
    pktGlow.addColorStop(0.4, edge.color);
    pktGlow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = pktGlow;
    ctx.beginPath();
    ctx.arc(pktX, pktY, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Clean directional arrowhead & crisp transition rule label once arc completes
    if (edgeProg > 0.85) {
      const arrAlpha = smoothstep(0.85, 1.0, edgeProg);
      const uEnd = 0.86;
      const invE = 1 - uEnd;
      const ax = invE * invE * a.x + 2 * invE * uEnd * ctrlX + uEnd * uEnd * b.x;
      const ay = invE * invE * a.y + 2 * invE * uEnd * ctrlY + uEnd * uEnd * b.y;
      const tx = 2 * invE * (ctrlX - a.x) + 2 * uEnd * (b.x - ctrlX);
      const ty = 2 * invE * (ctrlY - a.y) + 2 * uEnd * (b.y - ctrlY);
      const ang = Math.atan2(ty, tx);

      ctx.save();
      ctx.globalAlpha = alpha * arrAlpha * (1 - compressFactor * 0.5);
      ctx.translate(ax, ay);
      ctx.rotate(ang);
      ctx.fillStyle = edge.color;
      ctx.beginPath();
      ctx.moveTo(4, 0);
      ctx.lineTo(-5, -3.6);
      ctx.lineTo(-3.2, 0);
      ctx.lineTo(-5, 3.6);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      // Transition rule label centered softly above Bezier apex
      const midX = 0.25 * a.x + 0.5 * ctrlX + 0.25 * b.x;
      const midY = 0.25 * a.y + 0.5 * ctrlY + 0.25 * b.y - 10;
      ctx.font = `500 ${w < 520 ? 8.5 : 10}px "JetBrains Mono", monospace`;
      ctx.textAlign = 'center';
      ctx.fillStyle = `rgba(214, 250, 242, ${(0.82 * arrAlpha * alpha * (1 - compressFactor * 0.7)).toFixed(3)})`;
      ctx.fillText(edge.rule, midX, midY);
    }

    ctx.restore();
  }

  // Subtle recursive feedback loop under q₂ -> q₁
  const loopProg = smoothstep(0.82, 1.15, tAct2);
  if (loopProg > 0.01) {
    const n2 = nodeCoords[2];
    const n1 = nodeCoords[1];
    ctx.save();
    ctx.globalAlpha = alpha * loopProg * 0.45 * (1 - compressFactor * 0.7);
    ctx.strokeStyle = '#8ad6ff';
    ctx.lineWidth = 1.05;
    ctx.setLineDash([4, 5]);
    ctx.beginPath();
    ctx.moveTo(n2.x - nodeR * 0.5, n2.y + nodeR * 0.85);
    ctx.quadraticCurveTo((n2.x + n1.x) * 0.5, cy + spanY * 0.92, n1.x + nodeR * 0.3, n1.y + nodeR);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  }

  // Render each Finite State Automaton Node (glowing glass core + crisp rings + typography)
  for (const n of nodeCoords) {
    const ignite = smoothstep(n.igniteAt, n.igniteAt + 0.22, tAct2);
    if (ignite <= 0.01) continue;

    const r = nodeR * (0.76 + 0.24 * easeOutCubic(ignite)) * (1 - compressFactor * 0.26);
    const isHalt = Boolean(n.isHalt);
    const nodeAlpha = alpha * ignite * (1 - compressFactor * 0.42);

    ctx.save();
    ctx.translate(n.x, n.y);
    ctx.globalAlpha = nodeAlpha;

    // Soft phosphor-emerald / brass outer glow halo
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const halo = ctx.createRadialGradient(0, 0, r * 0.3, 0, 0, r * 2.5);
    if (isHalt) {
      halo.addColorStop(0, 'rgba(255, 242, 190, 0.72)');
      halo.addColorStop(0.45, 'rgba(116, 246, 218, 0.32)');
      halo.addColorStop(1, 'rgba(0, 0, 0, 0)');
    } else {
      halo.addColorStop(0, 'rgba(136, 250, 228, 0.56)');
      halo.addColorStop(0.5, 'rgba(112, 206, 250, 0.22)');
      halo.addColorStop(1, 'rgba(0, 0, 0, 0)');
    }
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(0, 0, r * 2.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Dark Bletchley glass disk interior
    ctx.fillStyle = 'rgba(7, 22, 30, 0.9)';
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();

    // Outer node metallic ring
    ctx.strokeStyle = isHalt ? '#f8e2a2' : '#9ef6e4';
    ctx.lineWidth = isHalt ? 2.1 : 1.75;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.stroke();

    // Iconic double concentric accepting/halting circle for q_HALT
    if (isHalt) {
      ctx.strokeStyle = '#7cf5dc';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.arc(0, 0, r - 4.5, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Node mathematical label
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    if (isHalt) {
      ctx.font = `700 ${w < 520 ? 7.5 : 8.8}px "JetBrains Mono", monospace`;
      ctx.fillStyle = '#fff5d4';
      ctx.fillText('HALT', 0, 0.5);
    } else {
      ctx.font = `italic 600 ${w < 520 ? 13 : 15.5}px "Cormorant Garamond", Georgia, serif`;
      ctx.fillStyle = '#f2fffc';
      ctx.fillText(n.label, 0, 1);
    }

    ctx.restore();
  }

  ctx.restore();
}

/**
 * Act 3 Hero Visual: Crystal of Thought — State-transition arcs, vertical punched-tape rails,
 * and clean binary star-pulses weaving with surgical precision into `drawConvergingCardFrame`
 * in platinum white, phosphor emerald & brass amber.
 */
function drawAct3CrystalConvergence(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  cx: number,
  cy: number,
  act3Progress: number,
  convergeProgress: number,
  pulses: BinaryStarPulse[],
  dt: number,
  alpha: number
): void {
  if (alpha <= 0.01) return;

  const cardW = Math.min(340, w * 0.62);
  const cardH = cardW * 1.45;
  const halfW = cardW * 0.5;
  const halfH = cardH * 0.5;
  const rx = cx - halfW;
  const ry = cy - halfH;

  ctx.save();
  ctx.globalAlpha = alpha;

  // 1. Surgical state-transition arcs folding symmetrically around emerging card geometry
  const arcAlpha = smoothstep(0.0, 0.3, act3Progress) * (1 - smoothstep(0.86, 1.0, act3Progress) * 0.3);
  if (arcAlpha > 0.01) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const fold = easeInOutSine(convergeProgress);
    for (let i = 0; i < 4; i++) {
      const expand = lerp(1.55 + i * 0.24, 1.02 + i * 0.035, fold);
      const aRx = halfW * expand;
      const aRy = halfH * (0.62 + fold * 0.4) * (1 + i * 0.03);
      const rot = (i % 2 === 0 ? 1 : -1) * (1 - fold) * (0.34 + i * 0.09);

      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(rot);
      ctx.strokeStyle =
        i % 3 === 0
          ? `rgba(116, 246, 218, ${(0.42 * arcAlpha).toFixed(3)})`
          : i % 3 === 1
            ? `rgba(244, 212, 132, ${(0.38 * arcAlpha).toFixed(3)})`
            : `rgba(156, 224, 255, ${(0.32 * arcAlpha).toFixed(3)})`;
      ctx.lineWidth = i === 0 ? 1.55 : 0.95;
      if (i % 2 === 1) ctx.setLineDash([5, 7]);
      ctx.beginPath();
      ctx.ellipse(0, 0, aRx, aRy, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }
    ctx.restore();
  }

  // 2. Parallel Punched-Tape Vertical Sprocket Rails materializing along left & right card edges
  const railReveal = smoothstep(0.18, 0.78, act3Progress);
  if (railReveal > 0.01) {
    const railSlide = (1 - easeOutCubic(railReveal)) * Math.min(w * 0.16, 86);
    const leftRailX = rx + 11 - railSlide;
    const rightRailX = rx + cardW - 11 + railSlide;
    const railTop = ry + cardH * 0.14;
    const railBot = ry + cardH * 0.86;
    const holeCount = 14;

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const railX of [leftRailX, rightRailX]) {
      ctx.strokeStyle = `rgba(176, 248, 234, ${(0.45 * railReveal).toFixed(3)})`;
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.moveTo(railX - 6, railTop);
      ctx.lineTo(railX - 6, railBot);
      ctx.moveTo(railX + 6, railTop);
      ctx.lineTo(railX + 6, railBot);
      ctx.stroke();

      for (let k = 0; k < holeCount; k++) {
        const holeThreshold = k / holeCount;
        const holeGlow = smoothstep(holeThreshold * 0.65, holeThreshold * 0.65 + 0.25, railReveal);
        if (holeGlow <= 0.01) continue;
        const hy = lerp(railBot, railTop, k / (holeCount - 1));
        ctx.fillStyle =
          k % 3 === 0
            ? `rgba(248, 224, 152, ${(0.82 * holeGlow).toFixed(3)})`
            : `rgba(142, 248, 226, ${(0.76 * holeGlow).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(railX, hy, 2.0, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  // 3. Clean Binary Star-Pulses weaving seamlessly into the UR card perimeter
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const cSmooth = convergeProgress * convergeProgress * (3 - 2 * convergeProgress);
  const outerSpan = Math.min(w, h) * 0.48;

  for (const p of pulses) {
    p.t += p.speed * dt;
    if (p.t > 1) p.t -= 1;

    // Outer orbital arc point
    const orbAng = p.angle + p.t * 1.45;
    const ox = cx + Math.cos(orbAng) * outerSpan * p.orbitRadiusNorm;
    const oy = cy + Math.sin(orbAng) * outerSpan * p.orbitRadiusNorm * 0.72;

    // Exact rounded-rect perimeter lock point on UR card silhouette
    const perimAng = p.angle + p.t * 1.85;
    const cosA = Math.cos(perimAng);
    const sinA = Math.sin(perimAng);
    const rectScale = 1 / Math.max(Math.abs(cosA) / halfW, Math.abs(sinA) / halfH);
    const tx = cx + cosA * rectScale;
    const ty = cy + sinA * rectScale;

    const px = lerp(ox, tx, cSmooth);
    const py = lerp(oy, ty, cSmooth);

    const prevAng = orbAng - 0.14;
    const pOx = cx + Math.cos(prevAng) * outerSpan * p.orbitRadiusNorm;
    const pOy = cy + Math.sin(prevAng) * outerSpan * p.orbitRadiusNorm * 0.72;
    const tailX = lerp(pOx, tx - cosA * 12, cSmooth);
    const tailY = lerp(pOy, ty - sinA * 12, cSmooth);

    const fade = Math.sin(p.t * Math.PI);
    ctx.strokeStyle = p.color;
    ctx.globalAlpha = p.alpha * fade * alpha * 0.85;
    ctx.lineWidth = p.size;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(tailX, tailY);
    ctx.lineTo(px, py);
    ctx.stroke();

    // Crisp micro starhead on alternate pulses
    if (p.bit === '1' && fade > 0.35) {
      drawFourPointStar(ctx, px, py, p.size * 2.1, p.t * Math.PI, p.color, p.alpha * fade * alpha * 0.75);
    }
  }
  ctx.restore();

  // 4. Precision Converging Card Frame (Platinum White, Phosphor Emerald & Brass Amber)
  drawConvergingCardFrame(ctx, w, cx, cy, convergeProgress, '#f4fffc', '#68ecd0', '#ecc46e');

  // 5. Machined Corner Calibration Brackets locking cleanly onto all 4 card corners
  if (convergeProgress > 0.25) {
    const cornerAlpha = smoothstep(0.25, 0.88, convergeProgress);
    const insetOffset = (1 - easeOutCubic(cornerAlpha)) * 22;
    const bLen = 22;

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = `rgba(248, 232, 178, ${(0.88 * cornerAlpha).toFixed(3)})`;
    ctx.lineWidth = 2.0;
    ctx.lineCap = 'round';

    const corners: Array<[number, number, number, number]> = [
      [rx - insetOffset, ry - insetOffset, 1, 1],
      [rx + cardW + insetOffset, ry - insetOffset, -1, 1],
      [rx - insetOffset, ry + cardH + insetOffset, 1, -1],
      [rx + cardW + insetOffset, ry + cardH + insetOffset, -1, -1],
    ];
    for (const [x0, y0, dx, dy] of corners) {
      ctx.beginPath();
      ctx.moveTo(x0, y0 + dy * bLen);
      ctx.lineTo(x0, y0);
      ctx.lineTo(x0 + dx * bLen, y0);
      ctx.stroke();
    }
    ctx.restore();
  }

  ctx.restore();
}

/**
 * Update & render delicate Act 4 settling crystalline logic motes (platinum stars, emerald micro-diamonds & brass bits).
 * Returns true while any motes remain alive.
 */
function updateAndDrawLogicMotes(
  ctx: CanvasRenderingContext2D,
  motes: LogicMote[],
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
    m.vy = m.vy * drag + 34 * dt; // serene downward settle
    m.x += m.vx * dt;
    m.y += m.vy * dt;
    m.rot += m.rotVel * dt;

    const lifeRatio = 1 - m.age / m.maxAge;
    const alpha = Math.pow(lifeRatio, 1.38) * 0.86;

    if (m.shape === 'star') {
      drawFourPointStar(ctx, m.x, m.y, m.size, m.rot, m.color, alpha);
    } else if (m.shape === 'diamond') {
      ctx.save();
      ctx.translate(m.x, m.y);
      ctx.rotate(m.rot);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = m.color;
      ctx.beginPath();
      ctx.moveTo(0, -m.size);
      ctx.lineTo(m.size * 0.65, 0);
      ctx.lineTo(0, m.size);
      ctx.lineTo(-m.size * 0.65, 0);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    } else {
      ctx.save();
      ctx.translate(m.x, m.y);
      ctx.rotate(m.rot);
      ctx.scale(1, Math.cos(m.age * 4.8));
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = m.color;
      ctx.fillStyle = m.color;
      ctx.lineWidth = 0.9;
      ctx.fillRect(-m.size * 0.45, -m.size * 0.45, m.size * 0.9, m.size * 0.9);
      ctx.restore();
    }

    motes[writeIdx++] = m;
  }

  motes.length = writeIdx;
  return writeIdx > 0;
}

/**
 * Exclusive 4-Act Flagship Museum Cinematic for Alan Mathison Turing (UR · 艾伦·图灵 · 机器的思想)
 *
 * Wall-clock synced timeline (~8.05s) + clamped deltaTime physics integration:
 * - Act 1 (无限纸带与读写头): Endless perforated archival paper tape stepping beneath a brass-and-glass
 *   Turing Read/Write Head in exact sync with audio relay clicks, flipping cells `0 → 1`.
 * - Act 2 (转子破译与状态跃迁): Three concentric Bletchley Bombe brass cipher rotors snapping into alignment,
 *   igniting a Finite State Automaton (`q₀ → q₁ → q₂ → q₃ → q_HALT`) and unfolding a serene 3D logic lattice.
 * - Act 3 (思维的晶体): State-transition arcs, punched-tape rails & binary star-pulses converging surgically
 *   into the platinum-emerald-brass UR card frame.
 * - Act 4 -> Triumph: Crisp phosphor-ivory & platinum radial dawn -> weighted 3D Turing UR card arrives;
 *   delicate crystalline logic motes settle and rAF stops cleanly (`data-cinematic-raf="false"`).
 */
export const TuringRevealStage: React.FC<RevealStageProps> = ({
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
  const [beat, setBeat] = useState<TuringBeat>(reducedMotion ? 'act1' : 'extract');
  const [heroFlipped, setHeroFlipped] = useState(false);
  const [cardVisible, setCardVisible] = useState(false);
  const [headerVisible, setHeaderVisible] = useState(false);
  const [controlsReady, setControlsReady] = useState(false);
  const [epigraphMode, setEpigraphMode] = useState<'none' | 'darkness' | 'light'>('none');
  const [darknessLevel, setDarknessLevel] = useState(0);
  const [dawnRadius, setDawnRadius] = useState(0);
  const [climaxBloom, setClimaxBloom] = useState(0);
  const [act2ManuscriptAlpha, setAct2ManuscriptAlpha] = useState(0);
  const [cinematicRafActive, setCinematicRafActive] = useState(!reducedMotion);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const cameraContainerRef = useRef<HTMLDivElement>(null);
  const cameraRef = useRef(new CameraRig());
  const dustRef = useRef<AmbientDustMote[]>([]);
  const pulsesRef = useRef<BinaryStarPulse[]>([]);
  const motesRef = useRef<LogicMote[]>([]);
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
    dustRef.current = [];
    pulsesRef.current = [];
    motesRef.current = [];

    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (canvas && ctx) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
    if (cameraContainerRef.current) {
      cameraContainerRef.current.style.transform = 'translate3d(0px, 0px, 0) scale(1)';
    }

    setBeat('triumph');
    setDarknessLevel(0);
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

  // Reduced-motion poetic cross-dissolve mode (~2.2s, zero rapid motion or strobing)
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
    setAct2ManuscriptAlpha(0);
    setEpigraphMode('darkness');
    setCardVisible(false);
    setHeaderVisible(false);
    setControlsReady(false);
    soundEngine.playUrThemeCue('turing', 'act1');

    const t1 = window.setTimeout(() => {
      if (skippedRef.current) return;
      setBeat('act2');
      setAct2ManuscriptAlpha(0.88);
      soundEngine.playUrThemeCue('turing', 'act2');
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
      soundEngine.playUrThemeCue('turing', 'act4');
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

  // Full continuous wall-clock synced timeline + clamped deltaTime physics 4-Act Cinematic Engine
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
    setAct2ManuscriptAlpha(0);
    setCinematicRafActive(true);

    const camera = cameraRef.current;
    camera.reset();

    const initSize = syncHighDpiCanvas(canvas, ctx);
    dustRef.current = seedAmbientDust(initSize.w, initSize.h, 42);
    pulsesRef.current = seedBinaryPulses(64);
    motesRef.current = [];

    const fired = {
      extract: false,
      breach: false,
      act1: false,
      act2: false,
      rotorLock: false,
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
    let lastManuscript = -1;

    const tick = (now: number) => {
      if (skippedRef.current) {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        rafIdRef.current = 0;
        return;
      }

      // Clamped dt for stable physics; true wall-clock elapsed keeps Web Audio score 100% locked!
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
        soundEngine.playUrThemeCue('turing', 'breach');
        camera.triggerImpulse(2.8);
        camera.setTarget(1.03, 0, 0);
      }
      if (!fired.act1 && elapsed >= T_ACT1) {
        fired.act1 = true;
        setBeat('act1');
        setEpigraphMode('darkness');
        soundEngine.playUrThemeCue('turing', 'act1');
        camera.setTarget(1.06, 0, 6);
      }
      if (!fired.act2 && elapsed >= T_ACT2) {
        fired.act2 = true;
        setBeat('act2');
        soundEngine.playUrThemeCue('turing', 'act2');
        camera.setTarget(1.01, 0, -4);
      }
      if (!fired.rotorLock && elapsed >= T_ROTOR_LOCK) {
        fired.rotorLock = true;
        camera.triggerImpulse(2.4);
      }
      if (!fired.act3 && elapsed >= T_ACT3) {
        fired.act3 = true;
        setBeat('act3');
        setEpigraphMode('none');
        soundEngine.playUrThemeCue('turing', 'act3');
        camera.setTarget(1.045, 0, 0);
      }
      if (!fired.act4 && elapsed >= T_ACT4) {
        fired.act4 = true;
        setBeat('act4');
        setEpigraphMode('light');
        soundEngine.playUrThemeCue('turing', 'act4');
        camera.triggerImpulse(2.8);
        camera.setTarget(1.025, 0, 0);
        motesRef.current = spawnCrystallineLogicMotes(cx, cy);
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

      // ===== 3. CONTINUOUS BACKDROP DARKNESS, RADIAL PLATINUM DAWN & CLIMAX BLOOM =====
      const darkIn = smoothstep(T_BREACH + 0.08, T_ACT1 + 0.14, elapsed);
      const darkOut = 1 - smoothstep(T_ACT4 + 0.08, T_ACT4 + 1.2, elapsed);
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
      if (elapsed >= T_ACT4 - 0.1 && elapsed <= T_ACT4 + 1.42) {
        const rise = smoothstep(T_ACT4 - 0.1, T_ACT4 + 0.22, elapsed);
        const fall = 1 - smoothstep(T_ACT4 + 0.34, T_ACT4 + 1.42, elapsed);
        nextBloom = Number((rise * fall * 0.86).toFixed(2));
      }
      if (Math.abs(nextBloom - lastBloom) >= 0.02) {
        lastBloom = nextBloom;
        setClimaxBloom(nextBloom);
      }

      const msIn = smoothstep(T_ACT2 + 0.28, T_ACT2 + 0.72, elapsed);
      const msOut = 1 - smoothstep(T_ACT3 - 0.24, T_ACT3 + 0.2, elapsed);
      const nextMs = Number((msIn * msOut).toFixed(2));
      if (Math.abs(nextMs - lastManuscript) >= 0.02) {
        lastManuscript = nextMs;
        setAct2ManuscriptAlpha(nextMs);
      }

      // ===== 4. CONTINUOUS HIGH-DPI CANVAS COMPOSITION =====
      ctx.clearRect(0, 0, w, h);

      // --- ACT 1: CAMBRIDGE MIDNIGHT SPOTLIGHT, PERFORATED PAPER TAPE & BRASS READ/WRITE HEAD ---
      if (elapsed >= T_ACT1 - 0.18 && elapsed <= T_ACT2 + 0.32) {
        const act1In = smoothstep(T_ACT1 - 0.12, T_ACT1 + 0.26, elapsed);
        const act1Out = 1 - smoothstep(T_ACT2 - 0.1, T_ACT2 + 0.28, elapsed);
        const act1Alpha = act1In * act1Out;

        drawCambridgeStudySpotlight(ctx, w, h, cx, act1Alpha);

        // Update & draw gentle dust motes inside desk-lamp cone
        const dust = dustRef.current;
        ctx.save();
        for (const d of dust) {
          d.x += (d.vx + Math.sin(elapsed * 0.85 + d.phase) * 3.5) * dt;
          d.y += d.vy * dt;
          if (d.y < h * 0.02) {
            d.y = h * 0.94;
            d.x = w * (0.24 + Math.random() * 0.52);
          }
          const coneHalfW = 42 + (d.y / Math.max(1, h)) * Math.min(w * 0.24, 210);
          const inCone = Math.max(0, 1 - Math.abs(d.x - cx) / coneHalfW);
          const twinkle = 0.65 + 0.35 * Math.sin(elapsed * 2.1 + d.phase);
          const a = d.alpha * (0.12 + inCone * 0.88) * twinkle * act1Alpha;
          if (a <= 0.01) continue;
          ctx.fillStyle = `rgba(220, 250, 244, ${a.toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(d.x, d.y, d.size, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();

        drawAct1TapeAndHead(ctx, w, h, cx, cy, elapsed - T_ACT1, act1Alpha);
      }

      // --- ACT 2: BOMBE CIPHER ROTORS, FINITE STATE AUTOMATON & 3D DIGITAL COSMOS LATTICE ---
      if (elapsed >= T_ACT2 - 0.22 && elapsed <= T_ACT3 + 0.45) {
        const act2In = smoothstep(T_ACT2 - 0.18, T_ACT2 + 0.22, elapsed);
        const act2Out = 1 - smoothstep(T_ACT3 - 0.06, T_ACT3 + 0.42, elapsed);
        const act2Alpha = act2In * act2Out;
        const tAct2 = Math.max(0, elapsed - T_ACT2);

        const latticeUnfold = smoothstep(T_ACT2 + 0.52, T_ACT3 - 0.12, elapsed);
        const compressFactor = smoothstep(T_ACT3 - 0.3, T_ACT3 + 0.34, elapsed);

        drawDigitalUniverseLattice(ctx, w, h, cx, cy, elapsed, latticeUnfold, compressFactor, act2Alpha * 0.92);
        drawAct2RotorsAndAutomaton(ctx, w, h, cx, cy, tAct2, compressFactor, act2Alpha);
      }

      // --- ACT 3: CRYSTAL OF THOUGHT — PRECISION CONVERGENCE INTO CARD GEOMETRY ---
      if (elapsed >= T_ACT3 - 0.12 && elapsed <= T_CARD_EMERGE + 0.25) {
        const act3In = smoothstep(T_ACT3 - 0.1, T_ACT3 + 0.22, elapsed);
        const act3Out = 1 - smoothstep(T_ACT4 - 0.04, T_CARD_EMERGE + 0.18, elapsed);
        const act3Alpha = act3In * act3Out;
        const act3Progress = clamp01((elapsed - T_ACT3) / (T_ACT4 - T_ACT3));
        const convergeProgress = smoothstep(T_ACT4 - 0.82, T_ACT4, elapsed);

        drawAct3CrystalConvergence(
          ctx,
          w,
          h,
          cx,
          cy,
          act3Progress,
          convergeProgress,
          pulsesRef.current,
          dt,
          act3Alpha
        );
      }

      // --- ACT 4: DELICATE CRYSTALLINE LOGIC MOTES SETTLING CLEANLY ---
      let motesStillAlive = false;
      if (elapsed >= T_ACT4) {
        motesStillAlive = updateAndDrawLogicMotes(ctx, motesRef.current, dt);
      }

      // Once Triumph is reached and motes finish settling (or safety cap), STOP rAF completely!
      if (fired.triumph && (!motesStillAlive || elapsed >= T_TRIUMPH + 1.8)) {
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
      data-testid="turing-reveal-stage"
      data-reveal-beat={beat}
      data-cinematic-raf={cinematicRafActive ? 'true' : 'false'}
      className={
        isFullCinemaDark
          ? 'fixed inset-0 z-50 pt-16 light-museum-table overflow-hidden flex flex-col items-center justify-center'
          : 'relative flex-1 w-full min-h-[calc(100vh-4rem)] overflow-hidden flex flex-col items-center justify-center'
      }
    >
      {/* ================= BLETCHLEY MIDNIGHT NAVY -> CRISP PHOSPHOR-IVORY & PLATINUM DAWN ================= */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          opacity: darknessLevel,
          background:
            dawnRadius > 0.01
              ? `radial-gradient(circle at 50% 48%, rgba(242, 252, 249, 0) ${(dawnRadius * 50).toFixed(1)}%, rgba(12, 32, 42, 0.88) ${(dawnRadius * 74 + 18).toFixed(1)}%, #050c12 100%)`
              : 'radial-gradient(ellipse 74% 64% at 50% 46%, #0d202c 0%, #07131c 48%, #050c12 100%)',
        }}
      />

      {/* Quiet Platinum-Ivory Gallery Halo behind settled card (Triumph appreciation state) */}
      <div
        className="absolute inset-0 pointer-events-none transition-opacity duration-700"
        style={{
          opacity: cardVisible ? (beat === 'triumph' ? 0.6 : 0.86) : 0,
          background:
            'radial-gradient(circle 470px at 50% 48%, rgba(238, 252, 248, 0.78) 0%, rgba(154, 230, 216, 0.16) 44%, transparent 78%)',
        }}
      />

      {/* BACK-STAGE PHOSPHOR-IVORY & PLATINUM CLIMAX BLOOM (strictly behind card so portrait & bevel stay crisp!) */}
      {climaxBloom > 0.01 && (
        <div
          className="absolute inset-0 pointer-events-none z-10"
          style={{
            opacity: climaxBloom,
            background:
              'radial-gradient(circle 540px at 50% 48%, rgba(248, 255, 253, 0.96) 0%, rgba(176, 244, 232, 0.48) 40%, rgba(238, 244, 240, 0.24) 74%, transparent 100%)',
          }}
        />
      )}

      {/* ================= CAMERA-CONTROLLED CINEMATIC STAGE ================= */}
      <div
        ref={cameraContainerRef}
        className="relative z-20 flex-1 w-full flex flex-col items-center justify-center will-change-transform"
      >
        {/* High-DPI Continuous Canvas (Paper Tape & Head -> Bombe Rotors & Automaton + 3D Lattice -> Convergence -> Logic Motes) */}
        <canvas
          ref={canvasRef}
          className="absolute inset-0 w-full h-full pointer-events-none z-10"
        />

        {/* ===== PHASE 0: SEAMLESS PHYSICAL EXTRACTION & BLETCHLEY PHOSPHOR UR BREACH ===== */}
        {showExtractionCard && !reducedMotion && (
          <UrExtractionOverlay
            pack={pack}
            totalCards={totalCards}
            runId={runId}
            isBreached={isBreached}
            breachAccentHex="#8ef2dc"
            breachGlowRgba="rgba(126, 242, 216, 0.62)"
            breachLabel="✦ 检测到至高逻辑共鸣 · UR 档案苏醒"
          />
        )}

        {/* ===== ACT 2 CAMBRIDGE & BLETCHLEY MATHEMATICAL MARGINALIA OVERLAY ===== */}
        {act2ManuscriptAlpha > 0.01 && (
          <div
            className="absolute inset-0 pointer-events-none z-20 flex items-center justify-center"
            style={{ opacity: act2ManuscriptAlpha }}
            aria-hidden="true"
          >
            <div className="relative w-full max-w-4xl h-[440px] px-6">
              {/* Top-left subtle Turing Machine schematic diagram */}
              <svg
                viewBox="0 0 216 116"
                className="hidden sm:block absolute top-8 left-8 w-[184px] h-[100px] opacity-82"
                fill="none"
              >
                <path d="M 38 48 Q 76 18 114 44" stroke="#88f0dc" strokeWidth="1" strokeOpacity="0.72" />
                <path d="M 118 54 Q 82 80 42 56" stroke="#88c8f4" strokeWidth="0.85" strokeDasharray="3 3" strokeOpacity="0.58" />
                <path d="M 128 48 L 166 48" stroke="#f2da92" strokeWidth="1" strokeOpacity="0.78" />
                <circle cx="30" cy="50" r="11" stroke="#b6f6e8" strokeWidth="1" />
                <circle cx="118" cy="48" r="11" stroke="#b6f6e8" strokeWidth="1" />
                <circle cx="178" cy="48" r="12" stroke="#f2da92" strokeWidth="1" />
                <circle cx="178" cy="48" r="8.5" stroke="#88f0dc" strokeWidth="0.7" />
                <text x="30" y="53" fill="#ecfffb" fontSize="9.5" fontFamily="Cormorant Garamond, Georgia, serif" fontStyle="italic" textAnchor="middle">
                  q₀
                </text>
                <text x="118" y="51" fill="#ecfffb" fontSize="9.5" fontFamily="Cormorant Garamond, Georgia, serif" fontStyle="italic" textAnchor="middle">
                  q₁
                </text>
                <text x="178" y="50.5" fill="#fff2c2" fontSize="6.5" fontFamily="JetBrains Mono, monospace" textAnchor="middle">
                  HALT
                </text>
                <text x="108" y="102" fill="#9cdcd0" fontSize="8" fontFamily="JetBrains Mono, monospace" textAnchor="middle" letterSpacing="1.6">
                  BLETCHLEY PARK · HUT 8
                </text>
              </svg>

              {/* Top-right formal Turing 5-tuple & transition function */}
              <div className="absolute top-10 right-6 sm:right-12 text-right">
                <div className="font-mono-archival text-xs sm:text-base tracking-[0.16em] text-[#dffcf5]/92">
                  M = (Q, Σ, Γ, δ, q₀)
                </div>
                <div className="font-mono-archival text-[11px] sm:text-xs tracking-[0.12em] text-[#98e8d8]/82 mt-1.5">
                  δ(q₀, 1) → (q₁, 0, R)
                </div>
              </div>

              {/* Bottom-left landmark 1936 paper citation */}
              <div className="hidden sm:block absolute bottom-16 left-12">
                <div className="font-mono-archival text-xs tracking-[0.22em] text-[#b4f0e4]/80">
                  COMPUTABLE NUMBERS · 1936
                </div>
              </div>

              {/* Bottom-right 1950 Mind inquiry */}
              <div className="hidden sm:block absolute bottom-16 right-12 text-right">
                <div className="font-editorial italic text-xs tracking-[0.18em] text-[#ebd698]/78">
                  CAN MACHINES THINK? · MIND 1950
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ===== ACT 4 & QUIET MUSEUM APPRECIATION: WEIGHTED HERO TURING UR CARD ===== */}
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
            epigraph="“一条纸带与有限规则，足以承载无限宇宙的思想。”"
            inspectionHint="拖动倾斜细赏布莱切利铂钢倒角与倾角显现的通用图灵机、恩尼格玛插线板与形态发生学隐藏烫金 · 点击或横滑翻看背面档案"
            themeAccentColor="#1e616e"
            onViewAllResults={onViewAllResults}
            onDrawAgain={onDrawAgain}
          />
        )}
      </div>

      {/* ================= EDITORIAL SUBTITLE LAYER (ACTS 1–2 MIDNIGHT & ACT 4 DAWN LEAD-IN) ================= */}
      {epigraphMode === 'darkness' && !cardVisible && (
        <div
          data-testid="turing-act-subtitle"
          className="absolute bottom-12 sm:bottom-16 inset-x-4 z-30 flex flex-col items-center text-center pointer-events-none"
        >
          <p className="font-editorial italic text-base sm:text-xl tracking-[0.22em] text-[#daf8f1]/92 drop-shadow-[0_2px_16px_rgba(0,0,0,0.88)] transition-opacity duration-700">
            “一切可计算之物，皆始于纸带上的零与一……”
          </p>
        </div>
      )}

      {epigraphMode === 'light' && !headerVisible && (
        <div
          data-testid="turing-dawn-epigraph"
          className="absolute bottom-12 sm:bottom-16 inset-x-4 z-30 flex flex-col items-center text-center pointer-events-none"
        >
          <p className="ur-banner-reveal font-editorial italic text-base sm:text-xl tracking-[0.2em] text-[#1c5662] drop-shadow-[0_2px_18px_rgba(244,255,252,0.96)]">
            “一条纸带与有限规则，足以承载无限宇宙的思想。”
          </p>
        </div>
      )}

      {/* ================= SKIP CINEMATIC BUTTON ================= */}
      {showSkip && <UrSkipButton darknessLevel={darknessLevel} onSkip={jumpToQuietTriumph} />}
    </div>
  );
};
