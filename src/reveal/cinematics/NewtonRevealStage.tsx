import React, { useCallback, useEffect, useRef, useState } from 'react';
import { CharacterCard3D } from '../../components/CharacterCard3D';
import { TactilePack3D } from '../../components/TactilePack3D';
import { soundEngine } from '../../engine/soundEngine';
import { CameraRig } from '../cameraRig';
import { RevealParticleEngine } from '../particleEngine';
import { useRevealPresentation } from '../revealPresentationContext';
import type { RevealStageProps } from '../types';
import { UrSkipButton } from './shared/UrCinematicShell';

type NewtonBeat = 'extract' | 'breach' | 'act1' | 'act2' | 'act3' | 'act4' | 'triumph';

// Seamless single-shot narrative timeline (wall-clock seconds, total ~8.15s with unhurried Act 4 arrival)
const T_BREACH = 0.78;
const T_ACT1 = 1.45; // 万物沉寂：黑暗聚光灯 + 苹果坠落
const T_ACT2 = 3.00; // 万物有律：轨迹延展为天体轨道 + 无序转有序 + 原理公式手稿
const T_ACT3 = 4.75; // 分解光明：真实玻璃三棱镜 + 连续可见光谱 + 汇聚为闪卡全息纹饰
const T_ACT4 = 6.35; // 于是一切遂成光明：径向破晓展开 + 诗句先现
const T_CARD_EMERGE = 6.55; // 卡牌晚 0.20s 自光芒中庄严浮现，历时 1.85s 慢速重感定格
const T_TRIUMPH = 8.20; // 背景彻底收束，按钮轻柔浮现，进入安静博物馆鉴赏环境

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

/**
 * Draw a gallery-sculpted orchard apple lit by an overhead spotlight (Rembrandt museum style).
 * Visually unmistakable as Newton even with all text hidden.
 */
function drawSpotlightApple(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  alpha: number,
  goldShift: number
): void {
  if (alpha <= 0.01 || radius <= 1) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.globalAlpha = alpha;

  // Soft warm rim aura under spotlight
  const halo = ctx.createRadialGradient(0, -radius * 0.25, radius * 0.2, 0, 0, radius * 2.6);
  halo.addColorStop(0, `rgba(255, 224, 148, ${(0.3 + goldShift * 0.36).toFixed(3)})`);
  halo.addColorStop(0.52, `rgba(186, 108, 44, ${(0.12 + goldShift * 0.14).toFixed(3)})`);
  halo.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(0, 0, radius * 2.6, 0, Math.PI * 2);
  ctx.fill();

  // Organic classic apple silhouette (dual-lobed top & tapered base)
  ctx.beginPath();
  ctx.moveTo(0, -radius * 0.72);
  ctx.bezierCurveTo(
    radius * 0.42,
    -radius * 1.12,
    radius * 1.16,
    -radius * 0.7,
    radius * 0.96,
    radius * 0.14
  );
  ctx.bezierCurveTo(
    radius * 0.82,
    radius * 0.78,
    radius * 0.36,
    radius * 1.06,
    0,
    radius * 0.86
  );
  ctx.bezierCurveTo(
    -radius * 0.36,
    radius * 1.06,
    -radius * 0.82,
    radius * 0.78,
    -radius * 0.96,
    radius * 0.14
  );
  ctx.bezierCurveTo(
    -radius * 1.16,
    -radius * 0.7,
    -radius * 0.42,
    -radius * 1.12,
    0,
    -radius * 0.72
  );
  ctx.closePath();

  // Deep Rembrandt crimson-gold surface gradient -> transitions into luminous golden core at nadir
  const bodyGrad = ctx.createRadialGradient(
    -radius * 0.26,
    -radius * 0.38,
    radius * 0.1,
    0,
    radius * 0.1,
    radius * 1.18
  );
  if (goldShift < 0.5) {
    bodyGrad.addColorStop(0, '#ffd48a');
    bodyGrad.addColorStop(0.28, '#c94332');
    bodyGrad.addColorStop(0.68, '#6e1612');
    bodyGrad.addColorStop(1, '#260706');
  } else {
    bodyGrad.addColorStop(0, '#fffdf0');
    bodyGrad.addColorStop(0.35, '#f6d274');
    bodyGrad.addColorStop(0.75, '#b8761c');
    bodyGrad.addColorStop(1, '#522c09');
  }
  ctx.fillStyle = bodyGrad;
  ctx.fill();

  // Crisp overhead spotlight crescent specular reflection
  ctx.strokeStyle = `rgba(255, 244, 212, ${(0.62 + goldShift * 0.32).toFixed(3)})`;
  ctx.lineWidth = Math.max(1.2, radius * 0.08);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(-radius * 0.22, -radius * 0.24, radius * 0.55, Math.PI * 1.08, Math.PI * 1.56);
  ctx.stroke();

  // Subtle curved stem & gold-edged leaf (fades cleanly as apple turns into sun core)
  if (goldShift < 0.75) {
    const stemAlpha = 1 - goldShift / 0.75;
    ctx.globalAlpha = alpha * stemAlpha;
    ctx.strokeStyle = '#9c7848';
    ctx.lineWidth = Math.max(1.6, radius * 0.09);
    ctx.beginPath();
    ctx.moveTo(0, -radius * 0.7);
    ctx.quadraticCurveTo(radius * 0.08, -radius * 1.15, radius * 0.28, -radius * 1.28);
    ctx.stroke();

    ctx.fillStyle = '#c89e48';
    ctx.beginPath();
    ctx.moveTo(radius * 0.12, -radius * 0.96);
    ctx.quadraticCurveTo(radius * 0.62, -radius * 1.28, radius * 0.74, -radius * 0.86);
    ctx.quadraticCurveTo(radius * 0.36, -radius * 0.76, radius * 0.12, -radius * 0.96);
    ctx.fill();
  }

  ctx.restore();
}

/**
 * Draw a photographic, softly feathered volumetric theater spotlight (zero sharp polygonal seams!).
 */
