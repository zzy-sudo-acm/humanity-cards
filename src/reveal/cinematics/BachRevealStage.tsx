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

type BachBeat = 'extract' | 'breach' | 'act1' | 'act2' | 'act3' | 'act4' | 'triumph';

// Seamless single-shot wall-clock timeline (~8.24s, locked to urSoundThemes 'bach' B-A-C-H fugue!)
const T_BREACH = 0.76;
const T_ACT1 = 1.44; // 单声部主题 · B-A-C-H：五线谱划空 + 精准同步 B♭–A–C–B♮ 音符依次点亮
const T_ACT2 = 3.06; // 四声部复调与管风琴殿堂：四声部交织对位 + 宏伟巴洛克金属管风琴拔地而起共振发光
const T_ACT3 = 4.92; // 声音的建筑：管风琴音管尖塔与复调谱线锁入鎏金锡银卡框
const T_ACT4 = 6.46; // 永恒赋格：莱比锡圣托马斯教堂烛光晨曦径向破晓 + 诗句先现
const T_CARD_EMERGE = 6.66; // 巴赫 UR 卡牌庄严浮现
const T_TRIUMPH = 8.24; // 静谧博物馆鉴赏态，声学微尘落定并彻底停止 rAF

interface AcousticMote {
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
  kind: 'dust' | 'star' | 'note';
}

interface CathedralDust {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  phase: number;
}

interface FugueNoteEvent {
  /** Offset in seconds relative to act start */
  offset: number;
  /** Horizontal normalized position along staff (0..1) */
  xNorm: number;
  /** Staff vertical step relative to middle line (+ upward, - downward; 1 = one staff line gap) */
  staffStep: number;
  /** Visual harmonic frequency multiplier for sine ribbon */
  freqRatio: number;
  /** Corresponding organ pipe indices (0..34) that illuminate when this note sounds */
  pipeIndices: number[];
  /** Label shown in Act 1 */
  label?: string;
  /** Accidental glyph */
  accidental?: 'flat' | 'natural' | 'sharp';
}

// Exact audio-synced Act 1 solo subject: B♭4 (0.12s) -> A4 (0.44s) -> C5 (0.76s) -> B♮4 (1.08s)
const ACT1_BACH_SUBJECT: FugueNoteEvent[] = [
  { offset: 0.12, xNorm: 0.24, staffStep: 0.0, freqRatio: 1.06, pipeIndices: [16, 18], label: 'B♭', accidental: 'flat' },
  { offset: 0.44, xNorm: 0.42, staffStep: -0.5, freqRatio: 1.0, pipeIndices: [15, 19], label: 'A' },
  { offset: 0.76, xNorm: 0.60, staffStep: 0.5, freqRatio: 1.19, pipeIndices: [17], label: 'C' },
  { offset: 1.08, xNorm: 0.78, staffStep: 0.0, freqRatio: 1.12, pipeIndices: [16, 17, 18], label: 'B♮', accidental: 'natural' },
];

// Exact audio-synced Act 2 4-Voice Polyphonic Fugue Exposition (Soprano, Alto, Tenor, Bass Pedal)
const ACT2_VOICES: {
  id: 'S' | 'A' | 'T' | 'B';
  colorRgb: string;
  ribbonRgb: string;
  staffYOffset: number; // fraction of unit height from cy
  notes: FugueNoteEvent[];
}[] = [
  {
    id: 'S',
    colorRgb: '255, 245, 206',
    ribbonRgb: '250, 224, 152',
    staffYOffset: -0.255,
    notes: [
      { offset: 0.04, xNorm: 0.16, staffStep: 0.5, freqRatio: 1.58, pipeIndices: [12, 22] },
      { offset: 0.30, xNorm: 0.34, staffStep: 0.0, freqRatio: 1.50, pipeIndices: [13, 21] },
      { offset: 0.56, xNorm: 0.52, staffStep: 1.0, freqRatio: 1.78, pipeIndices: [11, 23] },
      { offset: 0.82, xNorm: 0.70, staffStep: 0.5, freqRatio: 1.68, pipeIndices: [14, 20], accidental: 'sharp' },
      { offset: 1.10, xNorm: 0.86, staffStep: 1.5, freqRatio: 2.00, pipeIndices: [10, 24] },
    ],
  },
  {
    id: 'A',
    colorRgb: '234, 238, 246',
    ribbonRgb: '202, 210, 224',
    staffYOffset: -0.085,
    notes: [
      { offset: 0.14, xNorm: 0.22, staffStep: 0.0, freqRatio: 1.33, pipeIndices: [8, 26] },
      { offset: 0.42, xNorm: 0.40, staffStep: -0.5, freqRatio: 1.26, pipeIndices: [9, 25], accidental: 'sharp' },
      { offset: 0.70, xNorm: 0.58, staffStep: 0.5, freqRatio: 1.50, pipeIndices: [7, 27] },
      { offset: 0.98, xNorm: 0.76, staffStep: 0.0, freqRatio: 1.33, pipeIndices: [8, 26] },
      { offset: 1.26, xNorm: 0.90, staffStep: 1.0, freqRatio: 1.58, pipeIndices: [6, 28] },
    ],
  },
  {
    id: 'T',
    colorRgb: '245, 214, 146',
    ribbonRgb: '222, 178, 96',
    staffYOffset: 0.085,
    notes: [
      { offset: 0.22, xNorm: 0.20, staffStep: 0.0, freqRatio: 1.06, pipeIndices: [16, 18], accidental: 'flat' },
      { offset: 0.52, xNorm: 0.38, staffStep: -0.5, freqRatio: 1.0, pipeIndices: [15, 19] },
      { offset: 0.82, xNorm: 0.56, staffStep: 0.5, freqRatio: 1.19, pipeIndices: [17] },
      { offset: 1.12, xNorm: 0.74, staffStep: 0.0, freqRatio: 1.12, pipeIndices: [16, 18], accidental: 'natural' },
      { offset: 1.40, xNorm: 0.88, staffStep: 1.0, freqRatio: 1.33, pipeIndices: [17, 5, 29] },
    ],
  },
  {
    id: 'B',
    colorRgb: '214, 186, 134',
    ribbonRgb: '186, 154, 102',
    staffYOffset: 0.255,
    notes: [
      { offset: 0.05, xNorm: 0.18, staffStep: -0.5, freqRatio: 0.5, pipeIndices: [0, 1, 2, 32, 33, 34] },
      { offset: 0.95, xNorm: 0.56, staffStep: -1.0, freqRatio: 0.75, pipeIndices: [2, 3, 4, 30, 31, 32] },
      { offset: 1.46, xNorm: 0.84, staffStep: -0.5, freqRatio: 0.5, pipeIndices: [0, 1, 17, 33, 34] },
    ],
  },
];

interface OrganPipeGeometry {
  /** Normalized horizontal slot (-1..+1) */
  slotNorm: number;
  /** Relative pipe height (0.36..1.0) in authentic 5-tower Thomaskirche Baroque symmetry */
  heightNorm: number;
  /** Relative width multiplier */
  widthScale: number;
  /** Tower group index (0 = center grand tower, 1 = mid towers, 2 = outer bass towers, 3 = flats) */
  tier: number;
}

