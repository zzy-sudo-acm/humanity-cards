import type { CharacterCardDefinition } from '../../data/charactersSchema';

export type StandardTierRarity = 'SR' | 'R' | 'N';
export type StandardDomain = 'math' | 'science' | 'arts' | 'history';

/**
 * Reusable visual motif presets for SR / R / N cards.
 * - The 4 base domain presets work automatically for ANY future character with zero config.
 * - Optional discipline sub-presets (e.g. pi-astrolabe / calligraphy-seal / travel-contours)
 *   can be assigned in 1 line of data whenever a batch of figures shares an iconic cultural theme.
 */
export type StandardMotifPreset =
  | 'math-draft'
  | 'science-instrument'
  | 'arts-scroll'
  | 'history-archive'
  | 'pi-astrolabe'
  | 'calligraphy-seal'
  | 'travel-contours';

export interface StandardDomainVisual {
  domain: StandardDomain;
  label: string;
  shortLabel: string;
  english: string;
  glyph: string;
  sealDefault: string;
  defaultMotif: StandardMotifPreset;
  /** Subtle cool jewel tint harmonizing with SR brushed silver-amethyst */
  srAccent: string;
  srSoft: string;
  /** Clean enamel tint harmonizing with R cerulean-slate collection frame */
  rAccent: string;
  rSoft: string;
  /** Subdued archival ink tint harmonizing with N museum catalog cotton paper */
  nInk: string;
  nSeal: string;
}

export interface StandardCardConfig {
  motifPreset?: StandardMotifPreset;
  /** Short museum catalog line on back dossier header (optional; auto-generated if omitted) */
  archiveStamp?: string;
  /** 1-2 character seal glyph stamped discreetly on ornamental frame (optional; defaults per domain) */
  sealGlyph?: string;
  /** Optional concise engraved inscription above bottom nameplate */
  engravedNote?: string;
}

export const STANDARD_DOMAIN_VISUALS: Record<StandardDomain, StandardDomainVisual> = {
  math: {
    domain: 'math',
    label: '数学殿堂',
    shortLabel: '数学',
    english: 'MATHEMATICS',
    glyph: 'π',
    sealDefault: '算',
    defaultMotif: 'math-draft',
    srAccent: '#b9b4f5',
    srSoft: '#dde3ff',
    rAccent: '#4888b8',
    rSoft: '#c5e2f5',
    nInk: '#4d5b66',
    nSeal: '#5d6b75',
  },
  science: {
    domain: 'science',
    label: '科学革命',
    shortLabel: '科学',
    english: 'NATURAL SCIENCE',
    glyph: '◎',
    sealDefault: '格',
    defaultMotif: 'science-instrument',
    srAccent: '#9fd7ea',
    srSoft: '#dcf4fc',
    rAccent: '#368a91',
    rSoft: '#bfe8e8',
    nInk: '#485e58',
    nSeal: '#526b64',
  },
  arts: {
    domain: 'arts',
    label: '文学艺术',
    shortLabel: '文艺',
    english: 'LITERATURE & ARTS',
    glyph: '❦',
    sealDefault: '艺',
    defaultMotif: 'arts-scroll',
    srAccent: '#d7b2eb',
    srSoft: '#f2e4fc',
    rAccent: '#4e799e',
    rSoft: '#c9dff0',
    nInk: '#6b5349',
    nSeal: '#8c5346',
  },
  history: {
    domain: 'history',
    label: '历史思想',
    shortLabel: '史志',
    english: 'HISTORY & CHRONICLE',
    glyph: '◈',
    sealDefault: '志',
    defaultMotif: 'history-archive',
    srAccent: '#cbb6e6',
    srSoft: '#ebe3f7',
    rAccent: '#4f7a8f',
    rSoft: '#cadfe8',
    nInk: '#635642',
    nSeal: '#8a593d',
  },
};

/**
 * Optional lightweight per-character hints for SR / R / N cards.
 * Adding 100 future low-tier figures does NOT require adding entries here —
 * any character omitted from this map automatically renders with full domain styling!
 */
export const STANDARD_CARD_CONFIGS: Record<string, StandardCardConfig> = {
  // SR Benchmark Template: Zu Chongzhi (祖冲之)
  'CHAR-056': {
    motifPreset: 'pi-astrolabe',
    archiveStamp: 'SOUTHERN DYNASTIES · MILÜ 355/113',
    sealGlyph: '算',
    engravedNote: '3.1415926 < π < 3.1415927 · 大明历',
  },
  // R Benchmark Template: Wang Xizhi (王羲之)
  'CHAR-057': {
    motifPreset: 'calligraphy-seal',
    archiveStamp: 'EASTERN JIN · LANTING 353 CE',
    sealGlyph: '墨',
    engravedNote: '永和九年 · 兰亭修禊 · 天下第一行书',
  },
  // N Benchmark Template: Xu Xiake (徐霞客)
  'CHAR-058': {
    motifPreset: 'travel-contours',
    archiveStamp: 'MING ARCHIVE · FIELD GEOGRAPHY',
    sealGlyph: '游',
    engravedNote: '万历癸丑启程 · 踏勘十六省山川水系',
  },
};

export function isStandardTierRarity(
  rarity: CharacterCardDefinition['rarity']
): rarity is StandardTierRarity {
  return rarity === 'SR' || rarity === 'R' || rarity === 'N';
}

export function resolveStandardDomain(character: CharacterCardDefinition): StandardDomain {
  if (
    character.domain === 'math' ||
    character.domain === 'science' ||
    character.domain === 'arts' ||
    character.domain === 'history'
  ) {
    return character.domain;
  }
  return 'history';
}

export function getStandardCardConfig(character: CharacterCardDefinition): StandardCardConfig {
  return STANDARD_CARD_CONFIGS[character.id] ?? {};
}

export interface StandardThumbnailStyle {
  frameBackground: string;
  innerBorder: string;
  badgeBg: string;
  badgeText: string;
  /** Archival light paper footer for N cards so catalog identity carries into grids & trays */
  isArchivalPaper: boolean;
}

/**
 * Shared miniature thumbnail visual tokens for CollectionVaultView & DrawStageView results tray,
 * keeping SR / R / N clearly distinct from SSR / UR even at grid thumbnail scale.
 */
export function getStandardThumbnailStyle(rarity: StandardTierRarity): StandardThumbnailStyle {
  if (rarity === 'SR') {
    return {
      frameBackground:
        'linear-gradient(132deg, #4f3a75 0%, #b7a4db 26%, #ebe8f5 48%, #775ea8 72%, #c9c2dc 90%, #3d2c5e 100%)',
      innerBorder: 'rgba(218, 206, 245, 0.42)',
      badgeBg: 'linear-gradient(135deg, #4b3178, #7b5bb5)',
      badgeText: '#f5f0ff',
      isArchivalPaper: false,
    };
  }
  if (rarity === 'R') {
    return {
      frameBackground:
        'linear-gradient(135deg, #275878 0%, #6ea6c9 35%, #b8d8eb 54%, #356d91 78%, #214a66 100%)',
      innerBorder: 'rgba(182, 218, 240, 0.36)',
      badgeBg: 'linear-gradient(135deg, #1f5473, #3c7ea6)',
      badgeText: '#eef8ff',
      isArchivalPaper: false,
    };
  }
  return {
    frameBackground:
      'linear-gradient(145deg, #d8ceba 0%, #ede6d6 45%, #cbc0a9 100%)',
    innerBorder: 'rgba(116, 102, 82, 0.45)',
    badgeBg: '#5e5547',
    badgeText: '#f7f2e6',
    isArchivalPaper: true,
  };
}
