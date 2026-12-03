import React, { useCallback, useEffect, useRef, useState } from 'react';
import { PACK_MAP } from '../config/packs';
import { NEWTON_CHARACTER } from '../data/charactersSchema';
import { soundEngine } from '../engine/soundEngine';
import type { PackId } from '../types/game';
import { CharacterCard3D } from './CharacterCard3D';
import { TactilePack3D, type TearDirection, type TearStatusSnapshot } from './TactilePack3D';

export type DrawPhase =
  | 'sealed'
  | 'extracting'
  | 'gravity'
  | 'prism'
  | 'climax'
  | 'triumph';

interface NewtonDrawStageProps {
  packId: PackId;
  onChangePackId: (id: PackId) => void;
  /** Increment when launched from an already-torn pack in the 25-pack modal */
  externalExtractToken?: number;
}

const FEATURED_REVEAL_PACK_IDS: PackId[] = [
  'domain-math-science',
  'craft-holo-prism',
  'craft-gilded-atelier',
  'mystery-singularity',
];

interface WarpStar {
  x: number;
  y: number;
  z: number;
  pz: number;
  color: string;
  size: number;
}

interface BurstParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
  radius: number;
  angularVel: number;
  size: number;
  color: string;
  alpha: number;
  life: number;
  maxLife: number;
  kind: 'orbit' | 'prism-ray' | 'burst-star' | 'foil-ribbon' | 'ambient';
  rot: number;
  rotVel: number;
}

const PRISM_COLORS = [
  '#ff5578',
  '#ffa63d',
  '#ffe85c',
  '#3ee8b2',
  '#42d0ff',
  '#7e8aff',
  '#c078ff',
];

const GOLD_COLORS = ['#fff9de', '#ffd86b', '#f0b63e', '#ffecb3', '#ffffff'];

const FLOATING_FORMULAS = [
  { text: 'F = G · m₁m₂ / r²', top: '17%', left: '11%', delay: '0.1s' },
  { text: 'd/dx (xⁿ) = n·xⁿ⁻¹', top: '24%', right: '10%', delay: '0.35s' },
  { text: 'F = dp / dt', bottom: '24%', left: '12%', delay: '0.55s' },
  { text: 'OPTICKS · 1704', bottom: '20%', right: '11%', delay: '0.25s' },
];

/**
 * Unified, Zero-Cut Physical Pack Tear -> Card Slide-Out -> Surprise UR Breach ->
 * Slow Suspenseful 6.5s Cosmic Planetarium & Optical Prism Supernova -> Sunlit Museum Triumph.
 */
