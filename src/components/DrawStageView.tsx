import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { SSR_FINISH_LABELS } from '../cards/ssr/ssrCraftFactory';
import {
  getStandardThumbnailStyle,
  isStandardTierRarity,
} from '../cards/standard/standardTierProfiles';
import { PACKS, PACK_MAP, PACK_TIER_META } from '../config/packs';
import { RARITY_DISPLAY_META } from '../data/charactersCatalog';
import { soundEngine } from '../engine/soundEngine';
import type { DrawnCharacterResult, PackAccess, PackBlock, PackOpening, PackQuote } from '../hooks/useMuseumGameState';
import { resolveLowTierFlipEffect } from '../reveal/lowTierFlipMeta';
import { resolveRevealDirector } from '../reveal/revealRegistry';
import type { PackDefinition, PackId } from '../types/game';
import { CharacterCard3D } from './CharacterCard3D';
import {
  getPackShimmerMeta,
  TactilePack3D,
  type TearDirection,
  type TearStatusSnapshot,
} from './TactilePack3D';

type ShelfTab = 'permanent' | 'rotating' | 'inventory' | 'all';
type DrawFlowPhase = 'sealed' | 'normal-extracting' | 'cinematic-reveal' | 'pack-results';

const PACK_BLOCK_COPY: Record<Exclude<PackBlock, 'unavailable'>, string> = {
  complete: '200 位人物已全部集齐，馆藏币与礼匣库存已保留。',
  guarantee: '剩余人物无法满足此包保底，馆藏币与礼匣库存已保留。',
  capacity: '符合此包条件的未收藏人物不足，礼匣库存已保留。可换其他卡包。',
  funds: '馆藏币不足，可换价格更低的卡包。',
  changed: '可抽张数、价格或库存已更新，请确认后再拆。',
};

interface DrawStageViewProps {
  coins: number;
  rotatingShelfIds: PackId[];
  packInventory: Partial<Record<PackId, number>>;
  reducedMotion?: boolean;
  canOpenPack: (packId: PackId) => PackAccess;
  stipendAvailable: boolean;
  onOpenPack: (packId: PackId, quote: PackQuote) => Promise<PackOpening>;
  onRefreshRotating: () => void;
  onClaimStipend: () => void;
  onJumpToVault: () => void;
  onPreviewNewton: () => void;
  onOpenUrTheater?: () => void;
}

