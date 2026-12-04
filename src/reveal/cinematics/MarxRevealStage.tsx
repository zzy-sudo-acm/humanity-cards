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

type MarxBeat = 'extract' | 'breach' | 'act1' | 'act2' | 'act3' | 'act4' | 'triumph';

// Seamless 4-Act wall-clock timeline (~7.95s total, synchronized with urSoundThemes['marx'])
const T_BREACH = 0.76;
const T_ACT1 = 1.42; // 蒸汽与铁炉：铸铁咬合齿轮 + 蒸汽连杆 + 炉火火星
const T_ACT2 = 2.95; // 历史的洪流：历史断层裂解 + 版画辩证浪潮 + 对立螺旋跃升为辩证双螺旋
const T_ACT3 = 4.70; // 重构时代：构成主义钢梁、制图斜线与熔金弧线锻铸为卡框
const T_ACT4 = 6.20; // 改变世界：钢银绯红与晨曦宣纸破晓展开 + 铭文先现
const T_CARD_EMERGE = 6.40; // 3D 马克思 UR 卡牌庄严浮现
const T_HEADER_REVEAL = 7.12; // 博物馆标题栏柔和浮现
const T_TRIUMPH = 7.95; // 火星冷却沉寂，停止 rAF，进入静谧鉴赏

// Exact rhythmic beats locked to urSoundThemes['marx']
const ACT1_PISTON_BEATS = [0.15, 0.5, 0.85, 1.2];
const ACT2_MARCH_BEATS = [0.05, 0.3, 0.55, 0.78, 1.0, 1.2, 1.4];

interface ForgeEmber {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  phase: number;
  temp: number; // 0..1 glow warmth
}

interface CoolingSpark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  life: number;
  maxLife: number;
}

function seedForgeEmbers(w: number, h: number, count: number): ForgeEmber[] {
  const out: ForgeEmber[] = [];
  for (let i = 0; i < count; i++) {
    out.push({
      x: Math.random() * w,
      y: h * (0.25 + Math.random() * 0.85),
      vx: (Math.random() - 0.5) * 26,
      vy: -(28 + Math.random() * 56),
      size: 1.1 + Math.random() * 2.2,
      phase: Math.random() * Math.PI * 2,
      temp: 0.4 + Math.random() * 0.6,
    });
  }
  return out;
}

function spawnCoolingSparks(cx: number, cy: number, w: number, h: number): CoolingSpark[] {
  const out: CoolingSpark[] = [];
  const spread = Math.min(w, h) * 0.38;
  for (let i = 0; i < 34; i++) {
    const ang = (i / 34) * Math.PI * 2 + (Math.random() - 0.5) * 0.3;
    const dist = 42 + Math.random() * spread * 0.65;
    const speed = 34 + Math.random() * 62;
    out.push({
      x: cx + Math.cos(ang) * dist,
      y: cy + Math.sin(ang) * dist * 0.82,
      vx: Math.cos(ang) * speed,
      vy: Math.sin(ang) * speed - 18,
      size: 1.5 + Math.random() * 2.3,
      life: 0,
      maxLife: 1.55 + Math.random() * 1.1,
    });
  }
  return out;
}

