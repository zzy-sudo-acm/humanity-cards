import React, { useMemo, useState } from 'react';
import {
  SSR_FINISH_LABELS,
  getSsrVisualProfile,
  SSR_DOMAIN_META,
  type SsrDomainTemplate,
} from '../cards/ssr/ssrVisualProfiles';
import { PACKS } from '../config/packs';
import { SSR_CHARACTER_ROSTER, UR_CHARACTER_ROSTER } from '../data/charactersCatalog';
import type { CharacterCardDefinition } from '../data/charactersSchema';
import { soundEngine } from '../engine/soundEngine';
import { resolveRevealDirector } from '../reveal/revealRegistry';
import { useRevealDirector } from '../reveal/useRevealDirector';
import type { CardFinish } from '../types/game';
import { CharacterCard3D } from './deferredCards';

export interface UrTheaterModalProps {
  open: boolean;
  /** Optional character to play immediately in fullscreen cinema mode (e.g. from Collection Vault replay) */
  directPlayCharacter?: CharacterCardDefinition | null;
  /** Optional finish for direct SSR replay */
  directPlayFinish?: CardFinish;
  reducedMotion: boolean;
  onClose: () => void;
}

type TheaterTab = 'UR' | 'SSR';
type SsrFinishChoice = 'standard' | 'holo' | 'gilded';

/**
 * Museum Starlight Cinema ("群星放映室") — available in both DEV and GitHub Pages builds.
 * Lets visitors browse all 18 flagship UR cards AND all 35 SSR Hall-of-Fame cards
 * (with Standard / Holo / 24K Gilded finish preview), inspect 3D foil craft, and play reveals on demand.
 */
