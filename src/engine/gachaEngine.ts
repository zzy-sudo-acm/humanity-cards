import {
  COLLECTOR_EXP_CONFIG,
  MARKET_SHELF_CONFIG,
} from '../config/packProgression';
import { PACKS, getPackOrFallback } from '../config/packs';
import {
  ECONOMY_CONFIG,
  FINISH_ORDER,
  FINISH_RATES,
  PITY_CONFIG,
  RARITY_ORDER,
  RARITY_RATES,
  SPECIAL_EVENT_RATES,
} from '../config/probabilities';
import { HIDDEN_BONDS } from '../data/bonds';
import { getAllCards } from '../data/cardsIndex';
import type {
  CardCollectionEntry,
  CardDefinition,
  CardFinish,
  DevOverrideConfig,
  PackDefinition,
  PackId,
  PackOpeningSession,
  PulledCardInstance,
  Rarity,
  SaveDataV1,
  SpecialEventType,
} from '../types/game';
import {
  evaluatePackAchievements,
  getDiscountedPackPrice,
  grantPackToSave,
  recordPackCodexEntry,
} from './packSystem';

function randomId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

function pickWeighted<T extends string>(weights: Record<T, number>): T {
  const entries = Object.entries(weights) as [T, number][];
  let total = 0;
  for (const [, w] of entries) {
    if (w > 0) total += w;
  }
  if (total <= 0) return entries[0][0];
  let roll = Math.random() * total;
  for (const [key, w] of entries) {
    if (w <= 0) continue;
    roll -= w;
    if (roll <= 0) return key;
  }
  return entries[0][0];
}

export function rarityRank(rarity: Rarity): number {
  return RARITY_ORDER.indexOf(rarity);
}

export function finishRank(finish: CardFinish): number {
  return FINISH_ORDER.indexOf(finish);
}

function parseApproximateYear(era: string): number | null {
  if (/前\d+万/.test(era)) return -100000;
  const bcMatch = era.match(/前(\d+)/);
  if (bcMatch) return -parseInt(bcMatch[1], 10);
  if (/BCE/i.test(era)) {
    const m = era.match(/(\d+)/);
    return m ? -parseInt(m[1], 10) : -500;
  }
  const yearMatch = era.match(/(\d{3,4})/);
  if (yearMatch) return parseInt(yearMatch[1], 10);
  if (/春秋|战国|商朝|西汉|东汉|秦朝|史前|新石器/.test(era)) return -300;
  if (/唐|宋|元/.test(era)) return 1000;
  if (/明|清/.test(era)) return 1650;
  return null;
}

function matchesEraEpoch(card: CardDefinition, epoch: 'ancient' | 'early-modern' | 'modern'): boolean {
  const yr = parseApproximateYear(card.era);
  if (yr === null) return epoch === 'modern' && card.series === 'anomaly';
  if (epoch === 'ancient') return yr <= 500;
  if (epoch === 'early-modern') return yr >= 1450 && yr <= 1919;
  return yr >= 1920;
}

export function rollRarity(
  minRarity?: Rarity,
  override?: Partial<Record<Rarity, number>>
): Rarity {
  const table: Record<Rarity, number> = override
    ? {
        N: override.N ?? RARITY_RATES.N,
        R: override.R ?? RARITY_RATES.R,
        SR: override.SR ?? RARITY_RATES.SR,
        SSR: override.SSR ?? RARITY_RATES.SSR,
        UR: override.UR ?? RARITY_RATES.UR,
        EX: override.EX ?? RARITY_RATES.EX,
      }
    : RARITY_RATES;

  let picked = pickWeighted(table);
  if (minRarity && rarityRank(picked) < rarityRank(minRarity)) {
    picked = minRarity;
  }
  return picked;
}

export function rollFinish(
  minFinish?: CardFinish,
  override?: Partial<Record<CardFinish, number>>
): CardFinish {
  const table: Record<CardFinish, number> = override
    ? {
        standard: override.standard ?? FINISH_RATES.standard,
        holo: override.holo ?? FINISH_RATES.holo,
        gilded: override.gilded ?? FINISH_RATES.gilded,
        anomaly: override.anomaly ?? FINISH_RATES.anomaly,
      }
    : FINISH_RATES;

  let picked = pickWeighted(table);
  if (minFinish && finishRank(picked) < finishRank(minFinish)) {
    picked = minFinish;
  }
  return picked;
}