// 35 symmetrical cathedral pipe-organ pipes (Thomaskirche Leipzig 5-tower architectural profile!)
const CATHEDRAL_ORGAN_PIPES: OrganPipeGeometry[] = (() => {
  const count = 35;
  const center = (count - 1) / 2; // 17
  const list: OrganPipeGeometry[] = [];
  for (let i = 0; i < count; i++) {
    const dist = Math.abs(i - center); // 0..17
    const slotNorm = (i - center) / center; // -1..+1
    let heightNorm = 0.5;
    let widthScale = 1.0;
    let tier = 3;

    if (dist <= 3) {
      // Grand central nave spire tower (tallest cathedral crown at center!)
      heightNorm = 1.0 - dist * 0.075;
      widthScale = 1.24 - dist * 0.06;
      tier = 0;
    } else if (dist <= 7) {
      // Inner treble flats sweeping gracefully down into V-valley
      const f = (dist - 4) / 3;
      heightNorm = 0.54 + Math.abs(f - 0.5) * 0.22;
      widthScale = 0.82;
      tier = 3;
    } else if (dist <= 11) {
      // Twin mid-towers (pointed Baroque A-profile)
      const localD = Math.abs(dist - 9);
      heightNorm = 0.84 - localD * 0.085;
      widthScale = 1.08 - localD * 0.05;
      tier = 1;
    } else if (dist <= 13) {
      // Outer flats
      heightNorm = 0.56 + (dist - 12) * 0.05;
      widthScale = 0.84;
      tier = 3;
    } else {
      // Monumental outer 16-foot pedal bass towers
      const localD = Math.abs(dist - 15.5);
      heightNorm = 0.94 - localD * 0.06;
      widthScale = 1.28;
      tier = 2;
    }

    list.push({ slotNorm, heightNorm, widthScale, tier });
  }
  return list;
})();

/**
 * Draw subtle Leipzig cathedral high-vault candlelit atmosphere & Gothic stone ribs.
 */
function drawCathedralVaultGlow(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  cx: number,
  elapsed: number,
  alpha: number
): void {
  if (alpha <= 0.01) return;
  const breathe = 0.94 + 0.06 * Math.sin(elapsed * 3.4);

  ctx.save();
  ctx.globalCompositeOperation = 'lighter';

  // Soft warm chandelier/altar candle uplift from below nave
  const altarGrad = ctx.createRadialGradient(cx, h * 0.86, 12, cx, h * 0.56, Math.max(w, h) * 0.62);
  altarGrad.addColorStop(0, `rgba(246, 206, 124, ${(0.2 * alpha * breathe).toFixed(3)})`);
  altarGrad.addColorStop(0.42, `rgba(186, 146, 86, ${(0.08 * alpha).toFixed(3)})`);
  altarGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = altarGrad;
  ctx.fillRect(0, 0, w, h);

  // Subtle upper Gothic vaulted clerestory silver-ivory shimmer
  const clerestory = ctx.createRadialGradient(cx, h * 0.08, 8, cx, h * 0.16, Math.min(w * 0.45, 360));
  clerestory.addColorStop(0, `rgba(232, 236, 246, ${(0.12 * alpha).toFixed(3)})`);
  clerestory.addColorStop(0.55, `rgba(208, 186, 134, ${(0.05 * alpha).toFixed(3)})`);
  clerestory.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = clerestory;
  ctx.fillRect(0, 0, w, h * 0.55);

  ctx.restore();
}

/**
 * Draw a crisp engraved musical accidental (♭, ♮, ♯) next to a luminous notehead.
 */
function drawAccidental(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  kind: 'flat' | 'natural' | 'sharp',
  scale: number,
  color: string
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = color;
  ctx.lineWidth = Math.max(1.2, 1.45 * scale);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  if (kind === 'flat') {
    ctx.beginPath();
    ctx.moveTo(-2 * scale, -11 * scale);
    ctx.lineTo(-2 * scale, 4 * scale);
    ctx.bezierCurveTo(2.5 * scale, 3 * scale, 4.5 * scale, 0.2 * scale, 3.8 * scale, -2.5 * scale);
    ctx.bezierCurveTo(3.2 * scale, -4.4 * scale, 0.2 * scale, -4 * scale, -2 * scale, -1.6 * scale);
    ctx.stroke();
  } else if (kind === 'natural') {
    ctx.beginPath();
    ctx.moveTo(-2.6 * scale, -9.5 * scale);
    ctx.lineTo(-2.6 * scale, 3.2 * scale);
    ctx.moveTo(2.6 * scale, -3.2 * scale);
    ctx.lineTo(2.6 * scale, 9.5 * scale);
    ctx.stroke();
    ctx.lineWidth = Math.max(1.6, 2 * scale);
    ctx.beginPath();
    ctx.moveTo(-2.6 * scale, -2.2 * scale);
    ctx.lineTo(2.6 * scale, -3.4 * scale);
    ctx.moveTo(-2.6 * scale, 3.2 * scale);
    ctx.lineTo(2.6 * scale, 2 * scale);
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.moveTo(-2.4 * scale, -8 * scale);
    ctx.lineTo(-2.4 * scale, 8 * scale);
    ctx.moveTo(2.4 * scale, -8 * scale);
    ctx.lineTo(2.4 * scale, 8 * scale);
    ctx.moveTo(-5.2 * scale, -2 * scale);
    ctx.lineTo(5.2 * scale, -3.8 * scale);
    ctx.moveTo(-5.2 * scale, 3.8 * scale);
    ctx.lineTo(5.2 * scale, 2 * scale);
    ctx.stroke();
  }
  ctx.restore();
}

/**
 * Draw a stylized luminous Baroque Treble Clef on the left margin of a 5-line staff.
 */
function drawCanvasTrebleClef(
  ctx: CanvasRenderingContext2D,
  x: number,
  centerY: number,
  lineGap: number,
  alpha: number
): void {
  if (alpha <= 0.01) return;
  const s = lineGap / 9.5;
  ctx.save();
  ctx.translate(x, centerY);
  ctx.scale(s, s);
  ctx.globalAlpha = alpha;
  ctx.strokeStyle = '#faf0cf';
  ctx.lineWidth = 1.6;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Iconic G-clef scroll & vertical spine
  ctx.beginPath();
  ctx.moveTo(0, 26);
  ctx.bezierCurveTo(-5, 26, -6, 21, -2.5, 19.5);
  ctx.bezierCurveTo(0.8, 18.2, 2.5, 21.5, 0.5, 24);
  ctx.moveTo(0.2, 25);
  ctx.lineTo(0.8, -24);
  ctx.bezierCurveTo(0.8, -30, 7.2, -29, 6.6, -22);
  ctx.bezierCurveTo(6.0, -14, -8.5, -5, -8.0, 5.5);
  ctx.bezierCurveTo(-7.5, 14.5, 2.5, 18.2, 8.2, 12.2);
  ctx.bezierCurveTo(12.2, 7.8, 9.2, 0.4, 2.2, 0.6);
  ctx.bezierCurveTo(-3.2, 0.8, -4.6, 5.8, -1.6, 8.8);
  ctx.stroke();
  ctx.restore();
}

/**
 * Draw a complete horizontal 5-line Baroque music staff with progressive left-to-right drawing,
 * ignited musical notes, harmonic sine-wave ribbons, and melodic contour curves.
 */
