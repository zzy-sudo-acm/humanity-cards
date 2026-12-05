import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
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
const SAVE_STORE = 'saves';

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

type SaveUpdate<T> = (current: MuseumSaveData) => { next?: MuseumSaveData; value: T };
let saveDatabase: Promise<IDBDatabase | null> | undefined;

function openSaveDatabase(): Promise<IDBDatabase | null> {
  return saveDatabase ??= new Promise<IDBDatabase | null>((resolve) => {
    if (typeof indexedDB === 'undefined') {
      resolve(null);
      return;
    }
    const request = indexedDB.open('humanity_museum', 1);
    request.onupgradeneeded = () => request.result.createObjectStore(SAVE_STORE);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => resolve(null);
  }).catch(() => null);
}

function transactSave<T>(
  database: IDBDatabase,
  fallback: () => MuseumSaveData,
  update: SaveUpdate<T>,
  mode: IDBTransactionMode
): Promise<{ current: MuseumSaveData; next: MuseumSaveData; value: T }> {
  return new Promise((resolve, reject) => {
    const transaction = database.transaction(SAVE_STORE, mode);
    const store = transaction.objectStore(SAVE_STORE);
    const request = store.get(STORAGE_KEY);
    let result: { current: MuseumSaveData; next: MuseumSaveData; value: T };
    request.onsuccess = () => {
      const current = (request.result as MuseumSaveData | undefined) ?? fallback();
      const { next = current, value } = update(current);
      if (next !== current) store.put(next, STORAGE_KEY);
      result = { current, next, value };
    };
    transaction.oncomplete = () => resolve(result);
    transaction.onabort = () => reject(transaction.error);
  });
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

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isCount(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0;
}

function isString(value: unknown): value is string {
  return typeof value === 'string';
}

function parseSave(raw: string, recoverInvalidFields = false): MuseumSaveData | null {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return null;
  }
  if (!isRecord(parsed) || parsed.version !== 2) return null;
  if (!recoverInvalidFields && !isRecord(parsed.ownedCounts)) return null;

  const fields = parsed;
  const defaults = createInitialSave();
  let invalid = false;
  const read = <K extends keyof MuseumSaveData>(
    key: K,
    validate: (value: unknown) => boolean
  ): MuseumSaveData[K] => {
    const value = fields[key];
    if (value === undefined) return defaults[key];
    if (validate(value)) return value as MuseumSaveData[K];
    invalid = true;
    return defaults[key];
  };
  const counts = (value: unknown) => isRecord(value) && Object.values(value).every(isCount);
  const strings = (value: unknown) => Array.isArray(value) && value.every(isString);
  const packIds = (value: unknown) =>
    Array.isArray(value) && value.every((id) => isString(id) && Object.hasOwn(PACK_MAP, id));
  const finishes = (value: unknown) =>
    isRecord(value) && Object.values(value).every((list) =>
      Array.isArray(list) && list.every((finish) => FINISH_ORDER.includes(finish))
    );

  const save: MuseumSaveData = {
    version: 2,
    coins: read('coins', isCount),
    xp: read('xp', isCount),
    packsOpened: read('packsOpened', isCount),
    ownedCounts: read('ownedCounts', counts),
    ownedFinishes: read('ownedFinishes', finishes),
    packInventory: read('packInventory', (value) =>
      isRecord(value) && Object.entries(value).every(([id, count]) => Object.hasOwn(PACK_MAP, id) && isCount(count))
    ),
    openedPackIds: read('openedPackIds', strings),
    rotatingShelfIds: read('rotatingShelfIds', packIds),
    claimedLevelRewards: read('claimedLevelRewards', (value) => Array.isArray(value) && value.every(isCount)),
    claimedBondIds: read('claimedBondIds', strings),
    claimedAchievementIds: read('claimedAchievementIds', strings),
  };
  return invalid && !recoverInvalidFields ? null : save;
}

