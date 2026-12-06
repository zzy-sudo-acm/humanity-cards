import React, { useCallback, useEffect, useRef, useState } from 'react';
import { CharacterCard3D } from '../../components/CharacterCard3D';
import { TactilePack3D } from '../../components/TactilePack3D';
import { soundEngine } from '../../engine/soundEngine';
import { useRevealPresentation } from '../revealPresentationContext';
import type { RevealStageProps } from '../types';
import { UrSkipButton } from './shared/UrCinematicShell';

type ExBeat = 'extract' | 'glitch' | 'triumph';

/**
 * Distinct EX Anomaly Containment-Breach Reveal.
 * Completely independent from UR / Newton reveals (zero apple, prism, or Principia motifs).
 */
export const AnomalyExRevealStage: React.FC<RevealStageProps> = ({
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
  const [beat, setBeat] = useState<ExBeat>(reducedMotion ? 'triumph' : 'extract');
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
      soundEngine.playAnomalyExBreach();
      notifiedRef.current = true;
      onReachedRef.current();
      return () => soundEngine.stopCinematicAudio();
    }

    setBeat('extract');
    soundEngine.playCardExtractSlide();

    const t1 = window.setTimeout(() => {
      setBeat('glitch');
      soundEngine.playAnomalyExBreach();
    }, inSequence ? 520 : 800);

    const t2 = window.setTimeout(() => {
      setBeat('triumph');
      if (!notifiedRef.current) {
        notifiedRef.current = true;
        onReachedRef.current();
      }
    }, inSequence ? 2650 : 2950);

    timersRef.current = [t1, t2];
    return () => {
      clearTimers();
      soundEngine.stopCinematicAudio();
    };
  }, [clearTimers, inSequence, reducedMotion, runId]);

  const isGlitch = beat === 'glitch';

  return (
    <div
      data-testid="anomaly-ex-reveal-stage"
      data-reveal-beat={beat}
      className={
        isGlitch
          ? 'fixed inset-0 z-50 pt-16 light-museum-table overflow-hidden flex flex-col items-center justify-center'
          : 'relative flex-1 w-full min-h-[calc(100vh-4rem)] overflow-hidden flex flex-col items-center justify-center'
      }
    >
      <div
        className="absolute inset-0 pointer-events-none transition-opacity duration-500"
        style={{
          opacity: isGlitch ? 1 : 0,
          background:
            'radial-gradient(ellipse 64% 54% at 50% 48%, rgba(16, 48, 52, 0.94) 0%, rgba(11, 14, 24, 0.98) 64%, #05070d 100%)',
        }}
      />

      {beat !== 'triumph' && (
        <UrSkipButton darknessLevel={isGlitch ? 0.95 : 0.12} onSkip={finishImmediately} />
      )}

      {beat === 'extract' && (
        <div className="relative z-20 flex flex-col items-center justify-center px-4">
          {!inSequence && (
            <div className="mb-7 px-4 py-1.5 rounded-full text-xs font-semibold border bg-[#fbf7ec] text-[#7c5c22] border-[#dfd0ae]">
              正在从「{pack.name}」中抽出 {totalCards} 位历史人物……
            </div>
          )}
          <div className="relative flex items-center justify-center min-h-[420px]">
            <div
              key={`ex-slide-${runId}`}
              className={`${inSequence ? 'seq-card-draw-rise' : 'ur-card-slide-out'} absolute z-20 w-[232px] h-[332px] sm:w-[258px] sm:h-[370px] rounded-[18px] p-[5px]`}
              style={{
                background: 'linear-gradient(135deg, #f7f1e3, #d4c4a2, #a89675)',
              }}
            >
              <div className="w-full h-full rounded-[13px] bg-gradient-to-b from-[#faf5ea] to-[#ebe1cd] flex items-center justify-center">
                <div className="font-display text-base tracking-[0.26em] font-bold text-[#5e4b2c]">
                  HUMANITY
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

      {beat === 'glitch' && (
        <div className="relative z-20 w-full max-w-xl mx-auto px-6 py-8 rounded-2xl border border-[#5df5d8]/45 bg-[#081218]/90 shadow-[0_0_60px_rgba(61,232,201,0.22)] font-mono-archival text-left">
          <div className="flex items-center justify-between text-[11px] text-[#5df5d8] tracking-[0.22em] pb-3 border-b border-[#5df5d8]/25">
            <span>ARCHIVE_ERR // 404_CONTAINMENT_BREACH</span>
            <span className="px-2 py-0.5 rounded bg-[#ff4f8b]/20 text-[#ff88b2] border border-[#ff4f8b]/45">
              EX CLASS
            </span>
          </div>
          <div className="mt-5 space-y-2 text-xs sm:text-sm text-[#c8f5ee]/90 leading-relaxed">
            <div>&gt; UNCATALOGUED SIGNAL DETECTED IN {pack.visual.serialCode}</div>
            <div className="text-[#ff92b8]">&gt; OVERRIDING STANDARD MUSEUM RECORD...</div>
            <div className="text-[#7ffce8]">&gt; RECONSTRUCTING ANOMALY ENTITY: {character.mottoBanner}</div>
          </div>
          <div className="mt-6 h-1.5 w-full rounded-full bg-[#132930] overflow-hidden">
            <div className="h-full bg-gradient-to-r from-[#5df5d8] via-[#ffffff] to-[#ff4f8b] animate-pulse w-full" />
          </div>
        </div>
      )}

      {beat === 'triumph' && (
        <div
          className={`relative z-30 flex flex-col items-center justify-center w-full max-w-3xl mx-auto px-4 ${
            inSequence ? 'pt-11 pb-24 sm:pt-8 sm:pb-24' : 'py-6'
          } ${isExiting && !reducedMotion ? 'tier-exit-ur pointer-events-none' : ''}`}
        >
          <div className="ur-banner-reveal text-center mb-3 sm:mb-4">
            <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-[#e6faf6] border border-[#52c7b3] shadow-xs">
              <span className="font-mono-archival text-[10.5px] font-extrabold tracking-[0.2em] text-[#0d6e60]">
                ✦ EX · 异常收容档案
              </span>
              {isNew && (
                <>
                  <span className="text-[#52c7b3]">|</span>
                  <span className="text-[10.5px] font-bold text-[#c23b68]">NEW 首次捕获</span>
                </>
              )}
            </div>
            <h2 className="mt-1.5 sm:mt-2 text-2xl sm:text-3xl font-bold tracking-[0.06em] text-[#1c1711]">
              {character.name}
              <span className="font-editorial italic text-lg sm:text-xl font-normal text-[#1d7569] ml-2">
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
                {heroFlipped ? '翻回正面 · 异象闪卡' : '翻看背面 · 异常档案'}
              </button>
              <button
                type="button"
                data-testid="btn-view-all-pack-results"
                onClick={onViewAllResults}
                className="px-5 py-2.5 rounded-full bg-[#e6faf6] hover:bg-[#d2f5ee] border border-[#52c7b3] text-[#0c5c50] text-xs sm:text-[13px] font-bold cursor-pointer shadow-xs"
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
