import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { SSR_FINISH_LABELS } from '../../cards/ssr/ssrCraftFactory';
import {
  getSsrVisualProfile,
  SSR_DOMAIN_META,
  type SsrDomainTemplate,
} from '../../cards/ssr/ssrVisualProfiles';
import { CharacterCard3D } from '../../components/CharacterCard3D';
import { TactilePack3D } from '../../components/TactilePack3D';
import { soundEngine } from '../../engine/soundEngine';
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
  UrSkipButton,
} from './shared/UrCinematicShell';

type SsrBeat = 'extract' | 'breach' | 'charge' | 'arrive' | 'triumph';

// Brisk, rewarding 3.65s choreography (clearly elevated over normal pulls, cleanly below UR's 7.8s 4-act epic)
const T_BREACH = 0.62;
const T_CHARGE = 1.28;
const T_ARRIVE = 2.46;
const T_TRIUMPH = 3.65;

interface DomainParticle {
  angle: number;
  radius: number;
  speed: number;
  size: number;
  symbol?: string;
  color: string;
  alpha: number;
  phase: number;
}

interface ArrivalMote {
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
}

/**
 * Reusable, Domain- & Character-Configurable SSR Hall-of-Fame Reveal Stage.
 * Shares one tight 3.65s choreography across all 35 SSR figures while adapting:
 * - Chamber color atmosphere, background geometric choreography & floating symbols per domain + character
 * - Procedural Web Audio motif per domain + card finish (standard / holo / gilded)
 * - Instant Skip & consecutive-draw friendly rhythm (never interrupts or outshines UR)
 */
