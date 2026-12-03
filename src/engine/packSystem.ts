import {
  COLLECTOR_EXP_CONFIG,
  LEVEL_MILESTONES,
  MARKET_SHELF_CONFIG,
  PACK_ACHIEVEMENTS,
  computeCollectorLevel,
} from '../config/packProgression';
import { PACKS, PACK_MAP } from '../config/packs';
import type {
  CardDefinition,
  MarketShelfSlot,
  MarketShelfState,
  PackAchievementDefinition,
  PackCodexEntry,
  PackDefinition,
  PackId,
  Rarity,
  SaveDataV1,
} from '../types/game';
import { RARITY_ORDER } from '../config/probabilities';

function pickWeightedPack(pool: PackDefinition[]): PackDefinition {
  const total = pool.reduce((sum, p) => sum + (p.shelfWeight ?? 1), 0);
  let r = Math.random() * total;
  for (const p of pool) {
    r -= p.shelfWeight ?? 1;
    if (r <= 0) return p;
  }
  return pool[pool.length - 1];
}

/**
 * Generates a fresh 4-slot Curated Rotating Market Shelf from config-driven rotating packs,
 * plus ultra-rare spawns for Mystery & Mythic Singularity packs.
 */
export function generateRotatingShelfSlots(options?: {
  forceMystery?: boolean;
  forceSingularity?: boolean;
}): MarketShelfSlot[] {
  const rotatingPool = PACKS.filter((p) => p.shelfCategory === 'rotating');
  const chosen: PackDefinition[] = [];
  const used = new Set<PackId>();

  const normalSlotsCount =
    options?.forceMystery || options?.forceSingularity
      ? MARKET_SHELF_CONFIG.slotCount - (options.forceMystery && options.forceSingularity ? 2 : 1)
      : MARKET_SHELF_CONFIG.slotCount;

  // Roll mystery/singularity for the final slot naturally if not forced
  let spawnedSpecial: PackDefinition | null = null;
  if (!options?.forceMystery && !options?.forceSingularity) {
    const r = Math.random();
    if (r < MARKET_SHELF_CONFIG.singularitySpawnChance) {
      spawnedSpecial = PACK_MAP['mystery-singularity'] ?? null;
    } else if (
      r <
      MARKET_SHELF_CONFIG.singularitySpawnChance + MARKET_SHELF_CONFIG.mysterySpawnChance
    ) {
      spawnedSpecial = PACK_MAP['mystery-uncatalogued'] ?? null;
    }
  }

  const targetNormal = spawnedSpecial ? MARKET_SHELF_CONFIG.slotCount - 1 : normalSlotsCount;

  while (chosen.length < targetNormal && used.size < rotatingPool.length) {
    const available = rotatingPool.filter((p) => !used.has(p.id));
    if (!available.length) break;
    const pick = pickWeightedPack(available);
    used.add(pick.id);
    chosen.push(pick);
  }

  const slots: MarketShelfSlot[] = chosen.map((p, idx) => {
    const hasDiscount = Math.random() < MARKET_SHELF_CONFIG.discountChance;
    const discountPercent = hasDiscount ? (Math.random() < 0.45 ? 25 : 15) : undefined;
    const maxStock = p.shelfMaxStock ?? 2;
    return {
      slotId: `slot-${Date.now().toString(36)}-${idx}`,
      packId: p.id,
      stock: maxStock,
      maxStock,
      discountPercent,
      featuredTag: discountPercent ? `特惠 -${discountPercent}%` : undefined,
    };
  });

  if (options?.forceMystery && PACK_MAP['mystery-uncatalogued']) {
    slots.push({
      slotId: `slot-myst-${Date.now().toString(36)}`,
      packId: 'mystery-uncatalogued',
      stock: 1,
      maxStock: 1,
      featuredTag: '极稀现身!',
    });
  }
  if (options?.forceSingularity && PACK_MAP['mystery-singularity']) {
    slots.push({
      slotId: `slot-sing-${Date.now().toString(36)}`,
      packId: 'mystery-singularity',
      stock: 1,
      maxStock: 1,
      featuredTag: '神话奇点降临!',
    });
  }
  if (spawnedSpecial) {
    slots.push({
      slotId: `slot-spec-${Date.now().toString(36)}`,
      packId: spawnedSpecial.id,
      stock: 1,
      maxStock: 1,
      featuredTag:
        spawnedSpecial.id === 'mystery-singularity' ? '神话奇点降临!' : '极稀神秘现身!',
    });
  }

  return slots;
}