function drawSoftVolumetricSpotlight(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  cx: number,
  alpha: number
): void {
  if (alpha <= 0.01) return;
  const topW = Math.min(w * 0.06, 46);
  const botW = Math.min(w * 0.28, 230);

  ctx.save();
  ctx.globalCompositeOperation = 'lighter';

  // Soft volumetric outer beam via native Canvas Gaussian blur (silky museum spotlight falloff)
  ctx.save();
  ctx.filter = 'blur(26px)';
  const outerGrad = ctx.createLinearGradient(cx, 0, cx, h * 0.94);
  outerGrad.addColorStop(0, `rgba(255, 244, 212, ${(0.34 * alpha).toFixed(3)})`);
  outerGrad.addColorStop(0.32, `rgba(255, 228, 168, ${(0.18 * alpha).toFixed(3)})`);
  outerGrad.addColorStop(0.75, `rgba(214, 178, 114, ${(0.06 * alpha).toFixed(3)})`);
  outerGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = outerGrad;
  ctx.beginPath();
  ctx.moveTo(cx - topW, -40);
  ctx.lineTo(cx + topW, -40);
  ctx.lineTo(cx + botW, h * 0.96);
  ctx.lineTo(cx - botW, h * 0.96);
  ctx.closePath();
  ctx.fill();

  // Slightly brighter inner beam core
  const innerGrad = ctx.createLinearGradient(cx, 0, cx, h * 0.78);
  innerGrad.addColorStop(0, `rgba(255, 248, 224, ${(0.24 * alpha).toFixed(3)})`);
  innerGrad.addColorStop(0.45, `rgba(255, 232, 178, ${(0.11 * alpha).toFixed(3)})`);
  innerGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = innerGrad;
  ctx.beginPath();
  ctx.moveTo(cx - topW * 0.52, -40);
  ctx.lineTo(cx + topW * 0.52, -40);
  ctx.lineTo(cx + botW * 0.48, h * 0.82);
  ctx.lineTo(cx - botW * 0.48, h * 0.82);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Subtle ceiling aperture glow
  const sourceGlow = ctx.createRadialGradient(cx, -8, 6, cx, 12, Math.min(w * 0.24, 170));
  sourceGlow.addColorStop(0, `rgba(255, 248, 226, ${(0.36 * alpha).toFixed(3)})`);
  sourceGlow.addColorStop(0.5, `rgba(255, 226, 162, ${(0.1 * alpha).toFixed(3)})`);
  sourceGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = sourceGlow;
  ctx.fillRect(cx - 190, 0, 380, 190);

  ctx.restore();
}

/**
 * Draw a physically convincing cut crown-glass triangular prism with Snell internal beam refraction,
 * SILKY CONTINUOUS visible spectral dispersion fan (zero striping!), Fresnel bevels, and ambient bounce.
 */
