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

type KhanBeat = 'extract' | 'breach' | 'act1' | 'act2' | 'act3' | 'act4' | 'triumph';

// Seamless single-shot wall-clock timeline (~8.20s, Eternal Blue Sky Storm -> Vast Azure-Gold Steppe Sunrise)
const T_BREACH = 0.78;
const T_ACT1 = 1.44; // 苍茫草原与风暴：低地平线草原、长生天雷云裂开日晕新月、风带与银尖草浪
const T_ACT2 = 3.00; // 铁骑与欧亚大陆：全景右移镜头、视差奔腾铁骑与弓骑剪影、九尾白纛苏勒德、欧亚经纬驿道烽节点亮
const T_ACT3 = 4.82; // 长生天穹：疾风银金丝带、蒙古复合反曲弓弧与长生天日环汇聚为苍穹蓝银金卡框
const T_ACT4 = 6.36; // 草原破晓：澄澈蔚蓝金曦径向展开 + 诗句先现
const T_CARD_EMERGE = 6.56; // 成吉思汗 UR 卡牌自长生天晨曦中庄严浮现
const T_TRIUMPH = 8.20; // 静谧博物馆鉴赏态，按钮轻柔浮现，草原风火银星收束并彻底停止 rAF

interface WindSpark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  len: number;
  alpha: number;
  phase: number;
}

interface SteppeMote {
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
  kind: 'spark' | 'star' | 'diamond';
}

interface CavalryRiderSpec {
  /** Normalized starting X offset relative to viewport width */
  baseX: number;
  /** Depth lane: 0 = distant misty ridge, 1 = heroic foreground ridge */
  layer: 0 | 1;
  /** Scale multiplier */
  scale: number;
  /** Gallop stride speed in rad/s */
  strideSpeed: number;
  /** Horizontal traverse speed in viewport-width/sec */
  travelSpeed: number;
  /** Initial phase offset so riders gallop organically out of lockstep */
  phaseOffset: number;
  /** Archer drawing recurve bow vs rider carrying flowing steppe lance pennant */
  role: 'archer' | 'lancer';
  /** Vertical ridge offset in px */
  yOffset: number;
}

const STEPPE_CAVALRY: CavalryRiderSpec[] = [
  // Distant misty ridge layer (smaller, atmospheric silver-indigo silhouettes)
  { baseX: -0.04, layer: 0, scale: 0.56, strideSpeed: 11.2, travelSpeed: 0.145, phaseOffset: 0.4, role: 'lancer', yOffset: -6 },
  { baseX: 0.12, layer: 0, scale: 0.62, strideSpeed: 11.8, travelSpeed: 0.155, phaseOffset: 1.9, role: 'archer', yOffset: -2 },
  { baseX: 0.28, layer: 0, scale: 0.58, strideSpeed: 10.9, travelSpeed: 0.14, phaseOffset: 3.5, role: 'archer', yOffset: -8 },
  { baseX: 0.46, layer: 0, scale: 0.6, strideSpeed: 11.5, travelSpeed: 0.15, phaseOffset: 5.1, role: 'lancer', yOffset: -4 },
  { baseX: 0.66, layer: 0, scale: 0.54, strideSpeed: 11.0, travelSpeed: 0.142, phaseOffset: 2.6, role: 'archer', yOffset: -7 },
  // Heroic foreground charge layer (larger, crisp silver-gold backlit steppe riders)
  { baseX: -0.1, layer: 1, scale: 0.96, strideSpeed: 12.8, travelSpeed: 0.225, phaseOffset: 0.0, role: 'archer', yOffset: 18 },
  { baseX: 0.08, layer: 1, scale: 1.06, strideSpeed: 13.4, travelSpeed: 0.24, phaseOffset: 2.1, role: 'lancer', yOffset: 24 },
  { baseX: 0.27, layer: 1, scale: 1.0, strideSpeed: 12.6, travelSpeed: 0.23, phaseOffset: 4.3, role: 'archer', yOffset: 16 },
  { baseX: 0.5, layer: 1, scale: 0.92, strideSpeed: 13.0, travelSpeed: 0.22, phaseOffset: 1.2, role: 'archer', yOffset: 20 },
];

/** Eurasian Silk Road Yam (驿站) Relay Nodes spanning East Asia -> Central Asia -> Black Sea */
const EURASIAN_YAM_NODES = [
  { u: 0.84, v: 0.34, name: 'ONON', major: true },
  { u: 0.72, v: 0.3, name: 'KARAKORUM', major: true },
  { u: 0.59, v: 0.27, name: 'ALTAI', major: false },
  { u: 0.46, v: 0.26, name: 'SAMARKAND', major: true },
  { u: 0.33, v: 0.29, name: 'CASPIAN', major: false },
  { u: 0.2, v: 0.35, name: 'BLACK SEA', major: true },
];

/**
 * Draw immense Eternal Blue Sky (Tengri) storm clouds parting dramatically around a lone
 * golden crescent-and-sun celestial halo high above the steppe.
 */
