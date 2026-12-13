import React, { useCallback, useEffect, useMemo, useReducer, useRef, useState } from 'react';
import { preloadCharacterCardCrafts } from '../cards/urCraftLoaders';
import { PACKS, PACK_MAP, PACK_TIER_META } from '../config/packs';
import type { CharacterRarity } from '../data/charactersSchema';
import { soundEngine } from '../engine/soundEngine';
import type { DrawnCharacterResult, PackAccess, PackBlock, PackOpening, PackQuote } from '../hooks/useMuseumGameState';
import { initialPackReveal, packRevealReducer } from '../reveal/packRevealFlow';
import { PackUnsealStage } from '../reveal/PackUnsealStage';
import {
  RevealPresentationProvider,
  type DirectorFlipBridge,
  type RevealPresentationContextValue,
} from '../reveal/revealPresentationContext';
import { resolveRevealDirector } from '../reveal/revealRegistry';
import { deferredView } from './deferredView';
import { useRevealDirector } from '../reveal/useRevealDirector';
import type { PackDefinition, PackId } from '../types/game';
import '../styles/drawStage.css';
import { CharacterCard3D, CharacterCardThumbnail } from './deferredCards';
import { MuseumDialog } from './MuseumDialog';
import { PackThumbnail } from './PackThumbnail';
import {
  getPackShimmerMeta,
  TactilePack3D,
  type TearDirection,
  type TearStatusSnapshot,
} from './TactilePack3D';

const StandardTierRevealStage = deferredView(() =>
  import('../reveal/StandardTierRevealStage').then(m => m.StandardTierRevealStage)
);

type ShelfTab = 'permanent' | 'rotating' | 'inventory' | 'all';

const PACK_BLOCK_COPY: Record<Exclude<PackBlock, 'unavailable'>, string> = {
  complete: '200 位人物已全部集齐，馆藏币与礼匣库存已保留。',
  guarantee: '剩余人物无法满足此包保底，馆藏币与礼匣库存已保留。',
  capacity: '符合此包条件的未收藏人物不足，礼匣库存已保留。可换其他卡包。',
  funds: '馆藏币不足，可换价格更低的卡包。',
  changed: '可抽张数、价格或库存已更新，请确认后再拆。',
};

const RARITY_ORDER_DESC: CharacterRarity[] = ['EX', 'UR', 'SSR', 'SR', 'R', 'N'];

const RARITY_PIP_COLORS: Record<CharacterRarity, { light: string; dark: string; text: string }> = {
  N: { light: '#a39682', dark: '#a39682', text: '#6e6250' },
  R: { light: '#4888b8', dark: '#7ac2ed', text: '#2c6082' },
  SR: { light: '#7d59bd', dark: '#c0a4f5', text: '#5e3d94' },
  SSR: { light: '#c9932c', dark: '#f2cb72', text: '#8c5d10' },
  UR: { light: '#b87d14', dark: '#ffdf85', text: '#8f5a06' },
  EX: { light: '#1a9987', dark: '#6ef7de', text: '#0d6e60' },
};

const DIRECTOR_EXIT_MS: Record<CharacterRarity, number> = {
  N: 240,
  R: 260,
  SR: 300,
  SSR: 320,
  UR: 340,
  EX: 340,
};

interface DrawStageViewProps {
  active: boolean;
  coins: number;
  rotatingShelfIds: PackId[];
  packInventory: Partial<Record<PackId, number>>;
  recentInventoryPackIds?: PackId[];
  reducedMotion?: boolean;
  canOpenPack: (packId: PackId) => PackAccess;
  stipendAvailable: boolean;
  onOpenPack: (packId: PackId, quote: PackQuote) => Promise<PackOpening>;
  onRefreshRotating: () => void;
  onClaimStipend: () => void;
  onExchangeUnusablePack?: (packId: PackId) => void;
  onAcknowledgeNewPack?: (packId: PackId) => void;
  onRevealBusyChange?: (busy: boolean) => void;
  onJumpToVault: () => void;
  onPreviewNewton: () => void;
  onOpenUrTheater?: () => void;
}

