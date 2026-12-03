import type { CardFinish, Rarity, SpecialEventType } from '../types/game';

/**
 * Centralized probability & economy configuration for HUMANITY — 人类群星闪耀时.
 * Edit these values directly to tune drop rates, craft rates, shard economy, and special events.
 */

export const RARITY_ORDER: Rarity[] = ['N', 'R', 'SR', 'SSR', 'UR', 'EX'];

export const FINISH_ORDER: CardFinish[] = ['standard', 'holo', 'gilded', 'anomaly'];

/** Base rarity drop rates (sum = 100%) */
export const RARITY_RATES: Record<Rarity, number> = {
  N: 0.50,
  R: 0.30,
  SR: 0.15,
  SSR: 0.04,
  UR: 0.009,
  EX: 0.001,
};

/** Card finish drop rates, independent of base rarity (sum = 100%) */
export const FINISH_RATES: Record<CardFinish, number> = {
  standard: 0.75,
  holo: 0.20,
  gilded: 0.045,
  anomaly: 0.005,
};

/** Special pack-level random event probabilities (checked once per pack open) */
export const SPECIAL_EVENT_RATES: Record<SpecialEventType, number> = {
  god_pack: 0.006,         // 0.6% - Full pack of SSR/UR/EX
  spacetime_rift: 0.012,   // 1.2% - Dimensional fracture yielding EX or Anomaly finish
  printing_error: 0.025,   // 2.5% - Authentic collectible CMYK misprint
  historical_echo: 0.040,  // 4.0% - Pulls historically bonded cards together
  archive_leak: 0.032,     // 3.2% - Anomaly character breaches into any pack
  signed_edition: 0.028,   // 2.8% - Virtual facsimile signed edition
  mystery_pack: 0.018,     // 1.8% - Random surprise upgrade / mystery bonus (or chosen directly)
};

/** Soft protection thresholds so players always experience satisfying milestones */
export const PITY_CONFIG = {
  /** Guaranteed at least one SR+ in slot 5 of every pack (preserves high-end rates, improves floor feel) */
  guaranteedMinSlotRarity: 'R' as Rarity,
  /** Every N packs without SSR+, boost last slot to SSR+ */
  softPitySSRPacks: 8,
  /** Every N packs without UR+, boost last slot to UR+ */
  softPityURPacks: 30,
};

/** Economy balance: generous free currency & rewarding shard recycling */
export const ECONOMY_CONFIG = {
  startingCredits: 2400,
  startingShards: 120,
  /** Free museum stipend when player wants more credits (no paywall, no lockout) */
  grantAmount: 1000,
  grantThreshold: 400,

  /** First-time discovery Starlight Credits reward by rarity */
  firstDiscoveryCredits: {
    N: 20,
    R: 35,
    SR: 65,
    SSR: 140,
    UR: 300,
    EX: 500,
  } as Record<Rarity, number>,

  /** Base Civilization Shards earned when pulling a duplicate card */
  duplicateShardsByRarity: {
    N: 10,
    R: 22,
    SR: 55,
    SSR: 160,
    UR: 420,
    EX: 800,
  } as Record<Rarity, number>,

  /** Finish multiplier applied to duplicate shard conversion */
  duplicateFinishMultiplier: {
    standard: 1,
    holo: 1.8,
    gilded: 3.5,
    anomaly: 6,
  } as Record<CardFinish, number>,

  /** Shard cost to redeem a missing base card (Standard finish) */
  redeemCostByRarity: {
    N: 35,
    R: 80,
    SR: 200,
    SSR: 520,
    UR: 1200,
    EX: 2200,
  } as Record<Rarity, number>,

  /**
   * Shard cost to upgrade a card's craft finish.
   * Note: 'anomaly' finish is intentionally NOT craftable with shards —
   * it keeps an independent acquisition path via packs, Spacetime Rift, or secret bonds!
   */
  upgradeFinishCost: {
    holo: {
      N: 60,
      R: 110,
      SR: 210,
      SSR: 420,
      UR: 760,
      EX: 1200,
    } as Record<Rarity, number>,
    gilded: {
      N: 160,
      R: 280,
      SR: 480,
      SSR: 920,
      UR: 1600,
      EX: 2400,
    } as Record<Rarity, number>,
  },

  /** Vault Forged Pack (bought with shards — guarantees SSR+ & elevated finish rates) */
  forgedVaultPackShardCost: 380,
};

