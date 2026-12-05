import React, { useMemo, useState } from 'react';
import { resolveCharacterCardCraft } from '../../cards/cardCraftRegistry';
import { SSR_FINISH_LABELS } from '../../cards/ssr/ssrCraftFactory';
import {
  getSsrVisualProfile,
  SSR_DOMAIN_META,
  type SsrDomainTemplate,
} from '../../cards/ssr/ssrVisualProfiles';
import {
  isStandardTierRarity,
  resolveStandardDomain,
  STANDARD_DOMAIN_VISUALS,
  type StandardTierRarity,
} from '../../cards/standard/standardTierProfiles';
import { PACKS } from '../../config/packs';
import {
  SSR_CHARACTER_ROSTER,
  STANDARD_CHARACTER_ROSTER,
  UR_CHARACTER_ROSTER,
} from '../../data/charactersCatalog';
import type { CharacterCardDefinition } from '../../data/charactersSchema';
import { soundEngine } from '../../engine/soundEngine';
import { resolveLowTierFlipEffect } from '../../reveal/lowTierFlipMeta';
import { resolveRevealDirector } from '../../reveal/revealRegistry';
import type { CardFinish } from '../../types/game';
import { CharacterCard3D } from '../CharacterCard3D';

export interface UrDebugStudioModalProps {
  open: boolean;
  initialCharacterId?: string;
  reducedMotion: boolean;
  onToggleReducedMotion: () => void;
  onClose: () => void;
}

type StudioTab = 'UR' | 'SSR' | 'STD';
type TiltPresetId = 'free' | 'flat' | 'left' | 'right';
type SsrFinishOption = 'standard' | 'holo' | 'gilded';
type StdRarityFilter = 'all' | StandardTierRarity;

const TILT_PRESETS: Record<TiltPresetId, { label: string; tilt: { rx: number; ry: number } | null }> = {
  free: { label: '自由交互', tilt: null },
  flat: { label: '平面 0°', tilt: { rx: 0, ry: 0 } },
  left: { label: '左倾 -18° (光效/潜影)', tilt: { rx: 5, ry: -18 } },
  right: { label: '右倾 +18° (光效/潜影)', tilt: { rx: 5, ry: 18 } },
};

const SSR_DOMAIN_FILTERS: ('all' | SsrDomainTemplate)[] = ['all', 'math', 'science', 'arts', 'history'];

/**
 * Dev-mode Card Craft & Cinematic Preview Studio (`import.meta.env.DEV` only).
 * Supports inspecting ALL 18 flagship UR cards AND ALL 35 SSR Hall-of-Fame cards
 * across all 3 material finishes (standard / holo / gilded), tilt angles, front/back,
 * and full-screen reveal animations without needing to roll packs.
 */