function rollSpecialEvent(
  pack: PackDefinition,
  devOverride?: DevOverrideConfig
): SpecialEventType | null {
  if (devOverride?.enabled) {
    if (devOverride.forceEvent === 'none') return null;
    if (devOverride.forceEvent !== 'auto') return devOverride.forceEvent;
  }

  if (pack.poolRule.isMysteryWrapper) {
    return 'mystery_pack';
  }

  const mult = pack.poolRule.eventRateMultiplier ?? 1;
  const favored = pack.poolRule.favoredEvent;
  const order: SpecialEventType[] = [
    'god_pack',
    'spacetime_rift',
    'printing_error',
    'signed_edition',
    'archive_leak',
    'historical_echo',
    'mystery_pack',
  ];

  const r = Math.random();
  let acc = 0;
  for (const ev of order) {
    const base = SPECIAL_EVENT_RATES[ev];
    const rate = base * mult * (favored === ev ? 2.8 : 1);
    acc += rate;
    if (r < acc) return ev;
  }
  return null;
}

/**
 * Fully config-driven card selector: scores candidates based on declarative PackPoolRule
 * (series weights, region keywords, tag keywords, era epoch, and custom anomalies).
 */
function pickCardFromPackRule(
  allCards: CardDefinition[],
  pack: PackDefinition,
  targetRarity: Rarity,
  excludeIds: Set<string>
): CardDefinition {
  let candidates = allCards.filter(
    (c) => c.rarity === targetRarity && !excludeIds.has(c.id)
  );
  if (!candidates.length) {
    candidates = allCards.filter((c) => c.rarity === targetRarity);
  }
  if (!candidates.length) {
    candidates = allCards;
  }

  const rule = pack.poolRule;
  const weights = candidates.map((c) => {
    let w = rule.seriesWeights[c.series] ?? 0.5;

    if (rule.regionKeywords?.length) {
      const hitRegion = rule.regionKeywords.some(
        (kw) => c.region.includes(kw) || c.lore.includes(kw) || c.tags.some((t) => t.includes(kw))
      );
      if (hitRegion) w *= rule.regionBoost ?? 6;
    }

    if (rule.tagKeywords?.length) {
      const hitTag = rule.tagKeywords.some(
        (kw) => c.tags.some((t) => t.includes(kw)) || c.title.includes(kw)
      );
      if (hitTag) w *= rule.tagBoost ?? 3;
    }

    if (rule.eraEpoch && matchesEraEpoch(c, rule.eraEpoch)) {
      w *= rule.eraBoost ?? 6;
    }

    if (c.isCustom && (rule.seriesWeights.anomaly ?? 0) >= 3) {
      w *= 2.4;
    }

    return Math.max(0.05, w);
  });

  const total = weights.reduce((s, x) => s + x, 0);
  let r = Math.random() * total;
  for (let i = 0; i < candidates.length; i++) {
    r -= weights[i];
    if (r <= 0) return candidates[i];
  }
  return candidates[candidates.length - 1];
}

export function calculateDuplicateShards(rarity: Rarity, finish: CardFinish): number {
  const base = ECONOMY_CONFIG.duplicateShardsByRarity[rarity];
  const mult = ECONOMY_CONFIG.duplicateFinishMultiplier[finish];
  return Math.round(base * mult);
}

export interface OpenPackOptions {
  /** Use an owned pack from save.packInventory (costs 0 credits) */
  useInventory?: boolean;
  /** Buy from a specific Rotating Market Shelf slot (applies discount & decrements stock) */
  shelfSlotId?: string;
  /** Pay with Civilization Shards if pack defines shardCost */
  useShardsVault?: boolean;
  devOverride?: DevOverrideConfig;
}

export interface OpenPackResult {
  nextSave: SaveDataV1;
  session: PackOpeningSession;
}

/**
 * Pure atomic, config-driven pack opening transaction.
 * Supports variable pack sizes (3..10 cards), region/era/craft/tier rules, guaranteed slots,
 * collector EXP & level progress, Pack Codex recording, Pack Achievements & surprise drops.
 */
