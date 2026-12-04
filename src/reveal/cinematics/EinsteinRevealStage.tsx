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

type EinsteinBeat = 'extract' | 'breach' | 'act1' | 'act2' | 'act3' | 'act4' | 'triumph';

// Seamless single-shot wall-clock timeline (~8.10s)
const T_BREACH = 0.78;
const T_ACT1 = 1.45; // 绝对时空的裂缝：3D平直欧氏网格 + 匀速滴答伯尔尼怀表 + 直线光速光子
const T_ACT2 = 3.05; // 引力即弯曲：质量奇点令3D网格实时凹陷成高斯引力漏斗 + 怀表时间膨胀减速 + 星光弯曲与爱因斯坦环
const T_ACT3 = 4.88; // 质能奇点与时空重铸：引力波涟漪扩散 + 测地线星光流汇聚为水银钛金卡框
const T_ACT4 = 6.42; // 时空重塑：星辉钴蓝与琥珀晨曦径向展开 + 诗句先现
const T_CARD_EMERGE = 6.62; // 爱因斯坦 UR 卡牌庄严浮现
const T_TRIUMPH = 8.10; // 静谧博物馆鉴赏态，粒子收束并停止 rAF

interface BackgroundStar {
  xNorm: number;
  yNorm: number;
  size: number;
  alpha: number;
  phase: number;
  tint: string;
}

interface GeodesicPhoton {
  lane: number; // -1..1 normalized lane index
  t: number; // 0..1 stream progress
  speed: number;
  size: number;
  isGold: boolean;
}

interface EinsteinMote {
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
  kind: 'star' | 'orb';
}

interface ProjectedGridPoint {
  x: number;
  y: number;
  depth: number;
  curvature: number;
}

/**
 * Draw a true 3D-projected relativistic spacetime metric sheet that transitions smoothly
 * from flat Euclidean coordinates (Act 1) -> deep Gaussian gravitational funnel (Act 2)
 * -> quadrupole relativistic gravitational wave ripple (Act 3).
 */
function drawSpacetimeMesh3D(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  cx: number,
  cy: number,
  wellDepth: number,
  waveProgress: number,
  compressFactor: number,
  alpha: number
): void {
  if (alpha <= 0.01) return;

  const gridN = 17; // 17x17 lattice = smooth curvature at 60fps even on mobile
  const span = Math.min(w * 0.96, h * 1.12, 760) * (1 - compressFactor * 0.24);
  const focal = Math.max(540, span * 1.28);
  const camZ = 2.55;
  const tiltPitch = 0.88; // tilted gallery perspective
  const cosP = Math.cos(tiltPitch);
  const sinP = Math.sin(tiltPitch);

  const funnelDrop = wellDepth * 0.82;
  const waveRadius = waveProgress * 1.65;
  const waveAmp =
    waveProgress > 0.01 && waveProgress < 1
      ? Math.sin(waveProgress * Math.PI) * 0.145 * (1 - compressFactor * 0.5)
      : 0;

  const pts: ProjectedGridPoint[][] = [];

  for (let iy = 0; iy < gridN; iy++) {
    const row: ProjectedGridPoint[] = [];
    const v = (iy / (gridN - 1)) * 2 - 1; // -1..1
    for (let ix = 0; ix < gridN; ix++) {
      const u = (ix / (gridN - 1)) * 2 - 1; // -1..1
      const r2 = u * u + v * v;
      const r = Math.sqrt(r2);

      // Authentic smooth Gaussian gravitational potential well + subtle radial geodesic pull
      const gauss = Math.exp(-r2 / 0.145);
      const radialPull = 1 - wellDepth * 0.17 * Math.exp(-r2 / 0.22);
      const x3 = u * radialPull;
      const z3 = v * radialPull;

      // Quadrupole gravitational wave ripple propagating outward across spacetime in Act 3
      let gwOffset = 0;
      if (waveAmp > 0.001 && r > 0.04) {
        const distFromWave = r - waveRadius;
        const waveEnv = Math.exp(-(distFromWave * distFromWave) / 0.042);
        const angle = Math.atan2(v, u);
        gwOffset =
          waveAmp * waveEnv * Math.sin(distFromWave * 24) * (0.65 + 0.35 * Math.cos(2 * angle));
      }

      const y3 = funnelDrop * gauss + gwOffset;

      // Rotate around X axis by tiltPitch (camera looking gently down onto the spacetime sheet)
      const ry = y3 * cosP + z3 * sinP;
      const rz = -y3 * sinP + z3 * cosP;

      const persp = focal / ((camZ + rz) * (span * 0.5));
      const sx = cx + x3 * (span * 0.48) * persp;
      const sy = cy + ry * (span * 0.44) * persp + wellDepth * (h * 0.025);

      row.push({
        x: sx,
        y: sy,
        depth: clamp01(1 - (rz + 1) * 0.45),
        curvature: gauss * wellDepth + Math.abs(gwOffset) * 3.5,
      });
    }
    pts.push(row);
  }

  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  const drawGridLine = (isRow: boolean, index: number) => {
    const isCenterAxis = index === Math.floor(gridN / 2);
    for (let k = 0; k < gridN - 1; k++) {
      const p1 = isRow ? pts[index][k] : pts[k][index];
      const p2 = isRow ? pts[index][k + 1] : pts[k + 1][index];
      const avgCurv = clamp01((p1.curvature + p2.curvature) * 0.5);
      const avgDepth = (p1.depth + p2.depth) * 0.5;

      // Radial edge fade so outer boundary melts seamlessly into deep relativistic space
      const uNorm = (k + 0.5) / (gridN - 1) * 2 - 1;
      const vNorm = (index / (gridN - 1)) * 2 - 1;
      const edgeFade = clamp01(1.18 - Math.hypot(uNorm, vNorm) * 0.85);
      if (edgeFade <= 0.02) continue;

      // Color shifts from cool cobalt-mercury on flat space -> luminous cyan & starlight gold inside gravity well
      const rCol = Math.round(lerp(106, 246, avgCurv * 0.82));
      const gCol = Math.round(lerp(158, 224, avgCurv * 0.92));
      const bCol = Math.round(lerp(224, 184, avgCurv * 0.48));
      const segAlpha =
        (0.14 + avgDepth * 0.24 + avgCurv * 0.54 + (isCenterAxis ? 0.12 : 0)) *
        edgeFade *
        alpha;

      ctx.strokeStyle = `rgba(${rCol}, ${gCol}, ${bCol}, ${clamp01(segAlpha).toFixed(3)})`;
      ctx.lineWidth = (isCenterAxis ? 1.2 : 0.78) + avgCurv * 0.85;
      ctx.beginPath();
      ctx.moveTo(p1.x, p1.y);
      ctx.lineTo(p2.x, p2.y);
      ctx.stroke();
    }
  };

  for (let i = 0; i < gridN; i++) {
    drawGridLine(true, i);
    drawGridLine(false, i);
  }

  ctx.restore();
}