export const RARITY_META: Record<
  Rarity,
  {
    label: string;
    cnLabel: string;
    color: string;
    glow: string;
    border: string;
    bgBadge: string;
    stars: number;
  }
> = {
  N: {
    label: 'N',
    cnLabel: '寻常档',
    color: '#a8a296',
    glow: 'rgba(168, 162, 150, 0.22)',
    border: '#6f6a60',
    bgBadge: 'rgba(120, 114, 102, 0.25)',
    stars: 1,
  },
  R: {
    label: 'R',
    cnLabel: '典藏档',
    color: '#6ca0b8',
    glow: 'rgba(108, 160, 184, 0.35)',
    border: '#4d7c92',
    bgBadge: 'rgba(67, 118, 144, 0.26)',
    stars: 2,
  },
  SR: {
    label: 'SR',
    cnLabel: '珍稀档',
    color: '#b48ee0',
    glow: 'rgba(180, 142, 224, 0.42)',
    border: '#8960ba',
    bgBadge: 'rgba(128, 86, 178, 0.26)',
    stars: 3,
  },
  SSR: {
    label: 'SSR',
    cnLabel: '辉光档',
    color: '#e5bc69',
    glow: 'rgba(229, 188, 105, 0.58)',
    border: '#c99b3d',
    bgBadge: 'rgba(201, 155, 61, 0.28)',
    stars: 4,
  },
  UR: {
    label: 'UR',
    cnLabel: '群星档',
    color: '#ffdf9e',
    glow: 'rgba(255, 206, 112, 0.78)',
    border: '#f0b84b',
    bgBadge: 'rgba(240, 168, 56, 0.30)',
    stars: 5,
  },
  EX: {
    label: 'EX',
    cnLabel: '异常档',
    color: '#5cf2d6',
    glow: 'rgba(92, 242, 214, 0.72)',
    border: '#e8487a',
    bgBadge: 'rgba(232, 72, 122, 0.28)',
    stars: 6,
  },
};

export const FINISH_META: Record<
  CardFinish,
  {
    name: string;
    englishName: string;
    shortTag: string;
    color: string;
    description: string;
  }
> = {
  standard: {
    name: '普通版',
    englishName: 'Archival Matte',
    shortTag: 'STD',
    color: '#b7ae9c',
    description: '博物馆棉质无酸卡纸工艺，温润哑光与细腻压纹。',
  },
  holo: {
    name: '全息版',
    englishName: 'Prismatic Holo',
    shortTag: 'HOLO',
    color: '#7cd8e6',
    description: '微米级星盘衍射光栅涂层，随倾角折射细腻光谱。',
  },
  gilded: {
    name: '鎏金版',
    englishName: '24K Gilded Foil',
    shortTag: 'GOLD',
    color: '#e7bd62',
    description: '拉丝赤金烫印边框与浮雕金属光泽，典藏级重工质感。',
  },
  anomaly: {
    name: '异象版',
    englishName: 'Quantum Anomaly',
    shortTag: 'ANOM',
    color: '#5df5d8',
    description: '无法通过碎片锻造的观测异常体——虹彩油膜、色散裂隙与坐标错位。',
  },
};

export const SPECIAL_EVENT_META: Record<
  SpecialEventType,
  {
    name: string;
    englishName: string;
    accent: string;
    bannerText: string;
    description: string;
  }
