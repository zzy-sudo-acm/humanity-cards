import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Sparkles,
  RotateCcw,
  FastForward,
  Eye,
  ShieldAlert,
  RefreshCw,
  Gift,
  Package,
  Store,
  Layers,
  Award,
} from 'lucide-react';
import {
  MARKET_SHELF_CONFIG,
  PACK_ACHIEVEMENTS,
  computeCollectorLevel,
} from '../config/packProgression';
import { PACKS, PACK_TIER_META, getPackOrFallback } from '../config/packs';
import {
  ECONOMY_CONFIG,
  FINISH_META,
  RARITY_META,
  SPECIAL_EVENT_META,
} from '../config/probabilities';
import { HIDDEN_BONDS } from '../data/bonds';
import { rarityRank } from '../engine/gachaEngine';
import { getClaimableLevelMilestones, getDiscountedPackPrice } from '../engine/packSystem';
import { soundEngine } from '../engine/soundEngine';
import type {
  CardDefinition,
  DevOverrideConfig,
  PackId,
  PackOpeningSession,
  PulledCardInstance,
  SaveDataV1,
} from '../types/game';
import { CollectorCard3D } from './CollectorCard3D';
import { FoilPack3D } from './FoilPack3D';
import { RarityCutscene } from './RarityCutscene';

type OpeningStagePhase = 'READY' | 'EVENT_INTRO' | 'STACK' | 'SUMMARY';
type ShelfTab = 'rotating' | 'permanent' | 'inventory';

export interface SelectedPackSource {
  packId: PackId;
  mode: 'permanent' | 'rotating' | 'inventory';
  shelfSlotId?: string;
}

interface PackOpeningStageProps {
  save: SaveDataV1;
  selection: SelectedPackSource;
  onSelectPack: (next: SelectedPackSource) => void;
  cardMap: Record<string, CardDefinition>;
  devOverride: DevOverrideConfig;
  onCommitPackOpen: (
    packId: PackId,
    opts?: { useInventory?: boolean; shelfSlotId?: string; useShardsVault?: boolean }
  ) => PackOpeningSession | null;
  onRefreshMarketShelf: () => void;
  onMarkCardRevealed: (instanceId: string) => void;
  onRevealAllCards: () => void;
  onFinishSession: () => void;
  onInspectCard: (card: CardDefinition, instance?: PulledCardInstance) => void;
  onClaimGrant: () => void;
  onOpenProgressModal: (tab: 'levels' | 'achievements') => void;
}

/**
 * Config-driven Pack Opening Stage with:
 * - Rotating Random Market Shelf (4 dynamic slots + ultra-rare Mystery/Singularity spawns + free/cheap refresh)
 * - Permanent Core Vault Shelf (3-card compact / 5-card standard / 10-card collector box / domain double-packs)
 * - Owned Pack Inventory Vault (Level Reward Packs, Hidden Achievement Limited Packs, Surprise Bonus Drops)
 * - Collector Level & EXP bar + one-click claim indicator
 * - Variable pack size reveal stack & 3..10 card summary grid!
 */