function drawOpticalPrismScene(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  cx: number,
  cy: number,
  prismProgress: number,
  convergeProgress: number,
  alpha: number
): { exitX: number; exitY: number; fanLength: number } {
  const unit = Math.min(w, h);
  const prismSize = Math.min(144, Math.max(86, unit * 0.23));
  const px = cx - Math.min(40, w * 0.045);
  const py = cy + prismSize * 0.08;

  const top = { x: px, y: py - prismSize * 0.76 };
  const botLeft = { x: px - prismSize * 0.66, y: py + prismSize * 0.46 };
  const botRight = { x: px + prismSize * 0.66, y: py + prismSize * 0.46 };

  const entry = {
    x: top.x + (botLeft.x - top.x) * 0.52,
    y: top.y + (botLeft.y - top.y) * 0.52,
  };
  const exit = {
    x: top.x + (botRight.x - top.x) * 0.56,
    y: top.y + (botRight.y - top.y) * 0.56,
  };

  const fanLength = Math.max(w * 0.56, 440);

  if (alpha <= 0.01) {
    return { exitX: exit.x, exitY: exit.y, fanLength };
  }

  ctx.save();
  ctx.globalAlpha = alpha;

  const dispersionReveal = smoothstep(0.14, 0.56, prismProgress) * (1 - convergeProgress * 0.72);

  // 1. Subtle chromatic environmental room bounce cast by dispersed spectrum
  if (dispersionReveal > 0.01) {
    const ambGrad = ctx.createRadialGradient(
      exit.x + fanLength * 0.32,
      exit.y + 8,
      14,
      exit.x + fanLength * 0.32,
      exit.y + 8,
      fanLength * 0.8
    );
    ambGrad.addColorStop(0, `rgba(116, 214, 248, ${(0.18 * dispersionReveal).toFixed(3)})`);
    ambGrad.addColorStop(0.45, `rgba(242, 186, 98, ${(0.11 * dispersionReveal).toFixed(3)})`);
    ambGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = ambGrad;
    ctx.fillRect(0, 0, w, h);
  }

  // 2. Incident collimated white beam arriving smoothly from left edge
  const beamReach = smoothstep(0.0, 0.24, prismProgress);
  const beamFade = 1 - convergeProgress * 0.86;
  if (beamReach > 0.01 && beamFade > 0.01) {
    const startX = -24;
    const startY = entry.y + prismSize * 0.4;
    const curX = startX + (entry.x - startX) * beamReach;
    const curY = startY + (entry.y - startY) * beamReach;

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = `rgba(255, 250, 236, ${(0.18 * beamFade).toFixed(3)})`;
    ctx.lineWidth = 14;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(startX, startY);
    ctx.lineTo(curX, curY);
    ctx.stroke();

    const beamGrad = ctx.createLinearGradient(startX, startY, entry.x, entry.y);
    beamGrad.addColorStop(0, 'rgba(255, 250, 236, 0)');
    beamGrad.addColorStop(0.32, `rgba(255, 252, 244, ${(0.9 * beamFade).toFixed(3)})`);
    beamGrad.addColorStop(1, `rgba(255, 255, 255, ${(1.0 * beamFade).toFixed(3)})`);
    ctx.strokeStyle = beamGrad;
    ctx.lineWidth = 3.8;
    ctx.beginPath();
    ctx.moveTo(startX, startY);
    ctx.lineTo(curX, curY);
    ctx.stroke();
    ctx.restore();
  }

  // 3. SILKY CONTINUOUS VISIBLE SPECTRUM FAN (single clipped fan + smooth transverse gradient — ZERO stripes!)
  if (dispersionReveal > 0.01) {
    const reach = fanLength * smoothstep(0.14, 0.62, prismProgress);
    const minAng = -0.29; // red bends least
    const maxAng = 0.34; // violet bends most

    const topStart = { x: exit.x - 2, y: exit.y - 7 };
    const botStart = { x: exit.x + 2, y: exit.y + 8 };
    const topEnd = { x: topStart.x + Math.cos(minAng) * reach, y: topStart.y + Math.sin(minAng) * reach };
    const botEnd = { x: botStart.x + Math.cos(maxAng) * reach, y: botStart.y + Math.sin(maxAng) * reach };

    // Mid-span perpendicular points for continuous spectral color transition
    const midTop = { x: topStart.x + (topEnd.x - topStart.x) * 0.55, y: topStart.y + (topEnd.y - topStart.y) * 0.55 };
    const midBot = { x: botStart.x + (botEnd.x - botStart.x) * 0.55, y: botStart.y + (botEnd.y - botStart.y) * 0.55 };

    // Use a temporary clip + smooth transverse spectral gradient + longitudinal alpha mask via dark fade!
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(topStart.x, topStart.y);
    ctx.lineTo(topEnd.x, topEnd.y);
    ctx.lineTo(botEnd.x, botEnd.y);
    ctx.lineTo(botStart.x, botStart.y);
    ctx.closePath();
    ctx.clip();

    // Silky continuous visible light spectrum spanning edge-to-edge cleanly (no dark clip margin!)
    const specGrad = ctx.createLinearGradient(midTop.x, midTop.y, midBot.x, midBot.y);
    specGrad.addColorStop(0.0, `rgba(224, 52, 46, ${(0.14 * dispersionReveal).toFixed(3)})`);
    specGrad.addColorStop(0.07, `rgba(232, 62, 52, ${(0.76 * dispersionReveal).toFixed(3)})`);
    specGrad.addColorStop(0.21, `rgba(246, 138, 48, ${(0.82 * dispersionReveal).toFixed(3)})`);
    specGrad.addColorStop(0.36, `rgba(252, 214, 78, ${(0.86 * dispersionReveal).toFixed(3)})`);
    specGrad.addColorStop(0.52, `rgba(116, 224, 128, ${(0.8 * dispersionReveal).toFixed(3)})`);
    specGrad.addColorStop(0.68, `rgba(64, 206, 242, ${(0.84 * dispersionReveal).toFixed(3)})`);
    specGrad.addColorStop(0.84, `rgba(82, 126, 246, ${(0.78 * dispersionReveal).toFixed(3)})`);
    specGrad.addColorStop(0.95, `rgba(146, 94, 242, ${(0.64 * dispersionReveal).toFixed(3)})`);
    specGrad.addColorStop(1.0, `rgba(146, 94, 242, ${(0.1 * dispersionReveal).toFixed(3)})`);

    ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = specGrad;
    ctx.fillRect(exit.x - 10, Math.min(topStart.y, topEnd.y) - 10, reach + 40, Math.abs(botEnd.y - topEnd.y) + 40);

    // Gentle longitudinal distance falloff (leaves zero harsh edge banding)
    ctx.globalCompositeOperation = 'source-over';
    const tailFade = ctx.createLinearGradient(exit.x, exit.y, exit.x + reach, exit.y);
    tailFade.addColorStop(0, 'rgba(6, 7, 12, 0)');
    tailFade.addColorStop(0.48, 'rgba(6, 7, 12, 0.12)');
    tailFade.addColorStop(0.82, 'rgba(6, 7, 12, 0.56)');
    tailFade.addColorStop(1, 'rgba(6, 7, 12, 0.96)');
    ctx.fillStyle = tailFade;
    ctx.fillRect(exit.x - 10, Math.min(topStart.y, topEnd.y) - 10, reach + 40, Math.abs(botEnd.y - topEnd.y) + 40);

    ctx.restore();
  }

  // 4. Cut Crown-Glass Triangular Prism Body (translucent refractive depth + internal beam + Fresnel bevels)
  const prismFade = smoothstep(0.0, 0.2, prismProgress) * (1 - convergeProgress * 0.88);
  if (prismFade > 0.01) {
    ctx.save();
    ctx.globalAlpha = alpha * prismFade;

    const depthX = prismSize * 0.16;
    const depthY = -prismSize * 0.06;
    ctx.beginPath();
    ctx.moveTo(top.x, top.y);
    ctx.lineTo(top.x + depthX, top.y + depthY);
    ctx.lineTo(botRight.x + depthX, botRight.y + depthY);
    ctx.lineTo(botRight.x, botRight.y);
    ctx.closePath();
    const sideGrad = ctx.createLinearGradient(top.x, top.y, botRight.x + depthX, botRight.y);
    sideGrad.addColorStop(0, 'rgba(222, 244, 255, 0.24)');
    sideGrad.addColorStop(0.5, 'rgba(130, 178, 214, 0.14)');
    sideGrad.addColorStop(1, 'rgba(255, 224, 152, 0.2)');
    ctx.fillStyle = sideGrad;
    ctx.fill();
    ctx.strokeStyle = 'rgba(232, 246, 255, 0.34)';
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(top.x, top.y);
    ctx.lineTo(botRight.x, botRight.y);
    ctx.lineTo(botLeft.x, botLeft.y);
    ctx.closePath();

    const glassFill = ctx.createLinearGradient(botLeft.x, top.y, botRight.x, botRight.y);
    glassFill.addColorStop(0, 'rgba(255, 255, 255, 0.28)');
    glassFill.addColorStop(0.28, 'rgba(196, 232, 252, 0.14)');
    glassFill.addColorStop(0.66, 'rgba(38, 62, 102, 0.24)');
    glassFill.addColorStop(1, 'rgba(255, 234, 182, 0.22)');
    ctx.fillStyle = glassFill;
    ctx.fill();

    // Internal refracted expanding white-to-spectral wedge inside glass
    if (beamReach > 0.72) {
      const innerAlpha = smoothstep(0.72, 1, beamReach);
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const innerGrad = ctx.createLinearGradient(entry.x, entry.y, exit.x, exit.y);
      innerGrad.addColorStop(0, `rgba(255, 255, 255, ${(0.88 * innerAlpha).toFixed(3)})`);
      innerGrad.addColorStop(0.68, `rgba(232, 246, 255, ${(0.56 * innerAlpha).toFixed(3)})`);
      innerGrad.addColorStop(1, `rgba(255, 240, 206, ${(0.76 * innerAlpha).toFixed(3)})`);
      ctx.fillStyle = innerGrad;
      ctx.beginPath();
      ctx.moveTo(entry.x, entry.y - 2);
      ctx.lineTo(exit.x, exit.y - 8);
      ctx.lineTo(exit.x, exit.y + 9);
      ctx.lineTo(entry.x, entry.y + 2);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    // Crisp Fresnel beveled glass edge highlights
    ctx.strokeStyle = 'rgba(248, 252, 255, 0.76)';
    ctx.lineWidth = 1.65;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(top.x, top.y);
    ctx.lineTo(botRight.x, botRight.y);
    ctx.lineTo(botLeft.x, botLeft.y);
    ctx.closePath();
    ctx.stroke();

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.94)';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(top.x, top.y);
    ctx.lineTo(entry.x, entry.y);
    ctx.stroke();

    if (beamReach > 0.88) {
      const contactGrad = ctx.createRadialGradient(entry.x, entry.y, 0.5, entry.x, entry.y, 20);
      contactGrad.addColorStop(0, 'rgba(255, 255, 255, 0.96)');
      contactGrad.addColorStop(0.4, 'rgba(255, 244, 210, 0.42)');
      contactGrad.addColorStop(1, 'rgba(255, 244, 210, 0)');
      ctx.fillStyle = contactGrad;
      ctx.beginPath();
      ctx.arc(entry.x, entry.y, 20, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  // 5. Emerging golden-prismatic UR Card Foil Frame silhouette as spectral ribbons weave together
  if (convergeProgress > 0.08) {
    const frameAlpha = smoothstep(0.08, 0.82, convergeProgress);
    const cardW = Math.min(340, w * 0.62);
    const cardH = cardW * 1.45;
    const rx = cx - cardW / 2;
    const ry = cy - cardH / 2;

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const frameGrad = ctx.createLinearGradient(rx, ry, rx + cardW, ry + cardH);
    frameGrad.addColorStop(0, `rgba(255, 232, 152, ${(0.88 * frameAlpha).toFixed(3)})`);
    frameGrad.addColorStop(0.35, `rgba(98, 224, 248, ${(0.68 * frameAlpha).toFixed(3)})`);
    frameGrad.addColorStop(0.7, `rgba(246, 204, 102, ${(0.88 * frameAlpha).toFixed(3)})`);
    frameGrad.addColorStop(1, `rgba(196, 134, 248, ${(0.64 * frameAlpha).toFixed(3)})`);
    ctx.strokeStyle = frameGrad;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.roundRect(rx, ry, cardW, cardH, 18);
    ctx.stroke();
    ctx.restore();
  }

  ctx.restore();
  return { exitX: exit.x, exitY: exit.y, fanLength };
}

/**
 * Exclusive 4-Act Flagship Cinematic for Sir Isaac Newton (UR · 艾萨克·牛顿)
 *
 * Wall-clock synced timeline (~7.45s) + deltaTime physics integration:
 * - Full-bleed dark cinema viewport during Acts 1–3 (no bright header bleed)
 * - Seamlessly illuminates back into sunlit museum paper at Act 4 & settles into quiet gallery appreciation
 */
export const NewtonRevealStage: React.FC<RevealStageProps> = ({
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
  const [beat, setBeat] = useState<NewtonBeat>(reducedMotion ? 'act1' : 'extract');
  const [heroFlipped, setHeroFlipped] = useState(false);
  const [cardVisible, setCardVisible] = useState(false);
  const [headerVisible, setHeaderVisible] = useState(false);
  const [controlsReady, setControlsReady] = useState(false);
  const [epigraphMode, setEpigraphMode] = useState<'none' | 'darkness' | 'light'>('none');
  const [darknessLevel, setDarknessLevel] = useState(0);
  const [dawnRadius, setDawnRadius] = useState(0); // 0..1 radial sunlit dawn expanding outward from center
  const [climaxBloom, setClimaxBloom] = useState(0);
  const [act2ManuscriptAlpha, setAct2ManuscriptAlpha] = useState(0);
  const [cinematicRafActive, setCinematicRafActive] = useState(true);

  const presentation = useRevealPresentation();
  const inSequence = Boolean(presentation?.inSequence);
  const isExiting = inSequence && presentation?.phase === 'exiting';

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const cameraContainerRef = useRef<HTMLDivElement>(null);
  const engineRef = useRef(new RevealParticleEngine());
  const cameraRef = useRef(new CameraRig());
  const skippedRef = useRef(false);
  const triumphNotifiedRef = useRef(false);
  const onReachedTriumphRef = useRef(onReachedTriumph);
  onReachedTriumphRef.current = onReachedTriumph;

  useEffect(() => {
    if (!inSequence || !presentation) return;
    presentation.registerFlipBridge({
      flipped: heroFlipped,
      toggle: () => {
        soundEngine.playCardFlip();
        setHeroFlipped((f) => !f);
      },
    });
    return () => presentation.registerFlipBridge(null);
  }, [heroFlipped, inSequence, presentation]);

  const jumpToQuietTriumph = useCallback(() => {
    skippedRef.current = true;
    soundEngine.stopCinematicAudio();
    engineRef.current.reset();
    cameraRef.current.reset();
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
    setEpigraphMode('darkness');
    setCardVisible(false);
    setHeaderVisible(false);
    setControlsReady(false);
    soundEngine.playNewtonAct1Silence();

    const t1 = window.setTimeout(() => {
      if (skippedRef.current) return;
      setBeat('act2');
      setAct2ManuscriptAlpha(0.85);
      soundEngine.playNewtonAct2Order();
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
      soundEngine.playNewtonAct4Light();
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

  // Full continuous wall-clock-synced timeline + deltaTime physics 4-Act Cinematic Engine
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

    const engine = engineRef.current;
    const camera = cameraRef.current;
    engine.reset();
    camera.reset();

    const syncCanvas = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = canvas.getBoundingClientRect();
      const w = Math.max(320, Math.round(rect.width));
      const h = Math.max(320, Math.round(rect.height));
      if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      return { w, h };
    };

    const initSize = syncCanvas();
    engine.seedSpotlightDust(initSize.w, initSize.h, 46);
    engine.seedChaosToOrbit(initSize.w, initSize.h, 80);
    engine.seedSpectralPhotons(64);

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
    let lastManuscript = -1;

    const tick = (now: number) => {
      if (skippedRef.current) {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        return;
      }

      // Clamped dt for stable physics/particles; true wall-clock elapsed keeps musical timing 100% locked!
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
      lastTs = now;
      const elapsed = Math.max(0, (now - startTs) / 1000);

      const { w, h } = syncCanvas();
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
        soundEngine.playNewtonUrBreach();
        camera.triggerImpulse(3.0);
        camera.setTarget(1.03, 0, 0);
      }
      if (!fired.act1 && elapsed >= T_ACT1) {
        fired.act1 = true;
        setBeat('act1');
        setEpigraphMode('darkness');
        soundEngine.playNewtonAct1Silence();
        camera.setTarget(1.065, 0, 10);
      }
      if (!fired.act2 && elapsed >= T_ACT2) {
        fired.act2 = true;
        setBeat('act2');
        soundEngine.playNewtonAct2Order();
        camera.triggerImpulse(2.0);
        camera.setTarget(1.01, 0, 0);
      }
      if (!fired.act3 && elapsed >= T_ACT3) {
        fired.act3 = true;
        setBeat('act3');
        setEpigraphMode('none');
        soundEngine.playNewtonAct3Prism();
        camera.setTarget(1.04, 0, 0);
      }
      if (!fired.act4 && elapsed >= T_ACT4) {
        fired.act4 = true;
        setBeat('act4');
        setEpigraphMode('light');
        soundEngine.playNewtonAct4Light();
        camera.triggerImpulse(3.2);
        camera.setTarget(1.03, 0, 0);
        engine.spawnClimaxBloom(cx, cy);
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

      // ===== 3. CONTINUOUS BACKDROP DARKNESS, RADIAL DAWN & BACK-STAGE CLIMAX BLOOM =====
      const darkIn = smoothstep(T_BREACH + 0.08, T_ACT1 + 0.14, elapsed);
      // Unhurried, poetic 1.15s dawn transition back into sunlit museum paper (never an abrupt pop!)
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

      const msIn = smoothstep(T_ACT2 + 0.22, T_ACT2 + 0.72, elapsed);
      const msOut = 1 - smoothstep(T_ACT3 - 0.25, T_ACT3 + 0.22, elapsed);
      const nextMs = Number((msIn * msOut).toFixed(2));
      if (Math.abs(nextMs - lastManuscript) >= 0.02) {
        lastManuscript = nextMs;
        setAct2ManuscriptAlpha(nextMs);
      }

      // ===== 4. CONTINUOUS HIGH-DPI CANVAS COMPOSITION =====
      ctx.clearRect(0, 0, w, h);

      // --- ACT 1: SOFT VOLUMETRIC SPOTLIGHT & FALLING APPLE (1.28s – 3.18s) ---
      if (elapsed >= T_ACT1 - 0.18 && elapsed <= T_ACT2 + 0.28) {
        const spotIn = smoothstep(T_ACT1 - 0.12, T_ACT1 + 0.28, elapsed);
        const spotOut = 1 - smoothstep(T_ACT2 - 0.12, T_ACT2 + 0.22, elapsed);
        const spotAlpha = spotIn * spotOut;

        drawSoftVolumetricSpotlight(ctx, w, h, cx, spotAlpha);
        engine.updateAndDrawDust(ctx, w, h, dt, elapsed, spotAlpha);

        const appleStartY = h * 0.22;
        const appleEndY = cy;
        const fallT = clamp01((elapsed - (T_ACT1 + 0.24)) / (T_ACT2 - (T_ACT1 + 0.24)));
        const gravityCurve = fallT * fallT * (0.25 + 0.75 * fallT);
        const appleY = appleStartY + (appleEndY - appleStartY) * gravityCurve;

        if (fallT > 0.03) {
          const lineAlpha =
            smoothstep(0.03, 0.2, fallT) *
            (1 - smoothstep(T_ACT2 - 0.1, T_ACT2 + 0.22, elapsed));
          const lineGrad = ctx.createLinearGradient(cx, appleStartY, cx, appleY);
          lineGrad.addColorStop(0, 'rgba(245, 210, 122, 0)');
          lineGrad.addColorStop(0.5, `rgba(245, 210, 122, ${(0.32 * lineAlpha).toFixed(3)})`);
          lineGrad.addColorStop(1, `rgba(255, 238, 184, ${(0.72 * lineAlpha).toFixed(3)})`);
          ctx.strokeStyle = lineGrad;
          ctx.lineWidth = 1.25;
          ctx.setLineDash([4, 5]);
          ctx.beginPath();
          ctx.moveTo(cx, appleStartY);
          ctx.lineTo(cx, appleY);
          ctx.stroke();
          ctx.setLineDash([]);
        }

        const goldShift = smoothstep(T_ACT2 - 0.22, T_ACT2 + 0.18, elapsed);
        const appleRadius = (Math.min(w, h) < 520 ? 22 : 28) * (1 - goldShift * 0.36);
        const appleFade =
          smoothstep(T_ACT1 - 0.1, T_ACT1 + 0.22, elapsed) *
          (1 - smoothstep(T_ACT2 + 0.02, T_ACT2 + 0.26, elapsed));
        drawSpotlightApple(ctx, cx, appleY, appleRadius, appleFade, goldShift);
      }

      // --- ACT 2: GRAVITY BENDING TRAJECTORY INTO KEPLERIAN ORBITS (2.78s – 5.15s) ---
      if (elapsed >= T_ACT2 - 0.22 && elapsed <= T_ACT3 + 0.45) {
        const act2In = smoothstep(T_ACT2 - 0.2, T_ACT2 + 0.24, elapsed);
        const act2Out = 1 - smoothstep(T_ACT3 - 0.08, T_ACT3 + 0.42, elapsed);
        const act2Alpha = act2In * act2Out;

        const orderFactor = smoothstep(T_ACT2 + 0.02, T_ACT2 + 1.05, elapsed);
        const compressFactor = smoothstep(T_ACT3 - 0.35, T_ACT3 + 0.3, elapsed);
        const arcSweep = smoothstep(T_ACT2 - 0.1, T_ACT2 + 0.72, elapsed);
        const maxOrbitR = Math.min(w, h) * 0.42 * (1 - compressFactor * 0.7);
        const rings = [0.34, 0.52, 0.72, 0.92];

        ctx.save();
        ctx.translate(cx, cy);
        for (let i = 0; i < rings.length; i++) {
          const rx = maxOrbitR * rings[i];
          const ry = rx * (0.58 - i * 0.035) * (1 - compressFactor * 0.52);
          const tilt = -0.32 + (i % 3 - 1) * 0.14;
          const ringFade = smoothstep(i * 0.12, 0.45 + i * 0.14, arcSweep) * act2Alpha;
          if (ringFade <= 0.01) continue;

          ctx.save();
          ctx.rotate(tilt);
          ctx.strokeStyle =
            i === 1
              ? `rgba(255, 224, 138, ${(0.44 * ringFade).toFixed(3)})`
              : `rgba(218, 186, 114, ${(0.25 * ringFade).toFixed(3)})`;
          ctx.lineWidth = i === 1 ? 1.35 : 0.85;
          if (i % 2 === 1) ctx.setLineDash([5, 7]);
          ctx.beginPath();
          ctx.ellipse(
            0,
            0,
            rx,
            ry,
            0,
            -Math.PI * 0.5,
            -Math.PI * 0.5 + Math.PI * 2 * Math.min(1, arcSweep * 1.15)
          );
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.restore();
        }

        const sunRadius = 11 + (1 - compressFactor) * 5;
        const sunGlow = ctx.createRadialGradient(0, 0, 1, 0, 0, sunRadius * 5.2);
        sunGlow.addColorStop(0, `rgba(255, 252, 232, ${(0.95 * act2Alpha).toFixed(3)})`);
        sunGlow.addColorStop(0.24, `rgba(255, 214, 108, ${(0.52 * act2Alpha).toFixed(3)})`);
        sunGlow.addColorStop(0.65, `rgba(186, 134, 48, ${(0.14 * act2Alpha).toFixed(3)})`);
        sunGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = sunGlow;
        ctx.beginPath();
        ctx.arc(0, 0, sunRadius * 5.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        engine.updateAndDrawOrbits(ctx, cx, cy, dt, orderFactor, compressFactor, act2Alpha);
      }

      // --- ACT 3: REALISTIC GLASS PRISM, CONTINUOUS SPECTRUM & FOIL WEAVING (4.65s – 6.62s) ---
      if (elapsed >= T_ACT3 - 0.12 && elapsed <= T_CARD_EMERGE + 0.25) {
        const pIn = smoothstep(T_ACT3 - 0.1, T_ACT3 + 0.22, elapsed);
        const pOut = 1 - smoothstep(T_ACT4 - 0.04, T_CARD_EMERGE + 0.18, elapsed);
        const prismAlpha = pIn * pOut;
        const prismProgress = clamp01((elapsed - T_ACT3) / (T_ACT4 - T_ACT3));
        const convergeProgress = smoothstep(T_ACT4 - 0.68, T_ACT4, elapsed);

        const { exitX, exitY, fanLength } = drawOpticalPrismScene(
          ctx,
          w,
          h,
          cx,
          cy,
          prismProgress,
          convergeProgress,
          prismAlpha
        );

        const cardHalfW = Math.min(176, w * 0.31);
        const cardHalfH = cardHalfW * 1.45;
        const streamAlpha = smoothstep(0.14, 0.38, prismProgress) * prismAlpha;
        engine.updateAndDrawSpectral(
          ctx,
          exitX,
          exitY,
          cx,
          cy,
          cardHalfW,
          cardHalfH,
          fanLength,
          dt,
          convergeProgress,
          streamAlpha
        );
      }

      // --- ACT 4: CONTROLLED GOLDEN BLOOM & QUIET SETTLING MOTES (6.25s+) ---
      let motesStillAlive = false;
      if (elapsed >= T_ACT4) {
        motesStillAlive = engine.updateAndDrawMotes(ctx, dt);
      }

      // Once Triumph is reached and motes finish fading (or by 9.2s safety cap), STOP rAF completely!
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
  // True full-viewport cinema overlay during dark Acts 1–3 and Act 4 dawn transition (no header flash!)
  const isFullCinemaDark = (darknessLevel > 0.06 || beat === 'act4') && beat !== 'triumph';

  return (
    <div
      data-testid="newton-reveal-stage"
      data-reveal-beat={beat}
      data-cinematic-raf={cinematicRafActive ? 'true' : 'false'}
      className={
        isFullCinemaDark
          ? 'fixed inset-0 z-50 pt-16 light-museum-table overflow-hidden flex flex-col items-center justify-center'
          : 'relative flex-1 w-full min-h-[calc(100vh-4rem)] overflow-hidden flex flex-col items-center justify-center'
      }
    >
      {/* ================= CONTINUOUS VELVET DARKNESS -> RADIAL SUNLIT DAWN LAYER ================= */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          opacity: darknessLevel,
          background:
            dawnRadius > 0.01
              ? `radial-gradient(circle at 50% 48%, rgba(255, 246, 218, 0) ${(dawnRadius * 48).toFixed(1)}%, rgba(16, 17, 26, 0.88) ${(dawnRadius * 74 + 18).toFixed(1)}%, #040508 100%)`
              : 'radial-gradient(ellipse 72% 62% at 50% 46%, #121420 0%, #090a10 48%, #040508 100%)',
        }}
      />

      {/* Quiet Warm Gallery Illumination Halo behind settled card (Triumph appreciation state) */}
      <div
        className="absolute inset-0 pointer-events-none transition-opacity duration-700"
        style={{
          opacity: cardVisible ? (beat === 'triumph' ? 0.58 : 0.85) : 0,
          background:
            'radial-gradient(circle 460px at 50% 48%, rgba(255, 244, 212, 0.72) 0%, rgba(235, 198, 118, 0.16) 44%, transparent 78%)',
        }}
      />

      {/* BACK-STAGE WARM-GOLD CLIMAX BLOOM (sits BEHIND card so portrait & gold bezel stay razor-crisp!) */}
      {climaxBloom > 0.01 && (
        <div
          className="absolute inset-0 pointer-events-none z-10"
          style={{
            opacity: climaxBloom,
            background:
              'radial-gradient(circle 540px at 50% 48%, rgba(255, 250, 232, 0.96) 0%, rgba(246, 212, 126, 0.54) 42%, rgba(244, 238, 224, 0.24) 74%, transparent 100%)',
          }}
        />
      )}

      {/* ================= CAMERA-CONTROLLED CINEMATIC STAGE ================= */}
      <div
        ref={cameraContainerRef}
        className="relative z-20 flex-1 w-full flex flex-col items-center justify-center will-change-transform"
      >
        {/* High-DPI Continuous Canvas (Spotlight Apple -> Keplerian Orbits -> Optical Glass Prism -> Settling Motes) */}
        <canvas
          ref={canvasRef}
          className="absolute inset-0 w-full h-full pointer-events-none z-10"
        />

        {/* ===== PHASE 0: SEAMLESS PHYSICAL EXTRACTION & SURPRISE UR BREACH ===== */}
        {showExtractionCard && !reducedMotion && (
          <div className="relative z-20 flex flex-col items-center justify-center w-full max-w-2xl mx-auto px-4">
            <div
              className={`mb-7 px-4 py-1.5 rounded-full text-xs font-semibold border transition-all duration-500 ${
                inSequence && !isBreached ? 'opacity-0 translate-y-1 pointer-events-none' : 'opacity-100 translate-y-0'
              } ${
                isBreached
                  ? 'bg-[#1a1409]/90 text-[#ffe6a3] border-[#e6be5c] shadow-[0_0_24px_rgba(232,188,88,0.45)]'
                  : 'bg-[#fbf7ec] text-[#7c5c22] border-[#dfd0ae]'
              }`}
            >
              {isBreached
                ? '✦ 检测到至高群星共鸣 · UR 档案苏醒'
                : `正在从「${pack.name}」中抽出 ${totalCards} 位历史人物……`}
            </div>

            <div className="relative flex items-center justify-center min-h-[430px] w-full">
              {isBreached && (
                <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-30">
                  <div
                    className="ur-surprise-ring w-[196px] h-[196px] rounded-full border-2 border-[#f7dc8c]"
                    style={{ boxShadow: '0 0 34px rgba(247, 220, 140, 0.65)' }}
                  />
                </div>
              )}

              <div
                key={`n-slide-${runId}`}
                className={`${inSequence ? 'seq-card-draw-rise' : 'ur-card-slide-out'} absolute z-20 w-[230px] h-[330px] sm:w-[258px] sm:h-[370px] rounded-[18px] p-[5px] transition-all duration-500 ${
                  isBreached ? 'scale-[1.03]' : ''
                }`}
                style={{
                  background: isBreached
                    ? 'linear-gradient(135deg, #fff6d2 0%, #e6b84c 48%, #a6721a 100%)'
                    : 'linear-gradient(135deg, #f7f1e3 0%, #d4c4a2 50%, #a89675 100%)',
                  boxShadow: isBreached
                    ? '0 0 54px rgba(242, 198, 92, 0.75), 0 22px 48px rgba(0,0,0,0.65)'
                    : '0 18px 40px rgba(42,32,18,0.32)',
                }}
              >
                <div
                  className="relative w-full h-full rounded-[13px] overflow-hidden flex flex-col items-center justify-center p-5 transition-colors duration-500"
                  style={{
                    background: isBreached
                      ? 'radial-gradient(circle at 50% 42%, #291e0c 0%, #141118 62%, #08090f 100%)'
                      : 'linear-gradient(160deg, #faf5ea 0%, #ebe1cd 100%)',
                  }}
                >
                  <div
                    className="absolute inset-3 rounded-[9px] border transition-colors duration-500"
                    style={{
                      borderColor: isBreached
                        ? 'rgba(246, 212, 122, 0.75)'
                        : 'rgba(156, 130, 86, 0.38)',
                    }}
                  />
                  <svg viewBox="0 0 128 128" className="w-22 h-22 relative z-10">
                    <circle
                      cx="64"
                      cy="64"
                      r="44"
                      fill="none"
                      stroke={isBreached ? '#f5d47a' : '#a88c58'}
                      strokeWidth="1.5"
                      strokeDasharray="4 4"
                    />
                    <polygon
                      points="64,16 72,54 112,64 72,74 64,112 56,74 16,64 56,54"
                      fill={isBreached ? 'rgba(245, 212, 122, 0.28)' : 'rgba(168,140,88,0.16)'}
                      stroke={isBreached ? '#fff5d4' : '#8c6e38'}
                      strokeWidth="1.6"
                    />
                  </svg>
                  <div
                    className="relative z-10 mt-4 font-display text-sm sm:text-base tracking-[0.26em] font-bold"
                    style={{ color: isBreached ? '#ffefc0' : '#5e4b2c' }}
                  >
                    {isBreached ? '✦ ULTRA RARE' : 'HUMANITY'}
                  </div>
                </div>
              </div>

              {!inSequence && (
                <div className="relative z-30 ur-pack-recede pointer-events-none">
                  <TactilePack3D pack={pack} size="md" displayOnly hidePeekingEdge />
                </div>
              )}
            </div>
          </div>
        )}

        {/* ===== ACT 2 PRINCIPIA MANUSCRIPT & GEOMETRIC PROOF OVERLAY (SUBTLE INK-GOLD) ===== */}
        {act2ManuscriptAlpha > 0.01 && (
          <div
            className="absolute inset-0 pointer-events-none z-20 flex items-center justify-center"
            style={{ opacity: act2ManuscriptAlpha }}
            aria-hidden="true"
          >
            <div className="relative w-full max-w-4xl h-[440px] px-6">
              <svg
                viewBox="0 0 220 140"
                className="hidden sm:block absolute top-8 left-8 w-[190px] h-[120px] opacity-80"
                fill="none"
              >
                <ellipse
                  cx="104"
                  cy="68"
                  rx="78"
                  ry="42"
                  transform="rotate(-14 104 68)"
                  stroke="#e8c673"
                  strokeWidth="1"
                  strokeOpacity="0.68"
                />
                <line x1="66" y1="78" x2="154" y2="34" stroke="#fff2c8" strokeWidth="1" strokeOpacity="0.72" />
                <line x1="154" y1="34" x2="196" y2="58" stroke="#e8c673" strokeWidth="0.9" strokeDasharray="3 3" strokeOpacity="0.58" />
                <line x1="66" y1="78" x2="142" y2="104" stroke="#e8c673" strokeWidth="0.85" strokeDasharray="2 3" strokeOpacity="0.48" />
                <circle cx="66" cy="78" r="3" fill="#ffe9a6" />
                <circle cx="154" cy="34" r="2.5" fill="#a8e8ff" />
                <text x="54" y="88" fill="#ffe7a3" fontSize="10" fontFamily="Cormorant Garamond, Georgia, serif" fontStyle="italic">S</text>
                <text x="159" y="28" fill="#ffe7a3" fontSize="10" fontFamily="Cormorant Garamond, Georgia, serif" fontStyle="italic">P</text>
                <text x="104" y="130" fill="#d9b76a" fontSize="8.5" fontFamily="JetBrains Mono, monospace" textAnchor="middle" letterSpacing="1.6">
                  PRINCIPIA · LIB. I · PROP. XI
                </text>
              </svg>

              <div className="absolute top-12 right-8 sm:right-12 text-right">
                <div className="font-mono-archival text-sm sm:text-lg tracking-[0.18em] text-[#ffefc2]/92">
                  F = G · m₁m₂ / r²
                </div>
                <div className="font-editorial italic text-xs sm:text-sm tracking-[0.12em] text-[#d9bc7a]/78 mt-1">
                  Methodus Fluxionum · ẋ, ÿ, ∫ y dx
                </div>
              </div>

              <div className="hidden sm:block absolute bottom-20 left-12">
                <div className="font-mono-archival text-xs tracking-[0.22em] text-[#e8cb84]/78">
                  F = dp / dt · LEX II
                </div>
              </div>

              <div className="hidden sm:block absolute bottom-20 right-12 text-right">
                <div className="font-editorial italic text-xs tracking-[0.18em] text-[#e8cb84]/75">
                  PHILOSOPHIÆ NATURALIS PRINCIPIA MATHEMATICA
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ===== ACT 4 & QUIET MUSEUM APPRECIATION: WEIGHTED HERO NEWTON UR CARD ===== */}
        {cardVisible && (
          <div
            className={`relative z-30 flex flex-col items-center justify-center w-full max-w-3xl mx-auto px-4 ${
              inSequence ? 'pt-11 pb-24 sm:pt-8 sm:pb-24' : 'py-5 sm:py-6'
            } ${isExiting && !reducedMotion ? 'tier-exit-ur pointer-events-none' : ''}`}
          >
            {/* Poised Museum Header — waits until sunlit dawn illuminates before gliding in smoothly */}
            <div
              className={`relative z-10 text-center mb-3 sm:mb-4 transition-all duration-700 ${
                headerVisible
                  ? 'opacity-100 translate-y-0'
                  : 'opacity-0 -translate-y-2 pointer-events-none'
              }`}
            >
              <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-[#fbf7eb]/95 border border-[#cfb069] shadow-xs">
                <span className="font-mono-archival text-[10.5px] font-extrabold tracking-[0.22em] text-[#855708]">
                  ✦ UR · 至高群星
                </span>
                {isNew && (
                  <>
                    <span className="text-[#cfb069]">|</span>
                    <span className="text-[10.5px] font-bold text-[#a34614]">NEW 首次收录</span>
                  </>
                )}
              </div>

              <h2 className="mt-1.5 sm:mt-2 text-2xl sm:text-[30px] font-bold tracking-[0.06em] text-[#1c1711]">
                {character.name}
                <span className="font-editorial italic text-lg sm:text-xl font-normal ml-2 text-[#876220]">
                  {character.englishName}
                </span>
                <span className="hidden sm:inline-block font-editorial italic text-base ml-3 pl-3 border-l text-[#a37b2e]/85 border-[#d4c39e]">
                  {character.signature}
                </span>
              </h2>

              <p className="mt-1 font-editorial italic text-xs sm:text-[14px] tracking-[0.12em] text-[#755b2c]">
                “上帝说：让牛顿去吧！于是一切遂成光明。”
              </p>
            </div>

            {/* Unhurried 1.85s Weighted Film Entrance Wrapper -> Live Interactive 3D Newton UR Card */}
            <div
              key={`newton-hero-${runId}`}
              data-testid={inSequence ? 'current-reveal-card' : undefined}
              data-character-id={inSequence ? character.id : undefined}
              data-character-rarity={inSequence ? character.rarity : undefined}
              className={reducedMotion ? 'relative z-10' : 'newton-weighted-arrive relative z-10'}
            >
              <CharacterCard3D
                character={character}
                flipped={heroFlipped}
                onFlipChange={setHeroFlipped}
                size="lg"
                reducedMotion={reducedMotion}
                entryGlint={!reducedMotion}
              />
            </div>

            {/* Quiet Appreciation Guidance & Actions (standalone theater mode only) */}
            {!inSequence && (
              <div
                className={`relative z-10 mt-5 flex flex-col items-center gap-3 transition-all duration-700 ${
                  controlsReady
                    ? 'opacity-100 translate-y-0'
                    : 'opacity-0 translate-y-3 pointer-events-none'
                }`}
              >
                <p className="text-[11px] text-[#7b6e5c] tracking-[0.04em] text-center">
                  拖动倾斜细赏 24K 鎏金倒角与倾角显现的《原理》隐藏烫金 · 点击或横滑翻看背面档案
                </p>

                <div className="flex flex-wrap items-center justify-center gap-2.5">
                  <button
                    type="button"
                    data-testid="btn-flip-hero-card"
                    onClick={() => {
                      soundEngine.playCardFlip();
                      setHeroFlipped((f) => !f);
                    }}
                    className="px-5 py-2.5 rounded-full bg-[#1f1a14] hover:bg-[#352b1f] text-[#faf5ea] text-xs sm:text-[13px] font-semibold cursor-pointer shadow-sm transition-colors"
                  >
                    {heroFlipped ? '翻回正面 · 鎏金闪卡' : '翻看背面 · 五维与天赋'}
                  </button>
                  <button
                    type="button"
                    data-testid="btn-view-all-pack-results"
                    onClick={onViewAllResults}
                    className="px-5 py-2.5 rounded-full bg-gradient-to-r from-[#f8e7b8] to-[#ebd088] hover:from-[#faeec8] hover:to-[#efd898] border border-[#c99b3c] text-[#3d2906] text-xs sm:text-[13px] font-bold cursor-pointer shadow-xs transition-colors"
                  >
                    查看本包全部 {totalCards} 张卡牌 →
                  </button>
                  <button
                    type="button"
                    data-testid="btn-draw-again-hero"
                    onClick={onDrawAgain}
                    className="px-5 py-2.5 rounded-full bg-[#fbf9f4] hover:bg-[#f0e9da] border border-[#d6cab2] text-[#42382b] text-xs sm:text-[13px] font-semibold cursor-pointer transition-colors"
                  >
                    再拆一包
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* ================= EDITORIAL SUBTITLE LAYER (ACTS 1–2 DARKNESS & ACT 4 DAWN LEAD-IN) ================= */}
      {epigraphMode === 'darkness' && !cardVisible && (
        <div
          data-testid="newton-act-subtitle"
          className="absolute bottom-12 sm:bottom-16 inset-x-4 z-30 flex flex-col items-center text-center pointer-events-none"
        >
          <p className="font-editorial italic text-base sm:text-xl tracking-[0.22em] text-[#f5e6c0]/92 drop-shadow-[0_2px_16px_rgba(0,0,0,0.85)] transition-opacity duration-700">
            “自然与自然律隐没在黑暗之中……”
          </p>
        </div>
      )}

      {epigraphMode === 'light' && !headerVisible && (
        <div
          data-testid="newton-dawn-epigraph"
          className="absolute bottom-12 sm:bottom-16 inset-x-4 z-30 flex flex-col items-center text-center pointer-events-none"
        >
          <p className="ur-banner-reveal font-editorial italic text-base sm:text-xl tracking-[0.2em] text-[#7a5b1d] drop-shadow-[0_2px_18px_rgba(255,248,224,0.95)]">
            “上帝说：让牛顿去吧！于是一切遂成光明。”
          </p>
        </div>
      )}

      {/* ================= SKIP CINEMATIC BUTTON ================= */}
      {showSkip && <UrSkipButton darknessLevel={darknessLevel} onSkip={jumpToQuietTriumph} />}
    </div>
  );
};