> = {
  god_pack: {
    name: '群星璀璨',
    englishName: 'GOD PACK',
    accent: '#f0c467',
    bannerText: '星穹共振 · 整包全员 SSR 及以上珍藏！',
    description: '极低概率触发的终极卡包奇迹，包内全部5张卡皆为辉光、群星或异常稀有度。',
  },
  spacetime_rift: {
    name: '时空裂缝',
    englishName: 'SPACETIME RIFT',
    accent: '#5df5d8',
    bannerText: '观测坐标坍缩 · 异象维度卡牌突破封锁！',
    description: '历史长河发生短暂坍缩，必定涌现 EX 异常档案或罕见的「异象版」工艺卡牌。',
  },
  printing_error: {
    name: '印刷事故',
    englishName: 'PRINTING ANOMALY',
    accent: '#e05b4d',
    bannerText: '印厂质检警报 · 检出珍稀四色套印错版卡！',
    description: '本包混入一张未裁切校色标、CMYK套版微偏的珍稀错版收藏卡。',
  },
  historical_echo: {
    name: '历史回响',
    englishName: 'HISTORICAL ECHO',
    accent: '#c9a45c',
    bannerText: '跨越世纪的共鸣 · 历史羁绊人物同包现身！',
    description: '命运的红线发生共振，同包内出现多张属于同一段历史羁绊的关联卡牌。',
  },
  archive_leak: {
    name: '档案泄露',
    englishName: 'ARCHIVE LEAK',
    accent: '#f2577b',
    bannerText: '机密封条破损 · 异常档案角色闯入常规卡池！',
    description: '档案馆第404区发生泄露，一名异常档案角色擅自替换了常规卡位。',
  },
  signed_edition: {
    name: '签名典藏',
    englishName: 'FACSIMILE SIGNED',
    accent: '#e8c474',
    bannerText: '烫金落款降临 · 附带「虚拟仿制签名」典藏徽记！',
    description: '一张卡牌获得烫金书法体「虚拟仿制签名」印记（馆藏纪念仿制，非真实手迹）。',
  },
  mystery_pack: {
    name: '神秘卡包',
    englishName: 'UNCATALOGUED VAULT',
    accent: '#9d8df2',
    bannerText: '未编目黑盒解封 · 隐藏卡池与高工艺率已激活！',
    description: '未知主题的秘密封存包，拆封瞬间揭示隐藏主题并提升全息/鎏金出率。',
  },
};

export const SERIES_META: Record<
  import('../types/game').CardSeries,
  {
    name: string;
    englishName: string;
    shortName: string;
    color: string;
    targetCount: number;
    description: string;
  }
> = {
  math: {
    name: '数学殿堂',
    englishName: 'HALL OF MATHEMATICS',
    shortName: '数学',
    color: '#5d93c4',
    targetCount: 25,
    description: '从几何公理到不可判定性，以纯粹理性构建宇宙秩序的先驱者。',
  },
  science: {
    name: '科学革命',
    englishName: 'SCIENTIFIC REVOLUTION',
    shortName: '科学',
    color: '#4ea394',
    targetCount: 30,
    description: '观测星辰、解剖自然与撕裂原子，改写人类认知边界的探险家。',
  },
  arts: {
    name: '文学与艺术',
    englishName: 'LITERATURE & ARTS',
    shortName: '文艺',
    color: '#c46c7a',
    targetCount: 25,
    description: '用笔墨、音符与凿痕对抗时间消逝的审美建筑师。',
  },
  history: {
    name: '历史与思想',
    englishName: 'HISTORY & THOUGHT',
    shortName: '史思',
    color: '#c99c52',
    targetCount: 30,
    description: '在城邦辩论、帝国兴衰与哲学沉思间塑造人类共同记忆的人物。',
  },
  relics: {
    name: '文明遗物',
    englishName: 'CIVILIZATION RELICS',
    shortName: '遗物',
    color: '#b87d4b',
    targetCount: 35,
    description: '沉默却不朽的器物、手稿与石碑，凝固着消逝时代的工艺灵魂。',
  },
  moments: {
    name: '历史瞬间',
    englishName: 'MOMENTS IN TIME',
    shortName: '瞬间',
    color: '#9b7ec9',
    targetCount: 20,
    description: '历史轨道突然偏转的一刹那——群星真正闪耀的决定性时刻。',
  },
  anomaly: {
    name: '异常档案',
    englishName: 'ANOMALY ARCHIVES',
    shortName: '异常',
    color: '#4de6c8',
    targetCount: 15,
    description: '编目编号 404 的神秘观测区：收录原创荒诞人格、互联网彩蛋及自定义好友档案。',
  },
};