export const DrawStageView: React.FC<DrawStageViewProps> = ({
  active,
  coins,
  rotatingShelfIds,
  packInventory,
  recentInventoryPackIds = [],
  reducedMotion = false,
  canOpenPack,
  stipendAvailable,
  onOpenPack,
  onRefreshRotating,
  onClaimStipend,
  onExchangeUnusablePack,
  onAcknowledgeNewPack,
  onRevealBusyChange,
  onJumpToVault,
  onPreviewNewton,
  onOpenUrTheater,
}) => {
  const [shelfTab, setShelfTab] = useState<ShelfTab>('permanent');
  const [packDrawerOpen, setPackDrawerOpen] = useState(false);
  const [selectedPackId, setSelectedPackId] = useState<PackId>('domain-math-science');

  const [flow, dispatch] = useReducer(packRevealReducer, initialPackReveal);
  const { phase, runId } = flow;
  const packFlow = 'cards' in flow ? flow : null;
  const results = packFlow?.cards;
  const revealIndex = packFlow?.index ?? 0;
  const currentReveal = results?.[revealIndex];
  const inCardSequence = phase === 'performing' || phase === 'inspecting' || phase === 'exiting';
  const requestedDirector = active && inCardSequence && packFlow?.usedDirector ? currentReveal?.director : null;
  const Director = useRevealDirector(requestedDirector);
  const useDirectorStage = Boolean(requestedDirector && Director !== null);
  const hasNextCard = Boolean(results && revealIndex + 1 < results.length);

  const [openNotice, setOpenNotice] = useState('');
  const [packResetKey, setPackResetKey] = useState(0);
  const [demoRip, setDemoRip] = useState<{ id: number; direction: TearDirection } | null>(null);
  const [tearStatus, setTearStatus] = useState<TearStatusSnapshot>({
    progress: 0,
    direction: null,
    tornOff: false,
    isTearing: false,
  });

  const [revealFlipped, setRevealFlipped] = useState(false);
  const [directorFlipped, setDirectorFlipped] = useState(false);
  const [cinemaDarkness, setCinemaDarkness] = useState(0);
  const [inspectResultItem, setInspectResultItem] = useState<DrawnCharacterResult | null>(null);
  const [inspectResultFlipped, setInspectResultFlipped] = useState(false);

  const openingRef = useRef(false);
  const mountedRef = useRef(false);
  const directorSkipRef = useRef<(() => void) | null>(null);
  const directorFlipToggleRef = useRef<(() => void) | null>(null);
  const backdropPressValidRef = useRef(false);
  const cardEnterTsRef = useRef(0);
  const stageRef = useRef<HTMLElement>(null);
  const stageHeadingRef = useRef<HTMLHeadingElement>(null);
  const revealProgressRef = useRef<HTMLDivElement>(null);
  const resultsHeadingRef = useRef<HTMLHeadingElement>(null);

  const selectedPack: PackDefinition = PACK_MAP[selectedPackId] ?? PACKS[0];
  const affordInfo = canOpenPack(selectedPack.id);

  const inventoryPackIds = useMemo(
    () => (Object.keys(packInventory) as PackId[]).filter((id) => (packInventory[id] ?? 0) > 0),
    [packInventory]
  );

  const totalInventoryPacks = useMemo(
    () => inventoryPackIds.reduce((sum, id) => sum + (packInventory[id] ?? 0), 0),
    [inventoryPackIds, packInventory]
  );

  const shelfPacks = useMemo(() => {
    if (shelfTab === 'permanent') {
      return PACKS.filter((p) => p.shelfCategory === 'permanent');
    }
    if (shelfTab === 'rotating') {
      return rotatingShelfIds.map((id) => PACK_MAP[id]).filter(Boolean);
    }
    if (shelfTab === 'inventory') {
      return inventoryPackIds.map((id) => PACK_MAP[id]).filter(Boolean);
    }
    return [...PACKS].sort((a, b) => a.catalogOrder - b.catalogOrder);
  }, [inventoryPackIds, rotatingShelfIds, shelfTab]);

  const carouselPool = useMemo(() => {
    const baseIds = [
      ...inventoryPackIds,
      ...PACKS.filter((p) => p.shelfCategory === 'permanent').map((p) => p.id),
      ...rotatingShelfIds,
    ];
    return Array.from(new Set(baseIds));
  }, [inventoryPackIds, rotatingShelfIds]);

  const resultsRaritySummary = useMemo(() => {
    if (!results) return [];
    const counts = new Map<CharacterRarity, number>();
    for (const item of results) {
      counts.set(item.character.rarity, (counts.get(item.character.rarity) ?? 0) + 1);
    }
    return RARITY_ORDER_DESC
      .filter((rarity) => (counts.get(rarity) ?? 0) > 0)
      .map((rarity) => ({ rarity, count: counts.get(rarity) ?? 0 }));
  }, [results]);

  const selectPack = (id: PackId) => {
    if (openingRef.current) return;
    soundEngine.playClick();
    setSelectedPackId(id);
    if (recentInventoryPackIds.includes(id)) onAcknowledgeNewPack?.(id);
    setOpenNotice('');
    setPackResetKey((k) => k + 1);
  };

  const stepCarouselPack = (delta: number) => {
    const list = carouselPool.length > 0 ? carouselPool : PACKS.map((p) => p.id);
    const idx = list.indexOf(selectedPackId);
    const nextIdx = idx < 0 ? 0 : (idx + delta + list.length) % list.length;
    selectPack(list[nextIdx]);
  };

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  // Notify parent whenever the draw stage is actively running a pack rip / card reveal sequence
  // so celebration events wait respectfully until the results tray or sealed tabletop.
  const isRevealBusy = phase !== 'sealed' && phase !== 'results';
  useEffect(() => {
    onRevealBusyChange?.(isRevealBusy);
    return () => onRevealBusyChange?.(false);
  }, [isRevealBusy, onRevealBusyChange]);

  // Reset per-card UI states cleanly on every card change
  useEffect(() => {
    setRevealFlipped(false);
    setDirectorFlipped(false);
    setCinemaDarkness(0);
    backdropPressValidRef.current = false;
    cardEnterTsRef.current = performance.now();
  }, [runId, revealIndex, phase === 'sealed']);

  const handleTearComplete = useCallback(async () => {
    if (openingRef.current || phase !== 'sealed' || !affordInfo.ok) return;
    openingRef.current = true;
    void StandardTierRevealStage.preload();
    void CharacterCardThumbnail.preload();
    void CharacterCard3D.preload();
    dispatch({ type: 'open' });
    setOpenNotice('');
    try {
      const outcome = await onOpenPack(selectedPackId, affordInfo);
      if (!mountedRef.current) return;
      if ('reason' in outcome) {
        setOpenNotice(outcome.reason === 'unavailable' ? '卡包已下架或库存已用完。' : PACK_BLOCK_COPY[outcome.reason]);
        setPackResetKey((key) => key + 1);
        dispatch({ type: 'open-failed' });
        return;
      }

      const cards = outcome.cards.map((card) => ({ ...card, director: resolveRevealDirector(card.character) }));
      preloadCharacterCardCrafts(cards.map((card) => card.character));
      for (const [index, { character, director }] of cards.entries()) {
        const portrait = new Image();
        portrait.decoding = 'async';
        portrait.fetchPriority = index === 0 ? 'high' : 'low';
        portrait.src = character.portraitUrl;
        // A failed prefetch can be retried when the card becomes active.
        void director?.load().catch(() => {});
      }
      if (stageRef.current) window.scrollTo({ top: 0, behavior: 'instant' });
      setPackDrawerOpen(false);
      dispatch({
        type: 'opened',
        reducedMotion,
        cards,
      });
    } catch {
      if (!mountedRef.current) return;
      setOpenNotice('馆藏进度暂时无法保存，请重试。');
      setPackResetKey((key) => key + 1);
      dispatch({ type: 'open-failed' });
    } finally {
      openingRef.current = false;
    }
  }, [affordInfo, onOpenPack, phase, reducedMotion, selectedPackId]);

  const handleResetToSealed = () => {
    soundEngine.playClick();
    dispatch({ type: 'reset' });
    window.scrollTo({ top: 0, behavior: 'instant' });
    setDemoRip(null);
    setPackResetKey((key) => key + 1);
    setTearStatus({ progress: 0, direction: null, tornOff: false, isTearing: false });
  };

  const triggerAutoRip = () => {
    if (openingRef.current || !affordInfo.ok) return;
    setDemoRip((previous) => ({
      id: (previous?.id ?? 0) + 1,
      direction: (previous?.id ?? 0) % 2 === 0 ? 'ltr' : 'rtl',
    }));
  };

  // Sync reducedMotion live toggles gracefully
  useEffect(() => {
    if (!active || !reducedMotion) return;
    if (phase === 'extracting') dispatch({ type: 'extracted', runId, reducedMotion: true });
    if (phase === 'performing' && !useDirectorStage) {
      dispatch({ type: 'finished', runId, index: revealIndex });
    }
    if (phase === 'exiting') {
      dispatch({ type: 'exited', runId, index: revealIndex, reducedMotion: true });
    }
  }, [active, phase, reducedMotion, revealIndex, runId, useDirectorStage]);

  useEffect(() => {
    if (active || !packFlow?.usedDirector || (phase !== 'inspecting' && phase !== 'exiting')) return;
    // Keep the settled card face when returning to the desk, without replaying its entrance.
    setRevealFlipped(directorFlipped);
    dispatch({ type: 'use-standard', runId, index: revealIndex });
  }, [active, directorFlipped, packFlow?.usedDirector, phase, revealIndex, runId]);

  // Director exit choreography completion timer (keeps UR / SSR / EX mounted during graceful exit)
  useEffect(() => {
    if (phase !== 'exiting' || !useDirectorStage || !currentReveal) return;
    if (reducedMotion) {
      dispatch({ type: 'exited', runId, index: revealIndex, reducedMotion: true });
      return;
    }
    const duration = DIRECTOR_EXIT_MS[currentReveal.character.rarity] ?? 320;
    const timer = window.setTimeout(() => {
      dispatch({ type: 'exited', runId, index: revealIndex, reducedMotion: false });
    }, duration);
    return () => window.clearTimeout(timer);
  }, [currentReveal, phase, reducedMotion, revealIndex, runId, useDirectorStage]);

  // Accessible focus guidance on phase transitions
  useEffect(() => {
    if (phase === 'inspecting' && document.activeElement === document.body) {
      revealProgressRef.current?.focus({ preventScroll: true });
    }
    if (phase === 'results') resultsHeadingRef.current?.focus({ preventScroll: true });
  }, [phase, revealIndex]);

  const finishPerformance = useCallback(() => {
    dispatch({ type: 'finished', runId, index: revealIndex });
  }, [revealIndex, runId]);

  const completeExit = useCallback(() => {
    dispatch({ type: 'exited', runId, index: revealIndex, reducedMotion });
  }, [reducedMotion, revealIndex, runId]);

  const skipPerformance = useCallback(
    (remaining: boolean) => {
      if (Director && phase === 'performing') {
        directorSkipRef.current?.();
      } else {
        soundEngine.stopCinematicAudio();
        if (requestedDirector && !Director) dispatch({ type: 'use-standard', runId, index: revealIndex });
      }
      dispatch({ type: 'skip', remaining, runId, index: revealIndex });
    },
    [Director, phase, requestedDirector, revealIndex, runId]
  );

  const advanceCard = useCallback(() => {
    if (phase !== 'inspecting' || !currentReveal) return;
    if (!reducedMotion) {
      soundEngine.playCardDismiss(currentReveal.character.rarity);
    } else {
      soundEngine.playClick();
    }
    dispatch({ type: 'begin-exit', reducedMotion, runId, index: revealIndex });
  }, [currentReveal, phase, reducedMotion, revealIndex, runId]);

  const setCardSide = useCallback((flipped: boolean) => {
    soundEngine.playCardFlip();
    setRevealFlipped(flipped);
  }, []);

  const toggleActiveCardFlip = useCallback(() => {
    if (phase !== 'inspecting') return;
    if (useDirectorStage) {
      directorFlipToggleRef.current?.();
    } else {
      setCardSide(!revealFlipped);
    }
  }, [phase, revealFlipped, setCardSide, useDirectorStage]);

  const handleRevealKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (phase !== 'inspecting' || event.defaultPrevented || event.repeat || event.ctrlKey || event.metaKey || event.altKey) return;
    const target = event.target as HTMLElement;
    if (target.closest('input, textarea, select, [contenteditable]') || document.querySelector('dialog[open], #museum-settings:popover-open')) return;
    if (event.key === 'ArrowRight' || (event.key === 'Enter' && !target.closest('button, a, [role="button"]'))) {
      event.preventDefault();
      advanceCard();
    } else if (event.key.toLowerCase() === 'f') {
      event.preventDefault();
      toggleActiveCardFlip();
    }
  };

  // Stable context callbacks for Directors (UR / SSR / EX)
  const registerSkipHandler = useCallback((handler: (() => void) | null) => {
    directorSkipRef.current = handler;
  }, []);

  const registerFlipBridge = useCallback((bridge: DirectorFlipBridge | null) => {
    directorFlipToggleRef.current = bridge ? bridge.toggle : null;
    if (bridge) {
      setDirectorFlipped((prev) => (prev === bridge.flipped ? prev : bridge.flipped));
    }
  }, []);

  const updateCinemaDarkness = useCallback((darkness: number) => {
    setCinemaDarkness((prev) => (Math.abs(prev - darkness) < 0.04 ? prev : darkness));
  }, []);

  const presentationValue = useMemo<RevealPresentationContextValue>(
    () => ({
      inSequence: true,
      cardIndex: revealIndex,
      totalCards: results?.length ?? 0,
      phase: phase === 'exiting' ? 'exiting' : phase === 'inspecting' ? 'inspecting' : 'performing',
      registerSkipHandler,
      registerFlipBridge,
      setCinemaDarkness: updateCinemaDarkness,
    }),
    [phase, registerFlipBridge, registerSkipHandler, results?.length, revealIndex, updateCinemaDarkness]
  );

  // Backdrop click-to-advance handler: strictly ignores card clicks/drags & buttons
  const isInteractiveTarget = (target: EventTarget | null): boolean => {
    if (!(target instanceof Element)) return false;
    return Boolean(target.closest('.ur-card-scene, button, a, input, dialog, [data-no-stage-advance]'));
  };

  const handleStagePointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    backdropPressValidRef.current = !isInteractiveTarget(event.target);
  };

  const handleStageClick = (event: React.MouseEvent<HTMLDivElement>) => {
    if (!backdropPressValidRef.current || isInteractiveTarget(event.target)) {
      backdropPressValidRef.current = false;
      return;
    }
    backdropPressValidRef.current = false;

    if (phase === 'inspecting') {
      advanceCard();
      return;
    }

    // For quick standard-tier entrances (N / R / SR), tapping backdrop after a short 140ms
    // guard settles the card smoothly into Hold without ever accidentally skipping past it.
    if (phase === 'performing' && !useDirectorStage && performance.now() - cardEnterTsRef.current > 140) {
      skipPerformance(false);
    }
  };

  const isDarkHud = useDirectorStage && cinemaDarkness > 0.25 && phase === 'performing';
  const activeFlipped = useDirectorStage ? directorFlipped : revealFlipped;
  const showSkipCurrentBtn =
    phase === 'performing' &&
    (useDirectorStage || currentReveal?.character.rarity === 'SR');
  const showSkipRemainingBtn = hasNextCard && !packFlow?.skipRemaining;

  if (!active) return null;

  return (
    <section
      ref={stageRef}
      data-testid="draw-stage-view"
      data-draw-phase={phase}
      className="relative flex-1 w-full min-h-[calc(100vh-4rem)] overflow-hidden flex flex-col justify-center"
    >
      {/* ================= VIEW 1: PURE MINIMALIST SEALED PACK TABLETOP ================= */}
      {(phase === 'sealed' || phase === 'opening') && (
        <div className="relative z-30 flex-1 w-full flex flex-col items-center justify-between px-4 pt-4 pb-7 sm:pt-6 sm:pb-9">
          <div className="text-center select-none">
            <h1 ref={stageHeadingRef} tabIndex={-1} className="text-3xl sm:text-[42px] font-extrabold tracking-[0.06em] text-[#1e1913] leading-tight focus:outline-none">
              <span className="text-[#9e6e18]">人类群星</span>闪耀时
            </h1>
            <p className="text-xs sm:text-[13px] text-[#7a6f5e] mt-1.5 tracking-[0.08em]">
              从人类三千年文明群星中，亲手拆开一位传奇人物
            </p>
          </div>

          <div className="relative flex w-full flex-col items-center justify-center my-auto pt-7 pb-4 sm:w-auto sm:py-4 max-sm:[@media(max-height:680px)]:pt-3">
            <div
              data-testid="draw-tear-banner"
              className={`absolute top-0 z-40 h-7 flex items-center justify-center transition-all duration-200 sm:static sm:mb-8 max-sm:[@media(max-height:680px)]:static ${
                tearStatus.progress > 0.01
                  ? 'opacity-100 translate-y-0'
                  : 'opacity-0 translate-y-1 pointer-events-none'
              }`}
            >
              <span className="px-3.5 py-1 rounded-full bg-[#fff8e4] border border-[#dfc074] text-xs font-bold text-[#8c5d0c] shadow-xs">
                {tearStatus.direction === 'rtl'
                  ? `← 右向左撕开 ${Math.round(tearStatus.progress * 100)}%`
                  : `左向右撕开 ${Math.round(tearStatus.progress * 100)}% →`}
              </span>
            </div>

            <div className="relative flex w-[calc(100vw-1rem)] max-w-[27rem] items-center justify-center sm:w-auto sm:max-w-none sm:gap-12">
              <button
                type="button"
                data-testid="btn-prev-pack"
                onClick={() => stepCarouselPack(-1)}
                className="absolute left-0 z-40 sm:static w-10 h-10 rounded-full bg-[#fbf9f4]/75 hover:bg-[#fbf9f4] border border-[#ded5c3] hover:border-[#b8892e] text-[#6d614f] hover:text-[#1f1912] flex items-center justify-center text-lg transition-all shadow-xs cursor-pointer"
                title="切换上一款卡包"
                aria-label="上一款卡包"
              >
                ‹
              </button>

              <div className="relative">
                {/* leakRarity kept neutral ('R') so tearing NEVER spoils UR/EX pull results beforehand */}
                <TactilePack3D
                  pack={selectedPack}
                  size="md"
                  leakRarity="R"
                  canTear={affordInfo.ok}
                  reducedMotion={reducedMotion}
                  hidePeekingEdge
                  resetKey={packResetKey}
                  demoRipCommand={demoRip}
                  onTearStateChange={setTearStatus}
                  onTearComplete={handleTearComplete}
                />

                <div className="absolute -bottom-2 -right-4 z-40 pointer-events-none">
                  {affordInfo.usesInventory ? (
                    <span className="inline-flex items-center px-3 py-1 rounded-full bg-[#1f1a14] text-[#ffebb0] border border-[#c99b3c] font-mono-archival text-xs font-extrabold shadow-md">
                      ×{packInventory[selectedPack.id] ?? 0}
                    </span>
                  ) : affordInfo.cost > 0 ? (
                    <span
                      className={`inline-flex items-center px-3 py-1 rounded-full font-mono-archival text-xs font-extrabold shadow-md border ${
                        coins >= affordInfo.cost
                          ? 'bg-[#1f1a14] text-[#ffebb0] border-[#3d311f]'
                          : 'bg-[#9c3224] text-white border-[#782216]'
                      }`}
                    >
                      🪙 {affordInfo.cost}
                    </span>
                  ) : (
                    <span className="inline-flex items-center px-2.5 py-1 rounded-full bg-[#5b338a] text-white text-[11px] font-bold shadow-md">
                      限定
                    </span>
                  )}
                </div>
              </div>

              <button
                type="button"
                data-testid="btn-next-pack"
                onClick={() => stepCarouselPack(1)}
                className="absolute right-0 z-40 sm:static w-10 h-10 rounded-full bg-[#fbf9f4]/75 hover:bg-[#fbf9f4] border border-[#ded5c3] hover:border-[#b8892e] text-[#6d614f] hover:text-[#1f1912] flex items-center justify-center text-lg transition-all shadow-xs cursor-pointer"
                title="切换下一款卡包"
                aria-label="下一款卡包"
              >
                ›
              </button>
            </div>

            <div className="mt-5 w-full max-w-68 text-center sm:mt-7 sm:w-auto sm:max-w-none max-sm:[@media(max-height:680px)]:order-first max-sm:[@media(max-height:680px)]:mt-0">
              <div className="text-[12px] text-[#857967] tracking-[0.06em]">
                {affordInfo.ok ? (
                  <div className="flex flex-col-reverse gap-2 sm:block">
                    <span>
                      {affordInfo.count < selectedPack.cardsPerPack
                        ? `本包仅剩 ${affordInfo.count} 张可抽 · 实付 ${affordInfo.cost} 币`
                        : '滑动顶部封口撕开'}
                      <span className="hidden sm:inline"> · </span>
                    </span>
                    <button
                      type="button"
                      data-testid="btn-open-selected-pack"
                      onClick={triggerAutoRip}
                      className="min-h-11 w-full rounded-full bg-[#292117] px-4 font-semibold text-sm text-[#fff5df] cursor-pointer active:bg-[#453621] sm:min-h-0 sm:w-auto sm:rounded-none sm:bg-transparent sm:px-0 sm:text-inherit sm:underline sm:decoration-[#c7b699] sm:hover:text-[#1f1912] sm:active:bg-transparent"
                    >
                      点击直接拆包
                      {!affordInfo.usesInventory && affordInfo.cost > 0 && (
                        <span className="hidden max-sm:[@media(max-height:680px)]:inline"> · {affordInfo.cost} 币</span>
                      )}
                    </button>
                  </div>
                ) : affordInfo.reason === 'funds' && stipendAvailable ? (
                  <button
                    type="button"
                    onClick={onClaimStipend}
                    className="min-h-11 px-4 py-1.5 rounded-full bg-[#9c6916] hover:bg-[#b57b1b] text-[#fffaf0] text-xs font-bold shadow-xs cursor-pointer sm:min-h-0"
                  >
                    馆藏币不足 · 点击免费领取 +600 币津贴
                  </button>
                ) : (
                  <span className="text-[#7a44ad] font-medium" role="status">
                    {affordInfo.reason === 'unavailable' ? selectedPack.obtainHint : PACK_BLOCK_COPY[affordInfo.reason]}
                  </span>
                )}
                {openNotice && <p className="mt-2 font-medium text-[#a04733]" role="status">{openNotice}</p>}
              </div>
            </div>
          </div>

          <section
            aria-labelledby="owned-pack-heading"
            data-testid="owned-packs-tray"
            className="mb-5 w-full max-w-4xl border-t border-[#ddd2bd] pt-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <h2 id="owned-pack-heading" className="text-base font-bold tracking-[0.03em] text-[#2b2217]">
                  我的卡包
                </h2>
                {recentInventoryPackIds.some((id) => (packInventory[id] ?? 0) > 0) && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#fff3d6] border border-[#dfc074] px-2 py-0.5 text-[10.5px] font-bold text-[#8a5b0c]">
                    ✦ 新礼匣入库
                  </span>
                )}
              </div>
              <span className="font-mono-archival text-xs font-semibold tabular-nums text-[#705d3b]">
                库存 {totalInventoryPacks} 包 · {inventoryPackIds.length} 款
              </span>
            </div>
            {inventoryPackIds.length === 0 ? (
              <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-dashed border-[#d9ceb8] bg-[#fbf9f4]/75 px-4 py-3 text-xs text-[#6d6253]">
                <span>当前暂无待拆库存卡包。完成晋升、羁绊与成就可免费获赠限定礼匣。</span>
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playClick();
                    setShelfTab('permanent');
                    setPackDrawerOpen(true);
                  }}
                  className="font-semibold text-[#875c14] underline decoration-[#ccb68c] hover:text-[#4e3307] cursor-pointer"
                >
                  浏览 25 款货架卡包
                </button>
              </div>
            ) : (
              <ul className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {inventoryPackIds.map((id) => {
                  const pack = PACK_MAP[id];
                  if (!pack) return null;
                  const qty = packInventory[id] ?? 0;
                  const access = canOpenPack(id);
                  const selected = selectedPackId === id;
                  const isNew = recentInventoryPackIds.includes(id);
                  const tierMeta = PACK_TIER_META[pack.tier];
                  const shimmer = getPackShimmerMeta(pack);
                  const canExchange = !access.usesInventory && Boolean(onExchangeUnusablePack);
                  return (
                    <li key={id} className="min-w-0 relative">
                      <button
                        type="button"
                        data-testid={`owned-pack-${id}`}
                        aria-pressed={selected}
                        onClick={() => {
                          if (openingRef.current) return;
                          selectPack(id);
                          window.scrollTo({ top: 0, behavior: reducedMotion ? 'instant' : 'smooth' });
                          stageHeadingRef.current?.focus({ preventScroll: true });
                        }}
                        className={`pack-inventory-tile flex min-h-[108px] w-full items-center gap-3.5 rounded-2xl border px-3.5 py-2.5 text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#8c661e] ${
                          selected
                            ? 'border-[#b88628] bg-[#fff9ea] shadow-[0_12px_28px_rgba(148,108,32,0.16)]'
                            : 'border-[#dfd5c1] bg-[#fbf9f4]/95 hover:border-[#b88b34] hover:shadow-[0_10px_22px_rgba(52,40,22,0.09)]'
                        } ${isNew && !reducedMotion ? 'pack-inventory-new' : ''}`}
                      >
                        <PackThumbnail
                          pack={pack}
                          quantity={qty}
                          size="md"
                          selected={selected}
                          isNew={isNew}
                          reducedMotion={reducedMotion}
                        />
                        <span className="min-w-0 flex-1 flex flex-col justify-between self-stretch py-0.5">
                          <span>
                            <span className={`flex items-center gap-1.5 ${canExchange ? 'pr-16' : ''}`}>
                              <span className="text-[13px] font-bold text-[#1f1912] truncate">
                                {pack.name}
                              </span>
                            </span>
                            <span className="mt-1 flex flex-wrap items-center gap-1.5">
                              <span
                                className="inline-flex items-center rounded px-1.5 py-[1px] text-[9.5px] font-bold"
                                style={{
                                  color: tierMeta.color,
                                  backgroundColor: `${tierMeta.color}14`,
                                }}
                              >
                                {tierMeta.label}
                              </span>
                              {shimmer.badgeLabel && (
                                <span
                                  className="inline-flex items-center rounded px-1.5 py-[1px] text-[9.5px] font-bold"
                                  style={{
                                    color: shimmer.badgeColor,
                                    backgroundColor: `${shimmer.badgeColor}14`,
                                  }}
                                >
                                  {shimmer.badgeLabel}
                                </span>
                              )}
                            </span>
                          </span>
                          <span className="mt-2 flex items-center justify-between gap-2">
                            <span
                              className={`text-[11px] font-medium ${
                                access.ok
                                  ? access.usesInventory
                                    ? 'text-[#6c5222]'
                                    : 'text-[#4e606e]'
                                  : 'text-[#8c5a3c]'
                              }`}
                            >
                              {selected
                                ? access.ok && access.usesInventory
                                  ? `已置桌台 · 可拆 ${access.count} 张`
                                  : '已置桌台'
                                : access.ok
                                  ? access.usesInventory
                                    ? `免费启封 · ${access.count} 张`
                                    : `可另购 · ${access.cost} 币`
                                  : access.reason === 'complete'
                                    ? '图鉴已满 · 纪念留存'
                                    : access.reason === 'capacity' || access.reason === 'funds'
                                      ? '余池不足 · 可典藏折换'
                                      : '保底卡池已空'}
                            </span>
                            <span className="shrink-0 inline-flex items-center rounded-full bg-[#241d15] px-2 py-0.5 font-mono-archival text-[11px] font-extrabold tabular-nums text-[#ffebb3]">
                              ×{qty}
                            </span>
                          </span>
                        </span>
                      </button>
                      {canExchange && (
                        <button
                          type="button"
                          data-testid={`btn-exchange-pack-${id}`}
                          onClick={(event) => {
                            event.stopPropagation();
                            soundEngine.playClick();
                            onExchangeUnusablePack?.(id);
                          }}
                          className="absolute right-3 top-2.5 z-20 rounded-full border border-[#d6b365] bg-[#fff5d8] px-2.5 py-0.5 text-[10px] font-bold text-[#7d520c] hover:bg-[#ffebb8] cursor-pointer"
                          title="剩余人物不足以完整拆包，可将此礼匣折换为馆藏币"
                        >
                          典藏折换
                        </button>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          <div className="flex flex-wrap items-center justify-center gap-2">
            <button
              type="button"
              data-testid="btn-open-pack-drawer"
              onClick={() => {
                soundEngine.playClick();
                setPackDrawerOpen(true);
              }}
              className="px-4 py-2 rounded-full bg-[#fbf9f4]/88 hover:bg-[#fbf9f4] border border-[#dad0bc] hover:border-[#b8892e] text-xs font-semibold text-[#473e31] shadow-[0_4px_14px_rgba(48,38,22,0.06)] transition-all cursor-pointer flex items-center gap-1.5"
            >
              <span>货架换包</span>
              <span className="font-mono-archival text-[10.5px] text-[#8c661e]">
                {selectedPack.name}
              </span>
            </button>

            <button
              type="button"
              data-testid="btn-showcase-newton-ur"
              onClick={onPreviewNewton}
              className="px-4 py-2 rounded-full bg-[#fff8e4]/90 hover:bg-[#fff2cc] border border-[#dfc074] text-xs font-bold text-[#7d520a] shadow-[0_4px_14px_rgba(168,122,28,0.1)] transition-all cursor-pointer"
            >
              ✦ 试看牛顿 UR 演出
            </button>

            {onOpenUrTheater && (
              <button
                type="button"
                data-testid="btn-open-ur-theater"
                onPointerEnter={CharacterCard3D.preload}
                onClick={() => {
                  soundEngine.playClick();
                  onOpenUrTheater();
                }}
                className="px-4 py-2 rounded-full bg-[#1f1a14]/92 hover:bg-[#33291d] border border-[#c99b3c] text-xs font-bold text-[#ffebb3] shadow-[0_4px_14px_rgba(32,24,12,0.16)] transition-all cursor-pointer"
              >
                ▶ 群星放映室 · UR & SSR 赏析
              </button>
            )}
          </div>
        </div>
      )}

      {/* ================= FLOATING PACK BOUTIQUE DRAWER ================= */}
      {(phase === 'sealed' || phase === 'opening') && packDrawerOpen && (
        <div
          data-testid="pack-boutique-drawer"
          onClick={() => setPackDrawerOpen(false)}
          className="fixed inset-0 z-50 bg-[#e6dfd0]/80 backdrop-blur-md flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-3xl max-h-[82vh] rounded-[24px] bg-[#fbf9f4] border border-[#d6cab2] shadow-[0_28px_72px_rgba(44,34,20,0.22)] overflow-hidden flex flex-col"
          >
            <div className="px-5 sm:px-6 py-4 bg-[#f4efe4] border-b border-[#e2d8c5] flex items-center justify-between gap-3">
              <div>
                <div className="font-mono-archival text-[10px] tracking-[0.2em] uppercase text-[#946b20] font-semibold">
                  BOOSTER BOUTIQUE · 25 COLLECTIBLE PACKS
                </div>
                <h2 className="text-lg font-bold text-[#1f1912]">档案馆卡包货架</h2>
              </div>

              <div className="flex items-center gap-2">
                {stipendAvailable && (
                  <button
                    type="button"
                    onClick={onClaimStipend}
                    className="px-3 py-1.5 rounded-full bg-[#fbf9f4] hover:bg-[#efe7d5] border border-[#d6c9ae] text-xs font-semibold text-[#8a6118] cursor-pointer"
                  >
                    🪙 免费领 +600 币
                  </button>
                )}
                <button
                  type="button"
                  data-testid="close-pack-drawer"
                  onClick={() => setPackDrawerOpen(false)}
                  className="w-8 h-8 rounded-full bg-[#fbf9f4] hover:bg-[#ebe3d2] border border-[#d9ceb8] text-[#4a4135] font-bold flex items-center justify-center cursor-pointer"
                >
                  ×
                </button>
              </div>
            </div>

            <div className="px-5 sm:px-6 py-3 border-b border-[#ebe3d3] flex flex-wrap items-center gap-1.5 bg-[#faf7f0]">
              {[
                { id: 'permanent' as const, label: '常驻货架 (6)' },
                { id: 'rotating' as const, label: '随机货架 (4)' },
                { id: 'inventory' as const, label: `礼匣库存 (${totalInventoryPacks})` },
                { id: 'all' as const, label: '全部 25 款' },
              ].map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setShelfTab(t.id)}
                  className={`px-3 py-1 rounded-full text-xs font-semibold border transition-all cursor-pointer ${
                    shelfTab === t.id
                      ? 'bg-[#211c15] text-[#faf5ea] border-[#211c15]'
                      : 'bg-[#fbf9f4] text-[#5e5446] border-[#dcd1bc] hover:border-[#b58b35]'
                  }`}
                >
                  {t.label}
                </button>
              ))}

              {shelfTab === 'rotating' && (
                <button
                  type="button"
                  onClick={onRefreshRotating}
                  className="ml-auto px-3 py-1 rounded-full bg-[#eef6f8] hover:bg-[#dff0f4] border border-[#a9d4de] text-xs font-bold text-[#1a6e82] cursor-pointer"
                >
                  ↻ 免费刷新货架
                </button>
              )}
            </div>

            <div className="p-4 sm:p-5 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {shelfPacks.length === 0 ? (
                <div className="sm:col-span-2 py-12 text-center text-xs text-[#7a6f5e]">
                  当前暂无待拆礼匣，前往「荣誉殿堂」升级或点亮羁绊即可免费获赠限定卡包！
                </div>
              ) : (
                shelfPacks.map((p) => {
                  const isSel = p.id === selectedPackId;
                  const invQty = packInventory[p.id] ?? 0;
                  const { cost } = canOpenPack(p.id);
                  const shimmer = getPackShimmerMeta(p);
                  const tierMeta = PACK_TIER_META[p.tier];
                  return (
                    <button
                      key={p.id}
                      type="button"
                      data-testid={`shelf-pack-${p.id}`}
                      onClick={() => {
                        if (openingRef.current) return;
                        selectPack(p.id);
                        setPackDrawerOpen(false);
                      }}
                      className={`pack-inventory-tile w-full text-left p-3 rounded-2xl border transition-all cursor-pointer flex items-center gap-3.5 ${
                        isSel
                          ? 'bg-[#fff9e8] border-[#c9962e] shadow-xs ring-1 ring-[#c9962e]/30'
                          : 'bg-[#fbf9f4] hover:bg-[#f5f0e5] border-[#e5dcc9]'
                      }`}
                    >
                      <PackThumbnail
                        pack={p}
                        quantity={Math.max(1, invQty)}
                        size="sm"
                        selected={isSel}
                        isNew={recentInventoryPackIds.includes(p.id)}
                        reducedMotion={reducedMotion}
                      />

                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <span className="text-[13px] font-bold text-[#1f1912] truncate">
                            {p.name}
                          </span>
                          {shimmer.badgeLabel && (
                            <span
                              className="shrink-0 text-[9.5px] px-1.5 py-0.2 rounded font-bold"
                              style={{
                                color: shimmer.badgeColor,
                                backgroundColor: `${shimmer.badgeColor}15`,
                              }}
                            >
                              ✦闪
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-[#6d6253] truncate mt-0.5">{p.tagline}</p>
                        <div className="mt-1 flex items-center gap-2 text-[10px] font-mono-archival text-[#8a7d6a]">
                          <span>{tierMeta.label}</span>
                          <span>·</span>
                          <span>{p.visual.serialCode}</span>
                        </div>
                      </div>

                      <div className="shrink-0 text-right">
                        {invQty > 0 ? (
                          <span className="inline-block px-2.5 py-1 rounded-full bg-[#fff3cc] border border-[#ddb34e] text-[#85570a] text-[11px] font-bold">
                            库存 ×{invQty}
                          </span>
                        ) : cost > 0 ? (
                          <span
                            className={`text-xs font-mono-archival font-bold ${
                              coins >= cost ? 'text-[#8c6114]' : 'text-[#b5483a]'
                            }`}
                          >
                            🪙 {cost}
                          </span>
                        ) : (
                          <span className="text-[10.5px] font-semibold text-[#7a44ad]">
                            {p.cost > 0 ? '未上架' : '限定'}
                          </span>
                        )}
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}

      {/* ================= VIEW 2: CRISP PACK UNSEAL TRANSITION ================= */}
      {phase === 'extracting' && results && (
        <PackUnsealStage
          pack={selectedPack}
          totalCards={results.length}
          runId={runId}
          onComplete={() => dispatch({ type: 'extracted', runId, reducedMotion })}
        />
      )}

      {/* ================= VIEW 3: SEQUENTIAL CARD-FIRST REVEAL STAGE ================= */}
      {currentReveal && results && inCardSequence && (
        <RevealPresentationProvider value={presentationValue}>
          <div
            data-testid="pack-card-sequence"
            data-reveal-phase={phase}
            data-reveal-index={revealIndex}
            data-reveal-rarity={currentReveal.character.rarity}
            onPointerDown={handleStagePointerDown}
            onClick={handleStageClick}
            onKeyDown={handleRevealKeyDown}
            className={`relative flex-1 w-full min-h-[calc(100vh-4rem)] flex flex-col items-center justify-center ${
              phase === 'inspecting' ? 'cursor-pointer' : ''
            }`}
          >
            {/* Floating Whisper-Quiet Top Sequence HUD (progress pips + refined skip controls) */}
            <div
              data-no-stage-advance
              className={`fixed inset-x-0 z-[60] pointer-events-none flex items-center justify-between gap-2 px-3 sm:px-6 transition-[top] duration-300 ${
                isDarkHud ? 'top-3.5 sm:top-5' : 'top-[4.35rem] sm:top-[4.6rem]'
              }`}
            >
              {/* Left: Minimal Archival Counter + Non-Spoiling Revealed Rarity Pips */}
              <div
                ref={revealProgressRef}
                role="status"
                aria-live="polite"
                tabIndex={-1}
                data-testid="pack-reveal-progress"
                className={`pointer-events-auto inline-flex items-center gap-2.5 rounded-full px-3 py-1.5 transition-colors duration-300 focus:outline-none ${
                  isDarkHud ? 'reveal-hud-pill-dark' : 'reveal-hud-pill-light'
                }`}
              >
                <span className="font-mono-archival text-[11px] font-bold tracking-[0.14em] tabular-nums">
                  <span className="sr-only">揭晓进度 </span>
                  {String(revealIndex + 1).padStart(2, '0')} / {String(results.length).padStart(2, '0')}
                </span>

                {results.length > 1 && (
                  <span className="hidden min-[380px]:inline-flex items-center gap-1" aria-hidden="true">
                    {results.map((card, idx) => {
                      const isRevealed = idx < revealIndex || (idx === revealIndex && phase !== 'performing');
                      const isCurrent = idx === revealIndex;
                      const pipColor = isRevealed
                        ? isDarkHud
                          ? RARITY_PIP_COLORS[card.character.rarity].dark
                          : RARITY_PIP_COLORS[card.character.rarity].light
                        : isDarkHud
                          ? 'rgba(255, 244, 218, 0.25)'
                          : 'rgba(130, 114, 90, 0.26)';
                      return (
                        <span
                          key={card.character.id}
                          className="rounded-full transition-all duration-300"
                          style={{
                            width: isCurrent ? '12px' : '5px',
                            height: '5px',
                            backgroundColor: isCurrent && !isRevealed
                              ? isDarkHud
                                ? 'rgba(255, 246, 224, 0.72)'
                                : '#6e604c'
                              : pipColor,
                            opacity: isCurrent ? 1 : isRevealed ? 0.92 : 0.65,
                          }}
                        />
                      );
                    })}
                  </span>
                )}
              </div>

              {/* Right: Clean, Unobtrusive Skip Controls (only when relevant) */}
              <div className="pointer-events-auto flex items-center gap-1.5">
                {showSkipCurrentBtn && (
                  <button
                    type="button"
                    data-testid="btn-skip-current"
                    onClick={() => skipPerformance(false)}
                    className={`min-h-9 sm:min-h-8 px-3 sm:px-3.5 rounded-full text-[11.5px] font-semibold tracking-[0.06em] transition-colors cursor-pointer ${
                      isDarkHud
                        ? 'reveal-hud-pill-dark hover:bg-white/20'
                        : 'reveal-hud-pill-light hover:bg-[#f2eadb]'
                    }`}
                  >
                    跳过演出
                  </button>
                )}
                {showSkipRemainingBtn && (
                  <button
                    type="button"
                    data-testid="btn-skip-remaining"
                    onClick={() => skipPerformance(true)}
                    className={`min-h-9 sm:min-h-8 px-3 sm:px-3.5 rounded-full text-[11.5px] font-semibold tracking-[0.04em] transition-colors cursor-pointer ${
                      isDarkHud
                        ? 'bg-black/30 hover:bg-white/15 border border-white/18 text-[#e8dcc4]'
                        : 'bg-[#fbf9f4]/68 hover:bg-[#f2eadb] border border-[#d6c9b0]/75 text-[#6b5c47]'
                    }`}
                  >
                    跳过余下动画
                  </button>
                )}
              </div>
            </div>

            {/* Active Card Stage: Fullscreen Exclusive Director (UR/SSR/EX) OR Tiered Museum Stage (N/R/SR) */}
            {requestedDirector && Director === undefined ? (
              <p role="status" className="text-sm text-[#6d6253]">正在加载演出…</p>
            ) : Director ? (
              <Director
                key={`${runId}-${revealIndex}`}
                character={currentReveal.character}
                finish={currentReveal.finish}
                isNew
                pack={selectedPack}
                totalCards={results.length}
                runId={runId}
                reducedMotion={reducedMotion}
                onReachedTriumph={finishPerformance}
                onViewAllResults={advanceCard}
                onDrawAgain={advanceCard}
              />
            ) : (
              <StandardTierRevealStage
                key={`${runId}-${revealIndex}`}
                character={currentReveal.character}
                finish={currentReveal.finish}
                phase={phase}
                runId={runId}
                cardIndex={revealIndex}
                flipped={revealFlipped}
                onFlipChange={setCardSide}
                reducedMotion={reducedMotion}
                onEntranceComplete={finishPerformance}
                onExitComplete={completeExit}
              />
            )}

            {/* Minimal Bottom Hold Bar — glides in quietly ONLY once card is poised in Hold */}
            <div
              data-no-stage-advance
              aria-hidden={phase !== 'inspecting'}
              className={`reveal-hold-bar fixed bottom-4 sm:bottom-6 inset-x-0 z-[55] flex flex-col items-center gap-1.5 px-4 pointer-events-none ${
                phase === 'inspecting'
                  ? 'opacity-100 translate-y-0'
                  : 'opacity-0 translate-y-2.5'
              }`}
            >
              <div className={`flex items-center justify-center gap-2.5 ${phase === 'inspecting' ? 'pointer-events-auto' : 'pointer-events-none'}`}>
                <button
                  type="button"
                  data-testid="btn-flip-reveal-card"
                  disabled={phase !== 'inspecting'}
                  onClick={toggleActiveCardFlip}
                  className="reveal-ghost-action"
                >
                  {activeFlipped ? '翻回正面' : '翻看背面'}
                </button>

                <button
                  key={`next-${runId}-${revealIndex}`}
                  type="button"
                  data-testid="btn-next-reveal"
                  disabled={phase !== 'inspecting'}
                  onClick={(event) => {
                    if (event.detail <= 1) advanceCard();
                  }}
                  className="reveal-advance-cue"
                >
                  <span>{hasNextCard ? '下一张' : '查看本包总览'}</span>
                  <span aria-hidden="true" className="text-sm leading-none opacity-85">→</span>
                </button>
              </div>

              <p className="hidden sm:block text-[10.5px] tracking-[0.08em] text-[#8a7d6a] select-none max-sm:[@media(max-height:700px)]:hidden">
                拖动倾斜赏光 · 点击卡面翻转 · 点击空白处或按 → 继续
              </p>
            </div>
          </div>
        </RevealPresentationProvider>
      )}

      {/* ================= VIEW 4: CONCISE EXHIBITION RESULTS OVERVIEW ================= */}
      {phase === 'results' && results && (
        <div
          data-testid="pack-results-tray"
          className="mx-auto flex w-full max-w-5xl flex-col items-center px-4 py-6 sm:px-8 sm:py-8"
        >
          <div className="text-center select-none">
            <div className="font-mono-archival text-[10px] tracking-[0.24em] uppercase text-[#94712d]">
              {selectedPack.visual.serialCode} · {selectedPack.name}
            </div>
            <h2
              ref={resultsHeadingRef}
              tabIndex={-1}
              className="mt-1 text-2xl sm:text-[28px] font-bold tracking-[0.06em] text-[#1e1913] focus:outline-none"
            >
              本包典藏 · {results.length} 张
            </h2>

            {resultsRaritySummary.length > 0 && (
              <div className="mt-2 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 font-mono-archival text-[11px] font-semibold">
                {resultsRaritySummary.map(({ rarity, count }) => (
                  <span
                    key={rarity}
                    className="inline-flex items-center gap-1"
                    style={{ color: RARITY_PIP_COLORS[rarity].text }}
                  >
                    <span
                      aria-hidden="true"
                      className="w-1.5 h-1.5 rounded-full"
                      style={{ backgroundColor: RARITY_PIP_COLORS[rarity].light }}
                    />
                    {rarity} ×{count}
                  </span>
                ))}
              </div>
            )}
          </div>

          <ul
            className={`mt-6 sm:mt-7 grid w-full justify-items-center gap-3.5 sm:gap-4 ${
              results.length === 1
                ? 'grid-cols-1'
                : results.length <= 3
                  ? 'grid-cols-2 sm:grid-cols-3 max-w-2xl'
                  : 'grid-cols-2 sm:grid-cols-3 md:grid-cols-5'
            }`}
          >
            {results.map((item, index) => {
              const auraClass =
                item.character.rarity === 'UR'
                  ? 'results-card-aura-ur'
                  : item.character.rarity === 'EX'
                    ? 'results-card-aura-ex'
                    : item.character.rarity === 'SSR'
                      ? 'results-card-aura-ssr'
                      : item.character.rarity === 'SR'
                        ? 'results-card-aura-sr'
                        : '';
              return (
                <li
                  key={item.character.id}
                  className={`w-full max-w-44 ${reducedMotion ? '' : 'results-card-unfurl'}`}
                  style={reducedMotion ? undefined : { animationDelay: `${index * 36}ms` }}
                >
                  <button
                    type="button"
                    data-testid={`result-card-${index}`}
                    data-rarity={item.character.rarity}
                    aria-label={`查看 ${item.character.name} 卡牌`}
                    onClick={() => {
                      setInspectResultItem(item);
                      setInspectResultFlipped(false);
                      soundEngine.playClick();
                    }}
                    className={`results-card-tile block w-full cursor-pointer rounded-[0.6rem] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#9a7020] ${auraClass}`}
                  >
                    <CharacterCardThumbnail character={item.character} finish={item.finish} />
                  </button>
                  <div className="mt-1.5 flex items-center justify-between px-0.5 text-[10.5px] font-mono-archival text-[#7a6b55]">
                    <span style={{ color: RARITY_PIP_COLORS[item.character.rarity].text }} className="font-bold">
                      {item.character.rarity}
                    </span>
                    <span>+{item.xpGained} XP</span>
                  </div>
                </li>
              );
            })}
          </ul>

          <div className="mt-7 sm:mt-8 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              className="reveal-advance-cue"
              data-testid="btn-draw-again"
              onClick={handleResetToSealed}
            >
              再拆一包
            </button>
            <button
              type="button"
              className="reveal-ghost-action"
              onClick={() => {
                soundEngine.playClick();
                onJumpToVault();
              }}
            >
              前往人物藏馆
            </button>
          </div>
        </div>
      )}

      {/* ================= 3D CARD INSPECTION DIALOG FROM OVERVIEW ================= */}
      {inspectResultItem && (
        <MuseumDialog label={inspectResultItem.character.name} onClose={() => setInspectResultItem(null)}>
          <div className="flex flex-col items-center px-1.5 pb-4 pt-12 min-[375px]:px-4 sm:px-10">
            <CharacterCard3D
              character={inspectResultItem.character}
              finish={inspectResultItem.finish}
              flipped={inspectResultFlipped}
              onFlipChange={setInspectResultFlipped}
              reducedMotion={reducedMotion}
              entryGlint={!reducedMotion}
            />
            <button
              type="button"
              className="reveal-advance-cue mt-5"
              onClick={() => {
                soundEngine.playCardFlip();
                setInspectResultFlipped((flipped) => !flipped);
              }}
            >
              {inspectResultFlipped ? '翻回正面' : '翻看背面'}
            </button>
          </div>
        </MuseumDialog>
      )}
    </section>
  );
};
