import { ECONOMY_CONFIG } from '../config/probabilities';
import { getPackOrFallback } from '../config/packs';
import type { ExhibitionThemeId, PackCodexEntry, PackId, SaveDataV1 } from '../types/game';
import { createInitialMarketShelf } from './packSystem';

export const SAVE_STORAGE_KEY = 'humanity_cards_archive_v1';

export const DEFAULT_UNLOCKED_THEMES: ExhibitionThemeId[] = [
  'obsidian-vault',
  'parchment-cabinet',
];

export function createInitialSave(): SaveDataV1 {
  const now = Date.now();
  const prefersReducedMotion =
    typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

  // Gift 1 complimentary Spark Pocket Pack in inventory so players immediately discover Pack Vault & Pack Codex!
  const starterPackId: PackId = 'omni-mini';

  return {
    version: 1,
    createdAt: now,
    updatedAt: now,
    credits: ECONOMY_CONFIG.startingCredits,
    shards: ECONOMY_CONFIG.startingShards,
    collectorExp: 0,
    claimedLevelRewards: [],
    claimedPackAchievements: {},
    packInventory: {
      [starterPackId]: 1,
    },
    packCodex: {
      [starterPackId]: {
        packId: starterPackId,
        firstObtainedAt: now,
        obtainedCount: 1,
        openedCount: 0,
      },
    },
    marketShelf: createInitialMarketShelf(),
    collection: {},
    unlockedBonds: {},
    unlockedTitles: ['见习文明观测员'],
    activeTitle: '见习文明观测员',
    unlockedThemes: [...DEFAULT_UNLOCKED_THEMES],
    exhibition: {
      title: '我的文明群星展柜',
      subtitle: 'HUMANITY PERSONAL ARCHIVE',
      curatorTitle: '见习文明观测员',
      theme: 'obsidian-vault',
      slots: [null, null, null, null, null],
    },
    preferences: {
      muted: false,
      volume: 0.65,
      reducedMotion: Boolean(prefersReducedMotion),
      autoSkipBelowUR: false,
    },
    stats: {
      packsOpened: 0,
      cardsPulled: 0,
      eventsTriggered: {},
      highestStreakWithoutSSR: 0,
      pityCounterSSR: 0,
      pityCounterUR: 0,
      grantsClaimed: 0,
    },
    customAnomalies: [],
    pendingOpening: null,
    historyLog: [],
  };
}

export function loadSaveFromStorage(): SaveDataV1 {
  try {
    const raw = localStorage.getItem(SAVE_STORAGE_KEY);
    if (!raw) return createInitialSave();
    const parsed = JSON.parse(raw);
    return sanitizeSaveData(parsed);
  } catch {
    return createInitialSave();
  }
}

export function persistSaveToStorage(save: SaveDataV1): void {
  try {
    localStorage.setItem(SAVE_STORAGE_KEY, JSON.stringify(save));
  } catch (err) {
    console.warn('[HUMANITY] Failed to persist save:', err);
  }
}