function drawPolyphonicStaff(
  ctx: CanvasRenderingContext2D,
  xLeft: number,
  xRight: number,
  centerY: number,
  lineGap: number,
  drawProgress: number,
  actElapsed: number,
  notes: FugueNoteEvent[],
  colorRgb: string,
  ribbonRgb: string,
  voiceLabel: string | null,
  showClef: boolean,
  showNoteLabels: boolean,
  alpha: number
): void {
  if (alpha <= 0.01 || drawProgress <= 0.01) return;
  const span = xRight - xLeft;
  const curRight = xLeft + span * easeOutCubic(drawProgress);

  ctx.save();
  ctx.globalAlpha = alpha;

  // 1. Five gleaming horizontal music staff lines drawing smoothly across viewport
  const staffGrad = ctx.createLinearGradient(xLeft, centerY, xRight, centerY);
  staffGrad.addColorStop(0, `rgba(${ribbonRgb}, 0.14)`);
  staffGrad.addColorStop(0.12, `rgba(${colorRgb}, 0.66)`);
  staffGrad.addColorStop(0.88, `rgba(${ribbonRgb}, 0.64)`);
  staffGrad.addColorStop(1, `rgba(${ribbonRgb}, 0.12)`);

  ctx.strokeStyle = staffGrad;
  ctx.lineWidth = Math.max(0.85, lineGap * 0.095);
  ctx.beginPath();
  for (let l = -2; l <= 2; l++) {
    const ly = centerY + l * lineGap;
    ctx.moveTo(xLeft, ly);
    ctx.lineTo(curRight, ly);
  }
  ctx.stroke();

  // Vertical measure barlines & voice initial
  const topLine = centerY - 2 * lineGap;
  const botLine = centerY + 2 * lineGap;
  ctx.strokeStyle = `rgba(${colorRgb}, 0.62)`;
  ctx.lineWidth = 1.25;
  ctx.beginPath();
  ctx.moveTo(xLeft + 2, topLine);
  ctx.lineTo(xLeft + 2, botLine);
  ctx.stroke();

  if (drawProgress > 0.88) {
    const endA = smoothstep(0.88, 1, drawProgress);
    ctx.strokeStyle = `rgba(${colorRgb}, ${(0.55 * endA).toFixed(3)})`;
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(xRight - 6, topLine);
    ctx.lineTo(xRight - 6, botLine);
    ctx.stroke();
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(xRight - 2, topLine);
    ctx.lineTo(xRight - 2, botLine);
    ctx.stroke();
  }

  if (showClef && drawProgress > 0.12) {
    drawCanvasTrebleClef(
      ctx,
      xLeft + Math.min(34, span * 0.06),
      centerY,
      lineGap,
      smoothstep(0.12, 0.35, drawProgress) * alpha
    );
  }

  if (voiceLabel && drawProgress > 0.15) {
    ctx.fillStyle = `rgba(${colorRgb}, ${(0.78 * smoothstep(0.15, 0.4, drawProgress)).toFixed(3)})`;
    ctx.font = `italic 600 ${Math.max(10, lineGap * 1.25)}px "Cormorant Garamond", Georgia, serif`;
    ctx.textAlign = 'right';
    ctx.fillText(voiceLabel, xLeft - 8, centerY + 4);
  }

  // 2. Living harmonic sine-wave ribbon & contrapuntal melodic lace connecting ignited notes
  const ignited = notes
    .map((n) => ({
      n,
      since: actElapsed - n.offset,
      nx: xLeft + span * n.xNorm,
      ny: centerY - n.staffStep * lineGap,
    }))
    .filter((item) => item.since >= 0);

  if (ignited.length > 0) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    // Trailing harmonic sine-wave ribbon emitted by each ignited note
    for (let i = 0; i < ignited.length; i++) {
      const cur = ignited[i];
      const next = ignited[i + 1];
      const ribbonLen = next
        ? next.nx - cur.nx
        : Math.min(span * 0.22, cur.since * span * 0.36);
      const decay = Math.exp(-cur.since * 0.82);
      const ribbonAlpha = (0.34 + 0.56 * decay) * alpha;
      const amp = lineGap * (0.32 + 0.42 * decay);

      ctx.strokeStyle = `rgba(${ribbonRgb}, ${ribbonAlpha.toFixed(3)})`;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      const samples = 38;
      for (let s = 0; s <= samples; s++) {
        const f = s / samples;
        const px = cur.nx + ribbonLen * f;
        const baseY = next ? lerp(cur.ny, next.ny, easeInOutSine(f)) : cur.ny;
        const env = Math.sin(f * Math.PI);
        const wave = Math.sin(f * Math.PI * 5 * cur.n.freqRatio - actElapsed * 14) * amp * env;
        const py = baseY + wave;
        if (s === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();

      // Secondary delicate overtone counterpoint arc linking adjacent notes
      if (next) {
        const arcMidX = (cur.nx + next.nx) * 0.5;
        const arcLift = (i % 2 === 0 ? -1 : 1) * lineGap * 1.45;
        ctx.strokeStyle = `rgba(${colorRgb}, ${(0.28 * alpha).toFixed(3)})`;
        ctx.lineWidth = 0.85;
        ctx.beginPath();
        ctx.moveTo(cur.nx, cur.ny);
        ctx.quadraticCurveTo(arcMidX, (cur.ny + next.ny) * 0.5 + arcLift, next.nx, next.ny);
        ctx.stroke();
      }
    }

    // 3. Render each ignited musical notehead, stem, accidental, acoustic pulse halo & pitch label
    for (const item of ignited) {
      const { n, since, nx, ny } = item;
      const strikeGlow = Math.exp(-since * 3.1);
      const noteScale = 1 + 0.28 * strikeGlow;
      const headRx = Math.max(4.4, lineGap * 0.56) * noteScale;
      const headRy = headRx * 0.72;

      // Soft warm radial acoustic bloom on note onset
      const haloR = lineGap * (2.6 + strikeGlow * 3.8);
      const halo = ctx.createRadialGradient(nx, ny, 0.5, nx, ny, haloR);
      halo.addColorStop(0, `rgba(255, 252, 232, ${((0.35 + strikeGlow * 0.62) * alpha).toFixed(3)})`);
      halo.addColorStop(0.36, `rgba(${ribbonRgb}, ${((0.18 + strikeGlow * 0.34) * alpha).toFixed(3)})`);
      halo.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(nx, ny, haloR, 0, Math.PI * 2);
      ctx.fill();

      // Expanding acoustic resonance ring right at note strike
      if (since < 0.58) {
        const ringT = since / 0.58;
        ctx.strokeStyle = `rgba(${colorRgb}, ${((1 - ringT) * 0.72 * alpha).toFixed(3)})`;
        ctx.lineWidth = 1.25;
        ctx.beginPath();
        ctx.arc(nx, ny, lineGap * (0.9 + ringT * 2.8), 0, Math.PI * 2);
        ctx.stroke();
      }

      // Accidental glyph (♭ / ♮ / ♯)
      if (n.accidental) {
        drawAccidental(
          ctx,
          nx - headRx * 2.45,
          ny,
          n.accidental,
          Math.max(0.72, lineGap / 11),
          `rgba(${colorRgb}, ${(0.95 * alpha).toFixed(3)})`
        );
      }

      // Slanted Baroque elliptical quarter notehead
      ctx.save();
      ctx.translate(nx, ny);
      ctx.rotate(-0.34);
      ctx.fillStyle = `rgba(255, 252, 238, ${(0.96 * alpha).toFixed(3)})`;
      ctx.beginPath();
      ctx.ellipse(0, 0, headRx, headRy, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Note stem (upward for notes below middle line, downward for middle line and above)
      const stemDown = n.staffStep >= 0;
      const stemX = stemDown ? nx - headRx * 0.85 : nx + headRx * 0.85;
      const stemLen = lineGap * 3.1;
      ctx.strokeStyle = `rgba(${colorRgb}, ${(0.9 * alpha).toFixed(3)})`;
      ctx.lineWidth = Math.max(1.2, lineGap * 0.13);
      ctx.beginPath();
      ctx.moveTo(stemX, ny);
      ctx.lineTo(stemX, stemDown ? ny + stemLen : ny - stemLen);
      ctx.stroke();

      // Calligraphic B-A-C-H pitch label beneath staff in Act 1
      if (showNoteLabels && n.label) {
        ctx.fillStyle = `rgba(255, 244, 206, ${((0.76 + strikeGlow * 0.24) * alpha).toFixed(3)})`;
        ctx.font = `italic 700 ${Math.max(13, lineGap * 1.45)}px "Cormorant Garamond", Georgia, serif`;
        ctx.textAlign = 'center';
        ctx.fillText(n.label, nx, botLine + lineGap * 2.3);
      }
    }

    ctx.restore();
  }

  ctx.restore();
}

/**
 * Draw the monumental Baroque Cathedral Pipe Organ (35 metallic burnished pewter-and-gold pipes)
 * rising steadily upward into the dark Gothic vault, with individual pipes glowing warmly
 * whenever their corresponding contrapuntal voice sounds!
 */
function drawCathedralPipeOrgan(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  cx: number,
  cy: number,
  riseProgress: number,
  pipeEnergies: number[],
  convergeProgress: number,
  alpha: number
): void {
  if (alpha <= 0.01 || riseProgress <= 0.01) return;

  const rise = easeOutCubic(riseProgress);
  const fullSpanW = Math.min(w * 0.84, 720);
  const cardW = Math.min(340, w * 0.62);
  // In Act 3, organ pipes subtly gather horizontally toward the converging card frame width
  const spanW = lerp(fullSpanW, cardW * 1.08, easeInOutSine(convergeProgress));
  const maxPipeH = Math.min(h * 0.62, 420) * rise;
  const baseChestY = lerp(h * 0.94, cy + Math.min(h * 0.34, 240), rise);

  ctx.save();
  ctx.globalAlpha = alpha;

  // 1. Dark carved Leipzig oak organ case & gilded Gothic cornice arches behind pipes
  const caseLeft = cx - spanW * 0.52;
  const caseW = spanW * 1.04;
  ctx.fillStyle = 'rgba(20, 14, 12, 0.72)';
  ctx.strokeStyle = 'rgba(218, 186, 118, 0.58)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.rect(caseLeft, baseChestY, caseW, 22);
  ctx.fill();
  ctx.stroke();

  // Horizontal gilded windchest gallery rail
  ctx.strokeStyle = 'rgba(250, 232, 180, 0.72)';
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.moveTo(caseLeft - 10, baseChestY);
  ctx.lineTo(caseLeft + caseW + 10, baseChestY);
  ctx.moveTo(caseLeft - 4, baseChestY + 7);
  ctx.lineTo(caseLeft + caseW + 4, baseChestY + 7);
  ctx.stroke();

  // 2. Render all 35 burnished pewter-and-gold organ pipes with live voice resonance glow!
  const baseSlotW = spanW / CATHEDRAL_ORGAN_PIPES.length;

  for (let i = 0; i < CATHEDRAL_ORGAN_PIPES.length; i++) {
    const p = CATHEDRAL_ORGAN_PIPES[i];
    const energy = clamp01(pipeEnergies[i] ?? 0);
    const pipeX = cx + p.slotNorm * (spanW * 0.48);
    const pipeW = Math.max(4.5, baseSlotW * 0.78 * p.widthScale);
    const pipeH = maxPipeH * p.heightNorm;
    const footH = Math.min(34, pipeH * 0.16);
    const mouthY = baseChestY - footH;
    const topY = baseChestY - pipeH;

    // Cylindrical pewter-silver & antique-gold metallic gradient across pipe diameter
    const metalGrad = ctx.createLinearGradient(pipeX - pipeW * 0.5, topY, pipeX + pipeW * 0.5, topY);
    const isGoldTower = p.tier === 0 || p.tier === 2;
    if (isGoldTower) {
      metalGrad.addColorStop(0, 'rgba(54, 40, 26, 0.84)');
      metalGrad.addColorStop(0.28, 'rgba(244, 218, 152, 0.92)');
      metalGrad.addColorStop(0.52, 'rgba(255, 248, 224, 0.95)');
      metalGrad.addColorStop(0.78, 'rgba(182, 144, 82, 0.85)');
      metalGrad.addColorStop(1, 'rgba(32, 23, 16, 0.88)');
    } else {
      metalGrad.addColorStop(0, 'rgba(42, 42, 48, 0.84)');
      metalGrad.addColorStop(0.3, 'rgba(218, 222, 230, 0.88)');
      metalGrad.addColorStop(0.52, 'rgba(250, 246, 234, 0.92)');
      metalGrad.addColorStop(0.8, 'rgba(154, 148, 136, 0.82)');
      metalGrad.addColorStop(1, 'rgba(28, 26, 28, 0.88)');
    }

    // Tapered conical pipe foot sitting on windchest
    ctx.fillStyle = metalGrad;
    ctx.beginPath();
    ctx.moveTo(pipeX - pipeW * 0.5, mouthY);
    ctx.lineTo(pipeX + pipeW * 0.5, mouthY);
    ctx.lineTo(pipeX + pipeW * 0.14, baseChestY);
    ctx.lineTo(pipeX - pipeW * 0.14, baseChestY);
    ctx.closePath();
    ctx.fill();

    // Main fluted vertical pipe shaft
    ctx.fillRect(pipeX - pipeW * 0.5, topY, pipeW, mouthY - topY);

    // Pointed Gothic crown spire cap
    const capH = Math.max(5, pipeW * 0.85);
    ctx.beginPath();
    ctx.moveTo(pipeX - pipeW * 0.5, topY);
    ctx.lineTo(pipeX, topY - capH);
    ctx.lineTo(pipeX + pipeW * 0.5, topY);
    ctx.closePath();
    ctx.fill();

    // Crisp rim highlight stroke
    ctx.strokeStyle = `rgba(255, 244, 208, ${(0.28 + energy * 0.65).toFixed(3)})`;
    ctx.lineWidth = 0.65;
    ctx.strokeRect(pipeX - pipeW * 0.5, topY, pipeW, mouthY - topY);

    // Carved Baroque pipe mouth / labium bevel
    ctx.fillStyle = energy > 0.08 ? `rgba(255, 226, 146, ${(0.45 + energy * 0.55).toFixed(3)})` : 'rgba(14, 10, 9, 0.86)';
    ctx.beginPath();
    ctx.moveTo(pipeX - pipeW * 0.42, mouthY);
    ctx.lineTo(pipeX, mouthY - Math.max(5, pipeW * 0.72));
    ctx.lineTo(pipeX + pipeW * 0.42, mouthY);
    ctx.closePath();
    ctx.fill();

    // LIVE VOICE RESONANCE ILLUMINATION when this pipe's pitch sounds!
    if (energy > 0.04) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';

      // Warm golden sound-column rising up the excited organ pipe
      const colGrad = ctx.createLinearGradient(pipeX, mouthY, pipeX, topY - 26);
      colGrad.addColorStop(0, `rgba(255, 232, 154, ${(0.72 * energy).toFixed(3)})`);
      colGrad.addColorStop(0.5, `rgba(248, 212, 128, ${(0.38 * energy).toFixed(3)})`);
      colGrad.addColorStop(1, 'rgba(255, 248, 224, 0)');
      ctx.fillStyle = colGrad;
      ctx.fillRect(pipeX - pipeW * 0.78, topY - 22, pipeW * 1.56, mouthY - topY + 24);

      // Luminous labium mouth spark
      const mouthGlow = ctx.createRadialGradient(pipeX, mouthY - 3, 0.5, pipeX, mouthY - 3, pipeW * 2.4);
      mouthGlow.addColorStop(0, `rgba(255, 252, 232, ${(0.92 * energy).toFixed(3)})`);
      mouthGlow.addColorStop(0.45, `rgba(242, 198, 108, ${(0.42 * energy).toFixed(3)})`);
      mouthGlow.addColorStop(1, 'rgba(242, 198, 108, 0)');
      ctx.fillStyle = mouthGlow;
      ctx.beginPath();
      ctx.arc(pipeX, mouthY - 3, pipeW * 2.4, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    }
  }

  // 3. Gothic cathedral vault arch crowning the central grand organ tower
  if (rise > 0.35) {
    const archA = smoothstep(0.35, 0.85, rise) * (1 - convergeProgress * 0.55);
    ctx.strokeStyle = `rgba(246, 224, 166, ${(0.42 * archA).toFixed(3)})`;
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.moveTo(cx - spanW * 0.48, baseChestY - maxPipeH * 0.65);
    ctx.quadraticCurveTo(cx, baseChestY - maxPipeH * 1.18, cx + spanW * 0.48, baseChestY - maxPipeH * 0.65);
    ctx.stroke();
  }

  ctx.restore();
}

/**
 * Draw Act 3 Architecture of Sound: symmetrical pipe-organ facade flutes & interweaving golden
 * counterpoint staves locking cleanly into pewter-silver, ivory & Baroque gold UR Card Frame!
 */
function drawArchitectureOfSoundConvergence(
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

  const reveal = easeOutCubic(smoothstep(0.0, 0.52, act3Progress));
  const outerFade = 1 - smoothstep(0.62, 1.0, convergeProgress) * 0.62;

  ctx.save();
  ctx.globalAlpha = alpha;

  // 1. Symmetrical pewter-gold fluted organ columns locking onto the left & right rails of the card!
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (const side of [-1, 1] as const) {
    for (let k = 0; k < 5; k++) {
      const targetX = cx + side * (cardW * 0.5 - 6 - k * 6.5);
      const startX = cx + side * (cardW * 0.92 - k * 14);
      const px = lerp(startX, targetX, easeInOutSine(convergeProgress));
      const pTop = ry + 26 + k * 16;
      const pBot = ry + cardH - 36 - k * 8;

      const colGrad = ctx.createLinearGradient(px, pTop, px, pBot);
      colGrad.addColorStop(0, `rgba(250, 240, 207, ${(0.82 * reveal).toFixed(3)})`);
      colGrad.addColorStop(0.5, `rgba(206, 212, 222, ${(0.58 * reveal).toFixed(3)})`);
      colGrad.addColorStop(1, `rgba(196, 152, 74, ${(0.72 * reveal).toFixed(3)})`);

      ctx.strokeStyle = colGrad;
      ctx.lineWidth = 2.4 - k * 0.28;
      ctx.beginPath();
      ctx.moveTo(px, pTop);
      ctx.lineTo(px, pBot);
      ctx.stroke();

      // Spire crown spark
      ctx.fillStyle = `rgba(255, 250, 232, ${(0.85 * reveal).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(px, pTop, 1.8, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // 2. Five golden counterpoint stave ribbons sweeping horizontally into the lower card staff position
  const staffTargetY = ry + cardH * 0.64;
  for (let l = -2; l <= 2; l++) {
    const startY = cy + l * 38;
    const ly = lerp(startY, staffTargetY + l * 6.5, easeInOutSine(convergeProgress));
    const halfSpan = lerp(w * 0.44, cardW * 0.46, easeInOutSine(convergeProgress));
    ctx.strokeStyle = `rgba(246, 222, 156, ${(0.56 * reveal * outerFade).toFixed(3)})`;
    ctx.lineWidth = 0.95;
    ctx.beginPath();
    ctx.moveTo(cx - halfSpan, ly);
    ctx.lineTo(cx + halfSpan, ly);
    ctx.stroke();
  }

  // 3. Crowned Baroque Gothic arch & subtle mirrored JSB monogram gleam at top apex
  const archTopY = ry - 18 * (1 - convergeProgress * 0.65);
  ctx.strokeStyle = `rgba(250, 236, 192, ${(0.68 * reveal).toFixed(3)})`;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(rx + 18, ry + 18);
  ctx.quadraticCurveTo(cx, archTopY - 14, rx + cardW - 18, ry + 18);
  ctx.stroke();

  if (convergeProgress > 0.14) {
    const sealA = smoothstep(0.14, 0.72, convergeProgress) * (1 - smoothstep(0.84, 1.0, convergeProgress) * 0.4);
    ctx.save();
    ctx.translate(cx, archTopY - 6);
    ctx.font = 'italic 700 18px "Cormorant Garamond", Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = `rgba(255, 246, 214, ${(0.72 * sealA).toFixed(3)})`;
    ctx.fillText('JSB', 0, 0);
    ctx.scale(-1, 1);
    ctx.fillStyle = `rgba(216, 220, 230, ${(0.48 * sealA).toFixed(3)})`;
    ctx.fillText('JSB', 0, 0);
    ctx.restore();
  }
  ctx.restore();

  // 4. Converging Pewter-Silver, Candlelit Ivory & Baroque Gold UR Card Frame
  drawConvergingCardFrame(
    ctx,
    w,
    cx,
    cy,
    convergeProgress,
    '#faf0cf',
    '#cfd4de',
    '#c89b44'
  );

  ctx.restore();
}

/**
 * Exclusive 4-Act Flagship Cinematic for Johann Sebastian Bach (UR · 约翰·塞巴斯蒂安·巴赫 · 永恒的赋格)
 *
 * Wall-clock synced timeline (~8.24s) + clamped deltaTime physics:
 * - Act 1 (单声部主题 · B-A-C-H): Quiet Leipzig nave; 5 gleaming golden staff lines draw live;
 *   4 luminous notes (`B♭–A–C–B♮`) ignite in exact sync with audio offsets `[0.12, 0.44, 0.76, 1.08]`,
 *   trailing delicate vibrating harmonic sine-wave ribbons!
 * - Act 2 (四声部复调与管风琴殿堂): 3 additional independent staves emerge (Soprano, Alto, Tenor, Bass)
 *   weaving living contrapuntal pitch-lace; directly behind them, a monumental 35-pipe Baroque
 *   Cathedral Pipe Organ rises steadily upward, with pitch-mapped pipes glowing warmly as each voice sounds!
 * - Act 3 (声音的建筑): Towering organ spire flutes & golden counterpoint staves lock cleanly into
 *   the pewter-silver, ivory & Baroque gold converging card frame.
 * - Act 4 -> Triumph: Warm candlelit Leipzig cathedral dawn -> weighted 3D Bach UR card -> settling acoustic dust & rAF stop.
 */
export const BachRevealStage: React.FC<RevealStageProps> = ({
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
  const [beat, setBeat] = useState<BachBeat>(reducedMotion ? 'act1' : 'extract');
  const [heroFlipped, setHeroFlipped] = useState(false);
  const [cardVisible, setCardVisible] = useState(false);
  const [headerVisible, setHeaderVisible] = useState(false);
  const [controlsReady, setControlsReady] = useState(false);
  const [epigraphMode, setEpigraphMode] = useState<'none' | 'subject' | 'cathedral'>('none');
  const [darknessLevel, setDarknessLevel] = useState(0);
  const [dawnRadius, setDawnRadius] = useState(0);
  const [climaxBloom, setClimaxBloom] = useState(0);
  const [act2MarginaliaAlpha, setAct2MarginaliaAlpha] = useState(0);
  const [cinematicRafActive, setCinematicRafActive] = useState(true);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const cameraContainerRef = useRef<HTMLDivElement>(null);
  const cameraRef = useRef(new CameraRig());
  const dustRef = useRef<CathedralDust[]>([]);
  const motesRef = useRef<AcousticMote[]>([]);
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
    setEpigraphMode('cathedral');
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
    setEpigraphMode('subject');
    setCardVisible(false);
    setHeaderVisible(false);
    setControlsReady(false);
    soundEngine.playUrThemeCue('bach', 'act1');

    const t1 = window.setTimeout(() => {
      if (skippedRef.current) return;
      setBeat('act2');
      setAct2MarginaliaAlpha(0.88);
      soundEngine.playUrThemeCue('bach', 'act2');
    }, 750);

    const t2 = window.setTimeout(() => {
      if (skippedRef.current) return;
      setBeat('act4');
      setAct2MarginaliaAlpha(0);
      setDarknessLevel(0);
      setDawnRadius(1);
      setEpigraphMode('cathedral');
      setCardVisible(true);
      setHeaderVisible(true);
      soundEngine.playUrThemeCue('bach', 'act4');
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
    const dust: CathedralDust[] = [];
    for (let i = 0; i < 46; i++) {
      dust.push({
        x: Math.random() * initSize.w,
        y: Math.random() * initSize.h,
        vx: (Math.random() - 0.5) * 7,
        vy: -4 - Math.random() * 9,
        size: 0.8 + Math.random() * 1.7,
        alpha: 0.14 + Math.random() * 0.36,
        phase: Math.random() * Math.PI * 2,
      });
    }
    dustRef.current = dust;

    const spawnAcousticMotes = (cx: number, cy: number) => {
      const palette = ['#faf0cf', '#e8cd82', '#d2d6e0', '#fff9e6', '#b8944c'];
      const motes: AcousticMote[] = [];
      for (let i = 0; i < 58; i++) {
        const ang = (Math.PI * 2 * i) / 58 + (Math.random() - 0.5) * 0.15;
        const speed = 98 + Math.random() * 295;
        motes.push({
          x: cx + (Math.random() - 0.5) * 24,
          y: cy + (Math.random() - 0.5) * 24,
          vx: Math.cos(ang) * speed,
          vy: Math.sin(ang) * speed - 26,
          size: 2.2 + Math.random() * 3.6,
          color: palette[i % palette.length],
          age: 0,
          maxAge: 1.5 + Math.random() * 1.15,
          rot: Math.random() * Math.PI * 2,
          rotVel: (Math.random() - 0.5) * 3.2,
          kind: i % 4 === 0 ? 'note' : i % 2 === 0 ? 'dust' : 'star',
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

    // Per-pipe smooth acoustic resonance energy array (35 organ pipes)
    const pipeEnergies = new Array<number>(CATHEDRAL_ORGAN_PIPES.length).fill(0);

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

      // ===== 1. KEYFRAME AUDIO & BEAT TRIGGERS =====
      if (!fired.extract) {
        fired.extract = true;
        soundEngine.playCardExtractSlide();
        camera.setTarget(1.0, 0, 0);
      }
      if (!fired.breach && elapsed >= T_BREACH) {
        fired.breach = true;
        setBeat('breach');
        soundEngine.playUrThemeCue('bach', 'breach');
        camera.triggerImpulse(2.8);
        camera.setTarget(1.028, 0, 0);
      }
      if (!fired.act1 && elapsed >= T_ACT1) {
        fired.act1 = true;
        setBeat('act1');
        setEpigraphMode('subject');
        soundEngine.playUrThemeCue('bach', 'act1');
        camera.setTarget(1.048, 0, 4);
      }
      if (!fired.act2 && elapsed >= T_ACT2) {
        fired.act2 = true;
        setBeat('act2');
        soundEngine.playUrThemeCue('bach', 'act2');
        camera.triggerImpulse(2.1);
        camera.setTarget(1.01, 0, -4);
      }
      if (!fired.act3 && elapsed >= T_ACT3) {
        fired.act3 = true;
        setBeat('act3');
        setEpigraphMode('none');
        soundEngine.playUrThemeCue('bach', 'act3');
        camera.setTarget(1.042, 0, 0);
      }
      if (!fired.act4 && elapsed >= T_ACT4) {
        fired.act4 = true;
        setBeat('act4');
        setEpigraphMode('cathedral');
        soundEngine.playUrThemeCue('bach', 'act4');
        camera.triggerImpulse(3.2);
        camera.setTarget(1.026, 0, 0);
        spawnAcousticMotes(cx, cy);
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

      // ===== 3. LEIPZIG CATHEDRAL EBONY #0c090a -> WARM GILDED IVORY-EBONY DAWN =====
      const darkIn = smoothstep(T_BREACH + 0.08, T_ACT1 + 0.14, elapsed);
      const darkOut = 1 - smoothstep(T_ACT4 + 0.08, T_ACT4 + 1.2, elapsed);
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
      if (elapsed >= T_ACT4 - 0.12 && elapsed <= T_ACT4 + 1.44) {
        const rise = smoothstep(T_ACT4 - 0.12, T_ACT4 + 0.22, elapsed);
        const fall = 1 - smoothstep(T_ACT4 + 0.34, T_ACT4 + 1.44, elapsed);
        nextBloom = Number((rise * fall * 0.88).toFixed(2));
      }
      if (Math.abs(nextBloom - lastBloom) >= 0.02) {
        lastBloom = nextBloom;
        setClimaxBloom(nextBloom);
      }

      const mIn = smoothstep(T_ACT2 + 0.2, T_ACT2 + 0.68, elapsed);
      const mOut = 1 - smoothstep(T_ACT3 - 0.24, T_ACT3 + 0.2, elapsed);
      const nextMarg = Number((mIn * mOut).toFixed(2));
      if (Math.abs(nextMarg - lastMarginalia) >= 0.02) {
        lastMarginalia = nextMarg;
        setAct2MarginaliaAlpha(nextMarg);
      }

      // ===== 4. CONTINUOUS HIGH-DPI CANVAS COMPOSITION =====
      ctx.clearRect(0, 0, w, h);

      // Cathedral candlelight & floating nave incense dust during Acts 1–3
      const naveAlpha =
        smoothstep(T_ACT1 - 0.14, T_ACT1 + 0.24, elapsed) *
        (1 - smoothstep(T_ACT4 - 0.12, T_ACT4 + 0.32, elapsed));
      if (naveAlpha > 0.01) {
        drawCathedralVaultGlow(ctx, w, h, cx, elapsed, naveAlpha);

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
          const tw = 0.56 + 0.44 * Math.sin(elapsed * 2.2 + d.phase);
          ctx.fillStyle = `rgba(250, 236, 198, ${(d.alpha * tw * naveAlpha).toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(d.x, d.y, d.size, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      // Decay pipe energies smoothly via dt, then inject exact voice-synced excitation
      const pipeDecay = Math.exp(-dt * 4.2);
      for (let i = 0; i < pipeEnergies.length; i++) {
        pipeEnergies[i] *= pipeDecay;
      }

      // Compute exact contrapuntal pipe excitation from active Act 2 & Act 3 notes!
      if (elapsed >= T_ACT2 && elapsed <= T_ACT4 + 0.2) {
        const act2Elapsed = elapsed - T_ACT2;
        if (elapsed < T_ACT3 + 0.3) {
          for (const voice of ACT2_VOICES) {
            for (const note of voice.notes) {
              const since = act2Elapsed - note.offset;
              if (since >= 0 && since < 0.48) {
                const env = Math.exp(-since * 4.5);
                for (const pi of note.pipeIndices) {
                  pipeEnergies[pi] = Math.max(pipeEnergies[pi], env);
                }
              }
            }
          }
        }
        // Act 3 grand ascending contrapuntal pipe-organ cascade (matches 8 notes at i * 0.13s)
        if (elapsed >= T_ACT3) {
          const act3Elapsed = elapsed - T_ACT3;
          for (let step = 0; step < 8; step++) {
            const since = act3Elapsed - step * 0.13;
            if (since >= 0 && since < 0.52) {
              const env = Math.exp(-since * 3.8);
              const leftIdx = Math.min(17, Math.round((step / 7) * 17));
              const rightIdx = 34 - leftIdx;
              pipeEnergies[leftIdx] = Math.max(pipeEnergies[leftIdx], env);
              pipeEnergies[rightIdx] = Math.max(pipeEnergies[rightIdx], env);
              if (leftIdx + 1 < 35) pipeEnergies[leftIdx + 1] = Math.max(pipeEnergies[leftIdx + 1], env * 0.65);
              if (rightIdx - 1 >= 0) pipeEnergies[rightIdx - 1] = Math.max(pipeEnergies[rightIdx - 1], env * 0.65);
            }
          }
        }
      }

      const staffMargin = w < 540 ? 26 : Math.max(52, (w - 760) * 0.5);
      const staffLeft = staffMargin;
      const staffRight = w - staffMargin;

      // --- ACT 1: SOLO VOICE SUBJECT (B♭ — A — C — B♮) ON 5-LINE GOLDEN MUSIC STAFF ---
      if (elapsed >= T_ACT1 - 0.14 && elapsed <= T_ACT2 + 0.44) {
        const a1In = smoothstep(T_ACT1 - 0.12, T_ACT1 + 0.18, elapsed);
        const a1Out = 1 - smoothstep(T_ACT2 - 0.04, T_ACT2 + 0.38, elapsed);
        const act1Alpha = a1In * a1Out;
        const act1Elapsed = Math.max(0, elapsed - T_ACT1);
        const staffDraw = smoothstep(0.0, 0.34, act1Elapsed / (T_ACT2 - T_ACT1));
        const lineGap = Math.min(13, Math.max(8.5, unit * 0.0185));

        drawPolyphonicStaff(
          ctx,
          staffLeft,
          staffRight,
          cy,
          lineGap,
          staffDraw,
          act1Elapsed,
          ACT1_BACH_SUBJECT,
          '255, 244, 206',
          '242, 206, 126',
          null,
          true,
          true,
          act1Alpha
        );
      }

      // --- ACT 2: MONUMENTAL CATHEDRAL PIPE ORGAN RISING BEHIND 4-VOICE POLYPHONIC FUGUE STAVES ---
      if (elapsed >= T_ACT2 - 0.16 && elapsed <= T_ACT3 + 0.72) {
        const a2In = smoothstep(T_ACT2 - 0.14, T_ACT2 + 0.24, elapsed);
        const organOut = 1 - smoothstep(T_ACT3 + 0.28, T_ACT3 + 0.72, elapsed);
        const organAlpha = a2In * organOut;
        const stavesOut = 1 - smoothstep(T_ACT3 - 0.12, T_ACT3 + 0.28, elapsed);
        const stavesAlpha = a2In * stavesOut;

        const act2Elapsed = Math.max(0, elapsed - T_ACT2);
        const tAct2 = clamp01(act2Elapsed / (T_ACT3 - T_ACT2));
        const organRise = smoothstep(0.0, 0.62, tAct2);
        const organGather = smoothstep(T_ACT3 - 0.1, T_ACT3 + 0.65, elapsed);

        // 2A. Monumental 35-Pipe Baroque Cathedral Pipe Organ rising into the dark vault!
        drawCathedralPipeOrgan(
          ctx,
          w,
          h,
          cx,
          cy,
          organRise,
          pipeEnergies,
          organGather,
          organAlpha * 0.92
        );

        // 2B. 4 Independent Polyphonic Music Staves (Soprano, Alto, Tenor, Bass) weaving counterpoint lace!
        if (stavesAlpha > 0.01) {
          const polyLineGap = Math.min(9.5, Math.max(6.2, unit * 0.0135));
          const polyStaffLeft = Math.max(staffLeft, w < 540 ? 32 : w * 0.12);
          const polyStaffRight = w - polyStaffLeft;

          for (let vIdx = 0; vIdx < ACT2_VOICES.length; vIdx++) {
            const voice = ACT2_VOICES[vIdx];
            const voiceStagger = smoothstep(vIdx * 0.06, 0.34 + vIdx * 0.08, tAct2);
            const staffY = cy + voice.staffYOffset * Math.min(h * 0.78, 560);

            drawPolyphonicStaff(
              ctx,
              polyStaffLeft,
              polyStaffRight,
              staffY,
              polyLineGap,
              voiceStagger,
              act2Elapsed,
              voice.notes,
              voice.colorRgb,
              voice.ribbonRgb,
              voice.id,
              vIdx === 0 || vIdx === 2,
              false,
              stavesAlpha * voiceStagger
            );
          }

          // Vertical harmonic counterpoint lace arcs bridging simultaneous sounding voices!
          const laceAlpha = smoothstep(0.24, 0.68, tAct2) * stavesAlpha;
          if (laceAlpha > 0.01) {
            ctx.save();
            ctx.globalCompositeOperation = 'lighter';
            const span = polyStaffRight - polyStaffLeft;
            const bridgeXs = [0.22, 0.4, 0.58, 0.76];
            const topY = cy + ACT2_VOICES[0].staffYOffset * Math.min(h * 0.78, 560);
            const botY = cy + ACT2_VOICES[3].staffYOffset * Math.min(h * 0.78, 560);

            for (let b = 0; b < bridgeXs.length; b++) {
              const bx = polyStaffLeft + span * bridgeXs[b];
              const sway = Math.sin(elapsed * 4.2 + b * 1.4) * 18;
              ctx.strokeStyle = `rgba(246, 224, 162, ${(0.22 * laceAlpha).toFixed(3)})`;
              ctx.lineWidth = 0.9;
              ctx.beginPath();
              ctx.moveTo(bx, topY);
              ctx.bezierCurveTo(bx + sway, lerp(topY, botY, 0.35), bx - sway, lerp(topY, botY, 0.65), bx, botY);
              ctx.stroke();
            }
            ctx.restore();
          }
        }
      }

      // --- ACT 3: ARCHITECTURE OF SOUND CONVERGENCE INTO PEWTER-SILVER & BAROQUE GOLD CARD FRAME ---
      if (elapsed >= T_ACT3 - 0.14 && elapsed <= T_CARD_EMERGE + 0.24) {
        const a3In = smoothstep(T_ACT3 - 0.12, T_ACT3 + 0.22, elapsed);
        const a3Out = 1 - smoothstep(T_ACT4 - 0.04, T_CARD_EMERGE + 0.18, elapsed);
        const act3Alpha = a3In * a3Out;
        const act3Progress = clamp01((elapsed - T_ACT3) / (T_ACT4 - T_ACT3));
        const convergeProgress = smoothstep(T_ACT4 - 0.72, T_ACT4, elapsed);

        drawArchitectureOfSoundConvergence(
          ctx,
          w,
          cx,
          cy,
          act3Progress,
          convergeProgress,
          act3Alpha
        );
      }

      // --- ACT 4 & TRIUMPH: GOLDEN ACOUSTIC DUST & MINIATURE HARMONIC MOTES SETTLING ---
      let motesStillAlive = false;
      if (elapsed >= T_ACT4 && motesRef.current.length > 0) {
        const alive: AcousticMote[] = [];
        const drag = Math.exp(-dt * 2.5);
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
          if (m.kind === 'note') {
            ctx.save();
            ctx.translate(m.x, m.y);
            ctx.rotate(m.rot * 0.25);
            ctx.globalAlpha = alpha;
            ctx.fillStyle = m.color;
            ctx.strokeStyle = m.color;
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.ellipse(0, 0, m.size * 0.72, m.size * 0.5, -0.3, 0, Math.PI * 2);
            ctx.fill();
            ctx.beginPath();
            ctx.moveTo(m.size * 0.62, 0);
            ctx.lineTo(m.size * 0.62, -m.size * 2.1);
            ctx.stroke();
            ctx.restore();
          } else if (m.kind === 'dust') {
            ctx.save();
            ctx.globalAlpha = alpha * 0.85;
            ctx.fillStyle = m.color;
            ctx.beginPath();
            ctx.arc(m.x, m.y, m.size * 0.52, 0, Math.PI * 2);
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
      data-testid="bach-reveal-stage"
      data-reveal-beat={beat}
      data-cinematic-raf={cinematicRafActive ? 'true' : 'false'}
      className={
        isFullCinemaDark
          ? 'fixed inset-0 z-50 pt-16 light-museum-table overflow-hidden flex flex-col items-center justify-center'
          : 'relative flex-1 w-full min-h-[calc(100vh-4rem)] overflow-hidden flex flex-col items-center justify-center'
      }
    >
      {/* ================= CANDLELIT LEIPZIG CATHEDRAL EBONY #0c090a -> GILDED IVORY-EBONY HALL DAWN ================= */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          opacity: darknessLevel,
          background:
            dawnRadius > 0.01
              ? `radial-gradient(circle at 50% 48%, rgba(252, 246, 228, 0) ${(dawnRadius * 48).toFixed(1)}%, rgba(22, 17, 16, 0.92) ${(dawnRadius * 74 + 18).toFixed(1)}%, #0c090a 100%)`
              : 'radial-gradient(ellipse 74% 64% at 50% 46%, #1c1514 0%, #120d0d 48%, #0c090a 100%)',
        }}
      />

      {/* Quiet Warm Leipzig Gilded Ivory-Ebony Gallery Halo behind settled card */}
      <div
        className="absolute inset-0 pointer-events-none transition-opacity duration-700"
        style={{
          opacity: cardVisible ? (beat === 'triumph' ? 0.56 : 0.86) : 0,
          background:
            'radial-gradient(circle 470px at 50% 48%, rgba(255, 249, 232, 0.8) 0%, rgba(226, 198, 134, 0.22) 44%, rgba(164, 152, 132, 0.12) 66%, transparent 82%)',
        }}
      />

      {/* Back-Stage Candlelit Ivory & Organ-Gold Climax Bloom (behind card so portrait stays crisp) */}
      {climaxBloom > 0.01 && (
        <div
          className="absolute inset-0 pointer-events-none z-10"
          style={{
            opacity: climaxBloom,
            background:
              'radial-gradient(circle 540px at 50% 48%, rgba(255, 252, 240, 0.96) 0%, rgba(242, 214, 146, 0.52) 42%, rgba(208, 206, 212, 0.22) 72%, transparent 100%)',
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

        {/* PHASE 0: PHYSICAL CARD EXTRACTION & BAROQUE PEWTER-GOLD UR BREACH */}
        {showExtractionCard && !reducedMotion && (
          <UrExtractionOverlay
            pack={pack}
            totalCards={totalCards}
            runId={runId}
            isBreached={isBreached}
            breachAccentHex="#f2dfa8"
            breachGlowRgba="rgba(222, 192, 120, 0.58)"
            breachLabel="✦ 检测到巴洛克复调共鸣 · UR 档案苏醒"
          />
        )}

        {/* ACT 2 BAROQUE SCORE MARGINALIA OVERLAY */}
        {act2MarginaliaAlpha > 0.01 && (
          <div
            className="absolute inset-0 pointer-events-none z-20 flex items-center justify-center"
            style={{ opacity: act2MarginaliaAlpha }}
            aria-hidden="true"
          >
            <div className="relative w-full max-w-4xl h-[440px] px-6">
              <div className="hidden sm:block absolute top-8 left-6 sm:left-10">
                <div className="font-mono-archival text-[11px] sm:text-xs tracking-[0.22em] text-[#faf0cf]/88">
                  BWV 1080 · DIE KUNST DER FUGE
                </div>
                <div className="font-editorial italic text-xs sm:text-sm tracking-[0.14em] text-[#d6dae2]/80 mt-1">
                  Contrapunctus XIV · 4 Voices
                </div>
              </div>

              <div className="absolute top-8 right-6 sm:right-10 text-right">
                <div className="font-mono-archival text-sm sm:text-lg tracking-[0.18em] text-[#fff6da]/92">
                  B♭ — A — C — B♮
                </div>
                <div className="font-editorial italic text-xs sm:text-sm tracking-[0.16em] text-[#e8cf94]/82 mt-1">
                  SOLI DEO GLORIA
                </div>
              </div>

              <div className="hidden sm:block absolute bottom-14 left-10">
                <div className="font-mono-archival text-xs tracking-[0.2em] text-[#d8dce4]/78">
                  THOMASKIRCHE · LEIPZIG · MDCCL
                </div>
              </div>

              <div className="hidden sm:block absolute bottom-14 right-10 text-right">
                <div className="font-editorial italic text-xs tracking-[0.18em] text-[#ebd59e]/80">
                  S.D.G. · DAS WOHLTEMPERIERTE KLAVIER
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ACT 4 & QUIET MUSEUM APPRECIATION: WEIGHTED 3D BACH UR CARD */}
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
            epigraph="“音符如磐石砌筑圣殿，复调在时间的永恒中回响。”"
            inspectionHint="拖动倾斜细赏圣托马斯乌木锡金倒角与倾角显现的四声部赋格手稿及镜像 JSB 徽章 · 点击或横滑翻看背面档案"
            themeAccentColor="#785928"
            onViewAllResults={onViewAllResults}
            onDrawAgain={onDrawAgain}
          />
        )}
      </div>

      {/* ================= EDITORIAL SUBTITLE LAYER ================= */}
      {epigraphMode === 'subject' && !cardVisible && (
        <div
          data-testid="bach-act-subtitle"
          className="absolute bottom-12 sm:bottom-16 inset-x-4 z-30 flex flex-col items-center text-center pointer-events-none"
        >
          <p className="font-editorial italic text-base sm:text-xl tracking-[0.22em] text-[#faf0cf]/92 drop-shadow-[0_2px_16px_rgba(12,9,10,0.92)] transition-opacity duration-700">
            “由四个音符起笔，四重声部交织成巍峨的声音圣殿……”
          </p>
        </div>
      )}

      {epigraphMode === 'cathedral' && !headerVisible && (
        <div
          data-testid="bach-dawn-epigraph"
          className="absolute bottom-12 sm:bottom-16 inset-x-4 z-30 flex flex-col items-center text-center pointer-events-none"
        >
          <p className="ur-banner-reveal font-editorial italic text-base sm:text-xl tracking-[0.2em] text-[#6b4f22] drop-shadow-[0_2px_18px_rgba(255,250,234,0.96)]">
            “音符如磐石砌筑圣殿，复调在时间的永恒中回响。”
          </p>
        </div>
      )}

      {/* ================= SKIP CINEMATIC BUTTON ================= */}
      {showSkip && <UrSkipButton darknessLevel={darknessLevel} onSkip={jumpToQuietTriumph} />}
    </div>
  );
};
