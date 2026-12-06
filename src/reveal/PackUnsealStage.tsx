import React, { useEffect, useRef } from 'react';
import { TactilePack3D } from '../components/TactilePack3D';
import { soundEngine } from '../engine/soundEngine';
import type { PackDefinition } from '../types/game';

export interface PackUnsealStageProps {
  pack: PackDefinition;
  totalCards: number;
  runId: number;
  onComplete: () => void;
}

/**
 * Phase 0 — Single crisp, neutral Pack Unseal transition (~0.76s).
 * The freshly torn booster glides gracefully downward off the gallery table while a poised
 * stacked archive deck emerges once, handing off cleanly to Card 1 without spoiling rarity
 * or repeating booster extraction on subsequent cards.
 */
export const PackUnsealStage: React.FC<PackUnsealStageProps> = ({
  pack,
  totalCards,
  runId,
  onComplete,
}) => {
  const doneRef = useRef(false);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  const finishOnce = () => {
    if (doneRef.current) return;
    doneRef.current = true;
    onCompleteRef.current();
  };

  useEffect(() => {
    doneRef.current = false;
    soundEngine.playCardExtractSlide();
    // Safety fallback in case tab visibility suspends CSS onAnimationEnd
    const safetyTimer = window.setTimeout(finishOnce, 860);
    return () => {
      window.clearTimeout(safetyTimer);
      soundEngine.stopCinematicAudio();
    };
  }, [runId]);

  const stackLayers = Math.min(4, Math.max(1, totalCards - 1));

  return (
    <div
      data-testid="pack-unseal-stage"
      className="relative flex-1 w-full min-h-[calc(100vh-4rem)] overflow-hidden flex flex-col items-center justify-center px-4 select-none"
    >
      {/* Subtle neutral warm-ivory breath of light (never reveals rarity) */}
      <div
        aria-hidden="true"
        className="pack-unseal-light-breath absolute inset-0 pointer-events-none"
      />

      <div className="relative flex items-center justify-center min-h-[420px] w-full max-w-xl">
        {/* Stacked archival deck rising quietly from the torn pack mouth */}
        <div
          key={`unseal-deck-${runId}`}
          className="pack-unseal-deck-rise relative z-20 w-[228px] h-[328px] sm:w-[254px] sm:h-[364px]"
        >
          {Array.from({ length: stackLayers }).map((_, idx) => {
            const offset = (stackLayers - idx) * 3;
            return (
              <div
                key={idx}
                aria-hidden="true"
                className="absolute inset-0 rounded-[18px] border border-[#cfc0a2]/70"
                style={{
                  transform: `translate(${offset}px, ${offset}px)`,
                  background: 'linear-gradient(150deg, #ede4d1 0%, #d8cab0 100%)',
                  opacity: 0.72 - idx * 0.12,
                }}
              />
            );
          })}

          {/* Top archival card back */}
          <div
            className="relative w-full h-full rounded-[18px] p-[5px] shadow-[0_20px_44px_rgba(42,32,18,0.28)]"
            style={{
              background: 'linear-gradient(135deg, #f8f2e4 0%, #d5c5a3 50%, #a99776 100%)',
            }}
          >
            <div className="relative w-full h-full rounded-[13px] overflow-hidden bg-gradient-to-b from-[#faf6ec] to-[#ebe1cc] flex flex-col items-center justify-center p-5">
              <div className="absolute inset-3 rounded-[9px] border border-[#a88d59]/35" />
              <svg viewBox="0 0 128 128" className="w-20 h-20 relative z-10 opacity-90" aria-hidden="true">
                <circle
                  cx="64"
                  cy="64"
                  r="42"
                  fill="none"
                  stroke="#a88c58"
                  strokeWidth="1.25"
                  strokeDasharray="3.5 4.5"
                />
                <polygon
                  points="64,20 71,55 108,64 71,73 64,108 57,73 20,64 57,55"
                  fill="rgba(168,140,88,0.14)"
                  stroke="#8c6e38"
                  strokeWidth="1.4"
                />
              </svg>
              <div className="relative z-10 mt-3.5 font-display text-sm tracking-[0.26em] font-bold text-[#5e4b2c]">
                HUMANITY
              </div>
              <div className="relative z-10 mt-1 font-mono-archival text-[10px] tracking-[0.18em] text-[#8a7652]">
                {totalCards} {totalCards === 1 ? 'ARCHIVE CARD' : 'ARCHIVE CARDS'}
              </div>
            </div>
          </div>
        </div>

        {/* Torn pack receding smoothly off the bottom edge */}
        <div
          key={`unseal-pack-${runId}`}
          className="pack-unseal-pack-recede absolute z-30 pointer-events-none"
          onAnimationEnd={(event) => {
            if (event.animationName === 'packUnsealRecede') finishOnce();
          }}
        >
          <TactilePack3D pack={pack} size="md" displayOnly hidePeekingEdge />
        </div>
      </div>
    </div>
  );
};
