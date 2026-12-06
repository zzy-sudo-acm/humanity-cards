import React, { useCallback, useEffect, useRef, useState } from 'react';
import { CharacterCard3D } from '../../components/CharacterCard3D';
import { TactilePack3D } from '../../components/TactilePack3D';
import { soundEngine } from '../../engine/soundEngine';
import { useRevealPresentation } from '../revealPresentationContext';
import type { RevealStageProps } from '../types';
import { UrSkipButton } from './shared/UrCinematicShell';

type GenericUrBeat = 'extract' | 'breach' | 'ascend' | 'triumph';

/**
 * Clean, dignified Generic UR Reveal for UR figures without an exclusive director yet
 * (e.g., Einstein, da Vinci, and future UR additions).
 * Intentionally contains ZERO Newton-specific imagery (no apple, no prism, no Principia).
 */
export const GenericUrRevealStage: React.FC<RevealStageProps> = ({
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
  const [beat, setBeat] = useState<GenericUrBeat>(reducedMotion ? 'triumph' : 'extract');
  const [heroFlipped, setHeroFlipped] = useState(false);
  const presentation = useRevealPresentation();
  const inSequence = Boolean(presentation?.inSequence);
  const isExiting = inSequence && presentation?.phase === 'exiting';
  const timersRef = useRef<number[]>([]);
  const notifiedRef = useRef(false);
  const onReachedRef = useRef(onReachedTriumph);
  onReachedRef.current = onReachedTriumph;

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

  const clearTimers = useCallback(() => {
    for (const id of timersRef.current) window.clearTimeout(id);
    timersRef.current = [];
  }, []);

  const finishImmediately = useCallback(() => {
    clearTimers();
    soundEngine.stopCinematicAudio();
    setBeat('triumph');
    if (!notifiedRef.current) {
      notifiedRef.current = true;
      onReachedRef.current();
    }
  }, [clearTimers]);

  useEffect(() => {
    notifiedRef.current = false;
    setHeroFlipped(false);

    if (reducedMotion) {
      setBeat('triumph');
      soundEngine.playGenericUrReveal();
      notifiedRef.current = true;
      onReachedRef.current();
      return () => soundEngine.stopCinematicAudio();
    }

    setBeat('extract');
    soundEngine.playCardExtractSlide();

    const t1 = window.setTimeout(() => {
      setBeat('breach');
      soundEngine.playNewtonUrBreach();
    }, inSequence ? 560 : 820);

    const t2 = window.setTimeout(() => {
      setBeat('ascend');
      soundEngine.playGenericUrReveal();
    }, inSequence ? 1360 : 1650);

    const t3 = window.setTimeout(() => {
      setBeat('triumph');
      if (!notifiedRef.current) {
        notifiedRef.current = true;
        onReachedRef.current();
      }
    }, inSequence ? 3150 : 3450);

    timersRef.current = [t1, t2, t3];
    return () => {
      clearTimers();
      soundEngine.stopCinematicAudio();
    };
  }, [clearTimers, inSequence, reducedMotion, runId]);

  const isDark = beat === 'breach' || beat === 'ascend';

  return (
    <div
      data-testid="generic-ur-reveal-stage"
      data-reveal-beat={beat}
      className={
        isDark
          ? 'fixed inset-0 z-50 pt-16 light-museum-table overflow-hidden flex flex-col items-center justify-center'
          : 'relative flex-1 w-full min-h-[calc(100vh-4rem)] overflow-hidden flex flex-col items-center justify-center'
      }
    >
      <div
        className="absolute inset-0 pointer-events-none transition-opacity duration-700"
        style={{
          opacity: isDark ? 1 : 0,
          background:
            'radial-gradient(ellipse 68% 58% at 50% 48%, rgba(44, 34, 18, 0.94) 0%, rgba(12, 13, 22, 0.98) 60%, #05060b 100%)',
        }}
      />

      {beat !== 'triumph' && (
        <UrSkipButton darknessLevel={isDark ? 0.95 : 0.12} onSkip={finishImmediately} />
      )}

      {(beat === 'extract' || beat === 'breach') && (
        <div className="relative z-20 flex flex-col items-center justify-center px-4">
          <div
            className={`mb-7 px-4 py-1.5 rounded-full text-xs font-semibold border transition-all duration-400 ${
              inSequence && beat !== 'breach' ? 'opacity-0 translate-y-1 pointer-events-none' : 'opacity-100 translate-y-0'
            } ${
              beat === 'breach'
                ? 'bg-[#211809]/90 text-[#ffe6a3] border-[#e6be5c]'
                : 'bg-[#fbf7ec] text-[#7c5c22] border-[#dfd0ae]'
            }`}
          >
            {beat === 'breach'
              ? '✦ 群星共鸣 · UR 传奇档案开启'
              : `正在从「${pack.name}」中抽出 ${totalCards} 位历史人物……`}
          </div>
          <div className="relative flex items-center justify-center min-h-[420px]">
            <div
              key={`gur-slide-${runId}`}
              className={`${inSequence ? 'seq-card-draw-rise' : 'ur-card-slide-out'} absolute z-20 w-[232px] h-[332px] sm:w-[258px] sm:h-[370px] rounded-[18px] p-[5px]`}
              style={{
                background:
                  beat === 'breach'
                    ? 'linear-gradient(135deg, #fff5d0, #e3b448, #9c6a16)'
                    : 'linear-gradient(135deg, #f7f1e3, #d4c4a2, #a89675)',
              }}
            >
              <div
                className="w-full h-full rounded-[13px] flex flex-col items-center justify-center p-5"
                style={{
                  background:
                    beat === 'breach'
                      ? 'radial-gradient(circle at 50% 42%, #291e0c, #0e101c)'
                      : 'linear-gradient(160deg, #faf5ea, #ebe1cd)',
                }}
              >
                <div
                  className="font-display text-base tracking-[0.26em] font-bold"
                  style={{ color: beat === 'breach' ? '#ffefc0' : '#5e4b2c' }}
                >
                  {beat === 'breach' ? '✦ ULTRA RARE' : 'HUMANITY'}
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

      {beat === 'ascend' && (
        <div className="relative z-20 flex flex-col items-center justify-center text-center px-6">
          <svg viewBox="0 0 360 360" className="w-[260px] sm:w-[320px] h-[260px] sm:h-[320px] opacity-90">
            <g className="ur-astrolabe-cw" style={{ transformOrigin: '180px 180px' }}>
              <circle cx="180" cy="180" r="154" fill="none" stroke="#e8c673" strokeWidth="1.2" strokeDasharray="6 6" strokeOpacity="0.7" />
              <circle cx="180" cy="180" r="118" fill="none" stroke="#f5dfa2" strokeWidth="0.9" strokeOpacity="0.45" />
            </g>
            <g className="ur-astrolabe-ccw" style={{ transformOrigin: '180px 180px' }}>
              <ellipse cx="180" cy="180" rx="142" ry="52" fill="none" stroke="#f5d584" strokeWidth="1.1" transform="rotate(-28 180 180)" strokeOpacity="0.6" />
              <ellipse cx="180" cy="180" rx="142" ry="52" fill="none" stroke="#fff0c6" strokeWidth="1" transform="rotate(28 180 180)" strokeOpacity="0.45" />
            </g>
            <polygon points="180,126 190,170 234,180 190,190 180,234 170,190 126,180 170,170" fill="rgba(255, 232, 160, 0.25)" stroke="#fff3c8" strokeWidth="1.5" />
          </svg>
          <div className="mt-4 font-mono-archival text-xs tracking-[0.32em] text-[#f3d485] uppercase">
            {character.mottoBanner}
          </div>
          <p className="mt-2 font-editorial italic text-base sm:text-lg text-[#fff1cb]/90 max-w-lg">
            “{character.quote}”
          </p>
        </div>
      )}

      {beat === 'triumph' && (
        <div
          className={`relative z-30 flex flex-col items-center justify-center w-full max-w-3xl mx-auto px-4 ${
            inSequence ? 'pt-11 pb-24 sm:pt-8 sm:pb-24' : 'py-6'
          } ${isExiting && !reducedMotion ? 'tier-exit-ur pointer-events-none' : ''}`}
        >
          <div className="ur-banner-reveal text-center mb-3 sm:mb-4">
            <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-[#fbf7eb] border border-[#cfb069] shadow-xs">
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
            <h2 className="mt-1.5 sm:mt-2 text-2xl sm:text-3xl font-bold tracking-[0.06em] text-[#1c1711]">
              {character.name}
              <span className="font-editorial italic text-lg sm:text-xl font-normal text-[#876220] ml-2">
                {character.englishName}
              </span>
            </h2>
          </div>

          <div
            data-testid={inSequence ? 'current-reveal-card' : undefined}
            data-character-id={inSequence ? character.id : undefined}
            data-character-rarity={inSequence ? character.rarity : undefined}
            className={reducedMotion ? '' : 'newton-weighted-arrive'}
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

          {!inSequence && (
            <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
              <button
                type="button"
                onClick={() => {
                  soundEngine.playCardFlip();
                  setHeroFlipped((f) => !f);
                }}
                className="px-5 py-2.5 rounded-full bg-[#1f1a14] hover:bg-[#352b1f] text-[#faf5ea] text-xs sm:text-[13px] font-semibold cursor-pointer shadow-sm"
              >
                {heroFlipped ? '翻回正面 · 鎏金闪卡' : '翻看背面 · 五维与天赋'}
              </button>
              <button
                type="button"
                data-testid="btn-view-all-pack-results"
                onClick={onViewAllResults}
                className="px-5 py-2.5 rounded-full bg-gradient-to-r from-[#f8e7b8] to-[#ebd088] border border-[#c99b3c] text-[#3d2906] text-xs sm:text-[13px] font-bold cursor-pointer shadow-xs"
              >
                查看本包全部 {totalCards} 张卡牌 →
              </button>
              <button
                type="button"
                onClick={onDrawAgain}
                className="px-5 py-2.5 rounded-full bg-[#fbf9f4] hover:bg-[#f0e9da] border border-[#d6cab2] text-[#42382b] text-xs sm:text-[13px] font-semibold cursor-pointer"
              >
                再拆一包
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