export const DrawStageView: React.FC<DrawStageViewProps> = ({
  coins,
  rotatingShelfIds,
  packInventory,
  reducedMotion = false,
  canOpenPack,
  stipendAvailable,
  onOpenPack,
  onRefreshRotating,
  onClaimStipend,
  onJumpToVault,
  onPreviewNewton,
  onOpenUrTheater,
}) => {
  const [shelfTab, setShelfTab] = useState<ShelfTab>('permanent');
  const [packDrawerOpen, setPackDrawerOpen] = useState(false);
  const [selectedPackId, setSelectedPackId] = useState<PackId>('domain-math-science');

  const [phase, setPhase] = useState<DrawFlowPhase>('sealed');
  const [openNotice, setOpenNotice] = useState('');
  const [runId, setRunId] = useState(0);
  const [packResetKey, setPackResetKey] = useState(0);
  const [demoRip, setDemoRip] = useState<{ id: number; direction: TearDirection } | null>(null);
  const [tearStatus, setTearStatus] = useState<TearStatusSnapshot>({
    progress: 0,
    direction: null,
    tornOff: false,
    isTearing: false,
  });

  // Pull results & flip states
  const [results, setResults] = useState<DrawnCharacterResult[]>([]);
  const [revealedMask, setRevealedMask] = useState<boolean[]>([]);
  const [freshFlipMask, setFreshFlipMask] = useState<boolean[]>([]);
  const [inspectResultItem, setInspectResultItem] = useState<DrawnCharacterResult | null>(null);
  const [inspectResultFlipped, setInspectResultFlipped] = useState(false);
  const openingRef = useRef(false);
  const mountedRef = useRef(false);
  const normalExtractTimerRef = useRef<number | null>(null);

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

  const stepCarouselPack = (delta: number) => {
    if (openingRef.current) return;
    soundEngine.playClick();
    const list = carouselPool.length > 0 ? carouselPool : PACKS.map((p) => p.id);
    const idx = list.indexOf(selectedPackId);
    const nextIdx = idx < 0 ? 0 : (idx + delta + list.length) % list.length;
    setSelectedPackId(list[nextIdx]);
    setOpenNotice('');
    setPackResetKey((k) => k + 1);
  };

  const clearNormalTimer = useCallback(() => {
    if (normalExtractTimerRef.current !== null) {
      window.clearTimeout(normalExtractTimerRef.current);
      normalExtractTimerRef.current = null;
    }
  }, []);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      clearNormalTimer();
    };
  }, [clearNormalTimer]);

  const handleTearComplete = useCallback(async () => {
    if (openingRef.current || !affordInfo.ok) return;
    openingRef.current = true;
    setOpenNotice('');
    let outcome: PackOpening;
    try {
      outcome = await onOpenPack(selectedPackId, affordInfo);
    } catch {
      if (mountedRef.current) {
        setOpenNotice('馆藏进度暂时无法保存，请重试。');
        setPackResetKey((k) => k + 1);
      }
      return;
    } finally {
      openingRef.current = false;
    }
    if (!mountedRef.current) return;
    if ('reason' in outcome) {
      setOpenNotice(outcome.reason === 'unavailable' ? '卡包已下架或库存已用完。' : PACK_BLOCK_COPY[outcome.reason]);
      setPackResetKey((k) => k + 1);
      return;
    }
    const drawn = outcome.cards;

    clearNormalTimer();
    const nextRun = Date.now();
    setRunId(nextRun);
    setResults(drawn);
    setRevealedMask(drawn.map(() => false));
    setFreshFlipMask(drawn.map(() => false));

    const topItem = drawn[drawn.length - 1];
    const director = resolveRevealDirector(topItem.character);

    if (director) {
      // Hand off seamlessly to the resolved reveal director (Newton 4-act / Generic UR / EX Anomaly)
      setPhase('cinematic-reveal');
    } else {
      // Standard pack: neutral physical slide-out -> multi-card reveal tray
      setPhase('normal-extracting');
      soundEngine.playCardExtractSlide();
      normalExtractTimerRef.current = window.setTimeout(
        () => {
          setPhase('pack-results');
          normalExtractTimerRef.current = null;
        },
        reducedMotion ? 360 : 1180
      );
    }
  }, [affordInfo, clearNormalTimer, onOpenPack, reducedMotion, selectedPackId]);

  const handleResetToSealed = useCallback(() => {
    clearNormalTimer();
    soundEngine.stopCinematicAudio();
    setPhase('sealed');
    setDemoRip(null);
    setPackResetKey((k) => k + 1);
    setTearStatus({ progress: 0, direction: null, tornOff: false, isTearing: false });
  }, [clearNormalTimer]);

  const handleCinematicTriumph = useCallback(() => {
    // Mark climax card as already revealed in the full-pack tray
    setRevealedMask((prev) => prev.map((_, idx) => idx === prev.length - 1));
  }, []);

  const triggerAutoRip = () => {
    if (openingRef.current || !affordInfo.ok) return;
    setDemoRip((prev) => ({
      id: (prev?.id ?? 0) + 1,
      direction: (prev?.id ?? 0) % 2 === 0 ? 'ltr' : 'rtl',
    }));
  };

  const revealSingleCard = (index: number) => {
    if (revealedMask[index]) {
      setInspectResultItem(results[index]);
      setInspectResultFlipped(false);
      soundEngine.playClick();
      return;
    }
    const item = results[index];
    const char = item.character;
    soundEngine.playCardFlip();
    if (char.rarity === 'SSR' || char.rarity === 'UR' || char.rarity === 'EX') {
      soundEngine.playRarityReveal(char.rarity, item.finish);
    } else if (isStandardTierRarity(char.rarity)) {
      soundEngine.playLowTierFlipCue(char.rarity);
    }
    setRevealedMask((prev) => prev.map((v, i) => (i === index ? true : v)));
    setFreshFlipMask((prev) => prev.map((v, i) => (i === index ? true : v)));
  };

  const revealAllCards = () => {
    soundEngine.playCardFlip();
    const unrevealedItems = results.filter((_, idx) => !revealedMask[idx]);
    if (unrevealedItems.some((item) => item.character.rarity === 'SR')) {
      soundEngine.playLowTierFlipCue('SR');
    } else if (unrevealedItems.some((item) => item.character.rarity === 'R')) {
      soundEngine.playLowTierFlipCue('R');
    }
    setFreshFlipMask(results.map((_, idx) => !revealedMask[idx]));
    setRevealedMask(results.map(() => true));
  };

  const allRevealed = revealedMask.length > 0 && revealedMask.every(Boolean);
  const topResult = results.length > 0 ? results[results.length - 1] : null;
  const activeRevealDirector = useMemo(
    () => (topResult ? resolveRevealDirector(topResult.character) : null),
    [topResult]
  );

  return (
    <section
      data-testid="draw-stage-view"
      data-draw-phase={phase}
      className="relative flex-1 w-full min-h-[calc(100vh-4rem)] overflow-hidden flex flex-col justify-center"
    >
      {/* ================= VIEW 1: PURE MINIMALIST SEALED PACK TABLETOP ================= */}
      {phase === 'sealed' && (
        <div className="relative z-30 flex-1 w-full flex flex-col items-center justify-between px-4 pt-4 pb-7 sm:pt-6 sm:pb-9">
          <div className="text-center select-none">
            <h1 className="text-3xl sm:text-[42px] font-extrabold tracking-[0.06em] text-[#1e1913] leading-tight">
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
              {totalInventoryPacks > 0 && (
                <span className="px-1.5 py-0.2 rounded-full bg-[#cf3e26] text-white font-mono-archival text-[9.5px] font-bold">
                  {totalInventoryPacks}
                </span>
              )}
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
      {phase === 'sealed' && packDrawerOpen && (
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
                  当前暂无待拆礼匣，前往「星图与成就」升级或点亮羁绊即可免费获赠限定卡包！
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
                        soundEngine.playClick();
                        setSelectedPackId(p.id);
                        setOpenNotice('');
                        setPackResetKey((k) => k + 1);
                        setPackDrawerOpen(false);
                      }}
                      className={`w-full text-left p-3 rounded-2xl border transition-all cursor-pointer flex items-center gap-3 ${
                        isSel
                          ? 'bg-[#fff9e8] border-[#c9962e] shadow-xs ring-1 ring-[#c9962e]/30'
                          : 'bg-[#fbf9f4] hover:bg-[#f5f0e5] border-[#e5dcc9]'
                      }`}
                    >
                      <div
                        className="w-11 h-14 rounded-lg shrink-0 flex flex-col items-center justify-center relative overflow-hidden border shadow-xs"
                        style={{
                          background: `linear-gradient(155deg, ${p.visual.foilSecondary}, ${p.visual.foilPrimary})`,
                          borderColor: `${p.visual.foilHighlight}88`,
                        }}
                      >
                        <span className="font-mono-archival text-[8px] font-extrabold px-1 rounded bg-black/35 text-white">
                          {p.cardsPerPack}张
                        </span>
                      </div>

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

      {/* ================= VIEW 2A: STANDARD PACK NEUTRAL EXTRACTION ================= */}
      {phase === 'normal-extracting' && (
        <div className="relative z-30 flex flex-col items-center justify-center w-full max-w-2xl mx-auto px-4">
          <div className="mb-7 px-4 py-1.5 rounded-full text-xs font-semibold border bg-[#fbf7ec] text-[#7c5c22] border-[#dfd0ae]">
            正在从「{selectedPack.name}」中抽出 {results.length} 位历史人物……
          </div>
          <div className="relative flex items-center justify-center min-h-[430px] w-full">
            <div
              key={`norm-slide-${runId}`}
              className="ur-card-slide-out absolute z-20 w-[230px] h-[330px] sm:w-[258px] sm:h-[370px] rounded-[18px] p-[5px]"
              style={{
                background: 'linear-gradient(135deg, #f7f1e3 0%, #d4c4a2 50%, #a89675 100%)',
                boxShadow: '0 18px 40px rgba(42,32,18,0.32)',
              }}
            >
              <div className="relative w-full h-full rounded-[13px] overflow-hidden bg-gradient-to-b from-[#faf5ea] to-[#ebe1cd] flex flex-col items-center justify-center p-5">
                <div className="absolute inset-3 rounded-[9px] border border-[#9c8256]/40" />
                <svg viewBox="0 0 128 128" className="w-22 h-22 relative z-10">
                  <circle cx="64" cy="64" r="44" fill="none" stroke="#a88c58" strokeWidth="1.5" strokeDasharray="4 4" />
                  <polygon
                    points="64,16 72,54 112,64 72,74 64,112 56,74 16,64 56,54"
                    fill="rgba(168,140,88,0.16)"
                    stroke="#8c6e38"
                    strokeWidth="1.6"
                  />
                </svg>
                <div className="relative z-10 mt-4 font-display text-sm sm:text-base tracking-[0.26em] font-bold text-[#5e4b2c]">
                  HUMANITY
                </div>
              </div>
            </div>
            <div className="relative z-30 ur-pack-recede pointer-events-none">
              <TactilePack3D pack={selectedPack} size="md" displayOnly hidePeekingEdge />
            </div>
          </div>
        </div>
      )}

      {/* ================= VIEW 2B: MODULAR CINEMATIC REVEAL DIRECTOR (UR / SSR DOMAIN / EX) ================= */}
      {phase === 'cinematic-reveal' && topResult && activeRevealDirector && (
        <activeRevealDirector.Component
          character={topResult.character}
          finish={topResult.finish}
          isNew
          pack={selectedPack}
          totalCards={results.length}
          runId={runId}
          reducedMotion={reducedMotion}
          onReachedTriumph={handleCinematicTriumph}
          onViewAllResults={() => setPhase('pack-results')}
          onDrawAgain={handleResetToSealed}
        />
      )}

      {/* ================= VIEW 3: MULTI-CARD PACK RESULTS TRAY ================= */}
      {phase === 'pack-results' && (
        <div
          data-testid="pack-results-tray"
          className="relative z-30 max-w-6xl w-full mx-auto px-4 sm:px-6 py-7 flex flex-col items-center"
        >
          <div className="text-center mb-6">
            <div className="font-mono-archival text-[10.5px] tracking-[0.22em] uppercase text-[#946b20] font-semibold">
              PACK OPENED · {selectedPack.name}
            </div>
            <h2 className="text-2xl font-bold text-[#1f1912] mt-1">
              本包收获 {results.length} 位历史人物
            </h2>
            <p className="text-xs text-[#6d6253] mt-1">
              点击未翻开的卡牌逐张揭晓，点击已揭晓的卡牌可 3D 放大欣赏。
            </p>
          </div>

          <div className="w-full grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-4">
            {results.map((item, idx) => {
              const revealed = revealedMask[idx];
              const c = item.character;
              const rMeta = RARITY_DISPLAY_META[c.rarity];

              if (!revealed) {
                return (
                  <button
                    key={`${c.id}-${idx}`}
                    type="button"
                    data-testid={`result-card-${idx}`}
                    onClick={() => revealSingleCard(idx)}
                    className="group aspect-[3/4.2] rounded-[16px] p-[4px] bg-gradient-to-br from-[#e6c470] via-[#b88628] to-[#785312] shadow-[0_14px_30px_rgba(48,36,16,0.18)] hover:-translate-y-1.5 transition-all cursor-pointer"
                  >
                    <div className="w-full h-full rounded-[12px] bg-gradient-to-b from-[#2b2216] via-[#1c160f] to-[#120e09] flex flex-col items-center justify-center p-4 relative overflow-hidden">
                      <div className="absolute inset-2.5 rounded-[8px] border border-[#e6c26c]/40" />
                      {(c.rarity === 'SSR' || c.rarity === 'UR' || c.rarity === 'EX') && (
                        <div className="absolute inset-0 ur-holo-rainbow-sweep opacity-55" />
                      )}
                      <div className="relative z-10 text-2xl text-[#f5d47a] group-hover:scale-110 transition-transform">
                        ✦
                      </div>
                      <div className="relative z-10 mt-2 font-display text-xs tracking-[0.22em] text-[#ffebb0] font-bold">
                        点击揭晓
                      </div>
                      <div className="relative z-10 mt-1 font-mono-archival text-[9.5px] text-[#d6be85]/75">
                        CARD #{idx + 1}
                      </div>
                    </div>
                  </button>
                );
              }

              const stdThumb = isStandardTierRarity(c.rarity)
                ? getStandardThumbnailStyle(c.rarity)
                : null;
              const flipFx = freshFlipMask[idx]
                ? resolveLowTierFlipEffect(c.rarity, reducedMotion)
                : null;

              return (
                <button
                  key={`${c.id}-${idx}`}
                  type="button"
                  data-testid={`result-card-${idx}`}
                  data-rarity={c.rarity}
                  onClick={() => revealSingleCard(idx)}
                  className={`group relative rounded-[16px] bg-[#fbf9f4] border border-[#ddd2bc] hover:border-[#b8892e] p-2 text-left transition-all hover:-translate-y-1 hover:shadow-lg cursor-pointer flex flex-col ${flipFx?.cardAnimClass ?? ''}`}
                >
                  <div
                    className="relative aspect-[3/4.1] rounded-[11px] p-[3px] overflow-hidden w-full"
                    style={{
                      background:
                        c.rarity === 'UR'
                          ? 'linear-gradient(130deg, #8a5c14, #f5d27a, #fff6cf, #c28824)'
                          : stdThumb
                            ? stdThumb.frameBackground
                            : `linear-gradient(135deg, ${rMeta.color}, ${rMeta.border}, ${rMeta.color})`,
                    }}
                  >
                    <div className="relative w-full h-full rounded-[8.5px] overflow-hidden bg-[#181410]">
                      <img
                        src={c.portraitUrl}
                        alt={c.name}
                        className="absolute inset-0 w-full h-full object-cover"
                        style={{
                          objectPosition: c.portraitPosition || '50% 18%',
                          filter: stdThumb?.isArchivalPaper
                            ? 'contrast(1.03) saturate(0.92) sepia(0.05)'
                            : undefined,
                        }}
                      />
                      <div
                        className="absolute inset-0"
                        style={{
                          background: stdThumb?.isArchivalPaper
                            ? 'linear-gradient(180deg, rgba(28,22,15,0.22) 0%, transparent 24%, transparent 56%, rgba(28,22,15,0.45) 100%)'
                            : 'linear-gradient(180deg, rgba(0,0,0,0.35) 0%, rgba(0,0,0,0.15) 45%, rgba(0,0,0,0.9) 100%)',
                        }}
                      />
                      {flipFx?.overlayKind === 'sr-sheen' && (
                        <div className="std-flip-sheen-sr" aria-hidden="true" />
                      )}
                      {flipFx?.overlayKind === 'r-flash' && (
                        <div className="std-flip-flash-r" aria-hidden="true" />
                      )}
                      <div className="relative z-10 p-2 flex items-center justify-between gap-1">
                        <div className="flex items-center gap-1">
                          <span
                            className="px-1.5 py-0.5 rounded text-[10px] font-extrabold"
                            style={{
                              background: stdThumb ? stdThumb.badgeBg : rMeta.color,
                              color: stdThumb ? stdThumb.badgeText : '#ffffff',
                            }}
                          >
                            {c.rarity}
                          </span>
                          {(item.finish === 'holo' || item.finish === 'gilded') && c.rarity === 'SSR' && (
                            <span
                              className="px-1.5 py-0.5 rounded text-[9px] font-extrabold border"
                              style={{
                                background: SSR_FINISH_LABELS[item.finish].badgeBg,
                                color: SSR_FINISH_LABELS[item.finish].badgeText,
                                borderColor: SSR_FINISH_LABELS[item.finish].badgeBorder,
                              }}
                            >
                              {SSR_FINISH_LABELS[item.finish].shortCn}
                            </span>
                          )}
                        </div>
                        <span className="px-1.5 py-0.5 rounded bg-[#d94626] text-white text-[9.5px] font-extrabold">
                          NEW
                        </span>
                      </div>
                      <div
                        className={`absolute inset-x-0 bottom-0 z-10 ${
                          stdThumb?.isArchivalPaper
                            ? 'm-1.5 px-2 py-1.5 rounded-md bg-[#f7f1e5]/95 border border-[#8f7f67]/45'
                            : 'p-2.5'
                        }`}
                      >
                        <div
                          className={`text-sm font-bold truncate ${
                            stdThumb?.isArchivalPaper ? 'text-[#221c15]' : 'text-[#fbf5e8]'
                          }`}
                        >
                          {c.name}
                        </div>
                        <div
                          className={`text-[10px] truncate ${
                            stdThumb?.isArchivalPaper ? 'text-[#6e604c]' : 'text-[#e0d4be]'
                          }`}
                        >
                          +{item.xpGained} XP
                        </div>
                      </div>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
            {!allRevealed && (
              <button
                type="button"
                data-testid="btn-reveal-all"
                onClick={revealAllCards}
                className="px-6 py-2.5 rounded-full bg-gradient-to-r from-[#f8e6b4] to-[#ecd084] border border-[#c99b3c] text-[#3d2906] text-sm font-bold shadow-xs cursor-pointer"
              >
                ✦ 一键全部揭晓
              </button>
            )}
            <button
              type="button"
              data-testid="btn-draw-again"
              onClick={handleResetToSealed}
              className="px-6 py-2.5 rounded-full bg-[#1f1a14] hover:bg-[#352b1f] text-[#faf5ea] text-sm font-bold shadow-sm cursor-pointer"
            >
              再拆一包
            </button>
            <button
              type="button"
              onClick={onJumpToVault}
              className="px-5 py-2.5 rounded-full bg-[#fbf9f4] hover:bg-[#efe8d8] border border-[#d6cab2] text-[#42382b] text-sm font-semibold cursor-pointer"
            >
              前往人物藏馆 →
            </button>
          </div>
        </div>
      )}

      {/* Quick 3D Inspect Modal from Pack Results */}
      {inspectResultItem && (
        <div
          onClick={() => setInspectResultItem(null)}
          className="fixed inset-0 z-50 bg-[#e6dfd0]/86 backdrop-blur-md flex flex-col items-center justify-center p-4"
        >
          <div onClick={(e) => e.stopPropagation()} className="flex flex-col items-center">
            <CharacterCard3D
              character={inspectResultItem.character}
              finish={inspectResultItem.finish}
              flipped={inspectResultFlipped}
              onFlipChange={setInspectResultFlipped}
              size="lg"
              reducedMotion={reducedMotion}
              entryGlint={!reducedMotion}
            />
            <div className="mt-6 flex items-center gap-3">
              <button
                type="button"
                onClick={() => {
                  soundEngine.playCardFlip();
                  setInspectResultFlipped((f) => !f);
                }}
                className="px-5 py-2 rounded-full bg-[#1f1a14] text-[#faf5ea] text-xs font-bold cursor-pointer"
              >
                {inspectResultFlipped ? '翻回正面' : '翻看五维与档案'}
              </button>
              <button
                type="button"
                onClick={() => setInspectResultItem(null)}
                className="px-5 py-2 rounded-full bg-[#fbf9f4] border border-[#d6cab2] text-[#42382b] text-xs font-bold cursor-pointer"
              >
                关闭
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