/** Draw a precision-machined Victorian cast-iron gear with involute teeth, spokes & metallic rivets */
function drawFoundryGear(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  teeth: number,
  outerR: number,
  rootR: number,
  angle: number,
  spokes: number,
  accent: 'steel' | 'copper',
  heatPulse: number,
  alpha: number
): void {
  if (alpha <= 0.01) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.globalAlpha = alpha;

  const step = (Math.PI * 2) / teeth;
  ctx.beginPath();
  for (let i = 0; i < teeth; i++) {
    const a0 = i * step;
    const a1 = a0 + step * 0.16;
    const a2 = a0 + step * 0.33;
    const a3 = a0 + step * 0.63;
    const a4 = a0 + step * 0.8;
    const pts: [number, number][] = [
      [Math.cos(a0) * rootR, Math.sin(a0) * rootR],
      [Math.cos(a1) * rootR, Math.sin(a1) * rootR],
      [Math.cos(a2) * outerR, Math.sin(a2) * outerR],
      [Math.cos(a3) * outerR, Math.sin(a3) * outerR],
      [Math.cos(a4) * rootR, Math.sin(a4) * rootR],
    ];
    for (let k = 0; k < pts.length; k++) {
      if (i === 0 && k === 0) ctx.moveTo(pts[k][0], pts[k][1]);
      else ctx.lineTo(pts[k][0], pts[k][1]);
    }
  }
  ctx.closePath();

  // Cast-iron rim gradient with furnace rim highlight
  const rimGrad = ctx.createLinearGradient(-outerR, -outerR, outerR, outerR);
  if (accent === 'copper') {
    rimGrad.addColorStop(0, '#5a322c');
    rimGrad.addColorStop(0.35, '#8f4739');
    rimGrad.addColorStop(0.65, '#352224');
    rimGrad.addColorStop(1, '#1a151b');
  } else {
    rimGrad.addColorStop(0, '#4f5564');
    rimGrad.addColorStop(0.36, '#757d8f');
    rimGrad.addColorStop(0.66, '#2e313d');
    rimGrad.addColorStop(1, '#14161e');
  }
  ctx.fillStyle = rimGrad;
  ctx.fill();

  ctx.strokeStyle =
    accent === 'copper'
      ? `rgba(242, 168, 118, ${(0.58 + heatPulse * 0.38).toFixed(3)})`
      : `rgba(206, 214, 228, ${(0.52 + heatPulse * 0.34).toFixed(3)})`;
  ctx.lineWidth = 1.4;
  ctx.stroke();

  // Hollow inner flywheel cavity (darkened recessed circle)
  const innerRimR = rootR * 0.78;
  const hubR = rootR * 0.28;
  ctx.beginPath();
  ctx.arc(0, 0, innerRimR, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(11, 12, 17, 0.84)';
  ctx.fill();
  ctx.strokeStyle = `rgba(232, 172, 124, ${(0.35 + heatPulse * 0.35).toFixed(3)})`;
  ctx.lineWidth = 1.1;
  ctx.stroke();

  // Heavy machined spokes
  ctx.strokeStyle = accent === 'copper' ? '#7a3f34' : '#586070';
  ctx.lineWidth = Math.max(4.5, rootR * 0.14);
  for (let s = 0; s < spokes; s++) {
    const sa = (s / spokes) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(Math.cos(sa) * hubR, Math.sin(sa) * hubR);
    ctx.lineTo(Math.cos(sa) * innerRimR, Math.sin(sa) * innerRimR);
    ctx.stroke();

    // Fine metallic ridge highlight down each spoke
    ctx.strokeStyle = 'rgba(238, 226, 206, 0.32)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(Math.cos(sa) * hubR, Math.sin(sa) * hubR);
    ctx.lineTo(Math.cos(sa) * innerRimR, Math.sin(sa) * innerRimR);
    ctx.stroke();
    ctx.strokeStyle = accent === 'copper' ? '#7a3f34' : '#586070';
    ctx.lineWidth = Math.max(4.5, rootR * 0.14);
  }

  // Rim rivets around gear web
  const rivetRingR = (rootR + innerRimR) * 0.5;
  ctx.fillStyle = `rgba(244, 206, 158, ${(0.55 + heatPulse * 0.35).toFixed(3)})`;
  for (let r = 0; r < spokes * 2; r++) {
    const ra = (r / (spokes * 2)) * Math.PI * 2;
    ctx.beginPath();
    ctx.arc(Math.cos(ra) * rivetRingR, Math.sin(ra) * rivetRingR, Math.max(1.4, rootR * 0.032), 0, Math.PI * 2);
    ctx.fill();
  }

  // Central machined axle hub & bolt
  ctx.beginPath();
  ctx.arc(0, 0, hubR, 0, Math.PI * 2);
  ctx.fillStyle = '#252833';
  ctx.fill();
  ctx.strokeStyle = '#e8c498';
  ctx.lineWidth = 1.4;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(0, 0, hubR * 0.42, 0, Math.PI * 2);
  ctx.fillStyle = `rgba(245, 210, 158, ${(0.72 + heatPulse * 0.28).toFixed(3)})`;
  ctx.fill();

  ctx.restore();
}

/**
 * ACT 1 — 蒸汽与铁炉:
 * Victorian cast-iron foundry twilight with blueprint drafting grid, warm amber furnace glow,
 * 3 precision true-meshing cast-iron gears, reciprocating steam-engine crank linkage, and embers.
 */
function drawAct1FoundryScene(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  cx: number,
  cy: number,
  act1Time: number,
  act1Progress: number,
  alpha: number
): { heatPulse: number } {
  if (alpha <= 0.01) return { heatPulse: 0 };
  const unit = Math.min(w, h);

  // Sum mechanical pulse energy from the 4 rhythmic foundry beats
  let heatPulse = 0;
  let torqueBoost = 0;
  for (let i = 0; i < ACT1_PISTON_BEATS.length; i++) {
    const age = act1Time - ACT1_PISTON_BEATS[i];
    if (age >= 0) {
      if (age < 0.35) {
        heatPulse = Math.max(heatPulse, Math.exp(-age * 9.5));
      }
      torqueBoost += easeOutCubic(clamp01(age / 0.28)) * 0.22;
    }
  }

  ctx.save();
  ctx.globalAlpha = alpha;

  // 1. Thin architectural engineering blueprint grid
  const gridStep = Math.max(32, Math.round(unit * 0.065));
  ctx.strokeStyle = 'rgba(176, 186, 208, 0.065)';
  ctx.lineWidth = 0.8;
  ctx.beginPath();
  for (let gx = cx % gridStep; gx < w; gx += gridStep) {
    ctx.moveTo(gx, 0);
    ctx.lineTo(gx, h);
  }
  for (let gy = cy % gridStep; gy < h; gy += gridStep) {
    ctx.moveTo(0, gy);
    ctx.lineTo(w, gy);
  }
  ctx.stroke();

  // 2. Warm foundry blast-furnace ambient under-glow
  const furnaceGlow = ctx.createRadialGradient(
    cx - unit * 0.08,
    h * 0.86,
    18,
    cx,
    h * 0.72,
    unit * 0.78
  );
  furnaceGlow.addColorStop(0, `rgba(232, 114, 52, ${(0.34 + heatPulse * 0.22).toFixed(3)})`);
  furnaceGlow.addColorStop(0.42, `rgba(172, 52, 38, ${(0.18 + heatPulse * 0.1).toFixed(3)})`);
  furnaceGlow.addColorStop(1, 'rgba(12, 13, 18, 0)');
  ctx.fillStyle = furnaceGlow;
  ctx.fillRect(0, 0, w, h);

  // 3. True-meshing Victorian cast-iron gear train
  const reveal = easeOutCubic(clamp01((act1Progress + 0.08) / 0.38));
  const pitch1 = Math.min(104, Math.max(62, unit * 0.17));
  const teeth1 = 16;
  const teeth2 = 12;
  const teeth3 = 10;
  const pitch2 = pitch1 * (teeth2 / teeth1);
  const pitch3 = pitch1 * (teeth3 / teeth1);
  const toothDepth = pitch1 * 0.13;

  const g1x = cx - pitch1 * 0.74;
  const g1y = cy + pitch1 * 0.08;

  // Meshing gear 2 placed at exact pitch-circle tangent angle -34 deg
  const ang12 = -0.6;
  const dist12 = pitch1 + pitch2 + 1.5;
  const g2x = g1x + Math.cos(ang12) * dist12;
  const g2y = g1y + Math.sin(ang12) * dist12;

  // Meshing pinion gear 3 placed at exact pitch-circle tangent angle +38 deg
  const ang13 = 0.66;
  const dist13 = pitch1 + pitch3 + 1.5;
  const g3x = g1x + Math.cos(ang13) * dist13;
  const g3y = g1y + Math.sin(ang13) * dist13;

  const mainAngle = act1Time * 0.68 + torqueBoost;
  const gear2Angle = -mainAngle * (teeth1 / teeth2) + Math.PI / teeth2 + 0.12;
  const gear3Angle = -mainAngle * (teeth1 / teeth3) + Math.PI / teeth3 - 0.08;

  drawFoundryGear(
    ctx,
    g2x,
    g2y,
    teeth2,
    pitch2 + toothDepth * 0.55,
    pitch2 - toothDepth * 0.55,
    gear2Angle,
    5,
    'copper',
    heatPulse,
    alpha * reveal * 0.92
  );
  drawFoundryGear(
    ctx,
    g3x,
    g3y,
    teeth3,
    pitch3 + toothDepth * 0.52,
    pitch3 - toothDepth * 0.52,
    gear3Angle,
    4,
    'steel',
    heatPulse,
    alpha * reveal * 0.88
  );
  drawFoundryGear(
    ctx,
    g1x,
    g1y,
    teeth1,
    pitch1 + toothDepth * 0.58,
    pitch1 - toothDepth * 0.58,
    mainAngle,
    6,
    'steel',
    heatPulse,
    alpha * reveal
  );

  // 4. Reciprocating Steam-Engine Crank & Horizontal Piston Rod Linkage
  const crankR = pitch1 * 0.54;
  const crankX = g1x + Math.cos(mainAngle) * crankR;
  const crankY = g1y + Math.sin(mainAngle) * crankR;
  const rodLen = Math.min(w * 0.34, pitch1 * 2.55);
  const dy = crankY - g1y;
  const dxRod = Math.sqrt(Math.max(16, rodLen * rodLen - dy * dy));
  const pistonX = crankX + dxRod;
  const pistonY = g1y;

  ctx.save();
  ctx.globalAlpha = alpha * reveal;

  // Guideway rails for reciprocating crosshead
  const railLeft = g1x + rodLen - crankR - 14;
  const railRight = g1x + rodLen + crankR + 36;
  ctx.strokeStyle = 'rgba(182, 192, 212, 0.38)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(railLeft, pistonY - 14);
  ctx.lineTo(railRight, pistonY - 14);
  ctx.moveTo(railLeft, pistonY + 14);
  ctx.lineTo(railRight, pistonY + 14);
  ctx.stroke();

  // Cast-iron steam cylinder chamber housing on right
  ctx.fillStyle = 'rgba(34, 37, 48, 0.86)';
  ctx.strokeStyle = `rgba(232, 168, 122, ${(0.54 + heatPulse * 0.38).toFixed(3)})`;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(railRight - 8, pistonY - 26, 48, 52, 4);
  ctx.fill();
  ctx.stroke();

  // Steam vent puff on rhythmic piston strikes
  if (heatPulse > 0.04) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const steamG = ctx.createRadialGradient(
      railRight + 16,
      pistonY - 28 - (1 - heatPulse) * 26,
      4,
      railRight + 16,
      pistonY - 38 - (1 - heatPulse) * 28,
      54
    );
    steamG.addColorStop(0, `rgba(255, 224, 186, ${(0.34 * heatPulse).toFixed(3)})`);
    steamG.addColorStop(0.55, `rgba(208, 216, 232, ${(0.16 * heatPulse).toFixed(3)})`);
    steamG.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = steamG;
    ctx.beginPath();
    ctx.arc(railRight + 16, pistonY - 36 - (1 - heatPulse) * 24, 54, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Heavy machined connecting rod (flywheel crankpin -> crosshead block)
  ctx.strokeStyle = '#252833';
  ctx.lineWidth = 9;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(crankX, crankY);
  ctx.lineTo(pistonX, pistonY);
  ctx.stroke();

  const rodGrad = ctx.createLinearGradient(crankX, crankY, pistonX, pistonY);
  rodGrad.addColorStop(0, '#f0c492');
  rodGrad.addColorStop(0.5, '#c2cbdc');
  rodGrad.addColorStop(1, '#e89668');
  ctx.strokeStyle = rodGrad;
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.moveTo(crankX, crankY);
  ctx.lineTo(pistonX, pistonY);
  ctx.stroke();

  // Crosshead slider block & piston shaft entering cylinder
  ctx.strokeStyle = '#d4dce8';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(pistonX, pistonY);
  ctx.lineTo(railRight + 8, pistonY);
  ctx.stroke();

  ctx.fillStyle = '#2c303d';
  ctx.strokeStyle = '#f2caa0';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.roundRect(pistonX - 11, pistonY - 12, 22, 24, 3);
  ctx.fill();
  ctx.stroke();

  // Machined brass crankpin & crosshead bolts
  for (const [bx, by] of [
    [crankX, crankY],
    [pistonX, pistonY],
  ]) {
    ctx.beginPath();
    ctx.arc(bx, by, 5, 0, Math.PI * 2);
    ctx.fillStyle = '#1b1d26';
    ctx.fill();
    ctx.strokeStyle = '#ffe2ba';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }

  ctx.restore();
  ctx.restore();

  return { heatPulse };
}

/**
 * ACT 2 — 历史的洪流:
 * Geometric tectonic historical strata fracture apart -> monumental woodcut-inspired
 * Dialectical Wave of History rolls left-to-right in molten crimson, copper, steel & gold ->
 * opposing spiraling Thesis/Antithesis vectors collide at center & ascend into a 3D Dialectical Helix!
 */
function drawAct2DialecticalFlood(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  cx: number,
  cy: number,
  act2Time: number,
  act2Progress: number,
  alpha: number
): void {
  if (alpha <= 0.01) return;
  const unit = Math.min(w, h);

  // Rhythmic surge synced to the 7 accelerating historical march beats
  let marchPulse = 0;
  for (let i = 0; i < ACT2_MARCH_BEATS.length; i++) {
    const age = act2Time - ACT2_MARCH_BEATS[i];
    if (age >= 0 && age < 0.25) {
      marchPulse = Math.max(marchPulse, Math.exp(-age * 11));
    }
  }

  ctx.save();
  ctx.globalAlpha = alpha;

  // 1. Fracturing Geometric Historical Strata Plates (tectonic epochs parting horizontally)
  const fracture = easeOutCubic(clamp01(act2Progress / 0.58));
  const strataYs = [0.24, 0.42, 0.62, 0.78];
  const strataH = h * 0.085;

  for (let i = 0; i < strataYs.length; i++) {
    const sy = h * strataYs[i];
    const dir = i % 2 === 0 ? -1 : 1;
    const splitGap = fracture * (24 + i * 16);
    const faultX = cx + (i - 1.5) * w * 0.08;
    const plateAlpha = (1 - smoothstep(0.62, 1.0, act2Progress) * 0.55) * 0.52;

    ctx.save();
    ctx.globalAlpha = alpha * plateAlpha;

    // Left fractured epoch slab
    ctx.fillStyle = i % 2 === 0 ? '#181a24' : '#201a1e';
    ctx.beginPath();
    ctx.moveTo(0, sy);
    ctx.lineTo(faultX - splitGap + dir * 10, sy);
    ctx.lineTo(faultX - splitGap - dir * 14, sy + strataH);
    ctx.lineTo(0, sy + strataH);
    ctx.closePath();
    ctx.fill();

    // Right fractured epoch slab
    ctx.beginPath();
    ctx.moveTo(faultX + splitGap + dir * 10, sy);
    ctx.lineTo(w, sy);
    ctx.lineTo(w, sy + strataH);
    ctx.lineTo(faultX + splitGap - dir * 14, sy + strataH);
    ctx.closePath();
    ctx.fill();

    // Glowing molten-copper tectonic fault edges
    ctx.strokeStyle = `rgba(232, 128, 72, ${(0.55 + marchPulse * 0.35).toFixed(3)})`;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(faultX - splitGap + dir * 10, sy);
    ctx.lineTo(faultX - splitGap - dir * 14, sy + strataH);
    ctx.moveTo(faultX + splitGap + dir * 10, sy);
    ctx.lineTo(faultX + splitGap - dir * 14, sy + strataH);
    ctx.stroke();
    ctx.restore();
  }

  // 2. Monumental Woodcut-Inspired Dialectical Wave of History (surging left-to-right!)
  const waveReveal = smoothstep(0.04, 0.32, act2Progress);
  const waveSpanX = w * (0.28 + 0.82 * easeOutCubic(clamp01(act2Progress * 1.45)));
  const waveFlow = act2Time * (4.2 + act2Progress * 2.6);

  const ribbons: ReadonlyArray<{
    yOff: number;
    amp: number;
    freq: number;
    thick: number;
    fillTop: string;
    fillBot: string;
    stroke: string;
    woodcut: boolean;
  }> = [
    {
      yOff: 44,
      amp: 28,
      freq: 0.0085,
      thick: 36,
      fillTop: 'rgba(196, 52, 42, 0.42)',
      fillBot: 'rgba(48, 16, 18, 0.14)',
      stroke: 'rgba(242, 122, 92, 0.72)',
      woodcut: true,
    },
    {
      yOff: 16,
      amp: 34,
      freq: 0.0105,
      thick: 28,
      fillTop: 'rgba(232, 138, 74, 0.46)',
      fillBot: 'rgba(92, 36, 22, 0.14)',
      stroke: 'rgba(252, 206, 146, 0.82)',
      woodcut: true,
    },
    {
      yOff: -12,
      amp: 26,
      freq: 0.012,
      thick: 20,
      fillTop: 'rgba(186, 198, 218, 0.38)',
      fillBot: 'rgba(32, 36, 48, 0.12)',
      stroke: 'rgba(232, 240, 252, 0.78)',
      woodcut: false,
    },
    {
      yOff: -36,
      amp: 22,
      freq: 0.0095,
      thick: 14,
      fillTop: 'rgba(244, 218, 164, 0.36)',
      fillBot: 'rgba(116, 74, 34, 0.08)',
      stroke: 'rgba(255, 240, 202, 0.84)',
      woodcut: false,
    },
  ];

  if (waveReveal > 0.01) {
    for (let r = 0; r < ribbons.length; r++) {
      const rb = ribbons[r];
      const stepX = 16;
      const topPts: [number, number][] = [];
      const botPts: [number, number][] = [];

      for (let x = -16; x <= Math.min(w + 16, waveSpanX); x += stepX) {
        const nx = x / Math.max(1, w);
        const swell = (0.72 + 0.45 * Math.sin(nx * Math.PI)) * (1 + marchPulse * 0.16);
        const harmonic =
          Math.sin(x * rb.freq - waveFlow + r * 1.15) * rb.amp * swell +
          Math.sin(x * rb.freq * 2.1 - waveFlow * 1.45 + r) * (rb.amp * 0.28);
        const yTop = cy + rb.yOff + harmonic;
        const localThick = rb.thick * (0.7 + 0.45 * Math.sin(x * 0.007 - waveFlow * 0.6 + r));
        topPts.push([x, yTop]);
        botPts.push([x, yTop + localThick]);
      }

      if (topPts.length < 2) continue;

      ctx.save();
      ctx.globalAlpha = alpha * waveReveal;

      // Sculpted wave ribbon body
      ctx.beginPath();
      ctx.moveTo(topPts[0][0], topPts[0][1]);
      for (let k = 1; k < topPts.length; k++) {
        ctx.lineTo(topPts[k][0], topPts[k][1]);
      }
      for (let k = botPts.length - 1; k >= 0; k--) {
        ctx.lineTo(botPts[k][0], botPts[k][1]);
      }
      ctx.closePath();

      const wGrad = ctx.createLinearGradient(0, cy - 80, 0, cy + 95);
      wGrad.addColorStop(0, rb.fillTop);
      wGrad.addColorStop(1, rb.fillBot);
      ctx.fillStyle = wGrad;
      ctx.fill();

      // Crisp woodcut crest contour stroke
      ctx.strokeStyle = rb.stroke;
      ctx.lineWidth = r === 1 ? 1.8 : 1.25;
      ctx.beginPath();
      ctx.moveTo(topPts[0][0], topPts[0][1]);
      for (let k = 1; k < topPts.length; k++) {
        ctx.lineTo(topPts[k][0], topPts[k][1]);
      }
      ctx.stroke();

      // Woodcut-style parallel contour hatching strokes along wave body
      if (rb.woodcut) {
        ctx.strokeStyle = 'rgba(255, 232, 198, 0.28)';
        ctx.lineWidth = 0.75;
        ctx.beginPath();
        for (let k = 1; k < topPts.length - 1; k += 2) {
          const [tx, ty] = topPts[k];
          const [bx, by] = botPts[k];
          ctx.moveTo(tx + 3, ty + 3);
          ctx.lineTo(lerp(tx, bx, 0.55) - 5, lerp(ty, by, 0.55));
        }
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  // 3. Opposing Spiraling Force-Vectors Colliding at Center -> Ascending 3D Dialectical Helix
  const collideT = clamp01((act2Progress - 0.04) / 0.36);
  const helixReveal = smoothstep(0.32, 0.78, act2Progress);

  // Phase A: Thesis (steel-silver) & Antithesis (molten crimson-copper) spiraling inward to center
  if (collideT < 1.0 || helixReveal < 0.7) {
    const vecFade = 1 - smoothstep(0.42, 0.72, act2Progress);
    if (vecFade > 0.01) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = alpha * vecFade;

      const maxR = unit * 0.34;
      const curR = maxR * (1 - easeInOutSine(collideT));

      for (const side of [-1, 1]) {
        const baseAng = side === -1 ? Math.PI : 0;
        const color = side === -1 ? 'rgba(208, 222, 244, 0.9)' : 'rgba(236, 94, 72, 0.92)';
        ctx.strokeStyle = color;
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        const trailSteps = 32;
        for (let k = 0; k <= trailSteps; k++) {
          const kt = Math.max(0, collideT - (1 - k / trailSteps) * 0.28);
          const rr = maxR * (1 - easeInOutSine(kt));
          const ang = baseAng + kt * Math.PI * 2.15;
          const px = cx + Math.cos(ang) * rr * 1.18;
          const py = cy + Math.sin(ang) * rr * 0.62;
          if (k === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();

        // Luminous leading vector head
        const headAng = baseAng + collideT * Math.PI * 2.15;
        const hx = cx + Math.cos(headAng) * curR * 1.18;
        const hy = cy + Math.sin(headAng) * curR * 0.62;
        const hg = ctx.createRadialGradient(hx, hy, 1, hx, hy, 18);
        hg.addColorStop(0, '#fff9ec');
        hg.addColorStop(0.45, color);
        hg.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = hg;
        ctx.beginPath();
        ctx.arc(hx, hy, 18, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  // Controlled central collision flash ring right as Thesis & Antithesis unite (act2Progress ~0.35..0.62)
  if (act2Progress >= 0.34 && act2Progress <= 0.68) {
    const colAge = (act2Progress - 0.34) / 0.34;
    const colFade = (1 - colAge) * smoothstep(0, 0.12, colAge);
    const colR = 14 + easeOutCubic(colAge) * unit * 0.26;

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = alpha * colFade;
    const cg = ctx.createRadialGradient(cx, cy, 2, cx, cy, colR * 0.9);
    cg.addColorStop(0, 'rgba(255, 244, 214, 0.92)');
    cg.addColorStop(0.4, 'rgba(232, 108, 72, 0.45)');
    cg.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = cg;
    ctx.beginPath();
    ctx.arc(cx, cy, colR * 0.9, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = 'rgba(252, 216, 152, 0.85)';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(cx, cy, colR, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // Phase B: Ascending 3D-Projected Dialectical Double Helix (Synthesis rising from center)
  if (helixReveal > 0.01) {
    const helixH = Math.min(h * 0.56, 360) * easeOutCubic(helixReveal);
    const helixW = Math.min(w * 0.14, 72);
    const botY = cy + helixH * 0.48;
    const topY = cy - helixH * 0.52;
    const samples = 56;
    const spin = act2Time * 2.8;

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = alpha * helixReveal;

    // Central ascending historical axis arrow
    ctx.strokeStyle = 'rgba(246, 224, 178, 0.42)';
    ctx.lineWidth = 1.1;
    ctx.setLineDash([4, 5]);
    ctx.beginPath();
    ctx.moveTo(cx, botY + 14);
    ctx.lineTo(cx, topY - 14);
    ctx.stroke();
    ctx.setLineDash([]);

    // Upward synthesis apex chevron
    ctx.strokeStyle = 'rgba(255, 236, 194, 0.92)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx - 10, topY - 2);
    ctx.lineTo(cx, topY - 16);
    ctx.lineTo(cx + 10, topY - 2);
    ctx.stroke();

    // Horizontal synthesis rungs connecting the two opposing dialectical strands
    for (let k = 2; k < samples - 1; k += 5) {
      const t = k / samples;
      const y = lerp(botY, topY, t);
      const env = Math.sin(t * Math.PI * 0.92 + 0.12);
      const phase = t * Math.PI * 4.4 - spin;
      const x1 = cx + Math.sin(phase) * helixW * env;
      const x2 = cx + Math.sin(phase + Math.PI) * helixW * env;
      ctx.strokeStyle = 'rgba(245, 206, 146, 0.36)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x1, y);
      ctx.lineTo(x2, y);
      ctx.stroke();
    }

    // Two intertwined strands: Thesis (Cast-Steel Silver) & Antithesis (Molten Crimson-Copper)
    for (let strand = 0; strand < 2; strand++) {
      const phaseOff = strand === 0 ? 0 : Math.PI;
      for (let k = 0; k < samples; k++) {
        const t0 = k / samples;
        const t1 = (k + 1) / samples;
        const y0 = lerp(botY, topY, t0);
        const y1 = lerp(botY, topY, t1);
        const env0 = Math.sin(t0 * Math.PI * 0.92 + 0.12);
        const env1 = Math.sin(t1 * Math.PI * 0.92 + 0.12);
        const ph0 = t0 * Math.PI * 4.4 - spin + phaseOff;
        const ph1 = t1 * Math.PI * 4.4 - spin + phaseOff;
        const x0 = cx + Math.sin(ph0) * helixW * env0;
        const x1 = cx + Math.sin(ph1) * helixW * env1;
        const depth = 0.5 + 0.5 * Math.cos(ph0); // 1 in front, 0 behind

        ctx.strokeStyle =
          strand === 0
            ? `rgba(218, 228, 246, ${(0.3 + depth * 0.65).toFixed(3)})`
            : `rgba(238, 96, 72, ${(0.34 + depth * 0.64).toFixed(3)})`;
        ctx.lineWidth = 1.4 + depth * 2.1;
        ctx.beginPath();
        ctx.moveTo(x0, y0);
        ctx.lineTo(x1, y1);
        ctx.stroke();
      }
    }

    // Radiant ascending synthesis nodes where strands intersect
    for (let n = 0; n < 4; n++) {
      const nt = 0.18 + n * 0.22;
      const ny = lerp(botY, topY, nt);
      const ng = ctx.createRadialGradient(cx, ny, 0.5, cx, ny, 10);
      ng.addColorStop(0, 'rgba(255, 248, 224, 0.94)');
      ng.addColorStop(0.5, 'rgba(240, 174, 108, 0.45)');
      ng.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = ng;
      ctx.beginPath();
      ctx.arc(cx, ny, 10, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  ctx.restore();
}

/**
 * ACT 3 — 重构时代:
 * Bold Constructivist steel beams, architectural drafting diagonals, and glowing molten-ember arcs
 * forge sharply into the converging Marx UR card frame in cast-steel silver, crimson & molten gold.
 */
function drawAct3ConstructivistForge(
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
  const cardW = Math.min(340, w * 0.62);
  const cardH = cardW * 1.45;
  const rx = cx - cardW / 2;
  const ry = cy - cardH / 2;

  ctx.save();
  ctx.globalAlpha = alpha;

  // 1. Constructivist Diagonal Steel Beams & Crimson Structural Wedges sweeping cleanly inward
  const beamIn = easeOutCubic(clamp01(act3Progress / 0.52));
  const beamFade = 1 - smoothstep(0.68, 1.0, convergeProgress) * 0.55;

  ctx.save();
  ctx.globalAlpha = alpha * beamFade;

  // Bold diagonal constructivist crimson wedge piercing upper-left to lower-right (behind card silhouette)
  const diagShift = (1 - beamIn) * 120;
  ctx.fillStyle = 'rgba(188, 46, 38, 0.22)';
  ctx.beginPath();
  ctx.moveTo(rx - 140 - diagShift, ry - 40);
  ctx.lineTo(rx - 70 - diagShift, ry - 86);
  ctx.lineTo(rx + cardW + 130 + diagShift, ry + cardH + 22);
  ctx.lineTo(rx + cardW + 76 + diagShift, ry + cardH + 62);
  ctx.closePath();
  ctx.fill();

  // Crisp Constructivist Architectural Drafting Diagonals & Steel Beam Edges
  ctx.strokeStyle = 'rgba(216, 224, 238, 0.62)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(rx - 120 - diagShift, ry - 44);
  ctx.lineTo(rx + cardW + 120 + diagShift, ry + cardH + 44);
  ctx.moveTo(rx + cardW + 110 + diagShift, ry - 52);
  ctx.lineTo(rx - 110 - diagShift, ry + cardH + 52);
  ctx.stroke();

  // Horizontal forged steel I-beams framing top and bottom of emerging card
  const beamSlide = (1 - beamIn) * 90;
  for (const by of [ry - 16 - beamSlide * 0.4, ry + cardH + 16 + beamSlide * 0.4]) {
    const bGrad = ctx.createLinearGradient(rx - 90, by, rx + cardW + 90, by);
    bGrad.addColorStop(0, 'rgba(196, 204, 220, 0)');
    bGrad.addColorStop(0.25, 'rgba(210, 218, 232, 0.64)');
    bGrad.addColorStop(0.5, 'rgba(245, 200, 138, 0.88)');
    bGrad.addColorStop(0.75, 'rgba(210, 218, 232, 0.64)');
    bGrad.addColorStop(1, 'rgba(196, 204, 220, 0)');
    ctx.strokeStyle = bGrad;
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.moveTo(rx - 90, by);
    ctx.lineTo(rx + cardW + 90, by);
    ctx.stroke();
  }
  ctx.restore();

  // 2. Twin Glowing Molten-Ember Drafting Arcs converging around the forged chassis
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const arcR = lerp(unit * 0.4, Math.hypot(cardW * 0.5, cardH * 0.5) * 0.96, easeOutCubic(convergeProgress));
  const arcAlpha = smoothstep(0.06, 0.34, act3Progress) * (1 - convergeProgress * 0.55);

  ctx.strokeStyle = `rgba(244, 178, 114, ${(0.76 * arcAlpha).toFixed(3)})`;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.arc(cx, cy, arcR, -Math.PI * 0.78 + act3Progress * 0.65, -Math.PI * 0.16 + act3Progress * 0.65);
  ctx.stroke();

  ctx.strokeStyle = `rgba(222, 68, 54, ${(0.74 * arcAlpha).toFixed(3)})`;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.arc(cx, cy, arcR, Math.PI * 0.22 + act3Progress * 0.65, Math.PI * 0.84 + act3Progress * 0.65);
  ctx.stroke();

  // Machined cast-iron corner brackets locking with welding sparks onto the 4 card corners
  if (convergeProgress > 0.08) {
    const lockT = easeOutCubic(convergeProgress);
    const spread = (1 - lockT) * 46;
    const arm = 32;

    const corners: Array<{ x: number; y: number; sx: number; sy: number }> = [
      { x: rx - spread, y: ry - spread, sx: 1, sy: 1 },
      { x: rx + cardW + spread, y: ry - spread, sx: -1, sy: 1 },
      { x: rx - spread, y: ry + cardH + spread, sx: 1, sy: -1 },
      { x: rx + cardW + spread, y: ry + cardH + spread, sx: -1, sy: -1 },
    ];

    ctx.strokeStyle = `rgba(232, 238, 248, ${(0.9 * lockT).toFixed(3)})`;
    ctx.lineWidth = 2.4;
    for (const c of corners) {
      ctx.save();
      ctx.translate(c.x, c.y);
      ctx.scale(c.sx, c.sy);
      ctx.beginPath();
      ctx.moveTo(0, arm);
      ctx.lineTo(0, 0);
      ctx.lineTo(arm, 0);
      ctx.stroke();

      // Glowing forged rivet pinpoint
      const rg = ctx.createRadialGradient(9, 9, 0.5, 9, 9, 10 * lockT);
      rg.addColorStop(0, 'rgba(255, 244, 214, 0.96)');
      rg.addColorStop(0.5, 'rgba(232, 92, 62, 0.55)');
      rg.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = rg;
      ctx.beginPath();
      ctx.arc(9, 9, 10 * lockT, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }
  ctx.restore();

  // 3. Shared converging UR card frame silhouette in cast-steel silver, crimson & molten gold
  drawConvergingCardFrame(
    ctx,
    w,
    cx,
    cy,
    convergeProgress,
    'rgba(216, 224, 238, 0.94)',
    'rgba(219, 70, 56, 0.92)',
    'rgba(244, 200, 134, 0.94)'
  );

  ctx.restore();
}

/**
 * Exclusive 4-Act Flagship Cinematic for Karl Marx (UR · 卡尔·马克思 · 历史的洪流)
 *
 * Wall-clock synced timeline (~7.95s) + deltaTime physics integration:
 * - Forged Iron Slate (#0c0d12) Acts 1–3 -> Crisp Steel-Crimson-Ivory Dawn Act 4
 * - Full-bleed viewport takeover during dark cinema acts; cools & settles cleanly with rAF stopped at triumph
 */
export const MarxRevealStage: React.FC<RevealStageProps> = ({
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
  const [beat, setBeat] = useState<MarxBeat>(reducedMotion ? 'act1' : 'extract');
  const [heroFlipped, setHeroFlipped] = useState(false);
  const [cardVisible, setCardVisible] = useState(false);
  const [headerVisible, setHeaderVisible] = useState(false);
  const [controlsReady, setControlsReady] = useState(false);
  const [epigraphMode, setEpigraphMode] = useState<'none' | 'darkness' | 'light'>('none');
  const [darknessLevel, setDarknessLevel] = useState(0);
  const [dawnRadius, setDawnRadius] = useState(0);
  const [climaxBloom, setClimaxBloom] = useState(0);
  const [act2MarginaliaAlpha, setAct2MarginaliaAlpha] = useState(0);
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
    soundEngine.playUrThemeCue('marx', 'act1');

    const t1 = window.setTimeout(() => {
      if (skippedRef.current) return;
      setBeat('act2');
      setAct2MarginaliaAlpha(0.86);
      soundEngine.playUrThemeCue('marx', 'act2');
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
      soundEngine.playUrThemeCue('marx', 'act4');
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
    const forgeEmbers = seedForgeEmbers(initSize.w, initSize.h, 46);
    let coolingSparks: CoolingSpark[] = [];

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

      // ===== 1. KEYFRAME AUDIO & STATE TRIGGERS =====
      if (!fired.extract) {
        fired.extract = true;
        soundEngine.playCardExtractSlide();
        camera.setTarget(1.0, 0, 0);
      }
      if (!fired.breach && elapsed >= T_BREACH) {
        fired.breach = true;
        setBeat('breach');
        soundEngine.playUrThemeCue('marx', 'breach');
        camera.triggerImpulse(2.8);
        camera.setTarget(1.03, 0, 0);
      }
      if (!fired.act1 && elapsed >= T_ACT1) {
        fired.act1 = true;
        setBeat('act1');
        setEpigraphMode('darkness');
        soundEngine.playUrThemeCue('marx', 'act1');
        camera.setTarget(1.06, -4, 6);
      }
      if (!fired.act2 && elapsed >= T_ACT2) {
        fired.act2 = true;
        setBeat('act2');
        soundEngine.playUrThemeCue('marx', 'act2');
        camera.triggerImpulse(2.6);
        camera.setTarget(1.0, 0, 0);
      }
      if (!fired.act3 && elapsed >= T_ACT3) {
        fired.act3 = true;
        setBeat('act3');
        setEpigraphMode('none');
        soundEngine.playUrThemeCue('marx', 'act3');
        camera.setTarget(1.048, 0, 0);
      }
      if (!fired.act4 && elapsed >= T_ACT4) {
        fired.act4 = true;
        setBeat('act4');
        setEpigraphMode('light');
        soundEngine.playUrThemeCue('marx', 'act4');
        camera.triggerImpulse(3.0);
        camera.setTarget(1.025, 0, 0);
        coolingSparks = spawnCoolingSparks(cx, cy, w, h);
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

      // ===== 3. BACKDROP DARKNESS, STEEL-CRIMSON-IVORY DAWN & BACK-STAGE CLIMAX BLOOM =====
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

      const margIn = smoothstep(T_ACT2 + 0.2, T_ACT2 + 0.68, elapsed);
      const margOut = 1 - smoothstep(T_ACT3 - 0.24, T_ACT3 + 0.22, elapsed);
      const nextMarg = Number((margIn * margOut).toFixed(2));
      if (Math.abs(nextMarg - lastMarginalia) >= 0.02) {
        lastMarginalia = nextMarg;
        setAct2MarginaliaAlpha(nextMarg);
      }

      // ===== 4. CONTINUOUS HIGH-DPI CANVAS COMPOSITION =====
      ctx.clearRect(0, 0, w, h);

      // --- ACT 1: VICTORIAN FOUNDRY GEARS, STEAM CRANK & EMBER DRIFT (1.24s – 3.20s) ---
      let activeHeatPulse = 0;
      if (elapsed >= T_ACT1 - 0.18 && elapsed <= T_ACT2 + 0.32) {
        const a1In = smoothstep(T_ACT1 - 0.14, T_ACT1 + 0.24, elapsed);
        const a1Out = 1 - smoothstep(T_ACT2 - 0.12, T_ACT2 + 0.26, elapsed);
        const act1Alpha = a1In * a1Out;
        const act1Time = Math.max(0, elapsed - T_ACT1);
        const act1Progress = clamp01(act1Time / (T_ACT2 - T_ACT1));

        const res = drawAct1FoundryScene(
          ctx,
          w,
          h,
          cx,
          cy,
          act1Time,
          act1Progress,
          act1Alpha
        );
        activeHeatPulse = res.heatPulse;

        // Glowing amber-copper furnace embers rising on hot drafts
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        for (let i = 0; i < forgeEmbers.length; i++) {
          const em = forgeEmbers[i];
          const surge = 1 + activeHeatPulse * 0.85;
          em.x += (em.vx + Math.sin(elapsed * 2.1 + em.phase) * 16) * dt;
          em.y += em.vy * surge * dt;
          if (em.y < -14) {
            em.y = h + 10;
            em.x = Math.random() * w;
          }
          const flicker = 0.65 + 0.35 * Math.sin(elapsed * 7.5 + em.phase);
          const emAlpha = act1Alpha * flicker * (0.48 + em.temp * 0.44);
          ctx.fillStyle =
            em.temp > 0.72
              ? `rgba(255, 224, 152, ${emAlpha.toFixed(3)})`
              : `rgba(232, 108, 56, ${emAlpha.toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(em.x, em.y, em.size, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      // --- ACT 2: HISTORICAL STRATA, WOODCUT DIALECTICAL WAVE & ASCENDING HELIX (2.78s – 5.05s) ---
      if (elapsed >= T_ACT2 - 0.18 && elapsed <= T_ACT3 + 0.38) {
        const a2In = smoothstep(T_ACT2 - 0.16, T_ACT2 + 0.24, elapsed);
        const a2Out = 1 - smoothstep(T_ACT3 - 0.12, T_ACT3 + 0.34, elapsed);
        const act2Alpha = a2In * a2Out;
        const act2Time = Math.max(0, elapsed - T_ACT2);
        const act2Progress = clamp01(act2Time / (T_ACT3 - T_ACT2));

        drawAct2DialecticalFlood(ctx, w, h, cx, cy, act2Time, act2Progress, act2Alpha);
      }

      // --- ACT 3: CONSTRUCTIVIST BEAMS, DRAFTING DIAGONALS & CARD FORGING (4.55s – 6.60s) ---
      if (elapsed >= T_ACT3 - 0.16 && elapsed <= T_CARD_EMERGE + 0.22) {
        const a3In = smoothstep(T_ACT3 - 0.14, T_ACT3 + 0.22, elapsed);
        const a3Out = 1 - smoothstep(T_ACT4 - 0.04, T_CARD_EMERGE + 0.18, elapsed);
        const act3Alpha = a3In * a3Out;
        const act3Progress = clamp01((elapsed - T_ACT3) / (T_ACT4 - T_ACT3));
        const convergeProgress = smoothstep(T_ACT4 - 0.72, T_ACT4, elapsed);

        drawAct3ConstructivistForge(
          ctx,
          w,
          h,
          cx,
          cy,
          act3Progress,
          convergeProgress,
          act3Alpha
        );
      }

      // --- ACT 4: RESTRAINED FORGE SPARKS COOLING & SETTLING QUIETLY (6.20s+) ---
      let sparksStillAlive = false;
      if (elapsed >= T_ACT4) {
        ctx.save();
        for (let i = 0; i < coolingSparks.length; i++) {
          const sp = coolingSparks[i];
          sp.life += dt;
          if (sp.life >= sp.maxLife) continue;
          sparksStillAlive = true;

          const drag = Math.exp(-dt * 2.1);
          sp.vx *= drag;
          sp.vy = sp.vy * drag + 22 * dt; // subtle gravity settling
          sp.x += sp.vx * dt;
          sp.y += sp.vy * dt;

          const t = sp.life / sp.maxLife;
          const spAlpha = smoothstep(0, 0.12, t) * (1 - smoothstep(0.46, 1.0, t)) * 0.85;

          // Molten gold -> forge crimson -> cooled iron ash as spark loses heat
          const rCol = Math.round(lerp(255, 132, t));
          const gCol = Math.round(lerp(214, 96, Math.min(1, t * 1.4)));
          const bCol = Math.round(lerp(136, 98, t));

          ctx.fillStyle = `rgba(${rCol}, ${gCol}, ${bCol}, ${spAlpha.toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(sp.x, sp.y, sp.size * (1 - t * 0.45), 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      // Once Triumph is reached and forge sparks cool & settle (or safety cap), STOP rAF completely!
      if (fired.triumph && (!sparksStillAlive || elapsed >= T_TRIUMPH + 1.8)) {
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
      data-testid="marx-reveal-stage"
      data-reveal-beat={beat}
      data-cinematic-raf={cinematicRafActive ? 'true' : 'false'}
      className={
        isFullCinemaDark
          ? 'fixed inset-0 z-50 pt-16 light-museum-table overflow-hidden flex flex-col items-center justify-center'
          : 'relative flex-1 w-full min-h-[calc(100vh-4rem)] overflow-hidden flex flex-col items-center justify-center'
      }
    >
      {/* ================= FORGED IRON SLATE (#0c0d12) -> CRISP STEEL-CRIMSON-IVORY DAWN ================= */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          opacity: darknessLevel,
          background:
            dawnRadius > 0.01
              ? `radial-gradient(circle at 50% 48%, rgba(245, 241, 232, 0) ${(dawnRadius * 48).toFixed(1)}%, rgba(176, 54, 44, 0.26) ${(dawnRadius * 58 + 8).toFixed(1)}%, rgba(22, 24, 34, 0.92) ${(dawnRadius * 76 + 18).toFixed(1)}%, #0c0d12 100%)`
              : 'radial-gradient(ellipse 74% 64% at 50% 46%, #181a24 0%, #101118 48%, #0c0d12 100%)',
        }}
      />

      {/* Quiet Revolutionary Morning Steel-Ivory Gallery Illumination behind settled card */}
      <div
        className="absolute inset-0 pointer-events-none transition-opacity duration-700"
        style={{
          opacity: cardVisible ? (beat === 'triumph' ? 0.56 : 0.86) : 0,
          background:
            'radial-gradient(circle 470px at 50% 48%, rgba(250, 246, 236, 0.82) 0%, rgba(196, 204, 218, 0.2) 42%, rgba(204, 86, 68, 0.09) 66%, transparent 80%)',
        }}
      />

      {/* BACK-STAGE STEEL-COPPER-IVORY CLIMAX BLOOM (strictly behind card!) */}
      {climaxBloom > 0.01 && (
        <div
          className="absolute inset-0 pointer-events-none z-10"
          style={{
            opacity: climaxBloom,
            background:
              'radial-gradient(circle 540px at 50% 48%, rgba(255, 251, 240, 0.96) 0%, rgba(238, 184, 134, 0.46) 38%, rgba(196, 64, 52, 0.22) 66%, transparent 100%)',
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

        {/* ===== PHASE 0: SEAMLESS PHYSICAL EXTRACTION & MOLTEN COPPER-CRIMSON UR BREACH ===== */}
        {showExtractionCard && !reducedMotion && (
          <UrExtractionOverlay
            pack={pack}
            totalCards={totalCards}
            runId={runId}
            isBreached={isBreached}
            breachAccentHex="#f0b47c"
            breachGlowRgba="rgba(204, 62, 50, 0.58)"
            breachLabel="✦ 历史洪流共鸣 · 时代巨匠苏醒"
          />
        )}

        {/* ===== ACT 2 ARCHIVAL MARGINALIA OVERLAY (DAS KAPITAL & DIALECTICAL VECTOR NOTES) ===== */}
        {act2MarginaliaAlpha > 0.01 && (
          <div
            className="absolute inset-0 pointer-events-none z-20 flex items-center justify-center"
            style={{ opacity: act2MarginaliaAlpha }}
            aria-hidden="true"
          >
            <div className="relative w-full max-w-4xl h-[440px] px-5 sm:px-8">
              <div className="hidden sm:block absolute top-10 left-5 sm:left-10">
                <div className="font-mono-archival text-xs sm:text-sm tracking-[0.22em] text-[#f5dec2]/90">
                  DAS KAPITAL · 1867
                </div>
                <div className="hidden sm:block font-editorial italic text-xs tracking-[0.14em] text-[#d4dce8]/74 mt-1">
                  Kritik der politischen Ökonomie
                </div>
              </div>

              <div className="absolute top-10 right-5 sm:right-10 text-right">
                <div className="font-mono-archival text-sm sm:text-lg tracking-[0.2em] text-[#ffd4a6]/92">
                  M — C — M′
                </div>
                <div className="font-mono-archival text-[10px] sm:text-xs tracking-[0.18em] text-[#eb7c6a]/84 mt-1">
                  C — M — C · +ΔM
                </div>
              </div>

              <div className="hidden sm:block absolute bottom-20 left-10">
                <div className="font-mono-archival text-xs tracking-[0.22em] text-[#d8e0ee]/80">
                  THESIS · ANTITHESIS · SYNTHESIS
                </div>
              </div>

              <div className="hidden sm:block absolute bottom-20 right-10 text-right">
                <div className="font-editorial italic text-xs tracking-[0.18em] text-[#e6c498]/76">
                  BRITISH MUSEUM READING ROOM · LONDON
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ===== ACT 4 & QUIET MUSEUM APPRECIATION: WEIGHTED HERO MARX UR CARD ===== */}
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
            epigraph="“哲学家们只是用不同的方式解释世界，而问题在于改变世界。”"
            inspectionHint="拖动倾斜细赏铸铁绯铜倒角与倾角显现的辩证螺旋隐藏烫金 · 点击或横滑翻看背面档案"
            themeAccentColor="#8f322a"
            onViewAllResults={onViewAllResults}
            onDrawAgain={onDrawAgain}
          />
        )}
      </div>

      {/* ================= EDITORIAL SUBTITLE LAYER ================= */}
      {epigraphMode === 'darkness' && !cardVisible && (
        <div
          data-testid="marx-act-subtitle"
          className="absolute bottom-12 sm:bottom-16 inset-x-4 z-30 flex flex-col items-center text-center pointer-events-none"
        >
          <p className="font-editorial italic text-base sm:text-xl tracking-[0.22em] text-[#f0e1cb]/92 drop-shadow-[0_2px_16px_rgba(0,0,0,0.88)] transition-opacity duration-700">
            “蒸汽轰鸣的时代之下，隐藏着推动历史前行的深层法则……”
          </p>
        </div>
      )}

      {epigraphMode === 'light' && !headerVisible && (
        <div
          data-testid="marx-dawn-epigraph"
          className="absolute bottom-12 sm:bottom-16 inset-x-4 z-30 flex flex-col items-center text-center pointer-events-none"
        >
          <p className="ur-banner-reveal font-editorial italic text-base sm:text-xl tracking-[0.18em] text-[#6e2b24] drop-shadow-[0_2px_18px_rgba(255,250,242,0.96)]">
            “哲学家们只是用不同的方式解释世界，而问题在于改变世界。”
          </p>
        </div>
      )}

      {/* ================= SKIP CINEMATIC BUTTON ================= */}
      {showSkip && <UrSkipButton darknessLevel={darknessLevel} onSkip={jumpToQuietTriumph} />}
    </div>
  );
};
