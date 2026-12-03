import React, { useEffect, useRef, useState } from 'react';
import { FINISH_META, RARITY_META } from '../config/probabilities';
import { soundEngine } from '../engine/soundEngine';
import type { CardDefinition, PulledCardInstance } from '../types/game';
import { CollectorCard3D } from './CollectorCard3D';

interface RarityCutsceneProps {
  instance: PulledCardInstance;
  card: CardDefinition;
  reducedMotion: boolean;
  onComplete: () => void;
}

/**
 * Dedicated multi-beat ceremonial reveals for SSR, UR, and EX cards.
 * - SSR: Golden astrolabe illumination & ember fountain
 * - UR:  Celestial cosmos vortex, era chronograph lock-on, supernova flash & majestic card descent
 * - EX:  Deliberate archival containment breach — RGB chromatic glitch, terminal override, spacetime fracture!
 */
export const RarityCutscene: React.FC<RarityCutsceneProps> = ({
  instance,
  card,
  reducedMotion,
  onComplete,
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [phase, setPhase] = useState<'buildup' | 'flash' | 'reveal'>(
    reducedMotion ? 'reveal' : 'buildup'
  );
  const [eraTicker, setEraTicker] = useState('— 3200 BCE —');

  const rarity = card.rarity;
  const isEX = rarity === 'EX';
  const isUR = rarity === 'UR';

  // Trigger reveal sound once on entry
  useEffect(() => {
    soundEngine.playRarityReveal(rarity, instance.finish);
  }, [rarity, instance.finish]);

  // Choreographed phase timing (skippable at any millisecond!)
  useEffect(() => {
    if (reducedMotion) {
      setPhase('reveal');
      return;
    }

    const flashDelay = isUR ? 1350 : isEX ? 1150 : 620;
    const revealDelay = isUR ? 1950 : isEX ? 1680 : 980;

    const t1 = window.setTimeout(() => setPhase('flash'), flashDelay);
    const t2 = window.setTimeout(() => setPhase('reveal'), revealDelay);

    // UR historical era chronograph spinner
    let tickerInterval: number | undefined;
    if (isUR) {
      const eras = [
        '3200 BCE',
        '470 BCE',
        '196 BCE',
        '105 CE',
        '1452 CE',
        '1687 CE',
        '1859 CE',
        '1905 CE',
        '1969 CE',
      ];
      let idx = 0;
      tickerInterval = window.setInterval(() => {
        idx = (idx + 1) % eras.length;
        setEraTicker(eras[idx]);
      }, 95);
    }

    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      if (tickerInterval) window.clearInterval(tickerInterval);
    };
  }, [isUR, isEX, reducedMotion]);

  // Keyboard skip / continue (Space / Esc / Enter)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key === ' ' || e.key === 'Enter') {
        e.preventDefault();
        if (phase !== 'reveal') {
          setPhase('reveal');
        } else {
          onComplete();
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onComplete, phase]);

  // High-FPS Canvas2D particle, starfield vortex, and spacetime crack engine
  useEffect(() => {
    if (reducedMotion) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      canvas.width = window.innerWidth * dpr;
      canvas.height = window.innerHeight * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    const count = isUR ? 140 : isEX ? 90 : 75;
    const particles = Array.from({ length: count }, () => ({
      angle: Math.random() * Math.PI * 2,
      radius: 40 + Math.random() * Math.max(window.innerWidth, window.innerHeight) * 0.58,
      speed: 0.4 + Math.random() * 2.2,
      size: 1 + Math.random() * 2.8,
      alpha: 0.25 + Math.random() * 0.75,
      color: isEX
        ? Math.random() < 0.5
          ? '#5df5d8'
          : '#f2577b'
        : isUR
          ? Math.random() < 0.65
            ? '#ffe08c'
            : '#9dd6ff'
          : '#e8bf6a',
    }));

    const startTime = performance.now();

    const render = (now: number) => {
      const elapsed = (now - startTime) / 1000;
      const w = window.innerWidth;
      const h = window.innerHeight;
      const cx = w / 2;
      const cy = h / 2;

      ctx.clearRect(0, 0, w, h);

      if (isEX) {
        // Diagonal spacetime crack lightning
        ctx.save();
        ctx.strokeStyle = elapsed < 1.2 ? '#5df5d8' : 'rgba(93, 245, 216, 0.35)';
        ctx.lineWidth = elapsed < 1.2 ? 2.8 : 1.2;
        ctx.shadowColor = '#5df5d8';
        ctx.shadowBlur = 18;
        ctx.beginPath();
        const segs = 14;
        for (let i = 0; i <= segs; i++) {
          const t = i / segs;
          const jitter = Math.sin(elapsed * 22 + i * 3.1) * (elapsed < 1.5 ? 24 : 7);
          const px = w * (0.14 + t * 0.72) + jitter;
          const py = h * (0.08 + t * 0.84) - jitter * 0.5;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();

        // Chromatic rose offset rift
        ctx.strokeStyle = 'rgba(242, 87, 123, 0.52)';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        for (let i = 0; i <= segs; i++) {
          const t = i / segs;
          const jitter = Math.cos(elapsed * 19 + i * 2.7) * 14;
          const px = w * (0.14 + t * 0.72) + jitter + 6;
          const py = h * (0.08 + t * 0.84) - jitter * 0.4;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();
        ctx.restore();
      } else if (isUR) {
        // Celestial meridian arcs
        ctx.save();
        ctx.strokeStyle = 'rgba(242, 206, 120, 0.16)';
        ctx.lineWidth = 1;
        [160, 260, 380].forEach((r, idx) => {
          ctx.beginPath();
          ctx.arc(cx, cy, r, elapsed * (idx % 2 === 0 ? 0.3 : -0.25), elapsed * (idx % 2 === 0 ? 0.3 : -0.25) + Math.PI * 1.45);
          ctx.stroke();
        });
        ctx.restore();
      }

      // Update & draw particles
      for (const p of particles) {
        if (elapsed < 1.4 && isUR) {
          // Vortex pull inward during UR buildup
          p.angle += 0.025 * p.speed;
          p.radius = Math.max(12, p.radius - 3.6 * p.speed);
        } else {
          // Graceful outward celestial drift during reveal
          p.angle += (isEX ? 0.014 : 0.004) * p.speed;
          p.radius += (isUR ? 0.85 : 0.55) * p.speed;
          if (p.radius > Math.max(w, h) * 0.72) {
            p.radius = 45 + Math.random() * 80;
          }
        }

        const x = cx + Math.cos(p.angle) * p.radius;
        const y = cy + Math.sin(p.angle) * p.radius;

        ctx.fillStyle = p.color;
        ctx.globalAlpha = p.alpha;
        if (isEX) {
          ctx.fillRect(x, y, p.size * 2.2, p.size * 0.9);
        } else {
          ctx.beginPath();
          ctx.arc(x, y, p.size, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.globalAlpha = 1;

      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, [isEX, isUR, reducedMotion]);

  const rMeta = RARITY_META[rarity];
  const fMeta = FINISH_META[instance.finish];

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col items-center justify-center overflow-hidden select-none"
      style={{
        background: isEX
          ? 'radial-gradient(circle at 50% 45%, #1d102b 0%, #07060b 74%)'
          : isUR
            ? 'radial-gradient(circle at 50% 45%, #241b0e 0%, #07080e 72%)'
            : 'radial-gradient(circle at 50% 48%, #21190e 0%, #08090d 75%)',
      }}
      role="dialog"
      aria-modal="true"
      aria-label={`${rarity} 稀有度专属演出`}
    >
      {/* Dynamic Canvas2D particle / vortex / rift layer */}
      <canvas ref={canvasRef} className="absolute inset-0 w-full h-full pointer-events-none" />

      {/* Top Skip / Control Bar */}
      <div className="absolute top-5 right-5 z-40 flex items-center gap-2">
        <button
          type="button"
          onClick={() => (phase !== 'reveal' ? setPhase('reveal') : onComplete())}
          className="px-3.5 py-1.5 rounded-full text-xs font-mono-archival tracking-wider bg-black/65 border border-white/20 text-[#e6dcc9] hover:border-[#c9a45c] hover:text-white transition cursor-pointer"
        >
          {phase !== 'reveal' ? '跳过演出 [Space]' : '继续 [Space]'}
        </button>
      </div>

      {/* ================= BUILDUP PHASE ================= */}
      {phase === 'buildup' && (
        <div className="relative z-20 flex flex-col items-center text-center px-6">
          {isEX ? (
            <div className="animate-ex-glitch max-w-md border border-[#5df5d8]/60 bg-black/85 p-5 rounded text-left font-mono-archival shadow-[0_0_50px_rgba(93,245,216,0.28)]">
              <div className="text-[11px] text-[#f2577b] tracking-widest mb-2">
                ▲ CRITICAL // ARCHIVAL CONTAINMENT BREACH
              </div>
              <div className="text-xs text-[#5df5d8] space-y-1">
                <div>&gt; SECTOR 404 OVERRIDE DETECTED</div>
                <div>&gt; REALITY INTEGRITY: 12.4% ... CORRUPTING</div>
                <div>&gt; UNCATALOGUED ENTITY FORCING RENDER...</div>
              </div>
              <div className="mt-3 h-1.5 w-full bg-[#f2577b]/25 overflow-hidden">
                <div className="h-full w-3/4 bg-[#5df5d8]" />
              </div>
            </div>
          ) : isUR ? (
            <div className="flex flex-col items-center">
              <div className="text-xs font-mono-archival tracking-[0.38em] text-[#e8c474] uppercase mb-3">
                STARLIGHT ASCENSION · 群星降临
              </div>
              <div className="font-display text-4xl sm:text-5xl font-bold tracking-[0.18em] text-[#fff1cc] drop-shadow-[0_0_24px_rgba(245,204,114,0.75)]">
                {eraTicker}
              </div>
              <div className="mt-4 w-56 h-[1px] bg-gradient-to-r from-transparent via-[#f2ca74] to-transparent" />
            </div>
          ) : (
            <div className="flex flex-col items-center">
              <div className="w-28 h-28 rounded-full border border-[#e5bc69]/70 animate-slow-spin flex items-center justify-center">
                <div className="w-20 h-20 rounded-full border border-dashed border-[#f2d084]/80 animate-reverse-spin" />
              </div>
              <div className="mt-4 font-display text-sm tracking-[0.35em] text-[#f2cf80] uppercase">
                GOLDEN ILLUMINATION · 辉光启示
              </div>
            </div>
          )}
        </div>
      )}

      {/* ================= FLASH / SHOCKWAVE BEAT ================= */}
      {phase === 'flash' && (
        <div className="relative z-30 flex items-center justify-center pointer-events-none">
          <div
            className="w-40 h-40 rounded-full animate-burst-expand"
            style={{
              background: isEX
                ? 'radial-gradient(circle, #5df5d8 0%, #f2577b 45%, transparent 72%)'
                : 'radial-gradient(circle, #fff8e0 0%, #f0c05a 45%, transparent 74%)',
            }}
          />
          <div className="fixed inset-0 bg-white/20 transition-opacity duration-300" />
        </div>
      )}

      {/* ================= FINAL CARD REVEAL SPOTLIGHT ================= */}
      {phase === 'reveal' && (
        <div className="relative z-20 flex flex-col items-center px-4 max-w-xl w-full animate-card-emerge">
          {/* Rotating astrolabe halo behind card */}
          {!reducedMotion && (
            <svg
              viewBox="0 0 420 420"
              className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[380px] sm:w-[460px] h-[380px] sm:h-[460px] pointer-events-none opacity-35 animate-slow-spin"
              fill="none"
            >
              <circle cx="210" cy="210" r="196" stroke={rMeta.color} strokeWidth="0.8" strokeDasharray="6 8" />
              <circle cx="210" cy="210" r="168" stroke={rMeta.color} strokeWidth="1.2" />
              <polygon
                points="210,20 228,192 400,210 228,228 210,400 192,228 20,210 192,192"
                stroke={rMeta.color}
                strokeWidth="0.7"
              />
            </svg>
          )}

          {/* Top Ceremonial Classification Tag */}
          <div className="mb-3 text-center">
            <span
              className="inline-block px-3 py-1 rounded-full text-[11px] font-mono-archival tracking-[0.26em] uppercase border mb-1.5"
              style={{
                color: rMeta.color,
                borderColor: `${rMeta.border}aa`,
                backgroundColor: 'rgba(10, 11, 16, 0.78)',
              }}
            >
              {isEX
                ? 'EX · ANOMALY BREACH'
                : isUR
                  ? `UR · 群星降临 · ${card.era}`
                  : `SSR · 辉光珍藏 · ${card.era}`}
              {instance.finish !== 'standard' ? ` · ${fMeta.name}` : ''}
            </span>
          </div>

          {/* Interactive 3D Collector Card with automatic light sweep */}
          <CollectorCard3D
            card={card}
            finish={instance.finish}
            size="lg"
            interactive
            flippable
            autoSweep={!reducedMotion}
            reducedMotion={reducedMotion}
            isMisprint={instance.isMisprint}
            isSigned={instance.isSigned}
            isNew={instance.isNewCard}
          />

          {/* Famous quote & CTA */}
          <div className="mt-5 text-center max-w-md">
            <p className="font-editorial italic text-sm sm:text-base text-[#ebe0ca] leading-relaxed">
              “{card.quote}”
            </p>
            <div className="mt-4 flex items-center justify-center gap-3">
              <button
                type="button"
                onClick={onComplete}
                className="px-7 py-2.5 rounded-full text-sm font-semibold tracking-[0.16em] cursor-pointer transition hover:brightness-110"
                style={{
                  background: isEX
                    ? 'linear-gradient(135deg, #5df5d8, #e8487a)'
                    : 'linear-gradient(135deg, #e5bf6c, #b58934)',
                  color: '#0b0c10',
                  boxShadow: `0 10px 28px ${rMeta.glow}`,
                }}
              >
                收纳入馆 · 继续揭晓
              </button>
            </div>
            <div className="mt-2 text-[10.5px] font-mono-archival text-[#9c9383]">
              可拖动卡牌自由旋转鉴赏，点击翻转查看背面档案
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
