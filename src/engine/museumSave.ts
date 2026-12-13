import { PACK_MAP } from '../config/packs';
import {
  CHARACTER_BONDS, CHARACTER_MAP, MUSEUM_ACHIEVEMENTS, computeCuratorLevel,
  type AchievementMetrics,
} from '../data/charactersCatalog';
import type { CardFinish, PackId } from '../types/game';

const FINISH_ORDER: CardFinish[] = ['standard', 'holo', 'gilded', 'anomaly'];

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
  /** Optional Phase 4 progression & celebration acknowledgment state (fully v2 backward compatible) */
  acknowledgedAchievementIds?: string[];
  acknowledgedBondIds?: string[];
  acknowledgedLevel?: number;
  seenStarIds?: string[];
  seenLitBondIds?: string[];
  equippedTitle?: string;
}

export function getUnlockedBondIds(ownedCounts: MuseumSaveData['ownedCounts']): Set<string> {
  return new Set(
    CHARACTER_BONDS.filter((bond) =>
      bond.characterIds.every((id) => (ownedCounts[id] ?? 0) > 0),
    ).map((bond) => bond.id),
  );
}

export function getAchievementMetrics(
  save: MuseumSaveData,
  level: number,
  unlockedBondsCount: number,
): AchievementMetrics {
  const ownedIds = Object.keys(save.ownedCounts).filter(
    (id) => Object.hasOwn(CHARACTER_MAP, id) && save.ownedCounts[id] > 0,
  );
  const ownedSet = new Set(ownedIds);

  let totalOwnedCards = 0;
  let nOwnedCount = 0;
  let rOwnedCount = 0;
  let srOwnedCount = 0;
  let ssrOwnedCount = 0;
  let urOwnedCount = 0;
  let exOwnedCount = 0;
  let mathOwnedCount = 0;
  let scienceOwnedCount = 0;
  let artsOwnedCount = 0;
  let historyOwnedCount = 0;
  let gildedOwnedCount = 0;
  let enhancedFinishCount = 0;

  for (const id of ownedIds) {
    totalOwnedCards += save.ownedCounts[id];
    const char = CHARACTER_MAP[id];
    if (!char) continue;
    if (char.rarity === 'N') nOwnedCount += 1;
    else if (char.rarity === 'R') rOwnedCount += 1;
    else if (char.rarity === 'SR') srOwnedCount += 1;
    else if (char.rarity === 'SSR') ssrOwnedCount += 1;
    else if (char.rarity === 'UR') urOwnedCount += 1;
    else if (char.rarity === 'EX') exOwnedCount += 1;

    if (char.domain === 'math') mathOwnedCount += 1;
    else if (char.domain === 'science') scienceOwnedCount += 1;
    else if (char.domain === 'arts') artsOwnedCount += 1;
    else if (char.domain === 'history') historyOwnedCount += 1;

    const finishes = save.ownedFinishes?.[id] ?? [];
    if (finishes.includes('gilded')) gildedOwnedCount += 1;
    if (finishes.some((f) => f !== 'standard')) enhancedFinishCount += 1;
  }

  return {
    packsOpened: save.packsOpened,
    uniqueOwned: ownedIds.length,
    totalOwnedCards,
    nOwnedCount,
    rOwnedCount,
    srOwnedCount,
    ssrOwnedCount,
    urOwnedCount,
    exOwnedCount,
    mathOwnedCount,
    scienceOwnedCount,
    artsOwnedCount,
    historyOwnedCount,
    gildedOwnedCount,
    enhancedFinishCount,
    hasNewton: ownedSet.has('CHAR-001'),
    unlockedBondsCount,
    level,
    uniquePackTypesOpened: new Set(
      save.openedPackIds.filter((id) => Object.hasOwn(PACK_MAP, id)),
    ).size,
    hasCharacter: (id: string) => ownedSet.has(id),
  };
}

/**
 * Silently seeds acknowledgment baselines on legacy v2 saves that predate the unified
 * celebration & progressive star-map system, guaranteeing ZERO historical popup replay
 * on upgrade while keeping all unclaimed rewards peacefully claimable in Honors Hall.
 */
