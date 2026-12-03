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

export type ArtMotif =
  | 'astrolabe'
  | 'polyhedron'
  | 'compass-rose'
  | 'infinity-spiral'
  | 'turing-tape'
  | 'calculus-curve'
  | 'prime-lattice'
  | 'prism-optics'
  | 'atom-orbital'
  | 'double-helix'
  | 'spacetime-grid'
  | 'telescope-dome'
  | 'voltaic-coil'
  | 'flask-alembic'
  | 'quill-manuscript'
  | 'lyre-harmony'
  | 'theatre-mask'
  | 'vitruvian-frame'
  | 'paint-palette'
  | 'print-woodcut'
  | 'greek-column'
  | 'imperial-seal'
  | 'scales-justice'
  | 'compass-voyage'
  | 'laurel-bust'
  | 'chronicle-scroll'
  | 'rosetta-stele'
  | 'bronze-gear'
  | 'clay-tablet'
  | 'porcelain-vessel'
  | 'ancient-sword'
  | 'jade-bi'
  | 'rocket-trajectory'
  | 'eclipse-corona'
  | 'cathedral-arch'
  | 'glitch-terminal'
  | 'coffee-perpetual'
  | 'folder-void'
  | 'pigeon-quantum'
  | 'signal-404';

export interface CardArtSpec {
  motif: ArtMotif;
  /** Primary deep background pigment (hex) */
  primary: string;
  /** Secondary tonal accent (hex) */
  secondary: string;
  /** Metallic engraving highlight (hex) */
  accent: string;
  /** Etched archival formula, monogram, or glyph */
  glyph?: string;
  /** Optional custom image URL or data URL (for user-added anomaly cards) */
  customImageUrl?: string;
}

export interface CardStats {
  impact: number;
  intellect: number;
  legacy: number;
  enigma: number;
}

export interface CardDefinition {
  id: string;
  catalogNumber: number;
  series: CardSeries;
  name: string;
  englishName: string;
  title: string;
  era: string;
  region: string;
  rarity: Rarity;
  lore: string;
  quote: string;
  inscription: string;
  signature: string;
  stats: CardStats;
  tags: string[];
  art: CardArtSpec;
  isCustom?: boolean;
}

export interface PulledCardInstance {
  instanceId: string;
  cardId: string;
  rarity: Rarity;
  finish: CardFinish;
  isNewCard: boolean;
  isNewFinish: boolean;
  shardsEarned: number;
  creditsBonus: number;
  isMisprint?: boolean;
  isSigned?: boolean;
  fromEvent?: SpecialEventType;
  pulledAt: number;
  revealed: boolean;
}

export interface CardCollectionEntry {
  cardId: string;
  firstObtainedAt: number;
  totalCount: number;
  finishes: Record<CardFinish, number>;
  hasMisprint: boolean;
  hasSigned: boolean;
  favorite: boolean;
}

export interface PackCodexEntry {
  packId: PackId;
  firstObtainedAt: number;
  obtainedCount: number;
  openedCount: number;
  bestRarityPulled?: Rarity;
  lastOpenedAt?: number;
}

export interface MarketShelfSlot {
  slotId: string;
  packId: PackId;
  stock: number;
  maxStock: number;
  discountPercent?: number;
  featuredTag?: string;
}

export interface MarketShelfState {
  refreshCount: number;
  freeRefreshesRemaining: number;
  packsOpenedSinceRestock: number;
  slots: MarketShelfSlot[];
  lastRefreshedAt: number;
}

export interface PackOpeningSession {
  sessionId: string;
  packId: PackId;
  resolvedPackId?: PackId;
  event: SpecialEventType | null;
  eventMeta?: {
    bondId?: string;
    bondName?: string;
    note?: string;
  };
  cards: PulledCardInstance[];
  createdAt: number;
  costPaid: number;
  usedInventory?: boolean;
  expGained?: number;
  newBondsUnlocked: string[];
  newPackAchievementsUnlocked?: string[];
  bonusDropPackId?: PackId;
  completed: boolean;
}

