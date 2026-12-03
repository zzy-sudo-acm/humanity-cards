import React, { useCallback, useEffect, useRef, useState } from 'react';
import { NEWTON_CHARACTER } from '../data/charactersSchema';
import { soundEngine } from '../engine/soundEngine';
import { CharacterCard3D } from './CharacterCard3D';

export type RevealAct = 'gravity' | 'prism' | 'climax' | 'triumph';

interface NewtonRevealCinematicProps {
  /** Pack name shown subtly in the triumph museum header */
  sourcePackName?: string;
  /** Called when player clicks "重新撕包 · 再抽一次" */
  onBackToPack: () => void;
}

interface Particle {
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
  kind: 'orbit' | 'prism-ray' | 'burst-star' | 'foil-leaf' | 'ambient';
  rot: number;
  rotVel: number;
}

const PRISM_PALETTE = [
  '#ffe58f',
  '#fff8d6',
  '#ff6b8b',
  '#ffb84d',
  '#52e8b8',
  '#56d4ff',
  '#b482ff',
];

const GOLD_PALETTE = ['#fff7d4', '#f5ce6b', '#e0a636', '#ffebb0', '#ffffff'];

/**
 * Flagship 4-Act UR Character Reveal Cinematic for Sir Isaac Newton:
 * Act 1 (0.00s): Gravity Well & Golden Astrolabe Extraction (inward Keplerian spiral particles)
 * Act 2 (0.90s): Optical Prism Refraction & Principia Formula Inscription (white beam -> 7-color rainbow fan + gravity spark drop)
 * Act 3 (1.95s): Supernova Shockwave & 3D Card Tumble-In Entrance (160 gold/prism confetti & stars + live CharacterCard3D)
 * Act 4 (2.95s+): Sunlit Museum Gallery Triumph (smooth transition back to warm ivory paper + full 3D card inspection)
 */
