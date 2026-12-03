import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  PackageOpen,
  BookOpen,
  Award,
  Frame,
  Settings,
  Volume2,
  VolumeX,
  Coins,
  Gem,
  FlaskConical,
} from 'lucide-react';
import { ECONOMY_CONFIG } from './config/probabilities';
import { DEFAULT_PACK_ID, PACKS, getPackOrFallback } from './config/packs';
import {
  LEVEL_MILESTONES,
  MARKET_SHELF_CONFIG,
  PACK_ACHIEVEMENTS,
  computeCollectorLevel,
} from './config/packProgression';
import { HIDDEN_BONDS } from './data/bonds';
import { buildCardMap, getAllCards } from './data/cardsIndex';
import { buildCustomAnomalyCard } from './data/customAnomalies';
import {
  executePackOpen,
  redeemCardWithShards,
  upgradeCardFinishWithShards,
} from './engine/gachaEngine';
import {
  claimLevelMilestone,
  getDiscountedPackPrice,
  grantPackToSave,
  refreshMarketShelf,
} from './engine/packSystem';
import { soundEngine } from './engine/soundEngine';
import {
  createInitialSave,
  loadSaveFromStorage,
  persistSaveToStorage,
} from './engine/storage';
import type {
  CardDefinition,
  CardFinish,
  CustomAnomalyInput,
  DevOverrideConfig,
  ExhibitionState,
  PackDefinition,
  PackId,
  PackOpeningSession,
  PulledCardInstance,
  SaveDataV1,
} from './types/game';
import { BondsWorkshopView } from './components/BondsWorkshopView';
import { CardInspectorModal } from './components/CardInspectorModal';
import { CodexView } from './components/CodexView';
import { CollectorProgressModal } from './components/CollectorProgressModal';
import { ExhibitionGalleryView } from './components/ExhibitionGalleryView';
import {
  PackOpeningStage,
  type SelectedPackSource,
} from './components/PackOpeningStage';
import { RarityCutscene } from './components/RarityCutscene';
import { SettingsDevLabView } from './components/SettingsDevLabView';

type AppTab = 'vault' | 'codex' | 'bonds' | 'exhibition' | 'settings';

