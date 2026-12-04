import { useCallback, useEffect, useMemo, useState } from 'react';
import { PACKS, PACK_MAP } from '../config/packs';
import {
  CHARACTER_BONDS,
  CHARACTER_CATALOG,
  CHARACTER_MAP,
  CURATOR_LEVELS,
  MUSEUM_ACHIEVEMENTS,
  RARITY_DISPLAY_META,
  computeCuratorLevel,
  type AchievementMetrics,
} from '../data/charactersCatalog';
import type { CharacterCardDefinition, CharacterRarity } from '../data/charactersSchema';
import type { CardFinish, PackDefinition, PackId } from '../types/game';

const STORAGE_KEY = 'humanity_museum_v2_save';

const RARITY_ORDER: CharacterRarity[] = ['N', 'R', 'SR', 'SSR', 'UR', 'EX'];
const FINISH_ORDER: CardFinish[] = ['standard', 'holo', 'gilded', 'anomaly'];
const DEFAULT_FINISH_RATES: Record<CardFinish, number> = {
  standard: 0.72,
  holo: 0.21,
  gilded: 0.06,
  anomaly: 0.01,
};

export interface DrawnCharacterResult {
  character: CharacterCardDefinition;
  finish: CardFinish;
  isNew: boolean;
  xpGained: number;
  coinsRefunded: number;
}

export interface MuseumSaveData {
  version: 2;
  coins: number;
  xp: number;
  packsOpened: number;
  ownedCounts: Record<string, number>;
  /** Owned material finishes per character ID (optional for full v2 localStorage backward compatibility) */
  ownedFinishes?: Record<string, CardFinish[]>;
  packInventory: Partial<Record<PackId, number>>;
  openedPackIds: PackId[];
  rotatingShelfIds: PackId[];
  claimedLevelRewards: number[];
  claimedBondIds: string[];
  claimedAchievementIds: string[];
}

function pickRotatingShelf(): PackId[] {
  const pool = PACKS.filter((p) => p.shelfCategory === 'rotating' || p.shelfCategory === 'mystery');
  const picked: PackId[] = [];
  const used = new Set<PackId>();
  const safety = 40;
  let tries = 0;

  while (picked.length < 4 && tries < safety) {
    tries += 1;
    const totalW = pool.reduce((sum, p) => sum + (used.has(p.id) ? 0 : p.shelfWeight ?? 1), 0);
    if (totalW <= 0) break;
    let r = Math.random() * totalW;
    for (const p of pool) {
      if (used.has(p.id)) continue;
      r -= p.shelfWeight ?? 1;
      if (r <= 0) {
        used.add(p.id);
        picked.push(p.id);
        break;
      }
    }
  }
  return picked;
}

function createInitialSave(): MuseumSaveData {
  return {
    version: 2,
    coins: 1800,
    xp: 240,
    packsOpened: 0,
    // Curated Museum Welcome Collection:
    // Lights up the Golden Triangle Bond (雅典学园三杰) ready to claim, plus partial link from Galileo -> Newton!
    ownedCounts: {
      'CHAR-005': 1, // 伽利略 (SSR)
      'CHAR-013': 1, // 亚里士多德 (UR)
      'CHAR-016': 1, // 柏拉图 (UR)
      'CHAR-017': 1, // 苏格拉底 (SSR)
    },
    ownedFinishes: {
      'CHAR-005': ['standard'],
      'CHAR-013': ['standard'],
      'CHAR-016': ['standard'],
      'CHAR-017': ['standard'],
    },
    packInventory: {
      'level-bronze-curio': 1,
    },
    openedPackIds: [],
    rotatingShelfIds: ['region-east-asia', 'craft-holo-prism', 'craft-gilded-atelier', 'spec-anomaly-404'],
    claimedLevelRewards: [1],
    claimedBondIds: [],
    claimedAchievementIds: [],
  };
}