export function createInitialMarketShelf(): MarketShelfState {
  return {
    refreshCount: 0,
    freeRefreshesRemaining: MARKET_SHELF_CONFIG.startingFreeRefreshes,
    packsOpenedSinceRestock: 0,
    slots: generateRotatingShelfSlots(),
    lastRefreshedAt: Date.now(),
  };
}

export function getDiscountedPackPrice(pack: PackDefinition, discountPercent?: number): number {
  if (!discountPercent || pack.cost <= 0) return pack.cost;
  return Math.max(10, Math.round((pack.cost * (100 - discountPercent)) / 100));
}

export function recordPackCodexEntry(
  codex: Record<PackId, PackCodexEntry>,
  packId: PackId,
  opts: { obtainedDelta?: number; openedDelta?: number; bestRarity?: Rarity; now?: number }
): { nextCodex: Record<PackId, PackCodexEntry>; isNewDiscovery: boolean } {
  const now = opts.now ?? Date.now();
  const prev = codex[packId];
  const isNewDiscovery = !prev;

  let best = prev?.bestRarityPulled;
  if (opts.bestRarity) {
    if (!best || RARITY_ORDER.indexOf(opts.bestRarity) > RARITY_ORDER.indexOf(best)) {
      best = opts.bestRarity;
    }
  }

  const nextEntry: PackCodexEntry = {
    packId,
    firstObtainedAt: prev?.firstObtainedAt ?? now,
    obtainedCount: (prev?.obtainedCount ?? 0) + (opts.obtainedDelta ?? 0),
    openedCount: (prev?.openedCount ?? 0) + (opts.openedDelta ?? 0),
    bestRarityPulled: best,
    lastOpenedAt: opts.openedDelta ? now : prev?.lastOpenedAt,
  };

  return {
    isNewDiscovery,
    nextCodex: {
      ...codex,
      [packId]: nextEntry,
    },
  };
}

export function grantPackToSave(
  save: SaveDataV1,
  packId: PackId,
  qty = 1
): SaveDataV1 {
  const { nextCodex, isNewDiscovery } = recordPackCodexEntry(save.packCodex, packId, {
    obtainedDelta: qty,
  });
  return {
    ...save,
    collectorExp:
      save.collectorExp + (isNewDiscovery ? COLLECTOR_EXP_CONFIG.perNewPackDiscovered : 0),
    packInventory: {
      ...save.packInventory,
      [packId]: (save.packInventory[packId] ?? 0) + qty,
    },
    packCodex: nextCodex,
  };
}

export function getPackAchievementProgress(
  ach: PackAchievementDefinition,
  save: SaveDataV1,
  allCards: CardDefinition[]
): { current: number; target: number; satisfied: boolean } {
  const cond = ach.condition;
  switch (cond.type) {
    case 'packs_opened':
      return {
        current: save.stats.packsOpened,
        target: cond.count,
        satisfied: save.stats.packsOpened >= cond.count,
      };
    case 'unique_packs_opened': {
      const openedTypes = Object.values(save.packCodex).filter((e) => e.openedCount > 0).length;
      return {
        current: openedTypes,
        target: cond.count,
        satisfied: openedTypes >= cond.count,
      };
    }
    case 'unique_cards_owned': {
      const count = Object.keys(save.collection).length;
      return { current: count, target: cond.count, satisfied: count >= cond.count };
    }
    case 'series_owned': {
      const count = allCards.filter(
        (c) => c.series === cond.series && Boolean(save.collection[c.id])
      ).length;
      return { current: count, target: cond.count, satisfied: count >= cond.count };
    }
    case 'finish_owned': {
      const count = Object.values(save.collection).filter(
        (e) => e.finishes[cond.finish] > 0
      ).length;
      return { current: count, target: cond.count, satisfied: count >= cond.count };
    }
    case 'bonds_unlocked': {
      const count = Object.keys(save.unlockedBonds).length;
      return { current: count, target: cond.count, satisfied: count >= cond.count };
    }
    case 'bond_specific': {
      const matched = cond.bondIds.filter((bid) => Boolean(save.unlockedBonds[bid])).length;
      const target = cond.mode === 'all' ? cond.bondIds.length : 1;
      return { current: matched, target, satisfied: matched >= target };
    }
    case 'events_triggered': {
      // Also allow bond-groupchat-end as alternative unlock for 404 breach!
      const total = cond.events.reduce(
        (sum, ev) => sum + (save.stats.eventsTriggered[ev] ?? 0),
        0
      );
      const altBond = ach.id === 'pach-404-breach' && Boolean(save.unlockedBonds['bond-groupchat-end']);
      return {
        current: altBond ? cond.count : total,
        target: cond.count,
        satisfied: altBond || total >= cond.count,
      };
    }
  }
}