export const NewtonDrawStage: React.FC<NewtonDrawStageProps> = ({
  packId,
  onChangePackId,
  externalExtractToken = 0,
}) => {
  const pack = PACK_MAP[packId] ?? PACK_MAP['domain-math-science'];

  const [phase, setPhase] = useState<DrawPhase>('sealed');
  const [breached, setBreached] = useState(false);
  const [runId, setRunId] = useState(0);
  const [packResetKey, setPackResetKey] = useState(0);
  const [demoRip, setDemoRip] = useState<{ id: number; direction: TearDirection } | null>(null);
  const [tearStatus, setTearStatus] = useState<TearStatusSnapshot>({
    progress: 0,
    direction: null,
    tornOff: false,
    isTearing: false,
  });
  const [cardFlipped, setCardFlipped] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const phaseRef = useRef<DrawPhase>('sealed');
  const breachedRef = useRef<boolean>(false);
  const timersRef = useRef<number[]>([]);
  const particlesRef = useRef<BurstParticle[]>([]);
  const warpStarsRef = useRef<WarpStar[]>([]);
  const burstRunRef = useRef<number>(-1);
  const lastExtTokenRef = useRef<number>(externalExtractToken);

  phaseRef.current = phase;
  breachedRef.current = breached;

  const clearTimers = useCallback(() => {
    for (const id of timersRef.current) {
      window.clearTimeout(id);
    }
    timersRef.current = [];
  }, []);

  const spawnSupernovaBurst = useCallback((w: number, h: number) => {
    const cx = w * 0.5;
    const cy = h * 0.48;
    const burst: BurstParticle[] = [];

    // 180 blazing 4-point diamond stars & rainbow prism sparks
    for (let i = 0; i < 180; i++) {
      const ang = (Math.PI * 2 * i) / 180 + (Math.random() - 0.5) * 0.14;
      const speed = 3.5 + Math.random() * 19.5;
      const isPrism = i % 3 === 0;
      burst.push({
        x: cx + (Math.random() - 0.5) * 20,
        y: cy + (Math.random() - 0.5) * 20,
        vx: Math.cos(ang) * speed,
        vy: Math.sin(ang) * speed,
        angle: ang,
        radius: 0,
        angularVel: 0,
        size: isPrism ? 3.5 + Math.random() * 6 : 4.5 + Math.random() * 8.5,
        color: isPrism
          ? PRISM_COLORS[i % PRISM_COLORS.length]
          : GOLD_COLORS[i % GOLD_COLORS.length],
        alpha: 1,
        life: 0,
        maxLife: 95 + Math.random() * 85,
        kind: 'burst-star',
        rot: Math.random() * Math.PI * 2,
        rotVel: (Math.random() - 0.5) * 0.18,
      });
    }

    // 100 tumbling 24K liquid-gold foil confetti ribbons
    for (let i = 0; i < 100; i++) {
      const ang = Math.random() * Math.PI * 2;
      const speed = 2.5 + Math.random() * 14.5;
      burst.push({
        x: cx,
        y: cy,
        vx: Math.cos(ang) * speed,
        vy: Math.sin(ang) * speed - 2.2,
        angle: ang,
        radius: 0,
        angularVel: 0,
        size: 6 + Math.random() * 8,
        color: i % 5 === 0 ? PRISM_COLORS[i % PRISM_COLORS.length] : GOLD_COLORS[i % GOLD_COLORS.length],
        alpha: 0.98,
        life: 0,
        maxLife: 135 + Math.random() * 95,
        kind: 'foil-ribbon',
        rot: Math.random() * Math.PI * 2,
        rotVel: (Math.random() - 0.5) * 0.25,
      });
    }

    particlesRef.current.push(...burst);
  }, []);

  const seedGravityOrbits = useCallback((w: number, h: number) => {
    const maxR = Math.hypot(w, h) * 0.52;
    const orbits: BurstParticle[] = [];
    for (let i = 0; i < 140; i++) {
      const radius = 110 + Math.random() * maxR;
      const angle = Math.random() * Math.PI * 2;
      orbits.push({
        x: w * 0.5 + Math.cos(angle) * radius,
        y: h * 0.48 + Math.sin(angle) * radius,
        vx: 0,
        vy: 0,
        angle,
        radius,
        angularVel: 0.012 + Math.random() * 0.022,
        size: 2.2 + Math.random() * 4.5,
        color: i % 4 === 0 ? '#7ef0ff' : GOLD_COLORS[i % GOLD_COLORS.length],
        alpha: 0.4 + Math.random() * 0.6,
        life: 0,
        maxLife: 340,
        kind: 'orbit',
        rot: 0,
        rotVel: 0.05,
      });
    }
    particlesRef.current.push(...orbits);
  }, []);

  /** Starts the continuous 6.5-second suspenseful extraction -> cosmic prism -> supernova sequence! */
  const startExtractionSequence = useCallback(() => {
    clearTimers();
    const nextRun = Date.now();
    setRunId(nextRun);
    setCardFlipped(false);
    setBreached(false);
    setPhase('extracting');
    particlesRef.current = [];
    burstRunRef.current = -1;

    soundEngine.playCardExtractSlide();

    // 0.85s: SURPRISE UR BREACH right as card rises clear of the pack mouth!
    const tBreach = window.setTimeout(() => {
      setBreached(true);
      soundEngine.playUrSurpriseBreach();
      const cw = canvasRef.current?.clientWidth || window.innerWidth;
      const ch = canvasRef.current?.clientHeight || window.innerHeight;
      seedGravityOrbits(cw, ch);
    }, 850);

    // 1.75s: ACT 2 — Slow, majestic Gravity Well & Planetarium Cosmos (1.7s build)
    const tGravity = window.setTimeout(() => {
      setPhase('gravity');
      soundEngine.playUrGravityBuild();
    }, 1750);

    // 3.45s: ACT 3 — Giant Crystal Optical Prism Refraction & Slow Falling Golden Apple (1.85s build)
    const tPrism = window.setTimeout(() => {
      setPhase('prism');
      soundEngine.playUrPrismRefract();
    }, 3450);

    // 5.30s: ACT 4 — Camera-Shaking Supernova Shatter + 720deg Hero Newton Flourish (1.25s)
    const tClimax = window.setTimeout(() => {
      setPhase('climax');
      soundEngine.playUrGrandReveal();
      const cw = canvasRef.current?.clientWidth || window.innerWidth;
      const ch = canvasRef.current?.clientHeight || window.innerHeight;
      if (burstRunRef.current !== nextRun) {
        burstRunRef.current = nextRun;
        spawnSupernovaBurst(cw, ch);
      }
    }, 5300);

    // 6.55s: ACT 5 — Sunlit Museum Triumph with lingering golden cathedral rays & live 3D Newton!
    const tTriumph = window.setTimeout(() => {
      setPhase('triumph');
    }, 6550);

    timersRef.current = [tBreach, tGravity, tPrism, tClimax, tTriumph];
  }, [clearTimers, seedGravityOrbits, spawnSupernovaBurst]);

  // Handle external launch from the 25-pack modal (already torn -> immediately slide card out!)
  useEffect(() => {
    if (externalExtractToken !== lastExtTokenRef.current) {
      lastExtTokenRef.current = externalExtractToken;
      if (externalExtractToken > 0) {
        startExtractionSequence();
      }
    }
  }, [externalExtractToken, startExtractionSequence]);

  useEffect(() => clearTimers, [clearTimers]);

  const handleResetToPack = useCallback(() => {
    clearTimers();
    setPhase('sealed');
    setBreached(false);
    setCardFlipped(false);
    setDemoRip(null);
    setPackResetKey((k) => k + 1);
    setTearStatus({ progress: 0, direction: null, tornOff: false, isTearing: false });
    particlesRef.current = [];
  }, [clearTimers]);

  const handleAutoRipAndDraw = () => {
    if (phase !== 'sealed') {
      handleResetToPack();
      window.setTimeout(() => {
        setDemoRip((prev) => ({ id: (prev?.id ?? 0) + 1, direction: 'ltr' }));
      }, 60);
      return;
    }
    setDemoRip((prev) => ({
      id: (prev?.id ?? 0) + 1,
      direction: (prev?.id ?? 0) % 2 === 0 ? 'ltr' : 'rtl',
    }));
  };

  const handleSkipToTriumph = () => {
    clearTimers();
    setBreached(true);
    setPhase('triumph');
    const cw = canvasRef.current?.clientWidth || window.innerWidth;
    const ch = canvasRef.current?.clientHeight || window.innerHeight;
    if (burstRunRef.current !== runId) {
      burstRunRef.current = runId;
      spawnSupernovaBurst(cw, ch);
    }
  };

  const handleSwitchPack = (id: PackId) => {
    clearTimers();
    onChangePackId(id);
    setPhase('sealed');
    setBreached(false);
    setDemoRip(null);
    setPackResetKey((k) => k + 1);
  };

  // ================= FULL-SCREEN 60FPS COSMIC VOLUMETRIC CANVAS ENGINE =================
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Seed 210 3D perspective warp stars
    if (warpStarsRef.current.length === 0) {
      const stars: WarpStar[] = [];
      for (let i = 0; i < 210; i++) {
        const z = 0.08 + Math.random() * 1.1;
        stars.push({
          x: (Math.random() - 0.5) * 2.1,
          y: (Math.random() - 0.5) * 2.1,
          z,
          pz: z,
          color: i % 5 === 0 ? '#8ef2ff' : i % 7 === 0 ? '#d8b4ff' : '#fff4cf',
          size: 0.9 + Math.random() * 2.1,
        });
      }
      warpStarsRef.current = stars;
    }

    let rafId = 0;
    let time = 0;

    const syncSize = () => {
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

    const drawStar4 = (
      c: CanvasRenderingContext2D,
      x: number,
      y: number,
      r: number,
      rot: number,
      color: string,
      alpha: number
    ) => {
      c.save();
      c.translate(x, y);
      c.rotate(rot);
      c.globalAlpha = Math.max(0, Math.min(1, alpha));
      c.fillStyle = color;
      c.beginPath();
      const inner = r * 0.22;
      for (let i = 0; i < 8; i++) {
        const rad = i % 2 === 0 ? r : inner;
        const a = (i * Math.PI) / 4;
        const px = Math.cos(a) * rad;
        const py = Math.sin(a) * rad;
        if (i === 0) c.moveTo(px, py);
        else c.lineTo(px, py);
      }
      c.closePath();
      c.fill();
      c.restore();
    };

    const tick = () => {
      time += 0.016;
      const { w, h } = syncSize();
      const cx = w * 0.5;
      const cy = h * 0.48;
      const curPhase = phaseRef.current;
      const curBreached = breachedRef.current;

      ctx.clearRect(0, 0, w, h);

      const isCosmic =
        (curPhase === 'extracting' && curBreached) ||
        curPhase === 'gravity' ||
        curPhase === 'prism';

      // 1. VOLUMETRIC ROTATING CATHEDRAL GOD-RAYS (Dramatic in cosmic + climax, soft golden glow in triumph!)
      if (isCosmic || curPhase === 'climax' || curPhase === 'triumph') {
        const rayCount = 18;
        const rayRadius = Math.hypot(w, h) * 0.72;
        const baseAlpha =
          curPhase === 'climax'
            ? 0.24
            : curPhase === 'prism'
              ? 0.19
              : curPhase === 'gravity'
                ? 0.14
                : curPhase === 'triumph'
                  ? 0.09
                  : 0.11;

        ctx.save();
        ctx.translate(cx, cy);
        ctx.globalCompositeOperation = curPhase === 'triumph' ? 'source-over' : 'lighter';

        for (let i = 0; i < rayCount; i++) {
          const rotSpeed = curPhase === 'prism' || curPhase === 'climax' ? 0.24 : 0.11;
          const baseAng = (i / rayCount) * Math.PI * 2 + time * rotSpeed * (i % 2 === 0 ? 1 : -0.6);
          const halfSpread = (0.045 + (i % 3) * 0.022) * (curPhase === 'climax' ? 1.45 : 1);
          const pulse = 0.65 + 0.35 * Math.sin(time * 2.4 + i * 1.1);

          const grad = ctx.createRadialGradient(0, 0, 12, 0, 0, rayRadius);
          const rayHue =
            curPhase === 'prism' || curPhase === 'climax'
              ? i % 3 === 0
                ? 'rgba(92, 234, 255,'
                : i % 3 === 1
                  ? 'rgba(255, 224, 120,'
                  : 'rgba(216, 140, 255,'
              : 'rgba(248, 210, 108,';

          grad.addColorStop(0, `${rayHue} ${(baseAlpha * pulse * 1.6).toFixed(3)})`);
          grad.addColorStop(0.45, `${rayHue} ${(baseAlpha * pulse * 0.6).toFixed(3)})`);
          grad.addColorStop(1, `${rayHue} 0)`);

          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.arc(0, 0, rayRadius, baseAng - halfSpread, baseAng + halfSpread);
          ctx.closePath();
          ctx.fill();
        }
        ctx.restore();
      }

      // 2. 3D PERSPECTIVE WARP-SPEED STARFIELD (Full depth streaking through royal cosmos!)
      if (isCosmic || curPhase === 'climax') {
        const warpSpeed =
          curPhase === 'climax'
            ? 0.046
            : curPhase === 'prism'
              ? 0.028
              : curPhase === 'gravity'
                ? 0.017
                : 0.01;
        const scale = Math.min(w, h) * 0.62;

        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        for (const s of warpStarsRef.current) {
          s.pz = s.z;
          s.z -= warpSpeed;
          if (s.z <= 0.04) {
            s.x = (Math.random() - 0.5) * 2.1;
            s.y = (Math.random() - 0.5) * 2.1;
            s.z = 1.05 + Math.random() * 0.25;
            s.pz = s.z;
          }

          const sx = cx + (s.x / s.z) * scale;
          const sy = cy + (s.y / s.z) * scale;
          const px = cx + (s.x / s.pz) * scale;
          const py = cy + (s.y / s.pz) * scale;

          const alpha = Math.min(1, (1.15 - s.z) * 1.15);
          ctx.strokeStyle = s.color;
          ctx.globalAlpha = alpha * 0.85;
          ctx.lineWidth = Math.max(0.8, (1.15 - s.z) * s.size * 1.5);
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(px, py);
          ctx.lineTo(sx, sy);
          ctx.stroke();
        }
        ctx.restore();
      }

      // 3. ACT-SPECIFIC DYNAMIC PARTICLE EMISSIONS
      if (curPhase === 'extracting' && !curBreached && Math.random() < 0.7) {
        // Vertical golden dust rising straight out of the open pack mouth!
        particlesRef.current.push({
          x: cx + (Math.random() - 0.5) * 150,
          y: cy + 120 + Math.random() * 40,
          vx: (Math.random() - 0.5) * 0.8,
          vy: -2.2 - Math.random() * 3.8,
          angle: 0,
          radius: 0,
          angularVel: 0,
          size: 2.5 + Math.random() * 4.5,
          color: GOLD_COLORS[Math.floor(Math.random() * GOLD_COLORS.length)],
          alpha: 0.9,
          life: 0,
          maxLife: 55 + Math.random() * 30,
          kind: 'ambient',
          rot: Math.random() * Math.PI,
          rotVel: 0.06,
        });
      }

      if (curPhase === 'prism' && particlesRef.current.length < 260) {
        for (let k = 0; k < 5; k++) {
          const bandIdx = Math.floor(Math.random() * PRISM_COLORS.length);
          const spreadAngle = -0.38 + (bandIdx / (PRISM_COLORS.length - 1)) * 0.76;
          const speed = 6.5 + Math.random() * 11;
          particlesRef.current.push({
            x: cx + 28,
            y: cy + (Math.random() - 0.5) * 26,
            vx: Math.cos(spreadAngle) * speed,
            vy: Math.sin(spreadAngle) * speed,
            angle: spreadAngle,
            radius: 0,
            angularVel: 0,
            size: 2.4 + Math.random() * 4,
            color: PRISM_COLORS[bandIdx],
            alpha: 0.98,
            life: 0,
            maxLife: 50 + Math.random() * 28,
            kind: 'prism-ray',
            rot: Math.random() * Math.PI,
            rotVel: 0.09,
          });
        }
      }

      if (curPhase === 'triumph') {
        const amb = particlesRef.current.filter((pt) => pt.kind === 'ambient').length;
        if (amb < 46 && Math.random() < 0.45) {
          particlesRef.current.push({
            x: cx + (Math.random() - 0.5) * Math.min(w * 0.85, 860),
            y: cy + (Math.random() - 0.5) * Math.min(h * 0.8, 620),
            vx: (Math.random() - 0.5) * 0.45,
            vy: -0.35 - Math.random() * 0.6,
            angle: 0,
            radius: 0,
            angularVel: 0,
            size: 3 + Math.random() * 5.2,
            color:
              Math.random() < 0.28
                ? PRISM_COLORS[Math.floor(Math.random() * PRISM_COLORS.length)]
                : '#d8a33a',
            alpha: 0,
            life: 0,
            maxLife: 130 + Math.random() * 85,
            kind: 'ambient',
            rot: Math.random() * Math.PI,
            rotVel: 0.02,
          });
        }
      }

      // 4. UPDATE & RENDER ALL PARTICLES
      const next: BurstParticle[] = [];
      for (const pt of particlesRef.current) {
        pt.life += 1;
        if (pt.life >= pt.maxLife) continue;

        if (pt.kind === 'orbit') {
          if (curPhase === 'climax' || curPhase === 'triumph') {
            pt.alpha *= 0.84;
            if (pt.alpha < 0.04) continue;
          } else {
            const pull = curPhase === 'prism' ? 0.962 : 0.978;
            pt.radius = Math.max(18, pt.radius * pull);
            pt.angle += pt.angularVel * (curPhase === 'prism' ? 1.9 : 1.15);
            const ox = cx + Math.cos(pt.angle) * pt.radius;
            const oy = cy + Math.sin(pt.angle) * pt.radius * 0.68;
            // Draw luminous comet tail along orbit!
            ctx.save();
            ctx.globalAlpha = pt.alpha * 0.45;
            ctx.strokeStyle = pt.color;
            ctx.lineWidth = pt.size * 0.65;
            ctx.beginPath();
            ctx.moveTo(pt.x, pt.y);
            ctx.lineTo(ox, oy);
            ctx.stroke();
            ctx.restore();
            pt.x = ox;
            pt.y = oy;
          }
          drawStar4(ctx, pt.x, pt.y, pt.size * 1.45, pt.angle, pt.color, pt.alpha);
          next.push(pt);
        } else if (pt.kind === 'prism-ray') {
          pt.x += pt.vx;
          pt.y += pt.vy;
          const fade = 1 - pt.life / pt.maxLife;
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          ctx.globalAlpha = fade * pt.alpha;
          ctx.strokeStyle = pt.color;
          ctx.lineWidth = pt.size * 0.85;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(pt.x, pt.y);
          ctx.lineTo(pt.x - pt.vx * 3.8, pt.y - pt.vy * 3.8);
          ctx.stroke();
          ctx.restore();
          next.push(pt);
        } else if (pt.kind === 'burst-star') {
          pt.vx *= 0.958;
          pt.vy = pt.vy * 0.958 + 0.032;
          pt.x += pt.vx;
          pt.y += pt.vy;
          pt.rot += pt.rotVel;
          const fade = Math.max(0, 1 - pt.life / pt.maxLife);
          drawStar4(ctx, pt.x, pt.y, pt.size, pt.rot, pt.color, fade);
          next.push(pt);
        } else if (pt.kind === 'foil-ribbon') {
          pt.vx *= 0.968;
          pt.vy = pt.vy * 0.968 + 0.068;
          pt.x += pt.vx + Math.sin(pt.life * 0.14) * 0.65;
          pt.y += pt.vy;
          pt.rot += pt.rotVel;
          const fade = Math.max(0, 1 - pt.life / pt.maxLife);
          ctx.save();
          ctx.translate(pt.x, pt.y);
          ctx.rotate(pt.rot);
          ctx.scale(1, Math.cos(pt.life * 0.2));
          ctx.globalAlpha = fade * 0.94;
          ctx.fillStyle = pt.color;
          ctx.fillRect(-pt.size * 0.6, -pt.size * 0.3, pt.size * 1.2, pt.size * 0.6);
          ctx.restore();
          next.push(pt);
        } else if (pt.kind === 'ambient') {
          pt.x += pt.vx;
          pt.y += pt.vy;
          pt.rot += pt.rotVel;
          const prog = pt.life / pt.maxLife;
          const fade = prog < 0.2 ? prog / 0.2 : prog > 0.72 ? (1 - prog) / 0.28 : 1;
          drawStar4(ctx, pt.x, pt.y, pt.size, pt.rot, pt.color, fade * 0.62);
          next.push(pt);
        }
      }

      particlesRef.current = next;
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, []);

  const isCosmicActive =
    (phase === 'extracting' && breached) || phase === 'gravity' || phase === 'prism';
  const isCardShown = phase === 'climax' || phase === 'triumph';
  const isAnimating = phase !== 'sealed' && phase !== 'triumph';

  // Camera impact shake wrapper class
  const shakeClass =
    phase === 'climax'
      ? 'ur-camera-shake'
      : phase === 'extracting' && breached
        ? 'ur-micro-shake'
        : '';

  return (
    <section
      data-testid="newton-draw-stage"
      data-draw-phase={phase}
      data-ur-breached={breached ? 'true' : 'false'}
      className={`relative flex-1 w-full min-h-[calc(100vh-4rem)] overflow-hidden flex flex-col items-center justify-center px-4 py-6 sm:py-8 ${shakeClass}`}
    >
      {/* ================= LAYER 0: ROYAL SAPPHIRE COSMIC PLANETARIUM NEBULA BACKDROP ================= */}
      {/* Transforms the sunlit museum table into a breathtaking royal sapphire, turquoise & 24K gold cosmic observatory on UR breach! */}
      <div
        className="absolute inset-0 pointer-events-none transition-opacity duration-900 ease-out"
        style={{
          opacity: isCosmicActive ? 1 : 0,
          background:
            'radial-gradient(ellipse 60% 54% at 50% 48%, rgba(255, 206, 98, 0.32) 0%, rgba(28, 54, 118, 0.92) 34%, rgba(11, 20, 52, 0.98) 68%, rgba(5, 8, 24, 1) 100%)',
        }}
      />

      {/* Swirling Iridescent Aurora & Celestial Nebula Clouds (visible during cosmic phases!) */}
      <div
        className="absolute inset-0 pointer-events-none transition-opacity duration-1000"
        style={{
          opacity: isCosmicActive ? 0.95 : 0,
          background:
            'radial-gradient(ellipse 46% 36% at 24% 32%, rgba(54, 212, 232, 0.34), transparent 72%), radial-gradient(ellipse 44% 38% at 78% 66%, rgba(168, 92, 246, 0.36), transparent 72%), radial-gradient(ellipse 42% 30% at 68% 24%, rgba(255, 198, 76, 0.28), transparent 70%)',
        }}
      />

      {/* Sunlit Cathedral Golden-Prism Aura behind Newton during Climax & Triumph */}
      <div
        className="absolute inset-0 pointer-events-none transition-opacity duration-900"
        style={{
          opacity: isCardShown ? 1 : 0,
          background:
            phase === 'climax'
              ? 'radial-gradient(circle 580px at 50% 48%, rgba(255, 248, 212, 0.96) 0%, rgba(248, 204, 96, 0.48) 38%, rgba(124, 224, 255, 0.18) 62%, transparent 82%)'
              : 'radial-gradient(circle 520px at 50% 48%, rgba(255, 242, 194, 0.78) 0%, rgba(235, 188, 86, 0.26) 44%, rgba(132, 218, 246, 0.12) 64%, transparent 82%)',
        }}
      />

      {/* ================= LAYER 1: TILTED 3D GOLDEN CELESTIAL ASTROLABE & PLANETARY ORBITS ================= */}
      {(isCosmicActive || isCardShown) && (
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none overflow-hidden">
          {/* Flat monumental calibrated meridian ring */}
          <svg
            viewBox="0 0 760 760"
            className={`w-[620px] sm:w-[780px] h-[620px] sm:h-[780px] transition-all duration-1000 ${
              isCosmicActive ? 'opacity-95 scale-100' : phase === 'climax' ? 'opacity-95 scale-110' : 'opacity-48 scale-100'
            }`}
          >
            <g className="ur-astrolabe-cw" style={{ transformOrigin: '380px 380px' }}>
              <circle
                cx="380"
                cy="380"
                r="348"
                fill="none"
                stroke={isCosmicActive ? '#ffe08a' : '#b8882c'}
                strokeWidth="1.5"
                strokeOpacity="0.62"
                strokeDasharray="8 6"
              />
              <circle
                cx="380"
                cy="380"
                r="324"
                fill="none"
                stroke={isCosmicActive ? '#8ef0ff' : '#4a8eb3'}
                strokeWidth="1"
                strokeOpacity="0.45"
              />
              {Array.from({ length: 48 }).map((_, i) => {
                const ang = (i * 7.5 * Math.PI) / 180;
                const r1 = i % 4 === 0 ? 310 : 318;
                const r2 = 336;
                return (
                  <line
                    key={i}
                    x1={380 + Math.cos(ang) * r1}
                    y1={380 + Math.sin(ang) * r1}
                    x2={380 + Math.cos(ang) * r2}
                    y2={380 + Math.sin(ang) * r2}
                    stroke={isCosmicActive ? '#ffebb0' : '#b8882c'}
                    strokeWidth={i % 4 === 0 ? '2' : '0.9'}
                    strokeOpacity="0.62"
                  />
                );
              })}
              {/* Glowing Orbiting Golden Planets */}
              <circle cx="380" cy="32" r="7" fill="#fff6cf" />
              <circle cx="728" cy="380" r="5" fill="#7eefff" />
              <circle cx="380" cy="728" r="6" fill="#ffd466" />
            </g>

            {/* Counter-rotating tilted Keplerian ellipses */}
            <g className="ur-astrolabe-ccw" style={{ transformOrigin: '380px 380px' }}>
              <ellipse
                cx="380"
                cy="380"
                rx="304"
                ry="118"
                fill="none"
                stroke={isCosmicActive ? '#7cf0ff' : '#3d86b0'}
                strokeWidth="1.5"
                strokeOpacity="0.58"
                transform="rotate(-24 380 380)"
              />
              <ellipse
                cx="380"
                cy="380"
                rx="304"
                ry="118"
                fill="none"
                stroke={isCosmicActive ? '#ffd978' : '#b8882c'}
                strokeWidth="1.5"
                strokeOpacity="0.62"
                transform="rotate(28 380 380)"
              />
              <circle
                cx="380"
                cy="380"
                r="224"
                fill="none"
                stroke={isCosmicActive ? '#d5a8ff' : '#9c78c9'}
                strokeWidth="1.1"
                strokeDasharray="4 8"
                strokeOpacity="0.52"
              />
            </g>
          </svg>
        </div>
      )}

      {/* ================= LAYER 2: 60FPS VOLUMETRIC GOD-RAYS, WARP STARS & PARTICLES ================= */}
      <canvas
        ref={canvasRef}
        className="absolute inset-0 w-full h-full pointer-events-none z-20"
      />

      {/* ================= SKIP BUTTON (ANYTIME DURING ANIMATION) ================= */}
      {isAnimating && (
        <button
          type="button"
          data-testid="btn-skip-reveal"
          onClick={handleSkipToTriumph}
          className={`absolute top-4 right-4 sm:top-6 sm:right-6 z-50 px-4 py-1.5 rounded-full backdrop-blur-md text-xs font-semibold tracking-[0.12em] transition-colors cursor-pointer ${
            isCosmicActive
              ? 'bg-white/15 hover:bg-white/25 border border-white/35 text-[#fff7e2]'
              : 'bg-[#1f1a14]/82 hover:bg-[#1f1a14] border border-[#c99b3c]/45 text-[#fff7e2]'
          }`}
        >
          跳过演出 →
        </button>
      )}

      {/* ================= PHASE 0 & PHASE 1: SEALED PACK -> CONTINUOUS PHYSICAL CARD EXTRACTION! ================= */}
      {(phase === 'sealed' || phase === 'extracting') && (
        <div className="relative z-30 flex flex-col items-center justify-center w-full max-w-2xl">
          {/* Header text smoothly fades out the moment pack tears! */}
          <div
            className={`text-center max-w-xl transition-all duration-500 ${
              phase === 'sealed'
                ? 'opacity-100 translate-y-0'
                : 'opacity-0 -translate-y-6 pointer-events-none'
            }`}
          >
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#efe7d4] border border-[#d9c8a0] font-mono-archival text-[10.5px] tracking-[0.2em] uppercase text-[#8f661d] font-semibold">
              UR CINEMATIC EXPERIENCE · PRINCIPIA 1687
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold text-[#1f1912] mt-2 tracking-[0.03em]">
              撕开卡包 · 亲手抽出艾萨克·牛顿 (UR)
            </h1>
            <p className="text-xs sm:text-[13.5px] text-[#665c4e] mt-1.5 leading-relaxed">
              按住顶部封条向左或向右撕开，亲眼见证卡牌<strong className="text-[#1f1912]">从卡包内滑出 → 突发金光觉醒 → 星河引力坍缩 → 三棱镜七色破晓 → 群星震爆登场</strong>。
            </p>

            {/* Quick 4-pack selector */}
            <div className="mt-4 flex flex-wrap items-center justify-center gap-1.5">
              {FEATURED_REVEAL_PACK_IDS.map((pid) => {
                const p = PACK_MAP[pid];
                if (!p) return null;
                const active = packId === pid;
                return (
                  <button
                    key={pid}
                    type="button"
                    onClick={() => handleSwitchPack(pid)}
                    className={`px-3 py-1 rounded-full text-xs font-semibold border transition-all cursor-pointer ${
                      active
                        ? 'bg-[#211c15] text-[#faf5ea] border-[#211c15] shadow-xs'
                        : 'bg-[#fbf9f4] text-[#5e5446] border-[#d8ceb8] hover:border-[#b58c38]'
                    }`}
                  >
                    {p.name}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Live Tear Status Pill */}
          <div
            data-testid="reveal-tear-banner"
            className={`mt-4 mb-10 px-4 py-1.5 rounded-full text-xs font-semibold border transition-all duration-400 ${
              phase === 'extracting'
                ? breached
                  ? 'bg-[#2b1f09]/85 text-[#ffe699] border-[#f5cc66] shadow-[0_0_24px_rgba(255,212,102,0.65)] scale-105'
                  : 'bg-[#fff7df] text-[#966111] border-[#e2be68]'
                : tearStatus.progress > 0.01
                  ? 'bg-[#fef6e4] text-[#9c6311] border-[#e6c47a]'
                  : 'bg-[#fbf9f4] text-[#5c5244] border-[#ddd2bc]'
            }`}
          >
            {phase === 'extracting'
              ? breached
                ? '✦ 异象跃升！检测到至高 UR 群星波动！！'
                : '正在从卡包中抽出卡牌……'
              : tearStatus.progress > 0.01
                ? tearStatus.direction === 'rtl'
                  ? `右 → 左 撕开中 ${Math.round(tearStatus.progress * 100)}%`
                  : `左 → 右 撕开中 ${Math.round(tearStatus.progress * 100)}%`
                : '按住卡包顶部封条，向左或向右撕开'}
          </div>

          {/* UNIFIED CONTINUOUS EXTRACTION ASSEMBLY: Pack stays on screen while card physically slides UP OUT of it!! */}
          <div className="relative flex items-center justify-center min-h-[440px] sm:min-h-[468px] w-full">
            {/* Blazing Vertical Golden Light Pillar pouring straight out of the torn pack mouth! */}
            {phase === 'extracting' && (
              <div
                className="absolute bottom-[60px] left-1/2 -translate-x-1/2 w-[260px] h-[440px] pointer-events-none z-0 transition-all duration-500"
                style={{
                  background: breached
                    ? 'linear-gradient(0deg, rgba(255,224,116,0.95) 0%, rgba(108,236,255,0.58) 48%, rgba(206,136,255,0.28) 78%, transparent 100%)'
                    : 'linear-gradient(0deg, rgba(255,232,158,0.82) 0%, rgba(255,244,204,0.34) 55%, transparent 100%)',
                  filter: 'blur(26px)',
                }}
              />
            )}

            {/* SURPRISE UR BREACH SHOCKWAVE RINGS (fires at 0.85s right as card clears the pack!) */}
            {phase === 'extracting' && breached && (
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-40">
                <div
                  className="ur-surprise-ring w-[210px] h-[210px] rounded-full border-4 border-[#ffe58c]"
                  style={{ boxShadow: '0 0 42px #ffd866, inset 0 0 28px #ffffff' }}
                />
                <div
                  className="ur-surprise-ring absolute w-[170px] h-[170px] rounded-full border-4 border-[#6ef0ff]"
                  style={{ animationDelay: '0.1s', boxShadow: '0 0 36px #5ce8ff' }}
                />
              </div>
            )}

            {/* RISING CARD PHYSICALLY SLIDING OUT OF THE OPEN PACK MOUTH (z-10 behind front lip, rises cleanly above!) */}
            {phase === 'extracting' && (
              <div
                key={`slide-card-${runId}`}
                data-testid="extracting-card"
                className="ur-card-slide-out absolute z-20 w-[236px] h-[338px] sm:w-[264px] sm:h-[378px] rounded-[18px] p-[5px] transition-all duration-500"
                style={{
                  background: breached
                    ? 'linear-gradient(135deg, #fff8d6 0%, #f5c349 32%, #74ecff 52%, #e6a834 74%, #fff2bd 100%)'
                    : 'linear-gradient(135deg, #f7f1e3 0%, #d4c4a2 48%, #a69473 100%)',
                  boxShadow: breached
                    ? '0 0 65px rgba(255,212,96,0.95), 0 0 130px rgba(92,234,255,0.65), 0 24px 50px rgba(0,0,0,0.65)'
                    : '0 18px 42px rgba(42,32,18,0.34), 0 0 28px rgba(255,232,164,0.55)',
                }}
              >
                <div
                  className="relative w-full h-full rounded-[14px] overflow-hidden flex flex-col items-center justify-center p-5 transition-all duration-500"
                  style={{
                    background: breached
                      ? 'radial-gradient(circle at 50% 42%, #3a2a10 0%, #1c1624 58%, #0d1226 100%)'
                      : 'linear-gradient(160deg, #faf5ea 0%, #ebe1cd 100%)',
                  }}
                >
                  {breached && <div className="absolute inset-0 ur-holo-rainbow-sweep opacity-90" />}
                  <div
                    className="absolute inset-3 rounded-[10px] border transition-colors duration-500"
                    style={{ borderColor: breached ? 'rgba(255,226,134,0.72)' : 'rgba(156,130,86,0.4)' }}
                  />
                  <svg viewBox="0 0 128 128" className="w-24 h-24 relative z-10">
                    <circle
                      cx="64"
                      cy="64"
                      r="44"
                      fill="none"
                      stroke={breached ? '#ffe38c' : '#a88c58'}
                      strokeWidth="1.6"
                      strokeDasharray="4 4"
                    />
                    <polygon
                      points="64,14 73,54 114,64 73,74 64,114 55,74 14,64 55,54"
                      fill={breached ? 'rgba(255,228,136,0.34)' : 'rgba(168,140,88,0.18)'}
                      stroke={breached ? '#ffffff' : '#8c6e38'}
                      strokeWidth="1.8"
                    />
                    <circle cx="64" cy="64" r="8" fill={breached ? '#ffffff' : '#9c7d44'} />
                  </svg>
                  <div
                    className="relative z-10 mt-4 font-display text-base sm:text-lg tracking-[0.28em] font-bold transition-colors duration-500"
                    style={{ color: breached ? '#fff2be' : '#5e4b2c' }}
                  >
                    {breached ? '✦ UR · 群星觉醒' : 'HUMANITY'}
                  </div>
                  <div
                    className="relative z-10 mt-1 font-mono-archival text-[9.5px] tracking-[0.22em]"
                    style={{ color: breached ? '#8ceeff' : '#8c7a5c' }}
                  >
                    {breached ? 'ULTRA RARE DETECTED' : 'EXTRACTING CARD...'}
                  </div>
                </div>
              </div>
            )}

            {/* THE PHYSICAL 3D PACK ITSELF — Stays visibly on screen and slides DOWN as card emerges out of its top mouth! */}
            <div
              className={`relative z-30 ${phase === 'extracting' ? 'ur-pack-recede pointer-events-none' : ''}`}
            >
              <TactilePack3D
                pack={pack}
                size="md"
                leakRarity="UR"
                hidePeekingEdge
                resetKey={packResetKey}
                demoRipCommand={demoRip}
                onTearStateChange={setTearStatus}
                onTearComplete={startExtractionSequence}
              />
            </div>
          </div>

          {/* Primary Action Button under sealed pack */}
          <div
            className={`mt-6 flex flex-wrap items-center justify-center gap-2.5 transition-all duration-400 ${
              phase === 'sealed'
                ? 'opacity-100 translate-y-0'
                : 'opacity-0 translate-y-4 pointer-events-none'
            }`}
          >
            <button
              type="button"
              data-testid="btn-auto-rip-newton"
              onClick={handleAutoRipAndDraw}
              className="px-6 py-2.5 rounded-full bg-gradient-to-r from-[#241d14] via-[#3d2c12] to-[#241d14] hover:from-[#362814] hover:to-[#362814] text-[#ffefc2] border border-[#cf9f3b] text-sm font-bold tracking-[0.04em] shadow-[0_12px_28px_rgba(44,32,14,0.24)] transition-all cursor-pointer"
            >
              ✦ 一键撕包 · 完整体验抽出牛顿 (UR)
            </button>
          </div>
        </div>
      )}

      {/* ================= PHASE 2: GRAVITY WELL & PLANETARIUM CHARGE (1.70s SUSPENSE!) ================= */}
      {phase === 'gravity' && (
        <div
          key={`act-gravity-${runId}`}
          className="relative z-30 w-full h-[540px] flex flex-col items-center justify-center pointer-events-none"
        >
          {/* Floating Golden Mathematical Calligraphy in Deep Space */}
          {FLOATING_FORMULAS.map((f) => (
            <div
              key={f.text}
              className="hidden sm:block absolute font-mono-archival text-xs md:text-sm tracking-[0.2em] text-[#ffe8a3]/75 drop-shadow-[0_0_12px_rgba(255,212,102,0.65)] ur-formula-inscribe"
              style={{
                top: f.top,
                bottom: f.bottom,
                left: f.left,
                right: f.right,
                animationDelay: f.delay,
              }}
            >
              {f.text}
            </div>
          ))}

          <div className="mb-10 font-mono-archival text-xs tracking-[0.36em] uppercase text-[#8ef2ff] drop-shadow-[0_0_14px_rgba(126,240,255,0.85)]">
            ✦ ULTRA RARE · 星河引力蓄力中 ✦
          </div>

          {/* Charging 360-Spinning 24K Prismatic UR Monolith */}
          <div className="ur-monolith-charge relative w-[256px] h-[366px] sm:w-[286px] sm:h-[408px] rounded-[18px] p-[6px] bg-gradient-to-br from-[#ffffff] via-[#ffd35c] via-45% to-[#6cecff] shadow-[0_0_90px_rgba(255,214,96,0.92),0_0_180px_rgba(92,232,255,0.58)]">
            <div className="relative w-full h-full rounded-[13px] overflow-hidden bg-gradient-to-b from-[#2b1e0c] via-[#17162e] to-[#0a1026] flex flex-col items-center justify-center p-6">
              <div className="absolute inset-0 ur-holo-diffraction opacity-95" />
              <div className="absolute inset-0 ur-holo-rainbow-sweep opacity-95" />
              <div className="absolute inset-3 rounded-[10px] border-2 border-[#ffe38f]/75" />

              <svg viewBox="0 0 128 128" className="w-32 h-32 relative z-10 drop-shadow-[0_0_28px_rgba(255,228,132,0.95)]">
                <circle cx="64" cy="64" r="48" fill="none" stroke="#ffe594" strokeWidth="1.8" strokeDasharray="5 4" />
                <polygon
                  points="64,10 74,53 118,64 74,75 64,118 54,75 10,64 54,53"
                  fill="rgba(255,232,148,0.34)"
                  stroke="#ffffff"
                  strokeWidth="2.2"
                />
                <circle cx="64" cy="64" r="11" fill="#ffffff" />
              </svg>

              <div className="relative z-10 mt-5 font-display text-xl tracking-[0.32em] text-[#fff6d2] font-bold">
                UR · 群星降临
              </div>
              <div className="relative z-10 mt-1 font-mono-archival text-[10.5px] tracking-[0.28em] text-[#98f0ff]">
                PRINCIPIA · 1687
              </div>
            </div>
          </div>

          <div className="mt-10 font-editorial italic text-base sm:text-lg tracking-[0.2em] text-[#fff0c2] drop-shadow-[0_2px_16px_rgba(0,0,0,0.8)]">
            “自然与自然律隐没在黑暗之中……”
          </div>
        </div>
      )}

      {/* ================= PHASE 3: GIANT CRYSTAL PRISM REFRACTION & SLOW GOLDEN APPLE DROP (1.85s!) ================= */}
      {phase === 'prism' && (
        <div
          key={`act-prism-${runId}`}
          className="relative z-30 w-full max-w-6xl flex flex-col items-center justify-center pointer-events-none"
        >
          <div className="ur-formula-inscribe text-center mb-3 px-4">
            <div className="font-mono-archival text-[11px] sm:text-xs tracking-[0.34em] uppercase text-[#ffe9a6] drop-shadow-[0_0_16px_rgba(255,216,102,0.9)]">
              PHILOSOPHIÆ NATURALIS PRINCIPIA MATHEMATICA · 1687
            </div>
          </div>

          {/* Monumental Full-Width Optical Prism & 7-Color Aurora Storm */}
          <div className="relative w-full h-[300px] sm:h-[370px] flex items-center justify-center">
            <svg viewBox="0 0 960 340" className="w-full max-w-[960px] h-full overflow-visible">
              <defs>
                <linearGradient id="ur-white-beam-epic" x1="0%" y1="50%" x2="100%" y2="50%">
                  <stop offset="0%" stopColor="#ffffff" stopOpacity="0" />
                  <stop offset="28%" stopColor="#fff9e6" stopOpacity="0.95" />
                  <stop offset="100%" stopColor="#ffffff" stopOpacity="1" />
                </linearGradient>
                <linearGradient id="ur-prism-crystal" x1="16%" y1="10%" x2="88%" y2="92%">
                  <stop offset="0%" stopColor="#ffffff" stopOpacity="0.96" />
                  <stop offset="35%" stopColor="#ccf4ff" stopOpacity="0.68" />
                  <stop offset="68%" stopColor="#9ecbff" stopOpacity="0.4" />
                  <stop offset="100%" stopColor="#ffe89c" stopOpacity="0.72" />
                </linearGradient>
                <linearGradient id="ur-fan-fade-epic" x1="0%" y1="50%" x2="100%" y2="50%">
                  <stop offset="0%" stopColor="#ffffff" stopOpacity="1" />
                  <stop offset="64%" stopColor="#ffffff" stopOpacity="0.96" />
                  <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
                </linearGradient>
                <mask id="ur-fan-mask-epic">
                  <rect x="490" y="10" width="470" height="320" fill="url(#ur-fan-fade-epic)" />
                </mask>
                <filter id="ur-epic-glow" x="-25%" y="-45%" width="150%" height="190%">
                  <feGaussianBlur stdDeviation="6.5" result="blur" />
                  <feMerge>
                    <feMergeNode in="blur" />
                    <feMergeNode in="SourceGraphic" />
                  </feMerge>
                </filter>
              </defs>

              {/* Blinding Incoming White Sunlight Laser */}
              <g className="ur-beam-slice" filter="url(#ur-epic-glow)">
                <polygon points="0,224 446,144 454,162 0,240" fill="url(#ur-white-beam-epic)" opacity="0.56" />
                <line x1="0" y1="232" x2="450" y2="153" stroke="#ffffff" strokeWidth="7.5" strokeLinecap="round" />
              </g>

              {/* Full-Screen 7-Color Refracted Prismatic Storm Fan */}
              <g mask="url(#ur-fan-mask-epic)">
                <g className="ur-spectrum-fan" style={{ transformOrigin: '506px 168px' }} filter="url(#ur-epic-glow)">
                  <polygon points="498,150 960,26 960,64 503,157" fill="#ff476e" fillOpacity="0.95" />
                  <polygon points="503,157 960,64 960,102 508,164" fill="#ff9e36" fillOpacity="0.95" />
                  <polygon points="508,164 960,102 960,140 513,171" fill="#ffe847" fillOpacity="0.96" />
                  <polygon points="513,171 960,140 960,180 518,178" fill="#32f0a8" fillOpacity="0.95" />
                  <polygon points="518,178 960,180 960,220 523,185" fill="#38ccff" fillOpacity="0.96" />
                  <polygon points="523,185 960,220 960,262 528,192" fill="#6b7dff" fillOpacity="0.92" />
                  <polygon points="528,192 960,262 960,304 533,199" fill="#c06bff" fillOpacity="0.92" />
                </g>
              </g>

              {/* Monumental 3D Glass Crystal Prism */}
              <g className="ur-prism-enter" style={{ transformOrigin: '480px 170px' }}>
                {/* Outer prismatic halo ring */}
                <circle cx="480" cy="172" r="136" fill="none" stroke="#8ef2ff" strokeWidth="1.2" strokeOpacity="0.4" strokeDasharray="4 6" />
                {/* Right 3D angled side facet */}
                <polygon
                  points="480,44 594,264 562,276 462,64"
                  fill="rgba(168, 228, 255, 0.42)"
                  stroke="#ffffff"
                  strokeWidth="2"
                />
                {/* Main Crystal Front Face */}
                <polygon
                  points="480,44 370,268 562,276"
                  fill="url(#ur-prism-crystal)"
                  stroke="#ffffff"
                  strokeWidth="3.2"
                />
                {/* Internal blazing light beam */}
                <line x1="446" y1="154" x2="518" y2="174" stroke="#ffffff" strokeWidth="9" />
                <line x1="480" y1="54" x2="384" y2="258" stroke="#ffffff" strokeWidth="4" strokeOpacity="0.88" strokeLinecap="round" />
              </g>

              {/* SLOW DRAMATIC GOLDEN APPLE / GRAVITY SPARK PLUNGING DEAD-CENTER INTO PRISM CORE */}
              <g className="ur-apple-slow-plunge" style={{ transformOrigin: '480px 168px' }} filter="url(#ur-epic-glow)">
                <line x1="480" y1="12" x2="480" y2="164" stroke="#ffe68a" strokeWidth="3.5" strokeOpacity="0.82" />
                <circle cx="480" cy="168" r="22" fill="#ffd859" fillOpacity="0.48" />
                <circle cx="480" cy="168" r="11" fill="#fff7d4" />
                <circle cx="480" cy="168" r="6" fill="#ffffff" />
              </g>
            </svg>
          </div>

          <div className="ur-formula-inscribe text-center mt-2 px-4">
            <div className="font-mono-archival text-lg sm:text-2xl font-extrabold tracking-[0.24em] text-[#fff8dc] drop-shadow-[0_0_24px_rgba(255,216,102,1)]">
              F = G · m₁m₂ / r²
            </div>
            <div className="mt-2 font-editorial italic text-base sm:text-lg tracking-[0.18em] text-[#ffebb3] drop-shadow-[0_2px_12px_rgba(0,0,0,0.85)]">
              “上帝说：让牛顿去吧！于是一切遂成光明！”
            </div>
          </div>
        </div>
      )}

      {/* ================= PHASE 4 CLIMAX SUPERNOVA FLASH & TRIPLE SHOCKWAVES ================= */}
      {phase === 'climax' && (
        <div
          key={`climax-fx-${runId}`}
          className="absolute inset-0 pointer-events-none z-40 flex items-center justify-center"
        >
          {/* Blinding warm sunlit white-gold climax burst turning cosmos into bright daylight! */}
          <div
            className="ur-climax-flash absolute inset-0"
            style={{
              background:
                'radial-gradient(circle at 50% 48%, #ffffff 0%, #fff9e0 44%, rgba(255, 224, 126, 0.85) 78%, transparent 100%)',
            }}
          />
          {/* TRIPLE Concentric Shockwave Rings: 24K Gold + Electric Cyan + Imperial Violet */}
          <div
            className="ur-shockwave-ring w-[260px] h-[260px] rounded-full border-[#ffe078]"
            style={{ boxShadow: '0 0 60px rgba(255, 214, 92, 1), inset 0 0 36px #ffffff' }}
          />
          <div
            className="ur-shockwave-ring absolute w-[220px] h-[220px] rounded-full border-[#68eeff]"
            style={{ animationDelay: '0.09s', boxShadow: '0 0 48px rgba(84, 234, 255, 0.95)' }}
          />
          <div
            className="ur-shockwave-ring absolute w-[180px] h-[180px] rounded-full border-[#c98aff]"
            style={{ animationDelay: '0.18s', boxShadow: '0 0 44px rgba(196, 126, 255, 0.9)' }}
          />
        </div>
      )}

      {/* ================= PHASES 4 & 5: HERO 720-FLOURISH NEWTON UR CARD & SUNLIT TRIUMPH ================= */}
      {isCardShown && (
        <div className="relative z-30 flex flex-col items-center justify-center w-full max-w-3xl">
          {/* Rotating Prismatic Sunburst Halo Behind Newton */}
          <div
            className="ur-god-ray-spin absolute top-1/2 left-1/2 w-[560px] sm:w-[700px] h-[560px] sm:h-[700px] pointer-events-none rounded-full transition-opacity duration-1000"
            style={{
              opacity: phase === 'climax' ? 0.62 : 0.34,
              background:
                'conic-gradient(from 0deg, transparent 0deg, rgba(255,214,102,0.38) 18deg, transparent 36deg, rgba(92,232,255,0.28) 60deg, transparent 84deg, rgba(255,222,126,0.36) 114deg, transparent 142deg, rgba(198,136,255,0.28) 176deg, transparent 206deg, rgba(255,214,102,0.38) 244deg, transparent 276deg, rgba(96,238,214,0.26) 310deg, transparent 340deg)',
              filter: 'blur(18px)',
            }}
          />

          {/* Celebratory Museum Triumph Banner */}
          <div className="ur-banner-reveal relative z-10 text-center mb-4 sm:mb-5">
            <div className="inline-flex items-center gap-2 px-4 py-1 rounded-full bg-gradient-to-r from-[#fff8de] via-[#f6df9d] to-[#fff8de] border border-[#c9962e] shadow-[0_6px_22px_rgba(184,132,32,0.28)]">
              <span className="font-mono-archival text-[11px] font-extrabold tracking-[0.22em] text-[#855708]">
                ✦ UR · 至高群星降临
              </span>
              <span className="text-[#c9a354]">|</span>
              <span className="text-[11px] font-bold text-[#a34614]">NEW 首次收录</span>
            </div>

            <h2 className="mt-2 text-2xl sm:text-3xl font-bold tracking-[0.06em] text-[#1e1913]">
              艾萨克·牛顿{' '}
              <span className="font-editorial italic text-lg sm:text-xl font-normal text-[#876220] ml-1">
                Sir Isaac Newton
              </span>
            </h2>
            <p className="text-xs text-[#695d4c] mt-0.5">
              抽出自「{pack.name}」 · 综合评分 <strong className="text-[#9e6f18]">99</strong> · 移动鼠标倾斜或点击翻面赏玩
            </p>
          </div>

          {/* LIVE INTERACTIVE NEWTON UR 3D CARD WITH EPIC 540°->0° WEIGHTED FLOURISH */}
          <div key={`hero-card-${runId}`} className="ur-hero-card-epic relative z-10">
            <CharacterCard3D
              character={NEWTON_CHARACTER}
              flipped={cardFlipped}
              onFlipChange={setCardFlipped}
              size="lg"
            />
          </div>

          {/* Clean Triumph Action Bar */}
          <div
            className={`relative z-10 mt-6 sm:mt-7 flex flex-wrap items-center justify-center gap-2.5 transition-all duration-500 ${
              phase === 'triumph' ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4 pointer-events-none'
            }`}
          >
            <button
              type="button"
              data-testid="btn-reveal-flip"
              onClick={() => {
                soundEngine.playCardFlip();
                setCardFlipped((f) => !f);
              }}
              className="px-5 py-2.5 rounded-full bg-[#1f1a14] hover:bg-[#352b1f] text-[#faf5ea] text-xs sm:text-[13px] font-semibold shadow-[0_10px_24px_rgba(31,26,20,0.22)] transition-all cursor-pointer"
            >
              {cardFlipped ? '翻回正面 · 肖像流光闪卡' : '翻到背面 · 五维突破与天赋'}
            </button>

            <button
              type="button"
              data-testid="btn-reveal-replay"
              onClick={handleAutoRipAndDraw}
              className="px-5 py-2.5 rounded-full bg-gradient-to-r from-[#f8e6b4] to-[#ecd084] hover:from-[#faeec7] hover:to-[#f2d992] border border-[#c99b3c] text-[#3d2906] text-xs sm:text-[13px] font-bold shadow-sm transition-all cursor-pointer"
            >
              ✦ 重播完整撕包抽卡演出
            </button>

            <button
              type="button"
              data-testid="btn-reveal-back-pack"
              onClick={handleResetToPack}
              className="px-5 py-2.5 rounded-full bg-[#fbf9f4] hover:bg-[#f0e9da] border border-[#d6cab2] text-[#42382b] text-xs sm:text-[13px] font-semibold transition-all cursor-pointer"
            >
              换包重撕 · 再抽一次
            </button>
          </div>
        </div>
      )}
    </section>
  );
};
