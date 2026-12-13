import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { PACKS, PACK_MAP } from '../config/packs';
import {
  CHARACTER_BONDS,
  CURATOR_LEVELS,
  MUSEUM_ACHIEVEMENTS,
  RARITY_DISPLAY_META,
  computeCuratorLevel,
} from '../data/charactersCatalog';
import {
  buildCollectionPool,
  drawFromPack,
  planPackDraw,
  type DrawBlock,
  type PackDrawPlan,
  type PackPull,
} from '../engine/packDraw';
import type { MuseumCelebrationEvent } from '../types/events';
import type { PackDefinition, PackId } from '../types/game';
import {
  createInitialSave, getAchievementMetrics, getUnlockedBondIds, normalizeOwnedCounts,
  parseSave, seedAcknowledgementBaseline, type MuseumSaveData,
} from '../engine/museumSave';

export {
  createInitialSave, getAchievementMetrics, getUnlockedBondIds, normalizeOwnedCounts,
  parseSave, seedAcknowledgementBaseline, type MuseumSaveData,
};

const STORAGE_KEY = 'humanity_museum_v2_save';
const SAVE_STORE = 'saves';

export interface DrawnCharacterResult extends PackPull {
  xpGained: number;
}

export type PackBlock = DrawBlock | 'unavailable' | 'funds' | 'changed';

export interface PackQuote {
  cost: number;
  count: number;
  usesInventory: boolean;
}

export type PackAccess =
  | (PackQuote & { ok: true })
  | (PackQuote & { ok: false; reason: PackBlock });
export type PackOpening = { cards: DrawnCharacterResult[] } | { reason: PackBlock };

type SaveUpdate<T> = (current: MuseumSaveData) => { next?: MuseumSaveData; value: T };
let saveDatabase: Promise<IDBDatabase | null> | undefined;

export function computePackExchangeValue(pack: PackDefinition): number {
  if (pack.cost > 0) return Math.max(80, Math.round(pack.cost * 0.85));
  return Math.max(180, pack.cardsPerPack * 45);
}

function needsExchange(pack: PackDefinition, save: MuseumSaveData): boolean {
  const plan = planPackDraw(pack, buildCollectionPool(save.ownedCounts));
  return typeof plan === 'string' || plan.count < pack.cardsPerPack;
}

function openSaveDatabase(): Promise<IDBDatabase | null> {
  return (saveDatabase ??= new Promise<IDBDatabase | null>((resolve) => {
    if (typeof indexedDB === 'undefined') {
      resolve(null);
      return;
    }
    const request = indexedDB.open('humanity_museum', 1);
    request.onupgradeneeded = () => request.result.createObjectStore(SAVE_STORE);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => resolve(null);
  }).catch(() => null));
}