function loadSave(): MuseumSaveData {
  if (typeof window === 'undefined') return createInitialSave();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialSave();
    const parsed = JSON.parse(raw) as Partial<MuseumSaveData>;
    if (parsed.version !== 2 || !parsed.ownedCounts) return createInitialSave();
    return {
      ...createInitialSave(),
      ...parsed,
    };
  } catch {
    return createInitialSave();
  }
}

function rarityRank(r: CharacterRarity): number {
  return RARITY_ORDER.indexOf(r);
}

function finishRank(f: CardFinish): number {
  return FINISH_ORDER.indexOf(f);
}

function rollCardFinish(
  pack: PackDefinition,
  rarity: CharacterRarity,
  minFinish?: CardFinish
): CardFinish {
  if (rarity === 'EX') return 'anomaly';
  const rates = pack.poolRule.finishRateOverride ?? DEFAULT_FINISH_RATES;
  const minRank = minFinish ? finishRank(minFinish) : 0;

  const entries: { finish: CardFinish; weight: number }[] = (
    ['standard', 'holo', 'gilded', 'anomaly'] as CardFinish[]
  )
    .filter((f) => finishRank(f) >= minRank)
    .map((f) => ({ finish: f, weight: Math.max(0, rates[f] ?? 0) }));

  const total = entries.reduce((sum, e) => sum + e.weight, 0);
  let rolled: CardFinish = minFinish ?? 'standard';
  if (total > 0) {
    let r = Math.random() * total;
    for (const e of entries) {
      r -= e.weight;
      if (r <= 0) {
        rolled = e.finish;
        break;
      }
    }
  }
  // Normalize anomaly finish on non-EX historical figures to 24K Gilded
  return rolled === 'anomaly' ? 'gilded' : rolled;
}

function parseBirthYear(era: string): number | null {
  const bceCentury = era.match(/前(\d+)世纪/);
  if (bceCentury) return -(Number(bceCentury[1]) * 100 - 50);
  const bceMatch = era.match(/前(\d+)/);
  if (bceMatch) return -Number(bceMatch[1]);
  const ceMatch = era.match(/(\d{2,4})/);
  if (ceMatch) return Number(ceMatch[1]);
  return null;
}

function matchesEraEpoch(era: string, epoch: 'ancient' | 'early-modern' | 'modern'): boolean {
  const yr = parseBirthYear(era);
  if (yr === null) return false;
  if (epoch === 'ancient') return yr <= 650;
  if (epoch === 'early-modern') return yr >= 1400 && yr <= 1919;
  return yr >= 1875;
}

/**
 * Two-stage rarity-preserving weighted draw (probability-drift immune):
 * 1. Roll rarity tier strictly according to pack/global rarity rates across ALL rarity tiers
 *    `>= minRarity`, so expanding the SSR pool to 35 (or having an unpopulated R tier before
 *    Phase 3) NEVER inflates UR/SSR/EX drop probabilities!
 * 2. Roll an individual character within the chosen rarity bucket honoring domain, region, tag,
 *    and historical era boosts so all 35 SSRs & 18 URs participate naturally in all 25 packs.
 */