export interface HiddenBondDefinition {
  id: string;
  name: string;
  englishName: string;
  description: string;
  /** Cryptic clue shown when bond is secret & uncompleted */
  clue: string;
  isSecret: boolean;
  requiredCardIds: string[];
  reward: {
    title: string;
    credits: number;
    shards: number;
    unlockBackground?: ExhibitionThemeId;
    bonusCardId?: string;
    bonusFinish?: CardFinish;
    bonusPackId?: PackId;
  };
}

export interface PackAchievementDefinition {
  id: string;
  name: string;
  englishName: string;
  description: string;
  clue: string;
  isSecret: boolean;
  rewardPackId: PackId;
  rewardPackQty: number;
  rewardCredits: number;
  rewardShards: number;
  rewardTitle?: string;
  /** Declarative check key evaluated by packSystem */
  condition:
    | { type: 'packs_opened'; count: number }
    | { type: 'unique_packs_opened'; count: number }
    | { type: 'unique_cards_owned'; count: number }
    | { type: 'series_owned'; series: CardSeries; count: number }
    | { type: 'finish_owned'; finish: CardFinish; count: number }
    | { type: 'bonds_unlocked'; count: number }
    | { type: 'bond_specific'; bondIds: string[]; mode: 'any' | 'all' }
    | { type: 'events_triggered'; events: SpecialEventType[]; count: number };
}

export interface LevelMilestoneReward {
  level: number;
  title?: string;
  credits: number;
  shards: number;
  packId: PackId;
  packQty: number;
  note: string;
}

export type ExhibitionThemeId =
  | 'obsidian-vault'
  | 'parchment-cabinet'
  | 'royal-velvet'
  | 'celestial-observatory'
  | 'marble-gallery'
  | 'classified-wall';

export interface ExhibitionSlot {
  cardId: string;
  finish: CardFinish;
  showSigned?: boolean;
  showMisprint?: boolean;
}

export interface ExhibitionState {
  title: string;
  subtitle: string;
  curatorTitle: string;
  theme: ExhibitionThemeId;
  slots: (ExhibitionSlot | null)[];
}

export interface UserPreferences {
  muted: boolean;
  volume: number;
  reducedMotion: boolean;
  autoSkipBelowUR: boolean;
}

export interface PlayerStats {
  packsOpened: number;
  cardsPulled: number;
  eventsTriggered: Partial<Record<SpecialEventType, number>>;
  highestStreakWithoutSSR: number;
  pityCounterSSR: number;
  pityCounterUR: number;
  grantsClaimed: number;
}

export interface CustomAnomalyInput {
  id?: string;
  name: string;
  englishName?: string;
  title: string;
  era?: string;
  region?: string;
  rarity: Rarity;
  lore: string;
  quote?: string;
  inscription?: string;
  signature?: string;
  customImageUrl?: string;
  motif?: ArtMotif;
  accent?: string;
}

export interface SaveDataV1 {
  version: 1;
  createdAt: number;
  updatedAt: number;
  credits: number;
  shards: number;
  collectorExp: number;
  claimedLevelRewards: number[];
  claimedPackAchievements: Record<string, number>;
  packInventory: Record<PackId, number>;
  packCodex: Record<PackId, PackCodexEntry>;
  marketShelf: MarketShelfState;
  collection: Record<string, CardCollectionEntry>;
  unlockedBonds: Record<string, number>;
  unlockedTitles: string[];
  activeTitle: string;
  unlockedThemes: ExhibitionThemeId[];
  exhibition: ExhibitionState;
  preferences: UserPreferences;
  stats: PlayerStats;
  customAnomalies: CardDefinition[];
  pendingOpening: PackOpeningSession | null;
  historyLog: {
    sessionId: string;
    packId: PackId;
    timestamp: number;
    event: SpecialEventType | null;
    highlights: { cardId: string; rarity: Rarity; finish: CardFinish }[];
  }[];
}

export interface DevOverrideConfig {
  enabled: boolean;
  forceRarity: Rarity | 'auto';
  forceFinish: CardFinish | 'auto';
  forceEvent: SpecialEventType | 'none' | 'auto';
  freePacks: boolean;
}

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