export const NewtonRevealCinematic: React.FC<NewtonRevealCinematicProps> = ({
  sourcePackName = '真理与星辰双卷包',
  onBackToPack,
}) => {
  const [act, setAct] = useState<RevealAct>('gravity');
  const [runId, setRunId] = useState(1);
  const [cardFlipped, setCardFlipped] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const actRef = useRef<RevealAct>('gravity');
  const timersRef = useRef<number[]>([]);
  const particlesRef = useRef<Particle[]>([]);
  const burstSpawnedForRunRef = useRef<number>(0);

  actRef.current = act;

  const clearTimers = useCallback(() => {
    for (const id of timersRef.current) {
      window.clearTimeout(id);
    }
    timersRef.current = [];
  }, []);

  const spawnBurstParticles = useCallback((w: number, h: number) => {
    const cx = w * 0.5;
    const cy = h * 0.48;
    const burst: Particle[] = [];

    // 110 radiant stars & prism sparks bursting radially from center
    for (let i = 0; i < 110; i++) {
      const ang = (Math.PI * 2 * i) / 110 + (Math.random() - 0.5) * 0.16;
      const speed = 3.5 + Math.random() * 14.5;
      const isPrism = i % 3 === 0;
      burst.push({
        x: cx + (Math.random() - 0.5) * 18,
        y: cy + (Math.random() - 0.5) * 18,
        vx: Math.cos(ang) * speed,
        vy: Math.sin(ang) * speed,
        angle: ang,
        radius: 0,
        angularVel: 0,
        size: isPrism ? 3 + Math.random() * 5 : 4 + Math.random() * 6.5,
        color: isPrism
          ? PRISM_PALETTE[i % PRISM_PALETTE.length]
          : GOLD_PALETTE[i % GOLD_PALETTE.length],
        alpha: 1,
        life: 0,
        maxLife: 85 + Math.random() * 65,
        kind: 'burst-star',
        rot: Math.random() * Math.PI * 2,
        rotVel: (Math.random() - 0.5) * 0.16,
      });
    }

    // 55 fluttering 24K gold leaf shards
    for (let i = 0; i < 55; i++) {
      const ang = Math.random() * Math.PI * 2;
      const speed = 2.2 + Math.random() * 11;
      burst.push({
        x: cx,
        y: cy,
        vx: Math.cos(ang) * speed,
        vy: Math.sin(ang) * speed - 1.5,
        angle: ang,
        radius: 0,
        angularVel: 0,
        size: 5 + Math.random() * 6,
        color: GOLD_PALETTE[i % GOLD_PALETTE.length],
        alpha: 0.96,
        life: 0,
        maxLife: 110 + Math.random() * 80,
        kind: 'foil-leaf',
        rot: Math.random() * Math.PI * 2,
        rotVel: (Math.random() - 0.5) * 0.24,
      });
    }

    particlesRef.current.push(...burst);
  }, []);

  // Orchestrate the 4-Act timeline strictly per runId
  useEffect(() => {
    clearTimers();
    setAct('gravity');
    setCardFlipped(false);
    particlesRef.current = [];
    burstSpawnedForRunRef.current = 0;

    // Seed initial Act 1 gravitational spiral motes immediately
    const canvas = canvasRef.current;
    const w = canvas ? canvas.clientWidth || window.innerWidth : window.innerWidth;
    const h = canvas ? canvas.clientHeight || window.innerHeight : window.innerHeight;
    const maxR = Math.hypot(w, h) * 0.46;

    const initial: Particle[] = [];
    for (let i = 0; i < 95; i++) {
      const radius = 90 + Math.random() * maxR;
      const angle = Math.random() * Math.PI * 2;
      initial.push({
        x: w * 0.5 + Math.cos(angle) * radius,
        y: h * 0.48 + Math.sin(angle) * radius,
        vx: 0,
        vy: 0,
        angle,
        radius,
        angularVel: 0.014 + Math.random() * 0.024,
        size: 1.8 + Math.random() * 3.8,
        color: GOLD_PALETTE[i % GOLD_PALETTE.length],
        alpha: 0.35 + Math.random() * 0.65,
        life: 0,
        maxLife: 240,
        kind: 'orbit',
        rot: 0,
        rotVel: 0.05,
      });
    }
    particlesRef.current = initial;

    soundEngine.playUrGravityBuild();

    const t1 = window.setTimeout(() => {
      setAct('prism');
      soundEngine.playUrPrismRefract();
    }, 900);

    const t2 = window.setTimeout(() => {
      setAct('climax');
      soundEngine.playUrGrandReveal();
      const cw = canvasRef.current?.clientWidth || window.innerWidth;
      const ch = canvasRef.current?.clientHeight || window.innerHeight;
      if (burstSpawnedForRunRef.current !== runId) {
        burstSpawnedForRunRef.current = runId;
        spawnBurstParticles(cw, ch);
      }
    }, 1950);

    const t3 = window.setTimeout(() => {
      setAct('triumph');
    }, 2950);

    timersRef.current = [t1, t2, t3];
    return clearTimers;
  }, [runId, clearTimers, spawnBurstParticles]);

  // High-FPS Canvas 2D particle engine (gravity spiral -> prism streaks -> supernova burst -> sunlit motes)
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;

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

    const drawFourPointStar = (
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
      const inner = r * 0.24;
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
      const { w, h } = syncSize();
      const cx = w * 0.5;
      const cy = h * 0.48;
      const currentAct = actRef.current;

      ctx.clearRect(0, 0, w, h);

      // Spawn prism emission sparks during Act 2
      if (currentAct === 'prism' && particlesRef.current.length < 180) {
        for (let k = 0; k < 3; k++) {
          const bandIdx = Math.floor(Math.random() * PRISM_PALETTE.length);
          const spreadAngle = -0.34 + (bandIdx / (PRISM_PALETTE.length - 1)) * 0.68;
          const speed = 5 + Math.random() * 8;
          particlesRef.current.push({
            x: cx + 28,
            y: cy + (Math.random() - 0.5) * 18,
            vx: Math.cos(spreadAngle) * speed,
            vy: Math.sin(spreadAngle) * speed,
            angle: spreadAngle,
            radius: 0,
            angularVel: 0,
            size: 2.2 + Math.random() * 3.2,
            color: PRISM_PALETTE[bandIdx],
            alpha: 0.95,
            life: 0,
            maxLife: 44 + Math.random() * 24,
            kind: 'prism-ray',
            rot: Math.random() * Math.PI,
            rotVel: 0.08,
          });
        }
      }

      // Maintain gentle ambient museum sunlit dust during Act 4 triumph
      if (currentAct === 'triumph') {
        const ambientCount = particlesRef.current.filter((pt) => pt.kind === 'ambient').length;
        if (ambientCount < 28 && Math.random() < 0.35) {
          particlesRef.current.push({
            x: cx + (Math.random() - 0.5) * Math.min(w * 0.72, 680),
            y: cy + (Math.random() - 0.5) * Math.min(h * 0.72, 540),
            vx: (Math.random() - 0.5) * 0.3,
            vy: -0.25 - Math.random() * 0.45,
            angle: 0,
            radius: 0,
            angularVel: 0,
            size: 2.5 + Math.random() * 4.5,
            color: Math.random() < 0.25 ? '#94d9f5' : '#d6a442',
            alpha: 0,
            life: 0,
            maxLife: 130 + Math.random() * 80,
            kind: 'ambient',
            rot: Math.random() * Math.PI,
            rotVel: 0.015,
          });
        }
      }

      const next: Particle[] = [];

      for (const pt of particlesRef.current) {
        pt.life += 1;
        if (pt.life >= pt.maxLife) continue;

        if (pt.kind === 'orbit') {
          if (currentAct === 'climax' || currentAct === 'triumph') {
            pt.alpha *= 0.86;
            if (pt.alpha < 0.04) continue;
          } else {
            // Pull inward along tightening Keplerian spiral
            const pull = currentAct === 'prism' ? 0.945 : 0.968;
            pt.radius = Math.max(16, pt.radius * pull);
            pt.angle += pt.angularVel * (currentAct === 'prism' ? 1.85 : 1.1);
            pt.x = cx + Math.cos(pt.angle) * pt.radius;
            pt.y = cy + Math.sin(pt.angle) * pt.radius * 0.78;
          }
          drawFourPointStar(ctx, pt.x, pt.y, pt.size * 1.4, pt.angle, pt.color, pt.alpha);
          next.push(pt);
        } else if (pt.kind === 'prism-ray') {
          pt.x += pt.vx;
          pt.y += pt.vy;
          pt.rot += pt.rotVel;
          const fade = 1 - pt.life / pt.maxLife;
          ctx.save();
          ctx.globalAlpha = fade * pt.alpha;
          ctx.strokeStyle = pt.color;
          ctx.lineWidth = pt.size * 0.7;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(pt.x, pt.y);
          ctx.lineTo(pt.x - pt.vx * 3.2, pt.y - pt.vy * 3.2);
          ctx.stroke();
          ctx.restore();
          next.push(pt);
        } else if (pt.kind === 'burst-star') {
          pt.vx *= 0.955;
          pt.vy *= 0.955;
          pt.vy += 0.03;
          pt.x += pt.vx;
          pt.y += pt.vy;
          pt.rot += pt.rotVel;
          const fade = Math.max(0, 1 - pt.life / pt.maxLife);
          drawFourPointStar(ctx, pt.x, pt.y, pt.size, pt.rot, pt.color, fade);
          next.push(pt);
        } else if (pt.kind === 'foil-leaf') {
          pt.vx *= 0.965;
          pt.vy = pt.vy * 0.965 + 0.065;
          pt.x += pt.vx + Math.sin(pt.life * 0.12) * 0.5;
          pt.y += pt.vy;
          pt.rot += pt.rotVel;
          const fade = Math.max(0, 1 - pt.life / pt.maxLife);
          ctx.save();
          ctx.translate(pt.x, pt.y);
          ctx.rotate(pt.rot);
          ctx.scale(1, Math.cos(pt.life * 0.18));
          ctx.globalAlpha = fade * 0.92;
          ctx.fillStyle = pt.color;
          ctx.fillRect(-pt.size * 0.55, -pt.size * 0.3, pt.size * 1.1, pt.size * 0.6);
          ctx.restore();
          next.push(pt);
        } else if (pt.kind === 'ambient') {
          pt.x += pt.vx;
          pt.y += pt.vy;
          pt.rot += pt.rotVel;
          const prog = pt.life / pt.maxLife;
          const fade = prog < 0.2 ? prog / 0.2 : prog > 0.7 ? (1 - prog) / 0.3 : 1;
          drawFourPointStar(ctx, pt.x, pt.y, pt.size, pt.rot, pt.color, fade * 0.52);
          next.push(pt);
        }
      }

      particlesRef.current = next;
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, []);

  const handleSkip = () => {
    clearTimers();
    setAct('triumph');
    const cw = canvasRef.current?.clientWidth || window.innerWidth;
    const ch = canvasRef.current?.clientHeight || window.innerHeight;
    if (burstSpawnedForRunRef.current !== runId) {
      burstSpawnedForRunRef.current = runId;
      spawnBurstParticles(cw, ch);
    }
  };

  const handleReplay = () => {
    setRunId((n) => n + 1);
  };

  const isEclipsePhase = act === 'gravity' || act === 'prism';
  const isCardVisible = act === 'climax' || act === 'triumph';

  return (
    <section
      data-testid="newton-reveal-stage"
      data-reveal-act={act}
      className="relative flex-1 w-full min-h-[calc(100vh-4rem)] overflow-hidden flex flex-col items-center justify-center px-4 py-6 sm:py-8"
    >
      {/* ================= LAYER 0: DYNAMIC WARM ECLIPSE -> SUNLIT MUSEUM BACKDROP ================= */}
      {/* Rich warm bronze-astronomical dusk during Acts 1–2; Act 3 flash ("于是一切遂成光明") instantly transforms dusk into sunlit gallery! */}
      <div
        className="absolute inset-0 pointer-events-none transition-opacity duration-500 ease-out"
        style={{
          opacity: isEclipsePhase ? 1 : 0,
          background:
            'radial-gradient(ellipse 68% 60% at 50% 48%, rgba(86, 63, 30, 0.78) 0%, rgba(36, 28, 22, 0.94) 56%, rgba(18, 15, 13, 0.98) 100%)',
        }}
      />

      {/* Luminous warm golden cathedral sunburst behind Newton during Climax & Triumph */}
      <div
        className="absolute inset-0 pointer-events-none transition-opacity duration-700"
        style={{
          opacity: isCardVisible ? 1 : 0,
          background:
            act === 'climax'
              ? 'radial-gradient(circle 480px at 50% 48%, rgba(255, 246, 206, 0.92) 0%, rgba(242, 198, 94, 0.42) 38%, transparent 74%)'
              : 'radial-gradient(circle 440px at 50% 48%, rgba(255, 245, 206, 0.72) 0%, rgba(226, 184, 88, 0.2) 44%, transparent 76%)',
        }}
      />

      {/* ================= LAYER 1: ROTATING GOLDEN ASTROLABE & KEPLERIAN ORBIT RINGS ================= */}
      <div className="absolute inset-0 flex items-center justify-center pointer-events-none overflow-hidden">
        <svg
          viewBox="0 0 640 640"
          className={`w-[540px] sm:w-[680px] h-[540px] sm:h-[680px] transition-all duration-1000 ${
            isEclipsePhase ? 'opacity-85 scale-100' : act === 'climax' ? 'opacity-90 scale-110' : 'opacity-38 scale-100'
          }`}
        >
          {/* Outer Clockwise Calibrated Astrolabe Ring */}
          <g className="ur-astrolabe-cw" style={{ transformOrigin: '320px 320px' }}>
            <circle
              cx="320"
              cy="320"
              r="286"
              fill="none"
              stroke={isEclipsePhase ? '#f5d27a' : '#b8892e'}
              strokeWidth="1.2"
              strokeOpacity="0.55"
              strokeDasharray="6 6"
            />
            <circle
              cx="320"
              cy="320"
              r="268"
              fill="none"
              stroke={isEclipsePhase ? '#ffebb2' : '#c79a3f'}
              strokeWidth="0.9"
              strokeOpacity="0.4"
            />
            {Array.from({ length: 36 }).map((_, i) => {
              const ang = (i * 10 * Math.PI) / 180;
              const r1 = i % 3 === 0 ? 258 : 264;
              const r2 = 276;
              return (
                <line
                  key={i}
                  x1={320 + Math.cos(ang) * r1}
                  y1={320 + Math.sin(ang) * r1}
                  x2={320 + Math.cos(ang) * r2}
                  y2={320 + Math.sin(ang) * r2}
                  stroke={isEclipsePhase ? '#ffe8a3' : '#b38225'}
                  strokeWidth={i % 3 === 0 ? '1.6' : '0.8'}
                  strokeOpacity="0.55"
                />
              );
            })}
          </g>

          {/* Counter-Rotating Elliptical Keplerian Orbits */}
          <g className="ur-astrolabe-ccw" style={{ transformOrigin: '320px 320px' }}>
            <ellipse
              cx="320"
              cy="320"
              rx="246"
              ry="104"
              fill="none"
              stroke={isEclipsePhase ? '#94ebff' : '#4a8eb3'}
              strokeWidth="1.1"
              strokeOpacity="0.42"
              transform="rotate(-22 320 320)"
            />
            <ellipse
              cx="320"
              cy="320"
              rx="246"
              ry="104"
              fill="none"
              stroke={isEclipsePhase ? '#f5cc6c' : '#b8872d'}
              strokeWidth="1.1"
              strokeOpacity="0.48"
              transform="rotate(28 320 320)"
            />
            <circle
              cx="320"
              cy="320"
              r="182"
              fill="none"
              stroke={isEclipsePhase ? '#f5d27a' : '#ba8d36'}
              strokeWidth="1"
              strokeDasharray="3 7"
              strokeOpacity="0.48"
            />
          </g>
        </svg>
      </div>

      {/* ================= LAYER 2: 60FPS CANVAS 2D PARTICLE ENGINE ================= */}
      <canvas
        ref={canvasRef}
        className="absolute inset-0 w-full h-full pointer-events-none z-20"
      />

      {/* ================= SKIP BUTTON (ACTS 1–3) ================= */}
      {act !== 'triumph' && (
        <button
          type="button"
          data-testid="btn-skip-reveal"
          onClick={handleSkip}
          className={`absolute top-4 right-4 sm:top-6 sm:right-6 z-50 px-4 py-1.5 rounded-full backdrop-blur-md text-xs font-semibold tracking-[0.12em] transition-colors cursor-pointer ${
            isEclipsePhase
              ? 'bg-white/15 hover:bg-white/25 border border-white/30 text-[#fff6e0]'
              : 'bg-[#1f1a14]/80 hover:bg-[#1f1a14] border border-[#c99b3c]/40 text-[#fff6e0]'
          }`}
        >
          跳过演出 →
        </button>
      )}

      {/* ================= ACT 1: GRAVITY WELL & SEALED UR GOLDEN CARD RISE ================= */}
      {act === 'gravity' && (
        <div
          key={`act1-${runId}`}
          className="relative z-30 flex flex-col items-center justify-center pointer-events-none"
        >
          <div className="mb-6 font-mono-archival text-[11px] sm:text-xs tracking-[0.34em] uppercase text-[#ffe59e] opacity-90">
            UR · 引力坍缩 · STARLIGHT DETECTED
          </div>

          {/* Rising sealed 24K molten-gold UR monolith card */}
          <div className="ur-sealed-rise relative w-[248px] h-[356px] sm:w-[280px] sm:h-[400px] rounded-[18px] p-[5px] bg-gradient-to-br from-[#fff5cc] via-[#d99d2c] to-[#8a5b10] shadow-[0_0_64px_rgba(245,204,102,0.72),0_0_130px_rgba(120,224,255,0.34)]">
            <div className="relative w-full h-full rounded-[14px] overflow-hidden bg-gradient-to-b from-[#2b2011] via-[#1c150c] to-[#120d07] flex flex-col items-center justify-center p-6">
              <div className="absolute inset-0 ur-holo-rainbow-sweep opacity-75" />
              <div className="absolute inset-3 rounded-[10px] border border-[#f5d27a]/45" />
              <svg viewBox="0 0 128 128" className="w-28 h-28 drop-shadow-[0_0_24px_rgba(255,224,132,0.8)]">
                <circle cx="64" cy="64" r="46" fill="none" stroke="#f5d27a" strokeWidth="1.4" strokeDasharray="4 4" />
                <polygon
                  points="64,14 73,54 114,64 73,74 64,114 55,74 14,64 55,54"
                  fill="rgba(255,228,148,0.22)"
                  stroke="#fff3c4"
                  strokeWidth="1.8"
                />
                <circle cx="64" cy="64" r="9" fill="#fff7d6" />
              </svg>
              <div className="mt-4 font-display text-lg tracking-[0.32em] text-[#ffebb0] font-bold">
                UR · 群星
              </div>
              <div className="mt-1 font-mono-archival text-[10px] tracking-[0.26em] text-[#f0c766]/80">
                HUMANITY ARCHIVE
              </div>
            </div>
          </div>

          <div className="mt-6 font-editorial italic text-sm sm:text-base tracking-[0.18em] text-[#f7e2aa]/85">
            “自然与自然律隐没在黑暗之中……”
          </div>
        </div>
      )}

      {/* ================= ACT 2: OPTICAL PRISM REFRACTION & PRINCIPIA FORMULAS ================= */}
      {act === 'prism' && (
        <div
          key={`act2-${runId}`}
          className="relative z-30 w-full max-w-5xl flex flex-col items-center justify-center pointer-events-none"
        >
          {/* Inscribed Top Principia Monument Title */}
          <div className="ur-formula-inscribe text-center mb-5 px-4">
            <div className="font-mono-archival text-[10.5px] sm:text-xs tracking-[0.32em] uppercase text-[#ffe49c]">
              PHILOSOPHIÆ NATURALIS PRINCIPIA MATHEMATICA · 1687
            </div>
          </div>

          {/* Centerpiece: White Sunlight Beam -> 3D Optical Glass Prism -> 7-Color Spectrum Fan */}
          <div className="relative w-full h-[280px] sm:h-[340px] flex items-center justify-center">
            <svg
              viewBox="0 0 900 320"
              className="w-full max-w-[880px] h-full overflow-visible"
            >
              <defs>
                <linearGradient id="ur-white-beam" x1="0%" y1="50%" x2="100%" y2="50%">
                  <stop offset="0%" stopColor="#ffffff" stopOpacity="0" />
                  <stop offset="35%" stopColor="#fff8e0" stopOpacity="0.92" />
                  <stop offset="100%" stopColor="#ffffff" stopOpacity="1" />
                </linearGradient>
                <linearGradient id="ur-prism-body" x1="18%" y1="12%" x2="88%" y2="90%">
                  <stop offset="0%" stopColor="#ffffff" stopOpacity="0.92" />
                  <stop offset="38%" stopColor="#d9f4ff" stopOpacity="0.58" />
                  <stop offset="72%" stopColor="#b2d6ff" stopOpacity="0.34" />
                  <stop offset="100%" stopColor="#ffe59e" stopOpacity="0.64" />
                </linearGradient>
                <linearGradient id="ur-spectrum-fade" x1="0%" y1="50%" x2="100%" y2="50%">
                  <stop offset="0%" stopColor="#ffffff" stopOpacity="1" />
                  <stop offset="62%" stopColor="#ffffff" stopOpacity="0.95" />
                  <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
                </linearGradient>
                <mask id="ur-spectrum-mask">
                  <rect x="460" y="30" width="440" height="260" fill="url(#ur-spectrum-fade)" />
                </mask>
                <filter id="ur-beam-glow" x="-20%" y="-40%" width="140%" height="180%">
                  <feGaussianBlur stdDeviation="5" result="blur" />
                  <feMerge>
                    <feMergeNode in="blur" />
                    <feMergeNode in="SourceGraphic" />
                  </feMerge>
                </filter>
              </defs>

              {/* Incoming White Sunlight Beam from Left */}
              <g className="ur-beam-slice" filter="url(#ur-beam-glow)">
                <polygon points="10,214 416,140 422,154 10,224" fill="url(#ur-white-beam)" opacity="0.45" />
                <line x1="10" y1="219" x2="420" y2="147" stroke="#ffffff" strokeWidth="5.5" strokeLinecap="round" />
              </g>

              {/* Outgoing 7-Color Refracted Optical Spectrum Fan — smoothly feathered at right cosmos edge! */}
              <g mask="url(#ur-spectrum-mask)">
                <g className="ur-spectrum-fan" style={{ transformOrigin: '475px 158px' }} filter="url(#ur-beam-glow)">
                  <polygon points="468,144 900,48 900,76 472,150" fill="#ff4d6d" fillOpacity="0.92" />
                  <polygon points="472,150 900,76 900,104 476,156" fill="#ff9e3b" fillOpacity="0.92" />
                  <polygon points="476,156 900,104 900,134 480,162" fill="#ffe44d" fillOpacity="0.94" />
                  <polygon points="480,162 900,134 900,166 484,168" fill="#3ee8a8" fillOpacity="0.92" />
                  <polygon points="484,168 900,166 900,200 488,174" fill="#3ec8ff" fillOpacity="0.94" />
                  <polygon points="488,174 900,200 900,234 492,180" fill="#6b7dff" fillOpacity="0.9" />
                  <polygon points="492,180 900,234 900,268 496,186" fill="#b86bff" fillOpacity="0.88" />
                </g>
              </g>

              {/* Hero 3D Crystal Optical Prism at Center */}
              <g className="ur-prism-enter" style={{ transformOrigin: '450px 160px' }}>
                {/* Right 3D angled side facet */}
                <polygon
                  points="450,48 552,248 524,258 434,66"
                  fill="rgba(168, 224, 255, 0.34)"
                  stroke="#ffffff"
                  strokeWidth="1.6"
                />
                {/* Main Front Glass Triangle */}
                <polygon
                  points="450,48 352,250 524,258"
                  fill="url(#ur-prism-body)"
                  stroke="#ffffff"
                  strokeWidth="2.8"
                />
                {/* Internal white dispersion flare */}
                <line x1="418" y1="147" x2="484" y2="165" stroke="#ffffff" strokeWidth="7" strokeOpacity="0.94" />
                <line x1="450" y1="56" x2="365" y2="240" stroke="#ffffff" strokeWidth="3.5" strokeOpacity="0.82" strokeLinecap="round" />
              </g>

              {/* Falling Golden Apple / Gravity Spark plunging DEAD-CENTER into prism core! */}
              <g className="ur-gravity-drop" style={{ transformOrigin: '450px 156px' }}>
                <line x1="450" y1="36" x2="450" y2="152" stroke="#ffe799" strokeWidth="2.4" strokeOpacity="0.72" />
                <circle cx="450" cy="156" r="15" fill="#ffe799" fillOpacity="0.48" />
                <circle cx="450" cy="156" r="7" fill="#ffffff" />
              </g>
            </svg>
          </div>

          {/* Inscribed Bottom Gravity Law & Pope Epitaph */}
          <div className="ur-formula-inscribe text-center mt-4 px-4">
            <div className="font-mono-archival text-base sm:text-xl font-bold tracking-[0.22em] text-[#fff6d6] drop-shadow-[0_0_16px_rgba(255,218,108,0.85)]">
              F = G · m₁m₂ / r²
            </div>
            <div className="mt-2 font-editorial italic text-sm sm:text-base tracking-[0.16em] text-[#ffe7ab]">
              “上帝说：让牛顿去吧！于是一切遂成光明。”
            </div>
          </div>
        </div>
      )}

      {/* ================= ACT 3 CLIMAX FLASH & DUAL SHOCKWAVE RINGS ================= */}
      {act === 'climax' && (
        <div key={`flash-${runId}`} className="absolute inset-0 pointer-events-none z-40 flex items-center justify-center">
          {/* Warm sunlit white-gold climax burst */}
          <div
            className="ur-climax-flash absolute inset-0"
            style={{
              background:
                'radial-gradient(circle at 50% 48%, #ffffff 0%, #fff7db 42%, rgba(255, 224, 134, 0.72) 78%, transparent 100%)',
            }}
          />
          {/* Expanding 24K Gold Shockwave Ring */}
          <div
            className="ur-shockwave-ring w-[240px] h-[240px] rounded-full border-[#ffe28a]"
            style={{ boxShadow: '0 0 42px rgba(255, 218, 108, 0.9), inset 0 0 28px rgba(255, 255, 255, 0.8)' }}
          />
          {/* Secondary Prismatic Cyan Shockwave Ring */}
          <div
            className="ur-shockwave-ring absolute w-[200px] h-[200px] rounded-full border-[#7defff]"
            style={{
              animationDelay: '0.1s',
              boxShadow: '0 0 36px rgba(108, 232, 255, 0.85)',
            }}
          />
        </div>
      )}

      {/* ================= ACTS 3 & 4: HERO NEWTON UR 3D CARD ENTRANCE & TRIUMPH STAGE ================= */}
      {isCardVisible && (
        <div className="relative z-30 flex flex-col items-center justify-center w-full max-w-3xl">
          {/* Subtle 7-Color Prismatic God-Rays behind Newton */}
          <div
            className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[520px] sm:w-[680px] h-[260px] pointer-events-none transition-opacity duration-1000"
            style={{
              opacity: act === 'climax' ? 0.65 : 0.24,
              background:
                'linear-gradient(104deg, transparent 8%, rgba(255,108,142,0.34) 24%, rgba(255,214,96,0.42) 38%, rgba(255,255,255,0.5) 50%, rgba(86,232,255,0.38) 64%, rgba(182,120,255,0.34) 78%, transparent 92%)',
              filter: 'blur(26px)',
              transform: 'translate(-50%, -50%) rotate(-12deg)',
            }}
          />

          {/* Celebratory Top Museum Triumph Banner */}
          <div className="ur-banner-reveal relative z-10 text-center mb-4 sm:mb-5">
            <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-gradient-to-r from-[#fff8e0] via-[#f6e3ad] to-[#fff8e0] border border-[#cf9f3b] shadow-[0_4px_16px_rgba(184,132,32,0.22)]">
              <span className="font-mono-archival text-[10.5px] font-extrabold tracking-[0.2em] text-[#8a5d0c]">
                ✦ UR · 群星典藏降临
              </span>
              <span className="text-[#c9a354]">|</span>
              <span className="text-[10.5px] font-bold text-[#a34c18]">NEW 首次收录</span>
            </div>

            <h2
              className={`mt-2 text-2xl sm:text-3xl font-bold tracking-[0.06em] transition-colors duration-700 ${
                act === 'climax' ? 'text-[#2b1e0a]' : 'text-[#1e1913]'
              }`}
            >
              艾萨克·牛顿 <span className="font-editorial italic text-lg sm:text-xl font-normal text-[#876220] ml-1">Sir Isaac Newton</span>
            </h2>
            <p className="text-xs text-[#6d614f] mt-0.5">
              来自「{sourcePackName}」 · 综合评分 <strong className="text-[#9e6f18]">99</strong> · 移动鼠标倾斜或点击翻面赏玩
            </p>
          </div>

          {/* HERO LIVE NEWTON 3D CARD (Weighted Spin-In Entrance -> Full Interactive Inspection!) */}
          <div
            key={`card-enter-${runId}`}
            className="ur-card-tumble-in relative z-10"
          >
            <CharacterCard3D
              character={NEWTON_CHARACTER}
              flipped={cardFlipped}
              onFlipChange={setCardFlipped}
              size="lg"
            />
          </div>

          {/* Clean Sunlit Museum Action Bar (Fades in cleanly in Act 4) */}
          <div
            className={`relative z-10 mt-6 sm:mt-7 flex flex-wrap items-center justify-center gap-2.5 transition-all duration-500 ${
              act === 'triumph' ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4 pointer-events-none'
            }`}
          >
            <button
              type="button"
              data-testid="btn-reveal-flip"
              onClick={() => {
                soundEngine.playCardFlip();
                setCardFlipped((f) => !f);
              }}
              className="px-5 py-2.5 rounded-full bg-[#1f1a14] hover:bg-[#352b1f] text-[#faf5ea] text-xs sm:text-[13px] font-semibold shadow-[0_10px_24px_rgba(31,26,20,0.2)] transition-all cursor-pointer"
            >
              {cardFlipped ? '翻回正面 · 肖像流光闪卡' : '翻到背面 · 五维突破与天赋'}
            </button>

            <button
              type="button"
              data-testid="btn-reveal-replay"
              onClick={handleReplay}
              className="px-5 py-2.5 rounded-full bg-gradient-to-r from-[#f8e6b4] to-[#ecd084] hover:from-[#faeec7] hover:to-[#f2d992] border border-[#c99b3c] text-[#3d2906] text-xs sm:text-[13px] font-bold shadow-sm transition-all cursor-pointer"
            >
              ✦ 再看一次 UR 演出
            </button>

            <button
              type="button"
              data-testid="btn-reveal-back-pack"
              onClick={onBackToPack}
              className="px-5 py-2.5 rounded-full bg-[#fbf9f4] hover:bg-[#f0e9da] border border-[#d6cab2] text-[#42382b] text-xs sm:text-[13px] font-semibold transition-all cursor-pointer"
            >
              重新撕包 · 再抽一次
            </button>
          </div>
        </div>
      )}
    </section>
  );
};