/**
 * Draw an antique Bern pocket watch whose second hand physically slows down under
 * gravitational time dilation (dτ/dt = √(1 - r_s/r)) as spacetime curvature deepens.
 */
function drawRelativisticPocketWatch(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  secondAngle: number,
  dilationFactor: number,
  alpha: number
): void {
  if (alpha <= 0.01 || radius <= 8) return;
  const redshift = clamp01(1 - dilationFactor);

  ctx.save();
  ctx.translate(x, y);
  ctx.globalAlpha = alpha;

  // Soft optical aura shifting gently from cool mercury-white (flat time) -> warm relativistic amber (dilated time)
  const halo = ctx.createRadialGradient(0, 0, radius * 0.55, 0, 0, radius * 1.9);
  halo.addColorStop(
    0,
    `rgba(${Math.round(lerp(186, 248, redshift))}, ${Math.round(lerp(222, 206, redshift))}, ${Math.round(lerp(255, 134, redshift))}, 0.26)`
  );
  halo.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(0, 0, radius * 1.9, 0, Math.PI * 2);
  ctx.fill();

  // Top pocket-watch crown & suspension bow
  ctx.strokeStyle = `rgba(${Math.round(lerp(208, 245, redshift))}, ${Math.round(lerp(228, 212, redshift))}, ${Math.round(lerp(248, 152, redshift))}, 0.78)`;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(0, -radius - 7.5, 6.5, Math.PI * 0.15, Math.PI * 0.85, true);
  ctx.stroke();
  ctx.fillStyle = 'rgba(220, 232, 246, 0.72)';
  ctx.fillRect(-3.2, -radius - 4, 6.4, 4.5);

  // Dark enamel watch face
  const faceGrad = ctx.createRadialGradient(-radius * 0.25, -radius * 0.25, 2, 0, 0, radius);
  faceGrad.addColorStop(0, 'rgba(24, 34, 58, 0.92)');
  faceGrad.addColorStop(1, 'rgba(8, 12, 24, 0.96)');
  ctx.fillStyle = faceGrad;
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, Math.PI * 2);
  ctx.fill();

  // Sculpted double mercury-brass bezel
  ctx.strokeStyle = `rgba(${Math.round(lerp(212, 250, redshift))}, ${Math.round(lerp(234, 218, redshift))}, ${Math.round(lerp(255, 152, redshift))}, 0.9)`;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(170, 208, 246, 0.35)';
  ctx.lineWidth = 0.85;
  ctx.beginPath();
  ctx.arc(0, 0, radius * 0.84, 0, Math.PI * 2);
  ctx.stroke();

  // 12 precision chapter-ring hour & 60 minute indices
  for (let i = 0; i < 60; i++) {
    const ang = (i * Math.PI * 2) / 60 - Math.PI * 0.5;
    const isHour = i % 5 === 0;
    const isCardinal = i % 15 === 0;
    const rOuter = radius * 0.92;
    const rInner = radius * (isCardinal ? 0.72 : isHour ? 0.78 : 0.86);
    ctx.strokeStyle = isHour
      ? `rgba(240, 246, 255, ${(isCardinal ? 0.9 : 0.65).toFixed(2)})`
      : 'rgba(164, 200, 238, 0.32)';
    ctx.lineWidth = isCardinal ? 1.5 : isHour ? 1.1 : 0.6;
    ctx.beginPath();
    ctx.moveTo(Math.cos(ang) * rInner, Math.sin(ang) * rInner);
    ctx.lineTo(Math.cos(ang) * rOuter, Math.sin(ang) * rOuter);
    ctx.stroke();
  }

  // Slow-moving hour & minute hands
  const minAng = secondAngle / 12 - Math.PI * 0.35;
  const hrAng = secondAngle / 60 + Math.PI * 0.65;
  ctx.strokeStyle = 'rgba(226, 238, 252, 0.85)';
  ctx.lineCap = 'round';
  ctx.lineWidth = 2.1;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(Math.cos(hrAng) * radius * 0.45, Math.sin(hrAng) * radius * 0.45);
  ctx.stroke();

  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(Math.cos(minAng) * radius * 0.66, Math.sin(minAng) * radius * 0.66);
  ctx.stroke();

  // Prominent sweeping relativistic second hand (visibly slows down in Act 2!)
  const secAng = secondAngle - Math.PI * 0.5;
  // Subtle time-dilation motion smear arc behind second hand
  const trailSpan = 0.08 + dilationFactor * 0.36;
  ctx.strokeStyle = `rgba(${Math.round(lerp(136, 252, redshift))}, ${Math.round(lerp(222, 204, redshift))}, ${Math.round(lerp(255, 118, redshift))}, 0.38)`;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(0, 0, radius * 0.72, secAng - trailSpan, secAng);
  ctx.stroke();

  ctx.strokeStyle = redshift > 0.45 ? '#ffe39c' : '#e6f7ff';
  ctx.lineWidth = 1.35;
  ctx.beginPath();
  ctx.moveTo(-Math.cos(secAng) * radius * 0.18, -Math.sin(secAng) * radius * 0.18);
  ctx.lineTo(Math.cos(secAng) * radius * 0.78, Math.sin(secAng) * radius * 0.78);
  ctx.stroke();

  // Center jewel pivot
  ctx.fillStyle = '#fff8e2';
  ctx.beginPath();
  ctx.arc(0, 0, 2.4, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

/**
 * Draw Act 2 central gravitational mass singularity, physically curving starlight rays,
 * and a breathtaking Double-Arc Einstein Ring with subtle authentic chromatic rim shimmer.
 */
function drawEinsteinRingAndLensing(
  ctx: CanvasRenderingContext2D,
  w: number,
  cx: number,
  cy: number,
  ringRadius: number,
  lensingStrength: number,
  elapsed: number,
  alpha: number
): void {
  if (alpha <= 0.01 || lensingStrength <= 0.01) return;

  const coreR = ringRadius * 0.54;
  ctx.save();
  ctx.globalAlpha = alpha;

  // 1. Physically curving background starlight rays bending symmetrically around central mass
  const rayOffsets = [-2.2, -1.45, -0.82, 0.82, 1.45, 2.2];
  const halfSpan = Math.max(w * 0.52, ringRadius * 4.4);

  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < rayOffsets.length; i++) {
    const bNorm = rayOffsets[i];
    const bPx = bNorm * ringRadius;
    const sign = bNorm >= 0 ? 1 : -1;
    // Closer impact parameter bends dramatically stronger (~ 1 / |b| gravitational deflection!)
    const deflection = (ringRadius * 0.88 * lensingStrength) / Math.max(0.75, Math.abs(bNorm));

    const grad = ctx.createLinearGradient(cx - halfSpan, cy, cx + halfSpan, cy);
    grad.addColorStop(0, 'rgba(132, 198, 255, 0)');
    grad.addColorStop(0.28, `rgba(182, 224, 255, ${(0.34 * lensingStrength).toFixed(3)})`);
    grad.addColorStop(0.5, `rgba(255, 244, 212, ${(0.68 * lensingStrength).toFixed(3)})`);
    grad.addColorStop(0.72, `rgba(176, 220, 255, ${(0.36 * lensingStrength).toFixed(3)})`);
    grad.addColorStop(1, 'rgba(132, 198, 255, 0)');

    ctx.strokeStyle = grad;
    ctx.lineWidth = Math.abs(bNorm) < 1.1 ? 1.55 : 1.0;
    ctx.beginPath();
    const samples = 44;
    for (let s = 0; s <= samples; s++) {
      const f = (s / samples) * 2 - 1; // -1..1
      const rx = cx + f * halfSpan;
      // Smooth relativistic light deflection around central gravitational mass
      const bell = Math.exp(-(f * f) * 5.2);
      const asymptoticBend = f > 0 ? smoothstep(0, 0.95, f) * deflection * 0.72 : 0;
      const ry = cy + bPx - sign * (bell * deflection * 0.55 + asymptoticBend);
      if (s === 0) ctx.moveTo(rx, ry);
      else ctx.lineTo(rx, ry);
    }
    ctx.stroke();
  }
  ctx.restore();

  // 2. Deep gravitational ambient corona
  const corona = ctx.createRadialGradient(cx, cy, coreR * 0.6, cx, cy, ringRadius * 2.5);
  corona.addColorStop(0, 'rgba(5, 8, 18, 0.96)');
  corona.addColorStop(0.32, `rgba(104, 178, 246, ${(0.22 * lensingStrength).toFixed(3)})`);
  corona.addColorStop(0.54, `rgba(255, 224, 148, ${(0.14 * lensingStrength).toFixed(3)})`);
  corona.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = corona;
  ctx.beginPath();
  ctx.arc(cx, cy, ringRadius * 2.5, 0, Math.PI * 2);
  ctx.fill();

  // 3. Dark relativistic singularity core (crisp velvet void inside the photon ring)
  ctx.fillStyle = '#04060d';
  ctx.beginPath();
  ctx.arc(cx, cy, coreR, 0, Math.PI * 2);
  ctx.fill();

  // 4. Breathtaking Double-Arc Einstein Ring with subtle authentic chromatic rim shimmer
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const shimmerRot = elapsed * 0.48;

  // Outer cool cyan-violet diffraction caustic rim
  ctx.strokeStyle = `rgba(116, 206, 255, ${(0.44 * lensingStrength).toFixed(3)})`;
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.arc(cx, cy, ringRadius + 2.6, 0, Math.PI * 2);
  ctx.stroke();

  // Inner warm starlight-amber photon sphere fringe
  ctx.strokeStyle = `rgba(255, 218, 138, ${(0.48 * lensingStrength).toFixed(3)})`;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.arc(cx, cy, ringRadius - 2.2, 0, Math.PI * 2);
  ctx.stroke();

  // Razor-crisp primary luminous Einstein Ring
  const ringGrad = ctx.createLinearGradient(
    cx - ringRadius,
    cy - ringRadius,
    cx + ringRadius,
    cy + ringRadius
  );
  ringGrad.addColorStop(0, `rgba(255, 255, 255, ${(0.96 * lensingStrength).toFixed(3)})`);
  ringGrad.addColorStop(0.34, `rgba(154, 224, 255, ${(0.88 * lensingStrength).toFixed(3)})`);
  ringGrad.addColorStop(0.66, `rgba(255, 232, 166, ${(0.9 * lensingStrength).toFixed(3)})`);
  ringGrad.addColorStop(1, `rgba(192, 234, 255, ${(0.94 * lensingStrength).toFixed(3)})`);
  ctx.strokeStyle = ringGrad;
  ctx.lineWidth = 2.1;
  ctx.beginPath();
  ctx.arc(cx, cy, ringRadius, 0, Math.PI * 2);
  ctx.stroke();

  // Two opposing brilliant double-arc gravitational lensing cusps (classic astronomical Einstein Ring signature!)
  const drawCuspArc = (centerAngle: number, arcHalf: number, tint: string, radOffset: number) => {
    ctx.strokeStyle = tint;
    ctx.lineWidth = 4.4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(cx, cy, ringRadius + radOffset, centerAngle - arcHalf, centerAngle + arcHalf);
    ctx.stroke();

    const fx = cx + Math.cos(centerAngle) * (ringRadius + radOffset);
    const fy = cy + Math.sin(centerAngle) * (ringRadius + radOffset);
    const flare = ctx.createRadialGradient(fx, fy, 0.5, fx, fy, 18);
    flare.addColorStop(0, `rgba(255, 255, 255, ${(0.92 * lensingStrength).toFixed(3)})`);
    flare.addColorStop(0.4, `rgba(170, 226, 255, ${(0.42 * lensingStrength).toFixed(3)})`);
    flare.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = flare;
    ctx.beginPath();
    ctx.arc(fx, fy, 18, 0, Math.PI * 2);
    ctx.fill();
  };

  drawCuspArc(
    -Math.PI * 0.72 + Math.sin(shimmerRot) * 0.08,
    0.58,
    `rgba(232, 247, 255, ${(0.92 * lensingStrength).toFixed(3)})`,
    0.5
  );
  drawCuspArc(
    Math.PI * 0.28 + Math.sin(shimmerRot) * 0.08,
    0.58,
    `rgba(255, 238, 184, ${(0.9 * lensingStrength).toFixed(3)})`,
    -0.5
  );

  ctx.restore();
  ctx.restore();
}

