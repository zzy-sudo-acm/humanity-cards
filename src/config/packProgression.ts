import type {
  CardFinish,
  LevelMilestoneReward,
  PackAchievementDefinition,
  Rarity,
} from '../types/game';

/**
 * Config-driven Collector Level Curve, Rotating Market Shelf Rules & Pack Achievements.
 * Designed to be generous and frictionless — NO forced timers or paywalls!
 */

export const MARKET_SHELF_CONFIG = {
  /** Number of rotating slots displayed simultaneously on the Curated Market Shelf */
  slotCount: 4,
  /** Starting free refreshes (replenishes automatically as you open packs — no waiting!) */
  startingFreeRefreshes: 5,
  /** Cap on stored free refreshes */
  maxFreeRefreshes: 8,
  /** Opening every N packs automatically grants +1 free shelf refresh */
  packsPerFreeRefresh: 2,
  /** Tiny instant credit cost when out of free refreshes (always affordable via free grant) */
  paidRefreshCost: 30,
  /** Probability per shelf refresh that slot 4 becomes an Ultra-Rare Mystery Pack */
  mysterySpawnChance: 0.085,
  /** Probability per shelf refresh that slot 4 becomes the Mythic Singularity Pack */
  singularitySpawnChance: 0.022,
  /** Chance of a random promotional discount (15%–30% off) on a rotating slot */
  discountChance: 0.35,
  /** Post-pack bonus drop directly into player Pack Inventory! */
  postPackMysteryDropChance: 0.024,
  postPackSingularityDropChance: 0.004,
};

export const COLLECTOR_EXP_CONFIG = {
  perPackOpened: 25,
  perNewPackDiscovered: 45,
  perNewCardByRarity: {
    N: 20,
    R: 35,
    SR: 60,
    SSR: 110,
    UR: 180,
    EX: 240,
  } as Record<Rarity, number>,
  perNewFinish: {
    standard: 5,
    holo: 25,
    gilded: 60,
    anomaly: 120,
  } as Record<CardFinish, number>,
  perBondUnlocked: 150,
};

/** Smooth progressive XP threshold to reach the NEXT level from current level */
export function expRequiredForLevel(level: number): number {
  return Math.round(120 + (level - 1) * 85 + Math.pow(Math.max(0, level - 1), 1.35) * 18);
}

export function computeCollectorLevel(totalExp: number): {
  level: number;
  currentLevelExp: number;
  nextLevelExp: number;
  progress: number;
} {
  let level = 1;
  let remaining = Math.max(0, Math.floor(totalExp));
  while (level < 99) {
    const need = expRequiredForLevel(level);
    if (remaining < need) {
      return {
        level,
        currentLevelExp: remaining,
        nextLevelExp: need,
        progress: Math.min(1, remaining / need),
      };
    }
    remaining -= need;
    level += 1;
  }
  return { level: 99, currentLevelExp: 0, nextLevelExp: 1, progress: 1 };
}

export const LEVEL_MILESTONES: LevelMilestoneReward[] = [
  {
    level: 2,
    credits: 200,
    shards: 50,
    packId: 'level-bronze-curio',
    packQty: 1,
    note: '初次晋升：赠青铜启封包 ×1',
  },
  {
    level: 3,
    credits: 260,
    shards: 80,
    packId: 'craft-holo-prism',
    packQty: 1,
    note: '全息工艺体验：赠棱镜全息工艺包 ×1',
  },
  {
    level: 4,
    credits: 300,
    shards: 100,
    packId: 'level-bronze-curio',
    packQty: 1,
    note: '馆藏扩充：赠青铜启封包 ×1',
  },
  {
    level: 5,
    title: '星银编目馆长',
    credits: 360,
    shards: 140,
    packId: 'level-silver-astrolabe',
    packQty: 1,
    note: '解锁专属6张星银星盘包 ×1',
  },
  {
    level: 7,
    credits: 400,
    shards: 160,
    packId: 'omni-deluxe',
    packQty: 1,
    note: '十连畅快拆：赠馆藏典籍大匣包(10张) ×1',
  },
  {
    level: 9,
    credits: 450,
    shards: 180,
    packId: 'craft-gilded-atelier',
    packQty: 1,
    note: '重工礼遇：赠24K鎏金重工包 ×1',
  },
  {
    level: 10,
    credits: 500,
    shards: 220,
    packId: 'level-silver-astrolabe',
    packQty: 1,
    note: '十级里程碑：赠星银星盘包 ×1',
  },
  {
    level: 12,
    title: '群星皇冠典藏家',
    credits: 600,
    shards: 260,
    packId: 'level-gold-sovereign',
    packQty: 1,
    note: '必出 UR/EX！赠群星皇冠包(7张) ×1',
  },
  {
    level: 15,
    title: '全息编年史守护者',
    credits: 700,
    shards: 320,
    packId: 'level-prism-chronicle',
    packQty: 1,
    note: '全员闪卡！赠全息编年史大包(8张) ×1',
  },
  {
    level: 18,
    credits: 800,
    shards: 360,
    packId: 'mystery-uncatalogued',
    packQty: 1,
    note: '地下室秘匣：赠未编目黑盒神秘包 ×1',
  },
  {
    level: 20,
    credits: 900,
    shards: 420,
    packId: 'level-gold-sovereign',
    packQty: 1,
    note: '二十级加冕：赠群星皇冠包(7张) ×1',
  },
  {
    level: 25,
    title: '文明奇点见证人',
    credits: 1200,
    shards: 550,
    packId: 'level-prism-chronicle',
    packQty: 1,
    note: '传奇里程碑：赠全息编年史大包(8张) ×1',
  },
  {
    level: 30,
    title: '人类群星首席大馆长',
    credits: 1800,
    shards: 800,
    packId: 'mystery-singularity',
    packQty: 1,
    note: '终极加冕：赠神话级「奇点·人类群星终焉匣」×1！',
  },
];

