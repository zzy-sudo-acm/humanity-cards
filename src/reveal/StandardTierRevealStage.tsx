import React, { useEffect, useMemo, useRef, useState } from 'react';
import { getSsrVisualProfile } from '../cards/ssr/ssrVisualProfiles';
import { resolveStandardDomain, STANDARD_DOMAIN_VISUALS } from '../cards/standard/standardTierProfiles';
import { CharacterCard3D } from '../components/CharacterCard3D';
import type { CharacterCardDefinition, CharacterRarity } from '../data/charactersSchema';
import { soundEngine } from '../engine/soundEngine';
import type { CardFinish } from '../types/game';
import { CameraRig } from './cameraRig';
import { drawFourPointStar } from './particleEngine';
import {
  clamp01,
  easeOutCubic,
  lerp,
  smoothstep,
  syncHighDpiCanvas,
} from './cinematics/shared/UrCinematicShell';

export interface StandardTierRevealStageProps {
  character: CharacterCardDefinition;
  finish: CardFinish;
  phase: 'performing' | 'inspecting' | 'exiting';
  runId: number;
  cardIndex: number;
  flipped: boolean;
  onFlipChange: (flipped: boolean) => void;
  reducedMotion: boolean;
  onEntranceComplete: () => void;
  onExitComplete: () => void;
}

interface TierMote {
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
  kind: 'dot' | 'star' | 'filament';
}

const RARITY_CAPTION_META: Record<
  CharacterRarity,
  { badge: string; accent: string; lineColor: string }
> = {
  N: { badge: 'N · 星火档案', accent: '#726552', lineColor: 'rgba(130, 114, 90, 0.34)' },
  R: { badge: 'R · 文明典藏', accent: '#2c6082', lineColor: 'rgba(68, 126, 164, 0.42)' },
  SR: { badge: 'SR · 传奇先驱', accent: '#5a3d8c', lineColor: 'rgba(132, 102, 198, 0.5)' },
  SSR: { badge: 'SSR · 殿堂巨匠', accent: '#8c5e14', lineColor: 'rgba(202, 152, 56, 0.54)' },
  UR: { badge: 'UR · 至高群星', accent: '#855708', lineColor: 'rgba(206, 156, 54, 0.62)' },
  EX: { badge: 'EX · 异常收容', accent: '#0f6e60', lineColor: 'rgba(42, 176, 154, 0.56)' },
};

const ENTRANCE_MS: Record<CharacterRarity, number> = {
  N: 360,
  R: 540,
  SR: 1020,
  SSR: 380,
  UR: 420,
  EX: 380,
};

const EXIT_MS: Record<CharacterRarity, number> = {
  N: 240,
  R: 260,
  SR: 300,
  SSR: 320,
  UR: 340,
  EX: 320,
};

function getExitClass(rarity: CharacterRarity, reducedMotion: boolean): string {
  if (reducedMotion) return '';
  if (rarity === 'N') return 'tier-exit-n';
  if (rarity === 'R') return 'tier-exit-r';
  if (rarity === 'SR') return 'tier-exit-sr';
  if (rarity === 'SSR') return 'tier-exit-ssr';
  return 'tier-exit-ur';
}

/**
 * Unified, Card-First Museum Reveal Stage for N / R / SR tiers (and skipped high-tier cards).
 *
 * Distinct museum-grade choreography per rarity — differentiated by light, particles,
 * camera movement, physical material glint, and animation tempo (never just color swaps):
 * - N  (0.36s): Pure cotton-paper archival turn on sunlit desk. Static camera, zero particles.
 * - R  (0.54s): Cool cerulean skylight veil, gentle 1.016x camera breath, oblique glazed-enamel
 *               luster sweep, and 9 quiet rising ceramic motes.
 * - SR (1.02s): Semi-dimmed museum vitrine spotlight, CameraRig push + damped lock-in impulse,
 *               engraved sterling astrolabe calibration ring contracting onto card bezel,
 *               curated silver-amethyst diamond motes & weighted metallic presentation turn.
 */