export function executePackOpen(
  save: SaveDataV1,
  packId: PackId,
  options?: OpenPackOptions
): OpenPackResult {
  const allCards = getAllCards(save.customAnomalies);
  const dev = options?.devOverride?.enabled ? options.devOverride : undefined;
  const basePack = getPackOrFallback(packId);
  const useInventory = Boolean(options?.useInventory);
  const useShardsVault = Boolean(options?.useShardsVault);

  // If mystery wrapper pack, resolve a surprise underlying theme pool!
  let effectivePack: PackDefinition = basePack;
  let resolvedPackId: PackId | undefined;
  if (basePack.poolRule.isMysteryWrapper) {
    const themePool = PACKS.filter(
      (p) => p.shelfCategory === 'rotating' || p.shelfCategory === 'permanent'
    );
    const chosen = themePool[Math.floor(Math.random() * themePool.length)] ?? basePack;
    resolvedPackId = chosen.id;
    effectivePack = {
      ...basePack,
      poolRule: {
        ...chosen.poolRule,
        finishRateOverride: basePack.poolRule.finishRateOverride,
        guaranteedSlots: basePack.poolRule.guaranteedSlots,
        eventRateMultiplier: basePack.poolRule.eventRateMultiplier,
      },
    };
  }

  const event = rollSpecialEvent(basePack, dev);
  const packSize = basePack.cardsPerPack;
  const usedIds = new Set<string>();
  let eventMeta: PackOpeningSession['eventMeta'] | undefined;

  const chosenCards: {
    card: CardDefinition;
    finish: CardFinish;
    isMisprint?: boolean;
    isSigned?: boolean;
    fromEvent?: SpecialEventType;
  }[] = [];

  // Special Event: GOD PACK (All cards SSR/UR/EX)
  if (event === 'god_pack') {
    eventMeta = { note: `整包 ${packSize} 张全员 SSR / UR / EX 群星共鸣！` };
    for (let i = 0; i < packSize; i++) {
      const r: Rarity =
        i === packSize - 1
          ? Math.random() < 0.72
            ? 'UR'
            : 'EX'
          : Math.random() < 0.72
            ? 'SSR'
            : 'UR';
      const card = pickCardFromPackRule(allCards, effectivePack, r, usedIds);
      usedIds.add(card.id);
      const finish =
        dev?.forceFinish && dev.forceFinish !== 'auto'
          ? dev.forceFinish
          : rollFinish(undefined, { standard: 0.12, holo: 0.44, gilded: 0.36, anomaly: 0.08 });
      chosenCards.push({ card, finish, fromEvent: 'god_pack' });
    }
  } else {
    // 1. Expand declarative guaranteed slots onto tail positions
    const slotConstraints: {
      minRarity?: Rarity;
      minFinish?: CardFinish;
      forceSigned?: boolean;
      forceMisprint?: boolean;
    }[] = Array.from({ length: packSize }, () => ({}));

    const flatGuarantees: typeof slotConstraints = [];
    for (const g of effectivePack.poolRule.guaranteedSlots ?? []) {
      for (let k = 0; k < g.count; k++) {
        flatGuarantees.push({
          minRarity: g.minRarity,
          minFinish: g.minFinish,
          forceSigned: g.forceSigned,
          forceMisprint: g.forceMisprint,
        });
      }
    }
    for (let i = 0; i < Math.min(flatGuarantees.length, packSize); i++) {
      slotConstraints[packSize - 1 - i] = flatGuarantees[flatGuarantees.length - 1 - i];
    }

    // Roll base rarities for each slot
    const rarities: Rarity[] = slotConstraints.map((sc) =>
      rollRarity(sc.minRarity, effectivePack.poolRule.rarityRateOverride)
    );

    // Global soft pity (never downgrades an already-guaranteed high slot)
    if (!dev) {
      const hasSSRPlus = rarities.some((r) => rarityRank(r) >= rarityRank('SSR'));
      const hasURPlus = rarities.some((r) => rarityRank(r) >= rarityRank('UR'));
      if (!hasURPlus && save.stats.pityCounterUR + 1 >= PITY_CONFIG.softPityURPacks) {
        rarities[packSize - 1] = Math.random() < 0.85 ? 'UR' : 'EX';
      } else if (!hasSSRPlus && save.stats.pityCounterSSR + 1 >= PITY_CONFIG.softPitySSRPacks) {
        if (rarityRank(rarities[packSize - 1]) < rarityRank('SSR')) {
          rarities[packSize - 1] = 'SSR';
        }
      }
    }

    // Historical Echo: inject up to min(3, packSize) bonded cards
    if (event === 'historical_echo') {
      const eligibleBonds = HIDDEN_BONDS.filter((b) => b.requiredCardIds.length >= 3);
      const pickedBond = eligibleBonds[Math.floor(Math.random() * eligibleBonds.length)];
      const bondCards = pickedBond.requiredCardIds
        .map((id) => allCards.find((c) => c.id === id))
        .filter((c): c is CardDefinition => Boolean(c))
        .slice(0, Math.min(3, packSize));
      eventMeta = {
        bondId: pickedBond.id,
        bondName: pickedBond.name,
        note: `羁绊「${pickedBond.name}」的成员跨时空同包现身`,
      };
      for (let i = 0; i < bondCards.length; i++) {
        const bc = bondCards[i];
        usedIds.add(bc.id);
        const sc = slotConstraints[i];
        const finish =
          dev?.forceFinish && dev.forceFinish !== 'auto'
            ? dev.forceFinish
            : rollFinish(sc?.minFinish, effectivePack.poolRule.finishRateOverride);
        chosenCards.push({ card: bc, finish, fromEvent: 'historical_echo' });
      }
    }

    // Fill remaining slots from declarative poolRule
    while (chosenCards.length < packSize) {
      const idx = chosenCards.length;
      const sc = slotConstraints[idx];
      const targetRarity = rarities[idx] ?? rollRarity();
      const card = pickCardFromPackRule(allCards, effectivePack, targetRarity, usedIds);
      usedIds.add(card.id);
      const finish =
        dev?.forceFinish && dev.forceFinish !== 'auto'
          ? dev.forceFinish
          : rollFinish(sc.minFinish, effectivePack.poolRule.finishRateOverride);
      chosenCards.push({
        card,
        finish,
        isSigned: sc.forceSigned,
        isMisprint: sc.forceMisprint,
      });
    }

    // Apply single-slot special event overrides on climax card
    const climaxIdx = packSize - 1;
    if (event === 'spacetime_rift') {
      const exCard = pickCardFromPackRule(allCards, effectivePack, 'EX', usedIds);
      usedIds.add(exCard.id);
      chosenCards[climaxIdx] = {
        card: exCard,
        finish: 'anomaly',
        fromEvent: 'spacetime_rift',
      };
      eventMeta = { note: '时空裂隙撕开封锁，异象工艺 EX 实体突入！' };
    } else if (event === 'printing_error') {
      chosenCards[climaxIdx] = {
        ...chosenCards[climaxIdx],
        isMisprint: true,
        fromEvent: 'printing_error',
      };
      eventMeta = { note: '检出四色套印偏移与未裁切校色标错版珍品！' };
    } else if (event === 'signed_edition') {
      if (rarityRank(chosenCards[climaxIdx].card.rarity) < rarityRank('SR')) {
        chosenCards[climaxIdx].card = pickCardFromPackRule(allCards, effectivePack, 'SSR', usedIds);
      }
      chosenCards[climaxIdx] = {
        ...chosenCards[climaxIdx],
        isSigned: true,
        finish:
          chosenCards[climaxIdx].finish === 'standard'
            ? 'gilded'
            : chosenCards[climaxIdx].finish,
        fromEvent: 'signed_edition',
      };
      eventMeta = { note: '附带烫金「虚拟仿制签名」馆藏纪念徽记！' };
    } else if (event === 'archive_leak') {
      const anomalyPool = allCards.filter((c) => c.series === 'anomaly' && !usedIds.has(c.id));
      const leaked =
        anomalyPool[Math.floor(Math.random() * anomalyPool.length)] ??
        pickCardFromPackRule(allCards, effectivePack, 'SSR', usedIds);
      chosenCards[climaxIdx] = {
        card: leaked,
        finish:
          chosenCards[climaxIdx].finish === 'standard'
            ? 'holo'
            : chosenCards[climaxIdx].finish,
        fromEvent: 'archive_leak',
      };
      eventMeta = { note: `异常档案「${leaked.name}」突破收容闯入卡包！` };
    } else if (event === 'mystery_pack' && !eventMeta) {
      const themeName = resolvedPackId ? getPackOrFallback(resolvedPackId).name : '神秘馆藏';
      eventMeta = { note: `黑盒解封：融合「${themeName}」卡池，全息/鎏金/异象工艺率大幅跃升！` };
    }

    // Apply explicit Dev forceRarity / forceFinish on climax card
    if (dev?.forceRarity && dev.forceRarity !== 'auto') {
      if (chosenCards[climaxIdx].card.rarity !== dev.forceRarity) {
        chosenCards[climaxIdx].card = pickCardFromPackRule(
          allCards,
          effectivePack,
          dev.forceRarity,
          usedIds
        );
      }
    }
    if (dev?.forceFinish && dev.forceFinish !== 'auto') {
      chosenCards[climaxIdx].finish = dev.forceFinish;
    }
  }

  // Sort cards so excitement builds to the final climax card!
  chosenCards.sort((a, b) => {
    const rDiff = rarityRank(a.card.rarity) - rarityRank(b.card.rarity);
    if (rDiff !== 0) return rDiff;
    return finishRank(a.finish) - finishRank(b.finish);
  });

  // Payment, inventory & rotating shelf stock deduction
  const now = Date.now();
  let nextCredits = save.credits;
  let nextShards = save.shards;
  const nextPackInventory: Record<PackId, number> = { ...save.packInventory };
  let nextMarketShelf = save.marketShelf;
  let costPaid = 0;

  if (useInventory) {
    nextPackInventory[basePack.id] = Math.max(0, (nextPackInventory[basePack.id] ?? 0) - 1);
  } else if (!dev?.freePacks) {
    if (useShardsVault && basePack.shardCost) {
      nextShards = Math.max(0, nextShards - basePack.shardCost);
    } else {
      const shelfSlot = options?.shelfSlotId
        ? save.marketShelf.slots.find((s) => s.slotId === options.shelfSlotId)
        : undefined;
      const finalPrice = getDiscountedPackPrice(basePack, shelfSlot?.discountPercent);
      costPaid = finalPrice;
      nextCredits = Math.max(0, nextCredits - finalPrice);

      if (shelfSlot) {
        nextMarketShelf = {
          ...nextMarketShelf,
          slots: nextMarketShelf.slots.map((s) =>
            s.slotId === shelfSlot.slotId ? { ...s, stock: Math.max(0, s.stock - 1) } : s
          ),
        };
      }
    }
  } else if (options?.shelfSlotId) {
    // Even in freePacks dev mode, still show shelf stock behavior cleanly unless infinite
    nextMarketShelf = {
      ...nextMarketShelf,
      slots: nextMarketShelf.slots.map((s) =>
        s.slotId === options.shelfSlotId ? { ...s, stock: Math.max(1, s.stock) } : s
      ),
    };
  }

  // Auto-replenish free shelf refresh every N packs opened (generous zero-wait loop!)
  let packsSinceRestock = nextMarketShelf.packsOpenedSinceRestock + 1;
  let freeRefreshes = nextMarketShelf.freeRefreshesRemaining;
  if (packsSinceRestock >= MARKET_SHELF_CONFIG.packsPerFreeRefresh) {
    packsSinceRestock = 0;
    freeRefreshes = Math.min(MARKET_SHELF_CONFIG.maxFreeRefreshes, freeRefreshes + 1);
  }
  nextMarketShelf = {
    ...nextMarketShelf,
    packsOpenedSinceRestock: packsSinceRestock,
    freeRefreshesRemaining: freeRefreshes,
  };

  // Process pulled cards -> collection, shards, credits, EXP
  const nextCollection: Record<string, CardCollectionEntry> = { ...save.collection };
  const pulledInstances: PulledCardInstance[] = [];
  let expGained = COLLECTOR_EXP_CONFIG.perPackOpened;

  for (const item of chosenCards) {
    const existing = nextCollection[item.card.id];
    const isNewCard = !existing;
    const isNewFinish = !existing || existing.finishes[item.finish] === 0;

    let shardsEarned = 0;
    let creditsBonus = 0;

    if (isNewCard) {
      creditsBonus = ECONOMY_CONFIG.firstDiscoveryCredits[item.card.rarity];
      nextCredits += creditsBonus;
      expGained += COLLECTOR_EXP_CONFIG.perNewCardByRarity[item.card.rarity];
      expGained += COLLECTOR_EXP_CONFIG.perNewFinish[item.finish];
      nextCollection[item.card.id] = {
        cardId: item.card.id,
        firstObtainedAt: now,
        totalCount: 1,
        finishes: {
          standard: item.finish === 'standard' ? 1 : 0,
          holo: item.finish === 'holo' ? 1 : 0,
          gilded: item.finish === 'gilded' ? 1 : 0,
          anomaly: item.finish === 'anomaly' ? 1 : 0,
        },
        hasMisprint: Boolean(item.isMisprint),
        hasSigned: Boolean(item.isSigned),
        favorite: false,
      };
    } else {
      const fullShards = calculateDuplicateShards(item.card.rarity, item.finish);
      shardsEarned = isNewFinish ? Math.round(fullShards * 0.5) : fullShards;
      nextShards += shardsEarned;
      if (isNewFinish) {
        expGained += COLLECTOR_EXP_CONFIG.perNewFinish[item.finish];
      }

      nextCollection[item.card.id] = {
        ...existing,
        totalCount: existing.totalCount + 1,
        finishes: {
          ...existing.finishes,
          [item.finish]: existing.finishes[item.finish] + 1,
        },
        hasMisprint: existing.hasMisprint || Boolean(item.isMisprint),
        hasSigned: existing.hasSigned || Boolean(item.isSigned),
      };
    }

    pulledInstances.push({
      instanceId: randomId('card'),
      cardId: item.card.id,
      rarity: item.card.rarity,
      finish: item.finish,
      isNewCard,
      isNewFinish,
      shardsEarned,
      creditsBonus,
      isMisprint: item.isMisprint,
      isSigned: item.isSigned,
      fromEvent: item.fromEvent,
      pulledAt: now,
      revealed: false,
    });
  }

  // Record Pack Codex discovery & open count
  const bestRarityInPack = pulledInstances.reduce<Rarity>(
    (best, inst) => (rarityRank(inst.rarity) > rarityRank(best) ? inst.rarity : best),
    pulledInstances[0]?.rarity ?? 'N'
  );
  const { nextCodex, isNewDiscovery } = recordPackCodexEntry(save.packCodex, basePack.id, {
    obtainedDelta: useInventory ? 0 : 1,
    openedDelta: 1,
    bestRarity: bestRarityInPack,
    now,
  });
  if (isNewDiscovery) {
    expGained += COLLECTOR_EXP_CONFIG.perNewPackDiscovered;
  }

  // Evaluate newly completed Hidden Bonds
  const nextUnlockedBonds = { ...save.unlockedBonds };
  const nextTitles = [...save.unlockedTitles];
  const nextThemes = [...save.unlockedThemes];
  const newBondsUnlocked: string[] = [];

  for (const bond of HIDDEN_BONDS) {
    if (nextUnlockedBonds[bond.id]) continue;
    const allOwned = bond.requiredCardIds.every((cid) => Boolean(nextCollection[cid]));
    if (allOwned) {
      nextUnlockedBonds[bond.id] = now;
      newBondsUnlocked.push(bond.id);
      nextCredits += bond.reward.credits;
      nextShards += bond.reward.shards;
      expGained += COLLECTOR_EXP_CONFIG.perBondUnlocked;
      if (!nextTitles.includes(bond.reward.title)) {
        nextTitles.push(bond.reward.title);
      }
      if (bond.reward.unlockBackground && !nextThemes.includes(bond.reward.unlockBackground)) {
        nextThemes.push(bond.reward.unlockBackground);
      }
      if (bond.reward.bonusCardId && bond.reward.bonusFinish) {
        const bId = bond.reward.bonusCardId;
        const bFin = bond.reward.bonusFinish;
        const cur = nextCollection[bId];
        if (cur) {
          nextCollection[bId] = {
            ...cur,
            totalCount: cur.totalCount + 1,
            finishes: { ...cur.finishes, [bFin]: cur.finishes[bFin] + 1 },
          };
        }
      }
    }
  }

  // Pity & stats updates
  const gotSSRPlus = pulledInstances.some((c) => rarityRank(c.rarity) >= rarityRank('SSR'));
  const gotURPlus = pulledInstances.some((c) => rarityRank(c.rarity) >= rarityRank('UR'));
  const nextPitySSR = gotSSRPlus ? 0 : save.stats.pityCounterSSR + 1;
  const nextPityUR = gotURPlus ? 0 : save.stats.pityCounterUR + 1;

  const nextEventsTriggered = { ...save.stats.eventsTriggered };
  if (event) {
    nextEventsTriggered[event] = (nextEventsTriggered[event] ?? 0) + 1;
  }

  // Assemble working save before Pack Achievements & Post-Pack Surprise Mystery Drop
  let workingSave: SaveDataV1 = {
    ...save,
    updatedAt: now,
    credits: nextCredits,
    shards: nextShards,
    collectorExp: save.collectorExp + expGained,
    packInventory: nextPackInventory,
    packCodex: nextCodex,
    marketShelf: nextMarketShelf,
    collection: nextCollection,
    unlockedBonds: nextUnlockedBonds,
    unlockedTitles: nextTitles,
    unlockedThemes: nextThemes,
    stats: {
      ...save.stats,
      packsOpened: save.stats.packsOpened + 1,
      cardsPulled: save.stats.cardsPulled + pulledInstances.length,
      eventsTriggered: nextEventsTriggered,
      pityCounterSSR: nextPitySSR,
      pityCounterUR: nextPityUR,
      highestStreakWithoutSSR: Math.max(save.stats.highestStreakWithoutSSR, nextPitySSR),
    },
  };

  // Post-pack surprise ultra-rare Mystery Pack drop straight into inventory!
  let bonusDropPackId: PackId | undefined;
  if (basePack.shelfCategory !== 'mystery') {
    const dropRoll = Math.random();
    if (dropRoll < MARKET_SHELF_CONFIG.postPackSingularityDropChance) {
      bonusDropPackId = 'mystery-singularity';
    } else if (
      dropRoll <
      MARKET_SHELF_CONFIG.postPackSingularityDropChance +
        MARKET_SHELF_CONFIG.postPackMysteryDropChance
    ) {
      bonusDropPackId = 'mystery-uncatalogued';
    }
    if (bonusDropPackId) {
      workingSave = grantPackToSave(workingSave, bonusDropPackId, 1);
    }
  }

  // Evaluate Pack Achievements (may award Exclusive Limited Packs into inventory!)
  const achResult = evaluatePackAchievements(workingSave, allCards);
  workingSave = achResult.nextSave;

  const session: PackOpeningSession = {
    sessionId: randomId('pack'),
    packId: basePack.id,
    resolvedPackId,
    event,
    eventMeta,
    cards: pulledInstances,
    createdAt: now,
    costPaid,
    usedInventory: useInventory,
    expGained,
    newBondsUnlocked,
    newPackAchievementsUnlocked: achResult.newlyUnlockedIds,
    bonusDropPackId,
    completed: false,
  };

  const highlights = pulledInstances
    .filter((c) => rarityRank(c.rarity) >= rarityRank('SR') || c.finish !== 'standard')
    .slice(0, 4)
    .map((c) => ({ cardId: c.cardId, rarity: c.rarity, finish: c.finish }));

  const nextHistory = [
    {
      sessionId: session.sessionId,
      packId: basePack.id,
      timestamp: now,
      event,
      highlights: highlights.length
        ? highlights
        : [
            {
              cardId: pulledInstances[packSize - 1].cardId,
              rarity: pulledInstances[packSize - 1].rarity,
              finish: pulledInstances[packSize - 1].finish,
            },
          ],
    },
    ...save.historyLog,
  ].slice(0, 40);

  const nextSave: SaveDataV1 = {
    ...workingSave,
    pendingOpening: session,
    historyLog: nextHistory,
  };

  return { nextSave, session };
}

