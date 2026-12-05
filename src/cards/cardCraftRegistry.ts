import React from 'react';
import type { CharacterCardDefinition } from '../data/charactersSchema';
import type { CardFinish } from '../types/game';
import { ARISTOTLE_UR_CRAFT } from './crafts/AristotleURCraft';
import { BACH_UR_CRAFT } from './crafts/BachURCraft';
import { BUDDHA_UR_CRAFT } from './crafts/BuddhaURCraft';
import { CONFUCIUS_UR_CRAFT } from './crafts/ConfuciusURCraft';
import { DARWIN_UR_CRAFT } from './crafts/DarwinURCraft';
import { DAVINCI_UR_CRAFT } from './crafts/DaVinciURCraft';
import { EINSTEIN_UR_CRAFT } from './crafts/EinsteinURCraft';
import { EUCLID_UR_CRAFT } from './crafts/EuclidURCraft';
import { GENGHISKHAN_UR_CRAFT } from './crafts/GenghisKhanURCraft';
import { GUTENBERG_UR_CRAFT } from './crafts/GutenbergURCraft';
import { JESUS_UR_CRAFT } from './crafts/JesusURCraft';
import { MARX_UR_CRAFT } from './crafts/MarxURCraft';
import { MUHAMMAD_UR_CRAFT } from './crafts/MuhammadURCraft';
import { NEWTON_UR_CRAFT } from './crafts/NewtonURCraft';
import { PLATO_UR_CRAFT } from './crafts/PlatoURCraft';
import { QINSHIHUANG_UR_CRAFT } from './crafts/QinShiHuangURCraft';
import { SHAKESPEARE_UR_CRAFT } from './crafts/ShakespeareURCraft';
import { TURING_UR_CRAFT } from './crafts/TuringURCraft';
import { buildSsrCharacterCraft } from './ssr/ssrCraftFactory';
import { buildStandardCharacterCraft } from './standard/standardCraftFactory';
import { isStandardTierRarity } from './standard/standardTierProfiles';

export interface CardOpticalProfile {
  /** Weight of micro-diffraction prismatic sheen outside the protected portrait mask */
  diffractionStrength: number;
  /** Weight of the narrow angle-driven mirror specular glaze */
  specularStrength: number;
  /** Weight of warm metallic rim/chassis reflection */
  metalRimStrength: number;
  /** Weight of fine diamond glint pinpoints */
  diamondSparkleStrength: number;
  /** Weight of subtle oil-varnish glaze over the portrait zone (kept clean & color-true) */
  portraitVarnishStrength: number;
  /** Whether angle-gated latent hot-foil engravings are active */
  hasLatentFoil: boolean;
  /** Physical 3D cardstock edge thickness in px (rendered as extruded side walls) */
  thicknessPx: number;
  /** Palette for physical gilded/metallic 3D side walls */
  edgePalette: {
    base: string;
    highlight: string;
    shadow: string;
  };
}

export interface CardCraftRenderContext {
  character: CharacterCardDefinition;
  idSuffix: string;
}

export interface CardCraftBackTheme {
  /** Subtle archival paper background for the back dossier */
  paperBackground?: string;
  /** Outer fine archive border color */
  outerBorderColor?: string;
  /** Inner fine archive border color */
  innerBorderColor?: string;
  /** Rarity badge gradient on back dossier */
  badgeGradient?: string;
  /** Rarity badge border color on back dossier */
  badgeBorderColor?: string;
  /** Score underline & accent text color */
  accentTextColor?: string;
  /** Curated archival seal / catalog stamp shown discreetly on back header */
  archiveStamp?: string;
}

export interface CardCraftFrontTheme {
  /** Optional bespoke top-left rarity badge background */
  badgeBg?: string;
  /** Optional bespoke top-left rarity badge border */
  badgeBorder?: string;
  /** Optional bespoke top-left rarity badge shadow */
  badgeBoxShadow?: string;
  /** Optional rarity badge typography class (defaults to 'text-gold-foil') */
  badgeTextClass?: string;
  /** Optional solid ink/metallic color for rarity label */
  badgeTextColor?: string;
  /** Optional rarity subtitle color (defaults to warm gold ivory) */
  badgeSubtitleColor?: string;
  /** Optional rarity badge vertical divider color */
  badgeDividerColor?: string;
  /** Optional rarity star color */
  starColor?: string;
  /** Optional compact domain badge pill rendered beside stars (used by SR / R / N templates) */
  domainChip?: {
    label: string;
    bg: string;
    color: string;
    border: string;
  };
  /** Optional top-right serial/era tag styling */
  serialBoxBg?: string;
  serialBoxBorder?: string;
  serialTitleColor?: string;
  serialEraColor?: string;
  /** Optional bespoke bottom nameplate background */
  nameplateBg?: string;
  /** Optional bespoke bottom nameplate border */
  nameplateBorder?: string;
  /** Optional bespoke bottom nameplate shadow */
  nameplateShadow?: string;
  /** Optional character name class override (defaults to 'text-gold-foil') */
  nameTextClass?: string;
  /** Optional solid character name color */
  nameTextColor?: string;
  /** Optional motto banner text color */
  mottoColor?: string;
  /** Optional english subtitle color */
  englishColor?: string;
  /** Optional signature color */
  signatureColor?: string;
  /** Optional footer edition label color */
  footerTagColor?: string;
  /** Optional epithet color */
  epithetColor?: string;
  /** Optional epithet divider line color */
  epithetDividerColor?: string;
  /** Optional score label color */
  scoreColor?: string;
  /** Optional portrait CSS filter override (e.g. archival lithograph warmth for N cards) */
  portraitFilter?: string;
  /** Optional front vignette gradient override */
  vignetteBackground?: string;
  /** Optional bespoke diffraction/foil CSS variable overrides */
  holoStyle?: React.CSSProperties;
  /** Optional footer edition label override (e.g. GALLERY EDITION / PRISMATIC HOLO / 24K GILDED) */
  footerTag?: string;
  /** Optional compact finish pill rendered beside rarity crest for holo / gilded editions */
  finishPill?: {
    label: string;
    bg: string;
    color: string;
    border: string;
  };
}

