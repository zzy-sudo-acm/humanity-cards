export type CardSeries =
  | 'math'
  | 'science'
  | 'arts'
  | 'history'
  | 'relics'
  | 'moments'
  | 'anomaly';

export type Rarity = 'N' | 'R' | 'SR' | 'SSR' | 'UR' | 'EX';

export type CardFinish = 'standard' | 'holo' | 'gilded' | 'anomaly';

/** Config-driven pack IDs (string to allow unlimited future packs via config only) */
export type PackId = string;

export type PackShelfCategory =
  | 'permanent'
  | 'rotating'
  | 'level'
  | 'achievement'
  | 'mystery';

export type PackTier = 'standard' | 'compact' | 'deluxe' | 'curated' | 'prestige' | 'limited' | 'mythic';

export type PackMaterialStyle =
  | 'foil-obsidian'
  | 'kraft-vellum'
  | 'velvet-box'
  | 'brushed-gold'
  | 'prismatic-holo'
  | 'static-bag-404'
  | 'marble-stone'
  | 'singularity-void';

export type PackOpeningStyle =
  | 'standard-gold'
  | 'prismatic-wave'
  | 'gilded-flare'
  | 'ancient-seal'
  | 'anomaly-breach'
  | 'singularity-collapse';

export type SpecialEventType =
  | 'god_pack'
  | 'spacetime_rift'
  | 'printing_error'
  | 'historical_echo'
  | 'archive_leak'
  | 'signed_edition'
  | 'mystery_pack';

/** Declarative rule set allowing new packs to be authored purely via config */
export interface PackPoolRule {
  /** Base weighting by card series */
  seriesWeights: Partial<Record<CardSeries, number>>;
  /** Boost cards whose region contains any of these substrings */
  regionKeywords?: string[];
  regionBoost?: number;
  /** Boost cards whose tags/era/lore match any of these keywords */
  tagKeywords?: string[];
  tagBoost?: number;
  /** Boost cards belonging to broad historical epoch */
  eraEpoch?: 'ancient' | 'early-modern' | 'modern';
  eraBoost?: number;
  /** Optional custom rarity rate override for this pack */
  rarityRateOverride?: Partial<Record<Rarity, number>>;
  /** Optional custom finish rate override for this pack */
  finishRateOverride?: Partial<Record<CardFinish, number>>;
  /** Guaranteed slots applied to the end of the pack */
  guaranteedSlots?: {
    count: number;
    minRarity?: Rarity;
    exactRarity?: Rarity;
    minFinish?: CardFinish;
    forceSigned?: boolean;
    forceMisprint?: boolean;
  }[];
  /** Multiplier on random special event probabilities */
  eventRateMultiplier?: number;
  /** Biased event favored by this pack */
  favoredEvent?: SpecialEventType;
  /** If true, acts as a mystery pack resolving a hidden theme */
  isMysteryWrapper?: boolean;
}

export interface PackDefinition {
  id: PackId;
  catalogOrder: number;
  name: string;
  englishName: string;
  tagline: string;
  description: string;
  obtainHint: string;
  shelfCategory: PackShelfCategory;
  tier: PackTier;
  /** Credits cost on shelf (0 for reward-only packs) */
  cost: number;
  /** Optional shard cost for direct forging */
  shardCost?: number;
  cardsPerPack: number;
  /** Rotating market shelf weighting & stock (for rotating & mystery packs) */
  shelfWeight?: number;
  shelfMaxStock?: number;
  /** Whether pack is kept secret silhouette in Pack Codex until discovered */
  secretInCodex?: boolean;
  poolRule: PackPoolRule;
  visual: {
    material: PackMaterialStyle;
    openingStyle: PackOpeningStyle;
    foilPrimary: string;
    foilSecondary: string;
    foilHighlight: string;
    accentColor: string;
    badgeText: string;
    tierLabel: string;
    serialCode: string;
    emblem:
      | 'compass'
      | 'polyhedron'
      | 'prism'
      | 'quill'
      | 'stele'
      | 'glitch'
      | 'mystery'
      | 'crown'
      | 'scroll-seal'
      | 'globe-east'
      | 'laurel'
      | 'rocket'
      | 'singularity'
      | 'gold-bar';
    pattern:
      | 'meridian'
      | 'blueprint'
      | 'orbital'
      | 'damask'
      | 'meander'
      | 'redacted'
      | 'vault'
      | 'lattice-east'
      | 'marble-flute'
      | 'prism-rays'
      | 'singularity-rings';
  };
}