function transactSave<T>(
  database: IDBDatabase,
  fallback: () => MuseumSaveData,
  update: SaveUpdate<T>,
  mode: IDBTransactionMode,
): Promise<{ current: MuseumSaveData; next: MuseumSaveData; value: T }> {
  return new Promise((resolve, reject) => {
    const transaction = database.transaction(SAVE_STORE, mode);
    const store = transaction.objectStore(SAVE_STORE);
    const request = store.get(STORAGE_KEY);
    let result: { current: MuseumSaveData; next: MuseumSaveData; value: T };
    request.onsuccess = () => {
      const raw = (request.result as MuseumSaveData | undefined) ?? fallback();
      const current = seedAcknowledgementBaseline(normalizeOwnedCounts(raw));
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

function readStoredSave(): MuseumSaveData | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    return raw ? parseSave(raw, true) : null;
  } catch {
    return null;
  }
}

export function packPrice(pack: PackDefinition, count: number): number {
  return Math.ceil((pack.cost * count) / pack.cardsPerPack);
}

function getPackAccess(
  save: MuseumSaveData,
  pack: PackDefinition | undefined,
  plan: PackDrawPlan | DrawBlock,
): PackAccess {
  if (plan === 'complete') {
    return { ok: false, usesInventory: false, cost: 0, count: 0, reason: plan };
  }
  const onShelf =
    pack &&
    (pack.shelfCategory === 'permanent' ||
      ((pack.shelfCategory === 'rotating' || pack.shelfCategory === 'mystery') &&
        save.rotatingShelfIds.includes(pack.id)));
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
  if (!purchasable) {
    return { ok: false, usesInventory: false, cost: 0, count, reason: 'capacity' };
  }
  const cost = packPrice(pack, count);
  if (save.coins < cost) return { ok: false, usesInventory: false, cost, count, reason: 'funds' };
  return { ok: true, usesInventory: false, cost, count };
}

function canClaimStipend(
  save: MuseumSaveData,
  pool: ReturnType<typeof buildCollectionPool>,
): boolean {
  const pack = PACK_MAP['omni-mini'];
  const plan = planPackDraw(pack, pool);
  return typeof plan !== 'string' && save.coins < packPrice(pack, plan.count);
}

/**
 * Pure helper: inspects a save state and returns any newly unlocked, unacknowledged
 * progression events (bonds lit, curator promotions, minor/major/grand achievements).
 */
export function collectPendingCelebrations(
  save: MuseumSaveData,
  levelInfo = computeCuratorLevel(save.xp),
  unlockedBonds = getUnlockedBondIds(save.ownedCounts),
  metrics = getAchievementMetrics(save, levelInfo.current.level, unlockedBonds.size),
): MuseumCelebrationEvent[] {

  const ackAch = new Set(save.acknowledgedAchievementIds ?? []);
  const ackBonds = new Set(save.acknowledgedBondIds ?? []);
  const ackLevel = save.acknowledgedLevel ?? levelInfo.current.level;

  const events: MuseumCelebrationEvent[] = [];

  // 1. Newly completed Bonds
  for (const bond of CHARACTER_BONDS) {
    if (unlockedBonds.has(bond.id) && !ackBonds.has(bond.id)) {
      events.push({
        uid: `bond:${bond.id}`,
        kind: 'bond_lit',
        priority: 10,
        title: bond.name,
        subtitle: bond.englishName,
        description: bond.lore,
        accentColor: bond.color,
        bondId: bond.id,
        memberIds: bond.characterIds,
        rewardCoins: bond.rewardCoins,
        rewardXp: bond.rewardXp,
        rewardPackId: bond.rewardPackId,
        canClaimNow: !save.claimedBondIds.includes(bond.id),
      });
    }
  }

  // 2. Newly reached Curator Levels (if jumped multiple levels, celebrate the highest achieved rank cleanly!)
  if (levelInfo.current.level > ackLevel) {
    const lvl = levelInfo.current;
    events.push({
      uid: `level:${lvl.level}`,
      kind: lvl.certificateTier === 'grand' ? 'achievement_grand' : 'level_promotion',
      priority: lvl.certificateTier === 'grand' ? 55 : 20,
      title: `晋升 · ${lvl.title}`,
      subtitle: `CURATOR RANK LV.${lvl.level}`,
      description: `馆长荣衔晋升至 ${lvl.level} 级「${lvl.title}」——${lvl.rewardNote}`,
      levelNum: lvl.level,
      rewardCoins: lvl.rewardCoins,
      rewardPackId: lvl.rewardPackId,
      rewardTitle: lvl.rewardTitle ?? lvl.title,
      rewardBadgeName: lvl.rewardBadgeName,
      canClaimNow: !save.claimedLevelRewards.includes(lvl.level),
    });
  }

  // 3. Newly completed Achievements (tiered minor / major / grand!)
  for (const ach of MUSEUM_ACHIEVEMENTS) {
    if (ach.getValue(metrics) >= ach.target && !ackAch.has(ach.id)) {
      const kind =
        ach.celebrationTier === 'grand'
          ? 'achievement_grand'
          : ach.celebrationTier === 'major'
            ? 'achievement_major'
            : 'achievement_minor';
      const priority =
        ach.celebrationTier === 'grand' ? 50 : ach.celebrationTier === 'major' ? 40 : 30;
      events.push({
        uid: `ach:${ach.id}`,
        kind,
        priority,
        title: ach.title,
        subtitle: ach.hidden ? '隐藏秘藏解锁' : '馆藏荣誉达成',
        description: ach.description,
        badgeIcon: ach.badgeIcon,
        achievementId: ach.id,
        rewardCoins: ach.rewardCoins,
        rewardXp: ach.rewardXp,
        rewardPackId: ach.rewardPackId,
        rewardTitle: ach.rewardTitle,
        rewardBadgeName: ach.rewardBadgeName,
        canClaimNow: !save.claimedAchievementIds.includes(ach.id),
      });
    }
  }

  for (const event of events) {
    if (!event.rewardPackId || !event.canClaimNow) continue;
    const pack = PACK_MAP[event.rewardPackId];
    if (!needsExchange(pack, save)) continue;
    event.rewardCoins = (event.rewardCoins ?? 0) + computePackExchangeValue(pack);
    event.rewardPackId = undefined;
    const note = `「${pack.name}」将折换为馆藏币。`;
    event.description = event.levelNum ? note : `${event.description} ${note}`;
  }
  return events.sort((a, b) => a.priority - b.priority);
}

export function useMuseumGameState() {
  const [save, setSave] = useState<MuseumSaveData>(() => readStoredSave() ?? createInitialSave());
  const [recentInventoryPackIds, setRecentInventoryPackIds] = useState<PackId[]>([]);
  const [transientToasts, setTransientToasts] = useState<MuseumCelebrationEvent[]>([]);
  const saveRef = useRef(save);
  const storageWriteFailed = useRef(false);

  const syncSave = useCallback((next: MuseumSaveData) => {
    saveRef.current = next;
    setSave(next);
  }, []);

  const getLocalSave = useCallback(
    () => (storageWriteFailed.current ? null : readStoredSave()) ?? saveRef.current,
    [],
  );

  const getLatestSave = useCallback(async () => {
    const database = await openSaveDatabase();
    if (!database) return getLocalSave();
    const { next } = await transactSave(
      database,
      getLocalSave,
      () => ({ value: undefined }),
      'readonly',
    );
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

  const withSave = useCallback(
    async <T,>(update: SaveUpdate<T>): Promise<T> => {
      const run = async () => {
        const database = await openSaveDatabase();
        const result = database
          ? await transactSave(database, getLocalSave, update, 'readwrite')
          : (() => {
              const current = seedAcknowledgementBaseline(normalizeOwnedCounts(getLocalSave()));
              const { next = current, value } = update(current);
              return { current, next, value };
            })();
        if (result.next !== result.current) {
          try {
            window.localStorage.setItem(STORAGE_KEY, JSON.stringify(result.next));
            storageWriteFailed.current = false;
          } catch (error) {
            if (!database) throw error;
            storageWriteFailed.current = true;
          }
        }
        syncSave(result.next);
        return result.value;
      };

      return navigator.locks ? navigator.locks.request(STORAGE_KEY, run) : run();
    },
    [getLocalSave, syncSave],
  );

  const updateSave = useCallback(
    (update: (current: MuseumSaveData) => MuseumSaveData) =>
      withSave((current) => ({ next: update(current), value: undefined })),
    [withSave],
  );

  const pushRewardToast = useCallback((toast: Omit<MuseumCelebrationEvent, 'uid' | 'kind' | 'priority'>) => {
    const uid = `toast:${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setTransientToasts((prev) => [
      ...prev.slice(-4),
      { ...toast, uid, kind: 'reward_claimed', priority: 5 },
    ]);
  }, []);

  const dismissTransientToast = useCallback((uid: string) => {
    setTransientToasts((prev) => prev.filter((item) => item.uid !== uid));
  }, []);

  const levelInfo = useMemo(() => computeCuratorLevel(save.xp), [save.xp]);
  const unlockedBondIds = useMemo(() => getUnlockedBondIds(save.ownedCounts), [save.ownedCounts]);
  const metrics = useMemo(
    () => getAchievementMetrics(save, levelInfo.current.level, unlockedBondIds.size),
    [save, levelInfo.current.level, unlockedBondIds.size],
  );

  // Derive pending persistent celebrations + transient reward toasts
  const persistent = useMemo(
    () => collectPendingCelebrations(save, levelInfo, unlockedBondIds, metrics),
    [save, levelInfo, unlockedBondIds, metrics],
  );
  const pendingCelebrations = useMemo(
    () => [...persistent, ...transientToasts],
    [persistent, transientToasts],
  );

  // Unlocked Titles from levels + completed achievements
  const unlockedTitles = useMemo(() => {
    const set = new Set<string>();
    for (const lvl of CURATOR_LEVELS) {
      if (lvl.level <= levelInfo.current.level) {
        set.add(lvl.rewardTitle ?? lvl.title);
      }
    }
    for (const ach of MUSEUM_ACHIEVEMENTS) {
      if (ach.rewardTitle && ach.getValue(metrics) >= ach.target) {
        set.add(ach.rewardTitle);
      }
    }
    return Array.from(set);
  }, [levelInfo.current.level, metrics]);

  const activeTitle = useMemo(() => {
    if (save.equippedTitle && unlockedTitles.includes(save.equippedTitle)) {
      return save.equippedTitle;
    }
    return levelInfo.current.title;
  }, [levelInfo.current.title, save.equippedTitle, unlockedTitles]);

  const unclaimedLevelCount = useMemo(
    () =>
      CURATOR_LEVELS.filter(
        (l) =>
          l.level > 1 &&
          l.level <= levelInfo.current.level &&
          !save.claimedLevelRewards.includes(l.level),
      ).length,
    [levelInfo.current.level, save.claimedLevelRewards],
  );

  const unclaimedBondCount = useMemo(
    () =>
      CHARACTER_BONDS.filter(
        (b) => unlockedBondIds.has(b.id) && !save.claimedBondIds.includes(b.id),
      ).length,
    [save.claimedBondIds, unlockedBondIds],
  );

  const unclaimedAchievementCount = useMemo(
    () =>
      MUSEUM_ACHIEVEMENTS.filter(
        (a) => a.getValue(metrics) >= a.target && !save.claimedAchievementIds.includes(a.id),
      ).length,
    [metrics, save.claimedAchievementIds],
  );

  const totalHonorsBadgeCount =
    unclaimedLevelCount + unclaimedBondCount + unclaimedAchievementCount;

  const pool = useMemo(() => buildCollectionPool(save.ownedCounts), [save.ownedCounts]);
  const stipendAvailable = canClaimStipend(save, pool);
  const canOpenPack = useCallback(
    (packId: PackId) => {
      const pack = PACK_MAP[packId];
      return getPackAccess(save, pack, pack ? planPackDraw(pack, pool) : 'capacity');
    },
    [save, pool],
  );

  const openPack = useCallback(
    (packId: PackId, quote: PackQuote): Promise<PackOpening> =>
      withSave<PackOpening>((prev) => {
        const pack = PACK_MAP[packId];
        if (!pack) return { value: { reason: 'unavailable' } };

        const available = buildCollectionPool(prev.ownedCounts);
        const plan = planPackDraw(pack, available);
        const access = getPackAccess(prev, pack, plan);
        if (!access.ok) return { value: { reason: access.reason } };
        if (
          typeof plan === 'string' ||
          access.count !== quote.count ||
          access.cost !== quote.cost ||
          access.usesInventory !== quote.usesInventory
        ) {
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
            xp:
              prev.xp +
              Math.floor((35 * cards.length) / pack.cardsPerPack) +
              cards.reduce((sum, card) => sum + card.xpGained, 0),
            packsOpened: prev.packsOpened + 1,
            ownedCounts,
            ownedFinishes,
            packInventory,
            openedPackIds: prev.openedPackIds.includes(packId)
              ? prev.openedPackIds
              : [...prev.openedPackIds, packId],
          },
          value: { cards },
        };
      }),
    [withSave],
  );

  /** Helper: grants a reward pack or auto-converts to archival coins if pool/guarantee is exhausted */
  const grantRewardPackOrConvert = (
    prev: MuseumSaveData,
    rewardPackId: PackId | undefined,
  ): {
    nextInv: Partial<Record<PackId, number>>;
    extraCoins: number;
    grantedPackId?: PackId;
    convertedFromPackName?: string;
  } => {
    const nextInv = { ...prev.packInventory };
    if (!rewardPackId) return { nextInv, extraCoins: 0 };
    const pack = PACK_MAP[rewardPackId];
    if (!pack) return { nextInv, extraCoins: 0 };

    if (needsExchange(pack, prev)) {
      return {
        nextInv,
        extraCoins: computePackExchangeValue(pack),
        convertedFromPackName: pack.name,
      };
    }

    nextInv[rewardPackId] = (nextInv[rewardPackId] ?? 0) + 1;
    return { nextInv, extraCoins: 0, grantedPackId: rewardPackId };
  };

  const refreshRotatingShelf = useCallback(() => {
    return updateSave((prev) => ({
      ...prev,
      rotatingShelfIds: pickRotatingShelf(),
    }));
  }, [updateSave]);

  const claimFreeStipend = useCallback(
    () =>
      updateSave((prev) =>
        canClaimStipend(prev, buildCollectionPool(prev.ownedCounts))
          ? { ...prev, coins: prev.coins + 600 }
          : prev,
      ),
    [updateSave],
  );

  const claimLevelReward = useCallback(
    async (levelNum: number, equip = false) => {
      const def = CURATOR_LEVELS.find((l) => l.level === levelNum);
      if (!def) return;
      const result = await withSave<{
        claimed: boolean;
        grantedPackId?: PackId;
        convertedFromPackName?: string;
        totalCoins: number;
      }>((prev) => {
        if (prev.xp < def.xpRequired || prev.claimedLevelRewards.includes(levelNum)) {
          return { value: { claimed: false, totalCoins: 0 } };
        }
        const { nextInv, extraCoins, grantedPackId, convertedFromPackName } =
          grantRewardPackOrConvert(prev, def.rewardPackId);
        const totalCoins = def.rewardCoins + extraCoins;
        return {
          next: {
            ...prev,
            coins: prev.coins + totalCoins,
            packInventory: nextInv,
            claimedLevelRewards: [...prev.claimedLevelRewards, levelNum],
            ...(equip && { equippedTitle: def.rewardTitle ?? def.title }),
            acknowledgedLevel: Math.max(prev.acknowledgedLevel ?? 1, levelNum),
          },
          value: { claimed: true, grantedPackId, convertedFromPackName, totalCoins },
        };
      });
      if (result.claimed) {
        if (result.grantedPackId) {
          setRecentInventoryPackIds((prev) =>
            prev.includes(result.grantedPackId!) ? prev : [...prev, result.grantedPackId!],
          );
        }
        pushRewardToast({
          title: `已领取 ${def.level} 级晋升奖励`,
          description: result.convertedFromPackName
            ? `「${result.convertedFromPackName}」已自动典藏折换为馆藏币`
            : def.rewardNote,
          rewardCoins: result.totalCoins,
          rewardPackId: result.grantedPackId,
          rewardTitle: def.rewardTitle,
          rewardBadgeName: def.rewardBadgeName,
          convertedFromPackName: result.convertedFromPackName,
        });
      }
    },
    [pushRewardToast, withSave],
  );

  const claimBondReward = useCallback(
    async (bondId: string) => {
      const bond = CHARACTER_BONDS.find((b) => b.id === bondId);
      if (!bond) return;
      const result = await withSave<{
        claimed: boolean;
        grantedPackId?: PackId;
        convertedFromPackName?: string;
        totalCoins: number;
      }>((prev) => {
        if (prev.claimedBondIds.includes(bondId)) {
          return { value: { claimed: false, totalCoins: 0 } };
        }
        if (!bond.characterIds.every((id) => (prev.ownedCounts[id] ?? 0) > 0)) {
          return { value: { claimed: false, totalCoins: 0 } };
        }
        const { nextInv, extraCoins, grantedPackId, convertedFromPackName } =
          grantRewardPackOrConvert(prev, bond.rewardPackId);
        const totalCoins = bond.rewardCoins + extraCoins;
        const ackBonds = prev.acknowledgedBondIds ?? [];
        return {
          next: {
            ...prev,
            coins: prev.coins + totalCoins,
            xp: prev.xp + bond.rewardXp,
            packInventory: nextInv,
            claimedBondIds: [...prev.claimedBondIds, bondId],
            acknowledgedBondIds: ackBonds.includes(bondId) ? ackBonds : [...ackBonds, bondId],
          },
          value: { claimed: true, grantedPackId, convertedFromPackName, totalCoins },
        };
      });
      if (result.claimed) {
        if (result.grantedPackId) {
          setRecentInventoryPackIds((prev) =>
            prev.includes(result.grantedPackId!) ? prev : [...prev, result.grantedPackId!],
          );
        }
        pushRewardToast({
          title: `已领取羁绊「${bond.name}」`,
          description: result.convertedFromPackName
            ? `「${result.convertedFromPackName}」已自动典藏折换为馆藏币`
            : '羁绊星链奖励已入账',
          rewardCoins: result.totalCoins,
          rewardXp: bond.rewardXp,
          rewardPackId: result.grantedPackId,
          convertedFromPackName: result.convertedFromPackName,
        });
      }
    },
    [pushRewardToast, withSave],
  );

  const claimAchievementReward = useCallback(
    async (achId: string) => {
      const ach = MUSEUM_ACHIEVEMENTS.find((a) => a.id === achId);
      if (!ach) return;
      const result = await withSave<{
        claimed: boolean;
        grantedPackId?: PackId;
        convertedFromPackName?: string;
        totalCoins: number;
      }>((prev) => {
        if (prev.claimedAchievementIds.includes(achId)) {
          return { value: { claimed: false, totalCoins: 0 } };
        }
        const level = computeCuratorLevel(prev.xp).current.level;
        const m = getAchievementMetrics(prev, level, getUnlockedBondIds(prev.ownedCounts).size);
        if (ach.getValue(m) < ach.target) {
          return { value: { claimed: false, totalCoins: 0 } };
        }
        const { nextInv, extraCoins, grantedPackId, convertedFromPackName } =
          grantRewardPackOrConvert(prev, ach.rewardPackId);
        const totalCoins = ach.rewardCoins + extraCoins;
        const ackAch = prev.acknowledgedAchievementIds ?? [];
        return {
          next: {
            ...prev,
            coins: prev.coins + totalCoins,
            xp: prev.xp + ach.rewardXp,
            packInventory: nextInv,
            claimedAchievementIds: [...prev.claimedAchievementIds, achId],
            acknowledgedAchievementIds: ackAch.includes(achId) ? ackAch : [...ackAch, achId],
          },
          value: { claimed: true, grantedPackId, convertedFromPackName, totalCoins },
        };
      });
      if (result.claimed) {
        if (result.grantedPackId) {
          setRecentInventoryPackIds((prev) =>
            prev.includes(result.grantedPackId!) ? prev : [...prev, result.grantedPackId!],
          );
        }
        pushRewardToast({
          title: `已领取成就「${ach.title}」`,
          description: result.convertedFromPackName
            ? `「${result.convertedFromPackName}」已自动典藏折换为馆藏币`
            : ach.rewardTitle
              ? `解锁称号「${ach.rewardTitle}」`
              : '成就荣誉奖励已入账',
          rewardCoins: result.totalCoins,
          rewardXp: ach.rewardXp,
          rewardPackId: result.grantedPackId,
          rewardTitle: ach.rewardTitle,
          rewardBadgeName: ach.rewardBadgeName,
          convertedFromPackName: result.convertedFromPackName,
        });
      }
    },
    [pushRewardToast, withSave],
  );

  const exchangeUnusablePack = useCallback(
    async (packId: PackId) => {
      const pack = PACK_MAP[packId];
      if (!pack) return;
      const exchangedCoins = await withSave<number>((prev) => {
        const qty = prev.packInventory[packId] ?? 0;
        if (qty <= 0) return { value: 0 };
        if (!needsExchange(pack, prev)) return { value: 0 };
        const nextInv = { ...prev.packInventory };
        if (qty <= 1) delete nextInv[packId];
        else nextInv[packId] = qty - 1;
        const value = computePackExchangeValue(pack);
        return {
          next: {
            ...prev,
            coins: prev.coins + value,
            packInventory: nextInv,
          },
          value,
        };
      });
      if (exchangedCoins > 0) {
        pushRewardToast({
          title: `已折换「${pack.name}」`,
          description: '当前卡池已满足全收或保底已空，礼匣已折换为馆藏币。',
          rewardCoins: exchangedCoins,
        });
      }
    },
    [pushRewardToast, withSave],
  );

  const acknowledgeCelebration = useCallback(
    async (event: MuseumCelebrationEvent) => {
      if (event.kind === 'reward_claimed') {
        dismissTransientToast(event.uid);
        return;
      }
      await updateSave((prev) => {
        if (event.achievementId) {
          const list = prev.acknowledgedAchievementIds ?? [];
          if (list.includes(event.achievementId)) return prev;
          return { ...prev, acknowledgedAchievementIds: [...list, event.achievementId] };
        }
        if (event.bondId) {
          const list = prev.acknowledgedBondIds ?? [];
          if (list.includes(event.bondId)) return prev;
          return { ...prev, acknowledgedBondIds: [...list, event.bondId] };
        }
        if (event.levelNum !== undefined) {
          const cur = prev.acknowledgedLevel ?? 1;
          if (cur >= event.levelNum) return prev;
          return { ...prev, acknowledgedLevel: event.levelNum };
        }
        return prev;
      });
    },
    [dismissTransientToast, updateSave],
  );

  const acknowledgeAllCelebrations = useCallback(async () => {
    setTransientToasts([]);
    await updateSave((prev) => {
      const level = computeCuratorLevel(prev.xp).current.level;
      const unlockedBonds = Array.from(getUnlockedBondIds(prev.ownedCounts));
      const m = getAchievementMetrics(prev, level, unlockedBonds.length);
      const completedAch = MUSEUM_ACHIEVEMENTS.filter((a) => a.getValue(m) >= a.target).map(
        (a) => a.id,
      );
      return {
        ...prev,
        acknowledgedAchievementIds: Array.from(
          new Set([...(prev.acknowledgedAchievementIds ?? []), ...completedAch]),
        ),
        acknowledgedBondIds: Array.from(
          new Set([...(prev.acknowledgedBondIds ?? []), ...unlockedBonds]),
        ),
        acknowledgedLevel: Math.max(prev.acknowledgedLevel ?? 1, level),
      };
    });
  }, [updateSave]);

  const markConstellationSeen = useCallback(
    (starIds: string[], bondIds: string[]) =>
      updateSave((prev) => {
        const nextStars = Array.from(new Set([...(prev.seenStarIds ?? []), ...starIds]));
        const nextBonds = Array.from(new Set([...(prev.seenLitBondIds ?? []), ...bondIds]));
        if (
          nextStars.length === (prev.seenStarIds?.length ?? 0) &&
          nextBonds.length === (prev.seenLitBondIds?.length ?? 0)
        ) {
          return prev;
        }
        return {
          ...prev,
          seenStarIds: nextStars,
          seenLitBondIds: nextBonds,
        };
      }),
    [updateSave],
  );

  const equipTitle = useCallback(
    (title: string) =>
      updateSave((prev) => ({
        ...prev,
        equippedTitle: title,
      })),
    [updateSave],
  );

  const acknowledgeNewPack = useCallback((packId: PackId) => {
    setRecentInventoryPackIds((prev) => prev.filter((id) => id !== packId));
  }, []);

  const exportSaveJson = useCallback(
    async () => JSON.stringify(await getLatestSave(), null, 2),
    [getLatestSave],
  );

  const importSaveJson = useCallback(
    async (raw: string): Promise<boolean> => {
      const parsed = parseSave(raw);
      if (!parsed) return false;
      setTransientToasts([]);
      setRecentInventoryPackIds([]);
      await updateSave(() => parsed);
      return true;
    },
    [updateSave],
  );

  const resetAllSave = useCallback(async () => {
    setTransientToasts([]);
    setRecentInventoryPackIds([]);
    await updateSave(createInitialSave);
  }, [updateSave]);

  return {
    save,
    levelInfo,
    metrics,
    unlockedBondIds,
    unlockedTitles,
    activeTitle,
    unclaimedLevelCount,
    unclaimedBondCount,
    unclaimedAchievementCount,
    totalHonorsBadgeCount,
    stipendAvailable,
    recentInventoryPackIds,
    pendingCelebrations,
    canOpenPack,
    openPack,
    refreshRotatingShelf,
    claimFreeStipend,
    claimLevelReward,
    claimBondReward,
    claimAchievementReward,
    exchangeUnusablePack,
    acknowledgeCelebration,
    acknowledgeAllCelebrations,
    markConstellationSeen,
    equipTitle,
    acknowledgeNewPack,
    exportSaveJson,
    importSaveJson,
    resetAllSave,
  };
}