export function App() {
  // Real persistent save
  const [realSave, setRealSave] = useState<SaveDataV1>(() => loadSaveFromStorage());

  // Isolated Dev QA Sandbox state (NEVER written to localStorage!)
  const [devOverride, setDevOverride] = useState<DevOverrideConfig>({
    enabled: false,
    forceRarity: 'auto',
    forceFinish: 'auto',
    forceEvent: 'auto',
    freePacks: true,
  });
  const [sandboxSave, setSandboxSave] = useState<SaveDataV1 | null>(null);

  const activeSave = devOverride.enabled && sandboxSave ? sandboxSave : realSave;

  const commitSave = useCallback(
    (updater: (prev: SaveDataV1) => SaveDataV1) => {
      if (devOverride.enabled) {
        setSandboxSave((prev) => updater(prev ?? structuredClone(realSave)));
      } else {
        setRealSave((prev) => {
          const next = updater(prev);
          persistSaveToStorage(next);
          return next;
        });
      }
    },
    [devOverride.enabled, realSave]
  );

  const [activeTab, setActiveTab] = useState<AppTab>('vault');
  const [packSelection, setPackSelection] = useState<SelectedPackSource>({
    packId: DEFAULT_PACK_ID,
    mode: 'permanent',
  });
  const [toast, setToast] = useState<string | null>(null);
  const [progressModalTab, setProgressModalTab] = useState<'levels' | 'achievements' | null>(null);

  const [inspectState, setInspectState] = useState<{
    card: CardDefinition;
    finish?: CardFinish;
    signed?: boolean;
    misprint?: boolean;
  } | null>(null);

  const [previewCutscene, setPreviewCutscene] = useState<{
    card: CardDefinition;
    instance: PulledCardInstance;
  } | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 3500);
    return () => window.clearTimeout(t);
  }, [toast]);

  // Sync audio & reduced motion preferences
  useEffect(() => {
    soundEngine.configure(activeSave.preferences.muted, activeSave.preferences.volume);
    document.body.classList.toggle('reduced-motion', activeSave.preferences.reducedMotion);
  }, [activeSave.preferences]);

  const allCards = useMemo(
    () => getAllCards(activeSave.customAnomalies),
    [activeSave.customAnomalies]
  );
  const cardMap = useMemo(
    () => buildCardMap(activeSave.customAnomalies),
    [activeSave.customAnomalies]
  );

  // Commit pack opening atomically BEFORE tear animation finishes
  const handleCommitPackOpen = useCallback(
    (
      packId: PackId,
      opts?: { useInventory?: boolean; shelfSlotId?: string; useShardsVault?: boolean }
    ): PackOpeningSession | null => {
      const pack = getPackOrFallback(packId);
      const free = devOverride.enabled && devOverride.freePacks;
      const useInventory = Boolean(opts?.useInventory);
      const useShardsVault = Boolean(opts?.useShardsVault);

      if (useInventory) {
        if ((activeSave.packInventory[pack.id] ?? 0) <= 0) {
          showToast('库存中已无此卡包');
          return null;
        }
      } else if (!free) {
        if (useShardsVault) {
          const sCost = pack.shardCost ?? ECONOMY_CONFIG.forgedVaultPackShardCost;
          if (activeSave.shards < sCost) {
            showToast('文明碎片不足，无法锻造保底臻品包');
            return null;
          }
        } else {
          const slot = opts?.shelfSlotId
            ? activeSave.marketShelf.slots.find((s) => s.slotId === opts.shelfSlotId)
            : undefined;
          if (opts?.shelfSlotId && (!slot || slot.stock <= 0)) {
            showToast('该货架展位已售罄，请刷新随机货架！');
            return null;
          }
          const price = getDiscountedPackPrice(pack, slot?.discountPercent);
          if (pack.cost <= 0) {
            showToast('此卡包为等级/成就限定包，无法直接购买');
            return null;
          }
          if (activeSave.credits < price) {
            showToast('星尘币不足，可免费领取馆藏研究津贴！');
            return null;
          }
        }
      }

      const prevLevel = computeCollectorLevel(activeSave.collectorExp).level;
      const { nextSave, session } = executePackOpen(activeSave, pack.id, {
        useInventory,
        shelfSlotId: opts?.shelfSlotId,
        useShardsVault,
        devOverride,
      });
      const nextLevel = computeCollectorLevel(nextSave.collectorExp).level;

      if (devOverride.enabled) {
        setSandboxSave(nextSave);
      } else {
        setRealSave(nextSave);
        persistSaveToStorage(nextSave);
      }

      if (nextLevel > prevLevel) {
        showToast(`馆藏等级晋升至 Lv.${nextLevel}！可前往领取专属晋升礼匣！`);
      }

      return session;
    },
    [activeSave, devOverride, showToast]
  );

  const handleRefreshMarketShelf = useCallback(() => {
    const res = refreshMarketShelf(activeSave, {
      freeOverride: devOverride.enabled && devOverride.freePacks,
    });
    if (!res) {
      showToast(`星尘币不足 ${MARKET_SHELF_CONFIG.paidRefreshCost}，可点击右上角免费领津贴！`);
      return;
    }
    commitSave(() => res.nextSave);
    if (res.spawnedRare) {
      soundEngine.playBondUnlocked();
      showToast('✦ 惊现极稀神秘/奇点卡包上架随机货架！');
    } else {
      showToast('随机货架已焕新，4 款精选卡包已上架！');
    }
    const firstSlot = res.nextSave.marketShelf.slots[0];
    if (firstSlot) {
      setPackSelection({
        packId: firstSlot.packId,
        mode: 'rotating',
        shelfSlotId: firstSlot.slotId,
      });
    }
  }, [activeSave, commitSave, devOverride.enabled, devOverride.freePacks, showToast]);

  const handleClaimLevelReward = useCallback(
    (level: number) => {
      const next = claimLevelMilestone(activeSave, level);
      if (!next) return;
      const milestone = LEVEL_MILESTONES.find((m) => m.level === level);
      const pack = milestone ? getPackOrFallback(milestone.packId) : null;
      commitSave(() => next);
      showToast(
        pack
          ? `已领取 Lv.${level} 奖励：「${pack.name}」已存入我的卡包库！`
          : `已领取 Lv.${level} 等级奖励！`
      );
    },
    [activeSave, commitSave, showToast]
  );

  const handleJumpToOpenPack = useCallback(
    (pack: PackDefinition) => {
      const ownedQty = activeSave.packInventory[pack.id] ?? 0;
      if (ownedQty > 0) {
        setPackSelection({ packId: pack.id, mode: 'inventory' });
      } else {
        const shelfSlot = activeSave.marketShelf.slots.find(
          (s) => s.packId === pack.id && s.stock > 0
        );
        if (shelfSlot) {
          setPackSelection({
            packId: pack.id,
            mode: 'rotating',
            shelfSlotId: shelfSlot.slotId,
          });
        } else {
          setPackSelection({ packId: pack.id, mode: 'permanent' });
        }
      }
      setActiveTab('vault');
    },
    [activeSave.marketShelf.slots, activeSave.packInventory]
  );

  const handleMarkCardRevealed = useCallback(
    (instanceId: string) => {
      commitSave((prev) => {
        if (!prev.pendingOpening) return prev;
        return {
          ...prev,
          pendingOpening: {
            ...prev.pendingOpening,
            cards: prev.pendingOpening.cards.map((c) =>
              c.instanceId === instanceId ? { ...c, revealed: true } : c
            ),
          },
        };
      });
    },
    [commitSave]
  );

  const handleRevealAllCards = useCallback(() => {
    commitSave((prev) => {
      if (!prev.pendingOpening) return prev;
      return {
        ...prev,
        pendingOpening: {
          ...prev.pendingOpening,
          cards: prev.pendingOpening.cards.map((c) => ({ ...c, revealed: true })),
        },
      };
    });
  }, [commitSave]);

  const handleFinishSession = useCallback(() => {
    commitSave((prev) => ({
      ...prev,
      pendingOpening: null,
    }));
  }, [commitSave]);

  const handleClaimGrant = useCallback(() => {
    soundEngine.playBondUnlocked();
    commitSave((prev) => ({
      ...prev,
      credits: prev.credits + ECONOMY_CONFIG.grantAmount,
      stats: {
        ...prev.stats,
        grantsClaimed: prev.stats.grantsClaimed + 1,
      },
    }));
    showToast(`已领取馆藏研究津贴 +${ECONOMY_CONFIG.grantAmount} 星尘币`);
  }, [commitSave, showToast]);

  const handleRedeemCard = useCallback(
    (card: CardDefinition) => {
      const res = redeemCardWithShards(activeSave, card);
      if (!res) {
        showToast('文明碎片不足或已拥有该档案');
        return;
      }
      commitSave(() => res.nextSave);
      if (res.unlockedBondIds.length > 0) {
        const names = res.unlockedBondIds
          .map((id) => HIDDEN_BONDS.find((b) => b.id === id)?.name)
          .filter(Boolean)
          .join('、');
        showToast(`已兑换「${card.name}」，并激活隐藏羁绊「${names}」！`);
      } else {
        showToast(`已使用文明碎片兑换「${card.name}」`);
      }
    },
    [activeSave, commitSave, showToast]
  );

  const handleUpgradeFinish = useCallback(
    (card: CardDefinition, targetFinish: 'holo' | 'gilded') => {
      const next = upgradeCardFinishWithShards(activeSave, card, targetFinish);
      if (!next) {
        showToast('文明碎片不足或前置工艺尚未解锁');
        return;
      }
      commitSave(() => next);
      showToast(`「${card.name}」已精修升级至${targetFinish === 'holo' ? '全息版' : '鎏金版'}！`);
    },
    [activeSave, commitSave, showToast]
  );

  const handleToggleFavorite = useCallback(
    (cardId: string) => {
      commitSave((prev) => {
        const entry = prev.collection[cardId];
        if (!entry) return prev;
        return {
          ...prev,
          collection: {
            ...prev.collection,
            [cardId]: { ...entry, favorite: !entry.favorite },
          },
        };
      });
    },
    [commitSave]
  );

  const handlePinToExhibition = useCallback(
    (
      cardId: string,
      finish: CardFinish,
      opts?: { signed?: boolean; misprint?: boolean }
    ) => {
      commitSave((prev) => {
        const slots = [...prev.exhibition.slots];
        const emptyIdx = slots.findIndex((s) => s === null);
        const targetIdx = emptyIdx >= 0 ? emptyIdx : 0;
        slots[targetIdx] = {
          cardId,
          finish,
          showSigned: opts?.signed,
          showMisprint: opts?.misprint,
        };
        return {
          ...prev,
          exhibition: { ...prev.exhibition, slots },
        };
      });
      showToast('已陈列至私人展览馆！');
    },
    [commitSave, showToast]
  );

  const handleAddCustomAnomaly = useCallback(
    (input: CustomAnomalyInput) => {
      commitSave((prev) => {
        const newCard = buildCustomAnomalyCard(input, prev.customAnomalies.length);
        return {
          ...prev,
          customAnomalies: [...prev.customAnomalies, newCard],
        };
      });
    },
    [commitSave]
  );

  const handleDeleteCustomAnomaly = useCallback(
    (cardId: string) => {
      commitSave((prev) => ({
        ...prev,
        customAnomalies: prev.customAnomalies.filter((c) => c.id !== cardId),
      }));
      showToast('已删除该自定义异常档案');
    },
    [commitSave, showToast]
  );

  // ================= DEV QA SANDBOX ACTIONS =================
  const handleToggleDevMode = useCallback(
    (enabled: boolean) => {
      if (enabled) {
        const clone = structuredClone(realSave);
        clone.pendingOpening = null;
        setSandboxSave(clone);
        setDevOverride((prev) => ({ ...prev, enabled: true }));
        showToast('已进入独立开发测试沙盒（真实存档已安全冻结）');
      } else {
        setSandboxSave(null);
        setDevOverride({
          enabled: false,
          forceRarity: 'auto',
          forceFinish: 'auto',
          forceEvent: 'auto',
          freePacks: true,
        });
        showToast('已退出测试沙盒，恢复真实存档与标准概率');
      }
    },
    [realSave, showToast]
  );

  const handleDevPreviewCutscene = useCallback(
    (rarity: 'SSR' | 'UR' | 'EX') => {
      const pool = allCards.filter((c) => c.rarity === rarity);
      const card = pool[Math.floor(Math.random() * pool.length)] ?? allCards[0];
      const finish: CardFinish =
        rarity === 'EX' ? 'anomaly' : rarity === 'UR' ? 'gilded' : 'holo';
      setPreviewCutscene({
        card,
        instance: {
          instanceId: `preview-${Date.now()}`,
          cardId: card.id,
          rarity: card.rarity,
          finish,
          isNewCard: true,
          isNewFinish: true,
          shardsEarned: 0,
          creditsBonus: 0,
          isSigned: rarity === 'UR',
          pulledAt: Date.now(),
          revealed: true,
        },
      });
    },
    [allCards]
  );

  const handleDevUnlockAllSandbox = useCallback(() => {
    if (!devOverride.enabled) return;
    setSandboxSave((prev) => {
      let base = prev ? structuredClone(prev) : structuredClone(realSave);
      const now = Date.now();
      for (const c of getAllCards(base.customAnomalies)) {
        base.collection[c.id] = {
          cardId: c.id,
          firstObtainedAt: now,
          totalCount: 4,
          finishes: { standard: 1, holo: 1, gilded: 1, anomaly: 1 },
          hasMisprint: c.rarity === 'SR' || c.rarity === 'EX',
          hasSigned: c.rarity === 'SSR' || c.rarity === 'UR',
          favorite: c.rarity === 'UR',
        };
      }
      for (const b of HIDDEN_BONDS) {
        base.unlockedBonds[b.id] = now;
        if (!base.unlockedTitles.includes(b.reward.title)) {
          base.unlockedTitles.push(b.reward.title);
        }
        if (b.reward.unlockBackground && !base.unlockedThemes.includes(b.reward.unlockBackground)) {
          base.unlockedThemes.push(b.reward.unlockBackground);
        }
      }
      for (const p of PACKS) {
        base = grantPackToSave(base, p.id, 1);
        base.packCodex[p.id] = {
          ...base.packCodex[p.id],
          openedCount: Math.max(1, base.packCodex[p.id]?.openedCount ?? 1),
          bestRarityPulled: p.tier === 'mythic' ? 'EX' : 'UR',
        };
      }
      for (const ach of PACK_ACHIEVEMENTS) {
        base.claimedPackAchievements[ach.id] = now;
      }
      base.credits = 99999;
      base.shards = 99999;
      base.collectorExp = 12000;
      return base;
    });
    soundEngine.playBondUnlocked();
    showToast('沙盒内已解锁全 180 卡牌、25 种卡包图鉴与 28 组隐藏羁绊！');
  }, [devOverride.enabled, realSave, showToast]);

  const handleDevSpawnMythicShelf = useCallback(() => {
    if (!devOverride.enabled) return;
    setSandboxSave((prev) => {
      const base = prev ? structuredClone(prev) : structuredClone(realSave);
      const res = refreshMarketShelf(base, {
        freeOverride: true,
        forceMystery: true,
        forceSingularity: true,
      });
      return res ? res.nextSave : base;
    });
    setPackSelection({ packId: 'mystery-singularity', mode: 'rotating' });
    soundEngine.playBondUnlocked();
    showToast('沙盒货架已刷出「未编目黑盒神秘包」与「奇点·人类群星终焉匣」！');
  }, [devOverride.enabled, realSave, showToast]);

  const handleDevGrantAllPacksSandbox = useCallback(() => {
    if (!devOverride.enabled) return;
    setSandboxSave((prev) => {
      let base = prev ? structuredClone(prev) : structuredClone(realSave);
      for (const p of PACKS) {
        base = grantPackToSave(base, p.id, 2);
      }
      return base;
    });
    soundEngine.playBondUnlocked();
    showToast('沙盒个人卡包库已获赠全部 25 种卡包各 ×2！');
  }, [devOverride.enabled, realSave, showToast]);

  const handleDevAddExpSandbox = useCallback(() => {
    if (!devOverride.enabled) return;
    setSandboxSave((prev) => {
      const base = prev ? structuredClone(prev) : structuredClone(realSave);
      base.collectorExp += 600;
      return base;
    });
    soundEngine.playBondUnlocked();
    showToast('沙盒馆藏经验 +600 EXP，可在开包台点击等级条领取晋升礼匣！');
  }, [devOverride.enabled, realSave, showToast]);

  const ownedUniqueCount = useMemo(
    () => allCards.filter((c) => Boolean(activeSave.collection[c.id])).length,
    [activeSave.collection, allCards]
  );

  const navItems: { id: AppTab; label: string; icon: React.ReactNode }[] = [
    { id: 'vault', label: '开包台', icon: <PackageOpen className="w-4 h-4" /> },
    { id: 'codex', label: `图鉴 ${ownedUniqueCount}/${allCards.length}`, icon: <BookOpen className="w-4 h-4" /> },
    { id: 'bonds', label: '羁绊与工坊', icon: <Award className="w-4 h-4" /> },
    { id: 'exhibition', label: '私人展馆', icon: <Frame className="w-4 h-4" /> },
    { id: 'settings', label: '档案与测试', icon: <Settings className="w-4 h-4" /> },
  ];

  return (
    <div className="min-h-screen museum-backdrop flex flex-col">
      {/* ================= DEV SANDBOX BANNER ================= */}
      {devOverride.enabled && (
        <div className="bg-[#0f2624] border-b border-[#5df5d8]/45 px-4 py-1.5 flex items-center justify-between gap-3 text-xs text-[#90fae6]">
          <div className="flex items-center gap-2">
            <FlaskConical className="w-3.5 h-3.5 text-[#5df5d8]" />
            <span>
              <strong>DEV TEST SANDBOX</strong> · 当前处于隔离测试沙盒，真实存档与默认概率均未修改
              {devOverride.forceRarity !== 'auto' ? ` · 强制:${devOverride.forceRarity}` : ''}
              {devOverride.forceFinish !== 'auto' ? ` · 工艺:${devOverride.forceFinish}` : ''}
              {devOverride.forceEvent !== 'auto' ? ` · 事件:${devOverride.forceEvent}` : ''}
            </span>
          </div>
          <button
            type="button"
            onClick={() => handleToggleDevMode(false)}
            className="px-2.5 py-0.5 rounded bg-[#f2577b]/85 text-white text-[11px] hover:brightness-110 cursor-pointer shrink-0"
          >
            退出沙盒
          </button>
        </div>
      )}

      {/* ================= MUSEUM TOP NAVIGATION HEADER ================= */}
      <header className="sticky top-0 z-40 bg-[#0a0b0e]/92 backdrop-blur-md border-b border-[#c9a45c]/20">
        <div className="max-w-7xl mx-auto px-3 sm:px-5 h-15 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => setActiveTab('vault')}
            className="flex items-center gap-2.5 text-left cursor-pointer group shrink-0"
          >
            <div className="w-8 h-8 rounded border border-[#c9a45c]/55 bg-[#151720] flex items-center justify-center group-hover:border-[#ecd08b] transition">
              <svg viewBox="0 0 32 32" className="w-5 h-5 text-[#d9b262]" fill="none">
                <circle cx="16" cy="16" r="11" stroke="currentColor" strokeWidth="1.2" strokeOpacity="0.65" />
                <polygon points="16,3 18.5,13.5 29,16 18.5,18.5 16,29 13.5,18.5 3,16 13.5,13.5" fill="currentColor" />
              </svg>
            </div>
            <div className="hidden sm:block">
              <div className="font-display text-sm font-bold tracking-[0.2em] text-[#f5ecdc] leading-none">
                HUMANITY
              </div>
              <div className="text-[10px] text-[#9b9283] tracking-[0.12em] mt-0.5">
                人类群星闪耀时
              </div>
            </div>
          </button>

          {/* Desktop / Tablet Navigation */}
          <nav className="hidden md:flex items-center gap-1" aria-label="主导航">
            {navItems.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    soundEngine.playClick();
                    setActiveTab(item.id);
                  }}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition cursor-pointer ${
                    active
                      ? 'bg-[#c9a45c]/18 text-[#f5da94] border border-[#c9a45c]/45'
                      : 'text-[#a69d8d] hover:text-[#f2eadb] border border-transparent hover:bg-white/5'
                  }`}
                >
                  {item.icon}
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Right Currencies & Quick Audio Toggle */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleClaimGrant}
              title="星尘币（点击随时免费领取研究津贴）"
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#151822] border border-[#c9a45c]/35 text-xs font-mono-archival text-[#f2d282] hover:border-[#e8bf68] transition cursor-pointer"
            >
              <Coins className="w-3.5 h-3.5 text-[#c9a45c]" />
              <span>{activeSave.credits}</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('bonds')}
              title="文明碎片（点击前往碎片工坊）"
              className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#151822] border border-[#4ea394]/35 text-xs font-mono-archival text-[#8ae0cf] hover:border-[#4ea394] transition cursor-pointer"
            >
              <Gem className="w-3.5 h-3.5 text-[#4ea394]" />
              <span>{activeSave.shards}</span>
            </button>

            <button
              type="button"
              onClick={() =>
                commitSave((prev) => ({
                  ...prev,
                  preferences: { ...prev.preferences, muted: !prev.preferences.muted },
                }))
              }
              aria-label={activeSave.preferences.muted ? '取消静音' : '静音'}
              className="p-1.5 rounded-lg border border-white/10 text-[#a59b8a] hover:text-white hover:border-white/25 transition cursor-pointer"
            >
              {activeSave.preferences.muted ? (
                <VolumeX className="w-4 h-4 text-[#e05b4d]" />
              ) : (
                <Volume2 className="w-4 h-4" />
              )}
            </button>
          </div>
        </div>
      </header>

      {/* ================= MAIN GALLERY STAGE ================= */}
      <main className="flex-1 flex flex-col pb-16 md:pb-0">
        {activeTab === 'vault' && (
          <PackOpeningStage
            save={activeSave}
            selection={packSelection}
            onSelectPack={setPackSelection}
            cardMap={cardMap}
            devOverride={devOverride}
            onCommitPackOpen={handleCommitPackOpen}
            onRefreshMarketShelf={handleRefreshMarketShelf}
            onMarkCardRevealed={handleMarkCardRevealed}
            onRevealAllCards={handleRevealAllCards}
            onFinishSession={handleFinishSession}
            onInspectCard={(card, inst) =>
              setInspectState({
                card,
                finish: inst?.finish,
                signed: inst?.isSigned,
                misprint: inst?.isMisprint,
              })
            }
            onClaimGrant={handleClaimGrant}
            onOpenProgressModal={(t) => setProgressModalTab(t)}
          />
        )}

        {activeTab === 'codex' && (
          <CodexView
            allCards={allCards}
            collection={activeSave.collection}
            packCodex={activeSave.packCodex}
            packInventory={activeSave.packInventory}
            reducedMotion={activeSave.preferences.reducedMotion}
            onInspectCard={(card) => setInspectState({ card })}
            onJumpToOpenPack={handleJumpToOpenPack}
          />
        )}

        {activeTab === 'bonds' && (
          <BondsWorkshopView
            allCards={allCards}
            cardMap={cardMap}
            collection={activeSave.collection}
            shards={activeSave.shards}
            unlockedBonds={activeSave.unlockedBonds}
            unlockedTitles={activeSave.unlockedTitles}
            activeTitle={activeSave.activeTitle}
            customAnomalies={activeSave.customAnomalies}
            onSelectTitle={(title) =>
              commitSave((prev) => ({
                ...prev,
                activeTitle: title,
                exhibition: { ...prev.exhibition, curatorTitle: title },
              }))
            }
            onInspectCard={(card) => setInspectState({ card })}
            onRedeemCard={handleRedeemCard}
            onUpgradeFinish={handleUpgradeFinish}
            onAddCustomAnomaly={handleAddCustomAnomaly}
            onDeleteCustomAnomaly={handleDeleteCustomAnomaly}
          />
        )}

        {activeTab === 'exhibition' && (
          <ExhibitionGalleryView
            allCards={allCards}
            cardMap={cardMap}
            collection={activeSave.collection}
            exhibition={activeSave.exhibition}
            unlockedThemes={activeSave.unlockedThemes}
            unlockedBondsCount={Object.keys(activeSave.unlockedBonds).length}
            reducedMotion={activeSave.preferences.reducedMotion}
            onUpdateExhibition={(next: ExhibitionState) =>
              commitSave((prev) => ({ ...prev, exhibition: next }))
            }
            onInspectCard={(card) => setInspectState({ card })}
          />
        )}

        {activeTab === 'settings' && (
          <SettingsDevLabView
            save={activeSave}
            cardMap={cardMap}
            devOverride={devOverride}
            onUpdatePreferences={(patch) =>
              commitSave((prev) => ({
                ...prev,
                preferences: { ...prev.preferences, ...patch },
              }))
            }
            onImportSave={(next) => {
              if (devOverride.enabled) {
                setSandboxSave(next);
              } else {
                setRealSave(next);
                persistSaveToStorage(next);
              }
            }}
            onResetSave={() => {
              const fresh = createInitialSave();
              if (devOverride.enabled) {
                setSandboxSave(fresh);
              } else {
                setRealSave(fresh);
                persistSaveToStorage(fresh);
              }
            }}
            onClaimGrant={handleClaimGrant}
            onToggleDevMode={handleToggleDevMode}
            onUpdateDevOverride={(patch) =>
              setDevOverride((prev) => ({ ...prev, ...patch }))
            }
            onDevPreviewCutscene={handleDevPreviewCutscene}
            onDevUnlockAllSandbox={handleDevUnlockAllSandbox}
            onDevSpawnMythicShelf={handleDevSpawnMythicShelf}
            onDevGrantAllPacksSandbox={handleDevGrantAllPacksSandbox}
            onDevAddExpSandbox={handleDevAddExpSandbox}
          />
        )}
      </main>

      {/* ================= COLLECTOR LEVEL & PACK ACHIEVEMENTS MODAL ================= */}
      {progressModalTab && (
        <CollectorProgressModal
          save={activeSave}
          allCards={allCards}
          initialTab={progressModalTab}
          onClose={() => setProgressModalTab(null)}
          onClaimLevelReward={handleClaimLevelReward}
          onJumpToPackInventory={(packId) => {
            setPackSelection({ packId, mode: 'inventory' });
            setActiveTab('vault');
          }}
        />
      )}

      {/* ================= CARD 3D INSPECTOR MODAL ================= */}
      {inspectState && (
        <CardInspectorModal
          card={inspectState.card}
          entry={activeSave.collection[inspectState.card.id]}
          initialFinish={inspectState.finish}
          initialSigned={inspectState.signed}
          initialMisprint={inspectState.misprint}
          shards={activeSave.shards}
          reducedMotion={activeSave.preferences.reducedMotion}
          onClose={() => setInspectState(null)}
          onToggleFavorite={handleToggleFavorite}
          onRedeemCard={handleRedeemCard}
          onUpgradeFinish={handleUpgradeFinish}
          onPinToExhibition={handlePinToExhibition}
        />
      )}

      {/* ================= DEV CUTSCENE PREVIEW MODAL ================= */}
      {previewCutscene && (
        <RarityCutscene
          card={previewCutscene.card}
          instance={previewCutscene.instance}
          reducedMotion={activeSave.preferences.reducedMotion}
          onComplete={() => setPreviewCutscene(null)}
        />
      )}

      {/* ================= MOBILE BOTTOM NAVIGATION BAR ================= */}
      <nav
        aria-label="移动端主导航"
        className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-[#0b0c10]/95 backdrop-blur-md border-t border-[#c9a45c]/25 px-1.5 py-1.5 grid grid-cols-5 gap-1"
      >
        {[
          { id: 'vault' as AppTab, label: '开包', icon: <PackageOpen className="w-4 h-4" /> },
          { id: 'codex' as AppTab, label: '图鉴', icon: <BookOpen className="w-4 h-4" /> },
          { id: 'bonds' as AppTab, label: '羁绊', icon: <Award className="w-4 h-4" /> },
          { id: 'exhibition' as AppTab, label: '展馆', icon: <Frame className="w-4 h-4" /> },
          { id: 'settings' as AppTab, label: '档案', icon: <Settings className="w-4 h-4" /> },
        ].map((item) => {
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                soundEngine.playClick();
                setActiveTab(item.id);
              }}
              className={`flex flex-col items-center justify-center py-1 rounded-lg text-[10px] gap-0.5 transition ${
                active ? 'bg-[#c9a45c]/20 text-[#f5da94]' : 'text-[#9c9383]'
              }`}
            >
              {item.icon}
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* ================= GLOBAL MUSEUM TOAST ================= */}
      {toast && (
        <div className="fixed bottom-20 md:bottom-5 left-1/2 -translate-x-1/2 z-50 px-5 py-2.5 rounded-full bg-[#181b25]/95 border border-[#c9a45c]/65 text-xs text-[#f6e6c3] shadow-[0_12px_36px_rgba(0,0,0,0.75)] backdrop-blur-md max-w-[90vw] text-center">
          {toast}
        </div>
      )}
    </div>
  );
}

export default App;