export const StandardTierRevealStage: React.FC<StandardTierRevealStageProps> = ({
  character,
  finish,
  phase,
  runId,
  cardIndex,
  flipped,
  onFlipChange,
  reducedMotion,
  onEntranceComplete,
  onExitComplete,
}) => {
  const rarity = character.rarity;
  const domainInfo = useMemo(
    () => STANDARD_DOMAIN_VISUALS[resolveStandardDomain(character)],
    [character]
  );
  const ssrProfile = useMemo(
    () => (rarity === 'SSR' ? getSsrVisualProfile(character) : null),
    [character, rarity]
  );
  const captionMeta = RARITY_CAPTION_META[rarity];

  const [srVitrineDim, setSrVitrineDim] = useState(
    !reducedMotion && phase === 'performing' && rarity === 'SR' ? 1 : 0
  );
  const [cardPresented, setCardPresented] = useState(
    reducedMotion || phase !== 'performing' || rarity !== 'SR'
  );

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const cameraContainerRef = useRef<HTMLDivElement>(null);
  const cameraRef = useRef(new CameraRig());
  const enteredRef = useRef(false);
  const exitedRef = useRef(false);
  const onEntranceCompleteRef = useRef(onEntranceComplete);
  const onExitCompleteRef = useRef(onExitComplete);
  onEntranceCompleteRef.current = onEntranceComplete;
  onExitCompleteRef.current = onExitComplete;

  // Reset stage flags whenever a new card mounts
  const cardKey = `${runId}-${cardIndex}`;

  // Entrance choreography lifecycle (N / R / SR)
  useEffect(() => {
    enteredRef.current = false;
    const camera = cameraRef.current;
    camera.reset();
    if (cameraContainerRef.current) {
      cameraContainerRef.current.style.transform = '';
    }

    if (phase !== 'performing') {
      setSrVitrineDim(0);
      setCardPresented(true);
      return;
    }

    if (reducedMotion) {
      setSrVitrineDim(0);
      setCardPresented(true);
      enteredRef.current = true;
      onEntranceCompleteRef.current();
      return;
    }

    const completeEntrance = () => {
      if (enteredRef.current) return;
      enteredRef.current = true;
      onEntranceCompleteRef.current();
    };

    // ----- TIER N: Pure archival paper glide (Zero canvas, zero rAF, crisp 360ms) -----
    if (rarity === 'N') {
      setSrVitrineDim(0);
      setCardPresented(true);
      soundEngine.playCardFlip(true);
      const timer = window.setTimeout(completeEntrance, ENTRANCE_MS.N);
      return () => {
        window.clearTimeout(timer);
      };
    }

    // ----- TIER R & TIER SR: Canvas 2D + CameraRig high-craft lighting & motes -----
    if (rarity === 'R' || rarity === 'SR') {
      const isSr = rarity === 'SR';
      setSrVitrineDim(isSr ? 1 : 0);
      setCardPresented(!isSr);

      if (isSr) {
        soundEngine.playSrVitrineReveal();
        camera.setTarget(1.032, 0, -4);
      } else {
        soundEngine.playCardFlip(true);
        soundEngine.playLowTierFlipCue('R', true);
        camera.setTarget(1.016, 0, -2);
      }

      const canvas = canvasRef.current;
      const ctx = canvas?.getContext('2d') ?? null;

      let rafId = 0;
      let motes: TierMote[] = [];
      let spawnedMotes = false;
      let firedCardPresent = !isSr;
      let firedCameraSettle = false;
      let firedDone = false;

      const startTs = performance.now();
      let lastTs = startTs;

      const spawnArrivalMotes = (w: number, h: number) => {
        const cx = w * 0.5;
        const cy = h * 0.48;
        const cardHalfW = Math.min(176, w * 0.36);
        const cardHalfH = cardHalfW * 1.44;

        if (!isSr) {
          // R: 9 quiet ceramic skylight motes floating softly upward off the enamel bezel
          motes = Array.from({ length: 9 }, (_, i) => {
            const side = i % 2 === 0 ? -1 : 1;
            const yFrac = -0.65 + (i / 8) * 1.3;
            return {
              x: cx + side * (cardHalfW * (0.78 + Math.random() * 0.34)),
              y: cy + yFrac * cardHalfH * 0.72,
              vx: side * (10 + Math.random() * 18),
              vy: -(24 + Math.random() * 26),
              size: 1.5 + Math.random() * 1.4,
              color: i % 3 === 0 ? '#eef8ff' : domainInfo.rSoft,
              age: 0,
              maxAge: 0.58 + Math.random() * 0.28,
              rot: Math.random() * Math.PI,
              rotVel: (Math.random() - 0.5) * 1.6,
              kind: 'dot',
            };
          });
        } else {
          // SR: 20 fine sterling-silver & amethyst diamond glints breathing off bezel contour
          motes = Array.from({ length: 20 }, (_, i) => {
            const ang = (Math.PI * 2 * i) / 20 + (Math.random() - 0.5) * 0.22;
            const cosA = Math.cos(ang);
            const sinA = Math.sin(ang);
            const perimScale =
              1 / Math.max(Math.abs(cosA) / (cardHalfW * 0.96), Math.abs(sinA) / (cardHalfH * 0.96));
            const speed = 34 + Math.random() * 78;
            return {
              x: cx + cosA * perimScale,
              y: cy + sinA * perimScale,
              vx: cosA * speed,
              vy: sinA * speed - 16,
              size: i % 4 === 0 ? 3.2 + Math.random() * 1.8 : 2.1 + Math.random() * 1.5,
              color:
                i % 3 === 0
                  ? '#f8f5ff'
                  : i % 3 === 1
                    ? domainInfo.srAccent
                    : '#d6c6f5',
              age: 0,
              maxAge: 0.72 + Math.random() * 0.42,
              rot: Math.random() * Math.PI,
              rotVel: (Math.random() - 0.5) * 3.0,
              kind: i % 4 === 0 ? 'star' : i % 3 === 0 ? 'filament' : 'dot',
            };
          });
        }
      };

      const tick = (now: number) => {
        const elapsed = (now - startTs) / 1000;
        const dt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
        lastTs = now;

        // Beat timing
        if (isSr && !firedCardPresent && elapsed >= 0.28) {
          firedCardPresent = true;
          setCardPresented(true);
          camera.triggerImpulse(1.45);
          camera.setTarget(1.012, 0, 0);
        }

        if (!firedCameraSettle && elapsed >= (isSr ? 0.44 : 0.24)) {
          firedCameraSettle = true;
          camera.setTarget(1.0, 0, 0);
          if (isSr) setSrVitrineDim(0);
        }

        if (!firedDone && elapsed >= (isSr ? ENTRANCE_MS.SR : ENTRANCE_MS.R) / 1000) {
          firedDone = true;
          completeEntrance();
        }

        // Camera update
        const cam = camera.update(dt, false);
        if (cameraContainerRef.current) {
          const tx = cam.tx + cam.impulseX;
          const ty = cam.ty + cam.impulseY;
          if (Math.abs(cam.scale - 1) > 0.0004 || Math.abs(tx) > 0.05 || Math.abs(ty) > 0.05) {
            cameraContainerRef.current.style.transform = `translate3d(${tx.toFixed(2)}px, ${ty.toFixed(2)}px, 0) scale(${cam.scale.toFixed(4)})`;
          } else {
            cameraContainerRef.current.style.transform = '';
          }
        }

        // Canvas 2D rendering
        let hasActiveCanvasFx = false;
        if (canvas && ctx) {
          const { w, h } = syncHighDpiCanvas(canvas, ctx);
          ctx.clearRect(0, 0, w, h);

          const cx = w * 0.5;
          const cy = h * 0.48;
          const minDim = Math.min(w, h);

          if (!spawnedMotes && elapsed >= (isSr ? 0.34 : 0.14)) {
            spawnedMotes = true;
            spawnArrivalMotes(w, h);
          }

          // SR Architectural Engraved Sterling Calibration Ring (0.00s -> 0.88s)
          if (isSr && elapsed <= 0.92) {
            hasActiveCanvasFx = true;
            const ringIn = smoothstep(0.0, 0.18, elapsed);
            const ringOut = 1 - smoothstep(0.52, 0.88, elapsed);
            const ringAlpha = ringIn * ringOut;
            const contract = easeOutCubic(clamp01(elapsed / 0.55));

            if (ringAlpha > 0.01) {
              ctx.save();
              ctx.translate(cx, cy);

              const outerR = minDim * lerp(0.36, 0.25, contract);
              const innerR = outerR * 0.82;

              // Outer sterling hairline circle
              ctx.strokeStyle = `rgba(214, 200, 244, ${(0.52 * ringAlpha).toFixed(3)})`;
              ctx.lineWidth = 1.1;
              ctx.beginPath();
              ctx.arc(0, 0, outerR, 0, Math.PI * 2);
              ctx.stroke();

              // Counter-rotating dashed inner astrolabe ring
              ctx.save();
              ctx.rotate(-elapsed * 0.72);
              ctx.strokeStyle = `rgba(244, 238, 255, ${(0.38 * ringAlpha).toFixed(3)})`;
              ctx.lineWidth = 0.85;
              ctx.setLineDash([4, 7]);
              ctx.beginPath();
              ctx.arc(0, 0, innerR, 0, Math.PI * 2);
              ctx.stroke();
              ctx.setLineDash([]);
              ctx.restore();

              // 4 sculpted cardinal reticle ticks rotating softly into alignment
              ctx.save();
              ctx.rotate(lerp(-0.24, 0, contract));
              ctx.strokeStyle = `rgba(248, 244, 255, ${(0.68 * ringAlpha).toFixed(3)})`;
              ctx.lineWidth = 1.25;
              for (let k = 0; k < 4; k++) {
                const a = (k * Math.PI) / 2;
                ctx.beginPath();
                ctx.moveTo(Math.cos(a) * (outerR - 7), Math.sin(a) * (outerR - 7));
                ctx.lineTo(Math.cos(a) * (outerR + 9), Math.sin(a) * (outerR + 9));
                ctx.stroke();
              }
              ctx.restore();

              // Crisp converging silver card frame silhouette right before card locks in (0.14s -> 0.56s)
              if (elapsed >= 0.12 && elapsed <= 0.62) {
                const frameProg = smoothstep(0.12, 0.36, elapsed) * (1 - smoothstep(0.42, 0.62, elapsed));
                const cardW = Math.min(352, w * 0.76);
                const cardH = cardW * 1.455;
                ctx.globalAlpha = frameProg * 0.72;
                ctx.strokeStyle = '#efe9ff';
                ctx.lineWidth = 1.5;
                ctx.beginPath();
                ctx.roundRect(-cardW / 2, -cardH / 2, cardW, cardH, 18);
                ctx.stroke();
              }

              ctx.restore();
            }
          }

          // Update & draw settling ceramic (R) or sterling-amethyst (SR) motes
          if (motes.length > 0) {
            hasActiveCanvasFx = true;
            const drag = Math.exp(-dt * (isSr ? 3.2 : 2.2));
            const alive: TierMote[] = [];
            for (const m of motes) {
              m.age += dt;
              if (m.age >= m.maxAge) continue;
              m.vx *= drag;
              m.vy = m.vy * drag + (isSr ? 22 : -4) * dt;
              m.x += m.vx * dt;
              m.y += m.vy * dt;
              m.rot += m.rotVel * dt;

              const life = 1 - m.age / m.maxAge;
              const fadeIn = smoothstep(0, 0.14, m.age / m.maxAge);
              const alpha = fadeIn * Math.pow(life, 1.45) * (isSr ? 0.85 : 0.62);

              if (m.kind === 'star') {
                drawFourPointStar(ctx, m.x, m.y, m.size, m.rot, m.color, alpha);
              } else if (m.kind === 'filament') {
                ctx.save();
                ctx.translate(m.x, m.y);
                ctx.rotate(m.rot);
                ctx.globalAlpha = alpha * 0.82;
                ctx.strokeStyle = m.color;
                ctx.lineWidth = 1;
                ctx.beginPath();
                ctx.moveTo(-m.size * 1.6, 0);
                ctx.lineTo(m.size * 1.6, 0);
                ctx.stroke();
                ctx.restore();
              } else {
                ctx.save();
                ctx.globalAlpha = alpha;
                ctx.fillStyle = m.color;
                ctx.beginPath();
                ctx.arc(m.x, m.y, m.size, 0, Math.PI * 2);
                ctx.fill();
                ctx.restore();
              }
              alive.push(m);
            }
            motes = alive;
          }
        }

        // Auto-sleep rAF cleanly as soon as entrance is done & motes/camera settle!
        const camSettled =
          Math.abs(cam.scale - 1) < 0.0008 &&
          Math.abs(cam.impulseX) < 0.08 &&
          Math.abs(cam.impulseY) < 0.08;
        if (firedDone && !hasActiveCanvasFx && camSettled) {
          if (cameraContainerRef.current) cameraContainerRef.current.style.transform = '';
          if (canvas && ctx) ctx.clearRect(0, 0, canvas.width, canvas.height);
          return;
        }
        if (elapsed > 2.4) {
          if (cameraContainerRef.current) cameraContainerRef.current.style.transform = '';
          if (canvas && ctx) ctx.clearRect(0, 0, canvas.width, canvas.height);
          completeEntrance();
          return;
        }

        rafId = requestAnimationFrame(tick);
      };

      rafId = requestAnimationFrame(tick);

      return () => {
        cancelAnimationFrame(rafId);
        if (cameraContainerRef.current) cameraContainerRef.current.style.transform = '';
        if (canvas && ctx) ctx.clearRect(0, 0, canvas.width, canvas.height);
        soundEngine.stopCinematicAudio();
      };
    }

    // Fallback (e.g., skipped high-tier card): settle cleanly
    setSrVitrineDim(0);
    setCardPresented(true);
    const timer = window.setTimeout(completeEntrance, ENTRANCE_MS[rarity]);
    return () => window.clearTimeout(timer);
  }, [cardKey, domainInfo.rSoft, domainInfo.srAccent, phase, rarity, reducedMotion]);

  // Exit choreography lifecycle (guaranteed completion via timeout fallback)
  useEffect(() => {
    if (phase !== 'exiting') {
      exitedRef.current = false;
      return;
    }
    const finishExit = () => {
      if (exitedRef.current) return;
      exitedRef.current = true;
      onExitCompleteRef.current();
    };
    if (reducedMotion) {
      finishExit();
      return;
    }
    const timer = window.setTimeout(finishExit, EXIT_MS[rarity] + 40);
    return () => window.clearTimeout(timer);
  }, [cardKey, phase, rarity, reducedMotion]);

  // Ambient tier-specific gallery light behind the card (subtle, museum-grade, zero neon clutter)
  const ambientBackdropStyle = useMemo<React.CSSProperties | null>(() => {
    if (rarity === 'N') return null; // Pure sunlit drafting paper for N!
    if (rarity === 'R') {
      return {
        background:
          'radial-gradient(circle 360px at 50% 48%, rgba(212, 236, 250, 0.42) 0%, rgba(140, 192, 224, 0.12) 48%, transparent 76%)',
      };
    }
    if (rarity === 'SR') {
      return {
        background:
          'radial-gradient(circle 420px at 50% 48%, rgba(232, 222, 252, 0.56) 0%, rgba(154, 128, 214, 0.16) 44%, transparent 76%)',
      };
    }
    if (rarity === 'SSR') {
      const glow = ssrProfile?.reveal.glowHex ?? '#e8c472';
      return {
        background: `radial-gradient(circle 450px at 50% 48%, ${glow}38 0%, ${glow}14 44%, transparent 76%)`,
      };
    }
    if (rarity === 'EX') {
      return {
        background:
          'radial-gradient(circle 440px at 50% 48%, rgba(93, 245, 216, 0.24) 0%, rgba(154, 107, 255, 0.1) 46%, transparent 76%)',
      };
    }
    // UR fallback (when skipped via skipRemaining)
    return {
      background:
        'radial-gradient(circle 460px at 50% 48%, rgba(255, 244, 212, 0.68) 0%, rgba(235, 198, 118, 0.16) 44%, transparent 78%)',
    };
  }, [rarity, ssrProfile]);

  const cardEntranceClass = useMemo(() => {
    if (reducedMotion || phase !== 'performing') return '';
    if (rarity === 'N') return 'tier-arrive-n';
    if (rarity === 'R') return 'tier-arrive-r';
    if (rarity === 'SR') return 'tier-arrive-sr';
    return 'tier-arrive-r';
  }, [phase, rarity, reducedMotion]);

  const exitClass = phase === 'exiting' ? getExitClass(rarity, reducedMotion) : '';
  const showHeader = phase === 'inspecting' || (phase === 'performing' && rarity !== 'SR');

  return (
    <div
      data-testid="standard-reveal-stage"
      data-reveal-rarity={rarity}
      data-reveal-phase={phase}
      className="relative flex-1 w-full flex flex-col items-center justify-center overflow-hidden px-3 pt-12 pb-24 sm:px-6 sm:pt-10 sm:pb-24"
    >
      {/* SR Semi-Dimmed Gallery Vitrine Vignette (full-bleed behind transparent header — zero horizontal seam!) */}
      {rarity === 'SR' && (
        <div
          aria-hidden="true"
          className="fixed inset-0 z-10 pointer-events-none transition-opacity duration-[420ms] ease-out"
          style={{
            opacity: srVitrineDim,
            background:
              'radial-gradient(ellipse 52% 48% at 50% 48%, rgba(248, 244, 255, 0.06) 0%, rgba(36, 26, 56, 0.22) 56%, rgba(20, 15, 34, 0.42) 100%)',
          }}
        />
      )}

      {/* Quiet Rarity-Matched Gallery Light Pool behind settled card */}
      {ambientBackdropStyle && (
        <div
          aria-hidden="true"
          className="absolute inset-0 pointer-events-none transition-opacity duration-500"
          style={{
            ...ambientBackdropStyle,
            opacity: phase === 'exiting' ? 0 : cardPresented ? 1 : 0.35,
          }}
        />
      )}

      {/* High-DPI Canvas layer (mounted ONLY for R and SR, auto-sleeps rAF on settle) */}
      {(rarity === 'R' || rarity === 'SR') && !reducedMotion && (
        <canvas
          ref={canvasRef}
          aria-hidden="true"
          className="absolute inset-0 w-full h-full pointer-events-none z-20"
        />
      )}

      {/* Camera-controlled museum centerpiece */}
      <div
        ref={cameraContainerRef}
        className={`relative z-30 flex flex-col items-center justify-center will-change-transform ${exitClass}`}
        onAnimationEnd={(event) => {
          if (phase === 'exiting' && event.target === event.currentTarget && event.animationName.startsWith('tierExit')) {
            if (!exitedRef.current) {
              exitedRef.current = true;
              onExitCompleteRef.current();
            }
          }
        }}
      >
        {/* Whisper-quiet Archival Tier Caption (generous clearance so 3D flip projection never overlaps) */}
        <div
          className={`mb-5 sm:mb-6 flex items-center gap-2.5 select-none transition-all duration-400 ${
            showHeader
              ? 'opacity-100 translate-y-0'
              : 'opacity-0 -translate-y-1.5 pointer-events-none'
          }`}
        >
          <span
            aria-hidden="true"
            className="h-px w-5 sm:w-8"
            style={{ backgroundColor: captionMeta.lineColor }}
          />
          <span
            className="font-mono-archival text-[10.5px] sm:text-[11px] font-bold tracking-[0.2em] uppercase"
            style={{ color: captionMeta.accent }}
          >
            {captionMeta.badge}
          </span>
          <span className="text-[#b3a48b] text-[10px]" aria-hidden="true">
            ·
          </span>
          <span className="text-[11px] text-[#6d604d] tracking-[0.12em]">
            {domainInfo.label}
          </span>
          <span
            aria-hidden="true"
            className="h-px w-5 sm:w-8"
            style={{ backgroundColor: captionMeta.lineColor }}
          />
        </div>

        {/* Live Interactive 3D Character Card */}
        <div
          key={cardKey}
          data-testid="current-reveal-card"
          data-character-id={character.id}
          data-character-rarity={rarity}
          className={`relative rounded-[18px] ${
            cardPresented ? cardEntranceClass : 'opacity-0 scale-90 pointer-events-none'
          } ${phase === 'exiting' ? 'pointer-events-none' : ''}`}
        >
          <CharacterCard3D
            character={character}
            finish={finish}
            flipped={flipped}
            onFlipChange={onFlipChange}
            size="lg"
            reducedMotion={reducedMotion}
            entryGlint={!reducedMotion && (rarity === 'SR' || rarity === 'SSR' || rarity === 'UR' || rarity === 'EX')}
            revealOverlay={
              phase === 'performing' && !reducedMotion
                ? rarity === 'SR'
                  ? 'sr-sheen'
                  : rarity === 'R'
                    ? 'r-flash'
                    : 'none'
                : 'none'
            }
          />
        </div>
      </div>
    </div>
  );
};