/**
 * Exclusive 4-Act Flagship Cinematic for Albert Einstein (UR · 爱因斯坦 · 时空的重构)
 *
 * Wall-clock synced timeline (~8.10s) + clamped deltaTime physics:
 * - Act 1: Deep relativistic space -> flat 3D Euclidean spacetime mesh + steady Bern pocket watch + straight photon beam
 * - Act 2: Central singularity warps 3D mesh into Gaussian gravitational funnel in real time -> watch slows visibly (time dilation!) -> background starlight bends into a double-arc chromatic Einstein Ring
 * - Act 3: Relativistic gravitational wave ripples across curved grid -> geodesic light streams wrap tightly into UR card silhouette
 * - Act 4 -> Triumph: Cosmic amber-cobalt dawn -> weighted 3D Einstein UR card -> settling starlight motes & rAF stop
 */
export const EinsteinRevealStage: React.FC<RevealStageProps> = ({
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
  const [beat, setBeat] = useState<EinsteinBeat>(reducedMotion ? 'act1' : 'extract');
  const [heroFlipped, setHeroFlipped] = useState(false);
  const [cardVisible, setCardVisible] = useState(false);
  const [headerVisible, setHeaderVisible] = useState(false);
  const [controlsReady, setControlsReady] = useState(false);
  const [epigraphMode, setEpigraphMode] = useState<'none' | 'space' | 'curved'>('none');
  const [darknessLevel, setDarknessLevel] = useState(0);
  const [dawnRadius, setDawnRadius] = useState(0);
  const [climaxBloom, setClimaxBloom] = useState(0);
  const [act2ChalkAlpha, setAct2ChalkAlpha] = useState(0);
  const [cinematicRafActive, setCinematicRafActive] = useState(true);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const cameraContainerRef = useRef<HTMLDivElement>(null);
  const cameraRef = useRef(new CameraRig());
  const starsRef = useRef<BackgroundStar[]>([]);
  const geodesicsRef = useRef<GeodesicPhoton[]>([]);
  const motesRef = useRef<EinsteinMote[]>([]);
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
    setAct2ChalkAlpha(0);
    setEpigraphMode('curved');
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
    setEpigraphMode('space');
    setCardVisible(false);
    setHeaderVisible(false);
    setControlsReady(false);
    soundEngine.playUrThemeCue('einstein', 'act1');

    const t1 = window.setTimeout(() => {
      if (skippedRef.current) return;
      setBeat('act2');
      setAct2ChalkAlpha(0.86);
      soundEngine.playUrThemeCue('einstein', 'act2');
    }, 750);

    const t2 = window.setTimeout(() => {
      if (skippedRef.current) return;
      setBeat('act4');
      setAct2ChalkAlpha(0);
      setDarknessLevel(0);
      setDawnRadius(1);
      setEpigraphMode('curved');
      setCardVisible(true);
      setHeaderVisible(true);
      soundEngine.playUrThemeCue('einstein', 'act4');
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
    setAct2ChalkAlpha(0);
    setCinematicRafActive(true);

    const camera = cameraRef.current;
    camera.reset();
    motesRef.current = [];

    syncHighDpiCanvas(canvas, ctx);

    // Seed restrained relativistic deep-space background starfield
    const stars: BackgroundStar[] = [];
    const starTints = ['#e6f3ff', '#b8dcff', '#fff2cc', '#d4e4ff'];
    for (let i = 0; i < 64; i++) {
      stars.push({
        xNorm: Math.random(),
        yNorm: Math.random(),
        size: 0.65 + Math.random() * 1.45,
        alpha: 0.16 + Math.random() * 0.48,
        phase: Math.random() * Math.PI * 2,
        tint: starTints[i % starTints.length],
      });
    }
    starsRef.current = stars;

    // Seed geodesic light-stream photons for Act 3 relativistic convergence
    const geodesics: GeodesicPhoton[] = [];
    for (let i = 0; i < 52; i++) {
      geodesics.push({
        lane: (i / 51) * 2 - 1,
        t: Math.random(),
        speed: 0.58 + Math.random() * 0.42,
        size: 1.3 + Math.random() * 1.9,
        isGold: i % 3 === 0,
      });
    }
    geodesicsRef.current = geodesics;

    const spawnStarlightMotes = (cx: number, cy: number) => {
      const palette = ['#d8eeff', '#9cd4ff', '#ffe4a2', '#ffffff', '#7aa9e6'];
      const motes: EinsteinMote[] = [];
      for (let i = 0; i < 56; i++) {
        const ang = (Math.PI * 2 * i) / 56 + (Math.random() - 0.5) * 0.14;
        const speed = 115 + Math.random() * 310;
        motes.push({
          x: cx + (Math.random() - 0.5) * 22,
          y: cy + (Math.random() - 0.5) * 22,
          vx: Math.cos(ang) * speed,
          vy: Math.sin(ang) * speed - 20,
          size: 2.3 + Math.random() * 3.8,
          color: palette[i % palette.length],
          age: 0,
          maxAge: 1.5 + Math.random() * 1.1,
          rot: Math.random() * Math.PI * 2,
          rotVel: (Math.random() - 0.5) * 4.0,
          kind: i % 4 === 0 ? 'orb' : 'star',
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

    // Integrated proper-time watch hand angle (physically decelerates under Act 2 gravity!)
    let watchSecondAngle = 0;

    let lastDarkness = -1;
    let lastDawn = -1;
    let lastBloom = -1;
    let lastChalk = -1;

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
        soundEngine.playUrThemeCue('einstein', 'breach');
        camera.triggerImpulse(2.8);
        camera.setTarget(1.03, 0, 0);
      }
      if (!fired.act1 && elapsed >= T_ACT1) {
        fired.act1 = true;
        setBeat('act1');
        setEpigraphMode('space');
        soundEngine.playUrThemeCue('einstein', 'act1');
        camera.setTarget(1.055, 0, 8);
      }
      if (!fired.act2 && elapsed >= T_ACT2) {
        fired.act2 = true;
        setBeat('act2');
        soundEngine.playUrThemeCue('einstein', 'act2');
        camera.triggerImpulse(2.4);
        camera.setTarget(1.015, 0, 0);
      }
      if (!fired.act3 && elapsed >= T_ACT3) {
        fired.act3 = true;
        setBeat('act3');
        setEpigraphMode('none');
        soundEngine.playUrThemeCue('einstein', 'act3');
        camera.triggerImpulse(2.0);
        camera.setTarget(1.042, 0, 0);
      }
      if (!fired.act4 && elapsed >= T_ACT4) {
        fired.act4 = true;
        setBeat('act4');
        setEpigraphMode('curved');
        soundEngine.playUrThemeCue('einstein', 'act4');
        camera.triggerImpulse(3.0);
        camera.setTarget(1.026, 0, 0);
        spawnStarlightMotes(cx, cy);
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

      // ===== 3. CONTINUOUS RELATIVISTIC DARKNESS -> COSMIC AMBER-COBALT DAWN =====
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

      const chIn = smoothstep(T_ACT2 + 0.22, T_ACT2 + 0.72, elapsed);
      const chOut = 1 - smoothstep(T_ACT3 - 0.24, T_ACT3 + 0.2, elapsed);
      const nextChalk = Number((chIn * chOut).toFixed(2));
      if (Math.abs(nextChalk - lastChalk) >= 0.02) {
        lastChalk = nextChalk;
        setAct2ChalkAlpha(nextChalk);
      }

      // ===== 4. CONTINUOUS HIGH-DPI CANVAS COMPOSITION =====
      ctx.clearRect(0, 0, w, h);

      // Deep-space starfield during Acts 1–3 (gravitationally lensed slightly outward near center in Act 2!)
      const wellDepth = easeInOutSine(smoothstep(T_ACT2 - 0.06, T_ACT2 + 1.15, elapsed));
      const cosmosAlpha =
        smoothstep(T_ACT1 - 0.14, T_ACT1 + 0.24, elapsed) *
        (1 - smoothstep(T_ACT4 - 0.06, T_ACT4 + 0.42, elapsed));

      if (cosmosAlpha > 0.01) {
        ctx.save();
        for (const s of starsRef.current) {
          let sx = s.xNorm * w;
          let sy = s.yNorm * h;
          // Subtle gravitational apparent displacement of background stars around central mass
          if (wellDepth > 0.01) {
            const dx = sx - cx;
            const dy = sy - cy;
            const dist = Math.hypot(dx, dy) + 18;
            const shift = (wellDepth * 1600) / (dist + 40);
            sx += (dx / dist) * shift;
            sy += (dy / dist) * shift;
          }
          const tw = 0.62 + 0.38 * Math.sin(elapsed * 2.4 + s.phase);
          ctx.fillStyle = s.tint;
          ctx.globalAlpha = s.alpha * tw * cosmosAlpha;
          ctx.beginPath();
          ctx.arc(sx, sy, s.size, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      // --- CONTINUOUS 3D SPACETIME METRIC MESH (ACTS 1–3: Flat -> Gaussian Funnel -> Gravitational Wave) ---
      if (elapsed >= T_ACT1 - 0.16 && elapsed <= T_CARD_EMERGE + 0.22) {
        const meshIn = smoothstep(T_ACT1 - 0.12, T_ACT1 + 0.26, elapsed);
        const meshOut = 1 - smoothstep(T_ACT4 - 0.08, T_CARD_EMERGE + 0.16, elapsed);
        const meshAlpha = meshIn * meshOut;
        const waveProgress = clamp01((elapsed - T_ACT3) / (T_ACT4 - T_ACT3));
        const convergeProgress = smoothstep(T_ACT4 - 0.72, T_ACT4, elapsed);

        drawSpacetimeMesh3D(
          ctx,
          w,
          h,
          cx,
          cy,
          wellDepth,
          waveProgress,
          convergeProgress,
          meshAlpha
        );

        // --- ACT 1: STRAIGHT COLLIMATED PHOTON BEAM TRAVELING AT CONSTANT SPEED c ---
        if (elapsed >= T_ACT1 - 0.04 && elapsed <= T_ACT2 + 0.28) {
          const beamAlpha =
            smoothstep(T_ACT1, T_ACT1 + 0.2, elapsed) *
            (1 - smoothstep(T_ACT2 - 0.12, T_ACT2 + 0.22, elapsed));
          const beamT = clamp01((elapsed - (T_ACT1 + 0.08)) / (T_ACT2 - (T_ACT1 + 0.14)));
          const startX = -30;
          const endX = w + 30;
          const photonX = lerp(startX, endX, beamT);
          const photonY = cy;

          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          const tailLen = Math.min(w * 0.42, 340);
          const tailX = Math.max(startX, photonX - tailLen);
          const beamGrad = ctx.createLinearGradient(tailX, photonY, photonX, photonY);
          beamGrad.addColorStop(0, 'rgba(156, 218, 255, 0)');
          beamGrad.addColorStop(0.55, `rgba(210, 238, 255, ${(0.55 * beamAlpha).toFixed(3)})`);
          beamGrad.addColorStop(1, `rgba(255, 255, 255, ${(0.96 * beamAlpha).toFixed(3)})`);

          // Soft bloom trail
          ctx.strokeStyle = beamGrad;
          ctx.lineWidth = 8.5;
          ctx.lineCap = 'round';
          ctx.globalAlpha = 0.28 * beamAlpha;
          ctx.beginPath();
          ctx.moveTo(tailX, photonY);
          ctx.lineTo(photonX, photonY);
          ctx.stroke();

          // Crisp collimated photon core
          ctx.globalAlpha = beamAlpha;
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.moveTo(tailX, photonY);
          ctx.lineTo(photonX, photonY);
          ctx.stroke();

          // Leading luminous photon head
          const headGlow = ctx.createRadialGradient(photonX, photonY, 0.5, photonX, photonY, 22);
          headGlow.addColorStop(0, `rgba(255, 255, 255, ${(0.98 * beamAlpha).toFixed(3)})`);
          headGlow.addColorStop(0.38, `rgba(164, 224, 255, ${(0.54 * beamAlpha).toFixed(3)})`);
          headGlow.addColorStop(1, 'rgba(120, 180, 255, 0)');
          ctx.fillStyle = headGlow;
          ctx.beginPath();
          ctx.arc(photonX, photonY, 22, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }

        // --- ACTS 1–2: ANTIQUE BERN POCKET WATCH WITH REAL-TIME GRAVITATIONAL TIME DILATION ---
        if (elapsed >= T_ACT1 - 0.06 && elapsed <= T_ACT3 + 0.34) {
          const watchIn = smoothstep(T_ACT1 - 0.04, T_ACT1 + 0.28, elapsed);
          const watchOut = 1 - smoothstep(T_ACT3 - 0.1, T_ACT3 + 0.3, elapsed);
          const watchAlpha = watchIn * watchOut;

          // Relativistic gravitational time dilation: dτ/dt = √(1 - 0.94 * wellDepth)
          const dilationFactor = Math.sqrt(Math.max(0.04, 1 - wellDepth * 0.94));
          // Steady 2.6 rad/s in Act 1 -> visibly crawls to ~0.52 rad/s in deep Act 2 gravity well!
          watchSecondAngle += dt * 2.65 * dilationFactor;

          const watchR = Math.min(44, Math.max(28, unit * 0.072));
          const watchX =
            w < 540
              ? w - watchR - 22
              : cx + Math.min(278, Math.max(150, w * 0.28));
          const watchY =
            w < 540
              ? Math.max(watchR + 58, h * 0.19)
              : cy - Math.min(148, h * 0.23);

          drawRelativisticPocketWatch(
            ctx,
            watchX,
            watchY,
            watchR,
            watchSecondAngle,
            dilationFactor,
            watchAlpha
          );
        }

        // --- ACT 2 & EARLY ACT 3: SINGULARITY, CURVED STARLIGHT RAYS & DOUBLE-ARC EINSTEIN RING ---
        if (elapsed >= T_ACT2 - 0.14 && elapsed <= T_ACT4 + 0.12) {
          const ringIn = smoothstep(T_ACT2 - 0.08, T_ACT2 + 0.52, elapsed);
          const ringOut = 1 - smoothstep(T_ACT4 - 0.62, T_ACT4 + 0.08, elapsed);
          const lensingStrength = ringIn * (1 - smoothstep(T_ACT3 + 0.45, T_ACT4, elapsed) * 0.45);
          const ringR =
            Math.min(92, Math.max(52, unit * 0.145)) *
            lerp(0.76, 1.0, easeOutCubic(ringIn)) *
            (1 - convergeProgress * 0.25);

          drawEinsteinRingAndLensing(
            ctx,
            w,
            cx,
            cy,
            ringR,
            lensingStrength,
            elapsed,
            ringIn * ringOut
          );
        }

        // --- ACT 3: EXPANDING GRAVITATIONAL WAVE & CURVED GEODESIC CONVERGENCE INTO UR CARD FRAME ---
        if (elapsed >= T_ACT3 - 0.12 && elapsed <= T_CARD_EMERGE + 0.22) {
          const a3In = smoothstep(T_ACT3 - 0.1, T_ACT3 + 0.2, elapsed);
          const a3Out = 1 - smoothstep(T_ACT4 - 0.04, T_CARD_EMERGE + 0.18, elapsed);
          const a3Alpha = a3In * a3Out;

          // Subtle concentric gravitational-wave phase rings expanding smoothly
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          for (let rIdx = 0; rIdx < 3; rIdx++) {
            const p = clamp01(waveProgress * 1.25 - rIdx * 0.22);
            if (p <= 0.01 || p >= 0.99) continue;
            const gwR = lerp(unit * 0.12, Math.max(w, h) * 0.56, easeOutCubic(p));
            const gwA = Math.sin(p * Math.PI) * 0.42 * a3Alpha;
            ctx.strokeStyle =
              rIdx === 1
                ? `rgba(255, 228, 158, ${gwA.toFixed(3)})`
                : `rgba(146, 214, 255, ${gwA.toFixed(3)})`;
            ctx.lineWidth = rIdx === 0 ? 2.1 : 1.3;
            ctx.beginPath();
            ctx.ellipse(cx, cy, gwR, gwR * 0.64, 0, 0, Math.PI * 2);
            ctx.stroke();
          }

          // Flowing relativistic geodesic light streams wrapping into the UR card perimeter
          const cardHalfW = Math.min(170, w * 0.31);
          const cardHalfH = cardHalfW * 1.45;
          const convSmooth = easeInOutSine(convergeProgress);

          for (const g of geodesicsRef.current) {
            g.t += g.speed * dt;
            if (g.t > 1) g.t -= 1;

            // Orbiting curved relativistic spiral stream before locking onto card perimeter
            const orbitAng = g.lane * Math.PI + g.t * Math.PI * 2.4 + elapsed * 1.1;
            const orbitR = lerp(unit * 0.36, unit * 0.16, g.t * 0.5) * (0.85 + Math.abs(g.lane) * 0.35);
            const sx = cx + Math.cos(orbitAng) * orbitR;
            const sy = cy + Math.sin(orbitAng) * orbitR * 0.72;

            // Card perimeter target
            const perimAng = g.lane * Math.PI + g.t * Math.PI * 2;
            const cosA = Math.cos(perimAng);
            const sinA = Math.sin(perimAng);
            const rectScale = 1 / Math.max(Math.abs(cosA) / cardHalfW, Math.abs(sinA) / cardHalfH);
            const tx = cx + cosA * rectScale;
            const ty = cy + sinA * rectScale;

            const px = lerp(sx, tx, convSmooth);
            const py = lerp(sy, ty, convSmooth);
            const tangAng = orbitAng + Math.PI * 0.5;
            const segLen = lerp(18, 12, convSmooth);
            const tailX = px - Math.cos(tangAng) * segLen;
            const tailY = py - Math.sin(tangAng) * segLen;

            const lifeA = Math.sin(g.t * Math.PI) * a3Alpha * 0.85;
            ctx.strokeStyle = g.isGold
              ? `rgba(255, 228, 156, ${lifeA.toFixed(3)})`
              : `rgba(154, 220, 255, ${lifeA.toFixed(3)})`;
            ctx.lineWidth = g.size;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(tailX, tailY);
            ctx.lineTo(px, py);
            ctx.stroke();
          }
          ctx.restore();

          // Converging Mercury-Cyan & Warm Starlight-Gold UR Card Silhouette
          drawConvergingCardFrame(
            ctx,
            w,
            cx,
            cy,
            convergeProgress,
            '#d8eeff',
            '#7cb8f0',
            '#ffe3a2'
          );
        }
      }

      // --- ACT 4 & TRIUMPH: QUIET STARLIGHT SETTLING MOTES ---
      let motesStillAlive = false;
      if (elapsed >= T_ACT4 && motesRef.current.length > 0) {
        const alive: EinsteinMote[] = [];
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
          const alpha = Math.pow(life, 1.35) * 0.88;
          if (m.kind === 'orb') {
            ctx.save();
            ctx.globalAlpha = alpha;
            ctx.fillStyle = m.color;
            ctx.beginPath();
            ctx.arc(m.x, m.y, m.size * 0.65, 0, Math.PI * 2);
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

      // Stop rAF completely after Triumph settles so museum inspection runs at 0% idle canvas CPU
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
      data-testid="einstein-reveal-stage"
      data-reveal-beat={beat}
      data-cinematic-raf={cinematicRafActive ? 'true' : 'false'}
      className={
        isFullCinemaDark
          ? 'fixed inset-0 z-50 pt-16 light-museum-table overflow-hidden flex flex-col items-center justify-center'
          : 'relative flex-1 w-full min-h-[calc(100vh-4rem)] overflow-hidden flex flex-col items-center justify-center'
      }
    >
      {/* ================= DEEP RELATIVISTIC SPACE -> COSMIC AMBER-COBALT DAWN ================= */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          opacity: darknessLevel,
          background:
            dawnRadius > 0.01
              ? `radial-gradient(circle at 50% 48%, rgba(255, 245, 218, 0) ${(dawnRadius * 48).toFixed(1)}%, rgba(11, 18, 38, 0.9) ${(dawnRadius * 74 + 18).toFixed(1)}%, #040710 100%)`
              : 'radial-gradient(ellipse 74% 64% at 50% 46%, #101930 0%, #060913 52%, #03050b 100%)',
        }}
      />

      {/* Quiet Cosmic Amber-Cobalt Museum Halo behind settled card */}
      <div
        className="absolute inset-0 pointer-events-none transition-opacity duration-700"
        style={{
          opacity: cardVisible ? (beat === 'triumph' ? 0.56 : 0.85) : 0,
          background:
            'radial-gradient(circle 460px at 50% 48%, rgba(255, 244, 216, 0.76) 0%, rgba(146, 198, 246, 0.2) 42%, rgba(235, 196, 118, 0.14) 64%, transparent 80%)',
        }}
      />

      {/* Back-Stage Starlight Amber-Cobalt Climax Bloom (behind card so portrait stays crisp) */}
      {climaxBloom > 0.01 && (
        <div
          className="absolute inset-0 pointer-events-none z-10"
          style={{
            opacity: climaxBloom,
            background:
              'radial-gradient(circle 540px at 50% 48%, rgba(255, 252, 238, 0.96) 0%, rgba(164, 214, 255, 0.46) 40%, rgba(246, 212, 134, 0.34) 70%, transparent 100%)',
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

        {/* PHASE 0: PHYSICAL CARD EXTRACTION & MERCURY-CYAN UR BREACH */}
        {showExtractionCard && !reducedMotion && (
          <UrExtractionOverlay
            pack={pack}
            totalCards={totalCards}
            runId={runId}
            isBreached={isBreached}
            breachAccentHex="#a6ddff"
            breachGlowRgba="rgba(120, 196, 255, 0.58)"
            breachLabel="✦ 检测到相对论时空曲率共鸣 · UR 档案苏醒"
          />
        )}

        {/* ACT 2 CHALKBOARD MARGINALIA OVERLAY (SUBTLE STARLIGHT-MERCURY INK) */}
        {act2ChalkAlpha > 0.01 && (
          <div
            className="absolute inset-0 pointer-events-none z-20 flex items-center justify-center"
            style={{ opacity: act2ChalkAlpha }}
            aria-hidden="true"
          >
            <div className="relative w-full max-w-4xl h-[440px] px-6">
              <div className="hidden sm:block absolute top-10 left-6 sm:left-10">
                <div className="font-mono-archival text-xs sm:text-base tracking-[0.16em] text-[#e2f2ff]/92">
                  Gμν = 8πG/c⁴ · Tμν
                </div>
                <div className="font-mono-archival text-[11px] sm:text-xs tracking-[0.14em] text-[#b8dcfa]/78 mt-1">
                  ds² = gμν dxμ dxν
                </div>
              </div>

              <div className="hidden sm:block absolute bottom-16 left-10">
                <div className="font-editorial italic text-base sm:text-lg tracking-[0.18em] text-[#ffe9b2]/90">
                  E = mc²
                </div>
                <div className="font-mono-archival text-[10.5px] tracking-[0.18em] text-[#b4d6f5]/74 mt-0.5">
                  ANNUS MIRABILIS · BERN 1905
                </div>
              </div>

              <div className="hidden sm:block absolute bottom-16 right-10 text-right">
                <div className="font-mono-archival text-xs tracking-[0.16em] text-[#d6ecff]/78">
                  dτ = dt · √(1 − r_s / r)
                </div>
                <div className="font-editorial italic text-xs tracking-[0.16em] text-[#f2d692]/76 mt-0.5">
                  PRUSSIAN ACADEMY · 1915
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ACT 4 & QUIET MUSEUM APPRECIATION: WEIGHTED 3D EINSTEIN UR CARD */}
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
            epigraph="“空间告诉物质如何运动，物质告诉空间如何弯曲。”"
            inspectionHint="拖动倾斜细赏水银钛金倒角与倾角显现的闵可夫斯基光锥隐藏烫金 · 点击或横滑翻看背面档案"
            themeAccentColor="#2d4c7a"
            onViewAllResults={onViewAllResults}
            onDrawAgain={onDrawAgain}
          />
        )}
      </div>

      {/* ================= EDITORIAL SUBTITLE LAYER ================= */}
      {epigraphMode === 'space' && !cardVisible && (
        <div
          data-testid="einstein-act-subtitle"
          className="absolute bottom-12 sm:bottom-16 inset-x-4 z-30 flex flex-col items-center text-center pointer-events-none"
        >
          <p className="font-editorial italic text-base sm:text-xl tracking-[0.22em] text-[#dceeff]/92 drop-shadow-[0_2px_16px_rgba(3,5,12,0.9)] transition-opacity duration-700">
            “绝对时空并非静止的舞台，质量令星光与时间随之弯曲……”
          </p>
        </div>
      )}

      {epigraphMode === 'curved' && !headerVisible && (
        <div
          data-testid="einstein-dawn-epigraph"
          className="absolute bottom-12 sm:bottom-16 inset-x-4 z-30 flex flex-col items-center text-center pointer-events-none"
        >
          <p className="ur-banner-reveal font-editorial italic text-base sm:text-xl tracking-[0.18em] text-[#284570] drop-shadow-[0_2px_18px_rgba(255,248,228,0.96)]">
            “空间告诉物质如何运动，物质告诉空间如何弯曲。”
          </p>
        </div>
      )}

      {/* ================= SKIP CINEMATIC BUTTON ================= */}
      {showSkip && <UrSkipButton darknessLevel={darknessLevel} onSkip={jumpToQuietTriumph} />}
    </div>
  );
};