export function pickWeightedCharacter(
  pack: PackDefinition,
  minRarity?: CharacterRarity
): CharacterCardDefinition {
  const minRank = minRarity ? rarityRank(minRarity) : 0;
  const seriesWeights = pack.poolRule.seriesWeights ?? {};
  const rarityOverride = pack.poolRule.rarityRateOverride;

  const charAffinityWeight = (c: CharacterCardDefinition): number => {
    const domainW = seriesWeights[c.domain] ?? 1;
    let regionMult = 1;
    if (pack.poolRule.regionKeywords?.some((kw) => c.region.includes(kw) || c.tags.includes(kw))) {
      regionMult = Math.min(4.2, Math.max(1.8, (pack.poolRule.regionBoost ?? 2.4) * 0.55));
    }
    let tagMult = 1;
    if (
      pack.poolRule.tagKeywords?.some(
        (kw) => c.tags.includes(kw) || c.region.includes(kw) || c.roles.includes(kw)
      )
    ) {
      tagMult = Math.min(2.6, Math.max(1.4, (pack.poolRule.tagBoost ?? 2.0) * 0.6));
    }
    let eraMult = 1;
    if (pack.poolRule.eraEpoch && matchesEraEpoch(c.era, pack.poolRule.eraEpoch)) {
      eraMult = Math.min(3.5, Math.max(1.8, (pack.poolRule.eraBoost ?? 3.0) * 0.45));
    }
    return Math.max(0.08, domainW * regionMult * tagMult * eraMult);
  };

  // Group all catalog characters by rarity bucket
  const buckets = new Map<CharacterRarity, CharacterCardDefinition[]>();
  for (const c of CHARACTER_CATALOG) {
    const list = buckets.get(c.rarity);
    if (list) list.push(c);
    else buckets.set(c.rarity, [c]);
  }

  // Stage 1: Roll rarity tier strictly preserving base/override rarity distribution
  const eligibleTiers = RARITY_ORDER.filter((r) => rarityRank(r) >= minRank);
  const tierEntries = eligibleTiers.map((rarity) => {
    const baseRarityW = rarityOverride
      ? Math.max(0, (rarityOverride[rarity] ?? 0) * 100)
      : RARITY_DISPLAY_META[rarity].weight;
    // Allow anomaly-themed packs (Sector 404) a modest boost to EX without distorting N..UR rates
    const anomalyMult =
      rarity === 'EX' && (seriesWeights.anomaly ?? 1) > 1.5
        ? Math.min(2.2, 0.8 + (seriesWeights.anomaly ?? 1) * 0.18)
        : 1;
    return { rarity, weight: baseRarityW * anomalyMult };
  });

  const totalTierW = tierEntries.reduce((sum, e) => sum + e.weight, 0);
  let chosenRarity: CharacterRarity = tierEntries[tierEntries.length - 1]?.rarity ?? 'N';
  if (totalTierW > 0) {
    let roll = Math.random() * totalTierW;
    for (const entry of tierEntries) {
      roll -= entry.weight;
      if (roll <= 0) {
        chosenRarity = entry.rarity;
        break;
      }
    }
  }

  // Resolve populated bucket without inflating higher-rarity rates if a low tier (e.g. R) is empty
  let chosenList = buckets.get(chosenRarity);
  if (!chosenList || chosenList.length === 0) {
    const idx = rarityRank(chosenRarity);
    if (!minRarity) {
      // Unconstrained roll -> step downward first so SR/SSR/UR/EX rates remain 100% invariant
      for (let d = idx - 1; d >= 0; d--) {
        const list = buckets.get(RARITY_ORDER[d]);
        if (list && list.length > 0) {
          chosenList = list;
          break;
        }
      }
    }
    // Constrained roll (e.g. minRarity='R') -> step upward to lowest populated tier >= minRarity
    if (!chosenList || chosenList.length === 0) {
      for (let u = idx + 1; u < RARITY_ORDER.length; u++) {
        const list = buckets.get(RARITY_ORDER[u]);
        if (list && list.length > 0) {
          chosenList = list;
          break;
        }
      }
    }
  }
  if (!chosenList || chosenList.length === 0) {
    chosenList = CHARACTER_CATALOG;
  }

  // Stage 2: Pick character within the chosen rarity bucket by pack affinity
  const charWeights = chosenList.map(charAffinityWeight);
  const totalCharW = charWeights.reduce((a, b) => a + b, 0);
  let r = Math.random() * totalCharW;
  for (let i = 0; i < chosenList.length; i++) {
    r -= charWeights[i];
    if (r <= 0) return chosenList[i];
  }
  return chosenList[chosenList.length - 1];
}