function readStoredSave(): MuseumSaveData | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    return raw ? parseSave(raw, true) : null;
  } catch {
    return null;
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
  minRarity?: CharacterRarity,
  exactRarity?: CharacterRarity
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
  const eligibleTiers = exactRarity ? [exactRarity] : RARITY_ORDER.filter((r) => rarityRank(r) >= minRank);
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

function getUnlockedBondIds(ownedCounts: MuseumSaveData['ownedCounts']): Set<string> {
  return new Set(CHARACTER_BONDS
    .filter((bond) => bond.characterIds.every((id) => (ownedCounts[id] ?? 0) > 0))
    .map((bond) => bond.id));
}

function getAchievementMetrics(save: MuseumSaveData, level: number, unlockedBondsCount: number): AchievementMetrics {
  const ownedIds = Object.keys(save.ownedCounts).filter((id) => (save.ownedCounts[id] ?? 0) > 0);
  let totalOwnedCards = 0;
  let urOwnedCount = 0;
  let ssrOwnedCount = 0;
  let exOwnedCount = 0;

  for (const id of ownedIds) {
    totalOwnedCards += save.ownedCounts[id];
    const rarity = CHARACTER_MAP[id]?.rarity;
    if (rarity === 'UR') urOwnedCount += 1;
    if (rarity === 'SSR') ssrOwnedCount += 1;
    if (rarity === 'EX') exOwnedCount += 1;
  }

  return {
    packsOpened: save.packsOpened,
    uniqueOwned: ownedIds.length,
    totalOwnedCards,
    urOwnedCount,
    ssrOwnedCount,
    exOwnedCount,
    hasNewton: (save.ownedCounts['CHAR-001'] ?? 0) > 0,
    unlockedBondsCount,
    level,
    uniquePackTypesOpened: save.openedPackIds.length,
  };
}

function getPackAccess(save: MuseumSaveData, pack: PackDefinition | undefined) {
  if (!pack) return { ok: false, usesInventory: false, cost: 0 };
  if ((save.packInventory[pack.id] ?? 0) > 0) {
    return { ok: true, usesInventory: true, cost: 0 };
  }
  const onShelf = pack.shelfCategory === 'permanent' || (
    (pack.shelfCategory === 'rotating' || pack.shelfCategory === 'mystery') &&
    save.rotatingShelfIds.includes(pack.id)
  );
  const cost = onShelf ? pack.cost : 0;
  return { ok: cost > 0 && save.coins >= cost, usesInventory: false, cost };
}

export function useMuseumGameState() {
  const [save, setSave] = useState(() => readStoredSave() ?? createInitialSave());
  const saveRef = useRef(save);
  const storageWriteFailed = useRef(false);

  const syncSave = useCallback((next: MuseumSaveData) => {
    saveRef.current = next;
    setSave(next);
  }, []);

  const getLocalSave = useCallback(
    () => (storageWriteFailed.current ? null : readStoredSave()) ?? saveRef.current,
    []
  );

  const getLatestSave = useCallback(async () => {
    const database = await openSaveDatabase();
    if (!database) return getLocalSave();
    const { next } = await transactSave(database, getLocalSave, () => ({ value: undefined }), 'readonly');
    return next;
  }, [getLocalSave]);

  useEffect(() => {
    let active = true;
    const syncFromStorage = async () => {
      const latest = await getLatestSave();
      if (active) syncSave(latest);
    };
    const handleStorage = (event: StorageEvent) => {
      if (event.key === STORAGE_KEY || event.key === null) void syncFromStorage();
    };
    window.addEventListener('storage', handleStorage);
    void syncFromStorage();
    return () => {
      active = false;
      window.removeEventListener('storage', handleStorage);
    };
  }, [getLatestSave, syncSave]);

  const withSave = useCallback(async <T,>(update: SaveUpdate<T>): Promise<T> => {
    const run = async () => {
      const database = await openSaveDatabase();
      const result = database
        ? await transactSave(database, getLocalSave, update, 'readwrite')
        : (() => {
            const current = getLocalSave();
            const { next = current, value } = update(current);
            return { current, next, value };
          })();
      if (result.next !== result.current) {
        try {
          // Keep the existing cache for startup and notify other tabs after the transaction commits.
          window.localStorage.setItem(STORAGE_KEY, JSON.stringify(result.next));
          storageWriteFailed.current = false;
        } catch {
          storageWriteFailed.current = true;
        }
      }
      syncSave(result.next);
      return result.value;
    };

    return navigator.locks ? navigator.locks.request(STORAGE_KEY, run) : run();
  }, [getLocalSave, syncSave]);

  const updateSave = useCallback(
    (update: (current: MuseumSaveData) => MuseumSaveData) =>
      withSave((current) => ({ next: update(current), value: undefined })),
    [withSave]
  );

  const levelInfo = useMemo(() => computeCuratorLevel(save.xp), [save.xp]);
  const unlockedBondIds = useMemo(() => getUnlockedBondIds(save.ownedCounts), [save.ownedCounts]);
  const metrics = useMemo(
    () => getAchievementMetrics(save, levelInfo.current.level, unlockedBondIds.size),
    [save, levelInfo.current.level, unlockedBondIds.size]
  );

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
    (packId: PackId) => getPackAccess(save, PACK_MAP[packId]),
    [save]
  );

  /** Commit & roll a pack opening atomically, returning all drawn characters sorted so climax card lands last! */
  const openPack = useCallback(
    (packId: PackId): Promise<DrawnCharacterResult[] | null> => withSave((prev) => {
      const pack = PACK_MAP[packId];
      const { ok, usesInventory, cost } = getPackAccess(prev, pack);
      if (!pack || !ok) return { value: null };

      const drawn: { character: CharacterCardDefinition; finish: CardFinish }[] = [];
      const count = pack.cardsPerPack;

      // Apply guaranteed rarity & finish slots
      const guarantees: NonNullable<PackDefinition['poolRule']['guaranteedSlots']> = [];
      for (const slot of pack.poolRule.guaranteedSlots ?? []) {
        for (let k = 0; k < slot.count; k++) {
          guarantees.push(slot);
        }
      }

      for (let i = 0; i < count; i++) {
        const g = guarantees[i];
        const character = pickWeightedCharacter(pack, g?.minRarity, g?.exactRarity);
        const finish = rollCardFinish(pack, character.rarity, g?.minFinish);
        drawn.push({ character, finish });
      }

      // Sort so highest-rarity (then highest-finish) centerpiece lands at the final climax slot
      drawn.sort((a, b) => {
        const rDiff = rarityRank(a.character.rarity) - rarityRank(b.character.rarity);
        if (rDiff !== 0) return rDiff;
        return finishRank(a.finish) - finishRank(b.finish);
      });

      // Compute new/dup rewards atomically against current ownedCounts & record finishes
      const tempCounts = { ...prev.ownedCounts };
      const tempFinishes = { ...prev.ownedFinishes };
      let totalXp = 35; // base opening XP
      let totalRefund = 0;

      const results: DrawnCharacterResult[] = drawn.map(({ character: char, finish }) => {
        const prev = tempCounts[char.id] ?? 0;
        const isNew = prev === 0;
        tempCounts[char.id] = prev + 1;

        const existingFinishes = tempFinishes[char.id] ?? (prev > 0 ? ['standard'] : []);
        tempFinishes[char.id] = existingFinishes.includes(finish)
          ? existingFinishes
          : [...existingFinishes, finish];

        const rMeta = RARITY_DISPLAY_META[char.rarity];
        const xpGained = isNew ? rMeta.newXp : rMeta.dupXp;
        const coinsRefunded = isNew ? 0 : rMeta.dupCoins;
        totalXp += xpGained;
        totalRefund += coinsRefunded;
        return { character: char, finish, isNew, xpGained, coinsRefunded };
      });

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
        next: {
          ...prev,
          coins: prev.coins - cost + totalRefund,
          xp: prev.xp + totalXp,
          packsOpened: prev.packsOpened + 1,
          ownedCounts: tempCounts,
          ownedFinishes: tempFinishes,
          packInventory: nextInv,
          openedPackIds: nextOpenedIds,
        },
        value: results,
      };
    }),
    [withSave]
  );

  const refreshRotatingShelf = useCallback(() => {
    return updateSave((prev) => ({
      ...prev,
      rotatingShelfIds: pickRotatingShelf(),
    }));
  }, [updateSave]);

  const claimFreeStipend = useCallback(() => {
    return updateSave((prev) => ({
      ...prev,
      coins: prev.coins + 600,
    }));
  }, [updateSave]);

  const claimLevelReward = useCallback((levelNum: number) => {
    const def = CURATOR_LEVELS.find((l) => l.level === levelNum);
    if (!def) return;
    return updateSave((prev) => {
      if (prev.xp < def.xpRequired || prev.claimedLevelRewards.includes(levelNum)) return prev;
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
  }, [updateSave]);

  const claimBondReward = useCallback(
    (bondId: string) => {
      const bond = CHARACTER_BONDS.find((b) => b.id === bondId);
      if (!bond) return;
      return updateSave((prev) => {
        if (prev.claimedBondIds.includes(bondId)) return prev;
        if (!bond.characterIds.every((id) => (prev.ownedCounts[id] ?? 0) > 0)) return prev;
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
    [updateSave]
  );

  const claimAchievementReward = useCallback(
    (achId: string) => {
      const ach = MUSEUM_ACHIEVEMENTS.find((a) => a.id === achId);
      if (!ach) return;
      return updateSave((prev) => {
        if (prev.claimedAchievementIds.includes(achId)) return prev;
        const level = computeCuratorLevel(prev.xp).current.level;
        const metrics = getAchievementMetrics(prev, level, getUnlockedBondIds(prev.ownedCounts).size);
        if (ach.getValue(metrics) < ach.target) return prev;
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
    [updateSave]
  );

  const exportSaveJson = useCallback(async () => JSON.stringify(await getLatestSave(), null, 2), [getLatestSave]);

  const importSaveJson = useCallback(async (raw: string): Promise<boolean> => {
    const parsed = parseSave(raw);
    if (!parsed) return false;
    await updateSave(() => parsed);
    return true;
  }, [updateSave]);

  const resetAllSave = useCallback(() => updateSave(createInitialSave), [updateSave]);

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