export const PackOpeningStage: React.FC<PackOpeningStageProps> = ({
  save,
  selection,
  onSelectPack,
  cardMap,
  devOverride,
  onCommitPackOpen,
  onRefreshMarketShelf,
  onMarkCardRevealed,
  onRevealAllCards,
  onFinishSession,
  onInspectCard,
  onClaimGrant,
  onOpenProgressModal,
}) => {
  const pendingSession = save.pendingOpening;
  const reducedMotion = save.preferences.reducedMotion;
  const autoSkipBelowUR = save.preferences.autoSkipBelowUR;

  const [shelfTab, setShelfTab] = useState<ShelfTab>(selection.mode);
  const [phase, setPhase] = useState<OpeningStagePhase>(() => {
    if (!pendingSession) return 'READY';
    const allRev = pendingSession.cards.every((c) => c.revealed);
    return allRev ? 'SUMMARY' : 'STACK';
  });

  const [activeCutsceneIdx, setActiveCutsceneIdx] = useState<number | null>(null);
  const [justFlippedId, setJustFlippedId] = useState<string | null>(null);
  const [isPackTearing, setIsPackTearing] = useState(false);

  const prevSessionIdRef = useRef<string | null>(pendingSession?.sessionId ?? null);
  const latestSessionRef = useRef<PackOpeningSession | null>(pendingSession);
  latestSessionRef.current = pendingSession;

  useEffect(() => {
    const curId = pendingSession?.sessionId ?? null;
    if (curId !== prevSessionIdRef.current) {
      prevSessionIdRef.current = curId;
      if (!pendingSession) {
        setPhase('READY');
        setActiveCutsceneIdx(null);
        setJustFlippedId(null);
        setIsPackTearing(false);
      }
    }
  }, [pendingSession]);

  // Keep shelf tab aligned when external navigation jumps directly to inventory/rotating
  useEffect(() => {
    setShelfTab(selection.mode);
  }, [selection.mode]);

  const currentPack = getPackOrFallback(selection.packId);
  const ownedQtyForSelected = save.packInventory[currentPack.id] ?? 0;

  // Resolve active shelf slot if buying from rotating market
  const activeRotatingSlot = useMemo(() => {
    if (selection.mode !== 'rotating') return undefined;
    return (
      save.marketShelf.slots.find((s) => s.slotId === selection.shelfSlotId) ??
      save.marketShelf.slots.find((s) => s.packId === selection.packId)
    );
  }, [save.marketShelf.slots, selection.mode, selection.packId, selection.shelfSlotId]);

  const effectiveUseInventory =
    selection.mode === 'inventory' && ownedQtyForSelected > 0;
  const effectivePrice = effectiveUseInventory
    ? 0
    : getDiscountedPackPrice(currentPack, activeRotatingSlot?.discountPercent);

  const isOutOfStockOnShelf =
    selection.mode === 'rotating' &&
    (!activeRotatingSlot || activeRotatingSlot.stock <= 0) &&
    !(devOverride.enabled && devOverride.freePacks);

  const canAffordSelected = effectiveUseInventory
    ? ownedQtyForSelected > 0
    : isOutOfStockOnShelf
      ? false
      : devOverride.enabled && devOverride.freePacks
        ? true
        : currentPack.cost > 0
          ? save.credits >= effectivePrice
          : ownedQtyForSelected > 0;

  const priceLabel = effectiveUseInventory
    ? `开启库存卡包 · 免费 (剩余 ×${ownedQtyForSelected})`
    : isOutOfStockOnShelf
      ? '该货架已售罄 · 请刷新货架'
      : devOverride.enabled && devOverride.freePacks
        ? `沙盒免费拆封 · ${currentPack.cardsPerPack}张`
        : currentPack.cost === 0
          ? '需通过等级或成就获得库存'
          : activeRotatingSlot?.discountPercent
            ? `特惠拆封 · ${effectivePrice} 星尘币 (原${currentPack.cost})`
            : `拆封此包 · ${effectivePrice} 星尘币`;

  const permanentPacks = useMemo(
    () => PACKS.filter((p) => p.shelfCategory === 'permanent'),
    []
  );
  const inventoryEntries = useMemo(
    () =>
      Object.entries(save.packInventory)
        .filter(([, qty]) => qty > 0)
        .map(([pid, qty]) => ({ pack: getPackOrFallback(pid), qty }))
        .sort((a, b) => b.pack.catalogOrder - a.pack.catalogOrder),
    [save.packInventory]
  );
  const totalInventoryPacks = useMemo(
    () => inventoryEntries.reduce((s, e) => s + e.qty, 0),
    [inventoryEntries]
  );

  const levelInfo = useMemo(() => computeCollectorLevel(save.collectorExp), [save.collectorExp]);
  const claimableLevels = useMemo(() => getClaimableLevelMilestones(save), [save]);

  const topRarityInSession = useMemo(() => {
    if (!pendingSession) return 'SR' as const;
    return pendingSession.cards.reduce(
      (best, c) => (rarityRank(c.rarity) > rarityRank(best) ? c.rarity : best),
      pendingSession.cards[0]?.rarity ?? 'N'
    );
  }, [pendingSession]);

  // Step 1: Tear begins -> atomically commit pack open
  const handleStartTear = useCallback((): boolean => {
    if (latestSessionRef.current) {
      setIsPackTearing(true);
      return true;
    }
    const created = onCommitPackOpen(currentPack.id, {
      useInventory: effectiveUseInventory,
      shelfSlotId: selection.mode === 'rotating' ? activeRotatingSlot?.slotId : undefined,
    });
    if (!created) return false;
    latestSessionRef.current = created;
    setIsPackTearing(true);
    return true;
  }, [activeRotatingSlot?.slotId, currentPack.id, effectiveUseInventory, onCommitPackOpen, selection.mode]);

  // Step 2: Foil strip fully torn -> enter Event Banner or Stack
  const handleTearComplete = useCallback(() => {
    setIsPackTearing(false);
    const activeSession = latestSessionRef.current;
    if (activeSession?.event) {
      soundEngine.playSpecialEvent(activeSession.event);
      setPhase('EVENT_INTRO');
    } else {
      setPhase('STACK');
    }
  }, []);

  // Shard-forged Prestige SSR+ pack shortcut
  const handleOpenForgedPrestige = () => {
    const prestigePack = getPackOrFallback('tier-prestige-ssr');
    const cost = prestigePack.shardCost ?? ECONOMY_CONFIG.forgedVaultPackShardCost;
    if (save.shards < cost && !(devOverride.enabled && devOverride.freePacks)) return;
    const created = onCommitPackOpen(prestigePack.id, { useShardsVault: true });
    if (!created) return;
    latestSessionRef.current = created;
    soundEngine.playPackBurst('SSR');
    if (created.event) {
      soundEngine.playSpecialEvent(created.event);
      setPhase('EVENT_INTRO');
    } else {
      setPhase('STACK');
    }
  };

  const nextUnrevealedIndex = useMemo(() => {
    if (!pendingSession) return -1;
    return pendingSession.cards.findIndex((c) => !c.revealed);
  }, [pendingSession]);

  const shouldPlayCutscene = useCallback(
    (rarity: PulledCardInstance['rarity']) => {
      if (rarity === 'EX' || rarity === 'UR') return true;
      if (rarity === 'SSR' && !autoSkipBelowUR) return true;
      return false;
    },
    [autoSkipBelowUR]
  );

  const handleRevealNext = useCallback(() => {
    if (!pendingSession || nextUnrevealedIndex < 0) return;
    const inst = pendingSession.cards[nextUnrevealedIndex];
    soundEngine.playCardFlip();
    onMarkCardRevealed(inst.instanceId);
    setJustFlippedId(inst.instanceId);

    if (shouldPlayCutscene(inst.rarity)) {
      setActiveCutsceneIdx(nextUnrevealedIndex);
    } else {
      soundEngine.playRarityReveal(inst.rarity, inst.finish);
    }
  }, [nextUnrevealedIndex, onMarkCardRevealed, pendingSession, shouldPlayCutscene]);

  useEffect(() => {
    if (phase === 'STACK' && pendingSession && activeCutsceneIdx === null) {
      const allDone = pendingSession.cards.every((c) => c.revealed);
      if (allDone) {
        const timer = window.setTimeout(() => {
          setPhase('SUMMARY');
          if (
            pendingSession.newBondsUnlocked.length > 0 ||
            (pendingSession.newPackAchievementsUnlocked?.length ?? 0) > 0 ||
            pendingSession.bonusDropPackId
          ) {
            soundEngine.playBondUnlocked();
          }
        }, 480);
        return () => window.clearTimeout(timer);
      }
    }
  }, [activeCutsceneIdx, pendingSession, phase]);

  const handleQuickRevealAll = () => {
    if (!pendingSession) return;
    const unrevealed = pendingSession.cards
      .map((c, idx) => ({ c, idx }))
      .filter(({ c }) => !c.revealed);
    onRevealAllCards();
    const highestClimax = unrevealed
      .filter(({ c }) => c.rarity === 'UR' || c.rarity === 'EX')
      .sort((a, b) => rarityRank(b.c.rarity) - rarityRank(a.c.rarity))[0];
    if (highestClimax && !reducedMotion) {
      setActiveCutsceneIdx(highestClimax.idx);
    } else {
      soundEngine.playCardFlip();
      setPhase('SUMMARY');
      if (
        pendingSession.newBondsUnlocked.length > 0 ||
        (pendingSession.newPackAchievementsUnlocked?.length ?? 0) > 0
      ) {
        soundEngine.playBondUnlocked();
      }
    }
  };

  const handleOpenAnother = () => {
    // If we just opened the last pack from inventory or sold-out shelf, switch smoothly to permanent omni-standard
    const openedPackId = pendingSession?.packId;
    onFinishSession();
    setPhase('READY');
    setActiveCutsceneIdx(null);
    setJustFlippedId(null);
    setIsPackTearing(false);

    if (
      selection.mode === 'inventory' &&
      openedPackId &&
      (save.packInventory[openedPackId] ?? 0) <= 0
    ) {
      const nextInv = Object.entries(save.packInventory).find(([, q]) => q > 0);
      if (nextInv) {
        onSelectPack({ packId: nextInv[0], mode: 'inventory' });
      } else {
        onSelectPack({ packId: 'omni-standard', mode: 'permanent' });
      }
    }
  };

  const activeCutsceneInstance =
    activeCutsceneIdx !== null && pendingSession
      ? pendingSession.cards[activeCutsceneIdx]
      : null;
  const activeCutsceneCard = activeCutsceneInstance
    ? cardMap[activeCutsceneInstance.cardId]
    : null;

  const eventMeta = pendingSession?.event ? SPECIAL_EVENT_META[pendingSession.event] : null;
  const openedPackDef = pendingSession ? getPackOrFallback(pendingSession.packId) : null;

  const totalShardsEarned = useMemo(
    () => pendingSession?.cards.reduce((s, c) => s + c.shardsEarned, 0) ?? 0,
    [pendingSession]
  );
  const totalCreditsBonus = useMemo(
    () => pendingSession?.cards.reduce((s, c) => s + c.creditsBonus, 0) ?? 0,
    [pendingSession]
  );

  const hasMythicOnShelf = save.marketShelf.slots.some(
    (s) =>
      (s.packId === 'mystery-uncatalogued' || s.packId === 'mystery-singularity') && s.stock > 0
  );

  return (
    <div className="relative flex flex-col items-center justify-between min-h-[calc(100vh-118px)] w-full max-w-6xl mx-auto px-4 py-4">
      {/* ================= CUTSCENE MODAL OVERLAY ================= */}
      {activeCutsceneInstance && activeCutsceneCard && (
        <RarityCutscene
          instance={activeCutsceneInstance}
          card={activeCutsceneCard}
          reducedMotion={reducedMotion}
          onComplete={() => {
            setActiveCutsceneIdx(null);
            if (pendingSession?.cards.every((c) => c.revealed)) {
              setPhase('SUMMARY');
              if (pendingSession.newBondsUnlocked.length > 0) {
                soundEngine.playBondUnlocked();
              }
            }
          }}
        />
      )}

      {/* ================= PHASE 1: READY / FOIL PACK HERO & MARKET SHELF ================= */}
      {phase === 'READY' && (
        <>
          {/* Top Bar: Museum Stage Title + Collector Level & Milestones Pill */}
          <div className="w-full flex flex-col md:flex-row items-center justify-between gap-3 mb-2">
            <div className="text-center md:text-left">
              <div className="font-mono-archival text-[10px] tracking-[0.32em] text-[#c9a45c]/80 uppercase">
                MUSEUM PACK MARKET · 25种文明典藏卡包
              </div>
              <h1 className="font-display text-xl sm:text-2xl font-bold tracking-[0.12em] text-[#f5ecdc] mt-0.5">
                HUMANITY <span className="text-[#c9a45c] font-normal">·</span> 人类群星闪耀时
              </h1>
            </div>

            {/* Collector Level Progress & Reward Claim Button */}
            <div className="flex items-center gap-2.5 flex-wrap justify-center">
              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  onOpenProgressModal('levels');
                }}
                className={`flex items-center gap-3 px-3.5 py-2 rounded-xl border transition cursor-pointer ${
                  claimableLevels.length > 0
                    ? 'bg-[#261f10] border-[#f2c868] shadow-[0_0_22px_rgba(242,200,104,0.22)]'
                    : 'bg-[#11131b] border-white/12 hover:border-[#c9a45c]/50'
                }`}
              >
                <div className="text-left">
                  <div className="flex items-center gap-1.5 text-xs">
                    <span className="font-display font-bold text-[#f4d282]">
                      Lv.{levelInfo.level}
                    </span>
                    <span className="text-[10.5px] font-mono-archival text-[#9c9383]">
                      {levelInfo.currentLevelExp}/{levelInfo.nextLevelExp} EXP
                    </span>
                  </div>
                  <div className="w-28 h-1.5 bg-white/10 rounded-full overflow-hidden mt-1">
                    <div
                      className="h-full bg-gradient-to-r from-[#c9a45c] to-[#5df5d8]"
                      style={{ width: `${Math.round(levelInfo.progress * 100)}%` }}
                    />
                  </div>
                </div>

                {claimableLevels.length > 0 ? (
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-[#f0c467] text-[#0c0d10]">
                    <Gift className="w-3.5 h-3.5" />
                    领晋升包 ({claimableLevels.length})
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 text-[11px] text-[#c9a45c]">
                    <Award className="w-3.5 h-3.5" />
                    等级/成就
                  </span>
                )}
              </button>
            </div>
          </div>

          {/* Centerpiece Physical Foil Pack */}
          <div className="my-auto py-2 flex flex-col items-center">
            <FoilPack3D
              pack={currentPack}
              canAfford={canAffordSelected}
              isOpening={isPackTearing}
              priceLabel={priceLabel}
              ownedQty={effectiveUseInventory ? ownedQtyForSelected : 0}
              leakRarity={topRarityInSession}
              leakEvent={pendingSession?.event}
              reducedMotion={reducedMotion}
              onRequestStartTear={handleStartTear}
              onTearComplete={handleTearComplete}
            />

            {/* Pack Lore & Guarantee Subtitle */}
            <p className="mt-2.5 text-xs text-[#a59b8b] text-center max-w-md leading-relaxed">
              {currentPack.description}
            </p>

            {/* Quick Free Stipend if credits low */}
            {!canAffordSelected && !isOutOfStockOnShelf && currentPack.cost > 0 && (
              <button
                type="button"
                onClick={onClaimGrant}
                className="mt-2.5 px-4 py-1.5 rounded-full text-xs font-medium bg-[#4ea394]/20 border border-[#4ea394]/60 text-[#8ee6d5] hover:bg-[#4ea394]/30 transition cursor-pointer"
              >
                免费领取馆藏研究津贴 (+{ECONOMY_CONFIG.grantAmount} 星尘币)
              </button>
            )}
          </div>

          {/* ================= 3-TAB PACK MARKET SHELF & PERSONAL PACK VAULT ================= */}
          <div className="w-full mt-4 pt-4 border-t border-[#c9a45c]/18 space-y-3">
            {/* Shelf Mode Switcher & Actions */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
              <div className="inline-flex items-center rounded-xl bg-[#10121a] border border-white/10 p-1 gap-1 self-start">
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playClick();
                    setShelfTab('rotating');
                  }}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-medium transition cursor-pointer ${
                    shelfTab === 'rotating'
                      ? 'bg-[#6ec4d9]/20 text-[#9ce8fa] border border-[#6ec4d9]/50'
                      : 'text-[#a59b8a] hover:text-white'
                  }`}
                >
                  <Store className="w-3.5 h-3.5" />
                  <span>随机货架</span>
                  {hasMythicOnShelf && (
                    <span className="w-2 h-2 rounded-full bg-[#5df5d8] animate-pulse" title="货架出现极稀神秘卡包！" />
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playClick();
                    setShelfTab('permanent');
                  }}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-medium transition cursor-pointer ${
                    shelfTab === 'permanent'
                      ? 'bg-[#c9a45c]/22 text-[#f6da90] border border-[#c9a45c]/50'
                      : 'text-[#a59b8a] hover:text-white'
                  }`}
                >
                  <Layers className="w-3.5 h-3.5" />
                  <span>常驻货架 ({permanentPacks.length})</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playClick();
                    setShelfTab('inventory');
                  }}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-medium transition cursor-pointer ${
                    shelfTab === 'inventory'
                      ? 'bg-[#5df5d8]/18 text-[#8afae4] border border-[#5df5d8]/45'
                      : 'text-[#a59b8a] hover:text-white'
                  }`}
                >
                  <Package className="w-3.5 h-3.5" />
                  <span>我的卡包库 ({totalInventoryPacks})</span>
                </button>
              </div>

              <div className="flex items-center gap-2 flex-wrap">
                {shelfTab === 'rotating' && (
                  <button
                    type="button"
                    disabled={
                      save.marketShelf.freeRefreshesRemaining <= 0 &&
                      save.credits < MARKET_SHELF_CONFIG.paidRefreshCost &&
                      !(devOverride.enabled && devOverride.freePacks)
                    }
                    onClick={() => {
                      soundEngine.playClick();
                      onRefreshMarketShelf();
                    }}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs border border-[#6ec4d9]/50 bg-[#6ec4d9]/12 text-[#a0ebfc] hover:bg-[#6ec4d9]/22 disabled:opacity-35 transition cursor-pointer"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>
                      {save.marketShelf.freeRefreshesRemaining > 0
                        ? `免费刷新货架 (余 ${save.marketShelf.freeRefreshesRemaining} 次)`
                        : `立即刷新货架 (${MARKET_SHELF_CONFIG.paidRefreshCost} 币)`}
                    </span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={handleOpenForgedPrestige}
                  disabled={
                    save.shards < ECONOMY_CONFIG.forgedVaultPackShardCost &&
                    !(devOverride.enabled && devOverride.freePacks)
                  }
                  className="inline-flex items-center gap-1.5 text-xs px-3.5 py-1.5 rounded-full border border-[#c9a45c]/45 bg-[#c9a45c]/10 text-[#ecd08b] hover:bg-[#c9a45c]/20 disabled:opacity-35 disabled:cursor-not-allowed transition cursor-pointer"
                  title="消耗文明碎片直接开启辉光精选典藏包（保底至少1张SSR+）"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>碎片锻造 SSR+ 臻品包 ({ECONOMY_CONFIG.forgedVaultPackShardCost}片)</span>
                </button>
              </div>
            </div>

            {/* SHELF VIEW A: ROTATING CURATED MARKET (4 Dynamic Slots) */}
            {shelfTab === 'rotating' && (
              <div className="space-y-2">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                  {save.marketShelf.slots.map((slot) => {
                    const p = getPackOrFallback(slot.packId);
                    const active =
                      selection.mode === 'rotating' &&
                      (selection.shelfSlotId === slot.slotId ||
                        (!selection.shelfSlotId && selection.packId === p.id));
                    const price = getDiscountedPackPrice(p, slot.discountPercent);
                    const soldOut = slot.stock <= 0;
                    const isMythic = p.shelfCategory === 'mystery';

                    return (
                      <button
                        key={slot.slotId}
                        type="button"
                        disabled={isPackTearing}
                        onClick={() => {
                          soundEngine.playClick();
                          onSelectPack({ packId: p.id, mode: 'rotating', shelfSlotId: slot.slotId });
                        }}
                        className={`relative text-left p-3 rounded-xl border transition-all cursor-pointer ${
                          active
                            ? isMythic
                              ? 'bg-[#1a152e] border-[#5df5d8] shadow-[0_0_24px_rgba(93,245,216,0.22)]'
                              : 'bg-[#181c28] border-[#c9a45c] shadow-[0_0_20px_rgba(201,164,92,0.18)]'
                            : isMythic
                              ? 'bg-[#141124] border-[#5df5d8]/50 hover:border-[#5df5d8]'
                              : 'bg-[#101219]/92 border-white/10 hover:border-[#c9a45c]/45'
                        } ${soldOut ? 'opacity-45' : ''}`}
                      >
                        <div className="flex items-center justify-between gap-1.5 mb-1">
                          <div className="flex items-center gap-1.5">
                            <span
                              className="w-2.5 h-2.5 rounded-full shrink-0"
                              style={{ backgroundColor: p.visual.accentColor }}
                            />
                            <span
                              className="text-[10px] font-mono-archival px-1.5 py-0.5 rounded bg-black/50 border border-white/10"
                              style={{ color: PACK_TIER_META[p.tier].color }}
                            >
                              {p.visual.tierLabel} · {p.cardsPerPack}张
                            </span>
                          </div>
                          {slot.featuredTag && (
                            <span
                              className={`text-[9.5px] font-mono-archival font-semibold px-1.5 py-0.5 rounded ${
                                isMythic
                                  ? 'bg-[#5df5d8]/20 text-[#86fce7] border border-[#5df5d8]/50'
                                  : 'bg-[#e05b4d]/25 text-[#ffaca3]'
                              }`}
                            >
                              {slot.featuredTag}
                            </span>
                          )}
                        </div>

                        <div className="text-sm font-bold text-[#f6eee0] truncate">{p.name}</div>
                        <div className="text-[11px] text-[#9b9283] truncate mt-0.5">{p.tagline}</div>

                        <div className="mt-2 pt-2 border-t border-white/8 flex items-center justify-between text-[11px] font-mono-archival">
                          <span className={soldOut ? 'text-[#e05b4d]' : 'text-[#8e8577]'}>
                            {soldOut ? '已售罄' : `货架余 ${slot.stock}/${slot.maxStock}`}
                          </span>
                          <span className="text-[#f2d282] font-semibold">
                            {devOverride.enabled && devOverride.freePacks ? (
                              'FREE'
                            ) : slot.discountPercent ? (
                              <>
                                <span className="line-through text-[#787063] mr-1">{p.cost}</span>
                                {price}币
                              </>
                            ) : (
                              `${price}币`
                            )}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
                <div className="text-[10.5px] font-mono-archival text-[#8a8274] flex items-center justify-between flex-wrap gap-2 px-1">
                  <span>
                    每开启 {MARKET_SHELF_CONFIG.packsPerFreeRefresh} 个卡包自动补充 +1 次免费货架刷新（当前进度{' '}
                    {save.marketShelf.packsOpenedSinceRestock}/{MARKET_SHELF_CONFIG.packsPerFreeRefresh}）
                  </span>
                  <span>随机货架涵盖地域 / 纪元 / 工艺 / 高品质 / 极稀神秘与奇点卡包</span>
                </div>
              </div>
            )}

            {/* SHELF VIEW B: PERMANENT CORE VAULT (6 Packs) */}
            {shelfTab === 'permanent' && (
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
                {permanentPacks.map((p) => {
                  const active = selection.mode === 'permanent' && selection.packId === p.id;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      disabled={isPackTearing}
                      onClick={() => {
                        soundEngine.playClick();
                        onSelectPack({ packId: p.id, mode: 'permanent' });
                      }}
                      className={`text-left p-3 rounded-xl border transition-all cursor-pointer ${
                        active
                          ? 'bg-[#1a1d28] border-[#c9a45c] shadow-[0_0_20px_rgba(201,164,92,0.18)]'
                          : 'bg-[#101218]/90 border-white/10 hover:border-[#c9a45c]/45'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1 mb-1">
                        <span
                          className="text-[10px] font-mono-archival px-1.5 py-0.5 rounded bg-black/50"
                          style={{ color: p.visual.foilHighlight }}
                        >
                          {p.cardsPerPack}张装
                        </span>
                        <span className="text-[11px] font-mono-archival text-[#f0cf80]">
                          {devOverride.enabled && devOverride.freePacks ? 'FREE' : `${p.cost}币`}
                        </span>
                      </div>
                      <div className="text-xs font-bold text-[#f5ecdc] truncate">{p.name}</div>
                      <div className="text-[10px] text-[#8d8576] truncate mt-0.5">{p.tagline}</div>
                    </button>
                  );
                })}
              </div>
            )}

            {/* SHELF VIEW C: OWNED PACK INVENTORY VAULT */}
            {shelfTab === 'inventory' && (
              <div>
                {inventoryEntries.length === 0 ? (
                  <div className="py-6 px-4 text-center rounded-xl border border-dashed border-white/12 bg-black/25 text-xs text-[#9b9283]">
                    个人卡包库暂无库存——提升收藏等级、完成隐藏成就，或在开包时触发惊喜掉落，即可免费获赠限定礼匣！
                  </div>
                ) : (
                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5">
                    {inventoryEntries.map(({ pack: p, qty }) => {
                      const active = selection.mode === 'inventory' && selection.packId === p.id;
                      return (
                        <button
                          key={p.id}
                          type="button"
                          disabled={isPackTearing}
                          onClick={() => {
                            soundEngine.playClick();
                            onSelectPack({ packId: p.id, mode: 'inventory' });
                          }}
                          className={`text-left p-3 rounded-xl border transition-all cursor-pointer ${
                            active
                              ? 'bg-[#142225] border-[#5df5d8] shadow-[0_0_20px_rgba(93,245,216,0.2)]'
                              : 'bg-[#10131b] border-[#5df5d8]/25 hover:border-[#5df5d8]/65'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-1 mb-1">
                            <span
                              className="text-[10px] font-mono-archival px-1.5 py-0.5 rounded bg-black/50"
                              style={{ color: p.visual.foilHighlight }}
                            >
                              {p.visual.tierLabel} · {p.cardsPerPack}张
                            </span>
                            <span className="text-xs font-mono-archival font-bold text-[#7dfae3]">
                              ×{qty}
                            </span>
                          </div>
                          <div className="text-xs font-bold text-[#f5ecdc] truncate">{p.name}</div>
                          <div className="text-[10px] text-[#8d9c98] truncate mt-0.5">{p.tagline}</div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </div>
        </>
      )}

      {/* ================= PHASE 2: SPECIAL EVENT INTERSTITIAL ================= */}
      {phase === 'EVENT_INTRO' && pendingSession && eventMeta && (
        <div className="my-auto flex flex-col items-center justify-center text-center max-w-lg px-5 py-10 animate-card-emerge">
          <div
            className="w-20 h-20 rounded-full flex items-center justify-center mb-5 border-2"
            style={{
              borderColor: eventMeta.accent,
              backgroundColor: `${eventMeta.accent}18`,
              boxShadow: `0 0 42px ${eventMeta.accent}44`,
            }}
          >
            {pendingSession.event === 'spacetime_rift' || pendingSession.event === 'archive_leak' ? (
              <ShieldAlert className="w-9 h-9" style={{ color: eventMeta.accent }} />
            ) : (
              <Sparkles className="w-9 h-9" style={{ color: eventMeta.accent }} />
            )}
          </div>

          <div
            className="font-mono-archival text-xs tracking-[0.34em] uppercase mb-2"
            style={{ color: eventMeta.accent }}
          >
            SPECIAL EVENT TRIGGERED · {eventMeta.englishName}
          </div>
          <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#faf2e3] tracking-wider">
            {eventMeta.name}
          </h2>
          <p className="mt-3 text-sm sm:text-base text-[#e3d8c4] leading-relaxed">
            {pendingSession.eventMeta?.note || eventMeta.bannerText}
          </p>
          <p className="mt-1.5 text-xs text-[#9c9383]">{eventMeta.description}</p>

          <button
            type="button"
            onClick={() => {
              soundEngine.playCardFlip();
              setPhase('STACK');
            }}
            className="mt-7 px-8 py-3 rounded-full text-sm font-semibold tracking-[0.18em] text-[#0b0c10] cursor-pointer transition hover:brightness-110"
            style={{
              backgroundColor: eventMeta.accent,
              boxShadow: `0 10px 30px ${eventMeta.accent}55`,
            }}
          >
            抽取包内卡牌 →
          </button>
        </div>
      )}

      {/* ================= PHASE 3: INTERACTIVE N-CARD STACK REVEAL ================= */}
      {phase === 'STACK' && pendingSession && (
        <div className="my-auto flex flex-col items-center w-full py-2">
          {eventMeta && (
            <div
              className="mb-3 px-4 py-1 rounded-full text-xs font-mono-archival tracking-wider border flex items-center gap-2"
              style={{
                borderColor: `${eventMeta.accent}88`,
                backgroundColor: `${eventMeta.accent}18`,
                color: eventMeta.accent,
              }}
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>{eventMeta.name} · {pendingSession.eventMeta?.note || eventMeta.bannerText}</span>
            </div>
          )}

          <div className="w-full max-w-2xl flex items-center justify-between mb-4 px-2">
            <div className="text-xs font-mono-archival text-[#b3a896]">
              {openedPackDef?.name} · 已揭晓 {pendingSession.cards.filter((c) => c.revealed).length} /{' '}
              {pendingSession.cards.length} 张
            </div>
            <button
              type="button"
              onClick={handleQuickRevealAll}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs border border-[#c9a45c]/45 bg-[#151720] text-[#ecd08b] hover:bg-[#c9a45c]/18 transition cursor-pointer"
            >
              <FastForward className="w-3.5 h-3.5" />
              <span>一键全部揭晓</span>
            </button>
          </div>

          <div className="relative flex flex-col sm:flex-row items-center justify-center gap-8 sm:gap-12 min-h-[380px]">
            {nextUnrevealedIndex >= 0 && (() => {
              const nextCard = cardMap[pendingSession.cards[nextUnrevealedIndex].cardId];
              const nextInst = pendingSession.cards[nextUnrevealedIndex];
              const glowColor = RARITY_META[nextInst.rarity].glow;
              return (
                <div className="flex flex-col items-center">
                  <div className="relative">
                    {pendingSession.cards.slice(nextUnrevealedIndex + 1, nextUnrevealedIndex + 5).map((c, idx) => (
                      <div
                        key={c.instanceId}
                        className="absolute inset-0 rounded-[13px] border border-[#c9a45c]/30 bg-[#12141c] pointer-events-none"
                        style={{
                          transform: `translate(${(idx + 1) * 5}px, ${(idx + 1) * 5}px) rotate(${(idx + 1) * 1.2}deg)`,
                          zIndex: 5 - idx,
                        }}
                      />
                    ))}

                    <div
                      className="relative z-10 rounded-[15px] transition-shadow"
                      style={{
                        boxShadow:
                          rarityRank(nextInst.rarity) >= rarityRank('SSR')
                            ? `0 0 36px ${glowColor}`
                            : '0 16px 36px rgba(0,0,0,0.7)',
                      }}
                    >
                      <CollectorCard3D
                        card={nextCard}
                        finish={nextInst.finish}
                        size="md"
                        faceDown
                        interactive
                        reducedMotion={reducedMotion}
                        onClick={handleRevealNext}
                      />
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={handleRevealNext}
                    className="mt-6 px-5 py-1.5 rounded-full text-xs tracking-[0.16em] bg-[#c9a45c]/18 border border-[#c9a45c]/65 text-[#f6e6c3] hover:bg-[#c9a45c]/28 transition cursor-pointer"
                  >
                    点击翻开第 {nextUnrevealedIndex + 1} 张
                  </button>
                </div>
              );
            })()}

            {justFlippedId && (() => {
              const revInst = pendingSession.cards.find((c) => c.instanceId === justFlippedId);
              if (!revInst) return null;
              const revCard = cardMap[revInst.cardId];
              if (!revCard) return null;
              return (
                <div className="flex flex-col items-center animate-card-emerge" key={revInst.instanceId}>
                  <CollectorCard3D
                    card={revCard}
                    finish={revInst.finish}
                    size="md"
                    interactive
                    flippable
                    reducedMotion={reducedMotion}
                    isMisprint={revInst.isMisprint}
                    isSigned={revInst.isSigned}
                    isNew={revInst.isNewCard}
                  />
                  <div className="mt-3 flex items-center gap-2 text-xs">
                    {revInst.isNewCard ? (
                      <span className="px-2 py-0.5 rounded bg-[#c9a45c]/20 text-[#f2cf7e] border border-[#c9a45c]/50">
                        首次收录 +{revInst.creditsBonus} 星尘币
                      </span>
                    ) : (
                      <span className="px-2 py-0.5 rounded bg-white/5 text-[#c8bfae] border border-white/10">
                        重复转化为 +{revInst.shardsEarned} 文明碎片
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => onInspectCard(revCard, revInst)}
                      className="inline-flex items-center gap-1 text-[#c9a45c] hover:underline cursor-pointer"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>详览</span>
                    </button>
                  </div>
                </div>
              );
            })()}
          </div>

          <div className="mt-6 flex items-center justify-center gap-2 flex-wrap max-w-4xl">
            {pendingSession.cards.map((inst, idx) => {
              const c = cardMap[inst.cardId];
              const rMeta = RARITY_META[inst.rarity];
              return (
                <div
                  key={inst.instanceId}
                  onClick={() => {
                    if (inst.revealed && c) onInspectCard(c, inst);
                  }}
                  className={`px-3 py-1.5 rounded border text-xs transition ${
                    inst.revealed
                      ? 'bg-[#151822] border-white/15 cursor-pointer hover:border-[#c9a45c]'
                      : 'bg-black/40 border-white/5 text-[#665f54]'
                  }`}
                >
                  {inst.revealed && c ? (
                    <span className="flex items-center gap-1.5">
                      <span className="font-display font-bold" style={{ color: rMeta.color }}>
                        {inst.rarity}
                      </span>
                      <span className="text-[#ece3d2]">{c.name}</span>
                      {inst.finish !== 'standard' && (
                        <span className="text-[10px]" style={{ color: FINISH_META[inst.finish].color }}>
                          [{FINISH_META[inst.finish].name}]
                        </span>
                      )}
                    </span>
                  ) : (
                    <span className="font-mono-archival text-[10px]">#{idx + 1} 未揭晓</span>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ================= PHASE 4: VARIABLE-SIZE SUMMARY (3..10 CARDS) ================= */}
      {phase === 'SUMMARY' && pendingSession && openedPackDef && (
        <div className="my-auto flex flex-col items-center w-full py-2 animate-card-emerge">
          <div className="text-center mb-5">
            <div className="font-mono-archival text-[10.5px] tracking-[0.28em] text-[#c9a45c] uppercase">
              ACQUISITION RECORD · 本次开包清点 ({pendingSession.cards.length}张)
            </div>
            <h2 className="font-display text-2xl font-bold text-[#f7efe0] mt-1">
              {openedPackDef.name}
              {pendingSession.resolvedPackId
                ? ` → ${getPackOrFallback(pendingSession.resolvedPackId).name}`
                : ''}
            </h2>

            <div className="mt-2 flex items-center justify-center gap-2.5 flex-wrap text-xs">
              {eventMeta && (
                <span
                  className="px-2.5 py-0.5 rounded-full border font-medium"
                  style={{
                    borderColor: eventMeta.accent,
                    color: eventMeta.accent,
                    backgroundColor: `${eventMeta.accent}18`,
                  }}
                >
                  ✦ {eventMeta.name}
                </span>
              )}
              {pendingSession.expGained ? (
                <span className="px-2.5 py-0.5 rounded-full bg-[#6ec4d9]/15 border border-[#6ec4d9]/40 text-[#9ce8fa]">
                  馆藏经验 +{pendingSession.expGained} EXP
                </span>
              ) : null}
              {totalCreditsBonus > 0 && (
                <span className="px-2.5 py-0.5 rounded-full bg-[#c9a45c]/15 border border-[#c9a45c]/40 text-[#f0cf80]">
                  首次收录 +{totalCreditsBonus} 星尘币
                </span>
              )}
              {totalShardsEarned > 0 && (
                <span className="px-2.5 py-0.5 rounded-full bg-[#4ea394]/15 border border-[#4ea394]/40 text-[#85e0cf]">
                  重复转化 +{totalShardsEarned} 文明碎片
                </span>
              )}
            </div>
          </div>

          {/* Surprise Bonus Mystery Pack Dropped Banner! */}
          {pendingSession.bonusDropPackId && (() => {
            const dropPack = getPackOrFallback(pendingSession.bonusDropPackId);
            return (
              <div className="mb-4 w-full max-w-3xl px-4 py-3 rounded-xl border border-[#5df5d8]/65 bg-gradient-to-r from-[#5df5d8]/15 via-[#181329]/90 to-[#f5cc66]/15 flex flex-col sm:flex-row items-center justify-between gap-2">
                <div className="text-left">
                  <div className="font-mono-archival text-[10px] tracking-[0.24em] text-[#5df5d8] uppercase">
                    MYSTERY BONUS DROP · 惊喜掉落！
                  </div>
                  <div className="text-sm text-[#f7efe0] mt-0.5">
                    开包余波震落了一包 <strong className="text-[#8efce8]">「{dropPack.name}」</strong>，已存入你的个人卡包库！
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onFinishSession();
                    onSelectPack({ packId: dropPack.id, mode: 'inventory' });
                    setPhase('READY');
                  }}
                  className="shrink-0 px-4 py-1.5 rounded-full text-xs font-semibold bg-[#5df5d8] text-[#081412] hover:brightness-110 cursor-pointer"
                >
                  立即前往拆封 →
                </button>
              </div>
            );
          })()}

          {/* Newly Unlocked Pack Achievements Banner */}
          {pendingSession.newPackAchievementsUnlocked &&
            pendingSession.newPackAchievementsUnlocked.length > 0 && (
              <div className="mb-4 w-full max-w-3xl px-4 py-3 rounded-lg border border-[#c796f0]/60 bg-gradient-to-r from-[#c796f0]/15 via-[#1a1426]/90 to-[#c796f0]/15 text-center">
                <div className="font-mono-archival text-[10px] tracking-[0.26em] text-[#d8b4fa] uppercase">
                  EXCLUSIVE PACK ACHIEVEMENT · 限定卡包成就已达成！
                </div>
                <div className="mt-1 flex items-center justify-center gap-3 flex-wrap">
                  {pendingSession.newPackAchievementsUnlocked.map((aid) => {
                    const ach = PACK_ACHIEVEMENTS.find((a) => a.id === aid);
                    if (!ach) return null;
                    const rPack = getPackOrFallback(ach.rewardPackId);
                    return (
                      <div key={aid} className="text-sm text-[#f6eefc]">
                        <strong className="text-[#e1c0ff]">「{ach.name}」</strong>
                        <span className="text-xs text-[#cbbcd8] ml-1.5">
                          获赠「{rPack.name}」×{ach.rewardPackQty} 已存入卡包库！
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

          {/* Newly Unlocked Hidden Bonds Banner */}
          {pendingSession.newBondsUnlocked.length > 0 && (
            <div className="mb-4 w-full max-w-3xl px-4 py-3 rounded-lg border border-[#e8c16b]/60 bg-gradient-to-r from-[#c9a45c]/18 via-[#241d11]/90 to-[#c9a45c]/18 text-center">
              <div className="font-mono-archival text-[10px] tracking-[0.26em] text-[#f2cf7e] uppercase">
                HIDDEN BOND AWAKENED · 隐藏羁绊已达成！
              </div>
              <div className="mt-1 flex items-center justify-center gap-3 flex-wrap">
                {pendingSession.newBondsUnlocked.map((bid) => {
                  const bond = HIDDEN_BONDS.find((b) => b.id === bid);
                  if (!bond) return null;
                  return (
                    <div key={bid} className="text-sm text-[#faf2e0]">
                      <span className="font-bold text-[#f5d07a]">「{bond.name}」</span>
                      <span className="text-xs text-[#d6cbb7] ml-1.5">
                        获得称号「{bond.reward.title}」· +{bond.reward.credits}币 / +{bond.reward.shards}碎片
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Adaptive 3..10 Card Interactive Summary Grid */}
          <div
            className={`grid gap-4 justify-items-center w-full ${
              pendingSession.cards.length <= 3
                ? 'grid-cols-1 sm:grid-cols-3 max-w-3xl'
                : pendingSession.cards.length === 4
                  ? 'grid-cols-2 sm:grid-cols-4 max-w-4xl'
                  : 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-5'
            }`}
          >
            {pendingSession.cards.map((inst) => {
              const card = cardMap[inst.cardId];
              if (!card) return null;
              return (
                <div key={inst.instanceId} className="flex flex-col items-center gap-1.5">
                  <CollectorCard3D
                    card={card}
                    finish={inst.finish}
                    size={pendingSession.cards.length >= 8 ? 'xs' : 'sm'}
                    interactive
                    reducedMotion={reducedMotion}
                    isMisprint={inst.isMisprint}
                    isSigned={inst.isSigned}
                    isNew={inst.isNewCard}
                    onClick={() => onInspectCard(card, inst)}
                  />
                  <div className="text-[10.5px] font-mono-archival text-center">
                    {inst.isNewCard ? (
                      <span className="text-[#ecd08b]">NEW · +{inst.creditsBonus}币</span>
                    ) : (
                      <span className="text-[#8ad4c6]">
                        {inst.isNewFinish ? '新工艺! ' : '重复 '}+{inst.shardsEarned}碎片
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="mt-7 flex items-center justify-center gap-3 flex-wrap">
            <button
              type="button"
              onClick={handleOpenAnother}
              className="inline-flex items-center gap-2 px-7 py-2.5 rounded-full text-sm font-semibold tracking-[0.14em] bg-gradient-to-r from-[#dfba6b] to-[#b88d38] text-[#0c0d10] hover:brightness-110 transition cursor-pointer shadow-[0_8px_28px_rgba(201,164,92,0.3)]"
            >
              <RotateCcw className="w-4 h-4" />
              <span>继续开包</span>
            </button>
          </div>
          <p className="mt-2 text-[11px] text-[#8d8476]">
            点击任意卡牌可进入 3D 鉴赏模式旋转、翻面或升级工艺
          </p>
        </div>
      )}
    </div>
  );
};