/**
 * Evaluates all Pack Achievements and grants newly achieved Exclusive Limited Packs!
 */
export function evaluatePackAchievements(
  save: SaveDataV1,
  allCards: CardDefinition[]
): { nextSave: SaveDataV1; newlyUnlockedIds: string[] } {
  let working = save;
  const newlyUnlockedIds: string[] = [];
  const now = Date.now();

  for (const ach of PACK_ACHIEVEMENTS) {
    if (working.claimedPackAchievements[ach.id]) continue;
    const prog = getPackAchievementProgress(ach, working, allCards);
    if (!prog.satisfied) continue;

    newlyUnlockedIds.push(ach.id);
    working = grantPackToSave(working, ach.rewardPackId, ach.rewardPackQty);
    const nextTitles =
      ach.rewardTitle && !working.unlockedTitles.includes(ach.rewardTitle)
        ? [...working.unlockedTitles, ach.rewardTitle]
        : working.unlockedTitles;

    working = {
      ...working,
      credits: working.credits + ach.rewardCredits,
      shards: working.shards + ach.rewardShards,
      unlockedTitles: nextTitles,
      claimedPackAchievements: {
        ...working.claimedPackAchievements,
        [ach.id]: now,
      },
    };
  }

  return { nextSave: working, newlyUnlockedIds };
}

export function getClaimableLevelMilestones(save: SaveDataV1): number[] {
  const { level } = computeCollectorLevel(save.collectorExp);
  return LEVEL_MILESTONES.filter(
    (m) => m.level <= level && !save.claimedLevelRewards.includes(m.level)
  ).map((m) => m.level);
}

export function claimLevelMilestone(save: SaveDataV1, targetLevel: number): SaveDataV1 | null {
  const { level } = computeCollectorLevel(save.collectorExp);
  if (targetLevel > level) return null;
  if (save.claimedLevelRewards.includes(targetLevel)) return null;
  const milestone = LEVEL_MILESTONES.find((m) => m.level === targetLevel);
  if (!milestone) return null;

  let next = grantPackToSave(save, milestone.packId, milestone.packQty);
  const nextTitles =
    milestone.title && !next.unlockedTitles.includes(milestone.title)
      ? [...next.unlockedTitles, milestone.title]
      : next.unlockedTitles;

  next = {
    ...next,
    updatedAt: Date.now(),
    credits: next.credits + milestone.credits,
    shards: next.shards + milestone.shards,
    unlockedTitles: nextTitles,
    claimedLevelRewards: [...next.claimedLevelRewards, targetLevel],
  };

  return next;
}

export function refreshMarketShelf(
  save: SaveDataV1,
  options?: { freeOverride?: boolean; forceMystery?: boolean; forceSingularity?: boolean }
): { nextSave: SaveDataV1; spawnedRare: boolean } | null {
  const useFree =
    Boolean(options?.freeOverride) || save.marketShelf.freeRefreshesRemaining > 0;

  if (!useFree && save.credits < MARKET_SHELF_CONFIG.paidRefreshCost) {
    return null;
  }

  const nextSlots = generateRotatingShelfSlots({
    forceMystery: options?.forceMystery,
    forceSingularity: options?.forceSingularity,
  });
  const spawnedRare = nextSlots.some(
    (s) => s.packId === 'mystery-uncatalogued' || s.packId === 'mystery-singularity'
  );

  const nextSave: SaveDataV1 = {
    ...save,
    updatedAt: Date.now(),
    credits: useFree
      ? save.credits
      : Math.max(0, save.credits - MARKET_SHELF_CONFIG.paidRefreshCost),
    marketShelf: {
      ...save.marketShelf,
      refreshCount: save.marketShelf.refreshCount + 1,
      freeRefreshesRemaining:
        options?.freeOverride
          ? save.marketShelf.freeRefreshesRemaining
          : Math.max(0, save.marketShelf.freeRefreshesRemaining - (useFree ? 1 : 0)),
      slots: nextSlots,
      lastRefreshedAt: Date.now(),
    },
  };

  return { nextSave, spawnedRare };
}