export const SsrDomainRevealStage: React.FC<RevealStageProps> = ({
  character,
  isNew,
  finish = 'standard',
  pack,
  totalCards,
  runId,
  reducedMotion,
  onReachedTriumph,
  onViewAllResults,
  onDrawAgain,
}) => {
  const profile = useMemo(() => getSsrVisualProfile(character), [character]);
  const domain: SsrDomainTemplate =
    profile?.domain ??
    (character.domain === 'math' ||
    character.domain === 'science' ||
    character.domain === 'arts' ||
    character.domain === 'history'
      ? character.domain
      : 'history');
  const domainMeta = SSR_DOMAIN_META[domain];
  const normalizedFinish: 'standard' | 'holo' | 'gilded' =
    finish === 'holo' ? 'holo' : finish === 'gilded' || finish === 'anomaly' ? 'gilded' : 'standard';
  const finishMeta = SSR_FINISH_LABELS[normalizedFinish];

  const glowHex =
    normalizedFinish === 'gilded' ? '#f5cf72' : profile?.reveal.glowHex ?? '#e8c472';
  const secondaryHex =
    normalizedFinish === 'holo' ? '#8de4f8' : profile?.reveal.secondaryHex ?? '#9ec5e6';
  const themeTitle = profile?.themeTitle ?? character.epithet;
  const epigraph = profile?.reveal.epigraph ?? character.epithet;
  const symbols = profile?.reveal.symbols ?? domainMeta.defaultSymbols;

  const [beat, setBeat] = useState<SsrBeat>(reducedMotion ? 'triumph' : 'extract');
  const [heroFlipped, setHeroFlipped] = useState(false);
  const [headerVisible, setHeaderVisible] = useState(reducedMotion);
  const [controlsReady, setControlsReady] = useState(reducedMotion);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rafRef = useRef<number>(0);
  const notifiedRef = useRef(false);
  const skippedRef = useRef(false);
  const onReachedRef = useRef(onReachedTriumph);
  onReachedRef.current = onReachedTriumph;

  const stopAnim = useCallback(() => {
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = 0;
    }
  }, []);

  const finishImmediately = useCallback(() => {
    skippedRef.current = true;
    stopAnim();
    soundEngine.stopCinematicAudio();
    setBeat('triumph');
    setHeaderVisible(true);
    setControlsReady(true);
    if (!notifiedRef.current) {
      notifiedRef.current = true;
      onReachedRef.current();
    }
  }, [stopAnim]);

  useEffect(() => {
    notifiedRef.current = false;
    skippedRef.current = false;
    setHeroFlipped(false);

    if (reducedMotion) {
      setBeat('triumph');
      setHeaderVisible(true);
      setControlsReady(true);
      soundEngine.playSsrDomainCue(domain, 'arrive', normalizedFinish);
      notifiedRef.current = true;
      onReachedRef.current();
      return () => soundEngine.stopCinematicAudio();
    }

    setBeat('extract');
    setHeaderVisible(false);
    setControlsReady(false);
    soundEngine.playCardExtractSlide();

    const particles: DomainParticle[] = Array.from({ length: 44 }, (_, i) => ({
      angle: (Math.PI * 2 * i) / 44 + (Math.random() - 0.5) * 0.25,
      radius: 0.18 + (i % 7) * 0.055 + Math.random() * 0.08,
      speed: (i % 2 === 0 ? 1 : -1) * (0.28 + (i % 5) * 0.09),
      size: i % 4 === 0 ? 11 : 1.8 + (i % 3) * 0.9,
      symbol: i % 4 === 0 ? symbols[i % symbols.length] : undefined,
      color: i % 3 === 0 ? secondaryHex : glowHex,
      alpha: 0.48 + Math.random() * 0.44,
      phase: Math.random() * Math.PI * 2,
    }));

    let arrivalMotes: ArrivalMote[] = [];
    let firedBreach = false;
    let firedCharge = false;
    let firedArrive = false;
    let firedTriumph = false;

    const startTs = performance.now();
    let lastTs = startTs;

    const renderFrame = (now: number) => {
      if (skippedRef.current) return;
      const elapsed = (now - startTs) / 1000;
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
      lastTs = now;

      // Discrete phase audio & React UI state triggers
      if (!firedBreach && elapsed >= T_BREACH) {
        firedBreach = true;
        setBeat('breach');
        soundEngine.playSsrDomainCue(domain, 'breach', normalizedFinish);
      }
      if (!firedCharge && elapsed >= T_CHARGE) {
        firedCharge = true;
        setBeat('charge');
        soundEngine.playSsrDomainCue(domain, 'charge', normalizedFinish);
      }
      if (!firedArrive && elapsed >= T_ARRIVE) {
        firedArrive = true;
        setBeat('arrive');
        setHeaderVisible(true);
        soundEngine.playSsrDomainCue(domain, 'arrive', normalizedFinish);
        const canvas = canvasRef.current;
        if (canvas) {
          const rect = canvas.getBoundingClientRect();
          const cx = rect.width * 0.5;
          const cy = rect.height * 0.5;
          arrivalMotes = Array.from({ length: 34 }, (_, i) => {
            const ang = (Math.PI * 2 * i) / 34 + (Math.random() - 0.5) * 0.16;
            const spd = 95 + Math.random() * 210;
            return {
              x: cx + (Math.random() - 0.5) * 20,
              y: cy + (Math.random() - 0.5) * 20,
              vx: Math.cos(ang) * spd,
              vy: Math.sin(ang) * spd - 18,
              size: 2.2 + Math.random() * 3.1,
              color: i % 3 === 0 ? secondaryHex : glowHex,
              age: 0,
              maxAge: 1.05 + Math.random() * 0.55,
              rot: Math.random() * Math.PI * 2,
              rotVel: (Math.random() - 0.5) * 3.6,
            };
          });
        }
      }
      if (!firedTriumph && elapsed >= T_TRIUMPH) {
        firedTriumph = true;
        setBeat('triumph');
        setControlsReady(true);
        if (!notifiedRef.current) {
          notifiedRef.current = true;
          onReachedRef.current();
        }
      }

      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          const { w, h } = syncHighDpiCanvas(canvas, ctx);
          ctx.clearRect(0, 0, w, h);

          const cx = w * 0.5;
          const cy = h * 0.49;
          const minDim = Math.min(w, h);

          // Phase 2 Charge & Rarity Choreography (1.28s -> 2.75s fadeout)
          if (elapsed >= T_CHARGE - 0.1 && elapsed <= T_ARRIVE + 0.42) {
            const chargeT = clamp01((elapsed - T_CHARGE) / (T_ARRIVE - T_CHARGE));
            const fadeIn = smoothstep(T_CHARGE - 0.1, T_CHARGE + 0.24, elapsed);
            const fadeOut = 1 - smoothstep(T_ARRIVE - 0.04, T_ARRIVE + 0.36, elapsed);
            const alpha = fadeIn * fadeOut;

            if (alpha > 0.01) {
              ctx.save();
              ctx.globalAlpha = alpha;

              // Subtle ambient core radial glow tinted by character
              const coreGrad = ctx.createRadialGradient(cx, cy, 8, cx, cy, minDim * 0.46);
              coreGrad.addColorStop(0, `${glowHex}36`);
              coreGrad.addColorStop(0.45, `${secondaryHex}16`);
              coreGrad.addColorStop(1, 'transparent');
              ctx.fillStyle = coreGrad;
              ctx.fillRect(0, 0, w, h);

              // Domain-specific architectural centerpiece geometry
              const baseR = minDim * lerp(0.32, 0.21, easeInOutSine(chargeT));
              ctx.strokeStyle = glowHex;

              if (domain === 'math') {
                // Precision rotating compass circles, golden-ratio inscribed polygon & axes
                ctx.lineWidth = 1.1;
                ctx.globalAlpha = alpha * 0.56;
                ctx.beginPath();
                ctx.arc(cx, cy, baseR, 0, Math.PI * 2);
                ctx.stroke();

                ctx.setLineDash([4, 6]);
                ctx.beginPath();
                ctx.arc(cx, cy, baseR * 0.68, 0, Math.PI * 2);
                ctx.stroke();
                ctx.setLineDash([]);

                // Rotating regular hexagon + axes
                ctx.save();
                ctx.translate(cx, cy);
                ctx.rotate(chargeT * Math.PI * 0.45);
                ctx.strokeStyle = secondaryHex;
                ctx.lineWidth = 1.05;
                ctx.beginPath();
                for (let k = 0; k < 6; k++) {
                  const a = (k * Math.PI) / 3;
                  const px = Math.cos(a) * baseR * 0.86;
                  const py = Math.sin(a) * baseR * 0.86;
                  if (k === 0) ctx.moveTo(px, py);
                  else ctx.lineTo(px, py);
                }
                ctx.closePath();
                ctx.stroke();
                ctx.restore();

                // Clean Cartesian crosshair axes
                ctx.globalAlpha = alpha * 0.34;
                ctx.strokeStyle = glowHex;
                ctx.beginPath();
                ctx.moveTo(cx - baseR * 1.35, cy);
                ctx.lineTo(cx + baseR * 1.35, cy);
                ctx.moveTo(cx, cy - baseR * 1.35);
                ctx.lineTo(cx, cy + baseR * 1.35);
                ctx.stroke();
              } else if (domain === 'science') {
                // Tilted harmonic orbital ellipses & electromagnetic field wave arcs
                for (let ring = 0; ring < 3; ring++) {
                  ctx.save();
                  ctx.translate(cx, cy);
                  ctx.rotate(-0.42 + ring * 0.42 + chargeT * (ring % 2 === 0 ? 0.5 : -0.35));
                  ctx.strokeStyle = ring === 1 ? secondaryHex : glowHex;
                  ctx.globalAlpha = alpha * (0.48 - ring * 0.08);
                  ctx.lineWidth = ring === 0 ? 1.35 : 0.95;
                  ctx.beginPath();
                  ctx.ellipse(0, 0, baseR * (1.15 - ring * 0.14), baseR * (0.44 + ring * 0.08), 0, 0, Math.PI * 2);
                  ctx.stroke();
                  ctx.restore();
                }
                // Central instrument reticle ring
                ctx.globalAlpha = alpha * 0.55;
                ctx.strokeStyle = glowHex;
                ctx.lineWidth = 0.9;
                ctx.setLineDash([2, 6]);
                ctx.beginPath();
                ctx.arc(cx, cy, baseR * 0.92, 0, Math.PI * 2);
                ctx.stroke();
                ctx.setLineDash([]);
              } else if (domain === 'arts') {
                // Sweeping calligraphic silk ribbons & gallery medallion frame
                ctx.globalAlpha = alpha * 0.58;
                for (let arcIdx = 0; arcIdx < 4; arcIdx++) {
                  const spread = (arcIdx - 1.5) * 26;
                  const wave = Math.sin(chargeT * Math.PI * 2 + arcIdx) * 22;
                  ctx.strokeStyle = arcIdx % 2 === 0 ? glowHex : secondaryHex;
                  ctx.lineWidth = arcIdx === 1 || arcIdx === 2 ? 1.3 : 0.85;
                  ctx.beginPath();
                  ctx.moveTo(cx - baseR * 1.5, cy + spread + wave * 0.6);
                  ctx.bezierCurveTo(
                    cx - baseR * 0.5,
                    cy - baseR * 0.55 + spread,
                    cx + baseR * 0.5,
                    cy + baseR * 0.55 + spread,
                    cx + baseR * 1.5,
                    cy + spread - wave * 0.6
                  );
                  ctx.stroke();
                }
                ctx.globalAlpha = alpha * 0.42;
                ctx.strokeStyle = glowHex;
                ctx.lineWidth = 1;
                ctx.beginPath();
                ctx.arc(cx, cy, baseR * 0.85, 0, Math.PI * 2);
                ctx.stroke();
              } else {
                // Classical astrolabe meridian rings & 12-spoke historical sun compass
                ctx.globalAlpha = alpha * 0.56;
                ctx.lineWidth = 1.25;
                ctx.beginPath();
                ctx.arc(cx, cy, baseR, 0, Math.PI * 2);
                ctx.stroke();
                ctx.lineWidth = 0.8;
                ctx.setLineDash([5, 5]);
                ctx.beginPath();
                ctx.arc(cx, cy, baseR * 0.76, 0, Math.PI * 2);
                ctx.stroke();
                ctx.setLineDash([]);

                ctx.save();
                ctx.translate(cx, cy);
                ctx.rotate(chargeT * 0.55);
                for (let k = 0; k < 12; k++) {
                  const a = (k * Math.PI * 2) / 12;
                  ctx.strokeStyle = k % 3 === 0 ? glowHex : secondaryHex;
                  ctx.globalAlpha = alpha * (k % 3 === 0 ? 0.55 : 0.28);
                  ctx.beginPath();
                  ctx.moveTo(Math.cos(a) * baseR * 0.76, Math.sin(a) * baseR * 0.76);
                  ctx.lineTo(Math.cos(a) * baseR * 1.08, Math.sin(a) * baseR * 1.08);
                  ctx.stroke();
                }
                ctx.restore();
              }

              // Floating domain symbols & luminous sparks converging softly
              const converge = easeOutCubic(clamp01((chargeT - 0.28) / 0.72));
              for (const p of particles) {
                p.angle += p.speed * dt;
                const dist = minDim * p.radius * (1.28 - converge * 0.52);
                const px = cx + Math.cos(p.angle) * dist;
                const py = cy + Math.sin(p.angle) * dist * (domain === 'science' ? 0.78 : 0.94);

                if (p.symbol) {
                  ctx.globalAlpha = alpha * p.alpha * (0.45 + 0.55 * Math.sin(elapsed * 2.5 + p.phase));
                  ctx.fillStyle = p.color;
                  ctx.font = `600 ${Math.round(p.size)}px "JetBrains Mono", "Noto Serif SC", serif`;
                  ctx.textAlign = 'center';
                  ctx.textBaseline = 'middle';
                  ctx.fillText(p.symbol, px, py);
                } else {
                  drawFourPointStar(
                    ctx,
                    px,
                    py,
                    p.size * 1.45,
                    p.angle,
                    p.color,
                    alpha * p.alpha * 0.85
                  );
                }
              }

              // Converging SSR card frame silhouette locking in right before arrival
              const frameProg = clamp01((chargeT - 0.42) / 0.58);
              drawConvergingCardFrame(
                ctx,
                w,
                cx,
                cy,
                frameProg,
                glowHex,
                '#fff8e2',
                secondaryHex
              );

              ctx.restore();
            }
          }

          // Phase 3 Arrival settling motes (short, restrained burst -> cleanly stops rAF once done!)
          if (arrivalMotes.length > 0) {
            const drag = Math.exp(-dt * 2.8);
            const nextMotes: ArrivalMote[] = [];
            for (const m of arrivalMotes) {
              m.age += dt;
              if (m.age >= m.maxAge) continue;
              m.vx *= drag;
              m.vy = m.vy * drag + 36 * dt;
              m.x += m.vx * dt;
              m.y += m.vy * dt;
              m.rot += m.rotVel * dt;
              const life = 1 - m.age / m.maxAge;
              drawFourPointStar(ctx, m.x, m.y, m.size, m.rot, m.color, Math.pow(life, 1.4) * 0.82);
              nextMotes.push(m);
            }
            arrivalMotes = nextMotes;
          }
        }
      }

      // Auto-sleep rAF cleanly once triumph is reached & all arrival motes have settled!
      if (firedTriumph && arrivalMotes.length === 0) {
        rafRef.current = 0;
        return;
      }

      rafRef.current = requestAnimationFrame(renderFrame);
    };

    rafRef.current = requestAnimationFrame(renderFrame);

    return () => {
      stopAnim();
      soundEngine.stopCinematicAudio();
    };
  }, [domain, glowHex, normalizedFinish, reducedMotion, runId, secondaryHex, stopAnim, symbols]);

  const isDarkChamber = beat === 'breach' || beat === 'charge';

  return (
    <div
      data-testid="ssr-domain-reveal-stage"
      data-reveal-domain={domain}
      data-reveal-finish={normalizedFinish}
      data-reveal-beat={beat}
      className="relative flex-1 w-full min-h-[calc(100vh-4rem)] overflow-hidden flex flex-col items-center justify-center"
    >
      {/* Domain-themed dark museum chamber backdrop during Breach & Charge */}
      <div
        className="absolute inset-0 pointer-events-none transition-opacity duration-600"
        style={{
          opacity: isDarkChamber ? 1 : 0,
          background: domainMeta.chamberGradient,
        }}
      />

      {/* High-DPI Canvas choreography layer */}
      <canvas
        ref={canvasRef}
        className="absolute inset-0 w-full h-full pointer-events-none z-20"
      />

      {/* Always-available Skip button during active choreography */}
      {beat !== 'triumph' && (
        <UrSkipButton darknessLevel={isDarkChamber ? 0.9 : 0.2} onSkip={finishImmediately} />
      )}

      {/* PHASE 0 & 1: Seamless Physical Extraction + SSR Resonance Breach */}
      {(beat === 'extract' || beat === 'breach') && (
        <div className="relative z-30 flex flex-col items-center justify-center w-full max-w-2xl mx-auto px-4">
          <div
            className="mb-7 px-4 py-1.5 rounded-full text-xs font-semibold border transition-all duration-400"
            style={
              beat === 'breach'
                ? {
                    backgroundColor: 'rgba(18, 16, 12, 0.92)',
                    color: glowHex,
                    borderColor: glowHex,
                    boxShadow: `0 0 22px ${glowHex}44`,
                  }
                : {
                    backgroundColor: '#fbf7ec',
                    color: '#7c5c22',
                    borderColor: '#dfd0ae',
                  }
            }
          >
            {beat === 'breach'
              ? `✦ 殿堂共鸣 · ${domainMeta.label} SSR 苏醒`
              : `正在从「${pack.name}」中抽出 ${totalCards} 位历史人物……`}
          </div>

          <div className="relative flex items-center justify-center min-h-[420px] w-full">
            {beat === 'breach' && (
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-30">
                <div
                  className="ur-surprise-ring w-[184px] h-[184px] rounded-full border-2"
                  style={{
                    borderColor: glowHex,
                    boxShadow: `0 0 28px ${glowHex}66`,
                  }}
                />
              </div>
            )}

            <div
              key={`ssr-slide-${runId}`}
              className={`ur-card-slide-out absolute z-20 w-[230px] h-[330px] sm:w-[258px] sm:h-[370px] rounded-[18px] p-[5px] transition-all duration-400 ${
                beat === 'breach' ? 'scale-[1.025]' : ''
              }`}
              style={{
                background:
                  beat === 'breach'
                    ? `linear-gradient(135deg, #fff8df 0%, ${glowHex} 52%, ${profile?.palette.deep ?? '#2a1f10'} 100%)`
                    : 'linear-gradient(135deg, #f7f1e3 0%, #d4c4a2 50%, #a89675 100%)',
                boxShadow:
                  beat === 'breach'
                    ? `0 0 42px ${glowHex}55, 0 20px 44px rgba(0,0,0,0.6)`
                    : '0 18px 40px rgba(42,32,18,0.32)',
              }}
            >
              <div
                className="relative w-full h-full rounded-[13px] overflow-hidden flex flex-col items-center justify-center p-5 transition-colors duration-400"
                style={{
                  background:
                    beat === 'breach'
                      ? `radial-gradient(circle at 50% 42%, ${profile?.palette.primary ?? '#2c2214'} 0%, #0d1018 76%)`
                      : 'linear-gradient(160deg, #faf5ea 0%, #ebe1cd 100%)',
                }}
              >
                <div
                  className="absolute inset-3 rounded-[9px] border transition-colors duration-400"
                  style={{
                    borderColor: beat === 'breach' ? `${glowHex}b5` : 'rgba(156, 130, 86, 0.38)',
                  }}
                />
                <div
                  className="relative z-10 font-display text-sm sm:text-base tracking-[0.26em] font-bold"
                  style={{ color: beat === 'breach' ? glowHex : '#5e4b2c' }}
                >
                  {beat === 'breach' ? '✦ SSR · 殿堂' : 'HUMANITY'}
                </div>
                {beat === 'breach' && normalizedFinish !== 'standard' && (
                  <span
                    className="relative z-10 mt-2 px-2.5 py-0.5 rounded-full text-[10px] font-mono-archival font-bold tracking-widest border"
                    style={{
                      background: finishMeta.badgeBg,
                      color: finishMeta.badgeText,
                      borderColor: finishMeta.badgeBorder,
                    }}
                  >
                    {finishMeta.en}
                  </span>
                )}
              </div>
            </div>

            <div className="relative z-30 ur-pack-recede pointer-events-none">
              <TactilePack3D pack={pack} size="md" displayOnly hidePeekingEdge />
            </div>
          </div>
        </div>
      )}

      {/* PHASE 2: Domain Charge & Typographic Rarity Reveal */}
      {beat === 'charge' && (
        <div className="relative z-30 flex flex-col items-center justify-center text-center px-6 pointer-events-none">
          <div
            className="ssr-crest-reveal inline-flex items-center gap-2 px-4 py-1 rounded-full border text-[11px] font-mono-archival font-bold uppercase"
            style={{
              backgroundColor: 'rgba(14, 14, 18, 0.72)',
              color: glowHex,
              borderColor: `${glowHex}88`,
              boxShadow: `0 0 24px ${glowHex}33`,
            }}
          >
            <span>SSR · {domainMeta.label}</span>
            {normalizedFinish !== 'standard' && (
              <>
                <span className="opacity-50">|</span>
                <span style={{ color: finishMeta.badgeText }}>{finishMeta.cn}</span>
              </>
            )}
          </div>

          <div
            className="mt-4 font-display text-2xl sm:text-4xl font-bold tracking-[0.18em]"
            style={{
              color: '#fff6de',
              textShadow: `0 0 24px ${glowHex}66`,
            }}
          >
            {themeTitle}
          </div>

          <div
            className="mt-2 font-mono-archival text-[11px] tracking-[0.26em] uppercase"
            style={{ color: secondaryHex }}
          >
            {character.formulaWatermark || character.mottoBanner}
          </div>
        </div>
      )}

      {/* PHASE 3 & 4: Weighted Card Arrival & Quiet Gallery Inspection */}
      {(beat === 'arrive' || beat === 'triumph') && (
        <div className="relative z-30 flex flex-col items-center justify-center w-full max-w-3xl mx-auto px-4 py-5 sm:py-6">
          <div
            className={`relative z-10 text-center mb-4 transition-all duration-600 ${
              headerVisible ? 'opacity-100 translate-y-0' : 'opacity-0 -translate-y-2 pointer-events-none'
            }`}
          >
            <div className="inline-flex flex-wrap items-center justify-center gap-2 px-3.5 py-1 rounded-full bg-[#fbf7eb]/95 border border-[#d6b66f] shadow-xs">
              <span
                className="font-mono-archival text-[10.5px] font-extrabold tracking-[0.2em]"
                style={{ color: profile?.palette.backAccent ?? '#8c5c12' }}
              >
                ✦ SSR · {themeTitle}
              </span>
              <span className="text-[#cfb069]">|</span>
              <span className="text-[10.5px] font-bold text-[#6e5a38]">{finishMeta.cn}</span>
              {isNew && (
                <>
                  <span className="text-[#cfb069]">|</span>
                  <span className="text-[10.5px] font-bold text-[#a34614]">NEW 首次收录</span>
                </>
              )}
            </div>

            <h2 className="mt-2 text-2xl sm:text-[29px] font-bold tracking-[0.06em] text-[#1c1711]">
              {character.name}
              <span
                className="font-editorial italic text-lg sm:text-xl font-normal ml-2"
                style={{ color: profile?.palette.backAccent ?? '#855c18' }}
              >
                {character.englishName}
              </span>
            </h2>

            <p className="mt-1 font-editorial italic text-xs sm:text-[13.5px] tracking-[0.08em] text-[#755e34]">
              {epigraph}
            </p>
          </div>

          <div
            key={`ssr-hero-${character.id}-${normalizedFinish}-${runId}`}
            className={reducedMotion ? 'relative z-10' : 'ssr-weighted-arrive relative z-10'}
          >
            <CharacterCard3D
              character={character}
              finish={normalizedFinish}
              flipped={heroFlipped}
              onFlipChange={setHeroFlipped}
              size="lg"
              reducedMotion={reducedMotion}
              entryGlint={!reducedMotion}
            />
          </div>

          <div
            className={`relative z-10 mt-5 flex flex-col items-center gap-3 transition-all duration-500 ${
              controlsReady ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-3 pointer-events-none'
            }`}
          >
            <p className="text-[11px] text-[#7b6e5c] tracking-[0.04em] text-center">
              拖动倾斜赏玩 {domainMeta.label} 视差纹饰与金属光影，点击或横滑翻转查看五维档案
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
                {heroFlipped ? '翻回正面 · 殿堂闪卡' : '翻看背面 · 五维与档案'}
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
        </div>
      )}
    </div>
  );
};