/**
 * Extensible craft specification interface for flagship UR and domain-templated SSR collectible cards.
 * Future UR characters can register their own bespoke foil engraving, latent watermark,
 * metallic frame finish, and optical weighting here without altering CharacterCard3D core.
 */
export interface CharacterCardCraftSpec {
  id: string;
  label: string;
  chassisClassName: string;
  /** Optional extra CSS classes applied to the recessed front plate (e.g. SSR finish optical mode) */
  plateClassName?: string;
  /** Optional CSS custom properties injected on the front/back chassis */
  chassisStyle?: React.CSSProperties;
  chassisShadow: string;
  backChassisShadow: string;
  optical: CardOpticalProfile;
  /** Optional bespoke front badge/nameplate/optical tint accents */
  frontTheme?: CardCraftFrontTheme;
  /** Optional bespoke back dossier archival paper & seal theming */
  backTheme?: CardCraftBackTheme;
  /** Renders layered bespoke front metallic engravings (etched base + specular orbit/prism + angle-gated latent manuscript) */
  renderFrontPlate: (ctx: CardCraftRenderContext) => React.ReactNode;
  /** Renders subtle debossed/foil museum seal watermark on the linen back face */
  renderBackWatermark?: (ctx: CardCraftRenderContext) => React.ReactNode;
}

const CRAFT_REGISTRY: Record<string, CharacterCardCraftSpec> = {
  [NEWTON_UR_CRAFT.id]: NEWTON_UR_CRAFT,
  [EUCLID_UR_CRAFT.id]: EUCLID_UR_CRAFT,
  [EINSTEIN_UR_CRAFT.id]: EINSTEIN_UR_CRAFT,
  [DARWIN_UR_CRAFT.id]: DARWIN_UR_CRAFT,
  [ARISTOTLE_UR_CRAFT.id]: ARISTOTLE_UR_CRAFT,
  [PLATO_UR_CRAFT.id]: PLATO_UR_CRAFT,
  [CONFUCIUS_UR_CRAFT.id]: CONFUCIUS_UR_CRAFT,
  [MARX_UR_CRAFT.id]: MARX_UR_CRAFT,
  [BUDDHA_UR_CRAFT.id]: BUDDHA_UR_CRAFT,
  [JESUS_UR_CRAFT.id]: JESUS_UR_CRAFT,
  [MUHAMMAD_UR_CRAFT.id]: MUHAMMAD_UR_CRAFT,
  [DAVINCI_UR_CRAFT.id]: DAVINCI_UR_CRAFT,
  [BACH_UR_CRAFT.id]: BACH_UR_CRAFT,
  [SHAKESPEARE_UR_CRAFT.id]: SHAKESPEARE_UR_CRAFT,
  [GUTENBERG_UR_CRAFT.id]: GUTENBERG_UR_CRAFT,
  [TURING_UR_CRAFT.id]: TURING_UR_CRAFT,
  [QINSHIHUANG_UR_CRAFT.id]: QINSHIHUANG_UR_CRAFT,
  [GENGHISKHAN_UR_CRAFT.id]: GENGHISKHAN_UR_CRAFT,
};

export function registerCharacterCardCraft(spec: CharacterCardCraftSpec): void {
  CRAFT_REGISTRY[spec.id] = spec;
}

export function resolveCharacterCardCraft(
  character: CharacterCardDefinition,
  finish?: CardFinish
): CharacterCardCraftSpec | null {
  // 1. Flagship bespoke UR crafts (all 18 UR cards preserved 100% intact)
  if (character.cardCraftId && CRAFT_REGISTRY[character.cardCraftId]) {
    return CRAFT_REGISTRY[character.cardCraftId];
  }
  // 2. Reusable 4-domain configurable SSR Hall-of-Fame crafts with 3-tier finish optics
  if (character.rarity === 'SSR') {
    return buildSsrCharacterCraft(character, finish);
  }
  // 3. Reusable low-tier template crafts for SR (silver-amethyst) / R (satin enamel) / N (archival paper)
  if (isStandardTierRarity(character.rarity)) {
    return buildStandardCharacterCraft(character, finish);
  }
  return null;
}