/**
 * Redeem a missing card using Civilization Shards (grants Standard finish, EXP, Bonds & Pack Achievements!)
 */
export function redeemCardWithShards(
  save: SaveDataV1,
  card: CardDefinition
): { nextSave: SaveDataV1; unlockedBondIds: string[]; unlockedPackAchIds: string[] } | null {
  if (save.collection[card.id]) return null;
  const cost = ECONOMY_CONFIG.redeemCostByRarity[card.rarity];
  if (save.shards < cost) return null;

  const allCards = getAllCards(save.customAnomalies);
  const now = Date.now();
  const nextCollection: Record<string, CardCollectionEntry> = {
    ...save.collection,
    [card.id]: {
      cardId: card.id,
      firstObtainedAt: now,
      totalCount: 1,
      finishes: { standard: 1, holo: 0, gilded: 0, anomaly: 0 },
      hasMisprint: false,
      hasSigned: false,
      favorite: false,
    },
  };

  let nextCredits = save.credits;
  let nextShards = save.shards - cost;
  let nextExp = save.collectorExp + COLLECTOR_EXP_CONFIG.perNewCardByRarity[card.rarity];
  const nextUnlockedBonds = { ...save.unlockedBonds };
  const nextTitles = [...save.unlockedTitles];
  const nextThemes = [...save.unlockedThemes];
  const unlockedBondIds: string[] = [];

  for (const bond of HIDDEN_BONDS) {
    if (nextUnlockedBonds[bond.id]) continue;
    if (bond.requiredCardIds.every((id) => Boolean(nextCollection[id]))) {
      nextUnlockedBonds[bond.id] = now;
      unlockedBondIds.push(bond.id);
      nextCredits += bond.reward.credits;
      nextShards += bond.reward.shards;
      nextExp += COLLECTOR_EXP_CONFIG.perBondUnlocked;
      if (!nextTitles.includes(bond.reward.title)) nextTitles.push(bond.reward.title);
      if (bond.reward.unlockBackground && !nextThemes.includes(bond.reward.unlockBackground)) {
        nextThemes.push(bond.reward.unlockBackground);
      }
    }
  }

  const baseNext: SaveDataV1 = {
    ...save,
    updatedAt: now,
    credits: nextCredits,
    shards: nextShards,
    collectorExp: nextExp,
    collection: nextCollection,
    unlockedBonds: nextUnlockedBonds,
    unlockedTitles: nextTitles,
    unlockedThemes: nextThemes,
  };

  const achRes = evaluatePackAchievements(baseNext, allCards);

  return {
    unlockedBondIds,
    unlockedPackAchIds: achRes.newlyUnlockedIds,
    nextSave: achRes.nextSave,
  };
}