export function seedAcknowledgementBaseline(save: MuseumSaveData): MuseumSaveData {
  const needsSeed =
    save.acknowledgedAchievementIds === undefined ||
    save.acknowledgedBondIds === undefined ||
    save.acknowledgedLevel === undefined ||
    save.seenStarIds === undefined ||
    save.seenLitBondIds === undefined;

  if (!needsSeed) return save;

  const level = computeCuratorLevel(save.xp).current.level;
  const unlockedBonds = Array.from(getUnlockedBondIds(save.ownedCounts));
  const metrics = getAchievementMetrics(save, level, unlockedBonds.length);
  const completedAchievements = MUSEUM_ACHIEVEMENTS.filter(
    (a) => a.getValue(metrics) >= a.target,
  ).map((a) => a.id);
  const ownedIds = Object.keys(save.ownedCounts).filter(
    (id) => Object.hasOwn(CHARACTER_MAP, id) && save.ownedCounts[id] > 0,
  );

  return {
    ...save,
    acknowledgedAchievementIds: save.acknowledgedAchievementIds ?? completedAchievements,
    acknowledgedBondIds: save.acknowledgedBondIds ?? unlockedBonds,
    acknowledgedLevel: save.acknowledgedLevel ?? level,
    seenStarIds: save.seenStarIds ?? ownedIds,
    seenLitBondIds: save.seenLitBondIds ?? unlockedBonds,
  };
}

export function createInitialSave(): MuseumSaveData {
  const starterOwned = ['CHAR-005', 'CHAR-013', 'CHAR-016', 'CHAR-017'];
  const base: MuseumSaveData = {
    version: 2,
    coins: 750,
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
    rotatingShelfIds: [
      'region-east-asia',
      'craft-holo-prism',
      'craft-gilded-atelier',
      'spec-anomaly-404',
    ],
    claimedLevelRewards: [1],
    claimedBondIds: [],
    claimedAchievementIds: [],
    acknowledgedAchievementIds: ['ach-first-bond'],
    acknowledgedBondIds: ['bond-athens-golden'],
    acknowledgedLevel: 2,
    seenStarIds: starterOwned,
    seenLitBondIds: ['bond-athens-golden'],
  };
  return base;
}

export function normalizeOwnedCounts(save: MuseumSaveData): MuseumSaveData {
  if (!Object.values(save.ownedCounts).some((count) => count > 1)) return save;
  const ownedCounts = Object.fromEntries(
    Object.entries(save.ownedCounts).map(([id, count]) => [id, Math.min(1, count)]),
  );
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

export function parseSave(raw: string, recoverInvalidFields = false): MuseumSaveData | null {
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
    validate: (value: unknown) => boolean,
  ): MuseumSaveData[K] => {
    const value = fields[key];
    if (value === undefined) return defaults[key];
    if (validate(value)) return value as MuseumSaveData[K];
    invalid = true;
    return defaults[key];
  };
  const readOptional = <K extends keyof MuseumSaveData>(
    key: K,
    validate: (value: unknown) => boolean,
  ): MuseumSaveData[K] | undefined => {
    const value = fields[key];
    if (value === undefined) return undefined;
    if (validate(value)) return value as MuseumSaveData[K];
    invalid = true;
    return undefined;
  };
  const counts = (value: unknown) => isRecord(value) && Object.values(value).every(isCount);
  const strings = (value: unknown) => Array.isArray(value) && value.every(isString);
  const packIds = (value: unknown) =>
    Array.isArray(value) && value.every((id) => isString(id) && Object.hasOwn(PACK_MAP, id));
  const finishes = (value: unknown) =>
    isRecord(value) &&
    Object.values(value).every(
      (list) => Array.isArray(list) && list.every((finish) => FINISH_ORDER.includes(finish)),
    );

  const save: MuseumSaveData = {
    version: 2,
    coins: read('coins', isCount),
    xp: read('xp', isCount),
    packsOpened: read('packsOpened', isCount),
    ownedCounts: read('ownedCounts', counts),
    ownedFinishes: read('ownedFinishes', finishes),
    packInventory: read(
      'packInventory',
      (value) =>
        isRecord(value) &&
        Object.entries(value).every(([id, count]) => Object.hasOwn(PACK_MAP, id) && isCount(count)),
    ),
    openedPackIds: read('openedPackIds', strings),
    rotatingShelfIds: read('rotatingShelfIds', packIds),
    claimedLevelRewards: read(
      'claimedLevelRewards',
      (value) => Array.isArray(value) && value.every(isCount),
    ),
    claimedBondIds: read('claimedBondIds', strings),
    claimedAchievementIds: read('claimedAchievementIds', strings),
    acknowledgedAchievementIds: readOptional('acknowledgedAchievementIds', strings),
    acknowledgedBondIds: readOptional('acknowledgedBondIds', strings),
    acknowledgedLevel: readOptional('acknowledgedLevel', isCount),
    seenStarIds: readOptional('seenStarIds', strings),
    seenLitBondIds: readOptional('seenLitBondIds', strings),
    equippedTitle: readOptional('equippedTitle', isString),
  };
  if (invalid && !recoverInvalidFields) return null;
  return seedAcknowledgementBaseline(normalizeOwnedCounts(save));
}