export function sanitizeSaveData(raw: unknown): SaveDataV1 {
  const base = createInitialSave();
  if (!raw || typeof raw !== 'object') return base;
  const obj = raw as Partial<SaveDataV1>;

  const slots = Array.isArray(obj.exhibition?.slots)
    ? obj.exhibition!.slots.slice(0, 5)
    : [null, null, null, null, null];
  while (slots.length < 5) slots.push(null);

  // Backward-compatible Pack Codex migration
  const migratedCodex: Record<PackId, PackCodexEntry> = {};
  if (obj.packCodex && typeof obj.packCodex === 'object') {
    for (const [k, v] of Object.entries(obj.packCodex)) {
      if (!v || typeof v !== 'object') continue;
      const mapped = getPackOrFallback(k).id;
      migratedCodex[mapped] = {
        packId: mapped,
        firstObtainedAt: v.firstObtainedAt ?? Date.now(),
        obtainedCount: Math.max(0, v.obtainedCount ?? 0),
        openedCount: Math.max(0, v.openedCount ?? 0),
        bestRarityPulled: v.bestRarityPulled,
        lastOpenedAt: v.lastOpenedAt,
      };
    }
  } else {
    Object.assign(migratedCodex, base.packCodex);
  }

  // Backward-compatible Pack Inventory
  const migratedInventory: Record<PackId, number> = {};
  if (obj.packInventory && typeof obj.packInventory === 'object') {
    for (const [k, qty] of Object.entries(obj.packInventory)) {
      if (typeof qty === 'number' && qty > 0) {
        const mapped = getPackOrFallback(k).id;
        migratedInventory[mapped] = (migratedInventory[mapped] ?? 0) + Math.floor(qty);
      }
    }
  } else {
    Object.assign(migratedInventory, base.packInventory);
  }

  // Sanitize market shelf
  const marketShelf =
    obj.marketShelf && Array.isArray(obj.marketShelf.slots) && obj.marketShelf.slots.length > 0
      ? {
          refreshCount: obj.marketShelf.refreshCount ?? 0,
          freeRefreshesRemaining: obj.marketShelf.freeRefreshesRemaining ?? 5,
          packsOpenedSinceRestock: obj.marketShelf.packsOpenedSinceRestock ?? 0,
          lastRefreshedAt: obj.marketShelf.lastRefreshedAt ?? Date.now(),
          slots: obj.marketShelf.slots.map((s) => ({
            ...s,
            packId: getPackOrFallback(s.packId).id,
          })),
        }
      : base.marketShelf;

  const pendingOpening =
    obj.pendingOpening && !obj.pendingOpening.completed
      ? {
          ...obj.pendingOpening,
          packId: getPackOrFallback(obj.pendingOpening.packId).id,
        }
      : null;

  return {
    version: 1,
    createdAt: typeof obj.createdAt === 'number' ? obj.createdAt : base.createdAt,
    updatedAt: typeof obj.updatedAt === 'number' ? obj.updatedAt : Date.now(),
    credits:
      typeof obj.credits === 'number' && Number.isFinite(obj.credits)
        ? Math.max(0, Math.floor(obj.credits))
        : base.credits,
    shards:
      typeof obj.shards === 'number' && Number.isFinite(obj.shards)
        ? Math.max(0, Math.floor(obj.shards))
        : base.shards,
    collectorExp:
      typeof obj.collectorExp === 'number' && Number.isFinite(obj.collectorExp)
        ? Math.max(0, Math.floor(obj.collectorExp))
        : (obj.stats?.packsOpened ?? 0) * 35,
    claimedLevelRewards: Array.isArray(obj.claimedLevelRewards) ? obj.claimedLevelRewards : [],
    claimedPackAchievements:
      obj.claimedPackAchievements && typeof obj.claimedPackAchievements === 'object'
        ? obj.claimedPackAchievements
        : {},
    packInventory: migratedInventory,
    packCodex: migratedCodex,
    marketShelf,
    collection: obj.collection && typeof obj.collection === 'object' ? obj.collection : {},
    unlockedBonds:
      obj.unlockedBonds && typeof obj.unlockedBonds === 'object' ? obj.unlockedBonds : {},
    unlockedTitles:
      Array.isArray(obj.unlockedTitles) && obj.unlockedTitles.length > 0
        ? obj.unlockedTitles
        : base.unlockedTitles,
    activeTitle: typeof obj.activeTitle === 'string' ? obj.activeTitle : base.activeTitle,
    unlockedThemes:
      Array.isArray(obj.unlockedThemes) && obj.unlockedThemes.length > 0
        ? Array.from(new Set([...DEFAULT_UNLOCKED_THEMES, ...obj.unlockedThemes]))
        : base.unlockedThemes,
    exhibition: {
      title: typeof obj.exhibition?.title === 'string' ? obj.exhibition.title : base.exhibition.title,
      subtitle:
        typeof obj.exhibition?.subtitle === 'string'
          ? obj.exhibition.subtitle
          : base.exhibition.subtitle,
      curatorTitle:
        typeof obj.exhibition?.curatorTitle === 'string'
          ? obj.exhibition.curatorTitle
          : base.exhibition.curatorTitle,
      theme: obj.exhibition?.theme || base.exhibition.theme,
      slots,
    },
    preferences: {
      muted: Boolean(obj.preferences?.muted),
      volume:
        typeof obj.preferences?.volume === 'number'
          ? Math.min(1, Math.max(0, obj.preferences.volume))
          : base.preferences.volume,
      reducedMotion: Boolean(obj.preferences?.reducedMotion),
      autoSkipBelowUR: Boolean(obj.preferences?.autoSkipBelowUR),
    },
    stats: {
      packsOpened: obj.stats?.packsOpened ?? 0,
      cardsPulled: obj.stats?.cardsPulled ?? 0,
      eventsTriggered: obj.stats?.eventsTriggered ?? {},
      highestStreakWithoutSSR: obj.stats?.highestStreakWithoutSSR ?? 0,
      pityCounterSSR: obj.stats?.pityCounterSSR ?? 0,
      pityCounterUR: obj.stats?.pityCounterUR ?? 0,
      grantsClaimed: obj.stats?.grantsClaimed ?? 0,
    },
    customAnomalies: Array.isArray(obj.customAnomalies) ? obj.customAnomalies : [],
    pendingOpening,
    historyLog: Array.isArray(obj.historyLog)
      ? obj.historyLog.slice(0, 40).map((h) => ({
          ...h,
          packId: getPackOrFallback(h.packId).id,
        }))
      : [],
  };
}

export function exportSaveJson(save: SaveDataV1): string {
  return JSON.stringify(save, null, 2);
}

export function parseImportedSaveJson(
  jsonText: string
): { ok: true; data: SaveDataV1 } | { ok: false; error: string } {
  try {
    const parsed = JSON.parse(jsonText);
    if (!parsed || typeof parsed !== 'object') {
      return { ok: false, error: '无效的 JSON 结构' };
    }
    if (parsed.version !== 1 && typeof parsed.collection !== 'object') {
      return { ok: false, error: '非 HUMANITY 典藏存档格式' };
    }
    return { ok: true, data: sanitizeSaveData(parsed) };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'JSON 解析失败' };
  }
}