/**
 * Upgrade a card's finish via Civilization Shards ('holo' or 'gilded' ONLY; 'anomaly' stays exclusive!)
 */
export function upgradeCardFinishWithShards(
  save: SaveDataV1,
  card: CardDefinition,
  targetFinish: 'holo' | 'gilded'
): SaveDataV1 | null {
  const entry = save.collection[card.id];
  if (!entry) return null;
  if (entry.finishes[targetFinish] > 0) return null;
  if (targetFinish === 'gilded' && entry.finishes.holo === 0) return null;

  const cost = ECONOMY_CONFIG.upgradeFinishCost[targetFinish][card.rarity];
  if (save.shards < cost) return null;

  const allCards = getAllCards(save.customAnomalies);
  const now = Date.now();
  const upgraded: SaveDataV1 = {
    ...save,
    updatedAt: now,
    shards: save.shards - cost,
    collectorExp: save.collectorExp + COLLECTOR_EXP_CONFIG.perNewFinish[targetFinish],
    collection: {
      ...save.collection,
      [card.id]: {
        ...entry,
        totalCount: entry.totalCount + 1,
        finishes: {
          ...entry.finishes,
          [targetFinish]: entry.finishes[targetFinish] + 1,
        },
      },
    },
  };

  return evaluatePackAchievements(upgraded, allCards).nextSave;
}