export const PACK_ACHIEVEMENTS: PackAchievementDefinition[] = [
  {
    id: 'pach-ten-packs',
    name: '拆封狂热初体验',
    englishName: 'FOIL TEAR INITIATE',
    description: '累计开启 10 个任意卡包，掌握了听声辨闪的直觉。',
    clue: '累计拆封 10 个卡包。',
    isSecret: false,
    rewardPackId: 'omni-deluxe',
    rewardPackQty: 1,
    rewardCredits: 220,
    rewardShards: 100,
    condition: { type: 'packs_opened', count: 10 },
  },
  {
    id: 'pach-pack-explorer',
    name: '卡包鉴赏家',
    englishName: 'PACK CONNOISSEUR',
    description: '在「卡包图鉴」中点亮并开启过至少 6 种不同规格或主题的卡包。',
    clue: '探索不同货架，开启至少 6 种不同卡包。',
    isSecret: false,
    rewardPackId: 'mystery-uncatalogued',
    rewardPackQty: 1,
    rewardCredits: 320,
    rewardShards: 150,
    rewardTitle: '百包博物鉴赏家',
    condition: { type: 'unique_packs_opened', count: 6 },
  },
  {
    id: 'pach-solvay-echo',
    name: '布鲁塞尔的回响',
    englishName: 'ECHOES OF BRUSSELS',
    description: '达成「上帝不掷骰子」或「数学的边界」任意一组硬核数理羁绊。',
    clue: '集齐量子物理或形式逻辑的任意一组标志性三人羁绊。',
    isSecret: false,
    rewardPackId: 'ach-solvay-folio',
    rewardPackQty: 1,
    rewardCredits: 350,
    rewardShards: 160,
    condition: {
      type: 'bond_specific',
      bondIds: ['bond-god-dice', 'bond-math-boundary'],
      mode: 'any',
    },
  },
  {
    id: 'pach-relic-scholar',
    name: '失落遗物考古学家',
    englishName: 'KEEPER OF LOST RELICS',
    description: '在「文明遗物」展厅累计收录至少 18 件传世遗物。',
    clue: '在文明遗物展厅收集至少 18 件藏品。',
    isSecret: false,
    rewardPackId: 'ach-relic-vault',
    rewardPackQty: 1,
    rewardCredits: 380,
    rewardShards: 180,
    condition: { type: 'series_owned', series: 'relics', count: 18 },
  },
  {
    id: 'pach-holo-artisan',
    name: '棱镜工艺大师',
    englishName: 'PRISMATIC ARTISAN',
    description: '拥有至少 20 张不同卡牌的「全息版」工艺，熟悉每一缕衍射光栅。',
    clue: '秘密条件：收集足够多的全息闪耀藏品。',
    isSecret: true,
    rewardPackId: 'ach-relic-vault',
    rewardPackQty: 1,
    rewardCredits: 400,
    rewardShards: 220,
    rewardTitle: '光栅工艺鉴定师',
    condition: { type: 'finish_owned', finish: 'holo', count: 20 },
  },
  {
    id: 'pach-bond-weaver',
    name: '群星羁绊编织者',
    englishName: 'WEAVER OF CONSTELLATIONS',
    description: '累计激活至少 5 组隐藏历史或恶搞羁绊。',
    clue: '秘密条件：让多条跨越世纪的历史红线彼此相连。',
    isSecret: true,
    rewardPackId: 'ach-solvay-folio',
    rewardPackQty: 1,
    rewardCredits: 450,
    rewardShards: 240,
    condition: { type: 'bonds_unlocked', count: 5 },
  },
  {
    id: 'pach-404-breach',
    name: '404 收容突破',
    englishName: 'SECTOR 404 BREACHED',
    description: '亲历过「时空裂缝」或「档案泄露」异常事件，或解锁「群聊的终焉」羁绊。',
    clue: '秘密条件：当档案室第404区发生泄露或时空坍缩之时……',
    isSecret: true,
    rewardPackId: 'ach-404-breach',
    rewardPackQty: 1,
    rewardCredits: 480,
    rewardShards: 260,
    rewardTitle: '404 事故现场目击者',
    condition: {
      type: 'events_triggered',
      events: ['spacetime_rift', 'archive_leak'],
      count: 1,
    },
  },
  {
    id: 'pach-grand-archivist',
    name: '百卷奇点收藏家',
    englishName: 'GRAND SINGULARITY CURATOR',
    description: '图鉴收录达到 120 张不同文明藏品，获赠传说级神话卡包！',
    clue: '秘密条件：将人类文明三分之二以上的群星纳入藏馆。',
    isSecret: true,
    rewardPackId: 'mystery-singularity',
    rewardPackQty: 1,
    rewardCredits: 888,
    rewardShards: 444,
    rewardTitle: '奇点档案馆荣誉顾问',
    condition: { type: 'unique_cards_owned', count: 120 },
  },
];