export const UrTheaterModal: React.FC<UrTheaterModalProps> = ({
  open,
  directPlayCharacter = null,
  directPlayFinish = 'standard',
  reducedMotion,
  onClose,
}) => {
  const [theaterTab, setTheaterTab] = useState<TheaterTab>('UR');
  const [ssrDomainFilter, setSsrDomainFilter] = useState<'all' | SsrDomainTemplate>('all');
  const [ssrFinish, setSsrFinish] = useState<SsrFinishChoice>('holo');
  const [playingChar, setPlayingChar] = useState<CharacterCardDefinition | null>(null);
  const [playingFinish, setPlayingFinish] = useState<CardFinish>('standard');
  const [runId, setRunId] = useState(1);
  const [inspectChar, setInspectChar] = useState<CharacterCardDefinition | null>(null);
  const [inspectFlipped, setInspectFlipped] = useState(false);

  const visibleRoster = useMemo(() => {
    if (theaterTab === 'UR') return UR_CHARACTER_ROSTER;
    if (ssrDomainFilter === 'all') return SSR_CHARACTER_ROSTER;
    return SSR_CHARACTER_ROSTER.filter((c) => c.domain === ssrDomainFilter);
  }, [ssrDomainFilter, theaterTab]);

  const activePlayChar = playingChar ?? directPlayCharacter ?? null;
  const activePlayFinish: CardFinish = playingChar ? playingFinish : directPlayFinish;

  const activePlayPool = useMemo(() => {
    if (!activePlayChar) return UR_CHARACTER_ROSTER;
    return activePlayChar.rarity === 'SSR' ? SSR_CHARACTER_ROSTER : UR_CHARACTER_ROSTER;
  }, [activePlayChar]);

  const activePlayIndex = useMemo(() => {
    if (!activePlayChar) return -1;
    return activePlayPool.findIndex((c) => c.id === activePlayChar.id);
  }, [activePlayChar, activePlayPool]);

  const activeDirector = useMemo(
    () => (activePlayChar ? resolveRevealDirector(activePlayChar) : null),
    [activePlayChar]
  );

  const DirectorComponent = useRevealDirector(activeDirector);

  if (!open && !directPlayCharacter) return null;

  const closeAll = () => {
    soundEngine.stopCinematicAudio();
    setPlayingChar(null);
    setInspectChar(null);
    setInspectFlipped(false);
    onClose();
  };

  const playCharacter = (char: CharacterCardDefinition, finishOverride?: CardFinish) => {
    soundEngine.stopCinematicAudio();
    setInspectChar(null);
    setPlayingChar(char);
    setPlayingFinish(finishOverride ?? (char.rarity === 'SSR' ? ssrFinish : 'standard'));
    setRunId((r) => r + 1);
  };

  const stepPlay = (delta: number) => {
    if (activePlayPool.length === 0) return;
    const base = activePlayIndex >= 0 ? activePlayIndex : 0;
    const nextIdx = (base + delta + activePlayPool.length) % activePlayPool.length;
    playCharacter(activePlayPool[nextIdx]);
  };

  // Fullscreen exclusive UR / SSR domain cinematic playback
  if (activePlayChar && activeDirector) {
    const ssrProf = activePlayChar.rarity === 'SSR' ? getSsrVisualProfile(activePlayChar) : null;
    return (
      <div
        data-testid="ur-theater-player"
        className="fixed inset-0 z-[70] light-museum-table flex flex-col overflow-hidden"
      >
        <div className="fixed bottom-3 left-3 right-3 sm:bottom-auto sm:top-4 sm:left-4 sm:right-auto z-[80] flex flex-wrap items-center justify-center sm:justify-start gap-1.5 px-3 py-1.5 rounded-2xl sm:rounded-full bg-[#15120e]/85 backdrop-blur-md border border-[#d6b15e]/45 text-[#faf3e0] shadow-lg">
          <span className="font-mono-archival text-[10px] font-bold text-[#f2cb6e] px-1">
            {activePlayIndex >= 0
              ? `${activePlayChar.rarity} ${activePlayIndex + 1}/${activePlayPool.length}`
              : activePlayChar.rarity}
          </span>
          <span className="text-[11px] font-bold">{activePlayChar.name}</span>
          {(activePlayChar.urTheme || ssrProf?.themeTitle) && (
            <span className="hidden md:inline text-[10.5px] text-[#dfcca0]">
              · {activePlayChar.urTheme || ssrProf?.themeTitle}
            </span>
          )}
          {activePlayChar.rarity === 'SSR' && (
            <>
              <span className="text-[#d6b15e]/40">|</span>
              {(['standard', 'holo', 'gilded'] as const).map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => {
                    setSsrFinish(f);
                    playCharacter(activePlayChar, f);
                  }}
                  className={`px-2 py-0.5 rounded-full text-[10px] font-bold cursor-pointer ${
                    activePlayFinish === f
                      ? 'bg-[#e8c266] text-[#221504]'
                      : 'bg-white/10 text-[#ebe0c8] hover:bg-white/20'
                  }`}
                >
                  {SSR_FINISH_LABELS[f].shortCn}
                </button>
              ))}
            </>
          )}
          <span className="text-[#d6b15e]/40">|</span>
          <button
            type="button"
            data-testid="ur-theater-replay"
            onClick={() => playCharacter(activePlayChar, activePlayFinish)}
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
                setPlayingChar(null);
              } else {
                closeAll();
              }
            }}
            className="px-2.5 py-0.5 rounded-full bg-[#9c2c20] hover:bg-[#b83728] text-white text-[10.5px] font-bold cursor-pointer"
          >
            {open ? '返回放映室' : '关闭'}
          </button>
        </div>

        {DirectorComponent ? (
          <DirectorComponent
            key={`${activePlayChar.id}-${activePlayFinish}-${runId}`}
            character={activePlayChar}
            finish={activePlayFinish}
            isNew={false}
            pack={PACKS[0]}
            totalCards={5}
            runId={runId}
            reducedMotion={reducedMotion}
            onReachedTriumph={() => {}}
            onViewAllResults={() => {
              soundEngine.stopCinematicAudio();
              if (open) setPlayingChar(null);
              else closeAll();
            }}
            onDrawAgain={() => playCharacter(activePlayChar, activePlayFinish)}
          />
        ) : (
          <p role="status" className="m-auto px-5 text-center text-sm text-[#6d6253]">
            {DirectorComponent === null ? '演出暂时无法加载，请返回后重试。' : '正在加载演出…'}
          </p>
        )}
      </div>
    );
  }

  // 3D Card inspection inside Theater
  if (inspectChar) {
    const inspectFinish: CardFinish = inspectChar.rarity === 'SSR' ? ssrFinish : 'standard';
    return (
      <div
        onClick={() => setInspectChar(null)}
        className="fixed inset-0 z-[65] bg-[#e6dfd0]/88 backdrop-blur-md flex flex-col items-center justify-center p-4"
      >
        <div onClick={(e) => e.stopPropagation()} className="flex flex-col items-center">
          <CharacterCard3D
            key={`${inspectChar.id}-${inspectFinish}`}
            character={inspectChar}
            finish={inspectFinish}
            flipped={inspectFlipped}
            onFlipChange={setInspectFlipped}
            size="lg"
            reducedMotion={reducedMotion}
            entryGlint={!reducedMotion}
          />
          {inspectChar.rarity === 'SSR' && (
            <div className="mt-4 flex flex-wrap items-center justify-center gap-1.5">
              {(['standard', 'holo', 'gilded'] as const).map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => {
                    soundEngine.playClick();
                    setSsrFinish(f);
                  }}
                  className={`px-3.5 py-1 rounded-full text-xs font-bold border cursor-pointer transition-all ${
                    ssrFinish === f
                      ? 'bg-[#1f1a14] text-[#ffefc2] border-[#c99b3c]'
                      : 'bg-[#fbf9f4] text-[#4d4234] border-[#d6cab2] hover:border-[#b58b35]'
                  }`}
                >
                  {SSR_FINISH_LABELS[f].cn}
                </button>
              ))}
            </div>
          )}
          <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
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
              onClick={() => playCharacter(inspectChar, inspectFinish)}
              className="px-5 py-2 rounded-full bg-gradient-to-r from-[#f8e6b4] to-[#e8c66e] border border-[#c2912e] text-[#332104] text-xs font-extrabold cursor-pointer"
            >
              {inspectChar.rarity === 'SSR' ? '▶ 播放 SSR 出场动画' : '▶ 播放专属出场动画'}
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
        <div className="px-5 sm:px-6 py-4 bg-[#f4efe4] border-b border-[#e2d8c5] flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div>
            <div className="font-mono-archival text-[10px] tracking-[0.22em] uppercase text-[#946b20] font-semibold">
              STARLIGHT CINEMA · 18 UR & 35 SSR ARCHIVE
            </div>
            <h2 className="text-lg sm:text-xl font-bold text-[#1f1912] mt-0.5">
              群星放映室 · UR 旗舰与 SSR 殿堂赏析
            </h2>
          </div>

          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1 bg-[#ebe3d3] p-1 rounded-full border border-[#d9cdb6]">
              <button
                type="button"
                data-testid="theater-tab-UR"
                onClick={() => {
                  soundEngine.playClick();
                  setTheaterTab('UR');
                }}
                className={`px-3 py-1 rounded-full text-xs font-bold cursor-pointer transition-colors ${
                  theaterTab === 'UR' ? 'bg-[#1f1a14] text-[#ffefc2]' : 'text-[#5e5446]'
                }`}
              >
                UR 旗舰 ({UR_CHARACTER_ROSTER.length})
              </button>
              <button
                type="button"
                data-testid="theater-tab-SSR"
                onClick={() => {
                  soundEngine.playClick();
                  setTheaterTab('SSR');
                }}
                className={`px-3 py-1 rounded-full text-xs font-bold cursor-pointer transition-colors ${
                  theaterTab === 'SSR' ? 'bg-[#1f1a14] text-[#ffefc2]' : 'text-[#5e5446]'
                }`}
              >
                SSR 殿堂 ({SSR_CHARACTER_ROSTER.length})
              </button>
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
        </div>

        {/* SSR Domain & Finish Filter Bar */}
        {theaterTab === 'SSR' && (
          <div className="px-5 sm:px-6 py-2.5 bg-[#faf7f0] border-b border-[#e8dfd0] flex flex-wrap items-center justify-between gap-2 shrink-0">
            <div className="flex flex-wrap items-center gap-1.5">
              {(['all', 'math', 'science', 'arts', 'history'] as const).map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => setSsrDomainFilter(d)}
                  className={`px-2.5 py-1 rounded-full text-xs font-semibold border cursor-pointer ${
                    ssrDomainFilter === d
                      ? 'bg-[#211c15] text-[#faf5ea] border-[#211c15]'
                      : 'bg-[#fbf9f4] text-[#5e5446] border-[#dcd1bc] hover:border-[#b58b35]'
                  }`}
                >
                  {d === 'all' ? '全部领域 (35)' : SSR_DOMAIN_META[d].label}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-1.5">
              <span className="text-[11px] text-[#7a6d58] font-semibold">默认材质：</span>
              {(['standard', 'holo', 'gilded'] as const).map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setSsrFinish(f)}
                  className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border cursor-pointer ${
                    ssrFinish === f
                      ? 'bg-[#8c5e12] text-white border-[#8c5e12]'
                      : 'bg-[#fbf9f4] text-[#5c5142] border-[#d6cab2]'
                  }`}
                >
                  {SSR_FINISH_LABELS[f].cn}
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="p-4 sm:p-5 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {visibleRoster.map((char, idx) => {
            const ssrProf = char.rarity === 'SSR' ? getSsrVisualProfile(char) : null;
            return (
              <div
                key={char.id}
                data-testid={`ur-theater-card-${char.id}`}
                className="rounded-2xl bg-[#fbf9f4] border border-[#e3d9c5] hover:border-[#c99b3c] p-3 flex items-center gap-3 shadow-[0_4px_14px_rgba(44,34,18,0.05)] transition-all"
              >
                <img
                  loading="lazy"
                  decoding="async"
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
                      <span className="font-mono-archival text-[9.5px] font-bold text-[#946b20] truncate">
                        #{String(idx + 1).padStart(2, '0')} · {char.urTheme || ssrProf?.themeTitle || char.epithet}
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
                      onClick={() => playCharacter(char)}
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
            );
          })}
        </div>
      </div>
    </div>
  );
};
