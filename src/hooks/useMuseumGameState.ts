import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { PACKS, PACK_MAP } from '../config/packs';
import {
  CHARACTER_BONDS,
  CHARACTER_MAP,
  CURATOR_LEVELS,
  MUSEUM_ACHIEVEMENTS,
  RARITY_DISPLAY_META,
  computeCuratorLevel,
  type AchievementMetrics,
} from '../data/charactersCatalog';
import { buildCollectionPool, drawFromPack, planPackDraw, type DrawBlock, type PackDrawPlan, type PackPull } from '../engine/packDraw';
import type { CardFinish, PackDefinition, PackId } from '../types/game';

const STORAGE_KEY = 'humanity_museum_v2_save';
const SAVE_STORE = 'saves';

const FINISH_ORDER: CardFinish[] = ['standard', 'holo', 'gilded', 'anomaly'];

export interface DrawnCharacterResult extends PackPull {
  xpGained: number;
}

export type PackBlock = DrawBlock | 'unavailable' | 'funds' | 'changed';

export interface PackQuote {
  cost: number;
  count: number;
  usesInventory: boolean;
}

export type PackAccess = (PackQuote & { ok: true }) | (PackQuote & { ok: false; reason: PackBlock });
export type PackOpening = { cards: DrawnCharacterResult[] } | { reason: PackBlock };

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
      const current = normalizeOwnedCounts((request.result as MuseumSaveData | undefined) ?? fallback());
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

export function normalizeOwnedCounts(save: MuseumSaveData): MuseumSaveData {
  if (!Object.values(save.ownedCounts).some((count) => count > 1)) return save;
  const ownedCounts = Object.fromEntries(Object.entries(save.ownedCounts).map(([id, count]) => [id, Math.min(1, count)]));
  return { ...save, ownedCounts };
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
  return invalid && !recoverInvalidFields ? null : normalizeOwnedCounts(save);
}

function readStoredSave(): MuseumSaveData | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    return raw ? parseSave(raw, true) : null;
  } catch {
    return null;
  }
}

function getUnlockedBondIds(ownedCounts: MuseumSaveData['ownedCounts']): Set<string> {
  return new Set(CHARACTER_BONDS
    .filter((bond) => bond.characterIds.every((id) => (ownedCounts[id] ?? 0) > 0))
    .map((bond) => bond.id));
}

function getAchievementMetrics(save: MuseumSaveData, level: number, unlockedBondsCount: number): AchievementMetrics {
  const ownedIds = Object.keys(save.ownedCounts).filter((id) => Object.hasOwn(CHARACTER_MAP, id) && save.ownedCounts[id] > 0);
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
    uniquePackTypesOpened: new Set(save.openedPackIds.filter((id) => Object.hasOwn(PACK_MAP, id))).size,
  };
}

function packPrice(pack: PackDefinition, count: number): number {
  return Math.ceil(pack.cost * count / pack.cardsPerPack);
}

function getPackAccess(
  save: MuseumSaveData,
  pack: PackDefinition | undefined,
  plan: PackDrawPlan | DrawBlock,
): PackAccess {
  if (plan === 'complete') return { ok: false, usesInventory: false, cost: 0, count: 0, reason: plan };
  const onShelf = pack && (pack.shelfCategory === 'permanent' || (
    (pack.shelfCategory === 'rotating' || pack.shelfCategory === 'mystery') &&
    save.rotatingShelfIds.includes(pack.id)
  ));
  const stocked = pack && (save.packInventory[pack.id] ?? 0) > 0;
  const purchasable = pack && onShelf && pack.cost > 0;
  if (!pack || (!stocked && !purchasable)) {
    return { ok: false, usesInventory: false, cost: 0, count: 0, reason: 'unavailable' };
  }
  if (typeof plan === 'string') {
    return { ok: false, usesInventory: false, cost: 0, count: 0, reason: plan };
  }
  const { count } = plan;
  if (stocked && count === pack.cardsPerPack) {
    return { ok: true, usesInventory: true, cost: 0, count };
  }
  if (!purchasable) return { ok: false, usesInventory: false, cost: 0, count, reason: 'capacity' };
  const cost = packPrice(pack, count);
  if (save.coins < cost) return { ok: false, usesInventory: false, cost, count, reason: 'funds' };
  return { ok: true, usesInventory: false, cost, count };
}

function canClaimStipend(save: MuseumSaveData, pool: ReturnType<typeof buildCollectionPool>): boolean {
  const pack = PACK_MAP['omni-mini'];
  const plan = planPackDraw(pack, pool);
  return typeof plan !== 'string' && save.coins < packPrice(pack, plan.count);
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

  const pool = useMemo(() => buildCollectionPool(save.ownedCounts), [save.ownedCounts]);
  const stipendAvailable = canClaimStipend(save, pool);
  const canOpenPack = useCallback((packId: PackId) => {
    const pack = PACK_MAP[packId];
    return getPackAccess(save, pack, pack ? planPackDraw(pack, pool) : 'capacity');
  }, [save, pool]);

  const openPack = useCallback(
    (packId: PackId, quote: PackQuote): Promise<PackOpening> => withSave<PackOpening>((prev) => {
      const pack = PACK_MAP[packId];
      if (!pack) return { value: { reason: 'unavailable' } };

      const available = buildCollectionPool(prev.ownedCounts);
      const plan = planPackDraw(pack, available);
      const access = getPackAccess(prev, pack, plan);
      if (!access.ok) return { value: { reason: access.reason } };
      if (typeof plan === 'string' ||
          access.count !== quote.count || access.cost !== quote.cost || access.usesInventory !== quote.usesInventory) {
        return { value: { reason: 'changed' } };
      }

      const ownedCounts = { ...prev.ownedCounts };
      const ownedFinishes = { ...prev.ownedFinishes };
      const cards = drawFromPack(pack, available, plan).map(({ character, finish }) => {
        const xpGained = RARITY_DISPLAY_META[character.rarity].newXp;
        ownedCounts[character.id] = 1;
        ownedFinishes[character.id] = [finish];
        return { character, finish, xpGained };
      });

      const packInventory = { ...prev.packInventory };
      if (access.usesInventory) {
        const quantity = packInventory[packId] ?? 0;
        if (quantity <= 1) delete packInventory[packId];
        else packInventory[packId] = quantity - 1;
      }

      return {
        next: {
          ...prev,
          coins: prev.coins - access.cost,
          xp: prev.xp + Math.floor(35 * cards.length / pack.cardsPerPack) + cards.reduce((sum, card) => sum + card.xpGained, 0),
          packsOpened: prev.packsOpened + 1,
          ownedCounts,
          ownedFinishes,
          packInventory,
          openedPackIds: prev.openedPackIds.includes(packId) ? prev.openedPackIds : [...prev.openedPackIds, packId],
        },
        value: { cards },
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

  const claimFreeStipend = useCallback(() => updateSave((prev) =>
    canClaimStipend(prev, buildCollectionPool(prev.ownedCounts))
      ? { ...prev, coins: prev.coins + 600 }
      : prev
  ), [updateSave]);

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
    stipendAvailable,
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
