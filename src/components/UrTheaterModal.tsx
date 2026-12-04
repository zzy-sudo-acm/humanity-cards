import React, { useMemo, useState } from 'react';
import { PACKS } from '../config/packs';
import { UR_CHARACTER_ROSTER } from '../data/charactersCatalog';
import type { CharacterCardDefinition } from '../data/charactersSchema';
import { soundEngine } from '../engine/soundEngine';
import { resolveRevealDirector } from '../reveal/revealRegistry';
import { CharacterCard3D } from './CharacterCard3D';

export interface UrTheaterModalProps {
  open: boolean;
  /** Optional character to play immediately in fullscreen cinema mode (e.g. from Collection Vault replay) */
  directPlayCharacter?: CharacterCardDefinition | null;
  reducedMotion: boolean;
  onClose: () => void;
}

/**
 * Museum UR Showcase Theater ("群星放映室") — available in production & GitHub Pages.
 * Lets visitors browse all 18 flagship UR cards, inspect their 3D foil craft,
 * and play/replay any UR figure's exclusive 4-act cinematic reveal on demand.
 */
export const UrTheaterModal: React.FC<UrTheaterModalProps> = ({
  open,
  directPlayCharacter = null,
  reducedMotion,
  onClose,
}) => {
  const [playingCharId, setPlayingCharId] = useState<string | null>(null);
  const [runId, setRunId] = useState(1);
  const [inspectChar, setInspectChar] = useState<CharacterCardDefinition | null>(null);
  const [inspectFlipped, setInspectFlipped] = useState(false);

  const activePlayId = playingCharId ?? directPlayCharacter?.id ?? null;

  const activePlayIndex = useMemo(() => {
    if (!activePlayId) return -1;
    return UR_CHARACTER_ROSTER.findIndex((c) => c.id === activePlayId);
  }, [activePlayId]);

  const activePlayChar =
    activePlayIndex >= 0 ? UR_CHARACTER_ROSTER[activePlayIndex] : directPlayCharacter ?? null;

  const activeDirector = useMemo(
    () => (activePlayChar ? resolveRevealDirector(activePlayChar) : null),
    [activePlayChar]
  );

  if (!open && !directPlayCharacter) return null;

  const closeAll = () => {
    soundEngine.stopCinematicAudio();
    setPlayingCharId(null);
    setInspectChar(null);
    setInspectFlipped(false);
    onClose();
  };

  const playCharacter = (charId: string) => {
    soundEngine.stopCinematicAudio();
    setInspectChar(null);
    setPlayingCharId(charId);
    setRunId((r) => r + 1);
  };

  const stepPlay = (delta: number) => {
    if (UR_CHARACTER_ROSTER.length === 0) return;
    const base = activePlayIndex >= 0 ? activePlayIndex : 0;
    const nextIdx = (base + delta + UR_CHARACTER_ROSTER.length) % UR_CHARACTER_ROSTER.length;
    playCharacter(UR_CHARACTER_ROSTER[nextIdx].id);
  };

  // Fullscreen exclusive UR cinematic playback
  if (activePlayChar && activeDirector) {
    const DirectorComponent = activeDirector.Component;
    return (
      <div
        data-testid="ur-theater-player"
        className="fixed inset-0 z-[70] light-museum-table flex flex-col overflow-hidden"
      >
        <div className="fixed bottom-3 left-3 right-3 sm:bottom-auto sm:top-4 sm:left-4 sm:right-auto z-[80] flex flex-wrap items-center justify-center sm:justify-start gap-1.5 px-3 py-1.5 rounded-2xl sm:rounded-full bg-[#15120e]/85 backdrop-blur-md border border-[#d6b15e]/45 text-[#faf3e0] shadow-lg">
          <span className="font-mono-archival text-[10px] font-bold text-[#f2cb6e] px-1">
            {activePlayIndex >= 0 ? `${activePlayIndex + 1}/${UR_CHARACTER_ROSTER.length}` : 'UR'}
          </span>
          <span className="text-[11px] font-bold">{activePlayChar.name}</span>
          {activePlayChar.urTheme && (
            <span className="hidden md:inline text-[10.5px] text-[#dfcca0]">
              · {activePlayChar.urTheme}
            </span>
          )}
          <span className="text-[#d6b15e]/40">|</span>
          <button
            type="button"
            data-testid="ur-theater-replay"
            onClick={() => playCharacter(activePlayChar.id)}
            className="px-2.5 py-0.5 rounded-full bg-[#f0cb6e] text-[#241704] text-[10.5px] font-extrabold hover:bg-[#fae098] cursor-pointer"
          >
            ↻ 重播
          </button>
          <button
            type="button"
            data-testid="ur-theater-prev"
            onClick={() => stepPlay(-1)}
            className="px-2 py-0.5 rounded-full bg-white/10 hover:bg-white/20 text-[10.5px] font-semibold cursor-pointer"
          >
            ‹ 上一位
          </button>
          <button
            type="button"
            data-testid="ur-theater-next"
            onClick={() => stepPlay(1)}
            className="px-2 py-0.5 rounded-full bg-white/10 hover:bg-white/20 text-[10.5px] font-semibold cursor-pointer"
          >
            下一位 ›
          </button>
          <button
            type="button"
            data-testid="ur-theater-exit"
            onClick={() => {
              soundEngine.stopCinematicAudio();
              if (open) {
                setPlayingCharId(null);
              } else {
                closeAll();
              }
            }}
            className="px-2.5 py-0.5 rounded-full bg-[#9c2c20] hover:bg-[#b83728] text-white text-[10.5px] font-bold cursor-pointer"
          >
            {open ? '返回放映室' : '关闭'}
          </button>
        </div>

        <DirectorComponent
          key={`${activePlayChar.id}-${runId}`}
          character={activePlayChar}
          isNew={false}
          pack={PACKS[0]}
          totalCards={5}
          runId={runId}
          reducedMotion={reducedMotion}
          onReachedTriumph={() => {}}
          onViewAllResults={() => {
            soundEngine.stopCinematicAudio();
            if (open) setPlayingCharId(null);
            else closeAll();
          }}
          onDrawAgain={() => playCharacter(activePlayChar.id)}
        />
      </div>
    );
  }

  // 3D Card inspection inside Theater
  if (inspectChar) {
    return (
      <div
        onClick={() => setInspectChar(null)}
        className="fixed inset-0 z-[65] bg-[#e6dfd0]/88 backdrop-blur-md flex flex-col items-center justify-center p-4"
      >
        <div onClick={(e) => e.stopPropagation()} className="flex flex-col items-center">
          <CharacterCard3D
            character={inspectChar}
            flipped={inspectFlipped}
            onFlipChange={setInspectFlipped}
            size="lg"
            reducedMotion={reducedMotion}
            entryGlint={!reducedMotion}
          />
          <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
            <button
              type="button"
              onClick={() => {
                soundEngine.playCardFlip();
                setInspectFlipped((f) => !f);
              }}
              className="px-5 py-2 rounded-full bg-[#1f1a14] text-[#faf5ea] text-xs font-bold cursor-pointer"
            >
              {inspectFlipped ? '翻回正面 · 闪卡' : '翻看背面 · 五维档案'}
            </button>
            <button
              type="button"
              onClick={() => playCharacter(inspectChar.id)}
              className="px-5 py-2 rounded-full bg-gradient-to-r from-[#f8e6b4] to-[#e8c66e] border border-[#c2912e] text-[#332104] text-xs font-extrabold cursor-pointer"
            >
              ▶ 播放专属出场动画
            </button>
            <button
              type="button"
              onClick={() => setInspectChar(null)}
              className="px-5 py-2 rounded-full bg-[#fbf9f4] border border-[#d6cab2] text-[#42382b] text-xs font-bold cursor-pointer"
            >
              返回列表
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      data-testid="ur-theater-modal"
      onClick={closeAll}
      className="fixed inset-0 z-[60] bg-[#1e1811]/72 backdrop-blur-md flex items-center justify-center p-3 sm:p-5 overflow-hidden"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-5xl max-h-[88vh] rounded-[24px] bg-[#fbf9f4] border border-[#d6c8ad] shadow-[0_32px_90px_rgba(18,12,6,0.42)] flex flex-col overflow-hidden"
      >
        <div className="px-5 sm:px-6 py-4 bg-[#f4efe4] border-b border-[#e2d8c5] flex items-center justify-between gap-3 shrink-0">
          <div>
            <div className="font-mono-archival text-[10px] tracking-[0.22em] uppercase text-[#946b20] font-semibold">
              STARLIGHT CINEMA · 18 FLAGSHIP UR ARCHIVE
            </div>
            <h2 className="text-lg sm:text-xl font-bold text-[#1f1912] mt-0.5">
              群星放映室 · 18 位 UR 专属出场动画与闪卡赏析
            </h2>
          </div>
          <button
            type="button"
            data-testid="ur-theater-close"
            onClick={closeAll}
            className="w-8 h-8 rounded-full bg-[#fbf9f4] hover:bg-[#ebe3d2] border border-[#d9ceb8] text-[#4a4135] font-bold flex items-center justify-center cursor-pointer"
            aria-label="关闭群星放映室"
          >
            ×
          </button>
        </div>

        <div className="p-4 sm:p-5 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {UR_CHARACTER_ROSTER.map((char, idx) => (
            <div
              key={char.id}
              data-testid={`ur-theater-card-${char.id}`}
              className="rounded-2xl bg-[#fbf9f4] border border-[#e3d9c5] hover:border-[#c99b3c] p-3 flex items-center gap-3 shadow-[0_4px_14px_rgba(44,34,18,0.05)] transition-all"
            >
              <img
                src={char.portraitUrl}
                alt={char.name}
                onClick={() => {
                  soundEngine.playClick();
                  setInspectChar(char);
                  setInspectFlipped(false);
                }}
                className="w-16 h-20 rounded-xl object-cover object-top shrink-0 border border-[#d6ba78] cursor-pointer hover:scale-[1.03] transition-transform"
                title="点击 3D 赏玩闪卡"
              />
              <div className="min-w-0 flex-1 flex flex-col justify-between h-20">
                <div>
                  <div className="flex items-center justify-between gap-1">
                    <span className="font-mono-archival text-[9.5px] font-bold text-[#946b20]">
                      #{String(idx + 1).padStart(2, '0')} · {char.urTheme}
                    </span>
                  </div>
                  <div className="text-sm font-bold text-[#1f1912] truncate mt-0.5">
                    {char.name}
                  </div>
                  <div className="font-editorial italic text-[11px] text-[#7a6d58] truncate">
                    {char.englishName}
                  </div>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    data-testid={`ur-theater-play-${char.id}`}
                    onClick={() => playCharacter(char.id)}
                    className="flex-1 py-1 px-2.5 rounded-full bg-gradient-to-r from-[#f8e6b4] to-[#e8c66e] hover:from-[#faeec7] hover:to-[#f0d282] border border-[#c99b3c] text-[#332104] text-[11px] font-extrabold cursor-pointer whitespace-nowrap"
                  >
                    ▶ 放映动画
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playClick();
                      setInspectChar(char);
                      setInspectFlipped(false);
                    }}
                    className="py-1 px-2.5 rounded-full bg-[#1f1a14] hover:bg-[#352b1f] text-[#faf5ea] text-[11px] font-semibold cursor-pointer whitespace-nowrap"
                  >
                    3D卡
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