export function useMuseumGameState() {
  const [save, setSave] = useState<MuseumSaveData>(() => loadSave());

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(save));
    } catch {
      // ignore storage quota errors
    }
  }, [save]);

  const levelInfo = useMemo(() => computeCuratorLevel(save.xp), [save.xp]);

  const unlockedBondIds = useMemo(() => {
    const set = new Set<string>();
    for (const bond of CHARACTER_BONDS) {
      if (bond.characterIds.every((cid) => (save.ownedCounts[cid] ?? 0) > 0)) {
        set.add(bond.id);
      }
    }
    return set;
  }, [save.ownedCounts]);

  const metrics: AchievementMetrics = useMemo(() => {
    const ownedIds = Object.keys(save.ownedCounts).filter((id) => (save.ownedCounts[id] ?? 0) > 0);
    let totalOwnedCards = 0;
    let urOwnedCount = 0;
    let ssrOwnedCount = 0;
    let exOwnedCount = 0;

    for (const id of ownedIds) {
      const count = save.ownedCounts[id] ?? 0;
      totalOwnedCards += count;
      const char = CHARACTER_MAP[id];
      if (!char) continue;
      if (char.rarity === 'UR') urOwnedCount += 1;
      if (char.rarity === 'SSR') ssrOwnedCount += 1;
      if (char.rarity === 'EX') exOwnedCount += 1;
    }

    return {
      packsOpened: save.packsOpened,
      uniqueOwned: ownedIds.length,
      totalOwnedCards,
      urOwnedCount,
      ssrOwnedCount,
      exOwnedCount,
      hasNewton: (save.ownedCounts['CHAR-001'] ?? 0) > 0,
      unlockedBondsCount: unlockedBondIds.size,
      level: levelInfo.current.level,
      uniquePackTypesOpened: save.openedPackIds.length,
    };
  }, [levelInfo.current.level, save.openedPackIds.length, save.ownedCounts, save.packsOpened, unlockedBondIds.size]);

  const unclaimedLevelCount = useMemo(
    () =>
      CURATOR_LEVELS.filter(
        (l) => l.level > 1 && l.level <= levelInfo.current.level && !save.claimedLevelRewards.includes(l.level)
      ).length,
    [levelInfo.current.level, save.claimedLevelRewards]
  );

  const unclaimedBondCount = useMemo(
    () =>
      CHARACTER_BONDS.filter(
        (b) => unlockedBondIds.has(b.id) && !save.claimedBondIds.includes(b.id)
      ).length,
    [save.claimedBondIds, unlockedBondIds]
  );

  const unclaimedAchievementCount = useMemo(
    () =>
      MUSEUM_ACHIEVEMENTS.filter(
        (a) => a.getValue(metrics) >= a.target && !save.claimedAchievementIds.includes(a.id)
      ).length,
    [metrics, save.claimedAchievementIds]
  );

  const totalHonorsBadgeCount = unclaimedLevelCount + unclaimedBondCount + unclaimedAchievementCount;

  const canOpenPack = useCallback(
    (packId: PackId): { ok: boolean; usesInventory: boolean; cost: number } => {
      const pack = PACK_MAP[packId];
      if (!pack) return { ok: false, usesInventory: false, cost: 0 };
      const invQty = save.packInventory[packId] ?? 0;
      if (invQty > 0) return { ok: true, usesInventory: true, cost: 0 };
      if (pack.cost === 0) return { ok: false, usesInventory: false, cost: 0 };
      return { ok: save.coins >= pack.cost, usesInventory: false, cost: pack.cost };
    },
    [save.coins, save.packInventory]
  );

  /** Commit & roll a pack opening atomically, returning all drawn characters sorted so climax card lands last! */
  const openPack = useCallback(
    (
      packId: PackId,
      options?: { forceNewtonShowcase?: boolean; forceCharacterId?: string }
    ): DrawnCharacterResult[] | null => {
      const pack = PACK_MAP[packId];
      if (!pack) return null;

      const forceChar =
        options?.forceCharacterId && CHARACTER_MAP[options.forceCharacterId]
          ? CHARACTER_MAP[options.forceCharacterId]
          : options?.forceNewtonShowcase
            ? CHARACTER_MAP['CHAR-001']
            : null;
      const isShowcase = Boolean(forceChar);
      const invQty = save.packInventory[packId] ?? 0;
      const usesInventory = !isShowcase && invQty > 0;
      const cost = isShowcase || usesInventory ? 0 : pack.cost;

      if (!isShowcase && !usesInventory && (pack.cost === 0 || save.coins < pack.cost)) {
        return null;
      }

      const drawn: { character: CharacterCardDefinition; finish: CardFinish }[] = [];
      const count = pack.cardsPerPack;

      // Apply guaranteed rarity & finish slots
      const guarantees: { minRarity?: CharacterRarity; minFinish?: CardFinish }[] = [];
      for (const slot of pack.poolRule.guaranteedSlots ?? []) {
        for (let k = 0; k < slot.count; k++) {
          guarantees.push({ minRarity: slot.minRarity, minFinish: slot.minFinish });
        }
      }

      for (let i = 0; i < count; i++) {
        const g = guarantees[i];
        const character = pickWeightedCharacter(pack, g?.minRarity);
        const finish = rollCardFinish(pack, character.rarity, g?.minFinish);
        drawn.push({ character, finish });
      }

      // If showcase mode requested, guarantee target character in the climax slot!
      if (forceChar) {
        drawn[drawn.length - 1] = {
          character: forceChar,
          finish: rollCardFinish(pack, forceChar.rarity),
        };
      }

      // Sort so highest-rarity (then highest-finish) centerpiece lands at the final climax slot
      drawn.sort((a, b) => {
        if (forceChar) {
          if (a.character.id === forceChar.id && b.character.id !== forceChar.id) return 1;
          if (b.character.id === forceChar.id && a.character.id !== forceChar.id) return -1;
        }
        const rDiff = rarityRank(a.character.rarity) - rarityRank(b.character.rarity);
        if (rDiff !== 0) return rDiff;
        return finishRank(a.finish) - finishRank(b.finish);
      });

      // Compute new/dup rewards atomically against current ownedCounts & record finishes
      const tempCounts = { ...save.ownedCounts };
      const tempFinishes: Record<string, CardFinish[]> = {};
      for (const [cid, list] of Object.entries(save.ownedFinishes ?? {})) {
        tempFinishes[cid] = [...list];
      }
      let totalXp = 35; // base opening XP
      let totalRefund = 0;

      const results: DrawnCharacterResult[] = drawn.map(({ character: char, finish }) => {
        const prev = tempCounts[char.id] ?? 0;
        const isNew = prev === 0;
        tempCounts[char.id] = prev + 1;

        const existingFinishes = tempFinishes[char.id] ?? (prev > 0 ? ['standard'] : []);
        if (!existingFinishes.includes(finish)) {
          existingFinishes.push(finish);
        }
        tempFinishes[char.id] = existingFinishes;

        const rMeta = RARITY_DISPLAY_META[char.rarity];
        const xpGained = isNew ? rMeta.newXp : rMeta.dupXp;
        const coinsRefunded = isNew ? 0 : rMeta.dupCoins;
        totalXp += xpGained;
        totalRefund += coinsRefunded;
        return { character: char, finish, isNew, xpGained, coinsRefunded };
      });

      setSave((prev) => {
        const nextInv = { ...prev.packInventory };
        if (usesInventory) {
          const cur = nextInv[packId] ?? 0;
          if (cur <= 1) delete nextInv[packId];
          else nextInv[packId] = cur - 1;
        }
        const nextOpenedIds = prev.openedPackIds.includes(packId)
          ? prev.openedPackIds
          : [...prev.openedPackIds, packId];

        return {
          ...prev,
          coins: prev.coins - cost + totalRefund,
          xp: prev.xp + totalXp,
          packsOpened: prev.packsOpened + 1,
          ownedCounts: tempCounts,
          ownedFinishes: tempFinishes,
          packInventory: nextInv,
          openedPackIds: nextOpenedIds,
        };
      });

      return results;
    },
    [save.coins, save.ownedCounts, save.ownedFinishes, save.packInventory]
  );

  const refreshRotatingShelf = useCallback(() => {
    setSave((prev) => ({
      ...prev,
      rotatingShelfIds: pickRotatingShelf(),
    }));
  }, []);

  const claimFreeStipend = useCallback(() => {
    setSave((prev) => ({
      ...prev,
      coins: prev.coins + 600,
    }));
  }, []);

  const claimLevelReward = useCallback((levelNum: number) => {
    const def = CURATOR_LEVELS.find((l) => l.level === levelNum);
    if (!def) return;
    setSave((prev) => {
      if (prev.claimedLevelRewards.includes(levelNum)) return prev;
      const nextInv = { ...prev.packInventory };
      if (def.rewardPackId) {
        nextInv[def.rewardPackId] = (nextInv[def.rewardPackId] ?? 0) + 1;
      }
      return {
        ...prev,
        coins: prev.coins + def.rewardCoins,
        packInventory: nextInv,
        claimedLevelRewards: [...prev.claimedLevelRewards, levelNum],
      };
    });
  }, []);

  const claimBondReward = useCallback(
    (bondId: string) => {
      const bond = CHARACTER_BONDS.find((b) => b.id === bondId);
      if (!bond || !unlockedBondIds.has(bondId)) return;
      setSave((prev) => {
        if (prev.claimedBondIds.includes(bondId)) return prev;
        const nextInv = { ...prev.packInventory };
        if (bond.rewardPackId) {
          nextInv[bond.rewardPackId] = (nextInv[bond.rewardPackId] ?? 0) + 1;
        }
        return {
          ...prev,
          coins: prev.coins + bond.rewardCoins,
          xp: prev.xp + bond.rewardXp,
          packInventory: nextInv,
          claimedBondIds: [...prev.claimedBondIds, bondId],
        };
      });
    },
    [unlockedBondIds]
  );

  const claimAchievementReward = useCallback(
    (achId: string) => {
      const ach = MUSEUM_ACHIEVEMENTS.find((a) => a.id === achId);
      if (!ach || ach.getValue(metrics) < ach.target) return;
      setSave((prev) => {
        if (prev.claimedAchievementIds.includes(achId)) return prev;
        const nextInv = { ...prev.packInventory };
        if (ach.rewardPackId) {
          nextInv[ach.rewardPackId] = (nextInv[ach.rewardPackId] ?? 0) + 1;
        }
        return {
          ...prev,
          coins: prev.coins + ach.rewardCoins,
          xp: prev.xp + ach.rewardXp,
          packInventory: nextInv,
          claimedAchievementIds: [...prev.claimedAchievementIds, achId],
        };
      });
    },
    [metrics]
  );

  const exportSaveJson = useCallback(() => JSON.stringify(save, null, 2), [save]);

  const importSaveJson = useCallback((raw: string): boolean => {
    try {
      const parsed = JSON.parse(raw) as Partial<MuseumSaveData>;
      if (parsed.version !== 2 || !parsed.ownedCounts) return false;
      setSave({ ...createInitialSave(), ...parsed });
      return true;
    } catch {
      return false;
    }
  }, []);

  const resetAllSave = useCallback(() => {
    setSave(createInitialSave());
  }, []);

  return {
    save,
    levelInfo,
    metrics,
    unlockedBondIds,
    unclaimedLevelCount,
    unclaimedBondCount,
    unclaimedAchievementCount,
    totalHonorsBadgeCount,
    canOpenPack,
    openPack,
    refreshRotatingShelf,
    claimFreeStipend,
    claimLevelReward,
    claimBondReward,
    claimAchievementReward,
    exportSaveJson,
    importSaveJson,
    resetAllSave,
  };
}