export const UrDebugStudioModal: React.FC<UrDebugStudioModalProps> = ({
  open,
  initialCharacterId,
  reducedMotion,
  onToggleReducedMotion,
  onClose,
}) => {
  const [studioTab, setStudioTab] = useState<StudioTab>(() => {
    if (initialCharacterId && STANDARD_CHARACTER_ROSTER.some((c) => c.id === initialCharacterId)) {
      return 'STD';
    }
    if (initialCharacterId && SSR_CHARACTER_ROSTER.some((c) => c.id === initialCharacterId)) {
      return 'SSR';
    }
    return 'STD';
  });
  const [ssrDomainFilter, setSsrDomainFilter] = useState<'all' | SsrDomainTemplate>('all');
  const [stdRarityFilter, setStdRarityFilter] = useState<StdRarityFilter>('all');
  const [selectedId, setSelectedId] = useState<string>(
    initialCharacterId ||
      STANDARD_CHARACTER_ROSTER[0]?.id ||
      SSR_CHARACTER_ROSTER[0]?.id ||
      UR_CHARACTER_ROSTER[0]?.id ||
      'CHAR-056'
  );
  const [ssrFinish, setSsrFinish] = useState<SsrFinishOption>('holo');
  const [flipped, setFlipped] = useState(false);
  const [cardSize, setCardSize] = useState<'lg' | 'md'>('lg');
  const [tiltPreset, setTiltPreset] = useState<TiltPresetId>('free');
  const [playingCinematic, setPlayingCinematic] = useState(false);
  const [cinematicRunId, setCinematicRunId] = useState(1);
  const [triumphReached, setTriumphReached] = useState(false);
  const [flipPulseKey, setFlipPulseKey] = useState(0);

  const activeRoster = useMemo(() => {
    if (studioTab === 'UR') return UR_CHARACTER_ROSTER;
    if (studioTab === 'STD') {
      if (stdRarityFilter === 'all') return STANDARD_CHARACTER_ROSTER;
      return STANDARD_CHARACTER_ROSTER.filter((c) => c.rarity === stdRarityFilter);
    }
    if (ssrDomainFilter === 'all') return SSR_CHARACTER_ROSTER;
    return SSR_CHARACTER_ROSTER.filter((c) => c.domain === ssrDomainFilter);
  }, [ssrDomainFilter, stdRarityFilter, studioTab]);

  const selectedIndex = useMemo(() => {
    const idx = activeRoster.findIndex((c) => c.id === selectedId);
    return idx >= 0 ? idx : 0;
  }, [activeRoster, selectedId]);

  const selectedChar: CharacterCardDefinition | undefined = activeRoster[selectedIndex];
  const activeFinish: CardFinish = studioTab === 'SSR' ? ssrFinish : 'standard';

  const craftSpec = useMemo(
    () => (selectedChar ? resolveCharacterCardCraft(selectedChar, activeFinish) : null),
    [activeFinish, selectedChar]
  );
  const director = useMemo(
    () => (selectedChar ? resolveRevealDirector(selectedChar) : null),
    [selectedChar]
  );
  const ssrProfile = useMemo(
    () => (selectedChar && selectedChar.rarity === 'SSR' ? getSsrVisualProfile(selectedChar) : null),
    [selectedChar]
  );
  const lowTierFlipFx = useMemo(
    () => (selectedChar ? resolveLowTierFlipEffect(selectedChar.rarity, reducedMotion) : null),
    [reducedMotion, selectedChar]
  );

  if (!open || !selectedChar) return null;

  const switchTab = (nextTab: StudioTab) => {
    soundEngine.playClick();
    soundEngine.stopCinematicAudio();
    setStudioTab(nextTab);
    setPlayingCinematic(false);
    setFlipped(false);
    setFlipPulseKey(0);
    const list =
      nextTab === 'UR'
        ? UR_CHARACTER_ROSTER
        : nextTab === 'SSR'
          ? SSR_CHARACTER_ROSTER
          : STANDARD_CHARACTER_ROSTER;
    if (list[0]) setSelectedId(list[0].id);
  };

  const selectByIndex = (nextIdx: number) => {
    if (activeRoster.length === 0) return;
    const wrapped = (nextIdx + activeRoster.length) % activeRoster.length;
    const nextChar = activeRoster[wrapped];
    if (!nextChar) return;
    soundEngine.stopCinematicAudio();
    setSelectedId(nextChar.id);
    setFlipped(false);
    setTriumphReached(false);
    setFlipPulseKey(0);
    if (playingCinematic) {
      setCinematicRunId((r) => r + 1);
    }
  };

  const launchCinematic = () => {
    soundEngine.stopCinematicAudio();
    setTriumphReached(false);
    setPlayingCinematic(true);
    setCinematicRunId((r) => r + 1);
  };

  const exitCinematic = () => {
    soundEngine.stopCinematicAudio();
    setPlayingCinematic(false);
    setTriumphReached(false);
  };

  // Fullscreen exclusive/domain cinematic theater overlay inside DEV studio
  if (playingCinematic && director) {
    const DirectorComponent = director.Component;
    return (
      <div
        data-testid="ur-debug-cinematic-player"
        className="fixed inset-0 z-[70] light-museum-table flex flex-col overflow-hidden"
      >
        {/* Floating compact DEV cinema playback control strip */}
        <div className="fixed bottom-3 left-3 right-3 sm:bottom-auto sm:top-4 sm:left-4 sm:right-auto z-[80] flex flex-wrap items-center justify-center sm:justify-start gap-1.5 px-2.5 py-1.5 rounded-2xl sm:rounded-full bg-[#15120e]/88 backdrop-blur-md border border-[#d6b15e]/45 text-[#faf3e0] shadow-lg">
          <span className="font-mono-archival text-[10px] font-bold text-[#f2cb6e] px-1.5">
            {studioTab} {selectedIndex + 1}/{activeRoster.length}
          </span>
          <span className="text-[11px] font-bold">{selectedChar.name}</span>
          {studioTab === 'SSR' && (
            <>
              <span className="text-[#d6b15e]/40">|</span>
              {(['standard', 'holo', 'gilded'] as const).map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => {
                    soundEngine.stopCinematicAudio();
                    setSsrFinish(f);
                    setTriumphReached(false);
                    setCinematicRunId((r) => r + 1);
                  }}
                  className={`px-2 py-0.5 rounded-full text-[10px] font-bold cursor-pointer ${
                    ssrFinish === f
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
            data-testid="ur-debug-replay-cinematic"
            onClick={() => {
              soundEngine.stopCinematicAudio();
              setTriumphReached(false);
              setCinematicRunId((r) => r + 1);
            }}
            className="px-2.5 py-0.5 rounded-full bg-[#f0cb6e] text-[#241704] text-[10.5px] font-extrabold hover:bg-[#fae098] cursor-pointer"
          >
            ↻ 重播
          </button>
          <button
            type="button"
            data-testid="ur-debug-prev-in-cinema"
            onClick={() => selectByIndex(selectedIndex - 1)}
            className="px-2 py-0.5 rounded-full bg-white/10 hover:bg-white/20 text-[10.5px] font-semibold cursor-pointer"
          >
            ‹ 上一位
          </button>
          <button
            type="button"
            data-testid="ur-debug-next-in-cinema"
            onClick={() => selectByIndex(selectedIndex + 1)}
            className="px-2 py-0.5 rounded-full bg-white/10 hover:bg-white/20 text-[10.5px] font-semibold cursor-pointer"
          >
            下一位 ›
          </button>
          <button
            type="button"
            onClick={onToggleReducedMotion}
            className="px-2 py-0.5 rounded-full bg-white/10 hover:bg-white/20 text-[10.5px] cursor-pointer"
            title="切换减少动态效果"
          >
            {reducedMotion ? '◎ 减弱动效' : '✦ 完整动效'}
          </button>
          <button
            type="button"
            data-testid="ur-debug-exit-cinema"
            onClick={exitCinematic}
            className="px-2.5 py-0.5 rounded-full bg-[#9c2c20] hover:bg-[#b83728] text-white text-[10.5px] font-bold cursor-pointer"
          >
            返回工坊
          </button>
          {triumphReached && (
            <span className="text-[10px] font-mono-archival text-[#8cf0c8] px-1">TRIUMPH ✓</span>
          )}
        </div>

        <DirectorComponent
          key={`${selectedChar.id}-${activeFinish}-${cinematicRunId}`}
          character={selectedChar}
          finish={activeFinish}
          isNew={true}
          pack={PACKS[0]}
          totalCards={5}
          runId={cinematicRunId}
          reducedMotion={reducedMotion}
          onReachedTriumph={() => setTriumphReached(true)}
          onViewAllResults={exitCinematic}
          onDrawAgain={launchCinematic}
        />
      </div>
    );
  }

  return (
    <div
      data-testid="ur-debug-studio-modal"
      onClick={() => {
        soundEngine.stopCinematicAudio();
        onClose();
      }}
      className="fixed inset-0 z-[60] bg-[#1c1710]/70 backdrop-blur-md flex items-center justify-center p-3 sm:p-5 overflow-hidden"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-6xl h-[92vh] max-h-[860px] rounded-[24px] bg-[#fbf9f4] border border-[#d6c8ad] shadow-[0_32px_90px_rgba(18,12,6,0.45)] flex flex-col overflow-hidden"
      >
        {/* Top Studio Header with UR (18) / SSR (35) Switcher */}
        <div className="px-5 py-3.5 bg-[#1b1610] text-[#faf3e2] border-b border-[#3a2e1f] flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <span className="px-2 py-0.5 rounded bg-[#d9a432] text-[#1c1304] font-mono-archival text-[10px] font-extrabold tracking-widest">
              DEV STUDIO
            </span>
            <div className="flex items-center gap-1 bg-white/10 p-0.5 rounded-full border border-white/15">
              <button
                type="button"
                data-testid="debug-tab-STD"
                onClick={() => switchTab('STD')}
                className={`px-3 py-1 rounded-full text-xs font-bold cursor-pointer transition-colors ${
                  studioTab === 'STD'
                    ? 'bg-[#e8be5c] text-[#1f1404]'
                    : 'text-[#e8dec6] hover:bg-white/10'
                }`}
              >
                SR/R/N 样板 ({STANDARD_CHARACTER_ROSTER.length})
              </button>
              <button
                type="button"
                data-testid="debug-tab-SSR"
                onClick={() => switchTab('SSR')}
                className={`px-3 py-1 rounded-full text-xs font-bold cursor-pointer transition-colors ${
                  studioTab === 'SSR'
                    ? 'bg-[#e8be5c] text-[#1f1404]'
                    : 'text-[#e8dec6] hover:bg-white/10'
                }`}
              >
                SSR 殿堂 ({SSR_CHARACTER_ROSTER.length})
              </button>
              <button
                type="button"
                data-testid="debug-tab-UR"
                onClick={() => switchTab('UR')}
                className={`px-3 py-1 rounded-full text-xs font-bold cursor-pointer transition-colors ${
                  studioTab === 'UR'
                    ? 'bg-[#e8be5c] text-[#1f1404]'
                    : 'text-[#e8dec6] hover:bg-white/10'
                }`}
              >
                UR 旗舰 ({UR_CHARACTER_ROSTER.length})
              </button>
            </div>
            <h2 className="hidden md:block text-sm font-bold truncate text-[#f2e4c2]">
              卡牌材质、视差闪光与出场演出预览工坊
            </h2>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onToggleReducedMotion}
              className={`px-3 py-1 rounded-full text-xs font-semibold border cursor-pointer transition-colors ${
                reducedMotion
                  ? 'bg-[#e6be5c] text-[#1c1304] border-[#e6be5c]'
                  : 'bg-white/10 text-[#efe3c8] border-white/20 hover:bg-white/20'
              }`}
            >
              {reducedMotion ? '◎ 减弱动态：开' : '✦ 减弱动态：关'}
            </button>
            <button
              type="button"
              data-testid="ur-debug-close"
              onClick={() => {
                soundEngine.stopCinematicAudio();
                onClose();
              }}
              className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 text-[#faf3e2] font-bold flex items-center justify-center cursor-pointer"
              aria-label="关闭调试面板"
            >
              ×
            </button>
          </div>
        </div>

        {/* Main Body: Left Roster + Right Live 3D Inspector & Cinematic Launcher */}
        <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12">
          {/* Left Roster List */}
          <div className="lg:col-span-4 border-b lg:border-b-0 lg:border-r border-[#e3d9c5] bg-[#f5f0e4] flex flex-col min-h-0">
            <div className="p-3 pb-2 border-b border-[#e3d9c5] shrink-0 space-y-2">
              <div className="px-1 flex items-center justify-between text-[11px] font-mono-archival text-[#7a6b54]">
                <span>
                  {studioTab === 'STD'
                    ? 'STANDARD POOL BENCHMARKS (SR / R / N)'
                    : studioTab === 'SSR'
                      ? 'SSR HALL OF FAME ROSTER'
                      : 'FLAGSHIP UR ROSTER'}
                </span>
                <span>{activeRoster.length} FIGURES</span>
              </div>

              {studioTab === 'STD' && (
                <div className="flex flex-wrap gap-1">
                  {(['all', 'SR', 'R', 'N'] as const).map((r) => (
                    <button
                      key={r}
                      type="button"
                      data-testid={`std-debug-rarity-${r}`}
                      onClick={() => {
                        setStdRarityFilter(r);
                        const nextList =
                          r === 'all'
                            ? STANDARD_CHARACTER_ROSTER
                            : STANDARD_CHARACTER_ROSTER.filter((c) => c.rarity === r);
                        if (nextList[0] && !nextList.some((c) => c.id === selectedId)) {
                          setSelectedId(nextList[0].id);
                        }
                      }}
                      className={`px-2.5 py-0.5 rounded-full text-[10.5px] font-bold border cursor-pointer transition-colors ${
                        stdRarityFilter === r
                          ? 'bg-[#1f1912] text-[#ffefc2] border-[#1f1912]'
                          : 'bg-[#fbf9f4] text-[#665b4a] border-[#dfd6c4] hover:border-[#b8892e]'
                      }`}
                    >
                      {r === 'all' ? '全部' : r}
                    </button>
                  ))}
                </div>
              )}

              {studioTab === 'SSR' && (
                <div className="flex flex-wrap gap-1">
                  {SSR_DOMAIN_FILTERS.map((d) => (
                    <button
                      key={d}
                      type="button"
                      data-testid={`ssr-debug-domain-${d}`}
                      onClick={() => {
                        setSsrDomainFilter(d);
                        const nextList =
                          d === 'all'
                            ? SSR_CHARACTER_ROSTER
                            : SSR_CHARACTER_ROSTER.filter((c) => c.domain === d);
                        if (nextList[0] && !nextList.some((c) => c.id === selectedId)) {
                          setSelectedId(nextList[0].id);
                        }
                      }}
                      className={`px-2 py-0.5 rounded-full text-[10.5px] font-bold border cursor-pointer transition-colors ${
                        ssrDomainFilter === d
                          ? 'bg-[#1f1912] text-[#ffefc2] border-[#1f1912]'
                          : 'bg-[#fbf9f4] text-[#665b4a] border-[#dfd6c4] hover:border-[#b8892e]'
                      }`}
                    >
                      {d === 'all' ? '全部' : SSR_DOMAIN_META[d].label}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="overflow-y-auto p-3 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-1 gap-1.5">
              {activeRoster.map((char, idx) => {
                const active = char.id === selectedChar.id;
                const hasCraft = Boolean(resolveCharacterCardCraft(char, activeFinish));
                const dir = resolveRevealDirector(char);
                const profile = char.rarity === 'SSR' ? getSsrVisualProfile(char) : null;
                return (
                  <button
                    key={char.id}
                    type="button"
                    data-testid={`ur-debug-select-${char.id}`}
                    onClick={() => {
                      soundEngine.playClick();
                      setSelectedId(char.id);
                      setFlipped(false);
                      setFlipPulseKey(0);
                    }}
                    className={`w-full text-left p-2 rounded-xl border transition-all cursor-pointer flex items-center gap-2.5 ${
                      active
                        ? 'bg-[#1f1912] text-[#faf3e0] border-[#c99b3c] shadow-sm'
                        : 'bg-[#fbf9f4] hover:bg-[#efe8d8] text-[#1f1912] border-[#e2d8c3]'
                    }`}
                  >
                    <img
                      src={char.portraitUrl}
                      alt={char.name}
                      className="w-10 h-10 rounded-lg object-cover object-top shrink-0 border border-[#c9a350]/50"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-xs font-bold truncate">
                          {idx + 1}. {char.name}
                        </span>
                        <span
                          className={`font-mono-archival text-[9px] shrink-0 ${
                            active ? 'text-[#f2cc70]' : 'text-[#8c6b2d]'
                          }`}
                        >
                          {char.id}
                        </span>
                      </div>
                      <div
                        className={`text-[10.5px] truncate mt-0.5 ${
                          active ? 'text-[#dfd0af]' : 'text-[#736654]'
                        }`}
                      >
                        {char.urTheme || profile?.themeTitle || char.mottoBanner}
                      </div>
                      <div className="mt-1 flex items-center gap-1 text-[9px] font-mono-archival">
                        <span
                          className={`px-1.5 py-0.2 rounded ${
                            hasCraft
                              ? active
                                ? 'bg-[#2a5c46] text-[#bdf5d8]'
                                : 'bg-[#e6f5ee] text-[#1d6e4c]'
                              : 'bg-[#f5e3e1] text-[#a33327]'
                          }`}
                        >
                          {profile
                            ? SSR_DOMAIN_META[profile.domain].label.slice(0, 2)
                            : isStandardTierRarity(char.rarity)
                              ? `${char.rarity}·${STANDARD_DOMAIN_VISUALS[resolveStandardDomain(char)].shortLabel}`
                              : 'Craft'}{' '}
                          ✓
                        </span>
                        <span
                          className={`px-1.5 py-0.2 rounded ${
                            dir
                              ? active
                                ? 'bg-[#4f3b14] text-[#ffe8a6]'
                                : 'bg-[#fff3d1] text-[#8a5b0c]'
                              : active
                                ? 'bg-[#3c3452] text-[#e0d6f7]'
                                : 'bg-[#f0ebf7] text-[#5e488a]'
                          }`}
                        >
                          {dir?.archetype === 'ssr-domain'
                            ? 'SSR演出 ✓'
                            : dir
                              ? 'Film ✓'
                              : '轻翻牌'}
                        </span>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right Live Preview Stage & Controls */}
          <div className="lg:col-span-8 flex flex-col min-h-0 overflow-y-auto light-museum-table">
            <div className="px-5 py-3.5 bg-[#fbf9f4]/90 border-b border-[#e3d9c5] flex flex-wrap items-center justify-between gap-2.5">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="px-2 py-0.5 rounded-full bg-[#fff5d4] border border-[#ddb454] text-[#85570a] font-mono-archival text-[10px] font-extrabold">
                    {selectedChar.rarity} · {selectedChar.urTheme || ssrProfile?.themeTitle || selectedChar.epithet}
                  </span>
                  {ssrProfile && (
                    <span className="px-2 py-0.5 rounded-full bg-[#f0ece2] border border-[#d6cab2] text-[#5e5242] text-[10px] font-bold">
                      {SSR_DOMAIN_META[ssrProfile.domain].label}模板
                    </span>
                  )}
                  <span className="font-mono-archival text-[10.5px] text-[#7a6d58]">
                    {craftSpec?.id ?? '-'}
                  </span>
                </div>
                <h3 className="text-lg font-bold text-[#1f1912] mt-0.5">
                  {selectedChar.name}{' '}
                  <span className="font-editorial italic font-normal text-[#85601e]">
                    {selectedChar.englishName}
                  </span>
                </h3>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  data-testid="ur-debug-prev"
                  onClick={() => selectByIndex(selectedIndex - 1)}
                  className="px-3 py-1.5 rounded-full bg-[#fbf9f4] hover:bg-[#efe8d8] border border-[#d6cab2] text-xs font-semibold text-[#3d3326] cursor-pointer"
                >
                  ‹ 上一位
                </button>
                <button
                  type="button"
                  data-testid="ur-debug-next"
                  onClick={() => selectByIndex(selectedIndex + 1)}
                  className="px-3 py-1.5 rounded-full bg-[#fbf9f4] hover:bg-[#efe8d8] border border-[#d6cab2] text-xs font-semibold text-[#3d3326] cursor-pointer"
                >
                  下一位 ›
                </button>
                {director ? (
                  <button
                    type="button"
                    data-testid="ur-debug-play-cinematic"
                    onClick={launchCinematic}
                    className="px-4 py-1.5 rounded-full bg-gradient-to-r from-[#f8e6b4] to-[#e8c66e] hover:from-[#faeec7] hover:to-[#f0d282] border border-[#c2912e] text-[#332104] text-xs font-extrabold shadow-xs cursor-pointer"
                  >
                    {studioTab === 'SSR' ? '▶ 播放 SSR 出场动画' : '▶ 播放专属出场动画'}
                  </button>
                ) : (
                  <button
                    type="button"
                    data-testid="std-debug-test-flip"
                    onClick={() => {
                      soundEngine.playCardFlip();
                      if (isStandardTierRarity(selectedChar.rarity)) {
                        soundEngine.playLowTierFlipCue(selectedChar.rarity);
                      }
                      setFlipPulseKey((k) => k + 1);
                    }}
                    className="px-4 py-1.5 rounded-full bg-[#f3edfc] hover:bg-[#e8ddf8] border border-[#b99ee6] text-[#4c2e82] text-xs font-bold shadow-xs cursor-pointer"
                  >
                    ✦ 试看 {selectedChar.rarity} 轻量翻牌效
                  </button>
                )}
              </div>
            </div>

            {/* SSR Material Finish Switcher Bar (Instant Live Preview of Standard / Holo / 24K Gilded) */}
            {studioTab === 'SSR' && (
              <div className="px-5 py-2.5 bg-[#f5f0e5]/90 border-b border-[#e3d9c5] flex flex-wrap items-center justify-between gap-2">
                <span className="text-[11px] font-bold text-[#6b5d49]">
                  SSR 动态材质版本预览：
                </span>
                <div className="flex flex-wrap items-center gap-1.5">
                  {(['standard', 'holo', 'gilded'] as const).map((f) => (
                    <button
                      key={f}
                      type="button"
                      data-testid={`ssr-debug-finish-${f}`}
                      onClick={() => {
                        soundEngine.playClick();
                        setSsrFinish(f);
                      }}
                      className={`px-3.5 py-1 rounded-full text-xs font-bold border transition-all cursor-pointer ${
                        ssrFinish === f
                          ? 'bg-[#1f1912] text-[#ffefc2] border-[#c99b3c] shadow-xs'
                          : 'bg-[#fbf9f4] text-[#4d4234] border-[#d6cab2] hover:border-[#b58b35]'
                      }`}
                    >
                      {SSR_FINISH_LABELS[f].cn} ({f.toUpperCase()})
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Interactive 3D Card Showcase */}
            <div className="flex-1 flex flex-col items-center justify-center py-3 px-4">
              <div
                key={`card-stage-${selectedChar.id}-${flipPulseKey}`}
                className={
                  flipPulseKey > 0 && !director && lowTierFlipFx?.cardAnimClass
                    ? `relative rounded-[20px] ${lowTierFlipFx.cardAnimClass}`
                    : 'relative'
                }
              >
                <CharacterCard3D
                  key={`${selectedChar.id}-${activeFinish}-${cardSize}`}
                  character={selectedChar}
                  finish={activeFinish}
                  flipped={flipped}
                  onFlipChange={setFlipped}
                  size={cardSize}
                  reducedMotion={reducedMotion}
                  entryGlint={!reducedMotion && tiltPreset === 'free'}
                  forcedTilt={TILT_PRESETS[tiltPreset].tilt}
                />
                {flipPulseKey > 0 && lowTierFlipFx && lowTierFlipFx.overlayKind !== 'none' && (
                  <div
                    className="absolute inset-0 rounded-[18px] overflow-hidden pointer-events-none z-50"
                    aria-hidden="true"
                  >
                    {lowTierFlipFx.overlayKind === 'sr-sheen' && (
                      <div className="std-flip-sheen-sr" />
                    )}
                    {lowTierFlipFx.overlayKind === 'r-flash' && (
                      <div className="std-flip-flash-r" />
                    )}
                  </div>
                )}
              </div>

              {/* Interactive Card Inspection Controls */}
              <div className="mt-3.5 flex flex-wrap items-center justify-center gap-2">
                <button
                  type="button"
                  data-testid="ur-debug-flip-card"
                  onClick={() => {
                    soundEngine.playCardFlip();
                    setFlipped((f) => !f);
                  }}
                  className="px-4 py-1.5 rounded-full bg-[#1f1a14] hover:bg-[#352b1f] text-[#faf5ea] text-xs font-bold cursor-pointer"
                >
                  {flipped ? '翻回正面 · 闪卡工艺' : '翻看背面 · 五维与水印'}
                </button>

                {(Object.keys(TILT_PRESETS) as TiltPresetId[]).map((presetKey) => (
                  <button
                    key={presetKey}
                    type="button"
                    data-testid={`ur-debug-tilt-${presetKey}`}
                    onClick={() => setTiltPreset(presetKey)}
                    className={`px-3 py-1.5 rounded-full text-xs font-semibold border cursor-pointer transition-colors ${
                      tiltPreset === presetKey
                        ? 'bg-[#8c5e12] text-white border-[#8c5e12]'
                        : 'bg-[#fbf9f4] text-[#4d4234] border-[#d6cab2] hover:border-[#b58b35]'
                    }`}
                  >
                    {TILT_PRESETS[presetKey].label}
                  </button>
                ))}

                <button
                  type="button"
                  onClick={() => setCardSize((s) => (s === 'lg' ? 'md' : 'lg'))}
                  className="px-3 py-1.5 rounded-full bg-[#fbf9f4] hover:bg-[#efe8d8] border border-[#d6cab2] text-xs font-semibold text-[#4d4234] cursor-pointer"
                >
                  尺寸: {cardSize.toUpperCase()}
                </button>
              </div>

              {/* Technical Craft Telemetry Strip */}
              <div className="mt-3 w-full max-w-xl rounded-xl bg-[#fbf9f4]/90 border border-[#dfd5c1] px-4 py-2 text-[11px] text-[#5e5344] grid grid-cols-2 sm:grid-cols-4 gap-2">
                <div>
                  <div className="text-[9.5px] font-mono-archival text-[#8c7b62]">工艺名录</div>
                  <div className="font-bold text-[#1f1912] truncate">
                    {craftSpec?.label ?? '未注册'}
                  </div>
                </div>
                <div>
                  <div className="text-[9.5px] font-mono-archival text-[#8c7b62]">边框材质</div>
                  <div className="font-mono-archival font-semibold text-[#1f1912] truncate">
                    {craftSpec?.chassisClassName ?? '-'}
                  </div>
                </div>
                <div>
                  <div className="text-[9.5px] font-mono-archival text-[#8c7b62]">演出/翻牌</div>
                  <div className="font-mono-archival font-semibold text-[#1f1912] truncate">
                    {director?.archetype ?? lowTierFlipFx?.summary ?? 'none'}
                  </div>
                </div>
                <div>
                  <div className="text-[9.5px] font-mono-archival text-[#8c7b62]">光学/厚度</div>
                  <div className="font-mono-archival font-semibold text-[#1f1912]">
                    {craftSpec
                      ? `${craftSpec.optical.thicknessPx}px · Diff:${craftSpec.optical.diffractionStrength.toFixed(2)} · Lat:${craftSpec.optical.hasLatentFoil ? 'ON' : 'OFF'}`
                      : '-'}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
