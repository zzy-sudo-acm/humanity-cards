import React, { useEffect, useRef } from 'react';
import { CharacterCard3D } from '../../../components/CharacterCard3D';
import { TactilePack3D } from '../../../components/TactilePack3D';
import type { CharacterCardDefinition } from '../../../data/charactersSchema';
import { soundEngine } from '../../../engine/soundEngine';
import type { PackDefinition } from '../../../types/game';
import { useRevealPresentation } from '../../revealPresentationContext';

export function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

export function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

export function easeOutCubic(t: number): number {
  const c = clamp01(t);
  return 1 - Math.pow(1 - c, 3);
}

export function easeInOutSine(t: number): number {
  const c = clamp01(t);
  return -(Math.cos(Math.PI * c) - 1) / 2;
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export function syncHighDpiCanvas(
  canvas: HTMLCanvasElement,
  ctx: CanvasRenderingContext2D
): { w: number; h: number } {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  // Read un-transformed CSS layout dimensions so CameraRig CSS transforms do not
  // trigger synchronous layout reflows or reallocate GPU canvas buffers every frame.
  let layoutW = canvas.clientWidth;
  let layoutH = canvas.clientHeight;
  if (layoutW <= 0 || layoutH <= 0) {
    const rect = canvas.getBoundingClientRect();
    layoutW = rect.width;
    layoutH = rect.height;
  }
  const w = Math.max(320, Math.round(layoutW));
  const h = Math.max(320, Math.round(layoutH));
  const targetW = Math.round(w * dpr);
  const targetH = Math.round(h * dpr);
  if (canvas.width !== targetW || canvas.height !== targetH) {
    canvas.width = targetW;
    canvas.height = targetH;
  }
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  return { w, h };
}

/** Draw subtle converging card frame silhouette in Act 3 climax as motif locks into card geometry */
export function drawConvergingCardFrame(
  ctx: CanvasRenderingContext2D,
  w: number,
  cx: number,
  cy: number,
  progress: number,
  colorA: string,
  colorB: string,
  colorC: string
): void {
  if (progress <= 0.02) return;
  const frameAlpha = smoothstep(0.02, 0.85, progress);
  const cardW = Math.min(340, w * 0.62);
  const cardH = cardW * 1.45;
  const rx = cx - cardW / 2;
  const ry = cy - cardH / 2;

  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const frameGrad = ctx.createLinearGradient(rx, ry, rx + cardW, ry + cardH);
  frameGrad.addColorStop(0, colorA);
  frameGrad.addColorStop(0.5, colorB);
  frameGrad.addColorStop(1, colorC);
  ctx.globalAlpha = frameAlpha * 0.9;
  ctx.strokeStyle = frameGrad;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.roundRect(rx, ry, cardW, cardH, 18);
  ctx.stroke();

  ctx.globalAlpha = frameAlpha * 0.32;
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.roundRect(rx, ry, cardW, cardH, 18);
  ctx.stroke();
  ctx.restore();
}

export interface UrExtractionOverlayProps {
  pack: PackDefinition;
  totalCards: number;
  runId: number;
  isBreached: boolean;
  breachAccentHex: string;
  breachGlowRgba: string;
  breachLabel?: string;
}

/** Reusable Phase 0 seamless physical card extraction & bespoke-colored UR resonance breach */
export const UrExtractionOverlay: React.FC<UrExtractionOverlayProps> = ({
  pack,
  totalCards,
  runId,
  isBreached,
  breachAccentHex,
  breachGlowRgba,
  breachLabel = '✦ 检测到至高群星共鸣 · UR 档案苏醒',
}) => {
  const presentation = useRevealPresentation();
  const inSequence = Boolean(presentation?.inSequence);

  return (
    <div className="relative z-20 flex flex-col items-center justify-center w-full max-w-2xl mx-auto px-4">
      <div
        className={`mb-7 px-4 py-1.5 rounded-full text-xs font-semibold border transition-all duration-500 ${
          inSequence && !isBreached ? 'opacity-0 translate-y-1 pointer-events-none' : 'opacity-100 translate-y-0'
        }`}
        style={
          isBreached
            ? {
                backgroundColor: 'rgba(18, 16, 12, 0.92)',
                color: breachAccentHex,
                borderColor: breachAccentHex,
                boxShadow: `0 0 24px ${breachGlowRgba}`,
              }
            : {
                backgroundColor: '#fbf7ec',
                color: '#7c5c22',
                borderColor: '#dfd0ae',
              }
        }
      >
        {isBreached
          ? breachLabel
          : `正在从「${pack.name}」中抽出 ${totalCards} 位历史人物……`}
      </div>

      <div className="relative flex items-center justify-center min-h-[430px] w-full">
        {isBreached && (
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-30">
            <div
              className="ur-surprise-ring w-[196px] h-[196px] rounded-full border-2"
              style={{
                borderColor: breachAccentHex,
                boxShadow: `0 0 34px ${breachGlowRgba}`,
              }}
            />
          </div>
        )}

        <div
          key={`ur-slide-${runId}`}
          className={`${inSequence ? 'seq-card-draw-rise' : 'ur-card-slide-out'} absolute z-20 w-[230px] h-[330px] sm:w-[258px] sm:h-[370px] rounded-[18px] p-[5px] transition-all duration-500 ${
            isBreached ? 'scale-[1.03]' : ''
          }`}
          style={{
            background: isBreached
              ? `linear-gradient(135deg, #fff9e6 0%, ${breachAccentHex} 50%, #4a3a1a 100%)`
              : 'linear-gradient(135deg, #f7f1e3 0%, #d4c4a2 50%, #a89675 100%)',
            boxShadow: isBreached
              ? `0 0 54px ${breachGlowRgba}, 0 22px 48px rgba(0,0,0,0.65)`
              : '0 18px 40px rgba(42,32,18,0.32)',
          }}
        >
          <div
            className="relative w-full h-full rounded-[13px] overflow-hidden flex flex-col items-center justify-center p-5 transition-colors duration-500"
            style={{
              background: isBreached
                ? 'radial-gradient(circle at 50% 42%, #221c14 0%, #11121a 62%, #07080d 100%)'
                : 'linear-gradient(160deg, #faf5ea 0%, #ebe1cd 100%)',
            }}
          >
            <div
              className="absolute inset-3 rounded-[9px] border transition-colors duration-500"
              style={{
                borderColor: isBreached ? `${breachAccentHex}bb` : 'rgba(156, 130, 86, 0.38)',
              }}
            />
            <svg viewBox="0 0 128 128" className="w-22 h-22 relative z-10">
              <circle
                cx="64"
                cy="64"
                r="44"
                fill="none"
                stroke={isBreached ? breachAccentHex : '#a88c58'}
                strokeWidth="1.5"
                strokeDasharray="4 4"
              />
              <polygon
                points="64,16 72,54 112,64 72,74 64,112 56,74 16,64 56,54"
                fill={isBreached ? `${breachAccentHex}40` : 'rgba(168,140,88,0.16)'}
                stroke={isBreached ? '#fff7df' : '#8c6e38'}
                strokeWidth="1.6"
              />
            </svg>
            <div
              className="relative z-10 mt-4 font-display text-sm sm:text-base tracking-[0.26em] font-bold"
              style={{ color: isBreached ? breachAccentHex : '#5e4b2c' }}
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
  );
};

export interface UrTriumphViewProps {
  character: CharacterCardDefinition;
  isNew: boolean;
  totalCards: number;
  runId: number;
  reducedMotion: boolean;
  headerVisible: boolean;
  controlsReady: boolean;
  heroFlipped: boolean;
  onFlipChange: (flipped: boolean) => void;
  epigraph: string;
  inspectionHint: string;
  themeAccentColor?: string;
  onViewAllResults: () => void;
  onDrawAgain: () => void;
}

/** Reusable weighted Act-4-to-Triumph museum inspection frame with consistent 3D gravitas */
export const UrTriumphView: React.FC<UrTriumphViewProps> = ({
  character,
  isNew,
  totalCards,
  runId,
  reducedMotion,
  headerVisible,
  controlsReady,
  heroFlipped,
  onFlipChange,
  epigraph,
  inspectionHint,
  themeAccentColor = '#876220',
  onViewAllResults,
  onDrawAgain,
}) => {
  const presentation = useRevealPresentation();
  const inSequence = Boolean(presentation?.inSequence);
  const isExiting = inSequence && presentation?.phase === 'exiting';
  const onFlipRef = useRef(onFlipChange);
  onFlipRef.current = onFlipChange;

  useEffect(() => {
    if (!inSequence || !presentation) return;
    presentation.registerFlipBridge({
      flipped: heroFlipped,
      toggle: () => {
        soundEngine.playCardFlip();
        onFlipRef.current(!heroFlipped);
      },
    });
    return () => presentation.registerFlipBridge(null);
  }, [heroFlipped, inSequence, presentation]);

  return (
    <div
      className={`relative z-30 flex flex-col items-center justify-center w-full max-w-3xl mx-auto px-4 ${
        inSequence ? 'pt-11 pb-24 sm:pt-8 sm:pb-24' : 'py-5 sm:py-6'
      } ${isExiting && !reducedMotion ? 'tier-exit-ur pointer-events-none' : ''}`}
    >
      <div
        className={`relative z-10 text-center mb-3 sm:mb-4 transition-all duration-700 ${
          headerVisible ? 'opacity-100 translate-y-0' : 'opacity-0 -translate-y-2 pointer-events-none'
        }`}
      >
        <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-[#fbf7eb]/95 border border-[#cfb069] shadow-xs">
          <span className="font-mono-archival text-[10.5px] font-extrabold tracking-[0.22em] text-[#855708]">
            ✦ UR · {character.urTheme || '至高群星'}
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
          <span
            className="font-editorial italic text-lg sm:text-xl font-normal ml-2"
            style={{ color: themeAccentColor }}
          >
            {character.englishName}
          </span>
          <span className="hidden sm:inline-block font-editorial italic text-base ml-3 pl-3 border-l text-[#947234]/85 border-[#d4c39e]">
            {character.signature}
          </span>
        </h2>

        <p className="mt-1 font-editorial italic text-xs sm:text-[14px] tracking-[0.12em] text-[#755b2c]">
          {epigraph}
        </p>
      </div>

      <div
        key={`ur-hero-${character.id}-${runId}`}
        data-testid={inSequence ? 'current-reveal-card' : undefined}
        data-character-id={inSequence ? character.id : undefined}
        data-character-rarity={inSequence ? character.rarity : undefined}
        className={reducedMotion ? 'relative z-10' : 'newton-weighted-arrive relative z-10'}
      >
        <CharacterCard3D
          character={character}
          flipped={heroFlipped}
          onFlipChange={onFlipChange}
          size="lg"
          reducedMotion={reducedMotion}
          entryGlint={!reducedMotion}
        />
      </div>

      {!inSequence && (
        <div
          className={`relative z-10 mt-5 flex flex-col items-center gap-3 transition-all duration-700 ${
            controlsReady ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-3 pointer-events-none'
          }`}
        >
          <p className="text-[11px] text-[#7b6e5c] tracking-[0.04em] text-center">{inspectionHint}</p>

          <div className="flex flex-wrap items-center justify-center gap-2.5">
            <button
              type="button"
              data-testid="btn-flip-hero-card"
              onClick={() => {
                soundEngine.playCardFlip();
                onFlipChange(!heroFlipped);
              }}
              className="px-5 py-2.5 rounded-full bg-[#1f1a14] hover:bg-[#352b1f] text-[#faf5ea] text-xs sm:text-[13px] font-semibold cursor-pointer shadow-sm transition-colors"
            >
              {heroFlipped ? '翻回正面 · 典藏闪卡' : '翻看背面 · 五维与档案'}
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
  );
};

export const UrSkipButton: React.FC<{
  darknessLevel?: number;
  isDark?: boolean;
  manageSequenceDarkness?: boolean;
  onSkip: () => void;
}> = ({ darknessLevel = 0, isDark, manageSequenceDarkness = true, onSkip }) => {
  const presentation = useRevealPresentation();
  const inSequence = Boolean(presentation?.inSequence);
  const onSkipRef = useRef(onSkip);
  onSkipRef.current = onSkip;
  const darkButton = isDark ?? darknessLevel > 0.65;

  useEffect(() => {
    if (!inSequence || !presentation) return;
    presentation.registerSkipHandler(() => onSkipRef.current());
    return () => {
      presentation.registerSkipHandler(null);
      if (manageSequenceDarkness) {
        presentation.setCinemaDarkness(0);
      }
    };
  }, [inSequence, manageSequenceDarkness, presentation]);

  useEffect(() => {
    if (!inSequence || !presentation || !manageSequenceDarkness) return;
    presentation.setCinemaDarkness(darknessLevel);
  }, [darknessLevel, inSequence, manageSequenceDarkness, presentation]);

  if (inSequence) return null;

  return (
    <button
      type="button"
      data-testid="btn-skip-reveal"
      onClick={onSkip}
      className={`absolute top-4 right-4 sm:top-6 sm:right-6 z-50 px-4 py-1.5 rounded-full backdrop-blur-md text-xs font-semibold tracking-[0.12em] transition-colors cursor-pointer ${
        darkButton
          ? 'bg-white/12 hover:bg-white/22 border border-white/28 text-[#fff7e2]'
          : 'bg-[#1f1a14]/82 hover:bg-[#1f1a14] border border-[#c99b3c]/45 text-[#fff7e2]'
      }`}
    >
      跳过演出 →
    </button>
  );
};

export interface UrRevealStageFrameProps {
  testId: string;
  beat: string;
  cinematicRafActive: boolean;
  darkStage: boolean;
  skipDark: boolean;
  reducedMotion: boolean;
  darknessRef: React.RefObject<HTMLDivElement | null>;
  extraBackdropRef?: React.RefObject<HTMLDivElement | null>;
  extraBackdropBg?: string;
  climaxBloomRef: React.RefObject<HTMLDivElement | null>;
  marginaliaRef: React.RefObject<HTMLDivElement | null>;
  initialDarkBg: string;
  galleryHaloBg: string;
  galleryHaloOpacity?: { active: number; triumph: number };
  climaxBloomBg: string;
  cameraContainerRef: React.RefObject<HTMLDivElement | null>;
  canvasRef: React.RefObject<HTMLCanvasElement | null>;
  character: CharacterCardDefinition;
  isNew: boolean;
  pack: PackDefinition;
  totalCards: number;
  runId: number;
  cardVisible: boolean;
  headerVisible: boolean;
  controlsReady: boolean;
  heroFlipped: boolean;
  onFlipChange: (flipped: boolean) => void;
  onViewAllResults: () => void;
  onDrawAgain: () => void;
  onSkip: () => void;
  extraction: {
    accentHex: string;
    glowRgba: string;
    label?: string;
  };
  marginalia?: React.ReactNode;
  triumph: {
    epigraph: string;
    inspectionHint: string;
    themeAccentColor: string;
  };
  epigraphPhase: 'none' | 'dark' | 'dawn';
  darkSubtitle: {
    testId: string;
    text: string;
    textClassName: string;
  };
  dawnSubtitle: {
    testId: string;
    text: string;
    textClassName: string;
  };
}

/**
 * Shared layout & DOM-ref backdrop frame for all 18 UR reveal stages.
 * Each character stage supplies its own bespoke canvas renderer, gradients,
 * Act-2 archival marginalia SVG/typography, extraction resonance colors, and epigraphs.
 */
export const UrRevealStageFrame: React.FC<UrRevealStageFrameProps> = ({
  testId,
  beat,
  cinematicRafActive,
  darkStage,
  skipDark,
  reducedMotion,
  darknessRef,
  extraBackdropRef,
  extraBackdropBg,
  climaxBloomRef,
  marginaliaRef,
  initialDarkBg,
  galleryHaloBg,
  galleryHaloOpacity = { active: 0.85, triumph: 0.58 },
  climaxBloomBg,
  cameraContainerRef,
  canvasRef,
  character,
  isNew,
  pack,
  totalCards,
  runId,
  cardVisible,
  headerVisible,
  controlsReady,
  heroFlipped,
  onFlipChange,
  onViewAllResults,
  onDrawAgain,
  onSkip,
  extraction,
  marginalia,
  triumph,
  epigraphPhase,
  darkSubtitle,
  dawnSubtitle,
}) => {
  const showSkip = beat !== 'triumph';
  const isBreached = beat !== 'extract';
  const showExtractionCard = beat === 'extract' || beat === 'breach';
  const isFullCinemaDark = (darkStage || beat === 'act4') && beat !== 'triumph';

  return (
    <div
      data-testid={testId}
      data-reveal-beat={beat}
      data-cinematic-raf={cinematicRafActive ? 'true' : 'false'}
      className={
        isFullCinemaDark
          ? 'fixed inset-0 z-50 pt-16 light-museum-table overflow-hidden flex flex-col items-center justify-center'
          : 'relative flex-1 w-full min-h-[calc(100vh-4rem)] overflow-hidden flex flex-col items-center justify-center'
      }
    >
      {/* Continuous dark void -> radial dawn layer (mutated directly via DOM ref at 60fps) */}
      <div
        ref={darknessRef}
        className="absolute inset-0 pointer-events-none"
        style={{ opacity: 0, background: initialDarkBg }}
      />

      {/* Optional character-specific secondary backdrop wash (e.g. Darwin sepia / Plato ideal sky) */}
      {extraBackdropBg && (
        <div
          ref={extraBackdropRef}
          className="absolute inset-0 pointer-events-none"
          style={{ opacity: 0, visibility: 'hidden', background: extraBackdropBg }}
        />
      )}

      {/* Quiet museum gallery halo behind settled card */}
      <div
        className="absolute inset-0 pointer-events-none transition-opacity duration-700"
        style={{
          opacity: cardVisible
            ? beat === 'triumph'
              ? galleryHaloOpacity.triumph
              : galleryHaloOpacity.active
            : 0,
          background: galleryHaloBg,
        }}
      />

      {/* Back-stage climax bloom (strictly behind card so portrait & bezel stay crisp) */}
      <div
        ref={climaxBloomRef}
        className="absolute inset-0 pointer-events-none z-10"
        style={{ opacity: 0, visibility: 'hidden', background: climaxBloomBg }}
      />

      {/* Camera-controlled cinematic stage */}
      <div
        ref={cameraContainerRef}
        className="relative z-20 flex-1 w-full flex flex-col items-center justify-center will-change-transform"
      >
        <canvas
          ref={canvasRef}
          className="absolute inset-0 w-full h-full pointer-events-none z-10"
        />

        {showExtractionCard && !reducedMotion && (
          <UrExtractionOverlay
            pack={pack}
            totalCards={totalCards}
            runId={runId}
            isBreached={isBreached}
            breachAccentHex={extraction.accentHex}
            breachGlowRgba={extraction.glowRgba}
            breachLabel={extraction.label}
          />
        )}

        {marginalia && (
          <div
            ref={marginaliaRef}
            className="absolute inset-0 pointer-events-none z-20 flex items-center justify-center"
            style={{ opacity: 0, visibility: 'hidden' }}
            aria-hidden="true"
          >
            {marginalia}
          </div>
        )}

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
            onFlipChange={onFlipChange}
            epigraph={triumph.epigraph}
            inspectionHint={triumph.inspectionHint}
            themeAccentColor={triumph.themeAccentColor}
            onViewAllResults={onViewAllResults}
            onDrawAgain={onDrawAgain}
          />
        )}
      </div>

      {/* Editorial subtitle layer (Acts 1-2 darkness & Act 4 dawn lead-in) */}
      {epigraphPhase === 'dark' && !cardVisible && (
        <div
          data-testid={darkSubtitle.testId}
          className="absolute bottom-12 sm:bottom-16 inset-x-4 z-30 flex flex-col items-center text-center pointer-events-none"
        >
          <p className={darkSubtitle.textClassName}>{darkSubtitle.text}</p>
        </div>
      )}

      {epigraphPhase === 'dawn' && !headerVisible && (
        <div
          data-testid={dawnSubtitle.testId}
          className="absolute bottom-12 sm:bottom-16 inset-x-4 z-30 flex flex-col items-center text-center pointer-events-none"
        >
          <p className={dawnSubtitle.textClassName}>{dawnSubtitle.text}</p>
        </div>
      )}

      {showSkip && (
        <UrSkipButton isDark={skipDark} manageSequenceDarkness={false} onSkip={onSkip} />
      )}
    </div>
  );
};