function drawTengriStormSkyAndHalo(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  cx: number,
  time: number,
  partingProgress: number,
  alpha: number
): void {
  if (alpha <= 0.01) return;
  const sunY = h * 0.22;
  const partEase = easeInOutSine(partingProgress);

  ctx.save();
  ctx.globalAlpha = alpha;

  // 1. Radiant Eternal Blue Sky opening behind parting storm clouds
  const skyOpening = ctx.createRadialGradient(cx, sunY, 12, cx, sunY, Math.max(w * 0.54, 340));
  skyOpening.addColorStop(0, `rgba(255, 245, 206, ${(0.34 + partEase * 0.22).toFixed(3)})`);
  skyOpening.addColorStop(0.24, `rgba(116, 174, 236, ${(0.28 + partEase * 0.16).toFixed(3)})`);
  skyOpening.addColorStop(0.58, `rgba(24, 58, 108, ${(0.26 + partEase * 0.08).toFixed(3)})`);
  skyOpening.addColorStop(1, 'rgba(6, 16, 31, 0)');
  ctx.fillStyle = skyOpening;
  ctx.fillRect(0, 0, w, h * 0.82);

  // 2. Soft silver-gold crepuscular shafts fanning downward onto the Mongolian steppe
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const rayAngles = [-0.46, -0.22, 0.0, 0.24, 0.48];
  for (let i = 0; i < rayAngles.length; i++) {
    const ang = rayAngles[i] + Math.sin(time * 0.4 + i) * 0.02;
    const rayLen = h * 0.62;
    const endX = cx + Math.sin(ang) * rayLen;
    const endY = sunY + Math.cos(ang) * rayLen;
    const rayGrad = ctx.createLinearGradient(cx, sunY, endX, endY);
    rayGrad.addColorStop(0, `rgba(246, 230, 182, ${(0.11 * (0.5 + partEase * 0.5)).toFixed(3)})`);
    rayGrad.addColorStop(0.55, `rgba(146, 198, 248, ${(0.055 * (0.5 + partEase * 0.5)).toFixed(3)})`);
    rayGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = rayGrad;
    ctx.beginPath();
    ctx.moveTo(cx - 10, sunY);
    ctx.lineTo(cx + 10, sunY);
    ctx.lineTo(endX + 44, endY);
    ctx.lineTo(endX - 44, endY);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // 3. Lone Golden Crescent-and-Sun Celestial Halo (Soyombo Tengri Zenith Emblem)
  const haloR = Math.min(44, Math.max(26, Math.min(w, h) * 0.068));
  ctx.save();
  ctx.translate(cx, sunY);
  // Crisp outer atmospheric lunar-solar halo ring
  ctx.strokeStyle = `rgba(242, 224, 174, ${(0.48 + partEase * 0.34).toFixed(3)})`;
  ctx.lineWidth = 1.25;
  ctx.beginPath();
  ctx.arc(0, 0, haloR * 1.48, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = `rgba(176, 214, 252, ${(0.28 + partEase * 0.2).toFixed(3)})`;
  ctx.lineWidth = 0.85;
  ctx.setLineDash([4, 6]);
  ctx.beginPath();
  ctx.arc(0, 0, haloR * 1.95, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  // Luminous golden solar disc
  const sunGrad = ctx.createRadialGradient(0, -haloR * 0.14, 1, 0, -haloR * 0.14, haloR * 0.65);
  sunGrad.addColorStop(0, '#fffdf0');
  sunGrad.addColorStop(0.55, '#f4d98c');
  sunGrad.addColorStop(1, 'rgba(226, 182, 86, 0)');
  ctx.fillStyle = sunGrad;
  ctx.beginPath();
  ctx.arc(0, -haloR * 0.14, haloR * 0.65, 0, Math.PI * 2);
  ctx.fill();

  // Upward silver-gold steppe crescent cradling the sun
  ctx.fillStyle = 'rgba(244, 248, 255, 0.92)';
  ctx.beginPath();
  ctx.arc(0, haloR * 0.08, haloR * 0.62, 0.14 * Math.PI, 0.86 * Math.PI, false);
  ctx.arc(0, -haloR * 0.14, haloR * 0.56, 0.82 * Math.PI, 0.18 * Math.PI, true);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // 4. Towering Parting Storm Cloud Banks (Left & Right billowing slate-indigo clouds with silver rim)
  const cloudDrift = partEase * w * 0.24 + Math.sin(time * 0.6) * 8;
  const banks = [
    { x: cx - w * 0.28 - cloudDrift, y: h * 0.22, rx: w * 0.34, ry: h * 0.16, rim: 1 },
    { x: cx + w * 0.28 + cloudDrift, y: h * 0.24, rx: w * 0.34, ry: h * 0.16, rim: -1 },
    { x: cx - w * 0.42 - cloudDrift * 0.6, y: h * 0.36, rx: w * 0.28, ry: h * 0.13, rim: 1 },
    { x: cx + w * 0.42 + cloudDrift * 0.6, y: h * 0.38, rx: w * 0.28, ry: h * 0.13, rim: -1 },
  ];

  for (const b of banks) {
    const grad = ctx.createRadialGradient(
      b.x + b.rim * b.rx * 0.35,
      b.y - b.ry * 0.15,
      10,
      b.x,
      b.y,
      b.rx
    );
    grad.addColorStop(0, 'rgba(136, 174, 218, 0.26)');
    grad.addColorStop(0.32, 'rgba(20, 40, 74, 0.64)');
    grad.addColorStop(0.75, 'rgba(8, 20, 42, 0.72)');
    grad.addColorStop(1, 'rgba(6, 16, 31, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.ellipse(b.x, b.y, b.rx, b.ry, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

/**
 * Draw layered sweeping steppe wind ribbons streaming dynamically left-to-right across the sky.
 */
function drawSteppeWindRibbons(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  time: number,
  intensity: number,
  alpha: number
): void {
  if (alpha <= 0.01) return;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.lineCap = 'round';

  const ribbonCount = 7;
  for (let i = 0; i < ribbonCount; i++) {
    const baseY = h * (0.24 + i * 0.088);
    const speed = 260 + i * 48;
    const span = w * (0.44 + (i % 3) * 0.14);
    const startX = ((time * speed + i * 240) % (w + span * 1.4)) - span * 1.1;
    const amp = (10 + (i % 3) * 7) * (0.7 + intensity * 0.5);

    const grad = ctx.createLinearGradient(startX, baseY, startX + span, baseY);
    grad.addColorStop(0, 'rgba(176, 214, 252, 0)');
    grad.addColorStop(0.35, `rgba(196, 226, 255, ${(0.24 * alpha).toFixed(3)})`);
    grad.addColorStop(0.68, `rgba(246, 232, 184, ${(0.34 * alpha).toFixed(3)})`);
    grad.addColorStop(1, 'rgba(246, 232, 184, 0)');

    ctx.strokeStyle = grad;
    ctx.lineWidth = i % 2 === 0 ? 1.65 : 1.05;
    ctx.beginPath();
    const steps = 22;
    for (let s = 0; s <= steps; s++) {
      const u = s / steps;
      const x = startX + u * span;
      const y = baseY + Math.sin(u * Math.PI * 2.2 + time * 3.8 + i * 1.3) * amp;
      if (s === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  ctx.restore();
}

/**
 * Draw boundless low-horizon Mongolian steppe hills & windswept silver-tipped grass blades
 * bending dynamically in sinusoidal storm gusts.
 */
function drawSteppeHorizonAndGrass(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  time: number,
  windStrength: number,
  alpha: number
): number {
  const horizonY = h * 0.74;
  if (alpha <= 0.01) return horizonY;

  ctx.save();
  ctx.globalAlpha = alpha;

  // 1. Far misty rolling Eurasian steppe range
  ctx.beginPath();
  ctx.moveTo(0, h);
  for (let i = 0; i <= 24; i++) {
    const u = i / 24;
    const x = u * w;
    const y = horizonY - 12 + Math.sin(u * Math.PI * 2.4 + 0.6) * 16 + Math.cos(u * Math.PI * 4.5) * 6;
    ctx.lineTo(x, y);
  }
  ctx.lineTo(w, h);
  ctx.closePath();
  const farGrad = ctx.createLinearGradient(0, horizonY - 28, 0, h);
  farGrad.addColorStop(0, '#132542');
  farGrad.addColorStop(0.45, '#0b172c');
  farGrad.addColorStop(1, '#050c18');
  ctx.fillStyle = farGrad;
  ctx.fill();

  // Horizon silver-gold atmospheric mist rim
  const mistGrad = ctx.createLinearGradient(0, horizonY - 22, 0, horizonY + 34);
  mistGrad.addColorStop(0, 'rgba(138, 186, 238, 0)');
  mistGrad.addColorStop(0.45, 'rgba(182, 218, 252, 0.22)');
  mistGrad.addColorStop(1, 'rgba(12, 24, 44, 0)');
  ctx.fillStyle = mistGrad;
  ctx.fillRect(0, horizonY - 22, w, 58);

  // 2. Near steppe ridge ground plane
  ctx.beginPath();
  ctx.moveTo(0, h);
  for (let i = 0; i <= 20; i++) {
    const u = i / 20;
    const x = u * w;
    const y = horizonY + 24 + Math.sin(u * Math.PI * 1.8 - 0.8) * 14;
    ctx.lineTo(x, y);
  }
  ctx.lineTo(w, h);
  ctx.closePath();
  const nearGrad = ctx.createLinearGradient(0, horizonY + 12, 0, h);
  nearGrad.addColorStop(0, '#0a1528');
  nearGrad.addColorStop(1, '#040912');
  ctx.fillStyle = nearGrad;
  ctx.fill();

  // 3. Windswept Silver-Tipped Steppe Grass Blades bending dynamically in traveling gusts
  const bladeCount = w < 520 ? 54 : 96;
  ctx.lineCap = 'round';
  for (let i = 0; i < bladeCount; i++) {
    const u = (i + 0.5) / bladeCount;
    const gx = u * w;
    const gy = h - 4 - (i % 5) * 7;
    const bladeH = (22 + (i % 7) * 6.5) * (w < 520 ? 0.8 : 1.0);
    // Traveling wind-gust wave sweeping left to right across grass!
    const gust =
      (0.62 + 0.38 * Math.sin(time * 4.8 - u * 7.5 + (i % 3) * 0.4)) *
      (16 + windStrength * 22);
    const tipX = gx + gust;
    const tipY = gy - bladeH * (0.86 - windStrength * 0.16);

    const bladeGrad = ctx.createLinearGradient(gx, gy, tipX, tipY);
    bladeGrad.addColorStop(0, 'rgba(12, 24, 44, 0.92)');
    bladeGrad.addColorStop(0.6, 'rgba(84, 128, 178, 0.58)');
    bladeGrad.addColorStop(1, i % 3 === 0 ? 'rgba(246, 232, 184, 0.82)' : 'rgba(214, 234, 255, 0.78)');

    ctx.strokeStyle = bladeGrad;
    ctx.lineWidth = i % 4 === 0 ? 1.35 : 0.85;
    ctx.beginPath();
    ctx.moveTo(gx, gy);
    ctx.quadraticCurveTo(gx + gust * 0.42, gy - bladeH * 0.54, tipX, tipY);
    ctx.stroke();
  }

  ctx.restore();
  return horizonY;
}

/**
 * Draw an articulated Galloping Steppe Horse & Mounted Mongol Archer / Lancer silhouette
 * with genuine animated 4-limb gallop stride kinematics, flowing mane/tail & backlit rim light!
 */
function drawGallopingMongolRider(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number,
  stridePhase: number,
  role: 'archer' | 'lancer',
  fillColor: string,
  rimColor: string,
  alpha: number
): void {
  if (alpha <= 0.01) return;
  const bobY = Math.sin(stridePhase * 2) * 2.6 * scale;
  const pitch = Math.cos(stridePhase) * 0.065;

  ctx.save();
  ctx.translate(x, y + bobY);
  ctx.scale(scale, scale);
  ctx.rotate(pitch);
  ctx.globalAlpha = alpha;
  ctx.fillStyle = fillColor;
  ctx.strokeStyle = rimColor;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Helper to draw a 2-segment articulated galloping equine leg
  const drawLeg = (
    hipX: number,
    hipY: number,
    phase: number,
    isFront: boolean,
    isBackPlane: boolean
  ) => {
    const upperAng = isFront
      ? Math.sin(phase) * 0.75 + 0.22
      : Math.sin(phase) * 0.72 - 0.15;
    const kneeBend = isFront
      ? Math.max(0, -Math.cos(phase)) * 0.85
      : Math.max(0, Math.cos(phase)) * 0.75;
    const upperLen = 13.5;
    const lowerLen = 13.5;

    const kx = hipX + Math.sin(upperAng) * upperLen;
    const ky = hipY + Math.cos(upperAng) * upperLen;
    const lowerAng = isFront ? upperAng - kneeBend : upperAng + kneeBend;
    const hx = kx + Math.sin(lowerAng) * lowerLen;
    const hy = ky + Math.cos(lowerAng) * lowerLen;

    ctx.save();
    if (isBackPlane) ctx.globalAlpha = alpha * 0.78;
    ctx.strokeStyle = fillColor;
    ctx.lineWidth = isBackPlane ? 3.2 : 3.8;
    ctx.beginPath();
    ctx.moveTo(hipX, hipY);
    ctx.lineTo(kx, ky);
    ctx.lineTo(hx, hy);
    ctx.stroke();

    // Subtle sunlit rim edge on front-plane legs
    if (!isBackPlane) {
      ctx.strokeStyle = rimColor;
      ctx.lineWidth = 0.85;
      ctx.beginPath();
      ctx.moveTo(hipX, hipY);
      ctx.lineTo(kx, ky);
      ctx.lineTo(hx, hy);
      ctx.stroke();
    }
    ctx.restore();
  };

  // Back-plane legs (offset phase for natural asymmetric 4-beat gallop)
  drawLeg(-15, 2, stridePhase + 2.35, false, true);
  drawLeg(14, 1, stridePhase + 0.55, true, true);

  // Flowing wind-whipped horse tail
  const tailWave = Math.sin(stridePhase * 1.4) * 4;
  ctx.strokeStyle = rimColor;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(-20, -4);
  ctx.quadraticCurveTo(-30, -6 + tailWave * 0.5, -39, 1 + tailWave);
  ctx.stroke();

  // Muscular steppe horse torso, chest, arched neck & sculpted head
  ctx.fillStyle = fillColor;
  ctx.strokeStyle = rimColor;
  ctx.lineWidth = 1.05;
  ctx.beginPath();
  ctx.moveTo(-20, -4); // croup
  ctx.quadraticCurveTo(-6, -11, 11, -7); // back & withers
  ctx.lineTo(22, -21); // strong arched neck
  ctx.quadraticCurveTo(25, -24, 29, -22); // poll & ears
  ctx.lineTo(35, -15); // muzzle forward in full gallop
  ctx.lineTo(31, -12); // jaw
  ctx.lineTo(21, -10); // throatlatch
  ctx.quadraticCurveTo(22, 1, 14, 5); // chest
  ctx.quadraticCurveTo(-2, 7, -17, 4); // belly
  ctx.quadraticCurveTo(-23, 1, -20, -4);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Front-plane legs
  drawLeg(-14, 3, stridePhase + 3.0, false, false);
  drawLeg(15, 2, stridePhase, true, false);

  // Mounted Mongol Steppe Warrior Silhouette (leaning forward into the wind!)
  ctx.fillStyle = fillColor;
  ctx.strokeStyle = rimColor;
  ctx.lineWidth = 1.0;
  // Cloaked rider torso & nomad deel coat hem flying backward
  ctx.beginPath();
  ctx.moveTo(-8, -6);
  ctx.lineTo(-17, -9); // wind-swept coat cloak trailing back
  ctx.lineTo(-5, -18);
  ctx.lineTo(5, -23); // leaning shoulders
  ctx.lineTo(9, -18);
  ctx.lineTo(3, -6);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Conical Mongol helmet / fur-brimmed nomad hat
  ctx.beginPath();
  ctx.arc(3, -27, 4.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-1, -29);
  ctx.lineTo(4, -35);
  ctx.lineTo(8, -28);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  if (role === 'archer') {
    // Drawn Mongol Composite Recurve Bow & Arrow aimed forward!
    ctx.strokeStyle = rimColor;
    ctx.lineWidth = 1.45;
    ctx.beginPath();
    ctx.moveTo(15, -32);
    ctx.quadraticCurveTo(21, -26, 17, -21);
    ctx.quadraticCurveTo(21, -16, 15, -11);
    ctx.stroke();
    // Bowstring & drawn arrow shaft
    ctx.lineWidth = 0.85;
    ctx.beginPath();
    ctx.moveTo(15, -32);
    ctx.lineTo(9, -21);
    ctx.lineTo(15, -11);
    ctx.moveTo(8, -21);
    ctx.lineTo(25, -21);
    ctx.stroke();
  } else {
    // Couched Steppe War Lance with Wind-Whipped Pennant Banner
    ctx.strokeStyle = rimColor;
    ctx.lineWidth = 1.35;
    ctx.beginPath();
    ctx.moveTo(-6, -12);
    ctx.lineTo(24, -44);
    ctx.stroke();
    // Fluttering steppe horsehair/silk war pennant
    const fl = Math.sin(stridePhase * 1.8) * 3;
    ctx.fillStyle = rimColor;
    ctx.beginPath();
    ctx.moveTo(21, -41);
    ctx.quadraticCurveTo(10, -42 + fl, 0, -39 - fl * 0.5);
    ctx.quadraticCurveTo(11, -36 + fl * 0.5, 19, -36);
    ctx.closePath();
    ctx.fill();
  }

  // Subtle backlit steppe hoof-dust puff trailing behind rear hooves
  const dustGrad = ctx.createRadialGradient(-22, 18, 1, -22, 18, 16);
  dustGrad.addColorStop(0, 'rgba(196, 224, 252, 0.24)');
  dustGrad.addColorStop(1, 'rgba(196, 224, 252, 0)');
  ctx.fillStyle = dustGrad;
  ctx.beginPath();
  ctx.arc(-22, 18, 16, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

/**
 * Draw the Monumental Nine-Yak-Tail White Banner (Sulde · 九尾白纛苏勒德) rising at center
 * against the steppe storm wind with fluid multi-harmonic billowing streamers!
 */
function drawNineTailSuldeBanner(
  ctx: CanvasRenderingContext2D,
  cx: number,
  baseY: number,
  height: number,
  time: number,
  riseProgress: number,
  alpha: number
): void {
  if (alpha <= 0.01 || riseProgress <= 0.01) return;
  const easeRise = easeOutCubic(riseProgress);
  const topY = baseY - height * easeRise;

  ctx.save();
  ctx.globalAlpha = alpha;

  // Subtle luminous silver-gold halo crowning the Sulde trident finial
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const finialGlow = ctx.createRadialGradient(cx, topY + 6, 2, cx, topY + 6, 68);
  finialGlow.addColorStop(0, `rgba(255, 248, 218, ${(0.55 * easeRise).toFixed(3)})`);
  finialGlow.addColorStop(0.45, `rgba(132, 188, 246, ${(0.24 * easeRise).toFixed(3)})`);
  finialGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = finialGlow;
  ctx.beginPath();
  ctx.arc(cx, topY + 6, 68, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Tall bronze-and-silver ceremonial Sulde pole
  const poleGrad = ctx.createLinearGradient(cx, topY, cx, baseY);
  poleGrad.addColorStop(0, '#fff7dc');
  poleGrad.addColorStop(0.45, '#d8be7a');
  poleGrad.addColorStop(1, '#58749c');
  ctx.strokeStyle = poleGrad;
  ctx.lineWidth = 3.0;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx, baseY);
  ctx.lineTo(cx, topY + 14);
  ctx.stroke();

  // Trident Spearhead Finial (苏勒德三叉戟顶)
  ctx.fillStyle = '#fff5d4';
  ctx.strokeStyle = '#f2d98c';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(cx, topY - 22);
  ctx.lineTo(cx + 6.5, topY + 2);
  ctx.lineTo(cx, topY - 2);
  ctx.lineTo(cx - 6.5, topY + 2);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Curved outer trident prongs
  ctx.strokeStyle = '#f5e2a6';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(cx - 15, topY - 6);
  ctx.quadraticCurveTo(cx - 13, topY + 10, cx, topY + 10);
  ctx.quadraticCurveTo(cx + 13, topY + 10, cx + 15, topY - 6);
  ctx.stroke();

  // Circular Iron/Bronze Sulde Collar Ring (挂纛圆环)
  const collarY = topY + 26;
  ctx.strokeStyle = '#e8d49c';
  ctx.lineWidth = 2.0;
  ctx.beginPath();
  ctx.ellipse(cx, collarY, 17, 5.5, 0, 0, Math.PI * 2);
  ctx.stroke();

  // Nine Wind-Whipped White Yak-Tail / Horsehair Streamers (九尾白纛) billowing vigorously rightward!
  const tailCount = 9;
  for (let i = 0; i < tailCount; i++) {
    const u = i / (tailCount - 1); // 0..1
    const attachX = cx - 14 + u * 28;
    const attachY = collarY + Math.sin(u * Math.PI) * 3.5;
    const tailLen = (54 + (i % 3) * 18 + Math.sin(u * Math.PI) * 20) * easeRise;
    const windLift = -4 + u * 22;

    const grad = ctx.createLinearGradient(attachX, attachY, attachX + tailLen, attachY + windLift);
    grad.addColorStop(0, 'rgba(255, 252, 240, 0.94)');
    grad.addColorStop(0.45, 'rgba(224, 240, 255, 0.82)');
    grad.addColorStop(0.85, 'rgba(242, 222, 162, 0.45)');
    grad.addColorStop(1, 'rgba(182, 214, 250, 0)');

    ctx.strokeStyle = grad;
    ctx.lineWidth = 2.6 - (i % 2) * 0.55;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(attachX, attachY);
    const segs = 12;
    for (let s = 1; s <= segs; s++) {
      const t = s / segs;
      const flutter = Math.sin(time * 9.5 - t * 5.2 + i * 0.9) * (3 + t * 11);
      const px = attachX + t * tailLen;
      const py = attachY + t * windLift + flutter;
      ctx.lineTo(px, py);
    }
    ctx.stroke();
  }

  ctx.restore();
}

/**
 * Draw Vast Golden Eurasian Cartographic Latitude/Longitude Meridian Arcs & Silk Road Yam
 * Relay Beacon Nodes igniting across the upper Eternal Blue Sky from East Asia to the Black Sea!
 */
function drawEurasianCartographyAndYam(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  time: number,
  sweepProgress: number,
  alpha: number
): void {
  if (alpha <= 0.01 || sweepProgress <= 0.01) return;

  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.globalCompositeOperation = 'lighter';

  // 1. Cartographic Latitude & Longitude Meridian Grid arching across the upper sky
  const latCount = 4;
  for (let i = 0; i < latCount; i++) {
    const baseY = h * (0.14 + i * 0.115);
    const archDip = -26 - i * 12;
    const sweep = smoothstep(i * 0.08, 0.55 + i * 0.1, sweepProgress);
    if (sweep <= 0.01) continue;

    ctx.strokeStyle =
      i === 1
        ? `rgba(242, 216, 138, ${(0.38 * sweep).toFixed(3)})`
        : `rgba(148, 198, 248, ${(0.22 * sweep).toFixed(3)})`;
    ctx.lineWidth = i === 1 ? 1.15 : 0.75;
    if (i % 2 === 0) ctx.setLineDash([4, 6]);
    ctx.beginPath();
    // Draw progressively East-to-West (right to left, tracing the Mongol expansion across Eurasia!)
    const startU = 0.94;
    const endU = lerp(0.94, 0.06, easeOutCubic(sweep));
    const steps = 28;
    for (let s = 0; s <= steps; s++) {
      const frac = s / steps;
      const u = lerp(startU, endU, frac);
      const x = u * w;
      const y = baseY + Math.sin(u * Math.PI) * archDip;
      if (s === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
    ctx.setLineDash([]);
  }

  // Subtle curved longitude meridians fanning downward from polar zenith
  for (let m = 0; m < 7; m++) {
    const u = 0.14 + (m / 6) * 0.72;
    const mx = u * w;
    const sway = (u - 0.5) * w * 0.24;
    ctx.strokeStyle = `rgba(132, 182, 236, ${(0.14 * sweepProgress).toFixed(3)})`;
    ctx.lineWidth = 0.7;
    ctx.beginPath();
    ctx.moveTo(w * 0.5 + sway * 0.45, h * 0.03);
    ctx.quadraticCurveTo(mx + sway * 0.12, h * 0.28, mx, h * 0.56);
    ctx.stroke();
  }

  // 2. Glowing Great-Circle Silk Road Yam (驿站) Relay Arcs & Igniting Beacon Nodes (East -> West)
  const nodes = EURASIAN_YAM_NODES.map((n) => ({
    x: n.u * w,
    y: n.v * h,
    major: n.major,
  }));

  for (let i = 0; i < nodes.length - 1; i++) {
    const segStart = i / (nodes.length - 1);
    const segEnd = (i + 1) / (nodes.length - 1);
    const segT = smoothstep(segStart * 0.72, segEnd * 0.78 + 0.14, sweepProgress);
    if (segT <= 0.01) continue;

    const a = nodes[i];
    const b = nodes[i + 1];
    const ctrlX = (a.x + b.x) * 0.5;
    const ctrlY = Math.min(a.y, b.y) - 26;

    // Draw partial quadratic Bezier curve up to segT
    const arcGrad = ctx.createLinearGradient(a.x, a.y, b.x, b.y);
    arcGrad.addColorStop(0, 'rgba(255, 242, 192, 0.88)');
    arcGrad.addColorStop(0.5, 'rgba(242, 206, 114, 0.94)');
    arcGrad.addColorStop(1, 'rgba(164, 214, 255, 0.85)');
    ctx.strokeStyle = arcGrad;
    ctx.lineWidth = 1.85;
    ctx.beginPath();
    const steps = 18;
    for (let s = 0; s <= steps; s++) {
      const t = (s / steps) * easeOutCubic(segT);
      const mt = 1 - t;
      const px = mt * mt * a.x + 2 * mt * t * ctrlX + t * t * b.x;
      const py = mt * mt * a.y + 2 * mt * t * ctrlY + t * t * b.y;
      if (s === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();
  }

  // Igniting Golden Yam Relay Beacons
  for (let i = 0; i < nodes.length; i++) {
    const igniteAt = (i / Math.max(1, nodes.length - 1)) * 0.75;
    const nodeT = smoothstep(igniteAt, igniteAt + 0.18, sweepProgress);
    if (nodeT <= 0.01) continue;
    const n = nodes[i];
    const pulse = 0.82 + 0.18 * Math.sin(time * 5.2 + i * 1.4);
    const r = (n.major ? 14 : 9) * pulse;

    const glow = ctx.createRadialGradient(n.x, n.y, 0.5, n.x, n.y, r);
    glow.addColorStop(0, `rgba(255, 252, 232, ${(0.96 * nodeT).toFixed(3)})`);
    glow.addColorStop(0.45, `rgba(244, 212, 122, ${(0.55 * nodeT).toFixed(3)})`);
    glow.addColorStop(1, 'rgba(130, 186, 246, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(n.x, n.y, r, 0, Math.PI * 2);
    ctx.fill();

    drawFourPointStar(ctx, n.x, n.y, n.major ? 6.2 : 4.2, time * 0.6, '#fff7dc', nodeT * 0.94);
  }

  ctx.restore();
}

/**
 * Draw Act 3 Sweeping Wind-Carved Silver-Gold Ribbons, Recurve Bow Arcs & Eternal Sky Emblem
 * converging majestically into the Tengri Sapphire-Silver-Gold UR Card Silhouette!
 */
function drawAct3TengriConvergence(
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

  const reveal = easeOutCubic(smoothstep(0.0, 0.55, act3Progress));
  const outerFade = 1 - smoothstep(0.62, 1.0, convergeProgress) * 0.62;

  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.globalCompositeOperation = 'lighter';

  // 1. Symmetrical Mongol Composite Recurve Bow Arcs bracing left & right of the emerging card
  for (const side of [-1, 1]) {
    const bowDist = cardW * lerp(0.84, 0.54, easeInOutSine(convergeProgress));
    const bx = cx + side * bowDist;
    const bowHalfH = cardH * 0.44 * reveal;

    const bowGrad = ctx.createLinearGradient(bx, cy - bowHalfH, bx, cy + bowHalfH);
    bowGrad.addColorStop(0, 'rgba(164, 212, 255, 0.25)');
    bowGrad.addColorStop(0.5, `rgba(246, 228, 172, ${(0.88 * outerFade).toFixed(3)})`);
    bowGrad.addColorStop(1, 'rgba(164, 212, 255, 0.25)');

    ctx.strokeStyle = bowGrad;
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.moveTo(bx - side * 12, cy - bowHalfH);
    ctx.quadraticCurveTo(bx + side * 26, cy - bowHalfH * 0.45, bx + side * 6, cy);
    ctx.quadraticCurveTo(bx + side * 26, cy + bowHalfH * 0.45, bx - side * 12, cy + bowHalfH);
    ctx.stroke();

    // Taut silver bowstring converging inward
    ctx.strokeStyle = `rgba(214, 236, 255, ${(0.42 * outerFade).toFixed(3)})`;
    ctx.lineWidth = 0.85;
    ctx.beginPath();
    ctx.moveTo(bx - side * 12, cy - bowHalfH);
    ctx.lineTo(bx - side * 12, cy + bowHalfH);
    ctx.stroke();
  }

  // 2. Sweeping Wind-Carved Silver-Gold Spiral Ribbons converging onto the 4 card corners
  const corners = [
    { x: rx, y: ry },
    { x: rx + cardW, y: ry },
    { x: rx + cardW, y: ry + cardH },
    { x: rx, y: ry + cardH },
  ];

  for (let i = 0; i < corners.length; i++) {
    const c = corners[i];
    const startScale = lerp(1.9, 1.0, easeInOutSine(convergeProgress));
    const sx = cx + (c.x - cx) * startScale - 42 * (1 - convergeProgress);
    const sy = cy + (c.y - cy) * startScale;

    const vecGrad = ctx.createLinearGradient(sx, sy, c.x, c.y);
    vecGrad.addColorStop(0, 'rgba(92, 156, 230, 0)');
    vecGrad.addColorStop(0.5, `rgba(218, 236, 255, ${(0.72 * reveal).toFixed(3)})`);
    vecGrad.addColorStop(1, `rgba(246, 224, 152, ${(0.94 * reveal).toFixed(3)})`);

    ctx.strokeStyle = vecGrad;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.quadraticCurveTo((sx + c.x) * 0.5, (sy + c.y) * 0.5 - 16 * (1 - convergeProgress), c.x, c.y);
    ctx.stroke();

    // Ulzii Endless-Knot diamond glint locking onto each corner
    if (convergeProgress > 0.16) {
      const lockA = smoothstep(0.16, 0.8, convergeProgress);
      const d = 8.5 * (1.35 - lockA * 0.35);
      ctx.strokeStyle = `rgba(242, 228, 188, ${(0.9 * lockA).toFixed(3)})`;
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.moveTo(c.x, c.y - d);
      ctx.lineTo(c.x + d, c.y);
      ctx.lineTo(c.x, c.y + d);
      ctx.lineTo(c.x - d, c.y);
      ctx.closePath();
      ctx.stroke();
    }
  }

  // 3. Descending Eternal Sky Solar-Crescent Crown locking above top center of card frame
  const crownY = lerp(cy - cardH * 0.72, ry - 12, easeInOutSine(convergeProgress));
  ctx.strokeStyle = `rgba(242, 228, 188, ${(0.84 * reveal).toFixed(3)})`;
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.arc(cx, crownY, 13, 0.14 * Math.PI, 0.86 * Math.PI);
  ctx.stroke();
  ctx.fillStyle = `rgba(255, 248, 218, ${(0.92 * reveal).toFixed(3)})`;
  ctx.beginPath();
  ctx.arc(cx, crownY - 2, 4.2, 0, Math.PI * 2);
  ctx.fill();

  // 4. Converging Tengri Sapphire, Weathered Silver & Sun-Bleached Gold Card Frame
  drawConvergingCardFrame(
    ctx,
    w,
    cx,
    cy,
    convergeProgress,
    '#e4f0ff',
    '#6ba6e8',
    '#f2dc96'
  );

  ctx.restore();
}

/**
 * Exclusive 4-Act Flagship Cinematic for Genghis Khan (UR · 成吉思汗 · 苍穹之下)
 *
 * Wall-clock synced timeline (~8.20s) + clamped deltaTime physics:
 * - Act 1: Boundless low-horizon Mongolian steppe beneath Eternal Blue Sky (Tengri), parting storm clouds,
 *          lone golden crescent-and-sun halo, sweeping wind ribbons & bending silver-tipped grass
 * - Act 2: Sweeping rightward panorama, parallax herd of animated galloping steppe cavalry & mounted archers,
 *          Nine-Yak-Tail White Banner (Sulde) & igniting golden Eurasian cartographic Yam relay meridians
 * - Act 3: Wind-carved silver-gold ribbons, recurve bow arcs & Eternal Sky emblem forging into card frame
 * - Act 4 -> Triumph: Immense crisp azure-gold steppe sunrise -> weighted 3D Genghis Khan UR card -> settling wind-sparks & rAF stop
 */
export const GenghisKhanRevealStage: React.FC<RevealStageProps> = ({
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
  const [beat, setBeat] = useState<KhanBeat>(reducedMotion ? 'act1' : 'extract');
  const [heroFlipped, setHeroFlipped] = useState(false);
  const [cardVisible, setCardVisible] = useState(false);
  const [headerVisible, setHeaderVisible] = useState(false);
  const [controlsReady, setControlsReady] = useState(false);
  const [epigraphMode, setEpigraphMode] = useState<'none' | 'storm' | 'tengri'>('none');
  const [darknessLevel, setDarknessLevel] = useState(0);
  const [dawnRadius, setDawnRadius] = useState(0);
  const [climaxBloom, setClimaxBloom] = useState(0);
  const [act2MarginaliaAlpha, setAct2MarginaliaAlpha] = useState(0);
  const [cinematicRafActive, setCinematicRafActive] = useState(true);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const cameraContainerRef = useRef<HTMLDivElement>(null);
  const cameraRef = useRef(new CameraRig());
  const windSparksRef = useRef<WindSpark[]>([]);
  const motesRef = useRef<SteppeMote[]>([]);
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
    setEpigraphMode('tengri');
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
    setEpigraphMode('storm');
    setCardVisible(false);
    setHeaderVisible(false);
    setControlsReady(false);
    soundEngine.playUrThemeCue('genghiskhan', 'act1');

    const t1 = window.setTimeout(() => {
      if (skippedRef.current) return;
      setBeat('act2');
      setAct2MarginaliaAlpha(0.88);
      soundEngine.playUrThemeCue('genghiskhan', 'act2');
    }, 750);

    const t2 = window.setTimeout(() => {
      if (skippedRef.current) return;
      setBeat('act4');
      setAct2MarginaliaAlpha(0);
      setDarknessLevel(0);
      setDawnRadius(1);
      setEpigraphMode('tengri');
      setCardVisible(true);
      setHeaderVisible(true);
      soundEngine.playUrThemeCue('genghiskhan', 'act4');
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

  // Full wall-clock-synced timeline + clamped dt physics 4-Act Cinematic Engine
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
    // Seed sweeping silver steppe wind streaks
    windSparksRef.current = Array.from({ length: 48 }, () => ({
      x: Math.random() * initSize.w,
      y: initSize.h * (0.08 + Math.random() * 0.8),
      vx: 160 + Math.random() * 240,
      vy: (Math.random() - 0.5) * 26,
      len: 8 + Math.random() * 22,
      alpha: 0.18 + Math.random() * 0.45,
      phase: Math.random() * Math.PI * 2,
    }));

    const spawnSteppeMotes = (cx: number, cy: number) => {
      const palette = ['#f5faff', '#b4d6fa', '#7ab2ee', '#f6e4aa', '#fff8df'];
      const list: SteppeMote[] = [];
      for (let i = 0; i < 60; i++) {
        const ang = (Math.PI * 2 * i) / 60 + (Math.random() - 0.5) * 0.16;
        const speed = 115 + Math.random() * 320;
        list.push({
          x: cx + (Math.random() - 0.5) * 26,
          y: cy + (Math.random() - 0.5) * 26,
          vx: Math.cos(ang) * speed + 45, // subtle eastern steppe tailwind drift
          vy: Math.sin(ang) * speed - 22,
          size: 2.6 + Math.random() * 3.8,
          color: palette[i % palette.length],
          age: 0,
          maxAge: 1.45 + Math.random() * 1.15,
          rot: Math.random() * Math.PI * 2,
          rotVel: (Math.random() - 0.5) * 4.4,
          kind: i % 3 === 0 ? 'spark' : i % 3 === 1 ? 'diamond' : 'star',
        });
      }
      motesRef.current = list;
    };

    const fired = {
      extract: false,
      breach: false,
      act1: false,
      act2: false,
      act2PanShift: false,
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
        soundEngine.playUrThemeCue('genghiskhan', 'breach');
        camera.triggerImpulse(2.8);
        camera.setTarget(1.03, 0, 0);
      }
      if (!fired.act1 && elapsed >= T_ACT1) {
        fired.act1 = true;
        setBeat('act1');
        setEpigraphMode('storm');
        soundEngine.playUrThemeCue('genghiskhan', 'act1');
        camera.setTarget(1.045, 6, 4);
      }
      if (!fired.act2 && elapsed >= T_ACT2) {
        fired.act2 = true;
        setBeat('act2');
        soundEngine.playUrThemeCue('genghiskhan', 'act2');
        camera.triggerImpulse(2.8);
        // Sweeping rightward panoramic camera tracking alongside the galloping cavalry!
        camera.setTarget(1.03, -12, 0);
      }
      if (!fired.act2PanShift && elapsed >= T_ACT2 + 0.95) {
        fired.act2PanShift = true;
        camera.setTarget(1.025, 8, -2);
      }
      if (!fired.act3 && elapsed >= T_ACT3) {
        fired.act3 = true;
        setBeat('act3');
        setEpigraphMode('none');
        soundEngine.playUrThemeCue('genghiskhan', 'act3');
        camera.setTarget(1.04, 0, 0);
      }
      if (!fired.act4 && elapsed >= T_ACT4) {
        fired.act4 = true;
        setBeat('act4');
        setEpigraphMode('tengri');
        soundEngine.playUrThemeCue('genghiskhan', 'act4');
        camera.triggerImpulse(3.1);
        camera.setTarget(1.03, 0, 0);
        spawnSteppeMotes(cx, cy);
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

      // ===== 3. BACKDROP DARKNESS, RADIAL DAWN, CLIMAX BLOOM & MARGINALIA =====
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
        nextBloom = Number((rise * fall * 0.88).toFixed(2));
      }
      if (Math.abs(nextBloom - lastBloom) >= 0.02) {
        lastBloom = nextBloom;
        setClimaxBloom(nextBloom);
      }

      const msIn = smoothstep(T_ACT2 + 0.24, T_ACT2 + 0.72, elapsed);
      const msOut = 1 - smoothstep(T_ACT3 - 0.22, T_ACT3 + 0.2, elapsed);
      const nextMs = Number((msIn * msOut).toFixed(2));
      if (Math.abs(nextMs - lastMarginalia) >= 0.02) {
        lastMarginalia = nextMs;
        setAct2MarginaliaAlpha(nextMs);
      }

      // ===== 4. CONTINUOUS HIGH-DPI CANVAS COMPOSITION =====
      ctx.clearRect(0, 0, w, h);

      // --- ACTS 1–2 CONTINUOUS STEPPE WORLD: ETERNAL SKY, WIND RIBBONS & HORIZON ---
      if (elapsed >= T_ACT1 - 0.18 && elapsed <= T_ACT3 + 0.65) {
        const worldIn = smoothstep(T_ACT1 - 0.14, T_ACT1 + 0.3, elapsed);
        const worldOut = 1 - smoothstep(T_ACT3 + 0.04, T_ACT3 + 0.58, elapsed);
        const worldAlpha = worldIn * worldOut;

        const cloudParting = smoothstep(T_ACT1 + 0.15, T_ACT2 + 0.45, elapsed);
        const windIntensity = smoothstep(T_ACT1, T_ACT2 + 0.4, elapsed);

        // 1. Eternal Blue Sky Storm Clouds parting around Golden Crescent-and-Sun Halo
        drawTengriStormSkyAndHalo(ctx, w, h, cx, elapsed, cloudParting, worldAlpha);

        // 2. Sweeping Horizontal Wind Streaks & Ribbons
        drawSteppeWindRibbons(ctx, w, h, elapsed, windIntensity, worldAlpha);

        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        for (const sp of windSparksRef.current) {
          sp.x += sp.vx * (0.7 + windIntensity * 0.65) * dt;
          sp.y += (sp.vy + Math.sin(elapsed * 2.5 + sp.phase) * 14) * dt;
          if (sp.x > w + 40) {
            sp.x = -30;
            sp.y = h * (0.08 + Math.random() * 0.76);
          }
          const a = sp.alpha * worldAlpha;
          if (a <= 0.01) continue;
          ctx.strokeStyle = `rgba(220, 238, 255, ${a.toFixed(3)})`;
          ctx.lineWidth = 1.0;
          ctx.beginPath();
          ctx.moveTo(sp.x - sp.len, sp.y);
          ctx.lineTo(sp.x, sp.y);
          ctx.stroke();
        }
        ctx.restore();

        // 3. ACT 2: GOLDEN EURASIAN CARTOGRAPHIC ARCS & SILK ROAD YAM RELAY NODES
        if (elapsed >= T_ACT2 - 0.12) {
          const mapIn = smoothstep(T_ACT2 - 0.08, T_ACT2 + 0.25, elapsed);
          const mapOut = 1 - smoothstep(T_ACT3 - 0.06, T_ACT3 + 0.44, elapsed);
          const mapSweep = clamp01((elapsed - T_ACT2) / (T_ACT3 - T_ACT2 - 0.25));
          drawEurasianCartographyAndYam(ctx, w, h, elapsed, mapSweep, mapIn * mapOut);
        }

        // 4. Low-Horizon Mongolian Steppe & Windswept Silver-Tipped Grass
        const horizonY = drawSteppeHorizonAndGrass(ctx, w, h, elapsed, windIntensity, worldAlpha);

        // 5. ACT 2: PARALLAX GALLOPING CAVALRY HERD & NINE-YAK-TAIL SULDE BANNER
        if (elapsed >= T_ACT2 - 0.16) {
          const cavIn = smoothstep(T_ACT2 - 0.14, T_ACT2 + 0.24, elapsed);
          const cavOut = 1 - smoothstep(T_ACT3 - 0.04, T_ACT3 + 0.48, elapsed);
          const cavAlpha = cavIn * cavOut;
          const act2Time = Math.max(0, elapsed - (T_ACT2 - 0.16));
          const suldeRise = smoothstep(T_ACT2 + 0.04, T_ACT2 + 0.72, elapsed);
          const unitScale = w < 520 ? 0.68 : w < 820 ? 0.85 : 1.02;

          // Back parallax cavalry layer (behind the Sulde banner, misty indigo-silver)
          for (const r of STEPPE_CAVALRY) {
            if (r.layer !== 0) continue;
            const normX = ((r.baseX + act2Time * r.travelSpeed + 0.2) % 1.35) - 0.16;
            const rx = normX * w;
            const ry = horizonY - 4 + r.yOffset;
            drawGallopingMongolRider(
              ctx,
              rx,
              ry,
              r.scale * unitScale,
              act2Time * r.strideSpeed + r.phaseOffset,
              r.role,
              'rgba(14, 30, 56, 0.86)',
              'rgba(176, 214, 252, 0.52)',
              cavAlpha * 0.82
            );
          }

          // Monumental Nine-Yak-Tail White Banner (Sulde) rising proudly at center
          const suldeH = Math.min(h * 0.42, 240);
          drawNineTailSuldeBanner(
            ctx,
            cx,
            horizonY + 26,
            suldeH,
            elapsed,
            suldeRise,
            cavAlpha
          );

          // Heroic foreground cavalry layer (in front of horizon, razor-crisp silver-gold rim!)
          for (const r of STEPPE_CAVALRY) {
            if (r.layer !== 1) continue;
            const normX = ((r.baseX + act2Time * r.travelSpeed + 0.22) % 1.42) - 0.2;
            const rx = normX * w;
            const ry = horizonY + 14 + r.yOffset;
            drawGallopingMongolRider(
              ctx,
              rx,
              ry,
              r.scale * unitScale,
              act2Time * r.strideSpeed + r.phaseOffset,
              r.role,
              '#071122',
              'rgba(246, 232, 184, 0.78)',
              cavAlpha
            );
          }
        }
      }

      // --- ACT 3: WIND-CARVED RIBBONS, RECURVE BOW ARCS & TENGRI CARD CONVERGENCE ---
      if (elapsed >= T_ACT3 - 0.1 && elapsed <= T_CARD_EMERGE + 0.24) {
        const a3In = smoothstep(T_ACT3 - 0.08, T_ACT3 + 0.22, elapsed);
        const a3Out = 1 - smoothstep(T_ACT4 - 0.04, T_CARD_EMERGE + 0.18, elapsed);
        const act3Progress = clamp01((elapsed - T_ACT3) / (T_ACT4 - T_ACT3));
        const convergeProgress = smoothstep(T_ACT4 - 0.74, T_ACT4, elapsed);

        drawAct3TengriConvergence(
          ctx,
          w,
          cx,
          cy,
          act3Progress,
          convergeProgress,
          a3In * a3Out
        );
      }

      // --- ACT 4 -> TRIUMPH: SILVER STEPPE WIND-SPARKS SETTLING CLEANLY ---
      let motesStillAlive = false;
      if (elapsed >= T_ACT4 && motesRef.current.length > 0) {
        const alive: SteppeMote[] = [];
        const drag = Math.exp(-dt * 2.5);
        for (const m of motesRef.current) {
          m.age += dt;
          if (m.age >= m.maxAge) continue;
          m.vx = m.vx * drag + 16 * dt; // gentle breeze carry
          m.vy = m.vy * drag + 28 * dt;
          m.x += m.vx * dt;
          m.y += m.vy * dt;
          m.rot += m.rotVel * dt;

          const life = 1 - m.age / m.maxAge;
          const alpha = Math.pow(life, 1.35) * 0.88;

          if (m.kind === 'spark') {
            ctx.save();
            ctx.globalAlpha = alpha;
            ctx.strokeStyle = m.color;
            ctx.lineWidth = 1.4;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(m.x - m.vx * 0.035, m.y - m.vy * 0.035);
            ctx.lineTo(m.x, m.y);
            ctx.stroke();
            ctx.restore();
          } else if (m.kind === 'diamond') {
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
            drawFourPointStar(ctx, m.x, m.y, m.size, m.rot, m.color, alpha);
          }
          alive.push(m);
        }
        motesRef.current = alive;
        motesStillAlive = alive.length > 0;
      }

      // Stop rAF completely once Triumph settles (0% idle canvas CPU!)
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
      data-testid="genghiskhan-reveal-stage"
      data-reveal-beat={beat}
      data-cinematic-raf={cinematicRafActive ? 'true' : 'false'}
      className={
        isFullCinemaDark
          ? 'fixed inset-0 z-50 pt-16 light-museum-table overflow-hidden flex flex-col items-center justify-center'
          : 'relative flex-1 w-full min-h-[calc(100vh-4rem)] overflow-hidden flex flex-col items-center justify-center'
      }
    >
      {/* ================= ETERNAL BLUE SKY STORM (#06101f) -> AZURE-GOLD STEPPE SUNRISE ================= */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          opacity: darknessLevel,
          background:
            dawnRadius > 0.01
              ? `radial-gradient(circle at 50% 48%, rgba(242, 248, 255, 0) ${(dawnRadius * 48).toFixed(1)}%, rgba(14, 34, 68, 0.9) ${(dawnRadius * 74 + 18).toFixed(1)}%, #06101f 100%)`
              : 'radial-gradient(ellipse 76% 64% at 50% 34%, #12284d 0%, #091830 48%, #06101f 100%)',
        }}
      />

      {/* Quiet Crisp Azure-Gold Steppe Gallery Halo behind settled card */}
      <div
        className="absolute inset-0 pointer-events-none transition-opacity duration-700"
        style={{
          opacity: cardVisible ? (beat === 'triumph' ? 0.58 : 0.85) : 0,
          background:
            'radial-gradient(circle 460px at 50% 48%, rgba(242, 249, 255, 0.8) 0%, rgba(134, 186, 242, 0.24) 42%, rgba(236, 210, 134, 0.14) 68%, transparent 82%)',
        }}
      />

      {/* Back-Stage Crisp Azure-Gold Sunrise Climax Bloom (behind card) */}
      {climaxBloom > 0.01 && (
        <div
          className="absolute inset-0 pointer-events-none z-10"
          style={{
            opacity: climaxBloom,
            background:
              'radial-gradient(circle 540px at 50% 48%, rgba(252, 254, 255, 0.96) 0%, rgba(154, 206, 252, 0.52) 40%, rgba(244, 222, 148, 0.3) 72%, transparent 100%)',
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

        {/* PHASE 0: PHYSICAL CARD EXTRACTION & TENGRI SAPPHIRE-SILVER UR BREACH */}
        {showExtractionCard && !reducedMotion && (
          <UrExtractionOverlay
            pack={pack}
            totalCards={totalCards}
            runId={runId}
            isBreached={isBreached}
            breachAccentHex="#cbe2fc"
            breachGlowRgba="rgba(96, 158, 228, 0.6)"
            breachLabel="✦ 检测到长生天草原共鸣 · UR 苍穹档案苏醒"
          />
        )}

        {/* ACT 2 EURASIAN MARGINALIA OVERLAY (SUBTLE STERLING-SILVER & SUN-GOLD INK) */}
        {act2MarginaliaAlpha > 0.01 && (
          <div
            className="absolute inset-0 pointer-events-none z-20 flex items-center justify-center"
            style={{ opacity: act2MarginaliaAlpha }}
            aria-hidden="true"
          >
            <div className="relative w-full max-w-4xl h-[440px] px-6">
              <div className="hidden sm:block absolute top-10 left-6 sm:left-10">
                <div className="font-mono-archival text-xs sm:text-sm font-semibold tracking-[0.22em] text-[#e4f0ff]/92">
                  ONON RIVER · 1206
                </div>
                <div className="font-editorial italic text-xs sm:text-sm tracking-[0.16em] text-[#f2dc96]/80 mt-1">
                  KURULTAI · Činggis Qan
                </div>
              </div>

              <div className="absolute top-10 right-6 sm:right-10 text-right">
                <div className="font-serif text-sm sm:text-base font-semibold tracking-[0.2em] text-[#fff6dc]/92">
                  TENGRI · 长生天之下
                </div>
                <div className="font-mono-archival text-[10px] sm:text-xs tracking-[0.18em] text-[#b4d6fa]/82 mt-1">
                  PAX MONGOLICA
                </div>
              </div>

              <div className="hidden sm:block absolute bottom-16 left-10">
                <div className="font-serif text-xs tracking-[0.22em] text-[#d6e8ff]/78">
                  九尾苏勒德 · 草原铁骑
                </div>
              </div>

              <div className="hidden sm:block absolute bottom-16 right-10 text-right">
                <div className="font-mono-archival text-xs tracking-[0.18em] text-[#f2dc96]/78">
                  YAM RELAY · KARAKORUM → BLACK SEA
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ACT 4 & QUIET MUSEUM APPRECIATION: WEIGHTED 3D GENGHIS KHAN UR CARD */}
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
            epigraph="“长生天之下，风掠万里草原，马蹄踏通欧亚苍穹。”"
            inspectionHint="拖动倾斜细赏苍穹银青铜倒角与倾角显现的欧亚驿道、黄金牌符及铁骑隐藏烫金 · 点击或横滑翻看背面档案"
            themeAccentColor="#254a7a"
            onViewAllResults={onViewAllResults}
            onDrawAgain={onDrawAgain}
          />
        )}
      </div>

      {/* ================= EDITORIAL SUBTITLE LAYER ================= */}
      {epigraphMode === 'storm' && !cardVisible && (
        <div
          data-testid="genghiskhan-act-subtitle"
          className="absolute bottom-12 sm:bottom-16 inset-x-4 z-30 flex flex-col items-center text-center pointer-events-none"
        >
          <p className="font-editorial italic text-base sm:text-xl tracking-[0.22em] text-[#e4f0ff]/92 drop-shadow-[0_2px_16px_rgba(6,16,31,0.92)] transition-opacity duration-700">
            “风暴掠过斡难河畔，苍穹之下万马奔腾……”
          </p>
        </div>
      )}

      {epigraphMode === 'tengri' && !headerVisible && (
        <div
          data-testid="genghiskhan-dawn-epigraph"
          className="absolute bottom-12 sm:bottom-16 inset-x-4 z-30 flex flex-col items-center text-center pointer-events-none"
        >
          <p className="ur-banner-reveal font-editorial italic text-base sm:text-xl tracking-[0.2em] text-[#1f4474] drop-shadow-[0_2px_18px_rgba(244,250,255,0.96)]">
            “长生天之下，风掠万里草原，马蹄踏通欧亚苍穹。”
          </p>
        </div>
      )}

      {/* ================= SKIP CINEMATIC BUTTON ================= */}
      {showSkip && <UrSkipButton darknessLevel={darknessLevel} onSkip={jumpToQuietTriumph} />}
    </div>
  );
};
