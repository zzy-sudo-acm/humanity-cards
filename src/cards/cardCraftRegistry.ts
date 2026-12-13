import React, { useEffect, useSyncExternalStore } from 'react';
import type { CharacterCardDefinition } from '../data/charactersSchema';
import type { CardFinish } from '../types/game';
import { buildSsrCharacterCraft } from './ssr/ssrCraftFactory';
import { buildStandardCharacterCraft } from './standard/standardCraftFactory';
import { isStandardTierRarity } from './standard/standardTierProfiles';
import {
  getCraftRegistryVersion,
  getRegisteredCardCraft,
  hasLoadedUrCraft,
  loadUrCraftById,
  needsAsyncUrCraft,
  preloadCharacterCardCraft,
  preloadCharacterCardCrafts,
  preloadUrCraftById,
  registerCharacterCardCraft,
  subscribeCraftRegistry,
} from './urCraftLoaders';

export {
  hasLoadedUrCraft,
  loadUrCraftById,
  preloadCharacterCardCraft,
  preloadCharacterCardCrafts,
  preloadUrCraftById,
  registerCharacterCardCraft,
};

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

// Per-character memo cache for generated SSR and SR/R/N craft specs
const derivedCraftCache = new WeakMap<
  CharacterCardDefinition,
  Map<string, CharacterCardCraftSpec>
>();

export function resolveCharacterCardCraft(
  character: CharacterCardDefinition,
  finish?: CardFinish
): CharacterCardCraftSpec | null {
  // 1. Flagship bespoke UR crafts (all 18 UR cards preserved 100% intact)
  const registered = getRegisteredCardCraft(character.cardCraftId);
  if (registered) {
    return registered;
  }
  // 2. Reusable 4-domain configurable SSR Hall-of-Fame crafts (cached per character)
  if (character.rarity === 'SSR') {
    let byFinish = derivedCraftCache.get(character);
    if (!byFinish) {
      byFinish = new Map();
      derivedCraftCache.set(character, byFinish);
    }
    const key = 'gilded';
    let spec = byFinish.get(key);
    if (!spec) {
      spec = buildSsrCharacterCraft(character, finish);
      byFinish.set(key, spec);
    }
    return spec;
  }
  // 3. Reusable low-tier template crafts for SR (silver-amethyst) / R (satin enamel) / N (archival paper)
  if (isStandardTierRarity(character.rarity)) {
    let byFinish = derivedCraftCache.get(character);
    if (!byFinish) {
      byFinish = new Map();
      derivedCraftCache.set(character, byFinish);
    }
    const key = finish === 'holo' || finish === 'gilded' ? 'enhanced' : 'standard';
    let spec = byFinish.get(key);
    if (!spec) {
      spec = buildStandardCharacterCraft(character, finish);
      byFinish.set(key, spec);
    }
    return spec;
  }
  return null;
}

/**
 * React hook resolving a character's craft specification synchronously when cached
 * (always synchronous for SSR / SR / R / N / preloaded UR) and transparently triggering
 * on-demand chunk loading with automatic re-render for uncached UR crafts.
 */
export function useCharacterCardCraft(
  character: CharacterCardDefinition,
  finish?: CardFinish
): CharacterCardCraftSpec | null {
  const craftId = character.cardCraftId;
  const needsAsyncUr = needsAsyncUrCraft(craftId);

  // Subscribe only to registry version changes; O(1) snapshot check with zero tearing.
  const version = useSyncExternalStore(
    subscribeCraftRegistry,
    getCraftRegistryVersion,
    getCraftRegistryVersion
  );

  useEffect(() => {
    if (!needsAsyncUr || !craftId) return;
    let active = true;
    void loadUrCraftById(craftId).catch(() => {
      // Transient fetch failure is cleared from pendingCraftLoads so a retry or remount can recover.
      if (!active) return;
    });
    return () => {
      active = false;
    };
  }, [craftId, needsAsyncUr, version]);

  return resolveCharacterCardCraft(character, finish);
}
